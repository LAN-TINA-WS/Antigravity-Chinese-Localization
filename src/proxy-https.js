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

const cachedSystemProxyByPlatform = new Map();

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

function canonicalizeIpv6(ip) {
  if (!net.isIPv6(ip)) return null;
  try {
    return new URL(`http://[${ip}]`).hostname.slice(1, -1).toLowerCase();
  } catch (_) {
    return null;
  }
}

function parseIpv4ToUint32(ip, allowShort = false) {
  const parts = String(ip || '').split('.');
  if (allowShort) {
    if (parts.length < 1 || parts.length > 4) return null;
  } else if (parts.length !== 4) {
    return null;
  }
  let val = 0;
  for (let i = 0; i < 4; i++) {
    const seg = i < parts.length ? parts[i] : '0';
    if (!/^\d{1,3}$/.test(seg)) return null;
    const n = Number(seg);
    if (n < 0 || n > 255) return null;
    val = ((val << 8) | n) >>> 0;
  }
  return val;
}

function parseIpv6ToBigInt(ip) {
  const canon = canonicalizeIpv6(ip);
  if (!canon) return null;
  let expanded = canon;
  const ipv4Tail = expanded.match(/:(\d+\.\d+\.\d+\.\d+)$/);
  if (ipv4Tail) {
    const v4 = parseIpv4ToUint32(ipv4Tail[1], false);
    if (v4 === null) return null;
    const hi = ((v4 >>> 16) & 0xffff).toString(16);
    const lo = (v4 & 0xffff).toString(16);
    expanded = expanded.slice(0, -ipv4Tail[1].length) + `${hi}:${lo}`;
  }
  const halves = expanded.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [...left, ...new Array(missing).fill('0'), ...right];
  if (groups.length !== 8) return null;
  let result = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(g)) return null;
    result = (result << 16n) | BigInt(parseInt(g, 16));
  }
  return result;
}

function matchCidrRule(ruleHost, targetHost) {
  const slashIdx = ruleHost.indexOf('/');
  if (slashIdx <= 0 || ruleHost.indexOf('/', slashIdx + 1) !== -1) return false;
  const baseRaw = ruleHost.slice(0, slashIdx).replace(/^\[|\]$/g, '');
  const prefixRaw = ruleHost.slice(slashIdx + 1);
  if (!/^\d+$/.test(prefixRaw)) return false;
  const prefix = Number(prefixRaw);

  if (net.isIPv4(targetHost)) {
    if (prefix < 0 || prefix > 32) return false;
    const baseInt = parseIpv4ToUint32(baseRaw, true);
    const targetInt = parseIpv4ToUint32(targetHost, false);
    if (baseInt === null || targetInt === null) return false;
    if (prefix === 0) return true;
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    return ((targetInt & mask) >>> 0) === ((baseInt & mask) >>> 0);
  }

  if (net.isIPv6(targetHost)) {
    if (prefix < 0 || prefix > 128) return false;
    const baseInt = parseIpv6ToBigInt(baseRaw);
    const targetInt = parseIpv6ToBigInt(targetHost);
    if (baseInt === null || targetInt === null) return false;
    if (prefix === 0) return true;
    const shift = BigInt(128 - prefix);
    return (targetInt >> shift) === (baseInt >> shift);
  }

  return false;
}

function matchSingleBypassRule(ruleRaw, targetHost, targetPort, targetProtocol = '') {
  let rule = String(ruleRaw || '').trim().toLowerCase();
  if (!rule) return false;
  if (rule === '*') return true;
  if (rule === '<local>') {
    return (!targetHost.includes('.') && !net.isIPv6(targetHost)) ||
      targetHost === 'localhost' || targetHost === '127.0.0.1' || targetHost === '::1';
  }

  // Strip optional scheme:// prefix (e.g. https://github.com, http://localhost:8080, https://*.github.com)
  const schemeMatch = /^([a-z][a-z0-9+.-]*):\/\//.exec(rule);
  if (schemeMatch) {
    const ruleProto = `${schemeMatch[1]}:`;
    if (targetProtocol && ruleProto !== targetProtocol) return false;
    rule = rule.slice(schemeMatch[0].length).replace(/\/+$/, '');
    if (!rule || rule.includes('/')) return false;
  }

  // CIDR notation (e.g. 169.254/16 from macOS ExceptionsList, 127.0.0.0/8, 10.0.0.0/8, fe80::/10)
  if (rule.includes('/')) {
    return matchCidrRule(rule, targetHost);
  }

  // Split optional :port (handling [ipv6]:port safely)
  let ruleHost = rule;
  let rulePort = null;
  if (rule.startsWith('[')) {
    const closeIdx = rule.indexOf(']');
    if (closeIdx <= 1) return false;
    ruleHost = rule.slice(1, closeIdx);
    const rest = rule.slice(closeIdx + 1);
    if (rest) {
      if (!/^:\d+$/.test(rest)) return false;
      rulePort = Number(rest.slice(1));
    }
  } else {
    const colonIdx = rule.lastIndexOf(':');
    if (colonIdx > 0 && rule.indexOf(':') === colonIdx) {
      const portStr = rule.slice(colonIdx + 1);
      if (!/^\d+$/.test(portStr)) return false;
      ruleHost = rule.slice(0, colonIdx);
      rulePort = Number(portStr);
    }
  }

  if (rulePort !== null && rulePort !== targetPort) return false;

  // Canonicalize IPv6 rules (e.g. 0:0:0:0:0:0:0:1 -> ::1)
  if (net.isIPv6(ruleHost)) {
    const canon = canonicalizeIpv6(ruleHost);
    return Boolean(canon) && targetHost === canon;
  }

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
  if (net.isIPv4(cleanRuleHost)) {
    return targetHost === cleanRuleHost;
  }
  return targetHost === cleanRuleHost || targetHost.endsWith('.' + cleanRuleHost);
}

