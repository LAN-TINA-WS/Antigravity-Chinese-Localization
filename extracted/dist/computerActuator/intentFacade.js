"use strict";
/**
 * @fileoverview Single-source shared 13-verb pure-background JS intent facade
 * (`script_contract_version = 2`, #16934 "Computer Use Two-Mode API").
 *
 * Used in three places with zero Node or Electron dependencies:
 *   1. `INTENT_FACADE_BUNDLE` as `scriptJail`'s `pageFacadeBundle` on Windows
 *      (with `facadeParam: 'desktop'`, `lockdownGlobals: true`,
 *      `drainPendingRpcs: true`).
 *   2. Embedded verbatim into `desktop-script/Bootstrap.swift` by
 *      `scripts/sync_intent_facade.js` (verified by `bootstrap_test.js` and
 *      `intentFacade.test.ts`).
 *   3. Imported directly (`createIntentFacade`, `parseAxTree`,
 *      `CANONICAL_ROLE_MAP`, `normalizeAxRole`, `normalizeIntentModifier`) by
 *      `intentMediator.ts` and agentless/frozen-JS test harnesses.
 *
 * Keep `INTENT_FACADE_TEMPLATE` ES2020-compatible, free of backticks, `${`,
 * and Swift raw-string sequences (`#"""`, `"""#`, `\#`, raw NUL).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTENT_FACADE_BUNDLE = exports.FOCUS_CLICK_ROLES = exports.SELECTION_ROLES = exports.CANONICAL_ROLE_MAP = exports.INTENT_RPC_METHODS = exports.INTENT_CONTRACT_VERSION = void 0;
exports.normalizeAxRole = normalizeAxRole;
exports.normalizeIntentModifier = normalizeIntentModifier;
exports.createIntentFacade = createIntentFacade;
exports.parseAxTree = parseAxTree;
/** Transient contract version for the 13-verb intent facade (removed post-cutover). */
exports.INTENT_CONTRACT_VERSION = 2;
/** Exact 13 orthogonal pure-background RPC method names (no aliases). */
exports.INTENT_RPC_METHODS = [
    'open',
    'openFile',
    'observe',
    'click',
    'focus',
    'type',
    'key',
    'scroll',
    'drag',
    'hover',
    'menu',
    'wait',
    'confirm',
];
/**
 * Canonical mapping from native macOS AX roles (`AX*`) and Windows UIA/MSAA
 * `RoleName` strings (`desktophelper_windows/uia.cc`, `msaa_walk_pure.cc`) to
 * lowercase OS-neutral role names. Unmapped roles normalize to
 * `rawRole.toLowerCase()`, and `node.rawRole` always preserves the original
 * native string read-only.
 *
 * Notable Windows UIA mappings:
 * - `Tab` (`UIA_TabControlTypeId`, container) -> `'tablist'` (NOT `'tab'`).
 * - `TabItem` (`UIA_TabItemControlTypeId`, item) -> `'tab'`.
 * - `Edit` -> `'textfield'`; `Document` -> `'document'` (NOT `'textarea'`,
 *   because UIA `Document` covers both WebView2/Chromium roots and editable
 *   RichEdit/Notepad bodies; `readonly` distinguishes read-only docs).
 * - `DataGrid` and `Table` -> `'table'`; `DataItem` -> `'row'`.
 * - `Hyperlink` -> `'link'`.
 */
// BEGIN_CANONICAL_ROLE_MAP
exports.CANONICAL_ROLE_MAP = {
    // Buttons & triggers
    AXButton: 'button',
    Button: 'button',
    AXMenuButton: 'menubutton',
    SplitButton: 'splitbutton',
    AXDisclosureTriangle: 'disclosure',
    AXColorWell: 'colorwell',
    // Text & documents
    AXTextField: 'textfield',
    AXSecureTextField: 'textfield',
    AXSearchField: 'textfield',
    Edit: 'textfield',
    AXTextArea: 'textarea',
    AXDocument: 'document',
    AXWebArea: 'document',
    Document: 'document',
    AXStaticText: 'text',
    Text: 'text',
    AXHeading: 'heading',
    // Toggles, radios & tabs
    AXCheckBox: 'checkbox',
    CheckBox: 'checkbox',
    AXSwitch: 'switch',
    AXRadioButton: 'radio',
    RadioButton: 'radio',
    AXRadioGroup: 'radiogroup',
    AXTab: 'tab',
    AXTabButton: 'tab',
    TabItem: 'tab',
    AXTabGroup: 'tablist',
    Tab: 'tablist',
    // Lists, tables & trees
    AXList: 'list',
    List: 'list',
    AXListItem: 'listitem',
    ListItem: 'listitem',
    AXTable: 'table',
    AXGrid: 'table',
    Table: 'table',
    DataGrid: 'table',
    AXRow: 'row',
    DataItem: 'row',
    AXColumn: 'column',
    AXCell: 'cell',
    AXGridCell: 'cell',
    AXOutline: 'tree',
    Tree: 'tree',
    AXOutlineRow: 'treeitem',
    AXTreeItem: 'treeitem',
    TreeItem: 'treeitem',
    Header: 'header',
    HeaderItem: 'headeritem',
    // Menus
    AXMenu: 'menu',
    Menu: 'menu',
    AXMenuBar: 'menubar',
    MenuBar: 'menubar',
    AXMenuItem: 'menuitem',
    AXMenuBarItem: 'menuitem',
    MenuItem: 'menuitem',
    // Pickers, ranges & scrolling
    AXComboBox: 'combobox',
    AXPopUpButton: 'combobox',
    ComboBox: 'combobox',
    AXSlider: 'slider',
    Slider: 'slider',
    AXIncrementor: 'spinbutton',
    AXStepper: 'spinbutton',
    Spinner: 'spinbutton',
    AXProgressIndicator: 'progressbar',
    AXBusyIndicator: 'progressbar',
    ProgressBar: 'progressbar',
    AXValueIndicator: 'thumb',
    Thumb: 'thumb',
    AXScrollArea: 'scrollarea',
    AXScrollBar: 'scrollbar',
    ScrollBar: 'scrollbar',
    Calendar: 'calendar',
    // Links, media & canvas
    AXLink: 'link',
    Hyperlink: 'link',
    AXImage: 'image',
    Image: 'image',
    AXCanvas: 'canvas',
    // Containers & chrome
    AXGroup: 'group',
    AXSplitGroup: 'group',
    Group: 'group',
    AXWindow: 'window',
    Window: 'window',
    AXDialog: 'dialog',
    AXSheet: 'dialog',
    AXPopover: 'dialog',
    AXDrawer: 'pane',
    AXLayoutArea: 'pane',
    AXBrowser: 'pane',
    Pane: 'pane',
    AXToolbar: 'toolbar',
    ToolBar: 'toolbar',
    AppBar: 'toolbar',
    AXHelpTag: 'tooltip',
    ToolTip: 'tooltip',
    StatusBar: 'statusbar',
    TitleBar: 'titlebar',
    AXSplitter: 'separator',
    Separator: 'separator',
    // Synthetic custom action & UIA custom control
    AXAction: 'action',
    Custom: 'custom',
};
/**
 * Canonical roles where a plain single left click tries `ax_select` before
 * `ax_press` and may retry after an idempotent no-op. Intentionally excludes
 * `'tablist'` (the tab container).
 */
