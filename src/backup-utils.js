'use strict';

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { readAsarPackageVersion, readAsarHeader, resolveAsarEntry } = require('../asar-version');

const LOCALIZED_CACHE_MAX = 128;
const localizedAsarCache = new Map();
const sha256Cache = new Map();
const MARKER_ENGINE = Buffer.from('// Antigravity 2.0 Chinese Localization Engine');
const MARKER_MENU = Buffer.from('menuTranslationMap');
const MARKER_DOM = Buffer.from('DOM_TRANSLATOR_INJECTION');
const MARKERS = [MARKER_ENGINE, MARKER_MENU, MARKER_DOM];
const MAX_MARKER_BYTES = Math.max(...MARKERS.map(m => m.length));
const SCAN_CHUNK_BYTES = 256 * 1024;
const TARGET_LOCALIZED_ENTRIES = [
  ['dist', 'preload.js'],
  ['dist', 'ideInstall', 'wizardPreload.js'],
  ['dist', 'menu.js'],
  ['dist', 'ipcHandlers.js'],
  ['package.json'],
];

function normalizeVersion(ver) {
  if (!ver || typeof ver !== 'string') return '';
  return ver.trim().replace(/^[vV]/, '');
}

function baseClientVersion(ver) {
  const clean = normalizeVersion(ver);
  if (!clean) return '';
  const core = clean.split(/[-+]/, 2)[0];
  const m = /^(\d+)\.(\d+)\.(\d+)(?:\.\d+)*$/.exec(core);
  if (!m) return '';
  return `${Number(m[1])}.${Number(m[2])}.${Number(m[3])}`;
}

async function hashFile(filePath) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function statsMatchWithIno(a, b) {
  return a.size === b.size &&
    a.mtimeMs === b.mtimeMs &&
    a.ctimeMs === b.ctimeMs &&
    a.ino === b.ino;
}

async function hashFileHandle(handle) {
  const hash = crypto.createHash('sha256');
  const buf = Buffer.allocUnsafe(64 * 1024);
  let pos = 0;
  while (true) {
    const { bytesRead } = await handle.read(buf, 0, buf.length, pos);
    if (bytesRead === 0) break;
    hash.update(bytesRead === buf.length ? buf : buf.subarray(0, bytesRead));
    pos += bytesRead;
  }
  return hash.digest('hex');
}

async function getAsarSha256Cached(filePath) {
  if (typeof filePath !== 'string' || !filePath) return null;
  const resolved = path.resolve(filePath);
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const preStat = await fsp.lstat(resolved);
      if (!preStat.isFile() || preStat.isSymbolicLink()) {
        sha256Cache.delete(resolved);
        return null;
      }
      const cached = sha256Cache.get(resolved);
      if (cached && statsMatchWithIno(cached, preStat)) {
        sha256Cache.delete(resolved);
        sha256Cache.set(resolved, cached);
        return cached.sha256;
      }

      let handle;
      let fdStat;
      let sha256;
      try {
        handle = await fsp.open(resolved, 'r');
        fdStat = await handle.stat();
        if (!fdStat.isFile() || !statsMatchWithIno(fdStat, preStat)) {
          sha256Cache.delete(resolved);
          continue;
        }
        sha256 = await hashFileHandle(handle);
      } finally {
        if (handle) {
          try { await handle.close(); } catch (_) {}
        }
      }

      const postStat = await fsp.lstat(resolved);
      if (!postStat.isFile() || postStat.isSymbolicLink()) {
        sha256Cache.delete(resolved);
        return null;
      }
      if (statsMatchWithIno(postStat, preStat) && statsMatchWithIno(postStat, fdStat)) {
        if (sha256Cache.has(resolved)) {
          sha256Cache.delete(resolved);
        } else if (sha256Cache.size >= LOCALIZED_CACHE_MAX) {
          sha256Cache.delete(sha256Cache.keys().next().value);
        }
        sha256Cache.set(resolved, {
          size: postStat.size,
          mtimeMs: postStat.mtimeMs,
          ctimeMs: postStat.ctimeMs,
          ino: postStat.ino,
          sha256
        });
        return sha256;
      }
      sha256Cache.delete(resolved);
    }
    return null;
  } catch (_) {
    sha256Cache.delete(resolved);
    return null;
  }
}

