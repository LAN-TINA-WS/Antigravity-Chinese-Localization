'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');

console.log('=== 开始 Ticket-67 Antigravity 2.37.0 版本适配、主进程同步与 Issue #110 专项测试 ===\n');

const ROOT = path.resolve(__dirname, '..');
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

// -----------------------------------------------------------------------------
// 1. v2.37.0 版本号、文档与产物元数据一致性校验
// -----------------------------------------------------------------------------
console.log('--- 1. v2.37.0 版本号、主进程文件与文档元数据校验 ---');
const localizeSource = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf-8');
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
const extractedPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'extracted', 'package.json'), 'utf-8'));
const indexSource = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8');
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.en.md'), 'utf-8');
const archZh = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.md'), 'utf-8');
const archEn = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.en.md'), 'utf-8');
const changelogZh = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf-8');
const changelogEn = fs.readFileSync(path.join(ROOT, 'CHANGELOG.en.md'), 'utf-8');
const readyAsarPath = path.join(ROOT, 'app.asar.ready');

const curVerMatch = localizeSource.match(/const CURRENT_VERSION = ['"]([^'"]+)['"];/);
const relVerMatch = localizeSource.match(/const RELEASE_VERSION = ['"]([^'"]+)['"];/);
check('localize.js CURRENT_VERSION >= 2.37.0', Boolean(curVerMatch && compareSemver(curVerMatch[1], '2.37.0') >= 0), true);
check('localize.js RELEASE_VERSION >= 2.37.0', Boolean(relVerMatch && compareSemver(relVerMatch[1], '2.37.0') >= 0), true);
check('package.json version >= 2.37.0', compareSemver(rootPkg.version, '2.37.0') >= 0, true);
check('extracted/package.json version >= 2.37.0', compareSemver(extractedPkg.version, '2.37.0') >= 0, true);
check('app.asar.ready package.json version >= 2.37.0', compareSemver(readAsarPackageVersion(readyAsarPath), '2.37.0') >= 0, true);
check('index.html 控制中心显示 v2.37.0+', /控制中心 v2\.(3[7-9]\.|[4-9]\d\.)/.test(indexSource), true);
check('README.md 与 README.en.md 标注 v2.37.0+', readmeZh.includes('v2.37.0') && readmeEn.includes('v2.37.0'), true);
check('docs/architecture(.en).md 同步 v2.37.0+', archZh.includes('2.37.0') && archEn.includes('2.37.0'), true);
check('CHANGELOG.md 与 CHANGELOG.en.md 包含 v2.37.0 章节', changelogZh.includes('## v2.37.0 (2026-12-01)') && changelogEn.includes('## v2.37.0 (2026-12-01)'), true);
check('extractChangelogSection 精确提取 v2.37.0 章节', extractChangelogSection(changelogZh, '2.37.0').matchedExact, true);

// 主进程 v2.37.0 新文件与 loadingOverlay 窗口按钮汉化完整性校验
const distDir = path.join(ROOT, 'extracted', 'dist');
check('extracted/dist/mcpAppViews.js 已同步', fs.existsSync(path.join(distDir, 'mcpAppViews.js')), true);
check('extracted/dist/mcpAppViewPreload.js 已同步', fs.existsSync(path.join(distDir, 'mcpAppViewPreload.js')), true);

const customControlsPath = path.join(distDir, 'customWindowControls.js');
const windowControlsJs = fs.existsSync(customControlsPath)
  ? fs.readFileSync(customControlsPath, 'utf-8')
  : fs.readFileSync(path.join(distDir, 'loadingOverlay.js'), 'utf-8');
check(
  '自定义窗口按钮 LABELS (customWindowControls.js / loadingOverlay.js) 已汉化且 ACTIONS 保持英文原样',
  windowControlsJs.includes("minimize: '最小化'") &&
    windowControlsJs.includes("maximize: '最大化'") &&
    windowControlsJs.includes("close: '关闭'") &&
    windowControlsJs.includes("'minimize'") &&
    windowControlsJs.includes("'maximize'") &&
    windowControlsJs.includes("'close'"),
  true
);

