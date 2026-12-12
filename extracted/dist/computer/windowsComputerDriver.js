"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WindowsComputerSurfaceDriver = exports.UNSUPPORTED_REASON = exports.WINDOWS_APP_CONFINEMENT_VERSION = void 0;
const driver_1 = require("../computerActuator/driver");
const macComputerDriver_1 = require("./macComputerDriver");
/**
 * The AGY Hub's Windows computer surface (Layer 3 of the computer actuator):
 * implements the vendored ComputerSurfaceDriver and ComputerBackgroundDriver
 * contracts on top of the Windows desktop helper (`agy-desktop-helper.exe`,
 * speaking the Swift helper's JSON-lines protocol; desktopHelper.ts supervises
 * it).
 *
 * Capabilities and fail-closed boundaries:
 *
 * - Background ops: bind_app, ax_snapshot, ax_press, ax_set_value, and
 *   window_screenshot (none activates a window, moves the cursor, or
 *   synthesizes HID input). Unsupported background ops (axSelect, axScroll,
 *   axSetValue with `confirm`, and axSnapshot with `includeMenubar`) reject
 *   with a ComputerDriverError whose reason is {@link UNSUPPORTED_REASON}
 *   before any helper op is sent.
 * - Foreground and window-coordinate ops: capture (`screenshot`), mouse
 *   (`click`, `double_click`, `right_click`, `move`, `drag`, `scroll`), key,
 *   text (`type`), focusApp (`focus_app`), and fgRestore (`fg_restore`).
 *   Gated calls (`InputOptions.gate`) fail closed with `GATE_UNSUPPORTED`,
 *   background-only pointer calls (`InputOptions.backgroundOnly`) fail closed
 *   with `ACTION_NOT_SUPPORTED` and structured `unsupported` (never silently
 *   escalating to foreground), and window-scoped pointer ops fail closed when
 *   the live helper does not advertise `window_coordinates`.
 * - Confinement and live capability verification: describe() validates
 *   `confinement_version` (capped at {@link WINDOWS_APP_CONFINEMENT_VERSION}),
 *   `window_coordinates`, and `fg_restore` as positive integers and fails
 *   closed otherwise. Non-live idle describes may read `idleProbe` before the
 *   helper starts without mutating live capability caches; execution-time
 *   `describe({live: true})` probes the real binary and updates those caches,
 *   which reset on helper exit.
 * - Single agent: the helper keeps no per-agent queues, refs, or fences, so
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
 * Maximum app-confinement level this surface reports. Each probe's
 * `confinement_version` is validated as a positive integer and capped at this
 * version; missing or invalid values fail closed to 0.
 */
