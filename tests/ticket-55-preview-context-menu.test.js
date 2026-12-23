'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

const repoRoot = path.resolve(__dirname, '..');
const ipcPath = path.join(repoRoot, 'extracted', 'dist', 'ipcHandlers.js');
const menuPath = path.join(repoRoot, 'extracted', 'dist', 'menu.js');

const ipcSource = fs.readFileSync(ipcPath, 'utf-8');
const menuSource = fs.readFileSync(menuPath, 'utf-8');

const ctxStart = ipcSource.indexOf('const contextMenuTranslationMap = {');
assert.notEqual(ctxStart, -1, 'extracted/dist/ipcHandlers.js 必须已注入 contextMenuTranslationMap');
const ctxBlock = ipcSource.slice(ctxStart);
const ctxSandbox = {};
vm.runInNewContext(ctxBlock, ctxSandbox);
assert.equal(typeof ctxSandbox.translateContextLabel, 'function', 'ipcHandlers.js 必须导出 translateContextLabel');

const menuStart = menuSource.indexOf('const menuTranslationMap = {');
assert.notEqual(menuStart, -1, 'extracted/dist/menu.js 必须已注入 menuTranslationMap');
const menuBlock = menuSource.slice(menuStart);
const menuSandbox = {};
vm.runInNewContext(menuBlock, menuSandbox);
assert.equal(typeof menuSandbox.translateMenu, 'function', 'menu.js 必须导出 translateMenu');

const expectedPairs = [
  // 右侧文件/图片预览栏原生右键菜单（完整 6 项 + 内容复制）
  ['Copy', '复制'],
  ['Copy Image', '复制图片'],
  ['Save Image', '保存图片'],
  ['Copy File Path', '复制文件路径'],
  ['Copy File Name', '复制文件名'],
  ['Add to Chat', '添加到对话'],
  ['Copy Content', '复制内容'],
  // 插件侧栏、智能体气泡、分组排序与发送按钮原生右键菜单
  ['Hide', '隐藏'],
  ['Reply', '回复'],
  ['Manual Order', '手动排序'],
  ['Send Message', '发送消息'],
  ['Queue Message', '排队发送消息'],
  ['Send Immediately', '立即发送'],
];

for (const [en, zh] of expectedPairs) {
  assert.equal(
    ctxSandbox.translateContextLabel(en),
    zh,
    `ipcHandlers translateContextLabel("${en}") 应译为 "${zh}"`
  );
  const menuItem = { label: en };
  menuSandbox.translateMenu(menuItem);
  assert.equal(
    menuItem.label,
    zh,
    `menu translateMenu("${en}") 应译为 "${zh}"`
  );
}

// WSL 子菜单中的发行版名称来自用户，即使与菜单命令同名也应保留。
const distros = [{ label: 'Agents' }, { label: 'Edit' }, { label: 'Ubuntu' }];
const wsl = { label: 'Connect to WSL', submenu: { items: distros } };
const reopen = { label: 'Reopen Locally' };
const fileMenu = { label: 'File', submenu: [wsl, reopen] };
menuSandbox.translateMenu(fileMenu);
menuSandbox.translateMenu(fileMenu);
assert.equal(wsl.label, '连接到 WSL');
assert.equal(reopen.label, '本地重新打开');
assert.deepEqual(distros.map(item => item.label), ['Agents', 'Edit', 'Ubuntu']);

// 确认带前后空格的右键菜单 label 也能正确命中
assert.equal(ctxSandbox.translateContextLabel('  Copy File Path  '), '复制文件路径');
assert.equal(ctxSandbox.translateContextLabel('  Copy File Name  '), '复制文件名');

// 确认未知自定义文本（如用户自定义分组名）保持原样不被误翻
assert.equal(ctxSandbox.translateContextLabel('MyCustomWorkspace'), 'MyCustomWorkspace');

