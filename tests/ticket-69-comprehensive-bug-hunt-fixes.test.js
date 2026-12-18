'use strict';

/**
 * Ticket-69：全仓深度排雷（P0 / P1 / P2）综合回归守卫测试
 *
 * 覆盖模块：
 * 1. DOM 翻译引擎：ReDoS / O(N^3) 防护、contextIsolation 主世界 webFrame 桥接与拖拽补丁逻辑、
 *    tryCombinedSentenceTranslation 防静默丢字与锚点保护、isActionPill/isQuoteOrBtwBubble 保护边界、
 *    skipCache 防双向毒化与 O(1) 流式热路径、动态规则防截胡/幂等、递归上限、Cancel 嵌套按钮保护；
 * 2. 词典与 v2.37.0 高频 UI：配额重置横幅、表情回应中文化、短词去劫持、术语统一与高频可见文案；
 * 3. 安装器与安全边界：auto-restore 0 字节损坏备份刷新 + download-cache SHA-256 强校验、
 *    localize.js 悬空软链拦截 / 空 customPath 400 / require 不误退、原型链菜单防 Function、
 *    process-check BusyBox pgrep 兜底、release-manager 流超时中文化；
 * 4. 启动脚本、打包器与文档锚点：Node >= 18.18 校验、.bat 防 & 注入 / backup-* 发现 / H-02 联接父目录、
 *    default.zip 含 scripts/ 与 LF 规范、README 全部 Changelog 锚点有效。
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const assert = require('assert');
const { spawnSync } = require('child_process');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');
const { executeAutoRestore } = require('../auto-restore');
const { createReleaseManager } = require('../release-manager');
const { isAppRunningStrict } = require('../process-check');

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

function makeMinimalAsar(version, extraFiles = {}) {
  const filesMap = {};
  const payloads = [];
  let offset = 0;
  const allEntries = {
    'package.json': Buffer.from(JSON.stringify({ name: 'antigravity', version }), 'utf8'),
    ...extraFiles,
  };
  for (const [name, raw] of Object.entries(allEntries)) {
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), 'utf8');
    filesMap[name] = { size: buf.length, offset: String(offset) };
    payloads.push(buf);
    offset += buf.length;
  }
  const headerJson = Buffer.from(JSON.stringify({ files: filesMap }), 'utf8');
  const pad = (4 - (headerJson.length % 4)) % 4;
  const headerBuf = Buffer.concat([headerJson, Buffer.alloc(pad)]);
  const pickle = Buffer.alloc(16);
  pickle.writeUInt32LE(4, 0);
  pickle.writeUInt32LE(headerBuf.length + 8, 4);
  pickle.writeUInt32LE(headerBuf.length + 4, 8);
  pickle.writeUInt32LE(headerJson.length, 12);
  return Buffer.concat([pickle, headerBuf, ...payloads]);
}

function mockText(val) {
  return { nodeType: 3, nodeValue: val, parentElement: null };
}

function mockEl(tag, children = [], attrs = {}, classes = []) {
  const attrMap = { ...attrs };
  const classSet = new Set(classes);
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    childNodes: children,
    parentElement: null,
    style: {},
    classList: {
      contains: (c) => classSet.has(c),
      add: (c) => { classSet.add(c); el.className = Array.from(classSet).join(' '); },
      remove: (c) => { classSet.delete(c); el.className = Array.from(classSet).join(' '); },
    },
    className: Array.from(classSet).join(' '),
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(attrMap, k),
    getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null),
    setAttribute: (k, v) => { attrMap[k] = String(v); },
    removeAttribute: (k) => { delete attrMap[k]; },
    contains: (target) => {
      let cur = target;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    closest: (sel) => {
      const parts = sel.split(',').map(s => s.trim());
      let cur = el;
      while (cur && cur.nodeType === 1) {
        for (const p of parts) {
          const mTid = p.match(/^([a-z]*)?\[data-testid="([^"]+)"\]$/i);
          if (mTid) {
            const tagOk = !mTid[1] || cur.tagName === mTid[1].toUpperCase();
            if (tagOk && cur.getAttribute('data-testid') === mTid[2]) return cur;
          }
          const mAttr = p.match(/^([a-z]*)?\[([a-z0-9-]+)="([^"]+)"\]$/i);
          if (mAttr) {
            const tagOk = !mAttr[1] || cur.tagName === mAttr[1].toUpperCase();
            if (tagOk && cur.getAttribute(mAttr[2]) === mAttr[3]) return cur;
          }
        }
        cur = cur.parentElement;
      }
      return null;
    },
    get firstChild() { return this.childNodes[0] || null; },
    get childElementCount() { return this.childNodes.filter(c => c.nodeType === 1).length; },
    get textContent() { return this.childNodes.map(c => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join(''); },
  };
  for (const ch of children) ch.parentElement = el;
  return el;
}

(async () => {
  console.log('=== 开始 Ticket-69 全仓 P0/P1/P2 深度排雷综合回归测试 ===\n');

  const sandbox = loadTranslatorSandbox();
  const { translateString, shouldSkipNode, tryCombinedSentenceTranslation, translateNode } = sandbox;

  // -------------------------------------------------------------------------
  // 1. P0-1: ReDoS 与 O(N^3) 空白回溯性能守卫
  // -------------------------------------------------------------------------
  translateString('Web app: 1.0'); // warm up JIT
  const tRedos = performance.now();
  const redosOut = translateString('Web app: 2.37.0\n'.repeat(26) + 'Electron: 35.0');
  const redosMs = performance.now() - tRedos;
  check('多行版本正则 26 行失配无指数级 ReDoS (< 100ms)', redosMs < 100 && redosOut.endsWith('Electron: 35.0'), true);

  translateString('Permanently delete a including 1 active conversation!'); // warm up dynamic regexes
  const tPoly = performance.now();
  translateString('Permanently delete' + ' '.repeat(1200) + 'including 1 active conversation!');
  translateString('Your quota for' + ' '.repeat(1200) + 'has been reached!');
  translateString('Exported' + ' '.repeat(1200) + 'done');
  const polyMs = performance.now() - tPoly;
  check('空白回溯热点在 1200 空格失配下保持线性耗时 (< 100ms)', polyMs < 100, true);

  // -------------------------------------------------------------------------
  // 2. P0-2: contextIsolation webFrame 主世界桥接源码 + 拖拽补丁逻辑校验
  // -------------------------------------------------------------------------
  const domSrc = fs.readFileSync(path.join(ROOT, 'src', 'dom-translator.js'), 'utf8');
  check('dom-translator.js 包含 webFrame.executeJavaScript 主世界桥接', domSrc.includes('getElectronWebFrame') && domSrc.includes('installMainWorldLifecycleHooks') && domSrc.includes('installSidebarProjectDragFixInWorld'), true);
  check('v2.39.0+ 已退役旧版 getBoundingClientRect 坐标劫持以避免破坏原生 Pinned/变高侧栏拖拽', !domSrc.includes('Element.prototype.getBoundingClientRect ='), true);

  // -------------------------------------------------------------------------
  // 3. P0-3 & P1-4: 组合句防静默丢字、双锚点空格保留、锚点不被 translateNode 覆盖、React 局部更新
  // -------------------------------------------------------------------------
  {
    const pUpload = mockEl('p', [mockText('Upload failed for '), mockEl('code', [mockText('photo.png')])]);
    check('缺尾槽组合句 Upload failed for <code>photo.png</code> 拒绝静默丢字并返回 false', tryCombinedSentenceTranslation(pUpload), false);
    check('缺尾槽组合句文本完整保留不丢失', pUpload.textContent, 'Upload failed for photo.png');

    const pDiff = mockEl('p', [mockText('View Diff for '), mockEl('code', [mockText('src/app.js')])]);
    check('缺尾槽组合句 View Diff for <code>src/app.js</code> 不截断“的差异”', tryCombinedSentenceTranslation(pDiff), false);
    check('缺尾槽组合句 View Diff 原文完整保留', pDiff.textContent, 'View Diff for src/app.js');

    const pClaude = mockEl('p', [
      mockEl('strong', [mockText('Claude')]),
      mockText(' '),
      mockEl('strong', [mockText('Opus')]),
      mockText(' is not available on your plan.'),
    ]);
    // 组合句含双锚点与中间空格节点：即便有词典/规则命中也绝不能压扁为 ClaudeOpus
    tryCombinedSentenceTranslation(pClaude);
    check('双锚点中间空格槽不被无条件清空为 ClaudeOpus', !pClaude.textContent.includes('ClaudeOpus'), true);

    const pMove = mockEl('p', [
      mockText('Move this conversation to "'),
      mockEl('strong', [mockText('Settings')]),
      mockText('"?'),
    ]);
    translateNode(pMove);
    check('translateNode 不覆盖组合句中保留的英文锚点 Settings', pMove.textContent, '确定将此对话移动到“Settings”吗？');

    const pSite = mockEl('p', [mockText('已清除 '), mockText('Settings'), mockText(' 的站点数据。')]);
    check('Site data cleared for 已译前缀下更新 host 仍命中合句并保护 Settings', tryCombinedSentenceTranslation(pSite), true);
    translateNode(pSite);
    check('Site data cleared for 更新 host=Settings 不被误译为“设置”', pSite.textContent, '已清除 Settings 的站点数据。');

    const btnRestore = mockEl('button', [mockText('Restore '), mockText('3'), mockText(' 项')]);
    check('Restore N cleared 单侧回滚英文前缀时仍命中合句', tryCombinedSentenceTranslation(btnRestore), true);
    check('Restore N cleared 合并结果完整', btnRestore.textContent, '恢复已清除的 3 项');

    const divBuild = mockEl('div', [mockText('There are currently no Build with '), mockText('Google'), mockText(' plugins available.')]);
    check('Build with <vendor> 三段 React 节点精确合句', tryCombinedSentenceTranslation(divBuild), true);
    check('Build with Google 合句译文正确', divBuild.textContent, '当前暂无可用的使用 Google 构建插件。');
  }

  // -------------------------------------------------------------------------
  // 4. P1-1 & P1-2: isActionPill 保护对齐、skipCache 防双向毒化与 O(1) 热路径
  // -------------------------------------------------------------------------
  {
    const protectedPillCases = [
      ['role="code"', mockEl('div', [mockEl('span', [mockText('Run')])], { role: 'code' })],
      ['data-language', mockEl('div', [mockEl('span', [mockText('Done')])], { 'data-language': 'python' })],
      ['data-code', mockEl('div', [mockEl('span', [mockText('Deleted')])], { 'data-code': 'true' })],
      ['data-line', mockEl('div', [mockEl('span', [mockText('Waiting')])], { 'data-line': '42' })],
      ['.chat-input', mockEl('div', [mockEl('span', [mockText('Done')])], {}, ['chat-input'])],
      ['.input-area', mockEl('div', [mockEl('span', [mockText('Working')])], {}, ['input-area'])],
      ['.cursor-text', mockEl('div', [mockEl('span', [mockText('Thinking')])], {}, ['cursor-text'])],
      ['.katex-html', mockEl('div', [mockEl('span', [mockText('Run')])], {}, ['katex-html'])],
      ['self role=code Quote', mockEl('span', [mockText('Quote')], { role: 'code' })],
    ];
    for (const [label, root] of protectedPillCases) {
      const leaf = root.tagName === 'SPAN' ? root.firstChild : root.firstChild.firstChild;
      check(`isActionPill/Quote 保护不绕过 ${label}`, shouldSkipNode(leaf), true);
    }

    for (const marker of ['data-code', 'data-language', 'data-line', 'data-line-number']) {
      const button = mockEl('button', [mockText('Settings')], { title: 'Settings', 'aria-label': 'Start Voice mode' });
      const root = mockEl('div', [button], { [marker]: '', 'data-state': '' });
      translateNode(root);
      translateNode(button); // 属性更新时直接处理子节点，语音按钮也不能穿透代码区
      check(`空值 ${marker} 保护正文和按钮属性`,
        [button.textContent, button.getAttribute('title'), button.getAttribute('aria-label')],
        ['Settings', 'Settings', 'Start Voice mode']);
      root.removeAttribute(marker);
      translateNode(root);
      check(`移除 ${marker} 后普通 data-state 不阻止汉化`,
        [button.textContent, button.getAttribute('title'), button.getAttribute('aria-label')],
        ['设置', '设置', '开启语音模式']);
    }

    // user-message-actions 内部嵌套 role="textbox" 不得绕过
    const tbSpan = mockEl('span', [mockText('Settings')]);
    const tbDiv = mockEl('div', [tbSpan], { role: 'textbox' });
    mockEl('div', [tbDiv], { 'data-testid': 'user-message-actions' });
    check('user-message-actions 内部嵌套 role=textbox 严格跳过', shouldSkipNode(tbSpan.firstChild), true);

    // skipCache 双向防毒化：false -> 加 data-markdown-root -> 必须跳过
    const reusedFalse = mockEl('div', [mockText('Loading...')]);
    check('复用节点初始非受保护返回 false', shouldSkipNode(reusedFalse), false);
    reusedFalse.setAttribute('data-markdown-root', '');
    const mdChild = mockEl('span', [mockText('Settings')]);
    reusedFalse.childNodes.push(mdChild);
    mdChild.parentElement = reusedFalse;
    check('复用节点挂上 data-markdown-root 后立即返回 true（无 false 毒化）', shouldSkipNode(mdChild.firstChild), true);

    // skipCache 双向防毒化：true -> 移除 data-markdown-root -> 必须恢复翻译
    reusedFalse.removeAttribute('data-markdown-root');
    check('复用节点移除 data-markdown-root 后立即返回 false（无 true 毒化）', shouldSkipNode(mdChild.firstChild), false);

    // 流式热路径 O(1) 校验：预热后 500 次调用 0 次 closest() 爬树
    let closestCalls = 0;
    const mdRoot = mockEl('div', [], { 'data-markdown-root': '' });
    const streamP = mockEl('p', [mockText('hello')]);
    streamP.parentElement = mdRoot;
    mdRoot.childNodes.push(streamP);
    shouldSkipNode(streamP.firstChild); // warm cache
    const origClosest = streamP.closest;
    streamP.closest = function(...args) { closestCalls++; return origClosest.apply(this, args); };
    for (let i = 0; i < 500; i++) {
      assert.strictEqual(shouldSkipNode(streamP.firstChild), true);
    }
    check('Markdown 流式热路径 500 次调用 0 次 .closest() 爬树', closestCalls, 0);
  }

  // -------------------------------------------------------------------------
  // 5. P1-3 & P2: 动态规则防截胡、单次幂等、递归上限与嵌套 Cancel 按钮保护
  // -------------------------------------------------------------------------
  const rulePairs = [
    ['Your quota for Gemini 3.1 Pro resets at 3:00 PM.', 'Gemini 3.1 Pro 的配额将于 3:00 PM 重置。'],
    ['Your quota for Gemini 3.1 Pro resets on Dec 5.', 'Gemini 3.1 Pro 的配额将于 Dec 5 重置。'],
    ['Your quota for Gemini 3.1 Pro has been reached.', 'Gemini 3.1 Pro 的配额已用尽。'],
    ['React with thumbs up', '使用赞回应'],
    ['React with thumbs down', '使用踩回应'],
    ['React with eyes', '使用关注回应'],
    ['React with heart', '使用爱心回应'],
    ['Thinking (12s)…', '正在思考 (12s)…'],
    ['Thinking (High)', 'Thinking (High)'],
    ['Working · 12s', '正在处理 · 12s'],
    ['Thinking for 12s', '正在思考 12s'],
    ['You have used some of your monthly limit', '您已使用了部分每月限额。'],
    ['You have hit your weekly limit', '您已达到每周限额。'],
    ['Ran command: echo "Modified in src/app.js"', '已运行命令: echo "Modified in src/app.js"'],
    ['Error while running: echo "50% of the budget is used"', '运行出错：echo "50% of the budget is used"'],
    ['Added MCP server "github", but it failed to start: connection refused.', '已添加 MCP 服务器“github”，但启动失败：connection refused.'],
    ['Removed dev-box from Recent.', '已从最近记录中移除 dev-box。'],
    ['Max · typing', 'Max · 输入中'],
    ['XHigh · 200K', '极高 · 200K'],
    ['High · Agent: coder (Focus this tile)', '高 · 智能体：coder（聚焦此视图）'],
    ['Project: foo (experimental)', '项目：foo（实验性）'],
    ['Setting up WSL: Ubuntu (Not running)', '正在配置 WSL: Ubuntu（未运行）'],
    ['Reconnecting to dev-box...', '正在重新连接到 dev-box…'],
    ['Introducing Gemini 4 Hydrogen.', '全新推出 Gemini 4 Hydrogen'],
    // 短词去劫持与术语收口
    ['later.', 'later.'],
    ['Tab', 'Tab'],
    ['Export Artifact', '导出产物'],
    ['Purchase Credits', '购买 AI 点数'],
    ['Model Credits', '模型 AI 点数'],
    ['Refresh quota and credits data', '刷新配额与点数数据'],
    // v2.37.0 高频官方可见 UI 补全
    ['Gemini 2.5 Pro is no longer available. Runs use Gemini 3.1 Pro instead.', 'Gemini 2.5 Pro 已不可用，运行将改用 Gemini 3.1 Pro。'],
    ['You have 3 conversations in progress. Updating will interrupt them, and they will automatically resume once the update completes.', '您当前有 3 个对话正在进行中。更新将会暂时中断这些对话，并在更新完成后自动恢复。'],
    ['The github MCP server requires configuration parameters before it can be started.', 'MCP 服务器 github 需要先配置参数才能启动。'],
    ['2 MCP servers failed to start', '2 个 MCP 服务器启动失败'],
    ['Exceeded the rules token budget. Full rule content (1,250 tokens) was replaced with a lightweight file-path pointer in context.', '已超出规则 Token 预算。完整规则内容（1,250 tokens）在上下文中已替换为轻量级文件路径指针。'],
    ['Branch feat/test no longer exists', '分支 feat/test 已不存在'],
    ['Committed to main.', '已提交到 main。'],
    ['1 browser step', '1 个浏览器步骤'],
    ['3 browser steps', '3 个浏览器步骤'],
    ['Taking Screenshot', '正在截取屏幕'],
    ["Typing 'hello' in Browser", '正在浏览器中输入“hello”'],
    ['Downloads, 75% complete', '下载，已完成 75%'],
    ['Low contrast ratio (2.4:1). Text may be hard to read.', '对比度偏低（2.4:1），文字可能较难辨认。'],
  ];
  for (const [src, exp] of rulePairs) {
    const out1 = translateString(src);
    check(`规则单轮精确命中: "${src}"`, out1, exp);
    check(`规则严格幂等: "${exp}"`, translateString(out1), exp);
  }

  let noStackOverflow = false;
  try {
    const res = translateString('See more in '.repeat(6000) + 'Developer Tools');
    noStackOverflow = typeof res === 'string' && res.startsWith('在“');
  } catch (_) {
    noStackOverflow = false;
  }
  check('See more in 6000 层嵌套无栈溢出', noStackOverflow, true);

  // 嵌套按钮组内的 Cancel 保留英文
  {
    const cancelBtn = mockEl('button', [], { 'aria-label': 'Cancel' });
    const btnGroup = mockEl('div', [cancelBtn]);
    const inputEl = mockEl('input');
    const row = mockEl('div', [inputEl, btnGroup]);
    row.querySelector = (sel) => (sel === 'input' ? inputEl : null);
    btnGroup.querySelector = () => null;
    translateNode(cancelBtn);
    check('嵌套按钮组内紧邻 <input> 的 <button aria-label="Cancel"> 保留 Cancel', cancelBtn.getAttribute('aria-label'), 'Cancel');
  }

  // -------------------------------------------------------------------------
  // 6. P0-2 & P0-3: auto-restore 0 字节损坏备份自动修复 + download-cache SHA-256 校验
  // -------------------------------------------------------------------------
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ticket69-'));
  try {
    // 6a: 0 字节 app.asar.bak 必须被刷新为真实官方原版
    const appDir1 = path.join(tmpBase, 'app1');
    const resDir1 = path.join(appDir1, 'resources');
    const ws1 = path.join(tmpBase, 'ws1');
    fs.mkdirSync(resDir1, { recursive: true });
    fs.mkdirSync(ws1, { recursive: true });
    const officialBuf = makeMinimalAsar('2.37.0', { 'dist/preload.js': 'console.log("official");' });
    const localizedBuf = makeMinimalAsar('2.37.0', { 'dist/preload.js': '// Antigravity 2.0 Chinese Localization Engine\nconsole.log("cn");' });
    fs.writeFileSync(path.join(resDir1, 'app.asar'), officialBuf);
    fs.writeFileSync(path.join(resDir1, 'app.asar.bak'), Buffer.alloc(0)); // 0-byte corrupted backup
    fs.writeFileSync(path.join(ws1, 'app.asar.ready'), localizedBuf);

    const r1 = await executeAutoRestore({ appDir: appDir1, workspaceDir: ws1, isAppRunning: () => false });
    check('0 字节 app.asar.bak 场景自动恢复成功', r1.success && r1.code === 'RESTORED', true);
    check('0 字节 app.asar.bak 已被刷新为完整官方原版（不再是 0 字节）', fs.readFileSync(path.join(resDir1, 'app.asar.bak')).equals(officialBuf), true);

    // 6b: download-cache 同长度篡改包必须被 SHA-256 拦截
    const appDir2 = path.join(tmpBase, 'app2');
    const resDir2 = path.join(appDir2, 'resources');
    const ws2 = path.join(tmpBase, 'ws2');
    fs.mkdirSync(resDir2, { recursive: true });
    const validSha = crypto.createHash('sha256').update(localizedBuf).digest('hex');
    const cacheId = `release-v2.37.0-1-${validSha}`;
    const cacheDir = path.join(ws2, 'downloads', cacheId);
    fs.mkdirSync(cacheDir, { recursive: true });
    const tamperedBuf = Buffer.from(localizedBuf);
    tamperedBuf[tamperedBuf.length - 3] ^= 0x01; // flip 1 bit keeping same length & valid header
    fs.writeFileSync(path.join(cacheDir, 'app.asar.ready'), tamperedBuf);
    fs.writeFileSync(path.join(cacheDir, 'download.json'), JSON.stringify({
      format: 1, cacheId, releaseId: 1, tag: 'v2.37.0', filename: 'app.asar.ready',
      size: tamperedBuf.length, sha256: validSha, downloadedAt: '2026-12-02T00:00:00Z'
    }));
    fs.writeFileSync(path.join(resDir2, 'app.asar'), officialBuf);
    const rm2 = createReleaseManager({ workspaceDir: ws2 });
    const r2 = await executeAutoRestore({ appDir: appDir2, workspaceDir: ws2, releaseManager: rm2, isAppRunning: () => false });
    check('download-cache 同长度篡改包被 SHA-256 拦截', r2.success, false);
    check('被拦截后官方 app.asar 完好未覆写', fs.readFileSync(path.join(resDir2, 'app.asar')).equals(officialBuf), true);

    // -----------------------------------------------------------------------
    // 7. localize.js: require 携带未知参数不崩溃 + getAppDir 空自定义路径报 400 + 悬空软链拦截
    // -----------------------------------------------------------------------
    const callerScript = path.join(tmpBase, 'require-caller.js');
    fs.writeFileSync(callerScript, `require(${JSON.stringify(path.join(ROOT, 'localize.js'))}); console.log('SURVIVED_REQUIRE');\n`);
    const reqRun = spawnSync(process.execPath, [callerScript, '--test-name-pattern=foo'], { encoding: 'utf8' });
    check('外部脚本带 -- 参数 require("./localize.js") 不触发 process.exit(1)', reqRun.status === 0 && reqRun.stdout.includes('SURVIVED_REQUIRE'), true);

    const localizer = require('../localize');
    let emptyCustomBlocked = false;
    try { localizer.getAppDir('', false, '   '); } catch (e) { emptyCustomBlocked = e.statusCode === 400; }
    check('getAppDir("", false, "   ") 返回 HTTP 400 而非静默回落默认目录', emptyCustomBlocked, true);

    // 原型链菜单防护：toString / constructor 不得返回 Function
    const ipcSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf8');
    check('localize.js 菜单与右键菜单使用 Object.prototype.hasOwnProperty 防原型链 Function 泄漏',
      ipcSrc.includes('Object.prototype.hasOwnProperty.call(menuTranslationMap, menuItem.label)') &&
      ipcSrc.includes('Object.prototype.hasOwnProperty.call(contextMenuTranslationMap, lbl)'),
      true
    );

    // -----------------------------------------------------------------------
    // 8. process-check.js BusyBox pgrep exit 2 兜底
    // -----------------------------------------------------------------------
    let pgrepCalls = 0;
    const busyboxRes = isAppRunningStrict({
      platform: 'linux',
      run: (cmd, args) => {
        pgrepCalls++;
        if (args[0] === '-xi') {
          const e = new Error('invalid option');
          e.status = 2;
          throw e;
        }
        const e = new Error('no match');
        e.status = 1;
        throw e;
      },
    });
    check('process-check.js 在 Linux BusyBox pgrep 无 -i 时平滑兜底返回 false', busyboxRes === false && pgrepCalls === 4, true);

    // -----------------------------------------------------------------------
    // 9. release-manager.js 下载流中途超时返回中文化“GitHub 请求超时”
    // -----------------------------------------------------------------------
    const ws3 = path.join(tmpBase, 'ws3');
    fs.mkdirSync(ws3, { recursive: true });
    const stallServer = http.createServer((req, res) => {
      if (req.url.includes('/releases/1')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          id: 1, tag_name: 'v2.37.0', draft: false,
          assets: [{ name: 'app.asar.ready', size: 1000, digest: 'sha256:' + 'a'.repeat(64), browser_download_url: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/download/v2.37.0/app.asar.ready' }]
        }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': '1000' });
      res.write(Buffer.from('partial'));
      // intentionally stall
    });
    await new Promise(r => stallServer.listen(0, '127.0.0.1', r));
    const stallPort = stallServer.address().port;
    try {
      const rm3 = createReleaseManager({
        workspaceDir: ws3,
        requestTimeoutMs: 120,
        request: (url, opts, cb) => http.request({ host: '127.0.0.1', port: stallPort, path: new URL(url).pathname, method: opts.method, headers: opts.headers }, cb),
      });
      const srv3 = http.createServer((req, res) => rm3.handleRequest(req, res));
      await new Promise(r => srv3.listen(0, '127.0.0.1', r));
      const p3 = srv3.address().port;
      try {
        await new Promise((resolve, reject) => {
          const body = JSON.stringify({ releaseId: 1 });
          const r = http.request({ host: '127.0.0.1', port: p3, path: '/api/release-download', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, res => { res.resume(); res.on('end', resolve); });
          r.on('error', reject); r.end(body);
        });
        let dlState = null;
        for (let i = 0; i < 30; i++) {
          await new Promise(r => setTimeout(r, 40));
          dlState = await new Promise((resolve, reject) => {
            http.get(`http://127.0.0.1:${p3}/api/release-download`, res => {
              let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(JSON.parse(d).download));
            }).on('error', reject);
          });
          if (dlState.status === 'failed') break;
        }
        check('下载流中途超时返回中文化错误“GitHub 请求超时”而非 aborted', dlState && dlState.status === 'failed' && dlState.error.includes('GitHub 请求超时'), true);
      } finally {
        srv3.closeAllConnections();
        await new Promise(r => srv3.close(r));
      }
    } finally {
      stallServer.closeAllConnections();
      await new Promise(r => stallServer.close(r));
    }

    // -----------------------------------------------------------------------
    // 10. 启动脚本、打包器与 README Changelog 锚点完整性
    // -----------------------------------------------------------------------
    const cmdLauncher = fs.readFileSync(path.join(ROOT, '一键更新汉化.command'), 'utf8');
    check('一键更新汉化.command 校验 Node >= 18.18.0', cmdLauncher.includes('18.18.0') && cmdLauncher.includes('m >= 18'), true);

    const shLauncher = fs.readFileSync(path.join(ROOT, '运行汉化.sh'), 'utf8');
    check('运行汉化.sh 校验 Node >= 18.18.0、支持 PORT 且非服务参数不拉起浏览器',
      shLauncher.includes('SERVER_PORT="${PORT:-3388}"') && shLauncher.includes('SHOULD_OPEN_BROWSER=0') && shLauncher.includes('18.18.0'),
      true
    );

    const packSrc = fs.readFileSync(path.join(ROOT, 'release-assets', 'generate-release-assets.js'), 'utf8');
    check('generate-release-assets.js 包含 scripts 与 .gitattributes 并对 .js/.json 归一化 LF',
      packSrc.includes("'scripts'") && packSrc.includes("'.gitattributes'") && packSrc.includes('is_lf_text'),
      true
    );

    // Windows 实测 .bat：防 & 注入 + 识别 app.asar.backup-* + 允许联接父目录 [H-02]
    if (process.platform === 'win32') {
      const batPath = path.join(ROOT, '一键更新汉化.bat');
      const pwnedFile = path.join(tmpBase, 'INJECTED.txt');
      spawnSync('cmd.exe', ['/c', batPath], {
        cwd: ROOT,
        encoding: 'utf8',
        env: {
          ...process.env,
          ANTIGRAVITY_FORCE_LEGACY: '1',
          ANTIGRAVITY_BATCH_NOPAUSE: '1',
          ANTIGRAVITY_NO_START: '1',
          ANTIGRAVITY_SKIP_TASKKILL: '1',
          ANTIGRAVITY_TARGET_DIR: `${tmpBase}\\R&echo PWNED>"${pwnedFile}"&D`,
        },
      });
      check('一键更新汉化.bat 路径含 & 不发生 cmd.exe 命令注入', fs.existsSync(pwnedFile), false);

      // 测试离线还原识别 app.asar.backup-* 且支持 junction 父目录
      const realRoot = path.join(tmpBase, 'real_root');
      const realRes = path.join(realRoot, 'antigravity', 'resources');
      const juncRoot = path.join(tmpBase, 'junc_root');
      fs.mkdirSync(realRes, { recursive: true });
      fs.writeFileSync(path.join(realRes, 'app.asar'), localizedBuf);
      fs.writeFileSync(path.join(realRes, 'app.asar.backup-abcdef0123456789-1700000000'), officialBuf);
      fs.symlinkSync(realRoot, juncRoot, 'junction');

      const restoreRun = spawnSync('cmd.exe', ['/c', batPath], {
        cwd: ROOT,
        encoding: 'utf8',
        env: {
          ...process.env,
          ANTIGRAVITY_FORCE_LEGACY: '1',
          ANTIGRAVITY_OFFLINE_ACTION: 'restore',
          ANTIGRAVITY_BATCH_NOPAUSE: '1',
          ANTIGRAVITY_NO_START: '1',
          ANTIGRAVITY_SKIP_TASKKILL: '1',
          ANTIGRAVITY_TARGET_DIR: path.join(juncRoot, 'antigravity', 'resources'),
        },
      });
      check('一键更新汉化.bat 离线还原识别 app.asar.backup-* 且兼容 junction 父目录',
        restoreRun.status === 0 && fs.readFileSync(path.join(realRes, 'app.asar')).equals(officialBuf),
        true
      );
    }

    // README 与 README.en.md 全部 CHANGELOG 锚点验证
    for (const [readmeName, changelogName] of [['README.md', 'CHANGELOG.md'], ['README.en.md', 'CHANGELOG.en.md']]) {
      const readmeText = fs.readFileSync(path.join(ROOT, readmeName), 'utf8');
      const changelogText = fs.readFileSync(path.join(ROOT, changelogName), 'utf8');
      const re = new RegExp(`${changelogName.replace('.', '\\.')}#([a-z0-9-]+)`, 'gi');
      const anchors = [];
      let m;
      while ((m = re.exec(readmeText)) !== null) anchors.push(m[1]);
      const missing = anchors.filter(id => !changelogText.includes(`id="${id}"`));
      check(`${readmeName} 全部 ${anchors.length} 个 ${changelogName} 锚点均有效`, missing, []);
    }

    check('跨平台 CI 工作流 .github/workflows/ci.yml 存在', fs.existsSync(path.join(ROOT, '.github', 'workflows', 'ci.yml')), true);
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }

  console.log(`\n=== Ticket-69 结果: ${passed}/${total} 通过 ===`);
  if (passed !== total) {
    process.exit(1);
  }
  console.log('Ticket-69 全部通过');
})();
