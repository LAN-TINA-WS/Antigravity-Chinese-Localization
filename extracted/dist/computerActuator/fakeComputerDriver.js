"use strict";
/**
 * @fileoverview Scriptable in-memory ComputerSurfaceDrivers for tests of the
 * computer action layer and of hosts that use it: a foreground-only surface
 * and one with the background capability. Framework-free (no jasmine or
 * vitest APIs), so any test runner can use them.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.FakeBackgroundComputerDriver = exports.FAKE_BOUND = exports.FAKE_WINDOW = exports.FakeComputerDriver = exports.FAKE_FOCUSED = exports.FAKE_PNG = exports.FAKE_DISPLAY = void 0;
const appIdCodec_1 = require("../computer/appIdCodec");
const computerOps_1 = require("./computerOps");
const driver_1 = require("./driver");
/** The main display the fake reports unless a test changes it. */
exports.FAKE_DISPLAY = {
    displayId: 3,
    widthPoints: 1512,
    heightPoints: 982,
    widthPixels: 3024,
    heightPixels: 1964,
    scaleFactor: 2,
};
/** The PNG signature the fake captures return. */
exports.FAKE_PNG = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
/** The frontmost app the fake reports. */
exports.FAKE_FOCUSED = {
    appName: 'TextEdit',
    appId: 'com.apple.TextEdit',
    pid: 42,
    windowTitle: 'Untitled',
};
const META_OPS = new Set([
    'describe',
    'screenshot',
    'focused',
    'arm_takeover',
    'abort',
    'clear_abort',
    'resolve_apps',
]);
/**
 * Records every call under the op names of the AGY Hub's helper protocol
 * (`click`, `double_click`, `right_click`, `move`, `drag`, `scroll`, `key`,
 * `type`, `focus_app`, `screenshot`, ...). A test can fail an op
 * (`failures`), override the capture (`nextCapture`), run code when an op
 * starts (`hooks`), or hold one op until the next abort (`gateOp`).
 */