// 用内存中的 dist 运行真实替换入口，仓库里的 extracted 可以是上一版成品。
const { applyTranslations } = require('../localize');
const { mock } = require('node:test');
const originalLabel = "label: item.label ?? '',";
const legacyLabel = "label: (typeof translateContextLabel === 'function' ? translateContextLabel(item.label) : item.label) ?? '',";
const currentLabel = "label: translateContextItem(item) ?? '',";
const rawIpc = ipcSource.slice(0, ctxStart).trimEnd()
  .replaceAll(legacyLabel, originalLabel).replaceAll(currentLabel, originalLabel);
const legacyIpc = rawIpc.replaceAll(originalLabel, legacyLabel) + '\n\n' + ctxBlock;
const mixedIpc = legacyIpc.replace(legacyLabel, originalLabel);

function patchIpc(input) {
  return patchDistFile('ipcHandlers.js', input);
}

function patchDistFile(fileName, input) {
  const dist = path.join(repoRoot, 'fixture', 'dist');
  const target = path.join(dist, fileName);
  const files = new Map([
    [target, input],
    [path.join(dist, 'preload.js'), ''],
    [path.join(dist, 'ideInstall', 'wizardPreload.js'), ''],
    [path.join(dist, 'menu.js'), menuSource],
  ]);
  const mocks = [
    mock.method(fs, 'existsSync', file => files.has(file)),
    mock.method(fs, 'readFileSync', file => files.get(file)),
    mock.method(fs, 'writeFileSync', (file, text) => {
      assert.ok(files.has(file), file);
      files.set(file, text);
    }),
    mock.method(console, 'log', () => {}),
  ];
  try {
    applyTranslations(path.dirname(dist));
    return files.get(target);
  } finally {
    for (const fn of mocks) fn.mock.restore();
  }
}

const patchedIpc = patchIpc(rawIpc);
assert.equal(patchIpc(legacyIpc.replace(/\r?\n/g, '\r\n')), patchedIpc, '旧标签调用应升级到与首次注入相同的结果');
assert.equal(patchIpc(mixedIpc), patchedIpc, '子菜单和叶项的新旧调用可混合升级');
assert.equal(patchIpc(patchedIpc), patchedIpc, '重复注入必须逐字节一致');
const builder = patchedIpc.match(/^function buildContextMenuTemplate\([\s\S]*?^}/m);
assert.ok(builder, '缺少原生菜单构建函数');
const buildMenu = vm.runInNewContext(
  patchedIpc.slice(patchedIpc.indexOf('const contextMenuTranslationMap = {')) + '\n' +
  builder[0] + '\nbuildContextMenuTemplate;'
);
// 原生菜单按操作 ID 匹配，其他命令和同名用户内容保持原样。
const scopedCommands = [
  ['feedback-good', 'Good Response', '好评回复'],
  ['feedback-bad', 'Bad Response', '差评回复'],
  ['holiday-hat-hide-menu-item', 'Hide holiday hat', '隐藏节日帽'],
  ['open-in-new-tab', 'New Tab', '新标签页'],
  ['open-in-new-tab', 'New Tab (Default)', '新标签页（默认）'],
];
const commands = [
  ...scopedCommands,
  ...scopedCommands.map(([, label]) => ['other', label, label]),
  ...scopedCommands.map(([id, , zh]) => [id, zh, zh]),
  ['feedback-good', 'Bad Response', 'Bad Response'],
  ['feedback-bad', 'Good Response', 'Good Response'],
  ['copy-0', 'Conversation Link', '对话链接'],
  ['hide', 'Hide from Sidebar', '从侧边栏隐藏'],
  ['pin', 'Pin Project', '置顶项目'],
  ['pin', 'Pin Workspace', '置顶工作区'],
  ['copy', 'Copy Workspace Name', '复制工作区名称'],
  ['settings', 'Workspace Settings', '工作区设置'],
  ['delete', 'Delete Workspace', '删除工作区'],
  ['reveal', 'Show in File Explorer', '在文件资源管理器中显示'],
  ['reveal', 'Show in File Manager', '在文件管理器中显示'],
  ['archive', 'Archive project', '归档项目'],
  ['archive', 'Archive Workspace', '归档工作区'],
  ['fork-0', 'Fork in Current Workspace', '在当前工作区中派生'],
  ['fork-1', 'Fork in Shared Workspace', '在共享工作区中派生'],
  ['fork-2', 'Fork in New Workspace', '在新工作区中派生'],
  ['group-new', 'New Group', '新建分组'],
  ['group-remove', 'Remove from Group', '从分组中移除'],
  ['project-new', 'New Project...', '新建项目...'],
  ['project-remove', 'Remove from Project', '从项目中移除'],
  ['project-new', 'New Workspace...', '新建工作区...'],
  ['project-remove', 'Remove from Workspace', '从工作区中移除'],
  ['other', 'External Browser (Default)', '外部浏览器（默认）'],
  ['other', 'Pin Project', 'Pin Project'],
  ['other', 'Split', '拆分'],
  ['other', 'Replace with New', '替换为新建'],
  ['copy', '复制', '复制'],
  ['pin', 'constructor', 'constructor'],
];
for (const [id, label, expected] of commands) {
  let selected;
  const [row] = buildMenu([{ id, label }], value => { selected = value; });
  assert.equal(row.label, expected, id + ' / ' + label);
  assert.equal(row.id, id);
  row.click();
  assert.equal(selected, id);
}

