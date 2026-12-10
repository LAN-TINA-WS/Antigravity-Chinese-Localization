'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT, 'index.html');
const INDEX_HTML = fs.readFileSync(INDEX_PATH, 'utf8');

function createMockClassList(el) {
  const set = new Set();
  return {
    add(...names) { names.forEach(n => { if (n) set.add(n); }); el._syncClass(set); },
    remove(...names) { names.forEach(n => set.delete(n)); el._syncClass(set); },
    toggle(name, force) {
      if (force === undefined) {
        if (set.has(name)) { set.delete(name); el._syncClass(set); return false; }
        set.add(name); el._syncClass(set); return true;
      }
      if (force) set.add(name); else set.delete(name);
      el._syncClass(set);
      return Boolean(force);
    },
    contains(name) { return set.has(name); },
    _resetFromString(str) {
      set.clear();
      String(str || '').trim().split(/\s+/).filter(Boolean).forEach(n => set.add(n));
    },
    toString() { return [...set].join(' '); }
  };
}

class MockNode {
  constructor(nodeType, text = '') {
    this.nodeType = nodeType;
    this._text = text;
    this.parentNode = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v == null ? '' : v); }
}

class MockElement extends MockNode {
  constructor(tagName, ownerDocument) {
    super(1);
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.ownerDocument = ownerDocument;
    this.attributes = new Map();
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.childNodes = [];
    this.listeners = new Map();
    this.classList = createMockClassList(this);
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.value = '';
    this.placeholder = '';
    this.title = '';
    this.href = '';
    this.target = '';
    this.rel = '';
    this.type = '';
    this.scrollTop = 0;
    this.scrollHeight = 100;
    this.offsetWidth = 100;
    this.offsetHeight = 40;
    this.offsetLeft = 4;
    this.offsetTop = 0;
    this.onclick = null;
    this.oninput = null;
    this.onchange = null;
  }
  get id() { return this.attributes.get('id') || ''; }
  set id(v) {
    this.attributes.set('id', String(v));
    if (this.ownerDocument) this.ownerDocument._byId.set(String(v), this);
  }
  get className() { return this.classList.toString(); }
  set className(v) { this.classList._resetFromString(v); }
  _syncClass(set) { this.attributes.set('class', [...set].join(' ')); }
  get textContent() {
    if (!this.childNodes.length) return this._text;
    return this.childNodes.map(n => n.textContent).join('');
  }
  set textContent(v) {
    this.childNodes.forEach(c => { c.parentNode = null; });
    this.childNodes = [];
    this.children = [];
    this._text = '';
    const s = String(v == null ? '' : v);
    if (s) this.appendChild(new MockNode(3, s));
  }
  get innerText() { return this.textContent; }
  setAttribute(name, value) {
    const k = String(name);
    const val = String(value);
    this.attributes.set(k, val);
    if (k === 'id') this.id = val;
    else if (k === 'class') this.className = val;
    else if (k === 'href') this.href = val;
    else if (k === 'title') this.title = val;
    else if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[camel] = val;
    }
  }
  getAttribute(name) {
    const k = String(name);
    if (k === 'class') return this.className;
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (camel in this.dataset) return String(this.dataset[camel]);
    }
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  removeAttribute(name) {
    const k = String(name);
    this.attributes.delete(k);
    if (k === 'href') this.href = '';
  }
  appendChild(node) {
    if (!node) return node;
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.childNodes.push(node);
    if (node.nodeType === 1) this.children.push(node);
    return node;
  }
  removeChild(node) {
    const idx = this.childNodes.indexOf(node);
    if (idx !== -1) this.childNodes.splice(idx, 1);
    const cidx = this.children.indexOf(node);
    if (cidx !== -1) this.children.splice(cidx, 1);
    node.parentNode = null;
    return node;
  }
  append(...nodes) {
    nodes.forEach(n => {
      if (typeof n === 'string') this.appendChild(new MockNode(3, n));
      else if (n) this.appendChild(n);
    });
  }
  replaceChildren(...nodes) {
    this.childNodes.forEach(c => { c.parentNode = null; });
    this.childNodes = [];
    this.children = [];
    this._text = '';
    this.append(...nodes);
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) {
    if (this.listeners.has(type)) this.listeners.get(type).delete(fn);
  }
  dispatchClick(event = {}) {
    const ev = { target: this, ...event };
    if (typeof this.onclick === 'function') this.onclick(ev);
    const set = this.listeners.get('click');
    if (set) [...set].forEach(fn => fn(ev));
  }
  focus() { if (this.ownerDocument) this.ownerDocument.activeElement = this; }
  scrollIntoView() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 40 }; }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchesSimpleSelector(cur, sel)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const out = [];
    const visit = (el) => {
      for (const ch of el.children) {
        if (matchesSimpleSelector(ch, sel)) out.push(ch);
        visit(ch);
      }
    };
    visit(this);
    return out;
  }
}

function matchesSingleToken(el, token) {
  if (!el || el.nodeType !== 1) return false;
  let rest = token;
  const tagMatch = /^[a-zA-Z0-9_-]+/.exec(rest);
  if (tagMatch) {
    if (el.tagName !== tagMatch[0].toUpperCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }
  const attrRegex = /\[([^\]=]+)(?:="([^"]*)")?\]/g;
  let m;
  while ((m = attrRegex.exec(rest)) !== null) {
    const actual = el.getAttribute(m[1]);
    if (m[2] !== undefined) {
      if (actual !== m[2]) return false;
    } else if (actual === null) {
      return false;
    }
  }
  const noAttr = rest.replace(attrRegex, '');
  const idMatch = /#([a-zA-Z0-9_-]+)/.exec(noAttr);
  if (idMatch && el.id !== idMatch[1]) return false;
  const clsRegex = /\.([a-zA-Z0-9_-]+)/g;
  while ((m = clsRegex.exec(noAttr)) !== null) {
    if (!el.classList.contains(m[1])) return false;
  }
  return true;
}

