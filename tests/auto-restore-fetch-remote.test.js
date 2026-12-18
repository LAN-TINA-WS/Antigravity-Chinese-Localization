'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { createReleaseManager } = require('../release-manager');
const { executeAutoRestore, isLocalizedAsar } = require('../auto-restore');

const REPO = 'antigravity-cn-community/Antigravity-Chinese-Localization';
const API = `/repos/${REPO}/releases`;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function archive(tree, data = Buffer.alloc(0)) {
  const json = Buffer.from(JSON.stringify(tree), 'utf8');
  const headerSize = 8 + Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(headerSize);
  header.writeUInt32LE(headerSize - 4, 0);
  header.writeInt32LE(json.length, 4);
  json.copy(header, 8);
  const prefix = Buffer.alloc(8);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(headerSize, 4);
  return Buffer.concat([prefix, header, data]);
}

function packedOfficial(version) {
  const metadata = Buffer.from(JSON.stringify({ name: 'antigravity-client', version }));
  const preceding = Buffer.from('official_binary_data');
  const entry = { size: metadata.length, offset: String(preceding.length) };
  return archive(
    { files: { 'official.bin': { offset: '0', size: preceding.length }, 'package.json': entry } },
    Buffer.concat([preceding, metadata])
  );
}

function packedLocalized(version, extra = '') {
  const metadata = Buffer.from(JSON.stringify({
    name: 'antigravity-client',
    version,
    description: `// Antigravity 2.0 Chinese Localization Engine ${extra}`.trim()
  }));
  const preceding = Buffer.from(`localized_binary_data_${version}_${extra}`);
  const entry = { size: metadata.length, offset: String(preceding.length) };
  return archive(
    { files: { 'localized.bin': { offset: '0', size: preceding.length }, 'package.json': entry } },
    Buffer.concat([preceding, metadata])
  );
}

function makeRelease(id, bytes, { tag, assetName = 'app.asar.ready', digest = sha256(bytes), prerelease = false, extraAssets = [] } = {}) {
  const releaseTag = tag || `v${id}`;
  return {
    id,
    tag_name: releaseTag,
    name: `Release ${releaseTag}`,
    published_at: '2026-12-13T00:00:00Z',
    draft: false,
    prerelease,
    html_url: `https://github.com/${REPO}/releases/tag/${releaseTag}`,
    body: 'Release notes',
    assets: [
      {
        name: assetName,
        size: bytes.length,
        digest: digest ? `sha256:${digest}` : null,
        browser_download_url: `https://github.com/${REPO}/releases/download/${releaseTag}/${assetName}`
      },
      ...extraAssets
    ]
  };
}

function sendJson(res, value, status = 200, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(value));
}

async function createEnv(t, serve, { clientVersion = '2.41.0', clientLocalized = false, localReadyVersion = null, writeLock } = {}) {
  const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'antigravity-fetch-remote-test-'));
  const workspaceDir = path.join(rootDir, 'workspace');
  const appDir = path.join(rootDir, 'app');
  const resourcesDir = path.join(appDir, 'resources');
  await fs.mkdir(workspaceDir, { recursive: true });
  await fs.mkdir(resourcesDir, { recursive: true });

  const asarPath = path.join(resourcesDir, 'app.asar');
  const initialClientBytes = clientLocalized ? packedLocalized(clientVersion) : packedOfficial(clientVersion);
  await fs.writeFile(asarPath, initialClientBytes);

  if (localReadyVersion) {
    await fs.writeFile(path.join(workspaceDir, 'app.asar.ready'), packedLocalized(localReadyVersion));
  }

  let networkRequests = 0;
  let upstream = null;
  let upstreamPort = 0;
  if (typeof serve === 'function') {
    upstream = http.createServer((req, res) => {
      Promise.resolve(serve(req, res)).catch(error => {
        if (!res.headersSent) res.writeHead(500);
        res.end(error.message);
      });
    });
    await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve));
    upstreamPort = upstream.address().port;
  }

  const releaseManager = createReleaseManager({
    workspaceDir,
    writeLock,
    requestTimeoutMs: 1500,
    githubToken: '',
    request(url, config, callback) {
      networkRequests++;
      assert.equal(url.protocol, 'https:');
      if (!upstream) {
        const req = new http.ClientRequest({ host: '127.0.0.1', port: 1, path: '/' });
        process.nextTick(() => req.destroy(Object.assign(new Error('offline'), { code: 'ENOTFOUND' })));
        return req;
      }
      return http.request({
        host: '127.0.0.1',
        port: upstreamPort,
        path: url.pathname + url.search,
        headers: { ...config.headers, 'x-test-host': url.hostname }
      }, callback);
    }
  });

  t.after(async () => {
    if (upstream) {
      upstream.closeAllConnections();
      await new Promise(resolve => upstream.close(resolve));
    }
    const resolved = path.resolve(rootDir);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.match(path.basename(resolved), /^antigravity-fetch-remote-test-/);
    await fs.rm(resolved, { recursive: true, force: true });
  });

  return {
    workspaceDir,
    appDir,
    resourcesDir,
    asarPath,
    initialClientBytes,
    releaseManager,
    getNetworkRequests: () => networkRequests
  };
}