const utilsJs = fs.readFileSync(path.join(distDir, 'utils.js'), 'utf-8');
check(
  'extracted/dist/utils.js 保留 v2.37.0 mcpAppViews 逻辑与严格 plugin:// 子框架汉化钩子',
  utilsJs.includes('mcpAppViews') &&
    (utilsJs.includes('isCustomWindowControlsEnabled') || utilsJs.includes('customWindowControls')) &&
    utilsJs.includes('!/^plugin:\\/\\//i.test(frameUrl)'),
  true
);

// -----------------------------------------------------------------------------
// 2. Web UI v2.37.0 与 Issue #110 静态词条校验
// -----------------------------------------------------------------------------
console.log('\n--- 2. Web UI v2.37.0 与 Issue #110 静态词条校验 ---');
const { translateString, translateNode } = loadTranslatorSandbox();

const staticChecks = [
  // Issue #110 & 模型选择器套餐锁定/升级引导
  ['Paid Pro', '付费版 Pro'],
  ['Paid Ultra', '付费版 Ultra'],
  ['Upgrade for access', '升级以获取访问权限'],
  ['Not available on your plan', '当前套餐暂不支持'],
  [', not available, opens in your browser', '，暂不可用，将在浏览器中打开'],
  ['(opens in your browser)', '（将在浏览器中打开）'],
  [' (opens in your browser)', ' （将在浏览器中打开）'],
  [
    'Available on paid Google AI Pro and Ultra plans. Not included with your current plan.',
    '仅适用于付费版 Google AI Pro 和 Ultra 套餐，当前套餐未包含。',
  ],
  ['Starter Quota', '入门配额'],
  ['Higher limits on AI Pro', '升级 AI Pro 获取更高额度'],
  ['Start paid Pro for Argon & Neon', '开通付费版 Pro 以使用 Argon & Neon'],
  ['Higher limits on AI Ultra', '升级 AI Ultra 获取更高额度'],
  ['Upgrade to AI Pro', '升级至 AI Pro'],
  ['Upgrade to AI Ultra', '升级至 AI Ultra'],
  ['Upgrade to Google AI Pro', '升级至 Google AI Pro'],
  ['Upgrade to Google AI Ultra', '升级至 Google AI Ultra'],
  ['Upgrade for highest rate limits', '升级以获取最高速率限额'],
  ['View plans', '查看套餐'],

  // 远程自动化对话卡片与编辑入口
  ['Edit in chat', '在对话中编辑'],
  ['Set up remote automation in chat', '在对话中设置远程自动化'],
  ['Set up or change a remote automation in chat', '在对话中设置或修改远程自动化'],
  [
    'Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.',
    '描述要运行的任务及时间，智能体会补充询问细节并为你配置计划调度。',
  ],
  ['Set up in chat', '在对话中设置'],

  // 会话互动、消息引用、线程链接与 @提及分组
  ['People', '成员'],
  ['1 person', '1 人'],
  ['1 other', '其他 1 人'],
  ['Remove your reaction', '移除你的回应'],
  ['Thumbs up', '赞'],
  ['Thumbs down', '踩'],
  ['Thread link copied', '已复制线程链接'],
  ['Copy thread link', '复制线程链接'],
  ['Copied thread link', '已复制线程链接'],
  ['Quoted message', '引用的消息'],

  // 插件主题、登录状态、通用链接标题错误与沙盒预览报错
  ['Sign-in is currently unavailable.', '当前无法使用登录功能。'],
  ['Add & apply', '添加并应用'],
  ['Enable & apply', '启用并应用'],
  ['Adding...', '正在添加...'],
  ['Enabling...', '正在启用...'],
  ['Unnamed Theme', '未命名主题'],
  ["Couldn't load link title", '无法加载链接标题'],
  ["You don't have access to this link, so its title couldn't be added.", '你没有此链接的访问权限，因此无法添加其标题。'],
  ["Timed out fetching the link's title.", '获取链接标题超时。'],
  ["Couldn't fetch the link's title.", '无法获取链接标题。'],
  ['Too many queued sandbox preview requests', '沙盒预览请求排队过多'],
  ['Server-Sent Events are not supported in sandbox preview', '沙盒预览暂不支持 Server-Sent Events'],
  ['Sandbox is not running', '沙盒未在运行'],
  ['waiting for the pointer', '等待光标'],
];