function matchesSimpleSelector(el, selector) {
  const parts = String(selector || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return false;
  if (!matchesSingleToken(el, parts[parts.length - 1])) return false;
  let cur = el.parentNode;
  for (let i = parts.length - 2; i >= 0; i--) {
    let found = false;
    while (cur && cur.nodeType === 1) {
      if (matchesSingleToken(cur, parts[i])) { found = true; cur = cur.parentNode; break; }
      cur = cur.parentNode;
    }
    if (!found) return false;
  }
  return true;
}

function createHarness({
  osDark = false,
  initialStorage = {},
  fetchImpl = null,
} = {}) {
  const doc = {
    _byId: new Map(),
    _listeners: new Map(),
    activeElement: null,
    hidden: false,
    visibilityState: 'visible',
    createElement(tag) { return new MockElement(tag, doc); },
    createElementNS(_ns, tag) { return new MockElement(tag, doc); },
    createTextNode(txt) { return new MockNode(3, txt); },
    getElementById(id) { return doc._byId.get(id) || null; },
    querySelector(sel) {
      if (sel.startsWith('#') && !/[\s.\[:]/.test(sel.slice(1))) {
        return doc._byId.get(sel.slice(1)) || null;
      }
      return doc.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    addEventListener(type, fn) {
      if (!doc._listeners.has(type)) doc._listeners.set(type, new Set());
      doc._listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (doc._listeners.has(type)) doc._listeners.get(type).delete(fn);
    },
  };

  doc.documentElement = new MockElement('html', doc);
  doc.head = new MockElement('head', doc);
  doc.body = new MockElement('body', doc);
  doc.documentElement.append(doc.head, doc.body);

  function addEl(parent, tag, attrs = {}, text = '') {
    const el = new MockElement(tag, doc);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'hidden') el.hidden = Boolean(v);
      else if (k === 'checked') el.checked = Boolean(v);
      else if (k === 'disabled') el.disabled = Boolean(v);
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  // Head meta CSRF
  addEl(doc.head, 'meta', { name: 'localizer-csrf', content: 'test-csrf-token-123' });

  // Topbar
  addEl(doc.body, 'span', { id: 'version-display' }, '控制中心 v2.38.0.1');
  addEl(doc.body, 'span', { id: 'top-dot', class: 'live-dot' });
  addEl(doc.body, 'span', { id: 'top-status' }, '正在连接控制中心…');
  const themeBtn = addEl(doc.body, 'button', { id: 'theme-btn', title: '切换为深色模式', 'aria-label': '切换为深色模式', 'aria-pressed': 'false' });
  const themeSvg = addEl(themeBtn, 'svg', { class: 'ic' });
  addEl(themeSvg, 'use', { id: 'theme-ic', href: '#i-dark' });

  // Nav
  const nav = addEl(doc.body, 'nav', { class: 'nav' });
  addEl(nav, 'div', { id: 'nav-ind', class: 'nav-ind' });
  addEl(nav, 'button', { 'data-tab': 'home', 'aria-selected': 'true' }, '首页概览');
  const relTab = addEl(nav, 'button', { 'data-tab': 'releases', 'aria-selected': 'false' }, '版本与补丁');
  addEl(relTab, 'span', { id: 'nav-dot', hidden: true });
  addEl(nav, 'button', { 'data-tab': 'tools', 'aria-selected': 'false' }, '系统与维护');

  // Rail card
  addEl(doc.body, 'span', { id: 'rail-dot', class: 'live-dot idle' });
  addEl(doc.body, 'span', { id: 'rail-state' }, '正在检测客户端…');
  addEl(doc.body, 'span', { id: 'rail-ver' }, 'Antigravity');
  const btnLaunch = addEl(doc.body, 'button', { id: 'btn-launch' });
  addEl(btnLaunch, 'span', { id: 'btn-launch-txt' }, '启动客户端');
  addEl(doc.body, 'button', { id: 'btn-rail-stop', hidden: true });

  // Views
  const viewHome = addEl(doc.body, 'section', { id: 'view-home', class: 'view active' });
  const viewReleases = addEl(doc.body, 'section', { id: 'view-releases', class: 'view' });
  const viewTools = addEl(doc.body, 'section', { id: 'view-tools', class: 'view' });

  // Home Hero
  addEl(viewHome, 'div', { id: 'hero', 'data-tone': 'ok' });
  addEl(viewHome, 'div', { id: 'sparks' });
  addEl(viewHome, 'circle', { id: 'ring-prog' });
  addEl(viewHome, 'div', { id: 'emblem-core' });
  addEl(viewHome, 'span', { id: 'hero-dot', class: 'live-dot idle' });
  addEl(viewHome, 'span', { id: 'hero-pill-txt' });
  addEl(viewHome, 'h2', { id: 'hero-title' });
  addEl(viewHome, 'p', { id: 'hero-desc' });
  addEl(viewHome, 'div', { id: 'hero-actions' });
  addEl(viewHome, 'strong', { id: 'int-client' });
  addEl(viewHome, 'strong', { id: 'int-loc' });
  addEl(viewHome, 'strong', { id: 'int-bak' });

  // Install flow
  addEl(viewHome, 'div', { id: 'install-flow', hidden: true });
  addEl(viewHome, 'strong', { id: 'flow-title' });
  addEl(viewHome, 'span', { id: 'flow-stat' });
  addEl(viewHome, 'div', { id: 'bar-fill' });
  for (const n of [1, 2, 3]) {
    const st = addEl(viewHome, 'div', { id: `st-${n}`, class: 'step' });
    addEl(st, 'span', { class: 'dot' }, String(n));
  }
  addEl(viewHome, 'p', { id: 'flow-err', hidden: true });
  addEl(viewHome, 'details', { id: 'flow-details', hidden: true });
  addEl(viewHome, 'p', { id: 'flow-verify' });
  addEl(viewHome, 'p', { id: 'flow-hash' });
  addEl(viewHome, 'p', { id: 'flow-path' });
  addEl(viewHome, 'p', { id: 'flow-backup' });
  addEl(viewHome, 'button', { id: 'btn-install-cached', hidden: true });
  addEl(viewHome, 'button', { id: 'btn-progress-refresh', hidden: true });
  addEl(viewHome, 'button', { id: 'btn-flow-dismiss', hidden: true });

  // Update banner + bento + summary + quick actions
  addEl(viewHome, 'div', { id: 'update-banner', hidden: true });
  addEl(viewHome, 'span', { id: 'update-banner-title' });
  addEl(viewHome, 'span', { id: 'update-banner-desc' });
  addEl(viewHome, 'button', { id: 'btn-auto-restore' }, '立即恢复');
  addEl(viewHome, 'span', { id: 'b-ver' }, '正在获取…');
  addEl(viewHome, 'span', { id: 'b-ver-sub' }, '点击浏览全部发布版本');
  addEl(viewHome, 'span', { id: 'b-cache' }, '正在读取…');
  addEl(viewHome, 'span', { id: 'b-target' }, '正在检测…');
  addEl(viewHome, 'span', { id: 'b-target-sub' });
  addEl(viewHome, 'span', { id: 'summary-tag', class: 'pill blue' }, '获取中');
  addEl(viewHome, 'ul', { id: 'summary-list' });
  addEl(viewHome, 'span', { id: 'summary-meta' }, '等待加载…');
  addEl(viewHome, 'a', { id: 'summary-link', hidden: true });
  addEl(viewHome, 'button', { id: 'quick-detect' });
  addEl(viewHome, 'button', { id: 'quick-cache' });
  addEl(viewHome, 'button', { id: 'quick-restore' });
  addEl(viewHome, 'span', { id: 'activity-dot' });
  addEl(viewHome, 'span', { id: 'activity-last' });

  // Releases view
  addEl(viewReleases, 'input', { id: 'rel-search' });
  addEl(viewReleases, 'button', { id: 'rf-all', 'data-rf': 'all', 'aria-pressed': 'true' });
  addEl(viewReleases, 'button', { id: 'rf-cached', 'data-rf': 'cached', 'aria-pressed': 'false' });
  addEl(viewReleases, 'button', { id: 'btn-release-refresh' });
  addEl(viewReleases, 'div', { id: 'release-source-banner', hidden: true });
  addEl(viewReleases, 'div', { id: 'release-list-error', hidden: true });
  addEl(viewReleases, 'div', { id: 'rel-list' });
  addEl(viewReleases, 'button', { id: 'btn-release-more', hidden: true });

  // Tools view
  addEl(viewTools, 'button', { id: 'btn-path-default', 'aria-pressed': 'true' });
  addEl(viewTools, 'button', { id: 'btn-path-custom', 'aria-pressed': 'false' });
  addEl(viewTools, 'span', { id: 'status-installed' });
  addEl(viewTools, 'span', { id: 'status-backup' });
  addEl(viewTools, 'span', { id: 'status-running' });
  addEl(viewTools, 'span', { id: 'tools-path-display' });
  addEl(viewTools, 'button', { id: 'btn-detect' }, '重新检测');
  addEl(viewTools, 'input', { id: 'chk-default-path', checked: true });
  addEl(viewTools, 'div', { id: 'win-owner-group' });
  addEl(viewTools, 'label', { id: 'lbl-win-owner' });
  addEl(viewTools, 'input', { id: 'tgt-win-owner' });
  addEl(viewTools, 'div', { id: 'custom-path-wrapper' });
  addEl(viewTools, 'input', { id: 'input-custom-path' });
  addEl(viewTools, 'p', { id: 'macos-codesign-tip', hidden: true });
  const actionsPanel = addEl(viewTools, 'div', { class: 'actions-panel' });
  addEl(actionsPanel, 'button', { id: 'btn-localize' }, '使用本地脚本汉化');
  addEl(actionsPanel, 'button', { id: 'btn-restore' }, '还原英文原版');
  addEl(actionsPanel, 'button', { id: 'btn-kill' }, '解除后台占用');
  addEl(actionsPanel, 'button', { id: 'btn-cache' }, '清理应用缓存');
  addEl(viewTools, 'span', { id: 'console-dot', class: 'live-dot' });
  addEl(viewTools, 'div', { id: 'console' });
  addEl(doc.body, 'span', { id: 'release-local-version' });

  // Modal & Snackbar
  const overlay = addEl(doc.body, 'div', { id: 'modal-overlay', 'aria-hidden': 'true' });
  addEl(overlay, 'h4', { id: 'modal-title-text' });
  addEl(overlay, 'p', { id: 'modal-desc-text' });
  addEl(overlay, 'button', { id: 'modal-btn-cancel' }, '取消');
  addEl(overlay, 'button', { id: 'modal-btn-confirm' }, '确认');
  const snack = addEl(doc.body, 'div', { id: 'snack', 'data-type': 'info' });
  addEl(snack, 'span', { id: 'snack-msg' });
  addEl(snack, 'button', { id: 'snack-ok' }, '知道了');

  // Storage
  const storageMap = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem(k) { return storageMap.has(k) ? storageMap.get(k) : null; },
    setItem(k, v) { storageMap.set(String(k), String(v)); },
    removeItem(k) { storageMap.delete(String(k)); },
    clear() { storageMap.clear(); },
  };

  // matchMedia mock with live OS change dispatch
  const mediaListeners = new Set();
  const mediaObj = {
    matches: Boolean(osDark),
    media: '(prefers-color-scheme: dark)',
    addEventListener(type, fn) { if (type === 'change') mediaListeners.add(fn); },
    removeEventListener(type, fn) { if (type === 'change') mediaListeners.delete(fn); },
    setOsDark(nextDark) {
      this.matches = Boolean(nextDark);
      [...mediaListeners].forEach(fn => fn({ matches: this.matches }));
    }
  };

  const windowListeners = new Map();
  const timers = [];
  const intervals = new Map();
  let nextIntervalId = 1;
  const defaultFetch = async (url) => {
    const u = String(url);
    if (u.includes('/api/status')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          isInstalled: true, hasBackup: true, isRunning: false,
          asarPath: 'C:\\Users\\Test\\AppData\\Local\\Programs\\antigravity\\resources\\app.asar',
          platform: 'win32', defaultUsername: 'Test',
          currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
          installedPackageVersion: '2.38.0', isLocalized: true, isUpdateOverwritten: false,
          patchAvailable: false, patchVersion: null, patchIsMatch: false,
        })
      };
    }
    if (u.includes('/api/releases')) {
      return { ok: true, status: 200, json: async () => ({ success: true, releases: [], page: 1, hasMore: false }) };
    }
    if (u.includes('/api/release-download')) {
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
    }
    if (u.includes('/api/release-cache')) {
      return { ok: true, status: 200, json: async () => ({ success: true, files: [] }) };
    }
    if (u.includes('/api/check-release')) {
      return { ok: true, status: 200, json: async () => ({ success: true, currentVersion: '2.38.0', releaseVersion: '2.38.0.1', latestVersion: '2.38.0.1', hasUpdate: false }) };
    }
    if (u.includes('/api/logs')) {
      return { ok: true, status: 200, json: async () => ({ logs: [] }) };
    }
    return { ok: true, status: 200, json: async () => ({ success: true }) };
  };

  const ctx = {
    console,
    document: doc,
    localStorage,
    location: { protocol: 'http:', origin: 'http://127.0.0.1:3388' },
    navigator: {},
    innerWidth: 1200,
    matchMedia: () => mediaObj,
    fetch: fetchImpl || defaultFetch,
    AbortController,
    URLSearchParams,
    Map, Set, WeakMap, Promise, Date, Number, String, Boolean, Array, JSON, Math, RegExp, Error, TypeError,
    encodeURIComponent,
    requestAnimationFrame: (fn) => { fn(); return 1; },
    setTimeout: (fn, ms) => { const id = timers.length + 1; timers.push({ id, fn, ms, cleared: false }); return id; },
    clearTimeout: (id) => { const t = timers.find(x => x.id === id); if (t) t.cleared = true; },
    setInterval: (fn, ms) => { const id = nextIntervalId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval: (id) => { intervals.delete(id); },
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (windowListeners.has(type)) windowListeners.get(type).delete(fn);
    },
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.createContext(ctx);
  const scripts = [...INDEX_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2, 'index.html 应包含首屏防闪烁主题脚本与主交互脚本');
  vm.runInContext(scripts[0][1], ctx, { filename: 'index-head.js' });
  vm.runInContext(scripts[1][1], ctx, { filename: 'index-main.js' });

  return { ctx, doc, localStorage, mediaObj, timers, intervals, windowListeners };
}

