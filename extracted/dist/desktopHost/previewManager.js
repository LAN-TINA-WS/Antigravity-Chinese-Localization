"use strict";
/**
 * Starts and stops the helper's live preview streams (P3 contract §1) for
 * what the agents work in, while at least one viewer is connected:
 *
 * - window mode: one stream per app an agent worked in (its latest AX /
 *   window op), most recent first;
 * - display mode: at most one, while an agent is in its foreground turn.
 *
 * At most `maxStreams` streams (the `computer.maxPreviewSlots` setting,
 * {@link MAX_PREVIEW_STREAMS} by default, 1..12), each in a fixed video slot,
 * sized by {@link previewBudget} for how many are wanted.
 * Nothing runs without a viewer, while the actuator is paused, or for an
 * agent the user stopped. Every start passes the policy that agent's latest
 * call carried (DesktopHelperDriver.previewTargets); the helper enforces
 * it, the deny list and R3 redaction on every frame.
 *
 * Node-only, no Electron.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreviewManager = exports.PREVIEW_HOLD_FRAMES = exports.CONFIGURE_RETRY_MAX_MS = exports.CONFIGURE_RETRY_BASE_MS = exports.PREVIEW_RETRY_MS = exports.CROWDED_LONG_EDGE_PX = exports.PREVIEW_BUDGET_TIERS = exports.MIN_SUPPORTED_H264_LEVEL = exports.H264_LEVEL_1B = exports.REMOTE_PREVIEW_MAX_BITRATE_BPS = exports.REMOTE_PREVIEW_MAX_FPS = exports.REMOTE_PREVIEW_MAX_LONG_EDGE_PX = exports.PREVIEW_MAX_BITRATE_BPS = exports.PREVIEW_MIN_BITRATE_BPS = exports.PREVIEW_MAX_LONG_EDGE_PX = exports.PREVIEW_MIN_LONG_EDGE_PX = exports.PREVIEW_MAX_FPS = exports.PREVIEW_MIN_FPS = exports.MAX_PREVIEW_STREAMS = exports.MAX_VISITED_WINDOWS_PER_APP = void 0;
exports.h264LevelRank = h264LevelRank;
exports.isValidH264Level = isValidH264Level;
exports.isSupportedH264ReceiveLevel = isSupportedH264ReceiveLevel;
exports.clampPreviewBitrateBps = clampPreviewBitrateBps;
exports.clampPreviewFps = clampPreviewFps;
exports.clampPreviewLongEdgePx = clampPreviewLongEdgePx;
exports.previewBudget = previewBudget;
exports.previewPolicyKey = previewPolicyKey;
exports.isBenignNoWindowPreviewRefusal = isBenignNoWindowPreviewRefusal;
const frames_1 = require("./frames");
const protocol_1 = require("./protocol");
/** Maximum positive agent-visited window IDs kept per (actor, app) stack. */
exports.MAX_VISITED_WINDOWS_PER_APP = 16;
/** Maximum consecutive window-gone pops in a single start/retarget cycle. */
const MAX_FALLBACK_POPS_PER_CYCLE = exports.MAX_VISITED_WINDOWS_PER_APP;
/** Maximum closed window IDs remembered per (actor, app) under the same PID. */
const MAX_CLOSED_WINDOWS_PER_APP = exports.MAX_VISITED_WINDOWS_PER_APP * 2;
function isWindowClosedPreviewReason(reason) {
    return /window(?:_|\s+)(?:closed|gone|not[_\s]?found)/i.test(reason);
}
function isAppTerminatedPreviewReason(reason) {
    return /app(?:_|\s+)quit|process[_\s]?exited|not[_\s]?running|terminated/i.test(reason);
}
function isWindowGonePreviewError(r) {
    if (r.error_code === 'PERMISSION_MISSING' ||
        r.error_code === 'APP_NOT_ALLOWED') {
        return false;
    }
    const msg = r.error ?? '';
    if (isAppTerminatedPreviewReason(msg) ||
        /\bhas no window to preview\b/i.test(msg)) {
        return false;
    }
    return (/window_app_mismatch/i.test(msg) ||
        /\bhas no window\s+\d+\b/i.test(msg) ||
        /\bno window\b/i.test(msg) ||
        /window(?:_|\s+)(?:closed|gone|not[_\s]?found)/i.test(msg));
}
/** The default number of streams (and video slots). */
exports.MAX_PREVIEW_STREAMS = protocol_1.DEFAULT_VIDEO_SLOTS;
/**
 * Frame-rate and long-edge limits mirrored 1:1 with desktop-helper/Preview.swift
 * (`kPreviewFpsRange` and `kPreviewLongEdgeRange`).
 */
exports.PREVIEW_MIN_FPS = 1;
exports.PREVIEW_MAX_FPS = 30;
exports.PREVIEW_MIN_LONG_EDGE_PX = 256;
exports.PREVIEW_MAX_LONG_EDGE_PX = 2560;
/**
 * H.264 target bitrate bounds (bps) mirrored 1:1 with desktop-helper/Preview.swift
 * (`kPreviewMinBitrateBps` and `kPreviewMaxBitrateBps`).
 */
exports.PREVIEW_MIN_BITRATE_BPS = 1000000;
exports.PREVIEW_MAX_BITRATE_BPS = 12000000;
/**
 * Conservative WAN budget enforced whenever any remote viewer session is
 * attached, independent of how high a level the remote viewer's SDP declares.
 */
exports.REMOTE_PREVIEW_MAX_LONG_EDGE_PX = 1280;
exports.REMOTE_PREVIEW_MAX_FPS = 30;
exports.REMOTE_PREVIEW_MAX_BITRATE_BPS = 4000000;
/** Special sentinel for ITU-T H.264 Annex A Level 1b (between 1.0 and 1.1). */
exports.H264_LEVEL_1B = 9;
/**
 * Minimum negotiated ITU-T H.264 Annex A receive level supported by preview
 * streaming (Level 2.0: MaxFS 396 MBs = 352x288@15, MaxBR 2 Mbps >= 1 Mbps
 * encoder floor). Sub-L2.0 levels (1.0/1b/1.1/1.2/1.3) are rejected fail-closed.
 */
exports.MIN_SUPPORTED_H264_LEVEL = 20;
/** Valid ITU-T H.264 Annex A Table A-1 level identifiers (`level_idc`, plus 9 for 1b). */
const VALID_H264_LEVELS = new Set([
    exports.H264_LEVEL_1B,
    10,
    11,
    12,
    13,
    20,
    21,
    22,
    30,
    31,
    32,
    40,
    41,
    42,
    50,
    51,
    52,
    60,
    61,
    62,
]);
/** Monotonic rank for comparing valid H.264 levels (1.0 < 1b < 1.1 < ... < 6.2). */
function h264LevelRank(level) {
    return level === exports.H264_LEVEL_1B ? 10.5 : level;
}
/** True iff `level` is a known ITU-T H.264 Annex A Table A-1 level identifier. */
function isValidH264Level(level) {
    return (typeof level === 'number' &&
        Number.isInteger(level) &&
        VALID_H264_LEVELS.has(level));
}
/** True iff `level` is a valid Annex A level >= Level 2.0 (`level_idc >= 20`). */
function isSupportedH264ReceiveLevel(level) {
    return (isValidH264Level(level) &&
        h264LevelRank(level) >= h264LevelRank(exports.MIN_SUPPORTED_H264_LEVEL));
}
/**
 * Clamps a requested preview bitrate cap (bps) to
 * PREVIEW_MIN_BITRATE_BPS..PREVIEW_MAX_BITRATE_BPS.
 */
function clampPreviewBitrateBps(v, fallback = exports.PREVIEW_MAX_BITRATE_BPS) {
    const fb = Number.isFinite(fallback)
        ? Math.trunc(fallback)
        : exports.PREVIEW_MAX_BITRATE_BPS;
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : fb;
    return Math.max(exports.PREVIEW_MIN_BITRATE_BPS, Math.min(exports.PREVIEW_MAX_BITRATE_BPS, n));
}
/**
 * Helper-facing `max_h264_level` cap: levels below 5.1 can constrain macroblock
 * area/rate below `2560x2560@30` and are forwarded explicitly; levels >= 5.1
 * (or omitted) map to `0` (already satisfied by `PREVIEW_MAX_LONG_EDGE_PX@30`).
 */
function effectiveHelperH264Level(level) {
    if (!isValidH264Level(level)) {
        return 0;
    }
    return h264LevelRank(level) < h264LevelRank(51) ? level : 0;
}
function sanitizeViewerCap(cap) {
    if (!cap) {
        return undefined;
    }
    const maxH264Level = cap.maxH264Level === undefined
        ? undefined
        : isValidH264Level(cap.maxH264Level)
            ? cap.maxH264Level
            : 31;
    return {
        longEdgePx: clampPreviewLongEdgePx(cap.longEdgePx),
        fps: clampPreviewFps(cap.fps),
        maxBitrateBps: clampPreviewBitrateBps(cap.maxBitrateBps),
        ...(maxH264Level !== undefined ? { maxH264Level } : {}),
    };
}
/** Clamps a requested preview frame rate to PREVIEW_MIN_FPS..PREVIEW_MAX_FPS. */
function clampPreviewFps(v, fallback = exports.PREVIEW_MAX_FPS) {
    const fb = Number.isFinite(fallback) ? Math.trunc(fallback) : exports.PREVIEW_MAX_FPS;
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : fb;
    return Math.max(exports.PREVIEW_MIN_FPS, Math.min(exports.PREVIEW_MAX_FPS, n));
}
/**
 * Clamps a requested preview long edge (px) to
 * PREVIEW_MIN_LONG_EDGE_PX..PREVIEW_MAX_LONG_EDGE_PX.
 */
function clampPreviewLongEdgePx(v, fallback = exports.PREVIEW_MAX_LONG_EDGE_PX) {
    const fb = Number.isFinite(fallback)
        ? Math.trunc(fallback)
        : exports.PREVIEW_MAX_LONG_EDGE_PX;
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : fb;
    return Math.max(exports.PREVIEW_MIN_LONG_EDGE_PX, Math.min(exports.PREVIEW_MAX_LONG_EDGE_PX, n));
}
/**
 * The capture and H.264 budget per stream by how many streams are wanted (K):
 * K <= 1: 2560 px at 30 fps (native Retina/QHD sharpness for single focus);
 * K == 2: 1920 px at 30 fps; K 3..4: 1280 px at 30 fps; K 5..8: 960 px at
 * 24 fps; K >= 9: 640 px at 15 fps. The helper never upscales windows smaller
 * than the tier cap.
 */
exports.PREVIEW_BUDGET_TIERS = Object.freeze([
    { maxStreams: 1, longEdgePx: 2560, fps: 30 },
    { maxStreams: 2, longEdgePx: 1920, fps: 30 },
    { maxStreams: 4, longEdgePx: 1280, fps: 30 },
    { maxStreams: 8, longEdgePx: 960, fps: 24 },
    { maxStreams: Infinity, longEdgePx: 640, fps: 15 },
]);
/** The long edge of the 5..8-stream tier (the old "crowded" cap). */
exports.CROWDED_LONG_EDGE_PX = 960;
/** The budget tier for `wanted` streams. */
function previewBudget(wanted) {
    const k = Number.isFinite(wanted) ? Math.max(1, Math.ceil(wanted)) : Infinity;
    const t = exports.PREVIEW_BUDGET_TIERS.find((x) => k <= x.maxStreams) ??
        exports.PREVIEW_BUDGET_TIERS[exports.PREVIEW_BUDGET_TIERS.length - 1];
    return { longEdgePx: t.longEdgePx, fps: t.fps };
}
const START_TIMEOUT_MS = 10000;
const STOP_TIMEOUT_MS = 5000;
/** After a failed start or an ended stream, wait before trying that again. */
exports.PREVIEW_RETRY_MS = 5000;
/** Bounded exponential backoff for transient `preview_configure` failures. */
exports.CONFIGURE_RETRY_BASE_MS = 250;
exports.CONFIGURE_RETRY_MAX_MS = exports.PREVIEW_RETRY_MS;
/**
 * The helper's PreviewGate keeps the first frames of every live period black
 * (kPreviewQueueDepth, Preview.swift): that many redacted frames after a start
 * or a minimized spell read as 'starting', not as a policy verdict.
 */
