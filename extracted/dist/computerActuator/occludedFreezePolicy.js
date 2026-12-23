"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OccludedFreezePolicy = exports.DIRECT_OCCLUDED_FREEZE_REASONS = exports.E1_LATCH_TTL_MS = void 0;
exports.isDirectOccludedFreezeReason = isDirectOccludedFreezeReason;
exports.evaluateOccludedFreezeEscalation = evaluateOccludedFreezeEscalation;
exports.formatOccludedBackgroundStatus = formatOccludedBackgroundStatus;
/**
 * @fileoverview Unified Route-1 un-occlusion escalation policy for
 * `E1_SOURCE_OCCLUDED_FROZEN`.
 *
 * Keeps Layer 2 (`src/computerActuator`) decoupled from `src/desktopHost` via a
 * narrow structural input contract (`OccludedFreezeHealthInput`) and enforces
 * zero app-name/bundle-ID hardcoding:
 * - Escalates to foreground stage ONLY when a live stream has a confirmed,
 *   unexpired `E1_SOURCE_OCCLUDED_FROZEN` latch at `occPct === 100`, the action
 *   did not complete as a pure semantic AX operation, foreground stage is
 *   allowed, and the target is not already foreground.
 * - Never triggers on healthy occluded apps, partially visible windows
 *   (`occPct < 100`), missing/non-finite `occPct`, recycled `CGWindowID`s from
 *   another bundle, or sibling windows of the same bundle.
 */
const appIdCodec_1 = require("../computer/appIdCodec");
/**
 * Fail-safe maximum age (ms) of an `E1_SOURCE_OCCLUDED_FROZEN` latch without a
 * renewal event (helper renews every 10 s during ongoing frozen write ops or
 * sustained occluded dynamic-surface throttling and clears explicitly on
 * recovery, non-live, retarget, pause, or stop).
 */
exports.E1_LATCH_TTL_MS = 15000;
/**
 * Helper `E1_SOURCE_OCCLUDED_FROZEN` reasons that prove a 100%-occluded dynamic
 * window's rendering is passively throttled or FPS-collapsed in background and
 * must auto-escalate active background target-window ops directly to
 * `FOREGROUND_STEP` (`occluded_source_frozen`), even when semantic AX or slow
 * (~0.3-1.5 fps) `bg_first` pixel-diff checks would otherwise succeed.
 */
exports.DIRECT_OCCLUDED_FREEZE_REASONS = new Set([
    'occluded_render_throttled',
    'occluded_fps_collapsed',
]);
/** Returns `true` when `reason` is a direct-escalation occluded render freeze. */
function isDirectOccludedFreezeReason(reason) {
    return (typeof reason === 'string' &&
        exports.DIRECT_OCCLUDED_FREEZE_REASONS.has(reason.trim()));
}
/** Pure Route-1 `E1_SOURCE_OCCLUDED_FROZEN` escalation decision. */
function evaluateOccludedFreezeEscalation(input) {
    if (input.alreadyForeground) {
        return { escalate: false, reason: 'already_foreground' };
    }
    if (!input.foregroundAllowed) {
        return { escalate: false, reason: 'foreground_disallowed' };
    }
    if (input.pureSemanticAxSuccess &&
        !isDirectOccludedFreezeReason(input.reason)) {
        return { escalate: false, reason: 'semantic_ax_succeeded' };
    }
    if (!input.e1Active) {
        return { escalate: false, reason: 'no_e1_freeze' };
    }
    if (!Number.isFinite(input.occPct) || input.occPct < 100) {
        return { escalate: false, reason: 'not_occluded_100pct' };
    }
    return { escalate: true, reason: 'E1_SOURCE_OCCLUDED_FROZEN' };
}
/**
 * Pure: formats truthful background window telemetry so a 100%-occluded window
 * whose live stream is frozen/throttled (`E1_SOURCE_OCCLUDED_FROZEN`) never
 * claims `(background control healthy; stay in background mode)`, even while
 * pure semantic AX actions continue succeeding in background.
 */
