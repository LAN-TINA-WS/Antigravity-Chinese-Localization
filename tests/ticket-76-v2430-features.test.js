'use strict';

/**
 * Ticket-76：Antigravity v2.43.0 官方版本全量适配回归测试
 *
 * 覆盖内容：
 * 1. v2.43.0 版本元数据与双语文档一致性（localize.js / package.json / extracted / app.asar.ready / index.html / README / CHANGELOG / architecture）；
 * 2. v2.43.0 新增 computer/hubWindowSpace.js 与主进程模块同步（212 个 dist/*.js、378/378 unpacked）；
 * 3. v2.43.0 新增 20 条零重复词条与核心文案；
 * 4. v2.43.0 全量打包与 93/93 测试门禁元数据。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');
const { dictionary, coreWords } = require('../src/dictionary.js');

const ROOT = path.resolve(__dirname, '..');
const { translateString } = loadTranslatorSandbox();

let passed = 0;
let total = 0;

function check(desc, actual, expected) {
  total++;
  try {
    assert.deepStrictEqual(actual, expected);
    console.log(`PASS [${total}]: ${desc}`);
    passed++;
  } catch (err) {
    console.error(`FAIL [${total}]: ${desc}`);
    console.error('   期望:', expected);
    console.error('   实际:', actual);
  }
}

function listAsarEntries(asarPath) {
  const buf = fs.readFileSync(asarPath);
  const jsonLen = buf.readUInt32LE(12);
  const header = JSON.parse(buf.slice(16, 16 + jsonLen).toString('utf8'));
  const packedDistJs = [];
  const unpacked = [];
  function walk(node, prefix) {
    if (!node || !node.files) return;
    for (const [name, child] of Object.entries(node.files)) {
      const rel = prefix ? `${prefix}/${name}` : name;
      if (child.files) walk(child, rel);
      else if (child.unpacked) unpacked.push(rel);
      else if (rel.startsWith('dist/') && rel.endsWith('.js')) packedDistJs.push(rel);
    }
  }
  walk(header, '');
  return { packedDistJs: packedDistJs.sort(), unpacked: unpacked.sort() };
}

console.log('=== 开始 Ticket-76 Antigravity v2.43.0 全量适配回归测试 ===\n');

// ---------------------------------------------------------------------------
// 1. v2.43.0 版本元数据与双语文档一致性
// ---------------------------------------------------------------------------
const localizeSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf8');
const curVer = (localizeSrc.match(/const CURRENT_VERSION = '([^']+)'/) || [])[1];
const relVer = (localizeSrc.match(/const RELEASE_VERSION = '([^']+)'/) || [])[1];
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const extPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'extracted', 'package.json'), 'utf8'));
const readyAsarPath = path.join(ROOT, 'app.asar.ready');
const readyAsarVer = readAsarPackageVersion(readyAsarPath);
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const indexVer = (indexHtml.match(/控制中心 v([0-9.]+)/) || [])[1];
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.en.md'), 'utf8');
const changelogZh = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const changelogEn = fs.readFileSync(path.join(ROOT, 'CHANGELOG.en.md'), 'utf8');
const archZh = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.md'), 'utf8');
const archEn = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.en.md'), 'utf8');

const readmeZhVer = (readmeZh.match(/Google Antigravity v(\d+\.\d+\.\d+)\+/) || [])[1];
const readmeEnVer = (readmeEn.match(/Google Antigravity v(\d+\.\d+\.\d+)\+/) || [])[1];

check('localize.js CURRENT_VERSION >= 2.43.0', compareSemver(curVer, '2.43.0') >= 0, true);
check('localize.js RELEASE_VERSION >= 2.43.0', compareSemver(relVer, '2.43.0') >= 0, true);
check('package.json version >= 2.43.0', compareSemver(rootPkg.version, '2.43.0') >= 0, true);
check('extracted/package.json version >= 2.43.0', compareSemver(extPkg.version, '2.43.0') >= 0, true);
check('app.asar.ready version >= 2.43.0', compareSemver(readyAsarVer, '2.43.0') >= 0, true);
check('index.html 控制中心版本号 >= 2.43.0', Boolean(indexVer) && compareSemver(indexVer, '2.43.0') >= 0, true);
check(
  'README.md 与 README.en.md 同步 v2.43.0+',
  Boolean(readmeZhVer && readmeEnVer) && compareSemver(readmeZhVer, '2.43.0') >= 0 && compareSemver(readmeEnVer, '2.43.0') >= 0,
  true
);
check('docs/architecture.md 与 architecture.en.md 同步 v2.43.0', archZh.includes('v2.43.0') && archEn.includes('v2.43.0'), true);
check(
  'extractChangelogSection 精确提取 2.43.0 双语发布说明',
  extractChangelogSection(changelogZh, '2.43.0').matchedExact && extractChangelogSection(changelogEn, '2.43.0').matchedExact,
  true
);
check('README 当前态统计更新为 6,907 词条 / 10.66 MiB / 93/93', readmeZh.includes('6,907') && readmeZh.includes('10.66 MiB') && readmeZh.includes('93/93'), true);
check('README.en 当前态统计更新为 6,907 / 10.66 MiB / 93/93', readmeEn.includes('6,907') && readmeEn.includes('10.66 MiB') && readmeEn.includes('93/93'), true);

// ---------------------------------------------------------------------------
// 2. v2.43.0 主进程新增模块与打包一致性
// ---------------------------------------------------------------------------
const distDir = path.join(ROOT, 'extracted', 'dist');
const hubPath = path.join(distDir, 'computer', 'hubWindowSpace.js');
check('v2.43.0 新增 computer/hubWindowSpace.js 模块存在', fs.existsSync(hubPath), true);
const hubSrc = fs.existsSync(hubPath) ? fs.readFileSync(hubPath, 'utf8') : '';
check('hubWindowSpace.js 包含 Foreground Side-by-Side Stage Mode 契约', hubSrc.includes('Foreground') && hubSrc.includes('Side-by-Side Stage Mode') && hubSrc.includes('loadHubWindowSpaceBridge'), true);
check('hubWindowSpace.js 行数 >= 390（2.43.0 新增 397 行）', hubSrc.split('\n').length >= 390, true);

const fgStageSrc = fs.readFileSync(path.join(distDir, 'computer', 'fgStage.js'), 'utf8');
check('computer/fgStage.js 包含 Foreground Side-by-Side Stage Mode', fgStageSrc.includes('Foreground Side-by-Side Stage Mode'), true);

const asarInfo = listAsarEntries(readyAsarPath);
check('app.asar.ready 包含 212 个 dist/*.js 模块（2.43.0 精确 212）', asarInfo.packedDistJs.length === 212, true);
check('app.asar.ready 包含 378 个 unpacked 文件', asarInfo.unpacked.length === 378, true);
check('app.asar.ready 包含新模块 dist/computer/hubWindowSpace.js', asarInfo.packedDistJs.includes('dist/computer/hubWindowSpace.js'), true);

// ---------------------------------------------------------------------------
// 3. v2.43.0 新增词典与文案翻译
// ---------------------------------------------------------------------------
check('dictionary 词典条目 6,907 条', Object.keys(dictionary).length, 6907);
check('coreWords 保持 118 词', Object.keys(coreWords).length, 118);

const newCases = [
  ['Not included in base quota. Usage is billed pay-as-you-go. Contact your administrator for access.', '不包含在基础配额中。用量按随用随付方式结算。如需获取访问权限，请联系您的管理员。'],
  ['This account is ineligible for higher rate limits through a Google AI plan at this time.', '此账户目前不符合通过 Google AI 方案获享更高速率限制的资格。'],
  ['This account is ineligible for higher rate limits in your region at this time.', '此账户目前在您所在的地区不符合获享更高速率限制的资格。'],
  ['Upgrade for higher limits and uninterrupted access.', '升级即可获享更高用量限额及不间断的访问权限。'],
  ['Create a custom workspace from one or more folders.', '使用一个或多个文件夹创建自定义工作区。'],
  ['Remote peer is unavailable.', '远程对等端不可用。'],
  ['Remote peer settings are unavailable.', '远程对等端设置不可用。'],
  ['Verify agent actions', '验证智能体操作'],
  ['A few things to know and two settings to review.', '需要了解几点，并检查两项设置。'],
  ['You are subscribed to the best plan.', '您已订阅最高级别的方案。'],
];
for (const [en, zh] of newCases) {
  check('v2.43.0 新增词条: ' + en, translateString(en), zh);
  check('v2.43.0 新增词条幂等: ' + en, translateString(translateString(en)), zh);
}
check('词典不再残留「账号」', Object.values(dictionary).some((v) => String(v).includes('账号')), false);

console.log(`\n=== Ticket-76 测试结果: ${passed}/${total} 断言通过 ===`);
if (passed !== total) {
  process.exit(1);
}