async function flushMicrotasks(rounds = 8) {
  for (let i = 0; i < rounds; i++) {
    await new Promise(r => setImmediate(r));
  }
}

test('静态安全与基线契约：零外链、零动态 innerHTML、保留 CSRF/版本号、移除旧批处理名与第三态残余', () => {
  assert.equal(INDEX_HTML.includes('\r\n'), false, 'index.html 应保持纯 LF 换行');
  assert.equal(/fonts\.googleapis\.com/i.test(INDEX_HTML), false, '禁止引入 Google Fonts CDN');
  assert.equal(/<(?:script|link)\b[^>]+(?:src|href)="https?:\/\//i.test(INDEX_HTML), false, '禁止外部脚本或样式表 CDN');
  assert.equal(/\.innerHTML\s*=/.test(INDEX_HTML), false, '禁止使用 .innerHTML 赋值');
  assert.equal(/insertAdjacentHTML/.test(INDEX_HTML), false, '禁止使用 insertAdjacentHTML');
  assert.ok(INDEX_HTML.includes('<meta name="localizer-csrf" content="__LOCALIZER_CSRF_TOKEN__">'));
  assert.ok(INDEX_HTML.includes('X-Localizer-Token'));
  const localizeSrc = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf8');
  const relVerMatch = localizeSrc.match(/const RELEASE_VERSION = '([^']+)'/);
  assert.ok(relVerMatch && INDEX_HTML.includes(`控制中心 v${relVerMatch[1]}`), 'index.html 版本号应与 localize.js RELEASE_VERSION 一致');
  assert.ok(INDEX_HTML.includes('confirmModalQueue'));
  assert.ok(INDEX_HTML.includes('id="update-banner"'));
  assert.ok(INDEX_HTML.includes('triggerAutoRestore'));
  assert.ok(INDEX_HTML.includes('打开汉化控制中心.bat'));
  assert.equal(INDEX_HTML.includes('双击运行汉化.bat'), false, '旧批处理名应已全部替换为 打开汉化控制中心.bat');
  assert.equal(INDEX_HTML.includes('跟随系统'), false, '不应再保留令人困惑的「跟随系统」第三态按钮/提示文案');
  assert.equal(INDEX_HTML.includes('#i-auto'), false, '不应再保留半黑半白 #i-auto 第三态图标');
  assert.ok(INDEX_HTML.includes(':root[data-theme="dark"], body.dark'), '深色主题 CSS 变量应同时挂载在 :root[data-theme="dark"] 与 body.dark');
  assert.ok(INDEX_HTML.includes('color-scheme: light;') && INDEX_HTML.includes('color-scheme: dark;'), '应为浅色/深色模式显式声明 color-scheme');
  assert.ok(INDEX_HTML.includes('[hidden] { display: none !important; }'), '应确保 HTML hidden 属性不被 .btn display: inline-flex 覆盖');
  assert.equal(/localStorage\.setItem\(\s*['"]localizer_theme_mode/.test(INDEX_HTML), false, '主题切换不得持久化到 localStorage');
  assert.equal(/localStorage\.getItem\(\s*['"]localizer_theme_mode/.test(INDEX_HTML), false, '打开页面时不得读取旧的主题偏好');
});

test('主题默认行为：每次打开都跟随系统深浅色，并实时响应 prefers-color-scheme 变化', async () => {
  const { doc, localStorage, mediaObj } = createHarness({ osDark: false });
  await flushMicrotasks();

  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(doc.body.classList.contains('dark'), false);
  assert.equal(doc.getElementById('theme-ic').getAttribute('href'), '#i-dark');
  assert.equal(doc.getElementById('theme-btn').title, '切换为深色模式');
  assert.equal(doc.getElementById('theme-btn').getAttribute('aria-pressed'), 'false');
  assert.equal(localStorage.getItem('localizer_theme_mode'), null);

  // 未手动切换前，操作系统切换为深色应实时跟随
  mediaObj.setOsDark(true);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(doc.body.classList.contains('dark'), true);
  assert.equal(doc.getElementById('theme-ic').getAttribute('href'), '#i-light');
  assert.equal(doc.getElementById('theme-btn').title, '切换为浅色模式');
  assert.equal(doc.getElementById('theme-btn').getAttribute('aria-pressed'), 'true');
  assert.equal(localStorage.getItem('localizer_theme_mode'), null);

  // 切回浅色同样实时跟随
  mediaObj.setOsDark(false);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(doc.body.classList.contains('dark'), false);
});

for (const legacy of ['light', 'dark', 'system', 'garbage']) {
  for (const osDark of [true, false]) {
    test(`主题无视旧持久化值：localStorage 遗留 "${legacy}" + 系统${osDark ? '深色' : '浅色'} → 打开即跟随系统并清除遗留键`, async () => {
      const { doc, localStorage } = createHarness({
        osDark,
        initialStorage: { localizer_theme_mode: legacy },
      });
      await flushMicrotasks();
      const expected = osDark ? 'dark' : 'light';
      assert.equal(localStorage.getItem('localizer_theme_mode'), null, '旧版遗留的主题偏好应被清除');
      assert.equal(doc.documentElement.getAttribute('data-theme'), expected);
      assert.equal(doc.body.classList.contains('dark'), osDark);
      assert.equal(doc.getElementById('theme-ic').getAttribute('href'), osDark ? '#i-light' : '#i-dark');
    });
  }
}

test('主题切换不持久化：手动切换只作用于当前页面，重新打开仍跟随系统', async () => {
  const first = createHarness({ osDark: true });
  await flushMicrotasks();
  assert.equal(first.doc.documentElement.getAttribute('data-theme'), 'dark');

  // 监听所有写入：切换按钮不得以任何键名写入 localStorage
  const writes = [];
  const store = {};
  const realSet = first.localStorage.setItem;
  first.localStorage.setItem = (k, v) => { writes.push(String(k)); store[k] = String(v); return realSet.call(first.localStorage, k, v); };

  // 首次点击必须立刻从深色切为浅色，连点多次也一样
  first.ctx.toggleTheme();
  assert.equal(first.doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(first.doc.getElementById('snack-msg').textContent, '已切换为浅色模式');
  first.ctx.toggleTheme();
  first.ctx.toggleTheme();
  assert.equal(first.doc.documentElement.getAttribute('data-theme'), 'light');
  assert.deepEqual(writes, [], '切换按钮不得写入任何 localStorage 键');

  // 模拟「重新打开」：带上上一页写入过的全部存储（此处应为空）
  const reopened = createHarness({ osDark: true, initialStorage: store });
  await flushMicrotasks();
  assert.equal(reopened.doc.documentElement.getAttribute('data-theme'), 'dark', '重新打开必须回到系统外观');
});

test('主题手动切换后，系统外观变化仍会生效（系统变化优先）', async () => {
  const { ctx, doc, mediaObj } = createHarness({ osDark: false });
  await flushMicrotasks();
  ctx.toggleTheme();
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');

  mediaObj.setOsDark(true);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  mediaObj.setOsDark(false);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light', '系统切回浅色应覆盖此前的手动切换');
  assert.equal(doc.getElementById('theme-btn').title, '切换为深色模式');
});

test('主题纯净二态切换：同步生效、无 130ms 连点吞点击竞态、全程不写存储', async () => {
  const { ctx, doc, localStorage } = createHarness({ osDark: false });
  await flushMicrotasks();

  // 第 1 次点击：浅色 -> 深色（立即生效，无需等待定时器）
  ctx.toggleTheme();
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(doc.body.classList.contains('dark'), true);
  assert.equal(localStorage.getItem('localizer_theme_mode'), null);
  assert.equal(doc.getElementById('theme-ic').getAttribute('href'), '#i-light');
  assert.equal(doc.getElementById('theme-btn').title, '切换为浅色模式');
  assert.equal(doc.getElementById('snack-msg').textContent, '已切换为深色模式');

  // 紧接着立即连点第 2 次：深色 -> 浅色（不得被定时器竞态吞掉）
  ctx.toggleTheme();
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(doc.body.classList.contains('dark'), false);
  assert.equal(localStorage.getItem('localizer_theme_mode'), null);
  assert.equal(doc.getElementById('theme-ic').getAttribute('href'), '#i-dark');
  assert.equal(doc.getElementById('theme-btn').title, '切换为深色模式');
  assert.equal(doc.getElementById('snack-msg').textContent, '已切换为浅色模式');

  // 紧接着第 3 次点击：浅色 -> 深色（绝无第三态）
  ctx.toggleTheme();
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(localStorage.getItem('localizer_theme_mode'), null);
  assert.equal(doc.getElementById('snack-msg').textContent, '已切换为深色模式');
});

test('左下角客户端状态卡与 Hero 按钮：运行中显示「打开窗口」+关闭按钮，未运行显示「启动客户端」，断连时禁用并给出重试', async () => {
  let mockRunning = true;
  let mockOffline = false;
  const { ctx, doc } = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (mockOffline) throw new TypeError('Failed to fetch');
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: mockRunning,
            asarPath: 'C:\\Antigravity\\resources\\app.asar',
            platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.38.0', isLocalized: true, isUpdateOverwritten: false,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/releases')) return { ok: true, status: 200, json: async () => ({ success: true, releases: [], page: 1, hasMore: false }) };
      if (u.includes('/api/release-download')) return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
      if (u.includes('/api/release-cache')) return { ok: true, status: 200, json: async () => ({ success: true, files: [] }) };
      if (u.includes('/api/logs')) return { ok: true, status: 200, json: async () => ({ logs: [] }) };
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
  });
  await flushMicrotasks();

  // 1. 运行中状态
  assert.equal(doc.getElementById('rail-state').textContent, '客户端运行中');
  assert.equal(doc.getElementById('rail-ver').textContent, 'Antigravity v2.38.0');
  assert.equal(doc.getElementById('btn-launch-txt').textContent, '打开窗口');
  assert.equal(doc.getElementById('btn-launch').disabled, false);
  assert.equal(doc.getElementById('btn-rail-stop').hidden, false);
  const heroBtnsRunning = doc.getElementById('hero-actions').children.map(b => b.textContent);
  assert.equal(heroBtnsRunning[0], '打开 Antigravity 窗口');

  // 2. 已关闭状态
  mockRunning = false;
  await ctx.updateStatus();
  assert.equal(doc.getElementById('rail-state').textContent, '客户端已关闭');
  assert.equal(doc.getElementById('btn-launch-txt').textContent, '启动客户端');
  assert.equal(doc.getElementById('btn-rail-stop').hidden, true);
  const heroBtnsStopped = doc.getElementById('hero-actions').children.map(b => b.textContent);
  assert.equal(heroBtnsStopped[0], '启动 Antigravity');

  // 3. 断连状态
  mockOffline = true;
  await ctx.updateStatus();
  assert.equal(doc.getElementById('rail-state').textContent, '服务未连接');
  assert.equal(doc.getElementById('btn-launch').disabled, true);
  assert.equal(doc.getElementById('btn-rail-stop').hidden, true);
  assert.ok(doc.getElementById('hero-desc').textContent.includes('打开汉化控制中心.bat'));
  assert.equal(doc.getElementById('hero-actions').children[0].textContent, '重试连接');
});

test('PR #136 联动：web-fallback 网页通道提示与 API 403 限流报错在首页与版本页完整呈现', async () => {
  // 场景 A: web-fallback 成功
  const harnessWeb = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/releases')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, source: 'web-fallback', page: 1, hasMore: false,
            releases: [{
              id: 888001, tag: 'v2.38.0.1', name: 'Antigravity 汉化 v2.38.0.1',
              publishedAt: '2026-12-06T00:00:00Z', prerelease: false,
              releaseUrl: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.38.0.1',
              body: '- 支持 GitHub API 403 网页通道自动降级',
              asset: { name: 'app.asar.ready', size: 10485760, sha256: null }
            }]
          })
        };
      }
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1', installedPackageVersion: '2.38.0',
            isLocalized: true, isUpdateOverwritten: false, patchAvailable: false, patchVersion: null, patchIsMatch: false
          })
        };
      }
      if (u.includes('/api/release-download')) return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
      if (u.includes('/api/release-cache')) return { ok: true, status: 200, json: async () => ({ success: true, files: [] }) };
      return { ok: true, status: 200, json: async () => ({ success: true, logs: [] }) };
    }
  });
  await flushMicrotasks();

  const srcBanner = harnessWeb.doc.getElementById('release-source-banner');
  assert.equal(srcBanner.hidden, false, 'web-fallback 模式应在版本页展示网页通道提示条');
  assert.ok(srcBanner.textContent.includes('网页通道') && srcBanner.textContent.includes('GITHUB_TOKEN'));
  assert.equal(harnessWeb.doc.getElementById('b-ver').textContent, 'v2.38.0.1');
  assert.equal(harnessWeb.doc.getElementById('summary-tag').textContent, 'v2.38.0.1');
  assert.equal(harnessWeb.doc.getElementById('rel-list').children.length, 1);

  // 场景 B: GitHub API 403 限流彻底失败，首页不能卡死在「正在获取…」
  const rateLimitMsg = 'GitHub API 触发访问限流（HTTP 403，预计 22:30:00 重置），请切换代理节点、配置 GITHUB_TOKEN 或稍后重试';
  const harnessErr = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/releases')) {
        return { ok: false, status: 502, json: async () => ({ success: false, error: rateLimitMsg }) };
      }
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1', installedPackageVersion: '2.38.0',
            isLocalized: true, isUpdateOverwritten: false, patchAvailable: false, patchVersion: null, patchIsMatch: false
          })
        };
      }
      if (u.includes('/api/release-download')) return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
      if (u.includes('/api/release-cache')) return { ok: true, status: 200, json: async () => ({ success: true, files: [] }) };
      return { ok: true, status: 200, json: async () => ({ success: true, logs: [] }) };
    }
  });
  await flushMicrotasks();

  assert.equal(harnessErr.doc.getElementById('release-list-error').hidden, false);
  assert.equal(harnessErr.doc.getElementById('release-list-error').textContent, rateLimitMsg);
  assert.equal(harnessErr.doc.getElementById('b-ver').textContent, 'API 限流');
  assert.equal(harnessErr.doc.getElementById('summary-tag').textContent, '访问受限');
  assert.ok(harnessErr.doc.getElementById('summary-list').textContent.includes('GITHUB_TOKEN'));
});