for (const [src, expected] of staticChecks) {
  check(`静态词条 "${src}"`, translateString(src), expected);
}

// -----------------------------------------------------------------------------
// 3. Web UI v2.37.0 动态规则、$ 安全性与防误伤校验
// -----------------------------------------------------------------------------
console.log('\n--- 3. Web UI v2.37.0 动态规则、$ 安全性与防误伤校验 ---');
const dynamicChecks = [
  // Issue #110 套餐泛化规则（覆盖单/多套餐、是否含 paid、or/牛津逗号、单句变体及 $& 字符安全）
  [
    'Available on paid Google AI Ultra plan. Not included with your current plan.',
    '仅适用于付费版 Google AI Ultra 套餐，当前套餐未包含。',
  ],
  [
    'Available on paid Google AI Pro plan. Not included with your current plan.',
    '仅适用于付费版 Google AI Pro 套餐，当前套餐未包含。',
  ],
  [
    'Available on Google AI Pro and Ultra plans. Not included with your current plan.',
    '仅适用于 Google AI Pro 和 Ultra 套餐，当前套餐未包含。',
  ],
  [
    'Available on paid Google AI Pro or Ultra plans. Not included with your current plan.',
    '仅适用于付费版 Google AI Pro 或 Ultra 套餐，当前套餐未包含。',
  ],
  [
    'Available on paid Google AI Pro, Ultra, and Enterprise plans. Not included with your current plan.',
    '仅适用于付费版 Google AI Pro, Ultra 和 Enterprise 套餐，当前套餐未包含。',
  ],
  [
    'Available on paid Google AI Pro and Ultra plans.',
    '仅适用于付费版 Google AI Pro 和 Ultra 套餐。',
  ],
  [
    'Available on paid Plan $& and Ultra plans. Not included with your current plan.',
    '仅适用于付费版 Plan $& 和 Ultra 套餐，当前套餐未包含。',
  ],

  // 通用提供商链接标题解析错误
  ["Couldn't load GitHub link title", '无法加载 GitHub 链接标题'],
  ["Couldn't load Linear $1 link title", '无法加载 Linear $1 链接标题'],
  [
    "You don't have access to this Google Drive link, so its title couldn't be added.",
    '你没有此 Google Drive 链接的访问权限，因此无法添加其标题。',
  ],
  [
    "You don't have access to this Figma $& link, so its title couldn't be added.",
    '你没有此 Figma $& 链接的访问权限，因此无法添加其标题。',
  ],
  ["Timed out fetching the Google Drive link's title.", '获取 Google Drive 链接标题超时。'],
  ["Couldn't fetch the Notion link's title.", '无法获取 Notion 链接标题。'],

  // 表情回应详情与汇总标签（含 3~5 长全名、You 开头与中文顿号）
  ['React with 👍', '使用 👍 回应'],
  ['React with 👍$&', '使用 👍$& 回应'],
  ['5 people', '5 人'],
  ['3 others', '其他 3 人'],
  ['and 1 other', '以及其他 1 人'],
  ['and 4 others', '以及其他 4 人'],
  ['Alice and 1 other', 'Alice 以及其他 1 人'],
  ['You and 1 other', '你 以及其他 1 人'],
  ['Alice, Bob, and 2 others', 'Alice、Bob 以及其他 2 人'],
  ['1 person reacted with 👍', '1 人添加了回应 👍'],
  ['5 people reacted with 👍', '5 人添加了回应 👍'],
  ['Alice and 2 others reacted with 👍', 'Alice 以及其他 2 人添加了回应 👍'],
  ['Alice, Bob, and 3 others reacted with heart', 'Alice、Bob 以及其他 3 人添加了回应 爱心'],
  ['You and Alice reacted with 👍', '你 和 Alice 添加了回应 👍'],
  ['Alice Johnson, Bob Williams, and Carol Davis reacted with 👍', 'Alice Johnson、Bob Williams 和 Carol Davis 添加了回应 👍'],
  ['Christopher Alexander and Elizabeth Montgomery reacted with 👍', 'Christopher Alexander 和 Elizabeth Montgomery 添加了回应 👍'],
  ['Alice reacted with 👍', 'Alice 添加了回应 👍'],

  // 登录重试、插件主题与远程自动化无障碍标签
  ['Retry loading sign-in for Figma', '重试加载 Figma 的登录页面'],
  ['Retry loading sign-in for Corp $&', '重试加载 Corp $& 的登录页面'],
  ['Add & apply Catppuccin', '添加并应用 Catppuccin'],
  ['Enable & apply Dracula $1', '启用并应用 Dracula $1'],
  ['Edit Daily Digest in chat', '在对话中编辑 Daily Digest'],
  ['Edit Sync $& Job in chat', '在对话中编辑 Sync $& Job'],

  // 远程协作光标状态标签
  ['Alice · typing', 'Alice · 输入中'],
  ['Bob · looking', 'Bob · 查看中'],
  ['Carol · scroll ↕', 'Carol · 滚动 ↕'],
  ['Dave · press · waiting for the pointer', 'Dave · 点击 · 等待光标'],
  ['Eve · waiting for the pointer', 'Eve · 等待光标'],
  ['Agent $& · pointer · waiting for the pointer', 'Agent $& · 指针 · 等待光标'],
];

