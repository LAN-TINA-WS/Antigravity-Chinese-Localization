'use strict';

/**
 * Ticket-76：Antigravity v2.43.0 官方版本全量适配、半译修复、媒体 aria-label 与 P0/P1 DOM 用户内容护盾回归测试
 *
 * 覆盖内容：
 * 1. v2.43.0 版本元数据与双语文档一致性（localize.js / package.json / extracted / app.asar.ready / index.html / README / CHANGELOG / architecture）；
 * 2. v2.43.0 新增 computer/hubWindowSpace.js 与主进程打包一致性（>= 212 个 dist/*.js、>= 378 个 unpacked）；
 * 3. PR #194 核心词条与 32 条审计增量静态词条（含全新「Before you get started」引导弹窗）；
 * 4. 全部 4 类半译碰撞修复（Managed by the Memory plugin / Connecting to your cloud conversations / 两条 Could not apply the selected permissions）；
 * 5. 全部 7 项媒体 aria-label 动词回退陷阱修复（Pause/Play/Mute/Unmute video/audio、Toggle loop 等）；
 * 6. Select workspace, current: 对齐与 v2.43.0 全新动态规则模板（含 $& 安全、时长格式化与防误伤守卫）；
 * 7. 全部 P0/P1 DOM 用户内容护盾（csv-scroll-viewport、pdf-text-layer、inline-artifact-comment-*、running-subagent-title、settings-fullscreen-breadcrumbs、mcp-app-context-group-*、marketplace-*、run-command-target-badge、inline-audio-player、inline-video-player）。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');
const { dictionary, coreWords } = require('../src/dictionary.js');

const ROOT = path.resolve(__dirname, '..');
const {
  translateString,
  translateNode,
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
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    matches(sel) {
      if (sel.includes('[data-testid=')) {
        const m = sel.match(/\[data-testid="([^"]+)"\]/);
        if (m && this.getAttribute('data-testid') !== m[1]) return false;
      }
      if (sel.includes('[role="button"]')) {
        if (this.getAttribute('role') !== 'button') return false;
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
          } else if (p === '[data-markdown-root]') {
            if (cur.hasAttribute && cur.hasAttribute('data-markdown-root')) return cur;
          } else if (p === '.group/user-input-step') {
            if (cur.classList && cur.classList.contains('group/user-input-step')) return cur;
          }
        }
        cur = cur.parentElement;
      }
      return null;
    },
    get firstChild() { return this.childNodes[0] || null; },
    get firstElementChild() { return this.childNodes.find((c) => c.nodeType === 1) || null; },
    get lastElementChild() { return this.childNodes.filter((c) => c.nodeType === 1).pop() || null; },
    get nextElementSibling() {
      const children = this.parentElement?.childNodes || [];
      return children.slice(children.indexOf(this) + 1).find((c) => c.nodeType === 1) || null;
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

console.log('=== 开始 Ticket-76 Antigravity v2.43.0 全量适配与护盾回归测试 ===\n');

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

// ---------------------------------------------------------------------------
// 2. v2.43.0 主进程新增模块与打包一致性
// ---------------------------------------------------------------------------
const distDir = path.join(ROOT, 'extracted', 'dist');
const hubPath = path.join(distDir, 'computer', 'hubWindowSpace.js');
check('v2.43.0 新增 computer/hubWindowSpace.js 模块存在', fs.existsSync(hubPath), true);
const hubSrc = fs.existsSync(hubPath) ? fs.readFileSync(hubPath, 'utf8') : '';
check(
  'hubWindowSpace.js 包含 Foreground Side-by-Side Stage Mode 契约',
  hubSrc.includes('Foreground') && hubSrc.includes('Side-by-Side Stage Mode') && hubSrc.includes('loadHubWindowSpaceBridge'),
  true
);
check('hubWindowSpace.js 行数 >= 390（2.43.0 新增 397 行）', hubSrc.split('\n').length >= 390, true);

const fgStageSrc = fs.readFileSync(path.join(distDir, 'computer', 'fgStage.js'), 'utf8');
check('computer/fgStage.js 包含 Foreground Side-by-Side Stage Mode', fgStageSrc.includes('Foreground Side-by-Side Stage Mode'), true);

const asarInfo = listAsarEntries(readyAsarPath);
check(
  'app.asar.ready 包含 >= 212 个 dist/*.js 模块（v2.43.0 精确 212）',
  extPkg.version === '2.43.0' ? asarInfo.packedDistJs.length === 212 : asarInfo.packedDistJs.length >= 212,
  true
);
check('app.asar.ready 包含 >= 378 个 unpacked 文件', asarInfo.unpacked.length >= 378, true);
check('app.asar.ready 包含新模块 dist/computer/hubWindowSpace.js', asarInfo.packedDistJs.includes('dist/computer/hubWindowSpace.js'), true);

// 非脆弱阈值校验，避免后续迭代新增词条导致回归用例误红
check('dictionary 静态词条数 >= 7,067', Object.keys(dictionary).length >= 7067, true);
check('coreWords 保持 118 词', Object.keys(coreWords).length, 118);
check('词典不再残留「账号」', Object.values(dictionary).some((v) => String(v).includes('账号')), false);

// ---------------------------------------------------------------------------
// 3. PR #194 核心静态词条 + 全部 32 条审计增量词条（含全新引导页）
// ---------------------------------------------------------------------------
const pr194StaticCases = [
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

const auditDeltaStaticCases = [
  // 20 条 v2.43.0 en.json / 工作区静态 UI 词条
  ['Authorize', '授权'],
  ['Beta', 'Beta 版'],
  ['Summary', '摘要'],
  ['Archive Cloud Conversation', '归档云端对话'],
  ['Daily Limit Remaining', '每日剩余限额'],
  ['Custom Language', '自定义语言'],
  ['Custom...', '自定义...'],
  ['Show dismissed options', '显示已关闭的选项'],
  ['Hide dismissed options', '隐藏已关闭的选项'],
  ['Add marketplace', '添加扩展市场'],
  ['Add marketplace…', '添加扩展市场…'],
  ['Failed to load video', '视频加载失败'],
  ['Failed to load audio', '音频加载失败'],
  ['Upload skill', '上传技能'],
  ['Remote Execution', '远程执行'],
  ['Remote Project', '远程项目'],
  ['Remote Agents', '远程智能体'],
  ['Remote Permissions', '远程权限'],
  ['Remote Conversations', '远程对话'],
  ['New Custom Workspace', '新建自定义工作区'],
  // 12 条 v2.43.0 重写「Before you get started」引导弹窗静态词条
  ['Before you get started', '开始之前'],
  ['Customize your setup', '自定义您的配置'],
  ['Adjust preferences and agent behavior in Settings and add plugins from the Marketplace. Antigravity doesn’t show ads, and advertisers don’t influence responses.', '在“设置”中调整偏好和智能体行为，并从扩展市场添加插件。Antigravity 不会展示广告，广告主也不会影响回复内容。'],
  ["Adjust preferences and agent behavior in Settings and add plugins from the Marketplace. Antigravity doesn't show ads, and advertisers don't influence responses.", '在“设置”中调整偏好和智能体行为，并从扩展市场添加插件。Antigravity 不会展示广告，广告主也不会影响回复内容。'],
  ['Know the security risks', '了解安全风险'],
  ['Automated safeguards help protect your conversations from unsafe or insecure content, but agents still carry risks, including data exfiltration or unintended data exposure.', '自动安全防护有助于保护您的对话免受不安全或不可靠内容的影响，但智能体仍存在风险，包括数据泄露或意外数据暴露。'],
  ['Agents in Antigravity can act and make changes on your behalf. Review and verify their actions before relying on the results.', 'Antigravity 中的智能体可以代表您执行操作并作出更改。在采信结果前，请审查并验证它们的操作。'],
  ['Get emails with newsletters, tips, and other updates about Antigravity.', '接收包含新闻通讯、使用技巧及其他 Antigravity 更新的电子邮件。'],
  ['. You can change this in Settings at any time.', '。您随时可以在“设置”中更改此项。'],
  ['You can change this in Settings at any time.', '您随时可以在“设置”中更改此项。'],
  ['Telemetry is turned off for your account. Antigravity does not collect any of your prompts, content, or model responses but still collects general usage patterns such as feature adoption and active user counts.', '您的账户已关闭遥测功能。Antigravity 不会收集您的任何提示词、内容或模型回复，但仍会收集功能采用率、活跃用户数等常规使用模式。'],
  ['Antigravity does not collect any of your prompts, content, or model responses but still collects general usage patterns such as feature adoption and active user counts.', 'Antigravity 不会收集您的任何提示词、内容或模型回复，但仍会收集功能采用率、活跃用户数等常规使用模式。'],
];

for (const [en, zh] of [...pr194StaticCases, ...auditDeltaStaticCases]) {
  check(`v2.43.0 静态词条: ${en}`, translateString(en), zh);
  check(`v2.43.0 静态幂等: ${en}`, translateString(zh), zh);
}

// ---------------------------------------------------------------------------
// 4. 全部 4 类半译碰撞修复
// ---------------------------------------------------------------------------
const partialFixCases = [
  ['Managed by the Memory plugin. Disable the plugin to turn off or switch to built-in Memory.', '当前由“记忆”插件管理。停用该插件后，即可关闭记忆功能或切换到内置记忆。'],
  ['Managed by the Memory plugin. Disable the plugin to turn off or switch to built-in Memory', '由“记忆”插件管理。请停用该插件以关闭此功能或切换到内置记忆。'],
  ['Managed by the Demo plugin.', '由“Demo”插件管理。'],
  ['Managed by the Sync automation.', '由自动化任务“Sync”管理。'],
  ['Managed by Foo. Bar.', 'Managed by Foo. Bar.'],
  ['Connecting to your cloud conversations...', '正在连接您的云端对话...'],
  ['Connecting to your cloud conversations…', '正在连接到您的云端对话…'],
  ['Connecting to terminal...', '正在连接到终端...'],
  ['Connecting to dev-box...', '正在连接到 dev-box…'],
  ['Could not apply the selected permissions: remote computer permissions are unavailable', '无法应用所选权限，远程计算机权限当前不可用。'],
  ['Could not apply the selected permissions: organization permission policy is unavailable', '无法应用所选权限，组织的权限策略当前不可用。'],
  ['Could not apply the selected permissions: Lab-02 permissions are unavailable', '无法应用所选权限：“Lab-02”的权限不可用'],
];

for (const [en, zh] of partialFixCases) {
  const actual = translateString(en);
  check(`半译修复: ${en}`, actual, zh);
  check(`半译修复幂等: ${en}`, translateString(actual), zh);
}

// ---------------------------------------------------------------------------
// 5. 全部 7 项媒体 aria-label 陷阱修复（及配套媒体无障碍标签）
// ---------------------------------------------------------------------------
{
  const mediaAriaCases = [
    ['Pause video', '暂停视频'],
    ['Play video', '播放视频'],
    ['Mute video', '将视频静音'],
    ['Unmute video', '取消视频静音'],
    ['Pause audio', '暂停音频'],
    ['Play audio', '播放音频'],
    ['Mute audio', '将音频静音'],
    ['Unmute audio', '取消音频静音'],
    ['Toggle loop', '切换循环播放'],
    ['Seek video', '调整视频播放进度'],
    ['Seek audio', '调整音频播放进度'],
    ['Open video', '打开视频'],
    ['Open audio', '打开音频'],
    ['Save audio', '保存音频'],
    ['Expand video', '展开视频'],
  ];
  for (const [en, zh] of mediaAriaCases) {
    const btn = mockEl('button', [], { 'aria-label': en });
    translateNode(btn);
    check(`媒体 aria-label 精确匹配: ${en}`, btn.getAttribute('aria-label'), zh);
    translateNode(btn);
    check(`媒体 aria-label 幂等: ${en}`, btn.getAttribute('aria-label'), zh);
  }
}

// ---------------------------------------------------------------------------
// 6. Select workspace, current: 对齐与 v2.43.0 全新动态规则模板
// ---------------------------------------------------------------------------
const v243DynamicCases = [
  ['Select workspace, current: No Workspace', '选择工作区，当前：无工作区'],
  ['Select workspace, current: New Workspace', '选择工作区，当前：新建工作区'],
  ['Select workspace, current: MyRepo', '选择工作区，当前：MyRepo'],
  ['Imported 1 item.', '已导入 1 项内容。'],
  ['Imported 12 items.', '已导入 12 项内容。'],
  ['Loaded image from cdn.example.com', '已从 cdn.example.com 加载图片'],
  ['Loaded video from cdn.example.com', '已从 cdn.example.com 加载视频'],
  ['Loaded audio from cdn.example.com', '已从 cdn.example.com 加载音频'],
  ['Click to load from cdn.example.com', '点击从 cdn.example.com 加载'],
  ['Click to load from cdn.example.com — "Settings $&"', '点击从 cdn.example.com 加载：“Settings $&”'],
  ['Click to load video from cdn.example.com — "Settings $&"', '点击从 cdn.example.com 加载视频：“Settings $&”'],
  ['Image: "Settings $&"', '图片：“Settings $&”'],
  ['Video: "demo.mp4"', '视频：“demo.mp4”'],
  ['Audio: "clip.mp3"', '音频：“clip.mp3”'],
  ['This workspace is managed by the Daily Sync automation and can only be deleted by deleting that automation.', '此工作区由自动化任务“Daily Sync”管理，只能通过删除该自动化任务来将其删除。'],
  ['This project is managed by the Nightly automation and can only be deleted by deleting that automation.', '此项目由自动化任务“Nightly”管理，只能通过删除该自动化任务来将其删除。'],
  ['Agent note (unverified): Settings $&', '智能体备注（未验证）：Settings $&'],
  ['Available to your cloud conversations as Settings $&', '可供您的云端对话使用（显示为“Settings $&”）'],
  ['Allowed host "api.example.com" must be an exact DNS hostname (for example, api.example.com).', '允许的主机“api.example.com”必须是确切的 DNS 主机名（例如 api.example.com）。'],
  ['Wildcard host "*.example.com" is not supported. Enter exact DNS hostnames (for example, api.example.com).', '不支持通配符主机“*.example.com”。请输入确切的 DNS 主机名（例如 api.example.com）。'],
  ['Billing is not enabled for your organization. Please ask your administrator to review billing in the Gemini Admin Console at https://admin.google.com.', '您的组织尚未启用结算功能。请联系管理员前往 Gemini 管理控制台（https://admin.google.com）检查结算设置。'],
  ['Run of "Daily Sync $&" failed.', '“Daily Sync $&”运行失败。'],
  ['Detected setup that can be added to Antigravity', '可添加到 Antigravity 的已检测配置'],
  ['Point at a marketplace.json on any HTTPS server, or at a git remote that contains one.', '指定任何 HTTPS 服务器上的 marketplace.json 文件，或包含该文件的 Git 远程代码库。'],
  ['New Remote Workspace', '新建远程工作区'],
  ['New Cloud Workspace', '新建云端工作区'],
  ['New Local Workspace', '新建本地工作区'],
  ['New Personal Agents Workspace', '新建个人智能体工作区'],
  ['New Team Agents Workspace', '新建团队智能体工作区'],
  ['Up to 200 characters (for example, Dutch (Nederlands) or concise Formal Japanese).', '最多 200 个字符（例如，荷兰语 (Nederlands) 或简洁的正式日语）。'],
  ['You have hit your 5-hour limit, it will refresh in less than a minute. If on a supported paid plan, you can use AI credits in the interim.', '您已达到 5 小时限额，该限额将在不到 1 分钟后刷新。如果您使用的是受支持的付费方案，在此期间可以使用 AI 点数。'],
  ['You have hit your 5-hour limit, it will refresh in 2h, 15m. Contact your administrator for pay-as-you-go overages.', '您已达到 5 小时限额，该限额将在 2 小时 15 分钟后刷新。如需使用随用随付超额用量，请联系您的管理员。'],
  ['You have hit your 5-hour limit, so the weekly limit does not currently apply. Your 5-hour limit will refresh in 45m.', '您已达到 5 小时限额，因此每周限额目前不适用。您的 5 小时限额将在 45 分钟后刷新。'],
  ['You have hit your weekly limit, it refreshes in 3 days, 4 hours. Contact your administrator for pay-as-you-go overages.', '您已达到每周限额，该限额将在 3 天 4 小时后刷新。如需使用随用随付超额用量，请联系您的管理员。'],
  ['Your daily limit refreshes in less than a minute.', '您的每日限额将在不到 1 分钟后刷新。'],
  ['Import from Cursor', '从 Cursor 导入'],
  ['Import from another AI app', '从其他 AI 应用导入'],
  ['Authorize in GitHub', '在 GitHub 中授权'],
  ['Stop all 1 item', '停止全部 1 项'],
  ['Stop all 3 items', '停止全部 3 项'],
  ['View 1 comment', '查看 1 条评论'],
  ['View 5 comments', '查看 5 条评论'],
  ['View all 12 comments', '查看全部 12 条评论'],
  ['Playback speed 1.5x', '播放速度：1.5 倍'],
  ['Playback speed Normal', '播放速度：Normal'],
  ['Subagent: Settings $&', '子智能体：Settings $&'],
  ['Could not add marketplace: HTTP 404', '无法添加扩展市场：HTTP 404'],
  ['Open https://example.com/a?x=1?\n\nTerminal hyperlinks can point to a different address than the displayed text.', '要打开 https://example.com/a?x=1 吗？\n\n终端超链接可能会指向与显示文本不同的地址。'],
  ['Comment on Settings $&. Open', '针对“Settings $&”的评论。打开'],
  ['3 comments on Settings $&. Open', '针对“Settings $&”的 3 条评论。打开'],
  ['2 comments on Settings $&', '针对“Settings $&”的 2 条评论'],
];

for (const [en, zh] of v243DynamicCases) {
  const actual = translateString(en);
  check(`v2.43.0 动态模板: ${en.replace(/\n/g, '\\n')}`, actual, zh);
  check(`v2.43.0 动态幂等: ${en.replace(/\n/g, '\\n')}`, translateString(actual), zh);
}

// ---------------------------------------------------------------------------
// 7. 全部 P0 & P1 DOM 用户内容护盾（保护正例 + 邻接 UI 放行反例）
// ---------------------------------------------------------------------------
{
  // P0-1: csv-scroll-viewport（深层单元格与表头严格跳过，同级筛选栏保持汉化）
  const hCell = mockEl('div', [mockText('Settings')], { 'data-testid': 'csv-header-0', title: 'Settings' });
  const dCell = mockEl('div', [mockEl('span', [mockText('Preview')])], { 'data-testid': 'csv-data-row-0', title: 'Run' });
  const viewport = mockEl('div', [mockEl('div', [hCell, dCell])], { 'data-testid': 'csv-scroll-viewport' });
  const filterInput = mockEl('input', [], { 'data-testid': 'csv-filter-input', placeholder: 'Filter rows...' });
  const clearBtn = mockEl('button', [mockText('Clear filter')], { 'data-testid': 'csv-filter-clear' });
  const rowCount = mockEl('span', [mockText('10 rows')], { 'data-testid': 'csv-row-count' });
  const csvRoot = mockEl('div', [mockEl('div', [filterInput, clearBtn, rowCount]), viewport]);
  translateNode(csvRoot);
  check(
    'P0 csv-scroll-viewport 严格保护表头与单元格（含 title），放行筛选栏',
    [
      hCell.textContent, hCell.getAttribute('title'),
      dCell.textContent, dCell.getAttribute('title'),
      filterInput.getAttribute('placeholder'), clearBtn.textContent, rowCount.textContent,
    ],
    ['Settings', 'Settings', 'Preview', 'Run', '筛选行...', '清除筛选', '10 行']
  );

  // P0-2: pdf-text-layer（PDF.js 可选文本层严格跳过，同级工具栏保持汉化）
  const pdfSpan = mockEl('span', [mockText('Settings')]);
  const pdfLayer = mockEl('div', [mockEl('div', [pdfSpan])], { 'data-testid': 'pdf-text-layer' });
  const zoomIn = mockEl('button', [], { 'aria-label': 'Zoom in' });
  const nextPg = mockEl('button', [], { 'aria-label': 'Next page' });
  const pdfWrap = mockEl('div', [mockEl('div', [zoomIn, nextPg]), pdfLayer]);
  translateNode(pdfWrap);
  check(
    'P0 pdf-text-layer 严格保护 PDF 文本层，放行工具栏按钮',
    [shouldSkipNode(pdfSpan), pdfSpan.textContent, zoomIn.getAttribute('aria-label'), nextPg.getAttribute('aria-label')],
    [true, 'Settings', '放大', '下一页']
  );

  // P0-3 & P1-1: inline-artifact-comment-quote / -body 深层保护 + -header / -view-all 放行（含 .group/user-input-step 内嵌）
  const hdrPrefix = mockEl('span', [mockText('Comment on ')]);
  const hdrTitle = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const hdrOpen = mockEl('span', [mockText('Open')]);
  const hdrBtn = mockEl('button', [hdrPrefix, hdrTitle, hdrOpen], {
    'data-testid': 'inline-artifact-comment-header',
    title: 'Comment on Settings',
    'aria-label': 'Comment on Settings. Open',
  });
  const quoteText = mockEl('span', [mockText('Preview')]);
  const quoteBox = mockEl('div', [mockEl('p', [quoteText])], { 'data-testid': 'inline-artifact-comment-quote' });
  const bodyText = mockEl('p', [mockText('Settings')]);
  const bodyBox = mockEl('div', [mockEl('div', [bodyText])], { 'data-testid': 'inline-artifact-comment-body' });
  const viewAll = mockEl('button', [mockText('View all 4 comments')], { 'data-testid': 'inline-artifact-comment-view-all' });
  const userStep = mockEl('div', [hdrBtn, quoteBox, bodyBox, viewAll], {}, ['group/user-input-step']);
  translateNode(userStep);
  check(
    'P0/P1 inline-artifact-comment-* 在 user-input-step 内保护引用/正文/标题，放行头部与查看全部',
    [
      hdrPrefix.textContent, hdrTitle.textContent, hdrOpen.textContent,
      hdrBtn.getAttribute('title'), hdrBtn.getAttribute('aria-label'),
      quoteText.textContent, bodyText.textContent, viewAll.textContent,
    ],
    [
      '评论于 ', 'Settings', '打开',
      '针对“Settings”的评论', '针对“Settings”的评论。打开',
      'Preview', 'Settings', '查看全部 4 条评论',
    ]
  );

  const multiPrefix = mockEl('span', [mockText('3 comments on ')]);
  const multiTitle = mockEl('span', [mockText('Preview')], {}, ['truncate']);
  const multiOpen = mockEl('span', [mockText('Open')]);
  const multiHdr = mockEl('button', [multiPrefix, multiTitle, multiOpen], {
    'data-testid': 'inline-artifact-comment-header',
    title: '3 comments on Preview',
    'aria-label': '3 comments on Preview. Open',
  });
  translateNode(multiHdr);
  check(
    'P1 inline-artifact-comment-header 多条评论保留产物标题并翻译外框',
    [multiPrefix.textContent, multiTitle.textContent, multiOpen.textContent, multiHdr.getAttribute('title'), multiHdr.getAttribute('aria-label')],
    ['3 条评论于 ', 'Preview', '打开', '针对“Preview”的 3 条评论', '针对“Preview”的 3 条评论。打开']
  );

  // P0-4: running-subagent-title
  const runSubTitle = mockEl('button', [mockText('Settings')], { 'data-testid': 'running-subagent-title' });
  const runSubTag = mockEl('span', [mockText('subagent')]);
  translateNode(mockEl('div', [runSubTitle, runSubTag]));
  check('P0 running-subagent-title 严格保护子智能体名、放行同级标签', [shouldSkipNode(runSubTitle), runSubTitle.textContent, runSubTag.textContent], [true, 'Settings', '子智能体']);

  // P1-2: settings-fullscreen-breadcrumbs
  const c1 = mockEl('span', [mockText('Projects')]);
  const icon = mockEl('span', [mockText('chevron_right')], {}, ['material-symbols-outlined']);
  const c2 = mockEl('span', [mockText('Settings')]);
  translateNode(mockEl('div', [c1, icon, c2], { 'data-testid': 'settings-fullscreen-breadcrumbs' }));
  check('P1 settings-fullscreen-breadcrumbs 保护 Projects 下的项目名（跳过字体图标）', [c1.textContent, icon.textContent, c2.textContent], ['项目', 'chevron_right', 'Settings']);

  const w1 = mockEl('span', [mockText('Workspace')]);
  const w2 = mockEl('span', [mockText('Unknown Workspace')]);
  translateNode(mockEl('div', [w1, w2], { 'data-testid': 'settings-fullscreen-breadcrumbs' }));
  check('P1 settings-fullscreen-breadcrumbs 放行占位名 Unknown Workspace', [w1.textContent, w2.textContent], ['工作区', '未知工作区']);

  const s1 = mockEl('span', [mockText('Settings')]);
  const s2 = mockEl('span', [mockText('Appearance')]);
  translateNode(mockEl('div', [s1, s2], { 'data-testid': 'settings-fullscreen-breadcrumbs' }));
  check('P1 settings-fullscreen-breadcrumbs 常规设置路径正常汉化', [s1.textContent, s2.textContent], ['设置', '外观']);

  // P1-3: mcp-app-context-group-pill & mcp-app-context-group-item + popover header
  const pill = mockEl('button', [mockText('Settings')], { 'data-testid': 'mcp-app-context-group-pill' });
  const popHeader = mockEl('div', [mockText('Settings')], {}, ['border-b']);
  const itemBody = mockEl('div', [mockEl('div', [mockText('Preview')])], {}, ['min-w-0', 'flex-1']);
  const removeBtn = mockEl('button', [], { 'data-testid': 'mcp-app-context-group-item-remove', 'aria-label': 'Remove Settings' });
  const item = mockEl('div', [itemBody, removeBtn], { 'data-testid': 'mcp-app-context-group-item' });
  const popover = mockEl('div', [popHeader, mockEl('div', [item])]);
  translateNode(pill);
  translateNode(popover);
  check(
    'P1 mcp-app-context-group-* 保护胶囊/浮层标题/正文，放行移除按钮 aria-label',
    [pill.textContent, popHeader.textContent, itemBody.textContent, removeBtn.getAttribute('aria-label')],
    ['Settings', 'Settings', 'Preview', '移除 Settings']
  );

  // P1-4: custom marketplace-* shields while keeping built-in labels translated
  const swCustomSpan = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const swCustomBtn = mockEl('button', [swCustomSpan], { 'data-testid': 'marketplace-switcher', 'aria-label': 'Marketplace: Settings' });
  const swAllOpt = mockEl('span', [mockText('All marketplaces')], {}, ['truncate']);
  const swBuiltinOpt = mockEl('span', [mockText('Built-in marketplace')], {}, ['truncate']);
  const swCustomOpt = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  translateNode(swCustomBtn);
  translateNode(mockEl('div', [mockEl('span', [swAllOpt])], { 'data-testid': 'marketplace-switcher-option-all' }));
  translateNode(mockEl('div', [mockEl('span', [swBuiltinOpt])], { 'data-testid': 'marketplace-switcher-option-default' }));
  translateNode(mockEl('div', [mockEl('span', [swCustomOpt])], { 'data-testid': 'marketplace-switcher-option-org' }));
  check(
    'P1 marketplace-switcher 保护自定义市场名，放行内置「所有/内置扩展市场」',
    [swCustomSpan.textContent, swCustomBtn.getAttribute('aria-label'), swCustomOpt.textContent, swAllOpt.textContent, swBuiltinOpt.textContent],
    ['Settings', '扩展市场：Settings', 'Settings', '所有扩展市场', '内置扩展市场']
  );

  // P1-5: run-command-target-badge
  const envSpan = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const targetBadge = mockEl('div', [envSpan], { 'data-testid': 'run-command-target-badge', title: 'Environment: Settings' });
  translateNode(targetBadge);
  check(
    'P1 run-command-target-badge 保护环境名并翻译外层 title',
    [envSpan.textContent, targetBadge.getAttribute('title')],
    ['Settings', '环境：Settings']
  );

  // P1-6: inline-audio-player & inline-video-player
  const audioName = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const audioDefault = mockEl('span', [mockText('Generated media')], {}, ['truncate']);
  const audioPlay = mockEl('button', [], { 'aria-label': 'Play audio' });
  const audioMute = mockEl('button', [], { 'aria-label': 'Mute audio' });
  const audioPlayer = mockEl('div', [mockEl('div', [audioName, audioDefault]), audioPlay, audioMute], { 'data-testid': 'inline-audio-player' });
  translateNode(audioPlayer);
  check(
    'P1 inline-audio-player 保护自定义音频名，放行 Generated media 与播控按钮',
    [audioName.textContent, audioDefault.textContent, audioPlay.getAttribute('aria-label'), audioMute.getAttribute('aria-label')],
    ['Settings', '生成的媒体', '播放音频', '将音频静音']
  );

  const vidEl = mockEl('video', [], { 'aria-label': 'Settings' });
  const vidCap = mockEl('div', [mockText('Preview')], {}, ['truncate', 'text-muted-foreground']);
  const vidDefCap = mockEl('div', [mockText('Generated media')], {}, ['truncate', 'text-muted-foreground']);
  const vidPause = mockEl('button', [], { 'aria-label': 'Pause video' });
  const vidLoop = mockEl('button', [], { 'aria-label': 'Toggle loop' });
  const vidPlayer = mockEl('div', [vidEl, vidCap, vidDefCap, vidPause, vidLoop], { 'data-testid': 'inline-video-player' });
  translateNode(vidPlayer);
  check(
    'P1 inline-video-player 保护自定义视频标题与 <video aria-label>，放行 Generated media 与播控按钮',
    [vidEl.getAttribute('aria-label'), vidCap.textContent, vidDefCap.textContent, vidPause.getAttribute('aria-label'), vidLoop.getAttribute('aria-label')],
    ['Settings', 'Preview', '生成的媒体', '暂停视频', '切换循环播放']
  );
}

console.log(`\n=== Ticket-76 测试结果: ${passed}/${total} 断言通过 ===`);
if (passed !== total) {
  process.exit(1);
}