test('交互边界：空自定义路径不误报服务断连、串行确认弹窗队列有序执行、setButtonLoading 重入安全', async () => {
  const { ctx, doc } = createHarness();
  await flushMicrotasks();

  // 1. 空自定义路径点击重新检测：应提示填写目录，而非误报「服务未响应」
  doc.getElementById('chk-default-path').checked = false;
  doc.getElementById('input-custom-path').value = '';
  await ctx.manualDetectPath();
  assert.equal(doc.getElementById('snack-msg').textContent, '请先填写自定义安装目录');

  // 2. 串行确认弹窗队列：两个并发调用严格按顺序弹出与结算
  const p1 = ctx.showConfirm('确认一', '第一个确认弹窗', '同意一');
  const p2 = ctx.showConfirm('确认二', '第二个确认弹窗', '同意二');
  await flushMicrotasks();
  assert.equal(doc.getElementById('modal-overlay').classList.contains('active'), true);
  assert.equal(doc.getElementById('modal-title-text').textContent, '确认一');
  assert.equal(doc.getElementById('modal-btn-confirm').textContent, '同意一');

  doc.getElementById('modal-btn-confirm').dispatchClick();
  const r1 = await p1;
  assert.equal(r1, true);

  await flushMicrotasks();
  assert.equal(doc.getElementById('modal-overlay').classList.contains('active'), true);
  assert.equal(doc.getElementById('modal-title-text').textContent, '确认二');
  doc.getElementById('modal-btn-cancel').dispatchClick();
  const r2 = await p2;
  assert.equal(r2, false);
  assert.equal(doc.getElementById('modal-overlay').classList.contains('active'), false);

  // 3. setButtonLoading 重入安全（使用 WeakMap 恢复原始 DOM 节点，零 innerHTML）
  const btn = doc.getElementById('btn-detect');
  assert.equal(btn.textContent, '重新检测');
  ctx.setButtonLoading('btn-detect', true, '加载中1');
  ctx.setButtonLoading('btn-detect', true, '加载中2');
  assert.equal(btn.disabled, true);
  ctx.setButtonLoading('btn-detect', false);
  assert.equal(btn.disabled, false);
  assert.equal(btn.textContent, '重新检测');

  // 4. 三视图切换与筛选器复位
  ctx.switchTab('releases', { filter: 'cached', interactive: true });
  assert.equal(doc.getElementById('view-releases').classList.contains('active'), true);
  assert.equal(doc.getElementById('rf-cached').getAttribute('aria-pressed'), 'true');
  assert.equal(doc.getElementById('rf-all').getAttribute('aria-pressed'), 'false');
  ctx.switchTab('releases', { filter: 'all', interactive: true });
  assert.equal(doc.getElementById('rf-all').getAttribute('aria-pressed'), 'true');
  assert.equal(doc.getElementById('rf-cached').getAttribute('aria-pressed'), 'false');
  ctx.switchTab('tools', { interactive: true });
  assert.equal(doc.getElementById('view-tools').classList.contains('active'), true);
  assert.equal(doc.getElementById('view-home').classList.contains('active'), false);
});