test('默认 executeAutoRestore 保持纯离线行为，不触发任何网络请求', async t => {
  const env = await createEnv(t, () => {
    throw new Error('offline mode must not call network');
  }, { clientVersion: '2.41.0', localReadyVersion: '2.40.0' });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    isAppRunning: async () => false
  });

  assert.equal(result.success, false);
  assert.equal(result.code, 'VERSION_MISMATCH');
  assert.equal(env.getNetworkRequests(), 0, '未显式开启 fetchRemote 时不得发起网络请求');
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
});

test('fetchRemote 开启但本地已有精确匹配或客户端已汉化时短路跳过网络请求', async t => {
  // 1. 本地 app.asar.ready 已精确匹配
  const envLocal = await createEnv(t, () => {
    throw new Error('local exact match must not call network');
  }, { clientVersion: '2.41.0', localReadyVersion: '2.41.0' });

  const resLocal = await executeAutoRestore({
    appDir: envLocal.appDir,
    workspaceDir: envLocal.workspaceDir,
    releaseManager: envLocal.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resLocal.success, true);
  assert.equal(resLocal.code, 'RESTORED');
  assert.equal(envLocal.getNetworkRequests(), 0);

  // 2. 客户端已处于汉化状态
  const envAlready = await createEnv(t, () => {
    throw new Error('already localized must not call network');
  }, { clientVersion: '2.41.0', clientLocalized: true });

  const resAlready = await executeAutoRestore({
    appDir: envAlready.appDir,
    workspaceDir: envAlready.workspaceDir,
    releaseManager: envAlready.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resAlready.success, true);
  assert.equal(resAlready.code, 'ALREADY_LOCALIZED');
  assert.equal(envAlready.getNetworkRequests(), 0);
});

test('误放的同版官方原包不能挡住云端汉化包及其本地缓存', async t => {
  const bytes = packedLocalized('2.41.3');
  const release = makeRelease(413, bytes, { tag: 'v2.41.3' });
  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [release]);
    if (req.url === `${API}/413`) return sendJson(res, release);
    if (req.url.endsWith('/v2.41.3/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': bytes.length });
      return res.end(bytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.3' });
  await fs.writeFile(path.join(env.workspaceDir, 'app.asar.ready'), env.initialClientBytes);
  const options = {
    appDir: env.appDir, workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager, fetchRemote: true
  };
  const first = await executeAutoRestore(options);
  assert.equal(first.fetchedFromRemote, true);
  assert.deepEqual(await fs.readFile(env.asarPath), bytes);

  const requests = env.getNetworkRequests();
  await fs.writeFile(env.asarPath, env.initialClientBytes);
  const second = await executeAutoRestore(options);
  assert.equal(second.code, 'RESTORED');
  assert.equal(env.getNetworkRequests(), requests);
  assert.deepEqual(await fs.readFile(env.asarPath), bytes);
});

test('直接扫描缓存子目录时跳过误放的原包，继续检查同目录的 app.asar', async t => {
  const env = await createEnv(t, null);
  const dir = path.join(env.workspaceDir, 'downloads', 'cached');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'app.asar.ready'), env.initialClientBytes);
  const cached = path.join(dir, 'app.asar');
  await fs.writeFile(cached, packedLocalized('2.41.0'));
  const result = await executeAutoRestore({ appDir: env.appDir, workspaceDir: env.workspaceDir });
  assert.equal(result.patchPath, cached);
  assert.equal(isLocalizedAsar(env.asarPath), true);
});

