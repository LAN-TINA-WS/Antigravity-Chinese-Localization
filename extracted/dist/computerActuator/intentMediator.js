"use strict";
/**
 * @fileoverview Pure-background intent RPC router for `script_contract_version = 2`
 * (#16934 "Computer Use Two-Mode API").
 *
 * Maps the exact 13 orthogonal BG intent verbs onto the existing Layer 2
 * `exec(ComputerAction, meta)` path with `foreground: false`. Never emits
 * `FOCUS_APP`, `SCREENSHOT`, `CLICK_REF`, `TYPE`, `KEY`, display-scoped pointer
 * ops, `clickRef: true`, or `forceForeground: true`, and never steals focus or
 * cursor. OS/key policy and per-call failure classification live in
 * `./intentPolicy` (re-exported here for callers).
 *
 * Platform-free: zero Electron or Node built-in imports.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntentRpcRouter = exports.sanitizeWireText = exports.sanitizeOpRoute = exports.sanitizeFailedOp = exports.sanitizeAttemptedRoutes = exports.outcomeForStatus = exports.isIntentHardStopCode = exports.isBackgroundOnlyApp = exports.hostOsFromVersion = exports.classifyIntentKeyCombo = exports.WINDOWS_BG_KEY_ALLOWLIST = exports.MAX_TYPE_SEGMENTS = exports.MAX_TARGET_BYTES = exports.MAX_OP_ROUTE_BYTES = exports.MAX_OP_METHOD_BYTES = exports.MAX_INTENT_WAIT_MS = exports.MAX_FAILED_OP_MESSAGE_BYTES = exports.MAX_FAILED_OP_ERROR_CODE_BYTES = exports.MAX_FAILED_OP_ATTEMPTED_ROUTES = exports.MAX_APP_ID_BYTES = exports.INTENT_METHOD_SET = exports.DARWIN_XCODE_BG_KEY_ALLOWLIST = exports.DARWIN_BG_KEY_ALLOWLIST = void 0;
const computer_payload_pb_1 = require("../proto/computer_payload_pb");
const computerOps_1 = require("./computerOps");
const intentPolicy_1 = require("./intentPolicy");
const intentFacade_1 = require("./intentFacade");
const parkedOps_1 = require("./parkedOps");
const intentPolicy_2 = require("./intentPolicy");
var intentPolicy_3 = require("./intentPolicy");
Object.defineProperty(exports, "DARWIN_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentPolicy_3.DARWIN_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "DARWIN_XCODE_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentPolicy_3.DARWIN_XCODE_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "INTENT_METHOD_SET", { enumerable: true, get: function () { return intentPolicy_3.INTENT_METHOD_SET; } });
Object.defineProperty(exports, "MAX_APP_ID_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_APP_ID_BYTES; } });
Object.defineProperty(exports, "MAX_FAILED_OP_ATTEMPTED_ROUTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_FAILED_OP_ATTEMPTED_ROUTES; } });
Object.defineProperty(exports, "MAX_FAILED_OP_ERROR_CODE_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_FAILED_OP_ERROR_CODE_BYTES; } });
Object.defineProperty(exports, "MAX_FAILED_OP_MESSAGE_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_FAILED_OP_MESSAGE_BYTES; } });
Object.defineProperty(exports, "MAX_INTENT_WAIT_MS", { enumerable: true, get: function () { return intentPolicy_3.MAX_INTENT_WAIT_MS; } });
Object.defineProperty(exports, "MAX_OP_METHOD_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_OP_METHOD_BYTES; } });
Object.defineProperty(exports, "MAX_OP_ROUTE_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_OP_ROUTE_BYTES; } });
Object.defineProperty(exports, "MAX_TARGET_BYTES", { enumerable: true, get: function () { return intentPolicy_3.MAX_TARGET_BYTES; } });
Object.defineProperty(exports, "MAX_TYPE_SEGMENTS", { enumerable: true, get: function () { return intentPolicy_3.MAX_TYPE_SEGMENTS; } });
Object.defineProperty(exports, "WINDOWS_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentPolicy_3.WINDOWS_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "classifyIntentKeyCombo", { enumerable: true, get: function () { return intentPolicy_3.classifyIntentKeyCombo; } });
Object.defineProperty(exports, "hostOsFromVersion", { enumerable: true, get: function () { return intentPolicy_3.hostOsFromVersion; } });
Object.defineProperty(exports, "isBackgroundOnlyApp", { enumerable: true, get: function () { return intentPolicy_3.isBackgroundOnlyApp; } });
Object.defineProperty(exports, "isIntentHardStopCode", { enumerable: true, get: function () { return intentPolicy_3.isIntentHardStopCode; } });
Object.defineProperty(exports, "outcomeForStatus", { enumerable: true, get: function () { return intentPolicy_3.outcomeForStatus; } });
Object.defineProperty(exports, "sanitizeAttemptedRoutes", { enumerable: true, get: function () { return intentPolicy_3.sanitizeAttemptedRoutes; } });
Object.defineProperty(exports, "sanitizeFailedOp", { enumerable: true, get: function () { return intentPolicy_3.sanitizeFailedOp; } });
Object.defineProperty(exports, "sanitizeOpRoute", { enumerable: true, get: function () { return intentPolicy_3.sanitizeOpRoute; } });
Object.defineProperty(exports, "sanitizeWireText", { enumerable: true, get: function () { return intentPolicy_3.sanitizeWireText; } });
const MAX_REF_CACHE = 8000;
const MAX_WINDOW_GEOM_CACHE = 32;
/**
 * Canonical roles eligible for `cmd+a` + `delete`/`ax_type` fallback when
 * `ax_set_value` fails on `app.type(..., {replace: true})`. `AXSearchField`
 * maps to `'textfield'` (`AXSecureTextField` is refused earlier as `secure`),
 * and non-editable `AXPopUpButton` (mapped to `'combobox'`) is excluded at the
 * call site so `cmd+a` cannot wipe an enclosing editor via the responder chain.
 */
