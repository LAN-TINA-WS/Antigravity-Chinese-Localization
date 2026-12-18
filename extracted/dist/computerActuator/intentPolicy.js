"use strict";
/**
 * @fileoverview OS policy, key classification, argument parsing, and per-call execution context for pure-BG intent routing
 * (#16934 "Computer Use Two-Mode API").
 *
 * Maps the exact 13 orthogonal BG intent verbs onto the existing Layer 2
 * `exec(ComputerAction, meta)` path with `foreground: false`. Never emits
 * `FOCUS_APP`, `SCREENSHOT`, `CLICK_REF`, `TYPE`, `KEY`, display-scoped pointer
 * ops, `clickRef: true`, or `forceForeground: true`, and never steals focus or
 * cursor. When an intent cannot be delivered in the background, it terminates
 * the script with uncatchable `NEEDS_FOREGROUND` — except for background-only
 * apps (Xcode, System Settings, or `backgroundOnlyAppIds`), which receive
 * catchable `ACTION_NOT_SUPPORTED`.
 *
 * Platform-free: zero Electron or Node built-in imports, and binds OS policy to
 * the actuator's reported `hostOs` (never `process.platform`).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntentCallContext = exports.InvalidArg = exports.DARWIN_XCODE_BG_KEY_ALLOWLIST = exports.DARWIN_BG_KEY_ALLOWLIST = exports.WINDOWS_BG_KEY_ALLOWLIST = exports.NAME_RE = exports.APP_RE = exports.INTENT_READ_METHODS = exports.INTENT_METHOD_SET = exports.MAX_APP_ID_BYTES = exports.MAX_FAILED_OP_ATTEMPTED_ROUTES = exports.MAX_FAILED_OP_MESSAGE_BYTES = exports.MAX_FAILED_OP_ERROR_CODE_BYTES = exports.MAX_OP_ROUTE_BYTES = exports.MAX_TARGET_BYTES = exports.MAX_OP_METHOD_BYTES = exports.MAX_INTENT_WAIT_MS = exports.MAX_TYPE_SEGMENTS = void 0;
exports.isIntentHardStopCode = isIntentHardStopCode;
exports.isBgPointerRoute = isBgPointerRoute;
exports.outcomeForStatus = outcomeForStatus;
exports.sanitizeWireText = sanitizeWireText;
exports.sanitizeOpRoute = sanitizeOpRoute;
exports.sanitizeAttemptedRoutes = sanitizeAttemptedRoutes;
exports.sanitizeFailedOp = sanitizeFailedOp;
exports.hostOsFromVersion = hostOsFromVersion;
exports.isXcodeApp = isXcodeApp;
exports.isBackgroundOnlyApp = isBackgroundOnlyApp;
exports.classifyIntentKeyCombo = classifyIntentKeyCombo;
exports.utf8Bytes = utf8Bytes;
exports.flagOn = flagOn;
exports.needStr = needStr;
exports.needInt = needInt;
exports.optWinId = optWinId;
exports.optHoldMs = optHoldMs;
exports.parsePoint = parsePoint;
exports.parseTarget = parseTarget;
exports.parseMods = parseMods;
exports.formatTarget = formatTarget;
exports.parseMenuItems = parseMenuItems;
exports.parseViaPoints = parseViaPoints;
exports.boundsCenter = boundsCenter;
exports.wpt = wpt;
exports.mk = mk;
exports.splitTypeSegments = splitTypeSegments;
exports.boundsReply = boundsReply;
exports.shouldRestoreApproval = shouldRestoreApproval;
exports.rejectUngatedApproval = rejectUngatedApproval;
exports.resolveTargetPoint = resolveTargetPoint;
exports.translatePointerMods = translatePointerMods;
exports.checkBgPointerCaps = checkBgPointerCaps;
exports.execAxKey = execAxKey;
exports.sendTrailingReturn = sendTrailingReturn;
exports.runTypeSegments = runTypeSegments;
const protobuf_1 = require("@bufbuild/protobuf");
const computer_payload_pb_1 = require("../proto/computer_payload_pb");
const computerOps_1 = require("./computerOps");
const intentFacade_1 = require("./intentFacade");
/** Maximum `AX_TYPE` / `AX_KEY` segments produced by a single `app.type()`. */
exports.MAX_TYPE_SEGMENTS = 32;
/** Maximum `desktop.wait(ms)` single-call sleep in intent mode. */
exports.MAX_INTENT_WAIT_MS = 5000;
/** Wire bounds matching L1 `computeriface` (cl/1045654436 `interface.go`). */
exports.MAX_OP_METHOD_BYTES = 32;
exports.MAX_TARGET_BYTES = 128;
exports.MAX_OP_ROUTE_BYTES = 32;
exports.MAX_FAILED_OP_ERROR_CODE_BYTES = 64;
exports.MAX_FAILED_OP_MESSAGE_BYTES = 2048;
exports.MAX_FAILED_OP_ATTEMPTED_ROUTES = 8;
exports.MAX_APP_ID_BYTES = 256;
const MAX_UINT32 = 0xffffffff;
const OP_ROUTE_RE = /^[A-Za-z0-9._:+-]{1,32}$/;
const hasOwn = Object.prototype.hasOwnProperty;
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const ASCII_WS_CTRL_RE = /[\t\n\r]/g;
const CTRL_OR_FORMAT_RE = /[\p{Cc}\p{Cf}]+/gu;
const UNICODE_WS_RE = /\p{White_Space}/gu;
const BG_POINTER_ROUTE_RE = /^(?:bg_pointer|background_pointer|bg_click|background_click|bg_scroll|background_scroll|skylight|window_bg_pointer)(?:$|[._:+-])/i;
exports.INTENT_METHOD_SET = new Set(intentFacade_1.INTENT_RPC_METHODS);
exports.INTENT_READ_METHODS = new Set([
    'observe',
    'wait',
    'confirm',
]);
const REF_RE = /^[A-Za-z0-9._:-]{1,64}$/;
exports.APP_RE = /^[^\p{Cc}\p{Cf}]{1,255}$/u;
exports.NAME_RE = /^[A-Za-z0-9 _.:-]{1,64}$/;
const KEY_GRAMMAR_RE = /^[A-Za-z0-9+_ ,.;'`\-=/\\[\]]{1,64}$/;
const XCODE_APP_NAME_RE = /^xcode(?:[-_ .]?[0-9][a-z0-9._ -]*|[-_ .]?(?:beta|rc|gm|seed)(?:$|[-_ .0-9][a-z0-9._ -]*))?$/i;
/** Exact 15 unmodified Windows `PostMessageW` BG keys (`bg_input_pure.cc`). */
exports.WINDOWS_BG_KEY_ALLOWLIST = new Set([
    'return',
    'tab',
    'escape',
    'space',
    'up',
    'down',
    'left',
    'right',
    'home',
    'end',
    'pageup',
    'pagedown',
    'delete',
    'forward_delete',
    'f2',
]);
/** macOS `kBgKeyAllowed` (`SkyLightBridge.swift`), sorted `cmd,ctrl,option,shift`. */
exports.DARWIN_BG_KEY_ALLOWLIST = new Set([
    'return',
    'tab',
    'shift+tab',
    'escape',
    'space',
    'up',
    'down',
    'left',
    'right',
    'shift+up',
    'shift+down',
    'shift+left',
    'shift+right',
    'option+up',
    'option+down',
    'option+left',
    'option+right',
    'option+shift+up',
    'option+shift+down',
    'option+shift+left',
    'option+shift+right',
    'cmd+up',
    'cmd+down',
    'cmd+left',
    'cmd+right',
    'cmd+shift+up',
    'cmd+shift+down',
    'cmd+shift+left',
    'cmd+shift+right',
    'home',
    'end',
    'pageup',
    'pagedown',
    'shift+home',
    'shift+end',
    'shift+pageup',
    'shift+pagedown',
    'delete',
    'forward_delete',
    'cmd+a',
    // kBgKeyNonBrowserOnly (L3 still enforces per-app browser/Finder restrictions)
    'f2',
    'cmd+s',
    'cmd+shift+s',
    'cmd+f',
    'cmd+g',
    'cmd+shift+g',
    'cmd+option+f',
    'cmd+n',
    'cmd+o',
    'cmd+b',
    'cmd+i',
    'cmd+u',
    'cmd+z',
    'cmd+shift+z',
    'cmd+=',
    'cmd+shift+=',
    'cmd+-',
    'cmd+0',
    'cmd+[',
    'cmd+]',
    'cmd+k',
    'cmd+shift+p',
]);
/** macOS `axKeyXcodeOnly` (`keys.go`), sorted `cmd,ctrl,option,shift`. */
exports.DARWIN_XCODE_BG_KEY_ALLOWLIST = new Set([
    'cmd+shift+f',
    'cmd+shift+o',
    'cmd+shift+j',
    'cmd+l',
    'cmd+option+0',
    'cmd+1',
    'cmd+2',
    'cmd+3',
    'cmd+4',
    'cmd+5',
    'cmd+6',
    'cmd+7',
    'cmd+8',
    'cmd+9',
]);
const DARWIN_FN_NAV = Object.assign(Object.create(null), {
    up: 'pageup',
    down: 'pagedown',
    left: 'home',
    right: 'end',
    delete: 'forward_delete',
});
/** macOS `blockedCombos` (`Confinement.swift`), sorted `cmd,ctrl,option,shift`. */
const DARWIN_BLOCKED_COMBOS = new Set([
    'cmd+ctrl+q',
    'cmd+shift+q',
    'cmd+option+shift+q',
    'cmd+option+escape',
    'cmd+space',
    'cmd+option+space',
    'ctrl+space',
    'cmd+tab',
    'cmd+shift+tab',
    'ctrl+up',
    'ctrl+down',
    'ctrl+left',
    'ctrl+right',
    'cmd+option+h',
    'cmd+option+d',
    'cmd+q',
    'cmd+option+q',
    'cmd+h',
    'cmd+m',
    'cmd+option+m',
    'cmd+f5',
    'cmd+option+f5',
    'cmd+option+8',
    'cmd+option+=',
    'cmd+option++',
    'cmd+option+shift+=',
    'cmd+option+-',
    'cmd+ctrl+power',
    'cmd+option+power',
    'cmd+ctrl+option+8',
    'cmd+ctrl+option+,',
    'cmd+ctrl+option+.',
    'ctrl+f1',
    'ctrl+f2',
    'ctrl+f3',
    'ctrl+f4',
    'ctrl+f5',
    'ctrl+f6',
    'ctrl+f7',
    'ctrl+f8',
    'f11',
    'f12',
    'cmd+ctrl+space',
]);
const KEY_ALIASES = Object.assign(Object.create(null), {
    enter: 'return',
    esc: 'escape',
    backspace: 'delete',
    forwarddelete: 'forward_delete',
    del: 'forward_delete',
    page_up: 'pageup',
    pgup: 'pageup',
    page_down: 'pagedown',
    pgdn: 'pagedown',
    printscreen: 'print_screen',
    prtsc: 'print_screen',
    prtscr: 'print_screen',
    printscr: 'print_screen',
    snapshot: 'print_screen',
    windows: 'win',
    lwin: 'win',
    rwin: 'win',
    command: 'cmd',
    meta: 'cmd',
    super: 'cmd',
});
const WINDOWS_CTRL_ALT_DENIED = new Set([
    'delete',
    'forward_delete',
    'end',
    'up',
    'down',
    'left',
    'right',
]);
const WINDOWS_ALT_DENIED = new Set([
    'tab',
    'escape',
    'f4',
    'f6',
    'space',
]);
const DARWIN_SHOT_KEYS = new Set(['3', '4', '5', '6']);
const HARD_STOP_CODES = new Set([
    'ELEMENT_DISABLED',
    'SECURE_FIELD',
    'WINDOW_PROTECTED',
    'KEY_DENIED',
    'USER_STOP',
    'USER_TAKEOVER',
    'AGENT_PAUSED',
    'AGENT_STOPPED',
    'SCREEN_LOCKED',
    'TCC_REVOKED',
    'APP_DENIED',
    'APP_NEEDS_PERMISSION',
    'APP_BLOCKED_BY_USER',
    'APP_IDENTITY_CHANGED',
    'URL_POLICY_BLOCKED',
    'URL_UNREADABLE',
    'NEEDS_CONFIRMATION',
    'NEEDS_CONFIRMATION_UNSUPPORTED',
    'CONFIRMATION_REQUIRED',
    'GATE_UNSUPPORTED',
    'ACTION_DENIED',
    'POINTER_BUSY',
    'TARGET_ELEVATED',
    'TARGET_CHANGED',
    'SCREEN_CHANGED',
    'CONFINEMENT_OUTDATED',
    'WINDOW_CONTROL',
]);
const POST_DISPATCH_UNSUP_CODES = new Set([
    'bg_click_unchanged',
    'bg_scroll_unchanged',
    'scroll_unchanged',
    'press_unchanged',
    'selection_ignored',
    'selection_unchanged',
    'occluded_source_frozen',
]);
const BG_POINTER_FIRED_UNSUP_CODES = new Set([
    'bg_click_unchanged',
    'bg_scroll_unchanged',
    'occluded_source_frozen',
]);
function isIntentHardStopCode(code) {
    return HARD_STOP_CODES.has(code);
}
function isBgPointerRoute(route) {
    return BG_POINTER_ROUTE_RE.test(route);
}
const INTERRUPTED_STATUS_CODES = new Set([
    'INTERRUPTED',
    'USER_TAKEOVER',
    'USER_STOP',
    'AGENT_STOPPED',
    'AGENT_PAUSED',
]);
function outcomeForStatus(status, bgAmbiguous) {
    if (status === 'ok') {
        return bgAmbiguous ? 'ambiguous' : 'landed';
    }
    if (INTERRUPTED_STATUS_CODES.has(status)) {
        return 'interrupted';
    }
    return 'failed';
}
/** Replaces lone surrogates, normalizes whitespace, strips Cc/Cf, trims, and caps UTF-8 bytes. */
function sanitizeWireText(s, maxBytes) {
    const cleaned = s
        .replace(LONE_SURROGATE_RE, '\uFFFD')
        .replace(ASCII_WS_CTRL_RE, ' ')
        .replace(CTRL_OR_FORMAT_RE, '')
        .replace(UNICODE_WS_RE, ' ')
        .trim();
    return (0, computerOps_1.truncateUtf8)(cleaned, maxBytes).trim();
}
function sanitizeOpRoute(route) {
    return OP_ROUTE_RE.test(route) ? route : '';
}
function sanitizeAttemptedRoutes(routes) {
    const out = [];
    for (const r of routes) {
        if (out.length >= exports.MAX_FAILED_OP_ATTEMPTED_ROUTES) {
            break;
        }
        if (OP_ROUTE_RE.test(r) && !out.includes(r)) {
            out.push(r);
        }
    }
    return out;
}
/** Enforces L1 `ValidateFailedOp` bounds and maps unknown methods to `'script'`. */
function sanitizeFailedOp(op, knownMethods) {
    const known = knownMethods.has(op.method);
    const method = known
        ? sanitizeWireText(op.method, exports.MAX_OP_METHOD_BYTES) || 'script'
        : 'script';
    const validKnown = known && method !== 'script';
    return {
        seq: validKnown && Number.isInteger(op.seq) && op.seq > 0
            ? Math.min(op.seq, MAX_UINT32)
            : 0,
        method,
        app: sanitizeWireText(op.app, exports.MAX_APP_ID_BYTES),
        target: validKnown ? sanitizeWireText(op.target, exports.MAX_TARGET_BYTES) : '',
        errorCode: sanitizeWireText(op.errorCode, exports.MAX_FAILED_OP_ERROR_CODE_BYTES) ||
            'ACTION_FAILED',
        message: sanitizeWireText(op.message, exports.MAX_FAILED_OP_MESSAGE_BYTES),
        line: Number.isInteger(op.line) && op.line > 0
            ? Math.min(op.line, MAX_UINT32)
            : 0,
        attemptedRoutes: sanitizeAttemptedRoutes(op.attemptedRoutes),
    };
}
const PRE_DISPATCH_REASONS = new Set([
    computer_payload_pb_1.ComputerUnsupported_Reason.NO_AX_ACTION,
    computer_payload_pb_1.ComputerUnsupported_Reason.SHOW_MENU_ONLY,
    computer_payload_pb_1.ComputerUnsupported_Reason.BRIDGE_UNAVAILABLE,
    computer_payload_pb_1.ComputerUnsupported_Reason.OS_UNTESTED,
    computer_payload_pb_1.ComputerUnsupported_Reason.BRIDGE_DEGRADED,
    computer_payload_pb_1.ComputerUnsupported_Reason.NON_STANDARD_WINDOW,
    computer_payload_pb_1.ComputerUnsupported_Reason.WINDOW_UNIDENTIFIED,
    computer_payload_pb_1.ComputerUnsupported_Reason.NOT_FOCUSED,
]);
/** Parses `SurfaceInfo.osVersion` (e.g. `"Windows 10.0.22631"`, `"macOS 15.8"`). */
function hostOsFromVersion(osVersion) {
    const s = (osVersion ?? '').trim().toLowerCase();
    if (s.startsWith('windows') || s.startsWith('win32')) {
        return 'windows';
    }
    if (s.startsWith('macos') ||
        s.startsWith('mac os') ||
        s.startsWith('darwin') ||
        s.startsWith('os x')) {
        return 'darwin';
    }
    return 'unknown';
}
function isXcodeApp(app) {
    const lower = app.trim().toLowerCase();
    if (!lower) {
        return false;
    }
    if (lower === 'com.apple.dt.xcode') {
        return true;
    }
    if (lower.startsWith('com.apple.dt.xcode.')) {
        return false;
    }
    const stripped = lower.endsWith('.app') ? lower.slice(0, -4).trim() : lower;
    return XCODE_APP_NAME_RE.test(stripped);
}
/** True for apps that may never escalate to foreground (Xcode, System Settings). */
function isBackgroundOnlyApp(app, extraIds) {
    const lower = app.trim().toLowerCase();
    if (!lower) {
        return false;
    }
    if (isXcodeApp(lower) || lower === 'com.apple.systempreferences') {
        return true;
    }
    const stripped = lower.endsWith('.app') ? lower.slice(0, -4).trim() : lower;
    if (stripped === 'system settings' || stripped === 'system preferences') {
        return true;
    }
    if (extraIds) {
        for (const id of extraIds) {
            if (id.trim().toLowerCase() === lower) {
                return true;
            }
        }
    }
    return false;
}
function isWindowsDenied(mods, key) {
    if (mods.has('win') ||
        mods.has('cmd') ||
        mods.has('fn') ||
        mods.has('globe')) {
        return true;
    }
    if (key === 'win' ||
        key === 'cmd' ||
        key === 'fn' ||
        key === 'globe' ||
        key === 'print_screen') {
        return true;
    }
    if (mods.has('ctrl') && mods.has('alt') && WINDOWS_CTRL_ALT_DENIED.has(key)) {
        return true;
    }
    if (mods.has('ctrl') && key === 'escape') {
        return true;
    }
    if (mods.has('alt') && WINDOWS_ALT_DENIED.has(key)) {
        return true;
    }
    return false;
}
function darwinWireCombo(mods, key) {
    const sorted = [...mods].map((m) => (m === 'alt' ? 'option' : m)).sort();
    return sorted.length > 0 ? `${sorted.join('+')}+${key}` : key;
}
function isDarwinDenied(mods, key) {
    if (mods.has('globe') ||
        mods.has('win') ||
        key === 'globe' ||
        key === 'win' ||
        key === 'fn') {
        return true;
    }
    if (mods.has('fn')) {
        return !(mods.size === 1 && DARWIN_FN_NAV[key] !== undefined);
    }
    if (mods.has('cmd') && mods.has('shift') && DARWIN_SHOT_KEYS.has(key)) {
        return true;
    }
    if (DARWIN_BLOCKED_COMBOS.has(darwinWireCombo(mods, key))) {
        return true;
    }
    return key === '+' && DARWIN_BLOCKED_COMBOS.has(darwinWireCombo(mods, '='));
}
/**
 * Classifies a key combo for pure-BG `app.key()` against the actuator's OS.
 * Hard-denied system hotkeys always return `'denied'` before any BG capability
 * or allowlist check so they never escalate to `NEEDS_FOREGROUND`.
 */
function classifyIntentKeyCombo(rawCombo, hostOs, opts) {
    if (typeof rawCombo !== 'string') {
        return { kind: 'invalid', reason: 'combo must be a string' };
    }
    const trimmed = rawCombo.trim();
    if (!trimmed || !KEY_GRAMMAR_RE.test(trimmed)) {
        return { kind: 'invalid', reason: 'combo must be a valid key string' };
    }
    let modParts;
    let rawKey;
    if (trimmed === '+') {
        modParts = [];
        rawKey = '+';
    }
    else if (trimmed.endsWith('++')) {
        const prefix = trimmed.slice(0, -2);
        if (!prefix) {
            return { kind: 'invalid', reason: 'combo has an empty modifier' };
        }
        modParts = prefix.split('+');
        rawKey = '+';
    }
    else {
        const parts = trimmed.split('+');
        rawKey = (parts.pop() ?? '').trim().toLowerCase();
        modParts = parts;
    }
    if (!rawKey) {
        return { kind: 'invalid', reason: 'combo must end with a key name' };
    }
    const mods = new Set();
    for (const part of modParts) {
        const token = part.trim().toLowerCase();
        if (!token) {
            return { kind: 'invalid', reason: 'combo contains an empty modifier' };
        }
        const norm = (0, intentFacade_1.normalizeIntentModifier)(token);
        if (norm) {
            mods.add(norm);
        }
        else if (token === 'win' ||
            token === 'windows' ||
            token === 'lwin' ||
            token === 'rwin') {
            mods.add('win');
        }
        else if (token === 'globe') {
            mods.add('globe');
        }
        else {
            return { kind: 'invalid', reason: `unknown modifier "${token}"` };
        }
    }
    const key = KEY_ALIASES[rawKey] ?? rawKey;
    const canon = mods.size > 0 ? `${[...mods].sort().join('+')}+${key}` : key;
    if (hostOs === 'windows') {
        if (isWindowsDenied(mods, key)) {
            return {
                kind: 'denied',
                canon,
                reason: `KEY_DENIED: system hotkey "${canon}" is blocked`,
            };
        }
        if (mods.size === 0 && exports.WINDOWS_BG_KEY_ALLOWLIST.has(key)) {
            return { kind: 'bg_allowed', canon, wireCombo: key };
        }
        return {
            kind: 'needs_foreground',
            canon,
            reason: `key "${canon}" cannot be sent in the background on this OS`,
        };
    }
    if (hostOs === 'darwin') {
        let darwinMods = mods;
        let darwinKey = key;
        if (key === '+') {
            const shifted = new Set(mods);
            shifted.add('shift');
            darwinMods = shifted;
            darwinKey = '=';
        }
        if (isDarwinDenied(mods, key) || isDarwinDenied(darwinMods, darwinKey)) {
            return {
                kind: 'denied',
                canon,
                reason: `KEY_DENIED: system hotkey "${canon}" is blocked`,
            };
        }
        if (mods.has('fn')) {
            const translated = DARWIN_FN_NAV[key];
            return { kind: 'bg_allowed', canon, wireCombo: translated };
        }
        const wireCombo = darwinWireCombo(darwinMods, darwinKey);
        if (exports.DARWIN_BG_KEY_ALLOWLIST.has(wireCombo) ||
            (opts?.allowXcodeKeys && exports.DARWIN_XCODE_BG_KEY_ALLOWLIST.has(wireCombo))) {
            return { kind: 'bg_allowed', canon, wireCombo };
        }
        return {
            kind: 'needs_foreground',
            canon,
            reason: `key "${canon}" is outside the background key allowlist`,
        };
    }
    if (isWindowsDenied(mods, key) || isDarwinDenied(mods, key)) {
        return {
            kind: 'denied',
            canon,
            reason: `KEY_DENIED: system hotkey "${canon}" is blocked`,
        };
    }
    return {
        kind: 'needs_foreground',
        canon,
        reason: `background key "${canon}" requires a known host OS`,
    };
}
class InvalidArg extends Error {
}
exports.InvalidArg = InvalidArg;
function utf8Bytes(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        if (c < 0x80) {
            n += 1;
        }
        else if (c < 0x800) {
            n += 2;
        }
        else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
            const lo = s.charCodeAt(i + 1);
            if (lo >= 0xdc00 && lo <= 0xdfff) {
                n += 4;
                i++;
            }
            else {
                n += 3;
            }
        }
        else {
            n += 3;
        }
    }
    return n;
}
function flagOn(v, def = false) {
    if (typeof v === 'function') {
        return v();
    }
    return v === undefined ? def : v === true;
}
function needStr(v, what, re) {
    if (typeof v !== 'string' || (re && !re.test(v))) {
        throw new InvalidArg(`${what} must be a valid string`);
    }
    return v;
}
function needInt(v, what, min, max) {
    if (typeof v !== 'number' ||
        !Number.isFinite(v) ||
        !Number.isInteger(v) ||
        v < min ||
        v > max) {
        throw new InvalidArg(`${what} must be an integer in ${min}..${max}`);
    }
    return v === 0 ? 0 : v;
}
function optWinId(v, allowZero) {
    if (v === undefined || v === null) {
        return undefined;
    }
    return needInt(v, 'windowId', allowZero ? 0 : 1, MAX_UINT32);
}
function optHoldMs(v) {
    if (v === undefined || v === null) {
        return 0;
    }
    return needInt(v, 'holdMs', 0, computerOps_1.MAX_POINTER_HOLD_MS);
}
function parsePoint(v, what) {
    if (!Array.isArray(v) ||
        v.length !== 2 ||
        !hasOwn.call(v, 0) ||
        !hasOwn.call(v, 1)) {
        throw new InvalidArg(`${what} must be a [x, y] pair in 0..1000`);
    }
    const [x, y] = v;
    if (typeof x !== 'number' ||
        typeof y !== 'number' ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        x < 0 ||
        x > 1000 ||
        y < 0 ||
        y > 1000) {
        throw new InvalidArg(`${what} coordinates must be in 0..1000`);
    }
    return [x === 0 ? 0 : x, y === 0 ? 0 : y];
}
function parseTarget(v, what) {
    if (typeof v === 'string') {
        return { ref: needStr(v, what, REF_RE) };
    }
    if (Array.isArray(v)) {
        return { point: parsePoint(v, what) };
    }
    if (v && typeof v === 'object') {
        const o = v;
        const hasRef = o['ref'] !== undefined;
        const hasPt = o['point'] !== undefined;
        if (!hasRef && !hasPt) {
            throw new InvalidArg(`${what} must specify ref or point`);
        }
        return {
            ...(hasRef ? { ref: needStr(o['ref'], `${what}.ref`, REF_RE) } : {}),
            ...(hasPt ? { point: parsePoint(o['point'], `${what}.point`) } : {}),
        };
    }
    throw new InvalidArg(`${what} must be a valid target`);
}
function parseMods(v) {
    if (v === undefined || v === null) {
        return [];
    }
    if (!Array.isArray(v) || v.length > 5) {
        throw new InvalidArg('modifiers must be an array of at most 5 modifiers');
    }
    const out = [];
    const seen = new Set();
    for (let i = 0; i < v.length; i++) {
        if (!hasOwn.call(v, i)) {
            throw new InvalidArg('modifiers entries must be strings');
        }
        const raw = v[i];
        if (typeof raw !== 'string') {
            throw new InvalidArg('modifiers entries must be strings');
        }
        const m = (0, intentFacade_1.normalizeIntentModifier)(raw);
        if (!m) {
            throw new InvalidArg(`unknown modifier "${raw}"`);
        }
        if (!seen.has(m)) {
            seen.add(m);
            out.push(m);
        }
    }
    return out;
}
function formatTarget(t, wid) {
    if (!t) {
        return wid && wid > 0 ? `w${wid}` : 'focused';
    }
    const pt = t.point
        ? `[${Math.round(t.point[0])},${Math.round(t.point[1])}]`
        : '';
    if (t.ref && pt) {
        return `${t.ref}@${pt}`;
    }
    if (t.ref) {
        return t.ref;
    }
    return wid && wid > 0 ? `w${wid}:${pt}` : pt;
}
function parseMenuItems(rawPath) {
    if (!Array.isArray(rawPath) || rawPath.length > computerOps_1.MAX_MENU_PATH_ITEMS) {
        throw new InvalidArg(`menu path must be an array of at most ${computerOps_1.MAX_MENU_PATH_ITEMS} strings`);
    }
    const items = [];
    for (let i = 0; i < rawPath.length; i++) {
        if (!hasOwn.call(rawPath, i) || typeof rawPath[i] !== 'string') {
            throw new InvalidArg('menu path must be an array of strings');
        }
        if (rawPath[i].length > computerOps_1.MAX_MENU_ITEM_BYTES * 4) {
            throw new InvalidArg(`menu path item ${i} exceeds ${computerOps_1.MAX_MENU_ITEM_BYTES} UTF-8 bytes`);
        }
        items.push(rawPath[i]);
    }
    const norm = (0, computerOps_1.normalizeMenuPath)(items);
    if ('error' in norm) {
        throw new InvalidArg(norm.error);
    }
    return norm.path;
}
function parseViaPoints(rawVia) {
    if (rawVia === undefined || rawVia === null) {
        return [];
    }
    if (!Array.isArray(rawVia) || rawVia.length > computerOps_1.MAX_DRAG_VIA_POINTS) {
        throw new InvalidArg(`via must be an array of at most ${computerOps_1.MAX_DRAG_VIA_POINTS} [x, y] pairs`);
    }
    const via = [];
    for (let i = 0; i < rawVia.length; i++) {
        if (!hasOwn.call(rawVia, i)) {
            throw new InvalidArg(`via[${i}] must be a [x, y] pair in 0..1000`);
        }
        via.push(parsePoint(rawVia[i], `via[${i}]`));
    }
    return via;
}
function boundsCenter(b) {
    if (!b || !(b.w > 0) || !(b.h > 0)) {
        return undefined;
    }
    const x0 = Math.max(0, b.x);
    const x1 = Math.min(1000, b.x + b.w);
    const y0 = Math.max(0, b.y);
    const y1 = Math.min(1000, b.y + b.h);
    if (!(x1 > x0) || !(y1 > y0)) {
        return undefined;
    }
    return [(x0 + x1) / 2, (y0 + y1) / 2];
}
function wpt(v, size) {
    return Math.min((v / 1000) * size, Math.max(size - 0.5, 0));
}
function mk(init) {
    return (0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, init);
}
function splitTypeSegments(text, submit) {
    const segs = [];
    let buf = [];
    const flushBuf = () => {
        if (buf.length === 0) {
            return;
        }
        for (let i = 0; i < buf.length; i += computerOps_1.MAX_AX_TYPE_RUNES) {
            const slice = buf.slice(i, i + computerOps_1.MAX_AX_TYPE_RUNES);
            const chunk = slice.join('');
            const err = (0, computerOps_1.axTypeTextError)(chunk);
            if (err) {
                throw new InvalidArg(err);
            }
            segs.push({ kind: 'text', text: chunk, chars: slice.length });
        }
        buf = [];
    };
    const chars = [...text];
    for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === '\r' && i + 1 < chars.length && chars[i + 1] === '\n') {
            flushBuf();
            segs.push({ kind: 'key', combo: 'return', chars: 2 });
            i++;
        }
        else if (ch === '\r' || ch === '\n') {
            flushBuf();
            segs.push({ kind: 'key', combo: 'return', chars: 1 });
        }
        else if (ch === '\t') {
            flushBuf();
            segs.push({ kind: 'key', combo: 'tab', chars: 1 });
        }
        else {
            buf.push(ch);
        }
    }
    flushBuf();
    if (submit) {
        segs.push({ kind: 'key', combo: 'return', chars: 0 });
    }
    if (segs.length > exports.MAX_TYPE_SEGMENTS) {
        throw new InvalidArg(`type expands to more than ${exports.MAX_TYPE_SEGMENTS} background segments`);
    }
    return segs;
}
function boundsReply(out) {
    const b = out.result.results[0]?.targetBounds;
    if (!b) {
        return {};
    }
    return {
        bounds: {
            x: b.xPoints,
            y: b.yPoints,
            width: b.widthPoints,
            height: b.heightPoints,
        },
    };
}
class IntentCallContext {
    constructor(host, verb, read) {
        this.host = host;
        this.verb = verb;
        this.read = read;
        this.app = '';
        this.target = '';
        this.attempted = [];
        this.lastRoute = '';
        this.anyAmbiguous = false;
        this.anyRepeatSuppressed = false;
        this.extraMutating = 0;
    }
    /** Records that a non-final substep parked on `NEEDS_CONFIRMATION` (never typed text). */
    noteParkedPartial(route, charsTyped) {
        const partial = {
            route: sanitizeOpRoute(route) || 'substep',
        };
        if (typeof charsTyped === 'number' &&
            Number.isInteger(charsTyped) &&
            charsTyped >= 0) {
            partial.charsTyped = charsTyped;
        }
        this.host.recordParkedPartial?.(partial);
    }
    /** Charges `extra` expanded mutating ops atomically (rolling back on failure). */
    chargeExtraMutating(extra, messageSuffix = '') {
        let charged = 0;
        for (let i = 0; i < extra; i++) {
            const err = this.host.chargeOp(false);
            if (err) {
                for (let j = 0; j < charged; j++) {
                    this.host.refundOp(false);
                }
                return 'kill' in err
                    ? this.failKill(err.kill.code, `${err.kill.message}${messageSuffix}`)
                    : err;
            }
            charged++;
        }
        this.extraMutating += charged;
        return undefined;
    }
    /** Refunds unexecuted extra mutating ops reserved by `chargeExtraMutating`. */
    refundExtraMutating(count) {
        const n = Math.min(Math.max(0, count), this.extraMutating);
        for (let i = 0; i < n; i++) {
            this.host.refundOp(false);
        }
        this.extraMutating -= n;
    }
    noteRoute(route) {
        if (!OP_ROUTE_RE.test(route)) {
            return;
        }
        if (this.attempted.length < exports.MAX_FAILED_OP_ATTEMPTED_ROUTES &&
            !this.attempted.includes(route)) {
            this.attempted.push(route);
        }
    }
    setTarget(app, target) {
        this.app = app;
        this.target = sanitizeWireText(target, exports.MAX_TARGET_BYTES);
        this.host.setCallContext(this.app, this.target, this.read);
    }
    async resolveAllowedApp(rawApp, verb) {
        let app = rawApp;
        this.setTarget(app, app);
        if (this.host.requireApp(app) !== undefined ||
            (verb === 'menu' && !!this.host.opts.resolveApp && !app.includes('.'))) {
            const r = await this.host.resolveApp(app);
            if (r.failed) {
                return {
                    answer: this.failCatchable('APP_LOOKUP_FAILED', `APP_LOOKUP_FAILED: could not look up the app ${(0, computerOps_1.truncateUtf8)(app, 255)} right now; retry, or name it by app id`),
                };
            }
            if (verb === 'menu' && r.bundleId) {
                const denied = (0, computerOps_1.deniedMenuBundleId)(r.bundleId);
                if (denied) {
                    this.setTarget(denied, denied);
                    return {
                        answer: this.failKill('APP_DENIED', `APP_DENIED: ${denied} cannot be targeted by app.menu`),
                    };
                }
            }
            if (r.bundleId && this.host.requireApp(r.bundleId) === undefined) {
                app = r.bundleId;
                this.setTarget(app, app);
            }
        }
        if (verb === 'menu') {
            const denied = (0, computerOps_1.deniedMenuBundleId)(app);
            if (denied) {
                this.setTarget(denied, denied);
                return {
                    answer: this.failKill('APP_DENIED', `APP_DENIED: ${denied} cannot be targeted by app.menu`),
                };
            }
        }
        const denied = this.host.requireApp(app);
        if (denied !== undefined) {
            return {
                answer: this.failKill('APP_NEEDS_PERMISSION', `APP_NEEDS_PERMISSION: ${(0, computerOps_1.truncateUtf8)(denied, 255)} is not one of this call's apps; pass it in apps on the next desktop call`),
            };
        }
        return { app };
    }
    async exec(route, legacyMethod, action, pace, meta, finalStep = true) {
        if (pace) {
            await this.host.paceInput();
        }
        if (this.host.isClosed()) {
            return { kind: 'abort', answer: this.interrupted(this.app) };
        }
        this.noteRoute(route);
        if (OP_ROUTE_RE.test(route)) {
            this.lastRoute = route;
        }
        let out;
        try {
            const hasMeta = meta && (meta.fromRef || meta.toRef || meta.requireApproval);
            out = await this.host.opts.exec(action, hasMeta ? meta : undefined);
        }
        catch (err) {
            return {
                kind: 'abort',
                answer: this.failKill('ACTION_FAILED', `ACTION_FAILED: ${this.verb} failed: ${String(err)}`, route),
            };
        }
        if (out.fatalBeforeAction) {
            this.host.markCallUnrecorded();
            this.host.refundOp(this.read);
            this.refundExtraMutating(this.extraMutating);
            const code = out.result.errorCode || 'ACTION_FAILED';
            const message = out.result.error || code;
            return {
                kind: 'abort',
                answer: this.host.isClosed()
                    ? this.host.endedAnswer
                    : { kill: { code, message } },
            };
        }
        if (out.attemptedRoutes) {
            for (const ar of out.attemptedRoutes) {
                this.noteRoute(ar);
            }
        }
        const r = out.result;
        const a = r.results[0];
        const resolvedApp = a?.resolvedBundleId || this.app;
        if (!r.ok || (a && !a.ok)) {
            const failure = this.classifyFailure(legacyMethod, out, resolvedApp, action);
            if (!finalStep && failure.code === 'NEEDS_CONFIRMATION') {
                this.noteParkedPartial(route);
            }
            if (this.host.isClosed()) {
                const status = failure.code === 'USER_TAKEOVER' ||
                    failure.code === this.host.interruptedCode
                    ? this.host.interruptedCode
                    : failure.code;
                this.host.recordEnd(resolvedApp, status, {
                    via: route,
                    outcome: status === this.host.interruptedCode
                        ? 'interrupted'
                        : outcomeForStatus(status),
                });
                return { kind: 'abort', answer: this.host.endedAnswer };
            }
            return { kind: 'fail', failure };
        }
        const bgAmbiguous = a?.bgAmbiguous === true;
        const repeatSuppressed = a?.repeatSuppressed === true;
        if (bgAmbiguous) {
            this.anyAmbiguous = true;
        }
        if (repeatSuppressed) {
            this.anyRepeatSuppressed = true;
        }
        const bgPointerFired = bgAmbiguous ||
            repeatSuppressed ||
            (out.attemptedRoutes ?? []).some(isBgPointerRoute) ||
            (out.via ? isBgPointerRoute(out.via) : false);
        if (this.host.isClosed()) {
            if (!finalStep) {
                return { kind: 'abort', answer: this.interrupted(resolvedApp) };
            }
            this.host.recordEnd(resolvedApp, 'ok', {
                bgAmbiguous: this.anyAmbiguous || undefined,
                repeatSuppressed: this.anyRepeatSuppressed || undefined,
                via: route,
                outcome: this.anyAmbiguous ? 'ambiguous' : 'landed',
            });
            return { kind: 'abort', answer: this.host.endedAnswer };
        }
        return {
            kind: 'ok',
            out,
            app: resolvedApp,
            bgAmbiguous,
            repeatSuppressed,
            bgPointerFired,
        };
    }
    classifyFailure(legacyMethod, out, app, action) {
        const r = out.result;
        const a = r.results[0];
        const rawCode = (a && !a.ok ? a.errorCode : r.errorCode) || 'ACTION_FAILED';
        const rawText = (a && !a.ok ? a.error : r.error) || rawCode;
        const errorReason = out.errorReason ?? '';
        const unsup = a?.unsupported ?? r.unsupported;
        const unsupCode = (unsup?.code ?? '').split(':')[0].toLowerCase();
        const reason = unsup?.reason ?? computer_payload_pb_1.ComputerUnsupported_Reason.REASON_UNSPECIFIED;
        const fallback = unsup?.fallback ?? computer_payload_pb_1.ComputerUnsupported_Fallback.UNSPECIFIED;
        let mapped = this.host.mapScriptCode(legacyMethod, rawCode, rawText);
        if (mapped === 'SYSTEM_HOTKEY_DENIED') {
            mapped = 'KEY_DENIED';
        }
        else if (mapped === 'SECURE_FIELD_REFUSED') {
            mapped = 'SECURE_FIELD';
        }
        const isGenericActionFail = rawCode === 'ACTION_FAILED' || rawCode === 'AX_ACTION_FAILED';
        // Preserve non-generic uncatchable codes (APP_DENIED, USER_STOP,
        // USER_TAKEOVER, URL_POLICY_BLOCKED, etc.) so interpolated text or stale
        // reasons can never downgrade or rewrite them.
        let code;
        if (!isGenericActionFail && !this.host.catchableCodes.has(mapped)) {
            code = mapped;
        }
        else if (errorReason === 'SECURE_FIELD' ||
            errorReason === 'SECURE_FIELD_REFUSED' ||
            unsupCode === 'secure_field' ||
            unsupCode === 'secure_field_refused' ||
            reason === computer_payload_pb_1.ComputerUnsupported_Reason.SECURE_FIELD) {
            code = 'SECURE_FIELD';
        }
        else if (errorReason === 'KEY_DENIED') {
            code = 'KEY_DENIED';
        }
        else if (HARD_STOP_CODES.has(errorReason) &&
            !this.host.catchableCodes.has(errorReason)) {
            code = errorReason;
        }
        else if (mapped === 'WINDOW_CONTROL') {
            code = 'WINDOW_CONTROL';
        }
        else if (isGenericActionFail &&
            /\bSECURE_FIELD(?:_REFUSED)?\b|password field|secure text field/i.test(rawText)) {
            code = 'SECURE_FIELD';
        }
        else if (errorReason === 'WINDOW_PROTECTED' ||
            unsupCode === 'window_protected' ||
            (isGenericActionFail && /\bWINDOW_PROTECTED\b/.test(rawText))) {
            code = 'WINDOW_PROTECTED';
        }
        else if (errorReason === 'ELEMENT_DISABLED' ||
            unsupCode === 'element_disabled' ||
            (isGenericActionFail && /\bELEMENT_DISABLED\b/.test(rawText))) {
            code = 'ELEMENT_DISABLED';
        }
        else {
            code = mapped;
        }
        const isMenuBarTitle = rawCode === 'MENU_BAR_TITLE' ||
            (isGenericActionFail && /MENU_BAR_TITLE:/.test(rawText));
        const isSetValueConfirm = legacyMethod === 'axSetValue' && action.confirm === true;
        const winPreDispatchConfirm = this.host.hostOs === 'windows' &&
            isSetValueConfirm &&
            !HARD_STOP_CODES.has(code) &&
            (rawCode === 'UNSUPPORTED_ON_WINDOWS' ||
                code === 'ACTION_NOT_SUPPORTED' ||
                isGenericActionFail) &&
            /confirming a value after setting it \(confirm\) is not supported on Windows yet/i.test(rawText);
        const hardStop = HARD_STOP_CODES.has(code) ||
            (!isGenericActionFail &&
                !winPreDispatchConfirm &&
                !this.host.catchableCodes.has(code));
        const confirmUnsupported = reason === computer_payload_pb_1.ComputerUnsupported_Reason.CONFIRM_UNSUPPORTED;
        // macOS AXActuate.swift runs bgConfirmReturn after writing the value and
        // can throw ACTION_NOT_SUPPORTED / USER_IDLE without CONFIRM_UNSUPPORTED.
        const maybePostWriteConfirm = isSetValueConfirm && !winPreDispatchConfirm;
        const bgAmbiguous = a?.bgAmbiguous === true;
        const repeatSuppressed = a?.repeatSuppressed === true;
        const bgPointerFired = bgAmbiguous ||
            repeatSuppressed ||
            BG_POINTER_FIRED_UNSUP_CODES.has(unsupCode) ||
            (out.attemptedRoutes ?? []).some(isBgPointerRoute) ||
            (out.via ? isBgPointerRoute(out.via) : false);
        const selectionNoop = code === 'SELECTION_UNCHANGED' ||
            reason === computer_payload_pb_1.ComputerUnsupported_Reason.SELECTION_IGNORED ||
            unsupCode === 'selection_ignored' ||
            unsupCode === 'selection_unchanged';
        const postDispatch = selectionNoop ||
            POST_DISPATCH_UNSUP_CODES.has(unsupCode) ||
            bgPointerFired;
        const userYield = reason === computer_payload_pb_1.ComputerUnsupported_Reason.APP_FRONTMOST ||
            reason === computer_payload_pb_1.ComputerUnsupported_Reason.USER_IDLE ||
            unsupCode === 'app_frontmost' ||
            unsupCode === 'user_idle' ||
            unsupCode === 'screen_locked';
        const readOnly = !hardStop &&
            (code === 'ACTION_NOT_SUPPORTED' || isGenericActionFail) &&
            (unsupCode === 'read_only' ||
                unsupCode === 'readonly' ||
                /\bread[- ]?only\b|\bES_READONLY\b/i.test(rawText));
        const resnapshot = fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.RESNAPSHOT;
        const targetCovered = reason === computer_payload_pb_1.ComputerUnsupported_Reason.TARGET_COVERED;
        const preDispatch = !hardStop &&
            !isMenuBarTitle &&
            !confirmUnsupported &&
            !maybePostWriteConfirm &&
            !postDispatch &&
            !userYield &&
            !readOnly &&
            !targetCovered &&
            !resnapshot &&
            (PRE_DISPATCH_REASONS.has(reason) ||
                code === 'NO_AX_ACTION' ||
                winPreDispatchConfirm);
        const staleOrMissing = code === 'STALE_REF' || code === 'ELEMENT_NOT_FOUND';
        const zeroBounds = !hardStop &&
            !postDispatch &&
            (unsupCode === 'no_frame' ||
                unsupCode === 'no_visible_bounds' ||
                ((isGenericActionFail ||
                    code === 'ACTION_NOT_SUPPORTED' ||
                    code === 'NO_AX_ACTION') &&
                    /zero[- ]?(?:size|bounds|rect|area|frame)|empty bounds|no (?:readable |visible )?bounds|no (?:visible )?frame on screen/i.test(rawText)));
        const wantsFg = !hardStop &&
            !readOnly &&
            fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP;
        return {
            app,
            code,
            rawCode,
            message: this.host.stripFreezeTags(rawText),
            reason,
            fallback,
            wantsFg,
            hardStop,
            preDispatch,
            postDispatch,
            resnapshot,
            targetCovered,
            staleOrMissing,
            zeroBounds,
            selectionNoop,
            confirmUnsupported,
            winPreDispatchConfirm,
            maybePostWriteConfirm,
            userYield,
            readOnly,
            bgPointerFired,
            bgAmbiguous,
            repeatSuppressed,
        };
    }
    ok(app, via, result, hints) {
        const bgAmbiguous = this.anyAmbiguous || hints?.bgAmbiguous === true;
        const repeatSuppressed = this.anyRepeatSuppressed || hints?.repeatSuppressed === true;
        this.host.recordEnd(app, 'ok', {
            bgAmbiguous: bgAmbiguous || undefined,
            repeatSuppressed: repeatSuppressed || undefined,
            via,
            outcome: hints?.outcome ?? (bgAmbiguous ? 'ambiguous' : 'landed'),
        });
        return { result };
    }
    interrupted(app) {
        const code = this.host.interruptedCode;
        this.host.recordEnd(app, code, {
            via: this.lastRoute,
            outcome: 'interrupted',
        });
        return this.host.endedAnswer;
    }
    needsForeground(app, reason, via = '') {
        const targetApp = app || this.app;
        if (isBackgroundOnlyApp(targetApp, this.host.backgroundOnlyAppIds)) {
            this.host.noteFgSuppressed?.();
            return this.failCatchable('ACTION_NOT_SUPPORTED', `ACTION_NOT_SUPPORTED: ${reason} (background-only app cannot enter foreground)`, via);
        }
        return this.failKill('NEEDS_FOREGROUND', `NEEDS_FOREGROUND: ${reason}`, via);
    }
    finishFailure(f, via) {
        const app = f.app || this.app;
        this.app = app;
        if (f.wantsFg) {
            return this.needsForeground(app, f.message, via);
        }
        if (f.readOnly ||
            f.hardStop ||
            isBackgroundOnlyApp(app, this.host.backgroundOnlyAppIds)) {
            this.host.noteFgSuppressed?.();
        }
        const hints = {
            bgAmbiguous: this.anyAmbiguous || f.bgAmbiguous || undefined,
            repeatSuppressed: this.anyRepeatSuppressed || f.repeatSuppressed || undefined,
        };
        if (this.host.catchableCodes.has(f.code)) {
            return this.failCatchable(f.code, f.message, via, hints);
        }
        return this.failKill(f.code, f.message, via, hints);
    }
    failCatchable(code, message, via = '', hints) {
        const seq = this.host.recordEnd(this.app, code, {
            ...hints,
            via: via || this.lastRoute,
            outcome: 'failed',
        });
        this.host.recordFailedOp({
            seq,
            method: this.verb,
            app: this.app,
            target: this.target,
            errorCode: code,
            message,
            line: 0,
            attemptedRoutes: [...this.attempted],
        });
        return this.host.catchable(code, message);
    }
    failKill(code, message, via = '', hints) {
        const seq = this.host.recordEnd(this.app, code, {
            ...hints,
            via: via || this.lastRoute,
            outcome: code === this.host.interruptedCode
                ? 'interrupted'
                : outcomeForStatus(code),
        });
        this.host.recordFailedOp({
            seq,
            method: this.verb,
            app: this.app,
            target: this.target,
            errorCode: code,
            message,
            line: 0,
            attemptedRoutes: [...this.attempted],
        });
        return { kill: { code, message } };
    }
}
exports.IntentCallContext = IntentCallContext;
/** True when a failed step definitely did not dispatch, so `pendingApproval` stays armed. */
function shouldRestoreApproval(f) {
    if (f.maybePostWriteConfirm ||
        f.bgPointerFired ||
        f.postDispatch ||
        f.code === 'TARGET_CHANGED') {
        return false;
    }
    const preDispatchNoFallback = !f.hardStop &&
        !f.confirmUnsupported &&
        (f.targetCovered ||
            (f.resnapshot &&
                (PRE_DISPATCH_REASONS.has(f.reason) || f.code === 'NO_AX_ACTION')));
    return (f.preDispatch ||
        preDispatchNoFallback ||
        f.userYield ||
        f.staleOrMissing ||
        f.zeroBounds ||
        f.readOnly ||
        f.code === 'ELEMENT_DISABLED' ||
        f.code === 'WINDOW_GEOMETRY_CHANGED');
}
/** Fails closed when `desktop.confirm` precedes a verb whose L3 op is ungated. */
function rejectUngatedApproval(ctx) {
    if (!ctx.host.takePendingApproval()) {
        return undefined;
    }
    return ctx.failKill('GATE_UNSUPPORTED', `GATE_UNSUPPORTED: app.${ctx.verb} cannot be confirmation-gated yet`);
}
/** Resolves a parsed target to a normalized `[0, 1000]` window point. */
function resolveTargetPoint(target, meta, app, ctx, preferExplicitPoint = false) {
    if (!target.ref) {
        return { point: target.point };
    }
    const center = boundsCenter(meta?.bounds);
    const pt = preferExplicitPoint
        ? (target.point ?? center)
        : (center ?? target.point);
    if (pt) {
        return { point: pt };
    }
    if (!meta) {
        return {
            answer: ctx.failCatchable('STALE_REF', `STALE_REF: unknown ref ${target.ref}; call app.observe() first`),
        };
    }
    return {
        answer: ctx.needsForeground(app, `ref ${target.ref} has no non-zero bounds for background pointer input`),
    };
}
/** Translates canonical pointer modifiers for the actuator's OS. */
function translatePointerMods(mods, app, ctx) {
    if (ctx.host.hostOs === 'windows') {
        // Match bg_input_pure.cc: check cmd/fn (invalid) before alt (needs FG).
        if (mods.includes('cmd') || mods.includes('fn')) {
            return {
                answer: ctx.failCatchable('INVALID_ARGUMENT', 'INVALID_ARGUMENT: cmd and fn pointer modifiers are not valid on this OS'),
            };
        }
        if (mods.includes('alt')) {
            return {
                answer: ctx.needsForeground(app, 'alt pointer modifier cannot be delivered in the background on this OS'),
            };
        }
        return { mods: [...mods] };
    }
    if (ctx.host.hostOs === 'darwin') {
        return { mods: mods.map((m) => (m === 'alt' ? 'option' : m)) };
    }
    return { mods: [...mods] };
}
/** Checks background window-pointer capabilities before dispatching a pointer op. */
function checkBgPointerCaps(app, needsExt, needsVia, ctx) {
    if (ctx.host.opts.windowCoordinates !== true ||
        !flagOn(ctx.host.opts.backgroundWindowPointer)) {
        return ctx.needsForeground(app, 'background window pointer input is not available');
    }
    if (needsExt && !flagOn(ctx.host.opts.extendedWindowPointer)) {
        return ctx.needsForeground(app, 'extended background window pointer input is not available');
    }
    if (needsVia && !flagOn(ctx.host.opts.dragWaypoints, true)) {
        return ctx.needsForeground(app, 'background drag waypoints are not available');
    }
    return undefined;
}
/** Validates and executes one background `AX_KEY` substep. */
async function execAxKey(ctx, app, ref, winId, wireCombo, approval, finalStep = true, restoreOnArgErr = true, refundOnArgErr = 0) {
    const action = ref
        ? mk({ type: computer_payload_pb_1.ComputerActionType.AX_KEY, ref, keys: wireCombo })
        : mk({
            type: computer_payload_pb_1.ComputerActionType.AX_KEY,
            app,
            windowId: winId,
            keys: wireCombo,
        });
    const argErr = (0, computerOps_1.axKeyActionArgsError)(action);
    if (argErr) {
        if (refundOnArgErr > 0) {
            ctx.refundExtraMutating(refundOnArgErr);
        }
        if (restoreOnArgErr) {
            ctx.host.restorePendingApproval(approval);
        }
        throw new InvalidArg(argErr);
    }
    return ctx.exec('ax_key', 'axKey', action, true, approval ? { requireApproval: approval } : undefined, finalStep);
}
/** Sends the trailing background Return after `ax_set_value` wrote `charsTyped` runes. */
async function sendTrailingReturn(ctx, app, ref, winId, via, approval, charsTyped, chargeExtra) {
    const suffix = charsTyped > 0 ? ` (chars_typed=${charsTyped})` : '';
    if (!flagOn(ctx.host.opts.backgroundKeys) ||
        classifyIntentKeyCombo('return', ctx.host.hostOs).kind !== 'bg_allowed') {
        return ctx.needsForeground(app, `background Return is unavailable to submit${suffix}`);
    }
    if (chargeExtra) {
        const over = ctx.chargeExtraMutating(1, suffix);
        if (over) {
            return over;
        }
    }
    const ret = await execAxKey(ctx, app, ref, winId, 'return', approval, true, false, 1);
    if (ret.kind === 'abort') {
        return ret.answer;
    }
    if (ret.kind === 'fail') {
        const f = ret.failure;
        return ctx.finishFailure(suffix ? { ...f, message: `${f.message}${suffix}` } : f, 'ax_key');
    }
    return ctx.ok(ret.app, via, {
        status: ctx.anyAmbiguous ? 'ambiguous' : 'ok',
        via,
        appId: ret.app,
        chars_typed: charsTyped,
    });
}
/** Runs pre-split `AX_TYPE`/`AX_KEY` segments, gating every segment under `approval`. */
async function runTypeSegments(ctx, app, ref, winId, segs, approval, alreadyUsedKey, canRestore) {
    let curApp = app;
    let usedText = false;
    let usedKey = alreadyUsedKey;
    let charsTyped = 0;
    for (let i = 0; i < segs.length; i++) {
        if (ctx.host.isClosed()) {
            return ctx.interrupted(curApp);
        }
        const seg = segs[i];
        const isLast = i === segs.length - 1;
        const restoreHere = canRestore && i === 0;
        let step;
        let route;
        if (seg.kind === 'text') {
            usedText = true;
            route = 'ax_type';
            const action = ref
                ? mk({ type: computer_payload_pb_1.ComputerActionType.AX_TYPE, ref, text: seg.text })
                : mk({
                    type: computer_payload_pb_1.ComputerActionType.AX_TYPE,
                    app: curApp,
                    windowId: winId,
                    text: seg.text,
                });
            const argErr = (0, computerOps_1.axTypeActionArgsError)(action);
            if (argErr) {
                ctx.refundExtraMutating(segs.length - i);
                if (restoreHere) {
                    ctx.host.restorePendingApproval(approval);
                }
                throw new InvalidArg(argErr);
            }
            step = await ctx.exec('ax_type', 'axType', action, true, approval ? { requireApproval: approval } : undefined, isLast);
        }
        else {
            usedKey = true;
            route = 'ax_key';
            step = await execAxKey(ctx, curApp, ref, winId, seg.combo, approval, isLast, restoreHere, segs.length - i);
        }
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            ctx.refundExtraMutating(segs.length - 1 - i);
            if (!isLast && step.failure.code === 'NEEDS_CONFIRMATION') {
                ctx.noteParkedPartial(route, charsTyped + seg.chars);
            }
            if (restoreHere && shouldRestoreApproval(step.failure)) {
                ctx.host.restorePendingApproval(approval);
            }
            const f = step.failure;
            return ctx.finishFailure(charsTyped > 0
                ? { ...f, message: `${f.message} (chars_typed=${charsTyped})` }
                : f, route);
        }
        charsTyped += seg.chars;
        curApp = step.app;
    }
    const via = usedText && usedKey ? 'ax_type+ax_key' : usedText ? 'ax_type' : 'ax_key';
    return ctx.ok(curApp, via, {
        status: ctx.anyAmbiguous ? 'ambiguous' : 'ok',
        via,
        appId: curApp,
        chars_typed: charsTyped,
    });
}