test('误选或下载同版本原包时，在检查进程和写入备份前拒绝恢复', async t => {
  const env = await createEnv(t, null);
  const file = path.join(env.workspaceDir, 'app.asar.ready');
  await fs.writeFile(file, env.initialClientBytes);
  let checked = false;
  const options = {
    appDir: env.appDir, workspaceDir: env.workspaceDir,
    isAppRunning() { checked = true; return false; }
  };
  const offline = await executeAutoRestore(options);
  assert.equal(offline.code, 'NO_PATCH_FOUND');
  const manual = await executeAutoRestore({ ...options, candidatePatch: { path: file } });
  assert.equal(manual.code, 'INSTALL_FAILED');
  const remote = await executeAutoRestore({
    ...options, fetchRemote: true,
    releaseManager: { fetchReleaseForVersion: async () => ({ downloaded: true, path: file }) }
  });
  assert.equal(remote.code, 'REMOTE_FETCH_FAILED');
  assert.equal(remote.remoteStatus, 'VERIFY_FAILED');
  assert.equal(checked, false);
  assert.deepEqual(await fs.readdir(env.resourcesDir), ['app.asar']);
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
});

test('等待进程退出时补丁被换成同版本原包，暂存校验应拒绝覆盖', async t => {
  const env = await createEnv(t, null, { localReadyVersion: '2.41.0' });
  let running = true;
  const result = await executeAutoRestore({
    appDir: env.appDir, workspaceDir: env.workspaceDir,
    isAppRunning: () => running,
    async stopProcesses() {
      running = false;
      await fs.writeFile(path.join(env.workspaceDir, 'app.asar.ready'), env.initialClientBytes);
    }
  });
  assert.equal(result.code, 'INSTALL_FAILED');
  assert.match(result.message, /汉化标记/);
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
  assert.equal((await fs.readdir(env.resourcesDir)).some(name => name.endsWith('.stage')), false);
});

test('fetchRemote 命中云端严格匹配 Release 时完成下载、SHA-256 校验、原版备份与原子恢复', async t => {
  const remoteBytes = packedLocalized('2.41.0', 'r1');
  const relOld = makeRelease(400, packedLocalized('2.40.0'), { tag: 'v2.40.0' });
  const relMatch = makeRelease(410, remoteBytes, { tag: 'v2.41.0' });

  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relMatch, relOld]);
    if (req.url === `${API}/410`) return sendJson(res, relMatch);
    if (req.headers['x-test-host'] === 'github.com' && req.url.endsWith('/v2.41.0/app.asar.ready')) {
      res.writeHead(302, { Location: 'https://objects.githubusercontent.com/payload/v2.41.0' });
      return res.end();
    }
    if (req.headers['x-test-host'] === 'objects.githubusercontent.com' && req.url === '/payload/v2.41.0') {
      res.writeHead(200, { 'Content-Length': remoteBytes.length });
      return res.end(remoteBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: '2.40.0' });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, true);
  assert.equal(result.code, 'RESTORED');
  assert.equal(result.appVersion, '2.41.0');
  assert.equal(result.patchVersion, '2.41.0');
  assert.equal(result.fetchedFromRemote, true);
  assert.equal(result.releaseTag, 'v2.41.0');
  assert.equal(isLocalizedAsar(env.asarPath), true);
  assert.deepEqual(await fs.readFile(env.asarPath), remoteBytes);
  assert.deepEqual(await fs.readFile(path.join(env.resourcesDir, 'app.asar.bak')), env.initialClientBytes);
  const cached = await env.releaseManager.listFiles();
  assert.equal(cached.length, 1);
  assert.equal(cached[0].tag, 'v2.41.0');
  assert.equal(cached[0].sha256, sha256(remoteBytes));
});