exports.PREVIEW_HOLD_FRAMES = 3;
/** Sorted, de-duplicated strings of an array (non-strings dropped). */
function sortedStrings(v) {
    if (!Array.isArray(v)) {
        return [];
    }
    return [
        ...new Set(v.filter((x) => typeof x === 'string')),
    ].sort();
}
/**
 * What a stream's policy means, as a stable string: the allowed apps and the
 * page policy's enforce flag and blocked domains, order-free. Volatile per-call
 * fields (the page policy's epoch rises on every call) are left out, so an
 * agent's next call with the same policy keeps its stream; only a real change
 * restarts it. A missing allow list stays distinct from an empty one.
 * Every policy field the helper enforces on frames belongs in this key: a
 * field left out here never restarts a stream when it changes.
 */
function previewPolicyKey(args) {
    const key = {
        allowed: Array.isArray(args['allowed_bundle_ids'])
            ? sortedStrings(args['allowed_bundle_ids'])
            : null,
    };
    const u = args['url_policy'];
    if (u && typeof u === 'object') {
        const up = u;
        key['url'] = {
            enforce: up['enforce'] === true,
            blocked: sortedStrings(up['policy_blocked_domains']),
        };
    }
    return JSON.stringify(key);
}
function positiveWindowId(v) {
    return typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : 0;
}
class PreviewManager {
    constructor(helper, sink, opts = {}) {
        this.helper = helper;
        this.sink = sink;
        /** Local viewers (the Hub's own pane): every agent, display mode too. */
        this.viewers = 0;
        /** Roots with a remote viewer: their agents' windows only (P3-2 R3). */
        this.remoteRoots = new Set();
        this.targets = [];
        this.agents = new Map();
        /** The actuator is paused (a takeover, or Stop until the lease ends). */
        this.paused = false;
        /** The user pressed Stop (viewer Stop all): nothing streams. */
        this.userStopped = false;
        this.stopped = false;
        /** The helper rejected preview_user_control (an older helper). */
        this.noUserControlOp = false;
        /** The helper lacks preview_configure (an older helper). */
        this.noConfigureOp = false;
        /** By stream key. */
        this.streams = new Map();
        /** The policy each stream was started with, by stream key. */
        this.policies = new Map();
        /**
         * Stream id -> redacted frames still read as the helper's initial hold
         * (set on start and after a minimized spell, cleared by a live frame).
         */
        this.holdLeft = new Map();
        /**
         * Stream id -> actual captured window id reported by the helper (e.g. a
         * parent window kept when a transient child popup is requested).
         */
        this.streamWindowIds = new Map();
        /** History `pidGen` owned by each live window stream (guards PID-less ends). */
        this.streamPidGens = new Map();
        /** Target/resolved `windowId` awaiting its first post-retarget frame. */
        this.pendingRetargetWindowIds = new Map();
        /**
         * Per-(actor, normalized app) bounded stack of agent-visited positive
         * window IDs + retirement state so closing a window pops to a prior
         * agent-visited window or retires cleanly instead of stripping window_id.
         */
        this.windowHistories = new Map();
        this.nextHistoryPidGen = 0;
        /** Stream id -> last budget acknowledged (`ok: true`) by `preview_start`/`preview_configure`. */
        this.ackedBudgets = new Map();
        /** Stream id -> tightest target budget currently fenced awaiting configure ack. */
        this.fencedBudgets = new Map();
        /** Streams awaiting their first key AU after an acknowledged step-down `preview_configure`. */
        this.awaitingStepDownKey = new Set();
        /** Stream id -> bounded backoff state after a transient `preview_configure` failure. */
        this.configureRetries = new Map();
        /** Monotonic configure-generation counter shared with step-down demand fences. */
        this.nextConfigGen = 0;
        /** Latest step-down generation required for running streams. */
        this.requiredConfigGen = 0;
        /** Stream key -> host time before which it is not started again. */
        this.retryAfter = new Map();
        /** The last refusal logged per stream key (logged again only if it changes). */
        this.lastRefusal = new Map();
        /** Streams already dropped from `streams` whose helper stop is queued. */
        this.pendingStops = [];
        /** Monotonic helper-exit counter so pre-exit `startStream` results never apply to a respawned helper. */
        this.helperExitGen = 0;
        /** Number of in-flight `preview_start` RPCs (bounds `pendingStateEvents`). */
        this.startsInFlight = 0;
        /**
         * `preview_state` events emitted immediately after a `preview_start` reply
         * (e.g. in the same stdout read chunk before `startStream`'s `await`
         * continuation registers the stream in `this.streams`), drained on register.
         */
        this.pendingStateEvents = new Map();
        this.running = Promise.resolve();
        this.dirty = false;
        this.maxFps = clampPreviewFps(opts.maxFps, exports.PREVIEW_MAX_FPS);
        this.maxLongEdgePx = clampPreviewLongEdgePx(opts.maxLongEdgePx, exports.PREVIEW_MAX_LONG_EDGE_PX);
        this.maxBitrateBps = clampPreviewBitrateBps(opts.maxBitrateBps, exports.PREVIEW_MAX_BITRATE_BPS);
        this.maxStreams = (0, protocol_1.clampVideoSlots)(opts.maxStreams ?? exports.MAX_PREVIEW_STREAMS);
        this.log = opts.log ?? (() => { });
        this.now = opts.now ?? (() => Date.now());
        helper.onFrame?.((r) => this.onFrame(r));
        helper.onEvent?.('preview_state', (m) => this.onState(m));
        helper.onEvent?.('stream_health', (m) => this.onStreamHealth(m));
        helper.onEvent?.('stream_health_reset', (m) => this.onStreamHealthReset(m));
        helper.onExit?.(() => {
            // The next helper may be another build: probe it again.
            this.configureProbe = undefined;
            this.noConfigureOp = false;
            this.configureRetries.clear();
            this.clearConfigureRetryTimer();
            // The helper's streams died with it; drop any queued stops or buffered
            // pre-register state events from the dead process so reused `p1..` IDs on
            // a respawned helper never receive a stale `preview_stop` or event.
            this.helperExitGen += 1;
            this.pendingStops = [];
            this.pendingStateEvents.clear();
            if (this.streams.size) {
                this.streams.clear();
                this.policies.clear();
                this.ackedBudgets.clear();
                this.fencedBudgets.clear();
                this.awaitingStepDownKey.clear();
                this.emitStreams();
            }
            this.schedule();
        });
    }
    /** The number of connected local viewers. */
    setViewers(n) {
        this.setDemand(n, [...this.remoteRoots], this.viewerCap);
    }
    /**
     * Who is watching: local viewers see every agent (and the display during a
     * foreground turn); remote viewers only their roots' agents' windows.
     * Optional `viewerCap` applies the minimum negotiated H.264 receive level
     * and transport cap across active viewers; any attached remote viewer also
     * caps effective streaming to `<= 1280@30 / 4 Mbps`. Nobody watching stops
     * every stream.
     */
    setDemand(localViewers, remoteRoots, viewerCap, configGen) {
        this.viewers = Math.max(0, localViewers);
        this.remoteRoots = new Set(remoteRoots.filter((r) => !!r));
        this.viewerCap =
            this.viewers > 0 || this.remoteRoots.size > 0
                ? sanitizeViewerCap(viewerCap)
                : undefined;
        this.prune();
        this.syncStepDownFence(configGen);
        this.schedule();
    }
    /**
     * What the agents work in (most recent first) and who they are. `paused`
     * (a takeover) keeps the streams with the user in control; `userStopped`
     * (the user's Stop) ends them.
     */
    update(targets, agents, paused, userStopped = false) {
        this.targets = [...targets];
        this.agents = new Map(agents.map((a) => [a.actorId, a]));
        this.paused = paused;
        this.userStopped = userStopped;
        this.syncWindowHistories();
        this.prune();
        this.syncStepDownFence();
        this.applyUserControl();
        this.schedule();
    }
    /** Asks every live stream for an IDR (a viewer or slot just started). */
    requestKeyframes() {
        for (const s of this.streams.values()) {
            if (s.streamId) {
                void this.helper.call('preview_keyframe', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
            }
        }
    }
    /** Asks one running stream for an IDR (a viewer's tile remounted). */
    requestKeyframe(streamId) {
        if (this.byStreamId(streamId)) {
            void this.helper.call('preview_keyframe', { stream_id: streamId }, STOP_TIMEOUT_MS);
        }
    }
    current() {
        return [...this.streams.values()].sort((a, b) => a.slot - b.slot);
    }
    /** Stops every stream; the manager is unusable afterwards. */
    async stop() {
        this.stopped = true;
        if (this.retryTimer) {
            clearTimeout(this.retryTimer);
            this.retryTimer = undefined;
        }
        this.configureRetries.clear();
        this.clearConfigureRetryTimer();
        this.pendingStateEvents.clear();
        this.prune();
        await this.running;
        const stopExitGen = this.helperExitGen;
        const stops = this.pendingStops;
        this.pendingStops = [];
        for (const id of stops) {
            if (this.helperExitGen !== stopExitGen) {
                break;
            }
            await this.helper.call('preview_stop', { stream_id: id }, STOP_TIMEOUT_MS);
        }
        if (this.helperExitGen === stopExitGen) {
            await this.stopAll();
        }
    }
    /** What should run now. */
    desired() {
        if (this.stopped ||
            this.userStopped ||
            (this.viewers === 0 && this.remoteRoots.size === 0) ||
            (this.viewerCap?.maxH264Level !== undefined &&
                !isSupportedH264ReceiveLevel(this.viewerCap.maxH264Level))) {
            return [];
        }
        // Agents whose every allowed app for a display target already has an active
        // window stream stay pinned to their window stream(s) during foreground ops
        // (a display stream redacts every non-allowed app anyway, so opening it
        // would only jump between 1 window tile and [display, window]). When any
        // allowed app has no window target (or the allow list is empty/absent),
        // genuine display streaming opens normally.
        const windowAppsByActor = new Map();
        for (const t of this.targets) {
            if (t.mode !== 'window' || !t.actorId || !t.appId) {
                continue;
            }
            const agent = this.agents.get(t.actorId);
            if (!agent || (agent.stopped && !agent.userControl)) {
                continue;
            }
            if (this.windowHistories.get(PreviewManager.historyKey(t.actorId, t.appId))
                ?.retired) {
                continue;
            }
            let apps = windowAppsByActor.get(t.actorId);
            if (!apps) {
                apps = new Set();
                windowAppsByActor.set(t.actorId, apps);
            }
            apps.add(t.appId.toLowerCase());
        }
        const out = [];
        const seen = new Set();
        for (const t of this.targets) {
            const agent = t.actorId ? this.agents.get(t.actorId) : undefined;
            // Only named agents of the current lease that the user did not stop
            // (P3-SEC-PV-3: never a stream without an actor); one the user took
            // over keeps its stream.
            if (!agent || (agent.stopped && !agent.userControl)) {
                continue;
            }
            if (t.mode === 'display') {
                const actorWindows = windowAppsByActor.get(t.actorId);
                const allowed = Array.isArray(t.policyArgs['allowed_bundle_ids'])
                    ? t.policyArgs['allowed_bundle_ids'].filter((x) => typeof x === 'string' && x.length > 0)
                    : [];
                const pinnedToWindow = !!actorWindows &&
                    allowed.length > 0 &&
                    allowed.every((b) => actorWindows.has(b.toLowerCase()));
                if (agent.mode !== 'foreground' || pinnedToWindow) {
                    continue;
                }
            }
            // Without a local viewer, only remote roots' windows (never display).
            if (this.viewers === 0 &&
                (t.mode !== 'window' || !this.remoteRoots.has(agent.root ?? ''))) {
                continue;
            }
            let desiredTarget = t;
            if (t.mode === 'window') {
                const h = this.windowHistories.get(PreviewManager.historyKey(t.actorId, t.appId));
                if (h?.retired) {
                    continue;
                }
                const topWid = h?.stack[h.stack.length - 1] ?? 0;
                if (topWid > 0 && topWid !== positiveWindowId(t.windowId)) {
                    desiredTarget = { ...t, windowId: topWid, windowIdInherited: false };
                }
                else if (h && topWid === 0 && positiveWindowId(t.windowId) > 0) {
                    desiredTarget = { ...t };
                    delete desiredTarget.windowId;
                    delete desiredTarget.windowIdInherited;
                }
            }
            const key = t.mode === 'display' ? 'display' : `window:${t.appId}`;
            if (seen.has(key)) {
                continue; // the most recent agent in that app wins
            }
            seen.add(key);
            out.push({
                key,
                target: desiredTarget,
                policyJson: previewPolicyKey(desiredTarget.policyArgs),
            });
            if (out.length >= this.maxStreams) {
                break;
            }
        }
        return out;
    }
    static historyKey(actorId, appId) {
        return `${actorId}\n${appId.toLowerCase()}`;
    }
    static pushStackWindow(h, wid) {
        if (wid <= 0 || !Number.isInteger(wid)) {
            return;
        }
        const idx = h.stack.indexOf(wid);
        if (idx !== -1) {
            h.stack.splice(idx, 1);
        }
        h.stack.push(wid);
        PreviewManager.trimStack(h);
        h.retired = false;
        h.closedWindowIds.delete(wid);
    }
    static trimStack(h) {
        while (h.stack.length > exports.MAX_VISITED_WINDOWS_PER_APP) {
            const evicted = h.stack.shift();
            if (evicted !== undefined) {
                h.parentByAuxWindow.delete(evicted);
            }
        }
    }
    static recordAuxParent(h, auxWid, parentWid) {
        if (auxWid <= 0 ||
            parentWid <= 0 ||
            auxWid === parentWid ||
            !Number.isInteger(auxWid) ||
            !Number.isInteger(parentWid)) {
            return;
        }
        h.parentByAuxWindow.delete(auxWid);
        h.parentByAuxWindow.set(auxWid, parentWid);
        while (h.parentByAuxWindow.size > MAX_CLOSED_WINDOWS_PER_APP) {
            const oldest = h.parentByAuxWindow.keys().next().value;
            if (oldest === undefined) {
                break;
            }
            h.parentByAuxWindow.delete(oldest);
        }
    }
    static dropWindowAndAuxAliases(h, closedWid) {
        if (closedWid <= 0) {
            return;
        }
        const drop = new Set([closedWid]);
        h.parentByAuxWindow.delete(closedWid);
        for (const [auxWid, parentWid] of [...h.parentByAuxWindow]) {
            if (parentWid === closedWid) {
                h.parentByAuxWindow.delete(auxWid);
                drop.add(auxWid);
            }
        }
        h.stack = h.stack.filter((w) => !drop.has(w));
        for (const w of drop) {
            PreviewManager.recordClosedWindow(h, w);
        }
    }
    static recordClosedWindow(h, wid) {
        if (wid <= 0 || !Number.isInteger(wid)) {
            return;
        }
        h.closedWindowIds.delete(wid);
        h.closedWindowIds.add(wid);
        while (h.closedWindowIds.size > MAX_CLOSED_WINDOWS_PER_APP) {
            const oldest = h.closedWindowIds.values().next().value;
            if (oldest === undefined) {
                break;
            }
            h.closedWindowIds.delete(oldest);
        }
    }
    static isSupersededStreamPid(h, streamPid) {
        return (streamPid > 0 &&
            h !== undefined &&
            h.pid > 0 &&
            !h.pidExited &&
            h.pid !== streamPid);
    }
    static isSupersededStream(h, streamPid, streamPidGen) {
        if (!h) {
            return false;
        }
        if (streamPidGen !== undefined && h.pidGen !== streamPidGen) {
            return true;
        }
        return PreviewManager.isSupersededStreamPid(h, streamPid);
    }
    streamMatchesHistoryPidGen(s) {
        const streamPidGen = this.streamPidGens.get(s.streamId);
        if (streamPidGen === undefined) {
            return true;
        }
        const h = this.windowHistories.get(PreviewManager.historyKey(s.actorId, s.appId));
        return !h || h.pidGen === streamPidGen;
    }
    activeHistoryPid(actorId, appId) {
        const h = this.windowHistories.get(PreviewManager.historyKey(actorId, appId));
        return h && !h.pidExited && h.pid > 0 ? h.pid : 0;
    }
    syncWindowHistories() {
        const activeWindowKeys = new Set();
        const seenTargets = new Set();
        for (const t of this.targets) {
            if (t.mode !== 'window' || !t.actorId || !t.appId) {
                continue;
            }
            const agent = this.agents.get(t.actorId);
            if (!agent || (agent.stopped && !agent.userControl)) {
                continue;
            }
            const hKey = PreviewManager.historyKey(t.actorId, t.appId);
            if (seenTargets.has(hKey)) {
                continue;
            }
            seenTargets.add(hKey);
            activeWindowKeys.add(hKey);
            const tWid = positiveWindowId(t.windowId);
            const tPid = positiveWindowId(t.pid);
            const isInheritedWid = t.windowIdInherited === true;
            let h = this.windowHistories.get(hKey);
            if (!h) {
                h = {
                    stack: tWid > 0 ? [tWid] : [],
                    pid: tPid,
                    pidExited: false,
                    pidGen: ++this.nextHistoryPidGen,
                    retired: false,
                    lastTargetWindowId: tWid,
                    lastTargetAtMs: t.atMs,
                    closedWindowIds: new Set(),
                    parentByAuxWindow: new Map(),
                };
                this.windowHistories.set(hKey, h);
                continue;
            }
            if (tPid > 0 && h.pid > 0 && tPid !== h.pid) {
                if (h.pidExited && !h.retired && h.stack.length > 0) {
                    // Relaunch was already observed via PID-less ops (e.g. `ax_snapshot`)
                    // that pushed live windows after `app_quit`: adopt the new PID and
                    // clear old-PID closed IDs without wiping the post-exit stack.
                    const widChanged = tWid !== h.lastTargetWindowId;
                    h.pid = tPid;
                    h.pidExited = false;
                    h.closedWindowIds.clear();
                    h.parentByAuxWindow.clear();
                    if (tWid > 0 && !isInheritedWid) {
                        PreviewManager.pushStackWindow(h, tWid);
                    }
                    if (widChanged) {
                        this.retryAfter.delete(`window:${t.appId}`);
                    }
                }
                else {
                    // Process PID changed (app restarted / PID recycled): clear stale stack.
                    h.stack = [];
                    h.pid = tPid;
                    h.pidExited = false;
                    h.pidGen = ++this.nextHistoryPidGen;
                    h.retired = false;
                    h.closedWindowIds.clear();
                    h.parentByAuxWindow.clear();
                    if (tWid > 0 && !isInheritedWid) {
                        PreviewManager.pushStackWindow(h, tWid);
                    }
                    this.retryAfter.delete(`window:${t.appId}`);
                }
            }
            else {
                if (tPid > 0 && h.pid === 0) {
                    h.pid = tPid;
                    h.pidExited = false;
                }
                const widChanged = tWid !== h.lastTargetWindowId;
                const atChanged = t.atMs !== h.lastTargetAtMs;
                const blockedInherited = isInheritedWid && h.closedWindowIds.has(tWid);
                if (tWid > 0 && (widChanged || atChanged) && !blockedInherited) {
                    // Suppress inherited driver fallbacks for closed/popped windows while
                    // allowing an explicitly targeted/reported window (e.g. recovered
                    // off-Space/hidden window or reused Win32 HWND) to stream again.
                    const wasRetired = h.retired;
                    PreviewManager.pushStackWindow(h, tWid);
                    if (wasRetired || widChanged) {
                        this.retryAfter.delete(`window:${t.appId}`);
                    }
                }
            }
            h.lastTargetWindowId = tWid;
            h.lastTargetAtMs = t.atMs;
        }
        for (const hKey of [...this.windowHistories.keys()]) {
            if (!activeWindowKeys.has(hKey)) {
                this.windowHistories.delete(hKey);
            }
        }
    }
    /**
     * Records a helper-resolved window (e.g. cold `window_id=0` start resolving to
     * a concrete window, or auxiliary panel keeping its parent) and PID.
     */
    recordResolvedWindow(actorId, appId, actualWid, pid, requestedWid, expectedPidGen, allowAdoptNewPid = false) {
        const h = this.windowHistories.get(PreviewManager.historyKey(actorId, appId));
        if (!h) {
            return;
        }
        if (expectedPidGen !== undefined && h.pidGen !== expectedPidGen) {
            return;
        }
        if (pid > 0) {
            if (h.pid === 0) {
                h.pid = pid;
                h.pidExited = false;
            }
            else if (h.pidExited) {
                if (pid !== h.pid) {
                    // Non-stale post-exit start resolved the relaunched instance's PID:
                    // adopt it and clear old-PID closed/aux IDs while preserving `h.stack`.
                    h.pid = pid;
                    h.closedWindowIds.clear();
                    h.parentByAuxWindow.clear();
                }
                h.pidExited = false;
            }
            else if (pid !== h.pid) {
                if (!allowAdoptNewPid || requestedWid <= 0) {
                    // Superseded by a newer PID before this reply arrived.
                    return;
                }
                // PID-less window-scoped start (e.g. `window_screenshot` on a restarted
                // process after `window_closed` retirement) resolved a new live PID:
                // adopt it and purge stale old-PID state while keeping `requestedWid`+.
                h.pid = pid;
                h.pidExited = false;
                h.pidGen = ++this.nextHistoryPidGen;
                h.closedWindowIds.clear();
                h.parentByAuxWindow.clear();
                const reqIdx = h.stack.indexOf(requestedWid);
                h.stack = reqIdx >= 0 ? h.stack.slice(reqIdx) : [];
            }
        }
        if (actualWid <= 0 || h.retired) {
            return;
        }
        if (requestedWid <= 0) {
            if (h.stack.length === 0) {
                PreviewManager.pushStackWindow(h, actualWid);
            }
        }
        else if (actualWid !== requestedWid) {
            PreviewManager.recordAuxParent(h, requestedWid, actualWid);
            if (!h.stack.includes(actualWid) &&
                h.stack[h.stack.length - 1] === requestedWid) {
                // Keep the requested auxiliary window on top so repeated ops don't
                // re-retarget, while anchoring its parent below it and aliasing them so
                // closing the parent also drops the auxiliary entry.
                h.stack.splice(h.stack.length - 1, 0, actualWid);
                PreviewManager.trimStack(h);
            }
        }
        else {
            h.parentByAuxWindow.delete(requestedWid);
        }
    }
    popVisitedWindow(actorId, appId, closedWid) {
        const h = this.windowHistories.get(PreviewManager.historyKey(actorId, appId));
        if (!h) {
            return { nextWid: 0, newlyRetired: false };
        }
        const wasRetired = h.retired;
        if (closedWid > 0) {
            PreviewManager.dropWindowAndAuxAliases(h, closedWid);
        }
        else if (h.stack.length > 0) {
            const popped = h.stack.pop() ?? 0;
            if (popped > 0) {
                PreviewManager.dropWindowAndAuxAliases(h, popped);
            }
        }
        const nextWid = h.stack[h.stack.length - 1] ?? 0;
        h.retired = nextWid === 0;
        if (h.retired) {
            h.parentByAuxWindow.clear();
        }
        return { nextWid, newlyRetired: !wasRetired && h.retired };
    }
    markWindowHistoryRetired(actorId, appId, closedWid) {
        const h = this.windowHistories.get(PreviewManager.historyKey(actorId, appId));
        if (!h) {
            return false;
        }
        const wasRetired = h.retired;
        if (closedWid > 0) {
            PreviewManager.dropWindowAndAuxAliases(h, closedWid);
        }
        // Clear remaining stack entries to retire cleanly without adding untried
        // windows to `closedWindowIds`.
        h.stack = [];
        h.parentByAuxWindow.clear();
        h.retired = true;
        return !wasRetired;
    }
    clearWindowHistoryOnAppExit(actorId, appId, closedWid, streamPid, streamPidGen) {
        const h = this.windowHistories.get(PreviewManager.historyKey(actorId, appId));
        if (!h) {
            return { retired: false, superseded: false };
        }
        if (PreviewManager.isSupersededStream(h, streamPid, streamPidGen)) {
            return { retired: false, superseded: true };
        }
        const hadVisited = h.stack.length > 0 || closedWid > 0;
        for (const w of h.stack) {
            PreviewManager.recordClosedWindow(h, w);
        }
        h.stack = [];
        h.parentByAuxWindow.clear();
        if (h.pid === 0 && streamPid > 0) {
            h.pid = streamPid;
        }
        if (h.pid > 0) {
            // Keep `h.pid` marked exited so stale targets from the terminated PID
            // stay retired, while a relaunch (via new PID or PID-less snapshot)
            // adopts the new PID cleanly without losing post-exit windows.
            h.pidExited = true;
        }
        h.pidGen = ++this.nextHistoryPidGen;
        if (closedWid > 0) {
            PreviewManager.recordClosedWindow(h, closedWid);
        }
        h.retired = hadVisited;
        return { retired: hadVisited, superseded: false };
    }
    /**
     * Drops streams that are no longer wanted (or wanted with another policy)
     * at once, so none of their frames is forwarded from now on; only the
     * helper's preview_stop waits for the serialized reconcile.
     */
    prune() {
        const wanted = new Map(this.desired().map((d) => [d.key, d]));
        let changed = false;
        for (const [key, s] of [...this.streams]) {
            if (this.outdated(s, wanted.get(key))) {
                this.streams.delete(key);
                this.policies.delete(key);
                this.streamWindowIds.delete(s.streamId);
                this.streamPidGens.delete(s.streamId);
                this.pendingRetargetWindowIds.delete(s.streamId);
                this.pendingStops.push(s.streamId);
                changed = true;
            }
        }
        if (changed) {
            this.emitStreams();
        }
    }
    /**
     * Whether a running stream no longer matches what is wanted for its key:
     * not wanted, another policy, or another agent (the most recent agent in
     * an app wins, and a stream is bound to its agent's fence, user control
     * and root).
     */
    outdated(s, d) {
        if (!d ||
            d.policyJson !== this.policies.get(s.key) ||
            d.target.actorId !== s.actorId ||
            this.rootOf(d.target.actorId) !== s.root) {
            return true;
        }
        if (s.mode === 'window' && (s.pid ?? 0) > 0) {
            const wantedPid = positiveWindowId(d.target.pid) ||
                this.activeHistoryPid(d.target.actorId, d.target.appId);
            if (wantedPid > 0 && wantedPid !== s.pid) {
                return true;
            }
        }
        return false;
    }
    /** The root conversation of an agent ('' if unknown). */
    rootOf(actorId) {
        return this.agents.get(actorId)?.root ?? '';
    }
    schedule() {
        // After stop(), late callbacks (helper exit, retry timer) do nothing.
        if (this.dirty || this.stopped) {
            return;
        }
        this.dirty = true;
        this.running = this.running.then(async () => {
            this.dirty = false;
            try {
                await this.reconcile();
            }
            catch (err) {
                this.log(`[DesktopHost] preview reconcile failed: ${String(err)}`);
            }
        });
    }
    async reconcile() {
        const stopExitGen = this.helperExitGen;
        const stops = this.pendingStops;
        this.pendingStops = [];
        for (const id of stops) {
            if (this.helperExitGen !== stopExitGen) {
                break;
            }
            await this.helper.call('preview_stop', { stream_id: id }, STOP_TIMEOUT_MS);
        }
        const want = this.desired();
        // Stop what is no longer wanted, or was started with another policy or
        // for another agent.
        const pruneExitGen = this.helperExitGen;
        for (const [key, s] of [...this.streams]) {
            if (this.helperExitGen !== pruneExitGen) {
                break;
            }
            if (this.streams.get(key) !== s) {
                continue;
            }
            const cur = this.desired().find((x) => x.key === key);
            if (this.outdated(s, cur)) {
                await this.stopStream(s);
            }
        }
        // The agent moved to another window of the same app: retarget in place
        // (same stream id and slot), never stop + start. Re-read `desired()` on
        // each iteration so an update during a prior await never passes a stale
        // `windowId` into `retargetStream` under a newer PID generation.
        for (const d of want) {
            if (this.stopped || this.helperExitGen !== pruneExitGen) {
                break;
            }
            const s = this.streams.get(d.key);
            if (!s || s.mode !== 'window') {
                continue;
            }
            const cur = this.desired().find((x) => x.key === d.key);
            if (!cur || this.outdated(s, cur)) {
                continue;
            }
            const wid = positiveWindowId(cur.target.windowId);
            if (wid) {
                const pidGenMatches = this.streamMatchesHistoryPidGen(s);
                if (wid !== s.targetWindowId || !pidGenMatches) {
                    if (pidGenMatches && this.streamWindowIds.get(s.streamId) === wid) {
                        // Already streaming this window (e.g. returning from a transient
                        // child popup that stayed on its parent window, or first op matching
                        // the helper's default preview_start window): skip no-op retarget.
                        s.targetWindowId = wid;
                    }
                    else {
                        await this.retargetStream(s, wid);
                    }
                }
            }
        }
        // A tier step down (more streams) applies before the new starts, so the
        // encoders never run over budget meanwhile; a step up after them (rt
        // #2070 P3-8).
        const tierNow = this.budgetFor(this.streams.size);
        const tierNext = this.budgetFor(want.length);
        const stepsDown = PreviewManager.budgetStepsDown(tierNow, tierNext) ||
            [...this.streams.values()].some((s) => {
                const ref = this.ackedBudgets.get(s.streamId) ??
                    (s.budget
                        ? {
                            fps: s.budget.fps,
                            longEdgePx: s.budget.longEdgePx,
                            maxBitrateBps: s.budget.maxBitrateBps ?? exports.PREVIEW_MAX_BITRATE_BPS,
                            maxH264Level: s.budget.maxH264Level ?? 0,
                        }
                        : undefined);
                return (ref !== undefined && PreviewManager.budgetStepsDown(ref, tierNext));
            });
        const now = this.now();
        if (stepsDown) {
            const hasReadyStart = this.freeSlot() >= 0 &&
                want.some((d) => !this.streams.has(d.key) && (this.retryAfter.get(d.key) ?? 0) <= now);
            this.syncStepDownFence();
            await this.rebudget(want.length, !hasReadyStart);
        }
        let nextRetry = Infinity;
        for (const d of want) {
            if (this.streams.has(d.key)) {
                continue;
            }
            const until = this.retryAfter.get(d.key) ?? 0;
            if (until > now) {
                nextRetry = Math.min(nextRetry, until);
                continue;
            }
            const slot = this.freeSlot();
            if (slot < 0) {
                break;
            }
            await this.startStream(d, slot, this.budgetFor(want.length));
        }
        // The tier follows how many are wanted (1 <-> 2, 2 <-> 3, 4 <-> 5, 8 <-> 9).
        await this.rebudget(want.length);
        if (nextRetry < Infinity && !this.retryTimer && !this.stopped) {
            this.retryTimer = setTimeout(() => {
                this.retryTimer = undefined;
                this.schedule();
            }, Math.max(0, nextRetry - now));
        }
    }
    /**
     * The budget for `wanted` streams, capped by host options, active remote
     * viewer budget (`<= 1280@30 / 4 Mbps`), and minimum negotiated viewer level.
     */
    budgetFor(wanted) {
        const b = previewBudget(wanted);
        let fps = Math.min(b.fps, this.maxFps);
        let longEdgePx = Math.min(b.longEdgePx, this.maxLongEdgePx);
        let maxBitrateBps = this.maxBitrateBps;
        let maxH264Level = 0;
        if (this.remoteRoots.size > 0) {
            fps = Math.min(fps, exports.REMOTE_PREVIEW_MAX_FPS);
            longEdgePx = Math.min(longEdgePx, exports.REMOTE_PREVIEW_MAX_LONG_EDGE_PX);
            maxBitrateBps = Math.min(maxBitrateBps, exports.REMOTE_PREVIEW_MAX_BITRATE_BPS);
        }
        if (this.viewerCap) {
            fps = Math.min(fps, this.viewerCap.fps);
            longEdgePx = Math.min(longEdgePx, this.viewerCap.longEdgePx);
            maxBitrateBps = Math.min(maxBitrateBps, this.viewerCap.maxBitrateBps);
            maxH264Level = effectiveHelperH264Level(this.viewerCap.maxH264Level);
        }
        return {
            fps: clampPreviewFps(fps),
            longEdgePx: clampPreviewLongEdgePx(longEdgePx),
            maxBitrateBps: clampPreviewBitrateBps(maxBitrateBps),
            maxH264Level,
        };
    }
    static levelTightens(prevLevel, nextLevel) {
        if (nextLevel <= 0) {
            return false;
        }
        const prev = prevLevel ?? 0;
        return prev <= 0 || h264LevelRank(nextLevel) < h264LevelRank(prev);
    }
    static budgetStepsDown(prev, next) {
        return (next.longEdgePx < prev.longEdgePx ||
            next.fps < prev.fps ||
            next.maxBitrateBps < prev.maxBitrateBps ||
            PreviewManager.levelTightens(prev.maxH264Level, next.maxH264Level));
    }
    /**
     * Synchronously fences running streams whose last helper-acknowledged budget
     * exceeds the newly required budget (`s.configGen > s.ackedConfigGen`) so no
     * pre-ack AU is forwarded before `preview_configure` resolves `ok: true`.
     */
    syncStepDownFence(minGen) {
        const provided = typeof minGen === 'number' && Number.isInteger(minGen) && minGen > 0
            ? minGen
            : undefined;
        let advanced = false;
        if (provided !== undefined && provided > this.nextConfigGen) {
            this.nextConfigGen = provided;
            this.requiredConfigGen = provided;
            advanced = true;
        }
        if (this.noConfigureOp) {
            this.releaseNoConfigureOpFences();
            return;
        }
        if (this.streams.size === 0) {
            return;
        }
        const want = this.desired();
        if (want.length === 0) {
            return;
        }
        const next = this.budgetFor(want.length);
        let needsNewGen = false;
        for (const s of this.streams.values()) {
            const acked = this.ackedBudgets.get(s.streamId);
            if (!acked || !PreviewManager.budgetStepsDown(acked, next)) {
                continue;
            }
            const fenced = this.fencedBudgets.get(s.streamId);
            const tightensInFlight = fenced !== undefined && PreviewManager.budgetStepsDown(fenced, next);
            if (!advanced &&
                ((s.ackedConfigGen ?? 0) >= (s.configGen ?? 0) || tightensInFlight)) {
                needsNewGen = true;
                break;
            }
        }
        if (needsNewGen) {
            this.requiredConfigGen = ++this.nextConfigGen;
        }
        const targetGen = Math.max(this.requiredConfigGen, this.nextConfigGen);
        for (const s of this.streams.values()) {
            const acked = this.ackedBudgets.get(s.streamId);
            if (!acked) {
                continue;
            }
            if (PreviewManager.budgetStepsDown(acked, next)) {
                this.fencedBudgets.set(s.streamId, next);
                s.configGen = Math.max(s.configGen ?? 0, targetGen);
            }
            else {
                this.fencedBudgets.delete(s.streamId);
                const ack = Math.max(s.ackedConfigGen ?? 0, s.configGen ?? 0, targetGen);
                s.configGen = ack;
                s.ackedConfigGen = ack;
            }
        }
    }
    static budgetMatches(cur, next) {
        if (!cur) {
            return false;
        }
        return (cur.fps === next.fps &&
            cur.longEdgePx === next.longEdgePx &&
            (cur.maxBitrateBps ?? exports.PREVIEW_MAX_BITRATE_BPS) === next.maxBitrateBps &&
            (cur.maxH264Level ?? 0) === next.maxH264Level);
    }
    static toStreamBudget(b) {
        return {
            fps: b.fps,
            longEdgePx: b.longEdgePx,
            ...(b.maxBitrateBps < exports.PREVIEW_MAX_BITRATE_BPS
                ? { maxBitrateBps: b.maxBitrateBps }
                : {}),
            ...(b.maxH264Level > 0 ? { maxH264Level: b.maxH264Level } : {}),
        };
    }
    static budgetKey(b) {
        return `${b.fps}:${b.longEdgePx}:${b.maxBitrateBps}:${b.maxH264Level}`;
    }
    clearConfigureRetryTimer() {
        if (this.configureRetryTimer) {
            clearTimeout(this.configureRetryTimer);
            this.configureRetryTimer = undefined;
        }
    }
    syncConfigureRetryTimer() {
        this.clearConfigureRetryTimer();
        if (this.stopped ||
            this.noConfigureOp ||
            this.configureRetries.size === 0) {
            return;
        }
        const live = new Set([...this.streams.values()].map((s) => s.streamId));
        let earliest = Infinity;
        for (const [id, entry] of [...this.configureRetries]) {
            if (!live.has(id)) {
                this.configureRetries.delete(id);
                continue;
            }
            earliest = Math.min(earliest, entry.until);
        }
        if (earliest < Infinity) {
            this.configureRetryTimer = setTimeout(() => {
                this.configureRetryTimer = undefined;
                this.schedule();
            }, Math.max(0, earliest - this.now()));
            this.configureRetryTimer.unref?.();
        }
    }
    releaseNoConfigureOpFences() {
        this.configureRetries.clear();
        this.clearConfigureRetryTimer();
        this.fencedBudgets.clear();
        this.awaitingStepDownKey.clear();
        const floor = Math.max(this.requiredConfigGen, this.nextConfigGen);
        for (const s of this.streams.values()) {
            const ack = Math.max(s.ackedConfigGen ?? 0, s.configGen ?? 0, floor);
            s.configGen = ack;
            s.ackedConfigGen = ack;
        }
    }
    scheduleConfigureRetry(s, bKey, why, logRefusal) {
        const prev = this.configureRetries.get(s.streamId);
        const delayMs = prev && prev.targetKey === bKey
            ? Math.min(exports.CONFIGURE_RETRY_MAX_MS, prev.delayMs * 2)
            : exports.CONFIGURE_RETRY_BASE_MS;
        this.configureRetries.set(s.streamId, {
            until: this.now() + delayMs,
            delayMs,
            targetKey: bKey,
            lastWhy: why,
        });
        if (logRefusal &&
            (!prev || prev.targetKey !== bKey || prev.lastWhy !== why)) {
            this.log(`[DesktopHost] preview_configure ${s.key} refused: ${why}`);
        }
    }
    /**
     * Moves the running streams to the budget for `wanted` streams in place
     * (same stream id and slot) when the tier changed; an older helper without
     * preview_configure keeps the budget each stream started with.
     */
    async rebudget(wanted, armProbeRetry = true) {
        if (this.noConfigureOp) {
            this.releaseNoConfigureOpFences();
            return;
        }
        if (wanted <= 0 || this.streams.size === 0) {
            this.configureRetries.clear();
            this.clearConfigureRetryTimer();
            return;
        }
        const b = this.budgetFor(wanted);
        const bKey = PreviewManager.budgetKey(b);
        const now = this.now();
        const stale = [];
        for (const s of this.streams.values()) {
            const pending = this.configureRetries.get(s.streamId);
            if (PreviewManager.budgetMatches(s.budget, b)) {
                if (pending) {
                    this.configureRetries.delete(s.streamId);
                }
                continue;
            }
            if (pending && pending.targetKey !== bKey) {
                // Newer target budget supersedes the previous failed target's backoff.
                this.configureRetries.delete(s.streamId);
            }
            else if (pending && pending.until > now) {
                continue;
            }
            stale.push(s);
        }
        if (stale.length === 0) {
            this.syncConfigureRetryTimer();
            return;
        }
        const batchGen = Math.max(this.requiredConfigGen, this.nextConfigGen);
        // Feature-detect from the probe (an older helper would queue the unknown
        // op behind its foreground work, rt #2070 P3-9).
        const supported = this.helper.probe
            ? await this.configureSupported()
            : true;
        if (supported === undefined) {
            if (armProbeRetry && !this.stopped) {
                for (const s of stale) {
                    if (this.streams.get(s.key) === s &&
                        !PreviewManager.budgetMatches(s.budget, b)) {
                        this.scheduleConfigureRetry(s, bKey, 'probe unavailable', false);
                    }
                }
                this.syncConfigureRetryTimer();
            }
            return;
        }
        if (!supported) {
            this.noConfigureOp = true;
            this.releaseNoConfigureOpFences();
            this.log('[DesktopHost] the helper has no preview_configure: streams keep their start budget');
            return;
        }
        for (const s of stale) {
            if (this.noConfigureOp || this.stopped) {
                break;
            }
            if (this.streams.get(s.key) !== s) {
                continue;
            }
            const cur = s.budget;
            if (PreviewManager.budgetMatches(cur, b)) {
                this.configureRetries.delete(s.streamId);
                continue;
            }
            const prevBitrate = cur?.maxBitrateBps ?? exports.PREVIEW_MAX_BITRATE_BPS;
            const prevLevel = cur?.maxH264Level ?? 0;
            const acked = this.ackedBudgets.get(s.streamId);
            const isStepDown = acked !== undefined && PreviewManager.budgetStepsDown(acked, b);
            const targetGen = Math.max(s.ackedConfigGen ?? 0, Math.min(s.configGen ?? batchGen, batchGen));
            const cfgArgs = {
                stream_id: s.streamId,
                max_fps: b.fps,
                max_long_edge_px: b.longEdgePx,
            };
            if (b.maxBitrateBps < exports.PREVIEW_MAX_BITRATE_BPS ||
                prevBitrate < exports.PREVIEW_MAX_BITRATE_BPS) {
                cfgArgs['max_bitrate_bps'] = b.maxBitrateBps;
            }
            if (b.maxH264Level > 0 || prevLevel > 0) {
                cfgArgs['max_h264_level'] = b.maxH264Level;
            }
            let r;
            try {
                r = await this.helper.call('preview_configure', cfgArgs, STOP_TIMEOUT_MS);
            }
            catch (err) {
                r = { ok: false, error: String(err) };
            }
            if (r.ok && this.streams.get(s.key) === s) {
                // Commit applied budget only once preview_configure succeeds.
                s.budget = PreviewManager.toStreamBudget(b);
                this.ackedBudgets.set(s.streamId, b);
                this.configureRetries.delete(s.streamId);
                const curWant = this.desired();
                const curNext = curWant.length > 0 ? this.budgetFor(curWant.length) : undefined;
                if (!curNext || !PreviewManager.budgetStepsDown(b, curNext)) {
                    this.fencedBudgets.delete(s.streamId);
                    const ack = Math.max(s.ackedConfigGen ?? 0, s.configGen ?? 0, targetGen, this.requiredConfigGen);
                    s.configGen = ack;
                    s.ackedConfigGen = ack;
                    if (isStepDown) {
                        this.awaitingStepDownKey.add(s.streamId);
                        void this.helper.call('preview_keyframe', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
                    }
                }
                else {
                    // A tighter step-down arrived while this configure ran: advance only
                    // to `targetGen` and guarantee `s.configGen > s.ackedConfigGen` until
                    // the tighter configure itself is acknowledged.
                    const nextAck = Math.max(s.ackedConfigGen ?? 0, targetGen);
                    s.ackedConfigGen = nextAck;
                    if ((s.configGen ?? 0) <= nextAck) {
                        this.nextConfigGen =
                            Math.max(this.nextConfigGen, this.requiredConfigGen, nextAck) + 1;
                        this.requiredConfigGen = this.nextConfigGen;
                        s.configGen = this.requiredConfigGen;
                    }
                    this.fencedBudgets.set(s.streamId, curNext);
                    if (isStepDown) {
                        this.awaitingStepDownKey.add(s.streamId);
                    }
                    this.schedule();
                }
            }
            else if (!r.ok &&
                /unknown op|unsupported|no such op/i.test(r.error ?? '')) {
                this.noConfigureOp = true;
                this.releaseNoConfigureOpFences();
                this.log(`[DesktopHost] preview_configure refused (${r.error ?? ''}): streams keep their start budget`);
            }
            else if (!r.ok && this.streams.get(s.key) === s && !this.stopped) {
                // Keep `s.budget` at the last applied budget and `ackedConfigGen < configGen`
                // fail-closed, scheduling a bounded exponential-backoff retry.
                const why = `${r.error_code ?? ''} ${r.error ?? ''}`;
                this.scheduleConfigureRetry(s, bKey, why, true);
            }
        }
        this.syncConfigureRetryTimer();
    }
    /** Whether the helper has preview_configure; undefined if it couldn't say. */
    async configureSupported() {
        this.configureProbe ?? (this.configureProbe = this.helper.probe().then((p) => p['preview_configure'] === true));
        try {
            return await this.configureProbe;
        }
        catch {
            // A failed probe isn't a verdict: ask again on the next tier change.
            this.configureProbe = undefined;
            return undefined;
        }
    }
    freeSlot() {
        const used = new Set([...this.streams.values()].map((s) => s.slot));
        for (let i = 0; i < this.maxStreams; i++) {
            if (!used.has(i)) {
                return i;
            }
        }
        return -1;
    }
    async startStream(d, slot, budget) {
        const t = d.target;
        const startGen = Math.max(this.requiredConfigGen, this.nextConfigGen);
        const baseArgs = {
            max_fps: budget.fps,
            max_long_edge_px: budget.longEdgePx,
            ...(budget.maxBitrateBps < exports.PREVIEW_MAX_BITRATE_BPS
                ? { max_bitrate_bps: budget.maxBitrateBps }
                : {}),
            ...(budget.maxH264Level > 0 ? { max_h264_level: budget.maxH264Level } : {}),
            actor: { id: t.actorId },
            // PreviewTarget.policyArgs is still Record<string, unknown> in untouched
            // desktopHelperDriver.ts (PreviewTargetTracker.record always requires
            // allowed_bundle_ids); narrow it in Phase 1a-3 (t-214891).
            ...t.policyArgs,
        };
        const hKey = t.mode === 'window' ? PreviewManager.historyKey(t.actorId, t.appId) : '';
        const startExitGen = this.helperExitGen;
        const startRoot = this.rootOf(t.actorId);
        const startPidGen = t.mode === 'window' ? this.windowHistories.get(hKey)?.pidGen : undefined;
        const startWantedPid = t.mode === 'window'
            ? positiveWindowId(t.pid) || this.activeHistoryPid(t.actorId, t.appId)
            : 0;
        this.startsInFlight += 1;
        let r = {
            ok: false,
            error: 'preview_start skipped',
        };
        let activeWid = t.mode === 'window' ? positiveWindowId(t.windowId) : 0;
        let lastFailedWid = 0;
        const triedWids = new Set();
        let exhaustedWindowRetries = false;
        let abortedRetry = false;
        let retiredOnGone = false;
        let markedRetired = false;
        try {
            const maxAttempts = t.mode === 'window' ? MAX_FALLBACK_POPS_PER_CYCLE + 1 : 1;
            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                if (this.stopped ||
                    this.helperExitGen !== startExitGen ||
                    (attempt === 0 && this.pendingStops.length > 0)) {
                    abortedRetry = true;
                    break;
                }
                const cur = this.desired().find((x) => x.key === d.key);
                const curH = t.mode === 'window' ? this.windowHistories.get(hKey) : undefined;
                const expectedWid = t.mode === 'window'
                    ? attempt === 0
                        ? positiveWindowId(t.windowId)
                        : (curH?.stack[curH.stack.length - 1] ?? 0)
                    : 0;
                if (!cur ||
                    cur.policyJson !== d.policyJson ||
                    cur.target.actorId !== t.actorId ||
                    this.rootOf(t.actorId) !== startRoot ||
                    (t.mode === 'window' &&
                        (positiveWindowId(cur.target.pid) !== positiveWindowId(t.pid) ||
                            (attempt === 0
                                ? positiveWindowId(cur.target.windowId) !== expectedWid
                                : expectedWid > 0 &&
                                    positiveWindowId(cur.target.windowId) !== expectedWid) ||
                            (startPidGen !== undefined &&
                                (curH === undefined || curH.pidGen !== startPidGen)) ||
                            (startPidGen === undefined && curH !== undefined)))) {
                    abortedRetry = true;
                    break;
                }
                if (t.mode === 'window') {
                    const h = this.windowHistories.get(hKey);
                    if (h?.retired) {
                        retiredOnGone = true;
                        break;
                    }
                    if (attempt > 0) {
                        activeWid = h?.stack[h.stack.length - 1] ?? 0;
                        if (activeWid <= 0) {
                            retiredOnGone = true;
                            break;
                        }
                    }
                }
                const sentWid = t.mode === 'window' && activeWid > 0 ? activeWid : 0;
                if (sentWid > 0) {
                    triedWids.add(sentWid);
                }
                const attemptArgs = t.mode === 'window'
                    ? {
                        mode: 'window',
                        ...baseArgs,
                        app: t.appId,
                        ...(sentWid > 0 ? { window_id: sentWid } : {}),
                    }
                    : { mode: 'display', ...baseArgs };
                r = await this.helper.call('preview_start', attemptArgs, START_TIMEOUT_MS);
                if (this.helperExitGen !== startExitGen) {
                    break;
                }
                if (r.ok || t.mode !== 'window' || sentWid <= 0) {
                    break;
                }
                if (/window_app_mismatch/.test(r.error ?? '')) {
                    // The helper says that window is another app's: the host's window
                    // tracking is wrong (it must never cross agents or apps).
                    this.log(`[DesktopHost] BUG preview_start ${d.key} window_id ${String(sentWid)} is not a window of that app: ${r.error ?? ''}`);
                }
                if (!isWindowGonePreviewError(r)) {
                    break;
                }
                const postH = this.windowHistories.get(hKey);
                if (startPidGen !== undefined &&
                    (postH === undefined || postH.pidGen !== startPidGen)) {
                    abortedRetry = true;
                    break;
                }
                lastFailedWid = sentWid;
                // Pop the closed window from the agent-visited stack and fall back
                // ONLY to a prior agent-visited window; never strip window_id to 0.
                const { nextWid, newlyRetired } = this.popVisitedWindow(t.actorId, t.appId, sentWid);
                if (newlyRetired) {
                    markedRetired = true;
                }
                if (nextWid <= 0) {
                    retiredOnGone = true;
                    break;
                }
                if (attempt + 1 >= maxAttempts) {
                    exhaustedWindowRetries = true;
                }
            }
        }
        finally {
            this.startsInFlight = Math.max(0, this.startsInFlight - 1);
        }
        if (this.helperExitGen !== startExitGen) {
            if (this.startsInFlight === 0) {
                this.pendingStateEvents.clear();
            }
            this.retryAfter.set(d.key, this.now() + exports.PREVIEW_RETRY_MS);
            this.schedule();
            return;
        }
        if (!r.ok &&
            !retiredOnGone &&
            !this.stopped &&
            exhaustedWindowRetries &&
            lastFailedWid > 0 &&
            t.mode === 'window' &&
            isWindowGonePreviewError(r)) {
            // Retry-loop guard exhausted with no untried window queued: retire cleanly.
            const h = this.windowHistories.get(hKey);
            const hasUntried = h !== undefined && h.stack.some((w) => !triedWids.has(w));
            if (h &&
                !h.retired &&
                !hasUntried &&
                (startPidGen === undefined || h.pidGen === startPidGen)) {
                if (this.markWindowHistoryRetired(t.actorId, t.appId, lastFailedWid)) {
                    markedRetired = true;
                }
                retiredOnGone = true;
            }
            else if (hasUntried) {
                if (this.startsInFlight === 0) {
                    this.pendingStateEvents.clear();
                }
                this.schedule();
                return;
            }
        }
        if (abortedRetry) {
            if (this.startsInFlight === 0) {
                this.pendingStateEvents.clear();
            }
            this.schedule();
            return;
        }
        if (retiredOnGone) {
            if (this.startsInFlight === 0) {
                this.pendingStateEvents.clear();
            }
            this.retryAfter.delete(d.key);
            this.lastRefusal.delete(d.key);
            this.emitStreams();
            if (markedRetired) {
                this.schedule();
            }
            return;
        }
        if (!r.ok || typeof r['stream_id'] !== 'string' || !r['stream_id']) {
            if (this.startsInFlight === 0) {
                this.pendingStateEvents.clear();
            }
            if (t.mode === 'window' && activeWid <= 0) {
                const curH = this.windowHistories.get(hKey);
                if (curH && !curH.retired && curH.stack.length > 0) {
                    this.retryAfter.delete(d.key);
                    this.schedule();
                    return;
                }
            }
            this.retryAfter.set(d.key, this.now() + exports.PREVIEW_RETRY_MS);
            // Retried every PREVIEW_RETRY_MS: log a refusal once, until it changes
            // or a start succeeds. Quiet expected zero-window states (e.g. a bound
            // background app whose window hasn't opened yet or just closed) while
            // keeping identical retry and dedup state.
            const why = `${r.error_code ?? ''} ${r.error ?? ''}`;
            if (this.lastRefusal.get(d.key) !== why) {
                this.lastRefusal.set(d.key, why);
                if (!isBenignNoWindowPreviewRefusal(r)) {
                    this.log(`[DesktopHost] preview_start ${d.key} refused: ${why}`);
                }
            }
            return;
        }
        this.lastRefusal.delete(d.key);
        const initialMinimized = r['minimized'] === true || r['initial_state'] === 'minimized';
        const initialRedactReason = (0, frames_1.redactReasonOf)(r['initial_redact_reason']) ?? protocol_1.REDACT_STARTING;
        const s = {
            key: d.key,
            streamId: r['stream_id'],
            slot,
            mode: t.mode,
            appId: t.appId,
            bundleId: typeof r['bundle_id'] === 'string' ? r['bundle_id'] : t.appId,
            actorId: t.actorId,
            root: this.rootOf(t.actorId),
            // Not 'live' before a frame says so: the helper's gate holds the first
            // frames black (PREVIEW_HOLD_FRAMES), and a static window may send none.
            state: initialMinimized ? 'minimized' : 'redacted',
            targetWindowId: t.mode === 'window' ? activeWid : 0,
            budget: PreviewManager.toStreamBudget(budget),
            configGen: startGen,
            ackedConfigGen: startGen,
        };
        if (s.state === 'redacted') {
            s.redactReason = initialRedactReason;
        }
        const requestedWid = s.mode === 'window' ? (s.targetWindowId ?? 0) : 0;
        const resolvedPid = s.mode === 'window' ? positiveWindowId(r['pid']) : 0;
        if (resolvedPid > 0) {
            s.pid = resolvedPid;
        }
        const w = (0, frames_1.frameWindowOf)(r['window']);
        if (w) {
            s.window = w;
        }
        const queuedStates = this.pendingStateEvents.get(s.streamId);
        this.pendingStateEvents.delete(s.streamId);
        if (this.startsInFlight === 0) {
            this.pendingStateEvents.clear();
        }
        const still = this.desired().find((x) => x.key === d.key);
        const curHist = s.mode === 'window' ? this.windowHistories.get(hKey) : undefined;
        const pidGenSuperseded = startPidGen !== undefined &&
            curHist !== undefined &&
            curHist.pidGen !== startPidGen;
        const stillTargetPid = still && s.mode === 'window' ? positiveWindowId(still.target.pid) : 0;
        const stillWantedPid = still && s.mode === 'window'
            ? stillTargetPid || this.activeHistoryPid(t.actorId, t.appId)
            : 0;
        const adoptPidlessWindowPid = !pidGenSuperseded &&
            s.mode === 'window' &&
            resolvedPid > 0 &&
            stillWantedPid > 0 &&
            resolvedPid !== stillWantedPid &&
            stillWantedPid === startWantedPid &&
            stillTargetPid === 0 &&
            requestedWid > 0;
        const pidMismatch = resolvedPid > 0 &&
            stillWantedPid > 0 &&
            resolvedPid !== stillWantedPid &&
            !adoptPidlessWindowPid;
        const pidSuperseded = pidGenSuperseded || pidMismatch;
        const otherChanged = this.stopped ||
            !still ||
            still.policyJson !== d.policyJson ||
            still.target.actorId !== t.actorId ||
            this.rootOf(t.actorId) !== s.root;
        if (otherChanged || pidSuperseded) {
            // Things changed while it started (never mutate windowHistories). Retry
            // immediately only when `pidGen` or wanted PID moved in flight; back off
            // by `PREVIEW_RETRY_MS` when `stillWantedPid === startWantedPid` so a
            // stale-PID target or dual-instance bundle mismatch never spins.
            await this.helper.call('preview_stop', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
            if (!otherChanged &&
                !pidGenSuperseded &&
                stillWantedPid === startWantedPid) {
                const post = !this.stopped
                    ? this.desired().find((x) => x.key === d.key)
                    : undefined;
                const postHist = s.mode === 'window' ? this.windowHistories.get(hKey) : undefined;
                const postPidGenChanged = startPidGen !== undefined &&
                    postHist !== undefined &&
                    postHist.pidGen !== startPidGen;
                const postWantedPid = post && s.mode === 'window'
                    ? positiveWindowId(post.target.pid) ||
                        this.activeHistoryPid(t.actorId, t.appId)
                    : 0;
                if (!postPidGenChanged &&
                    post &&
                    post.policyJson === d.policyJson &&
                    post.target.actorId === t.actorId &&
                    this.rootOf(t.actorId) === s.root &&
                    postWantedPid === startWantedPid) {
                    this.retryAfter.set(d.key, this.now() + exports.PREVIEW_RETRY_MS);
                }
            }
            this.schedule();
            return;
        }
        let needsRetargetToNewerTop = false;
        if (s.mode === 'window') {
            const resolvedWid = positiveWindowId(w?.windowId) || positiveWindowId(requestedWid);
            this.recordResolvedWindow(s.actorId, s.appId, resolvedWid, resolvedPid, requestedWid, startPidGen, adoptPidlessWindowPid);
            if (s.targetWindowId === 0 && resolvedWid > 0) {
                s.targetWindowId = resolvedWid;
            }
            const regHist = this.windowHistories.get(hKey);
            const regPidGen = regHist?.pidGen ?? startPidGen;
            if (regPidGen !== undefined) {
                this.streamPidGens.set(s.streamId, regPidGen);
            }
            const topWid = regHist?.stack[regHist.stack.length - 1] ?? 0;
            if (topWid > 0 && topWid !== (s.targetWindowId ?? 0)) {
                needsRetargetToNewerTop = true;
            }
        }
        this.streams.set(d.key, s);
        this.policies.set(d.key, d.policyJson);
        this.ackedBudgets.set(s.streamId, budget);
        if (s.state !== 'redacted' || s.redactReason === protocol_1.REDACT_STARTING) {
            this.holdLeft.set(s.streamId, exports.PREVIEW_HOLD_FRAMES);
        }
        else {
            this.holdLeft.delete(s.streamId);
        }
        this.syncStepDownFence();
        if (s.mode === 'window') {
            const actualWid = positiveWindowId(w?.windowId) || positiveWindowId(s.targetWindowId);
            if (actualWid) {
                this.streamWindowIds.set(s.streamId, actualWid);
            }
        }
        this.applyUserControl();
        this.emitStreams();
        if (queuedStates) {
            for (const ev of queuedStates) {
                this.onState(ev);
                if (this.streams.get(d.key) !== s) {
                    return;
                }
            }
        }
        // Its first IDR may have arrived before it was registered (and been
        // dropped): ask for another rather than wait for the 2 s cadence.
        void this.helper.call('preview_keyframe', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
        if (needsRetargetToNewerTop) {
            this.schedule();
        }
    }
    /** Whether the user is in control of a stream's agent now. */
    userControlOf(s) {
        if (this.userStopped || this.stopped) {
            return false; // its streams are about to stop: never lift the fence
        }
        return this.paused || this.agents.get(s.actorId)?.userControl === true;
    }
    /**
     * Marks each stream with whether the user is in control, and tells the
     * helper to keep capturing it through the takeover / agent-stop fence
     * (preview_user_control; without it the helper freezes its frames).
     */
    applyUserControl() {
        let changed = false;
        for (const s of this.streams.values()) {
            const gated = this.paused ||
                this.userStopped ||
                this.stopped ||
                this.agents.get(s.actorId)?.userControl === true;
            if ((s.remoteGated ?? false) !== gated) {
                changed = true;
                if (gated) {
                    s.remoteGated = true;
                }
                else {
                    delete s.remoteGated;
                }
            }
            const on = this.userControlOf(s);
            if ((s.userControl ?? false) === on) {
                continue;
            }
            changed = true;
            if (on) {
                s.userControl = true;
            }
            else {
                delete s.userControl;
            }
            if (this.noUserControlOp) {
                continue;
            }
            void this.helper
                .call('preview_user_control', { stream_id: s.streamId, on }, STOP_TIMEOUT_MS)
                .then((r) => {
                if (r.ok && !on) {
                    // Remote viewers resume at an IDR.
                    void this.helper.call('preview_keyframe', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
                }
                if (!r.ok && !this.noUserControlOp) {
                    this.noUserControlOp = true;
                    this.log(`[DesktopHost] preview_user_control refused (${r.error ?? ''}): frames freeze while the user is in control`);
                }
            });
        }
        if (changed) {
            this.emitStreams();
        }
    }
    async retargetStream(s, windowId) {
        const hKey = PreviewManager.historyKey(s.actorId, s.appId);
        const prevWindow = s.window;
        const prevStreamedWid = this.streamWindowIds.get(s.streamId) ?? 0;
        const restoreStreamedTarget = () => {
            this.pendingRetargetWindowIds.delete(s.streamId);
            const curWid = this.streamWindowIds.get(s.streamId) ?? prevStreamedWid;
            s.targetWindowId = curWid;
            if (curWid > 0 && prevWindow) {
                s.window = prevWindow;
            }
        };
        let targetWid = windowId;
        let lastFailedWid = 0;
        let lastAttemptPidGen;
        const triedWids = new Set();
        let r = { ok: false };
        for (let attempt = 0; attempt <= MAX_FALLBACK_POPS_PER_CYCLE; attempt++) {
            if (attempt > 0) {
                const cur = !this.stopped
                    ? this.desired().find((x) => x.key === s.key)
                    : undefined;
                if (!cur || this.outdated(s, cur)) {
                    restoreStreamedTarget();
                    this.schedule();
                    return;
                }
            }
            lastAttemptPidGen = this.windowHistories.get(hKey)?.pidGen;
            // Asked once per target change, whatever the reply (no retry storm).
            s.targetWindowId = targetWid;
            triedWids.add(targetWid);
            this.pendingRetargetWindowIds.set(s.streamId, targetWid);
            // The old window's bounds no longer describe what the stream shows.
            delete s.window;
            r = await this.helper.call('preview_retarget', { stream_id: s.streamId, window_id: targetWid }, START_TIMEOUT_MS);
            if (this.streams.get(s.key) !== s) {
                this.pendingRetargetWindowIds.delete(s.streamId);
                return; // stopped meanwhile
            }
            if (r.ok) {
                break;
            }
            const bug = /window_app_mismatch/.test(r.error ?? '') ? 'BUG ' : '';
            this.log(`[DesktopHost] ${bug}preview_retarget ${s.key} refused: ${r.error_code ?? ''} ${r.error ?? ''}`);
            const curH = this.windowHistories.get(hKey);
            const pidGenSuperseded = lastAttemptPidGen !== undefined &&
                curH !== undefined &&
                curH.pidGen !== lastAttemptPidGen;
            if (!isWindowGonePreviewError(r)) {
                this.pendingRetargetWindowIds.delete(s.streamId);
                if (pidGenSuperseded) {
                    restoreStreamedTarget();
                    this.schedule();
                }
                else {
                    this.streamWindowIds.delete(s.streamId);
                }
                return;
            }
            if (pidGenSuperseded) {
                restoreStreamedTarget();
                this.schedule();
                return;
            }
            lastFailedWid = targetWid;
            const { nextWid } = this.popVisitedWindow(s.actorId, s.appId, targetWid);
            if (nextWid <= 0) {
                this.pendingRetargetWindowIds.delete(s.streamId);
                await this.stopStream(s);
                this.schedule();
                return;
            }
            const streamGen = this.streamPidGens.get(s.streamId);
            if (this.streamWindowIds.get(s.streamId) === nextWid &&
                (lastAttemptPidGen === undefined ||
                    streamGen === undefined ||
                    streamGen === lastAttemptPidGen)) {
                // Still streaming the valid prior agent-visited window: stay on it cleanly.
                this.pendingRetargetWindowIds.delete(s.streamId);
                s.targetWindowId = nextWid;
                if (prevWindow) {
                    s.window = prevWindow;
                }
                this.emitStreams();
                return;
            }
            if (attempt < MAX_FALLBACK_POPS_PER_CYCLE) {
                targetWid = nextWid;
            }
        }
        if (!r.ok) {
            this.pendingRetargetWindowIds.delete(s.streamId);
            if (isWindowGonePreviewError(r)) {
                const curH = this.windowHistories.get(hKey);
                const pidGenSuperseded = lastAttemptPidGen !== undefined &&
                    curH !== undefined &&
                    curH.pidGen !== lastAttemptPidGen;
                if (pidGenSuperseded) {
                    restoreStreamedTarget();
                    this.schedule();
                    return;
                }
                const hasUntried = curH !== undefined && curH.stack.some((w) => !triedWids.has(w));
                if (hasUntried) {
                    restoreStreamedTarget();
                    this.schedule();
                    return;
                }
                this.streamWindowIds.delete(s.streamId);
                const newlyRetired = lastFailedWid > 0
                    ? this.markWindowHistoryRetired(s.actorId, s.appId, lastFailedWid)
                    : false;
                await this.stopStream(s);
                if (newlyRetired) {
                    this.schedule();
                }
            }
            else {
                this.streamWindowIds.delete(s.streamId);
            }
            return;
        }
        const w = (0, frames_1.frameWindowOf)(r['window']);
        const resolvedWid = positiveWindowId(r['window_id']) ||
            positiveWindowId(w?.windowId) ||
            targetWid;
        const resolvedPid = positiveWindowId(r['pid']);
        if (resolvedPid > 0) {
            s.pid = resolvedPid;
        }
        if (lastAttemptPidGen !== undefined) {
            this.streamPidGens.set(s.streamId, lastAttemptPidGen);
        }
        this.streamWindowIds.set(s.streamId, resolvedWid);
        if (r['kept_current'] === true) {
            this.pendingRetargetWindowIds.delete(s.streamId);
        }
        else {
            this.pendingRetargetWindowIds.set(s.streamId, resolvedWid);
        }
        this.recordResolvedWindow(s.actorId, s.appId, resolvedWid, resolvedPid, targetWid, lastAttemptPidGen);
        const postH = this.windowHistories.get(hKey);
        const postPidGenChanged = lastAttemptPidGen !== undefined &&
            postH !== undefined &&
            postH.pidGen !== lastAttemptPidGen;
        if (r['kept_current'] === true) {
            // Transient child/auxiliary popup resolved back to the already-streaming
            // parent window: keep live state, gate, userControl, and geometry intact.
            const kept = s.window ?? w ?? prevWindow;
            if (kept) {
                s.window = kept;
            }
            if (postPidGenChanged) {
                this.schedule();
            }
            return;
        }
        // The helper resets user control on a retarget (P3-SEC-UC-1): turn it
        // back on if the user is still in control.
        if (s.userControl && !this.noUserControlOp) {
            void this.helper.call('preview_user_control', { stream_id: s.streamId, on: true }, STOP_TIMEOUT_MS);
        }
        // The helper's gate starts over on the new window.
        this.configureRetries.delete(s.streamId);
        this.syncConfigureRetryTimer();
        this.holdLeft.set(s.streamId, exports.PREVIEW_HOLD_FRAMES);
        s.state = r['minimized'] === true ? 'minimized' : 'redacted';
        if (s.state === 'redacted') {
            s.redactReason = protocol_1.REDACT_STARTING;
        }
        else {
            delete s.redactReason;
        }
        // The new window's bounds, as on a start (until its first frame record).
        if (w) {
            s.window = w;
        }
        this.emitStreams();
        if (postPidGenChanged) {
            this.schedule();
        }
        void this.helper.call('preview_keyframe', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
    }
    async stopStream(s) {
        this.streams.delete(s.key);
        this.policies.delete(s.key);
        this.streamWindowIds.delete(s.streamId);
        this.streamPidGens.delete(s.streamId);
        this.pendingRetargetWindowIds.delete(s.streamId);
        this.emitStreams();
        await this.helper.call('preview_stop', { stream_id: s.streamId }, STOP_TIMEOUT_MS);
    }
    async stopAll() {
        const stopExitGen = this.helperExitGen;
        for (const s of [...this.streams.values()]) {
            if (this.helperExitGen !== stopExitGen) {
                break;
            }
            await this.stopStream(s);
        }
    }
    byStreamId(id) {
        for (const s of this.streams.values()) {
            if (s.streamId === id) {
                return s;
            }
        }
        return undefined;
    }
    onFrame(r) {
        const s = this.byStreamId(r.streamId);
        if (!s) {
            return; // stopped, or not ours
        }
        let state = 'redacted';
        let reason;
        if (r.minimized) {
            state = 'minimized';
            this.holdLeft.set(s.streamId, exports.PREVIEW_HOLD_FRAMES);
        }
        else if (!r.redacted) {
            state = 'live';
            this.holdLeft.delete(s.streamId);
        }
        else if (r.redactReason === protocol_1.REDACT_STARTING ||
            r.redactReason === 'hold') {
            reason = protocol_1.REDACT_STARTING;
        }
        else if (r.redactReason) {
            reason = r.redactReason;
            this.holdLeft.delete(s.streamId);
        }
        else {
            // A helper without redact_reason: the first frames of a live period
            // are its gate's hold; black after that is a verdict.
            const left = this.holdLeft.get(s.streamId) ?? 0;
            if (left > 0 && r.payload.length > 0) {
                this.holdLeft.set(s.streamId, left - 1);
            }
            reason = left > 0 ? protocol_1.REDACT_STARTING : protocol_1.REDACT_POLICY;
        }
        const changed = state !== s.state || reason !== s.redactReason;
        s.state = state;
        if (reason) {
            s.redactReason = reason;
        }
        else {
            delete s.redactReason;
        }
        if (r.window) {
            // Keep bounds fresh for sendMeta without triggering a `{t: 'streams'}`
            // broadcast (streamsMessage carries no geometry and triggers keyframe
            // storms on AUIT during live drags/resizes).
            s.window = r.window;
            if (s.mode === 'window') {
                const wid = positiveWindowId(r.window.windowId);
                if (wid) {
                    const pendingWid = this.pendingRetargetWindowIds.get(s.streamId);
                    if (pendingWid === undefined || wid === pendingWid) {
                        this.pendingRetargetWindowIds.delete(s.streamId);
                        this.streamWindowIds.set(s.streamId, wid);
                    }
                    // Only cold `window_id=0` starts resolve history from frames;
                    // `preview_start` and `preview_retarget` replies own auxiliary
                    // aliasing so trailing frames from a prior primary window never
                    // alias a newly targeted window as its child.
                    if ((s.targetWindowId ?? 0) === 0) {
                        this.recordResolvedWindow(s.actorId, s.appId, wid, positiveWindowId(s.pid), 0, this.streamPidGens.get(s.streamId));
                        s.targetWindowId = wid;
                        const h = this.windowHistories.get(PreviewManager.historyKey(s.actorId, s.appId));
                        const topWid = h?.stack[h.stack.length - 1] ?? 0;
                        if (topWid > 0 && topWid !== wid) {
                            this.schedule();
                        }
                    }
                }
            }
        }
        if (changed) {
            this.emitStreams();
        }
        if (r.payload.length > 0 && this.awaitingStepDownKey.has(s.streamId)) {
            if (!r.key) {
                // Drop trailing pre-configure non-key AUs until the post-ack IDR lands;
                // still emit updated metadata via a state-only record if needed.
                this.sink.onFrame(s, { ...r, key: false, payload: Buffer.alloc(0) });
                return;
            }
            if ((s.ackedConfigGen ?? 0) >= (s.configGen ?? 0)) {
                this.awaitingStepDownKey.delete(s.streamId);
            }
        }
        this.sink.onFrame(s, r);
    }
    onStreamHealth(m) {
        if (this.stopped) {
            return;
        }
        const rawId = m['stream_id'];
        if (typeof rawId !== 'string' || rawId.length === 0 || rawId.length > 256) {
            return;
        }
        if (!this.byStreamId(rawId)) {
            return;
        }
        const code = (0, protocol_1.parseStreamHealthCode)(m['code']);
        const state = (0, protocol_1.parseStreamHealthState)(m['state']);
        if (!code || !state) {
            return;
        }
        const ev = {
            streamId: rawId,
            code,
            state,
            source: 'helper',
            tsMs: this.now(),
        };
        if (typeof m['occ_pct'] === 'number' && Number.isFinite(m['occ_pct'])) {
            ev.occPct = Math.max(0, Math.min(100, Math.round(m['occ_pct'])));
        }
        if (typeof m['real_change_fps'] === 'number' &&
            Number.isFinite(m['real_change_fps']) &&
            m['real_change_fps'] >= 0) {
            ev.realChangeFps = m['real_change_fps'];
        }
        if (typeof m['last_content_change_ms'] === 'number' &&
            Number.isFinite(m['last_content_change_ms']) &&
            m['last_content_change_ms'] >= 0) {
            ev.lastContentChangeMs = m['last_content_change_ms'];
        }
        if (typeof m['reason'] === 'string' && m['reason'].length > 0) {
            const cleaned = m['reason']
                .replace(/[^\x20-\x7e]+/g, ' ')
                .trim()
                .slice(0, 128);
            if (cleaned.length > 0) {
                ev.reason = cleaned;
            }
        }
        if (typeof m['attempt'] === 'number' &&
            Number.isFinite(m['attempt']) &&
            m['attempt'] >= 1) {
            ev.attempt = Math.trunc(m['attempt']);
        }
        if (typeof m['retry_ms'] === 'number' &&
            Number.isFinite(m['retry_ms']) &&
            m['retry_ms'] >= 0) {
            ev.retryMs = Math.round(m['retry_ms']);
        }
        const recoveredFrom = (0, protocol_1.parseStreamHealthCode)(m['recovered_from']);
        if (recoveredFrom) {
            ev.recoveredFrom = recoveredFrom;
        }
        if (typeof m['window_id'] === 'number' &&
            Number.isFinite(m['window_id']) &&
            m['window_id'] >= 0) {
            ev.windowId = Math.trunc(m['window_id']);
        }
        if (typeof m['bundle_id'] === 'string' &&
            m['bundle_id'].length > 0 &&
            m['bundle_id'].length <= 256) {
            ev.bundleId = m['bundle_id'];
        }
        this.log(`[DesktopHost] stream_health source=helper stream=${ev.streamId} code=${ev.code} state=${ev.state}` +
            (ev.occPct !== undefined ? ` occ_pct=${ev.occPct}` : '') +
            (ev.realChangeFps !== undefined
                ? ` real_change_fps=${ev.realChangeFps}`
                : '') +
            (ev.attempt !== undefined ? ` attempt=${ev.attempt}` : '') +
            (ev.retryMs !== undefined ? ` retry_ms=${ev.retryMs}` : '') +
            (ev.reason ? ` reason=${ev.reason}` : ''));
        this.sink.onStreamHealth?.(ev);
    }
    onStreamHealthReset(m) {
        if (this.stopped) {
            return;
        }
        const rawId = m['stream_id'];
        if (typeof rawId !== 'string' || rawId.length === 0 || rawId.length > 256) {
            return;
        }
        if (!this.byStreamId(rawId)) {
            return;
        }
        this.sink.onStreamHealthReset?.(rawId);
    }
    onState(m) {
        const rawId = m['stream_id'];
        const s = this.byStreamId(rawId);
        if (!s) {
            if (this.startsInFlight > 0 &&
                !this.stopped &&
                typeof rawId === 'string' &&
                rawId.length > 0 &&
                this.pendingStateEvents.size < exports.MAX_PREVIEW_STREAMS * 2) {
                const list = this.pendingStateEvents.get(rawId) ?? [];
                if (list.length < 8) {
                    list.push(m);
                    this.pendingStateEvents.set(rawId, list);
                }
            }
            return;
        }
        const state = m['state'];
        if (state === 'ended') {
            const reason = typeof m['reason'] === 'string' ? m['reason'] : '';
            this.log(`[DesktopHost] preview ${s.key} ended: ${reason}`);
            this.streams.delete(s.key);
            this.policies.delete(s.key);
            const closedWid = positiveWindowId(m['window_id']) ||
                this.streamWindowIds.get(s.streamId) ||
                s.targetWindowId ||
                positiveWindowId(s.window?.windowId);
            const streamPid = s.mode === 'window' ? positiveWindowId(s.pid) : 0;
            const streamPidGen = s.mode === 'window' ? this.streamPidGens.get(s.streamId) : undefined;
            let shouldRetryLater = true;
            if (s.mode === 'window') {
                if (isAppTerminatedPreviewReason(reason)) {
                    const exitRes = this.clearWindowHistoryOnAppExit(s.actorId, s.appId, closedWid, streamPid, streamPidGen);
                    if (exitRes.superseded) {
                        this.retryAfter.delete(s.key);
                        shouldRetryLater = false;
                    }
                    else if (exitRes.retired) {
                        shouldRetryLater = false;
                    }
                }
                else if (isWindowClosedPreviewReason(reason)) {
                    const h = this.windowHistories.get(PreviewManager.historyKey(s.actorId, s.appId));
                    if (PreviewManager.isSupersededStream(h, streamPid, streamPidGen)) {
                        this.retryAfter.delete(s.key);
                        shouldRetryLater = false;
                    }
                    else {
                        const { nextWid } = this.popVisitedWindow(s.actorId, s.appId, closedWid);
                        if (nextWid > 0) {
                            // Fall back immediately to the prior agent-visited window.
                            this.retryAfter.delete(s.key);
                        }
                        shouldRetryLater = false;
                    }
                }
            }
            if (shouldRetryLater) {
                this.retryAfter.set(s.key, this.now() + exports.PREVIEW_RETRY_MS);
            }
            this.emitStreams();
            this.schedule();
            return;
        }
        if (state === 'live' || state === 'minimized' || state === 'redacted') {
            // The gate's hold reports 'redacted' too: the frames name the reason.
            if (state === 'minimized') {
                this.holdLeft.set(s.streamId, exports.PREVIEW_HOLD_FRAMES);
            }
            if (s.state !== state) {
                s.state = state;
                if (state === 'redacted') {
                    // The helper names a verdict the tick saw (screen_locked) when no
                    // frame may follow (SCK stopped the stream).
                    const explicit = (0, frames_1.redactReasonOf)(m['reason']);
                    if (explicit && explicit !== protocol_1.REDACT_STARTING) {
                        this.holdLeft.delete(s.streamId);
                    }
                    s.redactReason =
                        explicit ??
                            ((this.holdLeft.get(s.streamId) ?? 0) > 0
                                ? protocol_1.REDACT_STARTING
                                : (s.redactReason ?? protocol_1.REDACT_POLICY));
                }
                else {
                    delete s.redactReason;
                }
                this.emitStreams();
            }
            else if (state === 'redacted') {
                const nextReason = (0, frames_1.redactReasonOf)(m['reason']);
                if (nextReason && nextReason !== protocol_1.REDACT_STARTING) {
                    this.holdLeft.delete(s.streamId);
                }
                if (nextReason && nextReason !== s.redactReason) {
                    s.redactReason = nextReason;
                    this.emitStreams();
                }
            }
        }
    }
    emitStreams() {
        const live = new Set([...this.streams.values()].map((x) => x.streamId));
        for (const id of [...this.holdLeft.keys()]) {
            if (!live.has(id)) {
                this.holdLeft.delete(id);
            }
        }
        for (const id of [...this.streamWindowIds.keys()]) {
            if (!live.has(id)) {
                this.streamWindowIds.delete(id);
            }
        }
        for (const id of [...this.streamPidGens.keys()]) {
            if (!live.has(id)) {
                this.streamPidGens.delete(id);
            }
        }
        for (const id of [...this.pendingRetargetWindowIds.keys()]) {
            if (!live.has(id)) {
                this.pendingRetargetWindowIds.delete(id);
            }
        }
        for (const id of [...this.ackedBudgets.keys()]) {
            if (!live.has(id)) {
                this.ackedBudgets.delete(id);
            }
        }
        for (const id of [...this.fencedBudgets.keys()]) {
            if (!live.has(id)) {
                this.fencedBudgets.delete(id);
            }
        }
        for (const id of [...this.awaitingStepDownKey]) {
            if (!live.has(id)) {
                this.awaitingStepDownKey.delete(id);
            }
        }
        let prunedRetry = false;
        for (const id of [...this.configureRetries.keys()]) {
            if (!live.has(id)) {
                this.configureRetries.delete(id);
                prunedRetry = true;
            }
        }
        if (prunedRetry) {
            this.syncConfigureRetryTimer();
        }
        try {
            this.sink.onStreams(this.current());
        }
        catch (err) {
            this.log(`[DesktopHost] preview sink failed: ${String(err)}`);
        }
    }
}
exports.PreviewManager = PreviewManager;
/**
 * Expected zero-window helper reply (`"<App> has no window to preview"`).
 * Kept out of the refusal log to avoid benign noise for windowless bound apps;
 * real refusals (policy, mismatch, missing specific `window_id`, TCC) still log.
 */
function isBenignNoWindowPreviewRefusal(r) {
    return (r.error_code === 'ACTION_FAILED' &&
        typeof r.error === 'string' &&
        /\bhas no window to preview\s*$/i.test(r.error));
}
