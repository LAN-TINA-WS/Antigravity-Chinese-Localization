'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { createReleaseManager } = require('../release-manager');

const REPO = 'antigravity-cn-community/Antigravity-Chinese-Localization';
const API = `/repos/${REPO}/releases`;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function makeRelease(id, bytes, { tag = `v${id}`, assetName = 'app.asar.ready', digest = sha256(bytes) } = {}) {
  return { id, tag_name: tag, name: `Release ${id}`, published_at: '2026-10-15T00:00:00Z',
    draft: false, prerelease: false, html_url: `https://github.com/${REPO}/releases/tag/${tag}`, body: 'Release notes',
    assets: [{ name: assetName, size: bytes.length, digest: digest ? `sha256:${digest}` : null,
      browser_download_url: `https://github.com/${REPO}/releases/download/v${id}/${assetName}` }] };
}

function json(res, value, headers = {}) {
  res.writeHead(200, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(value));
}

async function fixture(t, serve, options = {}) {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'antigravity-release-test-'));
  const upstream = http.createServer((req, res) => {
    Promise.resolve(serve(req, res)).catch(error => {
      if (!res.headersSent) res.writeHead(500);
      res.end(error.message);
    });
  });
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve));
  const upstreamPort = upstream.address().port;
  // The production URL validator still runs. Only transport is mapped to this
  // isolated mock HTTP server; no request reaches GitHub or an installed app.
  const manager = createReleaseManager({ workspaceDir, requestTimeoutMs: options.requestTimeoutMs || 1000,
    githubToken: options.githubToken !== undefined ? options.githubToken : '',
    request(url, config, callback) {
      assert.equal(url.protocol, 'https:');
      return http.request({ host: '127.0.0.1', port: upstreamPort, path: url.pathname + url.search,
        headers: { ...config.headers, 'x-test-host': url.hostname } }, callback);
    } });
  const app = http.createServer((req, res) => {
    if (!manager.handleRequest(req, res)) { res.writeHead(404); res.end('{}'); }
  });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const port = app.address().port;
  t.after(async () => {
    upstream.closeAllConnections();
    app.closeAllConnections();
    await Promise.all([new Promise(resolve => upstream.close(resolve)), new Promise(resolve => app.close(resolve))]);
    const resolved = path.resolve(workspaceDir);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.match(path.basename(resolved), /^antigravity-release-test-/);
    await fs.rm(resolved, { recursive: true, force: true });
  });
  async function call(route, method = 'GET', body, origin) {
    return new Promise((resolve, reject) => {
      const headers = {};
      const payload = body === undefined ? undefined : JSON.stringify(body);
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        headers['Content-Length'] = Buffer.byteLength(payload);
      }
      if (origin !== undefined) headers.Origin = origin;
      const req = http.request({ host: '127.0.0.1', port, path: route, method, headers }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }); }
          catch (error) { reject(error); }
        });
      });
      req.on('error', reject);
      req.end(payload);
    });
  }
  async function waitFor(predicate) {
    const end = Date.now() + 5000;
    do {
      const state = (await call('/api/release-download')).body.download;
      if (predicate(state)) return state;
      await new Promise(resolve => setTimeout(resolve, 10));
    } while (Date.now() < end);
    throw new Error('Download did not reach the expected state');
  }
  return { call, waitFor, workspaceDir, port, manager };
}

test('release list filters drafts, prefers ready, supports fallback and caches pagination', async t => {
  let requests = 0;
  const bytes = Buffer.from('archive');
  const ready = makeRelease(1, bytes);
  ready.assets.unshift({ ...ready.assets[0], name: 'app.asar' });
  const fallback = makeRelease(2, bytes, { assetName: 'app.asar', digest: null });
  const draft = { ...makeRelease(3, bytes), draft: true };
  const unrelated = { ...makeRelease(4, bytes), assets: [{ name: 'default.zip' }] };
  const f = await fixture(t, (req, res) => {
    requests++;
    assert.equal(req.url, `${API}?per_page=20&page=1`);
    assert.equal(req.headers['user-agent'], 'Antigravity-Chinese-Localization-Console');
    json(res, [ready, fallback, draft, unrelated], { Link: '<https://api.github.com/next>; rel="next"' });
  });
  const first = await f.call('/api/releases?page=1');
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.releases.map(item => [item.id, item.asset.name]), [[1, 'app.asar.ready'], [2, 'app.asar']]);
  assert.equal(first.body.releases[0].asset.sha256, sha256(bytes));
  assert.equal(first.body.releases[1].asset.sha256, null);
  assert.equal(first.body.hasMore, true);
  assert.equal(first.body.page, 1);
  await f.call('/api/releases');
  assert.equal(requests, 1);
  for (const page of ['0', '1.5', 'abc', '1001']) assert.equal((await f.call(`/api/releases?page=${page}`)).status, 400);
  assert.equal((await f.call('/not-managed')).status, 404);
});

