"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WindowsComputerSurfaceDriver = exports.UNSUPPORTED_REASON = exports.WINDOWS_APP_CONFINEMENT_VERSION = void 0;
const driver_1 = require("../computerActuator/driver");
const macComputerDriver_1 = require("./macComputerDriver");
/**
 * The AGY Hub's Windows computer surface (Layer 3 of the computer actuator):
 * the vendored ComputerSurfaceDriver contract on top of the Windows desktop
 * helper (`agy-desktop-helper.exe`, a C++ prototype that speaks the Swift
 * helper's JSON-lines protocol; desktopHelper.ts supervises it).
 *
 * It is much less than the Mac surface, and says so instead of pretending:
 *
 * - Background only. The helper has bind_app, ax_snapshot, ax_press,
 *   ax_set_value and window_screenshot, none of which activates a window,
 *   moves the cursor or synthesizes input. Every other primitive of the
 *   contract (display capture, mouse, key, text, focusApp, axSelect,
 *   axScroll, and `confirm` on axSetValue) rejects with a
 *   ComputerDriverError whose reason is {@link UNSUPPORTED_REASON}; gated
 *   calls (`InputOptions.gate`) fail closed with `GATE_UNSUPPORTED`; no helper
 *   op is sent for any of them.
 * - No confinement. The helper enforces no deny list, no per-call allowed
 *   apps and no browser page policy, so describe() reports
 *   `appConfinementVersion: 0` ({@link WINDOWS_APP_CONFINEMENT_VERSION}),
 *   whatever a helper probe claims. Layer 2 sends no input to a level-0
 *   surface: every batch is answered CONFINEMENT_OUTDATED. So today this
 *   surface registers, describes itself and can be stopped, and nothing
 *   else; the background methods below are reached only once the helper
 *   enforces the policy and that constant is raised with it.
 * - Single agent: the helper keeps no per-agent queues, refs or fences, so
 *   this is not a ComputerMultiAgentDriver and abort() fences everything.
 * - No live preview targets, no clickRef, no resolveApp.
 *
 * Units: the helper reports physical pixels with scale_factor 1 under the
 * macOS field names, so "points" here are pixels. App ids are executable
 * names (e.g. `notepad.exe`).
 *
 * Kept free of Electron imports so it can be unit tested.
 */
/**
 * The app-confinement level this surface reports. 0 ("none") until the
 * Windows helper enforces the deny list, the per-call allowed apps and the
 * browser page policy before it touches an app. Raise it only together with
 * that enforcement.
 */
