"use strict";
/**
 * @fileoverview Script mode, Zone B: the mediator between the untrusted
 * script (Zone C, `agy-desktop-script`, which can only send JSON-RPC calls on
 * its stdio) and the computer action layer. Every call is checked here
 * (method allowlist, arguments, op and screenshot budgets, the declared
 * foreground, the request's apps) and then run as a one-action batch through
 * the same Layer 2 path as any batch action (`exec`), so every fence, policy
 * and confinement check of batch mode applies unchanged (rt SM-1). Nothing a
 * script does widens what the request allows (SM-2).
 *
 * Outcomes are classified (review P0-4): a UI miss is answered as a
 * catchable error the script can handle; anything else (a human fence,
 * consent, policy, confinement, contention, a budget) kills the script, and
 * the request's result carries the ledger of the calls made so far (P0-3).
 *
 * Pure apart from `exec`; never logs script source, text or values (SM-7).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScriptRpcMediator = exports.INTERRUPTED = exports.CATCHABLE_CODES = exports.SCRIPT_LIMITS = void 0;
exports.isCatchableScriptError = isCatchableScriptError;
exports.stripInternalFreezeTags = stripInternalFreezeTags;
exports.scriptCode = scriptCode;
const protobuf_1 = require("@bufbuild/protobuf");
const computer_payload_pb_1 = require("../proto/computer_payload_pb");
const computerOps_1 = require("./computerOps");
const parkedOps_1 = require("./parkedOps");
const intentMediator_1 = require("./intentMediator");
/** Script mode bounds (review P0-3, P1-1, P1-4; rt SM-4). */
exports.SCRIPT_LIMITS = {
    maxSourceBytes: 64 * 1024,
    /**
     * Calls that may change something (P0-3A): presses, values, selections,
     * scrolls, every foreground call but `screenshot`, the first `bindApp` of
     * an app (it may launch it), and any call not classified as a read.
     */
    maxMutatingOps: 64,
    /**
     * Reads (P0-3A): `axSnapshot`, `windowScreenshot`, `screenshot`, `sleep`
     * (so a wait loop is bounded too) and a repeated `bindApp` of an app.
     */
    maxReadOps: 128,
    /** All `axSnapshot` text a script may read, in UTF-8 bytes (P0-3A). */
    maxAxSnapshotBytes: 1024 * 1024,
    maxScreenshots: 16,
    maxConsecutiveErrors: 8,
    ledgerSize: 24,
    maxValueBytes: 256 * 1024,
    maxTargetBytes: 128,
    maxSleepMs: 10000,
    /** Least time between two input calls (click/type/key/drag/scroll). */
    minInputGapMs: 30,
};
/** UI misses the script may catch (review P0-4). */
exports.CATCHABLE_CODES = new Set([
    'STALE_REF',
    'ELEMENT_NOT_FOUND',
    'ELEMENT_DISABLED',
    'AX_ACTION_FAILED',
    'ACTION_NOT_SUPPORTED',
    'NOT_IMPLEMENTED',
    'VALUE_NOT_APPLIED',
    'NO_AX_ACTION',
    'SELECTION_UNCHANGED',
    'NO_WINDOW',
    'WINDOW_MINIMIZED_OR_CLOSED',
    'WINDOW_OFF_DISPLAY',
    'WINDOW_PROTECTED',
    'INVALID_ARGUMENT',
    // Window coordinates (app.click and co.).
    'NO_WINDOW_SCREENSHOT',
    'WINDOW_NOT_FOUND',
    'WINDOW_GEOMETRY_CHANGED',
    'HOVER_OCCLUDED',
    'GATE_BG_UNRESOLVABLE',
]);
/**
 * Confinement refusals, owner/frontmost/layer checks, and live user-pointer
 * yields that share `TARGET_CHANGED` but must remain fatal (uncatchable) in
 * scripts rather than treated as UI misses.
 */