function formatOccludedBackgroundStatus(input) {
    if (input.alreadyForeground || !input.windowOccluded100Pct) {
        return undefined;
    }
    const pct = typeof input.occludedPct === 'number' && Number.isFinite(input.occludedPct)
        ? Math.max(0, Math.min(100, Math.round(input.occludedPct)))
        : 100;
    if (pct < 100) {
        return undefined;
    }
    const fpsPart = typeof input.contentFps === 'number' &&
        Number.isFinite(input.contentFps) &&
        input.contentFps >= 0
        ? `, content_fps=${input.contentFps}`
        : '';
    if (input.occludedSourceFrozen) {
        const reasonPart = input.reason ? `, reason=${input.reason}` : '';
        return (`window_occluded_100pct=true, occluded_pct=${pct}%${fpsPart}, ` +
            `stream_health=E1_SOURCE_OCCLUDED_FROZEN${reasonPart} ` +
            '(background rendering frozen while occluded; escalating to foreground)');
    }
    if (fpsPart) {
        return (`window_occluded_100pct=true, occluded_pct=${pct}%${fpsPart} ` +
            '(background control healthy; stay in background mode)');
    }
    return undefined;
}
/**
 * Tracks active per-stream `E1_SOURCE_OCCLUDED_FROZEN` latches fed from helper
 * `stream_health` / `stream_health_reset` and stream lifecycle updates.
 */
