"use strict";
/**
 * @fileoverview The macOS grants as the computer actuator last reported them,
 * so the permission card never shows a grant the actuator lacks.
 *
 * The LS gates computer use on the grants in the actuator's Hello
 * (MacComputerSurfaceDriver.describe()):
 * - once the desktop helper has started, its own live read (AXIsProcessTrusted,
 *   CGPreflightScreenCaptureAccess in the running `serve`), which sees a
 *   grant removed in System Settings while the Hub runs;
 * - before that, the Hub main process's read (idleProbe.ts), which can't see
 *   a removed Screen Recording grant: Electron caches
 *   getMediaAccessStatus('screen') for the Hub's lifetime.
 *
 * The card used to show only the Hub's read, so after a grant was removed it
 * said "Allowed" and offered to continue while the LS refused with
 * PERMISSION_MISSING. It now shows what the Hello carries: the helper's live
 * read while the helper reports one; otherwise the Hub's read, minus any
 * grant the helper reported missing in this run and hasn't reported back
 * (the Hub's cached "granted" isn't evidence it came back). Accessibility,
 * whose Hub read updates live, is also back when the Hub's read goes from
 * missing to granted after the helper's report.
 *
 * Each helper report starts a new generation. An idle Hello is stamped with
 * the generation it started in (idleProbe's probe can still be running when
 * the helper starts): one from before the latest report changes nothing and
 * carries the helper's read.
 *
 * Nothing here reads TCC: callers pass the reads in. In particular nothing
 * runs a TCC check in a fresh process (idleProbe.ts explains why).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActuatorGrants = void 0;
class ActuatorGrants {
    constructor() {
        /** Grants the helper reported missing and hasn't reported back since. */
        this.missing = { accessibility: false, screenRecording: false };
        /** Bumped by each helper report (noteLive). */
        this.gen = 0;
    }
    /** A Hello with the running helper's own read. */
    noteLive(g) {
        const live = {
            accessibility: g.accessibility === true,
            screenRecording: g.screenRecording === true,
        };
        this.missing = {
            accessibility: !live.accessibility,
            screenRecording: !live.screenRecording,
        };
        this.live = live;
        // A Hub read from before this report is no evidence of a change after it.
        this.lastHubAccessibility = undefined;
        this.gen++;
    }
    /** The current generation: stamp an idle Hello with it when it starts. */
    generation() {
        return this.gen;
    }
    /**
     * A Hello without the helper's read (it hasn't started): the grants it
     * should carry for the Hub's read `hub`. `since` is the generation the
     * Hello started in (default: now); one started before the latest helper
     * report is stale: it changes nothing and gets what the card shows.
     */
    idle(hub, since = this.gen) {
        if (since !== this.gen) {
            return this.card(hub);
        }
        this.live = undefined;
        return this.withHeld(hub);
    }
    /** What the card shows for the Hub's read `hub` (see the fileoverview). */
    card(hub) {
        return this.live ? { ...this.live } : this.withHeld(hub);
    }
    withHeld(hub) {
        const accessibility = hub.accessibility === true;
        const screenRecording = hub.screenRecording === true;
        if (this.lastHubAccessibility === false && accessibility) {
            this.missing.accessibility = false;
        }
        this.lastHubAccessibility = accessibility;
        return {
            accessibility: accessibility && !this.missing.accessibility,
            screenRecording: screenRecording && !this.missing.screenRecording,
        };
    }
}
exports.ActuatorGrants = ActuatorGrants;
