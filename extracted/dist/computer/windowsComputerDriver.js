"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WindowsComputerSurfaceDriver = exports.WINDOWS_GATED_ELEMENT_OPS = exports.UNSUPPORTED_REASON = exports.WINDOWS_APP_CONFINEMENT_VERSION = void 0;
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
 * - Background ops: bind_app, ax_snapshot, ax_press, ax_set_value, ax_select,
 *   ax_scroll, and window_screenshot (none activates a window, moves the
 *   cursor, or synthesizes HID input). Unsupported background ops (axSetValue
 *   with `confirm`, and axSnapshot with `includeMenubar`) reject with a
 *   ComputerDriverError whose reason is {@link UNSUPPORTED_REASON} before any
 *   helper op is sent.
 * - Foreground and window-coordinate ops: capture (`screenshot`), mouse
 *   (`click`, `double_click`, `triple_click`, `right_click`, `middle_click`,
 *   `move`, `drag` with optional `via` waypoints, `scroll`), key, text
 *   (`type`), focusApp (`focus_app`), clickRef (`click_ref`), and fgRestore
 *   (`fg_restore`). Gated element ops (`WINDOWS_GATED_ELEMENT_OPS`: `ax_press`,
 *   `ax_select`, `ax_set_value`, `click_ref`) and gated foreground input ops
 *   (`mouse` clicks, `key`, `text`) forward P0-1B gate fields when the live
 *   helper advertises `sensitive_gate >= 1` and fail closed with
 *   `GATE_UNSUPPORTED` otherwise; non-click pointer ops (`move`, `drag`,
 *   `scroll`) and element ops outside `WINDOWS_GATED_ELEMENT_OPS` fail closed
 *   with `GATE_UNSUPPORTED`. Background-only pointer/clickRef calls
 *   (`InputOptions.backgroundOnly`) fail closed with `ACTION_NOT_SUPPORTED`
 *   and structured `unsupported` (never silently escalating to foreground),
 *   and window-scoped pointer ops, `clickRef`, and `drag` waypoints fail
 *   closed when the live helper does not advertise `window_coordinates`,
 *   `foreground_step`, or `drag_waypoints`.
 * - Confinement and live capability verification: describe() validates
 *   `confinement_version` (capped at {@link WINDOWS_APP_CONFINEMENT_VERSION}),
 *   `sensitive_gate`, `window_coordinates`, `foreground_step`, `fg_restore`,
 *   and `drag_waypoints` as positive integers and fails closed otherwise.
 *   Non-live idle describes may read `idleProbe` before the helper starts
 *   without mutating live capability caches; execution-time
 *   `describe({live: true})` probes the real binary and updates those caches,
 *   which reset on helper exit.
 * - Single agent: the helper keeps no per-agent queues, refs, or fences, so
 *   this is not a ComputerMultiAgentDriver and abort() fences everything.
 * - Window-mode targets for live preview, AppLock, FgIndicator, and FgStage
 *   (lowercased `.exe` appId for case-safe deduplication in PreviewManager);
 *   no display preview, no resolveApp.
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
const CLICK_REF_TIMEOUT_MS = 25000;
const CAPTURE_TIMEOUT_MS = 15000;
const FG_RESTORE_TIMEOUT_MS = 8000;
/** bind_app may launch the app and wait for its first window. */
const BIND_APP_TIMEOUT_MS = 25000;
const AX_SNAPSHOT_TIMEOUT_MS = 10000;
const AX_ACTION_TIMEOUT_MS = 10000;
const WINDOW_CAPTURE_TIMEOUT_MS = 15000;
const FOCUSED_TIMEOUT_MS = 5000;
/**
 * Element ops that the Windows helper's P0-1B SensitiveGate (cl/1042711069)
 * classifies. Any other element op fails closed via assertNoGate so a future
 * driver op never forwards gate keys the helper rejects with GATE_UNSUPPORTED.
 */