test('streamed redirects, checksum fallback, hash reuse and explicit deletion retain other versions', async t => {
  const oldBytes = Buffer.from('old release bytes'.repeat(200));
  const newBytes = Buffer.from('new release bytes'.repeat(300));
  const oldRelease = makeRelease(101, oldBytes, { tag: '../../CON', digest: null });
  oldRelease.assets.push({ name: 'SHA256SUMS.txt', size: 200,
    browser_download_url: `https://github.com/${REPO}/releases/download/v101/SHA256SUMS.txt` });
  const newRelease = makeRelease(102, newBytes, { assetName: 'app.asar' });
  let payloadRequests = 0;
  const f = await fixture(t, (req, res) => {
    if (req.url === `${API}/101`) return json(res, oldRelease);
    if (req.url === `${API}/102`) return json(res, newRelease);
    if (req.url.endsWith('/SHA256SUMS.txt')) return res.end(`${'0'.repeat(64)}  app.asar\n${sha256(oldBytes)} *app.asar.ready\n`);
    if (req.headers['x-test-host'] === 'github.com') {
      res.writeHead(302, { Location: `https://release-assets.githubusercontent.com/payload/${req.url.includes('v101') ? '101' : '102'}` });
      return res.end();
    }
    payloadRequests++;
    const bytes = req.url.endsWith('101') ? oldBytes : newBytes;
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.write(bytes.subarray(0, 100));
    setTimeout(() => res.end(bytes.subarray(100)), 30);
  });
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 101, url: 'https://evil.invalid/ignored' })).status, 202);
  const oldState = await f.waitFor(state => state.status === 'completed');
  assert.equal(oldState.verified, true);
  assert.equal(oldState.sha256, sha256(oldBytes));
  assert.equal(oldState.percent, 100);
  assert.equal(oldState.receivedBytes, oldBytes.length);
  assert.equal(path.basename(oldState.path), 'app.asar.ready');
  assert.equal(path.dirname(path.dirname(oldState.path)), path.join(f.workspaceDir, 'downloads'));
  assert.deepEqual(await fs.readFile(oldState.path), oldBytes);
  assert.equal((await fs.readdir(path.dirname(oldState.path))).some(name => name.endsWith('.part')), false);
  await f.call('/api/release-download', 'POST', { releaseId: 102 });
  const newState = await f.waitFor(state => state.status === 'completed');
  let cached = (await f.call('/api/release-cache')).body.files;
  assert.equal(cached.length, 2);
  assert.deepEqual(await fs.readFile(oldState.path), oldBytes);
  await f.call('/api/release-download', 'POST', { releaseId: 102 });
  await f.waitFor(state => state.status === 'completed');
  assert.equal(payloadRequests, 2, 'a verified cache is hashed again and reused');
  const cachedAfterReuse = (await f.call('/api/release-cache')).body.files;
  assert.equal(cachedAfterReuse.find(item => item.releaseId === 102).downloadedAt, cached.find(item => item.releaseId === 102).downloadedAt);
  // Unknown files in a controlled directory must survive explicit cache deletion.
  const unrelatedFile = path.join(path.dirname(newState.path), 'keep-me.txt');
  await fs.writeFile(unrelatedFile, 'unrelated');
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: newState.cacheId })).status, 200);
  assert.equal(await fs.readFile(unrelatedFile, 'utf8'), 'unrelated');
  assert.equal((await f.call('/api/release-download')).body.download.status, 'idle');
  cached = (await f.call('/api/release-cache')).body.files;
  assert.equal(cached.length, 1);
  assert.equal(cached[0].releaseId, 101);
  assert.deepEqual(await fs.readFile(oldState.path), oldBytes);
});

test('single active download, same-cache delete conflict and cross-origin writes are rejected', async t => {
  const bytes = Buffer.from('concurrent payload');
  const release = makeRelease(201, bytes);
  let heldResponse;
  const f = await fixture(t, (req, res) => {
    if (req.url === `${API}/201`) return json(res, release);
    heldResponse = res;
  });
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 201 }, 'https://evil.example')).status, 403);
  const start = await f.call('/api/release-download', 'POST', { releaseId: 201 }, `http://127.0.0.1:${f.port}`);
  assert.equal(start.status, 202);
  const active = await f.waitFor(state => state.cacheId !== '');
  assert.equal(active.status, 'downloading');
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 202 })).status, 409);
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: active.cacheId })).status, 409);
  while (!heldResponse) await new Promise(resolve => setTimeout(resolve, 5));
  heldResponse.end(bytes);
  const completed = await f.waitFor(state => state.status === 'completed');
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: completed.cacheId }, 'null')).status, 403);
  assert.deepEqual(await fs.readFile(completed.path), bytes);
  for (const id of ['201', 0, -1, 1.5, '../../123', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal((await f.call('/api/release-download', 'POST', { releaseId: id })).status, 400);
  }
});

test('hash mismatch, missing checksums, failed streams, size limits and unsafe redirects never complete', async t => {
  const bytes = Buffer.from('expected payload');
  const releases = new Map();
  releases.set(301, makeRelease(301, bytes, { digest: '0'.repeat(64) }));
  releases.set(302, makeRelease(302, bytes, { digest: null }));
  releases.set(303, makeRelease(303, bytes));
  const tooLarge = makeRelease(304, bytes); tooLarge.assets[0].size = 129 * 1024 * 1024; releases.set(304, tooLarge);
  releases.set(305, makeRelease(305, bytes));
  releases.set(306, makeRelease(306, bytes));
  releases.set(307, makeRelease(307, bytes));
  const untrusted = makeRelease(308, bytes); untrusted.assets[0].browser_download_url = 'https://evil.example/file'; releases.set(308, untrusted);
  let loopRequests = 0;
  const f = await fixture(t, (req, res) => {
    if (req.url.startsWith(API)) {
      const release = releases.get(Number(req.url.split('/').pop()));
      if (!release) { res.writeHead(404); return res.end(); }
      return json(res, release);
    }
    if (req.url.includes('/v303/')) {
      res.writeHead(200, { 'Content-Length': bytes.length });
      res.write(bytes.subarray(0, 3));
      setTimeout(() => res.destroy(), 10);
      return;
    }
    if (req.url.includes('/v305/')) { res.writeHead(302, { Location: 'http://evil.example/asset' }); return res.end(); }
    if (req.url.includes('/v306/') || req.url === '/loop') {
      loopRequests++;
      res.writeHead(302, { Location: 'https://release-assets.githubusercontent.com/loop' }); return res.end();
    }
    if (req.url.includes('/v307/')) return res.end(Buffer.concat([bytes, Buffer.from('too many bytes')]));
    res.end(bytes);
  });
  for (const [id, message] of [[301, /SHA256/], [302, /校验信息/], [303, /aborted|中断|关闭/i],
    [304, /128 MB/], [305, /HTTPS/], [306, /重定向/], [307, /大小/], [308, /主机|指定仓库/], [999, /HTTP 404/]]) {
    assert.equal((await f.call('/api/release-download', 'POST', { releaseId: id })).status, 202);
    const state = await f.waitFor(value => value.status === 'failed');
    assert.equal(state.verified, false);
    assert.equal(state.path, '');
    assert.match(state.error, message);
    assert.equal((await f.call('/api/release-cache')).body.files.length, 0);
  }
  assert.ok(loopRequests <= 6);
  const directories = await fs.readdir(path.join(f.workspaceDir, 'downloads'));
  for (const directory of directories) {
    assert.deepEqual(await fs.readdir(path.join(f.workspaceDir, 'downloads', directory)), []);
  }
});

