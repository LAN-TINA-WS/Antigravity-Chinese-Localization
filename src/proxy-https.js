'use strict';

// Zero-dependency HTTPS proxy transport for GitHub API & Release downloads.
// Resolves proxy settings from environment variables (HTTPS_PROXY / HTTP_PROXY /
// ALL_PROXY + NO_PROXY) and falls back to OS system proxy settings on Windows
// (HKCU Internet Settings registry) and macOS (scutil --proxy).
// Tunnels HTTPS through HTTP CONNECT while enforcing end-to-end TLS verification
// (rejectUnauthorized: true) directly to the target GitHub host.

const http = require('http');
const https = require('https');
const tls = require('tls');
const net = require('net');
const { execFileSync } = require('child_process');

const SYSTEM_PROXY_CACHE_TTL_MS = 15000;
const DEFAULT_CONNECT_TIMEOUT_MS = 15000;

let cachedSystemProxy = null;
let cachedSystemProxyAt = 0;

function stripQuotes(value) {
  const s = String(value || '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim();
  }
  return s;
}

function parseProxyUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = stripQuotes(raw);
  if (!trimmed || /[\r\n\x00-\x1f\x7f\s]/.test(trimmed)) return null;

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `http://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch (_) {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  if (!parsed.hostname) return null;

  const port = parsed.port ? Number(parsed.port) : (parsed.protocol === 'https:' ? 443 : 80);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;

  let authHeader = '';
  if (parsed.username || parsed.password) {
    let user = parsed.username;
    let pass = parsed.password;
    try { user = decodeURIComponent(user); } catch (_) {}
    try { pass = decodeURIComponent(pass); } catch (_) {}
    authHeader = 'Basic ' + Buffer.from(`${user}:${pass}`, 'utf8').toString('base64');
  }

  const hostBare = parsed.hostname.replace(/^\[|\]$/g, '');
  const displayHost = net.isIPv6(hostBare) ? `[${hostBare}]` : hostBare;

  return {
    protocol: parsed.protocol,
    hostname: hostBare,
    port,
    authHeader,
    display: `${displayHost}:${port}`,
  };
}

function normalizeHost(hostname) {
  return String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
}

function parseBypassList(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  return raw
    .split(/[,;\s]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

function matchSingleBypassRule(ruleRaw, targetHost, targetPort) {
  const rule = String(ruleRaw || '').trim().toLowerCase();
  if (!rule) return false;
  if (rule === '*') return true;
  if (rule === '<local>') {
    return !targetHost.includes('.') || targetHost === 'localhost' || targetHost === '127.0.0.1' || targetHost === '::1';
  }

  // Split optional :port (handling [ipv6]:port safely)
  let ruleHost = rule;
  let rulePort = null;
  if (rule.startsWith('[')) {
    const closeIdx = rule.indexOf(']');
    if (closeIdx > 0) {
      ruleHost = rule.slice(1, closeIdx);
      const rest = rule.slice(closeIdx + 1);
      if (rest.startsWith(':') && /^\d+$/.test(rest.slice(1))) {
        rulePort = Number(rest.slice(1));
      }
    }
  } else {
    const colonIdx = rule.lastIndexOf(':');
    if (colonIdx > 0 && rule.indexOf(':') === colonIdx && /^\d+$/.test(rule.slice(colonIdx + 1))) {
      ruleHost = rule.slice(0, colonIdx);
      rulePort = Number(rule.slice(colonIdx + 1));
    }
  }

  if (rulePort !== null && rulePort !== targetPort) return false;

  // Glob patterns from Windows ProxyOverride / macOS ExceptionsList (e.g. 127.*, *.github.com)
  if (ruleHost.includes('*')) {
    if (ruleHost.startsWith('*.') && !ruleHost.slice(2).includes('*')) {
      const suffix = ruleHost.slice(2).replace(/\.$/, '');
      return Boolean(suffix) && (targetHost === suffix || targetHost.endsWith('.' + suffix));
    }
    const escaped = ruleHost.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    try {
      return new RegExp('^' + escaped + '$', 'i').test(targetHost);
    } catch (_) {
      return false;
    }
  }

  if (ruleHost.startsWith('.')) {
    const suffix = ruleHost.slice(1).replace(/\.$/, '');
    return Boolean(suffix) && (targetHost === suffix || targetHost.endsWith('.' + suffix));
  }

  const cleanRuleHost = ruleHost.replace(/\.$/, '');
  if (!cleanRuleHost) return false;
  return targetHost === cleanRuleHost || targetHost.endsWith('.' + cleanRuleHost);
}

function shouldBypassProxy(targetUrl, bypassRules) {
  if (!Array.isArray(bypassRules) || bypassRules.length === 0) return false;
  const targetHost = normalizeHost(targetUrl.hostname);
  const targetPort = targetUrl.port
    ? Number(targetUrl.port)
    : (targetUrl.protocol === 'https:' ? 443 : 80);
  if (!targetHost) return false;
  return bypassRules.some(rule => matchSingleBypassRule(rule, targetHost, targetPort));
}

function parseWindowsProxyServer(rawServer) {
  if (typeof rawServer !== 'string') return null;
  const trimmed = rawServer.trim();
  if (!trimmed) return null;

  if (trimmed.includes('=')) {
    const map = Object.create(null);
    for (const part of trimmed.split(';')) {
      const eqIdx = part.indexOf('=');
      if (eqIdx <= 0) continue;
      const scheme = part.slice(0, eqIdx).trim().toLowerCase();
      const val = part.slice(eqIdx + 1).trim();
      if (scheme && val) map[scheme] = val;
    }
    return parseProxyUrl(map.https) || parseProxyUrl(map.http) || null;
  }

  return parseProxyUrl(trimmed);
}

function parseWindowsRegQueryOutput(output) {
  if (typeof output !== 'string' || !output) return null;
  let proxyEnable = 0;
  let proxyServer = '';
  let proxyOverride = '';

  for (const line of output.split(/\r?\n/)) {
    const enableMatch = /^\s*ProxyEnable\s+REG_DWORD\s+(0x[0-9a-f]+|\d+)\s*$/i.exec(line);
    if (enableMatch) {
      proxyEnable = parseInt(enableMatch[1], enableMatch[1].toLowerCase().startsWith('0x') ? 16 : 10);
      continue;
    }
    const serverMatch = /^\s*ProxyServer\s+REG_(?:EXPAND_)?SZ\s+(.+?)\s*$/i.exec(line);
    if (serverMatch) {
      proxyServer = serverMatch[1].trim();
      continue;
    }
    const overrideMatch = /^\s*ProxyOverride\s+REG_(?:EXPAND_)?SZ\s+(.+?)\s*$/i.exec(line);
    if (overrideMatch) {
      proxyOverride = overrideMatch[1].trim();
    }
  }

  if (proxyEnable !== 1 || !proxyServer) return null;
  const proxy = parseWindowsProxyServer(proxyServer);
  if (!proxy) return null;

  return {
    proxy,
    bypass: parseBypassList(proxyOverride),
    source: 'windows-system-proxy',
  };
}

function parseMacScutilProxyOutput(output) {
  if (typeof output !== 'string' || !output) return null;
  const scalars = Object.create(null);
  const exceptions = [];
  let inExceptions = false;

  for (const line of output.split(/\r?\n/)) {
    if (inExceptions) {
      if (/^\s*\}\s*$/.test(line)) {
        inExceptions = false;
        continue;
      }
      const exMatch = /^\s*\d+\s*:\s*(.+?)\s*$/.exec(line);
      if (exMatch) exceptions.push(exMatch[1].trim());
      continue;
    }
    if (/^\s*ExceptionsList\s*:\s*<array>\s*\{\s*$/i.test(line)) {
      inExceptions = true;
      continue;
    }
    const kv = /^\s*([A-Za-z0-9_]+)\s*:\s*(.+?)\s*$/.exec(line);
    if (kv) scalars[kv[1]] = kv[2].trim();
  }

  let proxy = null;
  if (scalars.HTTPSEnable === '1' && scalars.HTTPSProxy) {
    const host = net.isIPv6(scalars.HTTPSProxy) ? `[${scalars.HTTPSProxy}]` : scalars.HTTPSProxy;
    proxy = parseProxyUrl(scalars.HTTPSPort ? `http://${host}:${scalars.HTTPSPort}` : `http://${host}`);
  }
  if (!proxy && scalars.HTTPEnable === '1' && scalars.HTTPProxy) {
    const host = net.isIPv6(scalars.HTTPProxy) ? `[${scalars.HTTPProxy}]` : scalars.HTTPProxy;
    proxy = parseProxyUrl(scalars.HTTPPort ? `http://${host}:${scalars.HTTPPort}` : `http://${host}`);
  }
  if (!proxy) return null;

  return {
    proxy,
    bypass: exceptions,
    source: 'macos-system-proxy',
  };
}

