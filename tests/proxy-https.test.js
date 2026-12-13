'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const https = require('https');
const net = require('net');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const {
  createProxyHttpsRequest,
  resolveProxyForUrl,
  parseProxyUrl,
  shouldBypassProxy,
  parseWindowsProxyServer,
  parseWindowsRegQueryOutput,
  parseMacScutilProxyOutput,
  readOsSystemProxy,
  clearSystemProxyCache,
  HttpConnectHttpsAgent,
} = require('../src/proxy-https');
const { createReleaseManager } = require('../release-manager');

const REPO = 'antigravity-cn-community/Antigravity-Chinese-Localization';
const API = `/repos/${REPO}/releases`;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// Minimal pure-Node ephemeral X.509 v3 self-signed certificate builder for
// offline TLS-over-CONNECT integration tests (no static key files, no openssl).
function derLen(len) {
  if (len < 0x80) return Buffer.from([len]);
  const bytes = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}
function derTag(tag, body) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.concat(body);
  return Buffer.concat([Buffer.from([tag]), derLen(buf.length), buf]);
}
function derInt(buf) {
  let b = Buffer.isBuffer(buf) ? buf : Buffer.from([buf]);
  if (b[0] & 0x80) b = Buffer.concat([Buffer.from([0x00]), b]);
  return derTag(0x02, b);
}
function derOid(oid) {
  const parts = oid.split('.').map(Number);
  const out = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i];
    const enc = [v & 0x7f];
    while (v >= 0x80) {
      v >>= 7;
      enc.unshift((v & 0x7f) | 0x80);
    }
    out.push(...enc);
  }
  return derTag(0x06, Buffer.from(out));
}
function derBitString(buf) {
  return derTag(0x03, Buffer.concat([Buffer.from([0x00]), buf]));
}
function derUtcTime(date) {
  const pad = n => String(n).padStart(2, '0');
  const s =
    String(date.getUTCFullYear()).slice(-2) +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z';
  return derTag(0x17, Buffer.from(s, 'ascii'));
}
function generateEphemeralTlsCert(dnsNames = ['api.github.com', 'github.com', 'release-assets.githubusercontent.com']) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const sha256WithRsaAlg = derTag(0x30, [derOid('1.2.840.113549.1.1.11'), derTag(0x05, Buffer.alloc(0))]);
  const cnAttr = derTag(0x31, [derTag(0x30, [derOid('2.5.4.3'), derTag(0x0c, Buffer.from(dnsNames[0], 'utf8'))])]);
  const name = derTag(0x30, [cnAttr]);
  const now = new Date(Date.now() - 60000);
  const later = new Date(Date.now() + 86400000);
  const sanEntries = [
    ...dnsNames.map(d => derTag(0x82, Buffer.from(d, 'ascii'))),
    derTag(0x87, Buffer.from([127, 0, 0, 1])),
  ];
  const sanExt = derTag(0x30, [derOid('2.5.29.17'), derTag(0x04, derTag(0x30, sanEntries))]);
  const bcExt = derTag(0x30, [derOid('2.5.29.19'), derTag(0x01, Buffer.from([0xff])), derTag(0x04, derTag(0x30, [derTag(0x01, Buffer.from([0xff]))]))]);
  const extensions = derTag(0xa3, [derTag(0x30, [bcExt, sanExt])]);
  const serial = crypto.randomBytes(8);
  serial[0] &= 0x7f;
  const tbs = derTag(0x30, [
    derTag(0xa0, [derInt(2)]), // v3
    derInt(serial),
    sha256WithRsaAlg,
    name,
    derTag(0x30, [derUtcTime(now), derUtcTime(later)]),
    name,
    spki,
    extensions,
  ]);
  const sig = crypto.sign('sha256', tbs, privateKey);
  const certDer = derTag(0x30, [tbs, sha256WithRsaAlg, derBitString(sig)]);
  const b64 = certDer.toString('base64').replace(/.{1,64}/g, '$&\n');
  const certPem = `-----BEGIN CERTIFICATE-----\n${b64}-----END CERTIFICATE-----\n`;
  const keyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  return { cert: certPem, key: keyPem };
}

