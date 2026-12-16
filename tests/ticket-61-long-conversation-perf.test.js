'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { buildDomTranslatorInjection } = require('../src/build-injection');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-61 超长对话零回流遍历、叶子收集早退与子框架注入边界专项测试 ===\n');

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
// 1. 模拟 356 步超长对话（12,000+ DOM 节点）：零 innerText 回流、零全树 textContent 拼接
// -----------------------------------------------------------------------------
console.log('--- 1. 超长对话 DOM 零回流与 O(N) 线性遍历验收 ---');

let innerTextReads = 0;
let textContentReads = 0;

class PerfMockNode {
  constructor(type, tag = '', value = '') {
    this.nodeType = type;
    this.tagName = tag;
    this.nodeValue = value;
    this.childNodes = [];
    this.parentElement = null;
    this.className = '';
    this._attrs = {};
    this.classList = { contains: (c) => this.className.split(/\s+/).includes(c) };
  }
  appendChild(ch) {
    ch.parentElement = this;
    this.childNodes.push(ch);
    return ch;
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get childElementCount() {
    let count = 0;
    for (let i = 0; i < this.childNodes.length; i++) {
      if (this.childNodes[i].nodeType === 1) count++;
    }
    return count;
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
  }
  hasAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this._attrs, k);
  }
  setAttribute(k, v) {
    this._attrs[k] = v;
  }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (sel.includes('data-markdown-root') && cur.hasAttribute('data-markdown-root')) return cur;
      if (sel.includes('project-header') && cur.getAttribute('data-testid') === 'project-header') return cur;
      if (sel.includes('menu-option-label') && cur.getAttribute('data-testid') === 'menu-option-label') return cur;
      if (sel.includes('thinking-collapsible-trigger') && cur.getAttribute('data-testid') === 'thinking-collapsible-trigger') return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  get innerText() {
    innerTextReads++;
    return this._collectText();
  }
  get textContent() {
    textContentReads++;
    return this._collectText();
  }
  _collectText() {
    if (this.nodeType === 3) return this.nodeValue || '';
    let s = '';
    for (let i = 0; i < this.childNodes.length; i++) {
      s += this.childNodes[i]._collectText();
    }
    return s;
  }
}

const docEl = new PerfMockNode(1, 'HTML');
const body = docEl.appendChild(new PerfMockNode(1, 'BODY'));
const conv = body.appendChild(new PerfMockNode(1, 'DIV')).appendChild(new PerfMockNode(1, 'DIV'));
conv.setAttribute('data-testid', 'conversation-view');

const samplePillTexts = [];
const sampleMarkdownTexts = [];
let totalNodes = 4;

for (let step = 0; step < 356; step++) {
  const stepBox = conv.appendChild(new PerfMockNode(1, 'DIV'));
  const pillWrap = stepBox.appendChild(new PerfMockNode(1, 'DIV'));
  const pill = pillWrap.appendChild(new PerfMockNode(1, 'SPAN'));
  const pillText = pill.appendChild(new PerfMockNode(3, '', step % 2 === 0 ? 'Explored' : 'Ran command'));
  if (step < 4) samplePillTexts.push(pillText);

  const md = stepBox.appendChild(new PerfMockNode(1, 'DIV'));
  md.setAttribute('data-markdown-root', 'true');
  totalNodes += 5;
  for (let p = 0; p < 10; p++) {
    const pEl = md.appendChild(new PerfMockNode(1, 'P'));
    const sp = pEl.appendChild(new PerfMockNode(1, 'SPAN'));
    const mdText = sp.appendChild(new PerfMockNode(3, '', `Request log line ${step}:${p} Settings ` + 'x'.repeat(200)));
    if (step === 0 && p === 0) sampleMarkdownTexts.push(mdText);
    totalNodes += 3;
  }
}