for (const [src, expected] of dynamicChecks) {
  check(`动态规则 "${src}"`, translateString(src), expected);
}

// aria-label 专属主题/插件动作标签校验（仅作用于 aria-label，绝不误伤普通文本节点）
const ariaChecks = [
  ['Adding catppuccin', '正在添加 catppuccin'],
  ['Enabling one-dark-pro', '正在启用 one-dark-pro'],
  ['Adding Catppuccin for VSCode', '正在添加 Catppuccin for VSCode'],
  ['Adding Next.js', '正在添加 Next.js'],
  ['Apply One Dark Pro', '应用 One Dark Pro'],
  ['Applied Tokyo Night', '已应用 Tokyo Night'],
];
for (const [rawAria, expectedAria] of ariaChecks) {
  const attrs = { 'aria-label': rawAria };
  const btn = {
    nodeType: 1,
    tagName: 'BUTTON',
    childNodes: [],
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(attrs, k),
    getAttribute: (k) => attrs[k] || null,
    setAttribute: (k, v) => { attrs[k] = v; },
  };
  translateNode(btn);
  check(`aria-label 动作标签 "${rawAria}"`, attrs['aria-label'], expectedAria);
}

// <option value="..."> 与权限规则内联编辑 aria-label="Cancel" 防破坏回归守卫
{
  const optAttrs = { value: 'all' };
  const optText = { nodeType: 3, nodeValue: 'All Workspaces' };
  const optEl = {
    nodeType: 1,
    tagName: 'OPTION',
    childNodes: [optText],
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(optAttrs, k),
    getAttribute: (k) => optAttrs[k] || null,
    setAttribute: (k, v) => { optAttrs[k] = v; },
  };
  optText.parentElement = optEl;
  translateNode(optEl);
  check('<option value="all"> 底层 value 属性绝对保持英文原值', optAttrs.value, 'all');
  check('<option> 可见文本 "All Workspaces" 正常汉化', optText.nodeValue, '所有工作区');

  const cancelAttrs = { 'aria-label': 'Cancel' };
  const cancelBtn = {
    nodeType: 1,
    tagName: 'BUTTON',
    childNodes: [],
    parentElement: { querySelector: (sel) => (sel === 'input' ? { tagName: 'INPUT' } : null) },
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(cancelAttrs, k),
    getAttribute: (k) => cancelAttrs[k] || null,
    setAttribute: (k, v) => { cancelAttrs[k] = v; },
  };
  translateNode(cancelBtn);
  check('内联编辑紧邻 <input> 的 <button aria-label="Cancel"> 保留原始 Cancel 供 onBlur 判定', cancelAttrs['aria-label'], 'Cancel');
}

