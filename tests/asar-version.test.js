'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { readAsarPackageVersion, readAsarHeader, resolveAsarEntry } = require('../asar-version');
const { packAsar } = require('../localize');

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

function packed(version = '2.23.0', entryChanges = {}) {
  const metadata = Buffer.from(JSON.stringify({ name: 'fixture', version, description: '中文 metadata' }));
  const preceding = Buffer.from('prefix!');
  const entry = { size: metadata.length, offset: String(preceding.length), ...entryChanges };
  return archive({ files: { '前置.txt': { offset: '0', size: preceding.length }, 'package.json': entry } }, Buffer.concat([preceding, metadata]));
}

async function workspace(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'antigravity-asar-version-test-'));
  t.after(async () => {
    const resolved = path.resolve(directory);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.match(path.basename(resolved), /^antigravity-asar-version-test-/);
    await fs.rm(resolved, { recursive: true, force: true });
  });
  return directory;
}

test('keeps the full Chrome DevTools MCP package unpacked', async t => {
  const directory = await workspace(t);
  const input = path.join(directory, 'input');
  const output = path.join(directory, 'app.asar');
  const files = [
    ['node_modules/chrome-devtools-mcp/LICENSE', true],
    ['node_modules/chrome-devtools-mcp/package.json', true],
    ['node_modules/chrome-devtools-mcp/build/index.js', true],
    ['node_modules/chrome-devtools-mcp-other/index.js', false],
    ['icon.ico', true],
  ];
  for (const [name] of files) {
    const file = path.join(input, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, name);
  }

  packAsar(input, output);
  const file = await fs.open(output, 'r');
  try {
    const { size } = await file.stat();
    const header = readAsarHeader(file.fd, size);
    assert.ok(header, 'expected a valid ASAR header');
    for (const [name, unpacked] of files) {
      const entry = resolveAsarEntry(header.tree, name.split('/'), header.headerSize, size);
      assert.equal(entry?.unpacked, unpacked, name);
    }
  } finally {
    await file.close();
  }
});

test('reads package version at a nonzero offset using UTF-8 byte lengths and Pickle alignment', async t => {
  const directory = await workspace(t);
  const file = path.join(directory, 'app.asar.ready');
  const bytes = packed();
  await fs.writeFile(file, bytes);
  assert.equal(readAsarPackageVersion(file), '2.23.0');
  assert.deepEqual(await fs.readFile(file), bytes, 'reading must not change the archive');
  await fs.writeFile(file, packed('2.24.0-beta.1+build.4'));
  assert.equal(readAsarPackageVersion(file), '2.24.0-beta.1+build.4');
  await fs.writeFile(file, packed(123));
  assert.equal(readAsarPackageVersion(file), null);
});

test('rejects malformed Pickles, truncated data, invalid offsets and excessive lengths', async t => {
  const directory = await workspace(t);
  const valid = packed();
  const badPrefix = Buffer.from(valid); badPrefix.writeUInt32LE(8, 0);
  const hugeHeader = Buffer.from(valid); hugeHeader.writeUInt32LE(0xffffffff, 4);
  const wrongPayload = Buffer.from(valid); wrongPayload.writeUInt32LE(valid.readUInt32LE(8) + 4, 8);
  const negativeJson = Buffer.from(valid); negativeJson.writeInt32LE(-1, 12);
  const invalidUtf8 = Buffer.from(valid); invalidUtf8[16] = 0xff;
  const fixtures = [Buffer.alloc(7), badPrefix, hugeHeader, wrongPayload, negativeJson,
    valid.subarray(0, 20), valid.subarray(0, valid.length - 3), invalidUtf8,
    ...['-1', '1.5', '7trailing', '9007199254740993', '999999999999999', 7].map(offset => packed('2.23.0', { offset })),
    packed('2.23.0', { size: 1024 * 1024 + 1 }), packed('2.23.0', { size: 2.5 }),
    archive({ files: { 'package.json': { link: '../external/package.json', size: 20, offset: '0' } } }),
    archive({ files: [] }), archive({ files: {} })];
  for (let i = 0; i < fixtures.length; i++) {
    const file = path.join(directory, `bad-${i}.asar`);
    await fs.writeFile(file, fixtures[i]);
    assert.equal(readAsarPackageVersion(file), null, `fixture ${i}`);
  }
  assert.equal(readAsarPackageVersion(path.join(directory, 'missing.asar')), null);
  assert.equal(readAsarPackageVersion(directory), null);
  assert.equal(readAsarPackageVersion(null), null);
});