const injCode = buildDomTranslatorInjection();
const instrumented = injCode
  .replace(
    'function translateNode(node) {',
    'globalThis.__testTranslateNode = translateNode; function translateNode(node) {'
  )
  .replace(
    'function collectSafeLeafTextNodes(',
    'globalThis.__testCollectSafeLeafTextNodes = collectSafeLeafTextNodes; function collectSafeLeafTextNodes('
  );
const perfSandbox = {
  console,
  setTimeout,
  clearTimeout,
  queueMicrotask,
  Map,
  Set,
  WeakMap,
  WeakSet,
  RegExp,
  Object,
  Array,
  String,
  Number,
  Math,
  Date,
  document: { readyState: 'loading', addEventListener() {}, body, documentElement: docEl },
  window: { addEventListener() {} },
  Element: { prototype: {} },
  Node: { TEXT_NODE: 3, ELEMENT_NODE: 1, DOCUMENT_FRAGMENT_NODE: 11 },
  MutationObserver: class { observe() {} },
  history: { pushState() {}, replaceState() {} },
};
perfSandbox.globalThis = perfSandbox;
vm.runInNewContext(instrumented, perfSandbox);

const t0 = performance.now();
perfSandbox.__testTranslateNode(body);
const firstPassMs = performance.now() - t0;

const t1 = performance.now();
perfSandbox.__testTranslateNode(body);
const secondPassMs = performance.now() - t1;

check(`356 步超长对话 (${totalNodes} 节点) 零 innerText 同步回流`, innerTextReads, 0);
check(`356 步超长对话 (${totalNodes} 节点) 零整树 textContent 拼接`, textContentReads, 0);
check(`356 步超长对话首轮遍历在 2000ms 内完成 (实测 ${firstPassMs.toFixed(1)}ms)`, firstPassMs < 2000, true);
check(`356 步超长对话次轮遍历在 1000ms 内完成 (实测 ${secondPassMs.toFixed(1)}ms)`, secondPassMs < 1000, true);
check('步骤状态药丸 "Explored" 仍正常汉化', samplePillTexts[0].nodeValue, '已探索');
check('步骤状态药丸 "Ran command" 仍正常汉化', samplePillTexts[1].nodeValue, '已运行命令');
check('Markdown 正文保持物理免疫不被改写', sampleMarkdownTexts[0].nodeValue.startsWith('Request log line 0:0 Settings '), true);

// -----------------------------------------------------------------------------
// 2. 空状态收敛与仅含 innerText 的节点向下兼容
// -----------------------------------------------------------------------------
console.log('\n--- 2. 空状态收敛与兼容性校验 ---');

const { translateNode, shouldSkipNode } = loadTranslatorSandbox();

const emptyA = new PerfMockNode(3, '', 'No ');
const emptyB = new PerfMockNode(1, 'SPAN');
emptyB.appendChild(new PerfMockNode(3, '', 'automations'));
const emptyC = new PerfMockNode(3, '', ' yet.');
const emptyWrap = new PerfMockNode(1, 'DIV');
emptyWrap.appendChild(emptyA);
emptyWrap.appendChild(emptyB);
emptyWrap.appendChild(emptyC);
translateNode(emptyWrap);
check('空状态提示 "No automations yet." 仍正常收敛为 "暂无自动化"', emptyA.nodeValue, '暂无自动化');
check('空状态收敛清空后续碎片文本节点', emptyB.firstChild.nodeValue + emptyC.nodeValue, '');

const innerTextOnlyNode = {
  nodeType: 1,
  tagName: 'SPAN',
  innerText: 'Explored',
  childNodes: [],
  parentElement: null,
  getAttribute: () => null,
  hasAttribute: () => false,
};
check('仅提供 innerText 的 mock 节点仍能正确识别为动作药丸', shouldSkipNode(innerTextOnlyNode), false);

// -----------------------------------------------------------------------------
// 3. plugin:// 子框架注入起止边界校验（防止截入 preload.js 末尾第三方代码）
// -----------------------------------------------------------------------------
console.log('\n--- 3. preload.js 汉化引擎结束边界与子框架截断校验 ---');

