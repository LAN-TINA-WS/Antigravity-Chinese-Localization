'use strict';

/**
 * Ticket-73：Antigravity v2.39.0 官方大版本全量适配与 P0/P1 回归守卫测试
 *
 * 覆盖内容：
 * 1. v2.39.0 版本元数据一致（localize.js / package.json / extracted / app.asar.ready / index.html / README / CHANGELOG / architecture）；
 * 2. 主进程补丁核验（dist/tray.js formatRunningAgentsLabel & offset+position WSL 菜单、desktopTrayController.js 停止全部桌面智能体、icon.ico 存在与 --unpack icon.ico、fgStage.js 同步）；
 * 3. DOM 引擎 P0 回归修复（退役旧版 getBoundingClientRect 劫持、context-usage-panel 单节点 N% used、after relaunching、5-hour rolling limit、Always isn't offered 牛津逗号单/多节点、Open ... to review and allow）；
 * 4. P1 v2.39.0 新界面防误译保护（HTML 产物评论卡片与锚点、新版终端底栏与动态标签页标题、自定义会话分组、分支/工作树标签、Fork 原对话标题、Diff 对应轮次提问、远程搜索结果，及放行 project-header-offline）；
 * 5. Settings Search 通用 Screen › Section 面包屑翻译、单节点 settings-search-empty 与扩展中文关键词提示；
 * 6. Wave 1~3 全量静态词条与动态规则（含 $ 注入安全、幂等与负向反误伤断言）。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { dictionary } = require('../src/dictionary');
const { readAsarPackageVersion } = require('../asar-version');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');

const ROOT = path.resolve(__dirname, '..');
const {
  translateString,
  translateNode,
  tryCombinedSentenceTranslation,
  shouldSkipNode,
} = loadTranslatorSandbox();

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

function mockText(val) {
  return { nodeType: 3, nodeValue: val, parentElement: null };
}

function mockEl(tagName, children = [], attrs = {}, classes = []) {
  const classSet = new Set(classes);
  const el = {
    nodeType: 1,
    tagName: String(tagName || 'DIV').toUpperCase(),
    childNodes: [],
    parentElement: null,
    attributes: new Map(Object.entries(attrs)),
    className: classes.join(' '),
    classList: {
      contains: (c) => classSet.has(c),
      add: (c) => { classSet.add(c); el.className = [...classSet].join(' '); },
    },
    isContentEditable: false,
    setAttribute(k, v) { this.attributes.set(k, String(v)); },
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; },
    hasAttribute(k) { return this.attributes.has(k); },
    matches(sel) {
      if (sel.includes('[data-testid=')) {
        const m = sel.match(/\[data-testid="([^"]+)"\]/);
        if (m && this.getAttribute('data-testid') !== m[1]) return false;
      }
      if (sel.includes('[role="button"]')) {
        if (this.getAttribute('role') !== 'button') return false;
      }
      if (sel.includes('[aria-label]')) {
        if (!this.hasAttribute('aria-label')) return false;
      }
      return true;
    },
    closest(selector) {
      const parts = selector.split(',').map((s) => s.trim());
      let cur = this;
      while (cur) {
        for (const p of parts) {
          if (p.startsWith('[data-testid="') && p.endsWith('"]')) {
            const want = p.slice('[data-testid="'.length, -2);
            if (cur.getAttribute && cur.getAttribute('data-testid') === want) return cur;
          } else if (p === 'button[data-project-card="true"]') {
            if (cur.tagName === 'BUTTON' && cur.getAttribute('data-project-card') === 'true') return cur;
          }
        }
        cur = cur.parentElement;
      }
      return null;
    },
    get firstChild() {
      return this.childNodes[0] || null;
    },
    get textContent() {
      return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
    },
  };
  for (const ch of children) {
    ch.parentElement = el;
    el.childNodes.push(ch);
  }
  return el;
}

console.log('=== 开始 Ticket-73 Antigravity v2.39.0 全量适配专项回归测试 ===\n');

// ---------------------------------------------------------------------------
// 1. 版本元数据与文档一致性
// ---------------------------------------------------------------------------
const localizeSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf8');
const curVer = (localizeSrc.match(/const CURRENT_VERSION = '([^']+)'/) || [])[1];
const relVer = (localizeSrc.match(/const RELEASE_VERSION = '([^']+)'/) || [])[1];
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const extPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'extracted', 'package.json'), 'utf8'));
const readyAsarVer = readAsarPackageVersion(path.join(ROOT, 'app.asar.ready'));
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const indexVer = (indexHtml.match(/控制中心 v([0-9.]+)/) || [])[1];
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.en.md'), 'utf8');
const changelogZh = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const changelogEn = fs.readFileSync(path.join(ROOT, 'CHANGELOG.en.md'), 'utf8');
const archZh = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.md'), 'utf8');
const archEn = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.en.md'), 'utf8');

check('localize.js CURRENT_VERSION >= 2.39.0', compareSemver(curVer, '2.39.0') >= 0, true);
check('localize.js RELEASE_VERSION >= 2.39.0', compareSemver(relVer, '2.39.0') >= 0, true);
check('package.json version >= 2.39.0', compareSemver(rootPkg.version, '2.39.0') >= 0, true);
check('extracted/package.json version >= 2.39.0', compareSemver(extPkg.version, '2.39.0') >= 0, true);
check('app.asar.ready version >= 2.39.0', compareSemver(readyAsarVer, '2.39.0') >= 0, true);
check('index.html 控制中心版本号 >= 2.39.0', Boolean(indexVer) && compareSemver(indexVer, '2.39.0') >= 0, true);
const readmeZhVer = (readmeZh.match(/Antigravity v([0-9.]+)\+/) || [])[1];
const readmeEnVer = (readmeEn.match(/Antigravity v([0-9.]+)\+/) || [])[1];
check(
  'README.md 与 README.en.md 同步 v2.39.0+',
  Boolean(readmeZhVer && readmeEnVer) && compareSemver(readmeZhVer, '2.39.0') >= 0 && compareSemver(readmeEnVer, '2.39.0') >= 0,
  true
);
check('docs/architecture.md 与 architecture.en.md 同步 v2.39.0', archZh.includes('v2.39.0') && archEn.includes('v2.39.0'), true);
check('extractChangelogSection 精确提取 2.39.0 发布说明', extractChangelogSection(changelogZh, '2.39.0').matchedExact && extractChangelogSection(changelogEn, '2.39.0').matchedExact, true);

// ---------------------------------------------------------------------------
// 2. 主进程补丁与 icon.ico 打包契约
// ---------------------------------------------------------------------------
const trayJs = fs.readFileSync(path.join(ROOT, 'extracted', 'dist', 'tray.js'), 'utf8');
const desktopTrayJs = fs.readFileSync(path.join(ROOT, 'extracted', 'dist', 'computer', 'desktopTrayController.js'), 'utf8');
const ipcJs = fs.readFileSync(path.join(ROOT, 'extracted', 'dist', 'ipcHandlers.js'), 'utf8');

check('extracted/icon.ico 与 extracted/dist/computer/fgStage.js 已同步', fs.existsSync(path.join(ROOT, 'extracted', 'icon.ico')) && fs.existsSync(path.join(ROOT, 'extracted', 'dist', 'computer', 'fgStage.js')), true);
check('localize.js packAsar 支持按需 --unpack icon.ico', localizeSrc.includes("'--unpack', 'icon.ico'"), true);
check('dist/tray.js 已汉化 formatRunningAgentsLabel 与 offset + position WSL 菜单', trayJs.includes('个智能体运行中') && trayJs.includes('没有智能体在运行') && trayJs.includes("options.label === 'Connect to WSL'") && trayJs.includes('offset + position'), true);
check('dist/computer/desktopTrayController.js 已汉化停止全部桌面智能体', desktopTrayJs.includes("label: '停止全部桌面智能体'"), true);
check('dist/ipcHandlers.js 包含 v2.39.0 右键菜单项（Fork/Snooze/Word Wrap）', ipcJs.includes("'Fork': '派生'") && ipcJs.includes("'Snooze': '稍后提醒'") && ipcJs.includes("'Disable Word Wrap': '关闭自动换行'"), true);

// ---------------------------------------------------------------------------
// 3. DOM 引擎 P0 回归修复
// ---------------------------------------------------------------------------
const domSrc = fs.readFileSync(path.join(ROOT, 'src', 'dom-translator.js'), 'utf8');
check('旧版 getBoundingClientRect 劫持已退役', !domSrc.includes('Element.prototype.getBoundingClientRect ='), true);
check('context-usage-panel 单节点 N% used 翻译', translateString('42% used'), '42% 已使用');
check('短窗口限额 7d limit / 24h limit 泛化翻译', [translateString('7d limit'), translateString('24h limit')], ['7 天限额', '24 小时限额']);
check('API Key after relaunching 提示翻译', translateString('Changes take effect after relaunching Antigravity.'), '重启 Antigravity 后更改生效。');
check('API Key Failed to relaunch 提示翻译', translateString('Failed to relaunch Antigravity. Please relaunch manually.'), '重启 Antigravity 失败，请手动重新启动。');
check('5 小时滚动限流独立提示', translateString('Your 5-hour usage limit has been reached.'), '您的 5 小时用量上限已达。');
check('5 小时滚动限流带刷新时间提示', translateString('Your 5-hour usage limit has been reached. It will refresh on Dec 8, 2026, 6:00 PM.'), '您的 5 小时用量上限已达，将于 Dec 8, 2026, 6:00 PM 刷新。');
check(
  '5 小时滚动限流与超额启用组合提示',
  translateString('Your 5-hour usage limit has been reached. It will refresh on 6:00 PM. To continue using this model now, enable AI Credit overages.'),
  '您的 5 小时用量上限已达，将于 6:00 PM 刷新。若要立即继续使用此模型，请开启 AI 点数超限使用。'
);
check(
  'Always 禁用说明单节点牛津逗号形态',
  translateString("Always isn't offered for Chrome: it can reach your messages, files, or the web."),
  '不支持设置“始终允许”：Chrome——它可访问您的消息、文件或网络。'
);
check(
  '桌面审批新文案 Open {app} to review and allow this action.',
  [
    translateString('Open Antigravity to review and allow this action.'),
    translateString('Open the desktop app to review and allow this action.'),
  ],
  ['请打开 Antigravity 以审查并允许此操作。', '请打开桌面应用以审查并允许此操作。']
);

// ---------------------------------------------------------------------------
// 4. P1 新界面防误译保护与 project-header-offline 放行
// ---------------------------------------------------------------------------
{
  const commentCard = mockEl('div', [mockText('Settings')], { 'data-testid': 'comment-card-text' });
  check('HTML 产物评论卡片 comment-card-text 受保护不被误译', shouldSkipNode(commentCard.childNodes[0]), true);

  const anchorPill = mockEl('span', [mockText('Default')], { 'data-testid': 'pill-comment-anchor-text' });
  check('HTML 产物划词引用 pill-comment-anchor-text 受保护', shouldSkipNode(anchorPill.childNodes[0]), true);

  const customGroup = mockEl('div', [mockText('Tools')], { 'data-testid': 'conversation-group-header' });
  check('自定义会话分组 conversation-group-header 受保护', shouldSkipNode(customGroup.childNodes[0]), true);

  const termDynRow = mockEl('div', [mockText('logs')], { 'data-testid': 'bottom-terminal-panel-row-1' });
  const termDefRow = mockEl('div', [mockText('Terminal')], { 'data-testid': 'bottom-terminal-panel-row-2' });
  check('新版终端底栏动态标题 logs 受保护', shouldSkipNode(termDynRow.childNodes[0]), true);
  check('新版终端底栏默认占位 Terminal 放行翻译', shouldSkipNode(termDefRow.childNodes[0]), false);

  const auxDynTab = mockEl('span', [mockText('status')], {}, ['agy-aux-tab-title']);
  const auxDefTab = mockEl('span', [mockText('Files')], {}, ['agy-aux-tab-title']);
  check('侧栏辅助标签页动态标题 status 受保护', shouldSkipNode(auxDynTab.childNodes[0]), true);
  check('侧栏辅助标签页内置标签 Files 放行翻译', shouldSkipNode(auxDefTab.childNodes[0]), false);

  const branchOpt = mockEl('div', [mockText('default')], { 'data-testid': 'branch-option' });
  check('分支名选择器 branch-option 受保护', shouldSkipNode(branchOpt.childNodes[0]), true);

  const wtCustom = mockEl('span', [mockText('docs')], { 'data-testid': 'jj-worktree-selector-label' });
  const wtLocal = mockEl('span', [mockText('Local')], { 'data-testid': 'jj-worktree-selector-label' });
  check('工作树自定义目录名 docs 受保护', shouldSkipNode(wtCustom.childNodes[0]), true);
  check('工作树内置标签 Local 放行翻译', shouldSkipNode(wtLocal.childNodes[0]), false);

  const diffWrap = mockEl('div', [
    mockEl('div', [mockText('For Turn')]),
    mockEl('div', [mockText('Continue')]),
  ]);
  check('Diff For Turn 下方原始用户提问 Continue 受保护', shouldSkipNode(diffWrap.childNodes[1].childNodes[0]), true);

  const forkWrap = mockEl('div', [
    mockEl('span', [mockText('Forked from')]),
    mockEl('button', [mockText('New Project')]),
  ]);
  check('Forked from 旁父对话标题 New Project 受保护', shouldSkipNode(forkWrap.childNodes[1].childNodes[0]), true);

  const forkFallbackWrap = mockEl('div', [
    mockEl('span', [mockText('Forked from')]),
    mockEl('button', [mockText('Original conversation')]),
  ]);
  check('Forked from 旁默认占位 Original conversation 放行翻译', shouldSkipNode(forkFallbackWrap.childNodes[1].childNodes[0]), false);

  const remoteSearchRes = mockEl('div', [mockText('Settings')], { 'data-testid': 'agent-remote-session-search-result' });
  check('远程会话搜索结果摘要受保护', shouldSkipNode(remoteSearchRes.childNodes[0]), true);

  const projHeader = mockEl('button', [
    mockEl('span', [mockText('Tools')], { 'data-testid': 'project-header-name' }),
    mockEl('span', [mockText(' · Offline')], { 'data-testid': 'project-header-offline' }),
  ], { 'data-testid': 'project-header', 'data-project-card': 'true' });
  check('用户项目名 project-header-name 继续受保护', shouldSkipNode(projHeader.childNodes[0].childNodes[0]), true);
  check('用户项目离线后缀 project-header-offline 放行汉化', shouldSkipNode(projHeader.childNodes[1].childNodes[0]), false);
  check('离线后缀翻译准确', translateString(' · Offline'), ' · 离线');
}

// ---------------------------------------------------------------------------
// 5. Settings Search 通用面包屑与单节点空态
// ---------------------------------------------------------------------------
check('Settings Search 通用面包屑 General › Global Permissions', translateString('General › Global Permissions'), '通用 › 全局权限');
check('Settings Search 通用面包屑 Models › Orchestrator Settings', translateString('Models › Orchestrator Settings'), '模型 › Orchestrator 设置');
check('Settings Search 通用面包屑 Appearance › Dark Theme', translateString('Appearance › Dark Theme'), '外观 › 深色主题');
check('Settings Search 扩展中文提示（字体）', translateString('No settings match “字体”'), '未找到与“字体”匹配的设置。可试试英文关键词 font。');
check('Settings Search 扩展中文提示（沙盒）', translateString('No settings match “沙盒”'), '未找到与“沙盒”匹配的设置。可试试英文关键词 sandbox。');
{
  const pSingle = mockEl('p', [mockText('No settings match “外观”')], { 'data-testid': 'settings-search-empty' });
  translateNode(pSingle);
  check('v2.39.0 单节点 settings-search-empty 完整翻译', pSingle.textContent, '未找到与“外观”匹配的设置。可试试英文关键词 appearance。');
}

// ---------------------------------------------------------------------------
// 6. Wave 1~3 核心词条与动态规则（含 $ 安全与负向反误伤）
// ---------------------------------------------------------------------------
const staticCases = [
  ['Run commands in sandbox; ask before sensitive operations.', '在沙盒中运行命令；执行敏感操作前询问。'],
  ['Forked conversation ready', '派生的对话已就绪'],
  ['Organization prepaid AI credits are empty', '组织预付 AI 点数已用尽'],
  ['Pay-as-you-go usage is not enabled', '未启用按量付费'],
  ['Get more access', '获取更多额度'],
  ['Guided model selection', '引导式模型选择'],
  ['Agent emotes', '智能体动态表情'],
  ['Your MCP servers', '您的 MCP 服务器'],
  ['Sign in with OAuth', '使用 OAuth 登录'],
  ['Computer Use', '桌面控制'],
  ['Window hidden for privacy', '为保护隐私已隐藏窗口'],
  ['Snooze conversation', '稍后提醒此对话'],
  ['Wake now', '立即唤醒'],
  ['Route to this thread', '路由到此话题'],
  ['Executing notebook cells', '正在执行 Notebook 单元格'],
  ['Type a message or attach a file to send', '输入消息或附加文件后发送'],
  ['Cancel (⌃C)', '取消 (⌃C)'],
];
for (const [en, zh] of staticCases) {
  check(`静态词条: ${en}`, translateString(en), zh);
}

const dynamicCases = [
  ['12 results', '12 条结果'],
  ['Gemini Enterprise for Acme $& Corp', 'Gemini Enterprise（Acme $& Corp）'],
  ['Available for my-proj-$1 project', '适用于 my-proj-$1 项目'],
  ['prod-box.internal is not responding.', 'prod-box.internal 无响应。'],
  ['Update Antigravity on dev-vm to continue here.', '请更新 dev-vm 上的 Antigravity 以在此继续。'],
  ['Disable Word Wrap (Alt+Z)', '关闭自动换行（Alt+Z）'],
  ['Running for 2m 15s', '已运行 2 分钟 15 秒'],
  ['Automation backlog (4)', '自动化待办队列（4）'],
  ['Started "Daily Sync".', '已启动“Daily Sync”。'],
  ['Handler #3', '处理程序 #3'],
  ['Allow the Gmail plugin to send an email?', '允许 Gmail 插件执行“send an email”吗？'],
  ['3 new team agents available', '有 3 个新团队智能体可用'],
  ['Show in Sidebar (2/5)', '在侧边栏中显示（2/5）'],
  ['5 computer steps', '5 个桌面操作步骤'],
  ['Enter credentials directly in Slack, then reply in chat.', '请直接在 Slack 中输入凭据，然后回到对话回复。'],
  ['Snoozed "Fix $& bug"', '已为“Fix $& bug”设置稍后提醒'],
  ['Model unavailable, retrying in 5s (attempt 2)', '模型暂不可用，5 秒后重试（第 2 次尝试）'],
  ['Project demo-app already exists for this folder. Would you like to continue using it or make a new one?', '此文件夹已存在项目 demo-app。您想继续使用该项目还是新建一个？'],
  ['Committed to feat/v2.39.0', '已提交到分支 feat/v2.39.0'],
  ['Delete all Personal Agents data', '删除全部个人智能体数据'],
  ['Delete all temp data', 'Delete all temp data'],
];
for (const [en, zh] of dynamicCases) {
  check(`动态规则: ${en}`, translateString(en), zh);
}

// 媒体命名预览无障碍标签（通过 translateNode 走真实 translateMediaAccessibility 路径）
{
  const trigger = mockEl('div', [], { role: 'button', 'aria-label': 'Open image preview screenshot.png' });
  const wrap = mockEl('div', [mockEl('div', [trigger])], {}, ['group/media']);
  translateNode(wrap);
  check('媒体命名预览 aria-label 翻译', trigger.getAttribute('aria-label'), '打开图片预览：screenshot.png');
}

// ---------------------------------------------------------------------------
// 7. 左上角 Logo 菜单（app-logo-menu）与纯元素兄弟列表防 tryCombinedSentenceTranslation 误拼毒化
// ---------------------------------------------------------------------------
{
  // 真实 Chromium 下 child.firstChild 存在，复现 <div role="group"><div role="presentation">Version 2.39.0</div><div role="menuitem">Check for Updates</div></div>
  const versionItem = mockEl('div', [mockText('Version 2.39.0')], { role: 'presentation' });
  const checkUpdatesItem = mockEl('div', [mockText('Check for Updates')], { role: 'menuitem', tabindex: '-1' }, ['agy-overlay-item']);
  const updateGroup = mockEl('div', [versionItem, checkUpdatesItem], { role: 'group' }, ['flex', 'flex-col', 'gap-px']);
  const fileTrigger = mockEl('div', [mockEl('span', [mockText('File')])], { role: 'menuitem', 'data-testid': 'app-logo-menu-file-trigger' });
  const zoomTrigger = mockEl('div', [mockEl('span', [mockText('Zoom')])], { role: 'menuitem', 'data-testid': 'app-logo-menu-zoom-trigger' });
  const topGroup = mockEl('div', [fileTrigger, zoomTrigger], { role: 'group' });
  const logoMenu = mockEl('div', [topGroup, updateGroup], { role: 'menu', 'data-testid': 'app-logo-menu' });

  check('app-logo-menu 底部分组不触发 tryCombinedSentenceTranslation 拼句', tryCombinedSentenceTranslation(updateGroup), false);
  translateNode(logoMenu);
  check('app-logo-menu File 翻译正确', fileTrigger.textContent, '文件');
  check('app-logo-menu Zoom 翻译正确', zoomTrigger.textContent, '缩放');
  check('app-logo-menu Version 2.39.0 翻译正确', versionItem.textContent, '版本 2.39.0');
  check('app-logo-menu Check for Updates 不再被误标跳过并正常译为 检查更新', checkUpdatesItem.textContent, '检查更新');

  // 其他同类纯元素兄弟堆栈（Your Plan / Updated / Project 前缀后紧跟另一独立元素）
  const planStack = mockEl('div', [
    mockEl('div', [mockText('Your Plan: Pro')]),
    mockEl('div', [mockText('Manage Subscription')]),
  ]);
  check('Your Plan 兄弟 div 堆栈不触发组合句误拼', tryCombinedSentenceTranslation(planStack), false);
  translateNode(planStack);
  check('Your Plan 兄弟 div 堆栈首项翻译', planStack.childNodes[0].textContent, '当前方案：Pro');
  check('Your Plan 兄弟 div 堆栈次项 Manage Subscription 正常翻译', planStack.childNodes[1].textContent, '管理订阅计划');

  const spanPair = mockEl('div', [
    mockEl('span', [mockText('Project: Demo')]),
    mockEl('span', [mockText('Settings')]),
  ]);
  check('无文本节点的纯双 span 兄弟不触发组合句误拼', tryCombinedSentenceTranslation(spanPair), false);
  translateNode(spanPair);
  check('纯双 span 兄弟首项翻译', spanPair.childNodes[0].textContent, '项目：Demo');
  check('纯双 span 兄弟次项 Settings 正常翻译', spanPair.childNodes[1].textContent, '设置');

  // 收紧 Version 正则：放行真实版本号（含预发布/构建号/括号标签），拒绝拼接英文短语
  check('Version 2.39.0 合法版本号命中', translateString('Version 2.39.0'), '版本 2.39.0');
  check('Version 1.0.0-beta.1+build 合法版本号命中', translateString('Version 1.0.0-beta.1+build'), '版本 1.0.0-beta.1+build');
  check('Version 2.39.0 (12345) 带括号构建号命中', translateString('Version 2.39.0 (12345)'), '版本 2.39.0 (12345)');
  check('Version 2.39.0Check for Updates 拼接串不再误命中', translateString('Version 2.39.0Check for Updates'), 'Version 2.39.0Check for Updates');
  check('Version 2.0 introduces new features 散文句不再误命中', translateString('Version 2.0 introduces new features'), 'Version 2.0 introduces new features');
}

console.log(`\n=== Ticket-73 测试汇总: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  process.exit(1);
}