exports.WINDOWS_APP_CONFINEMENT_VERSION = 3;
/** The `reason` of every primitive the Windows helper doesn't have. */
exports.UNSUPPORTED_REASON = 'UNSUPPORTED_ON_WINDOWS';
const INPUT_TIMEOUT_MS = 10000;
const FOCUS_APP_TIMEOUT_MS = 25000;
const CAPTURE_TIMEOUT_MS = 15000;
const FG_RESTORE_TIMEOUT_MS = 8000;
/** bind_app may launch the app and wait for its first window. */
const BIND_APP_TIMEOUT_MS = 25000;
const AX_SNAPSHOT_TIMEOUT_MS = 10000;
const AX_ACTION_TIMEOUT_MS = 10000;
const WINDOW_CAPTURE_TIMEOUT_MS = 15000;
const FOCUSED_TIMEOUT_MS = 5000;
/** Returns `v` when it is a positive integer, or 0 otherwise. */
function positiveInt(v) {
    return typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : 0;
}
/** The error for a primitive the Windows helper doesn't have. */
function unsupported(what) {
    return new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: ${what} is not supported on Windows yet.`, { reason: exports.UNSUPPORTED_REASON });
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
        this.windowCoordinatesSupported = false;
        this.fgRestoreSupported = false;
        helper.onTakeover((ev) => {
            const e = { reason: ev.reason, observedAtMs: ev.observed_at_unix_ms };
            for (const l of [...this.inputListeners]) {
                l(e);
            }
        });
        helper.onReady(() => this.emitExecutor({ state: 'ready' }));
        helper.onExit?.((reason) => {
            this.windowCoordinatesSupported = false;
            this.fgRestoreSupported = false;
            this.emitExecutor({ state: 'exited', reason });
        });
    }
    async describe(o) {
        const idle = this.opts.idleProbe;
        // Idle answers only for non-live describes of a helper that never started:
        // execution-time `live: true` probes the real binary so a synthetic idle
        // probe can never let an outdated helper accept the first batch.
        const fromIdle = !o?.live &&
            !!idle &&
            this.helper.running === false &&
            this.helper.started !== true;
        const p = fromIdle ? await idle() : await this.helper.probe();
        const windowCoordinates = positiveInt(p.window_coordinates) >= 1;
        const fgRestore = positiveInt(p.fg_restore) >= 1;
        if (!fromIdle) {
            this.windowCoordinatesSupported = windowCoordinates;
            this.fgRestoreSupported = fgRestore;
        }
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
            appConfinementVersion: Math.min(positiveInt(p.confinement_version), exports.WINDOWS_APP_CONFINEMENT_VERSION),
            ...(windowCoordinates ? { windowCoordinates: true } : {}),
            ...(fgRestore ? { fgRestore: true } : {}),
        };
    }
    // ---- foreground ----
    async capture(o) {
        const r = await this.op('screenshot', {
            max_long_edge_px: o.maxLongEdgePx,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
        }, CAPTURE_TIMEOUT_MS);
        const g = r['geometry'];
        const offDisplay = r['window_off_display'];
        return {
            png: new Uint8Array(Buffer.from(String(r['png_b64'] ?? ''), 'base64')),
            widthPx: Number(r['width_px'] ?? 0),
            heightPx: Number(r['height_px'] ?? 0),
            display: g ? (0, macComputerDriver_1.geometryOf)(g) : undefined,
            focused: (0, macComputerDriver_1.focusedOf)(r['focused']),
            windowOffDisplay: typeof offDisplay === 'string' && offDisplay ? offDisplay : undefined,
        };
    }
    async mouse(action, o) {
        this.assertNoGate(o);
        const { op, args } = (0, macComputerDriver_1.mouseOp)(action);
        if (o.backgroundOnly === true) {
            // Windows has no background window pointer route: fail closed rather than
            // escalating a background-only pointer op into foreground input.
            throw new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: background ${op} unavailable (unsupported on Windows); try accessibility actions or a distinct background route.`, {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: 'NO_AX_ACTION',
                    fallback: 'FOREGROUND_STEP',
                    code: 'bg_input_unavailable',
                    ref: '',
                },
            });
        }
        if (action.window && !this.windowCoordinatesSupported) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: window-scoped ${op} is not supported by this Windows desktop helper, so this action was not performed.`, { reason: 'ACTION_NOT_SUPPORTED' });
        }
        const r = await this.op(op, {
            ...args,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS);
        return (0, macComputerDriver_1.mouseOutcomeOf)(r, false);
    }
    async key(keys, o) {
        this.assertNoGate(o);
        await this.op('key', {
            keys,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS);
    }
    async text(text, o) {
        this.assertNoGate(o);
        await this.op('type', {
            text,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...this.fgSessionArgs(o),
        }, (0, macComputerDriver_1.typeTimeoutMs)(text));
    }
    async focusApp(app, o) {
        const wid = positiveInt(o?.windowId);
        const r = await this.op('focus_app', {
            app,
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...this.fgSessionArgs(o),
            ...(o?.noLaunch ? { no_launch: true } : {}),
            ...(wid ? { window_id: wid } : {}),
        }, FOCUS_APP_TIMEOUT_MS);
        return { appId: String(r['resolved_bundle_id'] ?? '') };
    }
    /** fg_session for a helper that restores foreground batches. */
    fgSessionArgs(o) {
        return this.fgRestoreSupported && o?.fgSession
            ? { fg_session: o.fgSession }
            : {};
    }
    async fgRestore(session, o) {
        if (!this.fgRestoreSupported || !session || this.helper.running === false) {
            return undefined;
        }
        // Bypass op(): cleanup runs after a Stop too (where the helper reports
        // skipped: 'fenced'), and restore failures never fail the caller.
        const r = await this.helper.call('fg_restore', { fg_session: session, ...(0, macComputerDriver_1.actorArgs)(o) }, FG_RESTORE_TIMEOUT_MS);
        return r.ok ? (0, macComputerDriver_1.foregroundStepOf)(r['foreground_step']) : undefined;
    }
    /** Read-only: the foreground app. */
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
    /** P0-1B fail closed: gated calls must never run unchecked on Windows. */
    assertNoGate(o) {
        if (o.gate) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the Windows desktop helper does not support sensitive-action confirmation, so this action was not performed.', { reason: 'GATE_UNSUPPORTED' });
        }
    }
    /** An element action on a ref: resolves with the element's app and frame. */
    async element(op, args, o) {
        this.assertNoGate(o);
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