function scanFdRangeForMarkers(fd, startOffset, byteLength) {
  if (byteLength <= 0) return false;
  const overlap = MAX_MARKER_BYTES - 1;
  const windowBuf = Buffer.allocUnsafe(SCAN_CHUNK_BYTES + overlap);
  let carry = 0;
  let remaining = byteLength;
  let pos = startOffset;

  while (remaining > 0) {
    const toRead = Math.min(SCAN_CHUNK_BYTES, remaining);
    let readTotal = 0;
    while (readTotal < toRead) {
      const n = fs.readSync(fd, windowBuf, carry + readTotal, toRead - readTotal, pos + readTotal);
      if (n === 0) break;
      readTotal += n;
    }
    if (readTotal === 0) break;
    const view = windowBuf.subarray(0, carry + readTotal);
    for (let i = 0; i < MARKERS.length; i++) {
      if (view.includes(MARKERS[i])) return true;
    }
    pos += readTotal;
    remaining -= readTotal;
    if (remaining > 0 && view.length > overlap) {
      view.copy(windowBuf, 0, view.length - overlap, view.length);
      carry = overlap;
    } else if (remaining > 0) {
      carry = view.length;
    }
  }
  return false;
}

function scanUnpackedEntryForMarkers(asarPath, segments) {
  if (typeof asarPath !== 'string' || !asarPath) return { checked: false, matched: false };
  const unpackedRoot = `${asarPath}.unpacked`;
  let fd;
  try {
    const rootStat = fs.lstatSync(unpackedRoot);
    if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) return { checked: false, matched: false };
    let curr = unpackedRoot;
    for (let i = 0; i < segments.length; i++) {
      curr = path.join(curr, segments[i]);
      const st = fs.lstatSync(curr);
      if (st.isSymbolicLink()) return { checked: false, matched: false };
      if (i < segments.length - 1) {
        if (!st.isDirectory()) return { checked: false, matched: false };
      } else if (!st.isFile()) {
        return { checked: false, matched: false };
      }
    }
    fd = fs.openSync(curr, 'r');
    const fdStat = fs.fstatSync(fd);
    if (!fdStat.isFile()) return { checked: false, matched: false };
    return { checked: true, matched: scanFdRangeForMarkers(fd, 0, fdStat.size) };
  } catch (_) {
    return { checked: false, matched: false };
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch (_) {}
    }
  }
}

function detectLocalizedFromFd(fd, archiveSize, asarPath) {
  if (archiveSize <= 0) return { localized: false, usedUnpacked: false };
  let usedUnpacked = false;
  try {
    const parsedHeader = readAsarHeader(fd, archiveSize);
    if (parsedHeader) {
      let checkedCoreDist = false;
      let missedUnpackedCore = false;
      for (const segments of TARGET_LOCALIZED_ENTRIES) {
        const entry = resolveAsarEntry(parsedHeader.tree, segments, parsedHeader.headerSize, archiveSize);
        if (!entry) continue;
        if (entry.unpacked) {
          usedUnpacked = true;
          const unpackedScan = scanUnpackedEntryForMarkers(asarPath, segments);
          if (unpackedScan.matched) return { localized: true, usedUnpacked: true };
          if (segments[0] === 'dist') {
            if (unpackedScan.checked) checkedCoreDist = true;
            else missedUnpackedCore = true;
          }
          continue;
        }
        if (segments[0] === 'dist') checkedCoreDist = true;
        if (scanFdRangeForMarkers(fd, entry.position, entry.size)) {
          return { localized: true, usedUnpacked };
        }
      }
      // 若归档具备完整 dist/* 入口结构且均无注入标记，则无需全包扫描即可判定为官方原版
      if (checkedCoreDist && !missedUnpackedCore) {
        return { localized: false, usedUnpacked };
      }
    }
  } catch (_) {
    // 非标准或损坏归档回退至流式分块扫描
  }
  return { localized: scanFdRangeForMarkers(fd, 0, archiveSize), usedUnpacked };
}