const endMarker = '// Antigravity 2.0 Chinese Localization Engine End';
check('构建产物包含汉化引擎结束边界标记', injCode.trimEnd().endsWith(endMarker), true);

const localizeSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf-8');
check('localize.js 子框架注入逻辑识别结束边界标记', localizeSrc.includes(endMarker), true);

const fakePreload = [
  'const electron_1 = require("electron");',
  injCode,
  '// Third-party preload appendix',
  'electron_1.contextBridge.exposeInMainWorld("thirdPartyAPI", {});',
].join('\n');

const startMarker = '// Antigravity 2.0 Chinese Localization Engine';
const startIdx = fakePreload.indexOf(startMarker);
let sliced = startIdx !== -1 ? fakePreload.slice(startIdx) : '';
const endIdx = sliced.indexOf(endMarker);
if (endIdx !== -1) {
  sliced = sliced.slice(0, endIdx + endMarker.length);
}

let sliceSyntaxOk = false;
try {
  new vm.Script(sliced, { filename: 'subframe-i18n.js' });
  sliceSyntaxOk = true;
} catch (_) {
  sliceSyntaxOk = false;
}

check('截断后的子框架汉化脚本语法合法', sliceSyntaxOk, true);
check('截断后的子框架汉化脚本不携带末尾第三方 electron_1 代码', sliced.includes('electron_1'), false);
check('截断后的子框架汉化脚本不携带末尾第三方 API 暴露代码', sliced.includes('thirdPartyAPI'), false);

// -----------------------------------------------------------------------------
// 4. 边界加固：SVG 图标药丸、多 Span 快捷引用气泡、前导缩进、空壳元素预算与重复注入保留尾部
// -----------------------------------------------------------------------------
console.log('\n--- 4. 边界加固专项校验 ---');

// 4.1 带 30 个 <path> 与 <title> 的 SVG 动作药丸按钮
const svgPillBtn = new PerfMockNode(1, 'BUTTON');
const svgEl = svgPillBtn.appendChild(new PerfMockNode(1, 'SVG'));
const svgTitle = svgEl.appendChild(new PerfMockNode(1, 'TITLE'));
svgTitle.appendChild(new PerfMockNode(3, '', 'icon-title'));
for (let k = 0; k < 30; k++) {
  svgEl.appendChild(new PerfMockNode(1, 'PATH'));
}
const svgLabelSpan = svgPillBtn.appendChild(new PerfMockNode(1, 'SPAN'));
const svgLabelText = svgLabelSpan.appendChild(new PerfMockNode(3, '', 'Explored'));
check('带复杂 SVG (<title>+30 path) 的动作药丸仍正常识别放行', shouldSkipNode(svgPillBtn), false);
translateNode(svgPillBtn);
check('带复杂 SVG 的动作药丸文本正常汉化且不泄露 title', svgLabelText.nodeValue, '已探索');

// 4.2 跨相邻元素 <span>Quote</span><span>Ctrl+L</span> 保持空格分隔并匹配引用气泡
const splitQuoteBtn = new PerfMockNode(1, 'BUTTON');
const qSpan1 = splitQuoteBtn.appendChild(new PerfMockNode(1, 'SPAN'));
qSpan1.appendChild(new PerfMockNode(3, '', 'Quote'));
const qSpan2 = splitQuoteBtn.appendChild(new PerfMockNode(1, 'SPAN'));
qSpan2.appendChild(new PerfMockNode(3, '', 'Ctrl+L'));
check('多 Span 快捷引用按钮 <span>Quote</span><span>Ctrl+L</span> 正常识别放行', shouldSkipNode(splitQuoteBtn), false);

// 4.3 带大量前导空白缩进的动作药丸不被 48 字符上限误截断
const indentedPill = new PerfMockNode(1, 'SPAN');
indentedPill.appendChild(new PerfMockNode(3, '', ' '.repeat(60) + 'Ran command'));
check('带 60 字符前导空白的动作药丸仍正常识别放行', shouldSkipNode(indentedPill), false);