function readOsSystemProxy({
  platform = process.platform,
  execFileSyncImpl = execFileSync,
  useCache = true,
  now = Date.now(),
} = {}) {
  if (useCache && cachedSystemProxyAt > 0 && (now - cachedSystemProxyAt) < SYSTEM_PROXY_CACHE_TTL_MS) {
    return cachedSystemProxy;
  }

  let result = null;
  try {
    if (platform === 'win32') {
      const out = execFileSyncImpl(
        'reg',
        ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'],
        { encoding: 'utf8', timeout: 1500, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
      );
      result = parseWindowsRegQueryOutput(out);
    } else if (platform === 'darwin') {
      const out = execFileSyncImpl(
        'scutil',
        ['--proxy'],
        { encoding: 'utf8', timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] }
      );
      result = parseMacScutilProxyOutput(out);
    }
  } catch (_) {
    result = null;
  }

  if (useCache) {
    cachedSystemProxy = result;
    cachedSystemProxyAt = now;
  }
  return result;
}

function clearSystemProxyCache() {
  cachedSystemProxy = null;
  cachedSystemProxyAt = 0;
}

function resolveProxyForUrl(targetUrl, {
  env = process.env,
  platform = process.platform,
  readSystemProxy = readOsSystemProxy,
} = {}) {
  const urlObj = targetUrl instanceof URL ? targetUrl : new URL(String(targetUrl));
  const envNoProxy = parseBypassList(env.NO_PROXY || env.no_proxy || '');

  // 1. Environment variables (HTTPS_PROXY > https_proxy > ALL_PROXY > all_proxy > HTTP_PROXY > http_proxy)
  const envCandidates = urlObj.protocol === 'https:'
    ? [
      ['HTTPS_PROXY', env.HTTPS_PROXY],
      ['https_proxy', env.https_proxy],
      ['ALL_PROXY', env.ALL_PROXY],
      ['all_proxy', env.all_proxy],
      ['HTTP_PROXY', env.HTTP_PROXY],
      ['http_proxy', env.http_proxy],
    ]
    : [
      ['HTTP_PROXY', env.HTTP_PROXY],
      ['http_proxy', env.http_proxy],
      ['ALL_PROXY', env.ALL_PROXY],
      ['all_proxy', env.all_proxy],
    ];

  for (const [varName, rawVal] of envCandidates) {
    if (!rawVal || !String(rawVal).trim()) continue;
    const proxy = parseProxyUrl(String(rawVal));
    if (!proxy) continue;
    if (shouldBypassProxy(urlObj, envNoProxy)) return null;
    return { proxy, source: `env:${varName}` };
  }

  // 2. OS system proxy fallback (Windows Internet Settings / macOS scutil --proxy)
  const sys = readSystemProxy({ platform });
  if (!sys || !sys.proxy) return null;
  const combinedBypass = envNoProxy.length ? [...envNoProxy, ...(sys.bypass || [])] : (sys.bypass || []);
  if (shouldBypassProxy(urlObj, combinedBypass)) return null;
  return { proxy: sys.proxy, source: sys.source };
}