// 统一特征指纹检测：优先按 ASAR Header 局部读取目标入口，未命中或非标准归档回退至 256 KiB 流式分块扫描（带 LRU 缓存）
function isLocalizedAsar(filePath) {
  if (typeof filePath !== 'string' || !filePath) return false;
  const resolved = path.resolve(filePath);
  let fd;
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isFile()) return false;
    const cached = localizedAsarCache.get(resolved);
    if (cached &&
        cached.size === stat.size &&
        cached.mtimeMs === stat.mtimeMs &&
        cached.ctimeMs === stat.ctimeMs &&
        cached.ino === stat.ino) {
      localizedAsarCache.delete(resolved);
      localizedAsarCache.set(resolved, cached);
      return cached.localized;
    }
    fd = fs.openSync(resolved, 'r');
    const fdStat = fs.fstatSync(fd);
    const { localized, usedUnpacked } = detectLocalizedFromFd(fd, fdStat.size, resolved);
    if (usedUnpacked) {
      localizedAsarCache.delete(resolved);
    } else {
      if (localizedAsarCache.has(resolved)) {
        localizedAsarCache.delete(resolved);
      } else if (localizedAsarCache.size >= LOCALIZED_CACHE_MAX) {
        localizedAsarCache.delete(localizedAsarCache.keys().next().value);
      }
      localizedAsarCache.set(resolved, {
        size: fdStat.size,
        mtimeMs: fdStat.mtimeMs,
        ctimeMs: fdStat.ctimeMs,
        ino: fdStat.ino,
        localized
      });
    }
    return localized;
  } catch (_) {
    localizedAsarCache.delete(resolved);
    return false;
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch (_) {}
    }
  }
}

function isBackupFilename(name) {
  if (typeof name !== 'string' || !name) return false;
  if (name.endsWith('.stage') || name.endsWith('.part')) return false;
  return name === 'app.asar.bak' ||
         name.startsWith('app.asar.backup-') ||
         name.startsWith('app.asar.bak.');
}

function kindOfBackup(name) {
  if (name === 'app.asar.bak') return 'primary';
  if (name.startsWith('app.asar.backup-')) return 'installer-backup';
  return 'archived-bak';
}

function kindRank(kind) {
  if (kind === 'primary') return 0;
  if (kind === 'installer-backup') return 1;
  return 2;
}

function parseSemverComparable(norm) {
  const withoutBuild = String(norm || '').split('+', 1)[0];
  const hyphenIdx = withoutBuild.indexOf('-');
  const coreStr = hyphenIdx === -1 ? withoutBuild : withoutBuild.slice(0, hyphenIdx);
  const preStr = hyphenIdx === -1 ? '' : withoutBuild.slice(hyphenIdx + 1);
  const core = coreStr.split('.').map(s => (/^\d+$/.test(s) ? Number(s) : s));
  const pre = preStr ? preStr.split('.').map(s => (/^\d+$/.test(s) ? Number(s) : s)) : [];
  return { core, pre };
}