function shouldBypassProxy(targetUrl, bypassRules) {
  if (!Array.isArray(bypassRules) || bypassRules.length === 0) return false;
  const targetHost = normalizeHost(targetUrl.hostname);
  const targetPort = targetUrl.port
    ? Number(targetUrl.port)
    : (targetUrl.protocol === 'https:' ? 443 : 80);
  const targetProtocol = String(targetUrl.protocol || '').toLowerCase();
  if (!targetHost) return false;
  return bypassRules.some(rule => matchSingleBypassRule(rule, targetHost, targetPort, targetProtocol));
}

function parseWindowsProxyServer(rawServer) {
  if (typeof rawServer !== 'string') return null;
  const trimmed = rawServer.trim();
  if (!trimmed) return null;

  // Bare URL with explicit scheme (e.g. http://user:a=b@127.0.0.1:7890)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) && !/\s/.test(trimmed)) {
    return parseProxyUrl(trimmed);
  }

  if (trimmed.includes('=')) {
    const map = Object.create(null);
    for (const part of trimmed.replace(/\s*=\s*/g, '=').split(/[;\s]+/)) {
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

  if (!Number.isFinite(proxyEnable) || proxyEnable <= 0 || !proxyServer) return null;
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

  if (scalars.ExcludeSimpleHostnames === '1' && !exceptions.includes('<local>')) {
    exceptions.push('<local>');
  }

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
  if (useCache) {
    const entry = cachedSystemProxyByPlatform.get(platform);
    if (entry && now >= entry.at && (now - entry.at) < SYSTEM_PROXY_CACHE_TTL_MS) {
      return entry.value;
    }
  }

  let result = null;
  let querySucceeded = true;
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
    querySucceeded = false;
  }

  if (useCache && querySucceeded) {
    cachedSystemProxyByPlatform.set(platform, { value: result, at: now });
  }
  return result;
}

function clearSystemProxyCache() {
  cachedSystemProxyByPlatform.clear();
}

function resolveProxyForUrl(targetUrl, {
  env = process.env,
  platform = process.platform,
  readSystemProxy = readOsSystemProxy,
} = {}) {
  const urlObj = targetUrl instanceof URL ? targetUrl : new URL(String(targetUrl));
  const rawNoProxy = (typeof env.NO_PROXY === 'string' && env.NO_PROXY.trim())
    ? env.NO_PROXY
    : (typeof env.no_proxy === 'string' ? env.no_proxy : '');
  const envNoProxy = parseBypassList(rawNoProxy);

  if (envNoProxy.length > 0 && shouldBypassProxy(urlObj, envNoProxy)) {
    return null;
  }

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
    return { proxy, source: `env:${varName}` };
  }

  // 2. OS system proxy fallback (Windows Internet Settings / macOS scutil --proxy)
  const sys = readSystemProxy({ platform });
  if (!sys || !sys.proxy) return null;
  if (shouldBypassProxy(urlObj, sys.bypass || [])) return null;
  return { proxy: sys.proxy, source: sys.source };
}

class HttpConnectHttpsAgent extends https.Agent {
  constructor(proxyInfo, { connectTimeoutMs = DEFAULT_CONNECT_TIMEOUT_MS, tlsOptions = {} } = {}) {
    super({ keepAlive: false });
    this.proxyInfo = proxyInfo;
    this.connectTimeoutMs = connectTimeoutMs;
    this.tlsOptions = tlsOptions;
    this._pendingConnects = new Set();
  }

  destroy() {
    for (const abortPending of Array.from(this._pendingConnects)) {
      abortPending(new Error(`通过代理 ${this.proxyInfo.proxy.display} 的连接已取消`));
    }
    this._pendingConnects.clear();
    super.destroy();
  }

  addRequest(req, options) {
    const enrichedOptions = { ...options, _agClientReq: req };
    return super.addRequest(req, enrichedOptions);
  }

