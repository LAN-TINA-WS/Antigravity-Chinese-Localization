"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OccludedFreezePolicy = exports.E1_LATCH_TTL_MS = void 0;
exports.evaluateOccludedFreezeEscalation = evaluateOccludedFreezeEscalation;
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
 * renewal event (helper renews every 10 s during ongoing frozen write ops and
 * clears explicitly on recovery, non-live, retarget, pause, or stop).
 */
exports.E1_LATCH_TTL_MS = 15000;
/** Pure Route-1 `E1_SOURCE_OCCLUDED_FROZEN` escalation decision. */
function evaluateOccludedFreezeEscalation(input) {
    if (input.alreadyForeground) {
        return { escalate: false, reason: 'already_foreground' };
    }
    if (!input.foregroundAllowed) {
        return { escalate: false, reason: 'foreground_disallowed' };
    }
    if (input.pureSemanticAxSuccess) {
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
            this.byStream.set(ev.streamId, {
                streamId: ev.streamId,
                bundleId,
                windowId: wid,
                occPct: Math.min(100, Math.round(occPct)),
                realChangeFps: rfps,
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
    /** Evaluates Route-1 un-occlusion escalation for a target `(bundleId, windowId)`. */
    evaluate(q) {
        const latch = this.activeLatch(q.bundleId, q.windowId);
        return evaluateOccludedFreezeEscalation({
            occPct: latch?.occPct ?? 0,
            e1Active: latch !== undefined,
            pureSemanticAxSuccess: q.pureSemanticAxSuccess,
            foregroundAllowed: q.foregroundAllowed,
            alreadyForeground: q.alreadyForeground,
        });
    }
}
exports.OccludedFreezePolicy = OccludedFreezePolicy;