const clicks = [];
const [split] = buildMenu([{ id: 'split', type: 'submenu', label: 'Split', submenu: [
  { id: 'split-2', label: 'Replace with New', accelerator: 'Ctrl+N' },
] }], id => clicks.push(id));
split.submenu[0].click();
assert.deepEqual(clicks, ['split-2']);
assert.equal(split.label, '分屏');
assert.equal(split.submenu[0].label, '替换为新对话');
assert.equal(split.submenu[0].accelerator, 'Ctrl+N');

for (const [prefix, title, translated] of [
  ['group', 'Move to Group', '移动到分组'],
  ['project', 'Move to Project', '移动到项目'],
]) {
  for (const label of [
    'Copy', '  Settings  ', 'New Group', 'Open in Test (Default)', 'Agents (Not running)',
    ...scopedCommands.map(([, text]) => text),
  ]) {
    const id = prefix + '-42';
    const [parent] = buildMenu([{ id: 'move-to-' + prefix, label: title, submenu: [
      { id, type: 'checkbox', label, checked: true, disabled: true },
      { type: 'separator' },
      { id: 'telemetry', type: 'checkbox', label: 'Telemetry' },
    ] }], () => {});
    const [name, separator, telemetry] = parent.submenu;
    assert.equal(parent.label, translated);
    assert.equal(name.type, 'checkbox');
    assert.equal(name.label, label);
    assert.equal(name.id, id);
    assert.equal(name.checked, true);
    assert.equal(name.enabled, false);
    assert.equal(separator.type, 'separator');
    assert.equal(telemetry.label, '遥测');
  }
}