test('replaced assets preserve old downloads, tampered caches are rehashed, deletion cannot traverse or follow junctions', async t => {
  let bytes = Buffer.from('version one');
  let release = makeRelease(401, bytes);
  const f = await fixture(t, (req, res) => req.url === `${API}/401` ? json(res, release) : res.end(bytes));
  await f.call('/api/release-download', 'POST', { releaseId: 401 });
  const original = await f.waitFor(state => state.status === 'completed');
  bytes = Buffer.from('version two');
  release = makeRelease(401, bytes);
  await f.call('/api/release-download', 'POST', { releaseId: 401 });
  const replaced = await f.waitFor(state => state.status === 'completed');
  assert.notEqual(original.cacheId, replaced.cacheId);
  assert.equal((await f.call('/api/release-cache')).body.files.length, 2);
  assert.equal(await fs.readFile(original.path, 'utf8'), 'version one');
  await fs.writeFile(replaced.path, 'changed!!!');
  const damaged = (await f.call('/api/release-cache')).body.files.find(item => item.cacheId === replaced.cacheId);
  assert.equal(damaged.modified, true);
  assert.equal(damaged.size, Buffer.byteLength('changed!!!'));
  await f.call('/api/release-download', 'POST', { releaseId: 401 });
  const corrupt = await f.waitFor(state => state.status === 'failed');
  assert.match(corrupt.error, /校验失败/);
  assert.equal(await fs.readFile(replaced.path, 'utf8'), 'changed!!!');
  for (const cacheId of ['../outside', original.path, 'C:\\Windows', 'not-a-cache']) {
    assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId })).status, 400);
  }
  // Junctions work on Windows without symlink privilege. The target is another
  // isolated test directory, never the user's Antigravity installation.
  const outside = path.join(f.workspaceDir, 'outside');
  await fs.mkdir(outside);
  await fs.writeFile(path.join(outside, 'app.asar.ready'), 'keep outside');
  const fakeId = `release-safe-999-${'a'.repeat(64)}`;
  await fs.symlink(outside, path.join(f.workspaceDir, 'downloads', fakeId), process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: fakeId })).status, 400);
  assert.equal(await fs.readFile(path.join(outside, 'app.asar.ready'), 'utf8'), 'keep outside');
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: replaced.cacheId })).status, 200);
  assert.equal(await fs.readFile(original.path, 'utf8'), 'version one');
});

test('stalled metadata requests time out and become a failed download', async t => {
  const f = await fixture(t, () => {}, { requestTimeoutMs: 40 });
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 501 })).status, 202);
  const state = await f.waitFor(value => value.status === 'failed');
  assert.match(state.error, /超时/);
  assert.equal(state.verified, false);
});

test('download and explicit deletion share a write lock, including metadata-fetch time', async t => {
  const bytes = Buffer.from('write lock payload');
  let heldMetadata;
  const f = await fixture(t, (req, res) => {
    if (req.url === `${API}/601`) return json(res, makeRelease(601, bytes));
    if (req.url === `${API}/602`) { heldMetadata = res; return; }
    res.end(bytes);
  });
  await f.call('/api/release-download', 'POST', { releaseId: 601 });
  const cached = await f.waitFor(state => state.status === 'completed');
  const unlink = fs.unlink;
  let releaseDeletion;
  let enteredDeletion;
  const releaseGate = new Promise(resolve => { releaseDeletion = resolve; });
  const enteredGate = new Promise(resolve => { enteredDeletion = resolve; });
  fs.unlink = async file => {
    if (file === cached.path) { enteredDeletion(); await releaseGate; }
    return unlink(file);
  };
  try {
    const deletion = f.call('/api/release-cache', 'DELETE', { cacheId: cached.cacheId });
    await enteredGate;
    assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 602 })).status, 409);
    releaseDeletion();
    assert.equal((await deletion).status, 200);
  } finally {
    releaseDeletion();
    fs.unlink = unlink;
  }
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 602 })).status, 202);
  const waiting = await f.waitFor(state => state.status === 'downloading');
  assert.equal(waiting.cacheId, '');
  assert.equal((await f.call('/api/release-cache', 'DELETE', { cacheId: cached.cacheId })).status, 409);
  while (!heldMetadata) await new Promise(resolve => setTimeout(resolve, 5));
  json(heldMetadata, makeRelease(602, bytes));
  const completed = await f.waitFor(state => state.status === 'completed');
  assert.deepEqual(await fs.readFile(completed.path), bytes);
});

test('a deleted main cache file is reported accurately even if metadata cleanup fails', async t => {
  const bytes = Buffer.from('cleanup payload');
  const f = await fixture(t, (req, res) => req.url === `${API}/701` ? json(res, makeRelease(701, bytes)) : res.end(bytes));
  await f.call('/api/release-download', 'POST', { releaseId: 701 });
  const cached = await f.waitFor(state => state.status === 'completed');
  const unlink = fs.unlink;
  fs.unlink = async file => {
    if (file === path.join(path.dirname(cached.path), 'download.json')) {
      const error = new Error('Mock permission failure');
      error.code = 'EACCES';
      throw error;
    }
    return unlink(file);
  };
  try {
    const deleted = await f.call('/api/release-cache', 'DELETE', { cacheId: cached.cacheId });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.success, true);
    assert.match(deleted.body.warning, /已删除.*元数据/);
    assert.equal((await f.call('/api/release-download')).body.download.status, 'idle');
    await assert.rejects(fs.stat(cached.path), { code: 'ENOENT' });
  } finally { fs.unlink = unlink; }
});