// 防误伤回归测试：确保普通英文句、开发框架名、文件名与非目标文本不被误译
const antiFalsePositiveCases = [
  'React with TypeScript',
  'React with Vite',
  'React with Next.js',
  'React with Tailwind',
  'Adding React Router',
  'Adding Tailwind CSS',
  'Adding TypeScript Support',
  'Adding User Authentication',
  'Enabling Dark Mode',
  'Enabling Auto Save',
  'Enabling Strict Mode',
  'Adding support for TypeScript 5.8',
  'Enabling feature flags for testing',
  'README.md and 2 others',
  'package.json, tsconfig.json, and 3 others',
  'Error: failed to connect, and 2 others',
  'Alice',
  'Alice · FooBarBaz',
  'The server reacted with 500 Internal Server Error',
  'Available on all platforms for free.',
];
for (const raw of antiFalsePositiveCases) {
  check(`防误伤保留原样 "${raw}"`, translateString(raw), raw);
}

// -----------------------------------------------------------------------------
// 4. 实装产物 preload.js 与 wizardPreload.js 纯 LF 与单标记校验
// -----------------------------------------------------------------------------
console.log('\n--- 4. 实装产物 preload.js 与 wizardPreload.js 校验 ---');
const preloadJs = fs.readFileSync(path.join(distDir, 'preload.js'), 'utf-8');
const wizardPreloadJs = fs.readFileSync(path.join(distDir, 'ideInstall', 'wizardPreload.js'), 'utf-8');
const START_MARKER = '// Antigravity 2.0 Chinese Localization Engine Enhanced';
const END_MARKER = '// Antigravity 2.0 Chinese Localization Engine End';

check('extracted/dist/preload.js 纯 LF 且单引擎起止标记', !preloadJs.includes('\r\n') && preloadJs.split(START_MARKER).length - 1 === 1 && preloadJs.split(END_MARKER).length - 1 === 1, true);
check('extracted/dist/ideInstall/wizardPreload.js 纯 LF 且单引擎起止标记', !wizardPreloadJs.includes('\r\n') && wizardPreloadJs.split(START_MARKER).length - 1 === 1 && wizardPreloadJs.split(END_MARKER).length - 1 === 1, true);
check(
  'extracted/dist/preload.js 包含 v2.37.0 mcpAppViews IPC 与新增汉化规则',
  preloadJs.includes('MCP_APP_VIEWS_ARG') &&
    preloadJs.includes('付费版 Pro') &&
    preloadJs.includes('升级以获取访问权限') &&
    preloadJs.includes('在对话中设置或修改远程自动化') &&
    preloadJs.includes('移除你的回应') &&
    wizardPreloadJs.includes('付费版 Pro') &&
    wizardPreloadJs.includes('在对话中设置或修改远程自动化'),
  true
);

console.log(`\n========== 测试完成: ${passed}/${total} 全部通过 ==========`);
if (passed !== total) {
  process.exit(1);
}