// 4.4 大量空壳子元素容器在 collectSafeLeafTextNodes 预算内快速早退（确定性验证访问元素数 <= 32）
const emptyShellRoot = new PerfMockNode(1, 'DIV');
const shellInner = emptyShellRoot.appendChild(new PerfMockNode(1, 'DIV'));
const visitedEmptyShells = new Set();
for (let i = 0; i < 200; i++) {
  const emptyDiv = new PerfMockNode(1, 'DIV');
  Object.defineProperty(emptyDiv, 'childNodes', {
    get() {
      visitedEmptyShells.add(i);
      return [];
    },
  });
  shellInner.appendChild(emptyDiv);
}
const shellLeafOut = [];
perfSandbox.__testCollectSafeLeafTextNodes(emptyShellRoot, shellLeafOut, 9);
check(`200 个空壳容器子树的 collectSafeLeafTextNodes 严格早退 (实际访问 ${visitedEmptyShells.size}/200 个 <= 32)`, visitedEmptyShells.size <= 32, true);

// 4.5 injectOrUpdate 保留结束边界后的第三方附加代码
check('localize.js injectOrUpdate 支持 endMarker 保留尾部第三方代码',
  localizeSrc.includes('DOM_ENGINE_END_MARKER') && localizeSrc.includes('endIdx + endMarker.length'),
  true
);

// 4.6 校验与 ticket-18 / ticket-19 源码正则兼容
check('src/dom-translator.js isActionPill 保持与 ticket-18/19 源码正则兼容',
  /const isActionPill\s*=\s*textContent\.length\s*<=\s*\d+\s*&&\s*(\/[^/]+\/i)\.test/.test(injCode),
  true
);

// 4.7 大量未命中英文字符串走首词前缀分桶后保持高速吞吐
const { translateString: benchTranslateString } = loadTranslatorSandbox();
const missSamples = Array.from({ length: 2000 }, (_, i) => `CustomUserComponent_${i} rendered payload item`);
const missT0 = performance.now();
for (let i = 0; i < missSamples.length; i++) {
  assert.strictEqual(benchTranslateString(missSamples[i]), missSamples[i]);
}
const missMs = performance.now() - missT0;
check(`2,000 条未命中长英文字符串分桶匹配耗时 < 250ms (实测 ${missMs.toFixed(1)}ms)`, missMs < 250, true);

// -----------------------------------------------------------------------------
// 5. Issue #178 设置页切换 O(1) 祖先位图剪枝、零 querySelector 与路由防抖预算验收
// -----------------------------------------------------------------------------
console.log('\n--- 5. Issue #178 设置页切换 DOM 调用预算与路由防抖验收 ---');