test('GitHub API 403 rate limit falls back to web atom and expanded assets for listing and verified downloads', async t => {
  const readyBytes = Buffer.from('web fallback ready asar payload'.repeat(50));
  const legacyBytes = Buffer.from('web fallback legacy asar payload'.repeat(40));
  const readyHash = sha256(readyBytes);
  const legacyHash = sha256(legacyBytes);
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <updated>2026-12-06T06:33:20Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/${REPO}/releases/tag/v2.38.0.1"/>
    <title>Antigravity v2.38.0.1 深度汉化补丁</title>
    <content type="html">&lt;h1&gt;发布说明&lt;/h1&gt;&lt;p&gt;修复 &amp;amp; 优化&lt;/p&gt;&lt;ul&gt;&lt;li&gt;第一项&lt;/li&gt;&lt;/ul&gt;</content>
  </entry>
  <entry>
    <updated>2026-12-04T03:37:18Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/${REPO}/releases/tag/v2.38.0-beta.1"/>
    <title>v2.38.0-beta.1</title>
    <content type="html">&lt;p&gt;Beta build&lt;/p&gt;</content>
  </entry>
  <entry>
    <updated>2026-12-01T00:00:00Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/${REPO}/releases/tag/v2.37.0"/>
    <title>Source only release</title>
    <content type="html">&lt;p&gt;No binary&lt;/p&gt;</content>
  </entry>
</feed>`;
  const assetsV238 = `<ul>
    <li><a href="/${REPO}/releases/download/v2.38.0.1/app.asar">app.asar</a><span>sha256:${readyHash}</span><span>8.56 MB</span></li>
    <li><a href="/${REPO}/releases/download/v2.38.0.1/app.asar.ready">app.asar.ready</a><span>sha256:${readyHash}</span><span>8.56 MB</span></li>
  </ul>`;
  const assetsBeta = `<ul>
    <li><a href="/${REPO}/releases/download/v2.38.0-beta.1/app.asar">app.asar</a><span>1.2 KB</span></li>
    <li><a href="/${REPO}/releases/download/v2.38.0-beta.1/SHA256SUMS.txt">SHA256SUMS.txt</a><span>200 Bytes</span></li>
  </ul>`;
  const assetsSourceOnly = `<ul>
    <li><a href="/${REPO}/archive/refs/tags/v2.37.0.zip">Source code (zip)</a></li>
  </ul>`;
  let payloadDownloads = 0;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, {
        'Content-Type': 'application/json',
        'x-ratelimit-limit': '60',
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': '1796544955'
      });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded for 1.2.3.4.' }));
    }
    if (req.url === `/${REPO}/releases.atom`) {
      res.writeHead(200, { 'Content-Type': 'application/atom+xml' });
      return res.end(atomXml);
    }
    if (req.url === `/${REPO}/releases/expanded_assets/v2.38.0.1`) return res.end(assetsV238);
    if (req.url === `/${REPO}/releases/expanded_assets/v2.38.0-beta.1`) return res.end(assetsBeta);
    if (req.url === `/${REPO}/releases/expanded_assets/v2.37.0`) return res.end(assetsSourceOnly);
    if (req.url === `/${REPO}/releases/download/v2.38.0-beta.1/SHA256SUMS.txt`) {
      return res.end(`${legacyHash}  app.asar\n`);
    }
    if (req.headers['x-test-host'] === 'github.com' && req.url.includes('/releases/download/')) {
      const target = req.url.includes('v2.38.0.1') ? 'ready' : 'legacy';
      res.writeHead(302, { Location: `https://release-assets.githubusercontent.com/payload/${target}` });
      return res.end();
    }
    payloadDownloads++;
    const payload = req.url.endsWith('ready') ? readyBytes : legacyBytes;
    res.writeHead(200, { 'Content-Length': payload.length });
    res.end(payload);
  });

  const listed = await f.call('/api/releases?page=1');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.source, 'web-fallback');
  assert.equal(listed.body.hasMore, false);
  assert.equal(listed.body.releases.length, 2);
  assert.equal(listed.body.releases[0].tag, 'v2.38.0.1');
  assert.equal(listed.body.releases[0].prerelease, false);
  assert.equal(listed.body.releases[0].asset.name, 'app.asar.ready');
  assert.equal(listed.body.releases[0].asset.sha256, readyHash);
  assert.match(listed.body.releases[0].body, /发布说明[\s\S]*修复 & 优化[\s\S]*- 第一项/);
  assert.equal(listed.body.releases[1].tag, 'v2.38.0-beta.1');
  assert.equal(listed.body.releases[1].prerelease, true);
  assert.equal(listed.body.releases[1].asset.name, 'app.asar');
  assert.equal(listed.body.releases[1].asset.sha256, null);

  // Download inline-digest release via web fallback and verify cache reuse.
  const firstId = listed.body.releases[0].id;
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: firstId })).status, 202);
  const readyState = await f.waitFor(state => state.status === 'completed');
  assert.equal(readyState.verified, true);
  assert.equal(readyState.sha256, readyHash);
  assert.equal(readyState.receivedBytes, readyBytes.length);
  assert.equal(readyState.totalBytes, readyBytes.length);
  assert.deepEqual(await fs.readFile(readyState.path), readyBytes);

  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: firstId })).status, 202);
  await f.waitFor(state => state.status === 'completed');
  assert.equal(payloadDownloads, 1, 'web fallback cache is reused when hash matches');

  // Download SHA256SUMS.txt fallback release.
  const secondId = listed.body.releases[1].id;
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: secondId })).status, 202);
  const legacyState = await f.waitFor(state => state.status === 'completed');
  assert.equal(legacyState.verified, true);
  assert.equal(legacyState.sha256, legacyHash);
  assert.deepEqual(await fs.readFile(legacyState.path), legacyBytes);
  assert.equal(payloadDownloads, 2);

  // Page 2 does not fabricate Atom results and surfaces the clear rate-limit error.
  const page2 = await f.call('/api/releases?page=2');
  assert.equal(page2.status, 502);
  assert.match(page2.body.error, /限流.*HTTP 403.*重置.*GITHUB_TOKEN/);
});

test('rate-limit errors include reset guidance when web fallback is unavailable', async t => {
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, {
        'Content-Type': 'application/json',
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': '1796544955'
      });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    res.writeHead(503);
    res.end('service unavailable');
  });
  const res = await f.call('/api/releases?page=1');
  assert.equal(res.status, 502);
  assert.match(res.body.error, /GitHub API 触发访问限流（HTTP 403，预计 \d{2}:\d{2}:\d{2} 重置）/);
  await assert.rejects(() => f.manager.checkLatestRelease(), /GitHub API 触发访问限流/);
});