exports.WINDOWS_GATED_ELEMENT_OPS = new Set([
    'ax_press',
    'ax_select',
    'ax_set_value',
    'click_ref',
]);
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
        this.gateSupported = false;
        this.windowCoordinatesSupported = false;
        this.foregroundStepSupported = false;
        this.fgRestoreSupported = false;
        this.dragWaypointsSupported = false;
        /** Host clock (tests). */
        this.now = () => Date.now();
        this.previewTracker = new macComputerDriver_1.PreviewTargetTracker({
            now: () => this.now(),
            // PreviewManager keys window streams case-sensitively on `window:${appId}`;
            // Windows executable names are case-insensitive (e.g. Notepad.exe vs notepad.exe).
            normalizeAppId: (id) => id.toLowerCase(),
            // Windows preview_start currently supports window mode only (no display capture).
            allowDisplay: false,
        });
        if (opts.now) {
            this.now = opts.now;
        }
        helper.onTakeover((ev) => {
            const e = { reason: ev.reason, observedAtMs: ev.observed_at_unix_ms };
            for (const l of [...this.inputListeners]) {
                l(e);
            }
        });
        helper.onReady(() => this.emitExecutor({ state: 'ready' }));
        helper.onExit?.((reason) => {
            this.gateSupported = false;
            this.windowCoordinatesSupported = false;
            this.foregroundStepSupported = false;
            this.fgRestoreSupported = false;
            this.dragWaypointsSupported = false;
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
        const sensitiveGate = positiveInt(p.sensitive_gate) >= 1;
        const windowCoordinates = positiveInt(p.window_coordinates) >= 1;
        const foregroundStep = positiveInt(p.foreground_step) >= 1;
        const fgRestore = positiveInt(p.fg_restore) >= 1;
        const dragWaypoints = positiveInt(p.drag_waypoints) >= 1;
        if (!fromIdle) {
            this.gateSupported = sensitiveGate;
            this.windowCoordinatesSupported = windowCoordinates;
            this.foregroundStepSupported = foregroundStep;
            this.fgRestoreSupported = fgRestore;
            this.dragWaypointsSupported = dragWaypoints;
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
            ...(sensitiveGate ? { sensitiveGate: true } : {}),
            ...(windowCoordinates ? { windowCoordinates: true } : {}),
            ...(foregroundStep ? { foregroundStep: true } : {}),
            ...(fgRestore ? { fgRestore: true } : {}),
            ...(dragWaypoints ? { dragWaypoints: true } : {}),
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
        const canGate = action.type === 'click';
        if (!canGate) {
            this.assertNoGate(o);
        }
        const { op, args } = (0, macComputerDriver_1.mouseOp)(action);
        const extraHoldMs = 'holdMs' in action &&
            typeof action.holdMs === 'number' &&
            Number.isFinite(action.holdMs) &&
            action.holdMs > 0
            ? action.holdMs
            : 0;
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
        if (action.type === 'drag' &&
            action.viaPoints?.length &&
            !this.dragWaypointsSupported) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: drag waypoints (via) are not supported by this Windows desktop helper, so this action was not performed.', { reason: 'ACTION_NOT_SUPPORTED' });
        }
        const r = await this.op(op, {
            ...args,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...(canGate ? (0, macComputerDriver_1.gateArgs)(o) : {}),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS +
            extraHoldMs +
            (canGate && o.gate ? macComputerDriver_1.GATE_EXTRA_TIMEOUT_MS : 0));
        return (0, macComputerDriver_1.mouseOutcomeOf)(r, false);
    }
    async key(keys, o) {
        await this.op('key', {
            keys,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...(0, macComputerDriver_1.gateArgs)(o),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS + (o.gate ? macComputerDriver_1.GATE_EXTRA_TIMEOUT_MS : 0));
    }
    async text(text, o) {
        await this.op('type', {
            text,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...(0, macComputerDriver_1.gateArgs)(o),
            ...this.fgSessionArgs(o),
        }, (0, macComputerDriver_1.typeTimeoutMs)(text) + (o.gate ? macComputerDriver_1.GATE_EXTRA_TIMEOUT_MS : 0));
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
    async clickRef(ref, o) {
        if (o.backgroundOnly === true) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: background click_ref unavailable (unsupported on Windows); try accessibility actions or a distinct background route.', {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: 'NO_AX_ACTION',
                    fallback: 'FOREGROUND_STEP',
                    code: 'bg_input_unavailable',
                    ref,
                },
            });
        }
        if (!this.foregroundStepSupported) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: click_ref is not supported by this Windows desktop helper, so this action was not performed.', { reason: 'ACTION_NOT_SUPPORTED' });
        }
        if (!o.restoreFront) {
            return this.element('click_ref', { ref, ...this.fgSessionArgs(o) }, o, CLICK_REF_TIMEOUT_MS);
        }
        let step;
        const t = await this.element('click_ref', { ref, restore_front: true }, o, CLICK_REF_TIMEOUT_MS + 1000, (r) => {
            step = r;
        });
        const fs = (0, macComputerDriver_1.foregroundStepOf)(step?.['foreground_step']);
        if (fs) {
            t.foregroundStep = fs;
        }
        return t;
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
        if (o.aliasRefs?.length) {
            args['alias_refs'] = o.aliasRefs.slice(0, 4096);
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
        // P0-3B: only an answer for exactly the refs sent (else no diff).
        const al = r['aliases'];
        if (o.aliasRefs?.length &&
            Array.isArray(al) &&
            al.length === Math.min(o.aliasRefs.length, 4096) &&
            al.every((x) => typeof x === 'string' && x.length <= 64)) {
            snap.aliases = al;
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
    axSelect(ref, o) {
        return this.element('ax_select', { ref }, o);
    }
    axScroll(ref, delta, o) {
        return this.element('ax_scroll', { ref, dx: delta.deltaXLines, dy: delta.deltaYLines }, o);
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
    /**
     * P0-1B fail closed: ops not gated in the Windows helper (non-click pointer
     * ops and element ops outside WINDOWS_GATED_ELEMENT_OPS) must never run
     * unchecked.
     */
    assertNoGate(o) {
        if (o.gate) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the Windows desktop helper does not support sensitive-action confirmation for this action, so this action was not performed.', { reason: 'GATE_UNSUPPORTED' });
        }
    }
    /**
     * Whether the running helper honors the P0-1B gate: known from the last live
     * probe; if not, probes the (now started) helper once more.
     */
    async ensureGate() {
        if (!this.gateSupported) {
            try {
                const p = await this.helper.probe();
                this.gateSupported = positiveInt(p.sensitive_gate) >= 1;
            }
            catch (_e) {
                return false;
            }
        }
        return this.gateSupported;
    }
    /** An element action on a ref: resolves with the element's app and frame. */
    async element(op, args, o, timeoutMs = AX_ACTION_TIMEOUT_MS, onResult) {
        const canGate = exports.WINDOWS_GATED_ELEMENT_OPS.has(op);
        if (!canGate) {
            this.assertNoGate(o);
        }
        const r = await this.op(op, {
            ...args,
            ...(0, macComputerDriver_1.policyArgs)(o.policy),
            ...(0, macComputerDriver_1.actorArgs)(o),
            ...(canGate ? (0, macComputerDriver_1.gateArgs)(o) : {}),
        }, timeoutMs + (canGate && o.gate ? macComputerDriver_1.GATE_EXTRA_TIMEOUT_MS : 0));
        onResult?.(r);
        const t = { appId: String(r['bundle_id'] ?? '') };
        const b = (0, macComputerDriver_1.boundsOf)(r['bounds']);
        if (b) {
            t.bounds = b;
        }
        return t;
    }
    /** One helper op; a failed reply becomes the driver error. */
    async op(op, args, timeoutMs) {
        if ((args['gate'] === true || 'expect_fingerprint' in args) &&
            !(await this.ensureGate())) {
            // P0-1B fail closed: a helper that does not advertise sensitive_gate
            // would ignore the gate and run the op unchecked.
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the Windows desktop helper does not support sensitive-action confirmation, so this action was not performed.', { reason: 'GATE_UNSUPPORTED' });
        }
        const r = await this.helper.call(op, args, timeoutMs);
        if (!r.ok) {
            throw (0, macComputerDriver_1.failure)(r);
        }
        if ('gated' in r) {
            // P0-1B: the helper's gate stopped the op; it did not run. Only a call
            // that asked for the gate can get this answer.
            const g = args['gate'] === true ? (0, macComputerDriver_1.gatedOf)(r['gated']) : undefined;
            if (!g) {
                throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the desktop helper answered an unexpected confirmation request');
            }
            throw new driver_1.ComputerGatedError(g);
        }
        this.previewTracker.record(op, args, r);
        return r;
    }
    // ---- preview targets (P3) ----
    /** The preview targets, most recent first. */
    previewTargets() {
        return this.previewTracker.list();
    }
    /** Called whenever the targets change. */
    onPreviewTargets(listener) {
        return this.previewTracker.onChange(listener);
    }
    /** Previews a just-bound app's window (recorded as a bind_app target). */
    notePreviewTarget(appId, o) {
        this.previewTracker.noteBoundApp(appId, o);
    }
    /** Forgets an agent's targets (its lease ended or it was stopped). */
    forgetPreviewTargets(actorId) {
        this.previewTracker.forget(actorId);
    }
    /** Drops preview targets referencing any revoked bundle/exe ID. */
    forgetPreviewTargetsForBundles(revokedBundles, options) {
        return this.previewTracker.forgetForBundles(revokedBundles, options);
    }
}
exports.WindowsComputerSurfaceDriver = WindowsComputerSurfaceDriver;