const settingsStats = { getAttribute: 0, closest: 0, querySelector: 0, matches: 0 };
class SettingsBenchNode {
  constructor(type, tag = '', value = '') {
    this.nodeType = type;
    this.tagName = tag ? tag.toUpperCase() : '';
    this.nodeValue = value;
    this._attrs = Object.create(null);
    this._classes = new Set();
    this.className = '';
    this.childNodes = [];
    this.parentElement = null;
    this.parentNode = null;
    this.isContentEditable = false;
    this.classList = { contains: (c) => this._classes.has(c) };
  }
  setAttribute(k, v) {
    if (k === 'class') {
      this.className = String(v || '');
      this._classes = new Set(this.className.split(/\s+/).filter(Boolean));
      return this;
    }
    this._attrs[k] = String(v);
    return this;
  }
  getAttribute(k) {
    settingsStats.getAttribute++;
    if (k === 'class') return this.className || null;
    return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
  }
  hasAttribute(k) {
    if (k === 'class') return Boolean(this.className);
    return Object.prototype.hasOwnProperty.call(this._attrs, k);
  }
  appendChild(ch) {
    ch.parentElement = this;
    ch.parentNode = this;
    this.childNodes.push(ch);
    return ch;
  }
  get childElementCount() {
    let n = 0;
    for (let i = 0; i < this.childNodes.length; i++) if (this.childNodes[i].nodeType === 1) n++;
    return n;
  }
  get firstChild() { return this.childNodes[0] || null; }
  get textContent() {
    if (this.nodeType === 3) return this.nodeValue || '';
    let out = '';
    for (let i = 0; i < this.childNodes.length; i++) out += this.childNodes[i].textContent;
    return out;
  }
  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentElement;
    }
    return false;
  }
  matches(sel) {
    settingsStats.matches++;
    const parts = String(sel || '').split(',');
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i].trim();
      if (!s) continue;
      if (s.startsWith('[') && s.endsWith(']')) {
        const inner = s.slice(1, -1);
        const eq = inner.indexOf('=');
        if (eq === -1) {
          if (Object.prototype.hasOwnProperty.call(this._attrs, inner)) return true;
        } else {
          const k = inner.slice(0, eq).replace(/[\^*$|~]$/, '');
          const op = inner[eq - 1];
          const v = inner.slice(eq + 1).replace(/^["']|["']$/g, '');
          const actual = this._attrs[k];
          if (actual != null && ((op === '^' && actual.startsWith(v)) || (op === '*' && actual.includes(v)) || (op !== '^' && op !== '*' && actual === v))) return true;
        }
      } else if (s.startsWith('.')) {
        if (this._classes.has(s.slice(1))) return true;
      } else if (s.includes('[data-testid=')) {
        const m = s.match(/^([a-z0-9]+)?\[data-testid="([^"]+)"\]$/i);
        if (m && (!m[1] || this.tagName === m[1].toUpperCase()) && this._attrs['data-testid'] === m[2]) return true;
      } else if (/^[a-z0-9]+$/i.test(s) && this.tagName === s.toUpperCase()) {
        return true;
      }
    }
    return false;
  }
  closest(sel) {
    settingsStats.closest++;
    let cur = this;
    while (cur) {
      if (cur.nodeType === 1 && cur.matches(sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelector(sel) {
    settingsStats.querySelector++;
    if (sel && sel.startsWith(':scope > ')) {
      const sub = sel.slice(9).trim();
      for (let i = 0; i < this.childNodes.length; i++) {
        const c = this.childNodes[i];
        if (c.nodeType === 1 && c.matches(sub)) return c;
      }
    }
    return null;
  }
  querySelectorAll() { return []; }
}

function makeSettingsEl(tag, attrs, children) {
  const n = new SettingsBenchNode(1, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (children) for (const c of children) n.appendChild(typeof c === 'string' ? new SettingsBenchNode(3, '', c) : c);
  return n;
}

const sDocEl = new SettingsBenchNode(1, 'HTML');
const sBody = sDocEl.appendChild(new SettingsBenchNode(1, 'BODY'));
const sRoot = sBody.appendChild(makeSettingsEl('div', { id: 'root', class: 'flex h-screen' }));
const sSidebar = sRoot.appendChild(makeSettingsEl('aside', { 'data-testid': 'sidebar', class: 'w-64' }));
const protectedProjText = new SettingsBenchNode(3, '', 'my-awesome-repo-0');
const protectedConvoText = new SettingsBenchNode(3, '', 'Refactor DOM translation pass 0-0');
for (let p = 0; p < 6; p++) {
  const projLabel = p === 0 ? protectedProjText : new SettingsBenchNode(3, '', 'my-awesome-repo-' + p);
  sSidebar.appendChild(makeSettingsEl('div', { class: 'flex flex-col' }, [
    makeSettingsEl('div', { 'data-testid': 'project-header', class: 'flex items-center' }, [
      makeSettingsEl('span', { class: 'truncate font-medium' }, [projLabel]),
    ]),
    makeSettingsEl('div', { class: 'pl-2' }, Array.from({ length: 4 }, (_, c) => {
      const titleNode = (p === 0 && c === 0) ? protectedConvoText : new SettingsBenchNode(3, '', 'Refactor DOM translation pass ' + p + '-' + c);
      return makeSettingsEl('div', { 'data-testid': 'conversation-row-sidebar', class: 'flex items-center justify-between' }, [
        makeSettingsEl('span', { class: 'inline-block truncate text-left' }, [titleNode]),
        makeSettingsEl('span', { class: 'text-xs text-muted-foreground' }, [(c + 1) + 'm ago']),
      ]);
    })),
  ]));
}
const sPanelHost = sRoot.appendChild(makeSettingsEl('main', { class: 'flex-1' }, [
  makeSettingsEl('div', { class: 'max-w-3xl mx-auto space-y-6' }),
])).childNodes[0];

const sampleSettingRows = [
  ['Appearance', 'Choose your preferred theme and font size for the editor and interface.'],
  ['Usage data', 'When toggled on, Antigravity collects usage data to help Google enhance performance and features.'],
  ['Prepaid AI credits', 'Usage past limits draws from prepaid AI credits.'],
  ['Select plan', 'Other plan options'],
  ['Skills & MCP', 'Manage installed plugins, custom skills, rules, and MCP servers.'],
];

function buildSettingsPanel(idx) {
  const panel = makeSettingsEl('div', { class: 'space-y-6', 'data-settings-tab': String(idx) });
  for (let g = 0; g < 4; g++) {
    const card = makeSettingsEl('section', { class: 'rounded-lg border p-4 space-y-3' }, [
      makeSettingsEl('div', { class: 'flex items-center justify-between' }, [
        makeSettingsEl('h2', { class: 'text-base font-semibold' }, [sampleSettingRows[(g + idx) % sampleSettingRows.length][0]]),
        makeSettingsEl('span', { class: 'text-xs text-muted-foreground' }, ['Reset to default']),
      ]),
    ]);
    for (let r = 0; r < 10; r++) {
      const [title, desc] = sampleSettingRows[(g + r + idx) % sampleSettingRows.length];
      card.appendChild(makeSettingsEl('div', { class: 'flex items-center justify-between py-2 border-t' }, [
        makeSettingsEl('div', { class: 'flex flex-col gap-0.5' }, [
          makeSettingsEl('span', { class: 'text-sm font-medium' }, [title]),
          makeSettingsEl('p', { class: 'text-xs text-muted-foreground' }, [desc]),
        ]),
        makeSettingsEl('button', { role: 'switch', 'aria-label': title, class: 'rounded-full px-2 py-1 text-xs' }, [
          makeSettingsEl('span', {}, [r % 2 === 0 ? 'Enabled' : 'Disabled']),
        ]),
      ]));
    }
    panel.appendChild(card);
  }
  return panel;
}
sPanelHost.appendChild(buildSettingsPanel(0));

const winListeners = Object.create(null);
const pendingTimers = new Map();
const pendingIdleCbs = new Map();
let nextTimerId = 1;
let nextIdleId = 1;
const sInjCode = injCode.replace(
  '  if (document.readyState === \'loading\') {',
  '  globalThis.__sBench = { translateNode, safeScan }; if (document.readyState === \'loading\') {'
);
const sWin = {
  location: { href: 'http://localhost/settings/general', pathname: '/settings/general' },
  addEventListener: (ev, fn) => { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener: () => {},
  dispatchEvent: (ev) => { (winListeners[ev.type] || []).forEach(fn => fn(ev)); },
  CustomEvent: class { constructor(type) { this.type = type; } },
  history: { pushState() {}, replaceState() {} },
  requestAnimationFrame: () => 1,
  requestIdleCallback: (fn) => { const id = nextIdleId++; pendingIdleCbs.set(id, fn); return id; },
  cancelIdleCallback: (id) => { pendingIdleCbs.delete(id); },
  setTimeout: (fn) => { const id = nextTimerId++; pendingTimers.set(id, fn); return id; },
  clearTimeout: (id) => { pendingTimers.delete(id); },
};
const sSandbox = {
  window: sWin,
  self: sWin,
  document: {
    body: sBody,
    documentElement: sDocEl,
    readyState: 'complete',
    title: 'Antigravity',
    addEventListener: () => {},
    createElement: () => sBody,
    querySelector: () => null,
    querySelectorAll: () => [],
  },
  Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
  MutationObserver: class { observe() {} disconnect() {} },
  setTimeout: sWin.setTimeout,
  clearTimeout: sWin.clearTimeout,
  setInterval: () => 1,
  clearInterval: () => {},
  requestAnimationFrame: sWin.requestAnimationFrame,
  requestIdleCallback: sWin.requestIdleCallback,
  cancelIdleCallback: sWin.cancelIdleCallback,
  console: { log() {}, warn() {}, error() {} },
  Intl,
  URL,
};
sSandbox.globalThis = sSandbox;
vm.runInNewContext(sInjCode, sSandbox);

// 清空首屏启动队列后单独统计 5 次设置标签切换
pendingTimers.clear();
pendingIdleCbs.clear();
for (const k of Object.keys(settingsStats)) settingsStats[k] = 0;

const S_SWITCHES = 5;
const sIncT0 = performance.now();
for (let i = 0; i < S_SWITCHES; i++) {
  const nextPanel = buildSettingsPanel(i + 1);
  sPanelHost.childNodes = [];
  sPanelHost.appendChild(nextPanel);
  sSandbox.__sBench.translateNode(nextPanel);
}
const sIncAvgMs = (performance.now() - sIncT0) / S_SWITCHES;
const sIncGetAttr = Math.round(settingsStats.getAttribute / S_SWITCHES);
const sIncClosest = Math.round(settingsStats.closest / S_SWITCHES);
const sIncQs = Math.round(settingsStats.querySelector / S_SWITCHES);

const translatedHeaderBtn = sPanelHost.childNodes[0].childNodes[0].childNodes[0].childNodes[1].childNodes[0].nodeValue;
check(`设置页单次增量切换耗时 < 150ms (实测 ${sIncAvgMs.toFixed(1)}ms)`, sIncAvgMs < 150, true);
check(`设置页单次增量切换零 querySelector 调用 (实测 ${sIncQs})`, sIncQs, 0);
check(`设置页单次增量切换 closest 调用 <= 200 (实测 ${sIncClosest})`, sIncClosest <= 200, true);
check(`设置页单次增量切换 getAttribute 调用 <= 25000 (实测 ${sIncGetAttr})`, sIncGetAttr <= 25000, true);
check('设置页切换后标题按钮 Reset to default 正确汉化', translatedHeaderBtn, '重置为默认值');
check('设置页切换期间侧栏真实项目名保持受保护', protectedProjText.nodeValue, 'my-awesome-repo-0');
check('设置页切换期间侧栏真实对话标题保持受保护', protectedConvoText.nodeValue, 'Refactor DOM translation pass 0-0');

// 连续 5 次路由切换事件必须防抖合并为 1 个延迟扫描任务，杜绝全页扫描风暴
pendingTimers.clear();
pendingIdleCbs.clear();
for (let i = 0; i < 5; i++) {
  sWin.dispatchEvent(new sWin.CustomEvent('__agy_route_change__'));
}
check(`连续 5 次路由切换防抖合并为 1 个延迟定时任务 (实测 ${pendingTimers.size})`, pendingTimers.size, 1);
// 触发该定时任务后应进入 requestIdleCallback 而非立即阻塞主线程
const onlyTimerFn = Array.from(pendingTimers.values())[0];
pendingTimers.clear();
onlyTimerFn();
check(`路由防抖到期后通过 requestIdleCallback 延迟执行全量兜底扫描 (实测 ${pendingIdleCbs.size})`, pendingIdleCbs.size, 1);

console.log(`\n=== Ticket-61 测试总结: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  process.exit(1);
}