test('unpacked metadata uses only the fixed companion path and rejects directory junctions', async t => {
  const directory = await workspace(t);
  const file = path.join(directory, 'app.asar');
  const metadata = Buffer.from(JSON.stringify({ version: '2.23.1' }));
  await fs.writeFile(file, archive({ files: { 'package.json': { unpacked: true, size: metadata.length } } }));
  assert.equal(readAsarPackageVersion(file), null, 'missing companion package');
  const companion = `${file}.unpacked`;
  await fs.mkdir(companion);
  await fs.writeFile(path.join(companion, 'package.json'), metadata);
  assert.equal(readAsarPackageVersion(file), '2.23.1');
  await fs.writeFile(path.join(companion, 'package.json'), '{}');
  assert.equal(readAsarPackageVersion(file), null, 'metadata size must match the header');
  await fs.rename(companion, `${companion}.saved`);
  const external = path.join(directory, 'external');
  await fs.mkdir(external);
  await fs.writeFile(path.join(external, 'package.json'), metadata);
  await fs.symlink(external, companion, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(readAsarPackageVersion(file), null, 'unpacked directory link must not be followed');
});

test('readAsarHeader returns null on invalid JSON/UTF-8 and resolveAsarEntry validates headerSize/archiveSize', async t => {
  const fsSync = require('fs');
  const directory = await workspace(t);

  const badJsonPath = path.join(directory, 'bad-json.asar');
  const badJson = Buffer.from('{bad');
  const prefix = Buffer.alloc(16);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(12, 4);
  prefix.writeUInt32LE(8, 8);
  prefix.writeUInt32LE(4, 12);
  await fs.writeFile(badJsonPath, Buffer.concat([prefix, badJson]));

  const fd = fsSync.openSync(badJsonPath, 'r');
  try {
    assert.equal(readAsarHeader(fd, 20), null);
  } finally {
    fsSync.closeSync(fd);
  }

  const tree = { files: { 'a.txt': { size: 10, offset: '0' } } };
  assert.equal(resolveAsarEntry(tree, ['a.txt'], 16, undefined), null);
  assert.equal(resolveAsarEntry(tree, ['a.txt'], 16, NaN), null);
  assert.equal(resolveAsarEntry(tree, ['a.txt'], 4, 100), null);
  assert.equal(resolveAsarEntry(tree, [null], 16, 100), null);
  assert.deepEqual(resolveAsarEntry(tree, ['a.txt'], 16, 34), { unpacked: false, size: 10, position: 24 });
});

test('backup-utils ranks stable > prerelease, handles unpacked dist entries, and prevents getAsarSha256Cached TOCTOU', async t => {
  const crypto = require('crypto');
  const { listBackupCandidates, findValidOfficialBackup, isLocalizedAsar, getAsarSha256Cached } = require('../src/backup-utils');
  const directory = await workspace(t);

  // 1. SemVer ranking: 2.40.0.1 > 2.40.0 > 2.40.0-rc.1 > 2.40.0-beta.10 > 2.40.0-beta.2
  const versions = [
    ['app.asar.bak', '2.40.0'],
    ['app.asar.backup-beta2', '2.40.0-beta.2'],
    ['app.asar.backup-beta10', '2.40.0-beta.10'],
    ['app.asar.backup-rc1', '2.40.0-rc.1'],
    ['app.asar.backup-patch', '2.40.0.1'],
  ];
  for (const [name, ver] of versions) {
    await fs.writeFile(path.join(directory, name), packed(ver));
  }
  const cands = listBackupCandidates(directory);
  assert.deepEqual(cands.map(c => c.version), ['2.40.0.1', '2.40.0', '2.40.0-rc.1', '2.40.0-beta.10', '2.40.0-beta.2']);
  assert.equal(findValidOfficialBackup({ resourcesDir: directory }).match.version, '2.40.0.1');

  // 2. isLocalizedAsar scans unpacked dist/preload.js instead of short-circuiting to false
  const unpDir = path.join(directory, 'unp-test');
  await fs.mkdir(unpDir);
  const unpAsar = path.join(unpDir, 'app.asar');
  const unpCompDist = path.join(`${unpAsar}.unpacked`, 'dist');
  await fs.mkdir(unpCompDist, { recursive: true });
  const locPreload = '// Antigravity 2.0 Chinese Localization Engine\nconsole.log(1);';
  await fs.writeFile(path.join(unpCompDist, 'preload.js'), locPreload);
  const cleanMenu = Buffer.from('module.exports = {};');
  await fs.writeFile(unpAsar, archive({
    files: {
      dist: {
        files: {
          'preload.js': { size: locPreload.length, unpacked: true },
          'menu.js': { size: cleanMenu.length, offset: '0' },
        },
      },
    },
  }, cleanMenu));
  assert.equal(isLocalizedAsar(unpAsar), true);
  // Updating unpacked file to clean content must immediately return false (not stale-cached)
  await fs.writeFile(path.join(unpCompDist, 'preload.js'), 'console.log("clean");');
  assert.equal(isLocalizedAsar(unpAsar), false);

  // 3. getAsarSha256Cached: cache hit, mid-read mutation retry (no torn hash), and postStat symlink -> null
  const shaFile = path.join(directory, 'hash-target.asar');
  const oldBuf = Buffer.alloc(128 * 1024, 0x41);
  // Use a distinct byte length so mid-read mutation changes size even within the same Windows NTFS timestamp tick.
  const newBuf = Buffer.alloc(128 * 1024 + 17, 0x42);
  const expectedOld = crypto.createHash('sha256').update(oldBuf).digest('hex');
  const expectedNew = crypto.createHash('sha256').update(newBuf).digest('hex');
  await fs.writeFile(shaFile, oldBuf);

  assert.equal(await getAsarSha256Cached(shaFile), expectedOld);
  // Second call hits cache without reopening file
  const origOpen = fs.open;
  let openCount = 0;
  fs.open = async function (...args) {
    openCount++;
    return origOpen.apply(this, args);
  };
  try {
    assert.equal(await getAsarSha256Cached(shaFile), expectedOld);
    assert.equal(openCount, 0, 'identical stat+ino must hit sha256Cache');
  } finally {
    fs.open = origOpen;
  }

  // Mutate file mid-read during attempt 1 -> must retry and return clean expectedNew (never a torn hash)
  const mutateFile = path.join(directory, 'mutate-target.asar');
  await fs.writeFile(mutateFile, oldBuf);
  let mutatedOnce = false;
  const origOpen2 = fs.open;
  fs.open = async function (p, ...rest) {
    const handle = await origOpen2.call(this, p, ...rest);
    if (!mutatedOnce && path.resolve(p) === path.resolve(mutateFile)) {
      const origRead = handle.read.bind(handle);
      handle.read = async function (...rArgs) {
        const res = await origRead(...rArgs);
        if (!mutatedOnce) {
          mutatedOnce = true;
          await fs.writeFile(mutateFile, newBuf);
        }
        return res;
      };
    }
    return handle;
  };
  try {
    const resolvedHash = await getAsarSha256Cached(mutateFile);
    assert.equal(resolvedHash, expectedNew, 'mid-read mutation must retry and return clean new digest');
  } finally {
    fs.open = origOpen2;
  }

  // Simulated postStat symlink swap -> must invalidate and return null
  const symFile = path.join(directory, 'sym-target.asar');
  await fs.writeFile(symFile, Buffer.from('plain'));
  const origLstat = fs.lstat;
  let lstatCount = 0;
  fs.lstat = async function (p, ...rest) {
    const st = await origLstat.call(this, p, ...rest);
    if (path.resolve(p) === path.resolve(symFile)) {
      lstatCount++;
      if (lstatCount === 2) {
        return Object.assign(Object.create(Object.getPrototypeOf(st)), st, {
          isSymbolicLink: () => true,
          isFile: () => false,
        });
      }
    }
    return st;
  };
  try {
    assert.equal(await getAsarSha256Cached(symFile), null);
  } finally {
    fs.lstat = origLstat;
  }
});