test('增量日志轮询 (?since=&gen=)、清屏与后台标签页暂停/恢复轮询', async () => {
  const seenLogUrls = [];
  let reply = { logs: ['[10:00:00] 初始化完成'], nextSeq: 1, generation: 1, reset: false };
  const { ctx, doc, intervals } = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/logs')) {
        seenLogUrls.push(u);
        return { ok: true, status: 200, json: async () => reply };
      }
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1', installedPackageVersion: '2.38.0',
            isLocalized: true, isUpdateOverwritten: false, patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/releases')) return { ok: true, status: 200, json: async () => ({ success: true, releases: [], page: 1, hasMore: false }) };
      if (u.includes('/api/release-download')) return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
      if (u.includes('/api/release-cache')) return { ok: true, status: 200, json: async () => ({ success: true, files: [] }) };
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
  });
  await flushMicrotasks();

  const consoleEl = doc.getElementById('console');
  assert.equal(consoleEl.children.length, 1);
  assert.equal(consoleEl.children[0].textContent, '[10:00:00] 初始化完成');
  const firstLineNode = consoleEl.children[0];

  // 1. 增量追加新日志：必须携带 since=1&gen=1，且不销毁既有 DOM 节点
  reply = { logs: ['[10:00:02] 汉化成功'], nextSeq: 2, generation: 1, reset: false };
  await ctx.fetchLogs();
  assert.ok(seenLogUrls.some(u => u.includes('/api/logs?since=1&gen=1')));
  assert.equal(consoleEl.children.length, 2);
  assert.equal(consoleEl.children[0], firstLineNode, '增量追加不应销毁原有日志节点');
  assert.equal(consoleEl.children[1].textContent, '[10:00:02] 汉化成功');

  // 2. 客户端清屏后拉取新日志仅追加后续条目
  ctx.clearLogs();
  assert.equal(consoleEl.children.length, 1);
  reply = { logs: ['[10:00:05] 清屏后新日志'], nextSeq: 3, generation: 1, reset: false };
  await ctx.fetchLogs();
  assert.equal(consoleEl.children.length, 1);
  assert.equal(consoleEl.children[0].textContent, '[10:00:05] 清屏后新日志');

  // 3. 后台标签页隐藏时停止轮询，切回可见时立即恢复
  assert.equal(intervals.size > 0, true);
  doc.hidden = true;
  doc.visibilityState = 'hidden';
  [...doc._listeners.get('visibilitychange')].forEach(fn => fn());
  assert.equal(intervals.size, 0, '页面隐藏时应暂停日志轮询定时器');

  doc.hidden = false;
  doc.visibilityState = 'visible';
  reply = { logs: ['[10:00:08] 新工作流开始'], nextSeq: 1, generation: 2, reset: true };
  [...doc._listeners.get('visibilitychange')].forEach(fn => fn());
  await flushMicrotasks();
  assert.equal(intervals.size > 0, true, '页面恢复可见时应重新启动轮询定时器');
  assert.equal(consoleEl.children[0].textContent, '[10:00:08] 新工作流开始');
});

test('/api/logs 使用进程级唯一 generation 且在 since > logSeq 或 generation 失配时触发 reset', async t => {
  const http = require('node:http');
  const { server } = require('../localize');
  assert.ok(server, 'localize.js 应导出 server');

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });
  t.after(() => new Promise(resolve => server.close(() => resolve())));

  const { port } = server.address();
  const getJson = (urlPath) => new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port, path: urlPath }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(body) }));
    });
    req.on('error', reject);
  });

  const initial = await getJson('/api/logs');
  assert.equal(initial.status, 200);
  assert.equal(initial.data.reset, false);
  assert.ok(Number.isInteger(initial.data.generation) && initial.data.generation > 1000000, 'logGeneration 应为进程级唯一值而非硬编码 1');

  const { nextSeq, generation } = initial.data;

  // 1. 正常增量拉取（无新日志）
  const same = await getJson(`/api/logs?since=${nextSeq}&gen=${generation}`);
  assert.equal(same.status, 200);
  assert.equal(same.data.reset, false);
  assert.deepEqual(same.data.logs, []);

  // 2. 重启后客户端 since > logSeq：必须触发 reset: true 并返回当前全量日志
  const ahead = await getJson(`/api/logs?since=${nextSeq + 50}&gen=${generation}`);
  assert.equal(ahead.status, 200);
  assert.equal(ahead.data.reset, true);
  assert.deepEqual(ahead.data.logs, initial.data.logs);

  // 3. generation 失配（如旧进程 gen=1）：必须触发 reset: true
  const staleGen = await getJson(`/api/logs?since=0&gen=1`);
  assert.equal(staleGen.status, 200);
  assert.equal(staleGen.data.reset, true);
});

test('核心修复：控制中心 v2.38.0.1 + 已装 v2.39.0 汉化补丁时，不误报新版补丁、不显示残留安装条（双顺序到达）', async () => {
  const hash239 = '7cb8873dbaa7cac4635c491f487178992e837d8cd93c85d1d08c531dacb15bbb';
  const cacheId239 = `release-v2.39.0-179650333386478-${hash239}`;

  for (const delayDownloadMs of [0, 30]) {
    const { ctx, doc, timers } = createHarness({
      fetchImpl: async (url) => {
        const u = String(url);
        if (u.includes('/api/status')) {
          return {
            ok: true, status: 200,
            json: async () => ({
              isInstalled: true, hasBackup: true, isRunning: true,
              asarPath: 'C:\\Antigravity\\resources\\app.asar',
              platform: 'win32', defaultUsername: 'Tester',
              currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
              installedPackageVersion: '2.39.0', isLocalized: true, isUpdateOverwritten: false,
              installedSha256: hash239, installedReleaseTag: 'v2.39.0', installedCacheId: cacheId239,
              patchAvailable: false, patchVersion: null, patchIsMatch: false,
            })
          };
        }
        if (u.includes('/api/release-download')) {
          if (delayDownloadMs) await new Promise(r => setTimeout(r, delayDownloadMs));
          return {
            ok: true, status: 200,
            json: async () => ({
              success: true,
              download: {
                status: 'completed', releaseId: 179650333386478, tag: 'v2.39.0',
                filename: 'app.asar.ready', cacheId: cacheId239,
                receivedBytes: 9266012, totalBytes: 9266012, percent: 100,
                path: `C:\\default\\downloads\\${cacheId239}\\app.asar.ready`,
                sha256: hash239, verified: true, error: ''
              }
            })
          };
        }
        if (u.includes('/api/release-cache')) {
          return {
            ok: true, status: 200,
            json: async () => ({
              success: true,
              files: [{
                cacheId: cacheId239, releaseId: 179650333386478, tag: 'v2.39.0',
                filename: 'app.asar.ready', size: 9266012, modified: false,
                path: `C:\\default\\downloads\\${cacheId239}\\app.asar.ready`,
                sha256: hash239, downloadedAt: '2026-12-09T10:39:21.472Z'
              }]
            })
          };
        }
        if (u.includes('/api/releases')) {
          return {
            ok: true, status: 200,
            json: async () => ({
              success: true, page: 1, hasMore: false,
              releases: [{
                id: 179650333386478, tag: 'v2.39.0', name: 'Antigravity v2.39.0',
                publishedAt: '2026-12-09T00:00:00Z', prerelease: false,
                releaseUrl: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.39.0',
                body: '- 适配 v2.39.0',
                asset: { name: 'app.asar.ready', size: 9266012, sha256: hash239 }
              }]
            })
          };
        }
        if (u.includes('/api/check-release')) {
          return {
            ok: true, status: 200,
            json: async () => ({
              success: true, currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
              latestVersion: '2.39.0', hasUpdate: false, patchHasUpdate: false,
              controlCenterHasUpdate: true, installedPackageVersion: '2.39.0', installedReleaseTag: 'v2.39.0'
            })
          };
        }
        return { ok: true, status: 200, json: async () => ({ success: true, logs: [] }) };
      }
    });

    await flushMicrotasks();
    if (delayDownloadMs) await new Promise(r => setTimeout(r, delayDownloadMs + 15));
    for (const t of timers) {
      if (!t.cleared && t.ms === 1200) t.fn();
    }
    await flushMicrotasks();

    assert.equal(doc.getElementById('hero').dataset.tone, 'ok');
    assert.equal(doc.getElementById('hero-title').textContent, '中文补丁已生效');
    assert.ok(doc.getElementById('hero-desc').textContent.includes('v2.39.0'));
    assert.equal(doc.getElementById('nav-dot').hidden, true, '已安装最新适配补丁时不应点亮「版本与补丁」蓝点');
    assert.equal(doc.getElementById('version-display').textContent, '控制中心 v2.38.0.1（新版 v2.39.0）');
    assert.equal(doc.getElementById('install-flow').hidden, true, '刷新后不应再次弹出已安装完成的下载条');
    assert.equal(doc.getElementById('btn-install-cached').hidden, true);
    assert.equal(doc.getElementById('b-ver-sub').textContent, '当前已安装 · 点击切换');

    const relCard = doc.getElementById('rel-list').children[0];
    assert.ok(relCard.textContent.includes('当前已安装'));
    const relBtns = relCard.querySelectorAll('button');
    const installedBtn = relBtns.find(b => b.textContent === '已安装');
    assert.ok(installedBtn && installedBtn.disabled === true, '已安装版本按钮应显示「已安装」并禁用');
    assert.equal(ctx.releaseWriteBusy(), false);
  }
});