exports.SELECTION_ROLES = new Set([
    'tab',
    'radio',
    'row',
    'listitem',
    'treeitem',
    'cell',
]);
/**
 * Canonical roles where `app.focus(ref)` may safely click in the background to
 * move focus without activating a button/toggle/link/menu/dropdown.
 */
exports.FOCUS_CLICK_ROLES = new Set([
    'textfield',
    'textarea',
    'document',
    'canvas',
]);
const ROLE_LOOKUP = Object.assign(Object.create(null), exports.CANONICAL_ROLE_MAP);
/** Normalizes a native macOS AX or Windows UIA role to its canonical lowercase name. */
function normalizeAxRole(rawRole) {
    const mapped = ROLE_LOOKUP[rawRole];
    return mapped !== undefined ? mapped : rawRole.toLowerCase();
}
/**
 * Normalizes a pointer/key modifier name, keeping `cmd` and `ctrl` distinct.
 * Returns `undefined` for unrecognized modifiers (including `win`/`globe`,
 * which are handled separately on `app.key` so the mediator can return
 * `KEY_DENIED`).
 */
function normalizeIntentModifier(raw) {
    switch (raw.trim().toLowerCase()) {
        case 'cmd':
        case 'command':
        case 'meta':
        case 'super':
            return 'cmd';
        case 'ctrl':
        case 'control':
            return 'ctrl';
        case 'alt':
        case 'option':
        case 'opt':
            return 'alt';
        case 'shift':
            return 'shift';
        case 'fn':
            return 'fn';
        default:
            return undefined;
    }
}
// BEGIN_INTENT_FACADE_TEMPLATE
const INTENT_FACADE_TEMPLATE = String.raw `(function createIntentFacade(init) {
  'use strict';
  if (!init || typeof init.callRpc !== 'function') {
    throw new TypeError('createIntentFacade requires {callRpc}');
  }
  const rawCallRpc = init.callRpc;
  const hasOwn = Object.prototype.hasOwnProperty;
  const callBind = Function.prototype.call.bind.bind(Function.prototype.call);
  const arrayPush = callBind(Array.prototype.push);
  const arrayShift = callBind(Array.prototype.shift);
  const arraySplice = callBind(Array.prototype.splice);
  const origSetProto = Object.setPrototypeOf;
  const origPromise = Promise;
  const promiseResolve = Promise.resolve.bind(Promise);
  const promiseReject = Promise.reject.bind(Promise);
  const promiseThen = callBind(Promise.prototype.then);
  const MAX_QUERY_RESULTS = 2000;
  const MAX_WALK = 100000;
  const MAX_SELECTOR_DEPTH = 16;
  const MAX_TEXT_RUNES = 2000;
  const MAX_CONFIRM_CATEGORY_CHARS = 64;
  const MAX_OPEN_FILE_BYTES = 1024;
  const MAX_MENU_ITEM_BYTES = 128;
  const MAX_HOLD_MS = 5000;
  const MAX_WAIT_MS = 5000;
  const MAX_POLL_TIMEOUT_MS = 10000;
  const DEFAULT_POLL_TIMEOUT_MS = 3000;
  const MIN_POLL_INTERVAL_MS = 50;
  const MAX_POLL_INTERVAL_MS = 5000;
  const DEFAULT_POLL_INTERVAL_MS = 200;
  const MAX_VIA_POINTS = 32;
  const MAX_SCROLL = 20;
  const MAX_UINT32 = 0xffffffff;
  const REF_ARG_RE = /^[A-Za-z0-9._:-]{1,64}$/;
  const NAME_RE = /^[A-Za-z0-9 _.:-]{1,64}$/;
  const LINE_RE = /^( *)((?:[A-Za-z0-9_-]+\.)?s\d+:e\d+) ([A-Za-z0-9_]+)([\s\S]*)$/;
  const BOUNDS_RE = /^@\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)\)$/;
  const HEX4_RE = /^[0-9A-Fa-f]{4}$/;
  const ROLE_MAP = Object.freeze(Object.assign(Object.create(null), __AGY_CANONICAL_ROLE_MAP__));
  const BOOL_FLAGS = Object.freeze([
    'secure', 'disabled', 'focused', 'selected',
    'checked', 'mixed', 'expanded', 'collapsed',
    'readonly', 'offscreen', 'custom',
  ]);
  const BOOL_FLAG_SET = Object.create(null);
  for (let i = 0; i < BOOL_FLAGS.length; i++) BOOL_FLAG_SET[BOOL_FLAGS[i]] = true;
  Object.freeze(BOOL_FLAG_SET);
  const QUERY_KEYS = Object.freeze([
    'ref', 'role', 'rawRole', 'label', 'id', 'value', 'valueText',
    'min', 'max', 'placeholder', 'action',
    'secure', 'disabled', 'focused', 'selected',
    'checked', 'mixed', 'expanded', 'collapsed',
    'readonly', 'offscreen', 'custom',
  ]);
  const noop = function () {};

  let DesktopError = init.DesktopError;
  if (typeof DesktopError !== 'function') {
    class IntentDesktopError extends Error {
      constructor(code, message) {
        super(String(message === undefined ? '' : message));
        this.code = String(code);
      }
    }
    // Define on the prototype before freezing so instances never assign 'name'
    // against a frozen Error.prototype.name.
    Object.defineProperty(IntentDesktopError.prototype, 'name', {value: 'DesktopError'});
    Object.freeze(IntentDesktopError.prototype);
    Object.freeze(IntentDesktopError);
    DesktopError = IntentDesktopError;
  }

  function invalid(msg) {
    return new DesktopError('INVALID_ARGUMENT', msg);
  }

  function wrapRpcError(err) {
    if (err instanceof DesktopError) return err;
    let code = 'ACTION_FAILED';
    let msg = '';
    if (err && typeof err === 'object') {
      try {
        if (typeof err.code === 'string' && err.code) code = err.code;
      } catch (_e) {}
      try {
        if (typeof err.message === 'string') msg = err.message;
      } catch (_e) {}
    } else if (err !== undefined && err !== null) {
      msg = String(err);
    }
    return new DesktopError(code, msg || 'RPC call failed');
  }

  // ---- single-in-flight RPC queue + drain hook

  const rpcQueue = origSetProto([], null);
  const idleWaiters = origSetProto([], null);
  let rpcActive = false;

  function isIdle() {
    return !rpcActive && rpcQueue.length === 0;
  }

  function flushIdle() {
    if (!isIdle() || idleWaiters.length === 0) return;
    const waiters = arraySplice(idleWaiters, 0, idleWaiters.length);
    for (let i = 0; i < waiters.length; i++) waiters[i]();
  }

  function pumpRpc() {
    if (rpcActive || rpcQueue.length === 0) return;
    rpcActive = true;
    const item = arrayShift(rpcQueue);
    let pending;
    try {
      pending = promiseResolve(rawCallRpc(item.method, item.params));
    } catch (e) {
      pending = promiseReject(e);
    }
    promiseThen(
      pending,
      function (val) {
        rpcActive = false;
        item.resolve(val === undefined ? null : val);
        pumpRpc();
        flushIdle();
      },
      function (err) {
        rpcActive = false;
        item.reject(wrapRpcError(err));
        pumpRpc();
        flushIdle();
      }
    );
  }

  function enqueueRpc(method, params) {
    const p = new origPromise(function (resolve, reject) {
      arrayPush(rpcQueue, {method: method, params: params, resolve: resolve, reject: reject});
      pumpRpc();
    });
    // Avoid unhandledRejection crashes on unawaited calls while keeping await p rejecting.
    promiseThen(p, undefined, noop);
    return p;
  }

  function drain() {
    if (isIdle()) return promiseResolve();
    return new origPromise(function (resolve) { arrayPush(idleWaiters, resolve); });
  }

  if (typeof init.registerDrain === 'function') {
    init.registerDrain(drain, isIdle);
  }

  function asyncCall(fn) {
    try {
      return promiseResolve(fn());
    } catch (e) {
      return promiseReject(e);
    }
  }

  // ---- validation helpers

  function utf8Length(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const lo = s.charCodeAt(i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) { n += 4; i++; }
        else n += 3;
      } else n += 3;
    }
    return n;
  }

  function countRunes(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const lo = s.charCodeAt(i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) i++;
      }
      n++;
    }
    return n;
  }

  function assertCleanUnicode(s, what) {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x20 || c === 0x7f || (c >= 0x80 && c <= 0x9f)) {
        throw invalid(what + ' must not contain NUL or control characters');
      }
      if (c >= 0xd800 && c <= 0xdbff) {
        const lo = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
        if (lo < 0xdc00 || lo > 0xdfff) {
          throw invalid(what + ' must contain valid Unicode scalars');
        }
        i++;
      } else if (c >= 0xdc00 && c <= 0xdfff) {
        throw invalid(what + ' must contain valid Unicode scalars');
      }
    }
  }

  function clean(obj) {
    const out = {};
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  }

  function checkOpts(opts, allowed, verb) {
    if (opts === undefined) return Object.create(null);
    if (!opts || typeof opts !== 'object' || Array.isArray(opts)) {
      throw invalid(verb + ' options must be a plain object');
    }
    const keys = Object.keys(opts);
    const out = Object.create(null);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (allowed.indexOf(k) < 0) {
        throw invalid(verb + ': unknown option "' + k + '"');
      }
      out[k] = opts[k];
    }
    return out;
  }

  function needNonEmptyString(v, what) {
    if (typeof v !== 'string' || v.length === 0) {
      throw invalid(what + ' must be a non-empty string');
    }
    return v;
  }

  function needNumber(v, what) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw invalid(what + ' must be a finite number');
    }
    return v === 0 ? 0 : v;
  }

  function needInt(v, what, lo, hi) {
    const n = needNumber(v, what);
    if (!Number.isInteger(n) || n < lo || n > hi) {
      throw invalid(what + ' must be an integer in ' + lo + '..' + hi);
    }
    return n === 0 ? 0 : n;
  }

  function optBool(v, what) {
    if (v === undefined) return undefined;
    if (typeof v !== 'boolean') throw invalid(what + ' must be a boolean');
    return v;
  }

  function optWindowId(v, allowZero) {
    if (v === undefined) return undefined;
    return needInt(v, 'windowId', allowZero ? 0 : 1, MAX_UINT32);
  }

  function optHoldMs(v) {
    if (v === undefined) return undefined;
    const h = needInt(v, 'holdMs', 0, MAX_HOLD_MS);
    return h > 0 ? h : undefined;
  }

  function parseRef(v, what) {
    if (typeof v !== 'string' || !REF_ARG_RE.test(v)) {
      throw invalid(what + ' must be a valid ref string');
    }
    return v;
  }

  function parsePoint(v, what) {
    if (!Array.isArray(v) || v.length !== 2 || !hasOwn.call(v, 0) || !hasOwn.call(v, 1)) {
      throw invalid(what + ' must be a [x, y] pair in 0..1000');
    }
    const x = needNumber(v[0], what + '[0]');
    const y = needNumber(v[1], what + '[1]');
    if (x < 0 || x > 1000 || y < 0 || y > 1000) {
      throw invalid(what + ' coordinates must be in 0..1000');
    }
    return [x, y];
  }

  function parseTarget(v, what) {
    if (typeof v === 'string') {
      return {ref: parseRef(v, what)};
    }
    if (Array.isArray(v)) {
      return {point: parsePoint(v, what)};
    }
    if (v && typeof v === 'object') {
      if (typeof v.ref === 'string') {
        const ref = parseRef(v.ref, what + '.ref');
        if (hasOwn.call(v, 'point') && v.point !== undefined) {
          return {ref: ref, point: parsePoint(v.point, what + '.point')};
        }
        return {ref: ref};
      }
    }
    throw invalid(what + ' must be a ref string, SnapshotNode, [x, y] in 0..1000, or {ref, point}');
  }

  function normMod(raw, allowDeniedKeyMods) {
    const s = raw.trim().toLowerCase();
    switch (s) {
      case 'cmd': case 'command': case 'meta': case 'super': return 'cmd';
      case 'ctrl': case 'control': return 'ctrl';
      case 'alt': case 'option': case 'opt': return 'alt';
      case 'shift': return 'shift';
      case 'fn': return 'fn';
      case 'win': case 'windows': case 'lwin': case 'rwin':
        return allowDeniedKeyMods ? 'win' : null;
      case 'globe':
        return allowDeniedKeyMods ? 'globe' : null;
      default:
        return null;
    }
  }

  function optModifiers(v) {
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.length > 16) {
      throw invalid('modifiers must be an array of at most 16 modifier names');
    }
    const seen = Object.create(null);
    const out = [];
    for (let i = 0; i < v.length; i++) {
      if (!hasOwn.call(v, i) || typeof v[i] !== 'string') {
        throw invalid('modifiers entries must be strings');
      }
      const m = normMod(v[i], false);
      if (!m) {
        throw invalid('unknown modifier "' + v[i] + '"');
      }
      if (!seen[m]) {
        seen[m] = true;
        arrayPush(out, m);
      }
    }
    return out.length > 0 ? out : undefined;
  }

  function normalizeCombo(raw) {
    const s = needNonEmptyString(raw, 'combo').trim();
    if (!s || s.length > 64) {
      throw invalid('combo must be a non-empty string of at most 64 characters');
    }
    assertCleanUnicode(s, 'combo');
    if (s === '+') return '+';
    let modParts;
    let keyPart;
    if (s.endsWith('++')) {
      const prefix = s.slice(0, -2);
      if (!prefix) throw invalid('combo has an empty modifier before "+"');
      modParts = prefix.split('+');
      keyPart = '+';
    } else {
      const parts = s.split('+');
      keyPart = parts.pop().trim().toLowerCase();
      modParts = parts;
    }
    if (!keyPart) {
      throw invalid('combo must end with a non-empty key name');
    }
    const seen = Object.create(null);
    const mods = [];
    for (let i = 0; i < modParts.length; i++) {
      const rawMod = modParts[i].trim();
      if (!rawMod) throw invalid('combo contains an empty modifier');
      const m = normMod(rawMod, true);
      if (!m) throw invalid('unknown modifier "' + rawMod + '" in combo');
      if (!seen[m]) {
        seen[m] = true;
        arrayPush(mods, m);
      }
    }
    return mods.length > 0 ? mods.join('+') + '+' + keyPart : keyPart;
  }

  function optVia(v) {
    if (v === undefined) return undefined;
    if (!Array.isArray(v)) {
      throw invalid('via must be an array of [x, y] pairs');
    }
    if (v.length > MAX_VIA_POINTS) {
      throw invalid('via may contain at most ' + MAX_VIA_POINTS + ' points');
    }
    const out = [];
    for (let i = 0; i < v.length; i++) {
      if (!hasOwn.call(v, i)) throw invalid('via[' + i + '] must be a [x, y] pair');
      arrayPush(out, parsePoint(v[i], 'via[' + i + ']'));
    }
    return out.length > 0 ? out : undefined;
  }

  function parseOpenFilePath(v) {
    // OS-neutral check only (no leading '/' requirement) so Windows drive-letter
    // paths (e.g. C:\...) reach the mediator and get NOT_IMPLEMENTED instead of
    // failing client-side; the host/L3 enforces OS-specific path policy.
    const s = needNonEmptyString(v, 'path');
    if (s.length > MAX_OPEN_FILE_BYTES) {
      throw invalid('path must be at most ' + MAX_OPEN_FILE_BYTES + ' UTF-8 bytes');
    }
    assertCleanUnicode(s, 'path');
    if (utf8Length(s) > MAX_OPEN_FILE_BYTES) {
      throw invalid('path must be at most ' + MAX_OPEN_FILE_BYTES + ' UTF-8 bytes');
    }
    return s;
  }

  function parseMenuPath(v) {
    if (!Array.isArray(v)) {
      throw invalid('menu path must be an array of 2..8 strings');
    }
    if (v.length < 2 || v.length > 8) {
      throw invalid('menu path must contain 2..8 items');
    }
    const out = [];
    for (let i = 0; i < v.length; i++) {
      if (!hasOwn.call(v, i) || typeof v[i] !== 'string') {
        throw invalid('menu path items must be strings');
      }
      if (v[i].length > MAX_MENU_ITEM_BYTES * 4) {
        throw invalid('menu path items must be 1..' + MAX_MENU_ITEM_BYTES + ' UTF-8 bytes after trim');
      }
      assertCleanUnicode(v[i], 'menu path item');
      const item = v[i].trim();
      if (!item || utf8Length(item) > MAX_MENU_ITEM_BYTES) {
        throw invalid('menu path items must be 1..' + MAX_MENU_ITEM_BYTES + ' UTF-8 bytes after trim');
      }
      arrayPush(out, item);
    }
    return out;
  }

  // ---- parseAxTree

  function normalizeRole(rawRole) {
    const mapped = ROLE_MAP[rawRole];
    return mapped !== undefined ? mapped : rawRole.toLowerCase();
  }

  function readQuoted(s, i) {
    let out = '';
    i++;
    while (i < s.length) {
      const c = s[i];
      if (c === '"') return [out, i + 1];
      if (c === '\\' && i + 1 < s.length) {
        const n = s[i + 1];
        if (n === 'n') out += '\n';
        else if (n === 'r') out += '\r';
        else if (n === 't') out += '\t';
        else if (n === 'u' && HEX4_RE.test(s.slice(i + 2, i + 6))) {
          out += String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16));
          i += 6;
          continue;
        } else {
          out += n;
        }
        i += 2;
        continue;
      }
      out += c;
      i++;
    }
    return [out, i];
  }

  function readToken(s, i) {
    let j = i;
    while (j < s.length && s[j] !== ' ') j++;
    return [s.slice(i, j), j];
  }

  function parseLine(rawLine) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    const m = LINE_RE.exec(line);
    if (!m) return null;
    const rawRole = m[3];
    const node = new SnapshotNode();
    node.ref = m[2];
    node.role = normalizeRole(rawRole);
    node.rawRole = rawRole;
    node.label = '';
    node.depth = Math.floor(m[1].length / 2);
    node.children = [];
    const rest = m[4];
    let i = 0;
    let first = true;
    while (i < rest.length) {
      if (rest[i] === ' ') { i++; continue; }
      if (rest[i] === '"') {
        const q = readQuoted(rest, i);
        if (first) node.label = q[0];
        i = q[1];
        first = false;
        continue;
      }
      first = false;
      const t = readToken(rest, i);
      const word = t[0];
      if (word.charCodeAt(0) === 64) {
        const bm = BOUNDS_RE.exec(word);
        if (bm) {
          const bx = Number(bm[1]);
          const by = Number(bm[2]);
          const bw = Number(bm[3]);
          const bh = Number(bm[4]);
          if (Number.isFinite(bx) && Number.isFinite(by) && Number.isFinite(bw) && Number.isFinite(bh)) {
            node.bounds = Object.freeze({x: bx || 0, y: by || 0, w: bw || 0, h: bh || 0});
          }
          i = t[1];
          continue;
        }
      }
      const eq = word.indexOf('=');
      if (eq > 0) {
        const key = word.slice(0, eq);
        let rawVal;
        let quoted = false;
        if (rest[i + eq + 1] === '"') {
          const q = readQuoted(rest, i + eq + 1);
          rawVal = q[0];
          quoted = true;
          i = q[1];
        } else {
          rawVal = word.slice(eq + 1);
          i = t[1];
        }
        if (key === 'id') {
          node.id = rawVal;
        } else if (key === 'value') {
          if (quoted) {
            node.value = rawVal;
          } else {
            const num = Number(rawVal);
            node.value = rawVal !== '' && Number.isFinite(num) ? (num === 0 ? 0 : num) : rawVal;
          }
        } else if (key === 'value_text') {
          node.valueText = rawVal;
        } else if (key === 'min' || key === 'max') {
          const num = Number(rawVal);
          if (rawVal !== '' && Number.isFinite(num)) {
            node[key] = num === 0 ? 0 : num;
          }
        } else if (key === 'placeholder') {
          node.placeholder = rawVal;
        } else if (key === 'other_tabs') {
          node.otherTabs = Number(rawVal) || 0;
        } else if (key === 'hidden_rows') {
          node.hiddenRows = Number(rawVal) || 0;
        }
        continue;
      }
      if (BOOL_FLAG_SET[word] === true) {
        node[word] = true;
      }
      i = t[1];
    }
    if (rawRole === 'AXSecureTextField') node.secure = true;
    if (rawRole === 'AXAction') node.action = node.label;
    return node;
  }

  function matchField(want, got) {
    if (want === undefined) return true;
    if (want instanceof RegExp) {
      want.lastIndex = 0;
      return typeof got === 'string' || typeof got === 'number'
        ? want.test(String(got))
        : false;
    }
    if (typeof want === 'boolean') return Boolean(got) === want;
    if (got === want) return true;
    return typeof got === 'number' && typeof want === 'string' && String(got) === want;
  }

  function matcher(q) {
    if (typeof q === 'function') return q;
    if (typeof q === 'string' || q instanceof RegExp) q = {label: q};
    if (!q || typeof q !== 'object' || Array.isArray(q)) {
      throw invalid('query must be {role?, rawRole?, label?, id?, value?, ...}, a string, a RegExp, or a function');
    }
    const qKeys = Object.keys(q);
    const active = [];
    let wantDepth;
    for (let i = 0; i < qKeys.length; i++) {
      const k = qKeys[i];
      if (k === 'depth') {
        wantDepth = q[k];
      } else if (QUERY_KEYS.indexOf(k) >= 0) {
        active.push([k, q[k]]);
      } else {
        throw invalid('unknown query key "' + k + '"');
      }
    }
    return function (n) {
      for (let i = 0; i < active.length; i++) {
        if (!matchField(active[i][1], n[active[i][0]])) return false;
      }
      if (wantDepth !== undefined && n.depth !== wantDepth) return false;
      return true;
    };
  }

  function scopedMatcher(q, depth) {
    const d = depth === undefined ? 0 : depth;
    if (d > MAX_SELECTOR_DEPTH) {
      throw invalid('selector nesting exceeds maximum depth ' + MAX_SELECTOR_DEPTH);
    }
    if (
      q &&
      typeof q === 'object' &&
      !Array.isArray(q) &&
      !(q instanceof RegExp) &&
      (hasOwn.call(q, 'within') || hasOwn.call(q, 'exclude'))
    ) {
      const inner = Object.create(null);
      let rawWithin;
      let rawExclude;
      const qKeys = Object.keys(q);
      for (let i = 0; i < qKeys.length; i++) {
        const k = qKeys[i];
        const val = q[k];
        if (k === 'within') { rawWithin = val; continue; }
        if (k === 'exclude') { rawExclude = val; continue; }
        inner[k] = val;
      }
      const withinF = rawWithin !== undefined && rawWithin !== null ? scopedMatcher(rawWithin, d + 1) : null;
      const excludeF = rawExclude !== undefined && rawExclude !== null ? scopedMatcher(rawExclude, d + 1) : null;
      const baseF = matcher(inner);
      return function (n) {
        if (!baseF(n)) return false;
        if (withinF && !(n.parent && n.parent.closest(withinF) !== null)) return false;
        if (excludeF && n.closest(excludeF) !== null) return false;
        return true;
      };
    }
    return matcher(q);
  }

  function descendants(n, f, max) {
    const out = [];
    const rootKids = n && Array.isArray(n.children) ? n.children : [];
    const stack = rootKids.slice().reverse();
    let visited = 0;
    while (stack.length > 0 && out.length < max && visited++ < MAX_WALK) {
      const c = stack.pop();
      if (!c || typeof c !== 'object') continue;
      if (f(c)) out.push(c);
      const k = Array.isArray(c.children) ? c.children : [];
      for (let i = k.length - 1; i >= 0; i--) stack.push(k[i]);
    }
    return out;
  }

  class SnapshotNode {
    closest(q) {
      const f = matcher(q);
      for (let n = this; n !== null && n !== undefined; n = n.parent) {
        if (f(n)) return n;
      }
      return null;
    }
    find(q) {
      const r = descendants(this, scopedMatcher(q), 1);
      return r.length > 0 ? r[0] : null;
    }
    findAll(q) {
      return descendants(this, scopedMatcher(q), MAX_QUERY_RESULTS);
    }
  }
  Object.freeze(SnapshotNode.prototype);
  Object.freeze(SnapshotNode);

  class Snapshot {
    constructor(result) {
      const r = result && typeof result === 'object' ? result : {};
      const text = String(r.text === undefined || r.text === null ? '' : r.text);
      const nodes = [];
      const roots = [];
      const stack = [];
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const n = parseLine(lines[i]);
        if (!n) continue;
        while (stack.length > 0 && stack[stack.length - 1].depth >= n.depth) {
          stack.pop();
        }
        const parent = stack.length > 0 ? stack[stack.length - 1] : null;
        Object.defineProperty(n, 'parent', {
          value: parent,
          enumerable: false,
          writable: false,
          configurable: false,
        });
        if (parent) parent.children.push(n);
        else roots.push(n);
        stack.push(n);
        nodes.push(n);
      }
      for (let i = 0; i < nodes.length; i++) {
        Object.freeze(nodes[i].children);
        Object.freeze(nodes[i]);
      }
      this.text = text;
      this.windowId =
        typeof r.windowId === 'number' && Number.isInteger(r.windowId) && r.windowId >= 0
          ? r.windowId
          : 0;
      this.truncated = Boolean(r.truncated);
      if (r.screenshot && typeof r.screenshot === 'object') {
        const sc = r.screenshot;
        this.screenshot = Object.freeze(clean({
          name: typeof sc.name === 'string' ? sc.name : '',
          index: typeof sc.index === 'number' ? sc.index : 0,
          widthPx: typeof sc.widthPx === 'number' ? sc.widthPx : 0,
          heightPx: typeof sc.heightPx === 'number' ? sc.heightPx : 0,
          windowId: typeof sc.windowId === 'number' ? sc.windowId : undefined,
          widthPoints: typeof sc.widthPoints === 'number' ? sc.widthPoints : undefined,
          heightPoints: typeof sc.heightPoints === 'number' ? sc.heightPoints : undefined,
          scaleFactor: typeof sc.scaleFactor === 'number' ? sc.scaleFactor : undefined,
        }));
      }
      this.nodes = Object.freeze(nodes);
      this.roots = Object.freeze(roots);
      Object.freeze(this);
    }
    find(q) {
      const f = scopedMatcher(q);
      for (let i = 0; i < this.nodes.length; i++) {
        if (f(this.nodes[i])) return this.nodes[i];
      }
      return null;
    }
    findAll(q) {
      const f = scopedMatcher(q);
      const out = [];
      for (let i = 0; i < this.nodes.length; i++) {
        if (f(this.nodes[i])) out.push(this.nodes[i]);
        if (out.length >= MAX_QUERY_RESULTS) break;
      }
      return out;
    }
    get(ref) {
      const r = ref && typeof ref === 'object' && typeof ref.ref === 'string' ? ref.ref : ref;
      const want = parseRef(r, 'ref');
      for (let i = 0; i < this.nodes.length; i++) {
        if (this.nodes[i].ref === want) return this.nodes[i];
      }
      return null;
    }
    toJSON() {
      return Object.freeze(clean({
        windowId: this.windowId,
        truncated: this.truncated,
        nodeCount: this.nodes.length,
        text: this.text,
        screenshot: this.screenshot,
      }));
    }
  }
  Object.freeze(Snapshot.prototype);
  Object.freeze(Snapshot);

  function parseAxTree(text) {
    return new Snapshot({text: text, windowId: 0, truncated: false});
  }

  // ---- App handle (exact 10 verbs, no aliases)

  const OBSERVE_OPTS = ['visual', 'menu', 'windowId', 'name'];
  const CLICK_OPTS = ['button', 'count', 'holdMs', 'modifiers', 'windowId'];
  const FOCUS_OPTS = ['windowId'];
  const TYPE_OPTS = ['replace', 'submit', 'windowId'];
  const KEY_OPTS = ['target', 'windowId'];
  const SCROLL_OPTS = ['modifiers', 'windowId'];
  const DRAG_OPTS = ['via', 'holdMs', 'modifiers', 'windowId'];
  const HOVER_OPTS = ['holdMs', 'modifiers', 'windowId'];
  const WAIT_OPTS = ['timeoutMs', 'intervalMs'];

  class App {
    constructor(id) {
      Object.defineProperty(this, 'id', {
        value: id,
        enumerable: true,
        writable: false,
        configurable: false,
      });
      Object.freeze(this);
    }
    openFile(path) {
      const id = this.id;
      return asyncCall(function () {
        return enqueueRpc('openFile', {app: id, path: parseOpenFilePath(path)});
      });
    }
    observe(opts) {
      const id = this.id;
      return asyncCall(function () {
        const o = checkOpts(opts, OBSERVE_OPTS, 'app.observe');
        const visual = optBool(o.visual, 'visual');
        const menu = optBool(o.menu, 'menu');
        const windowId = optWindowId(o.windowId, true);
        let name;
        if (o.name !== undefined) {
          if (visual !== true) throw invalid('app.observe: name requires visual: true');
          if (typeof o.name !== 'string' || !NAME_RE.test(o.name)) {
            throw invalid('app.observe: name must match [A-Za-z0-9 _.:-]{1,64}');
          }
          name = o.name;
        }
        return enqueueRpc('observe', clean({
          app: id,
          visual: visual === true ? true : undefined,
          menu: menu === true ? true : undefined,
          windowId: windowId,
          name: name,
        })).then(function (res) {
          return new Snapshot(res);
        });
      });
    }
    click(target, opts) {
      const id = this.id;
      return asyncCall(function () {
        const t = parseTarget(target, 'target');
        const o = checkOpts(opts, CLICK_OPTS, 'app.click');
        const button = o.button === undefined ? 'left' : o.button;
        if (button !== 'left' && button !== 'right' && button !== 'middle') {
          throw invalid('app.click: button must be "left", "right", or "middle"');
        }
        const count = o.count === undefined ? 1 : needInt(o.count, 'count', 1, 3);
        if (count > 1 && button !== 'left') {
          throw invalid('app.click: count > 1 is only supported for button "left"');
        }
        const holdMs = optHoldMs(o.holdMs);
        if (holdMs !== undefined && (button !== 'left' || count !== 1)) {
          throw invalid('app.click: holdMs is only supported for single left click');
        }
        return enqueueRpc('click', clean({
          app: id,
          target: t,
          button: button !== 'left' ? button : undefined,
          count: count !== 1 ? count : undefined,
          holdMs: holdMs,
          modifiers: optModifiers(o.modifiers),
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    focus(target, opts) {
      const id = this.id;
      return asyncCall(function () {
        const t = target === undefined || target === null ? undefined : parseTarget(target, 'target');
        const o = checkOpts(opts, FOCUS_OPTS, 'app.focus');
        return enqueueRpc('focus', clean({
          app: id,
          target: t,
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    type(target, text, opts) {
      const id = this.id;
      return asyncCall(function () {
        const t = target === null ? null : parseTarget(target, 'target');
        if (typeof text !== 'string') throw invalid('text must be a string');
        if (
          text.length > MAX_TEXT_RUNES * 2 ||
          (text.length > MAX_TEXT_RUNES && countRunes(text) > MAX_TEXT_RUNES)
        ) {
          throw invalid('app.type: text has more than ' + MAX_TEXT_RUNES + ' characters');
        }
        const o = checkOpts(opts, TYPE_OPTS, 'app.type');
        const replace = optBool(o.replace, 'replace');
        const submit = optBool(o.submit, 'submit');
        if (text.length === 0 && replace !== true && submit !== true) {
          throw invalid('app.type: text may be empty only when replace or submit is true');
        }
        return enqueueRpc('type', clean({
          app: id,
          target: t,
          text: text,
          replace: replace === true ? true : undefined,
          submit: submit === true ? true : undefined,
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    key(combo, opts) {
      const id = this.id;
      return asyncCall(function () {
        const norm = normalizeCombo(combo);
        const o = checkOpts(opts, KEY_OPTS, 'app.key');
        const t = o.target === undefined || o.target === null ? undefined : parseTarget(o.target, 'target');
        return enqueueRpc('key', clean({
          app: id,
          combo: norm,
          target: t,
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    scroll(target, dx, dy, opts) {
      const id = this.id;
      return asyncCall(function () {
        const t = parseTarget(target, 'target');
        const sdx = needInt(dx, 'dx', -MAX_SCROLL, MAX_SCROLL);
        const sdy = needInt(dy, 'dy', -MAX_SCROLL, MAX_SCROLL);
        const o = checkOpts(opts, SCROLL_OPTS, 'app.scroll');
        return enqueueRpc('scroll', clean({
          app: id,
          target: t,
          dx: sdx,
          dy: sdy,
          modifiers: optModifiers(o.modifiers),
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    drag(from, to, opts) {
      const id = this.id;
      return asyncCall(function () {
        const f = parseTarget(from, 'from');
        const t = parseTarget(to, 'to');
        const o = checkOpts(opts, DRAG_OPTS, 'app.drag');
        return enqueueRpc('drag', clean({
          app: id,
          from: f,
          to: t,
          via: optVia(o.via),
          holdMs: optHoldMs(o.holdMs),
          modifiers: optModifiers(o.modifiers),
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    hover(target, opts) {
      const id = this.id;
      return asyncCall(function () {
        const t = parseTarget(target, 'target');
        const o = checkOpts(opts, HOVER_OPTS, 'app.hover');
        return enqueueRpc('hover', clean({
          app: id,
          target: t,
          holdMs: optHoldMs(o.holdMs),
          modifiers: optModifiers(o.modifiers),
          windowId: optWindowId(o.windowId, false),
        }));
      });
    }
    menu(path) {
      const id = this.id;
      return asyncCall(function () {
        return enqueueRpc('menu', {app: id, path: parseMenuPath(path)});
      });
    }
  }
  Object.freeze(App.prototype);
  Object.freeze(App);

  // ---- desktop root (exact 3 verbs + DesktopError, no aliases)

  async function pollWait(fn, timeoutMs, intervalMs) {
    const start = Date.now();
    let slept = 0;
    for (;;) {
      const val = await fn();
      if (val) return val;
      const elapsed = Math.max(Date.now() - start, slept);
      if (elapsed >= timeoutMs) {
        throw new DesktopError('TIMEOUT', 'wait condition timed out after ' + timeoutMs + ' ms');
      }
      const step = Math.min(intervalMs, timeoutMs - elapsed);
      await enqueueRpc('wait', {ms: step});
      slept += step;
    }
  }

  const desktop = Object.freeze({
    open: function (app) {
      return asyncCall(function () {
        const name = needNonEmptyString(app, 'app');
        if (name.length > 255) throw invalid('app must be at most 255 characters');
        assertCleanUnicode(name, 'app');
        return enqueueRpc('open', {app: name}).then(function (res) {
          const resolved =
            res && typeof res === 'object' && typeof res.appId === 'string' && res.appId
              ? res.appId
              : name;
          return new App(resolved);
        });
      });
    },
    wait: function (msOrFn, opts) {
      return asyncCall(function () {
        if (typeof msOrFn === 'number') {
          if (opts !== undefined) {
            throw invalid('desktop.wait(ms) does not accept options');
          }
          return enqueueRpc('wait', {ms: needInt(msOrFn, 'ms', 0, MAX_WAIT_MS)});
        }
        if (typeof msOrFn === 'function') {
          const o = checkOpts(opts, WAIT_OPTS, 'desktop.wait');
          const timeoutMs = o.timeoutMs === undefined
            ? DEFAULT_POLL_TIMEOUT_MS
            : needInt(o.timeoutMs, 'timeoutMs', 0, MAX_POLL_TIMEOUT_MS);
          const intervalMs = o.intervalMs === undefined
            ? DEFAULT_POLL_INTERVAL_MS
            : needInt(o.intervalMs, 'intervalMs', MIN_POLL_INTERVAL_MS, MAX_POLL_INTERVAL_MS);
          return pollWait(msOrFn, timeoutMs, intervalMs);
        }
        throw invalid('desktop.wait expects a duration in ms (0..5000) or a predicate function');
      });
    },
    confirm: function (category, summary) {
      return asyncCall(function () {
        const cat = needNonEmptyString(category, 'category');
        if (cat.length > MAX_CONFIRM_CATEGORY_CHARS) {
          throw invalid('category must be at most ' + MAX_CONFIRM_CATEGORY_CHARS + ' characters');
        }
        assertCleanUnicode(cat, 'category');
        if (summary !== undefined && typeof summary !== 'string') {
          throw invalid('summary must be a string');
        }
        // P0-1B: the untrusted summary stays in the script source for L1; only
        // the category travels to the mediator.
        return enqueueRpc('confirm', {category: cat});
      });
    },
    DesktopError: DesktopError,
  });

  if (typeof init.onHelpers === 'function') {
    init.onHelpers(Object.freeze({
      parseAxTree: parseAxTree,
      App: App,
      Snapshot: Snapshot,
      SnapshotNode: SnapshotNode,
    }));
  }

  return desktop;
})`;
// END_INTENT_FACADE_TEMPLATE
/**
 * Self-contained pure-JS function expression evaluating to
 * `(init: IntentFacadeInit) => IntentDesktop`.
 */
exports.INTENT_FACADE_BUNDLE = INTENT_FACADE_TEMPLATE.replace('__AGY_CANONICAL_ROLE_MAP__', () => JSON.stringify(exports.CANONICAL_ROLE_MAP));
let cachedFactory;
let cachedParseAxTree;
function getFactory() {
    if (!cachedFactory) {
        cachedFactory = new Function(`return (${exports.INTENT_FACADE_BUNDLE});`)();
    }
    return cachedFactory;
}
/** Instantiates the 13-verb intent facade in the current JS realm. */
function createIntentFacade(init) {
    return getFactory()(init);
}
/**
 * Parses `ax_snapshot` text using the exact single-source parser inside
 * {@link INTENT_FACADE_BUNDLE}.
 */
function parseAxTree(text) {
    if (!cachedParseAxTree) {
        getFactory()({
            callRpc: () => Promise.reject(new Error('parseAxTree has no RPC host')),
            onHelpers: (helpers) => {
                cachedParseAxTree = helpers.parseAxTree;
            },
        });
    }
    return cachedParseAxTree(text);
}