test('parseProxyUrl handles http/https, bare host:port, IPv6, basic auth, and rejects unsupported/unsafe inputs', () => {
  const bare = parseProxyUrl('127.0.0.1:7890');
  assert.deepEqual(bare, {
    protocol: 'http:',
    hostname: '127.0.0.1',
    port: 7890,
    authHeader: '',
    display: '127.0.0.1:7890',
  });

  const authed = parseProxyUrl('http://alice:p%40ss@127.0.0.1:7897');
  assert.equal(authed.hostname, '127.0.0.1');
  assert.equal(authed.port, 7897);
  assert.equal(authed.authHeader, 'Basic ' + Buffer.from('alice:p@ss').toString('base64'));

  const v6 = parseProxyUrl('http://[::1]:7890');
  assert.equal(v6.hostname, '::1');
  assert.equal(v6.port, 7890);
  assert.equal(v6.display, '[::1]:7890');

  assert.equal(parseProxyUrl('socks5://127.0.0.1:7891'), null);
  assert.equal(parseProxyUrl('http://127.0.0.1:7890\r\nX-Injected: 1'), null);
  assert.equal(parseProxyUrl('http://127.0.0.1:99999'), null);
  assert.equal(parseProxyUrl(''), null);
});

test('shouldBypassProxy honors NO_PROXY, Windows ProxyOverride globs, <local>, port rules, and prevents suffix spoofing', () => {
  const api = new URL('https://api.github.com/repos/a/b');
  const evil = new URL('https://evilgithub.com/repos/a/b');
  const local = new URL('https://localhost:8443/');
  const loopback = new URL('https://127.0.0.1:3388/');

  assert.equal(shouldBypassProxy(api, ['*']), true);
  assert.equal(shouldBypassProxy(api, ['.github.com']), true);
  assert.equal(shouldBypassProxy(api, ['*.github.com']), true);
  assert.equal(shouldBypassProxy(api, ['github.com']), true);
  assert.equal(shouldBypassProxy(evil, ['github.com', '.github.com', '*.github.com']), false);
  assert.equal(shouldBypassProxy(api, ['api.github.com:443']), true);
  assert.equal(shouldBypassProxy(api, ['api.github.com:8443']), false);
  assert.equal(shouldBypassProxy(local, ['<local>']), true);
  assert.equal(shouldBypassProxy(loopback, ['127.*']), true);
  assert.equal(shouldBypassProxy(api, ['localhost', '127.*', '<local>']), false);
});

test('parseWindowsRegQueryOutput & parseMacScutilProxyOutput parse real Clash/system proxy configurations', () => {
  // Clash / Clash Verge default Windows registry output
  const winClash = `
HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings
    ProxyEnable    REG_DWORD    0x1
    ProxyServer    REG_SZ    127.0.0.1:7890
    ProxyOverride    REG_SZ    localhost;127.*;10.*;172.16.*;192.168.*;<local>
`;
  const parsedWin = parseWindowsRegQueryOutput(winClash);
  assert.equal(parsedWin.source, 'windows-system-proxy');
  assert.equal(parsedWin.proxy.display, '127.0.0.1:7890');
  assert.equal(parsedWin.bypass.includes('127.*'), true);
  assert.equal(parsedWin.bypass.includes('<local>'), true);

  // Per-protocol Windows ProxyServer map prefers https over http and ignores socks
  const perProto = parseWindowsProxyServer('http=127.0.0.1:7890;https=127.0.0.1:7891;socks=127.0.0.1:7892');
  assert.equal(perProto.display, '127.0.0.1:7891');
  assert.equal(parseWindowsProxyServer('socks=127.0.0.1:7892'), null);

  // Disabled Windows proxy
  const winDisabled = `
    ProxyEnable    REG_DWORD    0x0
    ProxyServer    REG_SZ    127.0.0.1:7890
`;
  assert.equal(parseWindowsRegQueryOutput(winDisabled), null);

  // macOS scutil --proxy output
  const macScutil = `
<dictionary> {
  ExceptionsList : <array> {
    0 : *.local
    1 : 169.254/16
  }
  HTTPEnable : 1
  HTTPPort : 7890
  HTTPProxy : 127.0.0.1
  HTTPSEnable : 1
  HTTPSPort : 7891
  HTTPSProxy : 127.0.0.1
}
`;
  const parsedMac = parseMacScutilProxyOutput(macScutil);
  assert.equal(parsedMac.source, 'macos-system-proxy');
  assert.equal(parsedMac.proxy.display, '127.0.0.1:7891');
  assert.deepEqual(parsedMac.bypass, ['*.local', '169.254/16']);
});