test('同客户端热修补丁 (v2.39.0 -> v2.39.0.1) 与跨版本新补丁 (v2.38.0 vs v2.39.0) 分离判定', async () => {
  const hashOld = 'a'.repeat(64);
  const hashHotfix = 'b'.repeat(64);
  const hashNext = 'c'.repeat(64);

  let installedHash = hashOld;
  let installedTag = 'v2.39.0';
  const { ctx: ctxA, doc: docA, timers: timersA } = createHarness({
    fetchImpl: async (url, opts = {}) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.39.0', isLocalized: true, isUpdateOverwritten: false,
            installedSha256: installedHash, installedReleaseTag: installedTag,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/release-install') && opts.method === 'POST') {
        installedHash = hashHotfix;
        installedTag = 'v2.39.0.1';
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true,
            installed: { tag: 'v2.39.0.1', asarPath: 'C:\\Antigravity\\resources\\app.asar', backupPath: 'C:\\bak', sha256: hashHotfix, skipped: false }
          })
        };
      }
      if (u.includes('/api/releases')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, page: 1, hasMore: false,
            releases: [{
              id: 202, tag: 'v2.39.0.1', name: 'Hotfix', publishedAt: '2026-12-10T00:00:00Z', prerelease: false,
              releaseUrl: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.39.0.1',
              body: '- 热修', asset: { name: 'app.asar.ready', size: 1000, sha256: hashHotfix }
            }]
          })
        };
      }
      if (u.includes('/api/release-cache')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true,
            files: [{
              cacheId: `release-v2.39.0.1-202-${hashHotfix}`, releaseId: 202, tag: 'v2.39.0.1',
              filename: 'app.asar.ready', size: 1000, modified: false,
              path: 'C:\\cache\\app.asar.ready', sha256: hashHotfix, downloadedAt: '2026-12-10T00:00:00Z'
            }]
          })
        };
      }
      if (u.includes('/api/check-release')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            latestVersion: '2.39.0.1', hasUpdate: installedTag !== 'v2.39.0.1',
            patchHasUpdate: installedTag !== 'v2.39.0.1', controlCenterHasUpdate: true
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' }, logs: [] }) };
    }
  });
  await flushMicrotasks();
  for (const t of timersA) if (!t.cleared && t.ms === 1200) t.fn();
  await flushMicrotasks();

  assert.equal(docA.getElementById('hero').dataset.tone, 'update');
  assert.equal(docA.getElementById('hero-title').textContent, '发现新版补丁 v2.39.0.1');
  assert.equal(docA.getElementById('nav-dot').hidden, false);
  assert.equal(docA.getElementById('hero-actions').children[0].textContent, '安装更新 v2.39.0.1');

  const installPromise = ctxA.installReleaseCache({
    cacheId: `release-v2.39.0.1-202-${hashHotfix}`, tag: 'v2.39.0.1', path: 'C:\\cache\\app.asar.ready'
  });
  await flushMicrotasks();
  docA.getElementById('modal-btn-confirm').dispatchClick();
  await installPromise;
  await flushMicrotasks();

  assert.equal(docA.getElementById('hero').dataset.tone, 'ok');
  assert.equal(docA.getElementById('hero-title').textContent, '中文补丁已生效');
  assert.equal(docA.getElementById('nav-dot').hidden, true);
  assert.equal(docA.getElementById('version-display').textContent, '控制中心 v2.38.0.1（新版 v2.39.0.1）');

  const { doc: docB, timers: timersB } = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.38.0', isLocalized: true, isUpdateOverwritten: false,
            installedSha256: hashOld, installedReleaseTag: 'v2.38.0.1',
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/releases')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, page: 1, hasMore: false,
            releases: [{
              id: 301, tag: 'v2.39.0', name: 'v2.39.0', publishedAt: '2026-12-09T00:00:00Z', prerelease: false,
              releaseUrl: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.39.0',
              body: '- 2.39.0', asset: { name: 'app.asar.ready', size: 1000, sha256: hashNext }
            }]
          })
        };
      }
      if (u.includes('/api/check-release')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            latestVersion: '2.39.0', hasUpdate: false, patchHasUpdate: false, controlCenterHasUpdate: true
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' }, files: [], logs: [] }) };
    }
  });
  await flushMicrotasks();
  for (const t of timersB) if (!t.cleared && t.ms === 1200) t.fn();
  await flushMicrotasks();

  assert.equal(docB.getElementById('hero').dataset.tone, 'ok');
  assert.equal(docB.getElementById('hero-title').textContent, '中文补丁已生效');
  assert.ok(docB.getElementById('hero-desc').textContent.includes('适配新版客户端'));
  assert.equal(docB.getElementById('nav-dot').hidden, true);
  const relCardB = docB.getElementById('rel-list').children[0];
  assert.ok(relCardB.textContent.includes('仅适配 v2.39.0'));
  const relBtnTextsB = relCardB.querySelectorAll('button').map(b => b.textContent);
  assert.equal(relBtnTextsB.includes('下载并安装'), false, '不兼容客户端的版本卡片不得提供「下载并安装」');
  assert.equal(relBtnTextsB.includes('仅下载'), true);
});

test('未汉化客户端仅推荐兼容版本，且无匹配版本时不渲染无效安装按钮', async () => {
  const hash238 = 'd'.repeat(64);
  const hash239 = 'e'.repeat(64);
  let clientVer = '2.38.0';
  const { ctx, doc } = createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: false, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: clientVer, isLocalized: false, isUpdateOverwritten: true,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/releases')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, page: 1, hasMore: false,
            releases: [
              { id: 2, tag: 'v2.39.0', name: 'v2.39.0', publishedAt: '2026-12-09T00:00:00Z', prerelease: false, releaseUrl: '', body: '', asset: { name: 'app.asar.ready', size: 1000, sha256: hash239 } },
              { id: 1, tag: 'v2.38.0.1', name: 'v2.38.0.1', publishedAt: '2026-12-06T00:00:00Z', prerelease: false, releaseUrl: '', body: '', asset: { name: 'app.asar.ready', size: 1000, sha256: hash238 } }
            ]
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' }, files: [], logs: [] }) };
    }
  });
  await flushMicrotasks();
  assert.equal(doc.getElementById('hero-actions').children[0].textContent, '下载并安装 v2.38.0.1');

  clientVer = '2.40.0';
  await ctx.updateStatus();
  assert.deepEqual(doc.getElementById('hero-actions').children.map(b => b.textContent), ['选择版本']);
});

