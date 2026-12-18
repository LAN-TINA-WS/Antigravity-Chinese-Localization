'use strict';

/**
 * Ticket-70：Antigravity v2.38.0 官方版本全量适配专项回归测试
 *
 * 覆盖内容：
 * 1. v2.38.0 版本元数据（semver 严格比较）、Changelog 锚点提取纯净度与 app.asar.ready 版本一致性；
 * 2. 主进程 23 个新模块同步，以及 computerTray.js / desktopTrayController.js / menu.js / wsl.js 原生汉化；
 * 3. Web UI v2.38.0 全量静态词条、75 组线性动态规则（真实域名/带点名称/幂等/$ 注入安全/反误伤负向断言）；
 * 4. React 多 TextNode 组合句、嵌套 <span><a> 锚点链接、aria-label 专属动作规则与 L1903 ReDoS 线性防护；
 * 5. 实装产物 preload.js / wizardPreload.js 同步校验。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { readAsarPackageVersion } = require('../asar-version');
const { extractChangelogSection } = require('../release-assets/generate-release-assets');
const { loadTranslatorSandbox, compareSemver } = require('./helpers/translator-loader');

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

function mockText(val) {
  return { nodeType: 3, nodeValue: val, parentElement: null };
}

function mockEl(tag, children = [], attrs = {}) {
  const attrMap = { ...attrs };
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    childNodes: children,
    parentElement: null,
    classList: { contains: () => false },
    className: '',
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(attrMap, k),
    getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null),
    setAttribute: (k, v) => { attrMap[k] = String(v); },
    closest(sel) {
      const m = /^\[data-testid="([^"]+)"\]$/.exec(sel);
      if (!m) return null;
      for (let cur = this; cur; cur = cur.parentElement) {
        if (cur.getAttribute && cur.getAttribute('data-testid') === m[1]) return cur;
      }
      return null;
    },
    get firstChild() { return this.childNodes[0] || null; },
    get childElementCount() { return this.childNodes.filter((c) => c.nodeType === 1).length; },
    get textContent() { return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join(''); },
  };
  for (const ch of children) ch.parentElement = el;
  return el;
}

console.log('=== 开始 Ticket-70 Antigravity v2.38.0 全量特性专项回归测试 ===\n');

// -----------------------------------------------------------------------------
// 1. v2.38.0 版本号与文档元数据校验
// -----------------------------------------------------------------------------
console.log('--- 1. v2.38.0 版本号与文档元数据校验 ---');
const localizeSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf8');
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const extPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'extracted', 'package.json'), 'utf8'));
const indexSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.en.md'), 'utf8');
const changelogZh = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const changelogEn = fs.readFileSync(path.join(ROOT, 'CHANGELOG.en.md'), 'utf8');
const archZh = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.md'), 'utf8');
const archEn = fs.readFileSync(path.join(ROOT, 'docs', 'architecture.en.md'), 'utf8');
const readyAsarVer = readAsarPackageVersion(path.join(ROOT, 'app.asar.ready'));

const curVer = (localizeSrc.match(/const CURRENT_VERSION = ['"]([^'"]+)['"]/) || [])[1];
const relVer = (localizeSrc.match(/const RELEASE_VERSION = ['"]([^'"]+)['"]/) || [])[1];
const indexVer = (indexSrc.match(/控制中心 v(\d+\.\d+\.\d+(?:\.\d+)?)/) || [])[1];
check('localize.js CURRENT_VERSION >= 2.38.0 (semver)', compareSemver(curVer, '2.38.0') >= 0, true);
check('localize.js RELEASE_VERSION >= 2.38.0 (semver)', compareSemver(relVer, '2.38.0') >= 0, true);
check('package.json version >= 2.38.0 (semver)', compareSemver(rootPkg.version, '2.38.0') >= 0, true);
check('extracted/package.json version >= 2.38.0 (semver)', compareSemver(extPkg.version, '2.38.0') >= 0, true);
check('app.asar.ready package.json version >= 2.38.0 (semver)', compareSemver(readyAsarVer, '2.38.0') >= 0, true);
check('index.html 控制中心版本号 >= 2.38.0 (semver)', Boolean(indexVer) && compareSemver(indexVer, '2.38.0') >= 0, true);
check('README.md 与 README.en.md 同步 v2.38.0', readmeZh.includes('v2.38.0') && readmeEn.includes('v2.38.0'), true);
check('docs/architecture.md 与 architecture.en.md 同步 v2.38.0', archZh.includes('v2.38.0') && archEn.includes('v2.38.0'), true);
check(
  'CHANGELOG.md 与 CHANGELOG.en.md 包含 v2.38.0 锚点与章节',
  changelogZh.includes('id="v2380-2026-12-04"') && changelogEn.includes('id="v2380-2026-12-04"'),
  true
);

const extractedNotesZh = extractChangelogSection(changelogZh, '2.38.0');
check('extractChangelogSection 精确提取 2.38.0 发布说明', extractedNotesZh.matchedExact, true);
check(
  'extractChangelogSection 输出不泄漏下个版本 <a id=...> 锚点或尾部 ---',
  !/^\s*<a\s+id=/m.test(extractedNotesZh.body) && !/---\s*$/.test(extractedNotesZh.body.trim()),
  true
);

// -----------------------------------------------------------------------------
// 2. 主进程 23 个新增模块与原生托盘/菜单/WSL 汉化校验
// -----------------------------------------------------------------------------
console.log('\n--- 2. 主进程 23 个新增模块与原生托盘/菜单/WSL 汉化校验 ---');
const distDir = path.join(ROOT, 'extracted', 'dist');
const expectedNewModules = [
  'chromeCookieCdp.js',
  'chromeCookieDecrypt.js',
  'chromeCookieImporter.js',
  'chromeCookieImportIpc.js',
  'chromeCookieSqlite.js',
  'chromeCookieWriter.js',
  'chromePaths.js',
  'chromeProfileGate.js',
  'siteSuffixes.js',
  'webviewCookieSites.js',
  'computer/actuatorGrants.js',
  'computer/appConsent.js',
  'computer/appPolicyHooks.js',
  'computer/appPolicyStore.js',
  'computer/appTiers.js',
  'computer/computerTray.js',
  'computer/desktopTrayController.js',
  // v2.42.0 官方已用统一 desktopHelperDriver.js 替代分平台 windowsComputerDriver.js / macComputerDriver.js
  fs.existsSync(path.join(distDir, 'computer/desktopHelperDriver.js'))
    ? 'computer/desktopHelperDriver.js'
    : 'computer/windowsComputerDriver.js',
  'computerActuator/appAdmission.js',
  'computerActuator/axDiff.js',
  'computerActuator/parkedOps.js',
  'desktopHost/agentCursor.js',
  'desktopHost/appLock.js',
];
const missingModules = expectedNewModules.filter((rel) => !fs.existsSync(path.join(distDir, rel)));
check('extracted/dist 完整同步 v2.38.0 新增的 23 个主进程模块', missingModules, []);

const computerTrayJs = fs.readFileSync(path.join(distDir, 'computer', 'computerTray.js'), 'utf8');
check(
  'computerTray.js 原生系统通知已汉化',
  computerTrayJs.includes('有智能体需要您确认') && computerTrayJs.includes('有智能体需要您授权'),
  true
);

const desktopTrayJs = fs.readFileSync(path.join(distDir, 'computer', 'desktopTrayController.js'), 'utf8');
check(
  'desktopTrayController.js 托盘状态、称谓、菜单项与默认名已汉化',
  desktopTrayJs.includes("needs_confirmation: '需要确认'") &&
    desktopTrayJs.includes("needs_permission: '需要授权'") &&
    desktopTrayJs.includes("in_control: '由您接管'") &&
    desktopTrayJs.includes("working: '正在处理'") &&
    desktopTrayJs.includes("label: '在 Antigravity 中查看'") &&
    desktopTrayJs.includes("label: r.status === 'needs_confirmation' ? '拒绝并停止' : '停止'") &&
    (desktopTrayJs.includes("label: '停止全部桌面智能体'") || desktopTrayJs.includes("label: '停止全部智能体'")) &&
    desktopTrayJs.includes("|| '智能体'"),
  true
);

const menuJs = fs.readFileSync(path.join(distDir, 'menu.js'), 'utf8');
check(
  'menu.js 覆盖 v2.38.0 configureEditMenu 剥离 role 的 Delete 与 Paste and/And Match Style',
  menuJs.includes("'Delete': '删除'") &&
    menuJs.includes("'Paste and Match Style': '粘贴并匹配样式'") &&
    menuJs.includes("'Paste And Match Style': '粘贴并匹配样式'") &&
    menuJs.includes("item.label === 'Edit' || item.label === '编辑'"),
  true
);

const ipcJs = fs.readFileSync(path.join(distDir, 'ipcHandlers.js'), 'utf8');
check(
  'ipcHandlers.js 右键菜单覆盖 Paste and/And Match Style',
  ipcJs.includes("'Paste and Match Style': '粘贴并匹配样式'") &&
    ipcJs.includes("'Paste And Match Style': '粘贴并匹配样式'"),
  true
);

const mainJs = fs.readFileSync(path.join(distDir, 'main.js'), 'utf8');
check(
  'main.js 默认托盘菜单项已汉化（精选吸收 PR #122）',
  mainJs.includes("label: '没有智能体在运行',") &&
    mainJs.includes('label: `打开 ${electron_1.app.getName()}`,') &&
    mainJs.includes("label: '退出',"),
  true
);

const wslJs = fs.readFileSync(path.join(distDir, 'wsl.js'), 'utf8');
check(
  'wsl.js 已汉化 v2.38.0 新增的无效 WSL 服务端版本错误提示',
  wslJs.includes('无效的 WSL 服务端版本：'),
  true
);

const domSrc = fs.readFileSync(path.join(ROOT, 'src', 'dom-translator.js'), 'utf8');
check(
  '侧栏项目拖拽坐标补偿排除列表包含 section-team-agents（精选吸收 PR #123）',
  domSrc.includes("'section-team-agents'"),
  true
);

// -----------------------------------------------------------------------------
// 3. Web UI v2.38.0 静态词条与动态规则校验（含幂等、$ 安全与反误伤）
// -----------------------------------------------------------------------------
console.log('\n--- 3. Web UI v2.38.0 静态词条与动态规则校验 ---');
const { translateString, translateNode } = loadTranslatorSandbox();

const staticCases = [
  ['Import from Chrome', '从 Chrome 导入'],
  ['Sites in Chrome', 'Chrome 中的站点'],
  ['Signed in here · Available in Chrome', '已在此处登录 · Chrome 中可用'],
  ['Chrome blocked cookie access while running. Open chrome://inspect/#remote-debugging in Chrome, turn on remote debugging, then try again.', 'Chrome 运行时阻止了 Cookie 访问。请在 Chrome 中打开 chrome://inspect/#remote-debugging，开启远程调试后再试。'],
  ['Site Access', '站点访问权限'],
  ['Approved Sites', '已批准的站点'],
  ['API Keys', 'API 密钥'],
  ['Gemini API Key', 'Gemini API 密钥'],
  ['API key saved.', 'API 密钥已保存。'],
  ['Using your Gemini API key', '正在使用您的 Gemini API 密钥'],
  ['Banked Resets', '备用配额重置'],
  ['banked reset', '备用重置'],
  ['1 banked reset', '1 次备用重置'],
  ['1 banked reset available', '1 次备用重置可用'],
  ['Use 1 banked reset?', '使用 1 次备用重置？'],
  ['Gemini 5h + 7d', 'Gemini 5 小时 + 7 天'],
  ['Gemini quota restored to 100%! Your banked reset was applied.', 'Gemini 配额已恢复至 100%！已应用您的备用重置。'],
  ['Computer app access', '电脑应用访问权限'],
  ['Computer use: app permissions', '桌面控制：应用权限'],
  ['Sensitive action confirmation', '敏感操作确认'],
  ['Revoke all Always', '撤销全部“始终允许”'],
  ['Take over myself', '由我亲自接管'],
  ['You’re in control', '由您接管中'],
  ['Trusted (inherited)', '已信任（继承）'],
  ['This project is in Restricted Mode', '此项目正处于受限模式'],
  ['Personal Agents', '个人智能体'],
  ['Team Agents', '团队智能体'],
  ['Personal Agents Data', '个人智能体数据'],
  ['Team Agents Data', '团队智能体数据'],
  ['Upload to Remote', '上传至远程'],
  ['Clear answers', '回答清晰'],
  ['Accurate', '回答准确'],
  ['Never used', '从未使用'],
  ['Compacted since the last response; counts update after the next one.', '自上次回复后已压缩；计数将在下次回复后更新。'],
  ['Skip (Esc), Skip All (Ctrl+Esc)', '跳过（Esc），全部跳过（Ctrl+Esc）'],
  ['Good voice call', '通话体验良好'],
  ['Bad voice call', '通话体验不佳'],
  ['Voice dictation error', '语音听写出错'],
  ['Hide name and email', '隐藏姓名与邮箱'],
  ['Seasonal touches', '节日氛围特效'],
  ['Hide snow', '隐藏飘雪'],
  ['The MCP App view crashed', 'MCP 应用视图已崩溃'],
  ['Browser File Downloads', '浏览器文件下载'],
  ['Allowed Domains', '允许的域名'],
  ["Approve isn't available for this action.", '无法直接批准此操作。'],
  ['Deny & Stop', '拒绝并停止'],
  ['Verified', '已验证'],
  ['Stopping…', '正在停止…'],
  ['You have a banked reset', '您有可用的备用重置'],
  ['Not responding', '未响应'],
];

for (const [src, exp] of staticCases) {
  const out = translateString(src);
  check(`静态词条 "${src.slice(0, 48)}"`, out, exp);
  check(`静态词条幂等 "${src.slice(0, 48)}"`, translateString(out), exp);
}

const dynamicCases = [
  ['3 banked resets', '3 次备用重置'],
  ['Use banked reset (2 left)', '使用备用重置（剩余 2 次）'],
  ['Redeemed Gemini quota reset! Gemini limits are back to 100%.', '已兑换 Gemini 配额重置！Gemini 限额已恢复至 100%。'],
  ['· Expires Dec 31 (5d left)', '· Dec 31 过期（剩余 5 天）'],
  [', expires Dec 31', '，Dec 31 过期'],
  ['Import cookies from Chrome (Default)', '从 Chrome 导入 Cookie（Default）'],
  ['Could not import cookies for github.com.', '无法导入 github.com 的 Cookie。'],
  ["Couldn't import cookies for github.com. Try again.", '无法导入 github.com 的 Cookie，请重试。'],
  ['Imported 3 cookies for github.com from Chrome John.Doe.', '已从 Chrome John.Doe 为 github.com 导入 3 个 Cookie。'],
  ['Imported 12 cookies from Chrome Default and reloaded github.com.', '已从 Chrome Default 导入 12 个 Cookie 并重新加载 github.com。'],
  ['Imported 5 cookies for github.com from Chrome. No cookies found for x.com in Chrome.', '已从 Chrome 为 github.com 导入 5 个 Cookie。在 Chrome 中未找到 x.com 的 Cookie。'],
  ["Imported 4 cookies for 2 sites; couldn't import example.com.", '已为 2 个站点导入 4 个 Cookie；无法导入 example.com。'],
  ['No cookies found for github.com in Chrome.', '在 Chrome 中未找到 github.com 的 Cookie。'],
  ["Couldn't import cookies for 2 sites. Try again.", '无法导入 2 个站点的 Cookie，请重试。'],
  ['No sites match “foo$&bar”.', '没有匹配“foo$&bar”的站点。'],
  ['Saved Gemini API key ending in 9aBc', '已保存尾号为 9aBc 的 Gemini API 密钥'],
  ['Changes take effect after restarting Antigravity 2.0.', '重启 Antigravity 2.0 后更改生效。'],
  ['Always allow Notion (still asks before deleting or sending)', '始终允许 Notion（删除或发送前仍会询问）'],
  ['Never allow Terminal', '永不允许 Terminal'],
  ['Allow stays disabled until the host verifies this app. You can wait, retry, or deny.', '在主机完成此应用身份校验前，“允许”将保持禁用。您可以等待、重试或拒绝。'],
  ['Couldn’t verify this app with my.mac.local. Allow stays disabled — retry or deny.', '无法通过 my.mac.local 校验此应用。“允许”保持禁用——请重试或拒绝。'],
  ['· verified by macOS', '· 已由 macOS 验证'],
  ['Click again in Antigravity.', '请在 Antigravity 中再次点击。'],
  ['Click again in the app.', '请在应用内再次点击。'],
  ['Stopped 2 agents · Always-allowed apps unchanged', '已停止 2 个智能体 · 始终允许的应用设置不变'],
  ['Researcher waits while you use its tab; other agents keep working. Select Done to hand the tab back.', '您使用该标签页期间 Researcher 将暂停等待，其他智能体继续工作。选择“完成”即可交回标签页。'],
  ['Researcher has stopped; other agents keep working. The tab is yours until you select Done.', 'Researcher 已停止，其他智能体继续工作。选择“完成”前该标签页由您控制。'],
  ['3 agents are busy', '3 个智能体正忙'],
  ['Context window 72% full', '上下文窗口已使用 72%'],
  ['Context window about 85% full, compacted since the last response', '上下文窗口已使用约 85%（自上次回复后已压缩）'],
  ['64% of the context window used', '已使用 64% 上下文窗口'],
  ['Trust folders in my-$&-repo?', '信任 my-$&-repo 中的文件夹？'],
  ['Trusted through ~/code, ~/work', '已通过 ~/code, ~/work 继承信任'],
  ['Upload all local (4)', '上传全部本地项（4）'],
  ['3 skills uploaded to Remote', '已将 3 项技能上传至远程'],
  ['my-skill uploaded to Remote', '已将 my-skill 上传至远程'],
  ['Folder "demo-$1" must contain a SKILL.md file at its root.', '文件夹“demo-$1”根目录必须包含 SKILL.md 文件。'],
  ['File "big.bin" exceeds the 256 KiB per-file limit.', '文件“big.bin”超过单文件 256 KiB 上限。'],
  ['Delete All Personal Agents Data?', '删除全部个人智能体数据？'],
  ['Delete all Remote Agents data', '删除所有远程智能体数据'],
  ['Managed by your organization', '由您的组织统一管理'],
  ['Clone from remote', '从远端克隆'],
  ['Clone from this computer', '从本机克隆'],
  ['Last used 12/4/2026', '上次使用：12/4/2026'],
  ['Enter your server URL to connect an account.', '请输入您的服务器 URL 以连接账户。'],
  ['Your connection expired. Enter your server hostname to reconnect.', '您的连接已过期，请输入您的服务器主机名以重新连接。'],
  ['Screenshot of the target in the app', '目标界面在应用中的截图'],
  ['No server is listening on port 3000 inside the remote workspace. Start it, or ask the agent to, then retry.', '远程工作区内的端口 3000 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。'],
  ['No server is listening on port 8080 inside the cloud workspace. Start it, or ask the agent to, then retry.', '云端工作区内的端口 8080 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。'],
  ['The remote workspace is not running', '远程工作区未运行'],
  ['Show 5 more (12 remaining)', '显示其余 5 项（剩余 12 项）'],
  ['Live tab of Researcher', 'Researcher 的实时标签页'],
  ['Answered: “Yes”', '已回答：“Yes”'],
  ['Waiting for approval to delete: /tmp/foo', '正在等待批准删除：/tmp/foo'],
  ['Waiting for approval to run (unsandboxed): rm -rf', '正在等待批准运行（非沙盒）：rm -rf'],
  ['Waiting for approval to download from: https://example.com', '正在等待批准下载来源：https://example.com'],
  ['Waiting for approval to grant administrator access for: /etc/hosts', '正在等待批准授予管理员权限：/etc/hosts'],
  ['Organization: Acme Corp', '组织：Acme Corp'],
  ['12 users', '12 名用户'],
  ["Couldn't delete cookies for github.com. Try again.", '无法删除 github.com 的 Cookie，请重试。'],
  ['No settings match “cookie”', '未找到与“cookie”匹配的设置。'],
  ['Gemini daily limits', 'Gemini 每日限额'],
  ['Gemini 5h + 7d · Expires Dec 31 (5d left)', 'Gemini 5 小时 + 7 天 · Dec 31 过期（剩余 5 天）'],
  ['Could not load the app view: renderer crashed', '无法加载应用视图：renderer crashed'],
  ['my-skill uploaded', '已上传 my-skill'],
];

for (const [src, exp] of dynamicCases) {
  const out = translateString(src);
  check(`动态规则 "${src.slice(0, 52)}"`, out, exp);
  check(`动态规则幂等 "${src.slice(0, 52)}"`, translateString(out), exp);
}

// 负向防误伤守卫（绝不误翻技术词、分支名、权限码、非白名单动作）
const negativeCases = [
  'Waiting for approval to merge: PR #123',
  'Delete all temp data',
  'Managed by Terraform',
  'Last used index',
  'Clone from origin/main',
  'Permission for 0755',
  'file uploaded',
];
for (const src of negativeCases) {
  check(`负向防误伤 "${src}"`, translateString(src), src);
}

// -----------------------------------------------------------------------------
// 4. React 多 TextNode、嵌套 <span><a>、aria-label 专属规则与 ReDoS 防护
// -----------------------------------------------------------------------------
console.log('\n--- 4. React 多 TextNode、嵌套锚点、aria-label 与 ReDoS 防护校验 ---');

const importSpan = mockEl('span', [mockText('Import cookies from Chrome ('), mockText('github.com'), mockText(')')]);
translateNode(importSpan);
check('3-TextNode Import cookies from Chrome (github.com)', importSpan.textContent, '从 Chrome 导入 Cookie（github.com）');
translateNode(importSpan);
check('3-TextNode Import cookies from Chrome 幂等', importSpan.textContent, '从 Chrome 导入 Cookie（github.com）');

const bankedModal = mockEl('div', [
  mockText('This will restore your '),
  mockEl('span', [mockText('Gemini limits')]),
  mockText(' back to 100% using your soonest-expiring banked reset ('),
  mockEl('span', [mockText('Gemini quota reset')]),
  mockText(', expires Dec 31). You will have '),
  mockEl('span', [mockText('2 banked resets')]),
  mockText(' remaining afterwards.'),
]);
translateNode(bankedModal);
check(
  'Banked Reset 确认弹窗多节点合句',
  bankedModal.textContent,
  '这会将您的 Gemini 限额恢复至 100%（使用最早过期的备用重置：Gemini 配额重置，Dec 31 过期）。使用后还将剩余 2 次备用重置。'
);

const offerStrong = mockEl('span', [mockText('You have '), mockEl('strong', [mockText('Gemini quota reset')]), mockText(' — use it now to restore 100%.')]);
translateNode(offerStrong);
check('Banked Reset 横幅（<strong> 插值）', offerStrong.textContent, '您拥有 Gemini 配额重置——立即使用以恢复至 100%。');

const offer4Text = mockEl('span', [mockText('You have '), mockText('a banked reset'), mockText(' '), mockText('— use it now to restore 100%.')]);
translateNode(offer4Text);
check('Banked Reset 横幅（4-TextNode）', offer4Text.textContent, '您拥有 1 次备用重置——立即使用以恢复至 100%。');

const sensNamed = mockEl('div', [mockText('A sensitive action is waiting.'), mockText(' '), mockText('Open '), mockText('Antigravity'), mockText(' to approve or take over.')]);
translateNode(sensNamed);
check('5-TextNode 敏感操作确认（具名应用）', sensNamed.textContent, '有一项敏感操作正在等待确认。请打开 Antigravity 以批准或接管。');

const sensGeneric = mockEl('div', [mockText('A sensitive action is waiting.'), mockText(' '), mockText('Open '), mockText('the app'), mockText(' to approve or take over.')]);
translateNode(sensGeneric);
check('5-TextNode 敏感操作确认（the app）', sensGeneric.textContent, '有一项敏感操作正在等待确认。请打开应用以批准或接管。');

const delModal = mockEl('p', [
  mockText('This permanently deletes all of your '),
  mockText('Remote Agents'),
  mockText(' conversations, projects, scheduled tasks, connected plugins and settings, and stops any running '),
  mockText('remote agents'),
  mockText(". It can't be undone. Data in the desktop app and your Google account are not affected, and you can keep using "),
  mockText('Remote Agents'),
  mockText(' afterwards.'),
]);
translateNode(delModal);
check(
  '7-TextNode Delete All Remote Agents Data? 弹窗正文',
  delModal.textContent,
  '此操作将永久删除您的所有远程智能体对话、项目、定时任务、已连接插件和设置，并停止所有正在运行的远程智能体。此操作无法撤销。桌面应用和您的 Google 账户中的数据不受影响，之后您仍可继续使用远程智能体。'
);

const apiSub = mockEl('div', [
  mockText('Add '),
  mockEl('span', [mockEl('a', [mockText('your Google AI Studio key')])]),
  mockText(' to use Gemini models at API pricing for chats on this computer.'),
]);
translateNode(apiSub);
check(
  '嵌套 <span><a> API Keys 副标题合句',
  apiSub.textContent,
  '添加您的 Google AI Studio 密钥，即可在本机对话中按 API 价格使用 Gemini 模型。'
);

const chromeReq = mockEl('div', [
  mockText('Allow, ask, or block websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent requires '),
  mockEl('span', [mockEl('a', [mockText('Google Chrome')])]),
  mockText('.'),
]);
translateNode(chromeReq);
check(
  '嵌套 <span><a> 浏览器子智能体 Chrome 提示合句',
  chromeReq.textContent,
  '允许、询问或阻止智能体在浏览器中访问或直接读取的网站（与“常规 → 权限”共享同一列表）。浏览器子智能体需要启用 Google Chrome。'
);

const skillRepl = mockEl('div', [
  mockText('A personal skill named '),
  mockEl('strong', [mockText('Settings')]),
  mockText(' already exists. Replace it with the selected folder?'),
]);
translateNode(skillRepl);
check(
  '<strong> 技能名防误翻（Settings 原样保留）',
  skillRepl.textContent,
  '已存在名为 Settings 的个人技能。是否用所选文件夹将其替换？'
);

const ctxPct = mockEl('span', [mockText('72'), mockText('% used')]);
translateNode(ctxPct);
check('2-TextNode 上下文窗口百分比', ctxPct.textContent, '72% 已使用');

const ctxTok = mockEl('span', [mockText('128K'), mockText(' of'), mockText(' '), mockText('200K'), mockText(' tokens')]);
translateNode(ctxTok);
check('5-TextNode 上下文窗口 Token 计数', ctxTok.textContent, '128K / 200K Token');

const ctxFreePanel = mockEl('div', [mockEl('dt', [mockText('Free')])], { 'data-testid': 'context-usage-panel' });
translateNode(ctxFreePanel);
check('上下文窗口面板内 Free 精准译为“剩余”', ctxFreePanel.textContent, '剩余');
translateNode(ctxFreePanel);
check('上下文窗口面板内 Free 幂等', ctxFreePanel.textContent, '剩余');

const billingFreeBadge = mockEl('span', [mockText('Free')]);
translateNode(billingFreeBadge);
check('非上下文窗口面板 Free 保持“免费”不受影响', billingFreeBadge.textContent, '免费');

const sharedFooter = mockEl('p', [
  mockText('Opened from '),
  mockEl('span', [mockText('Settings → General → Permissions')]),
  mockText(' '),
  mockText('— edits here update the single shared list.'),
]);
translateNode(sharedFooter);
check(
  '站点访问权限共享列表页脚合句',
  sharedFooter.textContent,
  '来自设置 → 常规 → 权限——此处的修改将同步更新唯一的共享列表。'
);

const btnPerm = mockEl('button', [], { 'aria-label': 'Permission for Slack' });
translateNode(btnPerm);
check('aria-label 专属规则 Permission for Slack', btnPerm.getAttribute('aria-label'), 'Slack 的权限');

const btnImport = mockEl('button', [], { 'aria-label': 'Import cookies for github.com' });
translateNode(btnImport);
check('aria-label 专属规则 Import cookies for github.com', btnImport.getAttribute('aria-label'), '导入 github.com 的 Cookie');

const btnTrust = mockEl('button', [], { 'aria-label': 'Trust /Users/dev/project' });
translateNode(btnTrust);
check('aria-label 专属规则 Trust <path>', btnTrust.getAttribute('aria-label'), '信任 /Users/dev/project');

const btnUpload = mockEl('button', [], { 'aria-label': 'Upload my-skill to Remote' });
translateNode(btnUpload);
check('aria-label 专属规则 Upload <name> to Remote', btnUpload.getAttribute('aria-label'), '将 my-skill 上传至远程');

const btnMoreActions = mockEl('button', [], { 'aria-label': 'More actions for my-skill' });
translateNode(btnMoreActions);
check('aria-label 专属规则 More actions for <name>', btnMoreActions.getAttribute('aria-label'), 'my-skill 的更多操作');

const btnFilterSkills = mockEl('button', [], { 'aria-label': 'Filter skills and rules: Personal' });
translateNode(btnFilterSkills);
check('aria-label 专属规则 Filter skills and rules: <cat>', btnFilterSkills.getAttribute('aria-label'), '筛选技能与规则：个人');

const chromeBlocked = mockEl('p', [
  mockText('Chrome blocked cookie access while running. Open '),
  mockEl('code', [mockText('chrome://inspect/#remote-debugging')]),
  mockText(' in Chrome, turn on remote debugging, then try again.'),
]);
translateNode(chromeBlocked);
check(
  '内联 <code> Chrome 远程调试提示合句（保护 URL 不变）',
  chromeBlocked.textContent,
  'Chrome 运行时阻止了 Cookie 访问。请在 Chrome 中打开 chrome://inspect/#remote-debugging，开启远程调试后再试。'
);

const receiptRow = mockEl('span', [mockText('Text to send'), mockText(':')]);
translateNode(receiptRow);
check('2-TextNode 敏感操作回执键值行 Text to send:', receiptRow.textContent, '发送文本：');
translateNode(receiptRow);
check('2-TextNode 敏感操作回执键值行幂等', receiptRow.textContent, '发送文本：');

const availCount = mockEl('span', [mockText('3'), mockText(' available')]);
translateNode(availCount);
check('2-TextNode 备用重置可用计数 3 available', availCount.textContent, '3 次可用');

const appViewErr = mockEl('div', [mockText('Could not load the app view: '), mockText('OOM')]);
translateNode(appViewErr);
check('2-TextNode MCP App 视图报错合句', appViewErr.textContent, '无法加载应用视图：OOM');

const delCookie3 = mockEl('div', [mockText("Couldn't delete cookies for "), mockText('github.com'), mockText('. Try again.')]);
translateNode(delCookie3);
check('3-TextNode Couldn\'t delete cookies for github.com', delCookie3.textContent, '无法删除 github.com 的 Cookie，请重试。');

const noSites3 = mockEl('div', [mockText('No sites match “'), mockText('abc'), mockText('”.')]);
translateNode(noSites3);
check('3-TextNode No sites match “abc”.', noSites3.textContent, '没有匹配“abc”的站点。');

const inControl4 = mockEl('div', [
  mockText("You're in control — the agent has stopped. Finish in"),
  mockText(' '),
  mockText('Slack'),
  mockText(', then message the agent if you want it to continue.'),
]);
translateNode(inControl4);
check(
  '4-TextNode You\'re in control — Finish in Slack',
  inControl4.textContent,
  '由您接管中——智能体已停止。请在 Slack 中完成操作，如需智能体继续执行请再发消息。'
);

const couldNotLoad4 = mockEl('div', [mockText('Could not load '), mockText('my-app'), mockText(': '), mockText('timeout')]);
translateNode(couldNotLoad4);
check('4-TextNode Could not load my-app: timeout', couldNotLoad4.textContent, '无法加载 my-app：timeout');

const t0 = performance.now();
translateString('·' + ' '.repeat(1200) + 'Expires ' + 'a'.repeat(1200));
const dt = performance.now() - t0;
check(`L1903 · Expires 线性正则防 ReDoS (${dt.toFixed(2)}ms < 50ms)`, dt < 50, true);

// -----------------------------------------------------------------------------
// 5. 实装产物 preload.js 与 wizardPreload.js 同步校验
// -----------------------------------------------------------------------------
console.log('\n--- 5. 实装产物 preload.js 与 wizardPreload.js 同步校验 ---');
const preloadJs = fs.readFileSync(path.join(distDir, 'preload.js'), 'utf8');
const wizardPreloadJs = fs.readFileSync(path.join(distDir, 'ideInstall', 'wizardPreload.js'), 'utf8');
check(
  'extracted preload.js 与 wizardPreload.js 已实装 v2.38.0 词条与动态规则',
  preloadJs.includes('备用配额重置') &&
    preloadJs.includes('从 Chrome 导入') &&
    preloadJs.includes('此项目正处于受限模式') &&
    preloadJs.includes('由您接管中') &&
    wizardPreloadJs.includes('备用配额重置') &&
    wizardPreloadJs.includes('从 Chrome 导入'),
  true
);

console.log(`\n=== Ticket-70 结果: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  process.exit(1);
}