function compareLexAscii(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function compareNormalizedVersionsDesc(normA, normB) {
  if (normA && !normB) return -1;
  if (!normA && normB) return 1;
  if (!normA && !normB) return 0;
  const va = parseSemverComparable(normA);
  const vb = parseSemverComparable(normB);

  const coreLen = Math.max(va.core.length, vb.core.length);
  for (let i = 0; i < coreLen; i++) {
    const a = va.core[i] !== undefined ? va.core[i] : 0;
    const b = vb.core[i] !== undefined ? vb.core[i] : 0;
    if (typeof a === 'number' && typeof b === 'number') {
      if (a !== b) return b - a;
    } else {
      const cmp = compareLexAscii(String(b), String(a));
      if (cmp !== 0) return cmp;
    }
  }

  const aHasPre = va.pre.length > 0;
  const bHasPre = vb.pre.length > 0;
  if (!aHasPre && bHasPre) return -1;
  if (aHasPre && !bHasPre) return 1;
  if (!aHasPre && !bHasPre) return 0;

  const preLen = Math.min(va.pre.length, vb.pre.length);
  for (let i = 0; i < preLen; i++) {
    const a = va.pre[i];
    const b = vb.pre[i];
    if (typeof a === 'number' && typeof b === 'number') {
      if (a !== b) return b - a;
    } else if (typeof a === 'number') {
      return 1;
    } else if (typeof b === 'number') {
      return -1;
    } else {
      const cmp = compareLexAscii(String(b), String(a));
      if (cmp !== 0) return cmp;
    }
  }
  if (va.pre.length !== vb.pre.length) return vb.pre.length - va.pre.length;
  return 0;
}

/**
 * 扫描 resourcesDir 下所有合法的官方原版备份候选文件：
 * 覆盖 app.asar.bak、app.asar.backup-* 与 app.asar.bak.*，
 * 自动跳过符号链接/目录联接 (lstat) 与已被汉化污染的归档 (isLocalizedAsar)。
 */
function listBackupCandidates(resourcesDir, options = {}) {
  let targetDir = resourcesDir;
  let checkLocalized = options && options.isLocalizedAsar;
  if (resourcesDir && typeof resourcesDir === 'object') {
    targetDir = resourcesDir.resourcesDir;
    checkLocalized = resourcesDir.isLocalizedAsar;
  }
  if (typeof targetDir !== 'string' || !targetDir) return [];
  const isLocalizedFn = typeof checkLocalized === 'function' ? checkLocalized : isLocalizedAsar;
  const resolvedDir = path.resolve(targetDir);

  let names;
  try {
    const dirStat = fs.lstatSync(resolvedDir);
    if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) return [];
    names = fs.readdirSync(resolvedDir);
  } catch (_) {
    return [];
  }

  const candidates = [];
  for (const name of names) {
    if (!isBackupFilename(name)) continue;
    const filePath = path.join(resolvedDir, name);
    try {
      const stat = fs.lstatSync(filePath);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0) continue;
      if (isLocalizedFn(filePath)) continue;
      const version = readAsarPackageVersion(filePath);
      const normalizedVersion = normalizeVersion(version);
      const kind = kindOfBackup(name);
      candidates.push({
        name,
        path: filePath,
        version,
        normalizedVersion,
        size: stat.size,
        mtimeMs: stat.mtimeMs,
        kind
      });
    } catch (_) {
      // 忽略并发删除或无权限读取的损坏条目
    }
  }

  candidates.sort((a, b) => {
    const verCmp = compareNormalizedVersionsDesc(a.normalizedVersion, b.normalizedVersion);
    if (verCmp !== 0) return verCmp;
    const rankCmp = kindRank(a.kind) - kindRank(b.kind);
    if (rankCmp !== 0) return rankCmp;
    if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs;
    return b.name.localeCompare(a.name);
  });

  return candidates;
}

/**
 * 查找可用于安全还原的官方原版备份：
 * - 当传入有效 targetVersion 时，严格要求备份版本与 normalizeVersion(targetVersion) 完全一致；
 *   若仅存在旧版本备份，返回 { match: null, staleBackups: [...] } 以防跨版本还原导致客户端白屏。
 * - 当未传 targetVersion 时，按最高版本 -> app.asar.bak 优先 -> 最新修改时间返回首个官方原版备份。
 */
function findValidOfficialBackup({ resourcesDir, targetVersion, isLocalizedAsar } = {}) {
  const candidates = listBackupCandidates(resourcesDir, { isLocalizedAsar });
  if (candidates.length === 0) {
    return { match: null, staleBackups: [], candidates: [] };
  }

  const normTarget = normalizeVersion(targetVersion);
  if (normTarget) {
    const matching = candidates.filter(c => c.normalizedVersion === normTarget);
    const staleBackups = candidates.filter(c => c.normalizedVersion !== normTarget);
    if (matching.length > 0) {
      return { match: matching[0], staleBackups, candidates };
    }
    return { match: null, staleBackups, candidates };
  }

  return {
    match: candidates[0],
    staleBackups: candidates.slice(1),
    candidates
  };
}

module.exports = {
  normalizeVersion,
  baseClientVersion,
  compareNormalizedVersionsDesc,
  isBackupFilename,
  listBackupCandidates,
  findValidOfficialBackup,
  isLocalizedAsar,
  hashFile,
  getAsarSha256Cached
};