test('resolveProxyForUrl prioritizes env vars, skips unsupported socks5 env to fall through to HTTP/OS proxy, and caches OS queries', () => {
  const target = new URL('https://api.github.com/repos/a/b');
  const fakeSys = () => ({ proxy: parseProxyUrl('127.0.0.1:7890'), bypass: ['<local>'], source: 'windows-system-proxy' });

  // Env HTTPS_PROXY wins over OS system proxy
  const r1 = resolveProxyForUrl(target, {
    env: { HTTPS_PROXY: 'http://127.0.0.1:8888' },
    readSystemProxy: fakeSys,
  });
  assert.equal(r1.source, 'env:HTTPS_PROXY');
  assert.equal(r1.proxy.display, '127.0.0.1:8888');

  // Unsupported socks5 ALL_PROXY falls through cleanly to OS HTTP system proxy
  const r2 = resolveProxyForUrl(target, {
    env: { ALL_PROXY: 'socks5://127.0.0.1:7891' },
    readSystemProxy: fakeSys,
  });
  assert.equal(r2.source, 'windows-system-proxy');
  assert.equal(r2.proxy.display, '127.0.0.1:7890');

  // NO_PROXY bypasses both env and system proxy
  const r3 = resolveProxyForUrl(target, {
    env: { HTTPS_PROXY: 'http://127.0.0.1:8888', NO_PROXY: '.github.com' },
    readSystemProxy: fakeSys,
  });
  assert.equal(r3, null);

  // System proxy cache avoids redundant reg.exe spawns within TTL
  clearSystemProxyCache();
  let calls = 0;
  const fakeExec = () => {
    calls++;
    return '    ProxyEnable    REG_DWORD    0x1\n    ProxyServer    REG_SZ    127.0.0.1:7890\n';
  };
  const s1 = readOsSystemProxy({ platform: 'win32', execFileSyncImpl: fakeExec, now: 1000 });
  const s2 = readOsSystemProxy({ platform: 'win32', execFileSyncImpl: fakeExec, now: 5000 });
  assert.equal(calls, 1);
  assert.equal(s1.proxy.display, '127.0.0.1:7890');
  assert.equal(s2.proxy.display, '127.0.0.1:7890');
  clearSystemProxyCache();
});