const FATAL_TARGET_CHANGED_RE = /\byielded to live user pointer input\b|\bwould reach an app this batch does not hold\b|\b(?:no longer )?belongs to (?:another app|window \d+'s app)\b|\bis in window \d+, not target window \d+\b|\bdrag refs span distinct child windows\b|\bdeferred batch app\b|\bchanged owner\b|\bcame to the front\b|\bno longer contained and eligible\b|\blayer is no longer permitted\b|\bis not a standard dialog layer\b|\bwhat is under \([^)]+\) changed\b|\bembedded canvas\b.*\bunavailable \(app_frontmost\)|\bchanged while background typing\b/i;
/** True when a script action failure `(code, message)` is a catchable UI miss. */
function isCatchableScriptError(code, message) {
    if (code === 'TARGET_CHANGED') {
        return (message !== computerOps_1.ERR_TEXT.TARGET_CHANGED_LOCKED &&
            !FATAL_TARGET_CHANGED_RE.test(message));
    }
    return exports.CATCHABLE_CODES.has(code);
}
const BG_WINDOW_POINTER_METHODS = new Set([
    'click',
    'doubleClick',
    'tripleClick',
    'rightClick',
    'middleClick',
    'move',
    'drag',
    'scroll',
]);
const FOREGROUND_METHODS = new Set([
    'clickRef',
    'focusApp',
    'screenshot',
    'click',
    'doubleClick',
    'tripleClick',
    'rightClick',
    'middleClick',
    'move',
    'drag',
    'typeText',
    'keyCombo',
    'scroll',
]);
const INPUT_METHODS = new Set([
    'clickRef',
    'click',
    'doubleClick',
    'tripleClick',
    'rightClick',
    'middleClick',
    'move',
    'drag',
    'typeText',
    'keyCombo',
    'scroll',
]);
const ALL_METHODS = new Set([
    ...FOREGROUND_METHODS,
    'bindApp',
    'openFile',
    'axMenu',
    'axSnapshot',
    'axPress',
    'axSetValue',
    'axSelect',
    'axScroll',
    'axKey',
    'axType',
    'windowScreenshot',
    'sleep',
    'releaseForeground',
    'requestConfirmation',
]);
/**
 * P0-1B: the calls desktop.requestConfirmation applies to (the surface's
 * gated ops): the next one of them asks the user first.
 */
const GATED_METHODS = new Set([
    'openFile',
    'axMenu',
    'axPress',
    'axSetValue',
    'axSelect',
    'axKey',
    'axType',
    'clickRef',
    'click',
    'doubleClick',
    'tripleClick',
    'rightClick',
    'middleClick',
    'move',
    'drag',
    'scroll',
    'typeText',
    'keyCombo',
]);
/**
 * Ops in `GATED_METHODS` that L3 `SensitiveGate` / `isGatedCall` cannot gate
 * yet; fail closed with `GATE_UNSUPPORTED` instead of running unconfirmed or
 * leaking `pendingApproval` to a later call.
 */
const UNGATED_L3_METHODS = new Set([
    'openFile',
    'move',
    'drag',
    'scroll',
]);
/**
 * Reads (P0-3A). Everything else counts as mutating, so a method added later
 * is charged as a mutation until it is classified here. `bindApp` is a read
 * only when the script already bound that app (see ScriptRpcMediator).
 */
const READ_METHODS = new Set([
    'axSnapshot',
    'windowScreenshot',
    'screenshot',
    'sleep',
    'releaseForeground',
    // P0-1B: changes nothing; it only makes the next gated call ask first.
    'requestConfirmation',
]);
/** A ref as the LS bounds it: 1..64 of [A-Za-z0-9._:-]. */
const REF_RE = /^[A-Za-z0-9._:-]{1,64}$/;
/** A bundle id (what the request's allowed apps hold). */
/**
 * An app as a script names it: a bundle id or a display name (resolved to a
 * bundle id before anything runs); no control or format characters.
 */
const APP_RE = /^[^\p{Cc}\p{Cf}]{1,255}$/u;
const NAME_RE = /^[A-Za-z0-9 _.:-]{1,64}$/;
const MODIFIERS = new Set([
    'cmd',
    'shift',
    'option',
    'ctrl',
    'fn',
]);
/** The ledger status of a call the script's end cut short. */
exports.INTERRUPTED = 'INTERRUPTED';
const ENDED = {
    kill: { code: exports.INTERRUPTED, message: 'INTERRUPTED: the script ended' },
};
class Invalid extends Error {
}
/** A window-coordinate call without a recorded window screenshot. */
class NoWindowShot extends Error {
}
function str(v, what, re) {
    if (typeof v !== 'string' || (re && !re.test(v))) {
        throw new Invalid(`${what} must be a valid string`);
    }
    return v;
}
function optStr(v, what, re) {
    return v === undefined || v === null ? undefined : str(v, what, re);
}
function num(v, what, min, max) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
        throw new Invalid(`${what} must be a number in ${min}..${max}`);
    }
    return v;
}
function int(v, what, min, max) {
    const n = num(v, what, min, max);
    if (!Number.isInteger(n)) {
        throw new Invalid(`${what} must be an integer`);
    }
    return n;
}
function mods(v) {
    if (v === undefined || v === null) {
        return [];
    }
    if (!Array.isArray(v) || v.length > 5) {
        throw new Invalid('modifiers must be a list of cmd, shift, option, ctrl, fn');
    }
    return v.map((m) => {
        if (typeof m !== 'string' || !MODIFIERS.has(m)) {
            throw new Invalid('modifiers must be a list of cmd, shift, option, ctrl, fn');
        }
        return m;
    });
}
/** Strips internal helper freeze-code tags before surfacing error prose to callers. */
function stripInternalFreezeTags(message) {
    return message
        .replace(/\(\s*E1_SOURCE_OCCLUDED_FROZEN\s*,\s*/g, '(')
        .replace(/\s*\(\s*E1_SOURCE_OCCLUDED_FROZEN\s*\)/g, '')
        .replace(/\bE1_SOURCE_OCCLUDED_FROZEN:\s*/g, '')
        .trim();
}
/** Bytes of `s` (UTF-8), capped to `max` on a code point boundary. */
function capUtf8(s, max) {
    if (Buffer.byteLength(s, 'utf8') <= max) {
        return s;
    }
    let out = '';
    for (const ch of s) {
        if (Buffer.byteLength(out + ch, 'utf8') > max) {
            break;
        }
        out += ch;
    }
    return out;
}
/**
 * Maps a one-action batch failure to the script-mode code: the surface's
 * finer reason when it gave one (carried as the action's error code in
 * script mode), and the known texts of refusals older helpers report only as
 * ACTION_FAILED. An ACTION_FAILED of an element action is an AX miss; any
 * other unknown failure fails closed (uncatchable).
 */
function scriptCode(method, code, message) {
    switch (code) {
        case 'APP_NOT_ALLOWED':
            return 'APP_NEEDS_PERMISSION';
        case 'KEY_DENIED':
            return 'SYSTEM_HOTKEY_DENIED';
        case 'INVALID_ARGS':
            return 'INVALID_ARGUMENT';
        case 'URL_BLOCKED':
        case 'URL_NEEDS_PERMISSION':
            return 'URL_POLICY_BLOCKED';
        case 'PERMISSION_MISSING':
            return 'TCC_REVOKED';
        case 'MENU_BAR_TITLE':
            // A menu bar title isn't pressable (it would open the menu on the
            // user's screen); the script can press the menu item instead.
            return 'ACTION_NOT_SUPPORTED';
        case 'ACTION_FAILED': {
            if (/WINDOW_CONTROL:/.test(message)) {
                return 'WINDOW_CONTROL';
            }
            if (/MENU_BAR_TITLE:/.test(message)) {
                return 'ACTION_NOT_SUPPORTED';
            }
            if (/password field|secure text field/i.test(message)) {
                return 'SECURE_FIELD_REFUSED';
            }
            if (/has no window|no window/i.test(message)) {
                return 'NO_WINDOW';
            }
            if (method === 'axPress' ||
                method === 'axSetValue' ||
                method === 'axSelect' ||
                method === 'axScroll' ||
                method === 'axKey' ||
                method === 'axType') {
                if (method === 'axSetValue' && /\bVALUE_NOT_APPLIED:/.test(message)) {
                    return 'VALUE_NOT_APPLIED';
                }
                if (/ignored the selection|nothing changed/i.test(message)) {
                    return 'SELECTION_UNCHANGED';
                }
                return 'AX_ACTION_FAILED';
            }
            return code;
        }
        default:
            return code;
    }
}
/**
 * Interactive app-scoped v1 script methods that retain or swap the right 70%
 * Stage slot while Foreground Stage Mode is actively tiled/held. Read-only
 * `axSnapshot`/`windowScreenshot`, `bindApp`, and `sleep` are intentionally
 * omitted so passive inspection never activates an unstaged app.
 */
const V1_STICKY_FG_INTERACTIVE_METHODS = new Set([
    'click',
    'doubleClick',
    'tripleClick',
    'rightClick',
    'middleClick',
    'move',
    'drag',
    'scroll',
    'clickRef',
    'focusApp',
    'axPress',
    'axSetValue',
    'axSelect',
    'axScroll',
    'axMenu',
    'axKey',
    'axType',
    'openFile',
]);
/** The mediator of one script run. */
class ScriptRpcMediator {
    constructor(opts) {
        this.opts = opts;
        this.ledger = [];
        /** Per ledger entry: whether it was a read (evicted before mutations). */
        this.ledgerReads = [];
        /** Per ledger entry: route (`via`) and `outcome`, evicted in lockstep with `ledger`. */
        this.ledgerMeta = [];
        /** True iff `failedOp` came from a host `{error}` (catchable) RPC reply. */
        this.failedOpCatchable = false;
        /** Set when the last RPC suppressed foreground escalation (e.g. readonly, BG-only app). */
        this.fgSuppressed = false;
        /** True once `desktop.releaseForeground()` explicitly opted out in this script. */
        this.stickyFgReleased = false;
        /** True while at least one app-scoped call in this v1 script holds Sticky FG. */
        this.v1StickyFgActive = false;
        this.total = 0;
        this.mutatingOps = 0;
        this.readOps = 0;
        this.axSnapshotBytes = 0;
        /** Apps a `bindApp` already named in this script (lowercased). */
        this.boundApps = new Set();
        this.consecutiveErrors = 0;
        this.lastInputAt = -Infinity;
        /** Set when the script settled: no call runs after it (rt #1902, #1905). */
        this.closed = false;
        this.inflight = new Set();
        this.idleWaiters = [];
        this.screenshots = [];
        /** Names resolved to bundle ids in this script (found ones only). */
        this.resolved = new Map();
        this.allowed = new Set(opts.allowedAppIds.map((a) => a.toLowerCase()));
        this.now = opts.now ?? (() => Date.now());
        this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
        if (opts.contractVersion === 2) {
            this.intentRouter = new intentMediator_1.IntentRpcRouter();
        }
    }
    /** The last <= 24 calls, in order. */
    completedOps() {
        return [...this.ledger];
    }
    /** Route (`via`) and `outcome` aligned 1:1 with {@link completedOps}. */
    completedOpMeta() {
        return this.ledgerMeta.map((m) => ({ ...m }));
    }
    /**
     * The most recent failed (or interrupted) RPC since the last succeeding RPC
     * (never contains typed text), or `undefined` if none. Cleared on a
     * subsequent succeeding RPC so a caught UI miss is not blamed for a later
     * unrelated JS error.
     */
    lastFailedOp() {
        if (!this.failedOp) {
            return undefined;
        }
        return {
            ...this.failedOp,
            attemptedRoutes: [...this.failedOp.attemptedRoutes],
        };
    }
    /**
     * Whether {@link lastFailedOp} originated from a host-returned catchable
     * `{error}` reply (rather than `{kill}` or an interrupted in-flight call).
     */
    lastFailedOpWasCatchable() {
        return this.failedOp !== undefined && this.failedOpCatchable;
    }
    /** Non-final substep metadata when the last RPC parked on `NEEDS_CONFIRMATION`. */
    parkedPartial() {
        return this.parkedPartialOp ? { ...this.parkedPartialOp } : undefined;
    }
    /** True when the last RPC intentionally suppressed foreground escalation. */
    lastFgSuppressed() {
        return this.fgSuppressed;
    }
    /** Attaches a 1-based script line number (from a parsed stack) to `lastFailedOp()`. */
    setLastFailedOpLine(line) {
        if (this.failedOp && Number.isInteger(line) && line >= 0) {
            this.failedOp.line = line > 0 ? Math.min(line, 0xffffffff) : 0;
        }
    }
    /** Annotates deferred-batch drag ledger entries (`seq >= sinceSeq`) on flush. */
    annotateBgBatchHints(sinceSeq, hints) {
        if (!hints.bgAmbiguous && !hints.repeatSuppressed) {
            return;
        }
        for (let i = 0; i < this.ledger.length; i++) {
            const op = this.ledger[i];
            if (op.seq >= sinceSeq && op.method === 'drag' && op.status === 'ok') {
                if (hints.bgAmbiguous) {
                    op.bgAmbiguous = true;
                    op.outcome = 'ambiguous';
                    if (this.ledgerMeta[i]) {
                        this.ledgerMeta[i].outcome = 'ambiguous';
                    }
                }
                if (hints.repeatSuppressed) {
                    op.repeatSuppressed = true;
                }
            }
        }
    }
    /** How many calls the script made. */
    totalOps() {
        return this.total;
    }
    /**
     * Calls admitted within the mutating and read budgets so far (P0-3A). A
     * call refused for exceeding its budget is charged internally but never
     * dispatched, so it is not counted here: the counts never exceed the
     * budgets, and the OP_BUDGET_EXCEEDED kill names the refused call.
     */
    opCounts() {
        return {
            mutating: Math.min(this.mutatingOps, exports.SCRIPT_LIMITS.maxMutatingOps),
            read: Math.min(this.readOps, exports.SCRIPT_LIMITS.maxReadOps),
        };
    }
    /**
     * The script settled: every later or queued call is refused, and a call
     * still running records how it ended without answering (see
     * {@link abandonInflight}).
     */
    close() {
        this.closed = true;
    }
    /** Whether a call is between entry and its answer. */
    busy() {
        return this.inflight.size > 0;
    }
    /** Resolves once no call is in flight. */
    idle() {
        if (this.inflight.size === 0) {
            return Promise.resolve();
        }
        return new Promise((resolve) => this.idleWaiters.push(resolve));
    }
    knownMethods() {
        return this.intentRouter ? intentMediator_1.INTENT_METHOD_SET : ALL_METHODS;
    }
    /**
     * Records each call still in flight as INTERRUPTED now (its own end is
     * then not recorded), so the ledger copied for the result lists it.
     */
    abandonInflight() {
        const known = this.knownMethods();
        for (const c of this.inflight) {
            if (!known.has(c.method)) {
                continue;
            }
            this.end(c, c.app, exports.INTERRUPTED);
            if (!c.fatalBeforeAction && c.status === exports.INTERRUPTED) {
                this.failedOpCatchable = false;
                this.failedOp = {
                    seq: c.seq ?? this.total,
                    method: c.method,
                    app: c.app,
                    target: c.target,
                    errorCode: exports.INTERRUPTED,
                    message: 'INTERRUPTED: the script ended',
                    line: 0,
                    attemptedRoutes: [],
                };
            }
        }
    }
    /** Writes `call`'s ledger entry once; returns its assigned seq (or 0 if skipped/already recorded). */
    end(call, app, status, hints) {
        if (app) {
            call.app = app;
        }
        if (!this.knownMethods().has(call.method)) {
            call.recorded = true;
            return 0;
        }
        if (!call.recorded) {
            call.recorded = true;
            call.status = status;
            call.seq = this.record(call.method, app, call.target, status, call.read === true, hints);
            return call.seq;
        }
        return 0;
    }
    record(method, app, target, status, read, hints) {
        this.total++;
        const seq = this.total;
        this.ledger.push((0, protobuf_1.create)(computer_payload_pb_1.ComputerCompletedOpSchema, {
            seq,
            method,
            app: capUtf8(app, 255),
            target: capUtf8(target, exports.SCRIPT_LIMITS.maxTargetBytes),
            status,
            ...(hints?.bgAmbiguous ? { bgAmbiguous: true } : {}),
            ...(hints?.repeatSuppressed ? { repeatSuppressed: true } : {}),
            ...(hints?.via ? { via: hints.via } : {}),
            ...(hints?.outcome ? { outcome: hints.outcome } : {}),
        }));
        this.ledgerReads.push(read);
        this.ledgerMeta.push({
            seq,
            via: (0, intentMediator_1.sanitizeOpRoute)(hints?.via ?? (this.intentRouter ? '' : method)),
            outcome: hints?.outcome ?? (0, intentMediator_1.outcomeForStatus)(status, hints?.bgAmbiguous),
        });
        if (this.ledger.length > exports.SCRIPT_LIMITS.ledgerSize) {
            // Mutations are pinned (P0-3A): the oldest read goes first, so a run
            // of snapshots never hides a side effect; only a ledger of mutations
            // alone drops its oldest one. The order (by seq) is kept.
            const i = this.ledgerReads.indexOf(true);
            const drop = i >= 0 ? i : 0;
            this.ledger.splice(drop, 1);
            this.ledgerReads.splice(drop, 1);
            this.ledgerMeta.splice(drop, 1);
        }
        return seq;
    }
    /** `app`'s bundle id through resolveApp; `failed` if it couldn't tell. */
    async resolve(app) {
        const key = app.toLowerCase();
        const hit = this.resolved.get(key);
        if (hit) {
            return { bundleId: hit };
        }
        if (!this.opts.resolveApp) {
            return {};
        }
        try {
            const bundleId = (await this.opts.resolveApp(app)) || undefined;
            if (bundleId) {
                this.resolved.set(key, bundleId);
            }
            return { bundleId };
        }
        catch (_e) {
            return { failed: true };
        }
    }
    requireApp(app) {
        return this.allowed.has(app.toLowerCase()) ? undefined : app;
    }
    /**
     * Consumes `pendingApproval`, dropping non-`'foreground'` Layer-2 approvals
     * when Turbo (`hardOnly`) is active at consume time.
     */
    consumePendingApproval() {
        const a = this.pendingApproval;
        this.pendingApproval = undefined;
        if (a &&
            this.opts.hardOnly?.() === true &&
            (0, parkedOps_1.normalizeLayer2ApprovalCategory)(a.category) !== 'foreground') {
            return undefined;
        }
        return a;
    }
    /** Handles one call; never throws. */
    async onRpc(method, params) {
        if (this.closed) {
            return ENDED;
        }
        this.parkedPartialOp = undefined;
        this.fgSuppressed = false;
        const known = this.knownMethods().has(method);
        const call = { method, app: '', target: '', recorded: !known };
        this.inflight.add(call);
        const prevFailedOp = this.failedOp;
        try {
            const ans = await this.handle(method, params, call);
            if ('result' in ans || (ans === ENDED && call.status === 'ok')) {
                this.failedOp = undefined;
                this.failedOpCatchable = false;
            }
            else if (!call.fatalBeforeAction) {
                // Preserve a failedOp already recorded by handle() / recordFailedOp()
                // during this call (e.g. intent-mode attemptedRoutes, seq, method, and
                // target) instead of overwriting it.
                const recordedDuringCall = this.failedOp !== undefined && this.failedOp !== prevFailedOp;
                if (ans !== ENDED) {
                    this.failedOpCatchable = 'error' in ans && !this.closed;
                    if (!recordedDuringCall) {
                        const err = 'kill' in ans ? ans.kill : ans.error;
                        this.failedOp = {
                            seq: known ? (call.seq ?? this.total + 1) : 0,
                            method: known ? call.method : 'script',
                            app: known ? call.app : '',
                            target: known ? call.target : '',
                            errorCode: err.code,
                            message: err.message,
                            line: 0,
                            attemptedRoutes: call.attemptedRoutes?.length
                                ? [...call.attemptedRoutes]
                                : [],
                        };
                    }
                    else if ('kill' in ans && this.failedOp) {
                        // Sanitize via the shared wire-text helper before comparing or
                        // overwriting so a raw >64 B, padded, or \t/\n/\r-bearing kill code
                        // matches a pre-sanitized failedOp (recordFailedOp) instead of
                        // clobbering it with unsanitized text.
                        const killCode = (0, intentMediator_1.sanitizeWireText)(typeof ans.kill.code === 'string' ? ans.kill.code : '', intentMediator_1.MAX_FAILED_OP_ERROR_CODE_BYTES) || 'ACTION_FAILED';
                        if (this.failedOp.errorCode !== killCode) {
                            // e.g. catchable() upgraded a recorded failure to
                            // TOO_MANY_CONSECUTIVE_ERRORS: keep op identity and routes.
                            this.failedOp = {
                                ...this.failedOp,
                                errorCode: killCode,
                                message: (0, intentMediator_1.sanitizeWireText)(typeof ans.kill.message === 'string' ? ans.kill.message : '', intentMediator_1.MAX_FAILED_OP_MESSAGE_BYTES),
                            };
                        }
                    }
                }
                else if (recordedDuringCall) {
                    this.failedOpCatchable = false;
                }
                else if (known && call.seq !== undefined && call.status) {
                    this.failedOpCatchable = false;
                    const statusCode = (0, intentMediator_1.sanitizeWireText)(call.status, intentMediator_1.MAX_FAILED_OP_ERROR_CODE_BYTES) ||
                        'ACTION_FAILED';
                    this.failedOp = {
                        seq: call.seq,
                        method: call.method,
                        app: call.app,
                        target: call.target,
                        errorCode: statusCode,
                        message: call.status === exports.INTERRUPTED
                            ? 'INTERRUPTED: the script ended'
                            : (0, intentMediator_1.sanitizeWireText)(call.errorMessage || `${statusCode}: the script ended`, intentMediator_1.MAX_FAILED_OP_MESSAGE_BYTES),
                        line: 0,
                        attemptedRoutes: [],
                    };
                }
            }
            return ans;
        }
        finally {
            this.inflight.delete(call);
            if (this.inflight.size === 0) {
                const waiters = this.idleWaiters;
                this.idleWaiters = [];
                for (const w of waiters) {
                    w();
                }
            }
        }
    }
    async handle(method, params, call) {
        if (this.intentRouter) {
            return this.intentRouter.handle(method, params, {
                opts: this.opts,
                hostOs: this.opts.hostOs ?? 'unknown',
                backgroundOnlyAppIds: this.opts.backgroundOnlyAppIds,
                allowXcodeKeys: () => typeof this.opts.allowXcodeKeys === 'function'
                    ? this.opts.allowXcodeKeys()
                    : this.opts.allowXcodeKeys === true,
                lookupRef: this.opts.lookupRef,
                screenshots: this.screenshots,
                maxScreenshots: exports.SCRIPT_LIMITS.maxScreenshots,
                maxAxSnapshotBytes: exports.SCRIPT_LIMITS.maxAxSnapshotBytes,
                catchableCodes: exports.CATCHABLE_CODES,
                interruptedCode: exports.INTERRUPTED,
                endedAnswer: ENDED,
                isClosed: () => this.closed,
                isBound: (app) => app !== '' && this.boundApps.has(app.toLowerCase()),
                markBound: (names) => {
                    for (const name of names) {
                        if (typeof name === 'string' && name) {
                            this.boundApps.add(name.toLowerCase());
                        }
                    }
                },
                checkAxSnapshotBudget: () => this.axSnapshotBytes >= exports.SCRIPT_LIMITS.maxAxSnapshotBytes
                    ? {
                        kill: {
                            code: 'OP_BUDGET_EXCEEDED',
                            message: `OP_BUDGET_EXCEEDED: a script may read at most ${exports.SCRIPT_LIMITS.maxAxSnapshotBytes / 1024} KiB of snapshot text; narrow with windowId or end the script`,
                        },
                    }
                    : undefined,
                addAxSnapshotBytes: (bytes) => {
                    this.axSnapshotBytes += bytes;
                },
                resetConsecutiveErrors: () => {
                    this.consecutiveErrors = 0;
                },
                chargeOp: (read) => {
                    if (read) {
                        if (this.readOps >= exports.SCRIPT_LIMITS.maxReadOps) {
                            return {
                                kill: {
                                    code: 'OP_BUDGET_EXCEEDED',
                                    message: `OP_BUDGET_EXCEEDED: a script may make at most ${exports.SCRIPT_LIMITS.maxReadOps} reads (observe, wait, confirm, a repeated open)`,
                                },
                            };
                        }
                        this.readOps++;
                        return undefined;
                    }
                    if (this.mutatingOps >= exports.SCRIPT_LIMITS.maxMutatingOps) {
                        return {
                            kill: {
                                code: 'OP_BUDGET_EXCEEDED',
                                message: `OP_BUDGET_EXCEEDED: a script may make at most ${exports.SCRIPT_LIMITS.maxMutatingOps} calls that act`,
                            },
                        };
                    }
                    this.mutatingOps++;
                    return undefined;
                },
                refundOp: (read) => {
                    if (read) {
                        this.readOps--;
                    }
                    else {
                        this.mutatingOps--;
                    }
                },
                setCallContext: (app, target, read) => {
                    call.app = app;
                    call.target = target;
                    if (read !== undefined) {
                        call.read = read;
                    }
                },
                markCallUnrecorded: () => {
                    call.recorded = true;
                    call.fatalBeforeAction = true;
                },
                resolveApp: (app) => this.resolve(app),
                requireApp: (app) => this.requireApp(app),
                paceInput: async () => {
                    const wait = this.lastInputAt + exports.SCRIPT_LIMITS.minInputGapMs - this.now();
                    if (wait > 0) {
                        await this.sleep(wait);
                    }
                    this.lastInputAt = this.now();
                },
                takePendingApproval: () => this.consumePendingApproval(),
                restorePendingApproval: (approval) => {
                    if (approval && !this.pendingApproval) {
                        this.pendingApproval = approval;
                    }
                },
                setPendingApproval: (approval) => {
                    this.pendingApproval = approval;
                },
                recordEnd: (app, status, hints) => this.end(call, app, status, hints),
                recordFailedOp: (op) => {
                    this.failedOp = (0, intentMediator_1.sanitizeFailedOp)(op, intentMediator_1.INTENT_METHOD_SET);
                },
                recordParkedPartial: (partial) => {
                    this.parkedPartialOp = { ...partial };
                },
                noteFgSuppressed: () => {
                    this.fgSuppressed = true;
                },
                catchable: (code, message) => this.catchable(code, message),
                mapScriptCode: (m, code, message) => scriptCode(m, code, message),
                stripFreezeTags: (message) => stripInternalFreezeTags(message),
            });
        }
        if (!ALL_METHODS.has(method)) {
            const message = 'PROTOCOL_VIOLATION: unknown script call';
            this.failedOp = (0, intentMediator_1.sanitizeFailedOp)({
                seq: 0,
                method: 'script',
                app: '',
                target: '',
                errorCode: 'PROTOCOL_VIOLATION',
                message,
                line: 0,
                attemptedRoutes: [],
            }, ALL_METHODS);
            return { kill: { code: 'PROTOCOL_VIOLATION', message } };
        }
        const p = params && typeof params === 'object' && !Array.isArray(params)
            ? params
            : {};
        // Check caps before charging counters so refused calls (OP_BUDGET_EXCEEDED)
        // never inflate opCounts() (P0-3A).
        if (method === 'axSnapshot' &&
            this.axSnapshotBytes >= exports.SCRIPT_LIMITS.maxAxSnapshotBytes) {
            return {
                kill: {
                    code: 'OP_BUDGET_EXCEEDED',
                    message: `OP_BUDGET_EXCEEDED: a script may read at most ${exports.SCRIPT_LIMITS.maxAxSnapshotBytes / 1024} KiB of axSnapshot text; narrow with windowId or end the script`,
                },
            };
        }
        const read = this.isRead(method, p);
        call.read = read;
        if (read) {
            if (this.readOps >= exports.SCRIPT_LIMITS.maxReadOps) {
                return {
                    kill: {
                        code: 'OP_BUDGET_EXCEEDED',
                        message: `OP_BUDGET_EXCEEDED: a script may make at most ${exports.SCRIPT_LIMITS.maxReadOps} reads (axSnapshot, windowScreenshot, screenshot, sleep, a repeated bindApp)`,
                    },
                };
            }
            this.readOps++;
        }
        else {
            if (this.mutatingOps >= exports.SCRIPT_LIMITS.maxMutatingOps) {
                return {
                    kill: {
                        code: 'OP_BUDGET_EXCEEDED',
                        message: `OP_BUDGET_EXCEEDED: a script may make at most ${exports.SCRIPT_LIMITS.maxMutatingOps} calls that act (press, set value, select, scroll, input, the first bindApp of an app)`,
                    },
                };
            }
            this.mutatingOps++;
        }
        if (method === 'axKey' &&
            (typeof this.opts.backgroundKeys === 'function'
                ? !this.opts.backgroundKeys()
                : this.opts.backgroundKeys !== true)) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: background keys are not available on this computer');
        }
        if (method === 'axType' &&
            (typeof this.opts.backgroundType === 'function'
                ? !this.opts.backgroundType()
                : this.opts.backgroundType !== true)) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: background typing is not available on this computer');
        }
        if (method === 'openFile' &&
            (typeof this.opts.backgroundOpenFile === 'function'
                ? !this.opts.backgroundOpenFile()
                : this.opts.backgroundOpenFile !== true)) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: openFile is not available on this computer');
        }
        if (method === 'axMenu' &&
            (typeof this.opts.axMenu === 'function'
                ? !this.opts.axMenu()
                : this.opts.axMenu !== true)) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: axMenu is not available on this computer');
        }
        if (p['windowPoints'] === true && this.opts.windowCoordinates !== true) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: window-scoped coordinates are not available on this computer');
        }
        if (method === 'drag' &&
            Array.isArray(p['via']) &&
            p['via'].length > 0 &&
            (typeof this.opts.dragWaypoints === 'function'
                ? !this.opts.dragWaypoints()
                : this.opts.dragWaypoints === false)) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: drag waypoints are not available on this computer');
        }
        const extPtrAllowed = typeof this.opts.extendedWindowPointer === 'function'
            ? this.opts.extendedWindowPointer()
            : this.opts.extendedWindowPointer === true;
        if ((method === 'tripleClick' || method === 'middleClick') &&
            !extPtrAllowed) {
            this.end(call, '', 'ACTION_NOT_SUPPORTED');
            return this.catchable('ACTION_NOT_SUPPORTED', `ACTION_NOT_SUPPORTED: ${method} is not available on this computer`);
        }
        if (p['holdMs'] !== undefined && p['holdMs'] !== null) {
            if (method !== 'click' &&
                method !== 'drag' &&
                (method !== 'move' || p['windowPoints'] !== true)) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: holdMs is only allowed on click, drag, and window-scoped app.move`);
            }
            const rawHold = p['holdMs'];
            if (typeof rawHold !== 'number' ||
                !Number.isInteger(rawHold) ||
                rawHold < 0 ||
                rawHold > computerOps_1.MAX_POINTER_HOLD_MS) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: holdMs must be an integer in 0..${computerOps_1.MAX_POINTER_HOLD_MS}`);
            }
            if (rawHold > 0 && !extPtrAllowed) {
                this.end(call, '', 'ACTION_NOT_SUPPORTED');
                return this.catchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: holdMs is not available on this computer');
            }
        }
        let explicitMoveForeground;
        if (p['foreground'] !== undefined && p['foreground'] !== null) {
            if (method !== 'move' || p['windowPoints'] !== true) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: foreground option is only allowed on window-scoped move`);
            }
            if (typeof p['foreground'] !== 'boolean') {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: foreground must be a boolean`);
            }
            explicitMoveForeground = p['foreground'];
        }
        const canDeferStickyFgAppMethod = !this.opts.foreground &&
            !this.stickyFgReleased &&
            Boolean(this.opts.ensureStickyFgApp) &&
            (method === 'clickRef' ||
                method === 'focusApp' ||
                (method === 'move' &&
                    p['windowPoints'] === true &&
                    explicitMoveForeground === true));
        const canRunActiveStickyFgKeyboard = !this.opts.foreground &&
            !this.stickyFgReleased &&
            this.v1StickyFgActive &&
            Boolean(this.opts.ensureStickyFgApp) &&
            (method === 'keyCombo' || method === 'typeText');
        if (explicitMoveForeground === true &&
            !this.opts.foreground &&
            !canDeferStickyFgAppMethod) {
            this.end(call, '', 'FOREGROUND_NOT_DECLARED');
            return {
                kill: {
                    code: 'FOREGROUND_NOT_DECLARED',
                    message: 'FOREGROUND_NOT_DECLARED: move with foreground: true needs foreground: true on the desktop call',
                },
            };
        }
        const bgWinPointerAllowed = p['windowPoints'] === true &&
            BG_WINDOW_POINTER_METHODS.has(method) &&
            explicitMoveForeground !== true &&
            (method !== 'move' || extPtrAllowed) &&
            (typeof this.opts.backgroundWindowPointer === 'function'
                ? this.opts.backgroundWindowPointer()
                : this.opts.backgroundWindowPointer === true);
        if (FOREGROUND_METHODS.has(method) &&
            !this.opts.foreground &&
            !bgWinPointerAllowed &&
            !canDeferStickyFgAppMethod &&
            !canRunActiveStickyFgKeyboard) {
            this.end(call, '', 'FOREGROUND_NOT_DECLARED');
            return {
                kill: {
                    code: 'FOREGROUND_NOT_DECLARED',
                    message: `FOREGROUND_NOT_DECLARED: ${method} needs foreground: true on the desktop call`,
                },
            };
        }
        if (method === 'releaseForeground') {
            this.stickyFgReleased = true;
            this.v1StickyFgActive = false;
            try {
                const released = (await this.opts.releaseForeground?.()) === true;
                this.end(call, '', 'ok');
                return { result: { ok: true, released } };
            }
            catch (err) {
                this.end(call, '', 'ACTION_FAILED');
                return {
                    kill: {
                        code: 'ACTION_FAILED',
                        message: `ACTION_FAILED: releaseForeground failed: ${String(err)}`,
                    },
                };
            }
        }
        if (method === 'requestConfirmation') {
            // P0-1B Layer 2: the next gated call asks the user first (the model's
            // summary is not read here: the LS shows it as unverified).
            const c = p['category'];
            this.pendingApproval = {
                category: (0, parkedOps_1.normalizeLayer2ApprovalCategory)(c),
            };
            this.end(call, '', 'ok');
            return { result: {} };
        }
        // Window-scoped calls: validate method/point eligibility and resolve an
        // app display name to its bundle id BEFORE looking up windowShot (which is
        // keyed by resolved bundle id).
        let buildParams = p;
        if (p['windowPoints'] === true) {
            const m = method;
            if (m === 'move' && !extPtrAllowed && explicitMoveForeground !== true) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: move takes display points`);
            }
            if (m === 'scroll' && p['x'] === undefined && p['y'] === undefined) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: scroll with windowPoints requires x and y`);
            }
            if (m !== 'click' &&
                m !== 'doubleClick' &&
                m !== 'tripleClick' &&
                m !== 'rightClick' &&
                m !== 'middleClick' &&
                m !== 'move' &&
                m !== 'drag' &&
                m !== 'scroll') {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: ${method} does not accept windowPoints`);
            }
            const rawApp = typeof p['app'] === 'string' ? p['app'] : '';
            if (rawApp &&
                APP_RE.test(rawApp) &&
                this.requireApp(rawApp) !== undefined) {
                const r = await this.resolve(rawApp);
                if (r.failed) {
                    this.end(call, rawApp, 'APP_LOOKUP_FAILED');
                    return this.catchable('APP_LOOKUP_FAILED', `APP_LOOKUP_FAILED: could not look up the app ${capUtf8(rawApp, 255)} right now; retry, or name it by bundle id`);
                }
                if (r.bundleId && this.requireApp(r.bundleId) === undefined) {
                    buildParams = { ...p, app: r.bundleId };
                }
                else {
                    const out = this.requireApp(rawApp);
                    this.end(call, rawApp, 'APP_NEEDS_PERMISSION');
                    return {
                        kill: {
                            code: 'APP_NEEDS_PERMISSION',
                            message: `APP_NEEDS_PERMISSION: ${capUtf8(out ?? rawApp, 255)} is not one of this call's apps; pass it in apps on the next desktop call`,
                        },
                    };
                }
            }
        }
        let built;
        try {
            built = this.build(method, buildParams);
        }
        catch (err) {
            if (err instanceof Invalid) {
                this.end(call, '', 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${method}: ${err.message}`);
            }
            if (err instanceof NoWindowShot) {
                this.end(call, '', 'NO_WINDOW_SCREENSHOT');
                return this.catchable('NO_WINDOW_SCREENSHOT', `NO_WINDOW_SCREENSHOT: ${method}: ${err.message}`);
            }
            throw err;
        }
        call.app = built.app;
        call.target = built.target;
        // SM-2: no app outside the request's (consented ∩ locked) apps. A name
        // is resolved to its bundle id first, and the call then names that
        // bundle id, so the surface acts on exactly the app that was checked.
        let resolvedBundleId;
        if (built.app &&
            (this.requireApp(built.app) !== undefined ||
                (method === 'axMenu' &&
                    !!this.opts.resolveApp &&
                    !built.app.includes('.')))) {
            const r = await this.resolve(built.app);
            if (r.failed) {
                // Not a verdict on the app (e.g. the helper was busy): the script
                // may retry or use the bundle id (rt #1935 P2-4).
                this.end(call, built.app, 'APP_LOOKUP_FAILED');
                return this.catchable('APP_LOOKUP_FAILED', `APP_LOOKUP_FAILED: could not look up the app ${capUtf8(built.app, 255)} right now; retry, or name it by bundle id`);
            }
            const bundleId = r.bundleId;
            resolvedBundleId = bundleId;
            if (method === 'axMenu' && bundleId) {
                const denied = (0, computerOps_1.deniedMenuBundleId)(bundleId);
                if (denied) {
                    this.end(call, denied, 'APP_DENIED');
                    return {
                        kill: {
                            code: 'APP_DENIED',
                            message: `APP_DENIED: ${denied} cannot be targeted by axMenu`,
                        },
                    };
                }
            }
            if (bundleId && this.requireApp(bundleId) === undefined) {
                built.action.app = bundleId;
                built.app = bundleId;
                call.app = bundleId;
            }
        }
        if (method === 'openFile' &&
            !(0, computerOps_1.isFinderAppSpec)(resolvedBundleId ?? built.app) &&
            built.action.filePath.endsWith('/')) {
            const pathErr = (0, computerOps_1.openFilePathError)(built.action.filePath, false);
            if (pathErr) {
                this.end(call, built.app, 'INVALID_ARGUMENT');
                return this.catchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: openFile: ${pathErr}`);
            }
        }
        if (method === 'axMenu') {
            const denied = (0, computerOps_1.deniedMenuBundleId)(built.app);
            if (denied) {
                this.end(call, denied, 'APP_DENIED');
                return {
                    kill: {
                        code: 'APP_DENIED',
                        message: `APP_DENIED: ${denied} cannot be targeted by axMenu`,
                    },
                };
            }
        }
        if (built.app) {
            const out = this.requireApp(built.app);
            if (out !== undefined) {
                this.end(call, built.app, 'APP_NEEDS_PERMISSION');
                return {
                    kill: {
                        code: 'APP_NEEDS_PERMISSION',
                        message: `APP_NEEDS_PERMISSION: ${capUtf8(out, 255)} is not one of this call's apps; pass it in apps on the next desktop call`,
                    },
                };
            }
        }
        if ((method === 'screenshot' || method === 'windowScreenshot') &&
            this.screenshots.length >= exports.SCRIPT_LIMITS.maxScreenshots) {
            this.end(call, built.app, 'SCREENSHOT_BUDGET_EXCEEDED');
            return {
                kill: {
                    code: 'SCREENSHOT_BUDGET_EXCEEDED',
                    message: `SCREENSHOT_BUDGET_EXCEEDED: a script may take at most ${exports.SCRIPT_LIMITS.maxScreenshots} screenshots`,
                },
            };
        }
        if (INPUT_METHODS.has(method)) {
            const wait = this.lastInputAt + exports.SCRIPT_LIMITS.minInputGapMs - this.now();
            if (wait > 0) {
                await this.sleep(wait);
            }
            this.lastInputAt = this.now();
        }
        // Nothing runs once the script settled, queued calls included (#1905 a).
        if (this.closed) {
            this.end(call, built.app, exports.INTERRUPTED);
            return ENDED;
        }
        let useStickyForeground = false;
        const isStickyInteractive = V1_STICKY_FG_INTERACTIVE_METHODS.has(method) &&
            explicitMoveForeground !== false;
        const stickyRawApp = (() => {
            if (built.app) {
                return resolvedBundleId ?? built.app;
            }
            if (built.action.ref) {
                const refApp = (this.opts.lookupRefTarget?.(built.action.ref) ??
                    this.opts.lookupRef?.(built.action.ref))?.appId?.trim();
                if (refApp) {
                    return refApp;
                }
                // Fail closed on multi-app ref calls when the ref cannot be mapped to
                // an observed snapshot target (never trust extra `p['app']` or `curHeld`).
                return this.allowed.size === 1 ? ([...this.allowed][0] ?? '') : '';
            }
            const curHeld = this.opts.stickyFgCurrentBundle?.()?.trim();
            if (curHeld && this.allowed.has(curHeld.toLowerCase())) {
                return curHeld;
            }
            if (canRunActiveStickyFgKeyboard) {
                // Sticky keyboard ops require the actively held stage bundle to remain
                // present and confined to this call's allowed apps.
                return '';
            }
            if (this.allowed.size === 1) {
                return [...this.allowed][0] ?? '';
            }
            return '';
        })();
        if (!this.stickyFgReleased &&
            this.opts.ensureStickyFgApp &&
            (isStickyInteractive || canRunActiveStickyFgKeyboard)) {
            if (!stickyRawApp) {
                if (!this.opts.foreground) {
                    this.v1StickyFgActive = false;
                }
            }
            else {
                let candidateApp = stickyRawApp;
                let allowedMatch = this.allowed.has(candidateApp.toLowerCase());
                if (!candidateApp.includes('.') && this.opts.resolveApp) {
                    const r = await this.resolve(candidateApp);
                    if (r.bundleId) {
                        candidateApp = r.bundleId;
                        allowedMatch =
                            allowedMatch || this.allowed.has(candidateApp.toLowerCase());
                    }
                }
                else if (!allowedMatch && this.opts.resolveApp) {
                    for (const allowedEntry of this.allowed) {
                        if (!allowedEntry.includes('.')) {
                            const r = await this.resolve(allowedEntry);
                            if (r.bundleId &&
                                r.bundleId.toLowerCase() === candidateApp.toLowerCase()) {
                                allowedMatch = true;
                                break;
                            }
                        }
                    }
                }
                const skipOpenFilePromotion = method === 'openFile' &&
                    ((0, computerOps_1.isSystemSettingsOpenFileSpec)(candidateApp, built.action.filePath) ||
                        ((0, computerOps_1.isFinderAppSpec)(candidateApp) &&
                            !built.action.filePath.endsWith('/') &&
                            this.opts.stickyFgCurrentBundle?.()?.toLowerCase() !==
                                'com.apple.finder'));
                if (allowedMatch &&
                    !skipOpenFilePromotion &&
                    this.opts.stickyFgEligible?.(candidateApp) === true) {
                    const winHint = built.action.windowId > 0 ? built.action.windowId : undefined;
                    const swap = await this.opts.ensureStickyFgApp(candidateApp, winHint);
                    if (swap.fence) {
                        this.v1StickyFgActive = false;
                        this.end(call, candidateApp, swap.fence.code);
                        return {
                            kill: { code: swap.fence.code, message: swap.fence.message },
                        };
                    }
                    if (swap.promoted) {
                        this.v1StickyFgActive = true;
                        if (!this.opts.foreground) {
                            useStickyForeground = true;
                        }
                    }
                    else if (!this.opts.foreground) {
                        this.v1StickyFgActive = false;
                    }
                }
                else if (!this.opts.foreground) {
                    this.v1StickyFgActive = false;
                }
            }
        }
        else if (!this.opts.foreground &&
            !READ_METHODS.has(method) &&
            method !== 'wait' &&
            method !== 'assert') {
            this.v1StickyFgActive = false;
        }
        if ((canDeferStickyFgAppMethod || canRunActiveStickyFgKeyboard) &&
            !useStickyForeground) {
            const msg = method === 'move' && explicitMoveForeground === true
                ? 'FOREGROUND_NOT_DECLARED: move with foreground: true needs foreground: true on the desktop call'
                : `FOREGROUND_NOT_DECLARED: ${method} needs foreground: true on the desktop call`;
            this.end(call, built.app, 'FOREGROUND_NOT_DECLARED');
            return { kill: { code: 'FOREGROUND_NOT_DECLARED', message: msg } };
        }
        let out;
        try {
            const approval = GATED_METHODS.has(method)
                ? this.consumePendingApproval()
                : undefined;
            if (approval && UNGATED_L3_METHODS.has(method)) {
                const code = 'GATE_UNSUPPORTED';
                const message = `GATE_UNSUPPORTED: desktop.${method} cannot be confirmation-gated yet`;
                const seq = this.end(call, built.app, code);
                this.failedOp = (0, intentMediator_1.sanitizeFailedOp)({
                    seq,
                    method,
                    app: built.app,
                    target: call.target,
                    errorCode: code,
                    message,
                    line: 0,
                    attemptedRoutes: [],
                }, ALL_METHODS);
                return { kill: { code, message } };
            }
            const meta = {};
            if (method === 'clickRef') {
                meta.clickRef = true;
            }
            if (explicitMoveForeground !== undefined) {
                meta.forceForeground = explicitMoveForeground;
            }
            if (useStickyForeground) {
                meta.stickyForeground = true;
            }
            if (built.fromRef) {
                meta.fromRef = built.fromRef;
            }
            if (built.toRef) {
                meta.toRef = built.toRef;
            }
            if (approval) {
                meta.requireApproval = approval;
            }
            if (built.maxNodes !== undefined) {
                meta.maxNodes = built.maxNodes;
            }
            out = await this.opts.exec(built.action, meta.clickRef ||
                meta.forceForeground !== undefined ||
                meta.stickyForeground ||
                meta.fromRef ||
                meta.toRef ||
                meta.requireApproval ||
                meta.maxNodes !== undefined
                ? meta
                : undefined);
        }
        catch (err) {
            this.end(call, built.app, 'ACTION_FAILED');
            return {
                kill: {
                    code: 'ACTION_FAILED',
                    message: `ACTION_FAILED: ${method} failed: ${String(err)}`,
                },
            };
        }
        if (out.fatalBeforeAction) {
            // Failure belongs to the preceding deferred batch, not this unexecuted RPC:
            // do not push `call` to the ledger or leave its op count charged, and kill
            // the script directly so catchable codes cannot mask the batch failure.
            call.recorded = true;
            call.fatalBeforeAction = true;
            if (call.read) {
                this.readOps--;
            }
            else {
                this.mutatingOps--;
            }
            const code = out.result.errorCode || 'ACTION_FAILED';
            const message = out.result.error || code;
            return this.closed ? ENDED : { kill: { code, message } };
        }
        const r = out.result;
        const a = r.results[0];
        const app = a?.resolvedBundleId || built.app;
        if (!r.ok || (a && !a.ok)) {
            const raw = (a && !a.ok ? a.errorCode : r.errorCode) || 'ACTION_FAILED';
            const text = (a && !a.ok ? a.error : r.error) || raw;
            const code = scriptCode(method, raw, text);
            if (this.closed) {
                // The end's fence stops a running call; the surface reports that as
                // a takeover.
                const status = code === 'USER_TAKEOVER' || code === exports.INTERRUPTED ? exports.INTERRUPTED : code;
                if (status !== exports.INTERRUPTED) {
                    call.errorMessage = stripInternalFreezeTags(text);
                }
                this.end(call, app, status);
                return ENDED;
            }
            const hints = {
                bgAmbiguous: a?.bgAmbiguous === true,
                repeatSuppressed: a?.repeatSuppressed === true,
                ...(out.via ? { via: out.via } : {}),
                ...(out.outcome ? { outcome: out.outcome } : {}),
            };
            call.attemptedRoutes = out.attemptedRoutes;
            const seq = this.end(call, app, code, hints);
            const cleanText = stripInternalFreezeTags(text);
            this.failedOp = (0, intentMediator_1.sanitizeFailedOp)({
                seq,
                method,
                app,
                target: call.target,
                errorCode: code,
                message: cleanText,
                line: 0,
                attemptedRoutes: out.attemptedRoutes?.length
                    ? [...out.attemptedRoutes]
                    : [method],
            }, ALL_METHODS);
            if (isCatchableScriptError(code, cleanText)) {
                return this.catchable(code, cleanText);
            }
            return { kill: { code, message: cleanText } };
        }
        this.end(call, app, 'ok', {
            bgAmbiguous: a?.bgAmbiguous === true,
            repeatSuppressed: a?.repeatSuppressed === true,
            ...(out.via ? { via: out.via } : {}),
            ...(out.outcome ? { outcome: out.outcome } : {}),
        });
        if (method === 'bindApp') {
            // Only a bind that worked makes the next bind of the app a read: one
            // that failed may still launch it next time.
            for (const name of [p['app'], app]) {
                if (typeof name === 'string' && name) {
                    this.boundApps.add(name.toLowerCase());
                }
            }
        }
        if (this.closed) {
            // It ran (the ledger says so), but the script is gone: no reply, and a
            // late screenshot doesn't join the result.
            return ENDED;
        }
        // Only a fresh snapshot ends a run of failures (P1-4): a cheap success
        // (e.g. a sleep) between misses doesn't.
        if (method === 'axSnapshot') {
            this.consecutiveErrors = 0;
            this.axSnapshotBytes += Buffer.byteLength(r.axSnapshotText ?? '', 'utf8');
        }
        return { result: this.reply(method, p, out, app) };
    }
    /**
     * Whether `method` is charged as a read (P0-3A): the read methods, and a
     * `bindApp` of an app this script already bound (the first one may
     * launch it). Unknown methods are mutations.
     */
    isRead(method, p) {
        if (method === 'bindApp') {
            const app = typeof p['app'] === 'string' ? p['app'].toLowerCase() : '';
            return app !== '' && this.boundApps.has(app);
        }
        return READ_METHODS.has(method);
    }
    catchable(code, message) {
        if (++this.consecutiveErrors > exports.SCRIPT_LIMITS.maxConsecutiveErrors) {
            return {
                kill: {
                    code: 'TOO_MANY_CONSECUTIVE_ERRORS',
                    message: `TOO_MANY_CONSECUTIVE_ERRORS: more than ${exports.SCRIPT_LIMITS.maxConsecutiveErrors} failed calls in a row; take a new axSnapshot and retry`,
                },
            };
        }
        return { error: { code, message } };
    }
    /** The one action of `method`; throws Invalid on a bad argument. */
    build(method, p) {
        const T = computer_payload_pb_1.ComputerActionType;
        const mk = (init) => (0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, init);
        // Window coordinates (an app handle's click/drag/scrollAt; Hello
        // window_coordinates): x/y (and toX/toY) are 0..1000 over the agent's
        // latest window screenshot of the window, converted here against that
        // screenshot's size, which the surface checks the window still has.
        if (p['via'] !== undefined && method !== 'drag') {
            throw new Invalid('via is only allowed on drag');
        }
        let shot;
        let winAppId = '';
        const extPtr = typeof this.opts.extendedWindowPointer === 'function'
            ? this.opts.extendedWindowPointer()
            : this.opts.extendedWindowPointer === true;
        const holdMsOf = () => p['holdMs'] === undefined || p['holdMs'] === null
            ? 0
            : int(p['holdMs'], 'holdMs', 0, computerOps_1.MAX_POINTER_HOLD_MS);
        if (p['windowPoints'] === true) {
            if (method === 'move' && !extPtr && p['foreground'] !== true) {
                throw new Invalid('move takes display points');
            }
            if (method === 'scroll' && p['x'] === undefined && p['y'] === undefined) {
                throw new Invalid('scroll with windowPoints requires x and y');
            }
            if (method !== 'click' &&
                method !== 'doubleClick' &&
                method !== 'tripleClick' &&
                method !== 'rightClick' &&
                method !== 'middleClick' &&
                method !== 'move' &&
                method !== 'drag' &&
                method !== 'scroll') {
                throw new Invalid(`${method} does not accept windowPoints`);
            }
            winAppId = str(p['app'], 'app', APP_RE);
            const wid = p['windowId'] === undefined
                ? undefined
                : int(p['windowId'], 'windowId', 1, 0xffffffff);
            shot = this.opts.windowShot?.(winAppId, wid);
            const pureRefDrag = method === 'drag' &&
                p['fromRef'] !== undefined &&
                p['fromRef'] !== null &&
                p['toRef'] !== undefined &&
                p['toRef'] !== null &&
                p['x'] === undefined &&
                p['y'] === undefined &&
                p['toX'] === undefined &&
                p['toY'] === undefined &&
                p['via'] === undefined &&
                wid !== undefined;
            if (!shot && !pureRefDrag) {
                throw new NoWindowShot(wid === undefined
                    ? `no window screenshot of ${winAppId} yet; take app.screenshot() first`
                    : `no window screenshot of window ${wid} of ${winAppId}; take app.screenshot({windowId: ${wid}}) first`);
            }
        }
        /** A 0..1000 window coordinate in window points (inside the window). */
        const wpt = (v, what, size) => Math.min((num(v, what, 0, 1000) / 1000) * size, Math.max(size - 0.5, 0));
        const explicitWinId = p['windowPoints'] === true && !shot && typeof p['windowId'] === 'number'
            ? int(p['windowId'], 'windowId', 1, 0xffffffff)
            : undefined;
        const win = shot
            ? {
                windowId: shot.windowId,
                app: winAppId,
                expectedWindowWidthPoints: shot.widthPoints,
                expectedWindowHeightPoints: shot.heightPoints,
            }
            : explicitWinId !== undefined
                ? {
                    windowId: explicitWinId,
                    app: winAppId,
                    expectedWindowWidthPoints: 0,
                    expectedWindowHeightPoints: 0,
                }
                : undefined;
        const px = (key) => shot
            ? wpt(p[key], key, key.toLowerCase().endsWith('x')
                ? shot.widthPoints
                : shot.heightPoints)
            : num(p[key], key, -100000, 100000);
        const winApp = win?.app ?? '';
        const winTag = win ? `w${win.windowId}:` : '';
        switch (method) {
            case 'bindApp':
            case 'focusApp': {
                const app = str(p['app'], 'app', APP_RE);
                return {
                    action: mk({
                        type: method === 'bindApp' ? T.BIND_APP : T.FOCUS_APP,
                        app,
                    }),
                    app,
                    target: app,
                };
            }
            case 'openFile': {
                const app = str(p['app'], 'app', APP_RE);
                const rawPath = p['filePath'];
                if (typeof rawPath !== 'string') {
                    throw new Invalid('filePath must be a string');
                }
                // Allow trailing '/' during pre-resolve so Finder and resolved Finder
                // aliases can open folder paths; non-Finder targets reject trailing '/'
                // after resolveApp above.
                const pathErr = (0, computerOps_1.openFilePathError)(rawPath, true);
                if (pathErr) {
                    throw new Invalid(pathErr);
                }
                const parts = rawPath.split('/').filter((s) => s !== '' && s !== '.');
                const base = parts[parts.length - 1] ?? app;
                return {
                    action: mk({ type: T.OPEN_FILE, app, filePath: rawPath }),
                    app,
                    target: capUtf8(base, exports.SCRIPT_LIMITS.maxTargetBytes),
                };
            }
            case 'axMenu': {
                const app = str(p['app'], 'app', APP_RE);
                const rawPath = p['path'];
                if (!Array.isArray(rawPath) ||
                    !rawPath.every((x) => typeof x === 'string')) {
                    throw new Invalid('menu path must be an array of strings');
                }
                const norm = (0, computerOps_1.normalizeMenuPath)(rawPath);
                if ('error' in norm) {
                    throw new Invalid(norm.error);
                }
                return {
                    action: mk({ type: T.MENU, app, menuPath: norm.path }),
                    app,
                    target: capUtf8(norm.path.join(' > '), exports.SCRIPT_LIMITS.maxTargetBytes),
                };
            }
            case 'axSnapshot': {
                const app = str(p['app'], 'app', APP_RE);
                const windowId = p['windowId'] === undefined
                    ? 0
                    : int(p['windowId'], 'windowId', 0, 0xffffffff);
                const maxNodes = p['maxNodes'] === undefined
                    ? undefined
                    : int(p['maxNodes'], 'maxNodes', 1, 2000);
                return {
                    action: mk({
                        type: T.AX_SNAPSHOT,
                        app,
                        windowId,
                        includeMenubar: p['includeMenubar'] === true,
                    }),
                    app,
                    target: app,
                    ...(maxNodes !== undefined ? { maxNodes } : {}),
                };
            }
            case 'axPress':
            case 'axSelect':
            case 'clickRef': {
                const ref = str(p['ref'], 'ref', REF_RE);
                return {
                    action: mk({
                        type: method === 'axSelect' ? T.AX_SELECT : T.AX_PRESS,
                        ref,
                    }),
                    app: '',
                    target: ref,
                };
            }
            case 'axSetValue': {
                const ref = str(p['ref'], 'ref', REF_RE);
                const text = str(p['text'], 'text');
                if ([...text].length > computerOps_1.MAX_TEXT_RUNES) {
                    throw new Invalid(`text has more than ${computerOps_1.MAX_TEXT_RUNES} characters`);
                }
                return {
                    action: mk({
                        type: T.AX_SET_VALUE,
                        ref,
                        text,
                        confirm: p['confirm'] === true,
                    }),
                    app: '',
                    target: ref,
                };
            }
            case 'axScroll': {
                const ref = str(p['ref'], 'ref', REF_RE);
                return {
                    action: mk({
                        type: T.AX_SCROLL,
                        ref,
                        scrollDx: int(p['dx'] ?? 0, 'dx', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES),
                        scrollDy: int(p['dy'] ?? 0, 'dy', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES),
                    }),
                    app: '',
                    target: ref,
                };
            }
            case 'windowScreenshot': {
                const app = str(p['app'], 'app', APP_RE);
                optStr(p['name'], 'name', NAME_RE);
                const windowId = p['windowId'] === undefined
                    ? 0
                    : int(p['windowId'], 'windowId', 0, 0xffffffff);
                return {
                    action: mk({ type: T.WINDOW_SCREENSHOT, app, windowId }),
                    app,
                    target: app,
                };
            }
            case 'screenshot':
                optStr(p['name'], 'name', NAME_RE);
                return { action: mk({ type: T.SCREENSHOT }), app: '', target: 'display' };
            case 'click':
            case 'doubleClick':
            case 'tripleClick':
            case 'rightClick':
            case 'middleClick':
            case 'move': {
                if (shot && method === 'move' && !extPtr && p['foreground'] !== true) {
                    throw new Invalid('move takes display points');
                }
                const x = px('x');
                const y = px('y');
                const moveDisplayOnly = method === 'move' && !win;
                const holdMs = method === 'click' || (method === 'move' && !moveDisplayOnly)
                    ? holdMsOf()
                    : 0;
                const type = {
                    click: T.CLICK,
                    doubleClick: T.DOUBLE_CLICK,
                    tripleClick: T.TRIPLE_CLICK,
                    rightClick: T.RIGHT_CLICK,
                    middleClick: T.MIDDLE_CLICK,
                    move: T.MOVE,
                }[method];
                return {
                    action: mk({
                        type,
                        hasPoint: true,
                        xPoints: x,
                        yPoints: y,
                        modifiers: moveDisplayOnly ? [] : mods(p['modifiers']),
                        ...(holdMs > 0 ? { holdMs } : {}),
                        ...win,
                    }),
                    app: winApp,
                    target: `${winTag}${Math.round(x)},${Math.round(y)}`,
                };
            }
            case 'drag': {
                const fromRef = optStr(p['fromRef'], 'fromRef', REF_RE);
                const toRef = optStr(p['toRef'], 'toRef', REF_RE);
                if ((fromRef || toRef) && p['windowPoints'] !== true) {
                    throw new Invalid('fromRef and toRef require window-scoped app.drag');
                }
                if (fromRef && (p['x'] !== undefined || p['y'] !== undefined)) {
                    throw new Invalid('fromRef cannot be combined with x or y');
                }
                if (toRef && (p['toX'] !== undefined || p['toY'] !== undefined)) {
                    throw new Invalid('toRef cannot be combined with toX or toY');
                }
                const x = fromRef ? 0 : px('x');
                const y = fromRef ? 0 : px('y');
                const toX = toRef ? 0 : px('toX');
                const toY = toRef ? 0 : px('toY');
                const rawVia = p['via'];
                let viaPoints = [];
                if (rawVia !== undefined) {
                    if (!Array.isArray(rawVia)) {
                        throw new Invalid('via must be an array of [x, y] pairs');
                    }
                    if (rawVia.length > computerOps_1.MAX_DRAG_VIA_POINTS) {
                        throw new Invalid(`via may have at most ${computerOps_1.MAX_DRAG_VIA_POINTS} points`);
                    }
                    viaPoints = rawVia.map((pt, i) => {
                        if (!Array.isArray(pt) || pt.length !== 2) {
                            throw new Invalid(`via[${i}] must be a [x, y] pair`);
                        }
                        return {
                            xPoints: shot
                                ? wpt(pt[0], `via[${i}][0]`, shot.widthPoints)
                                : num(pt[0], `via[${i}][0]`, -100000, 100000),
                            yPoints: shot
                                ? wpt(pt[1], `via[${i}][1]`, shot.heightPoints)
                                : num(pt[1], `via[${i}][1]`, -100000, 100000),
                        };
                    });
                }
                const holdMs = holdMsOf();
                const fromTag = fromRef ?? `${Math.round(x)},${Math.round(y)}`;
                const toTag = toRef ?? `${Math.round(toX)},${Math.round(toY)}`;
                return {
                    action: mk({
                        type: T.DRAG,
                        hasPoint: true,
                        xPoints: x,
                        yPoints: y,
                        toXPoints: toX,
                        toYPoints: toY,
                        viaPoints,
                        ...(holdMs > 0 ? { holdMs } : {}),
                        modifiers: mods(p['modifiers']),
                        ...win,
                    }),
                    app: winApp,
                    target: `${winTag}${fromTag}->${toTag}${viaPoints.length ? `(${viaPoints.length}via)` : ''}`,
                    ...(fromRef ? { fromRef } : {}),
                    ...(toRef ? { toRef } : {}),
                };
            }
            case 'scroll': {
                const hasPoint = p['x'] !== undefined || p['y'] !== undefined;
                return {
                    action: mk({
                        type: T.SCROLL,
                        hasPoint,
                        xPoints: hasPoint ? px('x') : 0,
                        yPoints: hasPoint ? px('y') : 0,
                        scrollDx: int(p['dx'] ?? 0, 'dx', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES),
                        scrollDy: int(p['dy'] ?? 0, 'dy', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES),
                        modifiers: mods(p['modifiers']),
                        ...(hasPoint ? win : undefined),
                    }),
                    app: hasPoint ? winApp : '',
                    target: `${hasPoint ? winTag : ''}scroll`,
                };
            }
            case 'typeText': {
                const text = str(p['text'], 'text');
                if (!text || [...text].length > computerOps_1.MAX_TEXT_RUNES) {
                    throw new Invalid(`text must have 1..${computerOps_1.MAX_TEXT_RUNES} characters`);
                }
                // Never typed text in the ledger (SM-3).
                return {
                    action: mk({ type: T.TYPE, text }),
                    app: '',
                    target: `${[...text].length} chars`,
                };
            }
            case 'axKey': {
                const hasRef = p['ref'] !== undefined && p['ref'] !== null;
                const hasApp = p['app'] !== undefined && p['app'] !== null;
                if (hasRef && hasApp) {
                    throw new Invalid("axKey accepts either 'ref' or 'app', not both");
                }
                if (hasRef && p['windowId'] !== undefined && p['windowId'] !== null) {
                    throw new Invalid("axKey does not take 'windowId' when 'ref' is set");
                }
                const keys = str(p['keys'], 'keys', /^[A-Za-z0-9+_ ,.;'`\-=/\\[\]]{1,64}$/);
                if (hasRef || !hasApp) {
                    const ref = str(p['ref'], 'ref', REF_RE);
                    const action = mk({ type: T.AX_KEY, ref, keys });
                    const argErr = (0, computerOps_1.axKeyActionArgsError)(action);
                    if (argErr) {
                        throw new Invalid(argErr);
                    }
                    return { action, app: '', target: ref };
                }
                const app = str(p['app'], 'app', APP_RE);
                const windowId = p['windowId'] === undefined
                    ? 0
                    : int(p['windowId'], 'windowId', 0, 0xffffffff);
                const action = mk({ type: T.AX_KEY, app, windowId, keys });
                const argErr = (0, computerOps_1.axKeyActionArgsError)(action);
                if (argErr) {
                    throw new Invalid(argErr);
                }
                return { action, app, target: windowId > 0 ? `w${windowId}` : app };
            }
            case 'axType': {
                const hasRef = p['ref'] !== undefined && p['ref'] !== null;
                const hasApp = p['app'] !== undefined && p['app'] !== null;
                if (hasRef && hasApp) {
                    throw new Invalid("axType accepts either 'ref' or 'app', not both");
                }
                if (hasRef && p['windowId'] !== undefined && p['windowId'] !== null) {
                    throw new Invalid("axType does not take 'windowId' when 'ref' is set");
                }
                const text = str(p['text'], 'text');
                const textErr = (0, computerOps_1.axTypeTextError)(text);
                if (textErr) {
                    throw new Invalid(textErr);
                }
                if (hasRef) {
                    const ref = str(p['ref'], 'ref', REF_RE);
                    const action = mk({ type: T.AX_TYPE, ref, text });
                    const argErr = (0, computerOps_1.axTypeActionArgsError)(action);
                    if (argErr) {
                        throw new Invalid(argErr);
                    }
                    // Never typed text in the ledger (SM-3).
                    return { action, app: '', target: ref };
                }
                const app = str(p['app'], 'app', APP_RE);
                const windowId = p['windowId'] === undefined
                    ? 0
                    : int(p['windowId'], 'windowId', 0, 0xffffffff);
                const action = mk({ type: T.AX_TYPE, app, windowId, text });
                const argErr = (0, computerOps_1.axTypeActionArgsError)(action);
                if (argErr) {
                    throw new Invalid(argErr);
                }
                // Never typed text in the ledger (SM-3).
                return { action, app, target: windowId > 0 ? `w${windowId}` : app };
            }
            case 'keyCombo': {
                const keys = str(p['keys'], 'keys', /^[A-Za-z0-9+_ ,.;'`\-=/\\[\]]{1,64}$/);
                return { action: mk({ type: T.KEY, keys }), app: '', target: keys };
            }
            case 'sleep': {
                const ms = int(p['ms'], 'ms', 0, exports.SCRIPT_LIMITS.maxSleepMs);
                return {
                    action: mk({ type: T.WAIT, waitMs: ms }),
                    app: '',
                    target: `${ms}ms`,
                };
            }
        }
    }
    /** What the script sees of a successful call (never the image bytes). */
    reply(method, p, out, app) {
        const r = out.result;
        const a = r.results[0];
        const bounds = a?.targetBounds
            ? {
                x: a.targetBounds.xPoints,
                y: a.targetBounds.yPoints,
                width: a.targetBounds.widthPoints,
                height: a.targetBounds.heightPoints,
            }
            : undefined;
        switch (method) {
            case 'axSnapshot':
                return {
                    text: r.axSnapshotText,
                    appId: app,
                    truncated: out.axTruncated === true ||
                        r.axSnapshotText.endsWith(computerOps_1.AX_SNAPSHOT_TRUNCATED_NOTICE),
                };
            case 'screenshot':
            case 'windowScreenshot': {
                if (!out.blob) {
                    return { appId: app };
                }
                const n = this.screenshots.length + 1;
                const name = typeof p['name'] === 'string' && p['name']
                    ? p['name']
                    : `script_screenshot_${n}`;
                this.screenshots.push({ name, blob: out.blob, appId: app });
                const g = method === 'windowScreenshot' ? r.windowGeometry : undefined;
                return {
                    name,
                    index: n,
                    widthPx: out.blob.widthPx ?? r.screenshotWidthPx,
                    heightPx: out.blob.heightPx ?? r.screenshotHeightPx,
                    appId: app,
                    // The window it showed (app.click and co. take 0..1000 over it).
                    ...(g
                        ? {
                            windowId: g.windowId,
                            widthPoints: g.widthPoints,
                            heightPoints: g.heightPoints,
                            scaleFactor: g.scaleFactor,
                        }
                        : {}),
                };
            }
            case 'bindApp':
            case 'focusApp':
                return { appId: app };
            case 'openFile': {
                const f = out.openedFile;
                const bundleId = f?.bundleId || app;
                return {
                    bundleId,
                    name: f?.name || bundleId,
                    windowId: f?.windowId ?? 0,
                    windowTitle: f?.windowTitle ?? '',
                };
            }
            case 'axMenu': {
                const mr = out.menuResult;
                const asked = Array.isArray(p['path'])
                    ? p['path']
                        .filter((x) => typeof x === 'string')
                        .map((s) => s.trim())
                    : [];
                const path = mr?.path && mr.path.length > 0 ? [...mr.path] : asked;
                const selected = mr?.selected || path[path.length - 1] || '';
                return {
                    ok: true,
                    selected,
                    path,
                    ...(mr?.mark ? { mark: mr.mark } : {}),
                    ...(typeof mr?.checked === 'boolean' ? { checked: mr.checked } : {}),
                };
            }
            case 'axPress':
            case 'axSetValue':
            case 'axSelect':
            case 'axScroll':
            case 'axKey':
            case 'axType':
            case 'clickRef':
                return { appId: app, ...(bounds ? { bounds } : {}) };
            default:
                return {};
        }
    }
}
exports.ScriptRpcMediator = ScriptRpcMediator;