test('fetchRemote 优先匹配同基线客户端的最新修订版 Release（如 v2.41.0.1 适配 2.41.0）并忽略预发布版', async t => {
  const revBytes = packedLocalized('2.41.0', 'hotfix-1');
  const baseBytes = packedLocalized('2.41.0', 'base');
  const preRelease = makeRelease(412, packedLocalized('2.41.0', 'beta'), { tag: 'v2.41.0-beta.1', prerelease: true });
  const unlabeledPreRelease = makeRelease(413, packedLocalized('2.41.0', 'rc'), { tag: 'v2.41.0.1-rc.1', prerelease: false });
  const revRelease = makeRelease(411, revBytes, { tag: 'v2.41.0.1' });
  const baseRelease = makeRelease(410, baseBytes, { tag: 'v2.41.0' });

  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [preRelease, unlabeledPreRelease, revRelease, baseRelease]);
    if (req.url === `${API}/411`) return sendJson(res, revRelease);
    if (req.url.endsWith('/v2.41.0.1/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': revBytes.length });
      return res.end(revBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, true);
  assert.equal(result.code, 'RESTORED');
  assert.equal(result.fetchedFromRemote, true);
  assert.equal(result.releaseTag, 'v2.41.0.1');
  assert.deepEqual(await fs.readFile(env.asarPath), revBytes);
});