test('checkLatestRelease falls back to releases/latest redirect on 403 and rejects untrusted redirects', async t => {
  let redirectLocation = `https://github.com/${REPO}/releases/tag/v2.38.0.1`;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases/latest`) {
      res.writeHead(302, { Location: redirectLocation });
      return res.end();
    }
    res.writeHead(404);
    res.end();
  });
  const latest = await f.manager.checkLatestRelease();
  assert.equal(latest.tag, 'v2.38.0.1');
  assert.equal(latest.source, 'web-fallback');
  assert.equal(latest.releaseUrl, `https://github.com/${REPO}/releases/tag/v2.38.0.1`);

  // Untrusted redirect host must be rejected even on web fallback.
  redirectLocation = 'https://evil.example/releases/tag/v9.9.9';
  const fBad = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    res.writeHead(302, { Location: redirectLocation });
    res.end();
  });
  await assert.rejects(() => fBad.manager.checkLatestRelease(), /限流/);
});

test('optional githubToken is sent only to api.github.com and never leaked to download or web hosts', async t => {
  const bytes = Buffer.from('token isolation payload');
  const seenAuth = [];
  const f = await fixture(t, (req, res) => {
    seenAuth.push({ host: req.headers['x-test-host'], path: req.url, auth: req.headers.authorization || null });
    if (req.url === `${API}/801`) return json(res, makeRelease(801, bytes));
    if (req.headers['x-test-host'] === 'github.com') {
      res.writeHead(302, { Location: 'https://release-assets.githubusercontent.com/payload/801' });
      return res.end();
    }
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.end(bytes);
  }, { githubToken: 'ghp_test_only_token_123' });

  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 801 })).status, 202);
  const done = await f.waitFor(state => state.status === 'completed');
  assert.equal(done.verified, true);
  assert.equal(seenAuth.length, 3);
  assert.equal(seenAuth[0].host, 'api.github.com');
  assert.equal(seenAuth[0].auth, 'Bearer ghp_test_only_token_123');
  assert.equal(seenAuth[1].host, 'github.com');
  assert.equal(seenAuth[1].auth, null);
  assert.equal(seenAuth[2].host, 'release-assets.githubusercontent.com');
  assert.equal(seenAuth[2].auth, null);
});

test('Atom web fallback handles text/cdata/xhtml content without double decoding, multi-link entries and uppercase hex entities', async t => {
  const bytes = Buffer.from('atom edge case payload');
  const digest = sha256(bytes);
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry xml:lang="en">
    <updated>2026-12-06T03:00:00Z</updated>
    <link rel="self" href="https://github.com/${REPO}/releases.atom"/>
    <link rel="alternate" type="text/html" href='https://github.com/${REPO.toLowerCase()}/releases/tag/v2.39.0/'/>
    <title>Fix &#X27;text&#x27; &amp; entities</title>
    <content type="text">Fix a &lt; b &amp;amp; c &gt; d</content>
  </entry>
  <entry>
    <updated>2026-12-06T02:00:00Z</updated>
    <link rel="alternate" href="https://github.com/${REPO}/releases/tag/v2.39.1"/>
    <title>CDATA release</title>
    <content type="html"><![CDATA[<p>修复 &amp; 优化 &lt;tag&gt;</p>]]></content>
  </entry>
  <entry>
    <updated>2026-12-06T01:00:00Z</updated>
    <link rel="alternate" href="https://github.com/${REPO}/releases/tag/v2.39.2"/>
    <title>XHTML release</title>
    <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>a &lt; b &amp;amp; c</p></div></content>
  </entry>
</feed>`;
  const assetsFor = tag => `<ul>
    <li>
      <a href="#icon">icon</a>
      <a href='/${REPO.toLowerCase()}/releases/download/${tag}/app.asar.ready'>app.asar.ready</a>
      <span>sha256:${digest}</span>
      <span>1,024 Bytes</span>
    </li>
    <li>
      <a href="/${REPO}/releases/download/${tag}/app.asar">app.asar</a>
      <span>1 Byte</span>
    </li>
  </ul><div>footer sha256:${'f'.repeat(64)} 999 MB</div>`;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    const m = /^\/[^/]+\/[^/]+\/releases\/expanded_assets\/([^/?]+)$/.exec(req.url);
    if (m) return res.end(assetsFor(decodeURIComponent(m[1])));
    res.writeHead(404);
    res.end();
  });

  const listed = await f.call('/api/releases?page=1');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.releases.length, 3);
  assert.equal(listed.body.releases[0].name, "Fix 'text' & entities");
  assert.equal(listed.body.releases[0].body, 'Fix a < b &amp; c > d');
  assert.equal(listed.body.releases[0].asset.size, 1024);
  assert.equal(listed.body.releases[0].asset.sha256, digest);
  assert.equal(listed.body.releases[1].body, '修复 & 优化 <tag>');
  assert.equal(listed.body.releases[2].body, 'a < b &amp; c');
});

test('expanded_assets isolates li boundaries, parses singular Byte/IEC sizes and rejects 65-char fake digests', async t => {
  const bytes = Buffer.from('li boundary payload');
  const realHash = sha256(bytes);
  const atomXml = `<feed><entry>
    <updated>2026-12-06T00:00:00Z</updated>
    <link href="https://github.com/${REPO}/releases/tag/v2.39.3"/>
    <title>v2.39.3</title>
  </entry></feed>`;
  const html = `<ul>
    <li>
      <a href="/${REPO}/releases/download/v2.39.3/app.asar.ready">app.asar.ready</a>
      <span>sha256:${'a'.repeat(65)}</span>
      <span>2.5 MiB</span>
    </li>
    <li>
      <a href="/${REPO}/releases/download/v2.39.3/SHA256SUMS.txt">SHA256SUMS.txt</a>
      <span>1 Byte</span>
    </li>
  </ul><div>sha256:${'b'.repeat(64)} 99 GB</div>`;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url === `/${REPO}/releases/expanded_assets/v2.39.3`) return res.end(html);
    if (req.url.endsWith('/SHA256SUMS.txt')) return res.end(`${realHash}  app.asar.ready\n`);
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.end(bytes);
  });

  const listed = await f.call('/api/releases?page=1');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.releases[0].asset.sha256, null, '65-char hex must not be truncated into a valid sha256');
  assert.equal(listed.body.releases[0].asset.size, Math.round(2.5 * 1024 * 1024));
  // Download must fall back to SHA256SUMS.txt rather than using leaked footer digest.
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: listed.body.releases[0].id })).status, 202);
  const done = await f.waitFor(state => state.status === 'completed');
  assert.equal(done.sha256, realHash);
});

test('checkLatestRelease handles canonical redirect chains, lowercase repo path, trailing slash and non-redirect 200 safely', async t => {
  let latestStep = 0;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url.toLowerCase() === `/${REPO.toLowerCase()}/releases/latest`) {
      latestStep++;
      if (latestStep === 1) {
        res.writeHead(301, { Location: `https://github.com/${REPO.toLowerCase()}/releases/latest` });
        return res.end();
      }
      res.writeHead(302, { Location: `/${REPO.toLowerCase()}/releases/tag/v2.39.4/` });
      return res.end();
    }
    res.writeHead(404);
    res.end();
  });
  const latest = await f.manager.checkLatestRelease();
  assert.equal(latest.tag, 'v2.39.4');
  assert.equal(latest.source, 'web-fallback');
  assert.equal(latestStep, 2);

  // HTTP 200 on releases/latest must destroy response without hanging and surface original rate-limit error.
  let closed200 = false;
  const f200 = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    res.on('close', () => { closed200 = true; });
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.write('<html>not a redirect</html>');
  });
  await assert.rejects(() => f200.manager.checkLatestRelease(), /限流/);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(closed200, true, 'non-redirect 200 stream must be destroyed');
});

