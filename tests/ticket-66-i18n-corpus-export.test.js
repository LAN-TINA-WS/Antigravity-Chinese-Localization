'use strict';

/**
 * Ticket-66：纯净 zh-CN 国际化语料导出脚本（scripts/export-i18n-corpus.js）专项回归测试
 *
 * 验证内容：
 * 1. 脚本自身保持纯 LF 且无第三方依赖；
 * 2. 独立临时目录运行 --out 完整产出 6 个纯数据文件；
 * 3. zh-CN.json / zh-CN.icu.json / manifest.json 均合法且条目数与 src/dictionary.js 精确一致；
 * 4. manifest.json 内 SHA-256 校验和与文件字节长度全部精确匹配；
 * 5. 所有导出产物 100% 纯 LF、双次导出字节级完全一致（确定性）；
 * 6. 全量导出文件零泄漏任何 Electron / preload / asar / 注入补丁代码关键字；
 * 7. package.json 与 .gitignore 正确配置 export:i18n 与 dist/i18n-corpus/。
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { dictionary } = require('../src/dictionary');

console.log('=== 开始 Ticket-66 纯净 zh-CN 语料导出脚本专项测试 ===\n');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT_PATH = path.join(ROOT, 'scripts', 'export-i18n-corpus.js');
const EXPECTED_FILES = [
  'GLOSSARY.md',
  'LICENSE',
  'README.md',
  'manifest.json',
  'zh-CN.icu.json',
  'zh-CN.json',
];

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

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function codePointCompare(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-i18n-corpus-test-'));
const outDir1 = path.join(tmpBase, 'run1');
const outDir2 = path.join(tmpBase, 'run2');

try {
  // 1. 脚本规范与配置校验
  const scriptSrc = fs.readFileSync(SCRIPT_PATH, 'utf8');
  check('scripts/export-i18n-corpus.js 存在且保持纯 LF', scriptSrc.includes('\r'), false);

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  check('package.json 配置 export:i18n 脚本', pkg.scripts['export:i18n'], 'node scripts/export-i18n-corpus.js');

  const gitignoreSrc = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  check('.gitignore 排除 dist/i18n-corpus/', /(?:^|\r?\n)dist\/i18n-corpus\/(?:\r?\n|$)/.test(gitignoreSrc), true);

  // 2. 两次独立运行导出到隔离临时目录
  execFileSync(process.execPath, [SCRIPT_PATH, '--out', outDir1], {
    cwd: ROOT,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  execFileSync(process.execPath, [SCRIPT_PATH, `--out=${outDir2}`], {
    cwd: ROOT,
    stdio: 'pipe',
    encoding: 'utf8',
  });

  // 3. 文件清单完整且无多余文件
  const files1 = fs.readdirSync(outDir1).sort(codePointCompare);
  const files2 = fs.readdirSync(outDir2).sort(codePointCompare);
  check('Run 1 产出精确的 6 个纯数据文件', files1, EXPECTED_FILES);
  check('Run 2 产出精确的 6 个纯数据文件', files2, EXPECTED_FILES);

  // 4. zh-CN.json 精确校验（键数量、码点顺序、值一致性、零空值）
  const zhCnRaw = fs.readFileSync(path.join(outDir1, 'zh-CN.json'), 'utf8');
  const zhCnObj = JSON.parse(zhCnRaw);
  const dictKeys = Object.keys(dictionary).sort(codePointCompare);
  const exportedKeys = Object.keys(zhCnObj);
  check('zh-CN.json 词条数量与 src/dictionary.js 精确一致', exportedKeys.length, dictKeys.length);
  check('zh-CN.json 键顺序严格按确定性码点排序', exportedKeys, dictKeys);
  const emptyVals = Object.entries(zhCnObj).filter(([k, v]) => !k.trim() || typeof v !== 'string' || !v.trim());
  check('zh-CN.json 零空键与零空值', emptyVals, []);
  check('zh-CN.json 包含 Swarm 新补齐词条', zhCnObj['Clear filters'], '清除筛选');
  check('zh-CN.json 包含标准术语 Turbo mode -> 无限制模式', zhCnObj['Turbo mode'], '无限制模式');

  // 5. zh-CN.icu.json 结构与必填字段校验
  const icuRaw = fs.readFileSync(path.join(outDir1, 'zh-CN.icu.json'), 'utf8');
  const icuObj = JSON.parse(icuRaw);
  check('zh-CN.icu.json locale 为 zh-CN', icuObj.locale, 'zh-CN');
  check('zh-CN.icu.json format 为 ICU MessageFormat', icuObj.format, 'ICU MessageFormat');
  check('zh-CN.icu.json 模板数量与 count 一致且 >= 25', Array.isArray(icuObj.templates) && icuObj.templates.length === icuObj.count && icuObj.count >= 25, true);
  const badIcu = icuObj.templates.filter(
    (t) =>
      !t ||
      typeof t.id !== 'string' || !t.id.trim() ||
      typeof t.en !== 'string' || !t.en.trim() ||
      typeof t.zhCN !== 'string' || !t.zhCN.trim() ||
      typeof t.category !== 'string' || !t.category.trim() ||
      !t.example || typeof t.example.en !== 'string' || typeof t.example.zhCN !== 'string'
  );
  check('zh-CN.icu.json 每条模板字段 {id,en,zhCN,category,example} 均合法', badIcu, []);
  const categories = new Set(icuObj.templates.map((t) => t.category));
  for (const cat of ['greetings', 'quota', 'execution', 'swarm', 'automation', 'remote']) {
    check(`zh-CN.icu.json 覆盖分类 "${cat}"`, categories.has(cat), true);
  }

  // 6. GLOSSARY.md 核心术语与排版规范覆盖校验
  const glossaryRaw = fs.readFileSync(path.join(outDir1, 'GLOSSARY.md'), 'utf8');
  const requiredGlossaryTokens = [
    'Artifacts', '产物',
    'Account', '账户',
    'Sandbox', '沙盒',
    'Turbo', '无限制模式',
    'Agent', '智能体',
    'Subagent', '子智能体',
    'Workspace', '工作区',
    'Swarm',
    'Coordinator', '协调器',
    'AI Credits', 'AI 点数',
    'Google DeepMind',
  ];
  for (const tok of requiredGlossaryTokens) {
    check(`GLOSSARY.md 包含术语 "${tok}"`, glossaryRaw.includes(tok), true);
  }

  // 7. manifest.json 元数据与 SHA-256 校验和核验
  const manifestRaw = fs.readFileSync(path.join(outDir1, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  check('manifest.json targetVersion 与 package.json 一致', manifest.targetVersion, pkg.version);
  check('manifest.json license 为 MIT', manifest.license, 'MIT');
  check('manifest.json repository 归属正确', manifest.repository, 'antigravity-cn-community/Antigravity-Chinese-Localization');
  check('manifest.json dictionaryEntries 精确匹配', manifest.counts.dictionaryEntries, dictKeys.length);
  check('manifest.json icuTemplates 精确匹配', manifest.counts.icuTemplates, icuObj.count);
  check('manifest.json checksums["zh-CN.json"] SHA-256 匹配', manifest.checksums['zh-CN.json'], sha256File(path.join(outDir1, 'zh-CN.json')));
  check('manifest.json checksums["zh-CN.icu.json"] SHA-256 匹配', manifest.checksums['zh-CN.icu.json'], sha256File(path.join(outDir1, 'zh-CN.icu.json')));

  for (const fname of ['GLOSSARY.md', 'LICENSE', 'README.md', 'zh-CN.icu.json', 'zh-CN.json']) {
    const fpath = path.join(outDir1, fname);
    check(`manifest.json files["${fname}"].sha256 精确匹配`, manifest.files[fname].sha256, sha256File(fpath));
    check(`manifest.json files["${fname}"].bytes 精确匹配`, manifest.files[fname].bytes, fs.statSync(fpath).size);
  }

  // 8. 纯 LF、双次导出确定性与零注入/补丁关键词泄漏校验
  const forbiddenPatterns = [
    /preload\.js/i,
    /wizardPreload\.js/i,
    /app\.asar/i,
    /MutationObserver/,
    /DOM_TRANSLATOR_INJECTION/,
    /executeJavaScript/,
    /Antigravity 2\.0 Chinese Localization Engine/,
    /shouldSkipNode/,
    /translateNode/,
    /localize\.js/i,
  ];
  for (const fname of EXPECTED_FILES) {
    const buf1 = fs.readFileSync(path.join(outDir1, fname));
    const buf2 = fs.readFileSync(path.join(outDir2, fname));
    const txt1 = buf1.toString('utf8');
    check(`${fname} 保持纯 LF（无 CR）`, txt1.includes('\r'), false);
    check(`${fname} 双次导出字节级完全一致（确定性）`, buf1.equals(buf2), true);
    const leaks = forbiddenPatterns.filter((re) => re.test(txt1)).map((re) => re.source);
    check(`${fname} 零泄漏注入/preload/asar 关键词`, leaks, []);
  }
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}

console.log(`\n=== Ticket-66 测试总结: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  process.exit(1);
}
console.log('Ticket-66 全部通过');
