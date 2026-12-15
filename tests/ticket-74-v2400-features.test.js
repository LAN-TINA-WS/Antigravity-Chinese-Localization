'use strict';

/**
 * Ticket-74：Antigravity v2.40.0 官方大版本全量适配与专项回归测试
 *
 * 覆盖内容：
 * 1. v2.40.0 版本元数据与双语文档一致（localize.js / package.json / extracted / app.asar.ready / index.html / README / CHANGELOG / architecture）；
 * 2. 主进程重构补丁核验（dist/customWindowControls.js、disconnectedPage.js BODY_BUTTON_LABELS、remoteManager.js & sshArgs.js SERVER_TOO_OLD、3 个新增官方模块同步）；
 * 3. Web UI v2.40.0 静态词条与精选 PR #156 净新增词条/精修（含 Orchestrator 保留英文、无“账号”残留）；
 * 4. v2.40.0 动态规则（模式化模型选择器、备用重置单数限额、Cloud (cloning)、实时浏览器、项目邀请、排队/回退、自动化搜索空态与重复 ID 等，$ 安全与幂等）；
 * 5. 多节点合句修复（artifact-review-popup Submit comments / Review N comments、project-invites-list Invited by @user、Hold <kbd>Shift</kbd> to upload）与媒体序号预览/标签页 aria-label；
 * 6. v2.40.0 全新 10 项用户内容与动态名称防误译保护（mobile-deployment-name、model-selector-row-label-text/custom-item、update-confirm-modal 活跃对话列表、project-invites-list、rewind-request-step 摘要与 title、queued-message-drag-overlay / data-queued-msg-id、coordinators-show-item、sidebar-agents-show-item 及 title、sidebar-agent-row-* 及 title）。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');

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
    matches(sel) {
      if (sel.includes('[class~="group/media"]')) {
        const p1 = this.parentElement;
        const p2 = p1 && p1.parentElement;
        if (!p2 || !p2.classList || !p2.classList.contains('group/media')) return false;
      }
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
      if (sel.includes('img.object-contain[alt]')) {
        if (this.tagName !== 'IMG' || !this.classList.contains('object-contain') || !this.hasAttribute('alt')) return false;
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

console.log('=== 开始 Ticket-74 Antigravity v2.40.0 全量适配专项回归测试 ===\n');

// ---------------------------------------------------------------------------
// 1. 版本元数据与双语文档一致性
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

check('localize.js CURRENT_VERSION >= 2.40.0', compareSemver(curVer, '2.40.0') >= 0, true);
check('localize.js RELEASE_VERSION >= 2.40.0', compareSemver(relVer, '2.40.0') >= 0, true);
check('package.json version >= 2.40.0', compareSemver(rootPkg.version, '2.40.0') >= 0, true);
check('extracted/package.json version >= 2.40.0', compareSemver(extPkg.version, '2.40.0') >= 0, true);
check('app.asar.ready version >= 2.40.0', compareSemver(readyAsarVer, '2.40.0') >= 0, true);
check('index.html 控制中心版本号 >= 2.40.0', Boolean(indexVer) && compareSemver(indexVer, '2.40.0') >= 0, true);
const readmeZhVer = (readmeZh.match(/Antigravity v([0-9.]+)\+/) || [])[1];
const readmeEnVer = (readmeEn.match(/Antigravity v([0-9.]+)\+/) || [])[1];
check(
  'README.md 与 README.en.md 同步 v2.40.0+',
  Boolean(readmeZhVer && readmeEnVer) && compareSemver(readmeZhVer, '2.40.0') >= 0 && compareSemver(readmeEnVer, '2.40.0') >= 0,
  true
);
check('docs/architecture.md 与 architecture.en.md 同步 v2.40.0', archZh.includes('v2.40.0') && archEn.includes('v2.40.0'), true);
check(
  'extractChangelogSection 精确提取 2.40.0 发布说明',
  extractChangelogSection(changelogZh, '2.40.0').matchedExact && extractChangelogSection(changelogEn, '2.40.0').matchedExact,
  true
);

// ---------------------------------------------------------------------------
// 2. 主进程 v2.40.0 模块重构与补丁核验
// ---------------------------------------------------------------------------
const distDir = path.join(ROOT, 'extracted', 'dist');
const certTrustRequired = compareSemver(extPkg.version, '2.41.0') < 0;
check(
  'v2.40.0 新增官方主进程模块已同步（v2.41.0+ 已随 HTTP/h2c 迁移移除 certTrust.js）',
  fs.existsSync(path.join(distDir, 'actuator', 'rendererProxy.js')) &&
    (!certTrustRequired || fs.existsSync(path.join(distDir, 'certTrust.js'))) &&
    fs.existsSync(path.join(distDir, 'desktopHost', 'finalScreenshots.js')),
  true
);

const customControlsJs = fs.readFileSync(path.join(distDir, 'customWindowControls.js'), 'utf8');
check(
  'dist/customWindowControls.js WINDOW_CONTROL_LABELS 已汉化且保留英文动作键',
  customControlsJs.includes("minimize: '最小化'") &&
    customControlsJs.includes("maximize: '最大化'") &&
    customControlsJs.includes("close: '关闭'") &&
    customControlsJs.includes('WINDOW_CONTROL_LABELS'),
  true
);

const discPageJs = fs.readFileSync(path.join(distDir, 'remote', 'disconnectedPage.js'), 'utf8');
check(
  'dist/remote/disconnectedPage.js BODY_BUTTON_LABELS 已汉化',
  discPageJs.includes('BODY_BUTTON_LABELS') &&
    discPageJs.includes("reconnect: '重新连接'") &&
    discPageJs.includes("stop: '停止服务端'"),
  true
);

const sshArgs = require(path.join(distDir, 'remote', 'sshArgs.js'));
check(
  'dist/remote/sshArgs.js describeRemoteError 支持 SERVER_TOO_OLD 中文提示',
  sshArgs.describeRemoteError('SERVER_TOO_OLD', 'devbox').includes('远程服务端版本过旧'),
  true
);

const remoteMgrJs = fs.readFileSync(path.join(distDir, 'remote', 'remoteManager.js'), 'utf8');
check(
  'dist/remote/remoteManager.js 包含 SERVER_TOO_OLD 中文报错文案',
  remoteMgrJs.includes('仍在运行旧版 Antigravity 服务端'),
  true
);

// ---------------------------------------------------------------------------
// 3. v2.40.0 静态词条与精选 PR #156 精修校验
// ---------------------------------------------------------------------------
const staticCases = [
  ["Image and media attachments are not supported with /btw in remote conversations", "在远程对话中使用 /btw 时，无法添加图片或其他媒体附件。"],
  ["Enter a side question after /btw", "请在 /btw 后输入您的问题。"],
  ["Queued messages updated before reorder completed", "调整顺序时，待发送消息已更新。"],
  ["Messages now send immediately. Configure in settings. Instead of queueing, try asking the agent to do something after the current task.", "消息现在会立即发送，可在设置中调整。若想稍后处理，可以告诉智能体等当前任务完成后再做。"],
  ["Cannot revert a message that is still being sent", "消息正在发送，暂时无法回退。"],
  ["Send command input?", "要向正在运行的命令发送输入吗？"],
  ["Failed to submit comment. Please try again.", "提交评论失败，请重试。"],
  ["Please fill out all required argument values before continuing.", "请填写所有必填参数后再继续。"],
  ["Failed to load plugin. Please try again.", "加载插件失败，请重试。"],
  ["Unnamed MCP Server", "未命名的 MCP 服务器"],
  ["Paste new key", "粘贴新密钥"],
  ["Allowed hosts", "允许使用此凭据的主机"],
  ["Required by your organization", "组织要求启用"],
  ["Turned off by your admin", "管理员已停用"],
  ["Needs sign-in", "需要登录"],
  ["Browse Connectors", "浏览连接器"],
  ["Use enterprise SSO", "使用企业单点登录（SSO）"],
  ["Workforce Identity Federation URL", "员工身份联合（WIF）网址"],
  ["Available plans", "可选套餐"],
  ["Please provide more detailed steps to reproduce (at least 5 characters).", "请详细说明复现步骤（至少 5 个字符）。"],
  ["Validation failed. Please verify requirements and try again.", "验证失败，请确认已满足各项要求后重试。"],
  ["An error occurred while checking the port. Please try again.", "检查端口时出错，请重试。"],
  ["Chrome on the machine you are controlling is not accepting remote debugging. Complete these steps on that machine, not in this tab:", "受控设备上的 Chrome 无法接受远程调试连接。请在受控设备上完成以下步骤，当前标签页无需操作。"],
  ["Credentials expiring soon. Refresh credentials to keep this automation running", "凭据即将过期。请刷新凭据，以便此自动化任务继续运行。"],
  ["Credentials expired. This automation will not run until credentials are refreshed", "凭据已过期。刷新凭据后，此自动化任务才能继续运行。"],
  ["Scheduled run is waiting for your input.", "定时任务正在等待您提供信息。"],
  ["Subagent is blocked and needs your decision.", "子智能体需要您做出决定才能继续。"],
  ["Needs permission to continue.", "需要获得授权才能继续。"],
  ["Ready for your review.", "请您审阅。"],
  ["Ready for your review and sign-off.", "请您审阅并确认。"],
  ["Goal Verification", "目标验证"],
  ["Idle Guard Warning", "空闲保护警告"],
  ["Couldn't load branches", "无法加载分支列表"],
  ["Base branch for new worktree", "新工作树的基准分支"],
  ["No commits yet", "暂无提交"],
  ["Failed to create workspace", "创建工作区失败"],
  ["Failed to create new workspace", "创建新工作区失败"],
  ["No workspaces", "暂无工作区"],
  ["No projects", "暂无项目"],
  ["This site uses an unsupported TLS protocol or cipher suite.", "此网站使用的 TLS 协议或加密套件不受支持。"],
  ["This page says", "此网页提示"],
  ["An embedded page on this page says", "此网页中的嵌入页面提示"],
  ["Document created and ready to review.", "文档已创建，请您审阅。"],
  ["Published site ready to view.", "网站已发布，可以查看了。"],
  ["Deliverable ready to review.", "交付物已准备好，请您审阅。"],
  ["Instead of queueing, try asking the agent to do something after the current task.", "若想稍后处理，可以告诉智能体等当前任务完成后再做。"],
  ["This action can’t be allowed.", "无法批准此操作。"],
  ["This action can't be allowed.", "无法批准此操作。"],
  ["Target preview unavailable. This action can’t be allowed.", "无法预览操作目标，因此无法批准此操作。"],
  ["Target preview unavailable. This action can't be allowed.", "无法预览操作目标，因此无法批准此操作。"],
  ["When toggled on, Antigravity will use your AI credits to fulfill model requests once you're out of model quota. Antigravity will always use your model quota first before using AI credits.", '开启后，Antigravity 始终先使用模型配额。配额用尽后，后续请求将消耗 AI 点数。'],
  ['Cut me off', '打断我说话'],
  ['Mode', '模式'],
  ['Choose model', '选择模型'],
  ['Out of quota', '配额已用尽'],
  ['About thinking effort', '关于思考深度'],
  ['Banked resets vault', '备用配额重置库'],
  ['Open in Workspace', '在工作区中打开'],
  ['Watch live', '实时观看'],
  ['Browser is working', '浏览器正在运行'],
  ['No active browser session', '当前无活动浏览器会话'],
  ['Local Chrome', '本地 Chrome'],
  ['Your Chrome tabs', '您的 Chrome 标签页'],
  ['Accept an invitation to add the project to your sidebar.', '接受邀请即可将该项目添加到您的侧边栏。'],
  ['Admin', '管理员'],
  ['Accept', '接受'],
  ['Declining…', '正在拒绝…'],
  ['Disabled by your organization', '已被您的组织禁用'],
  ['Hosted remote agents are disabled by your organization administrator.', '您的组织管理员已禁用托管远程智能体。'],
  ['Open the Swarm UI', '打开 Swarm 界面'],
  ['Shared team agent', '共享团队智能体'],
  ['Installed plugins sync across your desktop and remote sessions.', '已安装的插件将在桌面端与远程会话间自动同步。'],
  ['Signed in to Gemini Enterprise', '已登录 Gemini 企业版'],
  ['Signed in with Google', '已使用 Google 账户登录'],
  ['Sending is currently disabled', '当前无法发送消息'],
  ['Rewind to before', '回退至此前'],
  ['Rewind', '回退'],
  ['Resolve / Return to Inbox', '解决 / 返回收件箱'],
  ['Conversations (Archived)', '对话（已归档）'],
  ['Select ABFS Workspace (Beta)', '选择 ABFS 工作区（测试版）'],
  ['Plugin permissions', '插件权限'],
  ['Customize Shortcuts', '自定义快捷键'],
  ['Orchestrator', 'Orchestrator'],
];
for (const [en, zh] of staticCases) {
  check(`静态词条: ${en}`, translateString(en), zh);
}

// ---------------------------------------------------------------------------
// 4. v2.40.0 动态规则（含 $ 安全、幂等与负向反误伤）
// ---------------------------------------------------------------------------
const dynamicCases = [
  ['Model: Claude 3.7 Sonnet', '模型：Claude 3.7 Sonnet'],
  ['Mode: Plan', '模式：Plan'],
  ['Choose model for Plan', '为 Plan 选择模型'],
  ['Models for Plan', 'Plan 的可用模型'],
  ['Back to modes, choose model for Plan', '返回模式列表，为 Plan 选择模型'],
  ['Change Plan model, currently Gemini 3.1 Pro. Your quota for this model is running low.', '更改 Plan 模型，当前为 Gemini 3.1 Pro。此模型的配额即将用尽。'],
  ['Thinking effort for Gemini 3.1 Pro', 'Gemini 3.1 Pro 的思考深度'],
  ['Out of quota · resets in 2h 30m', '配额已用尽 · 2 小时 30 分钟 后重置'],
  ['Out of quota · resets in <1m', '配额已用尽 · 不到 1 分钟 后重置'],
  ['Low–High', '低–高'],
  ['Gemini 3.1 Pro · High', 'Gemini 3.1 Pro · 高'],
  ['2 left', '剩余 2 次'],
  ['Gemini 5-hour limit', 'Gemini 5 小时限额'],
  ['Redeemed Gemini quota reset! Gemini 5-hour limit is back to 100%.', '已兑换 Gemini 配额重置！Gemini 5 小时限额已恢复至 100%。'],
  ['Where the agent runs, current: Cloud (cloning)', '智能体运行位置，当前：云端（正在克隆）'],
  ['Where the agent runs, current: Remote (my-host)', '智能体运行位置，当前：远程 (my-host)'],
  ['Blocked or slow to embed. Open it in MyCloud instead.', '嵌入受阻或加载缓慢。请改为在 MyCloud 中打开。'],
  ['Pages load without iframe restrictions. Take control at any time to pause the agent, or open a Local Chrome tab when a site needs your personal sign-in or security key.', '页面加载不受 iframe 限制。您可随时接管以暂停智能体；若网站需要您的个人登录态或安全密钥，请打开“本地 Chrome”标签页。'],
  ['Starting Computer Use', '正在启动桌面控制'],
  ['Started Computer Use, Watch live', '已启动桌面控制，实时观看'],
  ['Starting Custom Agent $&, Watch live', '正在启动 Custom Agent $&，实时观看'],
  ['Opening example.com/docs', '正在打开 example.com/docs'],
  ['Opening a new chapter', 'Opening a new chapter'],
  ['Pressing Enter', '正在按下 Enter'],
  ['1 invite', '1 条邀请'],
  ['3 invites, review project invitations', '3 条邀请，查看项目邀请'],
  ['2 project invitations', '2 条项目邀请'],
  ['Accept invitation to Core $& Team', '接受加入 Core $& Team 的邀请'],
  ['Decline invitation to Docs', '拒绝加入 Docs 的邀请'],
  ['Joined Core Repo', '已加入 Core Repo'],
  ['Declined invite to Docs', '已拒绝加入 Docs 的邀请'],
  ['Research (Disabled)', 'Research（已禁用）'],
  ['Hold Shift to upload', '按住 Shift 以上传'],
  ['Question 2 of 5', '第 2 / 5 个问题'],
  ['Maximum 10 attachments reached', '已达最大附件数量上限（10 个）'],
  ['Recording exceeds 15MB limit (18.42MB)', '录音超过 15MB 限制（18.42MB）'],
  ['Cancel sending message: Fix $& bug', '取消发送消息：Fix $& bug'],
  ['Moved queued message to position 2 of 4', '已将排队消息移至第 2 / 4 位'],
  ['Moved Drive up', '已将 Drive 上移'],
  ['Reorder: Refactor parser', '调整顺序：Refactor parser'],
  ['Remove context from src/app.js', '移除来自 src/app.js 的上下文'],
  ['Rewind to before Settings fix', '回退至 Settings fix 之前'],
  ['Topic: Release v2.40', '话题：Release v2.40'],
  ['No automations match “Settings”.', '未找到与“Settings”匹配的自动化任务。'],
  ['No connectors match “Settings”', '未找到与“Settings”匹配的连接器'],
  ['No connectors match “$& ”and“ $1”', '未找到与“$& ”and“ $1”匹配的连接器'],
  ['No connectors match “unfinished', 'No connectors match “unfinished'],
  ['An automation with the ID “daily-sync” already exists.', 'ID 为“daily-sync”的自动化任务已存在。'],
  ['Every hour, 9:00 AM to 5:00 PM, on Mon–Fri', '周一至周五 09:00 至 17:00，每小时一次'],
  ['Every hour, 9 AM to 6 PM', '每天 09:00 至 18:00，每小时一次'],
  ['Every hour, 12 AM to 12 PM, on weekdays', '周一至周五 00:00 至 12:00，每小时一次'],
  ['Every hour on weekends', '周末，每小时一次'],
  ['Every hour at :05', '每小时 05 分执行一次'],
  ['Every hour at :65', 'Every hour at :65'],
  ['Every hour at :05 on Sundays', '每周日，每小时 05 分执行一次'],
  ['Every 3 hours on Mon and Fri', '每周一、周五，每 3 小时一次'],
  ['Every 15 minutes on weekdays GMT+8', '周一至周五，每 15 分钟一次 GMT+8'],
  ['Mondays at 8:00 AM', '每周一 08:00'],
  ['Mon, Wed and Fri at 3:30 PM', '每周一、周三、周五 15:30'],
  ['Monthly on the 2nd at 8:00 AM and 5:00 PM', '每月 2 日 08:00、17:00'],
  ['Daily at 12:01 AM, 12:30 PM and 4:20 PM UTC', '每天 00:01、12:30、16:20 UTC'],
  ['Weekends at 7:15 PM Asia/Shanghai', '周末 19:15 Asia/Shanghai'],
  ['Mon and Fri at the office', 'Mon and Fri at the office'],
  ['Every hour, 99 AM to 6 PM', 'Every hour, 99 AM to 6 PM'],
  ['Mon and Settings at 3:30 PM', 'Mon and Settings at 3:30 PM'],
  ['Connected "Gmail". Please continue.', '已连接“Gmail”。请继续。'],
  ['Exceeded the customization token budget (4,096 tokens) and was excluded from context.', '超出自定义配置 Token 预算（4,096 Token），已从上下文中排除。'],
  ['Move this conversation to "Workspace $1"', '将此对话移动到“Workspace $1”'],
  ['In review · Code-Review +1', '审核中 · Code-Review +1'],
  ['Approved · Code-Review +2', '已批准 · Code-Review +2'],
  ['Source 3', '来源 3'],
  ['Back to reference 4', '返回引用 4'],
  ['Failed to load trajectory: timeout', '加载执行轨迹失败：timeout'],
  ['Deleted 2 recordings (12.4 MB)', '已删除 2 条录音（12.4 MB）'],
];
for (const [en, zh] of dynamicCases) {
  const actual = translateString(en);
  check(`动态规则: ${en}`, actual, zh);
  check(`动态规则幂等: ${en}`, translateString(actual), zh);
}

// ---------------------------------------------------------------------------
// 5. 多节点合句修复、媒体序号预览与标签页 aria-label
// ---------------------------------------------------------------------------
{
  const submitH2 = mockEl('h2', [mockText('Submit comment'), mockText('s')]);
  translateNode(submitH2);
  check('artifact-review-popup 2-TextNode Submit comments 消除残余 s', submitH2.textContent, '提交评论');
  translateNode(submitH2);
  check('artifact-review-popup 2-TextNode Submit comments 幂等', submitH2.textContent, '提交评论');

  const reviewSpan = mockEl('span', [mockText('Review '), mockText('3'), mockText(' comment'), mockText('s')]);
  translateNode(reviewSpan);
  check('artifact-review-popup 4-TextNode Review 3 comments 精准补量词消 s', reviewSpan.textContent, '审查 3 条评论');
  translateNode(reviewSpan);
  check('artifact-review-popup 4-TextNode Review 3 comments 幂等', reviewSpan.textContent, '审查 3 条评论');

  const invSpan = mockEl('span', [mockText('Invited by @'), mockText('Settings')]);
  translateNode(invSpan);
  check('project-invites-list 2-TextNode Invited by @ 锁死用户名不被误翻', [invSpan.childNodes[0].nodeValue, invSpan.childNodes[1].nodeValue], ['邀请人：@', 'Settings']);

  const kbd = mockEl('kbd', [mockText('Shift')]);
  const holdSpan = mockEl('span', [mockText('Hold '), kbd, mockText(' to upload')]);
  translateNode(holdSpan);
  check('拖拽上传 3-slot Hold <kbd>Shift</kbd> to upload 保留 kbd', [holdSpan.childNodes[0].nodeValue, kbd.textContent, holdSpan.childNodes[2].nodeValue], ['按住 ', 'Shift', ' 以上传']);

  const indexedMedia = mockEl('div', [], { role: 'button', 'aria-label': 'Open image preview 2 of 4, diagram.png' });
  const mediaWrap = mockEl('div', [mockEl('div', [indexedMedia], { 'data-testid': 'media-card-frame' })], {}, ['group/media']);
  translateNode(mediaWrap);
  check('media-card-frame 序号图片预览 aria-label 翻译', indexedMedia.getAttribute('aria-label'), '打开图片预览 2 / 4：diagram.png');

  const muteBtn = mockEl('button', [], { 'aria-label': 'Mute Browser' });
  const unmuteBtn = mockEl('button', [], { 'aria-label': 'Unmute YouTube Music' });
  const tabRoleBtn = mockEl('button', [], { 'aria-label': 'Browser tab, playing audio' });
  translateNode(muteBtn);
  translateNode(unmuteBtn);
  translateNode(tabRoleBtn);
  check('标签页静音 aria-label: Mute Browser', muteBtn.getAttribute('aria-label'), '静音浏览器');
  check('标签页取消静音外部标题 aria-label: Unmute YouTube Music', unmuteBtn.getAttribute('aria-label'), '取消静音 YouTube Music');
  check('标签页角色 aria-label: Browser tab', tabRoleBtn.getAttribute('aria-label').startsWith('浏览器标签页'), true);
}

// ---------------------------------------------------------------------------
// 6. v2.40.0 全新 10 项用户内容防误译与放行边界校验
// ---------------------------------------------------------------------------
{
  const deploySpan = mockEl('span', [mockEl('span', [mockText('Preview')])], { 'data-testid': 'mobile-deployment-name' });
  translateNode(deploySpan);
  check('mobile-deployment-name 部署名 Preview 受保护', deploySpan.textContent, 'Preview');

  const modelBase = mockEl('span', [mockText('Default')], { 'data-testid': 'model-selector-row-label-text' });
  const modelDefaultPro = mockEl('span', [mockText('Default (Gemini Pro)')], { 'data-testid': 'model-selector-row-label-text' });
  translateNode(modelBase);
  translateNode(modelDefaultPro);
  check('model-selector-row-label-text 模型基名 Default 受保护', modelBase.textContent, 'Default');
  check('model-selector-row-label-text 放行 Default (Gemini Pro)', modelDefaultPro.textContent, '默认（Gemini Pro）');

  const customModelItem = mockEl('div', [
    mockEl('span', [mockEl('span', [mockText('Fast')])], { 'data-testid': 'model-selector-row-label' }),
  ], { 'data-testid': 'model-selector-custom-item' });
  translateNode(customModelItem);
  check('model-selector-custom-item 自定义模型名 Fast 受保护', customModelItem.textContent, 'Fast');

  const modalConvLi = mockEl('li', [mockText('Settings')]);
  const modalConfirmBtn = mockEl('button', [mockText('Update Anyway')]);
  const updateModal = mockEl('div', [
    mockEl('ul', [modalConvLi]),
    modalConfirmBtn,
  ], { 'data-testid': 'update-confirm-modal' });
  translateNode(updateModal);
  check('update-confirm-modal 活跃对话标题 Settings 受保护', modalConvLi.textContent, 'Settings');
  check('update-confirm-modal 按钮 Update Anyway 正常翻译', modalConfirmBtn.textContent, '仍然更新');

  const invProjName = mockEl('span', [mockText('Settings')], {}, ['truncate', 'text-compact', 'font-medium']);
  const invRoleBadge = mockEl('span', [mockText('Admin')], {}, ['shrink-0', 'rounded-full']);
  const invExecId = mockEl('span', [mockText('tools')], {}, ['truncate', 'font-mono']);
  const invAcceptBtn = mockEl('button', [mockText('Accept')]);
  const invList = mockEl('div', [
    mockEl('div', [
      mockEl('div', [invProjName, invRoleBadge]),
      invExecId,
      invAcceptBtn,
    ], { 'data-testid': 'project-invite-row-1' }),
  ], { 'data-testid': 'project-invites-list' });
  translateNode(invList);
  check('project-invites-list 项目名 Settings 受保护', invProjName.textContent, 'Settings');
  check('project-invites-list 执行身份 tools 受保护', invExecId.textContent, 'tools');
  check('project-invites-list 角色徽章 Admin 正常翻译', invRoleBadge.textContent, '管理员');
  check('project-invites-list 按钮 Accept 正常翻译', invAcceptBtn.textContent, '接受');

  const rewindLabel = mockEl('span', [mockText('Rewind to before')], {}, ['shrink-0']);
  const rewindSummary = mockEl('span', [mockText('Settings')], { title: 'Settings' }, ['truncate', 'text-secondary-foreground']);
  const rewindStep = mockEl('div', [
    mockEl('div', [rewindLabel, rewindSummary]),
  ], { 'data-testid': 'rewind-request-step' });
  translateNode(rewindStep);
  check('rewind-request-step 首标签 Rewind to before 正常翻译', rewindLabel.textContent, '回退至此前');
  check('rewind-request-step 用户摘要 Settings 与 title 均受保护', [rewindSummary.textContent, rewindSummary.getAttribute('title')], ['Settings', 'Settings']);

  const dragUserBody = mockEl('div', [mockEl('div', [mockText('Settings')], {}, ['line-clamp-2'])], {}, ['flex-1', 'overflow-hidden']);
  const dragEmpty = mockEl('span', [mockText('Empty message')], {}, ['line-clamp-2', 'text-muted-foreground']);
  const dragOverlay = mockEl('div', [dragUserBody, dragEmpty], { 'data-testid': 'queued-message-drag-overlay' });
  translateNode(dragOverlay);
  check('queued-message-drag-overlay 用户排队消息 Settings 受保护', dragUserBody.textContent, 'Settings');
  check('queued-message-drag-overlay 占位 Empty message 正常翻译', dragEmpty.textContent, '空消息');

  const queuedClip = mockEl('div', [mockText('Settings')], { 'data-queued-text-clip': '' });
  const queuedRow = mockEl('div', [queuedClip], { 'data-queued-msg-id': 'q-1' });
  translateNode(queuedRow);
  check('data-queued-msg-id data-queued-text-clip 用户文本受保护', queuedClip.textContent, 'Settings');

  const coordCustom = mockEl('div', [mockText('Settings')], { 'data-testid': 'coordinators-show-item' });
  const coordDefault = mockEl('div', [mockText('Coordinator')], { 'data-testid': 'coordinators-show-item' });
  translateNode(coordCustom);
  translateNode(coordDefault);
  check('coordinators-show-item 自定义名 Settings 受保护', coordCustom.textContent, 'Settings');
  check('coordinators-show-item 兜底 Coordinator 正常翻译', coordDefault.textContent, '协调器');

  const showAgentName = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const showAgentBadge = mockEl('span', [mockText('Non-admin')], {}, ['shrink-0']);
  const showAgentId = mockEl('span', [mockText('tools')], {}, ['truncate', 'font-mono']);
  const showAgentWrap = mockEl('span', [mockEl('span', [showAgentName, showAgentBadge]), showAgentId], { title: 'Settings' });
  const showAgentItem = mockEl('div', [showAgentWrap], { 'data-testid': 'sidebar-agents-show-item' });
  translateNode(showAgentItem);
  check('sidebar-agents-show-item 智能体名、身份与外层 title 受保护', [showAgentName.textContent, showAgentId.textContent, showAgentWrap.getAttribute('title')], ['Settings', 'tools', 'Settings']);
  check('sidebar-agents-show-item 放行 Non-admin 徽章', showAgentBadge.textContent, '非管理员');

  const rowAgentName = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const rowSharedIcon = mockEl('span', [], { 'data-testid': 'sidebar-agent-shared-icon', 'aria-label': 'Shared team agent' });
  const rowProv = mockEl('span', [mockText('Provisioning')], { 'data-testid': 'sidebar-agent-row-provisioning-status' }, ['truncate']);
  const agentRow = mockEl('a', [
    mockEl('span', [mockEl('span', [rowAgentName, rowSharedIcon]), rowProv]),
  ], { 'data-testid': 'sidebar-agent-row-a1', title: 'Settings', 'aria-label': 'Settings (Disabled)' });
  translateNode(agentRow);
  check('sidebar-agent-row-* 智能体名与纯名 title 受保护', [rowAgentName.textContent, agentRow.getAttribute('title')], ['Settings', 'Settings']);
  check('sidebar-agent-row-* 禁用态 aria-label 仅译后缀', agentRow.getAttribute('aria-label'), 'Settings（已禁用）');
  check('sidebar-agent-row-* 放行 shared-icon 与 provisioning-status', [rowSharedIcon.getAttribute('aria-label'), rowProv.textContent], ['共享团队智能体', '正在配置环境']);
}

// ---------------------------------------------------------------------------
// 7. DOM 引擎深度审计回归守卫（P1-1~P1-7 & P2-2/P2-4/P2-5）
// ---------------------------------------------------------------------------
{
  // P1-1: translateNode 穿透受保护父容器中的显式放行子树（queued-decorators / user-message-actions / project-header-offline）
  const cancelBtn = mockEl('button', [mockText('Cancel')], { 'aria-label': 'Cancel sending message: Fix bug' });
  const queuedDec = mockEl('div', [cancelBtn], { 'data-testid': 'queued-decorators' });
  const copyBtn = mockEl('button', [mockText('Copy')], { 'aria-label': 'Copy' });
  const nestedTextbox = mockEl('div', [mockText('Settings')], { role: 'textbox' });
  const msgActions = mockEl('div', [copyBtn, nestedTextbox], { 'data-testid': 'user-message-actions' });
  const msgContent = mockEl('div', [mockText('Settings')], { 'data-testid': 'user-message-content' });
  const userStep = mockEl(
    'div',
    [queuedDec, msgActions, msgContent],
    { 'data-testid': 'user-input-step' },
    ['flex', 'flex-col', 'w-full', 'group/user-input-step']
  );
  translateNode(userStep);
  check('P1-1: group/user-input-step 下 queued-decorators 按钮 aria-label 正常汉化', cancelBtn.getAttribute('aria-label'), '取消发送消息：Fix bug');
  check('P1-1: group/user-input-step 下 user-message-actions 按钮文本与 aria-label 正常汉化', [copyBtn.textContent, copyBtn.getAttribute('aria-label')], ['复制', '复制']);
  check('P1-1: user-message-actions 内嵌 role=textbox 仍严格跳过', nestedTextbox.textContent, 'Settings');
  check('P1-1: group/user-input-step 下 user-message-content 正文严格保护', msgContent.textContent, 'Settings');

  const projName = mockEl('span', [mockText('Settings')], { 'data-testid': 'project-header-name' });
  const offlineBadge = mockEl('span', [mockText(' · Offline')], { 'data-testid': 'project-header-offline' });
  const projHeader = mockEl(
    'button',
    [mockEl('span', [projName, offlineBadge], { 'data-testid': 'project-header-label' })],
    { 'data-testid': 'project-header', 'data-project-card': 'true', 'data-project-label': 'Settings' }
  );
  translateNode(projHeader);
  check('P1-1: 用户项目卡片标题 Settings 保护且 project-header-offline 后缀正常汉化', [projName.textContent, offlineBadge.textContent], ['Settings', ' · 离线']);

  // P1-2: update-confirm-modal 真实 7 层 dH Modal 嵌套深度保护
  const deepModalLi = mockEl('li', [mockText('Settings')]);
  const deepModal = mockEl('div', [
    mockEl('div', [
      mockEl('div', [
        mockEl('div', [
          mockEl('div', [
            mockEl('div', [
              mockEl('ul', [deepModalLi]),
            ]),
          ]),
        ]),
      ]),
    ]),
  ], { 'data-testid': 'update-confirm-modal' });
  translateNode(deepModal);
  check('P1-2: update-confirm-modal 真实 7 层嵌套下活跃对话标题 Settings 受保护', deepModalLi.textContent, 'Settings');

  // P1-3: 排队消息列表渲染（xvd listClassName 无 line-clamp-2、无 data-queued-text-clip，仅带 data-quotable="true"）
  const queuedListLi = mockEl('li', [mockText('Settings')]);
  const queuedListRow = mockEl('div', [
    mockEl('div', [
      mockEl('div', [mockEl('ul', [queuedListLi])], { dir: 'auto', 'data-quotable': 'true' }, ['whitespace-pre-wrap', 'overflow-hidden']),
    ]),
  ], { 'data-queued-msg-id': 'q-list-1' });
  translateNode(queuedListRow);
  check('P1-3: data-queued-msg-id 下 xvd listClassName(data-quotable=true) 用户列表内容受保护', queuedListLi.textContent, 'Settings');

  // P1-4 / P1-5 / P1-7 / P2-2 / P2-4: 自动化调度、通配规则遮蔽、幂等、Step-6 CJK 空白、统一规则
  const auditRuleCases = [
    ['every hour, 9 AM to 5 PM, on weekdays', '周一至周五 09:00 至 17:00，每小时一次'],
    ['every hour at :15 on weekdays', '周一至周五，每小时 15 分执行一次'],
    ['every 2 hours on weekdays', '周一至周五，每 2 小时一次'],
    ['monthly on the 1st at 9:00 AM', '每月 1 日 09:00'],
    ['Every hour GMT+8', '每小时 GMT+8'],
    ['Every hour at :30 GMT+8', '每小时 30 分执行一次 GMT+8'],
    ['Every 2 hours GMT+8', '每 2 小时一次 GMT+8'],
    ['Every 15 minutes GMT+8', '每 15 分钟一次 GMT+8'],
    ['Daily at 9:00 AM GMT+8 · This computer', '每天 09:00 GMT+8 · 本机'],
    ['Every hour, 9 AM to 5 PM, on weekdays GMT+8 · This computer', '周一至周五 09:00 至 17:00，每小时一次 GMT+8 · 本机'],
    ['Every 2 hours on weekdays GMT+8 · This computer', '周一至周五，每 2 小时一次 GMT+8 · 本机'],
    ['Monthly on the 1st at 9:00 AM GMT+8 · This computer', '每月 1 日 09:00 GMT+8 · 本机'],
    ['Every hour · This computer', '每小时 · 本机'],
    ['Every hour at :15 · This computer', '每小时 15 分执行一次 · 本机'],
    ['Every hour, 9 AM to 5 PM, on Mon–Fri America/Port-au-Prince', '周一至周五 09:00 至 17:00，每小时一次 America/Port-au-Prince'],
    ['Every hour, 9 AM to 5 PM, on Mon–Fri America/Argentina/Buenos_Aires', '周一至周五 09:00 至 17:00，每小时一次 America/Argentina/Buenos_Aires'],
    ['Mon–Wed, Fri at 9 AM', '周一至周三、周五 09:00'],
    ['Every hour, 99 AM to 6 PM, on weekdays', 'Every hour, 99 AM to 6 PM, on weekdays'],
    ['Purchase · press', '购买 · 按键'],
    ['Delete · press', '删除 · 按键'],
    ['Gemini 7-day and 5-hour limit', 'Gemini 7 天与 5 小时限额'],
    ['Gemini 5h and 2h limit', 'Gemini 5 小时与 2 小时限额'],
    ['Gemini 2-hour and 7-day limits', 'Gemini 2 小时与 7 天限额'],
    ['Model: Gemini 3.1 Pro · High', '模型：Gemini 3.1 Pro · 高'],
    ['Change Plan model, currently Gemini 3.1 Pro · High', '更改 Plan 模型，当前为 Gemini 3.1 Pro · 高'],
    ['Reorder: Fix bug (Disabled)', '调整顺序：Fix bug (Disabled)'],
    ['Cancel sending message: Foo · This computer', '取消发送消息：Foo · This computer'],
    ['Gemini 3.1 Pro · This computer', 'Gemini 3.1 Pro · 本机'],
    ['Select High Model', '选择高模型'],
    ['Show Low Usage', '显示低用量'],
    ['Default Medium Model', '默认中模型'],
    ['No automations match “Settings”', '未找到与“Settings”匹配的自动化任务。'],
    ['No automations match “Settings”.', '未找到与“Settings”匹配的自动化任务。'],
  ];
  for (const [en, zh] of auditRuleCases) {
    const out1 = translateString(en);
    check(`审计回归: ${en}`, out1, zh);
    check(`审计回归幂等: ${en}`, translateString(out1), zh);
  }

  // P1-6: cacheMiss / longMissCache 对 201..512 与 513..4096 字符未命中英文文本实际生效
  const vm = require('vm');
  const { getInjectionCode } = require('./helpers/translator-loader');
  const rawCode = getInjectionCode();
  const tailIdx = rawCode.lastIndexOf('})();');
  const cacheBox = {
    globalThis: {}, console,
    setTimeout: () => 0, clearTimeout: () => {},
    queueMicrotask: (fn) => fn(), requestAnimationFrame: (fn) => fn(),
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1, DOCUMENT_FRAGMENT_NODE: 11 },
    Element: { prototype: {} }, HTMLElement: function HTMLElement() {}, ShadowRoot: function ShadowRoot() {},
    MutationObserver: class { observe() {} disconnect() {} },
    document: { body: null, documentElement: null, readyState: 'loading', addEventListener() {}, querySelectorAll: () => [] },
    window: { addEventListener() {}, getComputedStyle: () => ({ position: 'static', display: 'block', visibility: 'visible' }) },
    history: { pushState() {}, replaceState() {} },
  };
  cacheBox.globalThis = cacheBox;
  vm.createContext(cacheBox);
  vm.runInContext(
    rawCode.slice(0, tailIdx) + '\nglobalThis.__cacheProbe = { translateString, stringCache, longMissCache };\n' + rawCode.slice(tailIdx),
    cacheBox
  );
  const { translateString: probeTranslate, stringCache: probeStringCache, longMissCache: probeLongMissCache } = cacheBox.__cacheProbe;
  const medMiss = 'Unmatched medium English sentence for inline cache validation. '.repeat(5).trim();
  const longMiss = 'Unmatched long English paragraph for longMissCache validation across repeated scans. '.repeat(8).trim();
  probeTranslate(medMiss);
  probeTranslate(longMiss);
  check('P1-6: 201..512 字符未命中文本写入 stringCache', probeStringCache.has(medMiss), true);
  check('P1-6: 513..4096 字符未命中文本写入 longMissCache', probeLongMissCache.size, 1);

  // P2-5: 3-TextNode Site-data 分支不误改无关中文三段节点
  const unrelatedZh = mockEl('p', [mockText('已清除 '), mockText('缓存'), mockText('。')]);
  translateNode(unrelatedZh);
  check('P2-5: 无关中文三段节点不被 Site-data 分支改写为站点数据', unrelatedZh.textContent, '已清除 缓存。');
}

console.log(`\n=== Ticket-74 测试结果: ${passed}/${total} 断言通过 ===`);
if (passed !== total) {
  process.exit(1);
}