const SELECT_ALL_FALLBACK_ROLES = new Set([
    'textfield',
    'textarea',
    'document',
    'combobox',
]);
/** Per-script pure-BG intent router (`contractVersion = 2`). */
class IntentRpcRouter {
    constructor() {
        this.refCache = new Map();
        this.windowGeoms = [];
        this.invalidatedWindowShotApps = new Set();
    }
    async handle(method, params, host) {
        if (host.opts.foreground) {
            const msg = 'ACTION_NOT_SUPPORTED: pure-background intent calls cannot run with foreground: true';
            host.recordFailedOp({
                seq: 0,
                method: intentPolicy_2.INTENT_METHOD_SET.has(method) ? method : 'script',
                app: '',
                target: '',
                errorCode: 'ACTION_NOT_SUPPORTED',
                message: msg,
                line: 0,
                attemptedRoutes: [],
            });
            return { kill: { code: 'ACTION_NOT_SUPPORTED', message: msg } };
        }
        if (!intentPolicy_2.INTENT_METHOD_SET.has(method)) {
            const msg = 'PROTOCOL_VIOLATION: unknown script call';
            host.recordFailedOp({
                seq: 0,
                method: 'script',
                app: '',
                target: '',
                errorCode: 'PROTOCOL_VIOLATION',
                message: msg,
                line: 0,
                attemptedRoutes: [],
            });
            return { kill: { code: 'PROTOCOL_VIOLATION', message: msg } };
        }
        const verb = method;
        const p = params && typeof params === 'object' && !Array.isArray(params)
            ? params
            : {};
        if (verb === 'observe') {
            const over = host.checkAxSnapshotBudget();
            if (over) {
                this.notePreOpKill(host, verb, over);
                return over;
            }
        }
        const read = verb === 'open'
            ? typeof p['app'] === 'string' && host.isBound(p['app'])
            : intentPolicy_2.INTENT_READ_METHODS.has(verb);
        host.setCallContext('', '', read);
        const budgetErr = host.chargeOp(read);
        if (budgetErr) {
            this.notePreOpKill(host, verb, budgetErr);
            return budgetErr;
        }
        const ctx = new intentPolicy_2.IntentCallContext(host, verb, read);
        try {
            return await this.dispatch(verb, p, ctx);
        }
        catch (err) {
            if (err instanceof intentPolicy_2.InvalidArg) {
                return ctx.failCatchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ${verb}: ${err.message}`);
            }
            throw err;
        }
    }
    notePreOpKill(host, method, ans) {
        if ('kill' in ans) {
            host.recordFailedOp({
                seq: 0,
                method,
                app: '',
                target: '',
                errorCode: ans.kill.code,
                message: ans.kill.message,
                line: 0,
                attemptedRoutes: [],
            });
        }
    }
    rememberSnapshot(appId, windowId, text, geom, hostOs = 'unknown') {
        if (geom &&
            geom.windowId > 0 &&
            geom.widthPoints > 0 &&
            geom.heightPoints > 0) {
            this.rememberGeom(appId, geom, 'ax', hostOs);
        }
        if (!text) {
            return;
        }
        const parsed = (0, intentFacade_1.parseAxTree)(text);
        for (const node of parsed.nodes) {
            if (this.refCache.has(node.ref)) {
                this.refCache.delete(node.ref);
            }
            else if (this.refCache.size >= MAX_REF_CACHE) {
                const oldest = this.refCache.keys().next().value;
                if (oldest !== undefined) {
                    this.refCache.delete(oldest);
                }
            }
            this.refCache.set(node.ref, {
                appId,
                windowId,
                role: node.role,
                rawRole: node.rawRole,
                ...(node.bounds ? { bounds: node.bounds } : {}),
                ...(node.disabled ? { disabled: true } : {}),
                ...(node.secure ? { secure: true } : {}),
                ...(node.readonly ? { readonly: true } : {}),
            });
        }
    }
    rememberGeom(appId, geom, source = 'ax', hostOs = 'unknown') {
        if (!appId ||
            !(geom.windowId > 0) ||
            !(geom.widthPoints > 0) ||
            !(geom.heightPoints > 0)) {
            return;
        }
        const appKey = appId.toLowerCase();
        this.invalidatedWindowShotApps.delete(appKey);
        const idx = this.windowGeoms.findIndex((e) => e.appKey === appKey && e.geom.windowId === geom.windowId);
        if (idx >= 0) {
            const existing = this.windowGeoms[idx];
            this.windowGeoms.splice(idx, 1);
            // On Windows, keep verified DWM screenshot bounds over non-visual AX
            // GetWindowRect bounds during the cut window (1 px bg_pointer tolerance).
            if (hostOs === 'windows' &&
                source === 'ax' &&
                existing.source === 'screenshot') {
                this.windowGeoms.unshift(existing);
                return;
            }
        }
        this.windowGeoms.unshift({ appKey, geom: { ...geom }, source });
        if (this.windowGeoms.length > MAX_WINDOW_GEOM_CACHE) {
            this.windowGeoms.length = MAX_WINDOW_GEOM_CACHE;
        }
    }
    invalidateWindowGeomsForApp(appId) {
        const appKey = appId?.trim().toLowerCase();
        if (!appKey) {
            return;
        }
        this.invalidatedWindowShotApps.add(appKey);
        for (let i = this.windowGeoms.length - 1; i >= 0; i--) {
            if (this.windowGeoms[i]?.appKey === appKey) {
                this.windowGeoms.splice(i, 1);
            }
        }
    }
    /**
     * Returns `false` when an intent verb will deterministically stay non-UI or
     * reject pre-dispatch (e.g. `app.focus()` without a target or `app.key()`
     * with a `NEEDS_FOREGROUND` / denied / invalid chord) so Stage Mode never
     * swaps or resizes a window for a rejected call.
     */
    shouldPromoteStickyIntentVerb(verb, app, p, ctx) {
        if (verb === 'open' || verb === 'observe') {
            return false;
        }
        if (verb === 'openFile') {
            const filePath = typeof p['path'] === 'string' ? p['path'] : '';
            if ((0, computerOps_1.isSystemSettingsOpenFileSpec)(app, filePath)) {
                return false;
            }
            if ((0, computerOps_1.isFinderAppSpec)(app) &&
                !(filePath.endsWith('/') ||
                    ctx.host.opts.stickyFgCurrentBundle?.()?.toLowerCase() ===
                        'com.apple.finder')) {
                return false;
            }
            return true;
        }
        if (verb === 'focus') {
            if (p['target'] === undefined || p['target'] === null) {
                return false;
            }
            try {
                const target = (0, intentPolicy_2.parseTarget)(p['target'], 'target');
                (0, intentPolicy_2.optWinId)(p['windowId'], false);
                if (target.ref &&
                    !this.peekRefMetaForApp(target.ref, app, ctx.host).ok) {
                    return false;
                }
                return true;
            }
            catch {
                return false;
            }
        }
        if (verb === 'key') {
            try {
                const target = p['target'] === undefined || p['target'] === null
                    ? undefined
                    : (0, intentPolicy_2.parseTarget)(p['target'], 'target');
                (0, intentPolicy_2.optWinId)(p['windowId'], false);
                let cls = (0, intentPolicy_2.classifyIntentKeyCombo)(p['combo'], ctx.host.hostOs);
                if (cls.kind === 'invalid' || cls.kind === 'denied') {
                    return false;
                }
                const refRes = this.peekRefMetaForApp(target?.ref, app, ctx.host);
                if (!refRes.ok) {
                    return false;
                }
                const allowed = ctx.host.opts.allowedAppIds;
                const allowXcodeKeys = ctx.host.allowXcodeKeys() &&
                    (0, intentPolicy_2.isXcodeApp)(app) &&
                    (!target?.ref ||
                        refRes.meta !== undefined ||
                        (allowed.length > 0 && allowed.every(intentPolicy_2.isXcodeApp)));
                if (allowXcodeKeys && cls.kind === 'needs_foreground') {
                    cls = (0, intentPolicy_2.classifyIntentKeyCombo)(p['combo'], ctx.host.hostOs, {
                        allowXcodeKeys: true,
                    });
                }
                if (cls.kind !== 'bg_allowed') {
                    return false;
                }
                return (0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundKeys);
            }
            catch {
                return false;
            }
        }
        return true;
    }
    getRefMeta(ref, host, app) {
        const meta = this.refCache.get(ref) ?? host.lookupRef?.(ref);
        if (app !== undefined &&
            meta?.appId &&
            meta.appId.toLowerCase() !== app.toLowerCase()) {
            return undefined;
        }
        return meta;
    }
    /** Side-effect-free ref check for sticky-FG promotion predicates (never mutates error counters). */
    peekRefMetaForApp(ref, app, host) {
        if (!ref) {
            return { ok: true, meta: undefined };
        }
        const meta = this.getRefMeta(ref, host);
        if (meta?.secure) {
            return { ok: false };
        }
        if (meta?.appId && meta.appId.toLowerCase() !== app.toLowerCase()) {
            return { ok: false };
        }
        return { ok: true, meta };
    }
    secureRefusal(ctx) {
        return ctx.failKill('SECURE_FIELD', 'SECURE_FIELD: target is a password field; refusing action');
    }
    requireRefMeta(ref, app, ctx) {
        if (!ref) {
            return { meta: undefined };
        }
        const meta = this.getRefMeta(ref, ctx.host);
        if (meta?.secure) {
            return { answer: this.secureRefusal(ctx) };
        }
        if (meta?.appId && meta.appId.toLowerCase() !== app.toLowerCase()) {
            return {
                answer: ctx.failCatchable('INVALID_ARGUMENT', `INVALID_ARGUMENT: ref ${ref} belongs to ${meta.appId}, not ${app}`),
            };
        }
        return { meta };
    }
    getWindowGeom(appId, windowId, host) {
        const appKey = appId.toLowerCase();
        const entry = this.windowGeoms.find((e) => e.appKey === appKey &&
            (windowId === undefined || e.geom.windowId === windowId));
        if (entry) {
            if (host.hostOs === 'windows' && entry.source === 'ax') {
                return host.opts.windowShot?.(appId, entry.geom.windowId) ?? entry.geom;
            }
            return entry.geom;
        }
        if (this.invalidatedWindowShotApps.has(appKey)) {
            return undefined;
        }
        return host.opts.windowShot?.(appId, windowId);
    }
    async dispatch(verb, p, ctx) {
        const T = computer_payload_pb_1.ComputerActionType;
        if (verb === 'wait') {
            const ms = (0, intentPolicy_2.needInt)(p['ms'], 'ms', 0, intentPolicy_2.MAX_INTENT_WAIT_MS);
            ctx.setTarget('', `${ms}ms`);
            const step = await ctx.exec('wait', 'sleep', (0, intentPolicy_2.mk)({ type: T.WAIT, waitMs: ms }), false);
            if (step.kind === 'abort') {
                return step.answer;
            }
            if (step.kind === 'fail') {
                return ctx.finishFailure(step.failure, 'wait');
            }
            return ctx.ok('', 'wait', { status: 'ok', via: 'wait' });
        }
        if (verb === 'confirm') {
            const cat = (0, intentPolicy_2.needStr)(p['category'], 'category');
            if (!cat) {
                throw new intentPolicy_2.InvalidArg('category must be a non-empty string');
            }
            // P0-1B: ignore any untrusted summary field; normalize full category before storing.
            const category = (0, parkedOps_1.normalizeLayer2ApprovalCategory)(cat);
            ctx.host.setPendingApproval({ category });
            ctx.setTarget('', category);
            return ctx.ok('', 'confirm', { status: 'ok', via: 'confirm' });
        }
        // All remaining 11 verbs are app-scoped and pass SM-2 confinement first.
        const rawApp = (0, intentPolicy_2.needStr)(p['app'], 'app', intentPolicy_2.APP_RE);
        const appRes = await ctx.resolveAllowedApp(rawApp, verb);
        if ('answer' in appRes) {
            return appRes.answer;
        }
        const app = appRes.app;
        if (!ctx.host.opts.foreground &&
            ctx.host.opts.ensureStickyFgApp &&
            !(0, intentPolicy_1.isBackgroundOnlyApp)(app, ctx.host.backgroundOnlyAppIds) &&
            ctx.host.opts.stickyFgEligible?.(app) === true &&
            this.shouldPromoteStickyIntentVerb(verb, app, p, ctx)) {
            const rawWin = p['windowId'];
            const winHint = typeof rawWin === 'number' &&
                Number.isInteger(rawWin) &&
                rawWin > 0 &&
                rawWin <= 0xffffffff
                ? rawWin
                : undefined;
            const prevHeld = ctx.host.opts.stickyFgCurrentBundle?.()?.trim();
            const swap = await ctx.host.opts.ensureStickyFgApp(app, winHint);
            if (swap.fence) {
                return { kill: { code: swap.fence.code, message: swap.fence.message } };
            }
            if (swap.promoted) {
                ctx.stickyForeground = true;
                if (swap.swapped === true ||
                    !prevHeld ||
                    prevHeld.toLowerCase() !== app.toLowerCase()) {
                    this.invalidateWindowGeomsForApp(app);
                    this.invalidateWindowGeomsForApp(swap.resolvedAppId);
                }
            }
        }
        switch (verb) {
            case 'open': {
                ctx.setTarget(app, app);
                const step = await ctx.exec('bind_app', 'bindApp', (0, intentPolicy_2.mk)({ type: T.BIND_APP, app }), false);
                if (step.kind === 'abort') {
                    return step.answer;
                }
                if (step.kind === 'fail') {
                    return ctx.finishFailure(step.failure, 'bind_app');
                }
                ctx.host.markBound([rawApp, app, step.app]);
                return ctx.ok(step.app, 'bind_app', { appId: step.app });
            }
            case 'openFile':
                return this.doOpenFile(app, p, ctx);
            case 'observe':
                return this.doObserve(app, p, ctx);
            case 'click':
                return this.doClick(app, p, ctx);
            case 'focus':
                return this.doFocus(app, p, ctx);
            case 'type':
                return this.doType(app, p, ctx);
            case 'key':
                return this.doKey(app, p, ctx);
            case 'scroll':
                return this.doScroll(app, p, ctx);
            case 'drag':
                return this.doDrag(app, p, ctx);
            case 'hover':
                return this.doHover(app, p, ctx);
            case 'menu':
                return this.doMenu(app, p, ctx);
        }
    }
    async doOpenFile(app, p, ctx) {
        const rawPath = p['path'];
        if (typeof rawPath !== 'string' || !rawPath) {
            throw new intentPolicy_2.InvalidArg('path must be a non-empty string');
        }
        if (rawPath.length > computerOps_1.MAX_OPEN_FILE_PATH_BYTES ||
            (0, intentPolicy_2.utf8Bytes)(rawPath) > computerOps_1.MAX_OPEN_FILE_PATH_BYTES) {
            throw new intentPolicy_2.InvalidArg(`path must be at most ${computerOps_1.MAX_OPEN_FILE_PATH_BYTES} UTF-8 bytes`);
        }
        const base = rawPath
            .split(/[\\/]/)
            .filter((s) => s !== '' && s !== '.')
            .pop() ?? app;
        ctx.setTarget(app, (0, computerOps_1.truncateUtf8)(base, intentPolicy_2.MAX_TARGET_BYTES));
        if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundOpenFile)) {
            return ctx.failCatchable('NOT_IMPLEMENTED', 'NOT_IMPLEMENTED: app.openFile is not implemented on this platform');
        }
        const pathErr = (0, computerOps_1.openFilePathError)(rawPath, true);
        if (pathErr) {
            throw new intentPolicy_2.InvalidArg(pathErr);
        }
        if (rawPath.endsWith('/') && !(0, computerOps_1.isFinderAppSpec)(app)) {
            const r = await ctx.host.resolveApp(app);
            if (!r.failed && !(0, computerOps_1.isFinderAppSpec)(r.bundleId ?? app)) {
                const strictErr = (0, computerOps_1.openFilePathError)(rawPath, false);
                if (strictErr) {
                    throw new intentPolicy_2.InvalidArg(strictErr);
                }
            }
        }
        const ungated = (0, intentPolicy_2.rejectUngatedApproval)(ctx);
        if (ungated) {
            return ungated;
        }
        const step = await ctx.exec('open_file', 'openFile', (0, intentPolicy_2.mk)({ type: computer_payload_pb_1.ComputerActionType.OPEN_FILE, app, filePath: rawPath }), false);
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            return ctx.finishFailure(step.failure, 'open_file');
        }
        const f = step.out.openedFile;
        const bundleId = f?.bundleId || step.app;
        return ctx.ok(bundleId, 'open_file', {
            bundleId,
            name: f?.name || bundleId,
            windowId: f?.windowId ?? 0,
            windowTitle: f?.windowTitle ?? '',
            status: 'ok',
            via: 'open_file',
        });
    }
    async doMenu(app, p, ctx) {
        const menuPath = (0, intentPolicy_2.parseMenuItems)(p['path']);
        ctx.setTarget(app, (0, computerOps_1.truncateUtf8)(menuPath.join(' > '), intentPolicy_2.MAX_TARGET_BYTES));
        if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.axMenu)) {
            return ctx.failCatchable('NOT_IMPLEMENTED', 'NOT_IMPLEMENTED: app.menu is not implemented on this platform');
        }
        const approval = ctx.host.takePendingApproval();
        const step = await ctx.exec('ax_menu', 'axMenu', (0, intentPolicy_2.mk)({ type: computer_payload_pb_1.ComputerActionType.MENU, app, menuPath }), false, approval ? { requireApproval: approval } : undefined);
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            if ((0, intentPolicy_2.shouldRestoreApproval)(step.failure)) {
                ctx.host.restorePendingApproval(approval);
            }
            return ctx.finishFailure(step.failure, 'ax_menu');
        }
        const mr = step.out.menuResult;
        const path = mr?.path && mr.path.length > 0 ? [...mr.path] : menuPath;
        const selected = mr?.selected || path[path.length - 1] || '';
        return ctx.ok(step.app, 'ax_menu', {
            ok: true,
            status: 'ok',
            via: 'ax_menu',
            selected,
            path,
            ...(mr?.mark ? { mark: mr.mark } : {}),
            ...(typeof mr?.checked === 'boolean' ? { checked: mr.checked } : {}),
        });
    }
    async doObserve(app, p, ctx) {
        const visual = p['visual'] === true;
        const menu = p['menu'] === true;
        const reqWinId = (0, intentPolicy_2.optWinId)(p['windowId'], true) ?? 0;
        const name = p['name'] === undefined || p['name'] === null
            ? undefined
            : (0, intentPolicy_2.needStr)(p['name'], 'name', intentPolicy_2.NAME_RE);
        if (name !== undefined && !visual) {
            throw new intentPolicy_2.InvalidArg('name requires visual: true');
        }
        ctx.setTarget(app, reqWinId > 0 ? `w${reqWinId}` : app);
        if (menu &&
            ctx.host.hostOs === 'windows' &&
            !(0, intentPolicy_2.flagOn)(ctx.host.opts.axMenu)) {
            return ctx.failCatchable('NOT_IMPLEMENTED', 'NOT_IMPLEMENTED: app.observe({menu: true}) is not implemented on this platform');
        }
        if (visual && ctx.host.screenshots.length >= ctx.host.maxScreenshots) {
            return ctx.failKill('SCREENSHOT_BUDGET_EXCEEDED', `SCREENSHOT_BUDGET_EXCEEDED: a script may take at most ${ctx.host.maxScreenshots} screenshots`);
        }
        const snapStep = await ctx.exec('ax_snapshot', 'axSnapshot', (0, intentPolicy_2.mk)({
            type: computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT,
            app,
            windowId: reqWinId,
            includeMenubar: menu,
        }), false, undefined, !visual);
        if (snapStep.kind === 'abort') {
            return snapStep.answer;
        }
        if (snapStep.kind === 'fail') {
            return ctx.finishFailure(snapStep.failure, 'ax_snapshot');
        }
        const snapRes = snapStep.out.result;
        const text = snapRes.axSnapshotText ?? '';
        const resolvedApp = snapStep.app;
        let windowId = snapStep.out.axWindowId ??
            snapStep.out.axWindowGeometry?.windowId ??
            reqWinId;
        const truncated = snapStep.out.axTruncated === true ||
            text.endsWith(computerOps_1.AX_SNAPSHOT_TRUNCATED_NOTICE);
        ctx.host.resetConsecutiveErrors();
        ctx.host.addAxSnapshotBytes((0, intentPolicy_2.utf8Bytes)(text));
        this.rememberSnapshot(resolvedApp, windowId, text, snapStep.out.axWindowGeometry, ctx.host.hostOs);
        let screenshot;
        let via = 'ax_snapshot';
        if (visual) {
            if (ctx.host.isClosed()) {
                return ctx.interrupted(resolvedApp);
            }
            const shotStep = await ctx.exec('window_screenshot', 'windowScreenshot', (0, intentPolicy_2.mk)({
                type: computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT,
                app: resolvedApp,
                windowId,
            }), false);
            if (shotStep.kind === 'abort') {
                return shotStep.answer;
            }
            if (shotStep.kind === 'fail') {
                return ctx.finishFailure(shotStep.failure, 'window_screenshot');
            }
            via = 'ax_snapshot+window_screenshot';
            if (ctx.host.isClosed()) {
                return ctx.interrupted(resolvedApp);
            }
            const sr = shotStep.out.result;
            const g = sr.windowGeometry;
            if (g && g.windowId > 0) {
                windowId = g.windowId;
                this.rememberGeom(resolvedApp, {
                    windowId: g.windowId,
                    widthPoints: g.widthPoints,
                    heightPoints: g.heightPoints,
                }, 'screenshot', ctx.host.hostOs);
            }
            if (shotStep.out.blob) {
                const n = ctx.host.screenshots.length + 1;
                const shotName = name || `script_screenshot_${n}`;
                ctx.host.screenshots.push({
                    name: shotName,
                    blob: shotStep.out.blob,
                    appId: resolvedApp,
                });
                screenshot = {
                    name: shotName,
                    index: n,
                    widthPx: shotStep.out.blob.widthPx ?? sr.screenshotWidthPx,
                    heightPx: shotStep.out.blob.heightPx ?? sr.screenshotHeightPx,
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
        }
        return ctx.ok(resolvedApp, via, {
            text,
            appId: resolvedApp,
            windowId,
            truncated,
            ...(screenshot ? { screenshot } : {}),
        });
    }
    async doClick(app, p, ctx) {
        const target = (0, intentPolicy_2.parseTarget)(p['target'], 'target');
        const button = p['button'] === undefined ? 'left' : p['button'];
        if (button !== 'left' && button !== 'right' && button !== 'middle') {
            throw new intentPolicy_2.InvalidArg('button must be "left", "right", or "middle"');
        }
        const count = p['count'] === undefined ? 1 : (0, intentPolicy_2.needInt)(p['count'], 'count', 1, 3);
        if (count > 1 && button !== 'left') {
            throw new intentPolicy_2.InvalidArg('count > 1 is only supported for button "left"');
        }
        const holdMs = (0, intentPolicy_2.optHoldMs)(p['holdMs']);
        if (holdMs > 0 && (button !== 'left' || count !== 1)) {
            throw new intentPolicy_2.InvalidArg('holdMs is only supported for single left click');
        }
        const mods = (0, intentPolicy_2.parseMods)(p['modifiers']);
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        ctx.setTarget(app, (0, intentPolicy_2.formatTarget)(target, winId));
        const refRes = this.requireRefMeta(target.ref, app, ctx);
        if ('answer' in refRes) {
            return refRes.answer;
        }
        const refMeta = refRes.meta;
        const effWinId = winId ?? (refMeta && refMeta.windowId > 0 ? refMeta.windowId : undefined);
        const plainLeft = button === 'left' && count === 1 && holdMs === 0 && mods.length === 0;
        const approval = ctx.host.takePendingApproval();
        if (plainLeft && target.ref) {
            const isSelection = refMeta !== undefined && intentFacade_1.SELECTION_ROLES.has(refMeta.role);
            const axRoutes = isSelection
                ? ['ax_select', 'ax_press']
                : ['ax_press'];
            let lastFail;
            let useDualPointOnly = false;
            let curApp = app;
            for (const route of axRoutes) {
                const actionType = route === 'ax_select'
                    ? computer_payload_pb_1.ComputerActionType.AX_SELECT
                    : computer_payload_pb_1.ComputerActionType.AX_PRESS;
                const legacyName = route === 'ax_select' ? 'axSelect' : 'axPress';
                const step = await ctx.exec(route, legacyName, (0, intentPolicy_2.mk)({ type: actionType, ref: target.ref }), false, approval ? { requireApproval: approval } : undefined);
                if (step.kind === 'abort') {
                    return step.answer;
                }
                if (step.kind === 'ok') {
                    curApp = step.app;
                    if (step.bgAmbiguous) {
                        return ctx.ok(curApp, route, { status: 'ambiguous', via: route, appId: curApp }, { bgAmbiguous: true, repeatSuppressed: step.repeatSuppressed });
                    }
                    return ctx.ok(curApp, route, {
                        status: 'ok',
                        via: route,
                        appId: curApp,
                        ...(0, intentPolicy_2.boundsReply)(step.out),
                    });
                }
                const f = step.failure;
                curApp = f.app || curApp;
                lastFail = f;
                if (f.hardStop || f.userYield || f.bgPointerFired) {
                    if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(f, route);
                }
                if (f.staleOrMissing || f.zeroBounds) {
                    if (target.point && !f.targetCovered && !f.resnapshot) {
                        useDualPointOnly = true;
                        break;
                    }
                    if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(f, route);
                }
                // Never blindly retry post-dispatch selectionNoop without zero-change proof.
                if (f.preDispatch) {
                    continue;
                }
                if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                    ctx.host.restorePendingApproval(approval);
                }
                return ctx.finishFailure(f, route);
            }
            const pt = useDualPointOnly
                ? target.point
                : ((0, intentPolicy_2.boundsCenter)(refMeta?.bounds) ?? target.point);
            if (!pt) {
                if (lastFail) {
                    if ((0, intentPolicy_2.shouldRestoreApproval)(lastFail)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(lastFail, ctx.lastRoute || 'ax_press');
                }
            }
            else {
                return this.runBgPointer(ctx, {
                    app: curApp,
                    windowId: effWinId,
                    type: computer_payload_pb_1.ComputerActionType.CLICK,
                    legacyName: 'click',
                    point: pt,
                    mods: [],
                    holdMs: 0,
                    needsExt: false,
                    approval,
                    fallbackOnMissingGeom: lastFail,
                });
            }
        }
        // Non-plain click or bare [x, y] -> BG window-scoped pointer.
        const ptRes = (0, intentPolicy_2.resolveTargetPoint)(target, refMeta, app, ctx);
        if ('answer' in ptRes) {
            ctx.host.restorePendingApproval(approval);
            return ptRes.answer;
        }
        const actionType = button === 'right'
            ? computer_payload_pb_1.ComputerActionType.RIGHT_CLICK
            : button === 'middle'
                ? computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK
                : count === 3
                    ? computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK
                    : count === 2
                        ? computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK
                        : computer_payload_pb_1.ComputerActionType.CLICK;
        const legacyName = button === 'right'
            ? 'rightClick'
            : button === 'middle'
                ? 'middleClick'
                : count === 3
                    ? 'tripleClick'
                    : count === 2
                        ? 'doubleClick'
                        : 'click';
        const needsExt = button === 'middle' || count === 3 || holdMs > 0;
        return this.runBgPointer(ctx, {
            app,
            windowId: effWinId,
            type: actionType,
            legacyName,
            point: ptRes.point,
            mods,
            holdMs,
            needsExt,
            approval,
        });
    }
    async doFocus(app, p, ctx) {
        const target = p['target'] === undefined || p['target'] === null
            ? undefined
            : (0, intentPolicy_2.parseTarget)(p['target'], 'target');
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        ctx.setTarget(app, (0, intentPolicy_2.formatTarget)(target, winId));
        if (!target) {
            return ctx.needsForeground(app, 'app.focus() without a target has no non-activating background focus route');
        }
        if (target.ref) {
            const refRes = this.requireRefMeta(target.ref, app, ctx);
            if ('answer' in refRes) {
                return refRes.answer;
            }
            const meta = refRes.meta;
            const effWinId = winId ?? (meta && meta.windowId > 0 ? meta.windowId : undefined);
            if (meta && intentFacade_1.SELECTION_ROLES.has(meta.role)) {
                const approval = ctx.host.takePendingApproval();
                const step = await ctx.exec('ax_select', 'axSelect', (0, intentPolicy_2.mk)({ type: computer_payload_pb_1.ComputerActionType.AX_SELECT, ref: target.ref }), false, approval ? { requireApproval: approval } : undefined);
                if (step.kind === 'abort') {
                    return step.answer;
                }
                if (step.kind === 'ok') {
                    const status = step.bgAmbiguous ? 'ambiguous' : 'ok';
                    return ctx.ok(step.app, 'ax_select', { status, via: 'ax_select', appId: step.app }, {
                        bgAmbiguous: step.bgAmbiguous,
                        repeatSuppressed: step.repeatSuppressed,
                    });
                }
                const f = step.failure;
                if (f.hardStop || f.userYield || f.bgPointerFired) {
                    if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(f, 'ax_select');
                }
                const dualOnly = f.staleOrMissing || f.zeroBounds;
                const pt = dualOnly
                    ? target.point
                    : ((0, intentPolicy_2.boundsCenter)(meta.bounds) ?? target.point);
                if (pt &&
                    !f.targetCovered &&
                    !f.resnapshot &&
                    (f.preDispatch || (dualOnly && !!target.point))) {
                    return this.runBgPointer(ctx, {
                        app: f.app || app,
                        windowId: effWinId,
                        type: computer_payload_pb_1.ComputerActionType.CLICK,
                        legacyName: 'click',
                        point: pt,
                        mods: [],
                        holdMs: 0,
                        needsExt: false,
                        approval,
                        fallbackOnMissingGeom: f,
                    });
                }
                if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                    ctx.host.restorePendingApproval(approval);
                }
                return ctx.finishFailure(f, 'ax_select');
            }
            if (meta && intentFacade_1.FOCUS_CLICK_ROLES.has(meta.role)) {
                const pt = (0, intentPolicy_2.boundsCenter)(meta.bounds) ?? target.point;
                if (!pt) {
                    return ctx.needsForeground(app, 'app.focus(ref) without element bounds has no non-activating background focus route');
                }
                return this.runBgPointer(ctx, {
                    app,
                    windowId: effWinId,
                    type: computer_payload_pb_1.ComputerActionType.CLICK,
                    legacyName: 'click',
                    point: pt,
                    mods: [],
                    holdMs: 0,
                    needsExt: false,
                    approval: ctx.host.takePendingApproval(),
                });
            }
            // Never click buttons/checkboxes/links/menus/comboboxes to simulate focus.
            return ctx.needsForeground(app, `app.focus on role "${meta?.role ?? 'unknown'}" has no non-activating background focus route`);
        }
        return this.runBgPointer(ctx, {
            app,
            windowId: winId,
            type: computer_payload_pb_1.ComputerActionType.CLICK,
            legacyName: 'click',
            point: target.point,
            mods: [],
            holdMs: 0,
            needsExt: false,
            approval: ctx.host.takePendingApproval(),
        });
    }
    async doType(app, p, ctx) {
        const rawTarget = p['target'];
        const target = rawTarget === null ? null : (0, intentPolicy_2.parseTarget)(rawTarget, 'target');
        if (typeof p['text'] !== 'string') {
            throw new intentPolicy_2.InvalidArg('text must be a string');
        }
        const text = p['text'];
        if (text.length > computerOps_1.MAX_TEXT_RUNES * 2) {
            throw new intentPolicy_2.InvalidArg(`text has more than ${computerOps_1.MAX_TEXT_RUNES} characters`);
        }
        const textRunes = [...text].length;
        if (textRunes > computerOps_1.MAX_TEXT_RUNES) {
            throw new intentPolicy_2.InvalidArg(`text has more than ${computerOps_1.MAX_TEXT_RUNES} characters`);
        }
        const replace = p['replace'] === true;
        const submit = p['submit'] === true;
        if (text.length === 0 && !replace && !submit) {
            throw new intentPolicy_2.InvalidArg('text may be empty only when replace or submit is true');
        }
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        // SM-3 / SM-7: NEVER place typed text in target, ledger, or failedOp.
        ctx.setTarget(app, (0, intentPolicy_2.formatTarget)(target, winId));
        const refRes = this.requireRefMeta(target?.ref, app, ctx);
        if ('answer' in refRes) {
            return refRes.answer;
        }
        const refMeta = refRes.meta;
        const effWinId = winId ?? (refMeta && refMeta.windowId > 0 ? refMeta.windowId : 0);
        const approval = ctx.host.takePendingApproval();
        const runSelectAllAndType = async (curApp, ref, clickPoint, pendingApproval, usedInitialOp) => {
            if (ctx.host.hostOs !== 'darwin') {
                ctx.host.restorePendingApproval(pendingApproval);
                return ctx.needsForeground(curApp, 'background select-all (ctrl+a) is not supported on this OS');
            }
            let segs;
            try {
                segs = (0, intentPolicy_2.splitTypeSegments)(text, submit);
            }
            catch (err) {
                ctx.host.restorePendingApproval(pendingApproval);
                throw err;
            }
            const needsText = segs.some((s) => s.kind === 'text');
            if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundKeys)) {
                ctx.host.restorePendingApproval(pendingApproval);
                return ctx.needsForeground(curApp, 'background keys are not available');
            }
            if (needsText && !(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundType)) {
                ctx.host.restorePendingApproval(pendingApproval);
                return ctx.needsForeground(curApp, 'background typing is not available');
            }
            const hasDel = text.length === 0;
            const postClickOps = 1 + (hasDel ? 1 : 0) + segs.length;
            const extra = (usedInitialOp ? 0 : -1) + (clickPoint ? 1 : 0) + postClickOps;
            const over = ctx.chargeExtraMutating(extra);
            if (over) {
                ctx.host.restorePendingApproval(pendingApproval);
                return over;
            }
            let dispatched = false;
            let curWinId = effWinId;
            if (clickPoint) {
                const focusRes = await this.execBgClickOnly(ctx, curApp, curWinId > 0 ? curWinId : undefined, clickPoint, pendingApproval, 0);
                if ('answer' in focusRes) {
                    ctx.refundExtraMutating(focusRes.dispatched ? postClickOps : extra);
                    return focusRes.answer;
                }
                curApp = focusRes.app;
                curWinId = focusRes.windowId;
                dispatched = true;
            }
            const selStep = await (0, intentPolicy_2.execAxKey)(ctx, curApp, ref, curWinId, 'cmd+a', pendingApproval, false, !dispatched, postClickOps);
            if (selStep.kind === 'abort') {
                return selStep.answer;
            }
            if (selStep.kind === 'fail') {
                ctx.refundExtraMutating((hasDel ? 1 : 0) + segs.length);
                if (selStep.failure.code === 'NEEDS_CONFIRMATION') {
                    ctx.noteParkedPartial('ax_key', 0);
                }
                if (!dispatched && (0, intentPolicy_2.shouldRestoreApproval)(selStep.failure)) {
                    ctx.host.restorePendingApproval(pendingApproval);
                }
                return ctx.finishFailure(selStep.failure, 'ax_key');
            }
            curApp = selStep.app;
            if (hasDel) {
                const delStep = await (0, intentPolicy_2.execAxKey)(ctx, curApp, ref, curWinId, 'delete', pendingApproval, segs.length === 0, false, 1 + segs.length);
                if (delStep.kind === 'abort') {
                    return delStep.answer;
                }
                if (delStep.kind === 'fail') {
                    ctx.refundExtraMutating(segs.length);
                    if (segs.length > 0 &&
                        delStep.failure.code === 'NEEDS_CONFIRMATION') {
                        ctx.noteParkedPartial('ax_key', 0);
                    }
                    return ctx.finishFailure(delStep.failure, 'ax_key');
                }
                curApp = delStep.app;
            }
            return (0, intentPolicy_2.runTypeSegments)(ctx, curApp, ref, curWinId, segs, pendingApproval, true, false);
        };
        const isReadOnlyRefFail = (f) => f.readOnly ||
            (refMeta?.readonly === true &&
                (f.code === 'ACTION_NOT_SUPPORTED' ||
                    f.code === 'NO_AX_ACTION' ||
                    f.code === 'VALUE_NOT_APPLIED'));
        const finishReadOnly = (f) => {
            if ((0, intentPolicy_2.shouldRestoreApproval)(f) ||
                (!f.maybePostWriteConfirm &&
                    !f.bgPointerFired &&
                    !f.postDispatch &&
                    f.code !== 'VALUE_NOT_APPLIED')) {
                ctx.host.restorePendingApproval(approval);
            }
            ctx.host.noteFgSuppressed?.();
            return ctx.finishFailure({ ...f, wantsFg: false }, 'ax_set_value');
        };
        if (replace) {
            if (target?.ref) {
                const setStep = await ctx.exec('ax_set_value', 'axSetValue', (0, intentPolicy_2.mk)({
                    type: computer_payload_pb_1.ComputerActionType.AX_SET_VALUE,
                    ref: target.ref,
                    text,
                    confirm: submit,
                }), false, approval ? { requireApproval: approval } : undefined);
                if (setStep.kind === 'abort') {
                    return setStep.answer;
                }
                if (setStep.kind === 'ok') {
                    return ctx.ok(setStep.app, 'ax_set_value', {
                        status: ctx.anyAmbiguous ? 'ambiguous' : 'ok',
                        via: 'ax_set_value',
                        appId: setStep.app,
                        chars_typed: textRunes,
                    });
                }
                const f = setStep.failure;
                const curApp = f.app || app;
                if (f.hardStop || f.userYield) {
                    if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(f, 'ax_set_value');
                }
                if (f.confirmUnsupported) {
                    // Value is already set; send only trailing BG Return.
                    if (f.bgAmbiguous) {
                        ctx.anyAmbiguous = true;
                    }
                    if (f.repeatSuppressed) {
                        ctx.anyRepeatSuppressed = true;
                    }
                    return (0, intentPolicy_2.sendTrailingReturn)(ctx, curApp, target.ref, effWinId, 'ax_set_value+ax_key', approval, textRunes, true);
                }
                if (f.winPreDispatchConfirm) {
                    // Windows driver rejected confirm:true before touching the control.
                    if (refMeta?.readonly && refMeta.role !== 'combobox') {
                        ctx.host.restorePendingApproval(approval);
                        return ctx.failCatchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: target element is read-only', 'ax_set_value');
                    }
                    if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundKeys) ||
                        (0, intentPolicy_2.classifyIntentKeyCombo)('return', ctx.host.hostOs).kind !==
                            'bg_allowed') {
                        ctx.host.restorePendingApproval(approval);
                        return ctx.needsForeground(curApp, 'background Return is unavailable to submit after ax_set_value');
                    }
                    const over = ctx.chargeExtraMutating(1);
                    if (over) {
                        ctx.host.restorePendingApproval(approval);
                        return over;
                    }
                    const retry = await ctx.exec('ax_set_value', 'axSetValue', (0, intentPolicy_2.mk)({
                        type: computer_payload_pb_1.ComputerActionType.AX_SET_VALUE,
                        ref: target.ref,
                        text,
                        confirm: false,
                    }), false, approval ? { requireApproval: approval } : undefined, false);
                    if (retry.kind === 'abort') {
                        return retry.answer;
                    }
                    if (retry.kind === 'fail') {
                        ctx.refundExtraMutating(1);
                        const rf = retry.failure;
                        if (rf.code === 'NEEDS_CONFIRMATION') {
                            ctx.noteParkedPartial('ax_set_value', textRunes);
                        }
                        if (isReadOnlyRefFail(rf)) {
                            return finishReadOnly(rf);
                        }
                        if ((0, intentPolicy_2.shouldRestoreApproval)(rf)) {
                            ctx.host.restorePendingApproval(approval);
                        }
                        return ctx.finishFailure(rf, 'ax_set_value');
                    }
                    return (0, intentPolicy_2.sendTrailingReturn)(ctx, retry.app, target.ref, effWinId, 'ax_set_value+ax_key', approval, textRunes, false);
                }
                // Check readonly only after ax_set_value fails so Windows
                // CBS_DROPDOWNLIST ComboBox can still select via CB_SETCURSEL.
                if (isReadOnlyRefFail(f)) {
                    return finishReadOnly(f);
                }
                const canSelectAllFallback = !refMeta ||
                    (SELECT_ALL_FALLBACK_ROLES.has(refMeta.role) &&
                        refMeta.rawRole !== 'AXPopUpButton');
                if (!f.maybePostWriteConfirm && (f.staleOrMissing || f.zeroBounds)) {
                    if (canSelectAllFallback &&
                        target.point &&
                        !f.targetCovered &&
                        !f.resnapshot) {
                        return runSelectAllAndType(curApp, undefined, target.point, approval, true);
                    }
                    if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                        ctx.host.restorePendingApproval(approval);
                    }
                    return ctx.finishFailure(f, 'ax_set_value');
                }
                if (canSelectAllFallback &&
                    (f.preDispatch ||
                        (f.code === 'VALUE_NOT_APPLIED' &&
                            !submit &&
                            !approval &&
                            !f.targetCovered &&
                            !f.resnapshot))) {
                    return runSelectAllAndType(curApp, target.ref, undefined, f.preDispatch ? approval : undefined, true);
                }
                if ((0, intentPolicy_2.shouldRestoreApproval)(f)) {
                    ctx.host.restorePendingApproval(approval);
                }
                return ctx.finishFailure(f, 'ax_set_value');
            }
            return runSelectAllAndType(app, undefined, target?.point, approval, false);
        }
        // Insert mode (replace: false): split \r\n / \r / \n / \t and validate upfront.
        let segs;
        try {
            segs = (0, intentPolicy_2.splitTypeSegments)(text, submit);
        }
        catch (err) {
            ctx.host.restorePendingApproval(approval);
            throw err;
        }
        if (refMeta?.readonly) {
            ctx.host.restorePendingApproval(approval);
            return ctx.failCatchable('ACTION_NOT_SUPPORTED', 'ACTION_NOT_SUPPORTED: target element is read-only');
        }
        const needsText = segs.some((s) => s.kind === 'text');
        const needsKey = segs.some((s) => s.kind === 'key');
        if (needsText && !(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundType)) {
            ctx.host.restorePendingApproval(approval);
            return ctx.needsForeground(app, 'background typing is not available');
        }
        if (needsKey) {
            if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundKeys)) {
                ctx.host.restorePendingApproval(approval);
                return ctx.needsForeground(app, 'background keys are not available');
            }
            for (const s of segs) {
                if (s.kind === 'key' &&
                    (0, intentPolicy_2.classifyIntentKeyCombo)(s.combo, ctx.host.hostOs).kind !== 'bg_allowed') {
                    ctx.host.restorePendingApproval(approval);
                    return ctx.needsForeground(app, `background key "${s.combo}" is not available`);
                }
            }
        }
        const hasClick = !!(target && !target.ref && target.point);
        const extra = (hasClick ? 1 : 0) + segs.length - 1;
        const over = ctx.chargeExtraMutating(extra);
        if (over) {
            ctx.host.restorePendingApproval(approval);
            return over;
        }
        let curApp = app;
        let curWinId = effWinId;
        if (hasClick) {
            const focusRes = await this.execBgClickOnly(ctx, curApp, curWinId > 0 ? curWinId : undefined, target.point, approval, 0);
            if ('answer' in focusRes) {
                ctx.refundExtraMutating(extra);
                return focusRes.answer;
            }
            curApp = focusRes.app;
            curWinId = focusRes.windowId;
        }
        return (0, intentPolicy_2.runTypeSegments)(ctx, curApp, target?.ref, curWinId, segs, approval, false, !hasClick);
    }
    async doKey(app, p, ctx) {
        const target = p['target'] === undefined || p['target'] === null
            ? undefined
            : (0, intentPolicy_2.parseTarget)(p['target'], 'target');
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        let cls = (0, intentPolicy_2.classifyIntentKeyCombo)(p['combo'], ctx.host.hostOs);
        if (cls.kind === 'invalid') {
            throw new intentPolicy_2.InvalidArg(cls.reason);
        }
        ctx.setTarget(app, target ? `${(0, intentPolicy_2.formatTarget)(target, winId)}:${cls.canon}` : cls.canon);
        if (cls.kind === 'denied') {
            return ctx.failKill('KEY_DENIED', cls.reason);
        }
        const refRes = this.requireRefMeta(target?.ref, app, ctx);
        if ('answer' in refRes) {
            return refRes.answer;
        }
        const allowed = ctx.host.opts.allowedAppIds;
        const allowXcodeKeys = ctx.host.allowXcodeKeys() &&
            (0, intentPolicy_2.isXcodeApp)(app) &&
            (!target?.ref ||
                refRes.meta !== undefined ||
                (allowed.length > 0 && allowed.every(intentPolicy_2.isXcodeApp)));
        if (allowXcodeKeys && cls.kind === 'needs_foreground') {
            cls = (0, intentPolicy_2.classifyIntentKeyCombo)(p['combo'], ctx.host.hostOs, {
                allowXcodeKeys: true,
            });
            if (cls.kind === 'invalid') {
                throw new intentPolicy_2.InvalidArg(cls.reason);
            }
            if (cls.kind === 'denied') {
                return ctx.failKill('KEY_DENIED', cls.reason);
            }
        }
        if (cls.kind === 'needs_foreground') {
            return ctx.needsForeground(app, cls.reason);
        }
        if (!(0, intentPolicy_2.flagOn)(ctx.host.opts.backgroundKeys)) {
            return ctx.needsForeground(app, 'background keys are not available');
        }
        const approval = ctx.host.takePendingApproval();
        let clicked = false;
        let curApp = app;
        let curWinId = winId ?? 0;
        if (target && !target.ref && target.point) {
            const over = ctx.chargeExtraMutating(1);
            if (over) {
                ctx.host.restorePendingApproval(approval);
                return over;
            }
            const focusRes = await this.execBgClickOnly(ctx, curApp, winId, target.point, approval);
            if ('answer' in focusRes) {
                ctx.refundExtraMutating(1);
                return focusRes.answer;
            }
            curApp = focusRes.app;
            curWinId = focusRes.windowId;
            clicked = true;
        }
        const step = await (0, intentPolicy_2.execAxKey)(ctx, curApp, target?.ref, curWinId, cls.wireCombo, approval, true, !clicked, clicked ? 1 : 0);
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            if (!clicked && (0, intentPolicy_2.shouldRestoreApproval)(step.failure)) {
                ctx.host.restorePendingApproval(approval);
            }
            return ctx.finishFailure(step.failure, 'ax_key');
        }
        return ctx.ok(step.app, 'ax_key', {
            status: ctx.anyAmbiguous ? 'ambiguous' : 'ok',
            via: 'ax_key',
            appId: step.app,
        });
    }
    async doScroll(app, p, ctx) {
        const target = (0, intentPolicy_2.parseTarget)(p['target'], 'target');
        const dx = (0, intentPolicy_2.needInt)(p['dx'], 'dx', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES);
        const dy = (0, intentPolicy_2.needInt)(p['dy'], 'dy', -computerOps_1.MAX_SCROLL_LINES, computerOps_1.MAX_SCROLL_LINES);
        const mods = (0, intentPolicy_2.parseMods)(p['modifiers']);
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        ctx.setTarget(app, (0, intentPolicy_2.formatTarget)(target, winId));
        const refRes = this.requireRefMeta(target.ref, app, ctx);
        if ('answer' in refRes) {
            return refRes.answer;
        }
        const ungated = (0, intentPolicy_2.rejectUngatedApproval)(ctx);
        if (ungated) {
            return ungated;
        }
        const refMeta = refRes.meta;
        const effWinId = winId ?? (refMeta && refMeta.windowId > 0 ? refMeta.windowId : undefined);
        if (target.ref && mods.length === 0) {
            const step = await ctx.exec('ax_scroll', 'axScroll', (0, intentPolicy_2.mk)({
                type: computer_payload_pb_1.ComputerActionType.AX_SCROLL,
                ref: target.ref,
                scrollDx: dx,
                scrollDy: dy,
            }), false);
            if (step.kind === 'abort') {
                return step.answer;
            }
            if (step.kind === 'ok') {
                const status = step.bgAmbiguous ? 'ambiguous' : 'ok';
                return ctx.ok(step.app, 'ax_scroll', { status, via: 'ax_scroll', appId: step.app }, {
                    bgAmbiguous: step.bgAmbiguous,
                    repeatSuppressed: step.repeatSuppressed,
                });
            }
            const f = step.failure;
            if (f.hardStop || f.userYield || f.bgPointerFired) {
                return ctx.finishFailure(f, 'ax_scroll');
            }
            const dualOnly = f.staleOrMissing || f.zeroBounds;
            const canFallback = !f.targetCovered &&
                !f.resnapshot &&
                (f.preDispatch || (dualOnly && !!target.point));
            const pt = dualOnly
                ? target.point
                : ((0, intentPolicy_2.boundsCenter)(refMeta?.bounds) ?? target.point);
            if (canFallback && pt) {
                return this.runBgPointer(ctx, {
                    app: f.app || app,
                    windowId: effWinId,
                    type: computer_payload_pb_1.ComputerActionType.SCROLL,
                    legacyName: 'scroll',
                    point: pt,
                    mods: [],
                    holdMs: 0,
                    needsExt: false,
                    scroll: { dx, dy },
                    fallbackOnMissingGeom: f,
                });
            }
            return ctx.finishFailure(f, 'ax_scroll');
        }
        const ptRes = (0, intentPolicy_2.resolveTargetPoint)(target, refMeta, app, ctx);
        if ('answer' in ptRes) {
            return ptRes.answer;
        }
        return this.runBgPointer(ctx, {
            app,
            windowId: effWinId,
            type: computer_payload_pb_1.ComputerActionType.SCROLL,
            legacyName: 'scroll',
            point: ptRes.point,
            mods,
            holdMs: 0,
            needsExt: false,
            scroll: { dx, dy },
        });
    }
    async doDrag(app, p, ctx) {
        const from = (0, intentPolicy_2.parseTarget)(p['from'], 'from');
        const to = (0, intentPolicy_2.parseTarget)(p['to'], 'to');
        const holdMs = (0, intentPolicy_2.optHoldMs)(p['holdMs']);
        const mods = (0, intentPolicy_2.parseMods)(p['modifiers']);
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        const via = (0, intentPolicy_2.parseViaPoints)(p['via']);
        ctx.setTarget(app, `${(0, intentPolicy_2.formatTarget)(from, winId)}->${(0, intentPolicy_2.formatTarget)(to, winId)}${via.length ? `(${via.length}via)` : ''}`);
        // Check secure refs on both endpoints before cross-app/mod/capability checks.
        if ((from.ref && this.getRefMeta(from.ref, ctx.host)?.secure) ||
            (to.ref && this.getRefMeta(to.ref, ctx.host)?.secure)) {
            return this.secureRefusal(ctx);
        }
        const fromRes = this.requireRefMeta(from.ref, app, ctx);
        if ('answer' in fromRes) {
            return fromRes.answer;
        }
        const toRes = this.requireRefMeta(to.ref, app, ctx);
        if ('answer' in toRes) {
            return toRes.answer;
        }
        const ungated = (0, intentPolicy_2.rejectUngatedApproval)(ctx);
        if (ungated) {
            return ungated;
        }
        const fromMeta = fromRes.meta;
        const toMeta = toRes.meta;
        const modRes = (0, intentPolicy_2.translatePointerMods)(mods, app, ctx);
        if ('answer' in modRes) {
            return modRes.answer;
        }
        const capErr = (0, intentPolicy_2.checkBgPointerCaps)(app, holdMs > 0, via.length > 0, ctx);
        if (capErr) {
            return capErr;
        }
        const effWinId = winId ??
            (fromMeta && fromMeta.windowId > 0 ? fromMeta.windowId : undefined) ??
            (toMeta && toMeta.windowId > 0 ? toMeta.windowId : undefined);
        const geom = this.getWindowGeom(app, effWinId, ctx.host);
        // macOS supports live fromRef/toRef drag endpoints; Windows driver does not
        // (resolve to cached bounds or dual-anchor points instead).
        let dualFallback = false;
        if (ctx.host.hostOs === 'darwin' && (from.ref || to.ref)) {
            const pureRef = !!from.ref && !!to.ref && via.length === 0;
            if (geom || (pureRef && effWinId !== undefined)) {
                const winFields = geom
                    ? {
                        windowId: geom.windowId,
                        app,
                        expectedWindowWidthPoints: geom.widthPoints,
                        expectedWindowHeightPoints: geom.heightPoints,
                    }
                    : {
                        windowId: effWinId,
                        app,
                        expectedWindowWidthPoints: 0,
                        expectedWindowHeightPoints: 0,
                    };
                const step = await ctx.exec('bg_pointer', 'drag', (0, intentPolicy_2.mk)({
                    type: computer_payload_pb_1.ComputerActionType.DRAG,
                    hasPoint: true,
                    xPoints: from.ref ? 0 : (0, intentPolicy_2.wpt)(from.point[0], geom.widthPoints),
                    yPoints: from.ref ? 0 : (0, intentPolicy_2.wpt)(from.point[1], geom.heightPoints),
                    toXPoints: to.ref ? 0 : (0, intentPolicy_2.wpt)(to.point[0], geom.widthPoints),
                    toYPoints: to.ref ? 0 : (0, intentPolicy_2.wpt)(to.point[1], geom.heightPoints),
                    viaPoints: geom
                        ? via.map(([vx, vy]) => ({
                            xPoints: (0, intentPolicy_2.wpt)(vx, geom.widthPoints),
                            yPoints: (0, intentPolicy_2.wpt)(vy, geom.heightPoints),
                        }))
                        : [],
                    ...(holdMs > 0 ? { holdMs } : {}),
                    modifiers: modRes.mods,
                    ...winFields,
                }), true, {
                    ...(from.ref ? { fromRef: from.ref } : {}),
                    ...(to.ref ? { toRef: to.ref } : {}),
                });
                if (step.kind === 'abort') {
                    return step.answer;
                }
                if (step.kind === 'ok') {
                    const status = step.bgAmbiguous ? 'ambiguous' : 'ok';
                    return ctx.ok(step.app, 'bg_pointer', { status, via: 'bg_pointer', appId: step.app }, {
                        bgAmbiguous: step.bgAmbiguous,
                        repeatSuppressed: step.repeatSuppressed,
                    });
                }
                const f = step.failure;
                const hasDualPoints = (!from.ref || !!from.point) && (!to.ref || !!to.point);
                if (f.bgPointerFired ||
                    f.targetCovered ||
                    f.resnapshot ||
                    !(f.staleOrMissing || f.zeroBounds) ||
                    !hasDualPoints ||
                    !geom) {
                    return ctx.finishFailure(f, 'bg_pointer');
                }
                dualFallback = true;
            }
        }
        const fromPt = (0, intentPolicy_2.resolveTargetPoint)(from, fromMeta, app, ctx, dualFallback);
        if ('answer' in fromPt) {
            return fromPt.answer;
        }
        const toPt = (0, intentPolicy_2.resolveTargetPoint)(to, toMeta, app, ctx, dualFallback);
        if ('answer' in toPt) {
            return toPt.answer;
        }
        if (!geom) {
            return ctx.failCatchable('NO_WINDOW_SCREENSHOT', `NO_WINDOW_SCREENSHOT: drag: no window geometry for ${app}; call app.observe() first`);
        }
        const step = await ctx.exec('bg_pointer', 'drag', (0, intentPolicy_2.mk)({
            type: computer_payload_pb_1.ComputerActionType.DRAG,
            hasPoint: true,
            xPoints: (0, intentPolicy_2.wpt)(fromPt.point[0], geom.widthPoints),
            yPoints: (0, intentPolicy_2.wpt)(fromPt.point[1], geom.heightPoints),
            toXPoints: (0, intentPolicy_2.wpt)(toPt.point[0], geom.widthPoints),
            toYPoints: (0, intentPolicy_2.wpt)(toPt.point[1], geom.heightPoints),
            viaPoints: via.map(([vx, vy]) => ({
                xPoints: (0, intentPolicy_2.wpt)(vx, geom.widthPoints),
                yPoints: (0, intentPolicy_2.wpt)(vy, geom.heightPoints),
            })),
            ...(holdMs > 0 ? { holdMs } : {}),
            modifiers: modRes.mods,
            windowId: geom.windowId,
            app,
            expectedWindowWidthPoints: geom.widthPoints,
            expectedWindowHeightPoints: geom.heightPoints,
        }), true);
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            return ctx.finishFailure(step.failure, 'bg_pointer');
        }
        const status = step.bgAmbiguous ? 'ambiguous' : 'ok';
        return ctx.ok(step.app, 'bg_pointer', { status, via: 'bg_pointer', appId: step.app }, {
            bgAmbiguous: step.bgAmbiguous,
            repeatSuppressed: step.repeatSuppressed,
        });
    }
    async doHover(app, p, ctx) {
        const target = (0, intentPolicy_2.parseTarget)(p['target'], 'target');
        const holdMs = (0, intentPolicy_2.optHoldMs)(p['holdMs']);
        const mods = (0, intentPolicy_2.parseMods)(p['modifiers']);
        const winId = (0, intentPolicy_2.optWinId)(p['windowId'], false);
        ctx.setTarget(app, (0, intentPolicy_2.formatTarget)(target, winId));
        const refRes = this.requireRefMeta(target.ref, app, ctx);
        if ('answer' in refRes) {
            return refRes.answer;
        }
        const ungated = (0, intentPolicy_2.rejectUngatedApproval)(ctx);
        if (ungated) {
            return ungated;
        }
        const refMeta = refRes.meta;
        const effWinId = winId ?? (refMeta && refMeta.windowId > 0 ? refMeta.windowId : undefined);
        const ptRes = (0, intentPolicy_2.resolveTargetPoint)(target, refMeta, app, ctx);
        if ('answer' in ptRes) {
            return ptRes.answer;
        }
        return this.runBgPointer(ctx, {
            app,
            windowId: effWinId,
            type: computer_payload_pb_1.ComputerActionType.MOVE,
            legacyName: 'move',
            point: ptRes.point,
            mods,
            holdMs,
            needsExt: true,
        });
    }
    async execBgClickOnly(ctx, app, windowId, point, approval, parkedCharsTyped) {
        const capErr = (0, intentPolicy_2.checkBgPointerCaps)(app, false, false, ctx);
        if (capErr) {
            ctx.host.restorePendingApproval(approval);
            return { answer: capErr, dispatched: false };
        }
        const geom = this.getWindowGeom(app, windowId, ctx.host);
        if (!geom) {
            ctx.host.restorePendingApproval(approval);
            return {
                answer: ctx.failCatchable('NO_WINDOW_SCREENSHOT', `NO_WINDOW_SCREENSHOT: no window geometry for ${app}; call app.observe() first`),
                dispatched: false,
            };
        }
        const step = await ctx.exec('bg_pointer', 'click', (0, intentPolicy_2.mk)({
            type: computer_payload_pb_1.ComputerActionType.CLICK,
            hasPoint: true,
            xPoints: (0, intentPolicy_2.wpt)(point[0], geom.widthPoints),
            yPoints: (0, intentPolicy_2.wpt)(point[1], geom.heightPoints),
            windowId: geom.windowId,
            app,
            expectedWindowWidthPoints: geom.widthPoints,
            expectedWindowHeightPoints: geom.heightPoints,
        }), true, approval ? { requireApproval: approval } : undefined, false);
        if (step.kind === 'abort') {
            // False if closed during paceInput() before opts.exec ran.
            return {
                answer: step.answer,
                dispatched: ctx.lastRoute === 'bg_pointer',
            };
        }
        if (step.kind === 'fail') {
            if (parkedCharsTyped !== undefined &&
                step.failure.code === 'NEEDS_CONFIRMATION') {
                ctx.noteParkedPartial('bg_pointer', parkedCharsTyped);
            }
            if ((0, intentPolicy_2.shouldRestoreApproval)(step.failure)) {
                ctx.host.restorePendingApproval(approval);
            }
            return {
                answer: ctx.finishFailure(step.failure, 'bg_pointer'),
                dispatched: true,
            };
        }
        return { app: step.app, windowId: geom.windowId };
    }
    async runBgPointer(ctx, req) {
        const modRes = (0, intentPolicy_2.translatePointerMods)(req.mods, req.app, ctx);
        if ('answer' in modRes) {
            ctx.host.restorePendingApproval(req.approval);
            return modRes.answer;
        }
        const capErr = (0, intentPolicy_2.checkBgPointerCaps)(req.app, req.needsExt, false, ctx);
        if (capErr) {
            ctx.host.restorePendingApproval(req.approval);
            return capErr;
        }
        const geom = this.getWindowGeom(req.app, req.windowId, ctx.host);
        if (!geom) {
            ctx.host.restorePendingApproval(req.approval);
            if (req.fallbackOnMissingGeom) {
                return ctx.finishFailure(req.fallbackOnMissingGeom, ctx.lastRoute);
            }
            return ctx.failCatchable('NO_WINDOW_SCREENSHOT', `NO_WINDOW_SCREENSHOT: ${ctx.verb}: no window geometry for ${req.app}; call app.observe() first`);
        }
        const step = await ctx.exec('bg_pointer', req.legacyName, (0, intentPolicy_2.mk)({
            type: req.type,
            hasPoint: true,
            xPoints: (0, intentPolicy_2.wpt)(req.point[0], geom.widthPoints),
            yPoints: (0, intentPolicy_2.wpt)(req.point[1], geom.heightPoints),
            modifiers: modRes.mods,
            ...(req.holdMs > 0 ? { holdMs: req.holdMs } : {}),
            ...(req.scroll
                ? { scrollDx: req.scroll.dx, scrollDy: req.scroll.dy }
                : {}),
            windowId: geom.windowId,
            app: req.app,
            expectedWindowWidthPoints: geom.widthPoints,
            expectedWindowHeightPoints: geom.heightPoints,
        }), true, req.approval ? { requireApproval: req.approval } : undefined);
        if (step.kind === 'abort') {
            return step.answer;
        }
        if (step.kind === 'fail') {
            if ((0, intentPolicy_2.shouldRestoreApproval)(step.failure)) {
                ctx.host.restorePendingApproval(req.approval);
            }
            return ctx.finishFailure(step.failure, 'bg_pointer');
        }
        const status = step.bgAmbiguous ? 'ambiguous' : 'ok';
        return ctx.ok(step.app, 'bg_pointer', { status, via: 'bg_pointer', appId: step.app }, {
            bgAmbiguous: step.bgAmbiguous,
            repeatSuppressed: step.repeatSuppressed,
        });
    }
}
exports.IntentRpcRouter = IntentRpcRouter;