class HttpConnectHttpsAgent extends https.Agent {
  constructor(proxyInfo, { connectTimeoutMs = DEFAULT_CONNECT_TIMEOUT_MS, tlsOptions = {} } = {}) {
    super({ keepAlive: false });
    this.proxyInfo = proxyInfo;
    this.connectTimeoutMs = connectTimeoutMs;
    this.tlsOptions = tlsOptions;
  }

  createConnection(options, callback) {
    const { proxy } = this.proxyInfo;
    const rawHost = options.host || options.hostname || '';
    const targetHost = String(rawHost).replace(/^\[|\]$/g, '');
    const targetPort = Number(options.port) || 443;

    if (!targetHost || /[\r\n\s]/.test(targetHost) || !Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535) {
      const invalidErr = new Error('代理隧道目标地址无效');
      process.nextTick(() => callback(invalidErr));
      return;
    }

    const authority = `${net.isIPv6(targetHost) ? `[${targetHost}]` : targetHost}:${targetPort}`;
    const headers = {
      Host: authority,
      'Proxy-Connection': 'Keep-Alive',
    };
    if (proxy.authHeader) {
      headers['Proxy-Authorization'] = proxy.authHeader;
    }

    const proxyTransport = proxy.protocol === 'https:' ? https : http;
    const connectReqOpts = {
      host: proxy.hostname,
      port: proxy.port,
      method: 'CONNECT',
      path: authority,
      headers,
      agent: false,
    };
    if (proxy.protocol === 'https:') {
      connectReqOpts.servername = proxy.hostname;
      connectReqOpts.rejectUnauthorized = true;
      if (this.tlsOptions.proxyCa) connectReqOpts.ca = this.tlsOptions.proxyCa;
    }

    let settled = false;
    const finish = (err, socket) => {
      if (settled) {
        if (socket && !socket.destroyed) socket.destroy();
        return;
      }
      settled = true;
      callback(err, socket);
    };

    const connectReq = proxyTransport.request(connectReqOpts);

    connectReq.setTimeout(this.connectTimeoutMs, () => {
      const err = new Error(`通过代理 ${proxy.display} 连接超时`);
      err.proxyDiagnostic = `通过代理 ${proxy.display} 连接 GitHub 超时，请检查代理软件状态`;
      connectReq.destroy(err);
    });

    connectReq.once('error', error => {
      if (!error.proxyDiagnostic) {
        error.proxyDiagnostic = `通过代理 ${proxy.display} 连接 GitHub 失败，请检查代理软件是否已启动`;
      }
      finish(error);
    });

    connectReq.once('response', res => {
      res.resume();
      const err = new Error(`代理 ${proxy.display} 拒绝隧道请求 (HTTP ${res.statusCode || 0})`);
      err.proxyDiagnostic = `代理 ${proxy.display} 拒绝建立 HTTPS 隧道（HTTP ${res.statusCode || 0}），请检查代理配置`;
      finish(err);
    });

    connectReq.once('connect', (res, socket, head) => {
      connectReq.setTimeout(0);
      if (res.statusCode !== 200) {
        socket.destroy();
        const err = new Error(`代理 ${proxy.display} 隧道握手失败 (HTTP ${res.statusCode || 0})`);
        err.proxyDiagnostic = `代理 ${proxy.display} 隧道握手失败（HTTP ${res.statusCode || 0}），请检查代理认证或节点状态`;
        finish(err);
        return;
      }

      if (head && head.length > 0) {
        socket.unshift(head);
      }

      const tlsConnectOpts = {
        socket,
        servername: options.servername || (net.isIP(targetHost) ? undefined : targetHost),
        // Always enforce TLS certificate verification directly against target host [C-09].
        rejectUnauthorized: true,
      };
      if (this.tlsOptions.ca || options.ca) {
        tlsConnectOpts.ca = this.tlsOptions.ca || options.ca;
      }
      if (this.tlsOptions.checkServerIdentity || options.checkServerIdentity) {
        tlsConnectOpts.checkServerIdentity = this.tlsOptions.checkServerIdentity || options.checkServerIdentity;
      }

      const tlsSocket = tls.connect(tlsConnectOpts);
      finish(null, tlsSocket);
    });

    connectReq.end();
  }
}