class FakeComputerDriver {
    constructor() {
        this.surfaceId = 'computer-fake';
        this.calls = [];
        this.display = { ...exports.FAKE_DISPLAY };
        this.permissions = { accessibility: true, screenCapture: true };
        /** The confinement level `describe` reports. */
        this.confinement = 2;
        /** Ops that throw this error instead of succeeding. */
        this.failures = {};
        this.hooks = {};
        /** If set, this op blocks until abort(), then fails with USER_TAKEOVER. */
        this.gateOp = '';
        /**
         * P0-1B: ops the fake's Layer 1 gate stops (by op name) when a call asks
         * for the gate; `force` gates any gated call with `forceGated`. An
         * expect_fingerprint call runs only if it matches `liveFingerprint[op]`
         * (default: the gated op's own fingerprint).
         */
        this.gated = {};
        /** P0-1B: the surface honors the gate (describe's sensitiveGate). */
        this.sensitiveGate = true;
        /** Background keys (describe's backgroundKeys, AX_KEY). */
        this.backgroundKeys = false;
        /** Background Unicode typing (describe's backgroundType, AX_TYPE). */
        this.backgroundType = false;
        /** The ladder: describe's unsupportedReasons and foregroundStep. */
        this.unsupportedReasons = false;
        this.foregroundStep = false;
        /** describe's windowCoordinates (window_id on pointer actions). */
        this.windowCoordinates = false;
        /** describe's backgroundWindowPointer (background window-scoped pointer ops). */
        this.backgroundWindowPointer = false;
        /** describe's backgroundPointerBatch (deferred background pointer batching). */
        this.backgroundPointerBatch = false;
        /** Foreground batch restores (describe's fgRestore, fgRestore()). */
        this.fgRestoreOn = false;
        /** Whether fgRestore honors `keepStage: true` when `fgRestoreOn` is true. */
        this.fgRestoreKeepStage = true;
        /** DRAG intermediate waypoints (describe's dragWaypoints). */
        this.dragWaypoints = false;
        /** Extended window pointer ops (describe's extendedWindowPointer). */
        this.extendedWindowPointer = false;
        /** Background file opening (describe's backgroundOpenFile, OPEN_FILE). */
        this.backgroundOpenFile = false;
        /** Read-only pre-consent batch app lookup (describe's appPrecheck). */
        this.appPrecheck = false;
        /** Table for `resolveApps`: lowercased trimmed query -> resolution entry. */
        this.resolveAppsTable = {};
        /** Non-denied running `.regular` app candidates for `not_found` lookups. */
        this.runningAppCandidates = [];
        /** Background menu-bar invocation (describe's axMenu, MENU / app.menu). */
        this.axMenuCap = false;
        /** Number of non-blocking {@link prewarm} calls received. */
        this.prewarmCalls = 0;
        /** Whether {@link dispose} was called. */
        this.disposed = false;
        /** What fgRestore answers (the default: restored). */
        this.fgRestoreResult = {
            app: 'com.apple.TextEdit',
            restoredFront: true,
            restoredBundleId: 'com.apple.Terminal',
            skipped: '',
        };
        this.liveFingerprint = {};
        /** The gate mode of every gated call, in order (op, mode). */
        this.gateCalls = [];
        this.armed = false;
        this.fenced = false;
        /** The actor every call carried, in call order (absent: none). */
        this.actors = [];
        this.inputListeners = new Set();
        this.executorListeners = new Set();
        this.capabilityListeners = new Set();
        this.windowBoundsListeners = new Set();
        /** Optional live global mouse outcomes per op (e.g. click, drag, scroll). */
        this.mouseOutcomes = {};
    }
    async describe() {
        this.record('describe', {});
        if (this.describeError) {
            const err = this.describeError;
            this.describeError = undefined;
            throw err;
        }
        return {
            mainDisplay: { ...this.display },
            permissions: { ...this.permissions },
            osVersion: 'macOS 15.8.1',
            executorVersion: '0.1.0',
            appConfinementVersion: this.confinement,
            sensitiveGate: this.sensitiveGate,
            ...(this.backgroundKeys ? { backgroundKeys: true } : {}),
            ...(this.backgroundType ? { backgroundType: true } : {}),
            ...(this.unsupportedReasons ? { unsupportedReasons: true } : {}),
            ...(this.foregroundStep ? { foregroundStep: true } : {}),
            ...(this.windowCoordinates ? { windowCoordinates: true } : {}),
            ...(this.backgroundWindowPointer ? { backgroundWindowPointer: true } : {}),
            ...(this.backgroundPointerBatch ? { backgroundPointerBatch: true } : {}),
            ...(this.fgRestoreOn ? { fgRestore: true } : {}),
            ...(this.fgRestoreOn && this.fgRestoreKeepStage
                ? { fgRestoreKeepStage: true }
                : {}),
            ...(this.dragWaypoints ? { dragWaypoints: true } : {}),
            ...(this.extendedWindowPointer ? { extendedWindowPointer: true } : {}),
            ...(this.backgroundOpenFile ? { backgroundOpenFile: true } : {}),
            ...(this.appPrecheck ? { appPrecheck: true } : {}),
            ...(this.axMenuCap ? { axMenu: true } : {}),
        };
    }
    prewarm() {
        if (!this.disposed) {
            this.prewarmCalls++;
        }
    }
    dispose() {
        this.disposed = true;
    }
    async capture(o) {
        this.noteActor('screenshot', o);
        await this.run('screenshot', {
            maxLongEdgePx: o.maxLongEdgePx,
            policy: o.policy,
        });
        const shot = {
            png: exports.FAKE_PNG,
            widthPx: 1440,
            heightPx: 935,
            display: { ...this.display },
            focused: exports.FAKE_FOCUSED,
            ...this.nextCapture,
        };
        this.nextCapture = undefined;
        return shot;
    }
    async mouse(action, o) {
        let op = action.type;
        if (action.type === 'click') {
            if (action.button === 'right') {
                op = 'right_click';
            }
            else if (action.button === 'middle') {
                op = 'middle_click';
            }
            else if (action.clickCount === 3) {
                op = 'triple_click';
            }
            else if (action.clickCount === 2) {
                op = 'double_click';
            }
            else {
                op = 'click';
            }
        }
        this.noteActor(op, o);
        this.checkGate(op, o);
        await this.run(op, {
            ...action,
            policy: o.policy,
            ...(o.fgSession ? { fgSession: o.fgSession } : {}),
            ...(o.backgroundOnly ? { backgroundOnly: true } : {}),
            ...(o.forceForeground ? { forceForeground: true } : {}),
            ...(o.batchVerify ? { batchVerify: o.batchVerify } : {}),
        });
        return this.mouseOutcomes[op];
    }
    async key(keys, o) {
        this.noteActor('key', o);
        this.checkGate('key', o);
        await this.run('key', {
            keys,
            policy: o.policy,
            ...(o.fgSession ? { fgSession: o.fgSession } : {}),
        });
    }
    async text(text, o) {
        this.noteActor('type', o);
        this.checkGate('type', o);
        await this.run('type', {
            text,
            policy: o.policy,
            ...(o.fgSession ? { fgSession: o.fgSession } : {}),
        });
    }
    async focusApp(app, o) {
        this.noteActor('focus_app', o ?? {});
        await this.run('focus_app', {
            app,
            ...(o?.fgSession ? { fgSession: o.fgSession } : {}),
            ...(o?.noLaunch ? { noLaunch: true } : {}),
            ...(o?.windowId ? { windowId: o.windowId } : {}),
        });
        return { appId: app.includes('.') ? app : exports.FAKE_FOCUSED.appId };
    }
    async fgRestore(session, o) {
        if (!this.fgRestoreOn || (o?.keepStage && !this.fgRestoreKeepStage)) {
            return undefined;
        }
        this.noteActor('fg_restore', o ?? {});
        this.record('fg_restore', {
            session,
            ...(o?.teardown ? { teardown: true } : {}),
            ...(o?.keepStage ? { keepStage: true } : {}),
        });
        return { ...this.fgRestoreResult };
    }
    async focused() {
        this.record('focused', {});
        return { ...exports.FAKE_FOCUSED, appName: 'Finder' };
    }
    multiAgent() {
        return false;
    }
    abort(o) {
        this.record('abort', o?.actorId ? { actorId: o.actorId } : {});
        if (!o?.actorId) {
            this.fenced = true;
        }
        this.releaseGate?.();
    }
    async clearAbort(o) {
        this.record('clear_abort', o?.actorId ? { actorId: o.actorId } : {});
        if (!o?.actorId) {
            this.fenced = false;
        }
    }
    setTakeoverArmed(armed) {
        this.record('arm_takeover', { armed });
        this.armed = armed;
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
    onCapabilityChange(listener) {
        this.capabilityListeners.add(listener);
        return () => {
            this.capabilityListeners.delete(listener);
        };
    }
    emitCapabilityChange() {
        for (const l of [...this.capabilityListeners]) {
            l();
        }
    }
    onWindowBoundsChange(listener) {
        this.windowBoundsListeners.add(listener);
        return () => {
            this.windowBoundsListeners.delete(listener);
        };
    }
    emitWindowBoundsChange(ev) {
        for (const l of [...this.windowBoundsListeners]) {
            l(ev);
        }
    }
    /** Simulates real user input (the surface fences itself first). */
    fireUserInput(reason = 'hid_input') {
        this.fenced = true;
        for (const l of [...this.inputListeners]) {
            l({ reason, observedAtMs: 1 });
        }
    }
    /** Simulates the executor exiting (and, with `ready`, coming back). */
    fireExecutor(e) {
        for (const l of [...this.executorListeners]) {
            l(e);
        }
    }
    /** The input ops in call order (no describe/capture/fence/arming). */
    inputOps() {
        return this.calls.map((c) => c.op).filter((op) => !META_OPS.has(op));
    }
    /** The args of the first call of `op`. */
    argsOf(op) {
        const c = this.calls.find((x) => x.op === op);
        if (!c) {
            throw new Error(`no ${op} call`);
        }
        return c.args;
    }
    /** P0-1B: the fake's gate (see `gated`); throws when it stops the op. */
    checkGate(op, o) {
        const g = o.gate;
        if (!g) {
            return;
        }
        if (!this.sensitiveGate) {
            // Like the Mac driver with an older helper: refused, never run.
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the desktop helper is too old to check sensitive actions', { reason: 'GATE_UNSUPPORTED' });
        }
        this.gateCalls.push({ op, gate: g });
        if ('expectFingerprint' in g) {
            const live = this.liveFingerprint[op] ??
                this.gated[op]?.fingerprint ??
                this.forceGated?.fingerprint;
            if (live !== g.expectFingerprint) {
                throw new driver_1.ComputerDriverError('SCREEN_CHANGED', 'SCREEN_CHANGED: what the user approved changed on screen');
            }
            return;
        }
        const l1 = this.gated[op];
        const l2 = g.force ? this.forceGated : undefined;
        const knownL2Cats = new Set([
            'delete',
            'send',
            'purchase',
            'share',
            'auth',
            'other',
        ]);
        const rawCat = (g.force?.category ?? '').trim().toLowerCase();
        const l2ExplicitOther = rawCat === '' || rawCat === 'other';
        const isFgStep = rawCat === 'foreground';
        const l2Cat = isFgStep
            ? 'foreground'
            : knownL2Cats.has(rawCat)
                ? rawCat
                : 'other';
        const resolvedL2 = l2 === undefined
            ? undefined
            : {
                ...l2,
                category: l2Cat,
                tier: 'hard',
                ruleId: isFgStep ? 'fg.step' : l2.ruleId,
            };
        let hit;
        if (l1 !== undefined) {
            if (g.hardOnly && !l1.secureField && l1.tier === 'standard') {
                hit =
                    resolvedL2 !== undefined && l2Cat !== l1.category && !l2ExplicitOther
                        ? { ...resolvedL2, fingerprint: l1.fingerprint }
                        : undefined;
            }
            else {
                hit = l1;
            }
        }
        else if (resolvedL2 !== undefined && !(g.hardOnly && l2ExplicitOther)) {
            hit = resolvedL2;
        }
        if (hit) {
            throw new driver_1.ComputerGatedError({
                ...hit,
            });
        }
    }
    noteActor(op, o) {
        this.actors.push(o?.actor ? { op, actor: { ...o.actor } } : { op });
    }
    record(op, args) {
        this.calls.push({ op, args });
    }
    async run(op, args) {
        this.record(op, args);
        this.hooks[op]?.();
        if (op === this.gateOp) {
            await new Promise((r) => {
                this.releaseGate = r;
            });
            throw new driver_1.ComputerDriverError('USER_TAKEOVER', 'aborted');
        }
        const err = this.failures[op];
        if (err) {
            throw err;
        }
    }
}
exports.FakeComputerDriver = FakeComputerDriver;
/** The window the background fake binds, snapshots and captures. */
exports.FAKE_WINDOW = {
    windowId: 77,
    title: 'Untitled',
    x: 100,
    y: 80,
    widthPoints: 800,
    heightPoints: 600,
    scaleFactor: 2,
};
/** The app the background fake binds. */
exports.FAKE_BOUND = {
    appId: 'com.apple.TextEdit',
    appName: 'TextEdit',
    pid: 42,
};
/**
 * A FakeComputerDriver with the background capability (confinement level 3).
 * Records `bind_app`, `ax_snapshot`, `ax_press`, `ax_set_value`, `ax_select`,
 * `ax_scroll` and `window_screenshot`; `failures` can fail any of them (e.g.
 * STALE_REF).
 */
class FakeBackgroundComputerDriver extends FakeComputerDriver {
    constructor() {
        super(...arguments);
        this.confinement = 3;
        /** Whether it reports per-agent state (`multiAgent()`). */
        this.multi = true;
        /** notePreviewTarget calls, in order (not in `calls`: no surface op). */
        this.previewTargets = [];
        /** P0-3B: alias_refs each snapshot was asked for, and the answers. */
        this.aliasRefsSeen = [];
        /** P0-3B: whether each ax_snapshot asked to pin the model baseline slot. */
        this.pinBaselineSeen = [];
        this.aliasMap = {};
        this.snapshotTruncated = false;
        /** The text the next snapshots return. */
        this.snapshotText = 's1:e1 AXWindow "Untitled"\n  s1:e2 AXTextArea value=""';
        /** The app element actions report as the element's owner. */
        this.elementAppId = exports.FAKE_BOUND.appId;
        /** The window frame element actions report (undefined: unknown). */
        this.elementWindowBounds = undefined;
        /** The frame element actions report (undefined: the surface doesn't know). */
        this.elementBounds = {
            x: 120,
            y: 200,
            width: 80,
            height: 24,
        };
        this.window = { ...exports.FAKE_WINDOW };
        this.flushBgPointerBatch = async () => ({ flushed: false });
        /** Default window details returned by {@link openFile}. */
        this.openFileWindow = {
            windowId: exports.FAKE_BOUND.pid > 0 ? 101 : 0,
            windowTitle: 'Untitled',
        };
        /** Display names resolveApp knows (bundle ids resolve to themselves). */
        this.appNames = {
            textedit: exports.FAKE_BOUND.appId,
            calculator: 'com.apple.calculator',
        };
    }
    multiAgent() {
        return this.multi;
    }
    async bindApp(app, o) {
        this.noteActor('bind_app', o);
        await this.run('bind_app', {
            app,
            ...(o?.blockedAppIds?.length
                ? { blockedAppIds: [...o.blockedAppIds] }
                : {}),
        });
        return { ...exports.FAKE_BOUND };
    }
    async openFile(app, filePath, o) {
        this.noteActor('open_file', o);
        const resolved = (0, computerOps_1.isFinderAppSpec)(app)
            ? computerOps_1.FINDER_BUNDLE_ID
            : app.includes('.')
                ? app
                : (this.appNames[app.toLowerCase()] ?? exports.FAKE_BOUND.appId);
        if (o.blockedAppIds?.some((id) => id.toLowerCase() === resolved.toLowerCase())) {
            throw new driver_1.ComputerDriverError('APP_BLOCKED_BY_USER', `APP_BLOCKED_BY_USER: ${resolved} is blocked by user policy`, { appId: resolved });
        }
        if (!o.policy.allowedAppIds.some((id) => id.toLowerCase() === resolved.toLowerCase())) {
            throw new driver_1.ComputerDriverError('APP_NOT_ALLOWED', `APP_NOT_ALLOWED: ${resolved} is not allowed in this conversation`, { appId: resolved });
        }
        await this.run('open_file', {
            app,
            filePath,
            policy: o.policy,
            ...(o.blockedAppIds?.length ? { blockedAppIds: [...o.blockedAppIds] } : {}),
        });
        const appName = resolved === exports.FAKE_BOUND.appId
            ? exports.FAKE_BOUND.appName
            : resolved.toLowerCase() === 'com.apple.finder'
                ? 'Finder'
                : (0, appIdCodec_1.formatAppIdLabel)(app) || app;
        return {
            appId: resolved,
            appName,
            pid: exports.FAKE_BOUND.pid,
            windowId: this.openFileWindow.windowId,
            windowTitle: this.openFileWindow.windowTitle,
        };
    }
    async axMenu(app, menuPath, o) {
        this.noteActor('ax_menu', o);
        const resolved = (0, computerOps_1.isFinderAppSpec)(app)
            ? computerOps_1.FINDER_BUNDLE_ID
            : app.includes('.')
                ? app
                : (this.appNames[app.toLowerCase()] ?? exports.FAKE_BOUND.appId);
        if (o.blockedAppIds?.some((id) => id.toLowerCase() === resolved.toLowerCase())) {
            throw new driver_1.ComputerDriverError('APP_BLOCKED_BY_USER', `APP_BLOCKED_BY_USER: ${resolved} is blocked by user policy`, { appId: resolved });
        }
        if (!o.policy.allowedAppIds.some((id) => id.toLowerCase() === resolved.toLowerCase())) {
            throw new driver_1.ComputerDriverError('APP_NOT_ALLOWED', `APP_NOT_ALLOWED: ${resolved} is not allowed in this conversation`, { appId: resolved });
        }
        const path = menuPath.map((s) => s.trim());
        await this.run('ax_menu', {
            app,
            menuPath: path,
            policy: o.policy,
            ...(o.gate ? { gate: o.gate } : {}),
            ...(o.blockedAppIds?.length ? { blockedAppIds: [...o.blockedAppIds] } : {}),
        });
        this.checkGate('ax_menu', o);
        return {
            appId: resolved,
            selected: path[path.length - 1] ?? '',
            path,
        };
    }
    notePreviewTarget(appId, o) {
        this.previewTargets.push({
            appId,
            allowedAppIds: [...o.policy.allowedAppIds],
            ...(o.actor ? { actorId: o.actor.id } : {}),
        });
    }
    async axSnapshot(o) {
        const args = {
            appId: o.appId,
            includeMenubar: o.includeMenubar === true,
            policy: o.policy,
        };
        if (o.windowId !== undefined) {
            args.windowId = o.windowId;
        }
        if (o.aliasRefs) {
            this.aliasRefsSeen.push([...o.aliasRefs]);
        }
        this.pinBaselineSeen.push(o.pinBaseline === true);
        this.noteActor('ax_snapshot', o);
        await this.run('ax_snapshot', args);
        return {
            text: this.snapshotText,
            epoch: 1,
            nodeCount: this.snapshotText.split('\n').length,
            truncated: this.snapshotTruncated,
            targetWindow: { ...this.window },
            appId: this.resolve(o.appId),
            ...(o.aliasRefs?.length
                ? { aliases: o.aliasRefs.map((r) => this.aliasMap[r] ?? '') }
                : {}),
        };
    }
    async axPress(ref, o) {
        this.noteActor('ax_press', o);
        this.checkGate('ax_press', o);
        await this.run('ax_press', { ref, policy: o.policy });
        return this.target();
    }
    async resolveApp(app) {
        this.record('resolve_app', { app });
        if ((0, computerOps_1.isFinderAppSpec)(app)) {
            return computerOps_1.FINDER_BUNDLE_ID;
        }
        return app.includes('.') ? app : this.appNames[app.toLowerCase()];
    }
    async resolveApps(apps, o) {
        this.record('resolve_apps', {
            apps: [...apps],
            ...(o?.blockedAppIds ? { blockedAppIds: [...o.blockedAppIds] } : {}),
        });
        const blocked = new Set((o?.blockedAppIds ?? []).map((b) => b.toLowerCase()));
        let sawNotFound = false;
        const resolvedApps = apps.map((query) => {
            const hit = this.resolveAppsTable[query.trim().toLowerCase()];
            if (!hit) {
                sawNotFound = true;
                return {
                    query,
                    status: 'not_found',
                    bundleId: '',
                    appName: '',
                };
            }
            const bundleId = hit.bundleId ?? '';
            const status = hit.status === 'found' &&
                bundleId &&
                blocked.has(bundleId.toLowerCase())
                ? 'blocked_by_user'
                : hit.status;
            if (status === 'not_found') {
                sawNotFound = true;
            }
            return {
                query,
                status,
                bundleId: status === 'not_found' ? '' : bundleId,
                appName: status === 'not_found' ? '' : (hit.appName ?? ''),
            };
        });
        const allowCands = o?.includeRunningCandidates === true;
        const consented = o?.consentedBundleIds !== undefined
            ? new Set(o.consentedBundleIds.map((b) => b.toLowerCase()))
            : undefined;
        const runningCandidates = sawNotFound && allowCands
            ? this.runningAppCandidates
                .filter((c) => !blocked.has(c.bundleId.toLowerCase()) &&
                (consented === undefined ||
                    consented.has(c.bundleId.toLowerCase())))
                .slice(0, 5)
            : [];
        return { resolvedApps, runningCandidates };
    }
    async clickRef(ref, o) {
        this.noteActor('click_ref', o);
        this.checkGate('click_ref', o);
        await this.run('click_ref', {
            ref,
            policy: o.policy,
            ...(o.restoreFront ? { restoreFront: true } : {}),
            ...(o.fgSession ? { fgSession: o.fgSession } : {}),
        });
        const t = this.target();
        return o.restoreFront
            ? {
                ...t,
                foregroundStep: {
                    app: t.appId,
                    restoredFront: true,
                    restoredBundleId: 'com.apple.Terminal',
                    skipped: '',
                },
            }
            : t;
    }
    async axSetValue(ref, text, o) {
        this.noteActor('ax_set_value', o);
        this.checkGate('ax_set_value', o);
        await this.run('ax_set_value', {
            ref,
            text,
            confirm: o.confirm === true,
            policy: o.policy,
        });
        return this.target();
    }
    async axSelect(ref, o) {
        this.noteActor('ax_select', o);
        this.checkGate('ax_select', o);
        await this.run('ax_select', { ref, policy: o.policy });
        return this.target();
    }
    async axKey(ref, keys, o) {
        this.noteActor('ax_key', o);
        this.checkGate('ax_key', o);
        const args = { ref, keys, policy: o.policy };
        if (o.app !== undefined) {
            args['app'] = o.app;
        }
        if (o.windowId !== undefined) {
            args['windowId'] = o.windowId;
        }
        await this.run('ax_key', args);
        return this.target();
    }
    async axType(text, o) {
        this.noteActor('ax_type', o);
        this.checkGate('ax_type', o);
        await this.run('ax_type', {
            text,
            ...(o.ref ? { ref: o.ref } : {}),
            ...(o.app ? { app: o.app } : {}),
            ...(o.windowId ? { windowId: o.windowId } : {}),
            policy: o.policy,
        });
        return o.ref ? this.target() : { appId: this.resolve(o.app ?? '') };
    }
    async axScroll(ref, delta, o) {
        this.noteActor('ax_scroll', o);
        await this.run('ax_scroll', { ref, ...delta, policy: o.policy });
        return this.target();
    }
    async windowScreenshot(o) {
        const args = {
            appId: o.appId,
            maxLongEdgePx: o.maxLongEdgePx,
            policy: o.policy,
        };
        if (o.windowId !== undefined) {
            args.windowId = o.windowId;
        }
        this.noteActor('window_screenshot', o);
        await this.run('window_screenshot', args);
        return {
            png: exports.FAKE_PNG,
            widthPx: 1600,
            heightPx: 1200,
            targetWindow: { ...this.window },
            appId: this.resolve(o.appId),
        };
    }
    /** What element actions resolve with. */
    target() {
        const t = { appId: this.elementAppId };
        if (this.elementBounds) {
            t.bounds = { ...this.elementBounds };
        }
        if (this.elementWindowBounds) {
            t.windowBounds = { ...this.elementWindowBounds };
        }
        return t;
    }
    /** A bundle id as is; a display name as the bound app's id. */
    resolve(app) {
        return app.includes('.') ? app : exports.FAKE_BOUND.appId;
    }
}
exports.FakeBackgroundComputerDriver = FakeBackgroundComputerDriver;
