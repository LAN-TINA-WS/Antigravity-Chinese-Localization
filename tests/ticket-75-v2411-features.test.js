'use strict';

/**
 * Ticket-75：Antigravity v2.41.1 官方版本全量适配、DOM 安全隔离与官方 enable-i18n 共存回归测试
 *
 * 覆盖内容：
 * 1. v2.41.1 版本元数据与双语文档一致性（localize.js / package.json / extracted / app.asar.ready / index.html / README / CHANGELOG / architecture）；
 * 2. 主进程 v2.41.1 同步（202 个 dist/*.js、移除 3 个旧 TLS 证书模块、2 条 remoteManager.js 新断连详情、PR #170 378/378 unpacked 校验、Issue #165 macos-launch.js 加固）；
 * 3. Web UI v2.41.1 静态词条与动态规则（手动刷新方案/配额、概览浏览器入口、内联组件 Add to Chat、本地二进制/Office Reveal 与 Download、上传限额弹窗与 Google Drive、MCP 商店白名单徽章、云自动化凭据过期、PR #169 精选规则、chrome.i18n 单节点折叠回退与 4 参媒体预览 `, N more`，$ 安全与幂等）；
 * 4. [data-markdown-root] 内嵌官方控件精准放行（html-selection-add-to-chat / html-selection-comment / agent-embed-open-button / code-block-preview-toggle / markdown-table-menu / plugin-card-fallback / chat-credential-card-action & scope）与相邻 AI 正文 / 代码 / 凭据主机 / markdown-code-block-preview 严格隔离；
 * 5. v2.41.1 全新用户内容与动态名称护盾（isProtectedV241UserContentSelf 正反边界 pairs 与 mcp-server-row / permission-trigger-command / sidebar-agent-thread title 保护）；
 * 6. 官方 chrome.i18n (enable-i18n=true / zh-CN) 零破坏幂等与 8 项官方中文哨兵保护校验。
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
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentElement;
      }
      return false;
    },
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
          } else if (p === 'button[data-project-card="true"]') {
            if (cur.tagName === 'BUTTON' && cur.getAttribute && cur.getAttribute('data-project-card') === 'true') return cur;
          }
        }
        cur = cur.parentElement;
      }
      return null;
    },
    get firstChild() {
      return this.childNodes[0] || null;
    },
    get firstElementChild() {
      return this.childNodes.find(c => c.nodeType === 1) || null;
    },
    get lastElementChild() {
      return this.childNodes.filter(c => c.nodeType === 1).pop() || null;
    },
    get nextElementSibling() {
      const children = this.parentElement?.childNodes || [];
      return children.slice(children.indexOf(this) + 1).find(c => c.nodeType === 1) || null;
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

console.log('=== 开始 Ticket-75 Antigravity v2.41.1 全量适配与 DOM 安全回归测试 ===\n');

// ---------------------------------------------------------------------------
// 1. v2.41.1 版本元数据与双语文档一致性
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

check('localize.js CURRENT_VERSION >= 2.41.1', compareSemver(curVer, '2.41.1') >= 0, true);
check('localize.js RELEASE_VERSION >= 2.41.1', compareSemver(relVer, '2.41.1') >= 0, true);
check('package.json version >= 2.41.1', compareSemver(rootPkg.version, '2.41.1') >= 0, true);
check('extracted/package.json version >= 2.41.1', compareSemver(extPkg.version, '2.41.1') >= 0, true);
check('app.asar.ready version >= 2.41.1', compareSemver(readyAsarVer, '2.41.1') >= 0, true);
check('index.html 控制中心版本号 >= 2.41.1', Boolean(indexVer) && compareSemver(indexVer, '2.41.1') >= 0, true);
check(
  'README.md 与 README.en.md 同步 v2.41.1+',
  Boolean(readmeZhVer && readmeEnVer) && compareSemver(readmeZhVer, '2.41.1') >= 0 && compareSemver(readmeEnVer, '2.41.1') >= 0,
  true
);
check('docs/architecture.md 与 architecture.en.md 同步 v2.41.1', archZh.includes('v2.41.1') && archEn.includes('v2.41.1'), true);
check(
  'extractChangelogSection 精确提取 2.41.1 双语发布说明',
  extractChangelogSection(changelogZh, '2.41.1').matchedExact && extractChangelogSection(changelogEn, '2.41.1').matchedExact,
  true
);

// ---------------------------------------------------------------------------
// 2. 主进程 v2.41.1 同步、PR #170 Unpacked 完整性与 Issue #165 加固
// ---------------------------------------------------------------------------
const distDir = path.join(ROOT, 'extracted', 'dist');
check(
  'v2.41.1 已移除 3 个废弃 TLS 证书模块（pinnedLsCert / testCerts / certTrust）',
  !fs.existsSync(path.join(distDir, 'actuator', 'pinnedLsCert.js')) &&
    !fs.existsSync(path.join(distDir, 'actuator', 'testCerts.js')) &&
    !fs.existsSync(path.join(distDir, 'certTrust.js')),
  true
);

const remoteMgrJs = fs.readFileSync(path.join(distDir, 'remote', 'remoteManager.js'), 'utf8');
check(
  'dist/remote/remoteManager.js 包含 v2.41.1 新增两条断连详情汉化',
  remoteMgrJs.includes('无法加载 ${label} (${errorDescription || errorCode})。') &&
    remoteMgrJs.includes('窗口意外停止 (${reason})。'),
  true
);

const asarInfo = listAsarEntries(readyAsarPath);
check(
  'app.asar.ready 包含 >= 202 个 dist/*.js 模块（v2.41.1 精确 202）',
  extPkg.version === '2.41.1' ? asarInfo.packedDistJs.length === 202 : asarInfo.packedDistJs.length >= 200,
  true
);
check(
  'app.asar.ready unpacked 完整包含 icon.ico 及 chrome-devtools-mcp 根目录 LICENSE / package.json (PR #170)',
  asarInfo.unpacked.includes('icon.ico') &&
    asarInfo.unpacked.includes('node_modules/chrome-devtools-mcp/LICENSE') &&
    asarInfo.unpacked.includes('node_modules/chrome-devtools-mcp/package.json') &&
    asarInfo.unpacked.length >= 378,
  true
);

const macosLaunchJs = fs.readFileSync(path.join(ROOT, 'src', 'macos-launch.js'), 'utf8');
check(
  'src/macos-launch.js 包含 Issue #165 Page.loadEventFired 重试与脱敏调试开关',
  macosLaunchJs.includes('Page.loadEventFired') && macosLaunchJs.includes('ANTIGRAVITY_LAUNCH_DEBUG'),
  true
);

// ---------------------------------------------------------------------------
// 3. Web UI v2.41.1 静态词条、动态规则、PR #169 与 chrome.i18n 单节点回退
// ---------------------------------------------------------------------------
const staticCases = [
  ['When toggled on, Antigravity collects usage data to help Google enhance performance and features.', '开启后，Antigravity 会收集使用情况数据，帮助 Google 改进性能和功能。'],
  ['Select plan', '选择方案'],
  ['Other plan options', '其他可选方案'],
  ['Skills & MCP', '技能与 MCP'],
  ['browser · paused', '浏览器 · 已暂停'],
  ['from CLI', '来自命令行'],
  ['from IDE', '来自 IDE'],
  ['forced on', '强制开启'],
  ['forced off', '强制关闭'],
  ['reserved for sidebar switching', '保留用于切换侧边栏'],
  ['Usage past limits draws from prepaid AI credits.', '超出限额的部分将从预付 AI 点数中扣除。'],
  ['Try attaching fewer files at once or splitting large folders into smaller uploads.', '请减少单次添加的附件数量，或将大文件夹拆分后分批上传。'],
  ['Refresh plan and quota', '刷新方案与配额'],
  ["We couldn't load your available plans. Please try again.", '无法加载您的可用方案，请重试。'],
  ['Your models and quota now reflect your new plan.', '已根据新方案更新可用模型和配额。'],
  ['High-stakes browser action', '高风险浏览器操作'],
  ['Add to Chat', '添加到对话'],
  ['Add to Chat/Quote', '添加到对话或引用'],
  ['Inline Widget', '内联组件'],
  ['Open in tab', '在标签页中打开'],
  ['Antigravity Interactive HTML', 'Antigravity 交互式 HTML'],
  ['Reveal in Finder', '在 Finder 中显示'],
  ['Show in File Explorer', '在文件资源管理器中显示'],
  ['Show in File Manager', '在文件管理器中显示'],
  ['Binary file not shown', '未显示二进制文件'],
  ['Preview is not available for this file type.', '此文件类型不支持预览。'],
  ['Too many files to upload', '待上传文件过多'],
  ['Upload exceeds size limit', '上传内容超出大小上限'],
  ['Use Google Drive for large uploads', '使用 Google Drive 上传大文件'],
  ['Sign in to Google Drive', '登录 Google Drive'],
  ['Set up Google Drive', '设置 Google Drive'],
  ['by Organization', '由组织提供'],
  ['Blocked by Organization Policy', '已被组织策略阻止'],
  ['Organization MCP Allowlist (Read-Only)', '组织 MCP 白名单（只读）'],
  ["Your organization's allowlist controls which MCP servers can be installed.", '您的组织白名单控制可安装的 MCP 服务器。'],
  ['No MCP servers are currently allowed by your organization.', '您的组织目前未允许任何 MCP 服务器。'],
  ['Cloud automation', '云端自动化'],
  ['Cloud automation credentials expired — re-authorize to resume scheduled runs.', '云端自动化凭据已过期。请重新授权以恢复定时运行。'],
  ['Cloud automation credentials expire soon — renew to keep runs going.', '云端自动化凭据即将过期。请及时续期，以免影响任务运行。'],
  ['Enlarged media', '放大查看的媒体'],
  ['Secondary action', '次要操作'],
  ['Added plugins are available in new conversations and sync with Antigravity app.', '已添加的插件将在新对话中生效，并与 Antigravity 应用同步。'],
];
for (const [en, zh] of staticCases) {
  check(`v2.41.1 静态词条: ${en}`, translateString(en), zh);
  check(`v2.41.1 静态幂等: ${en}`, translateString(zh), zh);
}

const dynamicCases = [
  ['Failed to start sign-in: Server URL must use the default HTTPS port (443).', '无法启动登录流程：服务器 URL 必须使用默认 HTTPS 端口（443）。'],
  ['未能启动登录：Server URL must not include query parameters or fragments.', '无法启动登录流程：服务器 URL 不得包含查询参数或锚点片段。'],
  ['Failed to start sign-in: Enter a public domain name. IP addresses, localhost, and internal hostnames are not supported.', '无法启动登录流程：请输入公开域名。不支持 IP 地址、localhost 和内部主机名。'],
  ['Failed to start sign-in: Server domain is not allowed for this plugin. Allowed domains: example.com, *.test.dev.', '无法启动登录流程：此插件不允许使用该服务器域名。允许的域名为 example.com, *.test.dev。'],
  ['Server domain is not allowed for this plugin. Allowed domains: a.test, b.test.', '此插件不允许使用该服务器域名。允许的域名为 a.test, b.test。'],
  ['Failed to start sign-in: Settings $1 $&', '无法启动登录流程：Settings $1 $&'],
  ['Telemetry is disabled for enterprise and Google Cloud plans. Antigravity does not collect any of your prompts, content, or model responses, but still collects general usage patterns (e.g., feature adoption, active user counts).', '企业版和 Google Cloud 方案已停用遥测。Antigravity 不会收集您的提示词、内容或模型回复，但仍会收集功能使用情况、活跃用户数等总体使用数据。'],
  ['1 tool', '1 个工具'],
  ['12 tools', '12 个工具'],
  ['Waiting on @coordinator', '等待 @coordinator'],
  ['Waiting on 1 background task: Run', '正在等待 1 个后台任务完成（Run）'],
  ['Required to create: name, trigger', '创建前请补全：名称、触发器'],
  ['Required to save: hourly, daily, or weekly schedule', '保存前请补全：运行计划（每小时、每天或每周）'],
  ['Please fill in all required fields: Settings, Run', '请填写所有必填字段：Settings, Run'],
  ['The folder "Run $&" exceeds the 1,000 file upload limit.', '文件夹“Run $&”超出 1,000 个文件的上传上限。'],
  ['Direct upload limits: up to 5 files and 20 MB per message, or 1,000 files per folder.', '直接上传限额：每条消息最多 5 个文件且总计 20 MB，或每个文件夹最多 1,000 个文件。'],
  ['Direct upload limits: up to 1,000 files and 2 GB per message, or 12,500 files per folder.', '直接上传限额：每条消息最多 1,000 个文件且总计 2 GB，或每个文件夹最多 12,500 个文件。'],
  ['Required to create: title, available run location, project, account connection, trigger, instructions', '创建前请补全：标题、可用的运行位置、项目、账户连接、触发器、指令'],
  ['Required to continue: unique name, hourly, daily, or weekly schedule, instructions', '继续前请补全：未被占用的名称、运行计划（每小时、每天或每周）、指令'],
  ['Required to save: prompt, valid schedule', '保存前请补全：提示词、有效的运行计划'],
  ['Required to save: unique title, Settings $&, Run, label, label', '保存前请补全：未被占用的标题、Settings $&、Run、label、label'],
  ['Required to save: Settings $1, Run', '执行“保存”所需的条件：Settings $1, Run'],
  ['Waiting on 1 subagent', '正在等待 1 个子智能体'],
  ['Waiting on background work', '正在等待后台任务完成'],
  ['Waiting on 2 subagents and 3 background tasks: Settings, $1, +1 more', '正在等待 2 个子智能体和 3 个后台任务完成（Settings, $1，另有 1 个）'],
  ['Waiting on 1 background task: Settings $&, +2 more', '正在等待 1 个后台任务完成（Settings $&, +2 more）'],
  ['Waiting on 3 background tasks: Run, Build, +1 more', '正在等待 3 个后台任务完成（Run, Build，另有 1 个）'],
  ['正在等待 1 subagent and 1 background task: Run', '正在等待 1 个子智能体和 1 个后台任务完成（Run）'],
  ['Waiting on Settings $&', '正在等待 Settings $&'],
  ['正在等待 Settings $&', '正在等待 Settings $&'],
  ['example.com’s server IP address could not be found.', '找不到 example.com 的服务器 IP 地址。'],
  ["api.example.com's server IP address could not be found.", '找不到 api.example.com 的服务器 IP 地址。'],
  ['example.com refused to connect.', 'example.com 拒绝了连接请求。'],
  ['This site’s server IP address could not be found.', '找不到此网站的服务器 IP 地址。'],
  // 方案切换 / 组织策略 / 上传限额弹窗（含 $& 安全）
  ['You are now on Pro', '您当前已切换至 Pro'],
  ['Settings blocked by organization policy', 'Settings 已被组织策略阻止'],
  ['The folder "Settings" exceeds the 100 file upload limit.', '文件夹“Settings”超出 100 个文件的上传上限。'],
  ['The folder "Proj $&" exceeds the 50 MB upload limit.', '文件夹“Proj $&”超出 50 MB 的上传上限。'],
  ['The folder "Settings" is nested deeper than 5 levels.', '文件夹“Settings”的嵌套层级超过 5 层。'],
  ['This file exceeds the 20 MB upload limit.', '此文件超出 20 MB 的上传上限。'],
  ['Direct upload limits: up to 10 files and 50 MB per message, or 100 files per folder.', '直接上传限额：每条消息最多 10 个文件且总计 50 MB，或每个文件夹最多 100 个文件。'],
  ['"Settings $&.pdf" exceeds the 20 MB file size limit', '“Settings $&.pdf”超出 20 MB 文件大小上限'],

  // chrome.i18n 折叠为单节点的历史模板
  ['Invited by @Settings', '邀请人：@Settings'],
  ["You're in control — the agent has stopped. Finish in Slack, then message the agent if you want it to continue.", '由您接管中——智能体已停止。请在 Slack 中完成操作，如需智能体继续执行请再发消息。'],
  ['Already turned on Voice?', '已开启 Voice？'],
  ['12,345 of 1,000,000 tokens', '12,345 / 1,000,000 Token'],
  ['12,345 / 1,000,000 tokens (1%)', '12,345 / 1,000,000 Token（1%）'],
  ['Review 3 comments', '审查 3 条评论'],
  ['3 available', '3 次可用'],
  ['Open Slack to review and allow this action.', '请打开 Slack 以审查并允许此操作。'],
  ['Command: git status', '命令：git status'],
  ['Opened from /Users/foo/rules.json — edits here update the single shared list.', '已从 /Users/foo/rules.json 打开——此处的编辑会更新同一份共享列表。'],
  ['Are you sure you want to delete Settings?', '确定要删除 Settings 吗？'],
  ['Uploading Settings...', '正在上传 Settings...'],
  ['Download report.xlsx', '下载 report.xlsx'],
  ['Suggested plugin: antigravity-plugins-partners/plugin/firecrawl', '推荐插件：antigravity-plugins-partners/plugin/firecrawl'],
  ['Side Question: Settings', '侧边提问：Settings'],
  ['Edit side question title: Settings', '编辑侧边提问标题：Settings'],
  ['~/.ssh/config (default)', '~/.ssh/config（默认）'],

  // PR #169 精选动态规则与边界守卫
  ['No messages in last 50 steps, load older, showing 10 of 200', '最近 50 步中没有消息，可加载更早消息（当前显示 10 / 200 条）'],
  ['Enlarged media: diagram.png', '放大查看的媒体：diagram.png'],
  ['Finish signing in to Linear in your browser.', '请在浏览器中完成 Linear 的登录。'],
  ['Sign in to GitHub', '登录 GitHub'],
  ['Sign in to GitHub (optional)', 'Sign in to GitHub (optional)'],
  ['Compare responses from 3 models side-by-side to find the best result.', '并排比较 3 个模型的回复以找到最佳结果。'],
  ['Failed to enable plugin foo', '启用插件 foo 失败'],
  ['Failed to open workspace: /tmp/a', '打开工作区失败：/tmp/a'],
  ['See 5 more items', '查看其余 5 项'],
  ['Showing first 20 references', '显示前 20 条引用'],
  ['Stop 3 selected', '停止已选的 3 项'],
  ['Stopping 2 tasks', '正在停止 2 个任务'],
  ['The browser blocked the download of foo.exe', '浏览器已阻止下载 foo.exe'],
  ['This deletes 2 call recordings (4.2 MB)', '此操作将删除 2 条通话录音（4.2 MB）'],
  ['Unnamed Agent 1', '未命名智能体 1'],
  ['Unnamed skill 2', '未命名技能 2'],
  ['Waiting for 3 timers', '正在等待 3 个定时器'],
  ["Couldn't import cookies for 4 sites", '无法导入 4 个站点的 Cookie'],
  ["Couldn't import cookies for example.com", '无法导入 example.com 的 Cookie'],
];
for (const [en, zh] of dynamicCases) {
  const actual = translateString(en);
  check(`v2.41.1 动态规则: ${en}`, actual, zh);
  check(`v2.41.1 动态幂等: ${en}`, translateString(actual), zh);
}

// 4-arg 媒体预览 aria-label (, N more) 与作用域 translateAriaActionLabel
{
  const imgExtra = mockEl('div', [], { role: 'button', 'aria-label': 'Open image preview 2 of 4, diagram.png, 3 more' });
  const vidExtra = mockEl('div', [], { role: 'button', 'aria-label': 'Open video preview 1 of 3, 2 more' });
  const mediaWrap = mockEl('div', [mockEl('div', [imgExtra, vidExtra], { 'data-testid': 'media-card-frame' })], {}, ['group/media']);
  translateNode(mediaWrap);
  check('4-arg 媒体预览 aria-label（含标题与 N more）', imgExtra.getAttribute('aria-label'), '打开图片预览 2 / 4：diagram.png，还有 3 项');
  check('4-arg 视频预览 aria-label（无标题含 N more）', vidExtra.getAttribute('aria-label'), '打开视频预览 1 / 3，还有 2 项');

  const openMediaBtn = mockEl('button');
  for (const [label, expected] of [
    ['Open image 2 of 4, 3 more', '打开图片 2 / 4，还有 3 项'],
    ['Open video 1 of 3, 2 more', '打开视频 1 / 3，还有 2 项'],
    ['Open image 2 of 4, diagram.png, 3 more', '打开图片 2 / 4：diagram.png，还有 3 项'],
    ['Open video 1 of 3, demo, take 2.mp4, 2 more', '打开视频 1 / 3：demo, take 2.mp4，还有 2 项'],
    ['Open image 1 of 2, 3 more.png', '打开图片 1 / 2：3 more.png'],
    ['Open video 1 of 3', '打开视频 1 / 3'],
  ]) {
    openMediaBtn.setAttribute('aria-label', label);
    translateNode(openMediaBtn);
    check(`媒体按钮 aria-label: ${label}`, openMediaBtn.getAttribute('aria-label'), expected);
  }

  const relaunchBtn = mockEl('button', [], { 'aria-label': 'Relaunch the app for Browser' });
  const runNowBtn = mockEl('button', [], { 'aria-label': 'Run Daily Sync now' });
  const expandThreadsBtn = mockEl('button', [], { 'aria-label': 'Expand threads for Research' });
  const reviewPermBtn = mockEl('button', [], { 'aria-label': 'Review permissions for GitHub' });
  const showFolderBtn = mockEl('button', [], { 'aria-label': 'Show report.pdf in folder' });
  const pauseBtn = mockEl('button', [], { 'aria-label': 'Pause Daily Sync' });
  for (const btn of [relaunchBtn, runNowBtn, expandThreadsBtn, reviewPermBtn, showFolderBtn, pauseBtn]) {
    translateNode(btn);
  }
  check('aria-label: Relaunch the app for Browser', relaunchBtn.getAttribute('aria-label'), '为浏览器重新启动应用');
  check('aria-label: Run Daily Sync now', runNowBtn.getAttribute('aria-label'), '立即运行“Daily Sync”');
  check('aria-label: Expand threads for Research', expandThreadsBtn.getAttribute('aria-label'), '展开 Research 的话题');
  check('aria-label: Review permissions for GitHub', reviewPermBtn.getAttribute('aria-label'), '审查 GitHub 的权限');
  check('aria-label: Show report.pdf in folder', showFolderBtn.getAttribute('aria-label'), '在文件夹中显示“report.pdf”');
  check('aria-label: Pause Daily Sync', pauseBtn.getAttribute('aria-label'), '暂停 Daily Sync');
}

// 2.43 通知角标的颜色只在对应设置行中翻译（PR #198）。
{
  const colors = ['Accent', 'Red', 'Amber', 'Subtle'].map(label => mockEl('button', [
    mockEl('span', [mockEl('span', [], { 'aria-hidden': 'true' })]), mockText(label),
  ]));
  const group = mockEl('div', colors, { 'data-slot': 'toggle-group' });
  const row = mockEl('div', [mockEl('div', [mockEl('div', [group])])],
    { 'data-testid': 'sidebar-notification-badge-color-setting-row' });
  translateNode(row);
  check('通知角标颜色选项', colors.map(button => button.textContent), ['强调色', '红色', '琥珀色', '柔和']);

  const name = mockEl('button', [mockText('Amber')]);
  translateNode(mockEl('div', [name], { 'data-slot': 'toggle-group' }));
  check('其他按钮中的人名 Amber 保留原文', name.textContent, 'Amber');
}

// ---------------------------------------------------------------------------
// 4. [data-markdown-root] 内嵌官方控件放行与严格隔离边界
// ---------------------------------------------------------------------------
{
  const aiProse = mockEl('p', [mockText('Settings')]);
  const aiCode = mockEl('code', [mockText('Add to Chat')]);
  const addChatBtn = mockEl('button', [mockEl('span', [mockText('Add to Chat')])], { 'data-testid': 'html-selection-add-to-chat' });
  const commentBtn = mockEl('button', [mockEl('span', [mockText('Comment')])], { 'data-testid': 'html-selection-comment' });
  const openTabBtn = mockEl('button', [], { 'data-testid': 'agent-embed-open-button', 'aria-label': 'Open in tab' });
  const embedDiv = mockEl('div', [mockEl('div', [commentBtn, addChatBtn]), openTabBtn], { 'data-testid': 'agent-embed' });

  const previewBtn = mockEl('button', [mockText('Preview')], { 'data-testid': 'code-block-preview-button' });
  const rawBtn = mockEl('button', [mockText('Raw')], { 'data-testid': 'code-block-raw-button' });
  const previewToggle = mockEl('div', [previewBtn, rawBtn], { 'data-testid': 'code-block-preview-toggle' });

  const tableMenuBtn = mockEl('button', [], { 'data-testid': 'markdown-table-menu', 'aria-label': 'Table actions' });

  const fallbackCode = mockEl('code', [mockText('Settings')]);
  const pluginFallback = mockEl('span', [mockText('Suggested plugin: '), mockEl('a', [fallbackCode])], { 'data-testid': 'plugin-card-fallback' });

  const credScope = mockEl('span', [mockText('Project')], { 'data-testid': 'chat-credential-card-scope' });
  const credHosts = mockEl('div', [mockEl('span', [mockText('Settings')])], { 'data-testid': 'chat-credential-card-hosts' });
  const credAction = mockEl('button', [mockText('Save')], { 'data-testid': 'chat-credential-card-action' });
  const credCard = mockEl('div', [credScope, credHosts, credAction], { 'data-testid': 'chat-credential-card' });

  const fakeInsidePreview = mockEl('button', [mockEl('span', [mockText('Add to Chat')])], { 'data-testid': 'html-selection-add-to-chat' });
  const mdPreview = mockEl('div', [fakeInsidePreview], { 'data-testid': 'markdown-code-block-preview' });
  const fakeInsidePre = mockEl('pre', [mockEl('button', [mockText('Add to Chat')], { 'data-testid': 'html-selection-add-to-chat' })]);

  const mdRoot = mockEl('div', [aiProse, aiCode, embedDiv, previewToggle, tableMenuBtn, pluginFallback, credCard, mdPreview, fakeInsidePre], { 'data-markdown-root': '' });
  translateNode(mdRoot);

  check('markdown-root AI 正文严格跳过', aiProse.textContent, 'Settings');
  check('markdown-root 行内代码严格跳过', aiCode.textContent, 'Add to Chat');
  check('markdown-root 放行 agent-embed html-selection-add-to-chat', addChatBtn.textContent, '添加到对话');
  check('markdown-root 放行 agent-embed html-selection-comment', commentBtn.textContent, '评论');
  check('markdown-root 放行 agent-embed-open-button aria-label', openTabBtn.getAttribute('aria-label'), '在标签页中打开');
  check('markdown-root 放行 code-block-preview-toggle (Preview / Raw)', [previewBtn.textContent, rawBtn.textContent], ['预览', '原始数据']);
  check('markdown-root 放行 plugin-card-fallback 且保护 <code> 插件 ID', [pluginFallback.textContent, fallbackCode.textContent], ['推荐插件：Settings', 'Settings']);
  check('markdown-root 放行 chat-credential-card-action 与 scope，保护 hosts', [credScope.textContent, credAction.textContent, credHosts.textContent], ['项目', '保存', 'Settings']);
  check('markdown-code-block-preview 内嵌伪造按钮严格跳过', fakeInsidePreview.textContent, 'Add to Chat');
  check('<pre> 内嵌伪造按钮严格跳过', fakeInsidePre.textContent, 'Add to Chat');

  const paneAddToChat = mockEl('button', [mockEl('span', [mockText('Add to Chat')])], { 'data-testid': 'pane-selection-add-to-chat' });
  translateNode(paneAddToChat);
  check('pane-selection-add-to-chat 浮窗正常翻译', paneAddToChat.textContent, '添加到对话');
}

// ---------------------------------------------------------------------------
// 5. v2.41.1 全新用户内容与动态名称防误译护盾（正反 pairs）
// ---------------------------------------------------------------------------
{
  // Sidebar agent hover card & thread
  const hoverTitle = mockEl('div', [mockText('Settings')], { 'data-testid': 'sidebar-agent-hover-card-title' });
  const hoverDesc = mockEl('p', [mockText('Preview')], { 'data-testid': 'sidebar-agent-hover-card-description' });
  const hoverStatus = mockEl('div', [mockEl('span', [mockText('Idle')])], { 'data-testid': 'sidebar-agent-hover-card-status' });
  const hoverCard = mockEl('div', [hoverTitle, hoverDesc, hoverStatus], { 'data-testid': 'sidebar-agent-hover-card' });
  translateNode(hoverCard);
  check('sidebar-agent-hover-card-title/description 保护，status 放行', [hoverTitle.textContent, hoverDesc.textContent, hoverStatus.textContent], ['Settings', 'Preview', '空闲']);

  const providerLink = mockEl('a', [mockText('Docs')], { 'data-testid': 'context-provider-hover-card-link' });
  const providerCopy = mockEl('button', [], { 'data-testid': 'context-provider-hover-card-copy', 'aria-label': 'Copy link' });
  const providerTitle = mockEl('div', [mockText('Settings')], { 'data-testid': 'context-provider-hover-card-title' });
  const providerDesc = mockEl('div', [mockText('Preview')], { 'data-testid': 'context-provider-hover-card-description' });
  translateNode(mockEl('div', [mockEl('div', [providerLink, providerCopy]), providerTitle, providerDesc]));
  check('上下文提供方的链接名、标题和描述保留原文，复制按钮正常汉化',
    [providerLink.textContent, providerTitle.textContent, providerDesc.textContent, providerCopy.getAttribute('aria-label')],
    ['Docs', 'Settings', 'Preview', '复制链接']);

  const threadTitleSpan = mockEl('span', [mockText('Settings')], {}, ['min-w-0', 'flex-1', 'truncate']);
  const threadRow = mockEl('a', [threadTitleSpan], { 'data-testid': 'sidebar-agent-thread-a1-t1', 'data-sidebar-agent-thread-id': 't1', title: 'Settings' });
  translateNode(threadRow);
  check('sidebar-agent-thread-* 话题名与 title 严格保护', [threadTitleSpan.textContent, threadRow.getAttribute('title')], ['Settings', 'Settings']);

  // Coordinator & selected-agent-chip
  const coordCardTitle = mockEl('span', [mockText('Settings')], { 'data-testid': 'coordinator-card-title', title: 'Settings' });
  const coordLatest = mockEl('div', [mockText('Running')], { 'data-testid': 'coordinator-card-latest-line' });
  const coordHoverCustom = mockEl('div', [mockText('Settings')], { 'data-testid': 'coordinator-hover-card-title' });
  const coordHoverDefault = mockEl('div', [mockText('Coordinator')], { 'data-testid': 'coordinator-hover-card-title' });
  const coordHoverDesc = mockEl('p', [mockText('Overview')], { 'data-testid': 'coordinator-hover-card-description' });
  for (const el of [coordCardTitle, coordLatest, coordHoverCustom, coordHoverDefault, coordHoverDesc]) translateNode(el);
  check('coordinator-card-title/latest-line 受保护', [coordCardTitle.textContent, coordCardTitle.getAttribute('title'), coordLatest.textContent], ['Settings', 'Settings', 'Running']);
  check('coordinator-hover-card-title 自定义名保护、Coordinator 放行、description 保护', [coordHoverCustom.textContent, coordHoverDefault.textContent, coordHoverDesc.textContent], ['Settings', '协调器', 'Overview']);

  const chipSr = mockEl('span', [mockText('Agent')], {}, ['sr-only']);
  const chipName = mockEl('span', [mockText('Settings')], { 'aria-hidden': 'true' });
  const agentChip = mockEl('span', [chipSr, chipName], { 'data-testid': 'selected-agent-chip' });
  translateNode(agentChip);
  check('selected-agent-chip 保护 aria-hidden 显示名、放行 sr-only', [chipName.textContent, chipSr.textContent], ['Settings', '智能体']);

  // Side question / subagent / running group
  const sqPrefix = mockEl('span', [mockText('Side Question: ')], { 'data-testid': 'side-question-tab-header-prefix' });
  const sqName = mockEl('span', [mockText('Settings')], { 'data-testid': 'side-question-tab-header-name' });
  const sqTitle = mockEl('span', [sqPrefix, sqName], { 'data-testid': 'side-question-tab-header-title', title: 'Side Question: Settings' });
  const sqFollowup = mockEl('div', [mockText('Settings')], { 'data-testid': 'side-question-followup-user' });
  const subCustom = mockEl('span', [mockText('Settings')], { 'data-testid': 'subagent-tab-header-title' });
  const subDefault = mockEl('span', [mockText('Subagent')], { 'data-testid': 'subagent-tab-header-title' });
  const runGroup = mockEl('button', [mockText('Settings')], { 'data-testid': 'running-group-title' });
  for (const el of [sqTitle, sqFollowup, subCustom, subDefault, runGroup]) translateNode(el);
  check('side-question-tab-header-prefix 放行，name 与 followup-user 保护', [sqPrefix.textContent, sqName.textContent, sqTitle.getAttribute('title'), sqFollowup.textContent], ['侧边提问： ', 'Settings', '侧边提问：Settings', 'Settings']);
  check('subagent-tab-header-title 自定义名保护、Subagent 放行；running-group-title 保护', [subCustom.textContent, subDefault.textContent, runGroup.textContent], ['Settings', '子智能体', 'Settings']);

  // Reveal binary / office fallback (cyd)
  const binMsg = mockEl('span', [mockText('Preview is not available for this file type.')]);
  const binBareFile = mockEl('span', [mockText('Settings')]);
  const binReveal = mockEl('button', [mockText('Reveal in Finder')], { 'data-testid': 'binary-file-no-preview-reveal' });
  const binCard = mockEl('div', [binMsg, mockEl('div', [binBareFile, binReveal])], { 'data-testid': 'binary-file-no-preview' });
  translateNode(binCard);
  check('binary-file-no-preview 保护裸文件名，放行提示消息与 -reveal 按钮', [binMsg.textContent, binBareFile.textContent, binReveal.textContent], ['此文件类型不支持预览。', 'Settings', '在 Finder 中显示']);

  // MCP store row (title protected, by Google / by Organization & Approved & Blocked by Organization Policy translated)
  const trustGoogle = mockEl('span', [mockText('by Google')], {}, ['text-sm', 'text-muted-foreground', 'ml-1']);
  const trustOrg = mockEl('span', [mockText('by Organization')], {}, ['text-sm', 'text-muted-foreground', 'ml-1']);
  const storeTitleLink = mockEl('a', [mockText('Settings'), trustGoogle], {}, ['group', 'font-medium', 'truncate']);
  const storeTitleSpan = mockEl('span', [mockText('Browser'), trustOrg], {}, ['font-medium', 'truncate']);
  const approvedBadge = mockEl('span', [mockText('Approved')], {}, ['inline-flex']);
  const blockedBadge = mockEl('span', [mockText('Blocked by Organization Policy')]);
  const storeRow = mockEl('div', [mockEl('div', [mockEl('div', [storeTitleLink, storeTitleSpan, approvedBadge, blockedBadge])])], { 'data-testid': 'mcp-store-row' });
  translateNode(storeRow);
  check(
    'mcp-store-row 保护服务器标题，放行信任来源与白名单 Approved/Blocked 徽章',
    [storeTitleLink.childNodes[0].nodeValue, trustGoogle.textContent, storeTitleSpan.childNodes[0].nodeValue, trustOrg.textContent, approvedBadge.textContent, blockedBadge.textContent],
    ['Settings', '由 Google 提供', 'Browser', '由组织提供', '已批准', '已被组织策略阻止']
  );

  // Global plain "Approved" outside mcp-store-row remains untranslated (anti-false-positive)
  const plainApproved = mockEl('p', [mockText('Approved')]);
  translateNode(plainApproved);
  check('全局正文独立词 Approved 保持英文原样防误伤', plainApproved.textContent, 'Approved');

  // 设置行把基础描述与组织限制拼在同一个文本节点中，保留原有分段和收集范围。
  const usageDescription = 'When toggled on, Antigravity collects usage data to help Google enhance performance and features.';
  const enterpriseDescription = 'Telemetry is disabled for enterprise and Google Cloud plans. Antigravity does not collect any of your prompts, content, or model responses, but still collects general usage patterns (e.g., feature adoption, active user counts).';
  const telemetry = mockEl('div', [mockText(usageDescription + '\n\n' + enterpriseDescription)]);
  translateNode(mockEl('div', [telemetry], { 'data-testid': 'telemetry-setting-row' }));
  check('遥测设置保留两个段落', telemetry.textContent, translateString(usageDescription) + '\n\n' + translateString(enterpriseDescription));

  // 表格弹窗本身是 Markdown 根节点，标题与按钮可翻译，表内内容不能翻译。
  const expand = mockEl('button', [], { 'data-testid': 'markdown-table-expand', 'aria-label': 'Expand table' });
  const fakeExpand = mockEl('button', [], { 'data-testid': 'markdown-table-expand', 'aria-label': 'Expand table' });
  translateNode(mockEl('div', [expand, mockEl('pre', [fakeExpand])], { 'data-markdown-root': '' }));
  check('仅放行真实表格展开按钮', [expand.getAttribute('aria-label'), fakeExpand.getAttribute('aria-label')], ['展开表格', 'Expand table']);
  const tableTitle = mockEl('span', [mockText('Table')], {}, ['select-none', 'font-medium']);
  const copy = mockEl('button', [], { 'data-testid': 'markdown-table-modal-copy', 'aria-label': 'Copy as Markdown' });
  const close = mockEl('button', [], { 'data-testid': 'markdown-table-modal-close', 'aria-label': 'Close (Esc)' });
  const cells = mockEl('table', [mockEl('td', [mockText('Settings')]), mockEl('td', [mockText('Table')])]);
  const modal = mockEl('div', [
    mockEl('div', [tableTitle, mockEl('div', [copy, close])]),
    mockEl('div', [cells], { 'data-testid': 'markdown-table-modal-scroll' }),
  ], { 'data-testid': 'markdown-table-modal', 'data-markdown-root': '', 'aria-label': 'Expanded table' });
  translateNode(modal);
  check('表格弹窗控件', [tableTitle.textContent, modal.getAttribute('aria-label'), copy.getAttribute('aria-label'), close.getAttribute('aria-label')],
    ['表格', '已展开表格', '复制为 Markdown', translateString('Close (Esc)')]);
  copy.setAttribute('aria-label', 'Copied to clipboard');
  translateNode(modal);
  check('表格复制反馈', copy.getAttribute('aria-label'), '已复制到剪贴板');
  check('弹窗表格正文保留', cells.textContent, 'SettingsTable');

  const migrateAction = mockEl('button', [mockText('Yes')], { 'data-testid': 'home-migrate-card-yes' });
  const detected = mockEl('div', [mockText('Found Run $& and Settings on this computer.')]);
  translateNode(mockEl('div', [detected, migrateAction], { 'data-testid': 'home-migrate-card' }));
  check('首页迁移卡片保留应用名', [detected.textContent, migrateAction.textContent], ['在本机检测到 Run $& and Settings。', '前往导入']);
  const tools = mockEl('div', [mockText('Tools: Read, Run, Settings')]);
  translateNode(mockEl('div', [tools], { 'data-testid': 'plugin-hooks-caution-list' }));
  check('Hook 提示保留工具名', tools.textContent, '工具：Read, Run, Settings');
  const args = mockEl('h2', [mockText('Arguments')]);
  const code = mockEl('code', [mockText('Arguments')]);
  translateNode(mockEl('section', [args, code], { 'data-testid': 'automation-raw-args' }));
  check('自动化参数只译标题', [args.textContent, code.textContent], ['参数', 'Arguments']);
  for (const prefix of ['computer-live-final-', 'computer-live-final-lightbox-']) {
    const image = mockEl('img', [], { 'data-testid': prefix + 'image', alt: 'Final result screenshot of Settings — Run $1' });
    const open = mockEl('button', [mockEl('span', [mockText('Open Settings')])], { 'data-testid': prefix + 'open-app', title: 'Open Settings' });
    const time = mockEl('time', [mockText('Just now')], prefix.endsWith('lightbox-') ? {} : { 'data-testid': prefix + 'timestamp' });
    translateNode(mockEl('div', [open, time, image], { 'data-testid': prefix.endsWith('lightbox-') ? 'computer-live-final-lightbox' : 'computer-live-final-header' }));
    check('完成页保留应用名与窗口标题 ' + prefix, [image.getAttribute('alt'), open.textContent, open.getAttribute('title')],
      ['Settings 的最终结果截图 — Run $1', '打开 Settings', '打开 Settings']);
    check('完成页相对时间 ' + prefix, time.textContent, '刚刚');
    time.firstChild.nodeValue = '12m ago';
    translateNode(time);
    check('完成时间动态更新 ' + prefix, time.textContent, '12 分钟前');
  }
  const plainAlt = mockEl('img', [], { alt: 'Final result screenshot of Settings' });
  translateNode(plainAlt);
  check('普通图片 alt 保持原文', plainAlt.getAttribute('alt'), 'Final result screenshot of Settings');
  check('普通时间与名称保留', ['Just now', 'Yes', 'Table', 'Arguments'].map(translateString), ['Just now', 'Yes', 'Table', 'Arguments']);

  // 侧栏使用独立的时间标签。不要翻译与时间或普通菜单撞词的标题、文件名、徽章。
  const age = mockEl('span', [mockText('13d')], { 'data-screenshot-volatile': 'true' },
    ['text-sm', 'text-foreground', 'opacity-60', 'min-w-4', 'shrink-0', 'text-right', 'tabular-nums']);
  const rowTitle = mockEl('span', [mockText('13d')], {}, ['truncate', 'inline-block', 'text-left', 'w-full']);
  const badge = mockEl('span', [mockText('13d')], {}, ['tabular-nums']);
  const ageRow = mockEl('div', [mockEl('div', [rowTitle]), badge, mockEl('div', [age], {}, ['agy-row-status'])],
    { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'demo' });
  for (const [en, zh] of [['13d', '13 天前'], ['now', '刚刚'], ['1m', '1 分钟前'], ['23h', '23 小时前'],
    ['2w', '2 周前'], ['11mo', '11 个月前'], ['3y', '3 年前'], ['13 天前', '13 天前']]) {
    age.firstChild.nodeValue = en;
    translateNode(ageRow);
    check('侧栏时间 ' + en, age.textContent, zh);
  }
  check('同一行的对话标题和其他徽章保留原样', [rowTitle.textContent, badge.textContent], ['13d', '13d']);
  rowTitle.firstChild.nodeValue = 'Settings';
  translateNode(ageRow);
  check('侧栏自定义对话标题保留', rowTitle.textContent, 'Settings');
  rowTitle.firstChild.nodeValue = 'Untitled Conversation';
  translateNode(ageRow);
  check('同一行切换为官方占位标题仍翻译', rowTitle.textContent, '未命名对话');
  rowTitle.firstChild.nodeValue = 'Run';
  translateNode(ageRow);
  check('复用节点再次显示自定义标题', rowTitle.textContent, 'Run');
  const otherTime = mockEl('span', [mockText('13d')], { 'data-screenshot-volatile': 'true' }, ['text-right', 'tabular-nums']);
  const fileTitle = mockEl('span', [mockText('13d')], { 'data-testid': 'file-title-name' });
  translateNode(mockEl('div', [otherTime, fileTitle]));
  check('普通时间和文件名不匹配侧栏规则', [otherTime.textContent, fileTitle.textContent, translateString('13d')], ['13d', '13d', '13d']);

  // 用户消息、回复及错误消息底部的时间使用相同的格式，消息正文和示例中的时间不变。
  for (const style of [
    ['text-sm', 'text-muted-foreground', 'select-none', 'px-1', 'whitespace-nowrap'],
    ['text-xs', 'text-muted-foreground', 'cursor-default', 'px-1', 'whitespace-nowrap'],
  ]) {
    const stamp = mockEl('span', [mockText('13d ago')], { 'data-screenshot-volatile': 'true', 'data-tooltip-id': 'stamp' }, style);
    const plain = mockEl('span', [mockText('13d ago')], {}, style);
    const footer = mockEl('div', [stamp, plain]);
    for (const [en, zh] of [['13d ago', '13 天前'], ['just now', '刚刚'], ['1m ago', '1 分钟前'], ['3mo ago', '3 个月前']]) {
      stamp.firstChild.nodeValue = en;
      translateNode(footer);
      check('消息时间动态刷新 ' + en, [stamp.textContent, plain.textContent], [zh, '13d ago']);
    }
  }
  const userTime = mockEl('span', [mockText('2h ago')], { 'data-screenshot-volatile': 'true', 'data-tooltip-id': 'stamp' },
    ['text-sm', 'text-muted-foreground', 'select-none', 'px-1', 'me-1', 'self-center', 'whitespace-nowrap']);
  const userText = mockEl('div', [mockText('2h ago')], { 'data-testid': 'user-message-content' });
  translateNode(mockEl('div', [userText, mockEl('div', [userTime], { 'data-testid': 'user-message-actions' })]));
  check('只翻译用户消息下方的时间', [userTime.textContent, userText.textContent], ['2 小时前', '2h ago']);
  const elapsed = mockEl('span', [mockText('Worked for 1m')], {}, ['text-muted-foreground', 'truncate', 'min-w-0']);
  const summary = mockEl('button', [elapsed], { 'data-testid': 'worked-for-collapsible' });
  for (const [en, zh] of [['Worked for 1m', '总耗时 1 分钟'], ['Worked for 12s', '总耗时 12 秒'],
    ['Worked for 2h 5m', '总耗时 2 小时 5 分钟'], ['Worked for 1d 3h 4m', '总耗时 1 天 3 小时 4 分钟'],
    ['已工作 6m', '总耗时 6 分钟'], ['总耗时 6 分钟', '总耗时 6 分钟']]) {
    elapsed.firstChild.nodeValue = en;
    translateNode(summary);
    check('折叠栏耗时 ' + en, elapsed.textContent, zh);
  }
  const snippet = mockEl('pre', [mockText('Worked for 1m\n13d ago')]);
  translateNode(snippet);
  check('代码保留时长与相对时间', snippet.textContent, 'Worked for 1m\n13d ago');

  // 输入框连接器的名称来自用户配置，下一行仍要显示本地化的工具数量。
  for (const name of ['Settings', 'Run', 'Oriole']) {
    const title = mockEl('div', [mockText(name)], {}, ['truncate', 'text-foreground']);
    const status = mockEl('div', [mockText('1 tool')], {}, ['truncate', 'text-muted-foreground']);
    const row = mockEl('div', [mockEl('div', [mockEl('div', [mockEl('div', [title, status])])])],
      { 'data-testid': 'composer-connector-row' });
    translateNode(row);
    check('连接器名称保留：' + name, title.textContent, name);
    check('连接器工具数仍可翻译', status.textContent, '1 个工具');
  }
  const outsideName = mockEl('div', [mockText('Settings')], {}, ['truncate', 'text-foreground']);
  translateNode(outsideName);
  check('连接器外同样式的普通设置菜单仍翻译', outsideName.textContent, '设置');

  // Custom MCP server rows (outer title, custom name, URL/cmd protected; Unnamed MCP Server allowed)
  const mcpCustomName = mockEl('span', [mockText('Settings')], {}, ['font-medium']);
  const mcpCmd = mockEl('span', [mockText('Run')], { title: 'Run' }, ['text-muted-foreground', 'truncate']);
  const mcpRow = mockEl('div', [mockEl('div', [mcpCustomName, mcpCmd])], { 'data-testid': 'mcp-server-row', title: 'Run' });
  const mcpUnnamed = mockEl('span', [mockText('Unnamed MCP Server')], {}, ['font-medium']);
  const userMcpRow = mockEl('div', [mockEl('div', [mcpUnnamed])], { 'data-testid': 'user-mcp-server-p1' });
  translateNode(mcpRow);
  translateNode(userMcpRow);
  check('mcp-server-row 自定义名、命令与外层 title 严格保护', [mcpCustomName.textContent, mcpCmd.textContent, mcpCmd.getAttribute('title'), mcpRow.getAttribute('title')], ['Settings', 'Run', 'Run', 'Run']);
  check('user-mcp-server-* 放行默认占位 Unnamed MCP Server', mcpUnnamed.textContent, '未命名的 MCP 服务器');

  // permission-trigger-command (Command: prefix translated, font-mono & parent title protected)
  const cmdMono = mockEl('span', [mockText('Run')], {}, ['font-mono']);
  const permCmd = mockEl('div', [mockText('Command: '), cmdMono], { 'data-testid': 'permission-trigger-command', title: 'Run' });
  translateNode(permCmd);
  check('permission-trigger-command 前缀汉化，font-mono 命令与父 title 保护', [permCmd.textContent, cmdMono.textContent, permCmd.getAttribute('title')], ['命令：Run', 'Run', 'Run']);

  // ssh-config-file-name (custom protected, default allowed)
  const sshCustom = mockEl('span', [mockText('Settings')], { 'data-testid': 'ssh-config-file-name' });
  const sshDefault = mockEl('span', [mockText('~/.ssh/config (default)')], { 'data-testid': 'ssh-config-file-name' });
  translateNode(sshCustom);
  translateNode(sshDefault);
  check('ssh-config-file-name 自定义文件名保护，默认配置放行', [sshCustom.textContent, sshDefault.textContent], ['Settings', '~/.ssh/config（默认）']);

  // Direct V241_PROTECTED_USER_TESTIDS sweep
  const directTestIds = [
    'plugin-detail-footer-author',
    'plugins-nav-show-item',
    'plugin-view-title-bar-title',
    'mobile-plugin-view-title',
    'automation-name',
    'doc-row-title',
    'webview-download-filename',
    'webview-prompt-message',
    'webview-prompt-origin',
    'external-link-confirm-uri',
    'builtin-browser-download-dir-value',
    'browser-url-display',
    'live-browser-tab-address',
    'live-browser-ime-preedit',
    'live-user-turn',
    'conversation-hover-card-machine-name',
    'credential-host-chips',
    'lsp-hover-body',
    'lsp-hover-signature',
    'markdown-frontmatter',
    'chat-mention-chip',
    'feed-card-latest-reply',
  ];
  for (const tid of directTestIds) {
    const el = mockEl('div', [mockText('Settings')], { 'data-testid': tid });
    translateNode(el);
    check(`v2.41.1 直保容器 [${tid}] 保护 Settings`, el.textContent, 'Settings');
  }
}

// ---------------------------------------------------------------------------
// 6. 官方 chrome.i18n (enable-i18n=true / zh-CN) 零破坏幂等与 8 项中文哨兵
// ---------------------------------------------------------------------------
{
  const officialZhSamples = [
    '刷新配额和 AI 点数数据',
    '这些 MCP 允许列表规则由您的组织管理员强制执行。',
    '错误：来自 远程 对话的产物在此处不可用。',
    '从 Chrome 导入 Cookie (example.com)',
    '仅为您使用的 token 付费，通过 Gemini platform API 结算。',
    '无法删除 Settings 的 Cookie。请重试。',
    '未找到与“Settings”匹配的 MCP 服务器',
    '当前没有可用的 Build with Google 插件。',
    '通过设置和插件市场，自定义您在智能体、插件和产品中的体验。',
  ];
  for (const zh of officialZhSamples) {
    check(`官方 zh-CN 零破坏幂等: ${zh}`, translateString(zh), zh);
  }

  // 1) 文件路径面包屑导航
  const zhBreadcrumbSeg = mockEl('div', [mockText('Settings')], { 'data-uri': 'file:///Settings' });
  const zhBreadcrumbNav = mockEl('nav', [zhBreadcrumbSeg], { 'aria-label': '文件路径面包屑导航' });
  translateNode(zhBreadcrumbNav);
  check('官方 zh-CN 哨兵 #1: 文件路径面包屑导航 保护目录段 Settings', zhBreadcrumbSeg.textContent, 'Settings');

  // 2) 修改项目名称 / 修改工作区名称
  const zhProjTitle = mockEl('span', [mockText('Settings')]);
  const zhEditProjBtn = mockEl('button', [], { 'aria-label': '修改项目名称' });
  const zhProjWrap = mockEl('div', [zhProjTitle, zhEditProjBtn]);
  const zhWsTitle = mockEl('span', [mockText('Preview')]);
  const zhEditWsBtn = mockEl('button', [], { 'aria-label': '修改工作区名称' });
  const zhWsWrap = mockEl('div', [zhWsTitle, zhEditWsBtn]);
  translateNode(zhProjWrap);
  translateNode(zhWsWrap);
  check('官方 zh-CN 哨兵 #2: 修改项目名称 / 修改工作区名称 保护标题', [zhProjTitle.textContent, zhWsTitle.textContent], ['Settings', 'Preview']);

  // 3) 按轮次 (For Turn)
  const zhTurnVal = mockEl('div', [mockText('Settings')]);
  const zhTurnWrap = mockEl('div', [mockEl('div', [mockText('按轮次')]), zhTurnVal]);
  translateNode(zhTurnWrap);
  check('官方 zh-CN 哨兵 #3: 按轮次 保护对应轮次提问 Settings', zhTurnVal.textContent, 'Settings');

  // 4) 回溯到以下消息之前： (Rewind to before)
  const zhRewindSummary = mockEl('span', [mockText('Settings')], {}, ['truncate']);
  const zhRewindStep = mockEl('div', [mockEl('div', [mockEl('span', [mockText('回溯到以下消息之前：')]), zhRewindSummary])], { 'data-testid': 'rewind-request-step' });
  translateNode(zhRewindStep);
  check('官方 zh-CN 哨兵 #4: 回溯到以下消息之前： 保护用户摘要 Settings', zhRewindSummary.textContent, 'Settings');

  // 5) 此计算机 / 这台电脑 (SYSTEM_PROJECT_HEADER_LABELS)
  const zhSysComp1 = mockEl('button', [mockText('此计算机')], { 'data-testid': 'project-header', 'data-project-icon': 'custom' });
  const zhSysComp2 = mockEl('button', [mockText('这台电脑')], { 'data-testid': 'project-header', 'data-project-icon': 'custom' });
  check('官方 zh-CN 哨兵 #5: 此计算机 / 这台电脑 识别为系统分组放行', [shouldSkipNode(zhSysComp1), shouldSkipNode(zhSysComp2)], [false, false]);

  // 6) 新工作树 (WORKTREE_LABEL_WHITELIST)
  const zhNewWt = mockEl('span', [mockText('新工作树')], { 'data-testid': 'jj-worktree-selector-label' });
  check('官方 zh-CN 哨兵 #6: 新工作树 纳入工作树占位白名单', shouldSkipNode(zhNewWt), false);

  // 7) 原始对话 (FORK_PARENT_WHITELIST)
  const zhOrigConvBtn = mockEl('button', [mockText('原始对话')]);
  mockEl('div', [mockEl('span', [mockText('Forked from')]), zhOrigConvBtn]);
  check('官方 zh-CN 哨兵 #7: 原始对话 纳入派生原对话占位白名单', shouldSkipNode(zhOrigConvBtn), false);

  // 8) 官方无句号 未找到与“主题”匹配的设置
  const zhSearchEmpty = mockEl('p', [mockText('未找到与“主题”匹配的设置')], { 'data-testid': 'settings-search-empty' });
  translateNode(zhSearchEmpty);
  check('官方 zh-CN 哨兵 #8: 无句号未找到设置空态自动补充中文改搜提示', zhSearchEmpty.textContent.includes('可试试英文关键词 theme'), true);
}

// ---------------------------------------------------------------------------
// 7. v2.41.2 版本适配与增量词条/动态规则校验
// ---------------------------------------------------------------------------
check('v2.41.2 版本元数据对齐', compareSemver(curVer, '2.41.2') >= 0 && compareSemver(readyAsarVer, '2.41.2') >= 0, true);
check(
  'extractChangelogSection 精确提取 2.41.2 双语发布说明',
  extractChangelogSection(changelogZh, '2.41.2').matchedExact && extractChangelogSection(changelogEn, '2.41.2').matchedExact,
  true
);
for (const [en, zh] of [
  ['Hey there!', '你好！'],
  ['example:\nnpm ci && npm run build', '示例：\nnpm ci && npm run build'],
  ['example:\nsource ~/.jetski_shell_setup', '示例：\nsource ~/.jetski_shell_setup'],
  ['Work in Google3. Create conversations in new and existing workspaces.', '在 Google3 中工作。在新建和现有工作区中创建对话。'],
  ['e.g. Api-Token ', '例如：Api-Token '],
  ['1 item', '1 项'],
  ['4 items', '4 项'],
  ['Cloud · Expires Jan 20 (3 days left)', '云端 · Jan 20 过期（剩余 3 天）'],
  ['Cloud · Expires Jan 20 (12 hours left)', '云端 · Jan 20 过期（剩余 12 小时）'],
  ['Invalid format. 2 skills were not uploaded.', 'Invalid format. 有 2 个技能未能上传。'],
]) {
  const actual = translateString(en);
  check(`v2.41.2 增量词条/规则: ${en.replace(/\n/g, '\\n')}`, actual, zh);
  check(`v2.41.2 增量幂等: ${en.replace(/\n/g, '\\n')}`, translateString(actual), zh);
}

{
  // project-header-machine: 系统位置白名单（This computer）放行，项目名与自定义 SSH 主机名严格保护
  const projName = mockEl('span', [mockText('GAME2')], { 'data-testid': 'project-header-name' });
  const localMachine = mockEl('span', [mockEl('span', [mockText(' · ')], { class: 'whitespace-pre' }), mockText('This computer')], { 'data-testid': 'project-header-machine' });
  const localHeader = mockEl('button', [mockEl('span', [projName, localMachine], { 'data-testid': 'project-header-label' })], { 'data-testid': 'project-header', 'data-project-card': 'true' });
  translateNode(localHeader);
  check('project-header-name (GAME2) 保持受保护', projName.textContent, 'GAME2');
  check('project-header-machine 系统位置 (This computer) 正确译为本机', localMachine.textContent, ' · 本机');

  const sshName = mockEl('span', [mockText('Settings')], { 'data-testid': 'project-header-name' });
  const customHost = mockEl('span', [mockEl('span', [mockText(' · ')], { class: 'whitespace-pre' }), mockText('Settings')], { 'data-testid': 'project-header-machine' });
  const sshHeader = mockEl('button', [mockEl('span', [sshName, customHost], { 'data-testid': 'project-header-label' })], { 'data-testid': 'project-header', 'data-project-card': 'true' });
  translateNode(sshHeader);
  check('project-header-name (Settings) 保持受保护', sshName.textContent, 'Settings');
  check('project-header-machine 自定义主机名 (Settings) 保持受保护', customHost.textContent, ' · Settings');

  // plugin-view-title-bar-title / mobile-plugin-view-title: 仅放行内置 Apps 标题，其余自定义标题保持保护
  const appsTopTitle = mockEl('span', [mockText('Apps')], { 'data-testid': 'plugin-view-title-bar-title' });
  const appsMobileTitle = mockEl('span', [mockText('Apps')], { 'data-testid': 'mobile-plugin-view-title' });
  translateNode(appsTopTitle);
  translateNode(appsMobileTitle);
  check('plugin-view-title-bar-title 内置 Apps 正确译为 应用', appsTopTitle.textContent, '应用');
  check('mobile-plugin-view-title 内置 Apps 正确译为 应用', appsMobileTitle.textContent, '应用');
}

// ---------------------------------------------------------------------------
// 8. v2.42.0 版本适配、增量词条/动态规则、半译碰撞修复与新增用户内容护盾校验
// ---------------------------------------------------------------------------
check('v2.42.0 版本元数据对齐', compareSemver(curVer, '2.42.0') >= 0 && compareSemver(readyAsarVer, '2.42.0') >= 0, true);
check(
  'extractChangelogSection 精确提取 2.42.0 双语发布说明',
  extractChangelogSection(changelogZh, '2.42.0').matchedExact && extractChangelogSection(changelogEn, '2.42.0').matchedExact,
  true
);
for (const rel of [
  'computer/desktopHelperDriver.js',
  'computer/browserDeniedNotice.js',
  'computerActuator/intentFacade.js',
  'scriptJailLockdown.js',
]) {
  check(`v2.42.0 新增主进程模块已同步: dist/${rel}`, fs.existsSync(path.join(__dirname, '..', 'extracted', 'dist', rel)), true);
}
for (const [en, zh] of [
  ['Display language for the application interface', '应用界面的显示语言'],
  ['Native audio dictation', '原生音频听写'],
  ['Fork in New Sandbox', '在新沙盒中 Fork'],
  ['Stop current turn and send now', '停止当前轮次并立即发送'],
  ['Retry loading media', '重试加载媒体'],
  ['Added plugins sync with Antigravity remote.', '已添加的插件会与 Antigravity 远程版同步。'],
  ['Added plugins sync with Antigravity app.', '已添加的插件会与 Antigravity 应用同步。'],
  ['Updated 1 plugin', '已更新 1 个插件'],
  ['Updated 3 plugins; 1 paused to review changes', '已更新 3 个插件；1 个已暂停以供审查更改'],
  ['Updated 2 of 5, 1 failed: timeout', '已更新 2 个（共 5 个），1 个失败：timeout'],
  ['Updated 2 sites.', '已更新 2 个站点。'],
  ['Updated 2 sites; couldn\'t import example.com.', '已更新 2 个站点；无法导入 example.com。'],
  ['Add bundle installs 2 plugins.', '点击“添加组合包”将安装 2 个插件。'],
  ['Add bundle installs 3 plugins; the ones you already have stay as they are.', '点击“添加组合包”将安装 3 个插件；已安装的插件将保持不变。'],
  ['Imported 2 cookies from Chrome.', '已从 Chrome 导入 2 条 Cookie。'],
  ['Imported 1 cookie.', '已导入 1 条 Cookie。'],
  ['Using computer · Chrome · Thinking (4s)…', '正在使用电脑 · Chrome · 思考中（4 秒）…'],
  ['Using computer · Safari · Open tab (12s)', '正在使用电脑 · Safari · Open tab（12 秒）'],
  ['Chrome can\'t be controlled by Computer Use. Browser Use is disabled by your organization\'s administrator.', '计算机使用无法控制 Chrome。您的组织管理员已停用浏览器使用。'],
  ['Expires in 04:59', '04:59 后过期'],
  ['Connected 3 mins ago', '3 分钟前连接'],
  ['2 remote devices connected to this computer.', '2 台远程设备已连接到此计算机。'],
  ['Output: $10.00 / 1M tokens', '输出：$10.00 / 1M Token'],
  ['Turn: 1.2k/340 $0.02', '本轮：1.2k/340 $0.02'],
  ['Tot: 12k/3.4k', '总计：12k/3.4k'],
  ['+2 added · 1 removed', '添加 +2 · 移除 1'],
  ['3 auto-updated · 1 needs setup', '3 个已自动更新 · 1 个需要设置'],
  ['Update all 4 plugins', '更新全部 4 个插件'],
  ['Allow for 15 minutes', '允许 15 分钟'],
  ['Signed by Apple Inc.', '签名者：Apple Inc.'],
  ['MyProject (archived)', 'MyProject（已归档）'],
  ['Slack, live', 'Slack，实时'],
]) {
  const actual = translateString(en);
  check(`v2.42.0 词条/规则: ${en}`, actual, zh);
  check(`v2.42.0 幂等: ${en}`, translateString(actual), zh);
}

{
  // v2.42.0 新增 9 个用户内容护盾：路径、上传文件名、分支文件夹、媒体标题、配对码、MCP URL 严禁误译
  for (const tid of [
    'computer-app-policy-path',
    'permission-upload-file-label',
    'permission-upload-file-path',
    'permission-upload-file-stem',
    'permission-upload-file-tail',
    'configure-branches-folder-label',
    'compact-media-caption',
    'rc-pairing-code',
    'custom-mcp-server-url-readonly',
  ]) {
    const node = mockEl('span', [mockText('Settings')], { 'data-testid': tid, title: 'Settings' });
    translateNode(node);
    check(`v2.42.0 用户内容护盾 [${tid}] 保护 Settings`, node.textContent === 'Settings' && node.getAttribute('title') === 'Settings', true);
  }

  // v2.42.0 Markdown 内嵌控件放行：chat-automation-card 按钮 & webview-picked-element 按钮
  const autoOpenBtn = mockEl('button', [mockText('Open automation')], { 'data-testid': 'chat-automation-card-open' });
  const autoEnableBtn = mockEl('button', [mockText('Enable')], { 'data-testid': 'chat-automation-card-enable' });
  const autoName = mockEl('span', [mockText('Settings')]);
  const pickedAdd = mockEl('button', [mockText('Add to Chat')], { 'data-testid': 'webview-picked-element-add-to-chat' });
  const mdRoot = mockEl('div', [
    mockEl('div', [autoName, autoEnableBtn, autoOpenBtn], { 'data-testid': 'chat-automation-card' }),
    mockEl('div', [pickedAdd], { 'data-testid': 'webview-picked-element-actions' }),
  ], { 'data-markdown-root': '' });
  translateNode(mdRoot);
  check('v2.42.0 Markdown 放行 chat-automation-card-open', autoOpenBtn.textContent, '打开自动化');
  check('v2.42.0 Markdown 放行 chat-automation-card-enable', autoEnableBtn.textContent, '启用');
  check('v2.42.0 Markdown 放行 webview-picked-element-add-to-chat', pickedAdd.textContent, '添加到对话');
  check('v2.42.0 Markdown 保护 chat-automation-card 自定义名称', autoName.textContent, 'Settings');

  // v2.42.0 aria-label 专属动词规则
  const ariaBtn = mockEl('button');
  for (const [label, expected] of [
    ['Open Daily Sync automation details', '打开“Daily Sync”自动化详情'],
    ['Dismiss Chrome', '关闭 Chrome'],
    ['Update DemoPlugin', '更新 DemoPlugin'],
    ['Unpair Pixel 9', '取消配对 Pixel 9'],
  ]) {
    ariaBtn.setAttribute('aria-label', label);
    translateNode(ariaBtn);
    check(`v2.42.0 aria-label: ${label}`, ariaBtn.getAttribute('aria-label'), expected);
  }
}

// 自动化编辑器、列表及历史记录分别使用长日期、短日期与带年份的时间。
{
  const nextRun = mockEl('span', [mockText('Today 12:00 AM')], { 'data-testid': 'automation-next-run' });
  for (const [source, expected] of [
    ['Today 12:00 AM', '今天 00:00'], ['Tomorrow 12:05 PM', '明天 12:05'],
    ['Fri 3:05 PM', '周五 15:05'], ['Feb 29', '2月29日'], ['Jan 1, 2027', '2027年1月1日'],
    ['Feb 31', 'Feb 31'], ['Jan 0', 'Jan 0'], ['Apr 31', 'Apr 31'], ['—', '—'],
  ]) {
    nextRun.firstChild.nodeValue = source;
    translateNode(nextRun);
    check('自动化列表下次运行 ' + source, nextRun.textContent, expected);
  }
  for (const [source, expected] of [
    ['Next run today around 12:05 AM', '下次运行：今天 00:05 左右'],
    ['Next run tomorrow around 9:45 PM GMT+8', '下次运行：明天 21:45 左右（GMT+8）'],
    ['Next run on Sunday around 12:00 PM PST', '下次运行：周日 12:00 左右（PST）'],
    ['Next run on December 31 around 11:59 PM GMT+5:30', '下次运行：12月31日 23:59 左右（GMT+5:30）'],
    ['Next run on May 1 around 3:05 AM Asia/Shanghai', '下次运行：5月1日 03:05 左右（Asia/Shanghai）'],
  ]) {
    const label = mockEl('p', [mockText(source)], { 'data-testid': 'automation-next-run' });
    translateNode(label);
    check('自动化编辑器预告 ' + source, [label.textContent, translateString(expected)], [expected, expected]);
  }
  const last = mockEl('span', [mockText('Yesterday 11:05 PM')], { title: 'Settings' });
  const errorTime = mockEl('span', [mockText('Sat 1:00 AM')], { 'data-testid': 'automation-last-run-error' });
  translateNode(mockEl('span', [last, errorTime], { 'data-testid': 'automation-last-run' }));
  check('上次运行仅转换显示时间', [last.textContent, last.getAttribute('title'), errorTime.textContent],
    ['昨天 23:05', 'Settings', '周六 01:00']);
  for (const [outcome, label, expected] of [
    ['ok', 'Settings', 'Settings'], ['unknown', 'Run', 'Run'], ['ok', 'Today 9:05 AM', 'Today 9:05 AM'],
    ['ok', 'Completed', '已完成'], ['unknown', 'Ran', '已运行'],
    ['running', 'Running: Run $&', '正在运行：Run $&'], ['needsInput', 'Waiting for your input: Settings', '等待您的输入：Settings'],
  ]) {
    const stamp = mockEl('span', [mockText('Dec 15, 2027, 5:32 PM')], {}, ['whitespace-nowrap', 'text-secondary-foreground', 'tabular-nums']);
    const detail = mockEl('span', [mockText(label)], {}, ['truncate', 'text-secondary-foreground']);
    const row = mockEl('button', [mockEl('span', [stamp, detail], {}, ['grid'])], { 'data-testid': 'automation-run', 'data-outcome': outcome });
    translateNode(row);
    check('运行历史的时间和摘要 ' + label, [stamp.textContent, detail.textContent], ['2027年12月15日 17:32', expected]);
    stamp.firstChild.nodeValue = 'Jan 8, 9:22 AM';
    translateNode(row);
    check('运行历史刷新后保留时间', stamp.textContent, '1月8日 09:22');
  }
  const other = mockEl('span', [mockText('Fri 3:05 PM')], { title: 'Settings' }, ['whitespace-nowrap', 'tabular-nums']);
  translateNode(other);
  check('相同样式的普通控件仍按既有规则处理', [other.textContent, other.getAttribute('title')], ['Fri 3:05 PM', '设置']);
}

// 自定义名称与系统按钮同名时，删除提示和详情标题使用原名。
{
  for (const [kind, name] of [['mcp', 'Search'], ['skill', 'plan']]) {
    const item = mockEl('strong', [mockText(name)]);
    const warning = mockEl('strong', [mockText('This cannot be undone.')]);
    const remove = mockEl('button', [mockText('Delete')]);
    const modal = mockEl('div', [
      mockEl('div', [mockText('Delete '), item, mockText('?')], {}, ['text-secondary-foreground']),
      mockEl('div', [warning], {}, ['text-secondary-foreground']), remove,
    ], { 'data-testid': 'delete-' + kind + '-modal' });
    translateNode(modal);
    check('删除确认保留名称 ' + kind, [item.textContent, warning.textContent, remove.textContent],
      [name, '此操作无法撤销。', '删除']);
    item.firstChild.nodeValue = 'Run';
    translateNode(modal);
    check('删除对象变更 ' + kind, item.textContent, 'Run');
  }
  for (const fontSize of ['text-xl', 'text-3xl']) {
    const label = mockEl('span', [mockText('Run')], {}, ['inline-block', 'truncate', 'text-foreground', fontSize]);
    const edit = mockEl('button', [], { 'aria-label': 'Edit task title' });
    const title = mockEl('div', [label, edit], {}, ['h-9']);
    const bar = mockEl('div', [title], {}, ['justify-between']);
    const detail = mockEl('div', [mockEl('div', [bar])], { 'data-testid': 'sidecar-detail', 'data-sidecar-id': 'local' });
    translateNode(detail);
    check('自动化标题和修改按钮 ' + fontSize, [label.textContent, edit.getAttribute('aria-label')], ['Run', '编辑任务标题']);
    label.firstChild.nodeValue = 'Close';
    translateNode(mockEl('div', [label]));
    check('离开标题栏恢复普通翻译 ' + fontSize, label.textContent, '关闭');
  }
}

// 2.41.3 界面实测。仅在对应的系统控件内翻译包含插件名、操作名和来源的提示。
{
  const scopes = [
    ['plugin-grant-card', 'span', "Drive $& can now 读取文件", "Drive $& 现在可以读取文件"],
    ['sidecar-side-panel-callout', 'div', "Stream and control Build Monitor directly in the side pane.", "可直接在侧边窗格中查看 Build Monitor 的实时画面并进行操作。"],
    ['automation-settings-edit', 'span', "Drive, read-only", "Drive（只读）"],
    ['automation-detail-page', 'p', "Sync $1, always on.", "Sync $1（常驻运行）"],
    ['post-onboarding-terms-body', 'p', "Telemetry is turned off for your account. Antigravity does not collect any of your prompts, content, or model responses but will still collect general usage patterns (e.g., feature adoption, active user counts).", "您的账户已关闭遥测功能。Antigravity 不会收集您的提示词、内容或模型回复，但仍会收集功能使用情况、活跃用户数等总体使用数据。"],
    ['post-onboarding-terms-body', 'p', "Antigravity does not collect any of your prompts, content, or model responses but does collect general usage patterns such as feature adoption and active user counts (“product analytics”). Telemetry data will be handled in accordance with the Google Privacy Policy.", "Antigravity 不会收集您的提示词、内容或模型回复，但会收集功能使用情况、活跃用户数等总体使用数据（“产品分析”）。遥测数据将按照《Google 隐私权政策》处理。"],
  ];
  for (const [id, tag, en, zh] of scopes) {
    const leaf = mockEl(tag, [mockText(en)], {}, ['leading-5', 'text-foreground', 'leading-7', 'text-[15px]']);
    const el = mockEl('div', [leaf], { 'data-testid': id });
    translateNode(el);
    translateNode(el);
    check('按控件翻译 ' + id, leaf.textContent, zh);
  }
  for (const [en, zh] of [
    ["Reads Calendar", "读取 Calendar"],
    ["Reads Gmail, read-only", "读取 Gmail（只读）"],
    ['Reads Drive $1 and My $&, read-only', '读取 Drive $1 and My $&（只读）'],
  ]) {
    const label = mockEl('p', [mockText(en)], { 'data-testid': 'automation-instructions-reads' });
    translateNode(label);
    check('自动化读取来源 ' + en, label.textContent, zh);
  }
  const configure = mockEl('button', [], { 'data-testid': 'mcp-server-configure', 'aria-label': 'Configure Dev.Tools $&, values missing' });
  translateNode(configure);
  check('MCP 缺失配置项和名称保留', configure.getAttribute('aria-label'), '配置 Dev.Tools $&（部分配置项缺失）');
  configure.setAttribute('aria-label', 'Configure Dev Tools');
  translateNode(configure);
  check('配置项补齐后可正常刷新', configure.getAttribute('aria-label'), '配置 Dev Tools');
  const domain = "Web search prioritized results from docs.example.org. The LLM decided that this would yield the best results. If this is not desired, you can simply tell the agent to search without a domain filter.";
  check('含点的域名不截断', translateString(domain), "本次网页搜索优先显示了来自 docs.example.org 的结果。语言模型认为这样能获得最佳结果。如不需要，可直接让智能体搜索时不按域名筛选。");
  check('域名提示翻译幂等', translateString(translateString(domain)), translateString(domain));
  for (const label of ['Drive, read-only', 'Reads Calendar', 'Sync $1, always on.', 'Drive can now read files']) {
    const ordinary = mockEl('span', [mockText(label)]);
    translateNode(ordinary);
    check('普通文本不套用控件规则 ' + label, ordinary.textContent, label);
  }
  // PR #192 收尾加固：ICU \u202f 窄空格时间、直引号条款及同屏「本地权限」统一
  check('同屏本地权限副标题统一 #1', translateString('Inherits from global settings. Local permissions have higher priority.'), '继承自全局设置。本地权限具有更高的优先级。');
  check('同屏本地权限副标题统一 #2', translateString('Local permissions have higher priority.'), '本地权限具有更高的优先级。');
  check('ICU 窄不换行空格 (\\u202f) Next run 时间兼容', translateString('Next run tomorrow around 5:32\u202fPM PST'), '下次运行：明天 17:32 左右（PST）');
  const straightQuoteP = mockEl('p', [mockText('Antigravity does not collect any of your prompts, content, or model responses but does collect general usage patterns such as feature adoption and active user counts ("product analytics"). Telemetry data will be handled in accordance with the Google Privacy Policy.')]);
  const straightQuoteTerms = mockEl('div', [straightQuoteP], { 'data-testid': 'post-onboarding-terms-body' });
  translateNode(straightQuoteTerms);
  check('post-onboarding-terms-body 直引号兼容', straightQuoteP.textContent, 'Antigravity 不会收集您的提示词、内容或模型回复，但会收集功能使用情况、活跃用户数等总体使用数据（“产品分析”）。遥测数据将按照《Google 隐私权政策》处理。');
}

// v2.43.0 客户端文案，覆盖权限、发送时机、导入范围与扩展市场提示（PR #195）。
{
  for (const [en, zh] of [
    ['Manage your plan, model quota, and credits.', '管理您的订阅方案、模型配额和 AI 点数。'],
    ['Third-Party Models', '第三方模型'],
    ['More send options', '更多发送选项'],
    ['Send after current turn finishes', '本轮结束后发送'],
    ['Cancel active turn and send now', '取消当前轮次并立即发送'],
    ['Remember your preferences across local chats. Uses your quota.', '在本机的不同对话中记住您的偏好。此功能会消耗配额。'],
    ['Response Language', '回复语言'],
    ['Saved memories', '已保存的记忆'],
    ['Notification badge', '通知角标'],
    ['Off until reviewed', '检查前保持停用'],
    ['Imports recent local chats from the last 30 days (up to 50).', '导入最近 30 天内的本地对话，最多 50 条。'],
    ['Allow cloud conversations to access this device', '允许云端对话访问此设备'],
    ['New Conversation in Separate Cloud Environment', '在独立的云端环境中新建对话'],
    ['Remote computer setting', '远程计算机设置'],
    ['Could not apply the selected permissions: remote computer permissions are unavailable', '无法应用所选权限，远程计算机权限当前不可用。'],
    ['Hide holiday hat', '隐藏节日帽'],
    ['Your Gemini usage limits have been reset!', '您的 Gemini 用量额度已重置！'],
    ['Advanced (Git ref, sparse paths)', '高级选项（Git 引用、稀疏检出路径）'],
    ['Adding a marketplace installs nothing. It only makes its plugins browsable. It has not been reviewed.', '添加扩展市场后只能浏览其中的插件，不会自动安装任何内容。此扩展市场尚未经过审核。'],
    ['User location is not supported for the API use.', '当前所在地区不支持使用此 API。'],
  ]) {
    check('2.43 界面提示 ' + en, translateString(en), zh);
    check('2.43 重复渲染 ' + en, translateString(zh), zh);
  }
  for (const [query, keyword] of [['回复语言', 'response language'], ['显示语言', 'display language'],
    ['通知角标', 'notification badge'], ['记忆', 'memory'], ['已保存的记忆', 'saved memories']]) {
    check('2.43 设置搜索 ' + query, translateString('No settings match “' + query + '”'),
      '未找到与“' + query + '”匹配的设置。可试试英文关键词 ' + keyword + '。');
  }
  const heading = mockEl('h3', [mockText('Memory')], {}, ['font-medium']);
  const label = mockEl('div', [mockText('Memory')]);
  const section = mockEl('div', [
    mockEl('div', [mockEl('div', [mockEl('div', [heading])])]),
    mockEl('div', [mockEl('div', [label], { 'data-testid': 'settings-memory-toggle-row' })], { id: 'memory' }),
  ]);
  translateNode(section);
  check('记忆设置的标题及开关', [heading.textContent, label.textContent], ['记忆', '记忆']);
  const revert = mockEl('button', [mockText('Revert')], { 'data-testid': 'auto-locale-butter-bar-revert' });
  const enabled = mockEl('button', [mockText('Enabled')], { 'data-testid': 'chat-automation-card-enabled' });
  translateNode(mockEl('div', [revert]));
  translateNode(mockEl('div', [enabled, mockText('Memory')], { 'data-markdown-root': '' }));
  check('仅放行语言提示和自动化卡片的操作', [revert.textContent, enabled.textContent], ['还原', '已启用']);
  const plain = mockEl('div', [mockEl('span', [mockText('Memory')]), mockEl('span', [mockText('Revert')])]);
  translateNode(plain);
  check('保留同名外部内容', plain.textContent, 'MemoryRevert');
}

// 2.43.0 运行列表、插件市场和 MCP 上下文只保护动态内容，相邻控件仍需翻译。
{
  const title = mockEl('button', [mockText('Settings')], { 'data-testid': 'running-subagent-title' }, ['truncate', 'font-medium']);
  const badge = mockEl('span', [mockText('subagent')], {}, ['shrink-0', 'text-sm', 'text-muted-foreground']);
  const header = mockEl('div', [mockEl('svg'), title, badge, mockEl('span', [mockText('· 1')])]);
  translateNode(mockEl('div', [header], { role: 'group', 'data-testid': 'running-subagent-group' }));
  check('运行列表只保护子智能体名', [shouldSkipNode(title.firstChild), title.textContent, badge.textContent], [true, 'Settings', '子智能体']);

  const nameClasses = ['truncate', 'text-base', 'font-medium', 'text-foreground'];
  const info = children => mockEl('div', children, {}, ['min-w-0', 'flex-1']);
  const name = mockEl('div', [mockText('Settings')], {}, nameClasses);
  const desc = mockEl('div', [mockText('Search')], {}, ['text-sm', 'text-secondary-foreground']);
  const count = mockEl('div', [mockText('2 plugins')], {}, ['mt-0.5', 'text-sm', 'text-muted-foreground']);
  translateNode(mockEl('div', [mockEl('span'), info([name, desc, count])], { 'data-testid': 'add-marketplace-preview' }));
  check('市场预览保留名称与描述', [name.textContent, desc.textContent], ['Settings', 'Search']);
  check('插件数量保留数字并翻译单位', [shouldSkipNode(count.firstChild), /^2\s*(?:个)?\s*插件$/.test(count.textContent)], [false, true]);
  translateNode(mockEl('div', [info([name, desc])]));
  check('同样式节点离开市场预览后恢复翻译', [name.textContent, desc.textContent], ['设置', '搜索']);

  for (const key of ['demo', 'default']) {
    const custom = key !== 'default';
    const label = mockEl('span', [mockText('Tools')], {}, nameClasses);
    const tag = mockEl('span', [mockText('Default')]);
    const line = mockEl('div', [label, tag], {}, ['flex', 'flex-wrap', 'items-center', 'gap-2']);
    const summary = mockEl('div', [mockText('Review')], {}, ['mt-0.5', 'text-sm', custom ? 'text-secondary-foreground' : 'text-muted-foreground']);
    const refresh = mockEl('button', [mockText('Refresh')], { 'data-testid': custom ? 'manage-marketplace-sync' : 'manage-marketplace-default-refresh' });
    const row = mockEl('div', [mockEl('span'), info([line, summary]), custom ? mockEl('div', [refresh]) : refresh],
      { 'data-testid': 'manage-marketplace-row-' + key });
    translateNode(row);
    check('市场管理名称与描述 ' + key, [shouldSkipNode(label.firstChild), label.textContent, summary.textContent],
      custom ? [true, 'Tools', 'Review'] : [false, '工具', '审查']);
    check('市场徽章与操作仍可翻译 ' + key, [tag.textContent, refresh.textContent], ['默认', '刷新']);
  }

  const label = mockEl('div', [mockText('Search')], {}, ['truncate', 'text-foreground']);
  const detail = mockEl('div', [mockText('Open')], {}, ['truncate', 'text-muted-foreground']);
  const remove = mockEl('button', [mockEl('svg')], { 'data-testid': 'mcp-app-context-group-item-remove', 'aria-label': 'Remove Search' });
  const item = mockEl('div', [info([label, detail]), remove], { 'data-testid': 'mcp-app-context-group-item' });
  translateNode(item);
  check('MCP 分组保留标题和正文', [shouldSkipNode(label.firstChild), label.textContent, detail.textContent], [true, 'Search', 'Open']);
  check('MCP 移除操作只译动词', remove.getAttribute('aria-label'), '移除 Search');
  label.firstChild.nodeValue = 'Settings $& / 方案';
  remove.setAttribute('aria-label', 'Remove Settings $& / 方案');
  translateNode(item);
  translateNode(item);
  check('MCP 名称变化后重复翻译', [label.textContent, remove.getAttribute('aria-label')], ['Settings $& / 方案', '移除 Settings $& / 方案']);
  translateNode(info([detail]));
  check('同样式节点离开 MCP 分组后恢复翻译', detail.textContent, '打开');
}

// 2.43.0 动态提示只翻译操作及状态，保留名称和费用精度。
{
  const tid = id => ({ 'data-testid': id });
  const button = (id, label, attrs = {}) => mockEl('button', [], { ...tid(id), 'aria-label': label, ...attrs });
  for (const [text, expected] of [
    ['Loading QA $& permissions…', '正在加载“QA $&”的权限…'],
    ['Settings permissions are unavailable', '“Settings”的权限不可用'],
    ['Change permissions on Lab (Dev)', '在“Lab (Dev)”上更改权限'],
  ]) {
    const trigger = button('permissions-selector-trigger', 'Agent permissions preset: Default, ' + text,
      { 'aria-disabled': 'true', 'aria-describedby': 'hint remote' });
    const tip = mockEl('div', [mockText(text)], { role: 'tooltip', id: 'remote' }, ['compact-tooltip']);
    tip.ownerDocument = { querySelectorAll: () => [trigger] };
    translateNode(trigger);
    translateNode(tip);
    check('远端权限按钮和悬浮提示 ' + text, [trigger.getAttribute('aria-label'), tip.textContent],
      ['智能体权限预设：默认，' + expected, expected]);
    const other = mockEl('div', [mockText(text)], { role: 'tooltip', id: 'other' }, ['compact-tooltip']);
    other.ownerDocument = tip.ownerDocument;
    translateNode(other);
    check('不改其他悬浮提示和普通文本 ' + text, [other.textContent, translateString(text)], [text, text]);
  }
  for (const text of ['Remote computer permissions are unavailable', 'Loading remote computer permissions…', 'Change permissions on the remote computer']) {
    const trigger = button('permissions-selector-trigger', 'Agent permissions preset: Default, ' + text,
      { 'aria-disabled': 'true', 'aria-describedby': 'base' });
    const tip = mockEl('div', [mockText(text)], { role: 'tooltip', id: 'base' }, ['compact-tooltip']);
    tip.ownerDocument = { querySelectorAll: () => [trigger] };
    translateNode(trigger);
    translateNode(tip);
    check('静态权限优先 ' + text, [trigger.getAttribute('aria-label'), tip.textContent],
      ['智能体权限预设：默认，' + translateString(text), translateString(text)]);
  }
  for (const focused of [true, false]) {
    const source = 'Loading Lab 02 permissions…';
    const trigger = button('permissions-selector-trigger', 'Agent permissions preset: Default, ' + source, { 'aria-disabled': 'true' });
    trigger.matches = () => focused;
    const tip = mockEl('div', [mockText(source)], { role: 'tooltip', id: 'new' }, ['compact-tooltip']);
    tip.ownerDocument = { querySelectorAll: () => [trigger] };
    translateNode(trigger);
    translateNode(tip);
    check('未关联的权限提示，焦点状态 ' + focused, tip.textContent, focused ? '正在加载“Lab 02”的权限…' : source);
  }
  const hidden = button('project-selector-trigger', 'Select workspace, current: Settings');
  translateNode(mockEl('pre', [hidden]));
  check('代码内仿冒工作区按钮跳过', hidden.getAttribute('aria-label'), 'Select workspace, current: Settings');
  const allow = mockEl('span', [mockText('Always allow Settings')]);
  const choice = mockEl('button', [mockEl('span', [mockEl('span', [allow])])],
    { ...tid('computer-app-policy-always'), 'data-decision-row': 'true' });
  translateNode(choice);
  check('权限选项保留应用名', allow.textContent, '始终允许 Settings');
  allow.firstChild.nodeValue = 'Always allow Run ($& / $1)';
  translateNode(choice);
  check('应用名称中的替换符原样保留', allow.textContent, '始终允许 Run ($& / $1)');
  const task = mockEl('span', [mockText('Starting Review')], tid('computer-subagent-label'));
  translateNode(task);
  check('任务标题与词典重名', task.textContent, '正在启动 Review');
  task.firstChild.nodeValue = 'Started Run QA ($1)';
  translateNode(task);
  translateNode(task);
  check('任务进度刷新及重复处理', task.textContent, '已启动 Run QA ($1)');
  for (const text of ['Always allow QA $&', 'Starting Run QA', 'Started Run QA ($1)']) {
    const other = mockEl('span', [mockText(text)]);
    translateNode(other);
    check('无控件上下文时保留原文 ' + text, other.textContent, text);
  }
  const live = button('computer-subagent-open-live', 'Started Run, QA $&, Watch live');
  translateNode(live);
  check('实时观看保留任务名内的逗号', live.getAttribute('aria-label'), '已启动 Run, QA $&，实时观看');
  task.firstChild.nodeValue = 'Starting Computer Use';
  translateNode(task);
  check('内置计算机操作保留原译', task.textContent, '正在启动桌面控制');
  const protectedName = mockEl('span', [mockText('Starting Review')], tid('automation-name'));
  translateNode(protectedName);
  check('自动化名称不套用动作翻译', protectedName.textContent, 'Starting Review');

  for (const badge of ['', ' (Lab-02)']) {
    const name = mockEl('span', [mockText('QA (Dev)')]);
    const pick = mockEl('button', [mockEl('svg', [], { 'data-project-icon': 'folder' }),
      ...(badge ? [mockEl('span', [], tid('project-selector-trigger-badge'))] : []), name],
      { ...tid('project-selector-trigger'), 'aria-label': 'Select workspace, current: QA (Dev)' + badge });
    translateNode(pick);
    check('工作区名称与徽章 ' + badge, [pick.getAttribute('aria-label'), name.textContent],
      ['选择工作区，当前：QA (Dev)' + (badge ? '（Lab-02）' : ''), 'QA (Dev)']);
  }
  for (const [prefix, expected] of [['Select model, current: ', '选择模型，当前：'], ['Model: ', '模型：']]) {
    const model = button('model-selector-trigger', prefix + '3 models selected', { 'data-model-label': '3 models selected' });
    translateNode(model);
    check('模型选择器保留底层属性 ' + prefix, [model.getAttribute('aria-label'), model.getAttribute('data-model-label')],
      [expected + '已选择 3 个模型', '3 models selected']);
  }
  const custom = button('model-selector-trigger', 'Select model, current: Plan (Trial)', { 'data-model-label': 'Plan (Trial)' });
  translateNode(custom);
  check('旧版模型名保留原样', custom.getAttribute('aria-label'), '选择模型，当前为: Plan (Trial)');
  const cost = button('usage', 'Cost summary: Turn: 1.2K/42 $0.020 · Tot: 2.5K/123 $0.070');
  translateNode(cost);
  check('费用摘要内层保留美元精度', cost.getAttribute('aria-label'), '费用摘要：本轮：1.2K/42 $0.020 · 总计：2.5K/123 $0.070');
  for (const [id, tag, en, zh] of [
    ['settings-import-modal', 'p', "Choose what to bring over from VS Code. Your existing setup won't be affected.", '请选择要从 VS Code 导入的内容。您现有的配置不会受到影响。'],
    ['settings-import-category-option-toolsAndSetup', 'span', 'Tools & setup (7)', '工具与配置（7）'],
    ['settings-import-category-option-chatSessions', 'span', 'Chat sessions (1,234)', '聊天会话（1,234）'],
    ['settings-import-category-option-mcp', 'span', 'MCP servers (3)', 'MCP 服务器（3）'],
    ['settings-import-category-option-prompts', 'span', 'Prompts (5)', '提示词（5）'],
    ['auto-locale-butter-bar', 'span', 'Display language was automatically set to 简体中文 based on your system settings.', '已根据您的系统设置将显示语言自动设为“简体中文”。'],
    ['manage-marketplace-row-dev', 'div', '3 plugins · Synced 2 minutes ago · Maintained by Settings', '3 个插件 · 上次同步：2 分钟前 · 由 Settings 维护'],
    ['bundle-detail', 'p', '4 个插件. Managed by your organization. Disabling the bundle turns off its plugins.', '4 个插件。由您的组织管理。停用此组合包会同时停用其中的插件。'],
  ]) {
    const item = mockEl(tag, [mockText(en)], {}, ['text-sm', 'text-muted-foreground']);
    const parent = mockEl('div', [item], tid(id));
    translateNode(parent);
    translateNode(parent);
    check('动态文案 ' + id, item.textContent, zh);
  }
}

// 市场预览、状态与切换器共享来源名称。只处理系统文案，名称和维护者原样显示。
{
  for (const [id, source, expected] of [
    ['manage-marketplace-row-work', 'Synced yesterday', '上次同步：昨天'],
    ['manage-marketplace-row-work', 'Not synced yet · Maintained by Run $&', '尚未同步 · 由 Run $& 维护'],
    ['manage-marketplace-row-work', '1 plugin · Synced now', '1 个插件 · 上次同步：刚刚'],
    ['manage-marketplace-row-work', '1,200 plugins · Synced last month', '1,200 个插件 · 上次同步：上个月'],
    ['add-marketplace-preview', '3 plugins · Maintained by Settings', '3 个插件 · 由 Settings 维护'],
    ['add-marketplace-preview', '1 个插件 · Maintained by Test $1', '1 个插件 · 由 Test $1 维护'],
    ['marketplace-unsynced', 'Settings has not synced yet. Its plugins show up here once it has.', 'Settings 尚未同步。同步后，其中的插件会显示在此处。'],
    ['bundle-detail', '3 个插件. Disabling or removing the bundle applies only to the ones it installed.', '共 3 个插件。禁用或移除组合包仅影响由该组合包安装的插件。'],
    ['other', 'Synced yesterday', 'Synced yesterday'],
  ]) {
    const label = mockEl(id === 'bundle-detail' || id === 'marketplace-unsynced' ? 'p' : 'div',
      [mockText(source)], {}, ['text-sm', 'text-muted-foreground']);
    const row = mockEl('div', [mockEl('div', [label])], { 'data-testid': id });
    translateNode(row);
    translateNode(row);
    check('市场状态 ' + source, label.textContent, expected);
  }
  for (const [id, label, expected] of [
    ['custom', 'Settings', 'Settings'], ['all', 'All marketplaces', '所有扩展市场'],
    ['default', 'Built-in marketplace', '内置扩展市场'],
  ]) {
    const option = mockEl('span', [mockText(label)], {}, ['truncate']);
    const current = mockEl('span', [mockText(label)], {}, ['truncate', 'min-w-0', 'text-foreground']);
    const trigger = mockEl('button', [current], { 'data-testid': 'marketplace-switcher', 'aria-label': 'Marketplace: ' + label });
    translateNode(trigger);
    translateNode(mockEl('div', [mockEl('span', [option])], { 'data-testid': 'marketplace-switcher-option-' + id }));
    check('市场切换器保留原始名称 ' + id, [option.textContent, current.textContent, trigger.getAttribute('aria-label')],
      [expected, expected, '扩展市场：' + expected]);
  }
}

console.log(`\n=== Ticket-75 测试结果: ${passed}/${total} 断言通过 ===`);
if (passed !== total) {
  process.exit(1);
}
