'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { isLocalizedAsar } = require('../auto-restore');
const { buildDomTranslatorInjection } = require('../src/build-injection');

const ROOT_DIR = path.resolve(__dirname, '..');
const readyAsarPath = path.join(ROOT_DIR, 'app.asar.ready');
const extractedDir = path.join(ROOT_DIR, 'extracted');
const localizeSource = fs.readFileSync(path.join(ROOT_DIR, 'localize.js'), 'utf-8');
const START_MARKER = '// Antigravity 2.0 Chinese Localization Engine Enhanced';
const END_MARKER = '// Antigravity 2.0 Chinese Localization Engine End';

function readExactSync(fd, size, offset, fileSize, label) {
  assert.ok(
    Number.isSafeInteger(size) && Number.isSafeInteger(offset) && size >= 0 && offset >= 0 && offset + size <= fileSize,
    `ASAR 越界读取 (${label}): offset=${offset}, size=${size}, fileSize=${fileSize}`
  );
  const out = Buffer.alloc(size);
  let totalRead = 0;
  while (totalRead < size) {
    const bytesRead = fs.readSync(fd, out, totalRead, size - totalRead, offset + totalRead);
    if (bytesRead <= 0) break;
    totalRead += bytesRead;
  }
  assert.strictEqual(totalRead, size, `ASAR 截断或短读 (${label}): 预期 ${size} 字节，实际 ${totalRead} 字节`);
  return out;
}

function extractFileFromAsar(asarPath, relPath) {
  const fd = fs.openSync(asarPath, 'r');
  try {
    const fileSize = fs.fstatSync(fd).size;
    const pre = readExactSync(fd, 16, 0, fileSize, `${relPath}:preamble`);
    const headerSize = pre.readUInt32LE(4);
    const jsonLen = pre.readUInt32LE(12);
    const headerBuf = readExactSync(fd, jsonLen, 16, fileSize, `${relPath}:header`);
    const header = JSON.parse(headerBuf.toString('utf-8'));
    const baseOffset = 8 + headerSize;
    const segments = relPath.split('/').filter(Boolean);
    let node = header;
    for (const seg of segments) {
      assert.ok(node && node.files && node.files[seg], `ASAR missing path segment "${seg}" in "${relPath}"`);
      node = node.files[seg];
    }
    assert.strictEqual(Boolean(node.unpacked), false, `ASAR file "${relPath}" is marked unpacked and cannot be read from packed payload`);
    assert.ok(node.offset !== undefined && node.size !== undefined, `ASAR node "${relPath}" missing offset/size metadata`);
    const size = Number(node.size);
    const offset = baseOffset + Number(node.offset);
    assert.ok(Number.isFinite(size) && Number.isFinite(offset) && size >= 0 && offset >= baseOffset, `Invalid ASAR offset/size for "${relPath}"`);
    const out = readExactSync(fd, size, offset, fileSize, relPath);
    return out.toString('utf-8');
  } finally {
    fs.closeSync(fd);
  }
}

function listAsarDistJsFiles(asarPath) {
  const fd = fs.openSync(asarPath, 'r');
  try {
    const fileSize = fs.fstatSync(fd).size;
    const pre = readExactSync(fd, 16, 0, fileSize, 'list:preamble');
    const jsonLen = pre.readUInt32LE(12);
    const headerBuf = readExactSync(fd, jsonLen, 16, fileSize, 'list:header');
    const header = JSON.parse(headerBuf.toString('utf-8'));
    const out = [];
    function walk(node, prefix) {
      if (!node || !node.files) return;
      for (const [name, child] of Object.entries(node.files)) {
        const rel = prefix ? `${prefix}/${name}` : name;
        if (child.files) {
          walk(child, rel);
        } else if (!child.unpacked && rel.startsWith('dist/') && rel.endsWith('.js')) {
          out.push(rel);
        }
      }
    }
    walk(header, '');
    return out.sort();
  } finally {
    fs.closeSync(fd);
  }
}

function listAsarUnpackedFiles(asarPath) {
  const fd = fs.openSync(asarPath, 'r');
  try {
    const fileSize = fs.fstatSync(fd).size;
    const pre = readExactSync(fd, 16, 0, fileSize, 'unpacked:preamble');
    const jsonLen = pre.readUInt32LE(12);
    const headerBuf = readExactSync(fd, jsonLen, 16, fileSize, 'unpacked:header');
    const header = JSON.parse(headerBuf.toString('utf-8'));
    const out = [];
    function walk(node, prefix) {
      if (!node || !node.files) return;
      for (const [name, child] of Object.entries(node.files)) {
        const rel = prefix ? `${prefix}/${name}` : name;
        if (child.files) {
          walk(child, rel);
        } else if (child.unpacked) {
          out.push(rel);
        }
      }
    }
    walk(header, '');
    return out.sort();
  } finally {
    fs.closeSync(fd);
  }
}

