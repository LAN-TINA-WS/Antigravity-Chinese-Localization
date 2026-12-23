"use strict";
/**
 * @fileoverview The computer action layer's (Layer 2) actuator handler: serves
 * actuator_type "computer" on a Layer 1 ActuatorClient by driving a Layer 3
 * ComputerSurfaceDriver. It owns the wire (computerpb, actuator_pb): the Hello
 * from the surface's description, each ComputerRequest run through the driver
 * (geometry fence, pause and abandonment checks between actions, fail-closed
 * confinement, the page policy, PNG blob), takeover / Stop / Resume status,
 * health, and the lease state a host shows (e.g. the Agents pane).
 *
 * Platform-free: no DOM, React, Electron or Node built-ins (deps_test.ts).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComputerActuatorHandler = exports.MAX_AX_BASE_SNAPSHOTS = exports.SCRIPT_TIMEOUT_MS = exports.SCRIPT_NO_FRAME = exports.AX_BASELINE_DROP_CODES = exports.FG_RESTORE_TEARDOWN_TIMEOUT_MS = void 0;
exports.isGatedCall = isGatedCall;
exports.sanitizeAppId = sanitizeAppId;
exports.sanitizeOpRoute = sanitizeOpRoute;
exports.sanitizeOpOutcome = sanitizeOpOutcome;
exports.sanitizeCompletedOp = sanitizeCompletedOp;
exports.parseScriptErrorLine = parseScriptErrorLine;
exports.sanitizeFailedOp = sanitizeFailedOp;
exports.hintedPlacement = hintedPlacement;
const protobuf_1 = require("@bufbuild/protobuf"); // from //third_party/javascript/bufbuild_protobuf
const actuator_pb_1 = require("../proto/actuator_pb"); // from //third_party/jetski/actuator_pb:actuator_ts_proto
const axDiff_1 = require("./axDiff");
const appAdmission_1 = require("./appAdmission");
const computer_payload_pb_1 = require("../proto/computer_payload_pb"); // from //third_party/jetski/cortex/ext/plugins/computer/computerpb:computer_payload_ts_proto
const intentMediator_1 = require("./intentMediator");
const errors_1 = require("./driver/errors");
const scriptMediator_1 = require("./scriptMediator");
const computerOps_1 = require("./computerOps");
const parkedOps_1 = require("./parkedOps");
const occludedFreezePolicy_1 = require("./occludedFreezePolicy");
const appTiers_1 = require("../computer/appTiers");
const browserDeniedNotice_1 = require("../computer/browserDeniedNotice");
const driver_1 = require("./driver");
/** An action on an element of an app's tree (refs from ax_snapshot). */
const READ_ONLY_CALLS = new Set([
    'bindApp',
    'axSnapshot',
    'windowScreenshot',
]);
const REVERSE_DNS_BUNDLE_RE = /^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/;
/**
 * Pure: true when a verified resolved bundle ID is concrete enough to narrow
 * cross-actor carry-over revocation to that single bundle (rejecting empty,
 * non-reverse-DNS, and two-segment `.app` display names).
 */
function isCarryRevokeBundleId(verifiedBundleId) {
    const s = verifiedBundleId.trim().toLowerCase();
    if (!s || !REVERSE_DNS_BUNDLE_RE.test(s)) {
        return false;
    }
    return !s.endsWith('.app') || s.split('.').length >= 3;
}
/**
 * P0-1B: the calls the surface's Layer 1 gate classifies (the helper's
 * gated ops: AX press / select / set value, clicks, keys and typing).
 */
function isGatedCall(call) {
    switch (call.kind) {
        case 'axPress':
        case 'axSetValue':
        case 'axSelect':
        case 'axKey':
        case 'axType':
        case 'axMenu':
        case 'key':
        case 'text':
            return true;
        case 'mouse':
            return call.action.type === 'click';
        default:
            return false;
    }
}
function isElementCall(call) {
    return (call.kind === 'axPress' ||
        call.kind === 'axSetValue' ||
        call.kind === 'axSelect' ||
        call.kind === 'axScroll' ||
        call.kind === 'axKey');
}
/** The element ref targeted by `call` (if any, including ref-targeted `axType`). */
function callRef(call) {
    if (isElementCall(call)) {
        return call.ref;
    }
    return call.kind === 'axType' && call.ref ? call.ref : undefined;
}
/**
 * The app a failed element action's ref belongs to, for the snapshot after
 * it: the app of the batch's snapshot that minted the ref (refs are
 * `s<epoch>:e<N>`, namespaced per agent on a multi-agent surface, e.g.
 * `a3.s12:e5`), else the only allowed app, else '' (no snapshot beats one of
 * the wrong app, whose refs the LS would attribute to this action's app).
 */
function appOfRef(ref, snapApps, allowed) {
    const m = /^(?:[A-Za-z0-9_-]+\.)?s(\d+):e\d+$/.exec(ref);
    const app = m ? snapApps.get(Number(m[1])) : undefined;
    if (app) {
        return app;
    }
    return allowed.size === 1 ? [...allowed][0] : '';
}
/** Most locked apps an agent's row carries (ComputerAgentState.lockedApps). */
const MAX_LOCKED_APPS = 16;
/** Bounded teardown timeout (ms) for `fg_restore` on abort/timeout/disconnect/dispose/error. */
exports.FG_RESTORE_TEARDOWN_TIMEOUT_MS = 500;
/** Errors that terminate a foreground script/request and immediately restore the FG lease. */
const TERMINAL_FG_ERROR_CODES = new Set([
    'SCRIPT_TIMEOUT',
    'TIMEOUT',
    'EXECUTOR_CRASHED',
    'PERMISSION_MISSING',
    'OP_BUDGET_EXCEEDED',
    'SCREENSHOT_BUDGET_EXCEEDED',
    'PROTOCOL_VIOLATION',
    'FOREGROUND_NOT_DECLARED',
    'APP_DENIED',
    'APP_BLOCKED_BY_USER',
    'APP_NEEDS_PERMISSION',
]);
/** The LS's cap on a script screenshot's app_id (UTF-8 bytes). */
const MAX_SCRIPT_SHOT_APP_ID_BYTES = 255;
/** Window captures kept per agent (window coordinates). */
const MAX_WINDOW_SHOTS = 16;
/**
 * Whether `entry` was handed back again while its fence lift ran (read
 * after an await, where the state may have changed since it was set).
 */
function handBackRestarted(entry) {
    return entry.state === 'restart';
}
/**
 * Policy, origin, permission, capture-protection, and takeover error codes that
 * invalidate a request's supplied `axBaseSnapshotId` / `axBaseSnapshots` (owned
 * by the same actor) so a prior baseline cannot linger across a
 * denied/blocked/protected/fenced boundary. Excludes `NEEDS_CONFIRMATION` and
 * `NEEDS_CONFIRMATION_UNSUPPORTED` (parked turns keep the caller's baseline
 * intact).
 */
exports.AX_BASELINE_DROP_CODES = new Set([
    'USER_STOP',
    'USER_TAKEOVER',
    'AGENT_PAUSED',
    'AGENT_STOPPED',
    'SCREEN_LOCKED',
    'WINDOW_PROTECTED',
    'URL_BLOCKED',
    'URL_NEEDS_PERMISSION',
    'URL_POLICY_BLOCKED',
    'URL_UNREADABLE',
    'PERMISSION_MISSING',
    'TCC_REVOKED',
    'APP_DENIED',
    'APP_NOT_ALLOWED',
    'APP_NEEDS_PERMISSION',
    'APP_BLOCKED_BY_USER',
    'APP_IDENTITY_CHANGED',
]);
/**
 * Script fences that show nothing of the desktop afterwards (P0-3): every
 * {@link AX_BASELINE_DROP_CODES} entry (keeping `USER_TAKEOVER` excluded, plus
 * `WINDOW_PROTECTED` for capture-protected windows) and the two confirmation
 * fences (19 codes total). `NEEDS_FOREGROUND` and `ELEMENT_DISABLED` stay
 * capturable.
 */
exports.SCRIPT_NO_FRAME = new Set([
    ...exports.AX_BASELINE_DROP_CODES,
    'NEEDS_CONFIRMATION',
    'NEEDS_CONFIRMATION_UNSUPPORTED',
]);
/**
 * Privileged host-authoritative script outcome codes that an unkilled
 * (`killed: false`) runner result may never assert unless the host itself
 * issued that code (defense-in-depth alongside `ScriptRunner`'s allowlist).
 */
const HOST_ONLY_SCRIPT_CODES = new Set([
    'USER_STOP',
    'USER_TAKEOVER',
    'AGENT_PAUSED',
    'AGENT_STOPPED',
    'SCREEN_LOCKED',
    'WINDOW_PROTECTED',
    'URL_NEEDS_PERMISSION',
    'URL_UNREADABLE',
    'PERMISSION_MISSING',
    'TCC_REVOKED',
    'APP_NOT_ALLOWED',
    'APP_BLOCKED_BY_USER',
    'APP_NEEDS_PERMISSION',
    'APP_IDENTITY_CHANGED',
    'APP_BUSY',
    'POINTER_BUSY',
    'CONFIRMATION_PENDING',
    'DESKTOP_BUSY',
    'NEEDS_CONFIRMATION',
    'NEEDS_CONFIRMATION_UNSUPPORTED',
    'NEEDS_FOREGROUND',
]);
/**
 * Additional host RPC error codes returned via `ScriptRpcMediator.catchable()`
 * outside `CATCHABLE_CODES` (used as a fallback when a mediator does not expose
 * `lastFailedOpWasCatchable()`).
 */
const EXTRA_CATCHABLE_RPC_CODES = new Set([
    'APP_DENIED',
    'APP_LOOKUP_FAILED',
]);
/** Error codes that record a parked-op replay outcome as `interrupted`. */
const INTERRUPTED_OP_CODES = new Set([
    scriptMediator_1.INTERRUPTED,
    'USER_TAKEOVER',
    'USER_STOP',
    'AGENT_STOPPED',
    'AGENT_PAUSED',
]);
/** Runner-level termination codes that may interrupt an in-flight RPC. */
const RUNNER_INTERRUPT_CODES = new Set([
    'SCRIPT_TIMEOUT',
    'MEMORY_LIMIT_EXCEEDED',
    'SCRIPT_CRASHED',
    'PROTOCOL_VIOLATION',
    'ABORTED',
]);
/**
 * Recoverable UI/element/window error codes whose target app is already
 * consented and safe to keep for trailing recovery perception frames.
 */
const RECOVERABLE_FRAME_ERROR_CODES = new Set([
    'STALE_REF',
    'AX_ACTION_FAILED',
    'NO_AX_ACTION',
    'VALUE_NOT_APPLIED',
    'WINDOW_GEOMETRY_CHANGED',
    'WINDOW_NOT_FOUND',
    'WINDOW_MINIMIZED_OR_CLOSED',
    'WINDOW_COVERED',
    'WINDOW_OFF_DISPLAY',
    'ELEMENT_NOT_FOUND',
    'ELEMENT_DISABLED',
    'NEEDS_FOREGROUND',
    'ACTION_NOT_SUPPORTED',
    'SELECTION_UNCHANGED',
    'NO_WINDOW',
    'APP_MINIMIZED',
    'NO_ELEMENT',
    'BRIDGE_DEGRADED',
]);
/**
 * Default script wall-clock limit (matches `scriptJail`'s 30 s cap and leaves
 * room for drain + trailing `WINDOW_SCREENSHOT` + AX snapshot inside L1's 60 s
 * request deadline).
 */
exports.SCRIPT_TIMEOUT_MS = 30000;
const MAX_SCRIPT_TIMEOUT_MS = 120000;
/** Wire bounds matching L1 `computeriface` / `validate.go`. */
exports.MAX_AX_BASE_SNAPSHOTS = 3;
const MAX_AX_SNAPSHOT_ID_BYTES = 256;
const MAX_APP_ID_BYTES = 256;
const MAX_OP_METHOD_BYTES = 32;
const MAX_OP_STATUS_BYTES = 64;
const MAX_OP_TARGET_BYTES = 128;
const MAX_FAILED_OP_ERROR_CODE_BYTES = 64;
const MAX_FAILED_OP_MESSAGE_BYTES = 2048;
const MAX_FAILED_OP_ATTEMPTED_ROUTES = 8;
const MAX_UINT32 = 0xffffffff;
const OP_ROUTE_RE = /^[A-Za-z0-9._:+-]{1,32}$/;
const VALID_OP_OUTCOMES = new Set([
    'landed',
    'ambiguous',
    'failed',
    'interrupted',
]);
const LONE_SURROGATE_RE = /[\uD800-\uDFFF]/gu;
const ASCII_WS_CONTROL_RE = /[\t\n\r]/g;
const CONTROL_OR_FORMAT_RE = /[\p{Cc}\p{Cf}]/gu;
const UNICODE_WHITESPACE_RE = /\p{White_Space}/gu;
const SCRIPT_STACK_LINE_PATTERNS = [
    // Explicit user-script sourceURL frames (V8 or JSC); avoids unlabelled
    // AsyncFunction `<anonymous>` frames whose line numbers include engine
    // wrapper headers or bootstrap internals.
    /(?:^|[\s(@])(?:desktop-script:\/\/user|user-script(?:\.js)?|script\.js):(\d{1,10})(?::\d+)?(?=[)\s]|$)/m,
    /^\s*at\s+line\s+(\d{1,10})\b/im,
];
const feedbackUtf8Encoder = new TextEncoder();
const feedbackUtf8Decoder = new TextDecoder('utf-8', { ignoreBOM: true });
/**
 * Maximum pure script `wait`/`sleep` duration that keeps an open deferred
 * same-window background drag batch alive instead of flushing mid-drawing.
 */
const MAX_BG_BATCH_KEEPALIVE_WAIT_MS = 2000;
/** How often a running script checks for a pause, a stop or abandonment. */
const SCRIPT_FENCE_POLL_MS = 50;
/**
 * How long a script's end waits, under the agent's helper fence, for the
 * call it cut short to return before the result goes out without it.
 */
const SCRIPT_DRAIN_MS = 3000;
/** How long a script reuses the surface description (rt P3-2). */
const SCRIPT_DESCRIBE_TTL_MS = 5000;
/**
 * What a script's end needs before the LS deadline (rt #1915 P2-3): the
 * drain, the final frame and the AX snapshot, so the result (and its
 * ledger) always arrives while the LS still waits for it.
 */
const SCRIPT_END_RESERVE_MS = 12000;
/** Below this much time before the deadline, no settle + dual final frame/snapshot. */
const SCRIPT_SNAPSHOT_MIN_MS = 6000;
/** Below this much time before the deadline, no single final frame or AX snapshot. */
const SCRIPT_FRAME_MIN_MS = 3000;
function isTwoHitResnapshotBgCode(rawCode, reason) {
    if ((0, errors_1.isFgPostRaiseCoverCode)(rawCode)) {
        return false;
    }
    const codeBase = (0, errors_1.unsupportedCodeBase)(rawCode);
    return (codeBase === 'not_focused' ||
        codeBase === 'check_budget' ||
        codeBase.startsWith('covered_') ||
        (reason === 'NOT_FOCUSED' && codeBase === ''));
}
function isTwoHitAlternativeBgCode(codeBase) {
    return codeBase === 'drag_no_change' || codeBase === 'confirm_unsupported';
}
function isReadOnlyBatchActionType(t) {
    return (t === computer_payload_pb_1.ComputerActionType.UNSPECIFIED ||
        t === computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT ||
        t === computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT ||
        t === computer_payload_pb_1.ComputerActionType.SCREENSHOT ||
        t === computer_payload_pb_1.ComputerActionType.WAIT ||
        t === computer_payload_pb_1.ComputerActionType.BIND_APP ||
        t === computer_payload_pb_1.ComputerActionType.MOVE);
}
function isEscalatingGateBgUnsupported(u) {
    return (!!u &&
        u.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP &&
        (0, errors_1.unsupportedCodeBase)(u.code) === 'gate_bg_unresolvable' &&
        !(0, errors_1.hasNonFgPolicyToken)(u.code));
}
function isUncaughtGateBgOutcome(outcome, lastHostFailedCode, lastOpErrorCode) {
    if (outcome.code === 'GATE_BG_UNRESOLVABLE') {
        return true;
    }
    if (outcome.code === 'TOO_MANY_CONSECUTIVE_ERRORS') {
        return lastOpErrorCode === 'GATE_BG_UNRESOLVABLE';
    }
    return (outcome.code === 'SCRIPT_ERROR' &&
        outcome.desktopCode === 'GATE_BG_UNRESOLVABLE' &&
        lastHostFailedCode === 'GATE_BG_UNRESOLVABLE');
}
function rewriteGateBgCodeToGateUnsupported(code) {
    const trimmed = code.trim();
    const idx = trimmed.indexOf(':');
    if (idx < 0) {
        return 'gate_unsupported';
    }
    const tail = trimmed.slice(idx + 1).trim();
    return tail ? `gate_unsupported:${tail}` : 'gate_unsupported';
}
/** The LS's Fulfill cap when its SubscribeAck had none (actuatorserver). */
const MAX_FULFILL_FALLBACK_BYTES = 24 << 20;
const MAX_STOPPED_AGENTS = 64;
/** How long a Stop waits for the runs it fenced to answer. */
const FENCED_SETTLE_MS = 2000;
/** Agents whose cascade id is remembered for scoped pause reports. */
const MAX_KNOWN_CASCADES = 256;
/** The app name a per-agent pause report carries (LS model text). */
const MAX_PAUSE_DETAIL_BYTES = 64;
const MAX_APP_NAME_BYTES = 128;
function sleepReal(ms) {
    return new Promise((r) => {
        setTimeout(r, ms);
    });
}
/**
 * Serves actuator_type "computer". Register with {@link register}; the host
 * forwards the user's Stop and takeovers ({@link userStop}),
 * health changes ({@link reportHealth}) and re-advertisements
 * ({@link refreshHello}).
 */
/**
 * True when `errorCode` is a policy, permission, URL, confirmation, security,
 * or human-takeover fence that must clear any earlier script `lastRefusal`
 * (even when the script catches the fence or fails on a later op).
 */
function isScriptPolicyRefusalFence(rawCode) {
    const c = (rawCode ?? '').trim().toUpperCase();
    if (!c) {
        return false;
    }
    return (exports.SCRIPT_NO_FRAME.has(c) ||
        c === 'APP_DENIED' ||
        c === 'APP_NEEDS_PERMISSION' ||
        c === 'APP_NOT_ALLOWED' ||
        c === 'APP_BLOCKED_BY_USER' ||
        c === 'APP_NOT_FOUND' ||
        c === 'APP_LOCKED' ||
        c === 'APP_BUSY' ||
        c === 'APP_IDENTITY_CHANGED' ||
        c === 'SECURE_FIELD_REFUSED' ||
        c === 'USER_DENIED_SENSITIVE_ACTION' ||
        c === 'SENSITIVE_ACTION_NOT_CONFIRMED' ||
        c === 'ACTION_DENIED' ||
        c === 'KEY_DENIED' ||
        c === 'PERMISSION_MISSING' ||
        c === 'PERMISSION_DENIED' ||
        c === 'WINDOW_PROTECTED' ||
        c === 'FOREGROUND_DISABLED' ||
        c === 'SYSTEM_HOTKEY_DENIED' ||
        c === 'CONFINEMENT_OUTDATED' ||
        c === 'TARGET_ELEVATED' ||
        c === 'ELEVATION_REQUIRED' ||
        c === 'ELEMENT_DISABLED' ||
        c.startsWith('URL_') ||
        c.startsWith('CONFIRMATION_'));
}
/**
 * True when a failed script's terminal `errorCode` must suppress propagating a
 * stale earlier `lastRefusal` onto `result.unsupported` (untrusted JS
 * `SCRIPT_ERROR`, timeouts, budget/protocol violations, caller-syntax errors,
 * and every policy/permission/security/takeover fence).
 */
function shouldSuppressScriptLastRefusal(rawCode) {
    const c = (rawCode ?? '').trim().toUpperCase();
    if (!c) {
        return false;
    }
    return (isScriptPolicyRefusalFence(c) ||
        c === 'SCRIPT_ERROR' ||
        c === 'SCRIPT_TIMEOUT' ||
        c === 'OP_BUDGET_EXCEEDED' ||
        c === 'SCREENSHOT_BUDGET_EXCEEDED' ||
        c === 'PROTOCOL_VIOLATION' ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(c));
}
/**
 * True when `bundleId` names a foreground-denied target — empty/unverified
 * bundle id (fail closed), any hard-denied bundle, or a background-only Always
 * admission without verified foreground Always consent — where
 * `FOREGROUND_STEP` must clamp to `ASK_USER`.
 */
function isForegroundDeniedForEscalation(bundleId, sets, req) {
    const b = bundleId.trim().toLowerCase();
    if (!b || !isCarryRevokeBundleId(b)) {
        return true;
    }
    if ((0, appTiers_1.appTierOf)(b) === 'denied') {
        return true;
    }
    const reqAlwaysBg = req?.alwaysAdmittedBundleIds.some((id) => id.trim().toLowerCase() === b) ===
        true;
    if (!sets.admitted.has(b) && !reqAlwaysBg) {
        return false;
    }
    const fgNotAlways = new Set(sets.foregroundNotAlways);
    return !(sets.foregroundAdmitted.has(b) && !fgNotAlways.has(b));
}
/**
 * True when a trusted driver error reports a proven non-policy AX-failed +
 * SkyLight-failed background outcome (`bg_skylight_fallback_failed[:<sub>]`)
 * eligible for immediate 1-hit `FOREGROUND_STEP` escalation.
 */
function isImmediateSkyLightFallbackEscalation(err, u) {
    if (!u || (err.code !== 'ACTION_FAILED' && err.code !== 'TARGET_CHANGED')) {
        return false;
    }
    if (!(0, driver_1.isCleanSkyLightFallbackCode)(u.code)) {
        return false;
    }
    if (u.fallback === 'ASK_USER' ||
        u.fallback === 'WAIT_FOR_USER' ||
        u.fallback === 'ALTERNATIVE' ||
        u.fallback === 'NONE' ||
        u.reason === 'SECURE_FIELD' ||
        u.reason === 'USER_IDLE' ||
        u.reason === 'APP_FRONTMOST' ||
        u.reason === 'CONFIRM_UNSUPPORTED' ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(err.code) ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(err.reason) ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(u.reason)) {
        return false;
    }
    return true;
}
class ComputerActuatorHandler {
    /**
     * Some agent is in foreground mode or still holding an active deferred
     * foreground session (so Esc takeover stays armed across interleaved
     * background batches until fg_restore runs or the session is dropped).
     */
    get foregroundMode() {
        if (this.foregroundActors.size > 0) {
            return true;
        }
        for (const s of this.fgSessions.values()) {
            if (!s.parked) {
                return true;
            }
        }
        return false;
    }
    /** Whether any live actor holds active or parked foreground control (excluding unapproved `fgStep` cards). */
    hasForegroundControl() {
        if (this.paused) {
            return false;
        }
        const live = (id) => !this.isUserFencedActor(id);
        const liveNonStep = (id) => live(id) && !this.parked.of(id)?.payload.fgStep;
        if ([...this.fgSessions.keys()].some(live) ||
            [...this.activeForegroundRuns].some(([id, n]) => n > 0 && liveNonStep(id))) {
            return true;
        }
        if (this.fgRestoreOn) {
            return false;
        }
        return ([...this.foregroundActors].some(liveNonStep) ||
            this.parked.actors().some((id) => {
                const p = this.parked.of(id)?.payload;
                return (!!p &&
                    !p.fgStep &&
                    live(id) &&
                    (p.clickRef === true || (0, computerOps_1.isForegroundBatch)(p.sub, true)));
            }));
    }
    constructor(opts) {
        this.opts = opts;
        this.actuatorType = computerOps_1.COMPUTER_ACTUATOR_TYPE;
        this.actuatorTypeVersion = computerOps_1.COMPUTER_ACTUATOR_TYPE_VERSION;
        this.schemas = {
            hello: computer_payload_pb_1.ComputerHelloSchema,
            request: computer_payload_pb_1.ComputerRequestSchema,
            result: computer_payload_pb_1.ComputerResultSchema,
        };
        this.unsubscribers = [];
        this.reg = null;
        /**
         * Per agent (actor id), on any surface: the chain of its runs and the
         * running one. On a single-agent surface a run also waits for every other
         * agent's chain (see onRequest), so one queue per agent never lets a run
         * skip its own agent's unwinding run when multiAgent() changes.
         */
        this.queues = new Map();
        this.currents = new Map();
        this.execSeq = 0;
        this.runs = new Map();
        /** In-flight side-effect-free `resolve_apps` runs (fenced/settled/disposed without touching HUD/queues). */
        this.readOnlyRuns = new Set();
        /**
         * The surface runs agents concurrently (driver.multiAgent()), so each
         * agent gets its own queue, supersede and fence, and the Hello says
         * concurrent_agents. Read at every (re)advertisement and when a restarted
         * executor comes back (its multiAgent() may have changed), so fences and
         * queues follow the surface as it is now.
         */
        this.multi = false;
        this.lastAdvert = '';
        this.lastHealth = '';
        /** Bumped by every executor exit; a probe older than it is stale. */
        this.healthEpoch = 0;
        /**
         * Bumped whenever `multi` / `lastAdvert` are set from a fresh read (a
         * restarted executor, a (re)subscribe Hello): a refresh that started before
         * must not record its older advertisement over them.
         */
        this.advertEpoch = 0;
        this.enabled = true;
        /** We called unsubscribe() and have not resubscribed since. */
        this.unsubscribed = false;
        /** The disable (unsubscribe) in progress; re-enable only after it. */
        this.unsubscribing = Promise.resolve();
        /**
         * The latest status report. The SDK sends live reports in order, so once
         * this settles every earlier report has too.
         */
        this.lastReport = Promise.resolve();
        /** True while the SDK stream is subscribed. */
        this.connected = false;
        /** Bumped by every subscribe and stream loss. */
        this.streamGen = 0;
        /** Bumped by every pause (see runStopCycle). */
        this.pauseSeq = 0;
        /**
         * The Stop cycle's reports, strictly in order: each is sent and awaited
         * on a live stream and dropped once acknowledged (the stream was the same
         * before and after), so an acknowledged one is never sent again. Offline
         * they are handed to the SDK (its replay set: the next Subscribe's
         * initial pauses) and sent live again after the subscribe.
         */
        this.reportQueue = [];
        this.stopDriving = false;
        this.stopWaiters = [];
        /** A takeover / Stop is being handled ({@link userStop}); brief. */
        this.paused = false;
        /** Some agent holds the lease (LeaseStatus.agent_active, per owner). */
        this.agentActive = false;
        this.lastLeaseStatus = null;
        /** LeaseStatus.agent_active per owner (subagent cascade; '' = unnamed). */
        this.ownersActive = new Map();
        /**
         * Agents in foreground mode. Sticky per agent: set by its batch with a
         * foreground action, cleared by its background-only batch, its lease
         * ending or a pause. Takeover detection is armed only while some agent is
         * in foreground mode (background work leaves the user's input alone, so
         * the user's typing is no takeover).
         */
        this.foregroundActors = new Set();
        /**
         * Reference count of foreground batches/scripts/clickRef steps actively
         * executing per actor. Drives `ComputerAgentState.foreground` (and therefore
         * blocking AppLock panels) so AppLock returns to pass-through immediately
         * when a step completes rather than blocking during the ~8.5 s LLM think
         * gap while `fgSession` waits to restore.
         */
        this.activeForegroundRuns = new Map();
        /**
         * Agents the user stopped: their batches answer AGENT_STOPPED until
         * resumeAgent, also after their lease ended (defense in depth: a stopped
         * agent that simply calls again gets a new lease from the LS). At most
         * MAX_STOPPED_AGENTS, oldest dropped first.
         */
        this.stoppedActors = new Set();
        /**
         * Subset of {@link stoppedActors} stopped via Take over (terminal
         * USER_TAKEOVER instead of AGENT_STOPPED; no pause/resume state).
         */
        this.takenOverActors = new Set();
        /**
         * Agents the user took over (per-agent pause), by actor id, with the scope
         * their pause was reported under (their cascade id; '' if unknown, then it
         * is local only). Their batches answer AGENT_PAUSED until resumeAgent; a
         * stop wins. At most MAX_STOPPED_AGENTS.
         */
        this.pausedActors = new Map();
        /** The cascade id each agent came with (actorOf uses it as the id). */
        this.cascadeOf = new Map();
        /** F11: owners' agent_active=false notices held while they are busy. */
        this.heldInactive = new Map();
        /** Root conversations owning active actors whose lease-end is held in `heldInactive`. */
        this.heldInactiveRoots = new Map();
        /** Why `paused` is set (meaningful only while paused). */
        this.pauseOrigin = 'user_takeover';
        /**
         * The run whose batch has input actions (foreground actions other than
         * SCREENSHOT, like the LS's needsPointer in scope.go) owns the pointer and
         * keyboard (claimed in execute, released when it returns). Defense in depth
         * on top of the LS's pointer lock: two agents' input never interleaves even
         * if that lock lapses. Claimed on any surface: a run started on a
         * single-agent surface still holds it after a restarted executor turned
         * multi-agent. A display capture alone takes no pointer (the LS runs it
         * beside another agent's input).
         */
        /** Running scripts: their kill switch and run (rt P2-1). */
        this.scriptRuns = new Map();
        /** Active `resolveParked` replays fenced against concurrent carry-over revocations. */
        this.inFlightCarryReplays = new Set();
        /** The LS's per-Fulfill byte cap (SubscribeAck limits; 0 = unknown). */
        this.maxFulfillBytes = 0;
        /** The app the agent last worked in, for the host's state. */
        this.appName = '';
        /** The agents of this lease, by actor id (insertion order = first seen). */
        this.agents = new Map();
        /** Bound apps' display names by bundle id (an agent's row shows these). */
        this.appNames = new Map();
        /**
         * The hand backs ({@link resumeAgent}) in progress, by actor id: one per
         * agent, which a takeover cancels and a later hand back restarts.
         */
        this.handBacks = new Map();
        /** P0-3B: the AX snapshots the model holds (axDiff.ts). */
        this.axBaselines = new axDiff_1.AxBaselineStore();
        /**
         * Taken-over agents whose lease ended: their row stays for the hand back
         * and goes once they are handed back or stopped.
         */
        this.leaseEndedWhilePaused = new Set();
        /**
         * Root conversations that saw a browser denial in the current turn and are
         * awaiting `onRootTurnIdle` once all active actors for that root finish.
         */
        this.pendingIdleBrowserDeniedRoots = new Set();
        /**
         * Why we are paused: the user's Stop (results say USER_STOP) or anything
         * else (USER_TAKEOVER, also for a restored pause of unknown cause). Always
         * the status reported to the LS for this pause.
         */
        this.pauseCause = actuator_pb_1.ActuatorStatus.USER_TAKEOVER;
        /**
         * Active foreground burst fg_session per actor: kept across consecutive
         * foreground batches with no idle teardown timer so the helper preserves the
         * staged layout, original front app, and pointer start without Space-switch
         * ping-pong. Restored on explicit `releaseForeground()` (e.g. "Exit split"),
         * non-held target-app switch / background transition / lease end, or — while
         * a side-by-side FG stage is held and the surface supports `keepStage` —
         * via `fg_restore(keep_stage: true)` on `FG_TILED -> BG_HELD` lease end
         * (restoring cursor and frontmost focus while preserving the held split and
         * saved window bounds). Dropped without restore on takeover, Stop, or fence.
         */
        this.fgSessions = new Map();
        this.fgSessionSeq = 0;
        this.pendingFgTeardowns = new Set();
        this.pendingFgRestores = new Set();
        /**
         * Consecutive background `covered_*` / `not_focused` failure count keyed by
         * `${actorId}\n${appKey}`: 1st failure stays `RESNAPSHOT`; 2nd consecutive
         * failure promotes to `FOREGROUND_STEP`. Reset on any successful mutation.
         */
        this.bgEscalationStreaks = new Map();
        /**
         * Bounded per-actor snapshot `epoch -> {appId, windowId}` index so ref-scoped
         * background actions (`ax_press`, `ax_set_value`, `ax_select`, `ax_scroll`,
         * `ax_key`, `ax_type`) resolve their exact target window across tool calls
         * without cross-contaminating sibling windows.
         */
        this.actorSnapTargets = new Map();
        /** The last Hello advertised foreground_step. */
        this.foregroundStepAdvertised = false;
        /** The last Hello advertised window_coordinates. */
        this.windowCoordinatesAdvertised = false;
        /** The last Hello advertised background_window_pointer. */
        this.backgroundWindowPointerAdvertised = false;
        /** The last Hello advertised drag_waypoints. */
        this.dragWaypointsAdvertised = false;
        /** The last Hello advertised extended_window_pointer. */
        this.extendedWindowPointerAdvertised = false;
        /** The last Hello advertised background_open_file (OPEN_FILE / app.openFile). */
        this.backgroundOpenFileAdvertised = false;
        /** The last Hello advertised app_precheck (read-only ComputerRequest.resolve_apps). */
        this.appPrecheckAdvertised = false;
        /** The last Hello advertised ax_menu (MENU / app.menu). */
        this.axMenuAdvertised = false;
        /**
         * Window coordinates: each agent's latest window captures (newest first,
         * at most MAX_WINDOW_SHOTS), from WINDOW_SCREENSHOT in either mode.
         */
        this.windowShots = new Map();
        /**
         * The surface restores foreground batches (SurfaceInfo.fgRestore): input
         * calls of a foreground batch carry its fgSession.
         */
        this.fgRestoreOn = false;
        /** Surface `fg_restore` honors `keepStage: true` on `FG_TILED -> BG_HELD`. */
        this.fgRestoreKeepStageOn = false;
        /** The last Hello advertised background_keys (script mode's axKey). */
        this.backgroundKeysAdvertised = false;
        /** The last Hello advertised background_type (AX_TYPE / app.type). */
        this.backgroundTypeAdvertised = false;
        this.driver = opts.driver;
        this.actuatorId = opts.driver.surfaceId;
        this.hubSelfPid =
            opts.hubSelfPid !== undefined ? opts.hubSelfPid : process.pid;
        this.log =
            opts.log ??
                ((m) => {
                    console.log(m);
                });
        this.sleep = opts.sleep ?? sleepReal;
        this.now = opts.now ?? (() => Date.now());
        this.fgRestoreTeardownTimeoutMs =
            opts.fgRestoreTeardownTimeoutMs ?? exports.FG_RESTORE_TEARDOWN_TIMEOUT_MS;
        this.carryOver = new parkedOps_1.ApprovalCarryOverStore({
            now: opts.monotonicNow,
            log: this.log,
        });
        void this.appPolicies();
        this.parked = new parkedOps_1.ParkedOpStore({
            ...opts.confirmation?.store,
            onChange: (actorId, waiting) => {
                opts.confirmation?.onAttention?.(actorId, waiting);
                if (!waiting) {
                    if (this.parked.hasDeclined(actorId)) {
                        this.revokeActorCarryOver(actorId);
                    }
                    if (!this.parked.hasDeclined(actorId) &&
                        !this.heldInactive.get(actorId)?.pausedByUser) {
                        const cur = this.fgSessions.get(actorId);
                        if (cur?.parked) {
                            this.dropFgSession(actorId);
                            queueMicrotask(() => {
                                void this.restoreFrontUnlessHeld(cur);
                            });
                        }
                    }
                    // After the store dropped it (a microtask: not inside the store).
                    queueMicrotask(() => this.releaseHeldInactive(actorId));
                }
            },
            onTakeOver: (op) => {
                const opRoot = this.findActorRoot(op.actorId)?.trim();
                this.clearHeldStagePendingRestore(op.actorId, opRoot || undefined);
                this.dropFgSession(op.actorId);
                const take = opts.confirmation?.onTakeOver;
                if (take) {
                    take(op.actorId, op.receipt.bundleId);
                }
                else {
                    this.takeOverAgent(op.actorId);
                }
            },
            log: (m) => this.log(m),
        });
        this.unsubscribers.push(this.driver.onUserInput((ev) => this.onUserInput(ev)));
        const off = this.driver.onExecutorEvent?.((ev) => {
            this.onExecutorEvent(ev);
        });
        if (off) {
            this.unsubscribers.push(off);
        }
        const offCap = this.driver.onCapabilityChange?.(() => {
            void this.refreshHello();
        });
        if (offCap) {
            this.unsubscribers.push(offCap);
        }
        const offBounds = this.driver.onWindowBoundsChange?.((ev) => {
            this.refreshCachedWindowBounds(ev.appId, ev.windowId, ev.bounds);
        });
        if (offBounds) {
            this.unsubscribers.push(offBounds);
        }
    }
    /** Registers with the client (call before `client.start()`). */
    register(client) {
        this.reg = client.register(this);
        this.pushState();
        this.log(`[ComputerActuator] registered as ${this.actuatorId}`);
        return this.reg;
    }
    /**
     * Abandons runs, unsubscribes (GOING_AWAY) and drops the listeners. Resolves
     * once the running request has settled, so nothing reaches the driver or
     * the host after it.
     */
    async dispose() {
        const teardownSessions = this.takeFgSessionsForTeardown();
        this.bgEscalationStreaks.clear();
        this.clearActorSnapTargets();
        this.clearHeldInactive();
        this.pendingIdleBrowserDeniedRoots.clear();
        this.revokeAllCarryOver();
        this.parked.discardAll('disposed');
        this.abandonAll('disposed');
        const teardownDone = this.runBoundedFgTeardown(teardownSessions);
        this.agentActive = false;
        this.syncArm();
        for (const off of this.unsubscribers.splice(0)) {
            off();
        }
        // Detach before awaiting the unsubscribe: a refresh or a pending
        // setEnabled(true) that resumes meanwhile finds no registration.
        this.enabled = false;
        this.connected = false;
        const reg = this.reg;
        this.reg = null;
        await reg?.unsubscribe();
        // The abandoned runs stop their primitives and fulfill (ABANDONED);
        // their last syncArm/pushState runs before dispose resolves.
        await Promise.all([
            ...this.queues.values(),
            ...[...this.readOnlyRuns].map((r) => r.settled).filter(Boolean),
            teardownDone,
            ...this.pendingFgTeardowns,
        ]);
        try {
            this.driver.dispose?.();
        }
        catch {
            // Best-effort helper shutdown on actuator dispose.
        }
    }
    /**
     * Turns the actuator off (unsubscribe = GOING_AWAY, e.g. a kill switch) or
     * back on (resubscribe revives the registration with its pauses).
     */
    async setEnabled(on) {
        if (!this.reg || on === this.enabled) {
            return;
        }
        this.enabled = on;
        if (!on) {
            this.log('[ComputerActuator] disabled; unsubscribing (GOING_AWAY)');
            const teardownSessions = this.takeFgSessionsForTeardown();
            this.bgEscalationStreaks.clear();
            this.clearHeldInactive();
            this.revokeAllCarryOver();
            this.parked.discardAll('disabled');
            this.abandonAll('disabled');
            const teardownDone = this.runBoundedFgTeardown(teardownSessions);
            this.connected = false;
            this.agentActive = false;
            this.ownersActive.clear();
            this.foregroundActors.clear();
            this.activeForegroundRuns.clear();
            this.forgetAgentRows();
            this.syncArm();
            this.pushState();
            if (!this.unsubscribed) {
                this.unsubscribed = true;
                this.unsubscribing = this.reg.unsubscribe();
            }
            await Promise.all([this.unsubscribing, teardownDone]);
            return;
        }
        this.log('[ComputerActuator] enabled; resubscribing');
        await this.unsubscribing;
        if (!this.enabled || !this.unsubscribed || !this.reg) {
            return; // disabled or disposed meanwhile, or already resubscribed
        }
        this.unsubscribed = false;
        this.reg.resubscribe();
    }
    // ---- ActuatorHandler ----
    async hello() {
        // Taken before describe(): an executor exit while it runs wins.
        const epoch = this.healthEpoch;
        const info = await this.driver.describe();
        const level = this.level(info);
        this.multi = this.driver.multiAgent();
        this.lastAdvert = this.advert(info, level, this.multi);
        this.advertEpoch++;
        const health = this.currentHealth(info);
        // The SDK's initial_status is the last health sent through reportStatus()
        // if there is one (it wins over the Hello's). If that differs from the
        // live health (e.g. a stale EXECUTOR_CRASHED), report the live health
        // first; reports are queued in order, so it is the SDK's latest when the
        // Subscribe is built.
        const key = (0, computerOps_1.healthKey)(health);
        if (epoch === this.healthEpoch &&
            this.lastHealth !== '' &&
            this.lastHealth !== key) {
            this.log(`[ComputerActuator] health ${key} at (re)subscribe (was ${this.lastHealth})`);
            await this.report((0, computerOps_1.toStatusReport)(health));
        }
        if (epoch === this.healthEpoch) {
            this.lastHealth = key; // else the executor exited meanwhile
        }
        // Computer actuators are routed by lease pin; they serve no conversations.
        const hello = this.decorateHello((0, computerOps_1.buildHello)(info, level, this.multi), info);
        return {
            hello,
            conversationIds: [],
            initialStatus: (0, computerOps_1.toStatusReport)(health),
        };
    }
    onSubscribed(ack) {
        this.connected = true;
        this.maxFulfillBytes = ack?.limits?.maxFulfillBytes ?? 0;
        // Computer takeover is actuator-wide: the fence is the empty scope.
        const corePaused = (ack?.activePauses ?? []).some((p) => !p.rootConversationId &&
            (p.status === actuator_pb_1.ActuatorStatus.USER_TAKEOVER ||
                p.status === actuator_pb_1.ActuatorStatus.USER_STOP));
        this.log(`[ComputerActuator] subscribed${corePaused ? ' (LS fence active)' : ''}`);
        this.streamGen++;
        // A parked op is bound to the stream it was parked on: on a new stream
        // it can't be executed any more, so drop it now (its card and tray
        // attention go too) rather than at its expiry. The LS treats a new
        // stream as "parked ops lost" as well.
        this.clearHeldInactive();
        this.revokeAllCarryOver();
        for (const b of ComputerActuatorHandler.consistentAlwaysBundles(this.appPolicies())) {
            this.prevAlways?.add(b);
        }
        this.parked.discardAll('new stream');
        if (!this.stopCycle && corePaused) {
            // Nothing is paused here, so the LS fence is stale (an LS that outlived
            // an earlier Hub, or a USER_RESUME lost with the stream). It would
            // refuse every later call with nothing to lift it: lift it now
            // (keeping the per-agent pauses).
            this.stopCycle = { released: [], resumed: true };
            this.queueResume('actuator-wide fence lifted at subscribe', []);
        }
        if (this.stopCycle) {
            // A Stop / takeover not finished on a live stream: its unacknowledged
            // reports go (again), in order.
            void this.driveStop();
        }
        else if (this.enabled && !this.paused) {
            // Pre-spawn/warm `agy-desktop-helper serve` asynchronously on subscribe
            // (non-blocking, zero failure if grants are missing, cleaned up on dispose).
            try {
                this.driver.prewarm?.();
            }
            catch {
                // Best-effort pre-warm never disrupts session connect.
            }
        }
        this.pushState();
    }
    onStreamLost(reason) {
        this.connected = false;
        const teardownSessions = this.takeFgSessionsForTeardown();
        this.bgEscalationStreaks.clear();
        this.clearActorSnapTargets();
        this.forceFullSnapshots('stream lost');
        this.streamGen++;
        this.log(`[ComputerActuator] stream lost: ${reason}`);
        // Runs the SDK marks abandoned (not redispatchable) are dead; a
        // redispatchable one keeps running and its Fulfill pairs with the copy.
        for (const run of [...this.runs.values(), ...this.readOnlyRuns]) {
            if (run.ctx.abandoned) {
                this.abandon(run, 'stream lost');
            }
        }
        void this.runBoundedFgTeardown(teardownSessions);
        this.agentActive = false;
        this.ownersActive.clear();
        this.foregroundActors.clear();
        this.activeForegroundRuns.clear();
        // P0-1B: a nonce is bound to its stream.
        this.clearHeldInactive();
        this.revokeAllCarryOver();
        this.parked.discardAll('stream lost');
        this.forgetAgentRows();
        this.syncArm();
        this.pushState();
        this.opts.onStreamLost?.(reason);
    }
    onNotice(n) {
        const ls = n.leaseStatus;
        if (!ls) {
            return;
        }
        // F11: lease notices are not ordered with requests. An owner's
        // agent_active=false while that owner still has a request here or an
        // unresolved parked op is held, not applied: it is applied once neither
        // is left, unless an agent_active=true for the owner comes first.
        const noticeOwner = ls.ownerConversationId;
        if (noticeOwner) {
            if (ls.agentActive) {
                this.deleteHeldInactive(noticeOwner);
            }
            else if (this.ownerBusy(noticeOwner)) {
                if (!this.heldInactive.has(noticeOwner)) {
                    this.log(`[ComputerActuator] lease end of ${noticeOwner} held: a request or parked op of it is still open`);
                }
                this.setHeldInactive(noticeOwner, ls, this.findActorRoot(noticeOwner));
                return;
            }
            else {
                this.deleteHeldInactive(noticeOwner);
            }
        }
        this.lastLeaseStatus = ls;
        // Lease notices are per owner (a subagent's cascade); one without an
        // owner speaks for every agent.
        const owner = ls.ownerConversationId;
        const busyOnUnnamedPause = new Map();
        if (!ls.agentActive && !owner && ls.pausedByUser) {
            for (const r of this.runs.values()) {
                if (!this.isAbandoned(r) && r.actor.id) {
                    busyOnUnnamedPause.set(r.actor.id, r.rootConversationId);
                }
            }
        }
        if (ls.agentActive) {
            this.ownersActive.set(owner, true);
        }
        else if (owner) {
            this.ownersActive.delete(owner);
        }
        else {
            this.clearHeldInactive();
            this.ownersActive.clear();
            for (const [id, root] of busyOnUnnamedPause) {
                this.setHeldInactive(id, (0, protobuf_1.create)(actuator_pb_1.LeaseStatusSchema, {
                    ownerConversationId: id,
                    agentActive: false,
                    pausedByUser: true,
                }), root);
            }
        }
        this.agentActive = [...this.ownersActive.values()].some(Boolean);
        const ended = (id) => !ls.agentActive && (!owner || id === owner);
        if (ls.agentActive && owner) {
            this.leaseEndedWhilePaused.delete(owner);
        }
        // Snapshot roots of ending actors before dropping their `agents` rows so
        // `FG_TILED -> BG_HELD` deferred-restore matching and `pausedByUser` clears
        // retain root attribution even after an actor moved to background mode.
        const endedRoots = new Set();
        if (!ls.agentActive) {
            if (owner) {
                const ownerRoot = this.findActorRoot(owner)?.trim();
                if (ownerRoot) {
                    endedRoots.add(ownerRoot);
                }
            }
            for (const [id, entry] of this.fgSessions.entries()) {
                if (ended(id) && entry.rootConversationId?.trim()) {
                    endedRoots.add(entry.rootConversationId.trim());
                }
            }
        }
        // Taken-over agents count even before their first batch gave them a
        // row: one that a refused batch adds later goes with the hand back.
        for (const id of this.agentAndPausedIds()) {
            if (!ended(id)) {
                continue;
            }
            const rowRoot = this.agents.get(id)?.rootConversationId?.trim();
            if (rowRoot) {
                endedRoots.add(rowRoot);
            }
            if (this.pausedActors.has(id)) {
                // A taken-over agent keeps its row so the host can still hand it
                // back; it goes with the hand back or a Stop.
                this.leaseEndedWhilePaused.add(id);
            }
            else {
                this.agents.delete(id);
            }
        }
        // 3. A lease notice names the owner's cascade: an agent taken over
        // before its first request gets its scope now.
        if (owner && this.pausedActors.get(owner) === '') {
            this.backfillPauseScope(owner, owner);
        }
        for (const id of [...this.foregroundActors]) {
            if (ended(id)) {
                this.foregroundActors.delete(id);
            }
        }
        for (const id of [...this.activeForegroundRuns.keys()]) {
            if (ended(id)) {
                this.activeForegroundRuns.delete(id);
            }
        }
        const stageHeldOnNotice = this.isFgStageHeld();
        let heldStageEndedCandidate = false;
        for (const [id, entry] of [...this.fgSessions.entries()]) {
            if (ls.agentActive && (!owner || id === owner)) {
                // Held sessions carry no idle timer, so avoid reallocating the entry
                // (which stays armed via the trailing `syncArm()` below).
                continue;
            }
            if (!ended(id)) {
                continue;
            }
            const entryRoot = entry.rootConversationId?.trim() ||
                this.findActorRoot(id)?.trim() ||
                undefined;
            if (entryRoot) {
                endedRoots.add(entryRoot);
            }
            if (ls.pausedByUser ||
                this.paused ||
                this.stoppedActors.has(id) ||
                this.pausedActors.has(id) ||
                this.takenOverActors.has(id)) {
                this.clearHeldStagePendingRestore(id, entryRoot);
                this.dropFgSession(id);
            }
            else if (stageHeldOnNotice) {
                this.dropFgSession(id);
                const sameRootAsPending = (this.heldStagePendingRestore?.rootConversationId?.trim() ||
                    undefined) === entryRoot;
                if (this.stashHeldStagePendingRestore({
                    ...entry,
                    ...(entryRoot ? { rootConversationId: entryRoot } : {}),
                }) ||
                    (this.heldStagePendingRestore !== undefined &&
                        sameRootAsPending &&
                        !this.isUserFencedActor(id) &&
                        this.isFgStageHeldForRoot(entryRoot))) {
                    heldStageEndedCandidate = true;
                }
            }
            else {
                void this.flushFgSession(id, true);
            }
        }
        if (!ls.agentActive &&
            (ls.pausedByUser ||
                this.paused ||
                (Boolean(owner) && this.isUserFencedActor(owner)))) {
            if (!owner || this.paused) {
                this.heldStagePendingRestore = undefined;
            }
            else {
                this.clearHeldStagePendingRestore(owner, undefined, endedRoots);
            }
        }
        if (!ls.agentActive) {
            this.clearBgEscalationStreaks(owner || undefined);
            this.clearActorSnapTargets(owner || undefined);
            if (owner) {
                this.revokeActorCarryOver(owner);
            }
            else {
                this.revokeAllCarryOver();
            }
        }
        for (const id of this.parked.actors()) {
            if (ended(id)) {
                this.parked.discard(id, 'lease ended');
            }
        }
        if (!this.agentActive) {
            // A new lease starts without the last session's app.
            this.setAppName('');
        }
        if (!ls.agentActive && !ls.pausedByUser && !this.paused) {
            // The LS only reports inactive once nothing is in flight on its side,
            // so anything of that owner still running or queued here was
            // abandoned. (A pause is different: the LS still waits for the
            // in-flight request, which the takeover path stops and fulfills as
            // USER_TAKEOVER.)
            // Read-only `resolve_apps` stays outside `agent_active` lease tracking.
            for (const run of this.runs.values()) {
                if (ended(run.actor.id)) {
                    this.abandon(run, 'lease ended');
                }
            }
        }
        // An LS-side pause is not adopted: the LS itself refuses the rest of a
        // stopped or taken-over turn, and any non-paused actor rows have already
        // been dropped above (`ownerBusy` holds inactive notices while runs/parked
        // ops remain open).
        if (!ls.agentActive) {
            this.flushIdleBrowserDeniedRoots(owner);
        }
        this.syncArm();
        this.pushState();
        // On `FG_TILED -> BG_HELD` (last FG actor of the owning root ended its
        // lease cleanly with no user takeover/stop), restore the original pre-stage
        // cursor and frontmost focus with `keepStage: true` after `pushState()` has
        // transitioned the host/helper stage into passive `BG_HELD` (`splitHeld: true`).
        if (!ls.agentActive && !ls.pausedByUser && !this.paused) {
            const pending = this.heldStagePendingRestore;
            if (pending) {
                const pendingRoot = pending.rootConversationId?.trim() || undefined;
                const matchesEnded = heldStageEndedCandidate ||
                    !owner ||
                    ended(pending.actor.id) ||
                    (pendingRoot !== undefined && endedRoots.has(pendingRoot));
                if (this.isUserFencedActor(pending.actor.id)) {
                    this.heldStagePendingRestore = undefined;
                }
                else if (matchesEnded &&
                    !this.ownersActive.get(pending.actor.id) &&
                    !this.hasLiveFgForRoot(pendingRoot)) {
                    if (this.canKeepStageRestoreForRoot(pendingRoot)) {
                        this.heldStagePendingRestore = undefined;
                        void this.trackFgRestore(this.restoreFrontSession(pending.session, pending.actor, {
                            keepStage: true,
                            ...(pending.teardown ? { teardown: true } : {}),
                        }));
                    }
                    else if (!this.isFgStageHeld()) {
                        this.heldStagePendingRestore = undefined;
                        void this.trackFgRestore(this.restoreFrontSession(pending.session, pending.actor, {
                            ...(pending.teardown ? { teardown: true } : {}),
                        }));
                    }
                    else if (!this.isFgStageHeldForRoot(pendingRoot)) {
                        this.heldStagePendingRestore = undefined;
                    }
                }
            }
        }
    }
    onRequest(req, ctx) {
        const actor = actorOf(req);
        if (req.cascadeId) {
            this.cascadeOf.delete(actor.id);
            this.cascadeOf.set(actor.id, req.cascadeId);
            for (const old of this.cascadeOf.keys()) {
                if (this.cascadeOf.size <= MAX_KNOWN_CASCADES) {
                    break;
                }
                this.cascadeOf.delete(old);
            }
            if (this.pausedActors.get(actor.id) === '') {
                this.backfillPauseScope(actor.id, req.cascadeId);
            }
        }
        // Pure read-only `resolve_apps` prechecks bypass `runs`, `queues`,
        // `clearAbort`, `syncArm`, `pushState`, and `fgSessions` so a pre-consent
        // lookup never flickers HUD state, lifts an abort fence, abandons live
        // sibling/single-agent runs or parked ops, or triggers fg_restore, while
        // still honoring every pause/stop/takeover/abandon fence before & after.
        if (req.payload.resolveApps.length > 0 &&
            !req.payload.parkedOp &&
            !req.payload.script &&
            req.payload.actions.length === 0 &&
            !req.payload.requireApproval &&
            !req.payload.hardConfirmationOnly &&
            !req.payload.foreground &&
            !req.payload.captureAfter &&
            !req.payload.axSnapshotAfter) {
            const roRun = {
                token: ++this.execSeq,
                requestId: req.requestId,
                streamGen: this.streamGen,
                ctx,
                abandoned: false,
                fenced: this.paused,
                fenceCause: this.paused ? this.pauseCause : undefined,
                actor,
                lockedApps: [],
                rootConversationId: req.rootConversationId,
                deadlineMs: Number(req.deadlineUnixMs) || 0,
                singleAgent: !this.multi,
            };
            if (this.stoppedActors.has(actor.id)) {
                roRun.agentFence = this.takenOverActors.has(actor.id)
                    ? 'takeover'
                    : 'stopped';
            }
            else if (this.pausedActors.has(actor.id)) {
                roRun.agentFence = 'paused';
            }
            ctx.signal.addEventListener('abort', () => {
                roRun.abandoned = true;
            });
            this.readOnlyRuns.add(roRun);
            roRun.settled = this.serveReadOnlyResolveApps(req, roRun).finally(() => {
                this.readOnlyRuns.delete(roRun);
            });
            return;
        }
        const singleAgent = !this.multi;
        // The LS dispatches one computer request at a time per agent (one at a
        // time overall without concurrent_agents), so a new one means it gave up
        // on whatever that agent (on a single-agent surface: any single-agent
        // run) still has running or queued. (The SDK never hands us a
        // redispatched copy of a request that is still running.)
        for (const r of this.runs.values()) {
            if ((singleAgent && r.singleAgent) || r.actor.id === actor.id) {
                this.abandon(r, `superseded by ${req.requestId}`);
            }
        }
        const run = {
            token: ++this.execSeq,
            requestId: req.requestId,
            streamGen: this.streamGen,
            ctx,
            abandoned: false,
            // A request that arrives while paused is fenced from the start.
            fenced: this.paused,
            fenceCause: this.paused ? this.pauseCause : undefined,
            actor,
            lockedApps: req.payload.lockedBundleIds.slice(0, MAX_LOCKED_APPS),
            rootConversationId: req.rootConversationId,
            deadlineMs: Number(req.deadlineUnixMs) || 0,
            singleAgent,
        };
        // Likewise for a request of an agent the user stopped or took over: it
        // stays fenced even if the agent is handed back before it runs.
        if (this.stoppedActors.has(actor.id)) {
            run.agentFence = this.takenOverActors.has(actor.id)
                ? 'takeover'
                : 'stopped';
        }
        else if (this.pausedActors.has(actor.id)) {
            run.agentFence = 'paused';
        }
        this.runs.set(run.token, run);
        // The SDK sets ctx.abandoned and aborts ctx.signal together (deadline,
        // stream loss without redispatch, stop); a running action stops here.
        ctx.signal.addEventListener('abort', () => {
            this.abandon(run, 'abandoned by the SDK');
        });
        // The mode follows the batch only once execute() accepts it.
        this.syncArm();
        this.pushState();
        // A run always waits for its agent's earlier runs (also one accepted
        // before a restarted executor changed multiAgent()). On a single-agent
        // surface it waits for every agent's: two agents' batches never overlap
        // there. (Another agent's run accepted while the surface was
        // single-agent runs beside a per-agent one: the surface keeps them apart
        // now, and the pointer check refuses overlapping input.)
        const key = actor.id;
        const before = singleAgent
            ? Promise.all([...this.queues.values()])
            : (this.queues.get(key) ?? Promise.resolve());
        const next = before
            .then(() => this.serve(req, run))
            .finally(() => {
            this.runs.delete(run.token);
            if (this.queues.get(key) === next) {
                this.queues.delete(key);
            }
            this.releaseHeldInactive(key);
            try {
                this.opts.onRunSettled?.(key);
            }
            catch (err) {
                this.log(`[ComputerActuator] onRunSettled(${key}): ${String(err)}`);
            }
            this.syncArm();
            this.pushState();
        })
            // The queue never rejects: one request's failure (e.g. a throwing host
            // callback) must not stall the requests after it.
            .catch((err) => {
            this.log(`[ComputerActuator] request ${req.requestId}: ${String(err)}`);
        });
        run.settled = next;
        this.queues.set(key, next);
    }
    // ---- host API ----
    /**
     * Returns the active/held, non-takeover-paused foreground Stage split owned
     * by `run`'s root conversation, or `undefined` when Sticky FG cannot apply.
     */
    stickyFgHeldFor(run) {
        const sticky = this.opts.fgStageSticky;
        const root = run?.rootConversationId?.trim();
        if (!sticky || !root || this.isPaused(run)) {
            return undefined;
        }
        if (run && this.isUserFencedActor(run.actor.id)) {
            return undefined;
        }
        const held = sticky.getHeld(root);
        if (!held || !held.tiled || held.rootConversationId !== root) {
            return undefined;
        }
        return held;
    }
    stickyFgFenceFor(run) {
        if (!run) {
            return undefined;
        }
        if (this.isPaused(run) ||
            run.ctx.signal.aborted ||
            run.agentFence === 'stopped' ||
            run.agentFence === 'takeover' ||
            this.stoppedActors.has(run.actor.id) ||
            this.takenOverActors.has(run.actor.id)) {
            const pauseCause = run.fenced && run.fenceCause !== undefined
                ? run.fenceCause
                : this.pauseCause;
            const isStop = pauseCause === actuator_pb_1.ActuatorStatus.USER_STOP ||
                run.agentFence === 'stopped' ||
                this.stoppedActors.has(run.actor.id);
            return isStop
                ? { code: 'USER_STOP', message: 'USER_STOP: stopped by the user' }
                : {
                    code: 'USER_TAKEOVER',
                    message: 'USER_TAKEOVER: the user took over control',
                };
        }
        if (run.agentFence === 'paused' || this.pausedActors.has(run.actor.id)) {
            return {
                code: 'AGENT_PAUSED',
                message: 'AGENT_PAUSED: the agent is paused',
            };
        }
        if (this.isAbandoned(run)) {
            return {
                code: 'ACTION_FAILED',
                message: computerOps_1.ERR_TEXT.ABANDONED,
            };
        }
        return undefined;
    }
    isStickyPointerHolderBusy(holder, run) {
        return (holder !== undefined &&
            holder !== run &&
            !this.isPaused(holder) &&
            !this.isAbandoned(holder) &&
            !this.isStopped(holder));
    }
    /**
     * Fail-closed Sticky FG eligibility check for `appId` under `req` (enforcing
     * both static app/tier exclusions and active user policy + request consent).
     */
    isStickyFgPromotable(appId, req, run, extraBgOnlyIds) {
        const sticky = this.opts.fgStageSticky;
        if (!sticky ||
            !this.stickyFgHeldFor(run) ||
            req.readOnly ||
            run?.fgStageExitRequested) {
            return false;
        }
        const trimmed = appId.trim();
        if (!trimmed) {
            return false;
        }
        const sets = this.currentAdmissionSets(req);
        const consented = new Set(req.allowedBundleIds.map((b) => b.trim().toLowerCase()).filter(Boolean));
        const locked = req.lockedBundleIds.length > 0
            ? new Set(req.lockedBundleIds
                .map((b) => b.trim().toLowerCase())
                .filter(Boolean))
            : undefined;
        return (0, computerOps_1.isStickyFgEligibleApp)(trimmed, {
            blocked: sets.blocked,
            admitted: sets.admitted,
            foregroundAdmitted: sets.foregroundAdmitted,
            consented,
            ...(locked ? { locked } : {}),
        }, sticky.selfBundleIds, extraBgOnlyIds);
    }
    /**
     * Retains or swaps the active/held right 70% Stage slot to `appId` (keeping
     * prior staged apps in the restore ledger and preserving `#A1` pre-stage
     * cursor/focus state), focuses `appId`, and refreshes the Live View target.
     */
    async swapAndFocusStickyStageApp(opts) {
        const { req, run } = opts;
        const sticky = this.opts.fgStageSticky;
        const appId = opts.appId.trim();
        if (!sticky || !appId) {
            return { promoted: false, resolvedAppId: appId };
        }
        if (this.pendingFgRestores.size > 0) {
            await this.awaitPendingFgRestores();
        }
        const preFence = this.stickyFgFenceFor(run);
        if (preFence) {
            return { promoted: false, resolvedAppId: appId, fence: preFence };
        }
        const held = this.stickyFgHeldFor(run);
        if (!held || !this.isStickyFgPromotable(appId, req, run)) {
            return { promoted: false, resolvedAppId: appId };
        }
        const prevPointerHolder = this.pointerHolder;
        let acquiredPointer = false;
        if (this.multi) {
            if (this.isStickyPointerHolderBusy(prevPointerHolder, run)) {
                return { promoted: false, resolvedAppId: appId };
            }
            if (prevPointerHolder !== run) {
                this.pointerHolder = run;
                acquiredPointer = true;
            }
        }
        const prevBundleId = held.bundleId;
        const prevStickyOverride = held.stickyOverride === true;
        const wasActiveTiled = held.activeTiled !== false;
        let stageSwapped = false;
        let stageActivated = false;
        let currentStagedBundle = appId;
        let tentativeFgApplied = false;
        let prevHadFgActor = false;
        let prevRowMode;
        let prevRowActivityMs;
        let enteredActiveFgHere = false;
        const applyTentativeActiveFg = () => {
            if (tentativeFgApplied || this.runInactiveOnStream(run)) {
                return;
            }
            tentativeFgApplied = true;
            prevHadFgActor = this.foregroundActors.has(run.actor.id);
            this.foregroundActors.add(run.actor.id);
            const row = this.agents.get(run.actor.id);
            prevRowMode = row?.mode;
            prevRowActivityMs = row?.lastActivityMs;
            if (row) {
                row.mode = 'foreground';
                row.lastActivityMs = this.now();
            }
            if (opts.activeFg && !opts.activeFg.actorId) {
                opts.activeFg.actorId = run.actor.id;
                enteredActiveFgHere = true;
                this.syncArm();
                this.enterActiveForeground(run.actor.id);
            }
            else {
                this.syncArm();
                this.pushState();
            }
        };
        const rollbackTentativeActiveFg = () => {
            if (!tentativeFgApplied) {
                return;
            }
            tentativeFgApplied = false;
            const hasCommittedFg = this.fgSessions.has(run.actor.id);
            if (!prevHadFgActor && !hasCommittedFg) {
                this.foregroundActors.delete(run.actor.id);
            }
            const row = this.agents.get(run.actor.id);
            if (row && !hasCommittedFg) {
                if (prevRowMode) {
                    row.mode = prevRowMode;
                }
                if (prevRowActivityMs !== undefined) {
                    row.lastActivityMs = prevRowActivityMs;
                }
            }
            if (enteredActiveFgHere) {
                enteredActiveFgHere = false;
                if (opts.activeFg?.actorId === run.actor.id) {
                    opts.activeFg.actorId = '';
                }
                this.syncArm();
                this.leaveActiveForeground(run.actor.id);
            }
            else {
                this.syncArm();
                this.pushState();
            }
        };
        const rollbackPointer = () => {
            if (acquiredPointer && this.multi && this.pointerHolder === run) {
                acquiredPointer = false;
                this.pointerHolder = this.isStickyPointerHolderBusy(prevPointerHolder, run)
                    ? prevPointerHolder
                    : undefined;
            }
        };
        const rollbackAll = (skipStageRollback = false) => {
            rollbackPointer();
            rollbackTentativeActiveFg();
            if ((stageSwapped || stageActivated) && !skipStageRollback) {
                sticky.rollbackBundle?.({
                    rootConversationId: held.rootConversationId,
                    failedBundleId: currentStagedBundle,
                    previousBundleId: prevBundleId,
                    previousStickyOverride: prevStickyOverride,
                });
            }
        };
        const targetWid = typeof opts.windowId === 'number' &&
            Number.isInteger(opts.windowId) &&
            opts.windowId > 0
            ? opts.windowId
            : 0;
        let effectiveWid = targetWid;
        let swap;
        try {
            swap = await sticky.swapBundle({
                rootConversationId: held.rootConversationId,
                bundleId: appId,
                actorId: run.actor.id,
                ...(targetWid > 0 ? { windowId: targetWid } : {}),
                signal: run.ctx.signal,
            });
        }
        catch {
            rollbackPointer();
            const f = this.stickyFgFenceFor(run);
            return {
                promoted: false,
                resolvedAppId: appId,
                ...(f ? { fence: f } : {}),
            };
        }
        stageSwapped = swap.swapped === true;
        stageActivated = !swap.aborted && (!wasActiveTiled || swap.tiled);
        const postFence = this.stickyFgFenceFor(run);
        if (postFence) {
            rollbackAll();
            return { promoted: false, resolvedAppId: appId, fence: postFence };
        }
        if (swap.aborted || !swap.tiled) {
            rollbackAll();
            return { promoted: false, resolvedAppId: appId };
        }
        // Tentatively mark active foreground and arm Esc/user-takeover across
        // `await focusApp` so dynamic `fg_stage_flex`, `fg_stage_colocate`, and
        // takeover detection stay live while resuming from `BG_HELD`; session and
        // admission mutations remain deferred until post-focus validation passes.
        applyTentativeActiveFg();
        const curFg = this.fgSessions.get(run.actor.id);
        const stashedAtStart = this.heldStagePendingRestore;
        const reusableStashedSession = stashedAtStart &&
            stashedAtStart.actor.id === run.actor.id &&
            Boolean(run.rootConversationId) &&
            stashedAtStart.rootConversationId === run.rootConversationId &&
            !this.isUserFencedActor(stashedAtStart.actor.id)
            ? stashedAtStart.session
            : undefined;
        const fgSession = this.fgRestoreOn
            ? (curFg?.session ??
                run.fgSession ??
                reusableStashedSession ??
                run.requestId)
            : undefined;
        const openedFreshFgSession = Boolean(fgSession &&
            curFg === undefined &&
            run.fgSession !== fgSession &&
            reusableStashedSession !== fgSession &&
            this.heldStagePendingRestore?.session !== fgSession);
        const hasSameRootPriorFgSession = () => {
            const root = run.rootConversationId;
            if (!root) {
                return false;
            }
            const pending = this.heldStagePendingRestore;
            if (pending &&
                pending.rootConversationId === root &&
                !this.isUserFencedActor(pending.actor.id)) {
                return true;
            }
            for (const [id, entry] of this.fgSessions.entries()) {
                if (id !== run.actor.id &&
                    entry.rootConversationId === root &&
                    !this.isUserFencedActor(id)) {
                    return true;
                }
            }
            return false;
        };
        const isTransientFocusWindowMiss = (err) => err.code === 'WINDOW_NOT_FOUND' ||
            err.code === 'WINDOW_OFF_DISPLAY' ||
            err.code === 'SCREEN_CHANGED' ||
            err.reason === 'NO_WINDOW' ||
            err.reason === 'WINDOW_NOT_FOUND' ||
            err.reason === 'WINDOW_MINIMIZED_OR_CLOSED' ||
            err.reason === 'WINDOW_OFF_DISPLAY' ||
            err.reason === 'SCREEN_CHANGED';
        let anyAttemptOpenedFgSession = false;
        const releaseFailedTransientFgSession = (err, focusSucceeded = false) => {
            if (!fgSession ||
                this.isUserFencedActor(run.actor.id) ||
                this.isPaused(run) ||
                this.isStopped(run) ||
                (err instanceof driver_1.ComputerDriverError && err.code === 'USER_TAKEOVER') ||
                (!focusSucceeded &&
                    !anyAttemptOpenedFgSession &&
                    err instanceof driver_1.ComputerDriverError &&
                    err.fgSessionOpened === false)) {
                return;
            }
            const sessionOpenedOnHelper = focusSucceeded ||
                anyAttemptOpenedFgSession ||
                (err instanceof driver_1.ComputerDriverError && err.fgSessionOpened === true);
            const rootStillHeld = Boolean(run.rootConversationId) &&
                this.isFgStageHeldForRoot(run.rootConversationId);
            if (!openedFreshFgSession) {
                // Reused an existing session token: only restore when a mid-await
                // `Exit split` / stage teardown already drained both `fgSessions` and
                // `heldStagePendingRestore` and `focusApp` re-opened the token.
                if (rootStillHeld ||
                    !sessionOpenedOnHelper ||
                    this.fgSessions.get(run.actor.id)?.session === fgSession ||
                    this.heldStagePendingRestore?.session === fgSession) {
                    return;
                }
            }
            else if (rootStillHeld) {
                // When another same-root session is already stashed or held by a
                // sibling actor (or `keep_stage` is unsupported), never emit a
                // mid-script `fg_restore` that would prematurely restore focus/cursor,
                // demote helper stage, and leave the handed-off token stale; instead,
                // refresh the stash if the helper actually handed ownership to
                // `fgSession`.
                if (hasSameRootPriorFgSession() || !this.fgRestoreKeepStageOn) {
                    if (sessionOpenedOnHelper) {
                        this.stashHeldStagePendingRestore({
                            session: fgSession,
                            actor: run.actor,
                            ...(run.rootConversationId
                                ? { rootConversationId: run.rootConversationId }
                                : {}),
                            ...(run.actorAborted ? { teardown: true } : {}),
                            seq: this.nextFgSessionSeq(),
                        });
                    }
                    return;
                }
            }
            void this.trackFgRestore(this.driver
                .fgRestore(fgSession, {
                actor: run.actor,
                ...(rootStillHeld ? { keepStage: true } : {}),
                ...(run.actorAborted ? { teardown: true } : {}),
            })
                .then(() => { }, () => { }));
        };
        let resolvedAppId = appId;
        try {
            const focused = await this.driver.focusApp(appId, {
                signal: run.ctx.signal,
                actor: run.actor,
                ...(fgSession ? { fgSession } : {}),
                ...(targetWid > 0 ? { windowId: targetWid, noLaunch: true } : {}),
            });
            if (focused.appId?.trim()) {
                resolvedAppId = focused.appId.trim();
            }
        }
        catch (err) {
            if (err instanceof driver_1.ComputerDriverError && err.fgSessionOpened === true) {
                anyAttemptOpenedFgSession = true;
            }
            const f = this.stickyFgFenceFor(run);
            if (f) {
                rollbackAll();
                releaseFailedTransientFgSession(err);
                return { promoted: false, resolvedAppId, fence: f };
            }
            if (err instanceof driver_1.ComputerDriverError && err.code === 'USER_TAKEOVER') {
                sticky.noteUserTakeover?.(held.rootConversationId);
                rollbackAll();
                return {
                    promoted: false,
                    resolvedAppId,
                    fence: { code: err.code, message: err.message },
                };
            }
            if (err instanceof driver_1.ComputerDriverError &&
                targetWid > 0 &&
                isTransientFocusWindowMiss(err)) {
                const retryHeld = this.stickyFgHeldFor(run);
                if (!retryHeld ||
                    retryHeld.activeTiled === false ||
                    !this.isStickyFgPromotable(appId, req, run) ||
                    (this.multi &&
                        this.isStickyPointerHolderBusy(this.pointerHolder, run))) {
                    rollbackAll();
                    releaseFailedTransientFgSession(err);
                    return { promoted: false, resolvedAppId };
                }
                effectiveWid = 0;
                try {
                    const retry = await this.driver.focusApp(appId, {
                        signal: run.ctx.signal,
                        actor: run.actor,
                        ...(fgSession ? { fgSession } : {}),
                        noLaunch: true,
                    });
                    if (retry.appId?.trim()) {
                        resolvedAppId = retry.appId.trim();
                    }
                }
                catch (retryErr) {
                    const rf = this.stickyFgFenceFor(run);
                    if (rf) {
                        rollbackAll();
                        releaseFailedTransientFgSession(retryErr);
                        return { promoted: false, resolvedAppId, fence: rf };
                    }
                    if (retryErr instanceof driver_1.ComputerDriverError &&
                        retryErr.code === 'USER_TAKEOVER') {
                        sticky.noteUserTakeover?.(held.rootConversationId);
                        rollbackAll();
                        return {
                            promoted: false,
                            resolvedAppId,
                            fence: { code: retryErr.code, message: retryErr.message },
                        };
                    }
                    rollbackAll();
                    releaseFailedTransientFgSession(retryErr);
                    return { promoted: false, resolvedAppId };
                }
            }
            else {
                rollbackAll();
                releaseFailedTransientFgSession(err);
                return { promoted: false, resolvedAppId };
            }
        }
        // Re-verify fences, live held Stage state (mid-await Exit split / screen
        // lock / target skip), pointer ownership, and resolved bundle eligibility
        // before committing session state or extending scriptAllowed.
        const afterFence = this.stickyFgFenceFor(run);
        if (afterFence) {
            rollbackAll();
            releaseFailedTransientFgSession(undefined, true);
            return { promoted: false, resolvedAppId, fence: afterFence };
        }
        const afterHeld = this.stickyFgHeldFor(run);
        if (!afterHeld ||
            afterHeld.activeTiled === false ||
            !this.isStickyFgPromotable(resolvedAppId, req, run) ||
            (this.multi && this.isStickyPointerHolderBusy(this.pointerHolder, run))) {
            rollbackAll();
            releaseFailedTransientFgSession(undefined, true);
            return { promoted: false, resolvedAppId };
        }
        if (this.multi && this.pointerHolder !== run) {
            this.pointerHolder = run;
            acquiredPointer = true;
        }
        const resolvedLower = resolvedAppId.toLowerCase();
        if (resolvedLower !== appId.toLowerCase()) {
            let resync;
            try {
                resync = await sticky.swapBundle({
                    rootConversationId: held.rootConversationId,
                    bundleId: resolvedAppId,
                    actorId: run.actor.id,
                    ...(effectiveWid > 0 ? { windowId: effectiveWid } : {}),
                    signal: run.ctx.signal,
                });
            }
            catch {
                rollbackAll();
                releaseFailedTransientFgSession(undefined, true);
                const rf = this.stickyFgFenceFor(run);
                return {
                    promoted: false,
                    resolvedAppId,
                    ...(rf ? { fence: rf } : {}),
                };
            }
            if (!resync.aborted) {
                currentStagedBundle = resolvedAppId;
            }
            stageSwapped = stageSwapped || resync.swapped === true;
            const resyncFence = this.stickyFgFenceFor(run);
            if (resyncFence) {
                rollbackAll();
                releaseFailedTransientFgSession(undefined, true);
                return { promoted: false, resolvedAppId, fence: resyncFence };
            }
            const resyncHeld = this.stickyFgHeldFor(run);
            if (resync.aborted ||
                !resync.tiled ||
                !resyncHeld ||
                resyncHeld.activeTiled === false ||
                !this.isStickyFgPromotable(resolvedAppId, req, run) ||
                (this.multi && this.isStickyPointerHolderBusy(this.pointerHolder, run))) {
                rollbackAll();
                releaseFailedTransientFgSession(undefined, true);
                return { promoted: false, resolvedAppId };
            }
        }
        const latestFg = this.fgSessions.get(run.actor.id);
        if (latestFg?.bundleId &&
            !latestFg.parked &&
            latestFg.bundleId !== resolvedLower) {
            // Preserve split-held restore ownership across same-stage app swaps
            // without issuing mid-workflow `fg_restore`.
            this.stashHeldStagePendingRestore(latestFg);
            this.fgSessions.delete(run.actor.id);
        }
        if (fgSession) {
            run.fgUsed = true;
            run.fgSession = fgSession;
            const prev = this.fgSessions.get(run.actor.id);
            const seq = prev?.session === fgSession &&
                prev.seq !== undefined &&
                prev.seq === this.fgSessionSeq
                ? prev.seq
                : this.nextFgSessionSeq();
            this.fgSessions.set(run.actor.id, {
                session: fgSession,
                actor: run.actor,
                ...(run.rootConversationId
                    ? { rootConversationId: run.rootConversationId }
                    : {}),
                bundleId: resolvedLower,
                parked: false,
                seq,
            });
            this.supersedeHeldStagePendingRestore(run.rootConversationId, seq);
        }
        if (!this.runInactiveOnStream(run)) {
            let mappedName = this.appNames.get(resolvedAppId) ?? this.appNames.get(resolvedLower);
            if (mappedName === undefined) {
                for (const [k, v] of this.appNames.entries()) {
                    if (k.toLowerCase() === resolvedLower) {
                        mappedName = v;
                        break;
                    }
                }
            }
            const nextAppName = (0, computerOps_1.truncateUtf8)(mappedName || resolvedAppId, MAX_APP_NAME_BYTES);
            this.appName = nextAppName;
            this.foregroundActors.add(run.actor.id);
            const row = this.agents.get(run.actor.id);
            if (row) {
                row.mode = 'foreground';
                row.appName = nextAppName;
                row.lastActivityMs = this.now();
            }
            if (opts.activeFg && !opts.activeFg.actorId) {
                opts.activeFg.actorId = run.actor.id;
                this.syncArm();
                this.enterActiveForeground(run.actor.id);
            }
            else {
                this.syncArm();
                this.pushState();
            }
        }
        this.opts.occludedFreezePolicy?.clearBundle(resolvedAppId);
        const sets = this.currentAdmissionSets(req);
        if ((0, driver_1.supportsBackground)(this.driver)) {
            this.driver.notePreviewTarget?.(resolvedAppId, {
                policy: this.capturePolicy(new Set([resolvedAppId]), req, sets),
                actor: run.actor,
                ...(effectiveWid > 0 ? { windowId: effectiveWid } : {}),
            });
        }
        return {
            promoted: true,
            swapped: stageSwapped || !wasActiveTiled,
            resolvedAppId,
        };
    }
    /**
     * Takeover or the user's Stop. The LS ends the lease and refuses the rest
     * of the turn on both (a Stop also withdraws consent), so no pause is kept
     * here: fence locally to cut the in-flight and queued work (each fenced run
     * still answers `status`), report it once (unscoped), let the fenced runs
     * answer, then lift the fence and report USER_RESUME ({@link runStopCycle}).
     * A Stop that lands while a takeover is being handled is still reported.
     */
    async userStop(status, detail, observedAtMs = this.now()) {
        this.dropAllFgSessions();
        if (status === actuator_pb_1.ActuatorStatus.USER_TAKEOVER) {
            this.opts.fgStageSticky?.noteUserTakeover?.();
        }
        this.forceFullSnapshots('takeover or stop');
        if (this.paused &&
            (status === actuator_pb_1.ActuatorStatus.USER_TAKEOVER ||
                this.pauseCause === actuator_pb_1.ActuatorStatus.USER_STOP)) {
            return; // being handled already (a Stop during a takeover is not)
        }
        // P0-1B: a Stop or a takeover drops every parked op and carry-over lease.
        this.revokeAllCarryOver();
        this.parked.discardAll(status === actuator_pb_1.ActuatorStatus.USER_STOP ? 'Stop all' : 'user takeover');
        const c = (this.stopCycle ?? (this.stopCycle = { released: [], resumed: false }));
        c.resumed = false; // this pause needs its own resume
        // The SDK stamps observed_at itself; keep the surface's time in the detail.
        this.reportQueue.push({ r: { status, detail: `${detail} @${observedAtMs}` } });
        this.fence(status, detail);
        await this.driveStop();
    }
    /** The host's Resume: nothing is kept paused, so it only drives a Stop. */
    async userResume() {
        if (this.stopCycle) {
            await this.driveStop();
        }
    }
    /**
     * Fences the surface for a Stop / takeover. Every agent's row goes (the
     * lease ends with it; a new request adds it again), also those the user
     * took over from their tile: their per-agent pause ends with the turn,
     * not as a per-agent stop, so they run again next turn. Their per-agent
     * fence and scoped pause are lifted after the actuator's.
     */
    fence(status, detail) {
        this.clearHeldInactive();
        this.setPaused(true, status, status === actuator_pb_1.ActuatorStatus.USER_STOP ? 'user_stop' : 'user_takeover');
        this.agentActive = false;
        this.ownersActive.clear();
        // Fence the surface first: it also stops a primitive that is running.
        this.driver.abort();
        this.log(`[ComputerActuator] paused: ${actuator_pb_1.ActuatorStatus[status]} (${detail})`);
        this.driver.setTakeoverArmed(false);
        for (const [id, held] of this.pausedActors) {
            const handBack = this.handBacks.get(id);
            if (handBack) {
                handBack.state = 'cancelled';
            }
            this.stopCycle?.released.push({
                id,
                scope: held || this.cascadeOf.get(id) || '',
            });
        }
        this.pausedActors.clear();
        this.leaseEndedWhilePaused.clear();
        this.forgetAgentRows();
        this.pushState();
    }
    /**
     * Runs {@link runStopCycle}, one at a time. Resolves once the cycle is
     * done or waits for a stream. A cycle that starts while the loop is
     * exiting is picked up by the same loop, never left undriven.
     */
    driveStop() {
        const done = new Promise((r) => this.stopWaiters.push(r));
        if (!this.stopDriving) {
            void this.stopLoop();
        }
        return done;
    }
    async stopLoop() {
        this.stopDriving = true;
        try {
            do {
                await this.runStopCycle();
            } while (this.stopCycle && this.connected);
        }
        finally {
            this.stopDriving = false;
            if (!this.connected) {
                // Reports queued after the cycle went offline (e.g. a Stop while it
                // waited) go to the SDK too, so the next Subscribe carries them.
                this.handOffline();
            }
            for (const w of this.stopWaiters.splice(0)) {
                w();
            }
        }
    }
    /**
     * The one Stop state machine; returns when done or without a stream (it
     * stays fenced; {@link onSubscribed} drives it again). Each pass drains the
     * report queue, lets the fenced runs answer (so a late Fulfill can't
     * re-latch the LS fence after the resume), and only with the queue drained
     * on a live stream and no new pause does it lift the fences (the handler
     * stays paused while clearAbort runs, so batches that arrive meanwhile are
     * fenced) and queue USER_RESUME, the released agents' scoped resumes and
     * the per-agent pauses still held. The cycle ends once those are
     * acknowledged. A Stop or takeover that lands at any point is queued after
     * them and handled in a further pass.
     */
    async runStopCycle() {
        for (;;) {
            const c = this.stopCycle;
            if (!c) {
                return;
            }
            if (!(await this.drainReports()) || !this.connected) {
                return; // stays fenced; onSubscribed drives the cycle again
            }
            if (c.resumed && !this.paused) {
                this.stopCycle = undefined;
                return;
            }
            await this.settleFenced();
            if (this.reportQueue.length > 0) {
                continue; // a new pause landed meanwhile
            }
            if (this.paused) {
                const seq = this.pauseSeq;
                const released = [];
                await this.driver.clearAbort();
                for (const r of this.multi ? c.released : []) {
                    if (!this.pausedActors.has(r.id)) {
                        // (Not one taken over again since: its own fence stays.)
                        released.push(r.id);
                        await this.driver.clearAbort({ actorId: r.id });
                    }
                }
                if (this.pauseSeq !== seq ||
                    this.reportQueue.length > 0 ||
                    !this.connected) {
                    // A newer pause, or no stream: these clears may have reached the
                    // surface after an abort; fence it again.
                    this.driver.abort();
                    for (const id of released) {
                        this.driver.abort({ actorId: id });
                    }
                    if (!this.connected) {
                        return; // stays fenced; onSubscribed drives the cycle again
                    }
                    continue;
                }
                this.setPaused(false);
                this.syncArm(); // the lease may still be active: detect takeovers
                this.pushState();
                this.log('[ComputerActuator] fence lifted');
            }
            this.queueResume('stop handled; the LS ends the turn', c.released);
            c.released = [];
            c.resumed = true;
        }
    }
    /**
     * Queues USER_RESUME (the LS keeps a reported pause until it), then the
     * scoped resume of each released agent not paused again since, then the
     * per-agent pauses still held: the unscoped resume drops every pause from
     * the SDK's replay set, so they are reported again, separate from the
     * actuator's.
     */
    queueResume(detail, released) {
        this.reportQueue.push({ r: { status: actuator_pb_1.ActuatorStatus.USER_RESUME, detail } });
        for (const r of released) {
            if (r.scope && !this.pausedActors.has(r.id)) {
                this.reportQueue.push({
                    r: { status: actuator_pb_1.ActuatorStatus.USER_RESUME, detail: 'turn ended' },
                    scope: r.scope,
                    actorId: r.id,
                });
            }
        }
        for (const [id, scope] of this.pausedActors) {
            if (scope) {
                this.reportQueue.push({
                    r: {
                        status: actuator_pb_1.ActuatorStatus.USER_TAKEOVER,
                        detail: this.takeoverDetail(id),
                    },
                    scope,
                    actorId: id,
                });
            }
        }
    }
    /**
     * Sends the queued reports in order, each awaited; one is dropped once
     * acknowledged (sent and answered on one live stream), else sent again.
     * Without a stream it hands the rest to the SDK's replay set and returns
     * false.
     */
    async drainReports() {
        for (;;) {
            const item = this.reportQueue[0];
            if (!item) {
                return true;
            }
            if (!this.connected) {
                this.handOffline();
                return false;
            }
            if (!this.stillDue(item)) {
                this.reportQueue.shift();
                continue;
            }
            const gen = this.streamGen;
            await this.sendQueued(item);
            if (this.connected &&
                this.streamGen === gen &&
                this.reportQueue[0] === item) {
                this.reportQueue.shift();
            }
        }
    }
    /**
     * Hands the queued reports not handed yet to the SDK's replay set (the
     * next Subscribe's initial pauses); they are still sent live after it.
     */
    handOffline() {
        for (const q of this.reportQueue) {
            if (!q.handed && this.stillDue(q)) {
                q.handed = true;
                void this.sendQueued(q);
            }
        }
    }
    /**
     * Whether a queued scoped report still matches its agent: a re-reported
     * pause only while the agent is still taken over (a hand back since sent
     * its own resume), a released agent's resume only while it was not taken
     * over again (its new pause was reported).
     */
    stillDue(q) {
        if (!q.actorId) {
            return true;
        }
        const paused = this.pausedActors.has(q.actorId);
        return q.r.status === actuator_pb_1.ActuatorStatus.USER_TAKEOVER ? paused : !paused;
    }
    sendQueued(q) {
        return q.scope ? this.reportScoped(q.r, q.scope) : this.report(q.r);
    }
    /** Waits (bounded) for the runs a pause fenced to answer. */
    async settleFenced() {
        const fenced = [...this.runs.values(), ...this.readOnlyRuns]
            .filter((r) => r.fenced && r.settled)
            .map((r) => r.settled);
        if (fenced.length === 0) {
            return;
        }
        let timer;
        await Promise.race([
            Promise.all(fenced),
            new Promise((r) => {
                timer = setTimeout(r, FENCED_SETTLE_MS);
            }),
        ]);
        clearTimeout(timer);
    }
    /** F11: the owner has a request here (not abandoned) or a parked op. */
    ownerBusy(owner) {
        for (const r of this.runs.values()) {
            if (r.actor.id === owner && !r.abandoned) {
                return true;
            }
        }
        return this.parked.actors().includes(owner);
    }
    /** F11: applies an owner's held lease end once it is no longer busy. */
    releaseHeldInactive(owner) {
        if (!this.enabled || !this.reg) {
            return;
        }
        const held = this.heldInactive.get(owner);
        if (held && !this.ownerBusy(owner)) {
            this.deleteHeldInactive(owner);
            this.log(`[ComputerActuator] applying the held lease end of ${owner}`);
            this.onNotice({ leaseStatus: held });
        }
    }
    setHeldInactive(actorId, ls, rootConversationId) {
        this.heldInactive.set(actorId, ls);
        const root = rootConversationId || this.heldInactiveRoots.get(actorId);
        if (root) {
            this.heldInactiveRoots.set(actorId, root);
        }
    }
    deleteHeldInactive(actorId) {
        this.heldInactive.delete(actorId);
        this.heldInactiveRoots.delete(actorId);
    }
    clearHeldInactive() {
        this.heldInactive.clear();
        this.heldInactiveRoots.clear();
    }
    findActorRoot(actorId) {
        const agentRoot = this.agents.get(actorId)?.rootConversationId;
        if (agentRoot) {
            return agentRoot;
        }
        for (const run of this.runs.values()) {
            if (run.actor.id === actorId && !this.isAbandoned(run)) {
                return run.rootConversationId;
            }
        }
        const fgRoot = this.fgSessions.get(actorId)?.rootConversationId;
        if (fgRoot) {
            return fgRoot;
        }
        return this.heldInactiveRoots.get(actorId);
    }
    /**
     * The user's per-agent Stop: that agent's running action stops (only its
     * own on a multi-agent surface) and its batches answer AGENT_STOPPED for
     * the rest of the lease ({@link resumeAgent} never lifts it); other agents
     * continue. The agent is also reported stopped (scoped USER_STOP to its
     * cascade id) whenever that is known, not only after a takeover: with no
     * request in flight (e.g. the LS waiting on a confirmation or consent card
     * after NEEDS_CONFIRMATION) no AGENT_STOPPED result would ever reach the
     * LS, so this report is what ends the call it holds for the agent.
     */
    stopAgent(actorId) {
        if (!actorId || this.stoppedActors.has(actorId)) {
            return;
        }
        const held = this.pausedActors.get(actorId);
        const stoppedRoot = this.findActorRoot(actorId)?.trim();
        const fgTeardown = this.takeFgSessionsForTeardown(actorId, true);
        this.clearHeldStagePendingRestore(actorId, stoppedRoot || undefined);
        this.dropFgSession(actorId);
        const handBack = this.handBacks.get(actorId);
        if (handBack) {
            // A Stop during a hand back ends it: no second fence lift.
            handBack.state = 'cancelled';
        }
        // An agent's id is its cascade id when it has one (a lease owner).
        const scope = held ||
            this.cascadeOf.get(actorId) ||
            (this.ownersActive.has(actorId) ? actorId : '');
        this.pausedActors.delete(actorId);
        this.takenOverActors.delete(actorId);
        this.fenceRuns(actorId, 'stopped');
        if (scope) {
            void this.reportScoped({
                status: actuator_pb_1.ActuatorStatus.USER_STOP,
                detail: held === undefined ? 'user Stop' : 'user Stop after takeover',
            }, scope);
        }
        this.stoppedActors.add(actorId);
        this.axBaselines.deleteActor(actorId);
        this.revokeActorCarryOver(actorId);
        this.parked.discard(actorId, 'agent stopped');
        for (const old of this.stoppedActors) {
            if (this.stoppedActors.size <= MAX_STOPPED_AGENTS) {
                break;
            }
            this.stoppedActors.delete(old);
            this.takenOverActors.delete(old);
        }
        this.foregroundActors.delete(actorId);
        this.activeForegroundRuns.delete(actorId);
        this.dropEndedRow(actorId);
        this.log(`[ComputerActuator] agent ${actorId} stopped by the user`);
        this.abortAgent(actorId);
        void this.runBoundedFgTeardown(fgTeardown);
        this.syncArm();
        this.pushState();
    }
    /**
     * The user took over one agent (lock pill, Esc, preview Take over, or
     * confirmation card): stops that subagent immediately as a
     * terminal USER_TAKEOVER (no pause/resume state). Aborts its running op on
     * the helper, drops parked ops, releases locks/preview, and reports scoped
     * USER_STOP to the LS so the LS terminates that subagent without waiting
     * for a hand-back while keeping other subagents and root consents intact.
     * A future new subagent (new cascade id) runs with no stale fence.
     */
    takeOverAgent(actorId) {
        if (!actorId || this.stoppedActors.has(actorId)) {
            return;
        }
        const takenRoot = this.findActorRoot(actorId)?.trim();
        this.opts.fgStageSticky?.noteUserTakeover?.(takenRoot || undefined);
        this.clearHeldStagePendingRestore(actorId, takenRoot || undefined);
        this.dropFgSession(actorId);
        const handBack = this.handBacks.get(actorId);
        if (handBack) {
            handBack.state = 'cancelled';
        }
        const held = this.pausedActors.get(actorId);
        const scope = held ||
            this.cascadeOf.get(actorId) ||
            (this.ownersActive.has(actorId) ? actorId : '');
        this.pausedActors.delete(actorId);
        this.leaseEndedWhilePaused.delete(actorId);
        this.fenceRuns(actorId, 'takeover');
        if (scope) {
            void this.reportScoped({
                status: actuator_pb_1.ActuatorStatus.USER_STOP,
                detail: this.takeoverDetail(actorId) || 'user takeover',
            }, scope);
        }
        this.stoppedActors.add(actorId);
        this.takenOverActors.add(actorId);
        this.axBaselines.deleteActor(actorId);
        this.revokeActorCarryOver(actorId);
        // Keep any confirmation card's 'take_over' choice so DECLINED answers USER_TAKEOVER.
        this.parked.discard(actorId, 'agent taken over', { keepDecision: true });
        for (const old of this.stoppedActors) {
            if (this.stoppedActors.size <= MAX_STOPPED_AGENTS) {
                break;
            }
            this.stoppedActors.delete(old);
            this.takenOverActors.delete(old);
        }
        this.foregroundActors.delete(actorId);
        this.activeForegroundRuns.delete(actorId);
        this.dropEndedRow(actorId);
        this.log(`[ComputerActuator] agent ${actorId} taken over (stopped) by the user`);
        this.abortAgent(actorId);
        this.syncArm();
        this.pushState();
    }
    /**
     * The user took over one agent's app (Take over in the Agents pane): that
     * agent's running action stops (only its own on a multi-agent surface),
     * its batches answer AGENT_PAUSED until {@link resumeAgent}, and the LS is
     * told (scoped USER_TAKEOVER: it releases that agent's locks and holds its
     * next call). Other agents continue. No-op for a stopped or already paused
     * agent. The report is scoped to the agent's cascade id; an agent that came
     * without one is paused locally only (never as the whole actuator).
     */
    pauseAgent(actorId) {
        if (!actorId || this.stoppedActors.has(actorId)) {
            return;
        }
        const takenRoot = this.findActorRoot(actorId)?.trim();
        this.opts.fgStageSticky?.noteUserTakeover?.(takenRoot || undefined);
        this.clearHeldStagePendingRestore(actorId, takenRoot || undefined);
        this.dropFgSession(actorId);
        this.forceFullSnapshots('agent paused');
        if (this.pausedActors.has(actorId)) {
            const handBack = this.handBacks.get(actorId);
            if (handBack) {
                // Taken over again while being handed back: the takeover wins.
                handBack.state = 'cancelled';
                this.fenceRuns(actorId, 'paused');
                this.abortAgent(actorId);
                this.pushState();
            }
            return;
        }
        // An agent's id is its cascade id when it has one (a lease owner).
        const scope = this.cascadeOf.get(actorId) ??
            (this.ownersActive.has(actorId) ? actorId : '');
        this.pausedActors.set(actorId, scope);
        // The card's own "Take over myself" lands here too (the host's tile
        // takeover): its recorded choice must survive for DECLINED (AGENT_PAUSED).
        this.revokeActorCarryOver(actorId);
        this.parked.discard(actorId, 'agent taken over', { keepDecision: true });
        this.fenceRuns(actorId, 'paused');
        // Past the cap the oldest taken-over agent is stopped (reported), never
        // silently un-paused.
        for (const old of [...this.pausedActors.keys()]) {
            if (this.pausedActors.size <= MAX_STOPPED_AGENTS) {
                break;
            }
            this.stopAgent(old);
        }
        this.foregroundActors.delete(actorId);
        this.activeForegroundRuns.delete(actorId);
        this.log(`[ComputerActuator] agent ${actorId} taken over by the user`);
        this.abortAgent(actorId);
        this.syncArm();
        this.pushState();
        if (scope) {
            void this.reportScoped({
                status: actuator_pb_1.ActuatorStatus.USER_TAKEOVER,
                detail: this.takeoverDetail(actorId),
            }, scope);
        }
    }
    /** The scoped USER_TAKEOVER detail of an agent: the app it worked in. */
    takeoverDetail(actorId) {
        const app = (this.agents.get(actorId)?.appName ?? '')
            .replace(/[\p{Cc}\p{Cf}]/gu, '')
            .trim();
        return (0, computerOps_1.truncateUtf8)(app, MAX_PAUSE_DETAIL_BYTES);
    }
    /**
     * An agent paused before its cascade id was known learned it: report the
     * takeover now, so the LS holds its call and a later hand back or Stop
     * reaches it.
     */
    backfillPauseScope(actorId, scope) {
        this.pausedActors.set(actorId, scope);
        void this.reportScoped({
            status: actuator_pb_1.ActuatorStatus.USER_TAKEOVER,
            detail: this.takeoverDetail(actorId),
        }, scope);
    }
    /**
     * Stops `actorId`'s running action: its own fence on a multi-agent
     * surface, else the surface's when that agent has a run running.
     */
    markPendingHeldStageTeardown(actorId) {
        const pending = this.heldStagePendingRestore;
        if (pending && (!actorId || !this.multi || pending.actor.id === actorId)) {
            pending.teardown = true;
        }
    }
    abortAgent(actorId) {
        const markActorAborted = () => {
            for (const r of this.runs.values()) {
                if (r.actor.id === actorId) {
                    r.actorAborted = true;
                }
            }
            this.markPendingHeldStageTeardown(actorId);
        };
        if (this.multi) {
            markActorAborted();
            this.driver.abort({ actorId });
        }
        else if (this.currents.has(actorId)) {
            markActorAborted();
            this.driver.abort();
        }
    }
    /** Drops the row of an agent whose lease ended while it was paused. */
    dropEndedRow(actorId) {
        if (this.leaseEndedWhilePaused.delete(actorId)) {
            this.agents.delete(actorId);
        }
    }
    /** Marks `actorId`'s runs (in flight or queued) with a sticky agent fence. */
    fenceRuns(actorId, fence) {
        for (const run of [...this.runs.values(), ...this.readOnlyRuns]) {
            if (run.actor.id === actorId &&
                run.agentFence !== 'stopped' &&
                (run.agentFence !== 'takeover' || fence === 'stopped')) {
                run.agentFence = fence;
            }
        }
    }
    /**
     * The user handed a taken-over agent back: lifts {@link pauseAgent} (and
     * tells the LS, scoped USER_RESUME). Never lifts a stop, and never the
     * whole-actuator pause (a takeover or the user's Stop): the agent stays
     * refused while either holds.
     */
    async resumeAgent(actorId) {
        const held = this.pausedActors.get(actorId);
        if (held === undefined || this.stoppedActors.has(actorId)) {
            return;
        }
        this.forceFullSnapshots('hand back');
        const running = this.handBacks.get(actorId);
        if (running) {
            // Handed back again while a hand back runs (after a takeover
            // cancelled it): that one lifts the fence once more and completes,
            // and this call settles with it.
            running.state = 'restart';
            return running.promise;
        }
        const entry = { promise: Promise.resolve(), state: 'clearing' };
        this.handBacks.set(actorId, entry);
        entry.promise = this.handBack(actorId, held, entry);
        return entry.promise;
    }
    /** Runs {@link resumeAgent}'s hand back of `actorId`, tracked by `entry`. */
    async handBack(actorId, held, entry) {
        let cancelled = false;
        try {
            // The agent stays paused until the surface lifted its fence: a run
            // still unwinding from the takeover answers AGENT_PAUSED.
            do {
                entry.state = 'clearing';
                if (this.multi) {
                    await this.driver.clearAbort({ actorId });
                }
                else if (!this.paused) {
                    await this.driver.clearAbort();
                }
            } while (handBackRestarted(entry));
        }
        finally {
            cancelled = entry.state === 'cancelled';
            this.handBacks.delete(actorId);
        }
        if (!this.multi && this.paused) {
            // A Stop / takeover landed during the hand back's global clearAbort,
            // which may have reached the surface after its abort: fence it again.
            this.driver.abort();
        }
        const scope = this.pausedActors.get(actorId) || held || this.cascadeOf.get(actorId);
        // A Stop that landed during the await wins (and reported USER_STOP for
        // the taken-over agent): no RESUME for a stopped agent, and the fence
        // the clearAbort may have lifted is set again.
        if (this.stoppedActors.has(actorId)) {
            this.abortAgent(actorId);
            return;
        }
        if (!this.pausedActors.has(actorId)) {
            return;
        }
        if (cancelled) {
            // Taken over again meanwhile: it stays paused, and the fence the
            // clearAbort may have lifted is set again.
            this.abortAgent(actorId);
            return;
        }
        this.pausedActors.delete(actorId);
        this.dropEndedRow(actorId);
        this.log(`[ComputerActuator] agent ${actorId} handed back by the user`);
        this.pushState();
        if (scope) {
            await this.reportScoped({ status: actuator_pb_1.ActuatorStatus.USER_RESUME, detail: 'user hand back' }, scope);
        }
    }
    /** Reports a health change the host knows of (wire-free). */
    async reportHealth(health) {
        const epoch = this.healthEpoch;
        await this.report((0, computerOps_1.toStatusReport)(health));
        if (epoch === this.healthEpoch) {
            this.lastHealth = (0, computerOps_1.healthKey)(health);
        }
    }
    /**
     * Re-advertises the Hello when geometry, permissions or the confinement
     * level changed, and reports a health change. Call on a timer or a host
     * event.
     */
    async refreshHello() {
        if (!this.connected || !this.reg) {
            return;
        }
        try {
            const epoch = this.healthEpoch;
            const advertEpoch = this.advertEpoch;
            const info = await this.driver.describe();
            // Disposed, disabled or disconnected while describe() ran.
            const reg = this.reg;
            if (!this.connected || !reg) {
                return;
            }
            if (advertEpoch !== this.advertEpoch) {
                // The executor restarted (or the stream resubscribed) meanwhile:
                // this description may be the old executor's. The restart's own
                // refresh (or the Hello) advertises the live one.
                return;
            }
            const level = this.level(info);
            const multi = this.driver.multiAgent();
            const key = this.advert(info, level, multi);
            if (key !== this.lastAdvert) {
                // Record it only once the LS has it, so a failed update (e.g. mid
                // reconnect) is retried by the next refresh.
                const hello = this.decorateHello((0, computerOps_1.buildHello)(info, level, multi), info);
                await reg.update({ hello });
                if (advertEpoch !== this.advertEpoch) {
                    // The executor restarted while the update was on its way: what it
                    // advertised may be stale, and must not overwrite the live
                    // `multi`. Re-advertise from a fresh read.
                    this.lastAdvert = '';
                    void this.refreshHello();
                    return;
                }
                this.multi = multi;
                this.lastAdvert = key;
                this.log(`[ComputerActuator] re-advertised ${key}`);
            }
            const health = this.currentHealth(info);
            // A probe that started before an executor exit must not overwrite the
            // EXECUTOR_CRASHED that exit reported.
            if ((0, computerOps_1.healthKey)(health) !== this.lastHealth && epoch === this.healthEpoch) {
                await this.reportHealth(health);
            }
        }
        catch (err) {
            this.log(`[ComputerActuator] refresh failed: ${String(err)}`);
        }
    }
    /** Whether `actorId` currently holds an active unparked foreground session. */
    hasForegroundSession(actorId) {
        if ((this.activeForegroundRuns.get(actorId) ?? 0) > 0) {
            return true;
        }
        const fg = this.fgSessions.get(actorId);
        if (fg !== undefined && !fg.parked) {
            return true;
        }
        return !this.fgRestoreOn && this.foregroundActors.has(actorId);
    }
    /** The state a host shows. */
    state() {
        const st = {
            // A paused surface shows no agent at work, even if a paused lease
            // notice still says agent_active.
            agentActive: this.active() && !this.paused,
            paused: this.paused,
            connected: this.connected,
            mode: this.foregroundMode ? 'foreground' : 'background',
            appName: this.appName,
            agents: [...this.agents.values()].map((a) => {
                const activeFgEntry = this.fgSessions.get(a.actor.id);
                const fgBundle = activeFgEntry && !activeFgEntry.parked
                    ? activeFgEntry.bundleId?.trim()
                    : undefined;
                const row = {
                    ...a,
                    actor: { ...a.actor },
                    stopped: this.stoppedActors.has(a.actor.id),
                    paused: this.pausedActors.has(a.actor.id),
                    foreground: (this.activeForegroundRuns.get(a.actor.id) ?? 0) > 0,
                    foregroundSession: this.hasForegroundSession(a.actor.id),
                    ...(fgBundle ? { foregroundBundleId: fgBundle } : {}),
                };
                const locked = this.lockedAppsOf(a.actor.id);
                if (locked.length > 0) {
                    row.lockedApps = locked;
                }
                return row;
            }),
        };
        if (this.paused) {
            st.pauseCause = this.pauseOrigin;
        }
        return st;
    }
    /** The locked_bundle_ids of an agent's live (not abandoned) runs. */
    lockedAppsOf(actorId) {
        const out = new Set();
        for (const r of this.runs.values()) {
            if (r.actor.id === actorId && !r.abandoned) {
                for (const b of r.lockedApps) {
                    if (b) {
                        out.add(b);
                    }
                }
            }
        }
        return [...out].slice(0, MAX_LOCKED_APPS);
    }
    // ---- surface events ----
    hasUnwindingFgStageExit() {
        for (const r of this.currents.values()) {
            if (r.fgStageExitRequested &&
                !this.isAbandoned(r) &&
                !this.isStopped(r)) {
                return true;
            }
        }
        return false;
    }
    onUserInput(ev) {
        // Keep `syncArm()` reading `this.foregroundMode` so L3 disarms right away
        // on `Exit split`, while still honoring a concurrent real L3 takeover
        // (never calling unscoped `clearAbort()`) while an exited or active
        // foreground run is still unwinding.
        if (this.active() &&
            !this.paused &&
            (this.foregroundMode ||
                this.activeForegroundRuns.size > 0 ||
                this.hasUnwindingFgStageExit())) {
            void this.userStop(actuator_pb_1.ActuatorStatus.USER_TAKEOVER, `real input: ${ev.reason}`, ev.observedAtMs);
        }
        else if (!this.paused) {
            // The surface fences itself when it reports user input. This one raced
            // with the lease ending or a switch to background mode, so there is
            // nothing to stop: lift the fence.
            void this.driver.clearAbort();
        }
    }
    onExecutorEvent(ev) {
        this.dropAllFgSessions();
        this.foregroundActors.clear();
        for (const row of this.agents.values()) {
            if (row.mode === 'foreground') {
                row.mode = 'background';
            }
        }
        for (const cur of this.currents.values()) {
            if (cur.fgUsed ||
                cur.fgSession ||
                cur.activeFg?.actorId ||
                (this.activeForegroundRuns.get(cur.actor.id) ?? 0) > 0) {
                cur.fgStageExitRequested = true;
            }
            cur.fgUsed = false;
            cur.fgSession = undefined;
        }
        // P0-1B: a parked op's fingerprint and refs lived in that executor.
        this.revokeAllCarryOver();
        this.parked.discardAll(`executor ${ev.state}`);
        // P0-3B: so did the refs of every AX baseline.
        this.forceFullSnapshots(`executor ${ev.state}`);
        if (ev.state === 'exited') {
            this.healthEpoch++;
            this.lastHealth = (0, computerOps_1.healthKey)({ healthy: false, reason: 'executor_crashed' });
            this.syncArm();
            this.pushState();
            void this.report((0, computerOps_1.toStatusReport)({
                healthy: false,
                reason: 'executor_crashed',
                detail: `computer executor exited (${ev.reason}); restarting`,
            }));
            return;
        }
        // A restarted executor comes back unfenced and disarmed; restore both,
        // then report its health (even while disconnected: the SDK keeps it as
        // the next initial status) and re-advertise if it changed.
        if (this.paused) {
            this.driver.abort();
        }
        // The restarted executor may run agents concurrently or not any more:
        // fence for the surface as it is now (a single-agent one would take a
        // per-agent abort as the whole surface's and stop every agent).
        this.multi = this.driver.multiAgent();
        this.advertEpoch++;
        if (this.multi) {
            // Each stopped or taken-over agent stays fenced on the new executor,
            // also under the whole-actuator pause (it outlives that pause).
            for (const actorId of [
                ...this.stoppedActors,
                ...this.pausedActors.keys(),
            ]) {
                this.driver.abort({ actorId });
            }
        }
        this.syncArm();
        this.pushState();
        void this.recovered().then(() => this.refreshHello());
    }
    async recovered() {
        const epoch = this.healthEpoch;
        try {
            const health = this.currentHealth(await this.driver.describe());
            if (epoch === this.healthEpoch) {
                await this.reportHealth(health);
            }
        }
        catch (err) {
            this.log(`[ComputerActuator] recovery probe failed: ${String(err)}`);
        }
    }
    // ---- internals ----
    /**
     * The level advertised and enforced: a surface without the background
     * capability serves foreground batches only, whatever it claims.
     */
    level(info) {
        const v = (0, computerOps_1.confinementVersion)(info, this.opts.maxConfinementVersion?.());
        return (0, driver_1.supportsBackground)(this.driver)
            ? v
            : Math.min(v, computerOps_1.FOREGROUND_CONFINEMENT_VERSION);
    }
    /** The health to report: the host's (e.g. not installed), else the surface's. */
    currentHealth(info) {
        return this.opts.initialHealth?.() ?? (0, computerOps_1.healthOf)(info);
    }
    setPaused(p, cause = actuator_pb_1.ActuatorStatus.USER_TAKEOVER, origin = 'user_takeover') {
        this.paused = p;
        if (p) {
            this.pauseSeq++;
            this.pauseCause = cause;
            this.pauseOrigin = origin;
            this.foregroundActors.clear();
            this.activeForegroundRuns.clear();
            for (const run of [...this.runs.values(), ...this.readOnlyRuns]) {
                if (!run.fenced) {
                    run.fenced = true;
                    run.fenceCause = cause;
                }
            }
        }
    }
    /**
     * The handler is paused, or a pause landed while `run` was in flight: a
     * fenced run stops with USER_TAKEOVER even if the user has resumed since.
     */
    isPaused(run) {
        return this.paused || Boolean(run?.fenced);
    }
    /** The agent holds the lease or a run is still live (not abandoned or fenced). */
    active() {
        if (this.agentActive) {
            return true;
        }
        for (const run of this.runs.values()) {
            if (!this.isAbandoned(run) && !run.fenced) {
                return true;
            }
        }
        return false;
    }
    /** The result of a batch the pause stopped: USER_STOP after a Stop. */
    pausedResult(run) {
        return (run?.fenceCause ?? this.pauseCause) === actuator_pb_1.ActuatorStatus.USER_STOP
            ? { code: 'USER_STOP', text: computerOps_1.ERR_TEXT.USER_STOP }
            : { code: 'USER_TAKEOVER', text: computerOps_1.ERR_TEXT.USER_TAKEOVER };
    }
    syncArm() {
        this.driver.setTakeoverArmed(this.enabled && this.active() && !this.paused && this.foregroundMode);
    }
    pushState() {
        // Every pause, stop, takeover and abandonment passes here: end the
        // agent's running script now rather than at the next fence poll.
        this.abortFencedScripts();
        this.opts.onState?.(this.state());
    }
    /**
     * advertKey plus supports_script (it can turn on after the selftest),
     * sensitive_action_confirmation and the persisted app policies.
     */
    advert(info, level, multi) {
        const confirm = this.confirmationAdvertised(info);
        const pol = confirm ? (0, appAdmission_1.policiesKey)(this.appPolicies()) : '';
        return `${(0, computerOps_1.advertKey)(info, level, multi)}|${this.scriptAvailable() ? 'script' : ''}|${confirm ? 'confirm' : ''}|${confirm && !!this.opts.appPolicy ? 'fgalways' : ''}|${pol}|${this.axDiffOn() ? 'axdiff' : ''}|${info.backgroundKeys === true ? 'bgkeys' : ''}|${this.backgroundTypeOn(info) ? 'bgtype' : ''}|${info.unsupportedReasons === true ? 'unsup' : ''}|${this.foregroundStepOn(info) ? 'fgstep' : ''}|${info.windowCoordinates === true ? 'wincoord' : ''}|${this.backgroundWindowPointerOn(info) ? 'bgwinptr' : ''}|${info.dragWaypoints === true ? 'dragvia' : ''}|${this.extendedWindowPointerOn(info) ? 'extwinptr' : ''}|${this.backgroundOpenFileOn(info) ? 'bgopenfile' : ''}|${this.appPrecheckOn(info) ? 'appprecheck' : ''}|${this.axMenuOn(info) ? 'axmenu' : ''}`;
    }
    /** The host's Hello fields on top of buildHello's. */
    decorateHello(hello, info) {
        hello.supportsScript = this.scriptAvailable();
        hello.splitScriptBudget = hello.supportsScript;
        hello.sensitiveActionConfirmation = this.confirmationAdvertised(info);
        // P0-1A: "Always" is never honored without P0-1B's confirmations.
        hello.persistedAppPolicies = hello.sensitiveActionConfirmation
            ? (0, appAdmission_1.helloPoliciesOf)(this.appPolicies())
            : [];
        hello.foregroundAlways =
            hello.sensitiveActionConfirmation && !!this.opts.appPolicy;
        hello.axDiff = this.axDiffOn();
        // Background keys (AX_KEY): the surface reports its key path usable
        // (the Hub's bg-input flag on, the helper's probe ok, not degraded), and
        // only with the background confinement level.
        hello.backgroundKeys =
            info.backgroundKeys === true &&
                hello.appConfinementVersion >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION;
        this.backgroundKeysAdvertised = hello.backgroundKeys;
        // Background Unicode typing (AX_TYPE): available with background
        // confinement when the surface reports its background type path usable.
        hello.backgroundType = this.backgroundTypeOn(info);
        this.backgroundTypeAdvertised = hello.backgroundType;
        // The ladder: refusals carry a structured `unsupported`; the consented
        // foreground step (CLICK_REF under a "foreground" confirmation) needs
        // the confirmation card, so only with sensitive_action_confirmation.
        hello.unsupportedReasons = info.unsupportedReasons === true;
        hello.foregroundStep =
            hello.sensitiveActionConfirmation && this.foregroundStepOn(info);
        this.foregroundStepAdvertised = hello.foregroundStep;
        // Window-scoped pointer coordinates (window_id on CLICK…SCROLL).
        hello.windowCoordinates = info.windowCoordinates === true;
        this.windowCoordinatesAdvertised = hello.windowCoordinates;
        // Background-first window-scoped pointer routing (CLICK…SCROLL with
        // window_id > 0 when req.foreground is false).
        hello.backgroundWindowPointer = this.backgroundWindowPointerOn(info);
        this.backgroundWindowPointerAdvertised = hello.backgroundWindowPointer;
        hello.dragWaypoints = info.dragWaypoints === true;
        this.dragWaypointsAdvertised = hello.dragWaypoints;
        hello.extendedWindowPointer = this.extendedWindowPointerOn(info);
        this.extendedWindowPointerAdvertised = hello.extendedWindowPointer;
        hello.backgroundOpenFile = this.backgroundOpenFileOn(info);
        this.backgroundOpenFileAdvertised = hello.backgroundOpenFile;
        hello.appPrecheck = this.appPrecheckOn(info);
        this.appPrecheckAdvertised = hello.appPrecheck;
        hello.axMenu = this.axMenuOn(info);
        this.axMenuAdvertised = hello.axMenu;
        this.fgRestoreOn = info.fgRestore === true;
        this.fgRestoreKeepStageOn =
            this.fgRestoreOn && info.fgRestoreKeepStage === true;
        return hello;
    }
    /**
     * The consented foreground step is offered: the surface supports it and
     * sensitive-action confirmation is advertised (no flag of its own).
     */
    foregroundStepOn(info) {
        return info.foregroundStep === true && this.confirmationAdvertised(info);
    }
    /**
     * Background window-scoped pointer routing is offered only when window
     * coordinates, background pointer, background confinement, and sensitive-
     * action confirmation are all active together.
     */
    backgroundWindowPointerOn(info) {
        return (info.backgroundWindowPointer === true &&
            info.windowCoordinates === true &&
            this.confirmationAdvertised(info) &&
            this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION);
    }
    extendedWindowPointerOn(info) {
        return (info.extendedWindowPointer === true && info.windowCoordinates === true);
    }
    backgroundOpenFileOn(info) {
        return (info.backgroundOpenFile === true &&
            this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION);
    }
    appPrecheckOn(info) {
        return (info.appPrecheck === true &&
            this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION &&
            (0, driver_1.supportsBackground)(this.driver) &&
            typeof this.driver.resolveApps === 'function');
    }
    axMenuOn(info) {
        return (info.axMenu === true && this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION);
    }
    noteWindowShot(actorId, s) {
        if (!s.app || !(s.windowId > 0)) {
            return;
        }
        const app = s.app.toLowerCase();
        const list = (this.windowShots.get(actorId) ?? []).filter((x) => !(x.app.toLowerCase() === app && x.windowId === s.windowId));
        list.unshift({ ...s });
        this.windowShots.set(actorId, list.slice(0, MAX_WINDOW_SHOTS));
    }
    /** The agent's latest capture of `app` (of window `windowId` if given). */
    windowShotOf(actorId, app, windowId) {
        const a = app.toLowerCase();
        return this.windowShots
            .get(actorId)
            ?.find((x) => x.app.toLowerCase() === a &&
            (windowId === undefined || x.windowId === windowId));
    }
    /** Looks up a recorded window frame by `app` + `windowId`, or by `windowId` alone. */
    windowShotById(actorId, app, windowId) {
        if (app) {
            const exact = this.windowShotOf(actorId, app, windowId);
            if (exact) {
                return exact;
            }
        }
        return this.windowShots.get(actorId)?.find((x) => x.windowId === windowId);
    }
    /**
     * Refreshes cached `WindowShotRecord` bounds after Stage Mode settles/restores
     * or a foreground window-scoped op returns fresh settled `windowBounds`.
     */
    refreshCachedWindowBounds(appId, windowId, bounds, onlyActorId) {
        if (!(windowId > 0) ||
            !Number.isFinite(bounds.width) ||
            !Number.isFinite(bounds.height) ||
            !(bounds.width > 0) ||
            !(bounds.height > 0)) {
            return;
        }
        const wantApp = appId.trim().toLowerCase();
        for (const [actorId, list] of this.windowShots.entries()) {
            if (onlyActorId !== undefined && actorId !== onlyActorId) {
                continue;
            }
            for (let i = list.length - 1; i >= 0; i--) {
                const rec = list[i];
                if (rec.windowId === windowId &&
                    (!wantApp || rec.app.toLowerCase() === wantApp)) {
                    const sameSize = Math.abs(rec.widthPoints - bounds.width) <= 1 &&
                        Math.abs(rec.heightPoints - bounds.height) <= 1;
                    if (sameSize) {
                        if (Number.isFinite(bounds.x)) {
                            rec.x = bounds.x;
                        }
                        if (Number.isFinite(bounds.y)) {
                            rec.y = bounds.y;
                        }
                    }
                    else {
                        // Stage Mode resized the window: drop the pre-resize shot record so
                        // stale pre-resize coordinates never scale silently into reflowed layout.
                        list.splice(i, 1);
                    }
                }
            }
            if (list.length === 0) {
                this.windowShots.delete(actorId);
            }
        }
    }
    clearBgEscalationStreaks(actorId, appId) {
        if (!actorId) {
            this.bgEscalationStreaks.clear();
            return;
        }
        if (appId !== undefined) {
            const rawList = typeof appId === 'string' ? [appId] : appId;
            const keys = new Set(['*']);
            const policies = this.appPolicies();
            for (const raw of rawList) {
                const low = raw.trim().toLowerCase();
                if (!low) {
                    continue;
                }
                keys.add(low);
                const stripped = low.endsWith('.app') ? low.slice(0, -4) : low;
                if (stripped) {
                    keys.add(stripped);
                }
                if (stripped.includes('.')) {
                    const tail = stripped.slice(stripped.lastIndexOf('.') + 1);
                    if (tail) {
                        keys.add(tail);
                    }
                }
                for (const p of policies) {
                    const pBid = p.bundleId.trim().toLowerCase();
                    const pNames = p.names
                        .map((n) => n.trim().toLowerCase())
                        .filter(Boolean);
                    if (low === pBid) {
                        for (const n of pNames) {
                            keys.add(n);
                        }
                    }
                    else if (pBid && pNames.includes(low)) {
                        keys.add(pBid);
                    }
                }
            }
            for (const k of keys) {
                const base = `${actorId}\n${k}`;
                this.bgEscalationStreaks.delete(base);
                this.bgEscalationStreaks.delete(`${base}\nbg_ambiguous`);
            }
            return;
        }
        const prefix = `${actorId}\n`;
        for (const k of [...this.bgEscalationStreaks.keys()]) {
            if (k.startsWith(prefix)) {
                this.bgEscalationStreaks.delete(k);
            }
        }
    }
    noteBgEscalationFailure(actorId, appId, bucket) {
        const base = `${actorId}\n${(appId || '*').toLowerCase()}`;
        const key = bucket ? `${base}\n${bucket}` : base;
        const next = (this.bgEscalationStreaks.get(key) ?? 0) + 1;
        if (!this.bgEscalationStreaks.has(key) &&
            this.bgEscalationStreaks.size >= 128) {
            const oldest = this.bgEscalationStreaks.keys().next().value;
            if (oldest !== undefined) {
                this.bgEscalationStreaks.delete(oldest);
            }
        }
        this.bgEscalationStreaks.set(key, next);
        return next;
    }
    /** Whether the host currently holds any side-by-side foreground stage split. */
    isFgStageHeld() {
        return this.opts.isFgStageHeld?.() === true;
    }
    /** Whether the host's held split belongs to `rootConversationId` (or unrooted single-stage harness). */
    isFgStageHeldForRoot(rootConversationId) {
        if (!this.isFgStageHeld()) {
            return false;
        }
        if (!this.opts.isFgStageHeldForRoot) {
            return true;
        }
        return this.opts.isFgStageHeldForRoot(rootConversationId?.trim() ?? '');
    }
    /** Whether `FG_TILED -> BG_HELD` may restore cursor & focus with `keepStage: true`. */
    canKeepStageRestoreForRoot(rootConversationId) {
        return (this.fgRestoreKeepStageOn && this.isFgStageHeldForRoot(rootConversationId));
    }
    nextFgSessionSeq() {
        this.fgSessionSeq += 1;
        return this.fgSessionSeq;
    }
    stashHeldStagePendingRestore(entry) {
        if (!entry.session ||
            this.isUserFencedActor(entry.actor.id) ||
            !this.isFgStageHeldForRoot(entry.rootConversationId)) {
            return false;
        }
        const root = entry.rootConversationId?.trim() || undefined;
        const seq = entry.seq ?? this.nextFgSessionSeq();
        const cur = this.heldStagePendingRestore;
        if (cur) {
            const sameRoot = (cur.rootConversationId?.trim() || undefined) === root;
            if (sameRoot && seq < cur.seq) {
                return false;
            }
        }
        this.heldStagePendingRestore = {
            session: entry.session,
            actor: entry.actor,
            ...(root ? { rootConversationId: root } : {}),
            seq,
            ...(entry.teardown ? { teardown: true } : {}),
        };
        return true;
    }
    supersedeHeldStagePendingRestore(rootConversationId, committedSeq) {
        const cur = this.heldStagePendingRestore;
        if (!cur || committedSeq < cur.seq) {
            return;
        }
        const curRoot = cur.rootConversationId?.trim() || undefined;
        const nextRoot = rootConversationId?.trim() || undefined;
        if (!curRoot || !nextRoot || curRoot === nextRoot) {
            this.heldStagePendingRestore = undefined;
        }
    }
    clearHeldStagePendingRestore(actorId, rootConversationId, extraRoots) {
        const cur = this.heldStagePendingRestore;
        if (!cur) {
            return;
        }
        const curRoot = cur.rootConversationId?.trim() || undefined;
        const root = rootConversationId?.trim() || undefined;
        if ((actorId !== undefined && cur.actor.id === actorId) ||
            (root !== undefined && curRoot === root) ||
            (curRoot !== undefined && extraRoots?.has(curRoot) === true)) {
            this.heldStagePendingRestore = undefined;
        }
    }
    hasLiveFgForRoot(rootConversationId) {
        const root = rootConversationId?.trim() || undefined;
        const matchesRoot = (actorId, candidate) => {
            if (!root) {
                return true;
            }
            const r = candidate?.trim() || this.findActorRoot(actorId)?.trim() || undefined;
            return r === root;
        };
        for (const [id, s] of this.fgSessions.entries()) {
            if (!this.isUserFencedActor(id) &&
                matchesRoot(id, s.rootConversationId)) {
                return true;
            }
        }
        for (const [id, count] of this.activeForegroundRuns.entries()) {
            if (count > 0 && !this.isUserFencedActor(id) && matchesRoot(id)) {
                return true;
            }
        }
        return false;
    }
    trackFgRestore(p) {
        const tracked = p.then(() => {
            this.pendingFgRestores.delete(tracked);
        }, () => {
            this.pendingFgRestores.delete(tracked);
        });
        this.pendingFgRestores.add(tracked);
        return tracked;
    }
    async awaitPendingFgRestores() {
        while (this.pendingFgRestores.size > 0) {
            const snap = [...this.pendingFgRestores];
            await Promise.allSettled(snap);
            for (const p of snap) {
                this.pendingFgRestores.delete(p);
            }
        }
    }
    /**
     * Resolves a surface error's `errorCode` override and `ComputerUnsupported`
     * hint under the generic `Background -> Foreground -> ASK_USER` escalation
     * ladder (shared across `executeImpl` action/script ops and `flushScriptBgBatch`):
     * - Security/policy/user-presence stops (`SECURE_FIELD`, `GATE_UNSUPPORTED`,
     *   `APP_DENIED`, `AppPolicyNever`, `WINDOW_CONTROL`, `WINDOW_PROTECTED`,
     *   `USER_TAKEOVER`, `USER_STOP`, `URL_*`, `USER_IDLE`, `APP_FRONTMOST`)
     *   never emit `FOREGROUND_STEP` or `gate_bg_unresolvable`.
     * - `GATE_BG_UNRESOLVABLE` / `gate_bg_unresolvable` in background emits
     *   `errorCode: 'GATE_BG_UNRESOLVABLE'` and `FOREGROUND_STEP` when foreground
     *   is available (`ASK_USER` when off); if ever raised in foreground, it
     *   downgrades fail-closed to non-BG `GATE_UNSUPPORTED` + `ASK_USER`.
     * - Repeatable non-security background blockers stay in background first
     *   (`covered_*`/`not_focused`/`check_budget`: 1st `RESNAPSHOT`, 2nd+ `FOREGROUND_STEP`;
     *   `drag_no_change`/`confirm_unsupported`: 1st `ALTERNATIVE`, 2nd+ `FOREGROUND_STEP`;
     *   `bg_ambiguous`: 1st..2nd `RESNAPSHOT`, 3rd+ `FOREGROUND_STEP`) and emit
     *   `ASK_USER` only when foreground is disabled/unavailable or already tried.
     * - Structural background `NONE` fallbacks promote to `FOREGROUND_STEP` when
     *   foreground is available (`ASK_USER` when off); already-foreground errors
     *   never emit `FOREGROUND_STEP`.
     */
    resolveEscalationUnsupported(opts) {
        const { err } = opts;
        const u = err.unsupported;
        const codeBase = (0, errors_1.unsupportedCodeBase)(u?.code);
        const hasSkyLightHead = (0, driver_1.hasSkyLightFallbackCodeHead)(u?.code);
        if (hasSkyLightHead && u) {
            if (opts.actorId && opts.trackStreak !== false && !opts.isReadOnly) {
                this.clearBgEscalationStreaks(opts.actorId, opts.appId || '*');
            }
            const isSkyOffViewport = codeBase === 'element_out_of_viewport' ||
                u.reason === 'ELEMENT_OFF_VIEWPORT';
            const isSkyLightOk = !isSkyOffViewport && isImmediateSkyLightFallbackEscalation(err, u);
            const skyBlocked = isSkyLightOk &&
                Boolean(opts.appId) &&
                opts.blockedApps.has(opts.appId.trim().toLowerCase());
            if (skyBlocked) {
                return { appBlocked: true };
            }
            let candidateFb = u.fallback;
            const preserveUserFb = candidateFb === 'ASK_USER' ||
                candidateFb === 'WAIT_FOR_USER' ||
                candidateFb === 'ALTERNATIVE' ||
                candidateFb === 'NONE';
            if (!preserveUserFb) {
                if (isSkyOffViewport) {
                    candidateFb = 'ALTERNATIVE';
                }
                else if (isSkyLightOk) {
                    candidateFb =
                        !opts.executedInBg ||
                            (opts.admissionSets !== undefined &&
                                isForegroundDeniedForEscalation(opts.appId, opts.admissionSets, opts.req))
                            ? 'ASK_USER'
                            : 'FOREGROUND_STEP';
                }
            }
            if (!isSkyLightOk && candidateFb === 'FOREGROUND_STEP') {
                candidateFb =
                    u.reason === 'USER_IDLE'
                        ? 'WAIT_FOR_USER'
                        : u.reason === 'SECURE_FIELD' ||
                            u.reason === 'APP_FRONTMOST' ||
                            err.reason === 'SECURE_FIELD_REFUSED'
                            ? 'ASK_USER'
                            : u.reason === 'CONFIRM_UNSUPPORTED'
                                ? 'ALTERNATIVE'
                                : 'NONE';
            }
            if (candidateFb === 'FOREGROUND_STEP' &&
                Boolean(opts.appId) &&
                opts.admissionSets !== undefined &&
                isForegroundDeniedForEscalation(opts.appId, opts.admissionSets, opts.req)) {
                candidateFb = 'ASK_USER';
            }
            const skyCanOfferFg = this.foregroundStepAdvertised && opts.confirmationSupported;
            const fgFallbackDowngraded = candidateFb === 'FOREGROUND_STEP' && !skyCanOfferFg;
            const fb = fgFallbackDowngraded ||
                (candidateFb === 'FOREGROUND_STEP' && !opts.executedInBg)
                ? 'ASK_USER'
                : candidateFb;
            return {
                ...(fgFallbackDowngraded ? { fgFallbackDowngraded: true } : {}),
                unsupported: {
                    reason: u.reason,
                    fallback: fb,
                    code: u.code,
                    ref: u.ref,
                    ...(u.attemptedRoutes ? { attemptedRoutes: u.attemptedRoutes } : {}),
                },
            };
        }
        const isPolicyStop = (0, errors_1.hasNonFgPolicyToken)(err.code) ||
            (0, errors_1.hasNonFgPolicyToken)(err.reason) ||
            (0, errors_1.hasNonFgPolicyToken)(u?.reason) ||
            (0, errors_1.hasNonFgPolicyToken)(u?.code);
        const isWaitForUserStop = isPolicyStop &&
            ((0, errors_1.isWaitForUserPolicyToken)(err.code) ||
                (0, errors_1.isWaitForUserPolicyToken)(err.reason) ||
                (0, errors_1.isWaitForUserPolicyToken)(u?.reason) ||
                (0, errors_1.isWaitForUserPolicyToken)(u?.code));
        const appBlocked = !!opts.appId && opts.blockedApps.has(opts.appId.toLowerCase());
        const canOfferFg = this.foregroundStepAdvertised &&
            opts.confirmationSupported &&
            !appBlocked &&
            !isPolicyStop;
        const isFgCoverStop = (0, errors_1.isFgPostRaiseCoverCode)(u?.code);
        const isGateBgUnresolvable = !isPolicyStop &&
            !isFgCoverStop &&
            (codeBase === 'gate_bg_unresolvable' ||
                err.reason === 'GATE_BG_UNRESOLVABLE');
        if (isGateBgUnresolvable) {
            if (opts.actorId && opts.trackStreak !== false) {
                this.clearBgEscalationStreaks(opts.actorId, opts.appId || '*');
            }
            if (!opts.executedInBg) {
                return {
                    errorCodeOverride: opts.isScript
                        ? 'GATE_UNSUPPORTED'
                        : 'ACTION_FAILED',
                    unsupported: {
                        reason: u?.reason && u.reason !== 'REASON_UNSPECIFIED'
                            ? u.reason
                            : 'NO_AX_ACTION',
                        fallback: 'ASK_USER',
                        code: 'gate_unsupported',
                        ref: u ? u.ref : opts.fallbackRef || '',
                    },
                };
            }
            const gateBgDowngraded = u?.fallback !== 'WAIT_FOR_USER' &&
                u?.fallback !== 'ASK_USER' &&
                !canOfferFg;
            const gateBgFallback = u?.fallback === 'WAIT_FOR_USER' || u?.fallback === 'ASK_USER'
                ? u.fallback
                : canOfferFg
                    ? 'FOREGROUND_STEP'
                    : 'ASK_USER';
            return {
                errorCodeOverride: 'GATE_BG_UNRESOLVABLE',
                ...(gateBgDowngraded ? { fgFallbackDowngraded: true } : {}),
                unsupported: {
                    reason: u?.reason && u.reason !== 'REASON_UNSPECIFIED'
                        ? u.reason
                        : 'NON_STANDARD_WINDOW',
                    fallback: gateBgFallback,
                    code: u?.code && codeBase === 'gate_bg_unresolvable'
                        ? u.code.trim()
                        : 'gate_bg_unresolvable',
                    ref: u ? u.ref : opts.fallbackRef || '',
                },
            };
        }
        const isOffViewport = !isPolicyStop &&
            !isFgCoverStop &&
            (codeBase === 'element_out_of_viewport' ||
                u?.reason === 'ELEMENT_OFF_VIEWPORT');
        const isHoverOccluded = !isPolicyStop &&
            !isFgCoverStop &&
            !isOffViewport &&
            (codeBase === 'hover_occluded' || err.reason === 'HOVER_OCCLUDED');
        const twoHitResnap = !isPolicyStop &&
            !isHoverOccluded &&
            !isOffViewport &&
            isTwoHitResnapshotBgCode(u?.code, u?.reason);
        const twoHitAlt = !isPolicyStop &&
            !isHoverOccluded &&
            !isOffViewport &&
            isTwoHitAlternativeBgCode(codeBase);
        const threeHitAmbiguous = !isPolicyStop &&
            !isHoverOccluded &&
            !isOffViewport &&
            codeBase === 'bg_ambiguous';
        const isRepeatEscalatable = twoHitResnap || twoHitAlt || threeHitAmbiguous;
        let streak = 0;
        let streakTracked = false;
        if (opts.actorId && opts.trackStreak !== false) {
            if (isRepeatEscalatable && opts.executedInBg && !opts.isReadOnly) {
                streakTracked = true;
                if (threeHitAmbiguous) {
                    streak = this.noteBgEscalationFailure(opts.actorId, opts.appId, 'bg_ambiguous');
                }
                else {
                    streak = this.noteBgEscalationFailure(opts.actorId, opts.appId);
                }
            }
            else if (!opts.isReadOnly) {
                this.clearBgEscalationStreaks(opts.actorId, opts.appId || '*');
            }
        }
        const effectiveU = u ??
            (isHoverOccluded
                ? {
                    reason: 'TARGET_COVERED',
                    fallback: 'FOREGROUND_STEP',
                    code: 'hover_occluded',
                    ref: '',
                }
                : undefined);
        const hasTaintedBgReason = (isPolicyStop &&
            (err.reason === 'GATE_BG_UNRESOLVABLE' ||
                err.reason === 'HOVER_OCCLUDED' ||
                codeBase === 'gate_bg_unresolvable')) ||
            (isFgCoverStop &&
                (err.reason === 'GATE_BG_UNRESOLVABLE' ||
                    err.reason === 'HOVER_OCCLUDED'));
        const preserveScriptPolicyReason = opts.isScript &&
            err.reason !== undefined &&
            err.reason !== 'GATE_BG_UNRESOLVABLE' &&
            err.reason !== 'HOVER_OCCLUDED' &&
            (0, errors_1.hasNonFgPolicyToken)(err.reason) &&
            !scriptMediator_1.CATCHABLE_CODES.has(err.reason) &&
            !scriptMediator_1.CATCHABLE_CODES.has((0, scriptMediator_1.scriptCode)('', err.reason, err.message));
        const policyErrorCodeOverride = hasTaintedBgReason
            ? err.code !== 'ACTION_FAILED'
                ? err.code
                : opts.isScript
                    ? preserveScriptPolicyReason
                        ? err.reason
                        : 'GATE_UNSUPPORTED'
                    : 'ACTION_FAILED'
            : undefined;
        const errorCodeOverride = policyErrorCodeOverride ??
            (isHoverOccluded && err.reason === 'HOVER_OCCLUDED' && opts.executedInBg
                ? 'HOVER_OCCLUDED'
                : undefined);
        if (!effectiveU) {
            return errorCodeOverride ? { errorCodeOverride } : {};
        }
        let reason = effectiveU.reason;
        let candidateFb = effectiveU.fallback;
        let outCode = effectiveU.code.trim();
        if (isPolicyStop && codeBase === 'gate_bg_unresolvable') {
            outCode = rewriteGateBgCodeToGateUnsupported(outCode);
        }
        if (candidateFb === 'WAIT_FOR_USER') {
            // User idle / locked screen: always preserve WAIT_FOR_USER.
        }
        else if (isPolicyStop) {
            if (candidateFb === 'FOREGROUND_STEP') {
                candidateFb = isWaitForUserStop ? 'WAIT_FOR_USER' : 'ASK_USER';
            }
        }
        else if (!opts.executedInBg || (0, errors_1.isFgPostRaiseCoverCode)(effectiveU.code)) {
            // Action already executed in foreground (or reported post-raise FG cover):
            // never loop FOREGROUND_STEP.
            if (candidateFb === 'FOREGROUND_STEP') {
                candidateFb = 'ASK_USER';
            }
        }
        else if (isOffViewport) {
            if (candidateFb !== 'ASK_USER') {
                candidateFb = 'ALTERNATIVE';
            }
        }
        else if (isHoverOccluded) {
            if (candidateFb !== 'ASK_USER') {
                candidateFb = 'FOREGROUND_STEP';
            }
        }
        else if (threeHitAmbiguous) {
            if (candidateFb === 'ASK_USER') {
                // Explicit helper-side ASK_USER stop: never overwrite to FOREGROUND_STEP.
            }
            else if (!streakTracked) {
                if (candidateFb === 'NONE') {
                    candidateFb = 'RESNAPSHOT';
                }
            }
            else if (streak >= 3) {
                candidateFb = 'FOREGROUND_STEP';
                if (!reason || reason === 'REASON_UNSPECIFIED') {
                    reason = 'NO_AX_ACTION';
                }
            }
            else {
                candidateFb = 'RESNAPSHOT';
            }
        }
        else if (twoHitResnap) {
            if (candidateFb === 'ASK_USER') {
                // Preserve explicit helper-side non-escalatable ASK_USER stop.
            }
            else if (!streakTracked) {
                if (candidateFb === 'NONE') {
                    candidateFb = 'RESNAPSHOT';
                }
            }
            else {
                candidateFb = streak >= 2 ? 'FOREGROUND_STEP' : 'RESNAPSHOT';
            }
        }
        else if (twoHitAlt) {
            if (candidateFb === 'ASK_USER') {
                // Preserve explicit helper-side non-escalatable ASK_USER stop.
            }
            else if (!streakTracked) {
                if (candidateFb === 'NONE') {
                    candidateFb = 'ALTERNATIVE';
                }
            }
            else {
                candidateFb = streak >= 2 ? 'FOREGROUND_STEP' : 'ALTERNATIVE';
            }
        }
        else if (candidateFb === 'NONE' &&
            (0, errors_1.isBgImmediateStructuralNonePair)(reason, codeBase)) {
            candidateFb = 'FOREGROUND_STEP';
        }
        const fgDeniedByApp = candidateFb === 'FOREGROUND_STEP' &&
            Boolean(opts.appId) &&
            opts.admissionSets !== undefined &&
            isForegroundDeniedForEscalation(opts.appId, opts.admissionSets, opts.req);
        if (fgDeniedByApp) {
            candidateFb = 'ASK_USER';
        }
        const fb = candidateFb === 'FOREGROUND_STEP' && (!canOfferFg || !opts.executedInBg)
            ? 'ASK_USER'
            : candidateFb;
        if (candidateFb === 'FOREGROUND_STEP' &&
            !canOfferFg &&
            outCode &&
            !(0, errors_1.hasNonFgPolicyToken)(outCode) &&
            !outCode.endsWith(':foreground_disabled')) {
            const tagged = `${outCode}:foreground_disabled`;
            if (Buffer.byteLength(tagged, 'utf8') <= 64) {
                outCode = tagged;
            }
        }
        const fgFallbackDowngraded = candidateFb === 'FOREGROUND_STEP' && !canOfferFg;
        return {
            ...(errorCodeOverride ? { errorCodeOverride } : {}),
            ...(fgFallbackDowngraded ? { fgFallbackDowngraded: true } : {}),
            unsupported: {
                reason,
                fallback: fb,
                code: outCode,
                ref: u ? effectiveU.ref : opts.fallbackRef || '',
                ...(u?.attemptedRoutes ? { attemptedRoutes: u.attemptedRoutes } : {}),
            },
        };
    }
    /** Whether the host currently has an active `FG_TILED` stage for `bundleId`. */
    isFgStageActiveForBundle(bundleId) {
        const trimmed = bundleId?.trim();
        if (!trimmed) {
            return false;
        }
        return this.opts.isFgStageActiveForBundle?.(trimmed) === true;
    }
    noteActorSnapTarget(actorId, epoch, appId, windowId) {
        const trimmedApp = appId.trim();
        if (!actorId || !trimmedApp || !Number.isInteger(epoch) || epoch < 0) {
            return;
        }
        const cleanWid = sanitizeWindowId(windowId);
        let per = this.actorSnapTargets.get(actorId);
        if (!per) {
            if (this.actorSnapTargets.size >= 64) {
                const oldestActor = this.actorSnapTargets.keys().next().value;
                if (oldestActor !== undefined) {
                    this.actorSnapTargets.delete(oldestActor);
                }
            }
            per = new Map();
            this.actorSnapTargets.set(actorId, per);
        }
        per.delete(epoch);
        if (per.size >= 32) {
            const oldestEpoch = per.keys().next().value;
            if (oldestEpoch !== undefined) {
                per.delete(oldestEpoch);
            }
        }
        per.set(epoch, { appId: trimmedApp, windowId: cleanWid });
    }
    lookupActorSnapTarget(actorId, ref) {
        if (!actorId || !ref) {
            return undefined;
        }
        const m = /^(?:[A-Za-z0-9_-]+\.)?s(\d+):e\d+$/.exec(ref);
        if (!m) {
            return undefined;
        }
        return this.actorSnapTargets.get(actorId)?.get(Number(m[1]));
    }
    clearActorSnapTargets(actorId) {
        if (!actorId) {
            this.actorSnapTargets.clear();
            return;
        }
        this.actorSnapTargets.delete(actorId);
    }
    hasLiveFgLease(actorId) {
        const cur = this.fgSessions.get(actorId);
        return cur !== undefined && !cur.parked;
    }
    isUserFencedActor(actorId) {
        return (this.paused ||
            this.stoppedActors.has(actorId) ||
            this.pausedActors.has(actorId) ||
            this.takenOverActors.has(actorId));
    }
    setFgSessionBundle(actorId, appId) {
        const normalized = appId?.trim().toLowerCase();
        if (!normalized) {
            return;
        }
        const cur = this.fgSessions.get(actorId);
        if (cur) {
            cur.bundleId = normalized;
        }
    }
    throwIfDirectOccludedFrozen(params) {
        const targetApp = params.appId.trim();
        if (!targetApp) {
            return;
        }
        if (this.isFgStageActiveForBundle(targetApp)) {
            this.opts.occludedFreezePolicy?.clearBundle(targetApp);
            return;
        }
        if (params.alreadyForeground) {
            return;
        }
        const targetLower = targetApp.toLowerCase();
        // Preserve Never-policy blocks and unallowed-app confinement checks without
        // leaking latch state for disallowed targets.
        if (params.blockedAppIds.has(targetLower)) {
            return;
        }
        if (targetApp.includes('.') &&
            !params.allowedAppIds.some((id) => id.trim().toLowerCase() === targetLower)) {
            return;
        }
        const validWid = typeof params.windowId === 'number' &&
            Number.isFinite(params.windowId) &&
            params.windowId > 0
            ? Math.trunc(params.windowId)
            : undefined;
        const directLatch = this.opts.occludedFreezePolicy?.activeDirectLatch(targetApp, validWid, {
            allowSingleWindowFallback: params.allowSingleWindowFallback === true,
            alreadyForeground: false,
        });
        const liveShotFrozen = params.shotFreeze?.windowOccluded100Pct === true &&
            params.shotFreeze.occludedSourceFrozen === true;
        if (!directLatch && !liveShotFrozen) {
            return;
        }
        const resolvedWid = validWid ??
            (directLatch && directLatch.windowId > 0 ? directLatch.windowId : 0);
        const reason = params.shotFreeze?.reason ?? directLatch?.reason;
        const statusLine = (0, occludedFreezePolicy_1.formatOccludedBackgroundStatus)({
            windowOccluded100Pct: true,
            occludedPct: params.shotFreeze?.occludedPct ?? directLatch?.occPct ?? 100,
            contentFps: params.shotFreeze?.contentFps ?? directLatch?.realChangeFps,
            occludedSourceFrozen: true,
            reason,
            alreadyForeground: false,
        });
        if (statusLine) {
            this.log(`[ComputerUse] occluded_freeze op=${params.op} app=${targetApp} win=${resolvedWid || '-'}: ${statusLine}`);
        }
        throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_NOT_SUPPORTED: background window rendering is frozen while 100% occluded; switch to foreground to continue.', {
            appId: targetApp,
            reason: 'ACTION_NOT_SUPPORTED',
            unsupported: {
                reason: 'TARGET_COVERED',
                fallback: 'FOREGROUND_STEP',
                code: 'occluded_source_frozen',
                ref: params.ref ?? '',
            },
        });
    }
    /**
     * True when every action in a non-foreground batch is a read-only inspection
     * (`AX_SNAPSHOT`, `WINDOW_SCREENSHOT`, `WAIT`, or same-app `BIND_APP` inside
     * a script) of the app that already holds `actorId`'s active FG lease.
     */
    isSameAppReadOnlyInspect(actions, fgBundleId, allowSameAppBind = false) {
        if (!fgBundleId || actions.length === 0) {
            return false;
        }
        const want = fgBundleId.toLowerCase();
        let sawRead = false;
        for (const a of actions) {
            if (a.type === computer_payload_pb_1.ComputerActionType.WAIT) {
                continue;
            }
            if (a.type === computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT ||
                a.type === computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT ||
                (allowSameAppBind && a.type === computer_payload_pb_1.ComputerActionType.BIND_APP)) {
                const app = a.app.trim().toLowerCase();
                if (!app || app !== want) {
                    return false;
                }
                sawRead = true;
                continue;
            }
            return false;
        }
        return sawRead;
    }
    /**
     * Explicit immediate (`0ms`) foreground lease handback: restores the user's
     * saved cursor (`0.0pt`), saved front app, and staged window frame for
     * `actorId` (or every active non-user-fenced actor when omitted).
     */
    async releaseForeground(actorId) {
        if (actorId !== undefined) {
            if (!this.fgSessions.has(actorId)) {
                return false;
            }
            const cur = this.currents.get(actorId);
            if (cur) {
                cur.fgUsed = false;
                cur.fgSession = undefined;
                if (cur.activeFg?.actorId) {
                    cur.activeFg.actorId = '';
                    this.leaveActiveForeground(actorId);
                }
            }
            await this.flushFgSession(actorId, true);
            return true;
        }
        for (const cur of this.currents.values()) {
            if (cur.fgUsed ||
                cur.fgSession ||
                cur.activeFg?.actorId ||
                (this.activeForegroundRuns.get(cur.actor.id) ?? 0) > 0) {
                cur.fgStageExitRequested = true;
            }
        }
        const ids = [...this.fgSessions.keys()];
        const pendingHeld = !this.isFgStageHeld() && this.heldStagePendingRestore
            ? this.heldStagePendingRestore
            : undefined;
        if (pendingHeld) {
            this.heldStagePendingRestore = undefined;
        }
        if (ids.length === 0 && !pendingHeld) {
            if (!this.fgRestoreOn && this.foregroundActors.size > 0) {
                for (const id of this.foregroundActors) {
                    const row = this.agents.get(id);
                    if (row && row.mode === 'foreground') {
                        row.mode = 'background';
                    }
                }
                this.foregroundActors.clear();
                this.syncArm();
                this.pushState();
            }
            if (this.pendingFgRestores.size > 0) {
                await Promise.all([...this.pendingFgRestores]);
            }
            return false;
        }
        // Synchronously detach every session and push one consolidated state before
        // the first `await` so a concurrent notice or slow first `fg_restore`
        // cannot skip a later actor or leave it wedged in host exit suppression.
        const taken = [];
        let maxTakenSeq = 0;
        for (const id of ids) {
            const entry = this.fgSessions.get(id);
            if (!entry) {
                continue;
            }
            if ((entry.seq ?? 0) > maxTakenSeq) {
                maxTakenSeq = entry.seq ?? 0;
            }
            const cur = this.currents.get(id);
            if (cur && cur.fgStageExitRequested) {
                cur.fgUsed = false;
                cur.fgSession = undefined;
                if (cur.activeFg?.actorId) {
                    cur.activeFg.actorId = '';
                    this.leaveActiveForeground(id, false);
                }
            }
            this.dropFgSession(id);
            this.foregroundActors.delete(id);
            const agentRow = this.agents.get(id);
            if (agentRow && agentRow.mode === 'foreground') {
                agentRow.mode = 'background';
            }
            taken.push({ id, entry });
        }
        if (pendingHeld &&
            pendingHeld.seq > maxTakenSeq &&
            !taken.some((t) => t.entry.session === pendingHeld.session)) {
            this.revokeActorCarryOver(pendingHeld.actor.id);
            taken.push({ id: pendingHeld.actor.id, entry: pendingHeld });
        }
        this.syncArm();
        this.pushState();
        await Promise.all([
            this.awaitPendingFgRestores(),
            ...taken
                .filter(({ id }) => !this.paused &&
                !this.stoppedActors.has(id) &&
                !this.pausedActors.has(id) &&
                !this.takenOverActors.has(id))
                .map(({ entry }) => entry.teardown && !this.isFgStageHeld()
                ? this.restoreFrontSession(entry.session, entry.actor, {
                    teardown: true,
                })
                : this.restoreFrontUnlessHeld(entry)),
        ]);
        return true;
    }
    takeFgSessionsForTeardown(onlyActorId, skipHeld = false) {
        const out = [];
        let maxSeq = 0;
        const entries = onlyActorId !== undefined
            ? (() => {
                const one = this.fgSessions.get(onlyActorId);
                return one ? [[onlyActorId, one]] : [];
            })()
            : [...this.fgSessions.entries()];
        for (const [id, cur] of entries) {
            if ((cur.seq ?? 0) > maxSeq) {
                maxSeq = cur.seq ?? 0;
            }
            this.dropFgSession(id);
            this.foregroundActors.delete(id);
            this.activeForegroundRuns.delete(id);
            const row = this.agents.get(id);
            if (row && row.mode === 'foreground') {
                row.mode = 'background';
            }
            if (!this.isUserFencedActor(id) &&
                cur.session &&
                !(skipHeld && this.isFgStageHeld())) {
                out.push({
                    session: cur.session,
                    actor: cur.actor,
                    ...(cur.rootConversationId
                        ? { rootConversationId: cur.rootConversationId }
                        : {}),
                    ...(cur.seq !== undefined ? { seq: cur.seq } : {}),
                });
            }
        }
        if (onlyActorId === undefined && this.heldStagePendingRestore) {
            const pending = this.heldStagePendingRestore;
            this.heldStagePendingRestore = undefined;
            if (!this.isUserFencedActor(pending.actor.id) &&
                pending.session &&
                !(skipHeld && this.isFgStageHeld()) &&
                pending.seq > maxSeq &&
                !out.some((x) => x.session === pending.session)) {
                out.push({
                    session: pending.session,
                    actor: pending.actor,
                    ...(pending.rootConversationId
                        ? { rootConversationId: pending.rootConversationId }
                        : {}),
                    seq: pending.seq,
                });
            }
        }
        return out;
    }
    runBoundedFgTeardown(sessions) {
        if (sessions.length === 0 || !this.driver.fgRestore) {
            return Promise.resolve();
        }
        const timeoutMs = Math.max(1, this.fgRestoreTeardownTimeoutMs);
        const p = (async () => {
            await Promise.all(sessions.map((s) => this.restoreFrontSession(s.session, s.actor, {
                teardown: true,
                timeoutMs,
            })));
        })();
        this.pendingFgTeardowns.add(p);
        void p.finally(() => {
            this.pendingFgTeardowns.delete(p);
        });
        return p;
    }
    async teardownFgSession(actorId) {
        const sessions = this.takeFgSessionsForTeardown(actorId);
        this.syncArm();
        this.pushState();
        await this.runBoundedFgTeardown(sessions);
    }
    dropFgSession(actorId) {
        this.fgSessions.delete(actorId);
    }
    dropAllFgSessions() {
        this.fgSessions.clear();
        this.heldStagePendingRestore = undefined;
    }
    holdFgSession(actorId, session, actor, bundleId, rootConversationId) {
        const prev = this.fgSessions.get(actorId);
        const prevBundle = bundleId ?? prev?.bundleId;
        const prevRoot = rootConversationId || prev?.rootConversationId;
        const seq = prev?.session === session && prev.seq !== undefined
            ? prev.seq
            : this.nextFgSessionSeq();
        this.fgSessions.set(actorId, {
            session,
            actor,
            ...(prevRoot ? { rootConversationId: prevRoot } : {}),
            ...(prevBundle ? { bundleId: prevBundle } : {}),
            parked: false,
            seq,
        });
        this.supersedeHeldStagePendingRestore(prevRoot, seq);
        this.syncArm();
    }
    async flushFgSession(actorId, allowWhenBusy = false) {
        const cur = this.fgSessions.get(actorId);
        if (!cur) {
            return;
        }
        // Never restore the user's window over an active request/script of this actor.
        if (!allowWhenBusy && this.currents.has(actorId)) {
            return;
        }
        this.dropFgSession(actorId);
        this.foregroundActors.delete(actorId);
        const agentRow = this.agents.get(actorId);
        if (agentRow && agentRow.mode === 'foreground') {
            agentRow.mode = 'background';
        }
        this.syncArm();
        this.pushState();
        if (this.paused ||
            this.stoppedActors.has(actorId) ||
            this.pausedActors.has(actorId)) {
            return;
        }
        await this.restoreFrontUnlessHeld(cur);
    }
    async restoreFrontUnlessHeld(cur) {
        if (this.isFgStageHeld()) {
            this.revokeActorCarryOver(cur.actor.id);
            this.stashHeldStagePendingRestore(cur);
            return;
        }
        await this.restoreFrontSession(cur.session, cur.actor);
    }
    async restoreFrontSession(session, actor, opts) {
        if (opts?.teardown || opts?.keepStage) {
            this.revokeActorCarryOver(actor.id);
        }
        if (!this.driver.fgRestore || !session) {
            return;
        }
        const call = this.driver.fgRestore(session, {
            actor,
            ...(opts?.teardown ? { teardown: true } : {}),
            ...(opts?.keepStage ? { keepStage: true } : {}),
            ...(opts?.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
        });
        let timeoutHandle;
        try {
            const raced = opts?.timeoutMs !== undefined && opts.timeoutMs > 0
                ? await Promise.race([
                    call.then((fs) => ({ timedOut: false, fs })),
                    new Promise((resolve) => {
                        timeoutHandle = setTimeout(() => resolve({ timedOut: true }), opts.timeoutMs);
                        timeoutHandle.unref?.();
                    }),
                ])
                : { timedOut: false, fs: await call };
            if (raced.timedOut) {
                void call.catch(() => { });
                this.log(`[ComputerUse] fg_restore teardown timed out after ${opts?.timeoutMs}ms`);
                return;
            }
            const fs = raced.fs;
            if (fs && fs.skipped !== 'no_session') {
                this.log(`[ComputerUse] fg_restore app=${fs.app || '-'} restored_front=${fs.restoredFront} target=${fs.restoredBundleId || '-'} skip=${fs.skipped || '-'} pointer_restored=${fs.pointerRestored === true} pointer_skip=${fs.pointerSkipped || '-'}`);
            }
        }
        catch (err) {
            this.log(`[ComputerUse] fg_restore failed: ${String(err)}`);
        }
        finally {
            if (timeoutHandle !== undefined) {
                clearTimeout(timeoutHandle);
            }
        }
    }
    /**
     * The ladder's consented foreground step: CLICK_REF only while
     * foreground_step is advertised, and a "foreground" approval batch is that
     * one CLICK_REF alone (anything before it would run before the card is
     * answered: a FOCUS_APP would bring the app forward unconsented; anything
     * after it would be dropped by the park). Undefined: accepted.
     */
    foregroundStepRefusal(req) {
        const clickRefs = req.actions.filter((x) => x.type === computer_payload_pb_1.ComputerActionType.CLICK_REF).length;
        if (clickRefs > 0 &&
            (!this.foregroundStepAdvertised || !this.confirmationOn())) {
            return 'ACTION_FAILED: click_ref is not available (no foreground_step); nothing was performed.';
        }
        if (req.requireApproval && !this.confirmationOn()) {
            return 'ACTION_FAILED: confirmation is disabled on this actuator, so the action requiring approval was not performed.';
        }
        if (!this.windowCoordinatesAdvertised &&
            req.actions.some((x) => (0, computerOps_1.isPointerAction)(x) && x.windowId > 0)) {
            return 'ACTION_FAILED: window-scoped coordinates (window_id on a pointer action) are not available; nothing was performed.';
        }
        // MOVE (unless extended_window_pointer is advertised) and a SCROLL without
        // a point have no window form: their window_id would otherwise be ignored
        // and window points read as display points.
        if (req.actions.some((x) => x.windowId > 0 &&
            ((x.type === computer_payload_pb_1.ComputerActionType.MOVE &&
                !this.extendedWindowPointerAdvertised) ||
                (x.type === computer_payload_pb_1.ComputerActionType.SCROLL && !x.hasPoint)))) {
            return this.extendedWindowPointerAdvertised
                ? 'ACTION_FAILED: window_id is only for CLICK, DOUBLE_CLICK, TRIPLE_CLICK, RIGHT_CLICK, MIDDLE_CLICK, MOVE, DRAG and a SCROLL with a point; nothing was performed.'
                : 'ACTION_FAILED: window_id is only for CLICK, DOUBLE_CLICK, RIGHT_CLICK, DRAG and a SCROLL with a point; nothing was performed.';
        }
        if (req.requireApproval &&
            (0, parkedOps_1.normalizeLayer2ApprovalCategory)(req.requireApproval.category) ===
                'foreground') {
            if (clickRefs !== 1 || req.actions.length !== 1) {
                return 'ACTION_FAILED: a foreground step is one click_ref alone (no other actions in its batch); nothing was performed.';
            }
            if (!req.confirmationSupported) {
                return "ACTION_FAILED: a foreground step needs the user's confirmation, which this client can't ask for; nothing was performed.";
            }
        }
        return undefined;
    }
    backgroundTypeOn(info) {
        return (info.backgroundType === true &&
            this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION);
    }
    /**
     * Fail-closed per-action argument checks evaluated against the surface's
     * capability and bounds before any action executes.
     */
    actionArgsRefusal(req, info, forceForeground = false) {
        const extPtr = this.extendedWindowPointerOn(info);
        const bgOpenFile = this.backgroundOpenFileOn(info);
        const axMenu = this.axMenuOn(info);
        for (const a of req.actions) {
            if (a.filePath !== '' && a.type !== computer_payload_pb_1.ComputerActionType.OPEN_FILE) {
                return {
                    code: 'INVALID_ARGS',
                    text: 'INVALID_ARGS: file_path is only allowed on OPEN_FILE; nothing was performed.',
                };
            }
            if (a.menuPath.length > 0 && a.type !== computer_payload_pb_1.ComputerActionType.MENU) {
                return {
                    code: 'INVALID_ARGS',
                    text: 'INVALID_ARGS: menu_path is only allowed on MENU; nothing was performed.',
                };
            }
            if (a.type === computer_payload_pb_1.ComputerActionType.MENU) {
                if (!axMenu) {
                    if (axMenu !== this.axMenuAdvertised) {
                        void this.refreshHello();
                    }
                    return {
                        code: 'ACTION_NOT_SUPPORTED',
                        text: 'ACTION_NOT_SUPPORTED: ax_menu is not available on this computer; nothing was performed.',
                    };
                }
                const menuErr = (0, computerOps_1.menuActionArgsError)(a);
                if (menuErr) {
                    return {
                        code: 'INVALID_ARGS',
                        text: `INVALID_ARGS: ${menuErr}; nothing was performed.`,
                    };
                }
                const denied = (0, computerOps_1.deniedMenuBundleId)(a.app);
                if (denied) {
                    return {
                        code: 'APP_DENIED',
                        text: `APP_DENIED: ${denied} cannot be targeted by ax_menu; nothing was performed.`,
                    };
                }
            }
            if (a.type === computer_payload_pb_1.ComputerActionType.OPEN_FILE) {
                if (!bgOpenFile) {
                    return {
                        code: 'ACTION_NOT_SUPPORTED',
                        text: 'ACTION_NOT_SUPPORTED: open_file is not available on this computer; nothing was performed.',
                    };
                }
                const openErr = (0, computerOps_1.openFileActionArgsError)(a);
                if (openErr) {
                    return {
                        code: 'INVALID_ARGS',
                        text: `INVALID_ARGS: ${openErr}; nothing was performed.`,
                    };
                }
            }
            if ((a.type === computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK ||
                a.type === computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK) &&
                !extPtr) {
                return {
                    code: 'ACTION_NOT_SUPPORTED',
                    text: 'ACTION_NOT_SUPPORTED: triple_click and middle_click are not available on this computer; nothing was performed.',
                };
            }
            if (a.type === computer_payload_pb_1.ComputerActionType.MOVE && a.windowId > 0) {
                const fgWinMoveAllowed = (forceForeground || req.foreground) &&
                    info.windowCoordinates === true;
                if (!extPtr && !fgWinMoveAllowed) {
                    return {
                        code: 'ACTION_NOT_SUPPORTED',
                        text: 'ACTION_NOT_SUPPORTED: window-scoped move is not available on this computer; nothing was performed.',
                    };
                }
                if (!a.hasPoint ||
                    a.app.trim() === '' ||
                    !Number.isFinite(a.xPoints) ||
                    !Number.isFinite(a.yPoints) ||
                    !Number.isFinite(a.expectedWindowWidthPoints) ||
                    a.expectedWindowWidthPoints <= 0 ||
                    !Number.isFinite(a.expectedWindowHeightPoints) ||
                    a.expectedWindowHeightPoints <= 0) {
                    return {
                        code: 'INVALID_ARGS',
                        text: 'INVALID_ARGS: window-scoped move requires has_point, app, finite x/y, and positive expected window dimensions; nothing was performed.',
                    };
                }
            }
            if (a.holdMs > 0) {
                if (a.type !== computer_payload_pb_1.ComputerActionType.CLICK &&
                    a.type !== computer_payload_pb_1.ComputerActionType.DRAG &&
                    (a.type !== computer_payload_pb_1.ComputerActionType.MOVE || !(a.windowId > 0))) {
                    return {
                        code: 'INVALID_ARGS',
                        text: 'INVALID_ARGS: hold_ms is only allowed on CLICK, DRAG, and window-scoped MOVE (with window_id); nothing was performed.',
                    };
                }
                if (!extPtr) {
                    return {
                        code: 'ACTION_NOT_SUPPORTED',
                        text: 'ACTION_NOT_SUPPORTED: hold_ms is not available on this computer; nothing was performed.',
                    };
                }
                if (a.holdMs > computerOps_1.MAX_POINTER_HOLD_MS) {
                    return {
                        code: 'INVALID_ARGS',
                        text: `INVALID_ARGS: hold_ms ${a.holdMs} exceeds max ${computerOps_1.MAX_POINTER_HOLD_MS}; nothing was performed.`,
                    };
                }
            }
            if (a.viaPoints.length === 0) {
                continue;
            }
            if (a.type !== computer_payload_pb_1.ComputerActionType.DRAG) {
                return {
                    code: 'INVALID_ARGS',
                    text: 'INVALID_ARGS: via_points is only allowed on DRAG; nothing was performed.',
                };
            }
            if (info.dragWaypoints !== true) {
                return {
                    code: 'ACTION_NOT_SUPPORTED',
                    text: 'ACTION_NOT_SUPPORTED: drag via_points are not available on this computer; nothing was performed.',
                };
            }
            if (a.viaPoints.length > computerOps_1.MAX_DRAG_VIA_POINTS) {
                return {
                    code: 'INVALID_ARGS',
                    text: `INVALID_ARGS: drag via_points has ${a.viaPoints.length} entries (max ${computerOps_1.MAX_DRAG_VIA_POINTS}); nothing was performed.`,
                };
            }
            for (let idx = 0; idx < a.viaPoints.length; idx++) {
                const pt = a.viaPoints[idx];
                if (!Number.isFinite(pt.xPoints) || !Number.isFinite(pt.yPoints)) {
                    return {
                        code: 'INVALID_ARGS',
                        text: `INVALID_ARGS: drag via_points[${idx}] coordinates must be finite; nothing was performed.`,
                    };
                }
                if (a.windowId > 0) {
                    if (pt.xPoints < 0 ||
                        pt.yPoints < 0 ||
                        (a.expectedWindowWidthPoints > 0 &&
                            pt.xPoints >= a.expectedWindowWidthPoints) ||
                        (a.expectedWindowHeightPoints > 0 &&
                            pt.yPoints >= a.expectedWindowHeightPoints)) {
                        return {
                            code: 'INVALID_ARGS',
                            text: `INVALID_ARGS: drag via_points[${idx}] lies outside window ${a.windowId}; nothing was performed.`,
                        };
                    }
                }
            }
        }
        return undefined;
    }
    /**
     * Validates display-scoped drag `via_points` against the live main display
     * AFTER `geometryChanged()` so a shrunk display returns `GEOMETRY_CHANGED`
     * (with a fresh screenshot) instead of masking it with `INVALID_ARGS`.
     */
    viaDisplayBoundsRefusal(req, info) {
        if (info.mainDisplay.widthPoints <= 0 ||
            info.mainDisplay.heightPoints <= 0) {
            return undefined;
        }
        for (const a of req.actions) {
            if (a.type !== computer_payload_pb_1.ComputerActionType.DRAG || a.windowId > 0) {
                continue;
            }
            for (let idx = 0; idx < a.viaPoints.length; idx++) {
                const pt = a.viaPoints[idx];
                if (pt.xPoints < 0 ||
                    pt.yPoints < 0 ||
                    pt.xPoints >= info.mainDisplay.widthPoints ||
                    pt.yPoints >= info.mainDisplay.heightPoints) {
                    return {
                        code: 'INVALID_ARGS',
                        text: `INVALID_ARGS: drag via_points[${idx}] lies outside the main display; nothing was performed.`,
                    };
                }
            }
        }
        return undefined;
    }
    /** P0-3B: AX snapshot diffs are advertised (and served). */
    axDiffOn() {
        try {
            return this.opts.axDiff?.enabled() ?? false;
        }
        catch (_e) {
            return false;
        }
    }
    /** P0-3B: drops every AX baseline, so the next snapshot is full. */
    forceFullSnapshots(why) {
        this.axBaselines.clear();
        if (this.axDiffOn()) {
            this.log(`[ComputerActuator] AX baselines dropped (${why})`);
        }
    }
    /** Distinct `'always'` bundles without a conflicting non-`'always'` entry. */
    static consistentAlwaysBundles(entries) {
        const always = new Set();
        const nonAlways = new Set();
        for (const e of entries) {
            const b = e.bundleId.trim().toLowerCase();
            if (!b) {
                continue;
            }
            if (e.policy === 'always') {
                always.add(b);
            }
            else {
                nonAlways.add(b);
            }
        }
        for (const b of nonAlways) {
            always.delete(b);
        }
        return always;
    }
    /** P0-1A: the policies in force (none without the host hooks). */
    appPolicies() {
        if (!this.opts.appPolicy) {
            return [];
        }
        try {
            const entries = this.opts.appPolicy.entries();
            this.prevAlways ?? (this.prevAlways = ComputerActuatorHandler.consistentAlwaysBundles(entries));
            return entries;
        }
        catch (err) {
            this.log(`[ComputerActuator] app policies unreadable: ${String(err)}`);
            return [];
        }
    }
    revokeAllCarryOver() {
        for (const entry of this.inFlightCarryReplays) {
            entry.revoked = true;
        }
        this.carryOver.clearAll();
    }
    revokeActorCarryOver(actorId) {
        for (const entry of this.inFlightCarryReplays) {
            if (entry.actorId === actorId) {
                entry.revoked = true;
            }
        }
        this.carryOver.clear(actorId);
    }
    revokeOtherActorsCarryOver(exceptActorId) {
        this.carryOver.clearOthers(exceptActorId);
        for (const entry of this.inFlightCarryReplays) {
            if (entry.actorId !== exceptActorId) {
                entry.revoked = true;
            }
        }
    }
    revokeBundleCarryOver(bundleId, exceptActorId) {
        const norm = bundleId.trim().toLowerCase();
        if (!norm) {
            return;
        }
        this.carryOver.clearBundle(norm, exceptActorId);
        for (const entry of this.inFlightCarryReplays) {
            if (entry.actorId !== exceptActorId && entry.bundleId === norm) {
                entry.revoked = true;
            }
        }
    }
    /** Revokes all live confirmation carry-over leases when the host screen locks. */
    onScreenLocked() {
        this.opts.fgStageSticky?.noteUserTakeover?.();
        this.revokeAllCarryOver();
    }
    /**
     * P0-1A live revocation: the user changed a policy. Re-advertises the
     * Hello and drops parked ops on apps now set to Never.
     */
    onAppPoliciesChanged() {
        this.forceFullSnapshots('app policy changed');
        const blocked = new Set();
        const always = new Set();
        const revoked = new Set();
        let entriesReadable = true;
        let rawEntries = [];
        if (this.opts.appPolicy) {
            try {
                rawEntries = this.opts.appPolicy.entries();
            }
            catch (err) {
                entriesReadable = false;
                this.log(`[ComputerActuator] app policies unreadable: ${String(err)}`);
            }
        }
        for (const e of rawEntries) {
            const b = e.bundleId.trim().toLowerCase();
            if (!b) {
                continue;
            }
            if (e.policy === 'never') {
                blocked.add(b);
                revoked.add(b);
                this.revokeBundleCarryOver(b);
            }
            else if (e.policy === 'always') {
                always.add(b);
            }
            else {
                revoked.add(b);
            }
        }
        // Fail closed on duplicate conflicting entries (e.g. both `'always'` and
        // `'never'`/`'ask'` for the same bundle): any revoked bundle is excluded
        // from `always` and `this.prevAlways`.
        for (const b of revoked) {
            always.delete(b);
        }
        for (const b of this.prevAlways ?? []) {
            if (!always.has(b)) {
                revoked.add(b);
                this.revokeBundleCarryOver(b);
            }
        }
        this.prevAlways = entriesReadable ? always : undefined;
        for (const actorId of this.parked.actors()) {
            const op = this.parked.of(actorId);
            if (op && blocked.has(op.receipt.bundleId.toLowerCase())) {
                this.parked.discard(actorId, 'the user set its app to Never allow');
            }
        }
        const globalRevoke = !this.opts.appPolicy || !entriesReadable || !this.confirmationOn();
        this.opts.appPolicy?.onPoliciesEvaluated?.({
            revokedBundles: revoked,
            blockedBundles: blocked,
            alwaysBundles: always,
            globalRevoke,
        });
        void this.refreshHello();
    }
    /**
     * P0-1A: a top-level request's always-admitted apps are still "Always"
     * here and keep their identity, and none of its locked or escalated apps
     * is "Never". `foreground_always_bundle_ids` is only valid on foreground
     * requests. Undefined: admitted.
     */
    async admissionFailure(req, sets) {
        const blockedLock = req.lockedBundleIds.find((b) => sets.blocked.has(b.toLowerCase())) ??
            [...sets.foregroundAdmitted].find((b) => sets.blocked.has(b));
        if (blockedLock) {
            return {
                code: 'APP_BLOCKED_BY_USER',
                text: appAdmission_1.ADMISSION_TEXT.blocked(blockedLock),
            };
        }
        if (sets.foregroundAdmitted.size > 0 && !req.foreground) {
            return {
                code: 'FOREGROUND_NOT_DECLARED',
                text: appAdmission_1.ADMISSION_TEXT.foregroundAlwaysRequiresForeground(),
            };
        }
        if (!this.confirmationOn()) {
            const unconfirmed = [...sets.admitted][0] ?? [...sets.foregroundAdmitted][0];
            if (unconfirmed) {
                return {
                    code: 'APP_NEEDS_PERMISSION',
                    text: appAdmission_1.ADMISSION_TEXT.notAlways(unconfirmed),
                };
            }
        }
        const notAlwaysApp = sets.notAlways[0] ?? sets.foregroundNotAlways[0];
        if (notAlwaysApp) {
            return {
                code: 'APP_NEEDS_PERMISSION',
                text: appAdmission_1.ADMISSION_TEXT.notAlways(notAlwaysApp),
            };
        }
        const hooks = this.opts.appPolicy;
        const verifiedApps = new Set([
            ...sets.admitted,
            ...sets.foregroundAdmitted,
        ]);
        for (const b of verifiedApps) {
            let check;
            try {
                check = hooks ? await hooks.verifyIdentity(b) : 'unverified';
            }
            catch (_e) {
                check = 'unverified';
            }
            if (check === 'changed') {
                this.log(`[ComputerActuator] ${b}: code identity changed; dropping its Always allow`);
                try {
                    hooks?.onIdentityChanged?.(b);
                }
                catch (_e) {
                    // The refusal stands either way.
                }
                return {
                    code: 'APP_IDENTITY_CHANGED',
                    text: appAdmission_1.ADMISSION_TEXT.identityChanged(b),
                };
            }
            if (check !== 'ok') {
                return {
                    code: 'APP_NEEDS_PERMISSION',
                    text: appAdmission_1.ADMISSION_TEXT.unverified(b),
                };
            }
        }
        return undefined;
    }
    /**
     * Fails closed after `describe()` if Always admissions arrived while the
     * connected surface does not advertise `sensitiveGate` (or confirmation
     * turned off mid-flight), and refreshes Hello if the capability dropped.
     */
    confirmationMissingForAlways(sets, info) {
        const unconfirmed = [...sets.admitted][0] ?? [...sets.foregroundAdmitted][0];
        if (!unconfirmed || this.confirmationAdvertised(info)) {
            return undefined;
        }
        void this.refreshHello();
        return {
            code: 'APP_NEEDS_PERMISSION',
            text: appAdmission_1.ADMISSION_TEXT.notAlways(unconfirmed),
        };
    }
    /** Records bookkeeping usage for verified Always-admitted bundles. */
    noteAlwaysAppsUsed(sets) {
        const hooks = this.opts.appPolicy;
        if (!hooks?.onUsed) {
            return;
        }
        const verifiedApps = new Set([
            ...sets.admitted,
            ...sets.foregroundAdmitted,
        ]);
        for (const b of verifiedApps) {
            try {
                hooks.onUsed(b);
            }
            catch (_e) {
                // Bookkeeping only.
            }
        }
    }
    /**
     * P0-1B is advertised only with a surface that honors the gate: an older
     * helper would ignore it (its gated calls fail GATE_UNSUPPORTED instead).
     */
    confirmationAdvertised(info) {
        return this.confirmationOn() && info.sensitiveGate === true;
    }
    /** P0-1B is on: the host gave the hooks and hasn't turned it off. */
    confirmationOn() {
        const c = this.opts.confirmation;
        return !!c && (c.enabled?.() ?? true);
    }
    scriptAvailable() {
        const r = this.opts.script;
        return !!r && (r.available?.() ?? true);
    }
    /** Whether `run` is fenced: paused, its agent stopped, or abandoned. */
    scriptFenced(run) {
        return this.isPaused(run) || this.isStopped(run) || this.isAbandoned(run);
    }
    abortFencedScripts() {
        for (const [ac, run] of this.scriptRuns) {
            if (!ac.signal.aborted && this.scriptFenced(run)) {
                ac.abort();
            }
        }
    }
    isAbandoned(run) {
        return !!run && (run.abandoned || run.ctx.abandoned);
    }
    abandon(run, reason) {
        if (run.abandoned) {
            return;
        }
        run.abandoned = true;
        this.log(`[ComputerActuator] abandoning ${run.requestId}: ${reason}`);
        if (this.currents.get(run.actor.id) === run) {
            // Discard any op this in-flight run parked (never touch a parked op
            // after execute() already returned NEEDS_CONFIRMATION and the LS
            // dispatched a parked_op follow-up).
            this.revokeActorCarryOver(run.actor.id);
            this.parked.discard(run.actor.id, `abandoned: ${reason}`);
            // Out-of-band: also stops a primitive that is already running (only
            // this agent's on a multi-agent surface).
            this.abortFor(run);
        }
    }
    /** Fences the surface for `run`'s agent (the whole surface if single). */
    abortFor(run) {
        run.actorAborted = true;
        this.markPendingHeldStageTeardown(run.actor.id);
        if (this.multi) {
            this.driver.abort({ actorId: run.actor.id });
        }
        else {
            this.driver.abort();
        }
        // An abandoned run no longer counts as agent activity.
        this.syncArm();
        this.pushState();
    }
    /** The user stopped or took over `run`'s agent (its batches are refused). */
    isStopped(run) {
        return (!!run &&
            (run.agentFence !== undefined ||
                this.stoppedActors.has(run.actor.id) ||
                this.pausedActors.has(run.actor.id)));
    }
    /**
     * What a stopped, taken-over, or paused agent's batch says. Per-agent
     * takeover returns AGENT_STOPPED (never USER_TAKEOVER, which trips the LS's
     * whole-actuator ObserveBatchTakeover pause without an unscoped USER_RESUME).
     */
    agentFenceResult(run) {
        if (run &&
            run.agentFence !== 'stopped' &&
            (run.agentFence === 'takeover' || this.takenOverActors.has(run.actor.id))) {
            return { code: 'AGENT_STOPPED', text: computerOps_1.ERR_TEXT.AGENT_TAKEN_OVER };
        }
        const stopped = !run ||
            run.agentFence === 'stopped' ||
            this.stoppedActors.has(run.actor.id);
        const paused = !!run &&
            (run.agentFence === 'paused' || this.pausedActors.has(run.actor.id));
        return !stopped && paused
            ? { code: 'AGENT_PAUSED', text: computerOps_1.ERR_TEXT.AGENT_PAUSED }
            : { code: 'AGENT_STOPPED', text: computerOps_1.ERR_TEXT.AGENT_STOPPED };
    }
    abandonAll(reason) {
        for (const run of [...this.runs.values(), ...this.readOnlyRuns]) {
            this.abandon(run, reason);
        }
    }
    /**
     * Sends a status report. Resolves once the SDK delivered it (or, while
     * disconnected, remembered it for the next Subscribe). Never rejects.
     *
     * TODO(b/587650851): the vendored ActuatorClient.reportStatus logs and
     * swallows an RPC error while the stream stays up, so a report can be lost
     * without a stream change; surface or retry it in the SDK, then here.
     */
    report(r) {
        if (!this.reg) {
            return Promise.resolve();
        }
        const p = this.reg
            .reportStatus({
            ...r,
            rootConversationId: '', // computer scope is the whole actuator
            detail: (0, computerOps_1.truncateUtf8)(r.detail ?? '', 256),
        })
            .catch((err) => {
            this.log(`[ComputerActuator] reportStatus failed: ${String(err)}`);
        });
        this.lastReport = p;
        return p;
    }
    /**
     * Sends a status report scoped to one agent (`scope` = its cascade id,
     * never ''): the per-agent pause contract. Never rejects.
     */
    reportScoped(r, scope) {
        if (!this.reg || !scope) {
            return Promise.resolve();
        }
        const p = this.reg
            .reportStatus({
            ...r,
            rootConversationId: scope,
            detail: (0, computerOps_1.truncateUtf8)(r.detail ?? '', 256),
        })
            .catch((err) => {
            this.log(`[ComputerActuator] reportStatus failed: ${String(err)}`);
        });
        this.lastReport = p;
        return p;
    }
    /** Executes one request and fulfills it exactly once. Never throws. */
    async serve(req, run) {
        let out;
        this.currents.set(run.actor.id, run);
        const isFgReq = !req.payload.parkedOp &&
            (req.payload.foreground ||
                (0, computerOps_1.isForegroundBatch)(req.payload, this.backgroundWindowPointerAdvertised || !req.payload.foreground));
        // P0-1B: any non-parked, non-precheck request of the agent drops its parked
        // op. Pure read-only resolve_apps prechecks never mutate, park, or touch focus.
        const isReadOnlyResolveApps = req.payload.resolveApps.length > 0 &&
            !req.payload.parkedOp &&
            !req.payload.script &&
            req.payload.actions.length === 0 &&
            !req.payload.requireApproval &&
            !req.payload.hardConfirmationOnly &&
            !req.payload.foreground &&
            !req.payload.captureAfter &&
            !req.payload.axSnapshotAfter;
        if (!req.payload.parkedOp && !isReadOnlyResolveApps) {
            const cur = this.fgSessions.get(run.actor.id);
            if (cur) {
                cur.parked = false;
            }
            this.parked.discard(run.actor.id, 'another request of the agent');
        }
        let caughtExecError = false;
        try {
            if (!this.isAbandoned(run) &&
                !this.isPaused(run) &&
                !this.isStopped(run)) {
                // Lift a fence left by an abandoned predecessor (of this agent, on a
                // multi-agent surface). A takeover event in flight is processed
                // before this resolves, so `paused` is re-checked inside execute.
                await (this.multi
                    ? this.driver.clearAbort({ actorId: run.actor.id })
                    : this.driver.clearAbort());
            }
            out = await this.execute(req.payload, run);
        }
        catch (err) {
            caughtExecError = true;
            // A pause or this agent's stop / takeover that landed meanwhile wins
            // over the failure (e.g. clearAbort or describe rejecting): the LS
            // releases a stopped agent only on AGENT_STOPPED.
            const fence = this.isPaused(run)
                ? this.pausedResult(run)
                : this.isStopped(run)
                    ? this.agentFenceResult(run)
                    : { code: 'ACTION_FAILED', text: `ACTION_FAILED: ${String(err)}` };
            const result = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, {
                ok: false,
                errorCode: fence.code,
                error: fence.text,
            });
            if (req.payload.script) {
                result.failedOp = this.fallbackScriptFailedOp(req.payload, result);
            }
            out = { result };
        }
        // The batch is over: keep the foreground burst session held with no idle
        // teardown timer across consecutive foreground batches. Dropped without
        // restore on takeover, Stop, or fence (and on terminal errors while a
        // side-by-side stage is held, so the split stays open until Exit split).
        if (this.currents.get(run.actor.id) === run) {
            this.currents.delete(run.actor.id);
        }
        if (this.isPaused(run) ||
            this.isStopped(run) ||
            out.result.errorCode === 'USER_TAKEOVER') {
            this.clearHeldStagePendingRestore(run.actor.id, run.rootConversationId || undefined);
            this.dropFgSession(run.actor.id);
        }
        else if (this.isAbandoned(run) ||
            caughtExecError ||
            (!out.result.ok &&
                !out.result.confirmation &&
                TERMINAL_FG_ERROR_CODES.has(out.result.errorCode))) {
            if (this.isFgStageHeld()) {
                this.revokeActorCarryOver(run.actor.id);
                const heldSessions = this.takeFgSessionsForTeardown(run.actor.id);
                for (const hs of heldSessions) {
                    this.stashHeldStagePendingRestore({
                        ...hs,
                        ...(run.actorAborted ? { teardown: true } : {}),
                    });
                }
                this.syncArm();
                this.pushState();
            }
            else {
                await this.teardownFgSession(run.actor.id);
            }
        }
        else if (!out.result.confirmation && run.fgStageExitRequested) {
            await this.flushFgSession(run.actor.id, true);
            if (this.foregroundActors.delete(run.actor.id)) {
                const row = this.agents.get(run.actor.id);
                if (row && row.mode === 'foreground') {
                    row.mode = 'background';
                }
                this.syncArm();
                this.pushState();
            }
        }
        else if (!out.result.confirmation && run.fgUsed && run.fgSession) {
            this.holdFgSession(run.actor.id, run.fgSession, run.actor, undefined, run.rootConversationId);
        }
        const droppedStickyFg = !out.result.confirmation &&
            isFgReq &&
            !run.fgUsed &&
            !this.fgSessions.has(run.actor.id) &&
            (this.fgRestoreOn ||
                (!req.payload.script &&
                    !req.payload.actions.some((a) => a.type !== computer_payload_pb_1.ComputerActionType.SCREENSHOT &&
                        a.type !== computer_payload_pb_1.ComputerActionType.WAIT &&
                        ((0, computerOps_1.isForegroundAction)(a, this.backgroundWindowPointerAdvertised ||
                            !req.payload.foreground) ||
                            (req.payload.foreground && (0, computerOps_1.isBackgroundWindowPointerAction)(a)))))) &&
            this.foregroundActors.delete(run.actor.id);
        if (this.pointerHolder === run) {
            this.pointerHolder = undefined;
        }
        // Fence and set `paused = true` before pushing state for a dropped sticky
        // FG actor (or deferred active-FG leave) so `appLock.sync()` sees
        // `heldOnly: true` and cannot re-tile an untiled Hub window during a
        // `USER_TAKEOVER`.
        if (this.shouldTriggerTakeover(run, out)) {
            this.opts.fgStageSticky?.noteUserTakeover?.(run.rootConversationId);
            run.deferredFgPush = false;
            void this.userStop(actuator_pb_1.ActuatorStatus.USER_TAKEOVER, 'the surface reported a takeover during the batch');
        }
        const flushDeferredFgPush = run.deferredFgPush === true;
        run.deferredFgPush = false;
        if (droppedStickyFg) {
            // Foreground batches/scripts that never touched a front app or opened an
            // fgSession (e.g. policy-denied FOCUS_APP or no-op foreground script):
            // drop sticky foregroundActors + disarm so indicator and takeover don't leak.
            this.syncArm();
            this.pushState();
        }
        else if (flushDeferredFgPush) {
            this.pushState();
        }
        if (out.result.errorCode === 'USER_TAKEOVER' ||
            out.result.errorCode === 'AGENT_PAUSED' ||
            this.isPaused(run) ||
            // A per-agent takeover or Stop (the tile, the card, the app lock):
            // its scoped USER_TAKEOVER / USER_STOP must reach the LS first too,
            // e.g. before a parked op's PARKED_OP_UNAVAILABLE, else the LS reads
            // that resolution as the user's sensitive-action denial.
            run.agentFence !== undefined ||
            this.pausedActors.has(run.actor.id) ||
            this.stoppedActors.has(run.actor.id)) {
            // ReportStatus(USER_TAKEOVER/STOP) must reach the LS before this
            // Fulfill, so its takeover count has moved when the result arrives.
            // The SDK sends reports in order but doesn't order a Fulfill after them.
            await this.lastReport;
        }
        let outcome;
        try {
            if (this.isAbandoned(run) &&
                !this.isPaused(run) &&
                !this.isStopped(run)) {
                this.revokeActorCarryOver(run.actor.id);
                if (out.result.confirmation) {
                    out.result.confirmation = undefined;
                    this.parked.discard(run.actor.id, 'abandoned before fulfill');
                }
                // The LS already released this request; a paused (or stopped) run
                // always fulfills its pause result (USER_TAKEOVER / USER_STOP /
                // AGENT_STOPPED) instead.
                this.log(`[ComputerActuator] ${req.requestId} abandoned (${out.result.error})`);
                outcome = await run.ctx.fail(actuator_pb_1.ActuatorErrorCode.ABANDONED, computerOps_1.ERR_TEXT.ABANDONED);
            }
            else {
                outcome = await run.ctx.fulfill(out.result, 
                // Blob 0 is the final frame when there is one; the script's
                // screenshots follow (from blob 0 without a frame).
                [...(out.blob ? [out.blob] : []), ...(out.extraBlobs ?? [])]);
                if (this.opts.onBrowserDenied &&
                    !isReadOnlyResolveApps &&
                    (!req.payload.parkedOp ||
                        req.payload.parkedOp.disposition ===
                            computer_payload_pb_1.ComputerParkedOp_Disposition.EXECUTE) &&
                    !this.runInactiveOnStream(run) &&
                    !this.isPaused(run) &&
                    !this.isStopped(run) &&
                    !this.isAbandoned(run) &&
                    (!outcome || outcome.status === 'delivered')) {
                    this.maybeNotifyBrowserDenied(req, run, out.result);
                }
            }
            if (outcome && outcome.status !== 'delivered') {
                this.log(`[ComputerActuator] Fulfill ${req.requestId}: ${JSON.stringify(outcome)}`);
            }
        }
        catch (err) {
            this.log(`[ComputerActuator] Fulfill ${req.requestId} failed: ${String(err)}`);
        }
    }
    shouldTriggerTakeover(run, out) {
        return (out.result.errorCode === 'USER_TAKEOVER' &&
            !this.isPaused(run) &&
            !this.isStopped(run) &&
            !this.isAbandoned(run));
    }
    shouldDeferTakeoverPush(run, out) {
        return Boolean(run &&
            out &&
            this.currents.get(run.actor.id) === run &&
            this.shouldTriggerTakeover(run, out));
    }
    /**
     * Runs a request through the driver and builds the result. `script` marks a
     * script's one-action call (Zone B): the surface description is reused, a
     * failure carries the surface's finer reason, and no `done` activity or
     * focused-app read follows it.
     */
    async execute(req, run, script, 
    /** P0-1B: an approved parked op: run only if this still matches. */
    approved) {
        const activeFg = { actorId: '' };
        const prevActiveFg = run?.activeFg;
        if (run && !script) {
            run.activeFg = activeFg;
        }
        let out;
        try {
            out = await this.executeImpl(req, run, script, approved, activeFg);
            if (out.result.ok) {
                out.result.failedOp = undefined;
            }
            else if (req.script && !script && !out.result.failedOp) {
                out.result.failedOp = this.fallbackScriptFailedOp(req, out.result);
            }
            return out;
        }
        finally {
            if (run && !script) {
                run.activeFg = prevActiveFg;
            }
            if (activeFg.actorId) {
                // Defer `pushState()` when `serve()` is about to call
                // `userStop(USER_TAKEOVER)` so `appLock.sync()` runs only after
                // `paused = true` (never re-tiling an untiled Hub window mid-takeover).
                // Track skipped pushes on `run` so `executeScript()` / `serve()` flushes
                // them if an outer script or request does not trigger `userStop`.
                const deferTakeoverPush = this.shouldDeferTakeoverPush(run, out);
                if (this.leaveActiveForeground(activeFg.actorId, !deferTakeoverPush) &&
                    run) {
                    run.deferredFgPush = true;
                }
            }
        }
    }
    /**
     * Executes a strictly read-only pre-consent `ComputerRequest.resolveApps`
     * lookup (Hello `app_precheck = 22`). Validates mutual exclusion and query
     * bounds (1..16 x 1..256 UTF-8 bytes, no control chars), fails closed with
     * `ACTION_NOT_SUPPORTED` when unavailable/downgraded, overlays Hub `Never`
     * policies (`DENIED > BLOCKED_BY_USER > FOUND > HOSTED_BY_DENIED > NOT_FOUND`),
     * and populates up to 5 non-denied, non-Never `runningAppCandidates` only
     * when at least one query resolves to `NOT_FOUND` (zero window titles, paths,
     * or PIDs).
     */
    /** Serves a pure read-only `resolve_apps` precheck with zero host/session side effects. */
    async serveReadOnlyResolveApps(req, run) {
        let out;
        try {
            out = await this.executeResolveApps(req.payload, run);
        }
        catch (err) {
            const fence = this.isPaused(run)
                ? this.pausedResult(run)
                : this.isStopped(run)
                    ? this.agentFenceResult(run)
                    : { code: 'ACTION_FAILED', text: `ACTION_FAILED: ${String(err)}` };
            out = {
                result: (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, {
                    ok: false,
                    errorCode: fence.code,
                    error: fence.text,
                }),
            };
        }
        const pausedOrStopped = this.isPaused(run) || this.isStopped(run);
        if (pausedOrStopped) {
            await this.lastReport;
        }
        try {
            if (this.isAbandoned(run) && !pausedOrStopped) {
                await run.ctx.fail(actuator_pb_1.ActuatorErrorCode.ABANDONED, computerOps_1.ERR_TEXT.ABANDONED);
            }
            else {
                await run.ctx.fulfill(out.result);
            }
        }
        catch (err) {
            this.log(`[ComputerActuator] request ${req.requestId}: ${String(err)}`);
        }
    }
    async executeResolveApps(req, run) {
        const result = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, { ok: true });
        const failPrecheck = (code, text) => {
            result.ok = false;
            result.errorCode = code;
            result.error = text;
            return { result };
        };
        if (this.isPaused(run)) {
            const p = this.pausedResult(run);
            return failPrecheck(p.code, p.text);
        }
        if (this.isStopped(run)) {
            const f = this.agentFenceResult(run);
            return failPrecheck(f.code, f.text);
        }
        if (this.isAbandoned(run)) {
            return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
        }
        // Strict read-only mutual exclusion with any mutating/capturing/parked field.
        if (req.actions.length > 0 ||
            !!req.script ||
            !!req.parkedOp ||
            !!req.requireApproval ||
            req.hardConfirmationOnly ||
            req.foreground ||
            req.captureAfter ||
            req.axSnapshotAfter) {
            return failPrecheck('INVALID_ARGS', 'INVALID_ARGS: resolve_apps is read-only and cannot be combined with actions, script, parked_op, require_approval, hard_confirmation_only, foreground, capture_after, or ax_snapshot_after.');
        }
        if (req.resolveApps.length < 1 || req.resolveApps.length > 16) {
            return failPrecheck('INVALID_ARGS', 'INVALID_ARGS: resolve_apps must contain 1..16 queries.');
        }
        const utf8 = new TextEncoder();
        for (const q of req.resolveApps) {
            const byteLen = utf8.encode(q).length;
            if (byteLen < 1 || byteLen > 256) {
                return failPrecheck('INVALID_ARGS', 'INVALID_ARGS: each resolve_apps query must be 1..256 UTF-8 bytes.');
            }
            let hasControl = false;
            for (let i = 0; i < q.length; i++) {
                const c = q.charCodeAt(i);
                if (c <= 0x1f ||
                    c === 0x7f ||
                    (c >= 0x80 && c <= 0x9f) ||
                    c === 0x2028 ||
                    c === 0x2029) {
                    hasControl = true;
                    break;
                }
            }
            if (hasControl) {
                return failPrecheck('INVALID_ARGS', 'INVALID_ARGS: resolve_apps queries must not contain control characters.');
            }
            if (q.trim().length === 0) {
                return failPrecheck('INVALID_ARGS', 'INVALID_ARGS: resolve_apps queries must not be blank.');
            }
        }
        const info = await this.driver.describe();
        const bg = (0, driver_1.supportsBackground)(this.driver) ? this.driver : undefined;
        const available = this.appPrecheckOn(info);
        if (available !== this.appPrecheckAdvertised) {
            void this.refreshHello();
        }
        if (!available || !bg?.resolveApps) {
            return failPrecheck('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: app_precheck (resolve_apps) is not available on this computer.');
        }
        // Re-check fences after `describe()`.
        if (this.isPaused(run)) {
            const p = this.pausedResult(run);
            return failPrecheck(p.code, p.text);
        }
        if (this.isStopped(run)) {
            const f = this.agentFenceResult(run);
            return failPrecheck(f.code, f.text);
        }
        if (this.isAbandoned(run)) {
            return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
        }
        const policies = this.appPolicies();
        const neverByBundle = new Map();
        const sessionAllowedLower = new Set(req.allowedBundleIds
            .map((id) => id.trim().toLowerCase())
            .filter((id) => id.length > 0));
        const alwaysCanonByLower = new Map();
        for (const entry of policies) {
            if (!entry.bundleId) {
                continue;
            }
            const low = entry.bundleId.toLowerCase();
            if (entry.policy === 'never') {
                neverByBundle.set(low, entry);
                sessionAllowedLower.delete(low);
                alwaysCanonByLower.delete(low);
            }
            else if (entry.policy === 'always') {
                alwaysCanonByLower.set(low, entry.bundleId);
            }
        }
        const blockedAppIds = [...neverByBundle.keys()];
        const consentedLower = new Set(sessionAllowedLower);
        const hooks = this.opts.appPolicy;
        const canVerifyAlways = alwaysCanonByLower.size > 0 &&
            Boolean(hooks) &&
            this.confirmationAdvertised(info);
        let batch;
        try {
            batch = await bg.resolveApps(req.resolveApps, {
                blockedAppIds,
                ...(consentedLower.size > 0
                    ? {
                        includeRunningCandidates: true,
                        consentedBundleIds: [...consentedLower],
                    }
                    : {}),
            });
        }
        catch (err) {
            if (this.isPaused(run)) {
                const p = this.pausedResult(run);
                return failPrecheck(p.code, p.text);
            }
            if (this.isStopped(run)) {
                const f = this.agentFenceResult(run);
                return failPrecheck(f.code, f.text);
            }
            if (this.isAbandoned(run)) {
                return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
            }
            if (err instanceof driver_1.ComputerDriverError) {
                return failPrecheck(err.code, err.message);
            }
            const msg = err instanceof Error ? err.message : String(err);
            return failPrecheck('ACTION_FAILED', `ACTION_FAILED: ${msg}`);
        }
        // Re-check global/per-actor fences immediately after the concurrent
        // read-only helper call returns (`resolve_apps` is not cut by `abort()`).
        if (this.isPaused(run)) {
            const p = this.pausedResult(run);
            return failPrecheck(p.code, p.text);
        }
        if (this.isStopped(run)) {
            const f = this.agentFenceResult(run);
            return failPrecheck(f.code, f.text);
        }
        if (this.isAbandoned(run)) {
            return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
        }
        const toProtoStatus = (s) => {
            switch (s) {
                case 'found':
                    return computer_payload_pb_1.ComputerResolvedApp_Status.FOUND;
                case 'denied':
                    return computer_payload_pb_1.ComputerResolvedApp_Status.DENIED;
                case 'blocked_by_user':
                    return computer_payload_pb_1.ComputerResolvedApp_Status.BLOCKED_BY_USER;
                case 'hosted_by_denied':
                    return computer_payload_pb_1.ComputerResolvedApp_Status.HOSTED_BY_DENIED;
                case 'not_found':
                default:
                    return computer_payload_pb_1.ComputerResolvedApp_Status.NOT_FOUND;
            }
        };
        let anyNotFound = false;
        result.resolvedApps = req.resolveApps.map((query, idx) => {
            const row = batch.resolvedApps[idx];
            let status = row?.status ?? 'not_found';
            let bundleId = status === 'not_found' ? '' : (row?.bundleId ?? '').trim();
            let appName = status === 'not_found' ? '' : (row?.appName ?? '').trim();
            // Enforce Hub Never-policy overlay without overriding hard DENIED.
            if (status === 'found' &&
                bundleId &&
                neverByBundle.has(bundleId.toLowerCase())) {
                status = 'blocked_by_user';
            }
            else if (status === 'not_found') {
                const qTrim = query.trim().toLowerCase();
                const neverHit = qTrim.includes('.') && !qTrim.includes(' ')
                    ? neverByBundle.get(qTrim)
                    : undefined;
                if (neverHit) {
                    status = 'blocked_by_user';
                    bundleId = neverHit.bundleId;
                    appName = neverHit.names[0] || neverHit.bundleId;
                }
            }
            if (status === 'not_found') {
                anyNotFound = true;
                bundleId = '';
                appName = '';
            }
            return (0, protobuf_1.create)(computer_payload_pb_1.ComputerResolvedAppSchema, {
                query,
                status: toProtoStatus(status),
                bundleId,
                appName,
            });
        });
        // Only surface running-app candidates the user has already consented to
        // (`allowedBundleIds` or verified `Always` policy); pre-consent lookups
        // stay strictly scoped to the queried apps' statuses.
        // Verify `always` policies concurrently ONLY when at least one query is
        // `NOT_FOUND` and Layer 1 confirmation is advertised (aligning with
        // `admissionFailure` while keeping all-`FOUND` prechecks zero-I/O).
        if (anyNotFound && canVerifyAlways && hooks) {
            const toVerify = [...alwaysCanonByLower.entries()].filter(([low]) => !consentedLower.has(low));
            let addedAlways = false;
            if (toVerify.length > 0) {
                const checks = await Promise.all(toVerify.map(async ([low, canon]) => {
                    try {
                        return (await hooks.verifyIdentity(canon)) === 'ok'
                            ? low
                            : undefined;
                    }
                    catch {
                        return undefined;
                    }
                }));
                for (const okLow of checks) {
                    if (okLow) {
                        consentedLower.add(okLow);
                        addedAlways = true;
                    }
                }
                if (this.isPaused(run)) {
                    const p = this.pausedResult(run);
                    return failPrecheck(p.code, p.text);
                }
                if (this.isStopped(run)) {
                    const f = this.agentFenceResult(run);
                    return failPrecheck(f.code, f.text);
                }
                if (this.isAbandoned(run)) {
                    return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
                }
            }
            if (addedAlways) {
                const firstMissing = req.resolveApps.find((_, idx) => result.resolvedApps[idx]?.status ===
                    computer_payload_pb_1.ComputerResolvedApp_Status.NOT_FOUND);
                if (firstMissing !== undefined) {
                    try {
                        const candBatch = await bg.resolveApps([firstMissing], {
                            blockedAppIds,
                            includeRunningCandidates: true,
                            consentedBundleIds: [...consentedLower],
                        });
                        batch = { ...batch, runningCandidates: candBatch.runningCandidates };
                    }
                    catch {
                        // Keep primary statuses intact; fail closed to empty candidates.
                    }
                    if (this.isPaused(run)) {
                        const p = this.pausedResult(run);
                        return failPrecheck(p.code, p.text);
                    }
                    if (this.isStopped(run)) {
                        const f = this.agentFenceResult(run);
                        return failPrecheck(f.code, f.text);
                    }
                    if (this.isAbandoned(run)) {
                        return failPrecheck('ABANDONED', computerOps_1.ERR_TEXT.ABANDONED);
                    }
                }
            }
        }
        if (anyNotFound && consentedLower.size > 0) {
            const seen = new Set();
            const cands = [];
            for (const c of batch.runningCandidates) {
                if (cands.length >= 5) {
                    break;
                }
                const bundleId = (c.bundleId ?? '').trim();
                const appName = (c.appName ?? '').trim();
                if (!bundleId || !appName) {
                    continue;
                }
                const low = bundleId.toLowerCase();
                if (!consentedLower.has(low) ||
                    neverByBundle.has(low) ||
                    seen.has(low)) {
                    continue;
                }
                seen.add(low);
                cands.push((0, protobuf_1.create)(computer_payload_pb_1.ComputerRunningAppCandidateSchema, { bundleId, appName }));
            }
            result.runningAppCandidates = cands;
        }
        else {
            result.runningAppCandidates = [];
        }
        return { result };
    }
    /** Re-reads persistent app policies for `req` so mid-flight Never/Always flips apply. */
    currentAdmissionSets(req) {
        return (0, appAdmission_1.admissionSetsOf)({
            entries: this.appPolicies(),
            lockedBundleIds: req.lockedBundleIds,
            alwaysAdmittedBundleIds: req.alwaysAdmittedBundleIds,
            foregroundAlwaysBundleIds: req.foregroundAlwaysBundleIds,
        });
    }
    /**
     * Seeds a trailing background target app when a script ran no app-targeted
     * ops (e.g. a pre-op JS error): only when `!req.foreground` and
     * `allowedBundleIds` holds a single valid app ID that is neither
     * `Never`-blocked, revoked from `Always`, nor in Layer 2's hard-denied /
     * browser list. The trailing capture/snapshot still runs through `execute()`
     * so admission, confinement (including L3 OS-specific denylists), and URL
     * policy checks apply unchanged.
     */
    seedSingleAllowedBgApp(req) {
        if (req.foreground || req.allowedBundleIds.length !== 1) {
            return '';
        }
        const raw = req.allowedBundleIds[0];
        if (typeof raw !== 'string' || !raw || sanitizeAppId(raw) !== raw) {
            return '';
        }
        const lower = raw.toLowerCase();
        const sets = this.currentAdmissionSets(req);
        if (sets.blocked.has(lower) || sets.notAlways.includes(lower)) {
            return '';
        }
        if ((0, computerOps_1.deniedMenuBundleId)(raw)) {
            return '';
        }
        return raw;
    }
    /** Builds a pre-op `failed_op` fallback for any `!ok` script request (never throws). */
    fallbackScriptFailedOp(req, result) {
        let app = '';
        try {
            app = this.seedSingleAllowedBgApp(req);
        }
        catch (_e) {
            app = '';
        }
        return sanitizeFailedOp({
            seq: 0,
            method: 'script',
            app,
            target: '',
            errorCode: result.errorCode || 'ACTION_FAILED',
            message: result.error,
        });
    }
    /**
     * Classifies whether an occluded-source-frozen escalation on `appId` is
     * blocked by a user Never policy (`'blocked'`), eligible for
     * `FOREGROUND_STEP` (`'foreground'`), or must downgrade to `'ask_user'`
     * (no foreground confirmation support, unresolved non-bundle-ID name, target
     * outside the request's allowed bundle set, background-only Always admission
     * without verified foreground consent, or an unheld bundle lock).
     */
    occludedFreezeFallback(appId, req, sets, locked, allowedBundleIds = req.allowedBundleIds) {
        const b = appId.trim().toLowerCase();
        if (b && sets.blocked.has(b)) {
            return 'blocked';
        }
        if (!(this.foregroundStepAdvertised && req.confirmationSupported)) {
            return 'ask_user';
        }
        if (!isCarryRevokeBundleId(b)) {
            return 'ask_user';
        }
        const fgNotAlways = new Set(sets.foregroundNotAlways);
        const hasVerifiedFgAlways = sets.foregroundAdmitted.has(b) && !fgNotAlways.has(b);
        const allowedLower = new Set();
        for (const id of allowedBundleIds) {
            const norm = id.trim().toLowerCase();
            if (norm) {
                allowedLower.add(norm);
            }
        }
        for (const id of sets.admitted) {
            allowedLower.add(id);
        }
        for (const id of sets.foregroundAdmitted) {
            if (!fgNotAlways.has(id)) {
                allowedLower.add(id);
            }
        }
        if (!allowedLower.has(b)) {
            return 'ask_user';
        }
        if (sets.admitted.has(b) && !hasVerifiedFgAlways) {
            return 'ask_user';
        }
        if (locked.size > 0 && !locked.has(b)) {
            return 'ask_user';
        }
        return 'foreground';
    }
    async executeImpl(req, run, script, approved, activeFg) {
        if (req.parkedOp && !script && !approved && req.resolveApps.length === 0) {
            return this.resolveParked(req, run);
        }
        if (req.resolveApps.length > 0 && !script && !approved) {
            return this.executeResolveApps(req, run);
        }
        const hardOnly = Boolean(req.hardConfirmationOnly &&
            req.confirmationSupported &&
            !req.readOnly &&
            !req.parkedOp);
        const result = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, { ok: true });
        const out = { result };
        const fail = (code, text) => {
            result.ok = false;
            result.errorCode = code;
            result.error = text;
            if (code !== 'NEEDS_CONFIRMATION' && result.confirmation) {
                result.confirmation = undefined;
                if (run) {
                    this.parked.discard(run.actor.id, code);
                }
            }
        };
        if (req.readOnly &&
            !script &&
            !approved &&
            (Boolean(req.script) ||
                Boolean(req.requireApproval) ||
                req.hardConfirmationOnly ||
                req.actions.length === 0 ||
                req.actions.some((a) => a.type !== computer_payload_pb_1.ComputerActionType.SCREENSHOT))) {
            fail('INVALID_ARGS', 'INVALID_ARGS: read_only allows only SCREENSHOT actions (or resolve_apps) and cannot be combined with script, mutating actions, require_approval, or hard_confirmation_only.');
            return out;
        }
        const failPaused = () => {
            const { code, text } = this.pausedResult(run);
            fail(code, text);
        };
        const stopped = () => this.isStopped(run);
        const failStopped = () => {
            const { code, text } = this.agentFenceResult(run);
            fail(code, text);
        };
        if (this.isPaused(run)) {
            failPaused();
            return out;
        }
        if (run &&
            !this.isAbandoned(run) &&
            !this.stoppedActors.has(run.actor.id) &&
            run.agentFence !== 'stopped' &&
            run.agentFence !== 'takeover' &&
            !(run.agentFence === 'paused' && !this.pausedActors.has(run.actor.id))) {
            // The agent shows from its first batch on, also one refused because
            // the user took it over (the host offers its hand back), but not a
            // batch fenced by a takeover that was handed back since (its row may
            // have gone with the hand back).
            this.noteAgent(run, req);
        }
        if (stopped()) {
            failStopped();
            return out;
        }
        if (this.isAbandoned(run)) {
            fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
            return out;
        }
        if (!script) {
            const stepRefusal = this.foregroundStepRefusal(req);
            if (stepRefusal) {
                fail('ACTION_FAILED', stepRefusal);
                return out;
            }
        }
        /** P0-1A: the persistent policies as this request sees them. */
        const sets = (0, appAdmission_1.admissionSetsOf)({
            entries: this.appPolicies(),
            lockedBundleIds: req.lockedBundleIds,
            alwaysAdmittedBundleIds: req.alwaysAdmittedBundleIds,
            foregroundAlwaysBundleIds: req.foregroundAlwaysBundleIds,
        });
        // An approved parked op and every script RPC are re-admitted too: a Never
        // or an Always revoked while the card/script ran (or an identity change)
        // refuses the op immediately.
        const refusal = await this.admissionFailure(req, sets);
        if (refusal) {
            fail(refusal.code, refusal.text);
            if ((!script || script.deliverAxDiff === true) && !approved) {
                this.dropAxBaselineIfInvalidated(req, run, result);
            }
            return out;
        }
        if (req.script && !script) {
            return this.executeScript(req, sets, run);
        }
        /**
         * P0-3B (action mode and script-mode final trailing AX snapshot): the
         * baseline(s) the model holds, if a snapshot may be diffed against them;
         * and the snapshot this result delivers. When `ax_base_snapshots` is
         * non-empty, it replaces `ax_base_snapshot_id` (no fallback to the legacy
         * single field).
         */
        const deliverAxDiff = !script || script.deliverAxDiff === true;
        const hasAxBaseSnapshots = req.axBaseSnapshots.length > 0;
        const axBaseCandidates = hasAxBaseSnapshots
            ? validAxBaseSnapshots(req.axBaseSnapshots)
            : [];
        const legacyAxBase = deliverAxDiff &&
            !approved &&
            !hasAxBaseSnapshots &&
            run &&
            req.axBaseSnapshotId &&
            this.axDiffOn()
            ? this.axBaselines.usable(req.axBaseSnapshotId, run.actor.id)
            : undefined;
        let axDelivered;
        /**
         * Selects the usable baseline (and its refs for the helper to alias) for a
         * snapshot of `(appId, requestedWindowId, includeMenubar)`. Display names
         * such as "Calculator" are resolved to bundle IDs when no direct match
         * exists. For `ax_base_snapshots`, `requestedWindowId > 0` requires an
         * exact `windowId` match; `requestedWindowId === 0` prefers the trailing
         * screenshot's `axBaseWindowHint`, then exact `0`, then (only with no
         * hint) the first/MRU entry for that app — and finalization still enforces
         * an exact match against the helper's returned `(appId, windowId)`.
         */
        const resolveAxBase = async (appId, requestedWindowId, includeMenubar) => {
            if (!deliverAxDiff || approved || !run || !this.axDiffOn()) {
                return undefined;
            }
            const resolveName = async () => {
                try {
                    return appId && (0, driver_1.supportsBackground)(this.driver)
                        ? await this.driver.resolveApp?.(appId)
                        : undefined;
                }
                catch (_e) {
                    return undefined;
                }
            };
            if (!hasAxBaseSnapshots) {
                if (!legacyAxBase || legacyAxBase.includeMenubar !== includeMenubar) {
                    return undefined;
                }
                const want = legacyAxBase.appId.toLowerCase();
                if (appId.toLowerCase() === want) {
                    return { refs: legacyAxBase.refs, baseId: legacyAxBase.id };
                }
                const id = await resolveName();
                return id && id.toLowerCase() === want
                    ? { refs: legacyAxBase.refs, baseId: legacyAxBase.id }
                    : undefined;
            }
            const hintWindowId = script?.axBaseWindowHint ?? 0;
            let entry = selectAxBaselineEntry(axBaseCandidates, appId, requestedWindowId, hintWindowId);
            if (!entry) {
                const id = await resolveName();
                if (id) {
                    entry = selectAxBaselineEntry(axBaseCandidates, id, requestedWindowId, hintWindowId);
                }
            }
            if (!entry) {
                return undefined;
            }
            const usable = this.axBaselines.usable(entry.snapshotId, run.actor.id);
            if (!usable ||
                usable.includeMenubar !== includeMenubar ||
                usable.appId.toLowerCase() !== entry.bundleId.toLowerCase()) {
                return undefined;
            }
            return { refs: usable.refs, baseId: usable.id, entry };
        };
        const bgWinPtr = script
            ? this.backgroundWindowPointerOn(script.info)
            : this.backgroundWindowPointerAdvertised;
        const clickRef = !!(script?.clickRef || approved?.clickRef);
        // An action is foreground when it isn't background-only; when req.foreground
        // is false, window-scoped pointer ops are never promoted to foreground even
        // if bgWinPtr degraded mid-session, and when req.foreground is true, they
        // count as foreground.
        const actionIsFg = (a) => clickRef ||
            (0, computerOps_1.isForegroundAction)(a, bgWinPtr || !req.foreground) ||
            (req.foreground && (0, computerOps_1.isBackgroundWindowPointerAction)(a));
        // A batch without foreground actions never captures the display (it
        // would show the user's screen) nor reads the frontmost app.
        const foreground = req.foreground || req.actions.some(actionIsFg);
        // Screenshot-only batches don't claim the pointer (needsPointer in the
        // LS scope.go); a script's clickRef does.
        const claimsPointer = clickRef ||
            req.actions.some((a) => actionIsFg(a) && a.type !== computer_payload_pb_1.ComputerActionType.SCREENSHOT);
        if (claimsPointer && run) {
            // One agent's input batch at a time. A holder that was abandoned,
            // paused/fenced, or stopped is fenced (its input is dropped), so it no
            // longer counts.
            const holder = this.pointerHolder;
            if (holder &&
                holder !== run &&
                !this.isAbandoned(holder) &&
                !this.isPaused(holder) &&
                !this.isStopped(holder)) {
                fail('POINTER_BUSY', computerOps_1.ERR_TEXT.POINTER_BUSY);
                return out;
            }
            this.pointerHolder = run;
        }
        let capture = foreground && req.captureAfter;
        // §9 fail closed: a missing field is an empty set, and the policy always
        // goes with every input call, so "no enforcement" is unreachable here.
        const allowed = new Set(req.allowedBundleIds);
        // C13: with concurrent agents, foreground input is confined to the apps
        // this batch holds the LS's locks on (lowercased bundle ids), so it can't
        // reach an app another agent holds. Empty: no lock information.
        const locked = new Set(req.lockedBundleIds.map((b) => b.toLowerCase()));
        const confineToLocks = this.multi && locked.size > 0;
        /** The batch's policy without the user's "Never" apps (P0-1A). */
        const policy = () => this.capturePolicy(allowed, req, sets);
        const inputPolicy = () => {
            const p = policy();
            if (confineToLocks) {
                p.allowedAppIds = p.allowedAppIds.filter((id) => locked.has(id.toLowerCase()));
            }
            // P0-1A: "Always" is background only.
            if (sets.admitted.size > 0) {
                p.allowedAppIds = p.allowedAppIds.filter((id) => !sets.admitted.has(id.toLowerCase()));
            }
            return p;
        };
        /**
         * P0-1A: refuses an app the user set to Never (and, for focus, an
         * always-admitted one) before it is focused or bound (which may launch
         * it). The name resolves read-only, only when there is a policy to check.
         */
        const policyGateResolved = (appId, focus) => {
            const b = appId.toLowerCase();
            if (sets.blocked.has(b)) {
                throw new driver_1.ComputerDriverError('APP_BLOCKED_BY_USER', appAdmission_1.ADMISSION_TEXT.blocked(appId), { appId });
            }
            if (focus && sets.admitted.has(b)) {
                throw new driver_1.ComputerDriverError('APP_NEEDS_PERMISSION', appAdmission_1.ADMISSION_TEXT.backgroundOnly(appId), { appId });
            }
        };
        const policyGate = async (app, focus) => {
            if (sets.blocked.size === 0 && (!focus || sets.admitted.size === 0)) {
                return;
            }
            policyGateResolved(app, focus);
            if (!bg?.resolveApp) {
                return;
            }
            // DesktopHelperDriver.resolveApp already returns undefined for
            // APP_NOT_FOUND; any thrown error means the helper could not verify the
            // target, so fail closed rather than launching/focusing a potentially
            // Never-blocked or Always background-only app by display name.
            const id = await bg.resolveApp(app);
            if (id) {
                policyGateResolved(id, focus);
            }
        };
        let ranInput = false;
        let settled = false;
        // USER_TAKEOVER / PERMISSION_MISSING / SCREEN_LOCKED / abandoned
        let noScreenshot = false;
        /** SCREENSHOT actions run: their activity follows the capture. */
        let shotsRun = 0;
        /** Whether the display capture succeeded (undefined: not attempted). */
        let captured;
        let windowShot = false; // a WINDOW_SCREENSHOT supplies the blob
        /** The agent, for every surface call (absent when run directly). */
        const actorOpt = run ? { actor: run.actor } : {};
        /** The app of the last background action, for ax_snapshot_after. */
        let lastApp = '';
        /** The app of each snapshot epoch this batch took. */
        const snapApps = new Map();
        const bg = (0, driver_1.supportsBackground)(this.driver) ? this.driver : null;
        const background = () => {
            if (!bg) {
                throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: this surface has no background capability');
            }
            return bg;
        };
        // A takeover or abandonment ends the settle early.
        const settle = async () => {
            if (ranInput && !settled && req.settleMs > 0) {
                settled = true;
                await this.interruptibleWait(Math.min(req.settleMs, computerOps_1.MAX_SETTLE_MS), run);
            }
        };
        const toFailure = (err, what) => {
            if (err instanceof driver_1.ComputerDriverError) {
                const m = (0, appAdmission_1.remapRefusal)(err.code, err.appId, sets);
                if (m) {
                    fail(m.code, m.text);
                    return;
                }
                const code = err.code === 'ACTION_FAILED' && err.reason === 'WINDOW_PROTECTED'
                    ? 'WINDOW_PROTECTED'
                    : err.code;
                fail(code, err.message);
            }
            else {
                fail('ACTION_FAILED', `ACTION_FAILED: ${what} failed: ${String(err)}`);
            }
        };
        if (req.actions.length > computerOps_1.MAX_ACTIONS) {
            fail('ACTION_FAILED', `ACTION_FAILED: batch has ${req.actions.length} actions (max ${computerOps_1.MAX_ACTIONS})`);
            return out;
        }
        const info = script?.info ??
            (await this.driver.describe({ signal: run?.ctx.signal, live: true }));
        const level = this.level(info);
        const need = (0, computerOps_1.requiredConfinement)(req, bgWinPtr || !req.foreground);
        const confRefusal = this.confirmationMissingForAlways(sets, info);
        const argsRefusal = this.actionArgsRefusal(req, info, script?.forceForeground === true);
        const viaDisplayRefusal = () => this.viaDisplayBoundsRefusal(req, info);
        let displayRefusal;
        if (level < need) {
            noScreenshot = true;
            // The surface (e.g. restarted from an older executor) enforces less
            // than this batch needs; never send it input before the LS sees the
            // new Hello.
            void this.refreshHello();
            fail('CONFINEMENT_OUTDATED', `CONFINEMENT_OUTDATED: the AGY Hub desktop helper enforces app-confinement v${level}, but this request requires v${need}; update the client (AGY Hub and its desktop helper), then retry. Report this to the parent agent.`);
        }
        else if (confRefusal) {
            noScreenshot = true;
            fail(confRefusal.code, confRefusal.text);
        }
        else if (argsRefusal) {
            noScreenshot = true;
            fail(argsRefusal.code, argsRefusal.text);
        }
        else if (foreground && (0, computerOps_1.geometryChanged)(req, info.mainDisplay)) {
            // Background-only batches address elements and windows, not display
            // coordinates: no fence.
            fail('GEOMETRY_CHANGED', computerOps_1.ERR_TEXT.GEOMETRY_CHANGED);
            capture = true;
        }
        else if ((displayRefusal = viaDisplayRefusal())) {
            noScreenshot = true;
            fail(displayRefusal.code, displayRefusal.text);
        }
        else {
            this.noteAlwaysAppsUsed(sets);
            // Only an accepted batch flushes deferred foreground restores, moves the
            // mode (and takeover detection), and enters active foreground tracking —
            // and not one a pause, stop or abandonment ended while describe() ran.
            const bgEffective = bgWinPtr || !req.foreground;
            if (!script &&
                !approved &&
                run &&
                !req.parkedOp &&
                this.fgSessions.has(run.actor.id) &&
                !this.isPaused(run) &&
                !stopped() &&
                !this.isAbandoned(run)) {
                const activeFgEntry = this.fgSessions.get(run.actor.id);
                const bgTransition = !(0, computerOps_1.isForegroundBatch)(req, bgEffective) &&
                    (0, computerOps_1.hasBackgroundAction)(req, bgEffective);
                let preserveReadOnly = false;
                if (bgTransition && activeFgEntry?.bundleId && !activeFgEntry.parked) {
                    let inspectActions = req.actions;
                    if (bg?.resolveApp &&
                        req.actions.every((act) => act.type === computer_payload_pb_1.ComputerActionType.WAIT ||
                            act.type === computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT ||
                            act.type === computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT)) {
                        const resolved = [];
                        for (const act of req.actions) {
                            if (act.type === computer_payload_pb_1.ComputerActionType.WAIT ||
                                act.app.trim().toLowerCase() === activeFgEntry.bundleId) {
                                resolved.push(act);
                                continue;
                            }
                            let rid;
                            try {
                                rid = act.app ? await bg.resolveApp(act.app) : undefined;
                            }
                            catch {
                                rid = undefined;
                            }
                            if (rid) {
                                const copy = (0, protobuf_1.clone)(computer_payload_pb_1.ComputerActionSchema, act);
                                copy.app = rid;
                                resolved.push(copy);
                            }
                            else {
                                resolved.push(act);
                            }
                        }
                        inspectActions = resolved;
                    }
                    preserveReadOnly = this.isSameAppReadOnlyInspect(inspectActions, activeFgEntry.bundleId);
                }
                // Immediate 0ms fg_restore when a foreground batch switches to a
                // different target app (restoring prior cursor, front app, and staged frame).
                const fgTargetSwitch = !bgTransition &&
                    !!activeFgEntry?.bundleId &&
                    !activeFgEntry.parked &&
                    req.allowedBundleIds.length > 0 &&
                    !req.actions.some((act) => act.type === computer_payload_pb_1.ComputerActionType.FOCUS_APP) &&
                    !req.allowedBundleIds.some((b) => b.toLowerCase() === activeFgEntry.bundleId);
                if ((bgTransition && !preserveReadOnly) || fgTargetSwitch) {
                    await this.flushFgSession(run.actor.id, true);
                }
            }
            // Inside a script where `desktop.releaseForeground()` cleared `run.activeFg`,
            // pure-background sub-actions stay quiet (no `followMode` / `activeForegroundRuns`
            // pulse or takeover re-arm) until a real foreground op executes or `SCREENSHOT` runs.
            const scriptReleasedBgOnly = Boolean(script) &&
                Boolean(run?.activeFg && !run.activeFg.actorId) &&
                !req.actions.some((a) => a.type === computer_payload_pb_1.ComputerActionType.SCREENSHOT);
            if (!scriptReleasedBgOnly &&
                !this.isPaused(run) &&
                !stopped() &&
                !this.isAbandoned(run)) {
                if (foreground &&
                    run &&
                    this.pendingFgRestores.size > 0 &&
                    !this.runInactiveOnStream(run)) {
                    await this.awaitPendingFgRestores();
                }
                if (!this.isPaused(run) &&
                    !stopped() &&
                    !this.isAbandoned(run) &&
                    !script?.ended?.()) {
                    this.followMode(req, run);
                    if (foreground && run && !this.runInactiveOnStream(run)) {
                        if (!script && !approved?.stickyForeground && req.foreground) {
                            this.opts.fgStageSticky?.noteExplicitForeground?.({
                                rootConversationId: run.rootConversationId,
                                ...(req.lockedBundleIds.length === 1
                                    ? { bundleId: req.lockedBundleIds[0] }
                                    : {}),
                            });
                        }
                        activeFg.actorId = run.actor.id;
                        this.enterActiveForeground(activeFg.actorId);
                    }
                }
            }
            /** P0-1B Layer 2: the model asked for approval of the first gated op. */
            let approvalPending = !!req.requireApproval;
            const normalizedApprovalCat = req.requireApproval
                ? (0, parkedOps_1.normalizeLayer2ApprovalCategory)(req.requireApproval.category)
                : undefined;
            for (let i = 0; i < req.actions.length; i++) {
                if (this.isPaused(run)) {
                    failPaused();
                    noScreenshot = true;
                    break;
                }
                if (stopped()) {
                    failStopped();
                    noScreenshot = true;
                    break;
                }
                if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                    noScreenshot = true;
                    break;
                }
                if (script?.ended?.()) {
                    fail('INTERRUPTED', 'INTERRUPTED: the script ended');
                    noScreenshot = true;
                    break;
                }
                const a = req.actions[i];
                const r1 = { index: i, ok: true };
                if (actionIsFg(a) && windowShot) {
                    // A SCREENSHOT or foreground action makes an earlier window capture
                    // of the batch stale: the display capture after it (if any) is the
                    // batch's screenshot.
                    windowShot = false;
                    delete out.blob;
                    result.screenshotWidthPx = 0;
                    result.screenshotHeightPx = 0;
                    result.windowGeometry = undefined;
                    result.browserPages = [];
                }
                /** The element's window frame, for placing a visual hint (display only). */
                let windowBounds;
                /** Live global point/target metadata returned by a pointer op. */
                let mouseOut;
                let mouseBgOnly = false;
                let carriedBgUnverified = false;
                const winShot = a.windowId > 0 && run
                    ? this.windowShotById(run.actor.id, a.app || lastApp, a.windowId)
                    : undefined;
                const winGlobal = (wx, wy) => winShot &&
                    typeof winShot.x === 'number' &&
                    typeof winShot.y === 'number' &&
                    Number.isFinite(winShot.x) &&
                    Number.isFinite(winShot.y)
                    ? { x: winShot.x + wx, y: winShot.y + wy }
                    : undefined;
                const dragStartPoint = a.type === computer_payload_pb_1.ComputerActionType.DRAG
                    ? a.windowId > 0
                        ? winGlobal(a.xPoints, a.yPoints)
                        : { x: a.xPoints, y: a.yPoints }
                    : undefined;
                /** F2/F8: the app and frame an AX action reached. */
                const reached = (t) => {
                    if (t.appId) {
                        r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(t.appId, 256);
                    }
                    if (t.bounds) {
                        r1.targetBounds = (0, computerOps_1.toProtoRect)(t.bounds);
                    }
                    if (t.windowBounds) {
                        windowBounds = { ...t.windowBounds };
                    }
                    if (t.bgAmbiguous) {
                        r1.bgAmbiguous = true;
                    }
                    if (t.repeatSuppressed) {
                        r1.repeatSuppressed = true;
                    }
                    return t.appId;
                };
                if (a.type === computer_payload_pb_1.ComputerActionType.SCREENSHOT) {
                    capture = true;
                    shotsRun++;
                }
                else if (a.type === computer_payload_pb_1.ComputerActionType.WAIT) {
                    await this.interruptibleWait(Math.min(a.waitMs, computerOps_1.MAX_WAIT_MS), run, script?.ended);
                    // A script's sleep is only a sleep: no display capture after it.
                    capture = foreground && !script;
                }
                else {
                    const call = (0, computerOps_1.driverCallFor)(a);
                    const axKeyErr = a.type === computer_payload_pb_1.ComputerActionType.AX_KEY
                        ? (0, computerOps_1.axKeyActionArgsError)(a)
                        : undefined;
                    const axTypeErr = a.type === computer_payload_pb_1.ComputerActionType.AX_TYPE
                        ? (0, computerOps_1.axTypeActionArgsError)(a)
                        : undefined;
                    if (a.type === computer_payload_pb_1.ComputerActionType.TYPE &&
                        [...a.text].length > computerOps_1.MAX_TEXT_RUNES) {
                        r1.ok = false;
                        r1.errorCode = 'ACTION_FAILED';
                        r1.error = `ACTION_FAILED: text has ${[...a.text].length} characters (max ${computerOps_1.MAX_TEXT_RUNES})`;
                    }
                    else if (axKeyErr) {
                        r1.ok = false;
                        r1.errorCode = 'INVALID_ARGS';
                        r1.error = `INVALID_ARGS: ${axKeyErr}`;
                    }
                    else if (axTypeErr) {
                        r1.ok = false;
                        r1.errorCode = 'INVALID_ARGS';
                        r1.error = `INVALID_ARGS: ${axTypeErr}`;
                    }
                    else if (!call) {
                        r1.ok = false;
                        r1.errorCode = 'ACTION_FAILED';
                        r1.error = `ACTION_FAILED: unsupported action type ${a.type}`;
                    }
                    else {
                        ranInput = true;
                        // P0-1B: gated calls are classified by the surface first (or,
                        // approved, run only if their live fingerprint still matches).
                        let gate;
                        const explicitLayer2 = Boolean(approvalPending &&
                            req.requireApproval &&
                            !(hardOnly && normalizedApprovalCat !== 'foreground'));
                        if (approved) {
                            gate = {
                                expectFingerprint: approved.expectFingerprint,
                                ...(approved.replayApproval ?? {}),
                            };
                        }
                        else if (this.confirmationOn() && isGatedCall(call)) {
                            gate = {
                                classify: true,
                                ...(hardOnly ? { hardOnly: true } : {}),
                            };
                            if (explicitLayer2 && normalizedApprovalCat !== undefined) {
                                gate.force = {
                                    category: hardOnly
                                        ? normalizedApprovalCat
                                        : (0, parkedOps_1.confirmCategory)(normalizedApprovalCat),
                                };
                            }
                            approvalPending = false;
                        }
                        // A foreground batch's session (not the consented step, whose
                        // clickRef restores right after itself): shared across consecutive
                        // foreground batches of this actor until idle timeout or session
                        // end, so the helper keeps the original user front app and pointer
                        // start without Space ping-pong.
                        let existingFg = run
                            ? this.fgSessions.get(run.actor.id)
                            : undefined;
                        let fgSession = foreground &&
                            run &&
                            this.fgRestoreOn &&
                            !approved?.restoreFront &&
                            normalizedApprovalCat !== 'foreground'
                            ? (approved?.fgSession ??
                                existingFg?.session ??
                                run.fgSession ??
                                run.requestId)
                            : undefined;
                        const prepareActiveFg = async () => {
                            if (!fgSession || !run || this.runInactiveOnStream(run)) {
                                return;
                            }
                            const needsEnter = Boolean(run.activeFg && !run.activeFg.actorId);
                            if (needsEnter && this.pendingFgRestores.size > 0) {
                                await this.awaitPendingFgRestores();
                                if (this.isPaused(run)) {
                                    throw new driver_1.ComputerDriverError('USER_TAKEOVER', this.pausedResult(run).text);
                                }
                                if (stopped()) {
                                    throw new driver_1.ComputerDriverError('USER_TAKEOVER', this.agentFenceResult(run).text);
                                }
                                if (this.isAbandoned(run)) {
                                    throw new driver_1.ComputerDriverError('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                                }
                                if (script?.ended?.()) {
                                    throw new driver_1.ComputerDriverError('ACTION_FAILED', 'INTERRUPTED: the script ended');
                                }
                                if (this.runInactiveOnStream(run)) {
                                    return;
                                }
                            }
                            const addedFg = !this.foregroundActors.has(run.actor.id);
                            this.foregroundActors.add(run.actor.id);
                            if (run.activeFg && !run.activeFg.actorId) {
                                if (!script && !approved?.stickyForeground && req.foreground) {
                                    this.opts.fgStageSticky?.noteExplicitForeground?.({
                                        rootConversationId: run.rootConversationId,
                                        ...(req.lockedBundleIds.length === 1
                                            ? { bundleId: req.lockedBundleIds[0] }
                                            : {}),
                                    });
                                }
                                run.activeFg.actorId = run.actor.id;
                                const row = this.agents.get(run.actor.id);
                                if (row) {
                                    row.mode = 'foreground';
                                }
                                this.syncArm();
                                this.enterActiveForeground(run.actor.id);
                            }
                            else if (addedFg) {
                                this.syncArm();
                            }
                        };
                        const runFgSessionOp = async (targetAppId, fn, shouldCommit) => {
                            if (!fgSession || !run) {
                                return fn();
                            }
                            await prepareActiveFg();
                            const sessionTok = fgSession;
                            const prevEntry = this.fgSessions.get(run.actor.id);
                            const prevFgUsed = run.fgUsed;
                            const prevFgSession = run.fgSession;
                            const prevSeq = this.fgSessionSeq;
                            const nextBundle = targetAppId?.trim().toLowerCase() || prevEntry?.bundleId;
                            const seq = prevEntry?.session === sessionTok &&
                                prevEntry.seq !== undefined &&
                                prevEntry.seq === this.fgSessionSeq
                                ? prevEntry.seq
                                : this.nextFgSessionSeq();
                            const tentative = {
                                session: sessionTok,
                                actor: run.actor,
                                ...(run.rootConversationId
                                    ? { rootConversationId: run.rootConversationId }
                                    : {}),
                                ...(nextBundle ? { bundleId: nextBundle } : {}),
                                parked: false,
                                seq,
                            };
                            run.fgUsed = true;
                            run.fgSession = sessionTok;
                            this.fgSessions.set(run.actor.id, tentative);
                            existingFg = tentative;
                            const rollbackTentative = () => {
                                if (this.fgSessions.get(run.actor.id) === tentative) {
                                    if (prevEntry) {
                                        this.fgSessions.set(run.actor.id, prevEntry);
                                    }
                                    else {
                                        this.fgSessions.delete(run.actor.id);
                                    }
                                    if (this.fgSessionSeq === seq && seq !== prevSeq) {
                                        this.fgSessionSeq = prevSeq;
                                    }
                                }
                                if (run.fgSession === sessionTok) {
                                    run.fgUsed = prevFgUsed;
                                    run.fgSession = prevFgSession;
                                }
                                existingFg = this.fgSessions.get(run.actor.id);
                            };
                            const confirmCommit = () => {
                                if (this.fgSessions.get(run.actor.id)?.session === sessionTok) {
                                    this.supersedeHeldStagePendingRestore(run.rootConversationId, seq);
                                }
                                existingFg = this.fgSessions.get(run.actor.id);
                            };
                            try {
                                const res = await fn();
                                if (!shouldCommit || shouldCommit(res)) {
                                    confirmCommit();
                                }
                                else {
                                    rollbackTentative();
                                }
                                return res;
                            }
                            catch (err) {
                                const opened = err instanceof driver_1.ComputerDriverError
                                    ? err.fgSessionOpened
                                    : undefined;
                                if ((err instanceof driver_1.ComputerGatedError && opened !== true) ||
                                    opened === false) {
                                    rollbackTentative();
                                }
                                else {
                                    confirmCommit();
                                }
                                throw err;
                            }
                        };
                        const switchFgAppIfNeeded = async (nextAppRaw) => {
                            if (!run ||
                                !existingFg?.bundleId ||
                                existingFg.parked ||
                                approved?.restoreFront) {
                                return;
                            }
                            let nextBundle = nextAppRaw.trim().toLowerCase();
                            if (!nextBundle || nextBundle === existingFg.bundleId) {
                                return;
                            }
                            if (!nextBundle.includes('.') && bg?.resolveApp) {
                                try {
                                    const rid = await bg.resolveApp(nextAppRaw);
                                    if (rid) {
                                        nextBundle = rid.trim().toLowerCase();
                                    }
                                }
                                catch {
                                    // Keep fail-closed flush on unresolved different name.
                                }
                            }
                            if (nextBundle === existingFg.bundleId) {
                                return;
                            }
                            await this.flushFgSession(run.actor.id, true);
                            existingFg = undefined;
                            if (run.fgSession) {
                                run.fgSession = undefined;
                                run.fgUsed = false;
                            }
                            if (foreground &&
                                this.fgRestoreOn &&
                                normalizedApprovalCat !== 'foreground') {
                                fgSession = `${run.requestId}:${i}`;
                                this.foregroundActors.add(run.actor.id);
                                this.syncArm();
                                this.pushState();
                            }
                        };
                        if (callRef(call) ||
                            call.kind === 'axType' ||
                            call.kind === 'axKey' ||
                            call.kind === 'axMenu') {
                            // A failed element/window-type/window-key action must never re-snapshot
                            // an earlier action's app (its refs would be attributed to this one).
                            lastApp = '';
                        }
                        const o = {
                            policy: policy(),
                            signal: run?.ctx.signal,
                            ...actorOpt,
                            ...(gate ? { gate } : {}),
                            ...(fgSession ? { fgSession } : {}),
                        };
                        /** Foreground input: also confined to the batch's locks. */
                        const io = { ...o, policy: inputPolicy() };
                        let carried = false;
                        let directFrozenWindowId = 0;
                        const isTargetAlreadyFg = (candidateApp, forceBg = false) => {
                            if (forceBg) {
                                return false;
                            }
                            if (req.foreground || clickRef) {
                                return true;
                            }
                            const lower = candidateApp.trim().toLowerCase();
                            if (!lower) {
                                return false;
                            }
                            if (existingFg &&
                                !existingFg.parked &&
                                existingFg.bundleId === lower) {
                                return true;
                            }
                            return this.isFgStageActiveForBundle(candidateApp);
                        };
                        const checkDirectOccludedFreeze = (op, candidateApp, windowId, opts) => {
                            const trimmed = candidateApp.trim();
                            if (!trimmed) {
                                return;
                            }
                            const explicitWid = typeof windowId === 'number' &&
                                Number.isFinite(windowId) &&
                                windowId > 0
                                ? Math.trunc(windowId)
                                : undefined;
                            const alreadyFg = isTargetAlreadyFg(trimmed, opts?.forceBg === true);
                            if (!alreadyFg) {
                                const preLatch = this.opts.occludedFreezePolicy?.activeDirectLatch(trimmed, explicitWid, {
                                    allowSingleWindowFallback: opts?.allowSingleWindowFallback === true,
                                    alreadyForeground: false,
                                });
                                directFrozenWindowId =
                                    explicitWid ??
                                        (preLatch && preLatch.windowId > 0 ? preLatch.windowId : 0);
                            }
                            this.throwIfDirectOccludedFrozen({
                                op,
                                appId: trimmed,
                                windowId: explicitWid,
                                ref: opts?.ref,
                                allowSingleWindowFallback: opts?.allowSingleWindowFallback,
                                alreadyForeground: alreadyFg,
                                allowedAppIds: o.policy.allowedAppIds,
                                blockedAppIds: sets.blocked,
                                shotFreeze: opts?.shotFreeze,
                            });
                        };
                        const checkRefDirectOccludedFreeze = (op, ref, explicitApp, explicitWindowId) => {
                            const snapTarget = this.lookupActorSnapTarget(run?.actor.id, ref);
                            const explicit = explicitApp?.trim() || '';
                            const singleAllowed = allowed.size === 1 ? [...allowed][0] : '';
                            const refApp = ref ? appOfRef(ref, snapApps, allowed) : '';
                            const resolvedApp = (explicit.includes('.') ? explicit : '') ||
                                snapTarget?.appId ||
                                (refApp.includes('.') ? refApp : '') ||
                                (singleAllowed.includes('.') ? singleAllowed : '') ||
                                explicit ||
                                refApp ||
                                singleAllowed;
                            const wid = typeof explicitWindowId === 'number' && explicitWindowId > 0
                                ? explicitWindowId
                                : a.windowId > 0
                                    ? a.windowId
                                    : snapTarget && snapTarget.windowId > 0
                                        ? snapTarget.windowId
                                        : undefined;
                            checkDirectOccludedFreeze(op, resolvedApp, wid, {
                                ref,
                                allowSingleWindowFallback: wid === undefined,
                            });
                        };
                        try {
                            // Clicking Approve requires the Hub window to be focused, which
                            // moves focus off a parked foreground op's target app. Re-focus
                            // inside execute() (under pointerHolder, P0-1A policyGate,
                            // geometry/confinement checks, takeover arming, fgSession, and
                            // io.policy) before dispatching.
                            let refocusFenced = false;
                            if (i === 0 && approved?.refocus) {
                                const targetApp = approved.refocus.bundleId.trim();
                                const label = approved.refocus.appName || targetApp || 'the target app';
                                if (!targetApp ||
                                    !io.policy.allowedAppIds.some((id) => id.toLowerCase() === targetApp.toLowerCase())) {
                                    noScreenshot = true;
                                    throw new driver_1.ComputerDriverError('SCREEN_CHANGED', `SCREEN_CHANGED: could not return ${label} to the front for the approved action; nothing was performed. Look at the screen again before deciding what to do.`);
                                }
                                await policyGate(targetApp, true);
                                const refocusWinId = approved.refocus.windowId;
                                let focused;
                                try {
                                    focused = await runFgSessionOp(targetApp, () => this.driver.focusApp(targetApp, {
                                        signal: o.signal,
                                        ...actorOpt,
                                        ...(fgSession ? { fgSession } : {}),
                                        noLaunch: true,
                                        ...(refocusWinId > 0 ? { windowId: refocusWinId } : {}),
                                    }));
                                }
                                catch (err) {
                                    noScreenshot = true;
                                    if (err instanceof driver_1.ComputerDriverError &&
                                        err.code !== 'ACTION_FAILED') {
                                        throw err;
                                    }
                                    const why = err instanceof Error
                                        ? err.message
                                        : String(err ?? 'unknown');
                                    throw new driver_1.ComputerDriverError('SCREEN_CHANGED', `SCREEN_CHANGED: could not return ${label} to the front for the approved action (${why}); nothing was performed. Look at the screen again before deciding what to do.`);
                                }
                                if (!focused.appId ||
                                    focused.appId.toLowerCase() !== targetApp.toLowerCase()) {
                                    noScreenshot = true;
                                    throw new driver_1.ComputerDriverError('SCREEN_CHANGED', `SCREEN_CHANGED: could not return ${label} to the front for the approved action (${focused.appId ? `got ${focused.appId}` : 'target app did not confirm focus'}); nothing was performed. Look at the screen again before deciding what to do.`);
                                }
                                policyGateResolved(focused.appId, true);
                                this.opts.occludedFreezePolicy?.clearBundle(focused.appId);
                                if (this.isAbandoned(run)) {
                                    noScreenshot = true;
                                    r1.ok = false;
                                    r1.errorCode = 'ACTION_FAILED';
                                    r1.error = computerOps_1.ERR_TEXT.ABANDONED;
                                    refocusFenced = true;
                                }
                                else if (this.isPaused(run)) {
                                    noScreenshot = true;
                                    const p = this.pausedResult(run);
                                    r1.ok = false;
                                    r1.errorCode = p.code;
                                    r1.error = p.text;
                                    refocusFenced = true;
                                }
                                else if (stopped()) {
                                    noScreenshot = true;
                                    const s = this.agentFenceResult(run);
                                    r1.ok = false;
                                    r1.errorCode = s.code;
                                    r1.error = s.text;
                                    refocusFenced = true;
                                }
                            }
                            if (!refocusFenced) {
                                switch (call.kind) {
                                    case 'mouse': {
                                        const activeDragRefs = script?.dragRefs ?? approved?.dragRefs;
                                        const mouseAction = call.action.type === 'drag' &&
                                            (activeDragRefs?.fromRef || activeDragRefs?.toRef)
                                            ? {
                                                ...call.action,
                                                ...(activeDragRefs.fromRef
                                                    ? { fromRef: activeDragRefs.fromRef }
                                                    : {}),
                                                ...(activeDragRefs.toRef
                                                    ? { toRef: activeDragRefs.toRef }
                                                    : {}),
                                            }
                                            : call.action;
                                        const isWinMove = a.type === computer_payload_pb_1.ComputerActionType.MOVE && a.windowId > 0;
                                        const explicitFgMove = isWinMove &&
                                            (script
                                                ? script.forceForeground === true
                                                : req.foreground);
                                        if (explicitFgMove && !req.foreground) {
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'FOREGROUND_NOT_DECLARED: move with foreground: true needs foreground: true on the desktop call', { reason: 'FOREGROUND_NOT_DECLARED' });
                                        }
                                        const moveTargetApp = (a.app || winShot?.app || '').trim();
                                        const activeSameAppFgMove = isWinMove &&
                                            req.foreground &&
                                            script?.forceForeground !== false &&
                                            !!existingFg &&
                                            !existingFg.parked &&
                                            !!existingFg.bundleId &&
                                            !!moveTargetApp &&
                                            existingFg.bundleId === moveTargetApp.toLowerCase();
                                        const directFgMove = explicitFgMove || activeSameAppFgMove;
                                        // When script `app.move` omits `foreground` (or sets false)
                                        // and no active same-app FG session holds foreground, keep
                                        // it strictly pure-BG (zero silent BG -> FG).
                                        const passiveScriptBgMove = !!script &&
                                            isWinMove &&
                                            !directFgMove &&
                                            (script.forceForeground === false ||
                                                (this.backgroundWindowPointerOn(info) && bgWinPtr));
                                        const bgOnly = (!req.foreground &&
                                            !clickRef &&
                                            (0, computerOps_1.isBackgroundWindowPointerAction)(a)) ||
                                            passiveScriptBgMove;
                                        if (bgOnly) {
                                            mouseBgOnly = true;
                                            if (script?.forceForeground === false &&
                                                run &&
                                                existingFg &&
                                                !existingFg.parked &&
                                                existingFg.bundleId &&
                                                moveTargetApp &&
                                                existingFg.bundleId === moveTargetApp.toLowerCase()) {
                                                await this.flushFgSession(run.actor.id, true);
                                                existingFg = undefined;
                                            }
                                            // Fail closed when backgroundWindowPointer is off or
                                            // degraded mid-session (or before a parked_op replay):
                                            // never escalate req.foreground=false to foreground.
                                            const liveBgWinPtr = this.backgroundWindowPointerOn(info);
                                            if (!bgWinPtr || !liveBgWinPtr) {
                                                if (liveBgWinPtr !==
                                                    this.backgroundWindowPointerAdvertised) {
                                                    void this.refreshHello();
                                                }
                                                const degraded = info.windowCoordinates === true &&
                                                    info.backgroundWindowPointer !== true;
                                                throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: background window pointer is unavailable; try accessibility actions or a distinct background route.', {
                                                    appId: a.app || lastApp || undefined,
                                                    reason: 'ACTION_NOT_SUPPORTED',
                                                    unsupported: {
                                                        reason: degraded
                                                            ? 'BRIDGE_DEGRADED'
                                                            : 'NO_AX_ACTION',
                                                        fallback: 'FOREGROUND_STEP',
                                                        code: degraded
                                                            ? 'bg_win_ptr_degraded'
                                                            : 'bg_win_ptr_unavailable',
                                                        ref: '',
                                                    },
                                                });
                                            }
                                            // Pre-op direct escalation on active 100%-occluded render-frozen
                                            // dynamic windows (fires before background pointer dispatch even
                                            // when low-rate bg_first pixel-diff checks would report diff_px > 0).
                                            const singleAllowed = allowed.size === 1 ? [...allowed][0] : '';
                                            const shotApp = winShot?.app?.trim() || '';
                                            const bgMouseApp = (moveTargetApp.includes('.') ? moveTargetApp : '') ||
                                                (shotApp.includes('.') ? shotApp : '') ||
                                                (singleAllowed.includes('.') ? singleAllowed : '') ||
                                                moveTargetApp ||
                                                shotApp ||
                                                singleAllowed;
                                            const bgMouseWid = a.windowId > 0 ? a.windowId : winShot?.windowId;
                                            checkDirectOccludedFreeze((0, computerOps_1.actionKind)(a), bgMouseApp, bgMouseWid, {
                                                allowSingleWindowFallback: !(typeof bgMouseWid === 'number' && bgMouseWid > 0),
                                                forceBg: script?.forceForeground === false,
                                            });
                                            // Background-only window pointer op: use `o` (keeps
                                            // always_admitted_bundle_ids) and forbid foreground fallback.
                                            mouseOut =
                                                (await this.driver.mouse(mouseAction, {
                                                    ...o,
                                                    fgSession: undefined,
                                                    backgroundOnly: true,
                                                    ...(script?.deferBgVerify &&
                                                        a.type === computer_payload_pb_1.ComputerActionType.DRAG
                                                        ? { batchVerify: 'defer' }
                                                        : {}),
                                                })) ?? undefined;
                                        }
                                        else if (directFgMove) {
                                            // P0-1A: fail closed with APP_NEEDS_PERMISSION on BG-only
                                            // always_admitted without foreground_always (and blocked on Never).
                                            if (moveTargetApp) {
                                                await policyGate(moveTargetApp, true);
                                                await switchFgAppIfNeeded(moveTargetApp);
                                            }
                                            mouseOut = await runFgSessionOp(moveTargetApp, async () => (await this.driver.mouse(mouseAction, {
                                                ...io,
                                                ...(fgSession ? { fgSession } : {}),
                                                forceForeground: true,
                                            })) ?? undefined, (m) => m?.background !== true);
                                            if (mouseOut?.appId) {
                                                policyGateResolved(mouseOut.appId, true);
                                            }
                                        }
                                        else {
                                            if (a.windowId > 0 && moveTargetApp) {
                                                await switchFgAppIfNeeded(moveTargetApp);
                                            }
                                            // The pointer goes back where the user had it (only when
                                            // the op actually ran on the foreground route).
                                            mouseOut = await runFgSessionOp(a.windowId > 0 ? moveTargetApp : undefined, async () => (await this.driver.mouse(mouseAction, {
                                                ...io,
                                                ...(fgSession ? { fgSession } : {}),
                                                ...(approved?.foregroundDirect && req.foreground
                                                    ? { forceForeground: true }
                                                    : {}),
                                            })) ?? undefined, (m) => m?.background !== true);
                                        }
                                        if (run &&
                                            !bgOnly &&
                                            mouseOut?.background !== true &&
                                            (mouseOut?.appId || (a.windowId > 0 && moveTargetApp))) {
                                            this.setFgSessionBundle(run.actor.id, mouseOut?.appId || moveTargetApp);
                                            this.opts.occludedFreezePolicy?.clearBundle(mouseOut?.appId || moveTargetApp);
                                        }
                                        if (run &&
                                            !bgOnly &&
                                            mouseOut?.background !== true &&
                                            a.windowId > 0 &&
                                            mouseOut?.windowBounds) {
                                            this.refreshCachedWindowBounds(mouseOut.appId || moveTargetApp, a.windowId, mouseOut.windowBounds, run.actor.id);
                                        }
                                        if (mouseOut?.appId && !r1.resolvedBundleId) {
                                            r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(mouseOut.appId, 256);
                                        }
                                        if (mouseOut?.bounds && !r1.targetBounds) {
                                            r1.targetBounds = (0, computerOps_1.toProtoRect)(mouseOut.bounds);
                                        }
                                        if (mouseOut?.bgAmbiguous) {
                                            r1.bgAmbiguous = true;
                                        }
                                        if (mouseOut?.repeatSuppressed) {
                                            r1.repeatSuppressed = true;
                                        }
                                        if (mouseOut?.windowBounds && !windowBounds) {
                                            windowBounds = { ...mouseOut.windowBounds };
                                        }
                                        if (mouseOut?.occludedSourceFrozen === true &&
                                            mouseOut.background === true &&
                                            !req.foreground) {
                                            const frozenApp = mouseOut.appId ||
                                                r1.resolvedBundleId ||
                                                moveTargetApp ||
                                                '';
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_NOT_SUPPORTED: background pointer action could not verify pixels on a frozen occluded window.', {
                                                ...(frozenApp ? { appId: frozenApp } : {}),
                                                reason: 'ACTION_NOT_SUPPORTED',
                                                unsupported: {
                                                    reason: 'TARGET_COVERED',
                                                    fallback: 'FOREGROUND_STEP',
                                                    code: 'occluded_source_frozen',
                                                    ref: '',
                                                },
                                            });
                                        }
                                        break;
                                    }
                                    case 'key':
                                    case 'text':
                                        await runFgSessionOp(undefined, async () => {
                                            if (call.kind === 'key') {
                                                await this.driver.key(call.keys, io);
                                            }
                                            else {
                                                await this.driver.text(call.text, io);
                                            }
                                        });
                                        if (run &&
                                            fgSession &&
                                            !existingFg?.bundleId &&
                                            io.policy.allowedAppIds.length === 1) {
                                            this.setFgSessionBundle(run.actor.id, io.policy.allowedAppIds[0]);
                                        }
                                        break;
                                    case 'focusApp': {
                                        // P0-1A: never focus a "Never" app, nor an always-admitted
                                        // one ("Always" is background only).
                                        await policyGate(call.app, true);
                                        const isExplicitFocus = req.foreground &&
                                            script?.stickyForeground !== true &&
                                            approved?.stickyForeground !== true;
                                        let stickyFocusSwapped = false;
                                        let focusCandidate = call.app.trim();
                                        if (run && this.opts.fgStageSticky) {
                                            if (focusCandidate &&
                                                !focusCandidate.includes('.') &&
                                                bg?.resolveApp) {
                                                try {
                                                    const rid = await bg.resolveApp(focusCandidate);
                                                    if (rid) {
                                                        focusCandidate = rid.trim();
                                                    }
                                                }
                                                catch {
                                                    // Fall through with original candidate.
                                                }
                                            }
                                            if (isExplicitFocus &&
                                                !this.isPaused(run) &&
                                                !stopped() &&
                                                !this.isAbandoned(run) &&
                                                !script?.ended?.() &&
                                                !this.runInactiveOnStream(run)) {
                                                this.opts.fgStageSticky.noteExplicitForeground?.({
                                                    rootConversationId: run.rootConversationId,
                                                    ...(focusCandidate.includes('.')
                                                        ? { bundleId: focusCandidate }
                                                        : {}),
                                                });
                                            }
                                            const held = this.stickyFgHeldFor(run);
                                            if (!isExplicitFocus &&
                                                held &&
                                                focusCandidate.includes('.') &&
                                                this.isStickyFgPromotable(focusCandidate, req, run)) {
                                                const swap = await this.opts.fgStageSticky.swapBundle({
                                                    rootConversationId: held.rootConversationId,
                                                    bundleId: focusCandidate,
                                                    actorId: run.actor.id,
                                                    signal: o.signal,
                                                });
                                                stickyFocusSwapped = swap.tiled && !swap.aborted;
                                            }
                                        }
                                        const focusBundleHint = focusCandidate.includes('.')
                                            ? focusCandidate
                                            : call.app.includes('.')
                                                ? call.app
                                                : undefined;
                                        await switchFgAppIfNeeded(focusBundleHint ?? call.app);
                                        const { appId } = await runFgSessionOp(focusBundleHint, () => {
                                            if (stickyFocusSwapped || isExplicitFocus) {
                                                this.pushState();
                                            }
                                            return this.driver.focusApp(call.app, {
                                                signal: o.signal,
                                                ...actorOpt,
                                                ...(fgSession ? { fgSession } : {}),
                                            });
                                        });
                                        if (appId || call.app) {
                                            this.opts.occludedFreezePolicy?.clearBundle(appId || call.app);
                                        }
                                        // A focus_app is only sent after its card was approved, so
                                        // the resolved app joins the allowed set for the rest of
                                        // the batch.
                                        if (appId) {
                                            policyGateResolved(appId, true);
                                            if (run) {
                                                this.setFgSessionBundle(run.actor.id, appId);
                                                if (isExplicitFocus &&
                                                    !this.isPaused(run) &&
                                                    !stopped() &&
                                                    !this.isAbandoned(run) &&
                                                    !script?.ended?.() &&
                                                    !this.runInactiveOnStream(run)) {
                                                    this.opts.fgStageSticky?.noteExplicitForeground?.({
                                                        rootConversationId: run.rootConversationId,
                                                        bundleId: appId,
                                                        preserveTakeoverPaused: true,
                                                    });
                                                }
                                            }
                                            allowed.add(appId);
                                            // The LS locked the app it named; input to it stays
                                            // inside this batch's locks.
                                            locked.add(appId.toLowerCase());
                                            r1.resolvedBundleId = appId;
                                            if (bg?.notePreviewTarget &&
                                                (stickyFocusSwapped ||
                                                    (isExplicitFocus &&
                                                        Boolean(run &&
                                                            this.isFgStageHeldForRoot(run.rootConversationId))))) {
                                                bg.notePreviewTarget(appId, {
                                                    policy: policy(),
                                                    ...actorOpt,
                                                });
                                            }
                                        }
                                        this.setAppName(appId || call.app);
                                        break;
                                    }
                                    case 'bindApp': {
                                        await policyGate(call.app, false); // P0-1A: never a "Never" app
                                        const b = await background().bindApp(call.app, {
                                            signal: o.signal,
                                            ...(sets.blocked.size > 0
                                                ? { blockedAppIds: [...sets.blocked] }
                                                : {}),
                                            ...actorOpt,
                                        });
                                        // Like focus_app, a bind_app is only sent after its card
                                        // was approved: the app joins the allowed set.
                                        if (b.appId) {
                                            policyGateResolved(b.appId, false);
                                            allowed.add(b.appId);
                                            r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(b.appId, 256);
                                            lastApp = b.appId;
                                            // Its preview tile from the bind on (scripts too).
                                            background().notePreviewTarget?.(b.appId, {
                                                policy: policy(),
                                                ...(Number.isInteger(b.pid) && b.pid > 0
                                                    ? { pid: b.pid }
                                                    : {}),
                                                ...actorOpt,
                                            });
                                        }
                                        this.setAppName(b.appName || b.appId);
                                        break;
                                    }
                                    case 'openFile': {
                                        policyGateResolved(call.app, false); // P0-1A: never a "Never" app
                                        const b = background();
                                        if (!b.openFile || !this.backgroundOpenFileOn(info)) {
                                            const preResolved = !call.app.includes('.') ||
                                                (0, computerOps_1.isFinderAppSpec)(call.app) ||
                                                sets.blocked.size > 0
                                                ? await b.resolveApp(call.app)
                                                : undefined;
                                            if (preResolved) {
                                                policyGateResolved(preResolved, false);
                                            }
                                            if (this.backgroundOpenFileOn(info) !==
                                                this.backgroundOpenFileAdvertised) {
                                                void this.refreshHello();
                                            }
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: open_file is not available on this computer; nothing was performed.', {
                                                appId: preResolved || call.app || undefined,
                                                reason: 'ACTION_NOT_SUPPORTED',
                                                unsupported: {
                                                    reason: 'NO_AX_ACTION',
                                                    fallback: 'NONE',
                                                    code: 'open_file_unavailable',
                                                    ref: '',
                                                },
                                            });
                                        }
                                        const openPolicy = policy();
                                        const alreadyAllowed = openPolicy.allowedAppIds.some((id) => id.toLowerCase() === call.app.toLowerCase());
                                        const resolvedId = alreadyAllowed && sets.blocked.size === 0
                                            ? (0, computerOps_1.isFinderAppSpec)(call.app)
                                                ? computerOps_1.FINDER_BUNDLE_ID
                                                : call.app
                                            : ((b.resolveApp
                                                ? await b.resolveApp(call.app)
                                                : call.app.includes('.') &&
                                                    !/\.app$/i.test(call.app)
                                                    ? call.app
                                                    : undefined) ??
                                                ((0, computerOps_1.isFinderAppSpec)(call.app)
                                                    ? computerOps_1.FINDER_BUNDLE_ID
                                                    : undefined));
                                        if (resolvedId) {
                                            policyGateResolved(resolvedId, false);
                                            if (call.filePath.endsWith('/') &&
                                                !(0, computerOps_1.isFinderAppSpec)(resolvedId)) {
                                                const strictErr = (0, computerOps_1.openFilePathError)(call.filePath, false);
                                                if (strictErr) {
                                                    throw new driver_1.ComputerDriverError('ACTION_FAILED', `INVALID_ARGS: ${strictErr}; nothing was performed.`, { appId: resolvedId });
                                                }
                                            }
                                        }
                                        // Like bind_app, an action-mode OPEN_FILE is only dispatched
                                        // after its control_app consent was approved (or Always /
                                        // preset-admitted, with Never and changed-identity Always
                                        // refused above), so a cold first call may arrive with
                                        // allowedBundleIds: []. Scope this single b.openFile call's
                                        // policy to include the resolved target bundle ID (leaving
                                        // helper allowed_bundle_ids enforcement intact and keeping
                                        // script-mode app.openFile strictly confined to pre-admitted
                                        // script apps), then admit opened.appId once verified.
                                        if (!script &&
                                            resolvedId &&
                                            !sets.blocked.has(resolvedId.toLowerCase()) &&
                                            !openPolicy.allowedAppIds.some((id) => id.toLowerCase() === resolvedId.toLowerCase())) {
                                            openPolicy.allowedAppIds = [
                                                ...openPolicy.allowedAppIds,
                                                resolvedId,
                                            ];
                                        }
                                        const targetApp = resolvedId || call.app;
                                        const opened = await b.openFile(targetApp, call.filePath, {
                                            policy: openPolicy,
                                            ...(sets.blocked.size > 0
                                                ? { blockedAppIds: [...sets.blocked] }
                                                : {}),
                                            signal: o.signal,
                                            ...actorOpt,
                                        });
                                        if (opened.appId) {
                                            if ((0, computerOps_1.isFinderAppSpec)(opened.appId) &&
                                                !(0, computerOps_1.isFinderAppSpec)(targetApp)) {
                                                throw new driver_1.ComputerDriverError('APP_DENIED', 'APP_DENIED: unexpected Finder redirection on open_file; nothing was admitted.', { appId: 'com.apple.finder' });
                                            }
                                            policyGateResolved(opened.appId, false);
                                            allowed.add(opened.appId);
                                            const bundleId = (0, computerOps_1.truncateUtf8)(opened.appId, 256);
                                            r1.resolvedBundleId = bundleId;
                                            lastApp = opened.appId;
                                            const openedWindowId = Number.isFinite(opened.windowId) && opened.windowId > 0
                                                ? Math.trunc(opened.windowId)
                                                : 0;
                                            // When an FG or sticky-FG-promoted `openFile` creates or
                                            // reveals a window (including Finder folders or secondary
                                            // display documents), swap/tile it into the right 70% slot.
                                            if (req.foreground &&
                                                run &&
                                                !this.isPaused(run) &&
                                                !(0, computerOps_1.isSystemSettingsOpenFileSpec)(opened.appId, call.filePath)) {
                                                const openedLower = opened.appId.trim().toLowerCase();
                                                const held = this.stickyFgHeldFor(run);
                                                const skipColdFinderReveal = (0, computerOps_1.isFinderAppSpec)(openedLower) &&
                                                    !call.filePath.endsWith('/') &&
                                                    held?.bundleId.toLowerCase() !== openedLower;
                                                if (held &&
                                                    !skipColdFinderReveal &&
                                                    (held.bundleId.toLowerCase() === openedLower ||
                                                        this.isStickyFgPromotable(opened.appId, req, run))) {
                                                    if (held.bundleId.toLowerCase() !== openedLower) {
                                                        await this.opts.fgStageSticky?.swapBundle({
                                                            rootConversationId: held.rootConversationId,
                                                            bundleId: opened.appId,
                                                            actorId: run.actor.id,
                                                            windowId: openedWindowId,
                                                            signal: o.signal,
                                                        });
                                                        this.pushState();
                                                    }
                                                    try {
                                                        await runFgSessionOp(opened.appId, () => this.driver.focusApp(opened.appId, {
                                                            signal: o.signal,
                                                            ...actorOpt,
                                                            ...(fgSession ? { fgSession } : {}),
                                                            ...(openedWindowId > 0
                                                                ? { windowId: openedWindowId }
                                                                : {}),
                                                            noLaunch: true,
                                                        }));
                                                    }
                                                    catch (focusErr) {
                                                        if (focusErr instanceof driver_1.ComputerDriverError &&
                                                            focusErr.code === 'USER_TAKEOVER') {
                                                            this.opts.fgStageSticky?.noteUserTakeover?.(run.rootConversationId);
                                                            throw focusErr;
                                                        }
                                                    }
                                                }
                                            }
                                            b.notePreviewTarget?.(opened.appId, {
                                                policy: policy(),
                                                ...(openedWindowId > 0
                                                    ? { windowId: openedWindowId }
                                                    : {}),
                                                ...(Number.isInteger(opened.pid) && opened.pid > 0
                                                    ? { pid: opened.pid }
                                                    : {}),
                                                ...actorOpt,
                                            });
                                            out.openedFile = {
                                                bundleId,
                                                name: (0, computerOps_1.truncateUtf8)(opened.appName || opened.appId, 256),
                                                windowId: openedWindowId,
                                                windowTitle: (0, computerOps_1.truncateUtf8)(opened.windowTitle ?? '', 512),
                                            };
                                        }
                                        this.setAppName(opened.appName || opened.appId);
                                        break;
                                    }
                                    case 'axMenu': {
                                        const directDenied = (0, computerOps_1.deniedMenuBundleId)(call.app);
                                        if (directDenied) {
                                            throw new driver_1.ComputerDriverError('APP_DENIED', `APP_DENIED: ${directDenied} cannot be targeted by ax_menu; nothing was performed.`, { appId: directDenied });
                                        }
                                        const b = background();
                                        if (!b.axMenu || !this.axMenuOn(info)) {
                                            await policyGate(call.app, false);
                                            let preApp = call.app;
                                            if (b.resolveApp && !call.app.includes('.')) {
                                                const resolvedId = await b.resolveApp(call.app);
                                                if (resolvedId) {
                                                    const resolvedDenied = (0, computerOps_1.deniedMenuBundleId)(resolvedId);
                                                    if (resolvedDenied) {
                                                        throw new driver_1.ComputerDriverError('APP_DENIED', `APP_DENIED: ${resolvedDenied} cannot be targeted by ax_menu; nothing was performed.`, { appId: resolvedDenied });
                                                    }
                                                    policyGateResolved(resolvedId, false);
                                                    preApp = resolvedId;
                                                }
                                            }
                                            if (this.axMenuOn(info) !== this.axMenuAdvertised) {
                                                void this.refreshHello();
                                            }
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: ax_menu is not available on this computer; nothing was performed.', {
                                                appId: preApp || undefined,
                                                reason: 'ACTION_NOT_SUPPORTED',
                                                unsupported: {
                                                    reason: 'NO_AX_ACTION',
                                                    fallback: 'NONE',
                                                    code: 'ax_menu_unavailable',
                                                    ref: '',
                                                },
                                            });
                                        }
                                        // Strictly background (foreground=false): never activates,
                                        // never marks fgSession, enforces "Never" and Always policy.
                                        await policyGate(call.app, false);
                                        let targetApp = call.app;
                                        if (b.resolveApp && !call.app.includes('.')) {
                                            const resolvedId = await b.resolveApp(call.app);
                                            if (resolvedId) {
                                                const resolvedDenied = (0, computerOps_1.deniedMenuBundleId)(resolvedId);
                                                if (resolvedDenied) {
                                                    throw new driver_1.ComputerDriverError('APP_DENIED', `APP_DENIED: ${resolvedDenied} cannot be targeted by ax_menu; nothing was performed.`, { appId: resolvedDenied });
                                                }
                                                policyGateResolved(resolvedId, false);
                                                targetApp = resolvedId;
                                            }
                                        }
                                        const menuPolicy = policy();
                                        if (targetApp.includes('.') &&
                                            !menuPolicy.allowedAppIds.some((id) => id.toLowerCase() === targetApp.toLowerCase())) {
                                            throw new driver_1.ComputerDriverError('APP_NOT_ALLOWED', `APP_NOT_ALLOWED: ${targetApp} is not in allowed_bundle_ids; nothing was performed.`, { appId: targetApp });
                                        }
                                        const menuFreezeApp = targetApp.includes('.') || allowed.size !== 1
                                            ? targetApp
                                            : [...allowed][0];
                                        checkDirectOccludedFreeze('axMenu', menuFreezeApp, undefined, {
                                            allowSingleWindowFallback: true,
                                        });
                                        const menuRes = await b.axMenu(targetApp, call.menuPath, {
                                            policy: menuPolicy,
                                            ...(gate ? { gate } : {}),
                                            ...(sets.blocked.size > 0
                                                ? { blockedAppIds: [...sets.blocked] }
                                                : {}),
                                            signal: o.signal,
                                            ...actorOpt,
                                        });
                                        const reachedId = menuRes.appId || targetApp;
                                        if (reachedId) {
                                            const postDenied = (0, computerOps_1.deniedMenuBundleId)(reachedId);
                                            if (postDenied) {
                                                throw new driver_1.ComputerDriverError('APP_DENIED', `APP_DENIED: ${postDenied} cannot be targeted by ax_menu.`, { appId: postDenied });
                                            }
                                            policyGateResolved(reachedId, false);
                                            if (reachedId.includes('.') &&
                                                !menuPolicy.allowedAppIds.some((id) => id.toLowerCase() === reachedId.toLowerCase())) {
                                                throw new driver_1.ComputerDriverError('APP_NOT_ALLOWED', `APP_NOT_ALLOWED: ${reachedId} is not in allowed_bundle_ids.`, { appId: reachedId });
                                            }
                                            allowed.add(reachedId);
                                            r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(reachedId, 256);
                                            lastApp = reachedId;
                                            this.setAppName(reachedId);
                                        }
                                        const normPath = menuRes.path.length > 0
                                            ? [...menuRes.path]
                                            : [...call.menuPath];
                                        const selectedTitle = menuRes.selected || normPath[normPath.length - 1] || '';
                                        out.menuResult = {
                                            selected: selectedTitle,
                                            path: normPath,
                                            ...(menuRes.mark ? { mark: menuRes.mark } : {}),
                                            ...(typeof menuRes.checked === 'boolean'
                                                ? { checked: menuRes.checked }
                                                : {}),
                                        };
                                        break;
                                    }
                                    case 'axSnapshot': {
                                        const so = {
                                            appId: call.appId,
                                            includeMenubar: call.includeMenubar,
                                            ...(script?.axMaxNodes !== undefined
                                                ? { maxNodes: script.axMaxNodes }
                                                : {}),
                                            ...o,
                                        };
                                        if (call.windowId !== undefined) {
                                            so.windowId = call.windowId;
                                        }
                                        const selectedBase = !req.axSnapshotAfter
                                            ? await resolveAxBase(call.appId, call.windowId ?? 0, call.includeMenubar === true)
                                            : undefined;
                                        if (selectedBase) {
                                            so.aliasRefs = selectedBase.refs;
                                        }
                                        // Pin only when any remaining actions are gate-free,
                                        // read-only WAITs so a later gated op parking under
                                        // !axSnapshotAfter cannot clobber the prior pinned baseline.
                                        if (deliverAxDiff &&
                                            !req.axSnapshotAfter &&
                                            req.actions
                                                .slice(i + 1)
                                                .every((later) => later.type === computer_payload_pb_1.ComputerActionType.WAIT) &&
                                            this.axDiffOn()) {
                                            so.pinBaseline = true;
                                        }
                                        const snap = await background().axSnapshot(so);
                                        result.axSnapshotText = (0, computerOps_1.truncateSnapshot)(snap.text, computerOps_1.MAX_AX_SNAPSHOT_BYTES);
                                        out.axTruncated =
                                            snap.truncated === true ||
                                                result.axSnapshotText !== snap.text;
                                        const axWinId = sanitizeWindowId(snap.targetWindow?.windowId);
                                        if (snap.targetWindow && axWinId > 0) {
                                            out.axWindowId = axWinId;
                                            if (Number.isFinite(snap.targetWindow.widthPoints) &&
                                                snap.targetWindow.widthPoints > 0 &&
                                                Number.isFinite(snap.targetWindow.heightPoints) &&
                                                snap.targetWindow.heightPoints > 0) {
                                                out.axWindowGeometry = {
                                                    windowId: axWinId,
                                                    widthPoints: snap.targetWindow.widthPoints,
                                                    heightPoints: snap.targetWindow.heightPoints,
                                                };
                                            }
                                        }
                                        axDelivered = {
                                            appId: snap.appId || call.appId,
                                            windowId: snap.targetWindow?.windowId ?? 0,
                                            includeMenubar: call.includeMenubar === true,
                                            text: result.axSnapshotText,
                                            truncated: out.axTruncated,
                                            ...(snap.aliases ? { aliases: snap.aliases } : {}),
                                            askedApp: call.appId,
                                            ...(selectedBase?.entry
                                                ? { baseEntry: selectedBase.entry }
                                                : {}),
                                            ...(selectedBase ? { baseId: selectedBase.baseId } : {}),
                                        };
                                        if (snap.appId) {
                                            r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(snap.appId, 256);
                                        }
                                        lastApp = snap.appId || call.appId;
                                        snapApps.set(snap.epoch, lastApp);
                                        this.noteActorSnapTarget(run?.actor.id, snap.epoch, lastApp, axWinId);
                                        break;
                                    }
                                    case 'axPress': {
                                        if (!clickRef && !call.clickRef) {
                                            checkRefDirectOccludedFreeze('axPress', call.ref, a.app);
                                            lastApp = reached(await background().axPress(call.ref, o));
                                            break;
                                        }
                                        // Script mode's clickRef: confined like AX_PRESS (the
                                        // ref's app) and like foreground input (the batch's locks).
                                        const b = background();
                                        if (!b.clickRef) {
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: this surface has no clickRef; use axPress', { reason: 'ACTION_NOT_SUPPORTED' });
                                        }
                                        const useRestoreFront = Boolean(approved?.restoreFront && call.clickRef);
                                        const t = await runFgSessionOp(undefined, () => b.clickRef(call.ref, useRestoreFront
                                            ? { ...io, restoreFront: true }
                                            : { ...io, ...(fgSession ? { fgSession } : {}) }), () => !useRestoreFront);
                                        if (run && fgSession && t.appId) {
                                            this.setFgSessionBundle(run.actor.id, t.appId);
                                        }
                                        if (t.foregroundStep) {
                                            out.fgStep = {
                                                app: t.foregroundStep.app || t.appId,
                                                restoredFront: t.foregroundStep.restoredFront,
                                                skipped: t.foregroundStep.skipped ?? '',
                                            };
                                        }
                                        lastApp = reached(t);
                                        if (lastApp) {
                                            this.opts.occludedFreezePolicy?.clearBundle(lastApp);
                                        }
                                        break;
                                    }
                                    case 'axSetValue':
                                        checkRefDirectOccludedFreeze('axSetValue', call.ref, a.app);
                                        lastApp = reached(await background().axSetValue(call.ref, call.text, {
                                            ...o,
                                            confirm: call.confirm,
                                        }));
                                        break;
                                    case 'axSelect':
                                        checkRefDirectOccludedFreeze('axSelect', call.ref, a.app);
                                        lastApp = reached(await background().axSelect(call.ref, o));
                                        break;
                                    case 'axKey': {
                                        // Background keys (SkyLightBridge): only on a surface
                                        // that has them; the helper re-checks its own key path.
                                        const b = background();
                                        if (!b.axKey) {
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: this surface has no background keys', {
                                                appId: call.appId || lastApp || undefined,
                                                reason: 'ACTION_NOT_SUPPORTED',
                                                unsupported: {
                                                    reason: 'NO_AX_ACTION',
                                                    fallback: 'NONE',
                                                    code: 'bg_key_unavailable',
                                                    ref: call.ref ?? '',
                                                },
                                            });
                                        }
                                        checkRefDirectOccludedFreeze('axKey', call.ref, call.appId || a.app, call.windowId);
                                        const keyTarget = await b.axKey(call.ref, call.keys, call.appId || call.windowId
                                            ? {
                                                ...o,
                                                ...(call.appId ? { app: call.appId } : {}),
                                                ...(call.windowId ? { windowId: call.windowId } : {}),
                                            }
                                            : o);
                                        lastApp = reached(keyTarget) || call.appId || lastApp;
                                        break;
                                    }
                                    case 'axType': {
                                        // Background Unicode typing (SkyLightBridge): only on a
                                        // surface that advertises backgroundType; never escalates.
                                        const b = background();
                                        if (!b.axType || !this.backgroundTypeOn(info)) {
                                            if (this.backgroundTypeOn(info) !==
                                                this.backgroundTypeAdvertised) {
                                                void this.refreshHello();
                                            }
                                            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: this surface has no background typing', {
                                                appId: call.appId || lastApp || undefined,
                                                reason: 'ACTION_NOT_SUPPORTED',
                                                unsupported: {
                                                    reason: 'NO_AX_ACTION',
                                                    fallback: 'NONE',
                                                    code: 'bg_type_unavailable',
                                                    ref: call.ref ?? '',
                                                },
                                            });
                                        }
                                        checkRefDirectOccludedFreeze('axType', call.ref, call.appId || a.app, call.windowId);
                                        const typedTarget = await b.axType(call.text, {
                                            ...o,
                                            ...(call.ref ? { ref: call.ref } : {}),
                                            ...(call.appId ? { app: call.appId } : {}),
                                            ...(call.windowId ? { windowId: call.windowId } : {}),
                                        });
                                        lastApp = reached(typedTarget) || call.appId || lastApp;
                                        break;
                                    }
                                    case 'axScroll':
                                        checkRefDirectOccludedFreeze('axScroll', call.ref, a.app);
                                        lastApp = reached(await background().axScroll(call.ref, {
                                            deltaXLines: call.deltaXLines,
                                            deltaYLines: call.deltaYLines,
                                        }, o));
                                        break;
                                    case 'windowScreenshot': {
                                        if (script?.trailing !== true &&
                                            call.windowId !== undefined &&
                                            call.windowId > 0) {
                                            const preShotApp = call.appId.includes('.') || allowed.size !== 1
                                                ? call.appId
                                                : [...allowed][0];
                                            checkDirectOccludedFreeze('windowScreenshot', preShotApp, call.windowId);
                                        }
                                        const wo = {
                                            appId: call.appId,
                                            maxLongEdgePx: (0, computerOps_1.clamp)(req.maxScreenshotLongEdgePx || computerOps_1.DEFAULT_LONG_EDGE_PX, computerOps_1.MIN_LONG_EDGE_PX, computerOps_1.MAX_LONG_EDGE_PX),
                                            ...o,
                                        };
                                        if (call.windowId !== undefined) {
                                            wo.windowId = call.windowId;
                                        }
                                        const shot = await background().windowScreenshot(wo);
                                        const capturedApp = shot.appId || call.appId;
                                        const capturedWid = sanitizeWindowId(shot.targetWindow.windowId);
                                        if (script?.trailing !== true) {
                                            checkDirectOccludedFreeze('windowScreenshot', capturedApp, capturedWid > 0 ? capturedWid : call.windowId, {
                                                allowSingleWindowFallback: capturedWid <= 0 &&
                                                    !(call.windowId !== undefined && call.windowId > 0),
                                                shotFreeze: shot.occludedFreeze,
                                            });
                                        }
                                        out.blob = {
                                            name: 'window_screenshot',
                                            mimeType: 'image/png',
                                            data: shot.png,
                                            widthPx: shot.widthPx,
                                            heightPx: shot.heightPx,
                                        };
                                        result.screenshotWidthPx = shot.widthPx;
                                        result.screenshotHeightPx = shot.heightPx;
                                        // The window's own app (resolved by the surface) over the
                                        // request's string, which may be a display name.
                                        result.windowGeometry = (0, protobuf_1.create)(computer_payload_pb_1.ComputerWindowGeometrySchema, {
                                            ...(0, computerOps_1.toProtoWindowGeometry)(shot.appId || call.appId, shot.targetWindow),
                                            windowId: sanitizeWindowId(shot.targetWindow.windowId),
                                        });
                                        result.browserPages = (0, computerOps_1.toProtoBrowserPages)(shot.browserPages);
                                        windowShot = true;
                                        if (run && hasValidWindowGeometry(result.windowGeometry)) {
                                            // Window coordinates resolve against this capture.
                                            this.noteWindowShot(run.actor.id, {
                                                app: shot.appId || call.appId,
                                                windowId: result.windowGeometry.windowId,
                                                x: shot.targetWindow.x,
                                                y: shot.targetWindow.y,
                                                widthPoints: shot.targetWindow.widthPoints,
                                                heightPoints: shot.targetWindow.heightPoints,
                                            });
                                        }
                                        if (shot.appId) {
                                            r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(shot.appId, 256);
                                        }
                                        r1.targetBounds = (0, computerOps_1.toProtoRect)({
                                            x: shot.targetWindow.x,
                                            y: shot.targetWindow.y,
                                            width: shot.targetWindow.widthPoints,
                                            height: shot.targetWindow.heightPoints,
                                        });
                                        lastApp = shot.appId || call.appId;
                                        break;
                                    }
                                    default:
                                        break;
                                }
                            }
                        }
                        catch (err) {
                            r1.ok = false;
                            if (err instanceof driver_1.ComputerGatedError) {
                                // P0-1B: the op did not run.
                                noScreenshot = true;
                                const g = err.gated;
                                if (g.bundleId) {
                                    r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(g.bundleId, 256);
                                }
                                if (stopped() ||
                                    this.isPaused(run) ||
                                    this.isAbandoned(run) ||
                                    script?.ended?.()) {
                                    // A stop/pause/abandon/timeout raced with the gated call:
                                    // do not park an orphaned op.
                                    r1.errorCode = stopped()
                                        ? this.agentFenceResult(run).code
                                        : this.isPaused(run)
                                            ? this.pausedResult(run).code
                                            : 'ACTION_FAILED';
                                    r1.error = stopped()
                                        ? this.agentFenceResult(run).text
                                        : this.isPaused(run)
                                            ? this.pausedResult(run).text
                                            : computerOps_1.ERR_TEXT.ABANDONED;
                                }
                                else if (!req.confirmationSupported || !run) {
                                    r1.errorCode = 'NEEDS_CONFIRMATION_UNSUPPORTED';
                                    r1.error = `NEEDS_CONFIRMATION_UNSUPPORTED: this action (${(0, parkedOps_1.confirmCategory)(g.category)} in ${g.appName || g.bundleId || 'the app'}) needs the user's confirmation, which this client can't ask for. It was not performed; stop and tell the user.`;
                                }
                                else {
                                    const source = g.ruleId && g.ruleId !== 'fg.step'
                                        ? 'layer1'
                                        : gate && 'classify' in gate && gate.force
                                            ? 'layer2'
                                            : 'layer1';
                                    const dragRefs = script?.dragRefs ?? approved?.dragRefs;
                                    const rep = !approved
                                        ? await this.tryCarryReplay(run, req, a, g, source, hardOnly, explicitLayer2, clickRef, sets.blocked, allowed, locked, dragRefs, script)
                                        : undefined;
                                    if (rep) {
                                        carried = true;
                                        const rr = rep.result.results[0];
                                        r1.ok = Boolean(rep.result.ok && rr?.ok);
                                        r1.errorCode = rr?.errorCode || rep.result.errorCode;
                                        r1.error = rr?.error || rep.result.error;
                                        r1.resolvedBundleId =
                                            rr?.resolvedBundleId || r1.resolvedBundleId;
                                        if (rr?.targetBounds) {
                                            r1.targetBounds = rr.targetBounds;
                                        }
                                        if (rr?.unsupported) {
                                            r1.unsupported = rr.unsupported;
                                        }
                                        if (rr?.blockedHost) {
                                            r1.blockedHost = rr.blockedHost;
                                        }
                                        if (rr?.bgAmbiguous) {
                                            r1.bgAmbiguous = true;
                                        }
                                        if (rr?.repeatSuppressed) {
                                            r1.repeatSuppressed = true;
                                        }
                                        if (rep.bgMutationUnverified) {
                                            carriedBgUnverified = true;
                                        }
                                        lastApp = g.bundleId || lastApp;
                                        noScreenshot = !r1.ok;
                                    }
                                    else {
                                        const op = this.parkGated(run, req, a, g, source, clickRef, [...allowed], [...locked], dragRefs, explicitLayer2, hardOnly, Boolean(script?.stickyForeground));
                                        result.confirmation = this.confirmationProto(op);
                                        r1.errorCode = 'NEEDS_CONFIRMATION';
                                        r1.error =
                                            "NEEDS_CONFIRMATION: this action needs the user's confirmation; it was not performed.";
                                    }
                                }
                            }
                            else {
                                const cref = callRef(call);
                                if (cref) {
                                    // Snapshot the element's app for the recovery (e.g. after
                                    // STALE_REF), if known.
                                    lastApp = appOfRef(cref, snapApps, allowed);
                                }
                                if (err instanceof driver_1.ComputerDriverError) {
                                    // A script classifies on the surface's finer reason, except a
                                    // non-fence reason must never mask a SCRIPT_NO_FRAME err.code
                                    // (e.g. Windows msaa_bridge APP_DENIED + reason CONFINEMENT).
                                    // Also promote Windows/macOS ACTION_FAILED + WINDOW_PROTECTED
                                    // in non-script calls so L1 sees WINDOW_PROTECTED without a
                                    // separate wire reason field (never via unsupported.reason).
                                    r1.errorCode = exports.SCRIPT_NO_FRAME.has(err.code)
                                        ? err.code
                                        : (script && err.reason) ||
                                            (err.code === 'ACTION_FAILED' &&
                                                err.reason === 'WINDOW_PROTECTED'
                                                ? 'WINDOW_PROTECTED'
                                                : err.code);
                                    if (err.reason) {
                                        out.errorReason = err.reason;
                                    }
                                    r1.error = (0, scriptMediator_1.stripInternalFreezeTags)(err.message);
                                    // A failed foreground step: what its front-app restore did.
                                    if (err.foregroundStep) {
                                        out.fgStep = {
                                            app: err.foregroundStep.app || err.appId || '',
                                            restoredFront: err.foregroundStep.restoredFront,
                                            skipped: err.foregroundStep.skipped,
                                        };
                                    }
                                    if (err.blockedHost) {
                                        r1.blockedHost = (0, computerOps_1.truncateUtf8)(err.blockedHost, 253);
                                    }
                                    // Foreground focus bounce onto the running Hub's own process
                                    // (e.g. an admitted target app crashed, quit, or dismissed a
                                    // modal and macOS returned frontmost to self Hub — both dev
                                    // `com.github.Electron` and packaged `com.google.antigravity*`):
                                    // no input was sent to self Hub; surface recoverable
                                    // `TARGET_CHANGED` instead of poisoning the consecutive
                                    // `APP_DENIED` stopper or attributing the op to self Hub.
                                    // Reuse `io.policy.allowedAppIds` from `inputPolicy()` so
                                    // user-blocked Never apps (`sets.blocked`), background-only
                                    // Always apps (`sets.admitted`), and non-locked apps are
                                    // excluded and filtered-to-empty lists fail closed.
                                    const mouseTargetApp = call.kind === 'mouse'
                                        ? call.action.window?.appId || winShot?.app || ''
                                        : '';
                                    const activeFgBundle = run
                                        ? this.fgSessions.get(run.actor.id)?.bundleId
                                        : undefined;
                                    const selfHubBounce = !cref &&
                                        (call.kind === 'key' ||
                                            call.kind === 'text' ||
                                            call.kind === 'mouse')
                                        ? (0, computerOps_1.remapFgSelfHubBounce)({
                                            errorCode: err.code,
                                            errorAppId: err.appId,
                                            errorPid: err.pid,
                                            errorIsSelfHub: err.isSelfHub,
                                            selfHubBounce: err.selfHubBounce,
                                            hubSelfPid: this.hubSelfPid,
                                            foreground: req.foreground && actionIsFg(a),
                                            action: a,
                                            mouseBgOnly,
                                            mouseTargetApp,
                                            isConfirmationReplay: Boolean(approved),
                                            allowedBundleIds: io.policy.allowedAppIds,
                                            preferredTargetApp: activeFgBundle || lastApp || undefined,
                                        })
                                        : undefined;
                                    // F2: the app an attempted action reached, also on failure
                                    // (never stamp self Hub's bundle ID on a focus-bounce miss).
                                    if (!selfHubBounce && err.appId && !r1.resolvedBundleId) {
                                        r1.resolvedBundleId = (0, computerOps_1.truncateUtf8)(err.appId, 256);
                                    }
                                    if (!selfHubBounce &&
                                        err.appId &&
                                        (cref ||
                                            call.kind === 'axType' ||
                                            call.kind === 'axKey' ||
                                            call.kind === 'axMenu')) {
                                        // The surface knows the target app: snapshot that one.
                                        lastApp = err.appId;
                                    }
                                    // An allowed app the batch holds no lock on: another agent's.
                                    const app = err.appId?.toLowerCase() ?? '';
                                    let lockRemapped = false;
                                    if (selfHubBounce) {
                                        r1.errorCode = selfHubBounce.code;
                                        r1.error = selfHubBounce.text;
                                        lockRemapped = true;
                                    }
                                    else if (confineToLocks &&
                                        err.code === 'APP_NOT_ALLOWED' &&
                                        actionIsFg(a) &&
                                        app &&
                                        !locked.has(app) &&
                                        [...allowed].some((id) => id.toLowerCase() === app)) {
                                        r1.errorCode = 'TARGET_CHANGED';
                                        r1.error = computerOps_1.ERR_TEXT.TARGET_CHANGED_LOCKED;
                                        lockRemapped = true;
                                    }
                                    // P0-1A: a "Never" app, or foreground on an Always one.
                                    const m = selfHubBounce
                                        ? undefined
                                        : (0, appAdmission_1.remapRefusal)(err.code, err.appId, sets);
                                    if (m) {
                                        r1.errorCode = m.code;
                                        r1.error = m.text;
                                    }
                                    // The ladder: enforce `Background -> Foreground -> ASK_USER`
                                    // (not after a policy or lock remap: those win).
                                    if (!m && !lockRemapped) {
                                        const u = err.unsupported;
                                        const codeBase = (0, errors_1.unsupportedCodeBase)(u?.code);
                                        const mouseTargetApp = call.kind === 'mouse'
                                            ? call.action.window?.appId || winShot?.app || ''
                                            : '';
                                        const streakApp = err.appId ||
                                            r1.resolvedBundleId ||
                                            a.app ||
                                            mouseTargetApp ||
                                            (call.kind === 'mouse' ? '' : lastApp) ||
                                            '';
                                        const executedInBg = !actionIsFg(a) || mouseBgOnly;
                                        const isHoverOccluded = codeBase === 'hover_occluded' ||
                                            err.reason === 'HOVER_OCCLUDED';
                                        const isHelperOccludedFrozen = err.code === 'ACTION_FAILED' &&
                                            codeBase === 'occluded_source_frozen';
                                        const isOffViewport = codeBase === 'element_out_of_viewport' ||
                                            u?.reason === 'ELEMENT_OFF_VIEWPORT';
                                        const isSkyLightHead = (0, driver_1.hasSkyLightFallbackCodeHead)(u?.code);
                                        const isCoveredOrNotFocused = !isHoverOccluded &&
                                            !isHelperOccludedFrozen &&
                                            !isOffViewport &&
                                            !isSkyLightHead &&
                                            (codeBase === 'not_focused' ||
                                                codeBase.startsWith('covered_') ||
                                                (u?.reason === 'NOT_FOCUSED' && codeBase === ''));
                                        const fgStepEligible = this.foregroundStepAdvertised &&
                                            req.confirmationSupported;
                                        const alreadyFg = Boolean(req.foreground && (actionIsFg(a) || clickRef));
                                        // Scope cached-latch 1st-attempt promotion to non-pointer
                                        // covered/not-focused failures with an explicit `windowId > 0`:
                                        // pointer ops already evaluate live helper guards
                                        // (`bgWindowEligibleForE1FreezeEscalation`) and stamp
                                        // `occluded_source_frozen` directly, and `windowId === 0`
                                        // ref actions must not match a sibling window's latch.
                                        const e1PolicyEscalated = err.code === 'ACTION_FAILED' &&
                                            call.kind !== 'mouse' &&
                                            !isHoverOccluded &&
                                            !isHelperOccludedFrozen &&
                                            Boolean(streakApp) &&
                                            a.windowId > 0 &&
                                            isCoveredOrNotFocused &&
                                            this.opts.occludedFreezePolicy?.evaluate({
                                                bundleId: streakApp,
                                                windowId: a.windowId,
                                                pureSemanticAxSuccess: false,
                                                foregroundAllowed: fgStepEligible,
                                                alreadyForeground: alreadyFg,
                                            }).escalate === true;
                                        const isOccludedFrozenEscalate = isHelperOccludedFrozen || e1PolicyEscalated;
                                        let handledOccludedFrozen = false;
                                        if (isOccludedFrozenEscalate) {
                                            const frozenDecision = this.occludedFreezeFallback(streakApp, req, this.currentAdmissionSets(req), locked, allowed);
                                            if (frozenDecision === 'blocked') {
                                                handledOccludedFrozen = true;
                                                if (run && streakApp) {
                                                    this.clearBgEscalationStreaks(run.actor.id, streakApp);
                                                }
                                                r1.errorCode = 'APP_BLOCKED_BY_USER';
                                                r1.error = appAdmission_1.ADMISSION_TEXT.blocked(streakApp);
                                                noScreenshot = true;
                                            }
                                            else if (u?.fallback !== 'ASK_USER' &&
                                                u?.fallback !== 'WAIT_FOR_USER' &&
                                                !(0, errors_1.hasNonFgPolicyToken)(err.code) &&
                                                !(0, errors_1.hasNonFgPolicyToken)(err.reason) &&
                                                !(0, errors_1.hasNonFgPolicyToken)(u?.reason) &&
                                                !(0, errors_1.hasNonFgPolicyToken)(u?.code) &&
                                                !(0, errors_1.isFgPostRaiseCoverCode)(u?.code)) {
                                                handledOccludedFrozen = true;
                                                if (run && streakApp) {
                                                    if (isHelperOccludedFrozen) {
                                                        this.clearBgEscalationStreaks(run.actor.id, streakApp);
                                                    }
                                                    else {
                                                        this.noteBgEscalationFailure(run.actor.id, streakApp);
                                                    }
                                                }
                                                if (isHelperOccludedFrozen &&
                                                    err.reason === 'ACTION_NOT_SUPPORTED') {
                                                    r1.errorCode = 'ACTION_NOT_SUPPORTED';
                                                }
                                                const frozenFb = frozenDecision === 'foreground' && executedInBg
                                                    ? 'FOREGROUND_STEP'
                                                    : 'ASK_USER';
                                                if (frozenFb === 'ASK_USER' &&
                                                    executedInBg &&
                                                    !(this.foregroundStepAdvertised &&
                                                        req.confirmationSupported)) {
                                                    out.fgFallbackDowngraded = true;
                                                }
                                                if (frozenFb === 'FOREGROUND_STEP' && streakApp) {
                                                    const clearWid = a.windowId > 0 ? a.windowId : directFrozenWindowId;
                                                    if (clearWid > 0) {
                                                        this.opts.occludedFreezePolicy?.clearWindow(streakApp, clearWid);
                                                    }
                                                    else {
                                                        this.opts.occludedFreezePolicy?.clearBundle(streakApp);
                                                    }
                                                }
                                                const preserveE1Reason = e1PolicyEscalated && frozenFb === 'FOREGROUND_STEP';
                                                const outFrozenReasonStr = preserveE1Reason && u?.reason
                                                    ? u.reason
                                                    : 'TARGET_COVERED';
                                                const outFrozenCode = preserveE1Reason && u?.code
                                                    ? u.code
                                                    : 'occluded_source_frozen';
                                                r1.unsupported = {
                                                    reason: computer_payload_pb_1.ComputerUnsupported_Reason[outFrozenReasonStr] ?? computer_payload_pb_1.ComputerUnsupported_Reason.TARGET_COVERED,
                                                    fallback: computer_payload_pb_1.ComputerUnsupported_Fallback[frozenFb] ??
                                                        computer_payload_pb_1.ComputerUnsupported_Fallback.UNSPECIFIED,
                                                    code: (0, computerOps_1.truncateUtf8)(outFrozenCode, 64),
                                                    ref: (0, computerOps_1.truncateUtf8)(u ? u.ref : cref || '', 64),
                                                };
                                                this.log(`[ComputerUse] ${(0, computerOps_1.actionKind)(a)} unsupported reason=${outFrozenReasonStr} fallback=${frozenFb} code=${outFrozenCode}`);
                                            }
                                        }
                                        if (!handledOccludedFrozen && !m && !lockRemapped) {
                                            const currentSets = this.currentAdmissionSets(req);
                                            const resolved = this.resolveEscalationUnsupported({
                                                err,
                                                actorId: run?.actor.id,
                                                appId: streakApp,
                                                executedInBg,
                                                isReadOnly: isReadOnlyBatchActionType(a.type),
                                                isScript: Boolean(script),
                                                confirmationSupported: req.confirmationSupported,
                                                blockedApps: currentSets.blocked,
                                                admissionSets: currentSets,
                                                req,
                                                fallbackRef: cref || '',
                                            });
                                            if (resolved.appBlocked) {
                                                r1.errorCode = 'APP_BLOCKED_BY_USER';
                                                r1.error = appAdmission_1.ADMISSION_TEXT.blocked(streakApp);
                                                noScreenshot = true;
                                            }
                                            else {
                                                if (resolved.errorCodeOverride) {
                                                    r1.errorCode = resolved.errorCodeOverride;
                                                }
                                                if (resolved.fgFallbackDowngraded) {
                                                    out.fgFallbackDowngraded = true;
                                                }
                                                if (resolved.unsupported) {
                                                    const eu = resolved.unsupported;
                                                    r1.unsupported = {
                                                        reason: computer_payload_pb_1.ComputerUnsupported_Reason[eu.reason] ??
                                                            computer_payload_pb_1.ComputerUnsupported_Reason.REASON_UNSPECIFIED,
                                                        fallback: computer_payload_pb_1.ComputerUnsupported_Fallback[eu.fallback] ?? computer_payload_pb_1.ComputerUnsupported_Fallback.UNSPECIFIED,
                                                        code: (0, computerOps_1.truncateUtf8)(eu.code, 64),
                                                        ref: (0, computerOps_1.truncateUtf8)(eu.ref, 64),
                                                    };
                                                    const routesSuffix = eu.attemptedRoutes?.length
                                                        ? ` routes=${eu.attemptedRoutes.join(',')}`
                                                        : '';
                                                    this.log(`[ComputerUse] ${(0, computerOps_1.actionKind)(a)} unsupported reason=${eu.reason} fallback=${eu.fallback} code=${eu.code || '-'}${routesSuffix}`);
                                                }
                                            }
                                        }
                                    }
                                }
                                else {
                                    r1.errorCode = 'ACTION_FAILED';
                                    r1.error = `ACTION_FAILED: ${String(err)}`;
                                }
                            }
                        }
                        if (run) {
                            const cref = callRef(call);
                            const verifiedCallApp = r1.resolvedBundleId ||
                                (cref ? appOfRef(cref, snapApps, allowed) : '');
                            const rawCallApp = ('app' in call && typeof call.app === 'string'
                                ? call.app
                                : 'appId' in call && typeof call.appId === 'string'
                                    ? call.appId
                                    : '') || a.app;
                            const callApp = verifiedCallApp || rawCallApp || lastApp;
                            const callWin = 'windowId' in call && typeof call.windowId === 'number'
                                ? call.windowId
                                : a.windowId;
                            const ro = READ_ONLY_CALLS.has(call.kind);
                            const sameAppFocusPrep = call.kind === 'focusApp' &&
                                r1.ok &&
                                isCarryRevokeBundleId(verifiedCallApp);
                            if (!approved && !carried) {
                                if ((!ro && !sameAppFocusPrep) || !r1.ok) {
                                    this.revokeActorCarryOver(run.actor.id);
                                }
                                else {
                                    const expectsAppLock = call.kind === 'bindApp' ||
                                        ((call.kind === 'axSnapshot' ||
                                            call.kind === 'windowScreenshot') &&
                                            Boolean(a.app.trim()));
                                    this.carryOver.clearOnShift(run.actor.id, {
                                        bundleId: sameAppFocusPrep ? verifiedCallApp : callApp,
                                        windowId: sameAppFocusPrep ? 0 : callWin,
                                        readOnly: true,
                                        ...(expectsAppLock ? { locked: [...locked] } : {}),
                                    });
                                }
                            }
                            if (!ro) {
                                if (isCarryRevokeBundleId(verifiedCallApp)) {
                                    this.revokeBundleCarryOver(verifiedCallApp, run.actor.id);
                                }
                                else {
                                    // Narrow strictly on verified resolved bundle IDs; any
                                    // unverified or unresolved mutating call (incl. FG key/text,
                                    // unresolved mouse after lastApp, or unverified `draw.io` /
                                    // `Notes.app` / `a.app`) revokes all other actors fail-closed.
                                    this.revokeOtherActorsCarryOver(run.actor.id);
                                }
                            }
                        }
                    }
                }
                // No activity once the agent was paused, stopped, abandoned or
                // taken over: its row must not come back after it. A SCREENSHOT's
                // comes once the capture settled.
                if (a.type !== computer_payload_pb_1.ComputerActionType.SCREENSHOT &&
                    run &&
                    !this.isPaused(run) &&
                    !stopped() &&
                    !this.isAbandoned(run) &&
                    r1.errorCode !== 'USER_TAKEOVER') {
                    const aBounds = r1.targetBounds
                        ? {
                            x: Number(r1.targetBounds.xPoints ?? 0),
                            y: Number(r1.targetBounds.yPoints ?? 0),
                            width: Number(r1.targetBounds.widthPoints ?? 0),
                            height: Number(r1.targetBounds.heightPoints ?? 0),
                        }
                        : undefined;
                    // The agent's visual hint (display only, V-1..V-5): where the
                    // indicator goes in the element's window; never what is acted on.
                    const hinted = isElementAction(a)
                        ? hintedPlacement(a.visualHint, windowBounds, aBounds)
                        : undefined;
                    const ev = {
                        kind: clickRef ? 'click_ref' : (0, computerOps_1.actionKind)(a),
                        // WAIT is mode-neutral: the agent's sticky mode; background
                        // window_click reports background so overlays match its route.
                        mode: mouseOut?.background || mouseBgOnly
                            ? 'background'
                            : actionIsFg(a) ||
                                (a.type === computer_payload_pb_1.ComputerActionType.WAIT &&
                                    this.foregroundActors.has(run.actor.id))
                                ? 'foreground'
                                : 'background',
                        ok: r1.ok !== false,
                    };
                    const evAppId = r1.resolvedBundleId ||
                        mouseOut?.appId ||
                        (a.windowId > 0 ? a.app || lastApp : '');
                    if (evAppId) {
                        ev.appId = evAppId;
                    }
                    if (hinted) {
                        ev.hinted = true;
                        ev.point = hinted.point;
                        if (hinted.bounds) {
                            ev.bounds = hinted.bounds;
                        }
                    }
                    else if (aBounds) {
                        ev.bounds = aBounds;
                    }
                    // Global display point for pointer ops (both display-scoped and
                    // window-scoped across foreground and background routes, so liveview
                    // cursors follow every pointer op and drag).
                    if ((0, computerOps_1.isPointerAction)(a)) {
                        const scrollWithoutPoint = a.type === computer_payload_pb_1.ComputerActionType.SCROLL && !a.hasPoint;
                        let pt;
                        if (a.windowId > 0) {
                            pt =
                                mouseOut?.point ??
                                    (a.type === computer_payload_pb_1.ComputerActionType.DRAG
                                        ? winGlobal(a.toXPoints, a.toYPoints)
                                        : scrollWithoutPoint
                                            ? undefined
                                            : winGlobal(a.xPoints, a.yPoints));
                        }
                        else if (!scrollWithoutPoint) {
                            pt =
                                mouseOut?.point ??
                                    (a.type === computer_payload_pb_1.ComputerActionType.DRAG
                                        ? { x: a.toXPoints, y: a.toYPoints }
                                        : { x: a.xPoints, y: a.yPoints });
                        }
                        if (pt) {
                            ev.point = pt;
                        }
                    }
                    if (a.type === computer_payload_pb_1.ComputerActionType.SCROLL ||
                        a.type === computer_payload_pb_1.ComputerActionType.AX_SCROLL) {
                        ev.scroll = { dx: a.scrollDx, dy: a.scrollDy };
                    }
                    // When the live helper already streamed drag cursor waypoints and
                    // landing in real time (`cursorStreamed`), skip re-emitting a stale
                    // post-verify fromPt -> toPt jump that would snap the liveview
                    // cursor backwards after the stroke rendered. Otherwise (mocked
                    // drivers, Windows, or legacy helpers), emit [fromPt, toPt].
                    if (a.type === computer_payload_pb_1.ComputerActionType.DRAG &&
                        r1.ok !== false &&
                        mouseOut?.cursorStreamed) {
                        // Streamed live via cursor_start -> cursor_step during the drag;
                        // still update host agent state (`mode`, `appName`, `lastActivityMs`).
                        this.activity(run, ev, { emitActivity: false });
                    }
                    else {
                        if (a.type === computer_payload_pb_1.ComputerActionType.DRAG && r1.ok !== false) {
                            const fromPt = mouseOut?.fromPoint ?? dragStartPoint;
                            if (fromPt) {
                                this.activity(run, { ...ev, point: fromPt });
                            }
                        }
                        // DRAG (from -> to), AX_SET_VALUE (progressive typing chunks +
                        // 2-pt insertion carets), and AX_TYPE (unphased typing cue) stay
                        // unphased to match AUIT model.ts (cl/1033440212) cleanly without
                        // leaking pendingStarts.
                        if (a.type !== computer_payload_pb_1.ComputerActionType.DRAG &&
                            a.type !== computer_payload_pb_1.ComputerActionType.AX_SET_VALUE &&
                            a.type !== computer_payload_pb_1.ComputerActionType.AX_TYPE) {
                            ev.phase = 'end';
                        }
                        this.activity(run, ev);
                    }
                }
                // Abandonment that landed during this action wins over its result
                // (the surface reports the aborted primitive as USER_TAKEOVER).
                if (this.isAbandoned(run) && !this.isPaused(run)) {
                    result.results.push((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionResultSchema, r1));
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                    noScreenshot = true;
                    break;
                }
                // A takeover (or this agent's stop) that landed during this action
                // wins over its result.
                if ((this.isPaused(run) || stopped()) && r1.ok) {
                    result.results.push((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionResultSchema, r1));
                    result.completedActions++;
                    if (this.isPaused(run)) {
                        failPaused();
                    }
                    else {
                        failStopped();
                    }
                    noScreenshot = true;
                    break;
                }
                result.results.push((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionResultSchema, r1));
                if (!r1.ok) {
                    fail(r1.errorCode, r1.error);
                    // The batch's refusal, structured (the failed action's).
                    result.unsupported =
                        result.results[result.results.length - 1]?.unsupported;
                    if (r1.errorCode === 'PERMISSION_MISSING' ||
                        r1.errorCode === 'SCREEN_LOCKED' ||
                        r1.errorCode === 'USER_TAKEOVER' ||
                        r1.errorCode === 'WINDOW_PROTECTED') {
                        noScreenshot = true;
                    }
                    break;
                }
                const isDeferredBgDrag = mouseOut?.bgBatchDeferred === true ||
                    (mouseBgOnly &&
                        Boolean(script?.deferBgVerify) &&
                        a.type === computer_payload_pb_1.ComputerActionType.DRAG);
                const isUnverifiedBgOutcome = isDeferredBgDrag ||
                    carriedBgUnverified ||
                    Boolean(r1.bgAmbiguous) ||
                    Boolean(r1.repeatSuppressed) ||
                    mouseOut?.bgAmbiguous === true ||
                    mouseOut?.repeatSuppressed === true ||
                    mouseOut?.bgLanded === false;
                if (isUnverifiedBgOutcome) {
                    out.bgMutationUnverified = true;
                }
                if (run &&
                    !isReadOnlyBatchActionType(a.type) &&
                    !isUnverifiedBgOutcome) {
                    const ptrAction = (0, computerOps_1.isPointerAction)(a) && !clickRef;
                    const okApps = [
                        r1.resolvedBundleId,
                        mouseOut?.appId,
                        a.app,
                        ptrAction ? winShot?.app : lastApp,
                    ].filter((x) => Boolean(x));
                    this.clearBgEscalationStreaks(run.actor.id, okApps);
                }
                result.completedActions++;
            }
        }
        if (this.isAbandoned(run) && !this.isPaused(run)) {
            fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
            noScreenshot = true;
        }
        if (req.axSnapshotAfter &&
            lastApp &&
            bg &&
            !noScreenshot &&
            !this.isPaused(run) &&
            !stopped()) {
            await settle();
            try {
                if (!this.isPaused(run) && !this.isAbandoned(run) && !stopped()) {
                    const selectedBase = await resolveAxBase(lastApp, 0, false);
                    const snap = await bg.axSnapshot({
                        appId: lastApp,
                        policy: policy(),
                        signal: run?.ctx.signal,
                        ...actorOpt,
                        ...(selectedBase ? { aliasRefs: selectedBase.refs } : {}),
                        ...(deliverAxDiff && this.axDiffOn() ? { pinBaseline: true } : {}),
                    });
                    result.axSnapshotText = (0, computerOps_1.truncateSnapshot)(snap.text, computerOps_1.MAX_AX_SNAPSHOT_BYTES);
                    axDelivered = {
                        appId: snap.appId || lastApp,
                        windowId: snap.targetWindow?.windowId ?? 0,
                        includeMenubar: false,
                        text: result.axSnapshotText,
                        truncated: snap.truncated === true || result.axSnapshotText !== snap.text,
                        ...(snap.aliases ? { aliases: snap.aliases } : {}),
                        askedApp: lastApp,
                        ...(selectedBase?.entry ? { baseEntry: selectedBase.entry } : {}),
                        ...(selectedBase ? { baseId: selectedBase.baseId } : {}),
                    };
                    this.noteActorSnapTarget(run?.actor.id, snap.epoch, snap.appId || lastApp, snap.targetWindow?.windowId ?? 0);
                }
            }
            catch (err) {
                if (err instanceof driver_1.ComputerDriverError &&
                    err.code === 'USER_TAKEOVER') {
                    // Like a takeover during the capture: it wins over an earlier
                    // action error, and nothing of the desktop is read after it.
                    fail('USER_TAKEOVER', computerOps_1.ERR_TEXT.USER_TAKEOVER);
                    noScreenshot = true;
                }
                else if (result.ok) {
                    if (err instanceof driver_1.ComputerDriverError &&
                        err.code === 'ACTION_FAILED' &&
                        err.reason !== 'WINDOW_PROTECTED') {
                        // The actions ran: a snapshot that failed only afterwards (e.g. the
                        // window they closed) is told in its place, not as a failed batch.
                        // Other codes (a fence, a lock, a policy refusal) still fail it.
                        result.axSnapshotText = (0, computerOps_1.truncateUtf8)(
                        // One line: the LS reads each line of the text as an element.
                        `(no accessibility snapshot after the actions: ${err.message.replace(/^ACTION_FAILED:\s*/, '').replace(/[\r\n]+/g, ' ')})`, computerOps_1.MAX_AX_SNAPSHOT_BYTES);
                    }
                    else {
                        toFailure(err, 'accessibility snapshot');
                    }
                }
            }
        }
        if (capture &&
            !windowShot &&
            !noScreenshot &&
            !this.isPaused(run) &&
            !stopped()) {
            await settle();
        }
        // Re-checked after the settle: no capture once paused, abandoned or
        // stopped.
        if (capture &&
            !windowShot &&
            !noScreenshot &&
            !this.isPaused(run) &&
            !this.isAbandoned(run) &&
            !stopped()) {
            const cap = await this.captureDisplayFrame(req, info, policy(), run, out, fail, (err) => toFailure(err, 'screenshot'));
            captured = cap.captured;
            if (cap.noScreenshot) {
                noScreenshot = true;
            }
        }
        // The SCREENSHOT actions' activity, with what the capture did (none if
        // it didn't run, or after a takeover, pause, stop or abandonment).
        if (captured !== undefined &&
            run &&
            !this.isPaused(run) &&
            !stopped() &&
            !this.isAbandoned(run) &&
            result.errorCode !== 'USER_TAKEOVER') {
            for (let i = 0; i < shotsRun; i++) {
                this.activity(run, {
                    kind: 'screenshot',
                    mode: 'foreground',
                    ok: captured,
                });
            }
        }
        // Never look at the desktop after a takeover, abandonment or stop: the
        // window in front may be the user's.
        if (foreground &&
            !script &&
            !noScreenshot &&
            !this.isPaused(run) &&
            !this.isAbandoned(run) &&
            !stopped() &&
            !result.focusedBundleId &&
            !result.focusedAppName) {
            try {
                const f = await this.driver.focused({ signal: run?.ctx.signal });
                (0, computerOps_1.setFocused)(result, f);
                if (f) {
                    this.setAppName(f.appName || f.appId);
                }
            }
            catch {
                // Best effort: the result stays without a focused app.
            }
        }
        if (this.isPaused(run) ||
            // A takeover the surface reported (not this agent's own stop).
            (result.errorCode === 'USER_TAKEOVER' && !stopped())) {
            // The pause's result wins over whatever the aborted primitive reported.
            if (this.isPaused(run) &&
                result.errorCode !== this.pausedResult(run).code) {
                failPaused();
            }
            // No screenshot of what the user is doing now; that includes a window
            // capture or tree read just before the pause landed.
            clearDesktopFrame(out);
        }
        else if (stopped()) {
            // This agent was stopped: its result says so, and shows nothing.
            if (result.errorCode !== this.agentFenceResult(run).code) {
                failStopped();
            }
            clearDesktopFrame(out);
        }
        if (run &&
            !script &&
            !approved?.carriedReplay &&
            !this.isPaused(run) &&
            !stopped() &&
            !this.isAbandoned(run) &&
            result.errorCode !== 'USER_TAKEOVER') {
            this.activity(run, {
                kind: 'done',
                mode: foreground ? 'foreground' : 'background',
                ok: result.ok,
            });
        }
        // P0-3B: the delivered snapshot gets an id (and owner metadata), and is a
        // diff when it can be.
        if (deliverAxDiff &&
            !this.isAbandoned(run) &&
            !this.isPaused(run) &&
            !stopped() &&
            !result.confirmation &&
            axDelivered &&
            result.axSnapshotText !== '' &&
            result.axSnapshotText === axDelivered.text) {
            const ownerBundleId = sanitizeAppId(axDelivered.appId);
            const ownerWindowId = sanitizeWindowId(axDelivered.windowId);
            const isSingleAppScript = !!script && !approved && req.allowedBundleIds.length === 1;
            const singleAllowedLower = isSingleAppScript
                ? req.allowedBundleIds[0].trim().toLowerCase()
                : '';
            if (run && this.axDiffOn()) {
                // Under ax_base_snapshots, require the helper's returned (app, window)
                // to match the selected entry exactly before passing baseId, so we
                // never emit a cross-app/cross-window diff and never evict another
                // window's cached baseline on a mismatch.
                // On legacy ax_base_snapshot_id-only single-app scripts, L1 attributes
                // an ownerless window-0 diff to allowedBundleIds[0]; skip diffing when
                // the delivered owner is empty or mismatches allowedBundleIds[0] so
                // Hub emits a full snapshot with the true axSnapshotBundleId and L1
                // drops mismatched apps fail-closed.
                const legacySingleAppMismatch = isSingleAppScript &&
                    (ownerBundleId === '' ||
                        ownerBundleId.toLowerCase() !== singleAllowedLower ||
                        axDelivered.appId.trim().toLowerCase() !== singleAllowedLower);
                const effectiveBaseId = hasAxBaseSnapshots
                    ? axDelivered.baseEntry &&
                        axDelivered.baseId &&
                        ownerBundleId !== '' &&
                        axDelivered.appId.toLowerCase() ===
                            axDelivered.baseEntry.bundleId.toLowerCase() &&
                        ownerBundleId.toLowerCase() ===
                            axDelivered.baseEntry.bundleId.toLowerCase() &&
                        axDelivered.windowId === axDelivered.baseEntry.windowId &&
                        ownerWindowId === axDelivered.baseEntry.windowId
                        ? axDelivered.baseId
                        : undefined
                    : legacySingleAppMismatch
                        ? undefined
                        : legacyAxBase?.id;
                this.finalizeAxSnapshot(run.actor.id, axDelivered, effectiveBaseId, result);
            }
            else if (!approved) {
                this.dropAxBaselineIfInvalidated(req, run, result);
            }
            if (result.axDiff) {
                // Match L1 validateAXDiffForBatch: always attach owner fields on diffs
                // matched from ax_base_snapshots. On legacy ax_base_snapshot_id diffs
                // (empty ax_base_snapshots), attach them only on single-app window-0
                // scripts — never on parked-op replays, action-mode legacy diffs, or
                // non-zero-window/multi-app legacy script diffs.
                const attachLegacyScriptOwner = isSingleAppScript &&
                    ownerWindowId === 0 &&
                    ownerBundleId !== '' &&
                    ownerBundleId.toLowerCase() === singleAllowedLower;
                if (ownerBundleId !== '' &&
                    (hasAxBaseSnapshots || attachLegacyScriptOwner)) {
                    result.axSnapshotBundleId = ownerBundleId;
                    result.axSnapshotWindowId = ownerWindowId;
                }
            }
            else if (result.axSnapshotText !== '' && ownerBundleId !== '') {
                result.axSnapshotBundleId = ownerBundleId;
                result.axSnapshotWindowId = ownerWindowId;
            }
        }
        else if (deliverAxDiff && !approved) {
            this.dropAxBaselineIfInvalidated(req, run, result);
        }
        return out;
    }
    /**
     * P0-3B: deletes `req.axBaseSnapshotId` and `req.axBaseSnapshots` entries
     * (only when owned by `run.actor.id`) if the request ended on or hit a frame
     * fence in {@link AX_BASELINE_DROP_CODES} without parking a confirmation card.
     */
    dropAxBaselineIfInvalidated(req, run, result, ...extraCodes) {
        if (!run ||
            (!req.axBaseSnapshotId && req.axBaseSnapshots.length === 0) ||
            result.confirmation) {
            return;
        }
        const isDrop = (c) => typeof c === 'string' && c !== '' && exports.AX_BASELINE_DROP_CODES.has(c.trim());
        if (isDrop(result.errorCode) ||
            isDrop(result.failedOp?.errorCode) ||
            extraCodes.some(isDrop) ||
            result.results.some((r) => !r.ok && isDrop(r.errorCode))) {
            if (req.axBaseSnapshotId) {
                this.axBaselines.delete(req.axBaseSnapshotId, run.actor.id);
            }
            for (const b of req.axBaseSnapshots.slice(0, exports.MAX_AX_BASE_SNAPSHOTS)) {
                if (b.snapshotId) {
                    this.axBaselines.delete(b.snapshotId, run.actor.id);
                }
            }
        }
    }
    /**
     * P0-3B: records a model-delivered AX snapshot in {@link axBaselines},
     * populates `result.axSnapshotId`, and swaps `result.axSnapshotText` for
     * `result.axDiff` when an exact incremental diff against `baseId` wins.
     */
    finalizeAxSnapshot(actorId, delivered, baseId, result) {
        const text = delivered.truncated
            ? (0, axDiff_1.ensureAxTruncationMarker)(delivered.text, computerOps_1.MAX_AX_SNAPSHOT_BYTES)
            : delivered.text;
        const fin = this.axBaselines.finish({
            actorId,
            appId: delivered.appId,
            windowId: delivered.windowId,
            includeMenubar: delivered.includeMenubar,
        }, text, {
            truncated: delivered.truncated,
            ...(baseId ? { baseId } : {}),
            ...(delivered.aliases ? { aliases: delivered.aliases } : {}),
        });
        result.axSnapshotId = fin.snapshotId;
        if (fin.diff) {
            result.axDiff = fin.diff;
            result.axSnapshotText = '';
        }
        else {
            result.axSnapshotText = text;
            if (fin.fallback) {
                // App ids / names only (no snapshot content).
                this.log(`[ComputerActuator] full AX snapshot (${fin.fallback}; app=${(0, computerOps_1.truncateUtf8)(delivered.askedApp || '-', 120)} resolved=${(0, computerOps_1.truncateUtf8)(delivered.appId || '-', 120)})`);
            }
        }
    }
    /**
     * Script mode (Zone B): runs ComputerRequest.script in its sandbox. Each
     * call the script makes is checked by a {@link ScriptRpcMediator} and run
     * as a one-action batch through {@link execute}, so batch mode's fences,
     * policy and confinement apply to every call (rt SM-1). A pause, a stop or
     * abandonment kills the script within SCRIPT_FENCE_POLL_MS (SM-4); every
     * outcome carries the ledger of the calls made (P0-3).
     */
    /**
     * Replays a single gated modal confirmation op in-place when covered by the
     * actor's live 1-hop `ApprovalCarryOverStore` lease, preserving its exact
     * live `expect_fingerprint` and enclosing `script` context.
     */
    async tryCarryReplay(run, req, a, g, source, hardOnly, explicitLayer2, clickRef, blocked, allowed, locked, dragRefs, script) {
        const low = g.bundleId.trim().toLowerCase();
        const priorLease = this.carryOver.of(run.actor.id);
        const priorLeaseExpiry = priorLease?.expiresAtMs;
        const priorLeaseRetryOnly = priorLease?.retryOnly === true;
        const isLockedForLow = [...locked].some((x) => x.toLowerCase() === low);
        const canApproveGated = !g.secureField;
        const explicitL2Cat = explicitLayer2 && req.requireApproval
            ? (0, parkedOps_1.normalizeLayer2ApprovalCategory)(req.requireApproval.category)
            : undefined;
        const ok = this.enabled &&
            this.confirmationOn() &&
            run.streamGen === this.streamGen &&
            !this.isStopped(run) &&
            !this.isPaused(run) &&
            !this.isAbandoned(run) &&
            !blocked.has(low) &&
            this.carryOver.consumeIfCovered(run.actor.id, this.streamGen, {
                ...g,
                canApprove: canApproveGated,
                foreground: !!(req.foreground || clickRef || run.fgUsed),
                hardOnly,
                locked: isLockedForLow,
                explicitLayer2,
                ...(explicitL2Cat ? { explicitLayer2Category: explicitL2Cat } : {}),
            }, source);
        if (!ok) {
            return undefined;
        }
        const sub = Object.assign((0, protobuf_1.clone)(computer_payload_pb_1.ComputerRequestSchema, req), {
            actions: [a],
            script: '',
            requireApproval: undefined,
            parkedOp: undefined,
            captureAfter: false,
            axSnapshotAfter: false,
            axBaseSnapshotId: '',
            axBaseSnapshots: [],
        });
        if (allowed.size) {
            sub.allowedBundleIds = [...allowed];
        }
        if (req.lockedBundleIds.length && locked.size) {
            sub.lockedBundleIds = [...locked];
        }
        const carryInFlight = {
            actorId: run.actor.id,
            bundleId: low,
            revoked: false,
        };
        this.inFlightCarryReplays.add(carryInFlight);
        let rep;
        try {
            rep = await this.execute(sub, run, script, {
                expectFingerprint: g.fingerprint,
                carriedReplay: true,
                replayApproval: {
                    approvedRuleId: source === 'layer2' ? '' : g.ruleId,
                    approvedCategory: (0, parkedOps_1.confirmCategory)(g.category),
                    approvedSource: source,
                    approvedTier: (0, driver_1.normalizeConfirmTier)(g.tier),
                    ...(hardOnly && !explicitLayer2 ? { replayHardOnly: true } : {}),
                },
                ...(clickRef ? { clickRef: true } : {}),
                ...(dragRefs ? { dragRefs } : {}),
            });
        }
        finally {
            this.inFlightCarryReplays.delete(carryInFlight);
        }
        const rr0 = rep.result.results[0];
        const u0 = rr0?.unsupported ?? rep.result.unsupported;
        if (source === 'layer1' &&
            !priorLeaseRetryOnly &&
            (0, parkedOps_1.isDialogConfirmRule)(g.ruleId) &&
            !carryInFlight.revoked &&
            this.enabled &&
            this.confirmationOn() &&
            !blocked.has(low) &&
            !this.appPolicies().some((e) => e.policy === 'never' && e.bundleId.toLowerCase() === low) &&
            run.streamGen === this.streamGen &&
            !this.isStopped(run) &&
            !this.isPaused(run) &&
            !this.isAbandoned(run) &&
            (0, parkedOps_1.isZeroActuationDialogRetryFailure)({
                ok: rep.result.ok,
                anyResultOk: rep.result.results.some((r) => r.ok),
                errorCode: rr0?.errorCode || rep.result.errorCode,
                error: rr0?.error || rep.result.error,
                hasForegroundStepFallback: u0?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP,
                unsupportedCode: u0?.code,
            })) {
            this.carryOver.recordDialogRetry(run.actor.id, this.streamGen, { ...g, source: 'layer1' }, {
                canApprove: canApproveGated,
                hardOnly,
                locked: isLockedForLow,
                explicitLayer2,
                ...(explicitL2Cat ? { explicitLayer2Category: explicitL2Cat } : {}),
                ...(priorLeaseExpiry !== undefined
                    ? { expiresAtMs: priorLeaseExpiry }
                    : {}),
            });
        }
        return rep;
    }
    /**
     * P0-1B: parks a gated op for its agent (one per agent) and stops the
     * agent's takeover arming while the card is up (USER_TAKEOVER arming is
     * this actuator's foregroundActors; the user answering the card is no
     * takeover).
     */
    parkGated(run, req, a, g, source, clickRef = false, resolvedAllowed, resolvedLocked, dragRefs, explicitLayer2 = false, hardOnly = false, stickyForeground = false) {
        this.revokeActorCarryOver(run.actor.id);
        const explicitLayer2Category = explicitLayer2 && req.requireApproval
            ? (0, parkedOps_1.normalizeLayer2ApprovalCategory)(req.requireApproval.category)
            : undefined;
        const sub = (0, protobuf_1.clone)(computer_payload_pb_1.ComputerRequestSchema, req);
        sub.actions = [a];
        sub.script = '';
        sub.requireApproval = undefined;
        sub.parkedOp = undefined;
        sub.axBaseSnapshotId = '';
        sub.axBaseSnapshots = [];
        const fgStep = Boolean(req.requireApproval) &&
            (0, parkedOps_1.normalizeLayer2ApprovalCategory)(req.requireApproval?.category) ===
                'foreground' &&
            a.type === computer_payload_pb_1.ComputerActionType.CLICK_REF;
        if (resolvedAllowed && resolvedAllowed.length > 0) {
            sub.allowedBundleIds = resolvedAllowed;
        }
        if (req.lockedBundleIds.length > 0 &&
            resolvedLocked &&
            resolvedLocked.length > 0) {
            sub.lockedBundleIds = resolvedLocked;
        }
        const op = this.parked.park({
            actorId: run.actor.id,
            streamGen: this.streamGen,
            receipt: {
                source,
                ruleId: source === 'layer2' ? '' : g.ruleId,
                category: (0, parkedOps_1.confirmCategory)(g.category),
                bundleId: g.bundleId,
                appName: g.appName,
                windowId: g.windowId,
                windowTitle: g.windowTitle,
                role: g.role,
                subrole: g.subrole,
                identifier: g.identifier,
                label: g.label,
                method: g.method,
                textToSend: g.textToSend,
                recipient: g.recipient,
                host: g.host,
                secureField: g.secureField,
                tier: (0, driver_1.normalizeConfirmTier)(g.tier),
                ...(g.pid ? { pid: g.pid } : {}),
                ...(g.ownerWindowId ? { ownerWindowId: g.ownerWindowId } : {}),
                ...(g.windowSubrole ? { windowSubrole: g.windowSubrole } : {}),
                ...(g.alwaysConfirmBundle ? { alwaysConfirmBundle: true } : {}),
                ...(g.hostUnreadable ? { hostUnreadable: true } : {}),
                ...(g.webOrigin ? { webOrigin: g.webOrigin } : {}),
                ...(g.dialogContextHash
                    ? { dialogContextHash: g.dialogContextHash }
                    : {}),
            },
            fingerprint: g.fingerprint,
            payload: {
                sub,
                ...(fgStep ? { fgStep: true } : {}),
                ...(explicitLayer2 ? { explicitLayer2: true } : {}),
                ...(explicitLayer2Category ? { explicitLayer2Category } : {}),
                ...(hardOnly ? { hardOnly: true } : {}),
                ...(clickRef ? { clickRef: true } : {}),
                ...(g.foregroundDirect ? { foregroundDirect: true } : {}),
                ...(stickyForeground ? { stickyForeground: true } : {}),
                ...(dragRefs?.fromRef || dragRefs?.toRef ? { dragRefs } : {}),
            },
        });
        if (run.fgUsed || this.fgSessions.has(run.actor.id)) {
            const cur = this.fgSessions.get(run.actor.id);
            const rootId = run.rootConversationId || cur?.rootConversationId;
            this.fgSessions.set(run.actor.id, {
                session: run.fgSession ?? cur?.session ?? run.requestId,
                actor: run.actor,
                ...(rootId ? { rootConversationId: rootId } : {}),
                ...(cur?.bundleId ? { bundleId: cur.bundleId } : {}),
                parked: true,
                seq: cur?.seq ?? this.nextFgSessionSeq(),
            });
        }
        this.foregroundActors.delete(run.actor.id);
        this.activeForegroundRuns.delete(run.actor.id);
        this.syncArm();
        this.pushState();
        this.log(`[ComputerActuator] parked ${run.actor.id}'s ${g.method} (${source} ${g.ruleId || '-'}, ${(0, parkedOps_1.confirmCategory)(g.category)}) for the user's confirmation`);
        return op;
    }
    /** P0-1B: ComputerResult.confirmation of a parked op. */
    confirmationProto(op) {
        const r = op.receipt;
        return (0, protobuf_1.create)(computer_payload_pb_1.ComputerConfirmationSchema, {
            nonce: op.nonce,
            source: r.source,
            ruleId: r.ruleId,
            category: r.category,
            bundleId: r.bundleId,
            appName: r.appName,
            windowId: sanitizeWindowId(r.windowId),
            windowTitle: r.windowTitle,
            role: r.role,
            subrole: r.subrole,
            identifier: r.identifier,
            label: r.label,
            method: r.method,
            payloadSummary: r.textToSend,
            recipientSummary: r.recipient,
            hostSummary: r.host,
            secureField: r.secureField,
            batchCount: 1,
            expiresUnixMs: BigInt(op.expiresAtMs),
            displayId: op.displayId,
            canApprove: op.canApprove,
        });
    }
    /**
     * P0-1B: the LS resolves its agent's parked op (ComputerRequest.parked_op;
     * no actions or script alongside). EXECUTE runs it only with a recorded
     * approve from the Hub UI and an unchanged fingerprint; DECLINED applies
     * the Hub UI's non-approve choice; DISCARD drops it. The nonce is
     * consumed before anything acts.
     */
    async resolveParked(req, run) {
        const result = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, { ok: true });
        const out = { result };
        const fail = (code, text) => {
            result.ok = false;
            result.errorCode = code;
            result.error = text;
        };
        const p = req.parkedOp;
        const D = computer_payload_pb_1.ComputerParkedOp_Disposition;
        if (!run || req.actions.length > 0 || req.script) {
            if (run) {
                this.parked.discard(run.actor.id, 'malformed parked_op request');
            }
            fail('PARKED_OP_UNAVAILABLE', 'PARKED_OP_UNAVAILABLE: a parked_op request carries no actions or script; nothing was performed.');
            return out;
        }
        const actorId = run.actor.id;
        // Every resolution is logged (codes only), also one that finds nothing.
        this.log(`[ComputerActuator] parked_op ${D[p.disposition] ?? p.disposition} from ${actorId}${this.parked.actors().includes(actorId) ? '' : this.parked.hasDeclined(actorId) ? ' (the user already chose)' : ' (no parked op of that agent)'}`);
        switch (p.disposition) {
            case D.DISCARD: {
                const cur = this.fgSessions.get(actorId);
                this.dropFgSession(actorId);
                this.revokeActorCarryOver(actorId);
                this.parked.discard(actorId, 'discarded by the LS');
                if (cur) {
                    await this.restoreFrontUnlessHeld(cur);
                }
                return out;
            }
            case D.DECLINED: {
                this.revokeActorCarryOver(actorId);
                const cur = this.fgSessions.get(actorId);
                const wasParked = cur?.parked ?? false;
                if (cur) {
                    cur.parked = false;
                }
                const res = this.parked.takeDeclined(p.nonce, actorId, this.streamGen);
                if ('refused' in res) {
                    if (cur) {
                        cur.parked = wasParked;
                    }
                    // F2: nothing parked with this nonce (expired, stopped, mismatched,
                    // taken over from the tile, a restart): lost, not declined. Final.
                    // Only drop/restore fgSession when no live parked op remains for
                    // this actor and the session is not paused by the user.
                    if (cur &&
                        wasParked &&
                        !this.parked.actors().includes(actorId) &&
                        !this.heldInactive.get(actorId)?.pausedByUser) {
                        this.dropFgSession(actorId);
                        await this.restoreFrontUnlessHeld(cur);
                    }
                    fail('PARKED_OP_UNAVAILABLE', 'PARKED_OP_UNAVAILABLE: the action waiting for confirmation is gone (expired, stopped or already used); nothing was performed. Look at the screen again before deciding what to do.');
                }
                else {
                    this.dropFgSession(actorId);
                    if (cur &&
                        res.choice !== 'take_over' &&
                        !this.heldInactive.get(actorId)?.pausedByUser) {
                        await this.restoreFrontUnlessHeld(cur);
                    }
                    if (res.choice === 'take_over') {
                        // Stay per-agent (AGENT_STOPPED) so LS ObserveBatchTakeover does not
                        // pause the whole actuator without a matching unscoped USER_RESUME.
                        fail('AGENT_STOPPED', computerOps_1.ERR_TEXT.AGENT_TAKEN_OVER);
                    }
                    else {
                        fail('CONFIRMATION_DECLINED', 'CONFIRMATION_DECLINED: the user declined this action; it was not performed.');
                    }
                }
                return out;
            }
            case D.EXECUTE: {
                if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                    return out;
                }
                const cur = this.fgSessions.get(actorId);
                const wasParked = cur?.parked ?? false;
                if (cur) {
                    cur.parked = false;
                }
                const c = this.parked.consume(p.nonce, actorId, this.streamGen);
                if ('refused' in c) {
                    if (cur) {
                        cur.parked = wasParked;
                    }
                    if (cur &&
                        wasParked &&
                        !this.parked.actors().includes(actorId) &&
                        !this.heldInactive.get(actorId)?.pausedByUser) {
                        this.dropFgSession(actorId);
                        await this.restoreFrontUnlessHeld(cur);
                    }
                    fail('PARKED_OP_UNAVAILABLE', 'PARKED_OP_UNAVAILABLE: the action waiting for confirmation is gone (expired, stopped or already used); nothing was performed. Look at the screen again before deciding what to do.');
                    return out;
                }
                const op = c.op;
                if (op.decision !== 'approve' || !op.canApprove) {
                    this.dropFgSession(actorId);
                    if (cur) {
                        await this.restoreFrontUnlessHeld(cur);
                    }
                    fail('CONFIRMATION_NOT_RECORDED', "CONFIRMATION_NOT_RECORDED: the user's approval was not given in the AGY Hub's confirmation card; the action was not performed.");
                    if (op.payload.script) {
                        const parkedEntry = [...op.payload.script.ledger]
                            .reverse()
                            .find((e) => e.status === 'NEEDS_CONFIRMATION');
                        result.failedOp = sanitizeFailedOp({
                            seq: parkedEntry?.seq ?? 0,
                            method: parkedEntry?.method || 'script',
                            app: parkedEntry?.app ||
                                op.receipt.bundleId ||
                                this.seedSingleAllowedBgApp(req),
                            target: parkedEntry?.target ?? '',
                            errorCode: result.errorCode,
                            message: result.error,
                        });
                    }
                    return out;
                }
                const sub = (0, protobuf_1.clone)(computer_payload_pb_1.ComputerRequestSchema, op.payload.sub);
                // If a sticky-promoted op parked before `Exit split`, takeover, or
                // screen lock, drop the synthetic `sub.foreground` flag so approving it
                // does not silently re-enter Stage Mode.
                if (op.payload.stickyForeground === true &&
                    sub.foreground &&
                    this.stickyFgHeldFor(run) === undefined) {
                    sub.foreground = false;
                }
                // The ladder's consented foreground step: tracked explicitly on the
                // parked payload so a Layer-1 category override (e.g. delete/send) on
                // the target element never skips restoreFront or teardown.
                const fgStep = op.payload.fgStep === true && !op.payload.script;
                const a0 = sub.actions[0];
                const needsFgRefocus = sub.foreground &&
                    !op.payload.clickRef &&
                    !fgStep &&
                    !!a0 &&
                    !(a0.windowId > 0) &&
                    (a0.type === computer_payload_pb_1.ComputerActionType.KEY ||
                        a0.type === computer_payload_pb_1.ComputerActionType.TYPE ||
                        a0.type === computer_payload_pb_1.ComputerActionType.CLICK ||
                        a0.type === computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK ||
                        a0.type === computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK ||
                        a0.type === computer_payload_pb_1.ComputerActionType.RIGHT_CLICK ||
                        a0.type === computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK);
                const rLow = op.receipt.bundleId.trim().toLowerCase();
                const inFlightEntry = { actorId, bundleId: rLow, revoked: false };
                this.inFlightCarryReplays.add(inFlightEntry);
                let o;
                try {
                    o = await this.execute(sub, run, undefined, {
                        expectFingerprint: op.fingerprint,
                        replayApproval: {
                            approvedRuleId: op.receipt.source === 'layer2' ? '' : op.receipt.ruleId,
                            approvedCategory: (0, parkedOps_1.confirmCategory)(op.receipt.category),
                            approvedSource: op.receipt.source,
                            approvedTier: (0, driver_1.normalizeConfirmTier)(op.receipt.tier),
                            ...(op.payload.hardOnly === true &&
                                op.payload.explicitLayer2 !== true
                                ? { replayHardOnly: true }
                                : {}),
                        },
                        ...(fgStep ? { restoreFront: true } : {}),
                        ...(cur && sub.foreground ? { fgSession: cur.session } : {}),
                        ...(op.payload.clickRef ? { clickRef: true } : {}),
                        ...(op.payload.foregroundDirect && sub.foreground
                            ? { foregroundDirect: true }
                            : {}),
                        ...(op.payload.stickyForeground && sub.foreground
                            ? { stickyForeground: true }
                            : {}),
                        ...(op.payload.dragRefs ? { dragRefs: op.payload.dragRefs } : {}),
                        ...(needsFgRefocus
                            ? {
                                refocus: {
                                    bundleId: op.receipt.bundleId,
                                    appName: op.receipt.appName,
                                    windowId: op.receipt.windowId,
                                },
                            }
                            : {}),
                    });
                }
                finally {
                    this.inFlightCarryReplays.delete(inFlightEntry);
                }
                const carryUnrevoked = !inFlightEntry.revoked;
                const allResultsOk = o.result.ok &&
                    o.result.results.length > 0 &&
                    o.result.results.every((r) => r.ok);
                const policyBlocked = this.appPolicies().some((e) => e.policy === 'never' && e.bundleId.toLowerCase() === rLow);
                const canRecordCarry = this.enabled &&
                    this.confirmationOn() &&
                    !policyBlocked &&
                    carryUnrevoked &&
                    run.streamGen === this.streamGen &&
                    op.streamGen === this.streamGen &&
                    !this.isStopped(run) &&
                    !this.isPaused(run) &&
                    !this.isAbandoned(run);
                const wasLockedForReceipt = op.payload.sub.lockedBundleIds.some((x) => x.trim().toLowerCase() === rLow);
                if (allResultsOk && canRecordCarry) {
                    this.carryOver.record(actorId, run.streamGen, op.receipt, {
                        canApprove: !op.receipt.secureField && op.canApprove,
                        foreground: Boolean(fgStep ||
                            op.payload.clickRef ||
                            op.payload.sub.foreground ||
                            run.fgUsed),
                        hardOnly: Boolean(op.payload.hardOnly),
                        locked: wasLockedForReceipt,
                        explicitLayer2: Boolean(op.payload.explicitLayer2),
                        ...(op.payload.explicitLayer2Category
                            ? { explicitLayer2Category: op.payload.explicitLayer2Category }
                            : {}),
                    });
                }
                else if (!allResultsOk &&
                    canRecordCarry &&
                    op.receipt.source === 'layer1' &&
                    (0, parkedOps_1.isDialogConfirmRule)(op.receipt.ruleId)) {
                    const rr0 = o.result.results[0];
                    const u0 = rr0?.unsupported ?? o.result.unsupported;
                    if ((0, parkedOps_1.isZeroActuationDialogRetryFailure)({
                        ok: o.result.ok,
                        anyResultOk: o.result.results.some((r) => r.ok),
                        errorCode: rr0?.errorCode || o.result.errorCode,
                        error: rr0?.error || o.result.error,
                        hasForegroundStepFallback: u0?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP,
                        unsupportedCode: u0?.code,
                    })) {
                        this.carryOver.recordDialogRetry(actorId, run.streamGen, op.receipt, {
                            canApprove: !op.receipt.secureField && op.canApprove,
                            hardOnly: Boolean(op.payload.hardOnly),
                            locked: wasLockedForReceipt,
                            explicitLayer2: Boolean(op.payload.explicitLayer2),
                            ...(op.payload.explicitLayer2Category
                                ? { explicitLayer2Category: op.payload.explicitLayer2Category }
                                : {}),
                        });
                    }
                    else {
                        this.carryOver.clear(actorId);
                    }
                }
                else {
                    this.carryOver.clear(actorId);
                }
                // Read the live fgSession (never the pre-execute snapshot `cur`, which
                // Exit split or helper_exit may have cleared while execute() ran).
                const liveFg = this.fgSessions.get(actorId);
                if (fgStep) {
                    if (liveFg) {
                        run.fgUsed = false;
                        if (this.isPaused(run) ||
                            this.isStopped(run) ||
                            this.isAbandoned(run) ||
                            o.result.errorCode === 'USER_TAKEOVER') {
                            this.dropFgSession(actorId);
                        }
                        else {
                            await this.flushFgSession(actorId, true);
                        }
                    }
                    const f = o.fgStep;
                    this.log(`[ComputerUse] fg_step app=${f?.app || op.receipt.bundleId || '-'} approved=true ok=${o.result.ok} restored_front=${f ? String(f.restoredFront) : 'n/a'}${f?.skipped ? ` skip=${f.skipped}` : ''}`);
                    // One step only: the agent goes back to background (takeover
                    // detection disarms unless another agent is in foreground).
                    if (run) {
                        this.foregroundActors.delete(run.actor.id);
                        const row = this.agents.get(run.actor.id);
                        if (row) {
                            row.mode = 'background';
                        }
                        this.syncArm();
                        if (this.shouldDeferTakeoverPush(run, o)) {
                            run.deferredFgPush = true;
                        }
                        else {
                            run.deferredFgPush = false;
                            this.pushState();
                        }
                    }
                }
                else if (liveFg) {
                    // Keep the burst session held (no idle teardown timer; restored on
                    // explicit releaseForeground / Exit split, never on takeover/stop);
                    // clear run.fgUsed so serve() does not re-record it.
                    run.fgUsed = false;
                    if (this.isPaused(run) ||
                        this.isStopped(run) ||
                        this.isAbandoned(run) ||
                        o.result.errorCode === 'USER_TAKEOVER') {
                        this.dropFgSession(actorId);
                    }
                    else if (run?.fgStageExitRequested) {
                        await this.flushFgSession(actorId, true);
                    }
                    else {
                        this.holdFgSession(actorId, liveFg.session, liveFg.actor, liveFg.bundleId, liveFg.rootConversationId);
                    }
                }
                const s = op.payload.script;
                if (s) {
                    // The script does not resume: its ledger shows the op as it ended.
                    const a = o.result.results[0];
                    const partialOk = Boolean(s.partial) && o.result.ok;
                    const ledger = s.ledger.map((e) => ({ ...e }));
                    let parkedMethod = '';
                    let replayed;
                    for (let i = ledger.length - 1; i >= 0; i--) {
                        if (ledger[i].status === 'NEEDS_CONFIRMATION') {
                            parkedMethod = ledger[i].method;
                            const failCode = (a && !a.ok
                                ? a.errorCode || o.result.errorCode
                                : o.result.errorCode) || 'ACTION_FAILED';
                            ledger[i].status = partialOk
                                ? scriptMediator_1.INTERRUPTED
                                : o.result.ok
                                    ? 'ok'
                                    : sanitizeTrimmedUtf8(failCode, MAX_OP_STATUS_BYTES) ||
                                        'ACTION_FAILED';
                            if (a?.bgAmbiguous) {
                                ledger[i].bgAmbiguous = true;
                            }
                            if (a?.repeatSuppressed) {
                                ledger[i].repeatSuppressed = true;
                            }
                            ledger[i].outcome = partialOk
                                ? 'interrupted'
                                : o.result.ok
                                    ? a?.bgAmbiguous || ledger[i].bgAmbiguous
                                        ? 'ambiguous'
                                        : 'landed'
                                    : INTERRUPTED_OP_CODES.has(ledger[i].status) ||
                                        INTERRUPTED_OP_CODES.has(o.result.errorCode.trim())
                                        ? 'interrupted'
                                        : 'failed';
                            replayed = ledger[i];
                            break;
                        }
                    }
                    if (partialOk && s.partial) {
                        const method = parkedMethod || 'op';
                        const charsNote = s.partial.charsTyped !== undefined
                            ? ` (chars_typed=${s.partial.charsTyped})`
                            : '';
                        o.result.ok = false;
                        o.result.errorCode = scriptMediator_1.INTERRUPTED;
                        o.result.error = `${scriptMediator_1.INTERRUPTED}: only the approved intermediate substep ${s.partial.route} ran; remaining substeps of ${method} did not run${charsNote}.`;
                    }
                    o.result.completedOps = ledger.map((e) => sanitizeCompletedOp(e));
                    o.result.totalCompletedOps = sanitizeUint32(s.total);
                    o.result.mutatingOpsCount = s.counts.mutating;
                    o.result.readOpsCount = s.counts.read;
                    if (o.result.ok) {
                        o.result.failedOp = undefined;
                    }
                    else if (partialOk || !o.result.failedOp) {
                        // On partialOk, overwrite any pre-existing failedOp (such as a
                        // parked NEEDS_CONFIRMATION) so L1 never treats the replay as a
                        // sticky refusal or fences its frame.
                        o.result.failedOp = sanitizeFailedOp({
                            seq: replayed?.seq ?? 0,
                            method: replayed?.method || 'script',
                            app: replayed?.app ||
                                op.receipt.bundleId ||
                                this.seedSingleAllowedBgApp(req),
                            target: replayed?.target ?? '',
                            errorCode: partialOk
                                ? scriptMediator_1.INTERRUPTED
                                : o.result.errorCode || replayed?.status || 'ACTION_FAILED',
                            message: o.result.error || (a && !a.ok ? a.error : ''),
                        });
                    }
                }
                if (!o.result.confirmation) {
                    // Only deletes req's prior baseline IDs (never a freshly minted
                    // o.result.axSnapshotId), so an action-mode parked op failing with a
                    // non-noScreenshot drop code still evicts req's stale baseline.
                    this.dropAxBaselineIfInvalidated(req, run, o.result);
                }
                return o;
            }
            default:
                this.parked.discard(actorId, 'invalid disposition');
                fail('PARKED_OP_UNAVAILABLE', 'PARKED_OP_UNAVAILABLE: invalid disposition; nothing was performed.');
                return out;
        }
    }
    async executeScript(req, sets, run) {
        const activeFg = { actorId: '' };
        const prevActiveFg = run?.activeFg;
        if (run) {
            run.activeFg = activeFg;
        }
        let out;
        try {
            out = await this.executeScriptImpl(req, sets, run, activeFg);
            return out;
        }
        finally {
            if (run) {
                run.activeFg = prevActiveFg;
            }
            const deferTakeoverPush = this.shouldDeferTakeoverPush(run, out);
            let pushed = false;
            if (activeFg.actorId) {
                const wasLast = (this.activeForegroundRuns.get(activeFg.actorId) ?? 0) === 1;
                if (this.leaveActiveForeground(activeFg.actorId, !deferTakeoverPush) &&
                    run) {
                    run.deferredFgPush = true;
                }
                else if (wasLast && !deferTakeoverPush) {
                    pushed = true;
                }
            }
            if (run?.deferredFgPush && !deferTakeoverPush) {
                run.deferredFgPush = false;
                if (!pushed) {
                    this.pushState();
                }
            }
        }
    }
    async executeScriptImpl(req, sets, run, activeFg) {
        const result = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, { ok: true });
        const out = { result };
        const fail = (code, text) => {
            result.ok = false;
            result.scriptValueJson = '';
            result.errorCode = code;
            result.error = (0, computerOps_1.truncateUtf8)(text, 4096);
            if (code !== 'NEEDS_CONFIRMATION') {
                if (result.confirmation) {
                    result.confirmation = undefined;
                }
                if (run && this.parked.of(run.actor.id)) {
                    this.parked.discard(run.actor.id, code);
                }
            }
        };
        const runner = this.opts.script;
        if (!runner || !this.scriptAvailable()) {
            fail('ACTION_FAILED', 'ACTION_FAILED: this AGY Hub does not run desktop scripts (supports_script is false)');
            return out;
        }
        const contractVersion = runner.contractVersion ?? 1;
        if (req.foreground &&
            contractVersion === 2 &&
            runner.supportsMode?.('fg') !== true) {
            fail('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: foreground script mode (mode: "fg") is not supported by this script runner yet');
            return out;
        }
        if (req.actions.length > 0) {
            fail('ACTION_FAILED', 'ACTION_FAILED: a script request must not also carry actions');
            return out;
        }
        const bytes = Buffer.byteLength(req.script, 'utf8');
        if (bytes > scriptMediator_1.SCRIPT_LIMITS.maxSourceBytes) {
            fail('ACTION_FAILED', `ACTION_FAILED: the script is ${bytes} bytes (max ${scriptMediator_1.SCRIPT_LIMITS.maxSourceBytes})`);
            return out;
        }
        let info = await this.driver.describe({
            signal: run?.ctx.signal,
            live: true,
        });
        let infoAt = this.now();
        const level = this.level(info);
        if (level < computerOps_1.BACKGROUND_CONFINEMENT_VERSION) {
            void this.refreshHello();
            fail('CONFINEMENT_OUTDATED', `CONFINEMENT_OUTDATED: the AGY Hub desktop helper enforces app-confinement v${level}, but scripts require v${computerOps_1.BACKGROUND_CONFINEMENT_VERSION}; update the client (AGY Hub and its desktop helper), then retry. Report this to the parent agent.`);
            return out;
        }
        const confRefusal = this.confirmationMissingForAlways(sets, info);
        if (confRefusal) {
            fail(confRefusal.code, confRefusal.text);
            this.dropAxBaselineIfInvalidated(req, run, result);
            return out;
        }
        // The time budget ends early enough for the end to fit before the LS
        // deadline (rt #1915 P2-3).
        const timeLeft = () => run?.deadlineMs ? run.deadlineMs - this.now() : Infinity;
        if (req.foreground && (0, computerOps_1.geometryChanged)(req, info.mainDisplay)) {
            fail('GEOMETRY_CHANGED', computerOps_1.ERR_TEXT.GEOMETRY_CHANGED);
            if (req.captureAfter &&
                !this.isPaused(run) &&
                !this.isStopped(run) &&
                !this.isAbandoned(run) &&
                timeLeft() >= SCRIPT_FRAME_MIN_MS) {
                const frameSets = (0, appAdmission_1.admissionSetsOf)({
                    entries: this.appPolicies(),
                    lockedBundleIds: req.lockedBundleIds,
                    alwaysAdmittedBundleIds: req.alwaysAdmittedBundleIds,
                    foregroundAlwaysBundleIds: req.foregroundAlwaysBundleIds,
                });
                await this.captureDisplayFrame(req, info, this.capturePolicy(new Set(req.allowedBundleIds), req, frameSets), run, out, fail);
            }
            if (this.isPaused(run) ||
                this.isStopped(run) ||
                this.isAbandoned(run) ||
                result.errorCode === 'USER_TAKEOVER') {
                if (this.isPaused(run)) {
                    const p = this.pausedResult(run);
                    fail(p.code, p.text);
                }
                else if (this.isStopped(run)) {
                    const s = this.agentFenceResult(run);
                    fail(s.code, s.text);
                }
                else if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                }
                clearDesktopFrame(out, true);
            }
            return out;
        }
        if (req.foreground && run && this.multi) {
            // A foreground script holds the pointer from its start (rt #1903 ii,
            // #1905), not from its first input: another agent can't take it
            // between two of its calls. serve() releases it. A paused/fenced
            // holder no longer counts, as for a batch.
            const holder = this.pointerHolder;
            if (holder &&
                holder !== run &&
                !this.isAbandoned(holder) &&
                !this.isPaused(holder) &&
                !this.isStopped(holder)) {
                fail('POINTER_BUSY', computerOps_1.ERR_TEXT.POINTER_BUSY);
                return out;
            }
            this.pointerHolder = run;
        }
        // A pause, stop or abandonment that landed during describe(): the
        // script never starts and the mode doesn't move.
        if (this.isPaused(run)) {
            const { code, text } = this.pausedResult(run);
            fail(code, text);
            return out;
        }
        if (this.isStopped(run)) {
            const { code, text } = this.agentFenceResult(run);
            fail(code, text);
            return out;
        }
        if (this.isAbandoned(run)) {
            fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
            return out;
        }
        // Flush a pending foreground restore before accepting a background script
        // (`foreground: false`) that switches apps or has no known active FG app;
        // when the active FG lease tracks a specific `bundleId` still in
        // `allowedBundleIds`, defer flushing until the first non-read-only or
        // cross-app RPC so same-app read-only `axSnapshot` / `windowScreenshot`
        // inspection does not tear down an active FG lease.
        if (run &&
            !req.parkedOp &&
            !req.foreground &&
            this.fgSessions.has(run.actor.id)) {
            const curFg = this.fgSessions.get(run.actor.id);
            const canDeferForSameAppRead = !!curFg?.bundleId &&
                !curFg.parked &&
                req.allowedBundleIds.some((b) => b.toLowerCase() === curFg.bundleId);
            if (!canDeferForSameAppRead) {
                await this.flushFgSession(run.actor.id, true);
                if (this.isPaused(run)) {
                    const { code, text } = this.pausedResult(run);
                    fail(code, text);
                    return out;
                }
                if (this.isStopped(run)) {
                    const { code, text } = this.agentFenceResult(run);
                    fail(code, text);
                    return out;
                }
                if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                    return out;
                }
            }
        }
        // Immediate 0ms fg_restore when a foreground script switches target apps
        // (its allowedBundleIds excludes the active FG session's app).
        if (run &&
            !req.parkedOp &&
            req.foreground &&
            req.allowedBundleIds.length > 0 &&
            this.fgSessions.has(run.actor.id)) {
            const curFg = this.fgSessions.get(run.actor.id);
            if (curFg?.bundleId &&
                !curFg.parked &&
                !req.allowedBundleIds.some((b) => b.toLowerCase() === curFg.bundleId)) {
                await this.flushFgSession(run.actor.id, true);
                if (this.isPaused(run)) {
                    const { code, text } = this.pausedResult(run);
                    fail(code, text);
                    return out;
                }
                if (this.isStopped(run)) {
                    const { code, text } = this.agentFenceResult(run);
                    fail(code, text);
                    return out;
                }
                if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                    return out;
                }
            }
        }
        if (req.foreground &&
            run &&
            this.pendingFgRestores.size > 0 &&
            !this.runInactiveOnStream(run)) {
            await this.awaitPendingFgRestores();
            if (this.isPaused(run)) {
                const { code, text } = this.pausedResult(run);
                fail(code, text);
                return out;
            }
            if (this.isStopped(run)) {
                const { code, text } = this.agentFenceResult(run);
                fail(code, text);
                return out;
            }
            if (this.isAbandoned(run)) {
                fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                return out;
            }
        }
        // Accepted: the agent's mode (and takeover detection) follows it.
        this.followMode(req, run);
        this.noteAlwaysAppsUsed(sets);
        if (req.foreground && run && !this.runInactiveOnStream(run)) {
            this.opts.fgStageSticky?.noteExplicitForeground?.({
                rootConversationId: run.rootConversationId,
                ...(req.lockedBundleIds.length === 1
                    ? { bundleId: req.lockedBundleIds[0] }
                    : {}),
            });
            activeFg.actorId = run.actor.id;
            this.enterActiveForeground(activeFg.actorId);
        }
        // The display the script's pointer coordinates refer to: the LS's
        // expectation, then whatever the script's own screenshots showed.
        const geom = {
            displayId: req.expectedDisplayId,
            width: req.expectedWidthPoints,
            height: req.expectedHeightPoints,
        };
        let bgKeysAllowed = info.backgroundKeys === true && level >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION;
        let bgTypeAllowed = this.backgroundTypeOn(info);
        let bgWinPointerAllowed = this.backgroundWindowPointerOn(info);
        let bgPointerBatchAllowed = bgWinPointerAllowed && info.backgroundPointerBatch === true;
        let extWinPointerAllowed = this.extendedWindowPointerOn(info);
        let bgOpenFileAllowed = this.backgroundOpenFileOn(info);
        let axMenuAllowed = this.axMenuOn(info);
        if (bgKeysAllowed !== this.backgroundKeysAdvertised ||
            bgTypeAllowed !== this.backgroundTypeAdvertised ||
            bgWinPointerAllowed !== this.backgroundWindowPointerAdvertised ||
            extWinPointerAllowed !== this.extendedWindowPointerAdvertised ||
            bgOpenFileAllowed !== this.backgroundOpenFileAdvertised ||
            axMenuAllowed !== this.axMenuAdvertised) {
            void this.refreshHello();
        }
        const offScriptCap = this.driver.onCapabilityChange?.(() => {
            bgKeysAllowed = false;
            bgTypeAllowed = false;
            bgWinPointerAllowed = false;
            bgPointerBatchAllowed = false;
            extWinPointerAllowed = false;
            bgOpenFileAllowed = false;
            axMenuAllowed = false;
            infoAt = -Infinity;
        });
        const offScriptExec = this.driver.onExecutorEvent?.((ev) => {
            if (ev.state === 'exited') {
                infoAt = -Infinity;
            }
        });
        /** Set once the runner settled: no sub-call starts after it. */
        let ended = false;
        let lastApp = '';
        let lastWindowId = 0;
        /**
         * The ladder: the last op the surface refused with a structured
         * `unsupported`. It goes on the script's result however the script
         * ended (failed on it, caught it and went on, or failed on something
         * else), except after a fence or when a caught `FOREGROUND_STEP`
         * `gate_bg_unresolvable` is recovered/superseded: the LS decides on it,
         * and a sticky refusal the script caught would otherwise vanish.
         */
        let lastRefusal;
        let lastRefusalFgDowngraded = false;
        /** Terminal failed op code observed inside `mediator`'s `execute` hook. */
        let lastOpErrorCode = '';
        /** Last host-sent RPC reply error code (cleared on every new or ok RPC). */
        let lastHostFailedCode = '';
        let rpcSeq = 0;
        let lastRefusalRpcSeq = 0;
        let lastRefusalApp = '';
        let lastOkApp = '';
        const clearLastRefusal = () => {
            lastRefusal = undefined;
            lastRefusalFgDowngraded = false;
            lastRefusalRpcSeq = 0;
            lastRefusalApp = '';
        };
        /**
         * Input since the script's last screenshot: settle before the next
         * capture (the script's own or the final frame).
         */
        let inputSinceShot = false;
        const bg = (0, driver_1.supportsBackground)(this.driver) ? this.driver : undefined;
        /** Active deferred background drag batch waiting for verification at boundary. */
        let bgBatch;
        /** Boundary flush failure from before the next RPC action ran (script-level). */
        let boundaryFlushFail;
        let boundaryFlushBatch;
        /**
         * Non-takeover SCRIPT_NO_FRAME code from an RPC or boundary flush settling
         * after `ended = true` (USER_TAKEOVER is excluded because `fenceScript`
         * aborts draining primitives as USER_TAKEOVER; real takeovers set
         * paused/stopped). Prevents a later concurrent draining RPC or a
         * `fatalBeforeAction` flush from erasing an uncaught fence.
         */
        let drainedFenceCode = '';
        const noteDrainedFence = (raw) => {
            const code = sanitizeTrimmedUtf8(raw, MAX_FAILED_OP_ERROR_CODE_BYTES);
            if (code &&
                code !== 'USER_TAKEOVER' &&
                exports.SCRIPT_NO_FRAME.has(code) &&
                !exports.AX_BASELINE_DROP_CODES.has(drainedFenceCode)) {
                drainedFenceCode = code;
            }
        };
        const flushScriptBgBatch = async (discard = false) => {
            const cur = bgBatch;
            if (!cur) {
                return undefined;
            }
            bgBatch = undefined;
            if (!discard) {
                stickyPromotedAppLower = '';
                stickyPromotedWindowId = 0;
            }
            if (!bg?.flushBgPointerBatch) {
                return undefined;
            }
            try {
                const flushRes = await bg.flushBgPointerBatch({
                    actor: run?.actor,
                    appId: cur.appId || undefined,
                    windowId: cur.windowId,
                    discard,
                    signal: run?.ctx.signal,
                });
                if (!discard) {
                    // flushBgPointerBatch already settled >=300 ms and verified pixels.
                    if (flushRes?.flushed === true) {
                        inputSinceShot = false;
                    }
                    // Trust the live helper `occludedSourceFrozen` verdict (already
                    // gated on active E1, matching PID, inactive Secure Event Input,
                    // non-denied app, on-Space presence, live 100% occlusion, and
                    // diffPixels >= 0); never override a helper suppression via the
                    // cached 15s Hub latch on plain `bgAmbiguous`.
                    const e1BatchFrozen = flushRes?.flushed === true &&
                        flushRes.occludedSourceFrozen === true;
                    const verifiedCleanFlush = !e1BatchFrozen &&
                        flushRes?.flushed !== false &&
                        !flushRes?.bgAmbiguous &&
                        !flushRes?.repeatSuppressed &&
                        flushRes?.bgLanded !== false;
                    if (verifiedCleanFlush) {
                        if (run) {
                            const okFlushApps = [cur.appId, cur.requestedApp].filter((x) => Boolean(x));
                            this.clearBgEscalationStreaks(run.actor.id, okFlushApps);
                        }
                        if (isEscalatingGateBgUnsupported(lastRefusal)) {
                            lastRefusal = undefined;
                        }
                    }
                    if (e1BatchFrozen ||
                        flushRes?.bgAmbiguous ||
                        flushRes?.repeatSuppressed) {
                        mediator.annotateBgBatchHints(cur.sinceSeq, {
                            bgAmbiguous: flushRes?.bgAmbiguous || e1BatchFrozen,
                            repeatSuppressed: flushRes?.repeatSuppressed || e1BatchFrozen,
                        });
                    }
                    if (e1BatchFrozen) {
                        const frozenApp = cur.appId || cur.requestedApp || '';
                        const flushSets = this.currentAdmissionSets(req);
                        const flushLocked = new Set(req.lockedBundleIds.map((b) => b.toLowerCase()));
                        const decision = this.occludedFreezeFallback(frozenApp, req, flushSets, flushLocked, req.allowedBundleIds);
                        this.log(`[ComputerUse] bg_batch_flush occluded_source_frozen app=${frozenApp || '-'} win=${cur.windowId} decision=${decision}`);
                        if (decision === 'blocked') {
                            clearLastRefusal();
                            return {
                                result: (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, {
                                    ok: false,
                                    errorCode: 'APP_BLOCKED_BY_USER',
                                    error: appAdmission_1.ADMISSION_TEXT.blocked(frozenApp),
                                }),
                            };
                        }
                        const fb = decision === 'foreground' ? 'FOREGROUND_STEP' : 'ASK_USER';
                        if (fb === 'FOREGROUND_STEP' && frozenApp) {
                            if (cur.windowId > 0) {
                                this.opts.occludedFreezePolicy?.clearWindow(frozenApp, cur.windowId);
                            }
                            else {
                                this.opts.occludedFreezePolicy?.clearBundle(frozenApp);
                            }
                        }
                        throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_NOT_SUPPORTED: background pointer batch could not verify pixels on a frozen occluded window.', {
                            ...(frozenApp ? { appId: frozenApp } : {}),
                            reason: 'ACTION_NOT_SUPPORTED',
                            unsupported: {
                                reason: 'TARGET_COVERED',
                                fallback: fb,
                                code: 'occluded_source_frozen',
                                ref: '',
                            },
                        });
                    }
                }
                return undefined;
            }
            catch (err) {
                const flushResult = (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, { ok: false });
                if (err instanceof driver_1.ComputerDriverError) {
                    const sets = (0, appAdmission_1.admissionSetsOf)({
                        entries: this.appPolicies(),
                        lockedBundleIds: req.lockedBundleIds,
                        alwaysAdmittedBundleIds: req.alwaysAdmittedBundleIds,
                        foregroundAlwaysBundleIds: req.foregroundAlwaysBundleIds,
                    });
                    const remapped = (0, appAdmission_1.remapRefusal)(err.code, err.appId, sets);
                    if (remapped) {
                        flushResult.errorCode = remapped.code;
                        flushResult.error = remapped.text;
                    }
                    else {
                        const flushApp = err.appId || cur.appId || cur.requestedApp || lastApp || '';
                        const resolved = this.resolveEscalationUnsupported({
                            err,
                            actorId: run?.actor.id,
                            appId: flushApp,
                            executedInBg: !req.foreground,
                            isReadOnly: false,
                            isScript: true,
                            confirmationSupported: req.confirmationSupported,
                            blockedApps: sets.blocked,
                            admissionSets: sets,
                            req,
                            trackStreak: !discard,
                        });
                        if (resolved.appBlocked) {
                            flushResult.errorCode = 'APP_BLOCKED_BY_USER';
                            flushResult.error = appAdmission_1.ADMISSION_TEXT.blocked(flushApp);
                        }
                        else {
                            flushResult.errorCode = exports.SCRIPT_NO_FRAME.has(err.code)
                                ? err.code
                                : (resolved.errorCodeOverride ?? (err.reason || err.code));
                            flushResult.error = (0, scriptMediator_1.stripInternalFreezeTags)(err.message);
                        }
                        if (resolved.unsupported) {
                            const eu = resolved.unsupported;
                            flushResult.unsupported = (0, protobuf_1.create)(computer_payload_pb_1.ComputerUnsupportedSchema, {
                                reason: computer_payload_pb_1.ComputerUnsupported_Reason[eu.reason] ?? computer_payload_pb_1.ComputerUnsupported_Reason.REASON_UNSPECIFIED,
                                fallback: computer_payload_pb_1.ComputerUnsupported_Fallback[eu.fallback] ?? computer_payload_pb_1.ComputerUnsupported_Fallback.UNSPECIFIED,
                                code: (0, computerOps_1.truncateUtf8)(eu.code, 64),
                                ref: (0, computerOps_1.truncateUtf8)(eu.ref, 64),
                            });
                            if (!discard) {
                                lastRefusal = flushResult.unsupported;
                                lastRefusalFgDowngraded = false;
                                lastRefusalRpcSeq = rpcSeq;
                                lastRefusalApp = (cur.appId || cur.requestedApp || lastApp)
                                    .trim()
                                    .toLowerCase();
                            }
                            this.log(`[ComputerUse] bg_batch_flush unsupported reason=${eu.reason} fallback=${eu.fallback} code=${eu.code || '-'}`);
                        }
                    }
                }
                else {
                    flushResult.errorCode = 'ACTION_FAILED';
                    flushResult.error = `ACTION_FAILED: ${String(err)}`;
                }
                return { result: flushResult };
            }
        };
        const isDeferrableBgDrag = (a, meta) => !req.foreground &&
            !meta?.clickRef &&
            !meta?.fromRef &&
            !meta?.toRef &&
            !meta?.requireApproval &&
            a.type === computer_payload_pb_1.ComputerActionType.DRAG &&
            !(a.holdMs > 0) &&
            (a.windowId ?? 0) > 0 &&
            !!bg?.flushBgPointerBatch &&
            bgPointerBatchAllowed;
        const isBgBatchKeepAliveWait = (a, meta) => !req.foreground &&
            !meta?.clickRef &&
            !meta?.requireApproval &&
            a.type === computer_payload_pb_1.ComputerActionType.WAIT &&
            a.waitMs >= 0 &&
            a.waitMs <= MAX_BG_BATCH_KEEPALIVE_WAIT_MS;
        const isSameBgBatchApp = (cur, nextApp) => {
            if (!nextApp) {
                return true;
            }
            const lower = nextApp.toLowerCase();
            if (cur.appId && cur.appId.toLowerCase() === lower) {
                return true;
            }
            if (cur.requestedApp && cur.requestedApp.toLowerCase() === lower) {
                return true;
            }
            return !cur.appId && !cur.requestedApp;
        };
        const refreshInfoIfStale = async () => {
            if (this.now() - infoAt > SCRIPT_DESCRIBE_TTL_MS) {
                info = await this.driver.describe({
                    signal: run?.ctx.signal,
                    live: true,
                });
                infoAt = this.now();
                bgKeysAllowed =
                    info.backgroundKeys === true &&
                        this.level(info) >= computerOps_1.BACKGROUND_CONFINEMENT_VERSION;
                bgTypeAllowed = this.backgroundTypeOn(info);
                bgWinPointerAllowed = this.backgroundWindowPointerOn(info);
                bgPointerBatchAllowed =
                    bgWinPointerAllowed && info.backgroundPointerBatch === true;
                extWinPointerAllowed = this.extendedWindowPointerOn(info);
                bgOpenFileAllowed = this.backgroundOpenFileOn(info);
                axMenuAllowed = this.axMenuOn(info);
                if (bgKeysAllowed !== this.backgroundKeysAdvertised ||
                    bgTypeAllowed !== this.backgroundTypeAdvertised ||
                    bgWinPointerAllowed !== this.backgroundWindowPointerAdvertised ||
                    (info.dragWaypoints === true) !== this.dragWaypointsAdvertised ||
                    extWinPointerAllowed !== this.extendedWindowPointerAdvertised ||
                    bgOpenFileAllowed !== this.backgroundOpenFileAdvertised ||
                    axMenuAllowed !== this.axMenuAdvertised) {
                    void this.refreshHello();
                }
            }
        };
        const maybeFlushBatchBefore = async (a, meta) => {
            if (!bgBatch || isBgBatchKeepAliveWait(a, meta)) {
                return undefined;
            }
            if (!isDeferrableBgDrag(a, meta) ||
                bgBatch.windowId !== a.windowId ||
                !isSameBgBatchApp(bgBatch, a.app)) {
                return flushScriptBgBatch(false);
            }
            await refreshInfoIfStale();
            if (!bgBatch) {
                return undefined;
            }
            if (!isDeferrableBgDrag(a, meta)) {
                return flushScriptBgBatch(false);
            }
            return undefined;
        };
        const one = async (a, meta, tailOpts) => {
            // If a `foreground: false` script preserved an active same-app FG lease
            // across read-only `axSnapshot` / `windowScreenshot`, flush it at 0ms
            // before any unpromoted mutating op or cross-app inspection runs, while
            // keeping active Sticky FG leases live across promoted sub-calls.
            const isStickyFgSub = meta?.stickyForeground === true && !req.foreground;
            if (run &&
                !req.foreground &&
                !isStickyFgSub &&
                this.fgSessions.has(run.actor.id)) {
                const curFg = this.fgSessions.get(run.actor.id);
                let checkAction = a;
                if (curFg?.bundleId &&
                    !curFg.parked &&
                    a.app &&
                    a.app.trim().toLowerCase() !== curFg.bundleId &&
                    (a.type === computer_payload_pb_1.ComputerActionType.BIND_APP ||
                        a.type === computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT ||
                        a.type === computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT) &&
                    bg?.resolveApp) {
                    try {
                        const rid = await bg.resolveApp(a.app);
                        if (rid) {
                            checkAction = (0, protobuf_1.clone)(computer_payload_pb_1.ComputerActionSchema, a);
                            checkAction.app = rid;
                        }
                    }
                    catch {
                        // Unresolved name falls through to fail-closed flush.
                    }
                }
                const keepLease = !!curFg?.bundleId &&
                    !curFg.parked &&
                    (a.type === computer_payload_pb_1.ComputerActionType.WAIT ||
                        this.isSameAppReadOnlyInspect([checkAction], curFg.bundleId, true));
                if (!keepLease) {
                    stickyPromotedAppLower = '';
                    stickyPromotedWindowId = 0;
                    const flushedSession = curFg?.session;
                    await this.flushFgSession(run.actor.id, true);
                    if (flushedSession &&
                        run.fgSession === flushedSession &&
                        !this.fgSessions.has(run.actor.id)) {
                        run.fgSession = undefined;
                        run.fgUsed = false;
                    }
                }
            }
            const seqBefore = mediator.totalOps();
            const sub = (0, protobuf_1.clone)(computer_payload_pb_1.ComputerRequestSchema, req);
            if (isStickyFgSub) {
                sub.foreground = true;
            }
            sub.allowedBundleIds = [...scriptAllowed];
            sub.script = '';
            sub.actions = [a];
            sub.captureAfter = false;
            sub.axSnapshotAfter = false;
            if (!tailOpts?.deliverAxDiff) {
                sub.axBaseSnapshotId = '';
                sub.axBaseSnapshots = [];
            }
            sub.settleMs = 0;
            sub.expectedDisplayId = geom.displayId;
            sub.expectedWidthPoints = geom.width;
            sub.expectedHeightPoints = geom.height;
            sub.requireApproval = meta?.requireApproval
                ? (0, protobuf_1.create)(computer_payload_pb_1.ComputerApprovalRequestSchema, {
                    category: meta.requireApproval.category,
                })
                : undefined;
            await refreshInfoIfStale();
            const defer = isDeferrableBgDrag(a, meta);
            const o = await this.execute(sub, run, {
                info,
                clickRef: meta?.clickRef,
                ...(meta?.maxNodes !== undefined ? { axMaxNodes: meta.maxNodes } : {}),
                ...(meta?.forceForeground !== undefined
                    ? { forceForeground: meta.forceForeground }
                    : {}),
                ...(isStickyFgSub ? { stickyForeground: true } : {}),
                ended: () => ended,
                deferBgVerify: defer,
                ...(tailOpts?.deliverAxDiff ? { deliverAxDiff: true } : {}),
                ...(tailOpts?.axBaseWindowHint && tailOpts.axBaseWindowHint > 0
                    ? { axBaseWindowHint: tailOpts.axBaseWindowHint }
                    : {}),
                ...(tailOpts?.trailing ? { trailing: true } : {}),
                ...(meta?.fromRef || meta?.toRef
                    ? {
                        dragRefs: {
                            ...(meta.fromRef ? { fromRef: meta.fromRef } : {}),
                            ...(meta.toRef ? { toRef: meta.toRef } : {}),
                        },
                    }
                    : {}),
            });
            const g = o.result.geometry;
            if (o.result.ok && a.type === computer_payload_pb_1.ComputerActionType.SCREENSHOT && g) {
                geom.displayId = g.displayId;
                geom.width = g.widthPoints;
                geom.height = g.heightPoints;
                infoAt = -Infinity;
            }
            if (defer) {
                if (o.result.ok && o.result.completedActions > 0) {
                    bgBatch = {
                        appId: o.result.results[0]?.resolvedBundleId || a.app || lastApp,
                        requestedApp: a.app || bgBatch?.requestedApp || '',
                        windowId: a.windowId,
                        sinceSeq: bgBatch?.sinceSeq ?? seqBefore + 1,
                    };
                }
                else if (!o.result.ok && bgBatch) {
                    await flushScriptBgBatch(true);
                }
            }
            return o;
        };
        const scriptAllowed = [...req.allowedBundleIds];
        let stickyPromotedAppLower = '';
        let stickyPromotedWindowId = 0;
        const stickyFgEnabled = Boolean(run) &&
            !req.readOnly &&
            level >= computerOps_1.FOREGROUND_CONFINEMENT_VERSION &&
            Boolean(this.opts.fgStageSticky);
        const mediator = new scriptMediator_1.ScriptRpcMediator({
            allowedAppIds: scriptAllowed,
            foreground: req.foreground,
            hardOnly: () => Boolean(req.hardConfirmationOnly &&
                req.confirmationSupported &&
                !req.readOnly &&
                !req.parkedOp &&
                this.confirmationOn()),
            contractVersion,
            hostOs: (0, intentMediator_1.hostOsFromVersion)(info.osVersion),
            backgroundKeys: () => bgKeysAllowed,
            backgroundType: () => bgTypeAllowed,
            windowCoordinates: this.windowCoordinatesAdvertised,
            backgroundWindowPointer: () => bgWinPointerAllowed,
            dragWaypoints: () => info.dragWaypoints === true,
            extendedWindowPointer: () => extWinPointerAllowed,
            backgroundOpenFile: () => bgOpenFileAllowed,
            axMenu: () => axMenuAllowed,
            resolveApp: bg?.resolveApp ? (app) => bg.resolveApp(app) : undefined,
            ...(run
                ? {
                    lookupRefTarget: (ref) => this.lookupActorSnapTarget(run.actor.id, ref),
                }
                : {}),
            releaseForeground: run
                ? async () => {
                    stickyPromotedAppLower = '';
                    stickyPromotedWindowId = 0;
                    return await this.releaseForeground(run.actor.id);
                }
                : undefined,
            ...(stickyFgEnabled && run
                ? {
                    stickyFgCurrentBundle: () => this.stickyFgHeldFor(run)?.bundleId,
                    stickyFgEligible: (appId) => !ended &&
                        !this.isPaused(run) &&
                        this.isStickyFgPromotable(appId, req, run),
                    ensureStickyFgApp: async (appId, windowId) => {
                        const fence = this.stickyFgFenceFor(run);
                        if (fence) {
                            return { promoted: false, fence };
                        }
                        if (ended || !this.isStickyFgPromotable(appId, req, run)) {
                            return { promoted: false };
                        }
                        const normApp = appId.trim().toLowerCase();
                        const normWin = typeof windowId === 'number' &&
                            Number.isInteger(windowId) &&
                            windowId > 0
                            ? windowId
                            : 0;
                        const held = this.stickyFgHeldFor(run);
                        if (!held) {
                            return { promoted: false };
                        }
                        const curFg = this.fgSessions.get(run.actor.id);
                        const hasLiveSameAppSession = !this.fgRestoreOn ||
                            (curFg?.bundleId === normApp && !curFg.parked);
                        const alreadyFocusedSameApp = held.activeTiled !== false &&
                            held.bundleId.toLowerCase() === normApp &&
                            hasLiveSameAppSession &&
                            (stickyPromotedAppLower === normApp ||
                                (curFg?.bundleId === normApp && !curFg.parked)) &&
                            (normWin === 0 || normWin === stickyPromotedWindowId);
                        if (alreadyFocusedSameApp) {
                            if (!this.runInactiveOnStream(run)) {
                                if (!activeFg.actorId && this.pendingFgRestores.size > 0) {
                                    await this.awaitPendingFgRestores();
                                    const postWaitFence = this.stickyFgFenceFor(run);
                                    if (postWaitFence) {
                                        stickyPromotedAppLower = '';
                                        stickyPromotedWindowId = 0;
                                        return { promoted: false, fence: postWaitFence };
                                    }
                                    const postWaitFg = this.fgSessions.get(run.actor.id);
                                    const postWaitHeld = this.stickyFgHeldFor(run);
                                    if (ended ||
                                        !postWaitHeld ||
                                        postWaitHeld.activeTiled === false ||
                                        postWaitHeld.bundleId.toLowerCase() !== normApp ||
                                        (this.fgRestoreOn &&
                                            !(postWaitFg?.bundleId === normApp && !postWaitFg.parked)) ||
                                        !this.isStickyFgPromotable(appId, req, run)) {
                                        stickyPromotedAppLower = '';
                                        stickyPromotedWindowId = 0;
                                        return { promoted: false };
                                    }
                                }
                                if (!this.runInactiveOnStream(run)) {
                                    stickyPromotedAppLower = normApp;
                                    this.foregroundActors.add(run.actor.id);
                                    const row = this.agents.get(run.actor.id);
                                    if (row && row.mode !== 'foreground') {
                                        row.mode = 'foreground';
                                    }
                                    if (!activeFg.actorId) {
                                        activeFg.actorId = run.actor.id;
                                        this.syncArm();
                                        this.enterActiveForeground(run.actor.id);
                                    }
                                }
                            }
                            else {
                                stickyPromotedAppLower = normApp;
                            }
                            return { promoted: true, swapped: false, resolvedAppId: appId };
                        }
                        if (bgBatch) {
                            const fl = await flushScriptBgBatch(false);
                            if (fl && !fl.result.ok) {
                                stickyPromotedAppLower = '';
                                stickyPromotedWindowId = 0;
                                return {
                                    promoted: false,
                                    fence: {
                                        code: fl.result.errorCode || 'ACTION_FAILED',
                                        message: fl.result.error || 'ACTION_FAILED',
                                    },
                                };
                            }
                        }
                        const res = await this.swapAndFocusStickyStageApp({
                            req,
                            run,
                            appId,
                            ...(normWin > 0 ? { windowId: normWin } : {}),
                            activeFg,
                        });
                        if (res.promoted) {
                            stickyPromotedAppLower = res.resolvedAppId.trim().toLowerCase();
                            stickyPromotedWindowId = normWin;
                            if (!scriptAllowed.some((b) => b.toLowerCase() === stickyPromotedAppLower)) {
                                scriptAllowed.push(res.resolvedAppId.trim());
                            }
                        }
                        else {
                            stickyPromotedAppLower = '';
                            stickyPromotedWindowId = 0;
                        }
                        return {
                            promoted: res.promoted,
                            ...(res.swapped ? { swapped: true } : {}),
                            ...(res.resolvedAppId
                                ? { resolvedAppId: res.resolvedAppId }
                                : {}),
                            ...(res.fence ? { fence: res.fence } : {}),
                        };
                    },
                }
                : {}),
            windowShot: (app, windowId) => run ? this.windowShotOf(run.actor.id, app, windowId) : undefined,
            exec: async (a, meta) => {
                const pendingBatch = bgBatch;
                const flushFail = await maybeFlushBatchBefore(a, meta);
                if (flushFail) {
                    if (!ended) {
                        boundaryFlushFail = flushFail;
                        boundaryFlushBatch = pendingBatch;
                    }
                    else {
                        noteDrainedFence(flushFail.result.errorCode);
                    }
                    return { result: flushFail.result, fatalBeforeAction: true };
                }
                const shot = a.type === computer_payload_pb_1.ComputerActionType.SCREENSHOT ||
                    a.type === computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT;
                if (shot && inputSinceShot && req.settleMs > 0) {
                    // A capture right after input shows the UI once it updated, as a
                    // batch's capture does (rt #1951 P3-7).
                    await this.interruptibleWait(Math.min(req.settleMs, computerOps_1.MAX_SETTLE_MS), run, () => ended);
                }
                const o = await one(a, meta);
                if (shot) {
                    inputSinceShot = false;
                }
                if (o.result.completedActions > 0 && isScriptInput(a)) {
                    inputSinceShot = true;
                }
                const r0 = o.result.results[0];
                const rawErrCode = r0?.errorCode || o.result.errorCode;
                const rawErrMsg = r0?.error || o.result.error;
                const errCode = o.result.ok
                    ? ''
                    : (0, scriptMediator_1.scriptCode)(scriptMethodOf(a, meta?.clickRef), rawErrCode, rawErrMsg);
                if (ended && !o.result.ok) {
                    noteDrainedFence(errCode);
                }
                const trackTarget = o.result.ok || RECOVERABLE_FRAME_ERROR_CODES.has(errCode);
                if (trackTarget) {
                    const isAllowedApp = (id) => req.allowedBundleIds.some((b) => b.toLowerCase() === id.toLowerCase());
                    const allowedApp = a.app && isAllowedApp(a.app) ? a.app : '';
                    const fallbackShotApp = !r0?.resolvedBundleId && !allowedApp && a.windowId > 0 && run
                        ? this.windowShotById(run.actor.id, a.app, a.windowId)?.app || ''
                        : '';
                    const singleAllowedElementApp = !r0?.resolvedBundleId &&
                        !allowedApp &&
                        !fallbackShotApp &&
                        isElementAction(a) &&
                        req.allowedBundleIds.length === 1 &&
                        !(0, appAdmission_1.admissionSetsOf)({
                            entries: this.appPolicies(),
                            lockedBundleIds: req.lockedBundleIds,
                            alwaysAdmittedBundleIds: req.alwaysAdmittedBundleIds,
                            foregroundAlwaysBundleIds: req.foregroundAlwaysBundleIds,
                        }).blocked.has(req.allowedBundleIds[0].toLowerCase())
                        ? req.allowedBundleIds[0]
                        : '';
                    const candidateApp = r0?.resolvedBundleId ||
                        allowedApp ||
                        (fallbackShotApp && isAllowedApp(fallbackShotApp)
                            ? fallbackShotApp
                            : '') ||
                        singleAllowedElementApp;
                    if (candidateApp) {
                        const appChanged = lastApp !== '' &&
                            candidateApp.toLowerCase() !== lastApp.toLowerCase();
                        lastApp = candidateApp;
                        if (o.result.ok) {
                            lastOkApp = candidateApp.trim().toLowerCase();
                        }
                        if (appChanged) {
                            lastWindowId = 0;
                        }
                    }
                    if (isWindowClosedError(errCode)) {
                        lastWindowId = 0;
                    }
                    else if (o.result.windowGeometry &&
                        o.result.windowGeometry.windowId > 0) {
                        lastWindowId = o.result.windowGeometry.windowId;
                    }
                    else if (o.openedFile && o.openedFile.windowId > 0) {
                        lastWindowId = o.openedFile.windowId;
                    }
                    else if (a.windowId > 0) {
                        lastWindowId = a.windowId;
                    }
                    else if (o.result.ok &&
                        (a.type === computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT ||
                            a.type === computer_payload_pb_1.ComputerActionType.MENU)) {
                        // An explicit default-window axSnapshot or app-level menu action
                        // (which may open/switch the active window) resets window scoping.
                        lastWindowId = 0;
                    }
                }
                if (!o.result.ok) {
                    lastOpErrorCode = errCode;
                    if (o.result.unsupported) {
                        lastRefusal = o.result.unsupported;
                        lastRefusalFgDowngraded = o.fgFallbackDowngraded === true;
                        lastRefusalRpcSeq = rpcSeq;
                        lastRefusalApp = (r0?.resolvedBundleId || a.app || lastApp)
                            .trim()
                            .toLowerCase();
                    }
                    else if (contractVersion === 2 ||
                        isEscalatingGateBgUnsupported(lastRefusal) ||
                        isScriptPolicyRefusalFence(o.result.errorCode) ||
                        isScriptPolicyRefusalFence(rawErrCode) ||
                        isScriptPolicyRefusalFence(errCode)) {
                        // In v2, clear stale refusal when a later fallback step fails without
                        // a structured refusal; in v1, clear caught escalating gate_bg and
                        // policy/security/takeover refusal fences.
                        clearLastRefusal();
                    }
                }
                else {
                    lastOpErrorCode = '';
                    if (contractVersion === 2 ||
                        (isEscalatingGateBgUnsupported(lastRefusal) &&
                            !isReadOnlyBatchActionType(a.type) &&
                            !o.bgMutationUnverified &&
                            !o.result.results[0]?.bgAmbiguous &&
                            !o.result.results[0]?.repeatSuppressed)) {
                        clearLastRefusal();
                    }
                }
                return o;
            },
            now: () => this.now(),
            sleep: (ms) => this.sleep(ms),
        });
        // A pause, this agent's stop, or abandonment kills the script at once
        // (pushState -> abortFencedScripts); the poll is a backstop.
        const ac = new AbortController();
        const fenced = () => this.scriptFenced(run);
        this.scriptRuns.set(ac, run);
        const poll = setInterval(() => {
            if (fenced()) {
                ac.abort();
            }
        }, SCRIPT_FENCE_POLL_MS);
        const onAbandon = () => ac.abort();
        run?.ctx.signal.addEventListener('abort', onAbandon);
        const timeoutMs = Math.min((0, computerOps_1.clamp)(this.opts.scriptTimeoutMs ?? exports.SCRIPT_TIMEOUT_MS, 1000, MAX_SCRIPT_TIMEOUT_MS), timeLeft() - SCRIPT_END_RESERVE_MS);
        const keepSecureRefusal = (code) => code === 'SECURE_FIELD' &&
            lastRefusal?.reason === computer_payload_pb_1.ComputerUnsupported_Reason.SECURE_FIELD &&
            lastRefusal.fallback !== computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP;
        let hostKillCode = '';
        let rpcKillCode = '';
        let syntheticAbandonKill = false;
        let outcome;
        try {
            if (timeoutMs < 1000) {
                throw new ScriptDeadlineError();
            }
            outcome = await runner.run(req.script, {
                timeoutMs,
                signal: ac.signal,
                ...(contractVersion === 2
                    ? {
                        contractVersion: 2,
                        mode: req.foreground ? 'fg' : 'bg',
                    }
                    : {}),
                onRpc: async (method, params) => {
                    rpcSeq += 1;
                    lastHostFailedCode = '';
                    lastOpErrorCode = '';
                    if (contractVersion === 2) {
                        clearLastRefusal();
                    }
                    if (fenced()) {
                        hostKillCode = 'USER_STOP';
                        if (!this.isPaused(run) &&
                            !this.isStopped(run) &&
                            this.isAbandoned(run)) {
                            syntheticAbandonKill = true;
                        }
                        return {
                            kill: { code: 'USER_STOP', message: computerOps_1.ERR_TEXT.USER_STOP },
                        };
                    }
                    const ans = await mediator.onRpc(method, params);
                    if ('result' in ans) {
                        lastOpErrorCode = '';
                    }
                    else {
                        const rpcErrCode = 'kill' in ans ? ans.kill.code : ans.error.code;
                        lastHostFailedCode = rpcErrCode;
                        if (!lastOpErrorCode || !('kill' in ans)) {
                            lastOpErrorCode = rpcErrCode;
                        }
                    }
                    if (contractVersion === 2) {
                        if ('result' in ans) {
                            clearLastRefusal();
                        }
                        else {
                            const ansCode = 'kill' in ans ? ans.kill.code : ans.error.code;
                            const nonFgKill = 'kill' in ans && ansCode !== 'NEEDS_FOREGROUND';
                            const suppressedFg = 'error' in ans &&
                                !(0, driver_1.isCleanSkyLightFallbackCode)(lastRefusal?.code) &&
                                (lastRefusal?.fallback ===
                                    computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP ||
                                    (lastRefusalFgDowngraded &&
                                        (mediator.lastFgSuppressed() ||
                                            ansCode === 'INVALID_ARGUMENT' ||
                                            ansCode === 'NO_WINDOW_SCREENSHOT')));
                            const preserveSkyLightTerminalKill = (ansCode === 'TOO_MANY_CONSECUTIVE_ERRORS' ||
                                ansCode === 'TARGET_CHANGED' ||
                                ansCode === 'ACTION_FAILED') &&
                                rpcSeq > 0 &&
                                lastRefusalRpcSeq === rpcSeq &&
                                (0, driver_1.isCleanSkyLightFallbackCode)(lastRefusal?.code);
                            if (suppressedFg ||
                                ((nonFgKill || (0, intentMediator_1.isIntentHardStopCode)(ansCode)) &&
                                    !keepSecureRefusal(ansCode) &&
                                    !preserveSkyLightTerminalKill)) {
                                clearLastRefusal();
                            }
                        }
                    }
                    if ('kill' in ans) {
                        const killCode = sanitizeTrimmedUtf8(typeof ans.kill.code === 'string' ? ans.kill.code : '', MAX_FAILED_OP_ERROR_CODE_BYTES);
                        if (killCode && killCode !== scriptMediator_1.INTERRUPTED) {
                            hostKillCode = killCode;
                            if (!rpcKillCode ||
                                (exports.SCRIPT_NO_FRAME.has(killCode) &&
                                    !exports.AX_BASELINE_DROP_CODES.has(rpcKillCode))) {
                                rpcKillCode = killCode;
                            }
                        }
                    }
                    if (ended) {
                        if ('error' in ans && typeof ans.error.code === 'string') {
                            noteDrainedFence(ans.error.code);
                        }
                        const fb = mediator;
                        if (fb.lastFailedOpWasCatchable?.() === false) {
                            const cur = fb.lastFailedOp?.();
                            if (cur && typeof cur.errorCode === 'string') {
                                noteDrainedFence(cur.errorCode);
                            }
                        }
                    }
                    return ans;
                },
            });
        }
        catch (err) {
            outcome =
                err instanceof ScriptDeadlineError
                    ? {
                        ok: false,
                        code: 'SCRIPT_TIMEOUT',
                        message: 'SCRIPT_TIMEOUT: too little time was left before the request deadline to run the script; nothing ran',
                        killed: false,
                    }
                    : {
                        ok: false,
                        code: 'ACTION_FAILED',
                        message: `ACTION_FAILED: the script runner failed: ${String(err)}`,
                        killed: true,
                    };
        }
        finally {
            offScriptCap?.();
            offScriptExec?.();
            clearInterval(poll);
            run?.ctx.signal.removeEventListener('abort', onAbandon);
            this.scriptRuns.delete(ac);
        }
        // rt #1902 P1-1 / #1905: the runner may settle (its own kill: timeout,
        // protocol violation, memory, caps, crash) while a call is still
        // running. Nothing runs after this point, and a running call is stopped
        // through the agent's helper fence and awaited, so the ledger has it and
        // no action lands after the result.
        ended = true;
        mediator.close();
        let drained = true;
        if (mediator.busy()) {
            const selfFence = !fenced();
            if (selfFence) {
                this.fenceScript(run);
            }
            drained = await Promise.race([
                mediator.idle().then(() => true),
                this.sleep(SCRIPT_DRAIN_MS).then(() => false),
            ]);
            if (!drained) {
                // Listed as INTERRUPTED; the fence stays up, so whatever it was
                // doing can't act, and the agent's next request lifts it once the
                // primitive returned (serve -> clearAbort).
                mediator.abandonInflight();
                this.log(`[ComputerActuator] a script call did not return within ${SCRIPT_DRAIN_MS} ms of the script's end`);
            }
            else if (selfFence && !fenced()) {
                await this.unfenceScript(run);
            }
        }
        // Snapshot lastFailed before awaiting flushScriptBgBatch so that on
        // !drained a late-settling abandoned RPC cannot overwrite INTERRUPTED.
        // flushScriptBgBatch only annotates ledger hints, so completedOps() is
        // still read after the flush.
        const feedback = mediator;
        const lastFailed = feedback.lastFailedOp?.();
        const lastFailedCatchable = feedback.lastFailedOpWasCatchable?.();
        const fencedAtEnd = !drained ||
            this.isPaused(run) ||
            this.isStopped(run) ||
            this.isAbandoned(run);
        const discardAtEnd = fencedAtEnd || !outcome.ok;
        const endFlushBatch = bgBatch;
        const endFlushFail = bgBatch
            ? await flushScriptBgBatch(discardAtEnd)
            : undefined;
        const flushFail = boundaryFlushFail ?? (!discardAtEnd ? endFlushFail : undefined);
        const failedFlushBatch = boundaryFlushFail
            ? boundaryFlushBatch
            : !discardAtEnd && endFlushFail
                ? endFlushBatch
                : undefined;
        const lastFailedCode = lastFailed
            ? sanitizeTrimmedUtf8(typeof lastFailed.errorCode === 'string' ? lastFailed.errorCode : '', MAX_FAILED_OP_ERROR_CODE_BYTES)
            : '';
        // Uncaught SCRIPT_NO_FRAME refusal from a post-end drain or kill race
        // (strict `=== false` preserves caught Finder openFile APP_DENIED and
        // custom mediators that omit lastFailedOpWasCatchable).
        const uncaughtRpcFence = lastFailedCatchable === false &&
            lastFailedCode &&
            exports.SCRIPT_NO_FRAME.has(lastFailedCode)
            ? lastFailedCode
            : rpcKillCode && exports.SCRIPT_NO_FRAME.has(rpcKillCode)
                ? rpcKillCode
                : drainedFenceCode;
        // Normalize before checking HOST_ONLY_SCRIPT_CODES / SCRIPT_NO_FRAME so
        // whitespace or format-char padding (e.g. ' USER_TAKEOVER ') cannot bypass
        // the guard and later trim to a privileged code in sanitizeFailedOp or L1.
        const rawOutcomeCode = !outcome.ok
            ? sanitizeTrimmedUtf8(typeof outcome.code === 'string' ? outcome.code : '', MAX_FAILED_OP_ERROR_CODE_BYTES) || 'SCRIPT_ERROR'
            : '';
        const totalOps = sanitizeUint32(feedback.totalOps());
        const lastFailedMatchesOutcome = !outcome.ok &&
            !!lastFailed &&
            lastFailed.seq > 0 &&
            lastFailed.seq >= totalOps &&
            lastFailedCode === rawOutcomeCode &&
            matchesCatchableRpcMessage(outcome.message, lastFailed, {
                allowUnprefixed: true,
            });
        const outcomeSpoofed = !outcome.ok &&
            !outcome.killed &&
            HOST_ONLY_SCRIPT_CODES.has(rawOutcomeCode) &&
            hostKillCode !== rawOutcomeCode &&
            !lastFailedMatchesOutcome;
        const outcomeCode = !outcome.ok
            ? outcomeSpoofed
                ? 'SCRIPT_ERROR'
                : rawOutcomeCode
            : '';
        const rawMeta = feedback.completedOpMeta?.();
        const metaBySeq = rawMeta && rawMeta.length > 0
            ? new Map(rawMeta.map((m) => [m.seq, m]))
            : undefined;
        result.completedOps = feedback
            .completedOps()
            .map((op) => sanitizeCompletedOp(op, metaBySeq?.get(op.seq)));
        result.totalCompletedOps = totalOps;
        const counts = mediator.opCounts();
        result.mutatingOpsCount = counts.mutating;
        result.readOpsCount = counts.read;
        // P0-1B: the script parked an op (NEEDS_CONFIRMATION killed it): the
        // receipt goes out, and EXECUTE later reports this ledger with the op.
        const parkedOp = run && !outcome.ok && outcomeCode === 'NEEDS_CONFIRMATION'
            ? this.parked.of(run.actor.id)
            : undefined;
        if (parkedOp && parkedOp.streamGen === this.streamGen) {
            const partial = mediator.parkedPartial();
            parkedOp.payload.script = {
                ledger: result.completedOps.map((e) => ({
                    ...e,
                })),
                total: result.totalCompletedOps,
                counts,
                ...(partial ? { partial } : {}),
            };
            result.confirmation = this.confirmationProto(parkedOp);
        }
        // The fence wins over whatever the killed script reported.
        let fenceOverrode = false;
        let flushFailedOp;
        if (this.isPaused(run)) {
            const { code, text } = this.pausedResult(run);
            fail(code, text);
            fenceOverrode = true;
        }
        else if (this.isStopped(run)) {
            const { code, text } = this.agentFenceResult(run);
            fail(code, text);
            fenceOverrode = true;
        }
        else if (this.isAbandoned(run)) {
            fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
            fenceOverrode = true;
        }
        else if (flushFail) {
            const flushCode = flushFail.result.errorCode || 'ACTION_FAILED';
            fail(flushCode, flushFail.result.error || 'ACTION_FAILED');
            result.unsupported =
                flushFail.result.unsupported ??
                    (shouldSuppressScriptLastRefusal(flushCode) ||
                        isEscalatingGateBgUnsupported(lastRefusal) ||
                        (0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code)
                        ? undefined
                        : lastRefusal);
            if (failedFlushBatch) {
                let lastDrag;
                for (let i = result.completedOps.length - 1; i >= 0; i--) {
                    const op = result.completedOps[i];
                    if (op.seq >= failedFlushBatch.sinceSeq && op.method === 'drag') {
                        lastDrag = op;
                        break;
                    }
                }
                flushFailedOp = {
                    seq: lastDrag?.seq ?? 0,
                    method: 'drag',
                    app: failedFlushBatch.appId || failedFlushBatch.requestedApp || '',
                    target: lastDrag?.target ??
                        (failedFlushBatch.windowId > 0
                            ? `w${failedFlushBatch.windowId}`
                            : ''),
                    errorCode: flushCode,
                    message: flushFail.result.error || flushCode,
                    line: 0,
                    attemptedRoutes: [],
                };
            }
        }
        else if (outcome.ok) {
            const n = Buffer.byteLength(outcome.valueJson, 'utf8');
            if (n > scriptMediator_1.SCRIPT_LIMITS.maxValueBytes) {
                fail('SCRIPT_ERROR', `SCRIPT_ERROR: the return value is ${n} bytes as JSON (max ${scriptMediator_1.SCRIPT_LIMITS.maxValueBytes}); return less`);
                result.unsupported =
                    isEscalatingGateBgUnsupported(lastRefusal) ||
                        (0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code)
                        ? undefined
                        : lastRefusal;
            }
            else {
                result.scriptValueJson = outcome.valueJson;
                const staleOkSkyLightRefusal = (0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code) &&
                    (contractVersion === 2 ||
                        rpcSeq === 0 ||
                        lastRefusalRpcSeq !== rpcSeq ||
                        !lastOpErrorCode ||
                        (Boolean(lastRefusalApp) &&
                            ((Boolean(lastApp) &&
                                lastApp.trim().toLowerCase() !== lastRefusalApp) ||
                                (Boolean(lastOkApp) && lastOkApp !== lastRefusalApp))));
                result.unsupported =
                    staleOkSkyLightRefusal || isEscalatingGateBgUnsupported(lastRefusal)
                        ? undefined
                        : lastRefusal;
            }
        }
        else {
            const stack = outcome.stack
                ? `\n${(0, computerOps_1.truncateUtf8)(outcome.stack, 2048)}`
                : '';
            fail(outcomeCode, `${outcome.message}${stack}`);
            const preserveSecureRefusal = keepSecureRefusal(outcomeCode) ||
                (outcomeCode === 'SECURE_FIELD_REFUSED' &&
                    lastRefusal?.reason === computer_payload_pb_1.ComputerUnsupported_Reason.SECURE_FIELD &&
                    lastRefusal.fallback !==
                        computer_payload_pb_1.ComputerUnsupported_Fallback.FOREGROUND_STEP);
            const isTerminalUncaughtHostFailure = Boolean(lastOpErrorCode) &&
                rpcSeq > 0 &&
                lastRefusalRpcSeq === rpcSeq &&
                (lastOpErrorCode === lastHostFailedCode ||
                    (outcome.killed &&
                        lastHostFailedCode === 'TOO_MANY_CONSECUTIVE_ERRORS')) &&
                (outcomeCode === lastOpErrorCode ||
                    (outcome.killed && outcomeCode === lastHostFailedCode)) &&
                (outcome.killed || outcome.desktopCode === lastOpErrorCode);
            const suppressStaleSkyLightRefusal = (0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code) &&
                !isTerminalUncaughtHostFailure;
            const suppressHardStopRefusal = contractVersion === 2 &&
                (exports.SCRIPT_NO_FRAME.has(outcomeCode) ||
                    outcomeCode === 'APP_NOT_ALLOWED' ||
                    (!keepSecureRefusal(outcomeCode) &&
                        (((0, intentMediator_1.isIntentHardStopCode)(outcomeCode) &&
                            !((outcomeCode === 'TOO_MANY_CONSECUTIVE_ERRORS' ||
                                outcomeCode === 'TARGET_CHANGED' ||
                                outcomeCode === 'ACTION_FAILED') &&
                                isTerminalUncaughtHostFailure &&
                                (0, driver_1.isCleanSkyLightFallbackCode)(lastRefusal?.code))) ||
                            (outcomeCode !== 'NEEDS_FOREGROUND' &&
                                !(isTerminalUncaughtHostFailure &&
                                    (0, driver_1.isCleanSkyLightFallbackCode)(lastRefusal?.code)) &&
                                (outcome.killed || !scriptMediator_1.CATCHABLE_CODES.has(outcomeCode))))));
            const suppressCaughtGateBgRefusal = isEscalatingGateBgUnsupported(lastRefusal) &&
                contractVersion !== 2 &&
                (outcomeSpoofed ||
                    !isUncaughtGateBgOutcome(outcome, lastHostFailedCode, lastOpErrorCode));
            const preserveUncaughtGateBgRefusal = isEscalatingGateBgUnsupported(lastRefusal) &&
                !outcomeSpoofed &&
                isUncaughtGateBgOutcome(outcome, lastHostFailedCode, lastOpErrorCode);
            const preserveTerminalAskRefusal = rpcSeq > 0 &&
                lastRefusalRpcSeq === rpcSeq &&
                !(0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code) &&
                (lastRefusal?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.ASK_USER ||
                    lastRefusal?.fallback ===
                        computer_payload_pb_1.ComputerUnsupported_Fallback.WAIT_FOR_USER ||
                    lastRefusal?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.ALTERNATIVE) &&
                (!isScriptPolicyRefusalFence(outcomeCode) ||
                    (!outcomeSpoofed &&
                        Boolean(lastOpErrorCode) &&
                        outcomeCode === lastOpErrorCode &&
                        lastOpErrorCode === lastHostFailedCode)) &&
                outcomeCode !== 'SCRIPT_ERROR' &&
                outcomeCode !== 'SCRIPT_TIMEOUT' &&
                outcomeCode !== 'OP_BUDGET_EXCEEDED' &&
                outcomeCode !== 'SCREENSHOT_BUDGET_EXCEEDED' &&
                outcomeCode !== 'PROTOCOL_VIOLATION';
            const preserveTerminalHostDesktopRefusal = outcomeCode === 'SCRIPT_ERROR' &&
                !outcomeSpoofed &&
                rpcSeq > 0 &&
                lastRefusalRpcSeq === rpcSeq &&
                !(0, driver_1.hasSkyLightFallbackCodeHead)(lastRefusal?.code) &&
                Boolean(lastOpErrorCode) &&
                lastOpErrorCode === lastHostFailedCode &&
                outcome.desktopCode === lastOpErrorCode &&
                (!isScriptPolicyRefusalFence(lastOpErrorCode) ||
                    lastRefusal?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.ASK_USER ||
                    lastRefusal?.fallback === computer_payload_pb_1.ComputerUnsupported_Fallback.WAIT_FOR_USER);
            result.unsupported =
                suppressHardStopRefusal ||
                    suppressStaleSkyLightRefusal ||
                    suppressCaughtGateBgRefusal ||
                    (!preserveSecureRefusal &&
                        !preserveTerminalAskRefusal &&
                        !preserveTerminalHostDesktopRefusal &&
                        !preserveUncaughtGateBgRefusal &&
                        shouldSuppressScriptLastRefusal(outcomeCode))
                    ? undefined
                    : lastRefusal;
        }
        // On BG scripts that ran zero app-targeted ops (e.g. pre-op JS errors),
        // seed the trailing target only when a single non-blocked, non-denied app
        // is allowed. Leave foreground trailing capture behavior untouched.
        const singleAllowedBgApp = this.seedSingleAllowedBgApp(req);
        const tailApp = lastApp || (!req.foreground ? singleAllowedBgApp : '');
        let tailWindowId = lastApp ? sanitizeWindowId(lastWindowId) : 0;
        // Populate failedOp before attachScriptScreenshots so its encoded bytes
        // count toward the Fulfill cap; refresh if a trailing fence overrides.
        const syncFailedOp = (overriddenByFence) => {
            result.failedOp = result.ok
                ? undefined
                : buildScriptFailedOp({
                    resultCode: result.errorCode || 'ACTION_FAILED',
                    resultError: result.error,
                    outcome,
                    outcomeSpoofed,
                    lastFailed,
                    lastFailedCatchable,
                    totalOps: result.totalCompletedOps,
                    flushFailedOp,
                    fenceOverrode: overriddenByFence,
                    fallbackApp: tailApp,
                    singleAllowedApp: singleAllowedBgApp,
                });
        };
        syncFailedOp(fenceOverrode);
        // The final frame (blob 0): never after a human, lock or policy fence
        // (including a catchable fence collapsed to SCRIPT_ERROR in result.errorCode
        // whose host-authoritative code lives on result.failedOp.errorCode).
        const showFrame = drained &&
            !uncaughtRpcFence &&
            !(result.errorCode && exports.SCRIPT_NO_FRAME.has(result.errorCode.trim())) &&
            !(result.failedOp?.errorCode &&
                exports.SCRIPT_NO_FRAME.has(result.failedOp.errorCode)) &&
            !this.isPaused(run) &&
            !this.isStopped(run) &&
            !this.isAbandoned(run);
        const T = computer_payload_pb_1.ComputerActionType;
        let frameFenceCode = '';
        const trailingFailedCodes = [];
        let protectedTarget;
        if (showFrame) {
            let frame;
            let snap;
            let frameWindowHint = 0;
            ended = false; // the host's own final calls (not the script's)
            const runTrailing = async (action, tailOpts) => {
                try {
                    return await one(action, undefined, { ...tailOpts, trailing: true });
                }
                catch (err) {
                    const code = err instanceof driver_1.ComputerDriverError
                        ? exports.SCRIPT_NO_FRAME.has(err.code)
                            ? err.code
                            : err.reason || err.code
                        : 'ACTION_FAILED';
                    const message = err instanceof driver_1.ComputerDriverError
                        ? (0, scriptMediator_1.stripInternalFreezeTags)(err.message)
                        : `ACTION_FAILED: ${String(err)}`;
                    this.log(`[ComputerActuator] trailing script ${computer_payload_pb_1.ComputerActionType[action.type] ?? action.type} failed (${code})`);
                    return {
                        result: (0, protobuf_1.create)(computer_payload_pb_1.ComputerResultSchema, {
                            ok: false,
                            errorCode: code,
                            error: message,
                        }),
                    };
                }
            };
            const wantCapture = req.captureAfter &&
                (req.foreground || (!!tailApp && (0, driver_1.supportsBackground)(this.driver)));
            const wantSnap = req.axSnapshotAfter && !!tailApp && (0, driver_1.supportsBackground)(this.driver);
            const settle = Math.min(req.settleMs, computerOps_1.MAX_SETTLE_MS);
            const postSettleReserveMs = wantCapture && wantSnap ? SCRIPT_SNAPSHOT_MIN_MS : SCRIPT_FRAME_MIN_MS;
            if ((wantCapture || wantSnap) &&
                inputSinceShot &&
                settle > 0 &&
                timeLeft() - settle >= postSettleReserveMs) {
                // Like a batch: let the UI settle once after the script's input.
                await this.interruptibleWait(settle, run);
            }
            if (wantCapture && !fenced() && timeLeft() >= SCRIPT_FRAME_MIN_MS) {
                if (req.foreground) {
                    frame = await runTrailing((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, { type: T.SCREENSHOT }));
                }
                else {
                    // Background trailing capture is always window-scoped (never a
                    // full-display SCREENSHOT).
                    frame = await runTrailing((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, {
                        type: T.WINDOW_SCREENSHOT,
                        app: tailApp,
                        ...(tailWindowId > 0 ? { windowId: tailWindowId } : {}),
                    }));
                    if (!frame.result.ok &&
                        !fenced() &&
                        tailWindowId > 0 &&
                        isWindowClosedError(frame.result.errorCode) &&
                        timeLeft() >= SCRIPT_FRAME_MIN_MS) {
                        tailWindowId = 0;
                        frame = await runTrailing((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, {
                            type: T.WINDOW_SCREENSHOT,
                            app: tailApp,
                        }));
                    }
                }
            }
            // L1 withholds any BG trailing screenshot without window_geometry and
            // rejects the whole ComputerResult if window_geometry has a non-positive
            // or non-finite size/scale (e.g. a window that closed right after capture
            // leaving 0x0 bounds) or lacks positive screenshot pixel dimensions.
            const hasValidBgFrame = !!frame &&
                hasValidWindowGeometry(frame.result.windowGeometry) &&
                Number.isInteger(frame.result.screenshotWidthPx) &&
                frame.result.screenshotWidthPx > 0 &&
                frame.result.screenshotWidthPx <= MAX_UINT32 &&
                Number.isInteger(frame.result.screenshotHeightPx) &&
                frame.result.screenshotHeightPx > 0 &&
                frame.result.screenshotHeightPx <= MAX_UINT32;
            if (frame?.result.ok &&
                frame.blob &&
                !fenced() &&
                (req.foreground || hasValidBgFrame)) {
                const f = frame.result;
                out.blob = frame.blob;
                result.screenshotWidthPx = f.screenshotWidthPx;
                result.screenshotHeightPx = f.screenshotHeightPx;
                result.geometry = f.geometry;
                result.windowGeometry = f.windowGeometry;
                result.browserPages = f.browserPages;
                result.focusedAppName = f.focusedAppName;
                result.focusedBundleId = f.focusedBundleId;
                result.focusedPid = f.focusedPid;
                result.focusedWindowTitle = f.focusedWindowTitle;
                const hintId = f.windowGeometry
                    ? sanitizeWindowId(f.windowGeometry.windowId)
                    : 0;
                if (!req.foreground &&
                    f.windowGeometry &&
                    hintId > 0 &&
                    (!f.windowGeometry.bundleId ||
                        f.windowGeometry.bundleId.toLowerCase() === tailApp.toLowerCase())) {
                    frameWindowHint = hintId;
                }
            }
            let frameProtectedOnly = !!frame &&
                !frame.result.ok &&
                frame.result.errorCode === 'WINDOW_PROTECTED';
            if (frameProtectedOnly) {
                protectedTarget = { app: tailApp, windowId: tailWindowId };
            }
            const frameFenced = !!frame &&
                !frame.result.ok &&
                !!frame.result.errorCode &&
                !frameProtectedOnly &&
                exports.SCRIPT_NO_FRAME.has(frame.result.errorCode);
            if (frameFenced && frame) {
                frameFenceCode = frame.result.errorCode;
            }
            else if (frameProtectedOnly) {
                // Only the trailing screenshot hit capture protection: omit the frame
                // without setting WINDOW_PROTECTED as the batch error so the trailing
                // AX snapshot remains visible; drop the prior baseline below only if
                // no fresh AX snapshot replaces it.
                frameFenceCode = 'WINDOW_PROTECTED';
            }
            if (wantSnap &&
                !frameFenced &&
                timeLeft() >= SCRIPT_FRAME_MIN_MS &&
                !fenced()) {
                const tailSnap = {
                    deliverAxDiff: true,
                    ...(tailWindowId === 0 && frameWindowHint > 0
                        ? { axBaseWindowHint: frameWindowHint }
                        : {}),
                };
                snap = await runTrailing((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, {
                    type: T.AX_SNAPSHOT,
                    app: tailApp,
                    ...(tailWindowId > 0 ? { windowId: tailWindowId } : {}),
                }), tailSnap);
                if (!snap.result.ok &&
                    tailWindowId > 0 &&
                    isWindowClosedError(snap.result.errorCode) &&
                    timeLeft() >= SCRIPT_FRAME_MIN_MS &&
                    !fenced()) {
                    tailWindowId = 0;
                    frameWindowHint = 0;
                    snap = await runTrailing((0, protobuf_1.create)(computer_payload_pb_1.ComputerActionSchema, {
                        type: T.AX_SNAPSHOT,
                        app: tailApp,
                    }), { deliverAxDiff: true });
                }
                if (snap.result.ok && !fenced()) {
                    if (snap.result.axDiff) {
                        result.axDiff = snap.result.axDiff;
                        result.axSnapshotText = '';
                        result.axSnapshotId = snap.result.axSnapshotId;
                        result.axSnapshotBundleId = snap.result.axSnapshotBundleId;
                        result.axSnapshotWindowId = snap.result.axSnapshotWindowId;
                    }
                    else {
                        result.axSnapshotText = snap.result.axSnapshotText;
                        if (snap.result.axSnapshotId) {
                            result.axSnapshotId = snap.result.axSnapshotId;
                        }
                        if (snap.result.axSnapshotText !== '') {
                            result.axSnapshotBundleId = snap.result.axSnapshotBundleId;
                            result.axSnapshotWindowId = snap.result.axSnapshotWindowId;
                        }
                    }
                }
                else if (!snap.result.ok &&
                    snap.result.errorCode &&
                    exports.SCRIPT_NO_FRAME.has(snap.result.errorCode)) {
                    if (snap.result.errorCode !== 'WINDOW_PROTECTED') {
                        frameProtectedOnly = false;
                        frameFenceCode = snap.result.errorCode;
                    }
                    else if (!frameFenceCode) {
                        frameFenceCode = snap.result.errorCode;
                    }
                }
            }
            for (const tail of [frame, snap]) {
                if (!tail) {
                    continue;
                }
                for (const r of tail.result.results) {
                    if (!r.ok && r.errorCode) {
                        trailingFailedCodes.push(r.errorCode);
                    }
                }
            }
            const tailTakeover = frame?.result.errorCode === 'USER_TAKEOVER' ||
                snap?.result.errorCode === 'USER_TAKEOVER';
            if (fenced() || tailTakeover) {
                if (this.isPaused(run)) {
                    const p = this.pausedResult(run);
                    fail(p.code, p.text);
                }
                else if (this.isStopped(run)) {
                    const s = this.agentFenceResult(run);
                    fail(s.code, s.text);
                }
                else if (this.isAbandoned(run)) {
                    fail('ACTION_FAILED', computerOps_1.ERR_TEXT.ABANDONED);
                }
                else {
                    fail('USER_TAKEOVER', computerOps_1.ERR_TEXT.USER_TAKEOVER);
                }
                clearDesktopFrame(out, true);
                syncFailedOp(true);
            }
            else if (frameFenceCode && !frameProtectedOnly) {
                // Non-takeover trailing fence (frameFenced or trailing AX_SNAPSHOT
                // SCRIPT_NO_FRAME): preserve the primary script outcome, but withhold
                // any trailing frame/metadata and mid-script extraScreenshots because
                // frameFenceCode is not sent on the wire for L1 to filter.
                clearDesktopFrame(out, true);
            }
            else {
                this.attachScriptScreenshots(out, mediator);
            }
        }
        if (!result.confirmation && !result.axSnapshotId) {
            this.dropAxBaselineIfInvalidated(req, run, result, frameFenceCode, uncaughtRpcFence, rpcKillCode, drainedFenceCode, syntheticAbandonKill && outcomeCode === 'USER_STOP' ? '' : outcomeCode, flushFail?.result.errorCode, this.isAbandoned(run) ? lastFailedCode : '', ...trailingFailedCodes);
        }
        else if (!result.confirmation &&
            run &&
            protectedTarget &&
            result.axSnapshotWindowId !== protectedTarget.windowId) {
            // Trailing WINDOW_SCREENSHOT hit WINDOW_PROTECTED on a window (including
            // default window 0), then trailing AX_SNAPSHOT returned a different
            // window (e.g. after isWindowClosedError or concrete window resolution):
            // still evict the protected window's stale baseline.
            const wantApp = protectedTarget.app.toLowerCase();
            const resolvedApp = result.axSnapshotBundleId.toLowerCase();
            for (const b of req.axBaseSnapshots.slice(0, exports.MAX_AX_BASE_SNAPSHOTS)) {
                const entryApp = b.bundleId.toLowerCase();
                if (b.snapshotId &&
                    b.snapshotId !== result.axSnapshotId &&
                    b.windowId === protectedTarget.windowId &&
                    (entryApp === wantApp ||
                        (resolvedApp !== '' && entryApp === resolvedApp))) {
                    this.axBaselines.delete(b.snapshotId, run.actor.id);
                }
            }
        }
        if (run && !fenced() && result.errorCode !== 'USER_TAKEOVER') {
            this.activity(run, {
                kind: 'done',
                mode: req.foreground ? 'foreground' : 'background',
                ok: result.ok,
            });
        }
        return out;
    }
    /** Builds the driver confinement policy excluding the user's "Never" apps. */
    capturePolicy(allowed, req, sets) {
        const p = (0, computerOps_1.toDriverPolicy)(allowed, req.urlPolicy);
        if (sets.blocked.size > 0) {
            p.allowedAppIds = p.allowedAppIds.filter((id) => !sets.blocked.has(id.toLowerCase()));
        }
        return p;
    }
    /** Captures the main display frame and populates screenshot/focus fields on `out`. */
    async captureDisplayFrame(req, info, policy, run, out, fail, onCaptureError) {
        const result = out.result;
        try {
            const shot = await this.driver.capture({
                maxLongEdgePx: (0, computerOps_1.clamp)(req.maxScreenshotLongEdgePx || computerOps_1.DEFAULT_LONG_EDGE_PX, computerOps_1.MIN_LONG_EDGE_PX, computerOps_1.MAX_LONG_EDGE_PX),
                // Lets the surface report an allowed app's window that sits on a
                // display it doesn't capture (it never moves windows on capture).
                policy,
                signal: run?.ctx.signal,
                ...(run ? { actor: run.actor } : {}),
            });
            out.blob = {
                name: 'screenshot',
                mimeType: 'image/png',
                data: shot.png,
                widthPx: shot.widthPx,
                heightPx: shot.heightPx,
            };
            result.screenshotWidthPx = shot.widthPx;
            result.screenshotHeightPx = shot.heightPx;
            // The LS needs the geometry with every screenshot to map points.
            result.geometry = (0, protobuf_1.create)(computer_payload_pb_1.ComputerGeometrySchema, (0, computerOps_1.toProtoGeometry)(shot.display ?? info.mainDisplay));
            (0, computerOps_1.setFocused)(result, shot.focused);
            if (shot.focused) {
                this.setAppName(shot.focused.appName || shot.focused.appId);
            }
            result.browserPages = (0, computerOps_1.toProtoBrowserPages)(shot.browserPages);
            if (shot.windowOffDisplay && result.ok) {
                fail('WINDOW_OFF_DISPLAY', (0, computerOps_1.truncateUtf8)(shot.windowOffDisplay, 1024));
            }
            return { captured: true, noScreenshot: false };
        }
        catch (err) {
            let noScreenshot = false;
            if (err instanceof driver_1.ComputerDriverError && err.code === 'USER_TAKEOVER') {
                // The user took over during the capture: that wins over an earlier
                // action error, and nothing of the desktop is read after it.
                fail('USER_TAKEOVER', computerOps_1.ERR_TEXT.USER_TAKEOVER);
                noScreenshot = true;
            }
            else if (result.ok) {
                onCaptureError?.(err);
                if ((err instanceof driver_1.ComputerDriverError &&
                    (err.code === 'PERMISSION_MISSING' ||
                        err.code === 'SCREEN_LOCKED' ||
                        err.reason === 'WINDOW_PROTECTED')) ||
                    result.errorCode === 'WINDOW_PROTECTED') {
                    noScreenshot = true;
                }
            }
            return { captured: false, noScreenshot };
        }
    }
    /** The helper fence for `run`'s agent (all agents on a single surface). */
    fenceScript(run) {
        if (run) {
            run.actorAborted = true;
        }
        this.markPendingHeldStageTeardown(run?.actor.id);
        if (run && this.multi) {
            this.driver.abort({ actorId: run.actor.id });
        }
        else {
            this.driver.abort();
        }
    }
    /** Lifts {@link fenceScript} once the cut-short primitive returned. */
    async unfenceScript(run) {
        await (run && this.multi
            ? this.driver.clearAbort({ actorId: run.actor.id })
            : this.driver.clearAbort());
    }
    /**
     * The script's screenshots as extra blobs, within the LS's Fulfill size
     * (the oldest are dropped first, never the result). With a final frame
     * (blob 0, screenshot_width/height set) they are blobs 1..n; without one
     * they start at blob 0 and the result has no screenshot dimensions or
     * window geometry (the S4-1 wire rule).
     */
    attachScriptScreenshots(out, mediator) {
        const shots = [...mediator.screenshots];
        const result = out.result;
        const first = out.blob ? 1 : 0;
        if (!out.blob) {
            result.screenshotWidthPx = 0;
            result.screenshotHeightPx = 0;
            result.windowGeometry = undefined;
        }
        const cap = this.maxFulfillBytes || MAX_FULFILL_FALLBACK_BYTES;
        // The entries count toward the size too: they are in the result.
        const entries = () => shots.map((x, i) => (0, protobuf_1.create)(computer_payload_pb_1.ComputerNamedScreenshotSchema, {
            name: (0, computerOps_1.truncateUtf8)(x.name, 64),
            blobIndex: first + i,
            widthPx: x.blob.widthPx ?? 0,
            heightPx: x.blob.heightPx ?? 0,
            // The LS caps an app id at 255 UTF-8 bytes.
            appId: (0, computerOps_1.truncateUtf8)(x.appId, MAX_SCRIPT_SHOT_APP_ID_BYTES),
        }));
        const size = () => {
            result.extraScreenshots = entries();
            return ((0, protobuf_1.toBinary)(computer_payload_pb_1.ComputerResultSchema, result).length +
                [...(out.blob ? [out.blob] : []), ...shots.map((x) => x.blob)].reduce((n, b) => n + b.data.length + 256, 0));
        };
        while (shots.length > 0 && size() > cap) {
            shots.shift();
        }
        result.extraScreenshots = entries();
        out.extraBlobs = shots.map((x, i) => ({
            ...x.blob,
            name: `script_screenshot_${i + 1}`,
        }));
    }
    /**
     * True when `run` may no longer mutate host agent rows or foreground mode:
     * abandoned, disconnected, or from a prior stream whose owner lease is not
     * active on the current stream (same-LS transient reconnect replays
     * LeaseStatus{agentActive: true} into `ownersActive`, so an active run keeps
     * updating its row and lock while a restarted-LS orphan cannot revive one).
     */
    runInactiveOnStream(run) {
        if (this.isAbandoned(run)) {
            return true;
        }
        if (run.streamGen === this.streamGen) {
            return false;
        }
        return !this.connected || !this.ownersActive.has(run.actor.id);
    }
    enterActiveForeground(actorId) {
        const prev = this.activeForegroundRuns.get(actorId) ?? 0;
        this.activeForegroundRuns.set(actorId, prev + 1);
        if (prev === 0) {
            this.pushState();
        }
    }
    /**
     * Decrements `activeForegroundRuns` for `actorId`. Returns `true` only when
     * the count hit zero and `pushState()` was skipped because `notify` was false.
     */
    leaveActiveForeground(actorId, notify = true) {
        const cur = this.activeForegroundRuns.get(actorId) ?? 0;
        if (cur <= 0) {
            return false;
        }
        if (cur === 1) {
            this.activeForegroundRuns.delete(actorId);
            if (notify) {
                this.pushState();
                return false;
            }
            return true;
        }
        this.activeForegroundRuns.set(actorId, cur - 1);
        return false;
    }
    /**
     * Moves the agent's sticky mode with an accepted batch: foreground with a
     * foreground action, background with a background-only batch (including
     * background scripts whose `actions` array is empty).
     */
    followMode(req, run) {
        if (run && this.runInactiveOnStream(run)) {
            return;
        }
        const id = run?.actor.id ?? '';
        const bgWinPtr = this.backgroundWindowPointerAdvertised || !req.foreground;
        if ((0, computerOps_1.isForegroundBatch)(req, bgWinPtr)) {
            this.foregroundActors.add(id);
        }
        else if (!this.hasLiveFgLease(id) &&
            ((0, computerOps_1.hasBackgroundAction)(req, bgWinPtr) ||
                (!req.foreground && Boolean(req.script)))) {
            this.foregroundActors.delete(id);
        }
        this.syncArm();
        this.pushState();
    }
    /** Adds `run`'s agent to the host state if it isn't there yet. */
    noteAgent(run, req) {
        if (this.runInactiveOnStream(run)) {
            return;
        }
        const id = run.actor.id;
        if (this.agents.has(id)) {
            return;
        }
        this.agents.set(id, {
            actor: run.actor,
            rootConversationId: run.rootConversationId,
            mode: (0, computerOps_1.isForegroundBatch)(req, this.backgroundWindowPointerAdvertised || !req.foreground)
                ? 'foreground'
                : 'background',
            appName: '',
            lastActivityMs: this.now(),
            stopped: false,
            paused: false,
        });
        this.pushState();
    }
    /**
     * Forgets the agents' rows when every lease is gone (stream lost,
     * disabled), except taken-over agents': they stay for the hand back and
     * go with it or a Stop.
     */
    forgetAgentRows() {
        this.flushIdleBrowserDeniedRoots('', true);
        for (const id of this.agentAndPausedIds()) {
            if (this.pausedActors.has(id)) {
                this.leaseEndedWhilePaused.add(id);
            }
            else {
                this.agents.delete(id);
            }
        }
    }
    maybeNotifyBrowserDenied(req, run, result) {
        const denied = (0, browserDeniedNotice_1.extractBrowserDenialFromResult)({
            rootConversationId: run.rootConversationId,
            cascadeId: req.cascadeId || run.actor.id,
            errorCode: result.errorCode,
            error: result.error,
            results: result.results,
        });
        if (!denied) {
            return;
        }
        this.pendingIdleBrowserDeniedRoots.delete(denied.rootConversationId);
        while (this.pendingIdleBrowserDeniedRoots.size >=
            browserDeniedNotice_1.MAX_BROWSER_DENIED_TRACKED_ROOTS) {
            const oldest = this.pendingIdleBrowserDeniedRoots.values().next().value;
            if (oldest === undefined) {
                break;
            }
            this.pendingIdleBrowserDeniedRoots.delete(oldest);
        }
        this.pendingIdleBrowserDeniedRoots.add(denied.rootConversationId);
        try {
            this.opts.onBrowserDenied?.(denied);
        }
        catch (err) {
            this.log(`[ComputerActuator] onBrowserDenied failed: ${String(err)}`);
        }
    }
    flushIdleBrowserDeniedRoots(endedOwner, forceAll = false) {
        if (this.pendingIdleBrowserDeniedRoots.size === 0) {
            return;
        }
        const candidateRoots = [...this.pendingIdleBrowserDeniedRoots];
        if (forceAll) {
            this.pendingIdleBrowserDeniedRoots.clear();
        }
        for (const root of candidateRoots) {
            if (!forceAll && this.hasRemainingActiveActorForRoot(root, endedOwner)) {
                continue;
            }
            this.pendingIdleBrowserDeniedRoots.delete(root);
            if (!this.opts.onRootTurnIdle) {
                continue;
            }
            try {
                this.opts.onRootTurnIdle(root);
            }
            catch (err) {
                this.log(`[ComputerActuator] onRootTurnIdle failed: ${String(err)}`);
            }
        }
    }
    hasRemainingActiveActorForRoot(rootConversationId, endedOwner) {
        for (const [id, agent] of this.agents) {
            if (id !== endedOwner &&
                agent.rootConversationId === rootConversationId &&
                !this.leaseEndedWhilePaused.has(id)) {
                return true;
            }
        }
        for (const run of this.runs.values()) {
            if (run.actor.id !== endedOwner &&
                run.rootConversationId === rootConversationId &&
                !this.isAbandoned(run)) {
                return true;
            }
        }
        for (const [id, root] of this.heldInactiveRoots) {
            if (id !== endedOwner && root === rootConversationId) {
                return true;
            }
        }
        return false;
    }
    /** The ids of the agents with a row and of the taken-over agents. */
    agentAndPausedIds() {
        return [...new Set([...this.agents.keys(), ...this.pausedActors.keys()])];
    }
    /**
     * Records an agent's activity in the host state and reports it. A host
     * callback that throws never affects the batch.
     */
    activity(run, e, opts) {
        if (this.runInactiveOnStream(run)) {
            return;
        }
        const prev = this.agents.get(run.actor.id);
        if (run.fenced && !prev) {
            return; // a Stop dropped the row: a fenced run doesn't bring it back
        }
        // The agent's own app: the one its latest successful action reached,
        // by display name once some agent bound it.
        let appName = prev?.appName ?? '';
        if (e.ok && e.appId) {
            if (e.kind === 'bind_app') {
                this.appNames.delete(e.appId);
                this.appNames.set(e.appId, this.appName);
                for (const old of this.appNames.keys()) {
                    if (this.appNames.size <= MAX_KNOWN_CASCADES) {
                        break;
                    }
                    this.appNames.delete(old);
                }
            }
            appName = (0, computerOps_1.truncateUtf8)(this.appNames.get(e.appId) || e.appId, MAX_APP_NAME_BYTES);
        }
        this.agents.set(run.actor.id, {
            actor: run.actor,
            rootConversationId: run.rootConversationId,
            // The end of a batch and a WAIT are mode-neutral.
            mode: e.kind === 'done' || e.kind === 'wait'
                ? (prev?.mode ?? e.mode)
                : e.mode,
            appName,
            lastActivityMs: this.now(),
            stopped: false,
            paused: false,
        });
        this.pushState();
        if (opts?.emitActivity === false) {
            return;
        }
        try {
            this.opts.onAgentActivity?.({
                ...e,
                actor: { ...run.actor },
                rootConversationId: run.rootConversationId,
            });
        }
        catch (err) {
            this.log(`[ComputerActuator] onAgentActivity failed: ${String(err)}`);
        }
    }
    setAppName(name) {
        const n = (0, computerOps_1.truncateUtf8)(name, MAX_APP_NAME_BYTES);
        if (n !== this.appName) {
            this.appName = n;
            this.pushState();
        }
    }
    async interruptibleWait(ms, run, ended) {
        const step = 100;
        for (let t = 0; t < ms &&
            !this.isPaused(run) &&
            !this.isAbandoned(run) &&
            !this.isStopped(run) &&
            !ended?.(); t += step) {
            await this.sleep(Math.min(step, ms - t));
        }
    }
}
exports.ComputerActuatorHandler = ComputerActuatorHandler;
/** Maps a script sub-action to its ScriptMethod name for `scriptCode` classification. */
function scriptMethodOf(a, clickRef) {
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.AX_PRESS:
            return clickRef ? 'clickRef' : 'axPress';
        case computer_payload_pb_1.ComputerActionType.AX_SET_VALUE:
            return 'axSetValue';
        case computer_payload_pb_1.ComputerActionType.AX_SELECT:
            return 'axSelect';
        case computer_payload_pb_1.ComputerActionType.AX_SCROLL:
            return 'axScroll';
        case computer_payload_pb_1.ComputerActionType.AX_KEY:
            return 'axKey';
        case computer_payload_pb_1.ComputerActionType.AX_TYPE:
            return 'axType';
        case computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT:
            return 'windowScreenshot';
        case computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT:
            return 'axSnapshot';
        case computer_payload_pb_1.ComputerActionType.BIND_APP:
            return 'bindApp';
        case computer_payload_pb_1.ComputerActionType.OPEN_FILE:
            return 'openFile';
        case computer_payload_pb_1.ComputerActionType.MENU:
            return 'axMenu';
        case computer_payload_pb_1.ComputerActionType.FOCUS_APP:
            return 'focusApp';
        default:
            return '';
    }
}
/** Whether `code` indicates the target window is closed or missing. */
function isWindowClosedError(code) {
    return (code === 'NO_WINDOW' ||
        code === 'WINDOW_NOT_FOUND' ||
        code === 'WINDOW_MINIMIZED_OR_CLOSED');
}
/** Clears desktop frame/snapshot/focus fields after a fence, pause, or takeover. */
function clearDesktopFrame(out, clearGeometry = false) {
    const r = out.result;
    delete out.blob;
    r.screenshotWidthPx = 0;
    r.screenshotHeightPx = 0;
    if (clearGeometry) {
        r.geometry = undefined;
    }
    r.windowGeometry = undefined;
    r.axSnapshotText = '';
    r.axSnapshotId = '';
    r.axDiff = undefined;
    r.axSnapshotBundleId = '';
    r.axSnapshotWindowId = 0;
    r.focusedAppName = '';
    r.focusedBundleId = '';
    r.focusedPid = 0;
    r.focusedWindowTitle = '';
    r.browserPages = [];
}
/** Whether a script call's action can change the UI (input or AX action). */
function isScriptInput(a) {
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.SCREENSHOT:
        case computer_payload_pb_1.ComputerActionType.WAIT:
        case computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT:
        case computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT:
        case computer_payload_pb_1.ComputerActionType.BIND_APP:
            return false;
        default:
            return true;
    }
}
/** A script request arrived too close to its deadline to run. */
class ScriptDeadlineError extends Error {
}
/**
 * Replaces lone UTF-16 surrogates with U+FFFD and truncates to at most
 * `maxBytes` UTF-8 bytes on a code-point boundary.
 */
function truncateWellFormedUtf8(s, maxBytes) {
    if (maxBytes <= 0 || s.length === 0) {
        return '';
    }
    const bytes = feedbackUtf8Encoder.encode(s);
    let end = Math.min(bytes.length, maxBytes);
    if (end < bytes.length) {
        while (end > 0 && (bytes[end] & 0xc0) === 0x80) {
            end--;
        }
    }
    return feedbackUtf8Decoder.decode(bytes.subarray(0, end));
}
/**
 * Replaces lone UTF-16 surrogates with U+FFFD first (so deleting an intervening
 * control/format character cannot stitch two lone surrogates into a non-BMP
 * `Cf` scalar such as U+E0001), maps `\t`/`\n`/`\r` to ASCII space (matching
 * `sanitizeWireText`), strips remaining Unicode control and format characters
 * (`\p{Cc}` and `\p{Cf}`, matching Go `unicode.IsControl` and `unicode.Cf`),
 * and normalizes any remaining Unicode whitespace (`\p{White_Space}`, e.g.
 * NBSP, U+2028, U+3000) to ASCII space so only `0x20` whitespace remains.
 */
function sanitizeInlineChars(s) {
    return s
        .replace(LONE_SURROGATE_RE, '\uFFFD')
        .replace(ASCII_WS_CONTROL_RE, ' ')
        .replace(CONTROL_OR_FORMAT_RE, '')
        .replace(UNICODE_WHITESPACE_RE, ' ');
}
/**
 * Delegates to the shared `sanitizeWireText` helper so inline wire fields and
 * error-code normalization agree with `intentPolicy.ts` and `scriptMediator.ts`
 * (including interior `\t`/`\n`/`\r` -> `' '` and trimming after truncation).
 */
function sanitizeTrimmedUtf8(s, maxBytes) {
    return (0, intentMediator_1.sanitizeWireText)(s, maxBytes);
}
function sanitizeUint32(n) {
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) {
        return 0;
    }
    return Math.min(Math.floor(n), MAX_UINT32);
}
/** Returns `n` when it is a valid `uint32` window ID, else `0` (default/unknown). */
function sanitizeWindowId(n) {
    return typeof n === 'number' &&
        Number.isInteger(n) &&
        n >= 0 &&
        n <= MAX_UINT32
        ? n
        : 0;
}
/** Matches L1 `actuatorhost/backend.go` `positiveFinite` window-geometry check. */
function hasValidWindowGeometry(g) {
    return (!!g &&
        Number.isFinite(g.widthPoints) &&
        g.widthPoints > 0 &&
        Number.isFinite(g.heightPoints) &&
        g.heightPoints > 0 &&
        Number.isFinite(g.scaleFactor) &&
        g.scaleFactor > 0);
}
/**
 * Sanitizes a canonical OS-native app ID to L1's `ValidateAppID` bounds
 * (0..256 valid UTF-8 bytes, trimmed, no control/format chars or non-ASCII
 * whitespace; interior ASCII spaces kept for Windows executable names).
 */
function sanitizeAppId(raw) {
    return typeof raw === 'string'
        ? sanitizeTrimmedUtf8(raw, MAX_APP_ID_BYTES)
        : '';
}
/** Validates one `ComputerCompletedOp.via` / `attempted_routes` ASCII token. */
function sanitizeOpRoute(raw) {
    return typeof raw === 'string' && OP_ROUTE_RE.test(raw) ? raw : '';
}
/** Validates one `ComputerCompletedOp.outcome` token (empty when unset/invalid). */
function sanitizeOpOutcome(raw) {
    return typeof raw === 'string' && VALID_OP_OUTCOMES.has(raw)
        ? raw
        : '';
}
/**
 * Returns a `ComputerCompletedOp` whose `seq` (`uint32`), `method` (1..32 UTF-8
 * bytes), `status` (1..64 UTF-8 bytes), `via`, and `outcome` satisfy L1 bounds,
 * independently sanitizing sidecar `completedOpMeta()` info so invalid `op`
 * tokens fall through and a sidecar `'ambiguous'` wins over `'landed'`.
 */
function sanitizeCompletedOp(op, meta) {
    const seq = sanitizeUint32(op.seq);
    const method = sanitizeTrimmedUtf8(typeof op.method === 'string' ? op.method : '', MAX_OP_METHOD_BYTES) || 'script';
    const status = sanitizeTrimmedUtf8(typeof op.status === 'string' ? op.status : '', MAX_OP_STATUS_BYTES) || 'ACTION_FAILED';
    const via = sanitizeOpRoute(op.via) || sanitizeOpRoute(meta?.via);
    const opOutcome = sanitizeOpOutcome(op.outcome);
    const metaOutcome = sanitizeOpOutcome(meta?.outcome);
    const outcome = opOutcome === 'landed' && metaOutcome === 'ambiguous'
        ? 'ambiguous'
        : opOutcome || metaOutcome;
    if (seq === op.seq &&
        method === op.method &&
        status === op.status &&
        via === op.via &&
        outcome === op.outcome) {
        return op;
    }
    // Build via create() rather than clone(op): @bufbuild/protobuf's clone()
    // validates uint32 fields via reflection and throws on an out-of-range op.seq
    // before we can overwrite it.
    return (0, protobuf_1.create)(computer_payload_pb_1.ComputerCompletedOpSchema, {
        ...op,
        seq,
        method,
        status,
        via,
        outcome,
    });
}
/**
 * Parses a 1-based user-script line number from a stack string without reading
 * or returning any source text; returns 0 when unavailable or ambiguous.
 */
function parseScriptErrorLine(stack) {
    if (typeof stack !== 'string' || !stack) {
        return 0;
    }
    for (const re of SCRIPT_STACK_LINE_PATTERNS) {
        const m = re.exec(stack);
        if (!m) {
            continue;
        }
        const n = Number.parseInt(m[1], 10);
        if (Number.isSafeInteger(n) && n >= 1 && n <= MAX_UINT32) {
            return n;
        }
    }
    return 0;
}
/**
 * Builds a `ComputerFailedOp` strictly satisfying L1 `ValidateFailedOp` bounds.
 * Callers must never pass typed text, passwords, or return values in `target`
 * (SM-3/SM-7) and must never attach the result when `ComputerResult.ok` is true.
 */
function sanitizeFailedOp(raw) {
    const method = sanitizeTrimmedUtf8(typeof raw.method === 'string' ? raw.method : '', MAX_OP_METHOD_BYTES) || 'script';
    const app = sanitizeAppId(raw.app);
    const target = typeof raw.target === 'string'
        ? truncateWellFormedUtf8(sanitizeInlineChars(raw.target), MAX_OP_TARGET_BYTES)
        : '';
    const errorCode = sanitizeTrimmedUtf8(typeof raw.errorCode === 'string' ? raw.errorCode : '', MAX_FAILED_OP_ERROR_CODE_BYTES) || 'ACTION_FAILED';
    const message = typeof raw.message === 'string'
        ? truncateWellFormedUtf8(raw.message, MAX_FAILED_OP_MESSAGE_BYTES)
        : '';
    const attemptedRoutes = [];
    if (Array.isArray(raw.attemptedRoutes)) {
        for (const r of raw.attemptedRoutes) {
            const valid = sanitizeOpRoute(r);
            if (valid) {
                attemptedRoutes.push(valid);
                if (attemptedRoutes.length >= MAX_FAILED_OP_ATTEMPTED_ROUTES) {
                    break;
                }
            }
        }
    }
    return (0, protobuf_1.create)(computer_payload_pb_1.ComputerFailedOpSchema, {
        seq: sanitizeUint32(raw.seq),
        method,
        app,
        target,
        errorCode,
        message,
        line: sanitizeUint32(raw.line),
        attemptedRoutes,
    });
}
function matchesCatchableCandidate(actual, expected, hostMsgCapped, trimTruncated) {
    if (actual === expected) {
        return true;
    }
    const capped = truncateWellFormedUtf8(expected, MAX_FAILED_OP_MESSAGE_BYTES);
    if (actual === (trimTruncated ? capped.trim() : capped)) {
        return true;
    }
    if (expected.length > MAX_FAILED_OP_MESSAGE_BYTES &&
        actual === `${expected.slice(0, MAX_FAILED_OP_MESSAGE_BYTES)}\u2026`) {
        return true;
    }
    return hostMsgCapped && actual.startsWith(expected);
}
/**
 * Checks whether an unkilled runner error message matches the host-recorded
 * catchable `lastFailed` message (accounting for `Bootstrap.swift` prepending
 * `${code}: `, `ScriptJailRunner` keeping `err.message`, `sanitizeWireText`
 * whitespace/control/format normalization on `lastFailed.message`, and the
 * 2 KiB truncation cap) so a later local or forged error with the same code
 * (e.g. `TIMEOUT`, `STALE_REF`, `INVALID_ARGUMENT`, `WINDOW_PROTECTED`) is not
 * misattributed to an earlier caught RPC. Pass `allowUnprefixed: true` only
 * when the runner preserved `DesktopError.code` directly (not when collapsed to
 * `SCRIPT_ERROR`).
 */
function matchesCatchableRpcMessage(outcomeMessage, lastFailed, opts) {
    const code = sanitizeTrimmedUtf8(typeof lastFailed.errorCode === 'string' ? lastFailed.errorCode : '', MAX_FAILED_OP_ERROR_CODE_BYTES);
    if (!code || typeof outcomeMessage !== 'string') {
        return false;
    }
    const allowUnprefixed = opts?.allowUnprefixed === true;
    const prefix = `${code}:`;
    const hostMsg = typeof lastFailed.message === 'string' ? lastFailed.message : '';
    const buildCandidates = (msg) => {
        const out = [`${prefix} ${msg}`];
        if (msg.startsWith(prefix)) {
            out.push(msg);
        }
        else if (msg === '') {
            out.push(prefix);
        }
        if (allowUnprefixed && !out.includes(msg)) {
            out.push(msg);
        }
        return out;
    };
    const hostMsgCapped = feedbackUtf8Encoder.encode(hostMsg).length >=
        MAX_FAILED_OP_MESSAGE_BYTES - 3;
    if (allowUnprefixed || outcomeMessage.startsWith(prefix)) {
        for (const expected of buildCandidates(hostMsg)) {
            if (matchesCatchableCandidate(outcomeMessage, expected, hostMsgCapped, false)) {
                return true;
            }
        }
    }
    // intentPolicy.sanitizeFailedOp runs sanitizeWireText on lastFailed.message
    // while the runner receives raw error text; compare normalized forms too.
    const normOutcome = (0, intentMediator_1.sanitizeWireText)(outcomeMessage, Number.MAX_SAFE_INTEGER);
    const normPrefixed = normOutcome.startsWith(prefix);
    if (!allowUnprefixed && !normPrefixed) {
        return false;
    }
    const normHost = (0, intentMediator_1.sanitizeWireText)(hostMsg, Number.MAX_SAFE_INTEGER);
    const normHostCapped = feedbackUtf8Encoder.encode(normHost).length >=
        MAX_FAILED_OP_MESSAGE_BYTES - 3;
    for (const expected of buildCandidates(normHost)) {
        if (matchesCatchableCandidate(normOutcome, expected, normHostCapped, true)) {
            return true;
        }
    }
    // When Bootstrap.swift prepends `${code}: ` to a raw host message with
    // leading whitespace, sanitizeWireText keeps those extra spaces after `:` in
    // normOutcome while trimming them from normHost.
    if (normPrefixed) {
        const normBody = normOutcome.slice(prefix.length).trim();
        if (normBody === normHost ||
            (normHostCapped && normBody.startsWith(normHost))) {
            return true;
        }
    }
    return false;
}
function buildScriptFailedOp(o) {
    const { resultCode, resultError, outcome, outcomeSpoofed, lastFailed, lastFailedCatchable, totalOps, flushFailedOp, fenceOverrode, fallbackApp, singleAllowedApp, } = o;
    const lastFailedCode = lastFailed
        ? sanitizeTrimmedUtf8(typeof lastFailed.errorCode === 'string' ? lastFailed.errorCode : '', MAX_FAILED_OP_ERROR_CODE_BYTES)
        : '';
    const isLatestOp = !!lastFailed && (lastFailed.seq === 0 || lastFailed.seq >= totalOps);
    if (fenceOverrode) {
        if (lastFailed &&
            lastFailed.seq > 0 &&
            lastFailed.seq >= totalOps &&
            (lastFailedCode === resultCode || lastFailedCode === scriptMediator_1.INTERRUPTED)) {
            return sanitizeFailedOp({
                seq: lastFailed.seq,
                method: lastFailed.method,
                app: lastFailed.app || singleAllowedApp,
                target: lastFailed.target,
                errorCode: resultCode,
                message: resultError,
                line: lastFailed.line ?? 0,
                attemptedRoutes: lastFailed.attemptedRoutes,
            });
        }
        return sanitizeFailedOp({
            seq: 0,
            method: 'script',
            app: fallbackApp,
            target: '',
            errorCode: resultCode,
            message: resultError,
            line: 0,
        });
    }
    if (flushFailedOp) {
        return sanitizeFailedOp({
            ...flushFailedOp,
            errorCode: resultCode,
            message: flushFailedOp.message || resultError,
        });
    }
    if (outcome.ok) {
        // e.g. serialized return value exceeded SCRIPT_LIMITS.maxValueBytes.
        return sanitizeFailedOp({
            seq: 0,
            method: 'script',
            app: fallbackApp,
            target: '',
            errorCode: resultCode,
            message: resultError,
            line: 0,
        });
    }
    const stackLine = parseScriptErrorLine(outcome.stack);
    const isCatchableLastFailed = !!lastFailed &&
        (lastFailedCatchable ??
            (scriptMediator_1.CATCHABLE_CODES.has(lastFailedCode) ||
                EXTRA_CATCHABLE_RPC_CODES.has(lastFailedCode)));
    const exactRpcMatch = !outcomeSpoofed &&
        isLatestOp &&
        !!lastFailed &&
        lastFailedCode !== '' &&
        lastFailedCode === resultCode &&
        (outcome.killed ||
            !isCatchableLastFailed ||
            matchesCatchableRpcMessage(outcome.message, lastFailed, {
                allowUnprefixed: true,
            }));
    const interruptedRpcMatch = !!lastFailed &&
        lastFailed.seq > 0 &&
        lastFailed.seq >= totalOps &&
        lastFailedCode === scriptMediator_1.INTERRUPTED &&
        RUNNER_INTERRUPT_CODES.has(resultCode);
    // A runner-level kill (e.g. SCRIPT_TIMEOUT) can race an in-flight RPC that
    // drains to (or kills with) an uncaught SCRIPT_NO_FRAME refusal; preserve the
    // host-authoritative fence code on failedOp so L1's responseHasNoFrameCode
    // and APP_DENIED 2-strike breaker still observe it.
    const fencedInterruptRpcMatch = !!lastFailed &&
        lastFailed.seq > 0 &&
        lastFailed.seq >= totalOps &&
        lastFailedCatchable === false &&
        lastFailedCode !== '' &&
        exports.SCRIPT_NO_FRAME.has(lastFailedCode) &&
        RUNNER_INTERRUPT_CODES.has(resultCode);
    // ScriptRunner collapses uncaught catchable codes outside its default subset
    // (e.g. INVALID_ARGUMENT, VALUE_NOT_APPLIED, APP_DENIED on Finder openFile,
    // APP_LOOKUP_FAILED) to SCRIPT_ERROR while keeping the `<code>: <message>`
    // text; attribute them to the host-recorded catchable RPC only when the
    // message matches (prefix-aware at the 2 KiB cap) so spoofed or later local
    // facade errors are never misattributed.
    const collapsedCatchableMatch = !outcomeSpoofed &&
        !outcome.killed &&
        resultCode === 'SCRIPT_ERROR' &&
        !!lastFailed &&
        lastFailed.seq > 0 &&
        lastFailed.seq >= totalOps &&
        isCatchableLastFailed &&
        matchesCatchableRpcMessage(outcome.message, lastFailed);
    if (lastFailed &&
        (exactRpcMatch ||
            interruptedRpcMatch ||
            fencedInterruptRpcMatch ||
            collapsedCatchableMatch)) {
        const recordedLine = sanitizeUint32(lastFailed.line);
        return sanitizeFailedOp({
            seq: lastFailed.seq,
            method: lastFailed.method,
            app: lastFailed.app || singleAllowedApp,
            target: lastFailed.method === 'script' ? '' : lastFailed.target,
            errorCode: interruptedRpcMatch
                ? resultCode
                : lastFailedCode || lastFailed.errorCode,
            message: interruptedRpcMatch
                ? outcome.message || resultError
                : lastFailed.message || outcome.message || resultError,
            line: recordedLine > 0 ? recordedLine : stackLine,
            attemptedRoutes: lastFailed.attemptedRoutes,
        });
    }
    return sanitizeFailedOp({
        seq: 0,
        method: 'script',
        app: fallbackApp,
        target: '',
        errorCode: resultCode,
        message: outcome.message || resultError,
        line: stackLine,
    });
}
function validAxBaseSnapshots(raw) {
    const out = [];
    const seen = new Set();
    for (const b of raw.slice(0, exports.MAX_AX_BASE_SNAPSHOTS)) {
        if (!b.bundleId ||
            !b.snapshotId ||
            sanitizeAppId(b.bundleId) !== b.bundleId ||
            sanitizeTrimmedUtf8(b.snapshotId, MAX_AX_SNAPSHOT_ID_BYTES) !==
                b.snapshotId ||
            !Number.isInteger(b.windowId) ||
            b.windowId < 0 ||
            b.windowId > MAX_UINT32) {
            continue;
        }
        const key = `${b.bundleId.toLowerCase()}\0${b.windowId}`;
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        out.push({
            bundleId: b.bundleId,
            windowId: b.windowId,
            snapshotId: b.snapshotId,
        });
    }
    return out;
}
function selectAxBaselineEntry(candidates, appId, requestedWindowId, hintWindowId) {
    const lower = appId.trim().toLowerCase();
    if (!lower) {
        return undefined;
    }
    const forApp = candidates.filter((b) => b.bundleId.toLowerCase() === lower);
    if (forApp.length === 0) {
        return undefined;
    }
    if (requestedWindowId > 0) {
        return forApp.find((b) => b.windowId === requestedWindowId);
    }
    if (hintWindowId > 0) {
        const hinted = forApp.find((b) => b.windowId === hintWindowId);
        if (hinted) {
            return hinted;
        }
    }
    const exactZero = forApp.find((b) => b.windowId === 0);
    if (exactZero) {
        return exactZero;
    }
    // When no explicit windowId or trailing-screenshot hint is available, probe
    // the first (MRU) baseline for this app so default-window pure-AX turns can
    // still fetch aliasRefs; finalization strictly checks delivered.windowId ===
    // entry.windowId before diffing or deleting the baseline.
    return hintWindowId > 0 ? undefined : forApp[0];
}
/** AX element actions: the ones a visual hint may come with. */
function isElementAction(a) {
    return (a.type === computer_payload_pb_1.ComputerActionType.AX_PRESS ||
        a.type === computer_payload_pb_1.ComputerActionType.AX_SELECT ||
        a.type === computer_payload_pb_1.ComputerActionType.AX_SET_VALUE ||
        a.type === computer_payload_pb_1.ComputerActionType.AX_SCROLL ||
        (a.type === computer_payload_pb_1.ComputerActionType.AX_KEY && a.ref !== '') ||
        (a.type === computer_payload_pb_1.ComputerActionType.AX_TYPE && a.ref !== '') ||
        a.type === computer_payload_pb_1.ComputerActionType.CLICK_REF);
}
function clamp01(n) {
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5;
}
/**
 * Where an agent's visual hint puts the indicator (display only): the point
 * at (u, v) of the window frame at action time (clamped to the window), and
 * the element's AX frame size re-centred there and kept inside the window
 * (no bounds when the surface didn't report the element's frame). Undefined
 * without a hint or a window frame.
 */
function hintedPlacement(hint, win, ax) {
    if (!hint || !win || !(win.width > 0) || !(win.height > 0)) {
        return undefined;
    }
    const x = win.x + clamp01(hint.u) * win.width;
    const y = win.y + clamp01(hint.v) * win.height;
    if (!ax) {
        return { point: { x, y } };
    }
    const w = Math.min(Math.max(ax.width, 0), win.width);
    const h = Math.min(Math.max(ax.height, 0), win.height);
    const bx = Math.min(Math.max(x - w / 2, win.x), win.x + win.width - w);
    const by = Math.min(Math.max(y - h / 2, win.y), win.y + win.height - h);
    return { point: { x, y }, bounds: { x: bx, y: by, width: w, height: h } };
}
/** The agent of a request: its cascade, labelled by the LS's actor_label. */
function actorOf(req) {
    const id = req.cascadeId || req.rootConversationId || req.requestId;
    const actor = { id, colorIndex: (0, computerOps_1.agentColorIndex)(id) };
    // Display only: no control or format characters (bidi overrides,
    // zero-width), so a label can't spoof other text in a host's UI.
    const label = (0, computerOps_1.truncateUtf8)((req.payload.actorLabel ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').trim(), computerOps_1.MAX_ACTOR_LABEL_BYTES);
    if (label) {
        actor.label = label;
    }
    return actor;
}