// 2.42 和 2.43 使用相同的读取剪贴板回调。只在内存中还原英文选项，执行原回调。
async function checkClipboardPrompt() {
  const source = fs.readFileSync(path.join(repoRoot, 'extracted', 'dist', 'webviewBrowser.js'), 'utf8')
    .replace(/\r\n/g, '\n');
  const handler = source.match(/^        promptClipboardRead: async \(wc, origin\) => \{[\s\S]*?^        },/m);
  assert.ok(handler, '缺少原生剪贴板权限回调');
  const english = `            const promptOptions = {
                type: 'question',
                buttons: ['Allow', 'Block'],
                defaultId: 1,
                cancelId: 1,
                noLink: true,
                title: 'Clipboard access',
                message: \`\${origin} wants to read your clipboard.\`,
                detail: 'Only allow clipboard access if you expect this site to paste text or data.',
            };`;
  const raw = handler[0].replace(/^            const promptOptions = \{[\s\S]*?^            };/m, english);
  const patch = text => patchDistFile('webviewBrowser.js', text);
  const localized = patch(raw);
  assert.notEqual(localized, raw, '英文剪贴板提示应被替换');
  assert.equal(patch(handler[0]), localized, '原版与已汉化的回调应收敛为同一结果');
  assert.equal(patch(localized), localized, '重复注入不能改动回调');
  assert.equal(patch(raw.replaceAll('\n', '\r\n')), localized.replaceAll('\n', '\r\n'));
  const unrelated = raw.replace('Clipboard access', 'Camera access');
  assert.equal(patch(unrelated), unrelated, '其他权限框共用的 Allow / Block 不应被替换');

  const parent = { isDestroyed: () => false };
  const pending = new WeakSet();
  const env = {};
  const origin = 'https://copy.example:8443';
  let choice;
  let calls = 0;
  async function showMessageBox(win, options) {
    calls++;
    assert.equal(win, parent);
    assert.equal(options.type, 'question');
    assert.equal(options.title, '剪贴板访问权限');
    assert.equal(options.message, `${origin} 请求读取您的剪贴板。`);
    assert.equal(options.detail, '仅当您确实打算在此网站粘贴文本或数据时，才允许其读取剪贴板。');
    assert.deepEqual(Array.from(options.buttons), ['允许', '阻止']);
    assert.equal(options.defaultId, 1);
    assert.equal(options.cancelId, 1);
    assert.equal(options.noLink, true);
    if (choice === 'default') return { response: options.defaultId };
    if (choice === 'cancel') return { response: options.cancelId };
    return { response: choice };
  }
  const prompt = vm.runInNewContext('({' + localized + '}).promptClipboardRead', {
    process: { env },
    utils_1: { resolveHubWindowFromWebContents: wc => wc },
    pendingClipboardPromptWindows: pending,
    electron_1: { dialog: { showMessageBox } },
  });
  const choices = ['default', 'cancel', 0, 1, -1, 2, undefined, '0'];
  for (choice of choices) {
    assert.equal(await prompt(parent, origin), choice === 0, '仅明确选择允许才能读取剪贴板');
    assert.equal(pending.has(parent), false);
  }
  assert.equal(calls, choices.length);
  assert.equal(await prompt(null, origin), false);
  assert.equal(await prompt({ isDestroyed: () => true }, origin), false);
  pending.add(parent);
  assert.equal(await prompt(parent, origin), false);
  pending.delete(parent);
  env.ELECTRON_OZONE_PLATFORM_HINT = 'headless';
  assert.equal(await prompt(parent, origin), false);
  assert.equal(calls, choices.length, '无有效窗口、请求重复或无头模式都不应弹框');
}

// 发送按钮带快捷键后缀的悬浮提示（Enter / Ctrl+Enter / ⏎ / ⌘⏎ / Alt+Enter / ⌥⏎）
const { translateString, translateNode } = loadTranslatorSandbox();
const sendTooltipCases = [
  ['Send Message Enter', '发送消息 Enter'],
  ['Send Message Ctrl+Enter', '发送消息 Ctrl+Enter'],
  ['Send Message ⏎', '发送消息 ⏎'],
  ['Send Message ⌘⏎', '发送消息 ⌘⏎'],
  ['Queue Message Enter', '排队发送消息 Enter'],
  ['Queue Message Ctrl+Enter', '排队发送消息 Ctrl+Enter'],
  ['Queue Message (Alt+Enter)', '排队发送消息 (Alt+Enter)'],
  ['Send Immediately (Alt+Enter)', '立即发送 (Alt+Enter)'],
  ['Send Immediately (⌥⏎)', '立即发送 (⌥⏎)'],
];
for (const [en, zh] of sendTooltipCases) {
  assert.equal(translateString(en), zh, `send tooltip: ${en}`);
  assert.equal(translateString(zh), zh, `send tooltip idempotent: ${en}`);
}