function createProxyHttpsRequest({
  env,
  platform,
  readSystemProxy,
  connectTimeoutMs = DEFAULT_CONNECT_TIMEOUT_MS,
  tlsOptions = {},
} = {}) {
  return function proxyHttpsRequest(inputUrl, options = {}, callback) {
    let opts = options;
    let cb = callback;
    if (typeof options === 'function') {
      cb = options;
      opts = {};
    }

    const urlObj = inputUrl instanceof URL ? inputUrl : new URL(String(inputUrl));
    const resolved = resolveProxyForUrl(urlObj, {
      env: env !== undefined ? env : process.env,
      platform: platform !== undefined ? platform : process.platform,
      readSystemProxy: readSystemProxy !== undefined ? readSystemProxy : readOsSystemProxy,
    });

    if (!resolved) {
      return https.request(urlObj, { ...opts, rejectUnauthorized: true }, cb);
    }

    const agent = new HttpConnectHttpsAgent(resolved, {
      connectTimeoutMs,
      tlsOptions,
    });

    return https.request(urlObj, {
      ...opts,
      agent,
      rejectUnauthorized: true,
    }, cb);
  };
}

const proxyHttpsRequest = createProxyHttpsRequest();

module.exports = {
  proxyHttpsRequest,
  createProxyHttpsRequest,
  resolveProxyForUrl,
  parseProxyUrl,
  parseBypassList,
  shouldBypassProxy,
  parseWindowsProxyServer,
  parseWindowsRegQueryOutput,
  parseMacScutilProxyOutput,
  readOsSystemProxy,
  clearSystemProxyCache,
  HttpConnectHttpsAgent,
};