test('resolveReleaseForDownload recovers evicted synthetic web-fallback IDs on API 404 and falls back to API by tag on web outage', async t => {
  const bytes = Buffer.from('recovered synthetic release payload');
  const digest = sha256(bytes);
  const tag = 'v2.39.5';
  const atomXml = `<feed><entry>
    <updated>2026-12-06T00:00:00Z</updated>
    <link href="https://github.com/${REPO}/releases/tag/${tag}"/>
    <title>${tag}</title>
  </entry></feed>`;
  const assetsHtml = `<ul><li><a href="/${REPO}/releases/download/${tag}/app.asar.ready">app.asar.ready</a><span>sha256:${digest}</span><span>1 KB</span></li></ul>`;

  // Obtain the deterministic synthetic web release ID from a first manager, then download on a fresh manager
  // whose knownReleasesById is empty while API is healthy (returns 404 for the synthetic ID).
  let apiRateLimited = true;
  let webAssetsFail = false;
  const serve = (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      if (apiRateLimited) {
        res.writeHead(403, { 'x-ratelimit-remaining': '0' });
        return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
      }
      if (req.url === `${API}/tags/${tag}`) {
        return json(res, makeRelease(777, bytes, { tag, digest }));
      }
      res.writeHead(404);
      return res.end(JSON.stringify({ message: 'Not Found' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url === `/${REPO}/releases/expanded_assets/${tag}`) {
      if (webAssetsFail) { res.writeHead(503); return res.end('down'); }
      return res.end(assetsHtml);
    }
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.end(bytes);
  };
  const f1 = await fixture(t, serve);
  const listed = await f1.call('/api/releases?page=1');
  const syntheticId = listed.body.releases[0].id;

  // Scenario A: fresh instance (empty cache), API healthy -> 404 on /releases/<syntheticId>, recovers via Atom!
  apiRateLimited = false;
  const f2 = await fixture(t, serve);
  assert.equal((await f2.call('/api/release-download', 'POST', { releaseId: syntheticId })).status, 202);
  const recovered = await f2.waitFor(state => state.status === 'completed');
  assert.equal(recovered.verified, true);
  assert.equal(recovered.sha256, digest);

  // Scenario B: f1 has known.webFallback=true, expanded_assets temporarily fails (503), API by tag recovers!
  webAssetsFail = true;
  assert.equal((await f1.call('/api/release-download', 'POST', { releaseId: syntheticId })).status, 202);
  const apiRecovered = await f1.waitFor(state => state.status === 'completed');
  assert.equal(apiRecovered.verified, true);
  assert.equal(apiRecovered.sha256, digest);
});

test('web fallback list surfaces rate-limit error when partial asset failures leave zero releases', async t => {
  const atomXml = `<feed>
    <entry><updated>2026-12-06T00:00:00Z</updated><link href="https://github.com/${REPO}/releases/tag/v1.0.0"/><title>source only</title></entry>
    <entry><updated>2026-12-05T00:00:00Z</updated><link href="https://github.com/${REPO}/releases/tag/v1.0.1"/><title>binary failed</title></entry>
  </feed>`;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url.endsWith('/v1.0.0')) return res.end('<ul><li><a href="/other/source.zip">Source</a></li></ul>');
    res.writeHead(503);
    res.end('down');
  });
  const res = await f.call('/api/releases?page=1');
  assert.equal(res.status, 502);
  assert.match(res.body.error, /限流/);
});

test('exactSize=false handles chunked unknown-size indeterminate progress and rounded-down HTML size cleanly', async t => {
  const bytes = Buffer.from('chunked web fallback payload without content-length header!!');
  const digest = sha256(bytes);
  const atomXml = `<feed>
    <entry><updated>2026-12-06T00:00:00Z</updated><link href="https://github.com/${REPO}/releases/tag/v2.40.0"/><title>no size</title></entry>
    <entry><updated>2026-12-05T00:00:00Z</updated><link href="https://github.com/${REPO}/releases/tag/v2.40.1"/><title>small size</title></entry>
  </feed>`;
  let heldRes;
  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url.endsWith('/expanded_assets/v2.40.0')) {
      return res.end(`<ul><li><a href="/${REPO}/releases/download/v2.40.0/app.asar.ready">app.asar.ready</a><span>sha256:${digest}</span></li></ul>`);
    }
    if (req.url.endsWith('/expanded_assets/v2.40.1')) {
      return res.end(`<ul><li><a href="/${REPO}/releases/download/v2.40.1/app.asar.ready">app.asar.ready</a><span>sha256:${digest}</span><span>10 Bytes</span></li></ul>`);
    }
    // Chunked transfer: deliberately omit Content-Length
    res.writeHead(200, { 'Transfer-Encoding': 'chunked' });
    res.write(bytes.subarray(0, 20));
    heldRes = res;
  });

  const listed = await f.call('/api/releases?page=1');
  const noSizeId = listed.body.releases.find(r => r.tag === 'v2.40.0').id;
  const smallSizeId = listed.body.releases.find(r => r.tag === 'v2.40.1').id;

  // 1) No HTML size & no Content-Length -> indeterminate percent=null while streaming.
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: noSizeId })).status, 202);
  const mid1 = await f.waitFor(s => s.status === 'downloading' && s.receivedBytes >= 20);
  assert.equal(mid1.percent, null);
  heldRes.end(bytes.subarray(20));
  const done1 = await f.waitFor(s => s.status === 'completed');
  assert.equal(done1.percent, 100);
  assert.equal(done1.totalBytes, bytes.length);

  // 2) Rounded-down HTML size (10 Bytes) < streamed 20 Bytes -> totalBytes adjusts to >= receivedBytes.
  heldRes = null;
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: smallSizeId })).status, 202);
  const mid2 = await f.waitFor(s => s.status === 'downloading' && s.receivedBytes >= 20);
  assert.ok(mid2.totalBytes >= mid2.receivedBytes, 'totalBytes must not stay below receivedBytes');
  heldRes.end(bytes.subarray(20));
  const done2 = await f.waitFor(s => s.status === 'completed');
  assert.equal(done2.totalBytes, bytes.length);
  assert.equal(done2.verified, true);
});