test('fetchRemote 在 GitHub API 403 限流时自动回退网页通道并完成 SHA256SUMS.txt 校验与恢复', async t => {
  const remoteBytes = packedLocalized('2.41.0', 'web-fallback');
  const sumsText = `${sha256(remoteBytes)}  app.asar.ready\n`;
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <link rel="alternate" type="text/html" href="https://github.com/${REPO}/releases/tag/v2.41.0"/>
    <title>v2.41.0</title>
    <updated>2026-12-13T00:00:00Z</updated>
  </entry>
</feed>`;
  const expandedHtml = `<ul>
  <li><a href="/${REPO}/releases/download/v2.41.0/app.asar.ready">app.asar.ready</a><span>1.2 KB</span></li>
  <li><a href="/${REPO}/releases/download/v2.41.0/SHA256SUMS.txt">SHA256SUMS.txt</a><span>100 Bytes</span></li>
</ul>`;

  const env = await createEnv(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      return sendJson(res, { message: 'API rate limit exceeded' }, 403, { 'x-ratelimit-remaining': '0' });
    }
    if (req.url === `/${REPO}/releases.atom`) {
      res.writeHead(200, { 'Content-Type': 'application/atom+xml' });
      return res.end(atomXml);
    }
    if (req.url === `/${REPO}/releases/expanded_assets/v2.41.0`) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(expandedHtml);
    }
    if (req.url === `/${REPO}/releases/download/v2.41.0/SHA256SUMS.txt`) {
      res.writeHead(200, { 'Content-Length': Buffer.byteLength(sumsText) });
      return res.end(sumsText);
    }
    if (req.url === `/${REPO}/releases/download/v2.41.0/app.asar.ready`) {
      res.writeHead(200, { 'Content-Length': remoteBytes.length });
      return res.end(remoteBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: '2.40.0' });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, true);
  assert.equal(result.code, 'RESTORED');
  assert.equal(result.fetchedFromRemote, true);
  assert.equal(result.releaseTag, 'v2.41.0');
  assert.deepEqual(await fs.readFile(env.asarPath), remoteBytes);
});

test('fetchRemote 云端尚未适配目标版本时保持 VERSION_MISMATCH 安全拦截且不碰原文件', async t => {
  const relOld = makeRelease(400, packedLocalized('2.40.0'), { tag: 'v2.40.0' });

  for (const localReadyVersion of ['2.40.0', null]) {
    const env = await createEnv(t, (req, res) => {
      if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relOld]);
      res.writeHead(404);
      res.end();
    }, { clientVersion: '2.42.0', localReadyVersion });

    let stopped = false;
    const result = await executeAutoRestore({
      appDir: env.appDir,
      workspaceDir: env.workspaceDir,
      releaseManager: env.releaseManager,
      fetchRemote: true,
      isAppRunning: async () => { stopped = true; return false; }
    });

    assert.equal(result.success, false);
    assert.equal(result.code, 'VERSION_MISMATCH');
    assert.equal(result.remoteAttempted, true);
    assert.equal(result.remoteStatus, 'NOT_FOUND');
    assert.equal(stopped, false, '未命中匹配版本前不应触碰进程检测或停进程');
    assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
    assert.deepEqual(await fs.readdir(env.resourcesDir), ['app.asar']);
  }
});

test('fetchRemote 下载到标签与包内 package.json 版本不符的归档时严格拦截', async t => {
  const mislabeledBytes = packedLocalized('2.40.0', 'wrong-inside');
  const relMislabeled = makeRelease(420, mislabeledBytes, { tag: 'v2.41.0' });

  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relMislabeled]);
    if (req.url === `${API}/420`) return sendJson(res, relMislabeled);
    if (req.url.endsWith('/v2.41.0/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': mislabeledBytes.length });
      return res.end(mislabeledBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, false);
  assert.equal(result.code, 'VERSION_MISMATCH');
  assert.equal(result.appVersion, '2.41.0');
  assert.equal(result.patchVersion, '2.40.0');
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
});

test('fetchRemote 遭遇 SHA-256 校验篡改时拒绝写入缓存并安全拦截', async t => {
  const expectedBytes = packedLocalized('2.41.0', 'expected');
  const tamperedBytes = packedLocalized('2.41.0', 'tampered');
  const relTampered = makeRelease(430, expectedBytes, { tag: 'v2.41.0', digest: sha256(expectedBytes) });
  relTampered.assets[0].size = tamperedBytes.length;

  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relTampered]);
    if (req.url === `${API}/430`) return sendJson(res, relTampered);
    if (req.url.endsWith('/v2.41.0/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': tamperedBytes.length });
      return res.end(tamperedBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, false);
  assert.equal(result.code, 'REMOTE_FETCH_FAILED');
  assert.equal(result.remoteAttempted, true);
  assert.equal(result.remoteStatus, 'FETCH_FAILED');
  assert.match(result.remoteError, /SHA256/);
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);
  assert.deepEqual(await env.releaseManager.listFiles(), []);
});

test('fetchRemote 在离线断网环境下优雅降级并保持安全拦截', async t => {
  // 1. 有本地旧包时仍返回 VERSION_MISMATCH，并附带 remoteError 说明
  const envWithOld = await createEnv(t, null, { clientVersion: '2.41.0', localReadyVersion: '2.40.0' });
  const resOld = await executeAutoRestore({
    appDir: envWithOld.appDir,
    workspaceDir: envWithOld.workspaceDir,
    releaseManager: envWithOld.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resOld.success, false);
  assert.equal(resOld.code, 'VERSION_MISMATCH');
  assert.equal(resOld.remoteAttempted, true);
  assert.equal(resOld.remoteStatus, 'FETCH_FAILED');
  assert.ok(resOld.remoteError);
  assert.deepEqual(await fs.readFile(envWithOld.asarPath), envWithOld.initialClientBytes);

  // 2. 本地无包时返回 REMOTE_FETCH_FAILED（CLI 映射为退出码 2）
  const envNoLocal = await createEnv(t, null, { clientVersion: '2.41.0', localReadyVersion: null });
  const resNoLocal = await executeAutoRestore({
    appDir: envNoLocal.appDir,
    workspaceDir: envNoLocal.workspaceDir,
    releaseManager: envNoLocal.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resNoLocal.success, false);
  assert.equal(resNoLocal.code, 'REMOTE_FETCH_FAILED');
  assert.equal(resNoLocal.remoteAttempted, true);
  assert.equal(resNoLocal.remoteStatus, 'FETCH_FAILED');
  assert.deepEqual(await fs.readFile(envNoLocal.asarPath), envNoLocal.initialClientBytes);
});

test('fetchRemote 支持跨页查找历史匹配 Release 并在包体无法解析版本时安全拦截', async t => {
  // 1. 跨页查找（page 1 未命中，经 Link rel="next" 翻至 page 2 命中）
  const page2Bytes = packedLocalized('2.35.0', 'page2');
  const relPage1 = makeRelease(400, packedLocalized('2.40.0'), { tag: 'v2.40.0' });
  const relPage2 = makeRelease(350, page2Bytes, { tag: 'v2.35.0' });

  const envPaged = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) {
      return sendJson(res, [relPage1], 200, { Link: '<https://api.github.com/next>; rel="next"' });
    }
    if (req.url === `${API}?per_page=20&page=2`) {
      return sendJson(res, [relPage2]);
    }
    if (req.url === `${API}/350`) return sendJson(res, relPage2);
    if (req.url.endsWith('/v2.35.0/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': page2Bytes.length });
      return res.end(page2Bytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.35.0', localReadyVersion: null });

  const resPaged = await executeAutoRestore({
    appDir: envPaged.appDir,
    workspaceDir: envPaged.workspaceDir,
    releaseManager: envPaged.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resPaged.success, true);
  assert.equal(resPaged.code, 'RESTORED');
  assert.equal(resPaged.releaseTag, 'v2.35.0');
  assert.deepEqual(await fs.readFile(envPaged.asarPath), page2Bytes);

  // 2. 校验和正确但内容为损坏非 ASAR 归档时无法读取版本，必须拦截且返回 REMOTE_FETCH_FAILED
  const invalidAsar = Buffer.from('not-a-valid-asar-archive');
  const relCorrupt = makeRelease(440, invalidAsar, { tag: 'v2.41.0' });
  const envCorrupt = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relCorrupt]);
    if (req.url === `${API}/440`) return sendJson(res, relCorrupt);
    if (req.url.endsWith('/v2.41.0/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': invalidAsar.length });
      return res.end(invalidAsar);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null });

  const resCorrupt = await executeAutoRestore({
    appDir: envCorrupt.appDir,
    workspaceDir: envCorrupt.workspaceDir,
    releaseManager: envCorrupt.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(resCorrupt.success, false);
  assert.equal(resCorrupt.code, 'REMOTE_FETCH_FAILED');
  assert.equal(resCorrupt.remoteStatus, 'VERIFY_FAILED');
  assert.deepEqual(await fs.readFile(envCorrupt.asarPath), envCorrupt.initialClientBytes);
});

test('fetchRemote 同页存在逆序列表 [v2.41.0, v2.41.0.1] 时按语义版本降序选最高修订版并拒绝 +build 元数据标签', async t => {
  const revBytes = packedLocalized('2.41.0', 'rev-1');
  const baseBytes = packedLocalized('2.41.0', 'base-0');
  const buildMetaRelease = makeRelease(452, packedLocalized('2.41.0', 'build-meta'), { tag: 'v2.41.0.2+build1' });
  const baseRelease = makeRelease(450, baseBytes, { tag: 'v2.41.0' });
  const revRelease = makeRelease(451, revBytes, { tag: 'v2.41.0.1' });

  const env = await createEnv(t, (req, res) => {
    // 刻意将旧版 v2.41.0 排在修订版 v2.41.0.1 之前（模拟 Atom updated 排序或编辑旧版说明后重排）
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [buildMetaRelease, baseRelease, revRelease]);
    if (req.url === `${API}/451`) return sendJson(res, revRelease);
    if (req.url.endsWith('/v2.41.0.1/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': revBytes.length });
      return res.end(revBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null });

  const result = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });

  assert.equal(result.success, true);
  assert.equal(result.code, 'RESTORED');
  assert.equal(result.releaseTag, 'v2.41.0.1');
  assert.deepEqual(await fs.readFile(env.asarPath), revBytes);
});

test('fetchRemote 默认遵守外部 writeLock，仅显式传 ignoreWriteLock: true 时放行', async t => {
  const remoteBytes = packedLocalized('2.41.0', 'lock-check');
  const relMatch = makeRelease(460, remoteBytes, { tag: 'v2.41.0' });
  let locked = true;
  const fakeWriteLock = { isLocked: () => locked };

  const env = await createEnv(t, (req, res) => {
    if (req.url === `${API}?per_page=20&page=1`) return sendJson(res, [relMatch]);
    if (req.url === `${API}/460`) return sendJson(res, relMatch);
    if (req.url.endsWith('/v2.41.0/app.asar.ready')) {
      res.writeHead(200, { 'Content-Length': remoteBytes.length });
      return res.end(remoteBytes);
    }
    res.writeHead(404);
    res.end();
  }, { clientVersion: '2.41.0', localReadyVersion: null, writeLock: fakeWriteLock });

  const blocked = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    isAppRunning: async () => false
  });
  assert.equal(blocked.success, false);
  assert.equal(blocked.code, 'REMOTE_FETCH_FAILED');
  assert.match(blocked.remoteError, /正在进行/);
  assert.deepEqual(await fs.readFile(env.asarPath), env.initialClientBytes);

  const allowed = await executeAutoRestore({
    appDir: env.appDir,
    workspaceDir: env.workspaceDir,
    releaseManager: env.releaseManager,
    fetchRemote: true,
    ignoreWriteLock: true,
    isAppRunning: async () => false
  });
  assert.equal(allowed.success, true);
  assert.equal(allowed.code, 'RESTORED');
  assert.deepEqual(await fs.readFile(env.asarPath), remoteBytes);
});