test('步骤条状态机、dismissInstallFlow 通知后端、跨版本缓存隔离与还原清理', async () => {
  const hashA = '1'.repeat(64);
  const hashB = '2'.repeat(64);
  const cacheIdA = `release-v2.39.0-1-${hashA}`;
  const cacheIdB = `release-v2.39.0.1-2-${hashB}`;
  const deleteDownloadCalls = [];
  let clientLocalized = true;
  let installedHash = hashA;

  const { ctx, doc } = createHarness({
    fetchImpl: async (url, opts = {}) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.39.0', isLocalized: clientLocalized, isUpdateOverwritten: !clientLocalized,
            installedSha256: clientLocalized ? installedHash : '0'.repeat(64),
            installedReleaseTag: clientLocalized ? (installedHash === hashB ? 'v2.39.0.1' : 'v2.39.0') : null,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/release-download') && opts.method === 'DELETE') {
        deleteDownloadCalls.push(u);
        return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' } }) };
      }
      if (u.includes('/api/release-install') && opts.method === 'POST') {
        installedHash = hashB;
        clientLocalized = true;
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true,
            installed: { tag: 'v2.39.0.1', asarPath: 'C:\\Antigravity\\resources\\app.asar', backupPath: 'C:\\bak', sha256: hashB, skipped: false }
          })
        };
      }
      if (u.includes('/api/restore') && opts.method === 'POST') {
        clientLocalized = false;
        return { ok: true, status: 200, json: async () => ({ success: true, logs: [] }) };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' }, releases: [], files: [], logs: [] }) };
    }
  });
  await flushMicrotasks();

  ctx.renderReleaseDownload({ status: 'downloading', tag: 'v2.39.0.1', receivedBytes: 50, totalBytes: 100, percent: 50 });
  assert.equal(doc.getElementById('st-1').classList.contains('active'), true);
  assert.equal(doc.getElementById('st-2').classList.contains('done'), false);

  ctx.renderReleaseDownload({
    status: 'completed', tag: 'v2.39.0.1', cacheId: cacheIdB,
    receivedBytes: 100, totalBytes: 100, percent: 100, sha256: hashB, verified: true, path: 'C:\\b'
  });
  assert.equal(doc.getElementById('st-1').classList.contains('done'), true);
  assert.equal(doc.getElementById('st-2').classList.contains('done'), true, '下载校验通过后第 2 步应为绿色完成态');
  assert.equal(doc.getElementById('st-3').classList.contains('active'), false);
  assert.equal(doc.getElementById('btn-install-cached').hidden, false);

  ctx.dismissInstallFlow();
  await flushMicrotasks();
  assert.equal(deleteDownloadCalls.length, 1);
  assert.equal(doc.getElementById('install-flow').hidden, true);

  ctx.renderReleaseDownload({ status: 'failed', tag: 'v2.39.0.1', error: '网络中断' });
  assert.equal(doc.getElementById('st-1').classList.contains('err'), true);

  ctx.renderReleaseDownload({
    status: 'completed', tag: 'v2.39.0', cacheId: cacheIdA,
    receivedBytes: 100, totalBytes: 100, percent: 100, sha256: hashA, verified: true, path: 'C:\\a'
  });
  const installB = ctx.installReleaseCache({ cacheId: cacheIdB, tag: 'v2.39.0.1', path: 'C:\\b' });
  await flushMicrotasks();
  assert.equal(doc.getElementById('hero-title').textContent, '正在安装 v2.39.0.1');
  doc.getElementById('modal-btn-confirm').dispatchClick();
  await installB;
  await flushMicrotasks();
  assert.equal(doc.getElementById('st-3').classList.contains('done'), true);
  assert.equal(doc.getElementById('btn-install-cached').hidden, true, '安装 B 完成后下方不得显示 A 的「安装已下载版本」按钮');

  const restoreP = ctx.restore();
  await flushMicrotasks();
  doc.getElementById('modal-btn-confirm').dispatchClick();
  await restoreP;
  await flushMicrotasks();
  assert.equal(doc.getElementById('install-flow').hidden, true);
  assert.equal(doc.getElementById('hero-title').textContent, '客户端尚未汉化');
});

test('边界状态：空自定义路径清理旧状态、断连全量禁用与自动重连恢复、triggerAutoRestore 防重入', async () => {
  let offline = false;
  let failReleasesAndCache = false;
  let autoRestoreCalls = 0;
  let resolveAutoRestore;

  const { ctx, doc } = createHarness({
    fetchImpl: async (url, opts = {}) => {
      const u = String(url);
      if (offline) throw new TypeError('Failed to fetch');
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.38.0', isLocalized: false, isUpdateOverwritten: true,
            patchAvailable: true, patchVersion: '2.38.0', patchIsMatch: true,
          })
        };
      }
      if (u.includes('/api/releases') || u.includes('/api/release-cache')) {
        if (failReleasesAndCache) return { ok: false, status: 500, json: async () => ({ success: false, error: '临时错误' }) };
        return { ok: true, status: 200, json: async () => ({ success: true, releases: [], files: [], page: 1, hasMore: false }) };
      }
      if (u.includes('/api/auto-restore') && opts.method === 'POST') {
        autoRestoreCalls++;
        return new Promise(resolve => { resolveAutoRestore = resolve; });
      }
      return { ok: true, status: 200, json: async () => ({ success: true, download: { status: 'idle' }, logs: ['[系统] ok'] }) };
    }
  });
  await flushMicrotasks();

  doc.getElementById('chk-default-path').checked = false;
  doc.getElementById('input-custom-path').value = '';
  const pathRes = await ctx.updateStatus();
  assert.equal(pathRes, 'missing_path');
  assert.equal(doc.getElementById('hero-title').textContent, '请填写自定义安装目录');
  assert.equal(doc.getElementById('rail-state').textContent, '等待配置路径');
  assert.equal(doc.getElementById('int-client').textContent, '未配置');
  assert.equal(doc.getElementById('update-banner').hidden, true);
  assert.equal(doc.getElementById('btn-localize').disabled, true);

  doc.getElementById('chk-default-path').checked = true;
  await ctx.updateStatus();
  assert.equal(doc.getElementById('btn-localize').disabled, false);

  const p1 = ctx.triggerAutoRestore();
  const p2 = ctx.triggerAutoRestore();
  await flushMicrotasks();
  assert.equal(autoRestoreCalls, 1, '并发点击一键恢复只允许发出 1 次请求');
  assert.equal(doc.getElementById('hero-actions').children[0].disabled, true);
  resolveAutoRestore({ ok: true, status: 200, json: async () => ({ success: true, result: { message: '已恢复' } }) });
  await Promise.all([p1, p2]);
  await flushMicrotasks();

  offline = true;
  await ctx.fetchLogs();
  assert.equal(doc.getElementById('activity-dot').classList.contains('err'), true);
  assert.equal(doc.getElementById('console-dot').classList.contains('err'), true);
  assert.equal(doc.getElementById('b-cache').textContent, '未连接');
  assert.equal(doc.getElementById('btn-localize').disabled, true);
  assert.equal(doc.getElementById('btn-kill').disabled, true);
  assert.equal(doc.getElementById('btn-cache').disabled, true);
  assert.equal(doc.getElementById('quick-cache').disabled, true);

  offline = false;
  failReleasesAndCache = true;
  await ctx.fetchLogs();
  await flushMicrotasks();
  assert.equal(doc.getElementById('activity-dot').classList.contains('err'), false);
  assert.equal(doc.getElementById('b-cache').textContent, '读取失败', '缓存读取失败时不应卡在「正在读取…」');
});

test('后端 HTTP 集成：/api/status 返回 installedSha256 与 installedReleaseTag，/api/check-release 精准分离补丁与控制中心更新', async (t) => {
  const http = require('node:http');
  const os = require('node:os');
  const crypto = require('node:crypto');
  const localizerApp = require('../localize');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-ui-http-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const resDir = path.join(tmpDir, 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  const asarPath = path.join(resDir, 'app.asar');
  const makeAsar = (ver, marker) => {
    const pkg = Buffer.from(JSON.stringify({ name: 'antigravity', version: ver, marker }), 'utf8');
    const hdr = Buffer.from(JSON.stringify({ files: { 'package.json': { size: pkg.length, offset: '0' } } }), 'utf8');
    const pad = (4 - (hdr.length % 4)) % 4;
    const hdrBuf = Buffer.concat([hdr, Buffer.alloc(pad)]);
    const pickle = Buffer.alloc(16);
    pickle.writeUInt32LE(4, 0);
    pickle.writeUInt32LE(hdrBuf.length + 8, 4);
    pickle.writeUInt32LE(hdrBuf.length + 4, 8);
    pickle.writeUInt32LE(hdr.length, 12);
    return Buffer.concat([pickle, hdrBuf, pkg]);
  };

  const localized299 = makeAsar('2.99.0', '// Antigravity 2.0 Chinese Localization Engine\n');
  fs.writeFileSync(asarPath, localized299);
  const expectedHash = crypto.createHash('sha256').update(localized299).digest('hex');

  const origCheckLatest = localizerApp.releaseManager.checkLatestRelease;
  const origListFiles = localizerApp.releaseManager.listFiles;
  localizerApp.releaseManager.listFiles = async () => [{
    cacheId: `release-v2.99.0-1-${expectedHash}`,
    releaseId: 1, tag: 'v2.99.0', filename: 'app.asar.ready',
    size: localized299.length, modified: false, path: asarPath,
    sha256: expectedHash, downloadedAt: '2026-12-09T00:00:00Z'
  }];
  let remoteTag = 'v2.99.0';
  localizerApp.releaseManager.checkLatestRelease = async () => ({
    tag: remoteTag, name: remoteTag,
    releaseUrl: `https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/${remoteTag}`,
    publishedAt: '2026-12-09T00:00:00Z', body: 'notes', source: 'api'
  });

  await new Promise(resolve => localizerApp.server.listen(0, '127.0.0.1', resolve));
  const port = localizerApp.server.address().port;
  t.after(async () => {
    localizerApp.releaseManager.checkLatestRelease = origCheckLatest;
    localizerApp.releaseManager.listFiles = origListFiles;
    await new Promise(resolve => localizerApp.server.close(resolve));
  });

  const getJson = (reqPath) => new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: reqPath, headers: { Host: `127.0.0.1:${port}` } }, res => {
      let body = '';
      res.on('data', c => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
    }).on('error', reject);
  });

  const qs = `useDefault=false&customPath=${encodeURIComponent(tmpDir)}`;
  const st = await getJson(`/api/status?${qs}`);
  assert.equal(st.status, 200);
  assert.equal(st.body.installedSha256, expectedHash);
  assert.equal(st.body.installedReleaseTag, 'v2.99.0');

  const chk1 = await getJson(`/api/check-release?${qs}`);
  assert.equal(chk1.body.controlCenterHasUpdate, true);
  assert.equal(chk1.body.patchHasUpdate, false);
  assert.equal(chk1.body.hasUpdate, false);
  assert.equal(chk1.body.installedReleaseTag, 'v2.99.0');

  remoteTag = 'v2.99.0.1';
  const chk2 = await getJson(`/api/check-release?${qs}`);
  assert.equal(chk2.body.patchHasUpdate, true);
  assert.equal(chk2.body.hasUpdate, true);

  remoteTag = 'v2.100.0';
  const chk3 = await getJson(`/api/check-release?${qs}`);
  assert.equal(chk3.body.controlCenterHasUpdate, true);
  assert.equal(chk3.body.patchHasUpdate, false);
  assert.equal(chk3.body.hasUpdate, false);

  // 未汉化客户端与缺失客户端不应把可安装补丁或新版脚本误报为 patchHasUpdate
  const unlocalized299 = makeAsar('2.99.0', 'official-english-asar');
  fs.writeFileSync(asarPath, unlocalized299);
  remoteTag = 'v2.99.0';
  const chkUnloc = await getJson(`/api/check-release?${qs}`);
  assert.equal(chkUnloc.body.patchHasUpdate, false);
  assert.equal(chkUnloc.body.hasUpdate, false);

  const missingQs = `useDefault=false&customPath=${encodeURIComponent(path.join(tmpDir, 'non-existent'))}`;
  const chkMissing = await getJson(`/api/check-release?${missingQs}`);
  assert.equal(chkMissing.body.patchHasUpdate, false);
  assert.equal(chkMissing.body.hasUpdate, false);
  assert.equal(chkMissing.body.controlCenterHasUpdate, true);
});