test('invalid githubToken chars are ignored and expired 401 token retries anonymously with web fallback', async t => {
  const bytes = Buffer.from('401 retry payload');
  const seenAuth = [];
  const f = await fixture(t, (req, res) => {
    seenAuth.push(req.headers.authorization || null);
    if (req.headers.authorization) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ message: 'Bad credentials' }));
    }
    json(res, [makeRelease(901, bytes)]);
  }, { githubToken: 'ghp_expired_token_xyz' });

  const listed = await f.call('/api/releases?page=1');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.releases.length, 1);
  assert.deepEqual(seenAuth, ['Bearer ghp_expired_token_xyz', null]);

  // Token containing invalid header characters (zero-width space / whitespace) must be ignored cleanly.
  const seenBadTokenAuth = [];
  const fBad = await fixture(t, (req, res) => {
    seenBadTokenAuth.push(req.headers.authorization || null);
    json(res, [makeRelease(902, bytes)]);
  }, { githubToken: 'ghp_bad\u200btoken' });
  const listedBad = await fBad.call('/api/releases?page=1');
  assert.equal(listedBad.status, 200);
  assert.deepEqual(seenBadTokenAuth, [null]);

  // Expired 401 token -> anonymous retry hits 403 with oversized (>8KB) body -> falls back to web atom!
  const atomXml = `<feed><entry><updated>2026-12-06T00:00:00Z</updated><link href="https://github.com/${REPO}/releases/tag/v2.41.0"/><title>v2.41.0</title></entry></feed>`;
  const assetsHtml = `<ul><li><a href="/${REPO}/releases/download/v2.41.0/app.asar.ready">app.asar.ready</a><span>sha256:${sha256(bytes)}</span><span>1 KB</span></li></ul>`;
  const f401ToWeb = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      if (req.headers.authorization) {
        res.writeHead(401);
        return res.end('Bad credentials');
      }
      res.writeHead(403, { 'Content-Type': 'text/plain', 'x-ratelimit-remaining': '0' });
      res.write('rate limit ' + 'x'.repeat(16384));
      return res.end();
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url === `/${REPO}/releases/expanded_assets/v2.41.0`) return res.end(assetsHtml);
    res.writeHead(404);
    res.end();
  }, { githubToken: 'ghp_expired_for_web_fallback' });
  const fallbackRes = await f401ToWeb.call('/api/releases?page=1');
  assert.equal(fallbackRes.status, 200);
  assert.equal(fallbackRes.body.source, 'web-fallback');
  assert.equal(fallbackRes.body.releases[0].tag, 'v2.41.0');
});

test('DELETE /api/release-download clears completed state while keeping cache, rejects active download (409) and cross-origin (403)', async t => {
  const bytes = Buffer.from('dismissable download payload');
  let heldRes = null;
  const f = await fixture(t, (req, res) => {
    if (req.url === `${API}/950`) return json(res, makeRelease(950, bytes));
    if (req.url === `${API}/951`) return json(res, makeRelease(951, bytes));
    if (req.url.includes('/v951/')) { heldRes = res; return; }
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.end(bytes);
  });

  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 950 })).status, 202);
  const done = await f.waitFor(s => s.status === 'completed');
  assert.equal((await f.call('/api/release-download', 'DELETE', undefined, 'https://evil.example')).status, 403);
  const cleared = await f.call('/api/release-download', 'DELETE');
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.success, true);
  assert.equal(cleared.body.download.status, 'idle');
  assert.equal((await f.call('/api/release-download')).body.download.status, 'idle');
  // Disk cache file must remain intact.
  const cached = (await f.call('/api/release-cache')).body.files;
  assert.equal(cached.length, 1);
  assert.equal(cached[0].cacheId, done.cacheId);

  // Active download cannot be cleared via DELETE (409).
  assert.equal((await f.call('/api/release-download', 'POST', { releaseId: 951 })).status, 202);
  await f.waitFor(s => s.status === 'downloading');
  assert.equal((await f.call('/api/release-download', 'DELETE')).status, 409);
  while (!heldRes) await new Promise(r => setTimeout(r, 5));
  heldRes.end(bytes);
  await f.waitFor(s => s.status === 'completed');
});