exports.WINDOWS_APP_CONFINEMENT_VERSION = 0;
/** The `reason` of every primitive the Windows helper doesn't have. */
exports.UNSUPPORTED_REASON = 'UNSUPPORTED_ON_WINDOWS';
/** bind_app may launch the app and wait for its first window. */
const BIND_APP_TIMEOUT_MS = 25000;
const AX_SNAPSHOT_TIMEOUT_MS = 10000;
const AX_ACTION_TIMEOUT_MS = 10000;
const WINDOW_CAPTURE_TIMEOUT_MS = 15000;
const FOCUSED_TIMEOUT_MS = 5000;
/** The error for a primitive the Windows helper doesn't have. */
function unsupported(what) {
    return new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: ${what} is not supported on Windows yet. The Windows desktop helper only works on apps in the background (bind an app, read its accessibility snapshot, press an element, set a value, capture a window). Report this to the parent agent.`, { reason: exports.UNSUPPORTED_REASON });
}
/** See the file overview. */
class WindowsComputerSurfaceDriver {
    constructor(helper, 
    /** The actuator_id (e.g. a persisted "desktop-<sha8>"). */
    surfaceId, opts = {}) {
        this.helper = helper;
        this.surfaceId = surfaceId;
        this.opts = opts;
        this.inputListeners = new Set();
        this.executorListeners = new Set();
        helper.onTakeover((ev) => {
            const e = { reason: ev.reason, observedAtMs: ev.observed_at_unix_ms };
            for (const l of [...this.inputListeners]) {
                l(e);
            }
        });
        helper.onReady(() => this.emitExecutor({ state: 'ready' }));
        helper.onExit?.((reason) => this.emitExecutor({ state: 'exited', reason }));
    }
    async describe() {
        const idle = this.opts.idleProbe;
        // As on macOS: idle answers only for a helper that never started.
        const p = idle && this.helper.running === false && this.helper.started !== true
            ? await idle()
            : await this.helper.probe();
        return {
            mainDisplay: (0, macComputerDriver_1.geometryOf)(p.geometry),
            permissions: {
                // The helper's "grants": UI Automation is available; capture needs
                // no grant on Windows.
                accessibility: p.grants.accessibility,
                screenCapture: p.grants.screen_recording,
            },
            osVersion: p.os_version,
            executorVersion: p.helper_version,
            // Never the probe's confinement_version: see the constant.
            appConfinementVersion: exports.WINDOWS_APP_CONFINEMENT_VERSION,
        };
    }
    // ---- foreground: the helper has none of it ----
    async capture(_o) {
        throw unsupported('capturing the whole display');
    }
    async mouse(_action, _o) {
        throw unsupported('pointer input (click, move, drag, scroll)');
    }
    async key(_keys, _o) {
        throw unsupported('key presses');
    }
    async text(_text, _o) {
        throw unsupported('typing into the focused element');
    }
    async focusApp(_app, _o) {
        throw unsupported('bringing an app to the foreground');
    }
    /** Read-only: the foreground app, which the helper never changes. */
    async focused() {
        const r = await this.helper.call('focused', {}, FOCUSED_TIMEOUT_MS);
        return r.ok
            ? (0, macComputerDriver_1.focusedOf)(r['focused'])
            : undefined;
    }
    // ---- background (ComputerBackgroundDriver) ----
    async bindApp(app, o) {
        const r = await this.op('bind_app', { app, ...(0, macComputerDriver_1.actorArgs)(o) }, BIND_APP_TIMEOUT_MS);
        const appId = String(r['resolved_bundle_id'] ?? '');
        return {
            appId,
            // The helper has no display name: the executable name stands in.
            appName: String(r['app_name'] ?? appId),
            pid: Number(r['pid'] ?? 0),
        };
    }
    async axSnapshot(o) {
        if (o.includeMenubar) {
            // Windows apps have no separate menu bar tree: a window's menu is
            // part of its snapshot. Refuse rather than silently ignore the ask.
            throw unsupported('a separate menu bar snapshot (include_menubar)');
        }
        const args = {
            app: o.appId,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
        };
        if (o.windowId !== undefined) {
            args['window_id'] = o.windowId;
        }
        if (o.interactiveOnly) {
            args['interactive_only'] = true;
        }
        if (o.maxDepth !== undefined) {
            args['max_depth'] = o.maxDepth;
        }
        if (o.maxNodes !== undefined) {
            args['max_nodes'] = o.maxNodes;
        }
        const r = await this.op('ax_snapshot', args, AX_SNAPSHOT_TIMEOUT_MS);
        const snap = {
            text: String(r['text'] ?? ''),
            epoch: Number(r['epoch'] ?? 0),
            nodeCount: Number(r['node_count'] ?? 0),
            truncated: r['truncated'] === true,
        };
        if (r['window']) {
            snap.targetWindow = (0, macComputerDriver_1.windowOf)(r['window']);
        }
        if (typeof r['bundle_id'] === 'string' && r['bundle_id']) {
            snap.appId = r['bundle_id'];
        }
        return snap;
    }
    axPress(ref, o) {
        return this.element('ax_press', { ref }, o);
    }
    async axSetValue(ref, text, o) {
        if (o.confirm) {
            // Checked before the value is written: a set without its confirm
            // would leave the app half way.
            throw unsupported('confirming a value after setting it (confirm)');
        }
        return this.element('ax_set_value', { ref, text }, o);
    }
    async axSelect(_ref, _o) {
        throw unsupported('selecting an element (ax_select)');
    }
    async axScroll(_ref, _delta, _o) {
        throw unsupported('scrolling an element (ax_scroll)');
    }
    async windowScreenshot(o) {
        const args = {
            app: o.appId,
            max_long_edge_px: o.maxLongEdgePx,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
        };
        if (o.windowId !== undefined) {
            args['window_id'] = o.windowId;
        }
        const r = await this.op('window_screenshot', args, WINDOW_CAPTURE_TIMEOUT_MS);
        const shot = {
            png: new Uint8Array(Buffer.from(String(r['png_b64'] ?? ''), 'base64')),
            widthPx: Number(r['width_px'] ?? 0),
            heightPx: Number(r['height_px'] ?? 0),
            targetWindow: (0, macComputerDriver_1.windowOf)(r['window']),
        };
        // No browserPages: the helper judges no pages.
        if (typeof r['bundle_id'] === 'string' && r['bundle_id']) {
            shot.appId = r['bundle_id'];
        }
        return shot;
    }
    // ---- fence, arming, events ----
    abort(_o) {
        // A helper that isn't running has nothing to stop: never start one just
        // to abort (as on macOS).
        if (this.helper.running === false) {
            return;
        }
        // The helper has one fence for everything, whichever agent was named,
        // which the contract allows ("fences everything, which is safe").
        void this.helper.call('abort', {});
    }
    async clearAbort(_o) {
        if (this.helper.running === false) {
            return;
        }
        await this.helper.call('clear_abort', {});
    }
    setTakeoverArmed(armed) {
        // A helper that isn't running starts disarmed; arming starts it.
        if (!armed && this.helper.running === false) {
            return;
        }
        void this.helper.call('arm_takeover', { armed });
    }
    onUserInput(listener) {
        this.inputListeners.add(listener);
        return () => {
            this.inputListeners.delete(listener);
        };
    }
    onExecutorEvent(listener) {
        this.executorListeners.add(listener);
        return () => {
            this.executorListeners.delete(listener);
        };
    }
    emitExecutor(e) {
        for (const l of [...this.executorListeners]) {
            l(e);
        }
    }
    /** An element action on a ref: resolves with the element's app and frame. */
    async element(op, args, o) {
        if (o.gate) {
            // P0-1B fail closed: the Windows helper does not support the
            // sensitive-action gate, so a gated call must never run unchecked.
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the Windows desktop helper does not support sensitive-action confirmation, so this action was not performed.', { reason: 'GATE_UNSUPPORTED' });
        }
        const r = await this.op(op, { ...args, ...(0, macComputerDriver_1.policyArgs)(o.policy), ...(0, macComputerDriver_1.actorArgs)(o) }, AX_ACTION_TIMEOUT_MS);
        const t = { appId: String(r['bundle_id'] ?? '') };
        const b = (0, macComputerDriver_1.boundsOf)(r['bounds']);
        if (b) {
            t.bounds = b;
        }
        return t;
    }
    /** One helper op; a failed reply becomes the driver error. */
    async op(op, args, timeoutMs) {
        const r = await this.helper.call(op, args, timeoutMs);
        if (!r.ok) {
            throw (0, macComputerDriver_1.failure)(r);
        }
        return r;
    }
}
exports.WindowsComputerSurfaceDriver = WindowsComputerSurfaceDriver;