test('审核回归：孤立缓存卡片正确渲染状态徽章、哈希不一致时不误判已安装、retryConnection 不重复请求 /api/status', async () => {
  const hashInstalled = 'a'.repeat(64);
  const hashOther = 'b'.repeat(64);
  const cacheIdOther = `release-v2.39.0-99-${hashOther}`;
  let currentInstalledHash = hashOther;
  let statusCalls = 0;

  const { ctx, doc } = createHarness({
    fetchImpl: async (url, opts = {}) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        statusCalls++;
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled: true, hasBackup: true, isRunning: false,
            asarPath: 'C:\\Antigravity\\resources\\app.asar', platform: 'win32', defaultUsername: 'Tester',
            currentVersion: '2.38.0', releaseVersion: '2.38.0.1',
            installedPackageVersion: '2.39.0', isLocalized: true, isUpdateOverwritten: false,
            installedSha256: currentInstalledHash, installedReleaseTag: null,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/release-install') && opts.method === 'POST') {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true,
            installed: { tag: 'v2.39.0', asarPath: 'C:\\Antigravity\\resources\\app.asar', backupPath: 'C:\\bak', sha256: hashOther, skipped: false }
          })
        };
      }
      if (u.includes('/api/release-cache')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true,
            files: [
              {
                cacheId: cacheIdOther, releaseId: 99, tag: 'v2.39.0',
                filename: 'app.asar.ready', size: 1000, modified: false,
                path: 'C:\\cache\\other.ready', sha256: hashOther, downloadedAt: '2026-12-09T00:00:00Z'
              },
              {
                cacheId: `release-v2.38.0-88-${'c'.repeat(64)}`, releaseId: 88, tag: 'v2.38.0',
                filename: 'app.asar.ready', size: 1000, modified: true,
                path: 'C:\\cache\\broken.ready', sha256: 'c'.repeat(64), downloadedAt: '2026-12-08T00:00:00Z'
              }
            ]
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, releases: [], download: { status: 'idle' }, logs: [] }) };
    }
  });
  await flushMicrotasks();

  ctx.switchTab('releases', { filter: 'cached' });
  const cards = doc.getElementById('rel-list').children;
  assert.equal(cards.length, 2);
  assert.ok(cards[0].textContent.includes('v2.39.0') && cards[0].textContent.includes('当前已安装'));
  assert.ok(cards[1].textContent.includes('v2.38.0') && cards[1].textContent.includes('缓存异常'));

  const installP = ctx.installReleaseCache({ cacheId: cacheIdOther, tag: 'v2.39.0', path: 'C:\\cache\\other.ready' });
  await flushMicrotasks();
  doc.getElementById('modal-btn-confirm').dispatchClick();
  await installP;
  await flushMicrotasks();

  currentInstalledHash = hashInstalled;
  await ctx.updateStatus();
  const cardsAfter = doc.getElementById('rel-list').children;
  assert.ok(cardsAfter[0].textContent.includes('已缓存'));
  assert.equal(cardsAfter[0].textContent.includes('当前已安装'), false, '哈希不一致时即使 cacheId 曾安装过也不得误标「当前已安装」');

  statusCalls = 0;
  await ctx.retryConnection();
  await flushMicrotasks();
  assert.equal(statusCalls, 1, 'retryConnection 不应重复调用 /api/status');
});

test('边界文案自洽：未汉化与未检测到客户端不误报「发现新版补丁」或「已是最新」', async () => {
  const buildStatusEnv = ({ isInstalled, isLocalized, clientVer, releases, latestVersion, scriptVer = '2.39.0' }) => createHarness({
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/status')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            isInstalled, hasBackup: false, isRunning: false,
            asarPath: isInstalled ? 'C:\\Antigravity\\resources\\app.asar' : '',
            platform: 'win32', defaultUsername: 'Tester',
            currentVersion: scriptVer, releaseVersion: scriptVer,
            installedPackageVersion: isInstalled ? clientVer : null,
            isLocalized, isUpdateOverwritten: false,
            installedSha256: null, installedReleaseTag: null, installedCacheId: null,
            patchAvailable: false, patchVersion: null, patchIsMatch: false,
          })
        };
      }
      if (u.includes('/api/releases')) {
        return { ok: true, status: 200, json: async () => ({ success: true, releases, page: 1, hasMore: false, source: 'api' }) };
      }
      if (u.includes('/api/check-release')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            success: true, currentVersion: scriptVer, releaseVersion: scriptVer,
            latestVersion, hasUpdate: false, patchHasUpdate: false,
            controlCenterHasUpdate: latestVersion !== scriptVer,
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, files: [], download: { status: 'idle' }, logs: [] }) };
    }
  });

  // 场景 1：已安装未汉化 + 有适配补丁 -> 显示「可安装汉化补丁」，静默检查不弹窗，手动检查明确提示可安装
  const env1 = buildStatusEnv({
    isInstalled: true, isLocalized: false, clientVer: '2.39.0', latestVersion: '2.39.0',
    releases: [{ id: 1, tag: 'v2.39.0', name: 'v2.39.0', prerelease: false, publishedAt: '2026-12-09T00:00:00Z', body: '', asset: { size: 1000 } }]
  });
  await flushMicrotasks();
  assert.equal(env1.doc.getElementById('version-display').textContent, '可安装汉化补丁 v2.39.0（控制中心 v2.39.0）');
  assert.equal(env1.doc.getElementById('nav-dot').hidden, false);
  env1.doc.getElementById('snack-msg').textContent = '';
  await env1.ctx.checkReleaseUpdate(true);
  assert.equal(env1.doc.getElementById('snack-msg').textContent, '', '未汉化客户端静默检查不应弹出「发现新版补丁」');
  await env1.ctx.checkReleaseUpdate(false);
  assert.equal(env1.doc.getElementById('snack-msg').textContent, '检测到适配当前客户端的中文补丁 v2.39.0，可立即安装。');

  // 场景 2：已安装未汉化 + 暂无适配补丁 -> 手动检查不误报「已是最新可用版本」
  const env2 = buildStatusEnv({
    isInstalled: true, isLocalized: false, clientVer: '2.40.0', latestVersion: '2.39.0',
    releases: [{ id: 1, tag: 'v2.39.0', name: 'v2.39.0', prerelease: false, publishedAt: '2026-12-09T00:00:00Z', body: '', asset: { size: 1000 } }]
  });
  await flushMicrotasks();
  assert.equal(env2.doc.getElementById('nav-dot').hidden, true);
  await env2.ctx.checkReleaseUpdate(false);
  assert.equal(env2.doc.getElementById('snack-msg').textContent, '当前客户端尚未汉化，暂未发现适配当前版本的在线补丁');

  // 场景 3：未检测到客户端 + 脚本有新版 -> 顶部仅提示控制中心新版，手动检查不误报「已是最新」
  const env3 = buildStatusEnv({
    isInstalled: false, isLocalized: false, clientVer: null, latestVersion: '2.39.0', scriptVer: '2.38.0.1',
    releases: [{ id: 1, tag: 'v2.39.0', name: 'v2.39.0', prerelease: false, publishedAt: '2026-12-09T00:00:00Z', body: '', asset: { size: 1000 } }]
  });
  await flushMicrotasks();
  await env3.ctx.checkReleaseUpdate(true);
  assert.equal(env3.doc.getElementById('version-display').textContent, '控制中心 v2.38.0.1（新版 v2.39.0）');
  assert.equal(env3.doc.getElementById('nav-dot').hidden, true);
  await env3.ctx.checkReleaseUpdate(false);
  assert.equal(env3.doc.getElementById('snack-msg').textContent, '未检测到客户端；GitHub 最新版本为 v2.39.0');
});