test('SHA256SUMS.txt handles UTF-8 BOM and single ./ prefix while rejecting subdirectories, and withCachedFile maps missing cache to 404', async t => {
  const bytes = Buffer.from('checksum edge payload');
  const hash = sha256(bytes);
  const cases = [
    [960, `\uFEFF${hash}  app.asar.ready\n`, true],
    [961, `${hash}  ./app.asar.ready\n`, true],
    [962, `SHA256 (./app.asar.ready) = ${hash}\n`, true],
    [963, `${hash}  sub/app.asar.ready\n`, false],
    [964, `${hash}  ././app.asar.ready\n`, false],
  ];
  const sumsById = new Map(cases.map(([id, text]) => [id, text]));
  const f = await fixture(t, (req, res) => {
    const relMatch = /\/releases\/(\d+)$/.exec(req.url);
    if (relMatch) {
      const id = Number(relMatch[1]);
      const rel = makeRelease(id, bytes, { digest: null });
      rel.assets.push({
        name: 'SHA256SUMS.txt',
        size: Buffer.byteLength(sumsById.get(id)),
        browser_download_url: `https://github.com/${REPO}/releases/download/v${id}/SHA256SUMS.txt`,
      });
      return json(res, rel);
    }
    const sumsMatch = /\/v(\d+)\/SHA256SUMS\.txt$/.exec(req.url);
    if (sumsMatch) {
      res.writeHead(200);
      return res.end(sumsById.get(Number(sumsMatch[1])));
    }
    res.writeHead(200, { 'Content-Length': bytes.length });
    res.end(bytes);
  });

  for (const [id, _text, shouldSucceed] of cases) {
    assert.equal((await f.call('/api/release-download', 'POST', { releaseId: id })).status, 202);
    const done = await f.waitFor(s => s.status === 'completed' || s.status === 'failed');
    assert.equal(done.status, shouldSucceed ? 'completed' : 'failed', `case release ${id}`);
  }

  // withCachedFile on a non-existent cacheId maps ENOENT cleanly to 404 '缓存不存在'
  const missingId = `release-v9.9.9-999-${'b'.repeat(64)}`;
  await assert.rejects(
    () => f.manager.withCachedFile(missingId, async () => 'unreachable'),
    err => err && err.statusCode === 404 && err.message === '缓存不存在'
  );
});

test('http-security enforces expectedPort when port is omitted/empty and requires canonical Origin', () => {
  const { isValidLoopbackHostHeader, verifySameOriginAndToken } = require('../src/http-security');

  assert.equal(isValidLoopbackHostHeader('127.0.0.1:3388', 3388), true);
  assert.equal(isValidLoopbackHostHeader('localhost:3388', 3388), true);
  assert.equal(isValidLoopbackHostHeader('[::1]:3388', 3388), true);
  assert.equal(isValidLoopbackHostHeader('localhost', 80), true);
  assert.equal(isValidLoopbackHostHeader('localhost:80', 80), true);

  assert.equal(isValidLoopbackHostHeader('localhost', 3388), false);
  assert.equal(isValidLoopbackHostHeader('127.0.0.1', 3388), false);
  assert.equal(isValidLoopbackHostHeader('[::1]', 3388), false);
  assert.equal(isValidLoopbackHostHeader('localhost:', 3388), false);
  assert.equal(isValidLoopbackHostHeader('[::1]:', 3388), false);
  assert.equal(isValidLoopbackHostHeader('localhost:', 80), false);

  assert.throws(
    () => verifySameOriginAndToken({ headers: { host: 'localhost', origin: 'http://localhost' } }, { expectedPort: 3388 }),
    err => err && err.statusCode === 403
  );
  assert.throws(
    () => verifySameOriginAndToken({ headers: { host: '127.0.0.1:3388', origin: 'http://user:pass@127.0.0.1:3388/evil?x=1' } }, { expectedPort: 3388 }),
    err => err && err.statusCode === 403
  );
  assert.doesNotThrow(
    () => verifySameOriginAndToken({ headers: { host: '127.0.0.1:3388', origin: 'http://127.0.0.1:3388' } }, { expectedPort: 3388 })
  );
});

test('Atom web fallback htmlToMarkdown preserves headings, lists, blockquotes, code, tables and safe links', async t => {
  const bytes = Buffer.from('atom markdown payload');
  const digest = sha256(bytes);
  const htmlBody = [
    '<h1>v2.40.0 发布说明</h1>',
    '<p>适配 <strong><code>app.asar</code></strong>、<b>粗体</b>、<i>斜体</i>、<s>删除</s> 与 <a href="/antigravity-cn-community/Antigravity-Chinese-Localization/pull/153">#153</a>，<a href="javascript:alert(1)">忽略危险协议</a>。</p>',
    '<blockquote><p>重点提示：保留 <code>language_server</code> 兼容。</p></blockquote>',
    '<ul><li>外层项目<ul><li>内层子项</li></ul></li><li><input type="checkbox" checked> 已完成</li></ul>',
    '<pre><code>const a = 1 &lt; 2;\nconsole.log(a);</code></pre>',
    '<table><thead><tr><th>文件</th><th>校验</th></tr></thead><tbody><tr><td><code>app.asar.ready</code></td><td>A | B</td></tr></tbody></table>'
  ].join('');
  const atomXml = `<feed><entry>
    <updated>2026-12-12T00:00:00Z</updated>
    <link rel="alternate" href="https://github.com/${REPO}/releases/tag/v2.40.0"/>
    <title>v2.40.0</title>
    <content type="html">${htmlBody.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</content>
  </entry></feed>`;
  const assetsHtml = `<ul><li><a href="/${REPO}/releases/download/v2.40.0/app.asar.ready">app.asar.ready</a><span>sha256:${digest}</span><span>1 KB</span></li></ul>`;

  const f = await fixture(t, (req, res) => {
    if (req.headers['x-test-host'] === 'api.github.com') {
      res.writeHead(403, { 'x-ratelimit-remaining': '0' });
      return res.end(JSON.stringify({ message: 'API rate limit exceeded' }));
    }
    if (req.url === `/${REPO}/releases.atom`) return res.end(atomXml);
    if (req.url === `/${REPO}/releases/expanded_assets/v2.40.0`) return res.end(assetsHtml);
    res.writeHead(404);
    res.end();
  });

  const listed = await f.call('/api/releases?page=1');
  assert.equal(listed.status, 200);
  const body = listed.body.releases[0].body;
  assert.match(body, /^# v2\.40\.0 发布说明/m);
  assert.match(body, /\*\*`app\.asar`\*\*/);
  assert.ok(body.includes('**粗体**、*斜体*、~~删除~~'));
  assert.ok(body.includes('[#153](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/pull/153)'));
  assert.equal(body.includes('javascript:'), false);
  assert.ok(body.includes('忽略危险协议'));
  assert.match(body, /^> 重点提示：保留 `language_server` 兼容。$/m);
  assert.match(body, /^- 外层项目\n {2}- 内层子项$/m);
  assert.match(body, /^- \[x\] 已完成$/m);
  assert.ok(body.includes('```\nconst a = 1 < 2;\nconsole.log(a);\n```'));
  assert.ok(body.includes('| 文件 | 校验 |\n| --- | --- |\n| `app.asar.ready` | A \\| B |'));
});