test('end-to-end HTTP CONNECT proxy tunnel streams GitHub API & redirected Release download with strict TLS verification', async t => {
  const { cert, key } = generateEphemeralTlsCert();
  const payload = Buffer.from('v2.40.0 proxied app.asar.ready payload '.repeat(500));
  const payloadHash = sha256(payload);
  const releaseObj = {
    id: 2400,
    tag_name: 'v2.40.0',
    name: 'v2.40.0',
    published_at: '2026-12-12T05:00:00Z',
    draft: false,
    prerelease: false,
    html_url: `https://github.com/${REPO}/releases/tag/v2.40.0`,
    body: 'Proxy test release',
    assets: [{
      name: 'app.asar.ready',
      size: payload.length,
      digest: `sha256:${payloadHash}`,
      browser_download_url: `https://github.com/${REPO}/releases/download/v2.40.0/app.asar.ready`,
    }],
  };

  // 1. Local TLS origin server simulating api.github.com, github.com, and release-assets.githubusercontent.com
  const seenOriginHeaders = [];
  const tlsOrigin = https.createServer({ cert, key }, (req, res) => {
    seenOriginHeaders.push({ host: req.headers.host, url: req.url, proxyAuth: req.headers['proxy-authorization'] });
    if (req.url === `${API}/2400`) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(releaseObj));
    }
    if (req.url.startsWith(`${API}?`)) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify([releaseObj]));
    }
    if (req.url.includes('/releases/download/v2.40.0/app.asar.ready')) {
      res.writeHead(302, { Location: 'https://release-assets.githubusercontent.com/bin/app.asar.ready' });
      return res.end();
    }
    if (req.url === '/bin/app.asar.ready') {
      res.writeHead(200, { 'Content-Length': payload.length });
      return res.end(payload);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise(resolve => tlsOrigin.listen(0, '127.0.0.1', resolve));
  const originPort = tlsOrigin.address().port;

  // 2. Local HTTP CONNECT proxy forwarding allowed GitHub authorities to tlsOrigin
  const connectLog = [];
  const tunnelSockets = new Set();
  const proxyServer = http.createServer((_req, res) => {
    res.writeHead(405);
    res.end();
  });
  proxyServer.on('connect', (req, clientSocket, head) => {
    connectLog.push({ authority: req.url, proxyAuth: req.headers['proxy-authorization'], auth: req.headers.authorization });
    tunnelSockets.add(clientSocket);
    clientSocket.once('close', () => tunnelSockets.delete(clientSocket));
    const upstreamSocket = net.connect(originPort, '127.0.0.1', () => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head && head.length > 0) upstreamSocket.write(head);
      upstreamSocket.pipe(clientSocket);
      clientSocket.pipe(upstreamSocket);
    });
    tunnelSockets.add(upstreamSocket);
    upstreamSocket.once('close', () => {
      tunnelSockets.delete(upstreamSocket);
      if (!clientSocket.destroyed) clientSocket.destroy();
    });
    clientSocket.once('close', () => {
      if (!upstreamSocket.destroyed) upstreamSocket.destroy();
    });
    upstreamSocket.on('error', () => clientSocket.destroy());
    clientSocket.on('error', () => upstreamSocket.destroy());
  });
  await new Promise(resolve => proxyServer.listen(0, '127.0.0.1', resolve));
  const proxyPort = proxyServer.address().port;

  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'antigravity-proxy-test-'));
  t.after(async () => {
    for (const s of tunnelSockets) s.destroy();
    tlsOrigin.closeAllConnections();
    proxyServer.closeAllConnections();
    await Promise.all([
      new Promise(resolve => tlsOrigin.close(resolve)),
      new Promise(resolve => proxyServer.close(resolve)),
    ]);
    await fs.rm(workspaceDir, { recursive: true, force: true });
  });

  // Wire createReleaseManager with our proxy transport using test CA (rejectUnauthorized remains strictly true)
  const proxiedRequest = createProxyHttpsRequest({
    env: { HTTPS_PROXY: `http://clash:secret@127.0.0.1:${proxyPort}` },
    readSystemProxy: () => null,
    tlsOptions: { ca: cert },
  });
  const manager = createReleaseManager({
    workspaceDir,
    request: proxiedRequest,
    requestTimeoutMs: 5000,
    githubToken: 'ghp_testtoken123',
  });

  const app = http.createServer((req, res) => {
    if (!manager.handleRequest(req, res)) { res.writeHead(404); res.end('{}'); }
  });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const appPort = app.address().port;
  t.after(async () => {
    app.closeAllConnections();
    await new Promise(resolve => app.close(resolve));
  });

  async function callApi(route, method = 'GET', body) {
    return new Promise((resolve, reject) => {
      const payloadStr = body === undefined ? undefined : JSON.stringify(body);
      const headers = payloadStr ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payloadStr) } : {};
      const req = http.request({ host: '127.0.0.1', port: appPort, path: route, method, headers }, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }));
      });
      req.on('error', reject);
      req.end(payloadStr);
    });
  }

  // Step A: List releases through proxy
  const listRes = await callApi('/api/releases?page=1');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.releases.length, 1);
  assert.equal(listRes.body.releases[0].tag, 'v2.40.0');

  // Step B: Download release asset with 302 redirect across hosts through proxy + SHA-256 verification
  const startRes = await callApi('/api/release-download', 'POST', { releaseId: 2400 });
  assert.equal(startRes.status, 202);

  let state;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    state = (await callApi('/api/release-download')).body.download;
    if (state.status === 'completed' || state.status === 'error') break;
    await new Promise(r => setTimeout(r, 20));
  }
  assert.equal(state.status, 'completed', `Expected completed download, got error: ${state.error}`);
  assert.equal(state.sha256, payloadHash);
  assert.equal(state.verified, true);

  // Verify proxy received CONNECT for api.github.com, github.com, and redirected release-assets.githubusercontent.com
  const authorities = connectLog.map(c => c.authority);
  assert.equal(authorities.includes('api.github.com:443'), true);
  assert.equal(authorities.includes('github.com:443'), true);
  assert.equal(authorities.includes('release-assets.githubusercontent.com:443'), true);

  // Verify Proxy-Authorization went ONLY to proxy, and GitHub Authorization token NEVER leaked to proxy CONNECT
  const expectedProxyAuth = 'Basic ' + Buffer.from('clash:secret').toString('base64');
  for (const entry of connectLog) {
    assert.equal(entry.proxyAuth, expectedProxyAuth);
    assert.equal(entry.auth, undefined);
  }
  for (const originEntry of seenOriginHeaders) {
    assert.equal(originEntry.proxyAuth, undefined);
  }

  // Step C: Verify [C-09] TLS enforcement — untrusted cert MUST fail even if NODE_TLS_REJECT_UNAUTHORIZED=0
  const prevTlsEnv = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  try {
    const strictRequest = createProxyHttpsRequest({
      env: { HTTPS_PROXY: `http://clash:secret@127.0.0.1:${proxyPort}` },
      readSystemProxy: () => null,
      // Intentionally omit test CA: self-signed cert must be rejected!
    });
    await assert.rejects(
      () => new Promise((resolve, reject) => {
        const req = strictRequest(new URL(`https://api.github.com${API}?page=1`), { headers: {} }, resolve);
        req.once('error', reject);
        req.end();
      }),
      err => Boolean(err)
    );
  } finally {
    if (prevTlsEnv === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    else process.env.NODE_TLS_REJECT_UNAUTHORIZED = prevTlsEnv;
  }
});