// 云工作区文件与资源弹窗副标题、横幅、项目设置副标题及底部 4 链接免责声明 DOM 组合句测试
const cloudModalStaticCases = [
  [
    "Here's how uploaded files, attachments, and connected resources work in your cloud environment",
    '以下介绍上传的文件、附件以及已连接的资源在你的云环境中的工作方式',
  ],
  [
    'Uploaded files and connected resources are mounted in your cloud environment.',
    '上传的文件和已连接的资源将挂载到你的云环境中。',
  ],
  ['Manage project resources and settings', '管理项目资源和设置'],
  ['Manage project resources and settings.', '管理项目资源和设置。'],
  ['Manage workspace resources and settings', '管理工作区资源和设置'],
];
for (const [en, zh] of cloudModalStaticCases) {
  assert.equal(translateString(en), zh, `cloud modal: ${en}`);
  assert.equal(translateString(zh), zh, `cloud modal idempotent: ${en}`);
}

function makeText(val) {
  return { nodeType: 3, nodeValue: val, parentElement: null };
}
function makeEl(tag, children = []) {
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    childNodes: children,
    firstChild: children[0] || null,
    parentElement: null,
    getAttribute: () => null,
    hasAttribute: () => false,
    get textContent() {
      return this.childNodes.map(c => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
    },
  };
  for (const c of children) c.parentElement = el;
  return el;
}

const aRights = makeEl('a', [makeText('necessary rights')]);
const aProhibited = makeEl('a', [makeText('Prohibited Use Policy')]);
const aTerms = makeEl('a', [makeText('Google Antigravity Terms of Service')]);
const aPrivacy = makeEl('a', [makeText('Google Privacy Policy')]);
const termsPara = makeEl('p', [
  makeText('Avoid uploading highly sensitive data and verify actions taken by your agent. Make sure you have the'),
  makeText(' '),
  aRights,
  makeText(' '),
  makeText("to any content or files that you upload, including content of minors. Don't generate content that infringes on others' rights, including content that deceives, harasses, or harms. When using Antigravity, you must comply with Google's"),
  makeText(' '),
  aProhibited,
  makeText('. Your use is subject to the'),
  makeText(' '),
  aTerms,
  makeText(' '),
  makeText('and'),
  makeText(' '),
  aPrivacy,
  makeText('.'),
]);

translateNode(termsPara);
const expectedTermsText =
  '请勿上传高度敏感的数据，并核实你的智能体所执行的操作。请确保你对你上传的任何内容或文件（包括涉及未成年人的内容）拥有必要权利。请勿生成侵犯他人权利的内容，包括具有欺骗性、骚扰性或危害性的内容。使用 Antigravity 时，你必须遵守 Google 的禁止使用政策。你的使用行为须遵守 Google Antigravity 服务条款和 Google 隐私权政策。';
assert.equal(termsPara.textContent, expectedTermsText, '底部 4 链接免责声明应完整流畅译出');
assert.equal(aRights.textContent, '必要权利', '超链接 1 文本应原位汉化且不破坏 <a> 节点');
assert.equal(aProhibited.textContent, '禁止使用政策', '超链接 2 文本应原位汉化且不破坏 <a> 节点');
assert.equal(aTerms.textContent, 'Google Antigravity 服务条款', '超链接 3 文本应原位汉化且不破坏 <a> 节点');
assert.equal(aPrivacy.textContent, 'Google 隐私权政策', '超链接 4 文本应原位汉化且不破坏 <a> 节点');
translateNode(termsPara);
assert.equal(termsPara.textContent, expectedTermsText, '底部 4 链接免责声明二次扫描必须幂等');

checkClipboardPrompt().then(() => {
  console.log('PASS: 右侧预览栏、原生右键菜单、剪贴板权限、发送按钮快捷键提示与云工作区免责声明回归测试全部通过');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