class OccludedFreezePolicy {
    constructor(now = () => Date.now()) {
        this.byStream = new Map();
        this.now = now;
    }
    /** Updates or clears the `E1` latch for a stream from a `stream_health` event. */
    noteStreamHealth(ev) {
        this.pruneExpired();
        if (!ev.streamId) {
            return;
        }
        if (ev.code === 'E1_SOURCE_OCCLUDED_FROZEN' && ev.state === 'degraded') {
            const occPct = ev.occPct ?? 0;
            if (!Number.isFinite(occPct) || occPct < 100) {
                this.byStream.delete(ev.streamId);
                return;
            }
            const bundleId = (0, appIdCodec_1.normalizeAppId)(ev.bundleId ?? '');
            if (!bundleId) {
                this.byStream.delete(ev.streamId);
                return;
            }
            const rfps = ev.realChangeFps !== undefined && Number.isFinite(ev.realChangeFps)
                ? Math.max(0, ev.realChangeFps)
                : 0;
            const wid = ev.windowId !== undefined &&
                Number.isFinite(ev.windowId) &&
                ev.windowId > 0
                ? Math.trunc(ev.windowId)
                : 0;
            const reason = typeof ev.reason === 'string' && ev.reason.trim().length > 0
                ? ev.reason
                    .replace(/[^\x20-\x7e]+/g, ' ')
                    .trim()
                    .slice(0, 64)
                : undefined;
            this.byStream.set(ev.streamId, {
                streamId: ev.streamId,
                bundleId,
                windowId: wid,
                occPct: Math.min(100, Math.round(occPct)),
                realChangeFps: rfps,
                ...(reason ? { reason } : {}),
                latchedAtMs: this.now(),
            });
            return;
        }
        // Any HEALTHY or non-E1 transition (e.g. E2_CAPTURE_DROPPED) clears stale E1 state.
        this.byStream.delete(ev.streamId);
    }
    /** Clears the latch for a stream that ended, retargeted, or paused. */
    clearStream(streamId) {
        this.byStream.delete(streamId);
    }
    /** Retains only latches belonging to currently live stream IDs. */
    retainStreams(liveStreamIds) {
        for (const id of [...this.byStream.keys()]) {
            if (!liveStreamIds.has(id)) {
                this.byStream.delete(id);
            }
        }
    }
    /** Clears all latched `E1` state (e.g. on host stop). */
    clearAll() {
        this.byStream.clear();
    }
    /** Clears all latches matching `bundleId` (e.g. once the app is focused to foreground). */
    clearBundle(bundleId) {
        const key = (0, appIdCodec_1.normalizeAppId)(bundleId);
        if (!key) {
            return;
        }
        for (const [id, latch] of [...this.byStream.entries()]) {
            if (latch.bundleId === key) {
                this.byStream.delete(id);
            }
        }
    }
    /** Clears only latches matching `(bundleId, windowId)`, preserving sibling windows. */
    clearWindow(bundleId, windowId) {
        const key = (0, appIdCodec_1.normalizeAppId)(bundleId);
        const wid = Number.isFinite(windowId) && windowId > 0 ? Math.trunc(windowId) : 0;
        if (!key || wid <= 0) {
            return;
        }
        for (const [id, latch] of [...this.byStream.entries()]) {
            if (latch.bundleId === key && latch.windowId === wid) {
                this.byStream.delete(id);
            }
        }
    }
    pruneExpired() {
        const now = this.now();
        for (const [id, latch] of [...this.byStream.entries()]) {
            if (now - latch.latchedAtMs > exports.E1_LATCH_TTL_MS) {
                this.byStream.delete(id);
            }
        }
    }
    /**
     * Returns the active, unexpired `E1` latch matching `(bundleId, windowId)`.
     * Requires a non-empty matching `bundleId` (recycled `CGWindowID` guard) and
     * requires a positive matching `windowId` for window-scoped latches so
     * sibling windows and window-less ref actions never cross-contaminate.
     */
    activeLatch(bundleId, windowId) {
        this.pruneExpired();
        const key = (0, appIdCodec_1.normalizeAppId)(bundleId);
        if (!key) {
            return undefined;
        }
        const wid = windowId !== undefined && Number.isFinite(windowId) && windowId > 0
            ? Math.trunc(windowId)
            : 0;
        for (const latch of this.byStream.values()) {
            if (latch.bundleId !== key) {
                continue;
            }
            if (latch.windowId > 0) {
                if (wid > 0 && latch.windowId === wid) {
                    return latch;
                }
                continue;
            }
            if (wid === 0) {
                return latch;
            }
        }
        return undefined;
    }
    /**
     * Returns the active, unexpired direct-escalation `E1_SOURCE_OCCLUDED_FROZEN`
     * latch (`occluded_render_throttled` or `occluded_fps_collapsed`, `occPct >= 100`)
     * for `(bundleId, windowId)` when not already running in foreground.
     *
     * - When `windowId > 0`, requires an exact `(bundleId, windowId)` match so
     *   sibling windows never cross-contaminate.
     * - When `windowId` is omitted/`0` and `allowSingleWindowFallback` is `true`,
     *   matches a single unambiguous latched window for `bundleId` and fails
     *   closed (`undefined`) if multiple distinct windows of `bundleId` are latched.
     */
    activeDirectLatch(bundleId, windowId, opts) {
        if (opts?.alreadyForeground) {
            return undefined;
        }
        const hasExplicitWindow = windowId !== undefined && Number.isFinite(windowId) && windowId > 0;
        const direct = this.activeLatch(bundleId, windowId);
        if (direct) {
            return Number.isFinite(direct.occPct) &&
                direct.occPct >= 100 &&
                isDirectOccludedFreezeReason(direct.reason)
                ? direct
                : undefined;
        }
        if (hasExplicitWindow || opts?.allowSingleWindowFallback !== true) {
            return undefined;
        }
        const key = (0, appIdCodec_1.normalizeAppId)(bundleId);
        if (!key) {
            return undefined;
        }
        let matched;
        let matchedWid = 0;
        for (const candidate of this.byStream.values()) {
            if (candidate.bundleId !== key ||
                !Number.isFinite(candidate.occPct) ||
                candidate.occPct < 100) {
                continue;
            }
            if (!isDirectOccludedFreezeReason(candidate.reason)) {
                continue;
            }
            if (!matched) {
                matched = candidate;
                matchedWid = candidate.windowId;
            }
            else if (candidate.windowId !== matchedWid) {
                return undefined;
            }
        }
        return matched;
    }
    /** Evaluates Route-1 un-occlusion escalation for a target `(bundleId, windowId)`. */
    evaluate(q) {
        const latch = this.activeLatch(q.bundleId, q.windowId);
        return evaluateOccludedFreezeEscalation({
            occPct: latch?.occPct ?? 0,
            e1Active: latch !== undefined,
            pureSemanticAxSuccess: q.pureSemanticAxSuccess,
            foregroundAllowed: q.foregroundAllowed,
            alreadyForeground: q.alreadyForeground,
            ...(latch?.reason ? { reason: latch.reason } : {}),
        });
    }
}
exports.OccludedFreezePolicy = OccludedFreezePolicy;