test('proxy handshake rejection (HTTP 407) and proxy connect timeout surface clear Chinese diagnostics', async t => {
  // 1. Proxy returning HTTP 407 Proxy Authentication Required
  const rejectProxy = http.createServer();
  rejectProxy.on('connect', (_req, socket) => {
    socket.end('HTTP/1.1 407 Proxy Authentication Required\r\n\r\n');
  });
  await new Promise(resolve => rejectProxy.listen(0, '127.0.0.1', resolve));
  const rejectPort = rejectProxy.address().port;

  // 2. Hung proxy that never answers CONNECT
  const hungProxy = http.createServer();
  const hungSockets = [];
  hungProxy.on('connect', (_req, socket) => { hungSockets.push(socket); });
  await new Promise(resolve => hungProxy.listen(0, '127.0.0.1', resolve));
  const hungPort = hungProxy.address().port;

  t.after(async () => {
    for (const s of hungSockets) s.destroy();
    rejectProxy.closeAllConnections();
    hungProxy.closeAllConnections();
    await Promise.all([
      new Promise(resolve => rejectProxy.close(resolve)),
      new Promise(resolve => hungProxy.close(resolve)),
    ]);
  });

  const req407 = createProxyHttpsRequest({
    env: { HTTPS_PROXY: `http://127.0.0.1:${rejectPort}` },
    readSystemProxy: () => null,
  });
  await assert.rejects(
    () => new Promise((resolve, reject) => {
      const req = req407(new URL('https://api.github.com/repos/a/b'), {}, resolve);
      req.once('error', reject);
      req.end();
    }),
    err => Boolean(err.proxyDiagnostic && err.proxyDiagnostic.includes('HTTP 407'))
  );

  const reqTimeout = createProxyHttpsRequest({
    env: { HTTPS_PROXY: `http://127.0.0.1:${hungPort}` },
    readSystemProxy: () => null,
    connectTimeoutMs: 150,
  });
  await assert.rejects(
    () => new Promise((resolve, reject) => {
      const req = reqTimeout(new URL('https://api.github.com/repos/a/b'), {}, resolve);
      req.once('error', reject);
      req.end();
    }),
    err => Boolean(err.proxyDiagnostic && err.proxyDiagnostic.includes('超时'))
  );
});