function listExtractedDistJsFiles(rootExtractedDir) {
  const distRoot = path.join(rootExtractedDir, 'dist');
  assert.ok(fs.existsSync(distRoot), `未找到 extracted/dist 目录: ${distRoot}`);
  const out = [];
  function walk(dir, prefix) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, rel);
      } else if (ent.isFile() && rel.endsWith('.js')) {
        out.push(`dist/${rel}`);
      }
    }
  }
  walk(distRoot, '');
  return out.sort();
}

function assertSingleInjectionMatchesSource(content, label, expectedPayload) {
  assert.strictEqual(content.includes('\r'), false, `${label} 必须保持纯 LF（不含 CR）`);
  const firstStart = content.indexOf(START_MARKER);
  assert.notStrictEqual(firstStart, -1, `${label} 缺少 DOM 汉化引擎起始标记`);
  const secondStart = content.indexOf(START_MARKER, firstStart + START_MARKER.length);
  assert.strictEqual(secondStart, -1, `${label} 存在重复的 DOM 汉化引擎起始标记`);
  const firstEnd = content.indexOf(END_MARKER, firstStart);
  assert.notStrictEqual(firstEnd, -1, `${label} 缺少 DOM 汉化引擎结束标记`);
  const secondEnd = content.indexOf(END_MARKER, firstEnd + END_MARKER.length);
  assert.strictEqual(secondEnd, -1, `${label} 存在重复的 DOM 汉化引擎结束标记`);
  const embedded = content.slice(firstStart, firstEnd + END_MARKER.length);
  assert.strictEqual(embedded, expectedPayload, `${label} 内嵌的 DOM 汉化引擎与当前 src/build-injection.js 构建结果不一致，请重打 app.asar.ready`);
}

console.log('=== 开始 app.asar.ready 预编译包完整性与规格验收 ===\n');

assert.ok(fs.existsSync(readyAsarPath), '未找到 app.asar.ready');
const stat = fs.statSync(readyAsarPath);
console.log(`1. 文件体积: ${stat.size} 字节 (${(stat.size / 1024 / 1024).toFixed(2)} MiB)`);
assert.ok(stat.size > 3 * 1024 * 1024 && stat.size < 12 * 1024 * 1024, `app.asar.ready 体积异常 (${stat.size})，应符合轻量级规范 (<12 MiB)`);

const versionMatch = localizeSource.match(/const CURRENT_VERSION = ['"]([^'"]+)['"];/);
assert.ok(versionMatch, '未能在 localize.js 中读取 CURRENT_VERSION');
const asarVer = readAsarPackageVersion(readyAsarPath);
console.log(`2. 归档包版本: ${asarVer} (预期 CURRENT_VERSION: ${versionMatch[1]})`);
assert.strictEqual(asarVer, versionMatch[1], 'app.asar.ready 内部 package.json 版本必须与 CURRENT_VERSION 一致');

const localized = isLocalizedAsar(readyAsarPath);
console.log(`3. isLocalizedAsar 指纹识别: ${localized}`);
assert.strictEqual(localized, true, 'isLocalizedAsar(app.asar.ready) 必须返回 true');

const expectedInjection = buildDomTranslatorInjection();
const preloadStr = extractFileFromAsar(readyAsarPath, 'dist/preload.js');
const wizardPreloadStr = extractFileFromAsar(readyAsarPath, 'dist/ideInstall/wizardPreload.js');
const menuStr = extractFileFromAsar(readyAsarPath, 'dist/menu.js');
const ipcStr = extractFileFromAsar(readyAsarPath, 'dist/ipcHandlers.js');
const trayStr = extractFileFromAsar(readyAsarPath, 'dist/tray.js');
const updaterStr = extractFileFromAsar(readyAsarPath, 'dist/updater.js');
const distJsFilesPreCheck = listAsarDistJsFiles(readyAsarPath);
const windowControlsStr = distJsFilesPreCheck.includes('dist/customWindowControls.js')
  ? extractFileFromAsar(readyAsarPath, 'dist/customWindowControls.js')
  : extractFileFromAsar(readyAsarPath, 'dist/loadingOverlay.js');