  createConnection(options, callback) {
    const { proxy } = this.proxyInfo;
    const clientReq = options._agClientReq || null;
    const rawHost = options.host || options.hostname || '';
    const targetHost = String(rawHost).replace(/^\[|\]$/g, '');
    const targetPort = Number(options.port) || 443;

    if (!targetHost || /[\r\n\s]/.test(targetHost) || !Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535) {
      const invalidErr = new Error('代理隧道目标地址无效');
      process.nextTick(() => callback(invalidErr));
      return;
    }

    if (clientReq && clientReq.destroyed) {
      const abortedErr = clientReq.errored || Object.assign(new Error('代理连接已取消'), { code: 'ECONNRESET' });
      process.nextTick(() => callback(abortedErr));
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
      // RFC 6066 forbids IP literals in SNI; passing '' prevents Node from
      // deriving servername from headers.Host (target authority) while still
      // verifying the proxy certificate against proxy.hostname.
      connectReqOpts.servername = net.isIP(proxy.hostname) ? '' : proxy.hostname;
      connectReqOpts.rejectUnauthorized = true;
      if (this.tlsOptions.proxyCa) connectReqOpts.ca = this.tlsOptions.proxyCa;
    }

    let connectReq;
    try {
      connectReq = proxyTransport.request(connectReqOpts);
    } catch (reqErr) {
      process.nextTick(() => callback(reqErr));
      return;
    }

    let settled = false;
    let preSocketTimer = null;
    let restoreClientReq = null;

    const cleanup = () => {
      if (preSocketTimer) {
        clearTimeout(preSocketTimer);
        preSocketTimer = null;
      }
      if (restoreClientReq) {
        restoreClientReq();
        restoreClientReq = null;
      }
      this._pendingConnects.delete(abortPending);
    };

    const finish = (err, socket) => {
      if (settled) {
        if (socket && !socket.destroyed) socket.destroy();
        return;
      }
      settled = true;
      cleanup();
      callback(err, socket);
    };

    const abortPending = (err) => {
      if (settled) return;
      connectReq.setTimeout(0);
      connectReq.destroy();
      const abortErr = err || Object.assign(new Error('代理连接已取消'), { code: 'ECONNRESET' });
      finish(abortErr);
    };

    this._pendingConnects.add(abortPending);

    if (clientReq) {
      const origDestroy = clientReq.destroy;
      const origSetTimeout = clientReq.setTimeout;
      const onClientClose = () => {
        if (!settled) abortPending(clientReq.errored);
      };

      const armPreSocketTimeout = (ms) => {
        if (preSocketTimer) {
          clearTimeout(preSocketTimer);
          preSocketTimer = null;
        }
        if (!settled && Number.isFinite(ms) && ms > 0) {
          preSocketTimer = setTimeout(() => {
            preSocketTimer = null;
            if (!settled && !clientReq.destroyed) {
              clientReq.emit('timeout');
            }
          }, ms);
          if (preSocketTimer.unref) preSocketTimer.unref();
        }
      };

      restoreClientReq = () => {
        clientReq.destroy = origDestroy;
        clientReq.setTimeout = origSetTimeout;
        clientReq.removeListener('close', onClientClose);
      };

      clientReq.destroy = function wrappedDestroy(err) {
        const ret = origDestroy.call(this, err);
        if (!settled) abortPending(err);
        return ret;
      };

      clientReq.setTimeout = function wrappedSetTimeout(ms, cb) {
        const ret = origSetTimeout.call(this, ms, cb);
        armPreSocketTimeout(ms);
        return ret;
      };

      clientReq.once('close', onClientClose);

      const initialTimeout = Number(options.timeout || clientReq.timeout);
      if (Number.isFinite(initialTimeout) && initialTimeout > 0) {
        armPreSocketTimeout(initialTimeout);
      }
    }

    const effectiveConnectTimeout = (Number.isFinite(this.connectTimeoutMs) && this.connectTimeoutMs > 0)
      ? this.connectTimeoutMs
      : DEFAULT_CONNECT_TIMEOUT_MS;

    connectReq.setTimeout(effectiveConnectTimeout, () => {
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
      connectReq.setTimeout(0);
      res.resume();
      const err = new Error(`代理 ${proxy.display} 拒绝隧道请求 (HTTP ${res.statusCode || 0})`);
      err.proxyDiagnostic = `代理 ${proxy.display} 拒绝建立 HTTPS 隧道（HTTP ${res.statusCode || 0}），请检查代理配置`;
      connectReq.destroy();
      finish(err);
    });

    connectReq.once('connect', (res, socket, head) => {
      connectReq.setTimeout(0);
      if (settled || (clientReq && clientReq.destroyed)) {
        socket.destroy();
        connectReq.destroy();
        return;
      }
      if (res.statusCode !== 200) {
        socket.destroy();
        connectReq.destroy();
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

      let tlsSocket;
      try {
        tlsSocket = tls.connect(tlsConnectOpts);
      } catch (tlsErr) {
        if (!socket.destroyed) socket.destroy();
        finish(tlsErr);
        return;
      }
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
      const directOpts = { ...opts, rejectUnauthorized: true };
      if (tlsOptions.ca && !directOpts.ca) directOpts.ca = tlsOptions.ca;
      if (tlsOptions.checkServerIdentity && !directOpts.checkServerIdentity) {
        directOpts.checkServerIdentity = tlsOptions.checkServerIdentity;
      }
      return https.request(urlObj, directOpts, cb);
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