test('mid-CONNECT req.destroy, agent.destroy, and requestTimeoutMs abort immediately without late tls.connect', async t => {
  const tls = require('tls');
  let lastProxySock = null;
  let proxySawEnd = false;
  const hungProxy = http.createServer();
  const sockets = new Set();
  hungProxy.on('connect', (_req, socket) => {
    lastProxySock = socket;
    sockets.add(socket);
    socket.resume();
    socket.on('end', () => { proxySawEnd = true; });
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => {});
  });
  await new Promise(resolve => hungProxy.listen(0, '127.0.0.1', resolve));
  const hungPort = hungProxy.address().port;
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'antigravity-proxy-abort-'));
  t.after(async () => {
    for (const s of sockets) s.destroy();
    hungProxy.closeAllConnections();
    await new Promise(resolve => hungProxy.close(resolve));
    await fs.rm(workspaceDir, { recursive: true, force: true });
  });

  const proxiedReq = createProxyHttpsRequest({
    env: { HTTPS_PROXY: `http://127.0.0.1:${hungPort}` },
    readSystemProxy: () => null,
    connectTimeoutMs: 3000,
  });

  // 1. req.destroy(err) mid-CONNECT aborts immediately with caller error, closes proxy socket, and never calls tls.connect
  let tlsCalled = false;
  const origTlsConnect = tls.connect;
  tls.connect = function (...args) {
    tlsCalled = true;
    return origTlsConnect.apply(this, args);
  };
  try {
    const t0 = Date.now();
    const errors = [];
    await new Promise(resolve => {
      const req = proxiedReq(new URL('https://api.github.com/repos/a/b'), {}, () => {});
      req.on('error', err => errors.push(err.message));
      req.once('close', resolve);
      req.end();
      setTimeout(() => req.destroy(new Error('MANUAL_ABORT')), 60);
    });
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < 800, `Expected immediate abort (<800ms), got ${elapsed}ms`);
    assert.deepEqual(errors, ['MANUAL_ABORT']);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(proxySawEnd, true, 'proxy socket should receive FIN immediately on req.destroy');
    if (lastProxySock && !lastProxySock.destroyed) {
      lastProxySock.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    }
    await new Promise(r => setTimeout(r, 40));
    assert.equal(tlsCalled, false, 'tls.connect must never run after req.destroy');
  } finally {
    tls.connect = origTlsConnect;
  }

  // 2. agent.destroy() aborts in-flight CONNECT immediately
  proxySawEnd = false;
  const agent = new HttpConnectHttpsAgent(
    { proxy: parseProxyUrl(`http://127.0.0.1:${hungPort}`), source: 'test' },
    { connectTimeoutMs: 3000 }
  );
  const tAgent = Date.now();
  await assert.rejects(
    () => new Promise((resolve, reject) => {
      const req = https.request(new URL('https://api.github.com/repos/a/b'), { agent, rejectUnauthorized: true }, resolve);
      req.once('error', reject);
      req.end();
      setTimeout(() => agent.destroy(), 60);
    }),
    err => Boolean(err && /取消/.test(err.message))
  );
  assert.ok(Date.now() - tAgent < 800, 'agent.destroy() must abort pending CONNECT immediately');

  // 3. createReleaseManager requestTimeoutMs (120ms) caps hung CONNECT even when connectTimeoutMs is 3000ms
  const manager = createReleaseManager({
    workspaceDir,
    request: proxiedReq,
    requestTimeoutMs: 120,
  });
  const tMgr = Date.now();
  await assert.rejects(() => manager.checkLatestRelease(), /超时/);
  assert.ok(Date.now() - tMgr < 1000, `Expected requestTimeoutMs to abort hung CONNECT quickly, took ${Date.now() - tMgr}ms`);
});