assertSingleInjectionMatchesSource(preloadStr, 'app.asar.ready/dist/preload.js', expectedInjection);
assertSingleInjectionMatchesSource(wizardPreloadStr, 'app.asar.ready/dist/ideInstall/wizardPreload.js', expectedInjection);
assert.ok(menuStr.includes('const menuTranslationMap = {'), 'dist/menu.js 缺少原生菜单翻译映射');
assert.ok(ipcStr.includes('const contextMenuTranslationMap = {'), 'dist/ipcHandlers.js 缺少原生右键菜单翻译映射');
assert.ok(trayStr.includes('退出'), 'dist/tray.js 缺少系统托盘汉化文案');
assert.ok(updaterStr.includes('检查更新') && updaterStr.includes('重启以应用更新'), 'dist/updater.js 缺少更新菜单状态机汉化映射');
assert.ok(windowControlsStr.includes('最小化') && windowControlsStr.includes('关闭'), '自定义窗口控制按钮模块 (customWindowControls.js / loadingOverlay.js) 缺少汉化');
console.log('4. 注入一致性核验: preload.js 与 wizardPreload.js 内嵌引擎与 src/build-injection.js 逐字节一致且纯 LF');

// 5. 全量校验 app.asar.ready 内所有 dist/*.js 语法合法性，以及与 extracted/dist/ 的双向精确一致性
const distJsFiles = listAsarDistJsFiles(readyAsarPath);
assert.ok(distJsFiles.length >= 20, `ASAR dist/*.js 数量异常 (${distJsFiles.length})`);
const extractedDistJsFiles = listExtractedDistJsFiles(extractedDir);
const asarDistSet = new Set(distJsFiles);
const extractedDistSet = new Set(extractedDistJsFiles);
const missingInAsar = extractedDistJsFiles.filter((rel) => !asarDistSet.has(rel));
const extraInAsar = distJsFiles.filter((rel) => !extractedDistSet.has(rel));
assert.deepStrictEqual(missingInAsar, [], `extracted/dist 中存在未打入 app.asar.ready 的 JS 文件: ${missingInAsar.join(', ')}`);
assert.deepStrictEqual(extraInAsar, [], `app.asar.ready 中存在多余的陈旧 JS 文件（extracted/dist 中不存在）: ${extraInAsar.join(', ')}`);
let parityChecked = 0;
for (const rel of distJsFiles) {
  const code = extractFileFromAsar(readyAsarPath, rel);
  new vm.Script(code, { filename: `app.asar.ready/${rel}` });
  const extPath = path.join(extractedDir, rel);
  const extCode = fs.readFileSync(extPath, 'utf-8');
  assert.strictEqual(code, extCode, `app.asar.ready/${rel} 与 extracted/${rel} 内容不一致`);
  parityChecked++;
}
assert.strictEqual(parityChecked, distJsFiles.length, 'app.asar.ready 与 extracted/dist 双向一致性计数不匹配');
console.log(`5. 语法与源码一致性: ${distJsFiles.length} 个 dist/*.js 全部通过 JS 语法校验（${parityChecked}/${extractedDistJsFiles.length} 个与 extracted/ 双向逐字节一致）`);

// 6. 校验 app.asar.ready unpacked 清单（确保 icon.ico 及 chrome-devtools-mcp 根目录 LICENSE / package.json 均保持 unpacked: true）
const unpackedFiles = listAsarUnpackedFiles(readyAsarPath);
const unpackedSet = new Set(unpackedFiles);
const requiredUnpacked = [
  'icon.ico',
  'node_modules/chrome-devtools-mcp/LICENSE',
  'node_modules/chrome-devtools-mcp/package.json',
];
const missingRequiredUnpacked = requiredUnpacked.filter((rel) => !unpackedSet.has(rel));
assert.deepStrictEqual(missingRequiredUnpacked, [], `app.asar.ready 缺少必需的 unpacked 文件: ${missingRequiredUnpacked.join(', ')}`);
assert.ok(unpackedFiles.length >= 378, `app.asar.ready unpacked 文件数异常 (${unpackedFiles.length})，预期 >= 378`);
console.log(`6. Unpacked 完整性: ${unpackedFiles.length} 个 unpacked 条目（含 icon.ico 与 chrome-devtools-mcp 根目录 LICENSE / package.json）`);

console.log('\n验收 100% 通过：app.asar.ready 版本、轻量体积、纯 LF 注入、Unpacked 清单与全量 dist/*.js 语法全部完整有效！');