test('shouldBypassProxy, Windows/macOS parsers, OS proxy cache, HTTPS proxy IP SNI, and direct tlsOptions edge cases', async t => {
  // <local> must NOT bypass public IPv6 literals
  assert.equal(shouldBypassProxy(new URL('https://[2606:50c0:8000::154]/'), ['<local>']), false);
  assert.equal(shouldBypassProxy(new URL('https://[::1]/'), ['<local>']), true);
  assert.equal(shouldBypassProxy(new URL('https://intranet/'), ['<local>']), true);

  // CIDR rules (IPv4 short/full and IPv6)
  assert.equal(shouldBypassProxy(new URL('https://169.254.1.1/'), ['169.254/16']), true);
  assert.equal(shouldBypassProxy(new URL('https://169.255.1.1/'), ['169.254/16']), false);
  assert.equal(shouldBypassProxy(new URL('https://127.0.0.1/'), ['127.0.0.0/8']), true);
  assert.equal(shouldBypassProxy(new URL('https://10.20.30.40/'), ['10.0.0.0/8']), true);
  assert.equal(shouldBypassProxy(new URL('https://[fe80::1]/'), ['fe80::/10']), true);
  assert.equal(shouldBypassProxy(new URL('https://[2001:db8::1]/'), ['fe80::/10']), false);

  // Scheme-prefixed rules, IPv6 canonicalization, and malformed [::1]:badport rejection
  assert.equal(shouldBypassProxy(new URL('https://api.github.com/'), ['https://api.github.com']), true);
  assert.equal(shouldBypassProxy(new URL('https://api.github.com/'), ['http://api.github.com']), false);
  assert.equal(shouldBypassProxy(new URL('https://api.github.com/'), ['https://*.github.com']), true);
  assert.equal(shouldBypassProxy(new URL('https://[::1]/'), ['0:0:0:0:0:0:0:1']), true);
  assert.equal(shouldBypassProxy(new URL('https://[::1]/'), ['[::1]:badport']), false);
  assert.equal(shouldBypassProxy(new URL('https://[::1]:443/'), ['[::1]:443']), true);

  // Whitespace NO_PROXY falls back to no_proxy, and matching NO_PROXY short-circuits before OS query
  let sysReadCount = 0;
  const bypassRes = resolveProxyForUrl('https://api.github.com/', {
    env: { HTTPS_PROXY: 'http://127.0.0.1:7890', NO_PROXY: '   ', no_proxy: 'github.com' },
    readSystemProxy: () => { sysReadCount++; return null; },
  });
  assert.equal(bypassRes, null);
  assert.equal(sysReadCount, 0);

  const noEnvBypass = resolveProxyForUrl('https://api.github.com/', {
    env: { NO_PROXY: 'github.com' },
    readSystemProxy: () => { sysReadCount++; return { proxy: parseProxyUrl('127.0.0.1:7890'), bypass: [], source: 'test' }; },
  });
  assert.equal(noEnvBypass, null);
  assert.equal(sysReadCount, 0, 'NO_PROXY hit must short-circuit before readSystemProxy');

  // Windows space-separated map, URL password with '=', ProxyEnable > 0, macOS ExcludeSimpleHostnames
  assert.equal(parseWindowsProxyServer('http=127.0.0.1:7890 https=127.0.0.1:7891').display, '127.0.0.1:7891');
  const pwEq = parseWindowsProxyServer('http://user:a=b@127.0.0.1:7890');
  assert.equal(pwEq.display, '127.0.0.1:7890');
  assert.equal(pwEq.authHeader, 'Basic ' + Buffer.from('user:a=b').toString('base64'));
  assert.equal(
    parseWindowsRegQueryOutput('    ProxyEnable    REG_DWORD    0x2\n    ProxyServer    REG_SZ    127.0.0.1:7890\n').proxy.display,
    '127.0.0.1:7890'
  );
  const macSimple = parseMacScutilProxyOutput('HTTPEnable : 1\nHTTPProxy : 127.0.0.1\nHTTPPort : 7890\nExcludeSimpleHostnames : 1\n');
  assert.equal(macSimple.bypass.includes('<local>'), true);

  // readOsSystemProxy must NOT cache transient errors, must key by platform, and must guard clock rollback
  clearSystemProxyCache();
  let winCalls = 0;
  const flakyWin = () => {
    winCalls++;
    if (winCalls === 1) throw new Error('ETIMEDOUT');
    return '    ProxyEnable    REG_DWORD    0x1\n    ProxyServer    REG_SZ    127.0.0.1:7890\n';
  };
  assert.equal(readOsSystemProxy({ platform: 'win32', execFileSyncImpl: flakyWin, now: 10000 }), null);
  const recoveredWin = readOsSystemProxy({ platform: 'win32', execFileSyncImpl: flakyWin, now: 11000 });
  assert.equal(winCalls, 2);
  assert.equal(recoveredWin.proxy.display, '127.0.0.1:7890');

  let macCalls = 0;
  const macExec = () => {
    macCalls++;
    return 'HTTPEnable : 1\nHTTPProxy : 127.0.0.1\nHTTPPort : 7899\n';
  };
  const macRes = readOsSystemProxy({ platform: 'darwin', execFileSyncImpl: macExec, now: 12000 });
  assert.equal(macCalls, 1);
  assert.equal(macRes.proxy.display, '127.0.0.1:7899');

  // Backwards clock skew invalidates cache
  readOsSystemProxy({ platform: 'win32', execFileSyncImpl: flakyWin, now: 5000 });
  assert.equal(winCalls, 3);
  clearSystemProxyCache();

  // HTTPS proxy on IP literal must NOT trigger Node DEP0123 warning, and direct path must forward tlsOptions.ca
  const originCert = generateEphemeralTlsCert(['api.github.com', 'localhost']);
  const proxyCert = generateEphemeralTlsCert(['localhost']);
  const origin = https.createServer(originCert, (_req, res) => { res.writeHead(200); res.end('DIRECT_OR_HTTPS_PROXY_OK'); });
  await new Promise(resolve => origin.listen(0, '127.0.0.1', resolve));
  const originPort = origin.address().port;

  const httpsProxy = https.createServer(proxyCert);
  const httpsProxySockets = new Set();
  httpsProxy.on('connect', (_req, clientSock, head) => {
    httpsProxySockets.add(clientSock);
    const up = net.connect(originPort, '127.0.0.1', () => {
      clientSock.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head && head.length) up.write(head);
      up.pipe(clientSock);
      clientSock.pipe(up);
    });
    httpsProxySockets.add(up);
    up.on('error', () => clientSock.destroy());
    clientSock.on('error', () => up.destroy());
  });
  await new Promise(resolve => httpsProxy.listen(0, '127.0.0.1', resolve));
  const httpsProxyPort = httpsProxy.address().port;

  t.after(async () => {
    for (const s of httpsProxySockets) s.destroy();
    origin.closeAllConnections();
    httpsProxy.closeAllConnections();
    await Promise.all([
      new Promise(resolve => origin.close(resolve)),
      new Promise(resolve => httpsProxy.close(resolve)),
    ]);
  });

  const warnings = [];
  const onWarning = w => warnings.push(w);
  process.on('warning', onWarning);
  try {
    const httpsProxyReq = createProxyHttpsRequest({
      env: { HTTPS_PROXY: `https://127.0.0.1:${httpsProxyPort}` },
      readSystemProxy: () => null,
      tlsOptions: { ca: originCert.cert, proxyCa: proxyCert.cert },
    });
    const body1 = await new Promise((resolve, reject) => {
      const req = httpsProxyReq(new URL('https://api.github.com/ok'), {}, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      });
      req.once('error', reject);
      req.end();
    });
    assert.equal(body1, 'DIRECT_OR_HTTPS_PROXY_OK');
    assert.equal(warnings.some(w => w.code === 'DEP0123'), false, 'IP proxy host must not trigger DEP0123 SNI warning');

    // Direct (!resolved) path forwards tlsOptions.ca while keeping rejectUnauthorized: true
    const directReq = createProxyHttpsRequest({
      env: {},
      readSystemProxy: () => null,
      tlsOptions: { ca: originCert.cert },
    });
    const body2 = await new Promise((resolve, reject) => {
      const req = directReq(new URL(`https://127.0.0.1:${originPort}/ok`), {}, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      });
      req.once('error', reject);
      req.end();
    });
    assert.equal(body2, 'DIRECT_OR_HTTPS_PROXY_OK');
  } finally {
    process.removeListener('warning', onWarning);
  }
});
