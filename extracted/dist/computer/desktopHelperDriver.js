"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DesktopHelperDriver = exports.WINDOWS_DRIVER_PROFILE = exports.MACOS_DRIVER_PROFILE = exports.PreviewTargetTracker = exports.WINDOW_OPS = exports.FOREGROUND_OPS = exports.MAX_PREVIEW_TARGETS = exports.GATED_ELEMENT_OPS = exports.GATE_EXTRA_TIMEOUT_MS = void 0;
exports.geometryOf = geometryOf;
exports.focusedOf = focusedOf;
exports.windowOf = windowOf;
exports.actorArgs = actorArgs;
exports.mouseOutcomeOf = mouseOutcomeOf;
exports.boundsOf = boundsOf;
exports.policyArgs = policyArgs;
exports.gateArgs = gateArgs;
exports.gatedOf = gatedOf;
exports.mouseOp = mouseOp;
exports.typeTimeoutMs = typeTimeoutMs;
exports.axTypeTimeoutMs = axTypeTimeoutMs;
exports.windowPointerInBackground = windowPointerInBackground;
exports.rethrowBgFallbackError = rethrowBgFallbackError;
exports.windowBgPointerFallsBack = windowBgPointerFallsBack;
exports.windowClickInBackground = windowClickInBackground;
exports.foregroundStepOf = foregroundStepOf;
exports.unsupportedOf = unsupportedOf;
exports.failure = failure;
exports.codeIdentityOf = codeIdentityOf;
exports.windowsAppIconOf = windowsAppIconOf;
exports.windowIdOf = windowIdOf;
exports.targetWindowId = targetWindowId;
exports.policyPart = policyPart;
const driver_1 = require("../computerActuator/driver");
const appIconFormat_1 = require("./appIconFormat");
const appIdCodec_1 = require("./appIdCodec");
const errors_1 = require("../computerActuator/driver/errors");
/**
 * The AGY Hub's unified computer surface (Layer 3 of the computer actuator):
 * implements ComputerSurfaceDriver and ComputerBackgroundDriver on top of the
 * native `agy-desktop-helper` JSON-lines process (desktopHelper.ts supervises
 * it), parameterized by a frozen {@link DesktopHelperDriverProfile} with zero
 * runtime `process.platform` checks. Each primitive is one helper op; the
 * helper stays authoritative for the deny lists, the per-call allowed apps
 * (§9), system hotkey denies, the browser page policy (R3), and capture
 * redaction, and it enforces the policy each input op carries before posting
 * any event.
 *
 * Temporary per-OS helper gaps are listed in
 * {@link DesktopHelperDriverProfile.unimplementedOps} with a tracking bug and
 * owner, failing closed with `NOT_IMPLEMENTED` (no masking `reason`) instead
 * of optional methods or silent stubs.
 *
 * Kept free of Electron imports so it can be unit tested.
 */
const INPUT_TIMEOUT_MS = 10000;
const FOCUS_APP_TIMEOUT_MS = 25000;
const CAPTURE_TIMEOUT_MS = 15000;
const FOCUSED_TIMEOUT_MS = 5000;
/** bind_app may launch the app (15 s) and wait for its first window (5 s). */
const BIND_APP_TIMEOUT_MS = 25000;
const AX_SNAPSHOT_TIMEOUT_MS = 10000;
const AX_ACTION_TIMEOUT_MS = 10000;
/** click_ref may focus the app first (like focus_app), then clicks. */
const CLICK_REF_TIMEOUT_MS = 25000;
/** fg_restore: 300 ms pointer + 150 ms pre-wait + 500 ms activation poll + 1.5 s Space settle + AX/main-thread margin. */
const FG_RESTORE_TIMEOUT_MS = 8000;
const RESOLVE_APP_TIMEOUT_MS = 5000;
/** code_identity checks a signature (main executable only): a few hundred ms. */
const CODE_IDENTITY_TIMEOUT_MS = 10000;
/** Passive display-icon lookups shed quickly if the helper stalls. */
const ICON_CODE_IDENTITY_TIMEOUT_MS = 2000;
const WINDOW_CAPTURE_TIMEOUT_MS = 15000;
/** Soft-timeout `clear_abort` budget when clearing a stale global fence. */
const CLEAR_STALE_ABORT_TIMEOUT_MS = 3000;
const MAX_RESOLVED_APP_ALIASES = 64;
const SUPPRESS_ALL_FINAL_CAPTURES = '*';
function geometryOf(g) {
    return {
        displayId: g.display_id,
        widthPoints: g.width_points,
        heightPoints: g.height_points,
        widthPixels: g.width_pixels,
        heightPixels: g.height_pixels,
        scaleFactor: g.scale_factor,
    };
}
function focusedOf(f) {
    if (!f) {
        return undefined;
    }
    return {
        appName: f.app_name ?? '',
        appId: f.bundle_id ?? '',
        pid: Number(f.pid ?? 0),
        windowTitle: f.window_title ?? '',
    };
}
/** A helper window report (global points). */
function windowOf(raw) {
    const w = (raw ?? {});
    return {
        windowId: Number(w.window_id ?? 0),
        title: String(w.title ?? ''),
        x: Number(w.x ?? 0),
        y: Number(w.y ?? 0),
        widthPoints: Number(w.width_points ?? 0),
        heightPoints: Number(w.height_points ?? 0),
        scaleFactor: Number(w.scale_factor ?? 0),
    };
}
/** The helper's page reports; verdicts pass through lowercased. */
function browserPagesOf(raw) {
    if (!Array.isArray(raw)) {
        return undefined;
    }
    return raw.map((p) => ({
        appId: String(p.bundle_id ?? ''),
        host: String(p.host ?? ''),
        url: String(p.url ?? ''),
        // Unknown verdicts reach Layer 2 as is, which maps them to UNSPECIFIED.
        verdict: String(p.verdict ?? '').toLowerCase(),
        redacted: p.redacted === true,
    }));
}
/**
 * The agent as the helper's JSON args: {actor: {id, label?, color_index?}},
 * or nothing when the call names no agent. The helper namespaces the agent's
 * refs and fences by it.
 */
function actorArgs(o) {
    const a = o?.actor;
    if (!a || !a.id) {
        return {};
    }
    const actor = { id: a.id };
    if (a.label) {
        actor['label'] = a.label;
    }
    if (a.colorIndex !== undefined) {
        actor['color_index'] = a.colorIndex;
    }
    return { actor };
}
/** An abort scope as the actor argument (id only). */
function actorOf(o) {
    return o?.actorId ? { actor: { id: o.actorId } } : {};
}
/** A valid global point {x, y}, else undefined. */
function pointOf(v) {
    if (!v || typeof v !== 'object') {
        return undefined;
    }
    const o = v;
    const x = o['x'];
    const y = o['y'];
    if (typeof x === 'number' &&
        typeof y === 'number' &&
        Number.isFinite(x) &&
        Number.isFinite(y)) {
        return { x, y };
    }
    return undefined;
}
/** Extracts live global pointer / target metadata from a helper mouse reply. */
function mouseOutcomeOf(r, background) {
    const point = pointOf(r['clicked']) ?? pointOf(r['point']) ?? pointOf(r);
    const fromPoint = pointOf(r['from']);
    const appId = typeof r['bundle_id'] === 'string' && r['bundle_id']
        ? r['bundle_id']
        : undefined;
    const bounds = boundsOf(r['bounds']);
    const windowBounds = boundsOf(r['window_bounds']);
    const bgLanded = r['bg_landed'] === true;
    const occludedSourceFrozen = background && !bgLanded && r['occluded_source_frozen'] === true;
    const bgAmbiguous = r['bg_ambiguous'] === true || occludedSourceFrozen;
    const repeatSuppressed = r['repeat_suppressed'] === true;
    const bgUnlanded = r['bg_landed'] === false && !bgAmbiguous;
    const bgBatchDeferred = r['bg_batch_deferred'] === true;
    const cursorStreamed = r['cursor_streamed'] === true;
    if (!point &&
        !fromPoint &&
        !appId &&
        !bounds &&
        !windowBounds &&
        !background &&
        !bgAmbiguous &&
        !occludedSourceFrozen &&
        !repeatSuppressed &&
        !bgUnlanded &&
        !bgBatchDeferred &&
        !cursorStreamed) {
        return undefined;
    }
    return {
        ...(point ? { point } : {}),
        ...(fromPoint ? { fromPoint } : {}),
        ...(appId ? { appId } : {}),
        ...(bounds ? { bounds } : {}),
        ...(windowBounds ? { windowBounds } : {}),
        ...(background ? { background: true } : {}),
        ...(bgAmbiguous ? { bgAmbiguous: true } : {}),
        ...(occludedSourceFrozen ? { occludedSourceFrozen: true } : {}),
        ...(repeatSuppressed ? { repeatSuppressed: true } : {}),
        ...(bgUnlanded ? { bgLanded: false } : {}),
        ...(bgBatchDeferred ? { bgBatchDeferred: true } : {}),
        ...(cursorStreamed ? { cursorStreamed: true } : {}),
    };
}
/** A helper `bounds` reply (global points), if well formed. */
function boundsOf(raw) {
    const b = raw;
    if (!b || typeof b !== 'object') {
        return undefined;
    }
    const v = [b.x, b.y, b.width, b.height].map(Number);
    if (!v.every(Number.isFinite) || v[2] < 0 || v[3] < 0) {
        return undefined;
    }
    return { x: v[0], y: v[1], width: v[2], height: v[3] };
}
/** The policy as the helper's JSON args (always sends allowed_bundle_ids). */
function policyArgs(policy) {
    const args = {
        allowed_bundle_ids: [...policy.allowedAppIds],
    };
    if (policy.pagePolicy) {
        args['url_policy'] = {
            enforce: policy.pagePolicy.enforce,
            epoch: policy.pagePolicy.epoch,
            policy_blocked_domains: [...policy.pagePolicy.blockedDomains],
        };
    }
    return args;
}
/** The P0-1B gate arguments of a call (SensitiveGate.swift). */
function gateArgs(o, forwardReplayMetadata = true) {
    const g = o?.gate;
    if (!g) {
        return {};
    }
    if ('expectFingerprint' in g) {
        const args = {
            expect_fingerprint: g.expectFingerprint,
        };
        if (forwardReplayMetadata) {
            if (typeof g.approvedRuleId === 'string') {
                args['approved_rule_id'] = g.approvedRuleId;
            }
            if (typeof g.approvedCategory === 'string' &&
                g.approvedCategory.length > 0) {
                args['approved_category'] = g.approvedCategory;
            }
            if (g.approvedSource === 'layer1' || g.approvedSource === 'layer2') {
                args['approved_source'] = g.approvedSource;
            }
            if (g.approvedTier === 'hard' || g.approvedTier === 'standard') {
                args['approved_tier'] = g.approvedTier;
            }
            if (g.replayHardOnly === true) {
                args['gate_mode'] = 'hard_only';
            }
        }
        return args;
    }
    const args = { gate: true };
    if (g.hardOnly === true) {
        args['gate_mode'] = 'hard_only';
    }
    if (g.force) {
        args['gate_force'] = true;
        args['approval_category'] = g.force.category;
    }
    return args;
}
/** Extra time a gated call may take (AX sheet/dialog inspection). */
exports.GATE_EXTRA_TIMEOUT_MS = 6000;
function capStr(v, max) {
    if (typeof v !== 'string') {
        return '';
    }
    const chars = Array.from(v
        .replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim());
    return chars.length > max
        ? chars.slice(0, max - 1).join('') + '…'
        : chars.join('');
}
/**
 * Pure: a helper `gated` reply as a GatedOp, or undefined if malformed (a
 * malformed one is treated as a failure, never as "ran").
 */
function gatedOf(raw) {
    if (!raw || typeof raw !== 'object') {
        return undefined;
    }
    const g = raw;
    const r = g['receipt'];
    const fp = g['fingerprint'];
    if (!r ||
        typeof r !== 'object' ||
        typeof fp !== 'string' ||
        !/^[0-9a-f]{64}$/.test(fp)) {
        return undefined;
    }
    const secureField = r['secure_field'] === true;
    const tier = !secureField && r['tier'] === 'standard'
        ? 'standard'
        : 'hard';
    const pid = typeof r['pid'] === 'number' && Number.isInteger(r['pid']) && r['pid'] > 0
        ? r['pid']
        : undefined;
    const ownerWindowId = typeof r['owner_window_id'] === 'number' &&
        Number.isInteger(r['owner_window_id']) &&
        r['owner_window_id'] > 0
        ? r['owner_window_id']
        : undefined;
    const rawWindowSubrole = capStr(r['window_subrole'], 40).trim();
    const windowSubrole = rawWindowSubrole.length > 0 ? rawWindowSubrole : undefined;
    const rawOrigin = typeof r['web_origin'] === 'string' ? r['web_origin'].trim() : '';
    const originTooLong = rawOrigin.length > 2048;
    const webOrigin = rawOrigin.length > 0 && !originTooLong
        ? rawOrigin.slice(0, 7).toLowerCase() === 'file://'
            ? `file://${rawOrigin.slice(7)}`
            : rawOrigin.toLowerCase()
        : undefined;
    const rawDialogHash = typeof r['dialog_context_hash'] === 'string'
        ? r['dialog_context_hash'].trim().toLowerCase()
        : '';
    const dialogContextHash = /^[0-9a-f]{64}$/.test(rawDialogHash)
        ? rawDialogHash
        : undefined;
    const hostUnreadable = r['host_unreadable'] === true || originTooLong;
    const op = {
        ruleId: capStr(r['rule_id'], 64),
        category: capStr(r['category'], 16),
        tier,
        bundleId: capStr(r['bundle_id'], 255),
        ...(pid ? { pid } : {}),
        appName: capStr(r['app_name'], 120),
        windowId: typeof r['window_id'] === 'number' &&
            Number.isInteger(r['window_id']) &&
            r['window_id'] > 0
            ? r['window_id']
            : 0,
        ...(ownerWindowId ? { ownerWindowId } : {}),
        ...(windowSubrole ? { windowSubrole } : {}),
        ...(r['always_confirm_bundle'] === true ? { alwaysConfirmBundle: true } : {}),
        ...(hostUnreadable ? { hostUnreadable: true } : {}),
        ...(webOrigin ? { webOrigin } : {}),
        ...(dialogContextHash ? { dialogContextHash } : {}),
        windowTitle: capStr(r['window_title'], 120),
        role: capStr(r['role'], 40),
        subrole: capStr(r['subrole'], 40),
        identifier: capStr(r['identifier'], 120),
        label: capStr(r['label'], 120),
        method: capStr(r['method'], 64),
        textToSend: capStr(r['text_to_send'], 500),
        recipient: capStr(r['recipient'], 120),
        host: capStr(r['host'], 120),
        secureField,
        fingerprint: fp,
    };
    return op;
}
/** The helper op and args of a pointer action. */
function mouseOp(a) {
    const r = mouseOpOf(a);
    const w = a.window;
    if (w) {
        // Window-scoped coordinates: the helper re-reads the window, checks it
        // and maps the points onto its live frame (WindowClick.swift).
        r.args['window_id'] = w.id;
        r.args['app'] = w.appId;
        r.args['expected_width'] = w.expectedWidth;
        r.args['expected_height'] = w.expectedHeight;
    }
    return r;
}
function mouseOpOf(a) {
    switch (a.type) {
        case 'click': {
            let op = 'click';
            if (a.button === 'right') {
                op = 'right_click';
            }
            else if (a.button === 'middle') {
                op = 'middle_click';
            }
            else if (a.clickCount === 3) {
                op = 'triple_click';
            }
            else if (a.clickCount === 2) {
                op = 'double_click';
            }
            return {
                op,
                args: {
                    x: a.x,
                    y: a.y,
                    ...(a.holdMs !== undefined &&
                        Number.isFinite(a.holdMs) &&
                        a.holdMs > 0
                        ? { hold_ms: a.holdMs }
                        : {}),
                    modifiers: [...(a.modifiers ?? [])],
                },
            };
        }
        case 'move':
            return {
                op: 'move',
                args: {
                    x: a.x,
                    y: a.y,
                    ...(a.modifiers?.length ? { modifiers: [...a.modifiers] } : {}),
                    ...(a.holdMs !== undefined &&
                        Number.isFinite(a.holdMs) &&
                        a.holdMs > 0
                        ? { hold_ms: a.holdMs }
                        : {}),
                },
            };
        case 'drag':
            return {
                op: 'drag',
                args: {
                    x: a.x,
                    y: a.y,
                    to_x: a.toX,
                    to_y: a.toY,
                    ...(a.window && a.fromRef ? { from_ref: a.fromRef } : {}),
                    ...(a.window && a.toRef ? { to_ref: a.toRef } : {}),
                    ...(a.viaPoints?.length
                        ? { via: a.viaPoints.map((pt) => [pt.x, pt.y]) }
                        : {}),
                    ...(a.holdMs !== undefined &&
                        Number.isFinite(a.holdMs) &&
                        a.holdMs > 0
                        ? { hold_ms: a.holdMs }
                        : {}),
                    modifiers: [...(a.modifiers ?? [])],
                },
            };
        case 'scroll':
            return {
                op: 'scroll',
                args: {
                    ...(a.x !== undefined && a.y !== undefined ? { x: a.x, y: a.y } : {}),
                    dx: a.deltaXLines,
                    dy: a.deltaYLines,
                    modifiers: [...(a.modifiers ?? [])],
                },
            };
    }
}
/**
 * Typing timeout: ~60 ms per character, plus Return/Tab cost a key tap, a
 * 200 ms settle and two focus checks in the helper.
 */
function typeTimeoutMs(text) {
    return (INPUT_TIMEOUT_MS +
        60 * [...text].length +
        300 * (text.match(/[\n\r\t]/g)?.length ?? 0));
}
/**
 * Background typing timeout: 10 s base + 40 ms per Unicode scalar rune so max
 * 1500-rune payloads finish comfortably before timeout.
 */
function axTypeTimeoutMs(text) {
    return AX_ACTION_TIMEOUT_MS + 40 * [...text].length;
}
const UNSUPPORTED_REASONS = new Set([
    'NO_AX_ACTION',
    'SHOW_MENU_ONLY',
    'SELECTION_IGNORED',
    'CONFIRM_UNSUPPORTED',
    'BRIDGE_UNAVAILABLE',
    'OS_UNTESTED',
    'BRIDGE_DEGRADED',
    'NON_STANDARD_WINDOW',
    'WINDOW_UNIDENTIFIED',
    'TARGET_COVERED',
    'APP_FRONTMOST',
    'USER_IDLE',
    'NOT_FOCUSED',
    'SECURE_FIELD',
    'ELEMENT_OFF_VIEWPORT',
]);
const UNSUPPORTED_FALLBACKS = new Set([
    'NONE',
    'RESNAPSHOT',
    'ALTERNATIVE',
    'FOREGROUND_STEP',
    'ASK_USER',
    'WAIT_FOR_USER',
]);
/** Any window-scoped click, move (hover), drag, or scroll eligible for background-first M4. */
function windowPointerInBackground(a) {
    return ((a.type === 'click' ||
        a.type === 'move' ||
        a.type === 'drag' ||
        a.type === 'scroll') &&
        !!a.window);
}
/**
 * Explicit positive allowlist of safe pre-post `unsupported.reason` codes where
 * `window_bg_pointer` may fall back to the foreground route. Never falls back
 * on policy, security, gate, user-idle, abort, invalid-window, or helper
 * timeout (`ACTION_FAILED` without an allowlisted reason) errors.
 */
const BG_POINTER_FALLBACK_REASONS = new Set([
    'NO_AX_ACTION',
    'OS_UNTESTED',
    'BRIDGE_UNAVAILABLE',
    'BRIDGE_DEGRADED',
    'NON_STANDARD_WINDOW',
    'WINDOW_UNIDENTIFIED',
    'APP_FRONTMOST',
    'TARGET_COVERED',
    'SHOW_MENU_ONLY',
]);
function isGateUnsupportedError(de) {
    const code = (0, errors_1.unsupportedCodeBase)(de.unsupported?.code);
    return de.reason === 'GATE_UNSUPPORTED' || code === 'gate_unsupported';
}
function isPureAppFrontmostAskUser(u) {
    if (!u || u.reason !== 'APP_FRONTMOST' || u.fallback !== 'ASK_USER') {
        return false;
    }
    const base = (0, errors_1.unsupportedCodeBase)(u.code);
    return ((base === '' || base === 'app_frontmost') &&
        !(0, errors_1.hasNonFgPolicyToken)(u.code, { allowAppFrontmost: true }));
}
function isHoverOccludedError(de) {
    if (de instanceof driver_1.ComputerGatedError ||
        de.code !== 'ACTION_FAILED' ||
        isGateUnsupportedError(de) ||
        (0, errors_1.isFgPostRaiseCoverCode)(de.unsupported?.code) ||
        (0, errors_1.hasNonFgPolicyToken)(de.reason) ||
        (0, errors_1.hasNonFgPolicyToken)(de.unsupported?.reason) ||
        (0, errors_1.hasNonFgPolicyToken)(de.unsupported?.code)) {
        return false;
    }
    const code = (0, errors_1.unsupportedCodeBase)(de.unsupported?.code);
    return code === 'hover_occluded' || de.reason === 'HOVER_OCCLUDED';
}
function isGateBgUnresolvableError(de) {
    if (de instanceof driver_1.ComputerGatedError ||
        de.code !== 'ACTION_FAILED' ||
        isGateUnsupportedError(de) ||
        (0, errors_1.isFgPostRaiseCoverCode)(de.unsupported?.code) ||
        (0, errors_1.hasNonFgPolicyToken)(de.reason) ||
        (0, errors_1.hasNonFgPolicyToken)(de.unsupported?.reason) ||
        (0, errors_1.hasNonFgPolicyToken)(de.unsupported?.code)) {
        return false;
    }
    const code = (0, errors_1.unsupportedCodeBase)(de.unsupported?.code);
    return (de.reason === 'GATE_BG_UNRESOLVABLE' || code === 'gate_bg_unresolvable');
}
function isRetryOnlyEscalationCode(code) {
    if ((0, driver_1.hasSkyLightFallbackCodeHead)(code)) {
        return !(0, driver_1.isCleanSkyLightFallbackCode)(code);
    }
    if ((0, errors_1.isFgPostRaiseCoverCode)(code) || (0, errors_1.hasNonFgPolicyToken)(code)) {
        return false;
    }
    const base = (0, errors_1.unsupportedCodeBase)(code);
    return (base === 'not_focused' ||
        base === 'check_budget' ||
        base.startsWith('covered_'));
}
function isBgSkyLightFallbackFailedError(de) {
    const u = de.unsupported;
    if (!u || !(0, driver_1.isCleanSkyLightFallbackCode)(u.code)) {
        return false;
    }
    if (u.reason === 'SECURE_FIELD' ||
        u.reason === 'USER_IDLE' ||
        u.reason === 'APP_FRONTMOST' ||
        u.reason === 'CONFIRM_UNSUPPORTED' ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(u.reason) ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(de.reason) ||
        (0, driver_1.isSkyLightFallbackBlockedToken)(de.code)) {
        return false;
    }
    return de.code === 'ACTION_FAILED' || de.code === 'TARGET_CHANGED';
}
const PRESERVED_NON_FG_FALLBACKS = new Set([
    'ASK_USER',
    'WAIT_FOR_USER',
    'ALTERNATIVE',
    'NONE',
]);
function rethrowBgFallbackError(err) {
    if (err instanceof driver_1.ComputerGatedError) {
        throw err;
    }
    if (err instanceof driver_1.ComputerDriverError &&
        isBgSkyLightFallbackFailedError(err)) {
        const u = err.unsupported;
        const fallback = PRESERVED_NON_FG_FALLBACKS.has(u.fallback)
            ? u.fallback
            : 'FOREGROUND_STEP';
        throw new driver_1.ComputerDriverError(err.code, err.message, {
            appId: err.appId,
            reason: err.reason ?? 'ACTION_NOT_SUPPORTED',
            unsupported: {
                reason: u.reason,
                fallback,
                code: u.code,
                ref: u.ref,
                ...(u.attemptedRoutes ? { attemptedRoutes: [...u.attemptedRoutes] } : {}),
            },
        });
    }
    if (err instanceof driver_1.ComputerDriverError && isGateBgUnresolvableError(err)) {
        const u = err.unsupported;
        const reason = u?.reason && UNSUPPORTED_REASONS.has(u.reason)
            ? u.reason
            : 'NON_STANDARD_WINDOW';
        throw new driver_1.ComputerDriverError('ACTION_FAILED', err.message, {
            appId: err.appId,
            reason: 'GATE_BG_UNRESOLVABLE',
            unsupported: {
                reason,
                fallback: u?.fallback === 'ASK_USER' ||
                    u?.fallback === 'WAIT_FOR_USER' ||
                    u?.fallback === 'ALTERNATIVE'
                    ? u.fallback
                    : 'FOREGROUND_STEP',
                code: u?.code && (0, errors_1.unsupportedCodeBase)(u.code) === 'gate_bg_unresolvable'
                    ? u.code.trim()
                    : 'gate_bg_unresolvable',
                ref: u?.ref ?? '',
            },
        });
    }
    if (err instanceof driver_1.ComputerDriverError && isHoverOccludedError(err)) {
        const u = err.unsupported;
        const reason = u?.reason && UNSUPPORTED_REASONS.has(u.reason)
            ? u.reason
            : 'TARGET_COVERED';
        throw new driver_1.ComputerDriverError('ACTION_FAILED', err.message, {
            appId: err.appId,
            reason: 'HOVER_OCCLUDED',
            unsupported: {
                reason,
                fallback: u?.fallback === 'ASK_USER' || u?.fallback === 'WAIT_FOR_USER'
                    ? u.fallback
                    : 'FOREGROUND_STEP',
                code: u?.code?.trim() || 'hover_occluded',
                ref: u?.ref ?? '',
                ...(u?.attemptedRoutes
                    ? { attemptedRoutes: [...u.attemptedRoutes] }
                    : {}),
            },
        });
    }
    if (windowBgPointerFallsBack(err)) {
        const de = err;
        const u = de.unsupported;
        const defaultFallback = isRetryOnlyEscalationCode(u?.code)
            ? 'RESNAPSHOT'
            : 'FOREGROUND_STEP';
        const fallback = u?.fallback && u.fallback !== 'NONE' ? u.fallback : defaultFallback;
        throw new driver_1.ComputerDriverError('ACTION_FAILED', de.message, {
            appId: de.appId,
            reason: de.reason ?? 'ACTION_NOT_SUPPORTED',
            unsupported: {
                reason: u?.reason && UNSUPPORTED_REASONS.has(u.reason)
                    ? u.reason
                    : 'NO_AX_ACTION',
                fallback,
                code: u?.code?.trim() ?? 'bg_pointer_unavailable',
                ref: u?.ref ?? '',
                ...(u?.attemptedRoutes
                    ? { attemptedRoutes: [...u.attemptedRoutes] }
                    : {}),
            },
        });
    }
    throw err;
}
function windowBgPointerFallsBack(err) {
    if (err instanceof driver_1.ComputerGatedError) {
        return false;
    }
    if (!(err instanceof driver_1.ComputerDriverError)) {
        return false;
    }
    if (err.code !== 'ACTION_FAILED') {
        return false;
    }
    // Never fall back on genuine security/policy/foreground gate refusals,
    // policy-tainted subtags (e.g. `gate_bg_unresolvable:secure_field`),
    // post-raise/overlay cover (`covered_after_raise*`, `covered_by_overlay*`),
    // or explicit `WAIT_FOR_USER` / non-frontmost `ASK_USER` stops. Pure
    // `APP_FRONTMOST` remains eligible on authorized FG calls via `BG_POINTER_FALLBACK_REASONS`.
    if (isGateUnsupportedError(err) ||
        (0, errors_1.isFgPostRaiseCoverCode)(err.unsupported?.code) ||
        (0, errors_1.hasNonFgPolicyToken)(err.reason, { allowAppFrontmost: true }) ||
        (0, errors_1.hasNonFgPolicyToken)(err.unsupported?.reason, { allowAppFrontmost: true }) ||
        (0, errors_1.hasNonFgPolicyToken)(err.unsupported?.code, { allowAppFrontmost: true }) ||
        err.unsupported?.fallback === 'WAIT_FOR_USER' ||
        (err.unsupported?.fallback === 'ASK_USER' &&
            !isPureAppFrontmostAskUser(err.unsupported))) {
        return false;
    }
    // Background-only gate resolution failure: on an already-authorized
    // `foreground: true` call (`backgroundOnly !== true`), advance to the
    // foreground route where live `gateForeground` inspects the active window
    // (confirming sensitive targets and failing closed with `GATE_UNSUPPORTED`
    // + `ASK_USER` if still unresolvable). When `backgroundOnly === true`,
    // `rethrowBgFallbackError` intercepts first and never touches foreground.
    if (isGateBgUnresolvableError(err)) {
        return true;
    }
    // Older helper without window_bg_pointer falls through cleanly.
    if (err.message.includes("unknown op 'window_bg_pointer'")) {
        return true;
    }
    return (!!err.unsupported?.reason &&
        BG_POINTER_FALLBACK_REASONS.has(err.unsupported.reason));
}
/**
 * Post-dispatch `SELECTION_IGNORED` fallback for callers that explicitly permit
 * foreground (`backgroundOnly !== true`, i.e. `req.foreground === true`). Kept
 * separate from `BG_POINTER_FALLBACK_REASONS` and `windowBgPointerFallsBack` so
 * those remain strictly pre-dispatch; `window_bg_pointer` emits this only on a
 * verified-idempotent, non-frozen, zero-change single unmodified left click.
 */
function isVerifiedSelectionIgnoredFallback(err) {
    if (err instanceof driver_1.ComputerGatedError) {
        return false;
    }
    if (!(err instanceof driver_1.ComputerDriverError)) {
        return false;
    }
    return (err.code === 'ACTION_FAILED' &&
        err.reason === 'SELECTION_UNCHANGED' &&
        err.unsupported?.reason === 'SELECTION_IGNORED' &&
        err.unsupported.fallback === 'FOREGROUND_STEP');
}
/** A window-scoped left single click with no modifiers: background first. */
function windowClickInBackground(a) {
    return (a.type === 'click' &&
        !!a.window &&
        (a.button ?? 'left') === 'left' &&
        (a.clickCount ?? 1) === 1 &&
        !(a.modifiers?.length ?? 0));
}
/** The helper's foreground_step (a step's front-app restore), bounded. */
function foregroundStepOf(v) {
    if (!v || typeof v !== 'object') {
        return undefined;
    }
    const fs = v;
    const skipped = String(fs['skipped'] ?? '');
    const pointerSkipped = String(fs['pointer_skipped'] ?? '');
    return {
        app: String(fs['app'] ?? '').slice(0, 256),
        restoredFront: fs['restored_front'] === true,
        restoredBundleId: String(fs['restored_bundle_id'] ?? '').slice(0, 256),
        skipped: /^[a-z_]{0,32}$/.test(skipped) ? skipped : '',
        ...('pointer_restored' in fs
            ? {
                pointerRestored: fs['pointer_restored'] === true,
                pointerSkipped: /^[a-z_]{0,32}$/.test(pointerSkipped)
                    ? pointerSkipped
                    : '',
            }
            : {}),
    };
}
const WIRE_UNSUPPORTED_CODE_RE = /^[a-z0-9_:A-Z]{1,64}$/;
/** The helper's structured refusal, only with known reason and fallback. */
function unsupportedOf(v) {
    if (!v || typeof v !== 'object') {
        return undefined;
    }
    const o = v;
    const reason = o['reason'];
    const rawFallback = o['fallback'];
    if (typeof reason !== 'string' ||
        typeof rawFallback !== 'string' ||
        !UNSUPPORTED_FALLBACKS.has(rawFallback)) {
        return undefined;
    }
    const rawCode = o['code'];
    const validCode = typeof rawCode === 'string' && WIRE_UNSUPPORTED_CODE_RE.test(rawCode);
    const isBgAmbiguousUnspecified = reason === 'REASON_UNSPECIFIED' &&
        validCode &&
        (0, errors_1.unsupportedCodeBase)(rawCode) === 'bg_ambiguous' &&
        !(0, errors_1.hasNonFgPolicyToken)(rawCode);
    if (!UNSUPPORTED_REASONS.has(reason) && !isBgAmbiguousUnspecified) {
        return undefined;
    }
    let fallback = rawFallback;
    let code = '';
    if (validCode) {
        code = rawCode;
        if (fallback === 'FOREGROUND_STEP' && (0, errors_1.isFgPostRaiseCoverCode)(rawCode)) {
            fallback = 'ASK_USER';
        }
    }
    else if (typeof rawCode === 'string' && (0, errors_1.hasNonFgPolicyToken)(rawCode)) {
        // Fail closed before wire sanitization: never strip a policy-tainted or
        // overlong subtag (e.g. `gate_bg_unresolvable/app_denied`,
        // `covered_by_overlay/hud`, or >64-byte `:secure_field`) down to `''`.
        code = (0, errors_1.canonicalNonFgPolicyCode)(rawCode);
        if (fallback === 'FOREGROUND_STEP') {
            fallback = (0, errors_1.isWaitForUserPolicyToken)(rawCode)
                ? 'WAIT_FOR_USER'
                : 'ASK_USER';
        }
    }
    else if (typeof rawCode === 'string' && (0, errors_1.isFgPostRaiseCoverCode)(rawCode)) {
        code = 'covered_after_raise';
        if (fallback === 'FOREGROUND_STEP') {
            fallback = 'ASK_USER';
        }
    }
    else if (rawCode !== undefined &&
        rawCode !== '' &&
        !(0, errors_1.hasNonFgPolicyToken)(reason, { allowAppFrontmost: true })) {
        code = 'gate_unsupported';
        if (fallback === 'FOREGROUND_STEP') {
            fallback = 'ASK_USER';
        }
    }
    const ref = typeof o['ref'] === 'string' && /^[\w:.-]{1,64}$/.test(o['ref'])
        ? o['ref']
        : '';
    const rawRoutes = o['attempted_routes'];
    const attemptedRoutes = Array.isArray(rawRoutes) &&
        rawRoutes.length >= 1 &&
        rawRoutes.length <= 4 &&
        rawRoutes.every((x) => typeof x === 'string' && /^[a-z_]{1,24}$/.test(x))
        ? [...rawRoutes]
        : undefined;
    return attemptedRoutes
        ? { reason, fallback, code, ref, attemptedRoutes }
        : { reason, fallback, code, ref };
}
function hasMalformedRawUnsupportedCode(v) {
    if (!v || typeof v !== 'object') {
        return false;
    }
    const rawCode = v['code'];
    return (rawCode !== undefined &&
        rawCode !== '' &&
        !(typeof rawCode === 'string' && WIRE_UNSUPPORTED_CODE_RE.test(rawCode)));
}
/**
 * Synthesizes a fail-closed non-foreground `UnsupportedInfo` when a reply with
 * an escalating `reason` (`GATE_BG_UNRESOLVABLE` / `HOVER_OCCLUDED`) carried a
 * non-null `unsupported` object that `unsupportedOf` rejected (e.g.
 * `reason: 'REASON_UNSPECIFIED'` with `code: 'gate_bg_unresolvable/app_denied'`
 * or `code: 'bg_ambiguous:secure_field'`, or an unknown `reason`/`fallback`),
 * preserving any canonical policy / `WAIT_FOR_USER` / `covered_after_raise` stop.
 */
function failClosedRejectedUnsupported(raw) {
    const o = Array.isArray(raw) ? {} : raw;
    const rawReason = typeof o['reason'] === 'string' ? o['reason'] : '';
    const rawFallback = typeof o['fallback'] === 'string' ? o['fallback'] : '';
    const rawCode = typeof o['code'] === 'string' ? o['code'] : '';
    const clampFront = (c) => c === 'app_frontmost' ? 'gate_unsupported' : c;
    const combinedPolicy = [rawCode, rawReason].filter(Boolean).join(':');
    let code = 'gate_unsupported';
    if (combinedPolicy && (0, errors_1.hasNonFgPolicyToken)(combinedPolicy)) {
        code = clampFront((0, errors_1.canonicalNonFgPolicyCode)(combinedPolicy));
    }
    else if (rawCode && (0, errors_1.isFgPostRaiseCoverCode)(rawCode)) {
        code = 'covered_after_raise';
    }
    else if (rawFallback && (0, errors_1.isWaitForUserPolicyToken)(rawFallback)) {
        code = 'user_idle';
    }
    const waitStop = code !== 'secure_field' &&
        (rawFallback === 'WAIT_FOR_USER' ||
            (0, errors_1.isWaitForUserPolicyToken)(code) ||
            (code === 'gate_unsupported' && (0, errors_1.isWaitForUserPolicyToken)(rawReason)));
    const fallback = waitStop ? 'WAIT_FOR_USER' : 'ASK_USER';
    let reason = 'NO_AX_ACTION';
    if (UNSUPPORTED_REASONS.has(rawReason) && rawReason !== 'APP_FRONTMOST') {
        reason = rawReason;
    }
    else if (code === 'secure_field') {
        reason = 'SECURE_FIELD';
    }
    else if (waitStop) {
        reason = 'USER_IDLE';
    }
    else if (code === 'covered_after_raise' || code === 'covered_by_overlay') {
        reason = 'TARGET_COVERED';
    }
    const ref = typeof o['ref'] === 'string' && /^[\w:.-]{1,64}$/.test(o['ref'])
        ? o['ref']
        : '';
    return { reason, fallback, code, ref };
}
/** A failed helper reply as the driver error Layer 2 reports. */
function failure(r) {
    const blocked = typeof r['blocked_host'] === 'string' && r['blocked_host']
        ? r['blocked_host']
        : undefined;
    // The app the op reached before it failed (F2, TARGET_CHANGED mapping).
    const app = typeof r['bundle_id'] === 'string' && r['bundle_id']
        ? r['bundle_id']
        : undefined;
    // A finer reason under error_code (e.g. SECURE_FIELD_REFUSED), if any.
    const reason = typeof r['reason'] === 'string' && /^[A-Z][A-Z_]{1,63}$/.test(r['reason'])
        ? r['reason']
        : undefined;
    const rawUnsupported = r['unsupported'];
    let unsupported = unsupportedOf(rawUnsupported);
    if (reason === 'GATE_BG_UNRESOLVABLE' || reason === 'HOVER_OCCLUDED') {
        if (!unsupported &&
            rawUnsupported !== null &&
            typeof rawUnsupported === 'object') {
            unsupported = failClosedRejectedUnsupported(rawUnsupported);
        }
        else if (unsupported &&
            !unsupported.code &&
            hasMalformedRawUnsupportedCode(rawUnsupported)) {
            const waitStop = unsupported.fallback === 'WAIT_FOR_USER' ||
                (0, errors_1.isWaitForUserPolicyToken)(unsupported.reason);
            const canon = (0, errors_1.hasNonFgPolicyToken)(unsupported.reason)
                ? (0, errors_1.canonicalNonFgPolicyCode)(unsupported.reason)
                : 'gate_unsupported';
            unsupported = {
                ...unsupported,
                fallback: waitStop ? 'WAIT_FOR_USER' : 'ASK_USER',
                code: canon === 'app_frontmost' ? 'gate_unsupported' : canon,
            };
        }
    }
    const foregroundStep = foregroundStepOf(r['foreground_step']);
    const options = {};
    if (foregroundStep) {
        options.foregroundStep = foregroundStep;
    }
    if (unsupported) {
        options.unsupported = unsupported;
    }
    if (blocked) {
        options.blockedHost = blocked;
    }
    if (app) {
        options.appId = app;
    }
    if (reason) {
        options.reason = reason;
    }
    const rawBounce = r['self_hub_bounce'];
    const validBounce = rawBounce === 'frontmost' ||
        rawBounce === 'point' ||
        rawBounce === 'after_action'
        ? rawBounce
        : undefined;
    if (r['is_self_hub'] === true &&
        validBounce !== undefined &&
        typeof r['pid'] === 'number' &&
        Number.isSafeInteger(r['pid']) &&
        r['pid'] > 1) {
        options.pid = r['pid'];
        options.isSelfHub = true;
        options.selfHubBounce = validBounce;
    }
    if (typeof r['fg_session_opened'] === 'boolean') {
        options.fgSessionOpened = r['fg_session_opened'];
    }
    return new driver_1.ComputerDriverError((r.error_code ?? 'ACTION_FAILED'), r.error ?? 'ACTION_FAILED: unknown helper error', blocked ||
        app ||
        reason ||
        unsupported ||
        foregroundStep ||
        options.isSelfHub !== undefined ||
        options.fgSessionOpened !== undefined
        ? options
        : undefined);
}
const TEAM_ID_RE = /^[A-Z0-9]{10}$/;
/** Pure: the helper's code_identity reply, or undefined if malformed. */
function codeIdentityOf(r) {
    const s = (k, max = 256) => {
        const v = r[k];
        return typeof v === 'string' && v.length > 0 && v.length <= max
            ? v
            : undefined;
    };
    const bundleId = s('bundle_id');
    if (!bundleId) {
        return undefined;
    }
    const verified = r['verified'] === true;
    const platform = verified && r['platform'] === true;
    const team = s('team_id', 10);
    const out = {
        bundleId,
        appName: s('app_name') ?? bundleId,
        running: r['running'] === true,
        verified,
        platform,
    };
    if (verified && !platform && team && TEAM_ID_RE.test(team)) {
        out.teamId = team;
    }
    if (verified && !platform && !out.teamId) {
        // A verified reply always names its anchor; anything else isn't trusted.
        out.verified = false;
        out.reason = 'no_anchor';
    }
    const sid = s('signing_id');
    if (sid) {
        out.signingId = sid;
    }
    const reason = s('reason', 64);
    if (!out.verified && reason && !out.reason) {
        out.reason = reason;
    }
    if (typeof r['pid'] === 'number' && Number.isInteger(r['pid'])) {
        out.pid = r['pid'];
    }
    if (typeof r['launch_ms'] === 'number' && Number.isFinite(r['launch_ms'])) {
        out.launchMs = r['launch_ms'];
    }
    // 64 px PNGs are a few KB; cap raw base64 so the full
    // `data:image/png;base64,...` URL fits in 128 KiB (131,072 chars).
    const icon = s('icon_png', appIconFormat_1.MAX_APP_ICON_PNG_BASE64_LENGTH);
    if (icon && (0, appIconFormat_1.isStrictPaddedBase64)(icon)) {
        out.iconPng = icon;
    }
    return out;
}
const WINDOWS_SIGNER_ANCHORS = new Set([
    'microsoft_root',
    'microsoft_store',
    'authenticode',
]);
/**
 * Pure: parses the Windows helper's read-only `app_icon` reply, or returns
 * undefined when malformed. Never populates Apple `teamId` (Windows does not
 * expose P0-1A `code_identity`), and pins `appName` to canonical `bundleId` so
 * untrusted PE metadata can never spoof display names.
 */
function windowsAppIconOf(r) {
    const s = (k, max = 256) => {
        const v = r[k];
        return typeof v === 'string' && v.length > 0 && v.length <= max
            ? v
            : undefined;
    };
    const bundleId = s('bundle_id', 255);
    if (!(0, appIconFormat_1.isValidAppIconBundleId)(bundleId)) {
        return undefined;
    }
    const verified = r['verified'] === true;
    const platform = verified && r['platform'] === true;
    const out = {
        bundleId,
        appName: bundleId,
        running: r['running'] === true,
        verified,
        platform,
    };
    if (verified) {
        const anchorRaw = s('signer_anchor', 32);
        const anchor = anchorRaw && WINDOWS_SIGNER_ANCHORS.has(anchorRaw)
            ? anchorRaw
            : undefined;
        const sha = s('signer_sha256', 64);
        const validSha = sha && appIconFormat_1.SIGNER_SHA256_RE.test(sha) ? sha : undefined;
        if (!anchor || !validSha || (platform && anchor !== 'microsoft_root')) {
            out.verified = false;
            out.platform = false;
            out.reason = 'no_anchor';
        }
        else {
            out.signerAnchor = anchor;
            out.signerSha256 = validSha;
        }
    }
    const reason = s('reason', 64);
    if (!out.verified && reason && !out.reason) {
        out.reason = reason;
    }
    if (typeof r['pid'] === 'number' &&
        Number.isInteger(r['pid']) &&
        r['pid'] > 0) {
        out.pid = r['pid'];
    }
    if (typeof r['launch_ms'] === 'number' &&
        Number.isFinite(r['launch_ms']) &&
        r['launch_ms'] > 0) {
        out.launchMs = r['launch_ms'];
    }
    const icon = s('icon_png', appIconFormat_1.MAX_APP_ICON_PNG_BASE64_LENGTH);
    if (icon && (0, appIconFormat_1.isStrictPaddedBase64)(icon)) {
        out.iconPng = icon;
    }
    return out;
}
/**
 * Element ops that the helper's P0-1B SensitiveGate classifies. Any other
 * element op fails closed via assertNoGate so a call never forwards gate keys
 * to an ungated op (note `ax_menu` calls `input()` directly, not `element()`).
 */
exports.GATED_ELEMENT_OPS = new Set([
    'ax_key',
    'ax_press',
    'ax_select',
    'ax_set_value',
    'ax_type',
    'click_ref',
]);
/** Most preview targets remembered (oldest dropped first). */
exports.MAX_PREVIEW_TARGETS = 32;
exports.FOREGROUND_OPS = new Set([
    'screenshot',
    'click',
    'double_click',
    'triple_click',
    'right_click',
    'middle_click',
    'move',
    'drag',
    'scroll',
    'key',
    'type',
]);
exports.WINDOW_OPS = new Set([
    // Only via notePreviewTarget: the helper's bind_app carries no policy.
    'bind_app',
    'open_file',
    'ax_snapshot',
    'ax_press',
    'ax_set_value',
    'ax_select',
    'ax_scroll',
    'ax_key',
    'ax_type',
    'ax_menu',
    'window_screenshot',
    'click_ref',
    'window_click',
    'window_bg_pointer',
]);
/** A positive integer window id, else 0. */
function windowIdOf(v) {
    return typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : 0;
}
/**
 * The window a window op reached: its reply's window, else the one it asked
 * for (when it was for the same app or window-scoped), else the agent's
 * previous one there.
 */
function targetWindowId(appId, r, args, previous, normalize) {
    const w = r['window'];
    const replied = (w && typeof w === 'object'
        ? windowIdOf(w['window_id'])
        : 0) || windowIdOf(r['window_id']);
    const askedApp = typeof args['app'] === 'string' ? normalize(args['app']) : undefined;
    const sameApp = askedApp !== undefined && (0, appIdCodec_1.sameAppId)(askedApp, normalize(appId));
    const asked = sameApp || args['app'] === undefined ? windowIdOf(args['window_id']) : 0;
    return replied || asked || (previous?.windowId ?? 0);
}
/** The policy part of a helper request, copied. */
function policyPart(args) {
    const out = {};
    if (Array.isArray(args['allowed_bundle_ids'])) {
        out['allowed_bundle_ids'] = [...args['allowed_bundle_ids']];
    }
    if (args['url_policy'] && typeof args['url_policy'] === 'object') {
        out['url_policy'] = JSON.parse(JSON.stringify(args['url_policy']));
    }
    return out;
}
/**
 * Tracks the most recent preview targets reached by policy-carrying helper ops,
 * shared by the macOS and Windows surface drivers.
 */
class PreviewTargetTracker {
    constructor(opts = {}) {
        /** Preview targets by "<actor>\n<mode>\n<app>", insertion = recency. */
        this.targets = new Map();
        /**
         * Last positive PID explicitly reported for each target key, retained across
         * PID-less window hops (e.g. `WindowInfo` on Windows or older `ax_snapshot`
         * replies) without stamping a stale `t.pid`, so a subsequent restart with a
         * new PID never inherits the old instance's `windowId`.
         */
        this.lastSeenPids = new Map();
        this.listeners = new Set();
        this.now = opts.now ?? (() => Date.now());
        this.normalizePreviewAppId = opts.normalizeAppId ?? ((id) => id);
        this.allowDisplay = opts.allowDisplay ?? true;
    }
    /** The preview targets, most recent first. */
    list() {
        return [...this.targets.values()].reverse();
    }
    /** Iterates stored targets in insertion order. */
    values() {
        return this.targets.values();
    }
    /** Called whenever the targets change. */
    onChange(listener) {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }
    /** Previews a just-bound app's window (recorded as a bind_app target). */
    noteBoundApp(appId, o) {
        const windowId = windowIdOf(o.windowId);
        const pid = windowIdOf(o.pid);
        this.record('bind_app', {
            app: appId,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...(windowId > 0 ? { window_id: windowId } : {}),
            ...(pid > 0 ? { pid } : {}),
        }, {
            ok: true,
            ...(windowId > 0 ? { window_id: windowId } : {}),
            ...(pid > 0 ? { pid } : {}),
        });
    }
    /** Forgets an agent's targets (its lease ended or it was stopped). */
    forget(actorId) {
        let changed = false;
        for (const [k, t] of this.targets) {
            if (t.actorId === actorId) {
                this.targets.delete(k);
                this.lastSeenPids.delete(k);
                changed = true;
            }
        }
        if (changed) {
            this.emit();
        }
    }
    /**
     * Drops preview targets that reference any revoked bundle/exe ID (either as
     * the window target's `appId` or in its stored `allowed_bundle_ids` policy
     * args) so policy revocations immediately tear down active previews. When
     * `options.excludeActorIds` is provided (for example on `Always -> Ask`
     * downgrade, where live in-flight agents keep their active `app_lock` shield
     * while non-live targets are revoked), targets belonging to those actors are
     * left intact.
     */
    forgetForBundles(revokedBundles, options) {
        if (revokedBundles.size === 0) {
            return false;
        }
        const normalized = new Set();
        for (const raw of revokedBundles) {
            const lower = (0, appIdCodec_1.normalizeAppId)(raw);
            if (lower) {
                normalized.add(lower);
            }
        }
        if (normalized.size === 0) {
            return false;
        }
        const excluded = options?.excludeActorIds;
        let changed = false;
        for (const [k, t] of [...this.targets]) {
            if (excluded?.has(t.actorId)) {
                continue;
            }
            if (t.mode === 'window' && normalized.has((0, appIdCodec_1.normalizeAppId)(t.appId))) {
                this.targets.delete(k);
                this.lastSeenPids.delete(k);
                changed = true;
                continue;
            }
            const allowed = t.policyArgs['allowed_bundle_ids'];
            if (Array.isArray(allowed)) {
                const filtered = allowed.filter((x) => typeof x === 'string' && !normalized.has((0, appIdCodec_1.normalizeAppId)(x)));
                if (filtered.length !== allowed.length) {
                    if (filtered.length === 0) {
                        this.targets.delete(k);
                        this.lastSeenPids.delete(k);
                    }
                    else {
                        this.targets.set(k, {
                            ...t,
                            policyArgs: { ...t.policyArgs, allowed_bundle_ids: filtered },
                        });
                    }
                    changed = true;
                }
            }
        }
        if (changed) {
            this.emit();
        }
        return changed;
    }
    /**
     * Remembers what a successful policy-carrying call reached: the app of an
     * AX / window op (its reply's bundle_id, else the requested app) or, for a
     * foreground op when `allowDisplay` is enabled, the display.
     */
    record(op, args, r) {
        if (!Array.isArray(args['allowed_bundle_ids'])) {
            return;
        }
        const actor = args['actor'];
        const actorId = typeof actor?.id === 'string' ? actor.id : '';
        const askedWindowId = windowIdOf(args['window_id']);
        let t;
        if (exports.WINDOW_OPS.has(op) || (exports.FOREGROUND_OPS.has(op) && askedWindowId > 0)) {
            const replied = r['bundle_id'];
            const rawAppId = typeof replied === 'string' && replied
                ? replied
                : typeof args['app'] === 'string'
                    ? args['app']
                    : '';
            let appId = rawAppId ? this.normalizePreviewAppId(rawAppId) : '';
            if (!appId && askedWindowId > 0) {
                for (const prev of this.targets.values()) {
                    if (prev.actorId === actorId &&
                        prev.mode === 'window' &&
                        prev.windowId === askedWindowId) {
                        appId = prev.appId;
                        break;
                    }
                }
            }
            if (!appId) {
                return;
            }
            t = {
                actorId,
                mode: 'window',
                appId,
                policyArgs: policyPart(args),
                atMs: 0,
            };
            const targetMapKey = `${actorId}\nwindow\n${appId}`;
            const previous = this.targets.get(targetMapKey);
            const lastSeenPid = (previous?.pid ?? 0) || (this.lastSeenPids.get(targetMapKey) ?? 0);
            const wObj = r['window'];
            const explicitPid = windowIdOf(r['pid']) ||
                (wObj && typeof wObj === 'object'
                    ? windowIdOf(wObj['pid'])
                    : 0) ||
                windowIdOf(args['pid']);
            if (explicitPid > 0) {
                this.lastSeenPids.set(targetMapKey, explicitPid);
            }
            const pidChanged = explicitPid > 0 && lastSeenPid > 0 && explicitPid !== lastSeenPid;
            const explicitWid = targetWindowId(appId, r, args, undefined, this.normalizePreviewAppId);
            const inheritedWid = explicitWid === 0 && !pidChanged ? windowIdOf(previous?.windowId) : 0;
            const wid = explicitWid || inheritedWid;
            if (wid) {
                t.windowId = wid;
                if (explicitWid === 0) {
                    t.windowIdInherited = true;
                }
            }
            const pid = explicitPid ||
                (!pidChanged && (!wid || wid === previous?.windowId)
                    ? (previous?.pid ?? 0)
                    : 0);
            if (pid) {
                t.pid = pid;
            }
        }
        else if (this.allowDisplay && exports.FOREGROUND_OPS.has(op)) {
            t = {
                actorId,
                mode: 'display',
                appId: '',
                policyArgs: policyPart(args),
                atMs: 0,
            };
        }
        else {
            return;
        }
        t.atMs = this.now();
        const key = `${t.actorId}\n${t.mode}\n${t.appId}`;
        this.targets.delete(key);
        this.targets.set(key, t);
        while (this.targets.size > exports.MAX_PREVIEW_TARGETS) {
            const oldest = this.targets.keys().next().value;
            if (oldest === undefined) {
                break;
            }
            this.targets.delete(oldest);
            this.lastSeenPids.delete(oldest);
        }
        this.emit();
    }
    emit() {
        for (const l of [...this.listeners]) {
            try {
                l();
            }
            catch {
                // A listener never affects the call.
            }
        }
    }
}
exports.PreviewTargetTracker = PreviewTargetTracker;
const WINDOWS_PARITY_GAP = Object.freeze({
    bug: 't-209546',
    owner: 'yushis',
});
/** Frozen driver profile for the macOS `agy-desktop-helper`. */
exports.MACOS_DRIVER_PROFILE = Object.freeze({
    unimplementedOps: new Map(),
    prewarmOnSubscribe: true,
    normalizePreviewAppId: (id) => id,
    isCanonicalAppId: (s) => s.length > 0,
    requireLiveProbeCaps: false,
    forwardReplayMetadata: true,
    fgWindowPointerMode: 'bg_first',
});
/** Frozen driver profile for the Windows `agy-desktop-helper.exe`. */
exports.WINDOWS_DRIVER_PROFILE = Object.freeze({
    unimplementedOps: new Map([
        ['open_file', WINDOWS_PARITY_GAP],
        ['ax_menu', WINDOWS_PARITY_GAP],
        ['resolve_apps', WINDOWS_PARITY_GAP],
        ['code_identity', WINDOWS_PARITY_GAP],
        ['bg_pointer_batch_flush', WINDOWS_PARITY_GAP],
        ['ax_snapshot_menubar', WINDOWS_PARITY_GAP],
        ['bind_app_blocked_ids', WINDOWS_PARITY_GAP],
        ['bg_drag_refs', WINDOWS_PARITY_GAP],
        ['bg_permissive', WINDOWS_PARITY_GAP],
        ['resolve_app', WINDOWS_PARITY_GAP],
        ['agent_queues', WINDOWS_PARITY_GAP],
        ['pairing_prompt', WINDOWS_PARITY_GAP],
        ['preview_display', WINDOWS_PARITY_GAP],
    ]),
    prewarmOnSubscribe: false,
    // PreviewManager keys window streams case-sensitively on `window:${appId}`;
    // Windows executable names are case-insensitive (e.g. Notepad.exe vs notepad.exe).
    normalizePreviewAppId: appIdCodec_1.appIdKey,
    isCanonicalAppId: appIdCodec_1.isExecutableAppId,
    requireLiveProbeCaps: true,
    forwardReplayMetadata: false,
    fgWindowPointerMode: 'direct',
    staticAppAliases: new Map([['file explorer', 'explorer.exe']]),
});
/** See the file overview. */
class DesktopHelperDriver {
    constructor(helper, 
    /** The actuator_id (e.g. a persisted "desktop-<sha8>"). */
    surfaceId, opts, profile) {
        this.helper = helper;
        this.surfaceId = surfaceId;
        this.opts = opts;
        this.profile = profile;
        this.inputListeners = new Set();
        /** The last probe said the helper keeps per-agent state (agent_queues). */
        this.agentQueues = false;
        /** Live-probe capability booleans (cleared on helper exit; never set from idleProbe). */
        this.gateSupported = false;
        this.windowCoordinatesSupported = false;
        this.foregroundStepSupported = false;
        this.fgRestoreSupported = false;
        this.fgRestoreKeepStageSupported = false;
        this.dragWaypointsSupported = false;
        this.extendedWindowPointerSupported = false;
        this.bgKeysSupported = false;
        this.bgTypeSupported = false;
        this.bgWindowPointerSupported = false;
        /**
         * Running helper's probe capability for fail-closed passive post-control
         * `window_screenshot` (`passive_window_screenshot >= 1`).
         */
        this.passiveShotSupport = 'unknown';
        this.passiveShotProbeInFlight = null;
        /**
         * Bounded FIFO cache (refreshed on write) mapping observed app aliases and
         * `.exe`-less stems to canonical lowercased app IDs when `resolve_app` is
         * unimplemented.
         */
        this.resolvedAppAliases = new Map();
        /** Coalesces concurrent prewarm() triggers and stops late warmups on dispose. */
        this.prewarmInFlight = null;
        this.disposed = false;
        this.executorListeners = new Set();
        this.capabilityListeners = new Set();
        this.windowBoundsListeners = new Set();
        /** Host clock (tests). */
        this.now = () => Date.now();
        /** Set once the helper reported the bridge degraded (for this session). */
        this.bgInputDegraded = false;
        this.suppressedFinalCaptures = new Map();
        if (opts.bgPermissive !== undefined) {
            this.assertImplemented('bg_permissive', 'permissive background input');
        }
        this.supportsCodeIdentity = !this.isUnimplemented('code_identity');
        if (opts.now) {
            this.now = opts.now;
        }
        this.previewTracker = new PreviewTargetTracker({
            now: () => this.now(),
            normalizeAppId: profile.normalizePreviewAppId,
            allowDisplay: !this.isUnimplemented('preview_display'),
        });
        helper.onTakeover((ev) => {
            const e = { reason: ev.reason, observedAtMs: ev.observed_at_unix_ms };
            for (const l of [...this.inputListeners]) {
                l(e);
            }
        });
        helper.onReady(() => this.emitExecutor({ state: 'ready' }));
        helper.onExit?.((reason) => {
            // Preserve agentQueues so the handler re-fences stopped actors properly
            // when a multi-agent helper restarts.
            this.gateSupported = false;
            this.windowCoordinatesSupported = false;
            this.foregroundStepSupported = false;
            this.fgRestoreSupported = false;
            this.fgRestoreKeepStageSupported = false;
            this.dragWaypointsSupported = false;
            this.extendedWindowPointerSupported = false;
            this.bgKeysSupported = false;
            this.bgTypeSupported = false;
            this.bgWindowPointerSupported = false;
            this.resolvedAppAliases.clear();
            this.passiveShotSupport = 'unknown';
            this.passiveShotProbeInFlight = null;
            this.emitExecutor({ state: 'exited', reason });
        });
        helper.onEvent?.('fg_stage_bounds', (m) => {
            const appId = typeof m['bundle_id'] === 'string' ? m['bundle_id'] : '';
            const windowId = windowIdOf(m['window_id']);
            const bounds = boundsOf(m['bounds']);
            if (!appId || !(windowId > 0) || !bounds) {
                return;
            }
            if (!(bounds.width > 0) || !(bounds.height > 0)) {
                return;
            }
            for (const l of [...this.windowBoundsListeners]) {
                try {
                    l({ appId, windowId, bounds });
                }
                catch {
                    // Listener failure never disrupts helper event processing.
                }
            }
        });
    }
    /** Whether `op` is listed as unimplemented in this driver's profile. */
    isUnimplemented(op) {
        return this.profile.unimplementedOps.has(op);
    }
    assertImplemented(op, what) {
        if (this.isUnimplemented(op)) {
            throw new driver_1.ComputerDriverError('NOT_IMPLEMENTED', `NOT_IMPLEMENTED: ${what} is not implemented by this desktop helper.`);
        }
    }
    applyLiveProbe(p, bgOn) {
        const windowCoordinates = windowIdOf(p.window_coordinates) >= 1;
        this.agentQueues =
            !this.isUnimplemented('agent_queues') && p.agent_queues === true;
        this.gateSupported = windowIdOf(p.sensitive_gate) >= 1;
        this.windowCoordinatesSupported = windowCoordinates;
        this.foregroundStepSupported = windowIdOf(p.foreground_step) >= 1;
        const fgRestoreVersion = windowIdOf(p.fg_restore);
        this.fgRestoreSupported = fgRestoreVersion >= 1;
        this.fgRestoreKeepStageSupported = fgRestoreVersion >= 2;
        this.dragWaypointsSupported = windowIdOf(p.drag_waypoints) >= 1;
        this.extendedWindowPointerSupported =
            windowIdOf(p.extended_window_pointer) >= 1 && windowCoordinates;
        this.bgKeysSupported = bgOn && p.bg_keys === 'ok';
        this.bgTypeSupported = bgOn && p.bg_type === 'ok';
        this.bgWindowPointerSupported =
            bgOn && p.bg_window_pointer === 'ok' && windowCoordinates;
        this.notePassiveShotProbe(p);
    }
    async describe(o) {
        const idle = this.opts.idleProbe;
        const bgOn = this.bgInputEnabled();
        // Idle answers only for non-live describes of a helper that never started:
        // one that crashed (in restart backoff) or a live describe is probed.
        const fromIdle = !o?.live &&
            !!idle &&
            this.helper.running === false &&
            this.helper.started !== true;
        const p = fromIdle
            ? await idle()
            : await this.helper.probe(bgOn ? { bgInput: true } : undefined);
        const level = Math.min(windowIdOf(p.confinement_version), driver_1.HANDLER_CONFINEMENT_VERSION);
        const sensitiveGate = windowIdOf(p.sensitive_gate) >= 1;
        const windowCoordinates = windowIdOf(p.window_coordinates) >= 1;
        const foregroundStep = windowIdOf(p.foreground_step) >= 1;
        const fgRestoreVersion = windowIdOf(p.fg_restore);
        const fgRestore = fgRestoreVersion >= 1;
        const fgRestoreKeepStage = fgRestoreVersion >= 2;
        const dragWaypoints = windowIdOf(p.drag_waypoints) >= 1;
        const extendedWindowPointer = windowIdOf(p.extended_window_pointer) >= 1 && windowCoordinates;
        const unsupportedReasons = windowIdOf(p.unsupported_reasons) >= 1;
        const backgroundKeys = bgOn && p.bg_keys === 'ok';
        const backgroundType = bgOn && p.bg_type === 'ok';
        const backgroundWindowPointer = bgOn && p.bg_window_pointer === 'ok' && windowCoordinates;
        const backgroundPointerBatch = backgroundWindowPointer &&
            !this.isUnimplemented('bg_pointer_batch_flush');
        const backgroundOpenFile = !this.isUnimplemented('open_file') &&
            bgOn &&
            windowIdOf(p.open_file) >= 1;
        const appPrecheck = !this.isUnimplemented('resolve_apps') &&
            level >= 3 &&
            windowIdOf(p.app_precheck) >= 1;
        const axMenu = !this.isUnimplemented('ax_menu') &&
            bgOn &&
            level >= 3 &&
            windowIdOf(p.ax_menu) >= 1;
        if (fromIdle) {
            this.lastIdleGrants = {
                accessibility: p.grants.accessibility === true,
                screenRecording: p.grants.screen_recording === true,
            };
            this.agentQueues =
                !this.isUnimplemented('agent_queues') && p.agent_queues === true;
        }
        else {
            this.applyLiveProbe(p, bgOn);
            try {
                this.opts.onHelperGrants?.({
                    accessibility: p.grants.accessibility === true,
                    screenRecording: p.grants.screen_recording === true,
                });
            }
            catch (_e) {
                // An observer never breaks the Hello.
            }
        }
        return {
            mainDisplay: geometryOf(p.geometry),
            permissions: {
                accessibility: p.grants.accessibility,
                screenCapture: p.grants.screen_recording,
            },
            osVersion: p.os_version,
            executorVersion: p.helper_version,
            appConfinementVersion: level,
            ...(sensitiveGate ? { sensitiveGate: true } : {}),
            ...(backgroundKeys ? { backgroundKeys: true } : {}),
            ...(backgroundType ? { backgroundType: true } : {}),
            ...(backgroundWindowPointer ? { backgroundWindowPointer: true } : {}),
            ...(backgroundPointerBatch ? { backgroundPointerBatch: true } : {}),
            ...(unsupportedReasons ? { unsupportedReasons: true } : {}),
            ...(windowCoordinates ? { windowCoordinates: true } : {}),
            ...(foregroundStep ? { foregroundStep: true } : {}),
            ...(fgRestore ? { fgRestore: true } : {}),
            ...(fgRestoreKeepStage ? { fgRestoreKeepStage: true } : {}),
            ...(dragWaypoints ? { dragWaypoints: true } : {}),
            ...(extendedWindowPointer ? { extendedWindowPointer: true } : {}),
            ...(backgroundOpenFile ? { backgroundOpenFile: true } : {}),
            ...(appPrecheck ? { appPrecheck: true } : {}),
            ...(axMenu ? { axMenu: true } : {}),
        };
    }
    /**
     * Asynchronously pre-spawns/warms `agy-desktop-helper serve` on actuator
     * subscribe/connect when enabled by the profile. Never blocks, never throws,
     * skips cleanly when Accessibility is not granted, and stops immediately if
     * disposed while warming.
     */
    prewarm() {
        if (!this.profile.prewarmOnSubscribe ||
            this.disposed ||
            this.helper.running === true ||
            this.prewarmInFlight !== null) {
            return;
        }
        const task = (async () => {
            try {
                const idle = this.opts.idleProbe;
                if (idle &&
                    this.helper.running === false &&
                    this.helper.started !== true) {
                    let grants = this.lastIdleGrants;
                    if (!grants) {
                        const ip = await idle();
                        grants = {
                            accessibility: ip.grants.accessibility === true,
                            screenRecording: ip.grants.screen_recording === true,
                        };
                        this.lastIdleGrants = grants;
                    }
                    if (!grants.accessibility) {
                        return;
                    }
                }
                if (this.disposed || this.helper.running === true) {
                    return;
                }
                const bgOn = this.bgInputEnabled();
                const p = await this.helper.probe(bgOn ? { bgInput: true } : undefined);
                if (this.disposed) {
                    this.helper.stop();
                    return;
                }
                this.applyLiveProbe(p, bgOn);
                try {
                    this.opts.onHelperGrants?.({
                        accessibility: p.grants.accessibility === true,
                        screenRecording: p.grants.screen_recording === true,
                    });
                }
                catch {
                    // Best-effort observer.
                }
            }
            catch {
                // Best-effort pre-warm: missing grants/binary never fail subscribe.
            }
        })().finally(() => {
            if (this.prewarmInFlight === task) {
                this.prewarmInFlight = null;
            }
        });
        this.prewarmInFlight = task;
    }
    dispose() {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.prewarmInFlight = null;
        this.passiveShotSupport = 'unsupported';
        this.passiveShotProbeInFlight = null;
        try {
            this.helper.stop();
        }
        catch {
            // Best-effort shutdown.
        }
    }
    onCapabilityChange(listener) {
        this.capabilityListeners.add(listener);
        return () => {
            this.capabilityListeners.delete(listener);
        };
    }
    async capture(o) {
        // Through input(): a display capture records the agent's display preview
        // target, and a failure keeps its blocked host and app like any input.
        const r = await this.input('screenshot', {
            max_long_edge_px: o.maxLongEdgePx,
            ...policyArgs(o.policy),
            ...actorArgs(o),
        }, CAPTURE_TIMEOUT_MS);
        const g = r['geometry'];
        const offDisplay = r['window_off_display'];
        const browserPages = browserPagesOf(r['browser_pages']);
        return {
            png: new Uint8Array(Buffer.from(String(r['png_b64'] ?? ''), 'base64')),
            widthPx: Number(r['width_px'] ?? 0),
            heightPx: Number(r['height_px'] ?? 0),
            display: g ? geometryOf(g) : undefined,
            focused: focusedOf(r['focused']),
            ...(browserPages ? { browserPages } : {}),
            windowOffDisplay: typeof offDisplay === 'string' && offDisplay ? offDisplay : undefined,
        };
    }
    async mouse(action, o) {
        if (action.type !== 'click') {
            this.assertNoGate(o);
        }
        if (o.batchVerify === 'defer') {
            this.assertImplemented('bg_pointer_batch_flush', 'deferred background pointer batching');
        }
        const { op, args } = mouseOp(action);
        const extraHoldMs = 'holdMs' in action &&
            typeof action.holdMs === 'number' &&
            Number.isFinite(action.holdMs) &&
            action.holdMs > 0
            ? action.holdMs
            : 0;
        const t0 = Date.now();
        let bgAttemptMs = 0;
        let fellBackFromBg = false;
        if (o.backgroundOnly === true &&
            action.type === 'drag' &&
            action.window &&
            (action.fromRef || action.toRef)) {
            this.assertImplemented('bg_drag_refs', 'background drag element refs (fromRef/toRef)');
        }
        // Background window-scoped move requires extended_window_pointer when
        // live-probe caps are enforced; foreground window-scoped move only needs
        // window_coordinates.
        const bgPointerReady = this.bgInputEnabled() &&
            windowPointerInBackground(action) &&
            (!this.profile.requireLiveProbeCaps ||
                (this.bgWindowPointerSupported &&
                    this.windowCoordinatesSupported &&
                    (op !== 'move' || this.extendedWindowPointerSupported)));
        if (o.backgroundOnly === true && !bgPointerReady) {
            const degraded = this.bgInputDegraded;
            throw new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: background ${op} unavailable (${degraded ? 'bridge degraded' : 'background input disabled or unsupported'}); try accessibility actions or a distinct background route.`, {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: degraded ? 'BRIDGE_DEGRADED' : 'NO_AX_ACTION',
                    fallback: 'FOREGROUND_STEP',
                    code: degraded ? 'degraded' : 'bg_input_unavailable',
                    ref: '',
                },
            });
        }
        if (this.profile.requireLiveProbeCaps) {
            if (action.window && !this.windowCoordinatesSupported) {
                throw new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: window-scoped ${op} is not supported by this desktop helper, so this action was not performed.`, { reason: 'ACTION_NOT_SUPPORTED' });
            }
            if (action.type === 'drag' &&
                action.viaPoints?.length &&
                !this.dragWaypointsSupported) {
                throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: drag waypoints (via) are not supported by this desktop helper, so this action was not performed.', { reason: 'ACTION_NOT_SUPPORTED' });
            }
            if (!this.extendedWindowPointerSupported &&
                (op === 'triple_click' || op === 'middle_click' || 'hold_ms' in args)) {
                const what = op === 'triple_click' || op === 'middle_click' ? op : 'hold_ms';
                throw new driver_1.ComputerDriverError('ACTION_FAILED', `ACTION_FAILED: ${what} is not supported by this desktop helper, so this action was not performed.`, { reason: 'ACTION_NOT_SUPPORTED' });
            }
        }
        // Direct foreground pointer: route directly to foreground CGEvent when
        // requested for `move` (explicit foreground / active `fgSession`), or when
        // replaying an approved `expectFingerprint` confirmation that was parked on
        // the foreground `this.input` path (e.g., Layer-2 `gate_force` or post-raise
        // dialog click where `window_bg_pointer` would fail `SCREEN_CHANGED`).
        // Never bypasses `backgroundOnly === true` (zero silent BG -> FG).
        const directFgPointer = o.forceForeground === true &&
            o.backgroundOnly !== true &&
            (op === 'move' ||
                Boolean(o.gate && 'expectFingerprint' in o.gate && o.gate.expectFingerprint));
        const tryBgPointer = o.backgroundOnly === true ||
            (this.profile.fgWindowPointerMode === 'bg_first' &&
                !directFgPointer &&
                bgPointerReady);
        if (tryBgPointer) {
            if (action.type === 'drag' && (action.fromRef || action.toRef)) {
                this.assertImplemented('bg_drag_refs', 'background drag element refs (fromRef/toRef)');
            }
            // Run `window_bg_pointer`. Under `backgroundOnly === true`, never fall
            // back to foreground; under `'bg_first'`, fall back only on allowlisted
            // non-policy refusals.
            const helperOp = 'window_bg_pointer';
            try {
                const r = await this.input(helperOp, {
                    ...args,
                    op_kind: op,
                    bg_input: true,
                    ...(o.batchVerify === 'defer'
                        ? { batch_verify: 'defer' }
                        : {}),
                    ...policyArgs(o.policy),
                    ...actorArgs(o),
                    ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
                }, AX_ACTION_TIMEOUT_MS +
                    extraHoldMs +
                    (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
                bgAttemptMs = Date.now() - t0;
                this.noteBgInput(helperOp, r);
                const ambiguous = r['bg_ambiguous'] === true;
                const deferred = r['bg_batch_deferred'] === true;
                const route = deferred
                    ? 'bg_batch_deferred'
                    : ambiguous
                        ? 'bg_ambiguous'
                        : 'background';
                this.opts.log?.(`[ComputerUse] bg_first_timing route=${route} op=${op} bg_attempt_ms=${bgAttemptMs} diff_px=${String(r['diff_pixels'] ?? -1)}${ambiguous && typeof r['warning'] === 'string' ? ` warning=${r['warning']}` : ''}`);
                return mouseOutcomeOf(r, true);
            }
            catch (err) {
                bgAttemptMs = Date.now() - t0;
                if (o.backgroundOnly === true) {
                    rethrowBgFallbackError(err);
                }
                if (!windowBgPointerFallsBack(err) &&
                    !(windowClickInBackground(action) &&
                        isVerifiedSelectionIgnoredFallback(err))) {
                    if (o.fgSession &&
                        err instanceof driver_1.ComputerDriverError &&
                        !(err instanceof driver_1.ComputerGatedError) &&
                        err.fgSessionOpened === undefined) {
                        throw new driver_1.ComputerDriverError(err.code, err.message, {
                            blockedHost: err.blockedHost,
                            appId: err.appId,
                            reason: err.reason,
                            unsupported: err.unsupported,
                            foregroundStep: err.foregroundStep,
                            pid: err.pid,
                            isSelfHub: err.isSelfHub,
                            selfHubBounce: err.selfHubBounce,
                            fgSessionOpened: false,
                        });
                    }
                    throw err;
                }
                fellBackFromBg = true;
                const why = err instanceof driver_1.ComputerDriverError
                    ? (err.unsupported?.reason ?? err.code)
                    : err instanceof Error
                        ? err.message
                        : String(err);
                this.opts.log?.(`[ComputerUse] window_bg_pointer op=${op} fallback reason=${why} bg_attempt_ms=${bgAttemptMs} -> foreground`);
            }
        }
        const tFg0 = Date.now();
        let r;
        try {
            r = await this.input(op, {
                ...args,
                ...policyArgs(o.policy),
                ...actorArgs(o),
                ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
                ...this.fgSessionArgs(o),
            }, INPUT_TIMEOUT_MS + extraHoldMs + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
        }
        catch (err) {
            if (err instanceof driver_1.ComputerGatedError && !err.gated.foregroundDirect) {
                throw new driver_1.ComputerGatedError({
                    ...err.gated,
                    foregroundDirect: true,
                }, err.fgSessionOpened !== undefined
                    ? { fgSessionOpened: err.fgSessionOpened }
                    : undefined);
            }
            throw err;
        }
        const fgMs = Date.now() - tFg0;
        this.opts.log?.(`[ComputerUse] bg_first_timing route=${fellBackFromBg ? 'bg_fallback_fg' : 'foreground'} op=${op} bg_attempt_ms=${bgAttemptMs} fg_ms=${fgMs} total_ms=${Date.now() - t0}`);
        return mouseOutcomeOf(r, false);
    }
    async key(keys, o) {
        await this.input('key', {
            keys,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
    }
    async text(text, o) {
        await this.input('type', {
            text,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
            ...this.fgSessionArgs(o),
        }, typeTimeoutMs(text) + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
    }
    async focusApp(app, o) {
        // With the agent: its Stop fences this op like its other input.
        const wid = windowIdOf(o?.windowId);
        const r = await this.input('focus_app', {
            app,
            ...actorArgs(o),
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
        if (!this.fgRestoreSupported ||
            (o?.keepStage && !this.fgRestoreKeepStageSupported) ||
            !session ||
            this.helper.running === false) {
            return undefined;
        }
        const timeoutMs = typeof o?.timeoutMs === 'number' &&
            Number.isFinite(o.timeoutMs) &&
            o.timeoutMs > 0
            ? Math.min(Math.trunc(o.timeoutMs), FG_RESTORE_TIMEOUT_MS)
            : FG_RESTORE_TIMEOUT_MS;
        // Not through input(): it runs after a Stop or non-user teardown abort too
        // (user takeover always stays fenced/user_input-blocked), and it is not
        // agent input.
        // On teardown, callers bound their own wait (ComputerActuatorHandler's
        // restoreFrontSession races against fgRestoreTeardownTimeoutMs, default
        // 500 ms). Give the underlying shared-helper RPC the full
        // FG_RESTORE_TIMEOUT_MS with softTimeout + onlyIfRunning so a queued
        // restore behind a slow in-flight op (e.g. a serialized 2-8 s accessibility
        // op) can finish cleanly and never cold-spawns or SIGKILLs the shared
        // helper, bypassing graceful shutdown or dropping sibling ops / live
        // preview streams. Keep non-teardown at 3 args (no trailing undefined).
        const args = {
            fg_session: session,
            ...actorArgs(o),
            ...(o?.teardown ? { teardown: true } : {}),
            ...(o?.keepStage ? { keep_stage: true } : {}),
        };
        const r = o?.teardown
            ? await this.helper.call('fg_restore', args, FG_RESTORE_TIMEOUT_MS, {
                softTimeout: true,
                onlyIfRunning: true,
            })
            : await this.helper.call('fg_restore', args, timeoutMs);
        return r.ok ? foregroundStepOf(r['foreground_step']) : undefined;
    }
    async focused() {
        const r = await this.helper.call('focused', {}, FOCUSED_TIMEOUT_MS);
        return r.ok
            ? focusedOf(r['focused'])
            : undefined;
    }
    /** Read-only foreground app ID from a running helper; never spawns, kills, or throws. */
    async focusedAppIdIfRunning(timeoutMs = 500) {
        const ms = Math.max(1, Math.min(FOCUSED_TIMEOUT_MS, Math.floor(timeoutMs)));
        const r = await this.callIfRunning('focused', {}, ms);
        const f = r?.ok ? r['focused'] : undefined;
        if (f &&
            typeof f === 'object' &&
            'bundle_id' in f &&
            typeof f.bundle_id === 'string') {
            return f.bundle_id.trim() || undefined;
        }
        return undefined;
    }
    /** Soft-timeout `clear_abort` on a running helper; never spawns, kills, or throws. */
    async clearStaleAbort() {
        const r = await this.callIfRunning('clear_abort', {}, CLEAR_STALE_ABORT_TIMEOUT_MS);
        return !!r?.ok && r['aborted'] !== true;
    }
    async callIfRunning(op, args, timeoutMs) {
        if (this.helper.running === false) {
            return undefined;
        }
        try {
            return await this.helper.call(op, args, timeoutMs, {
                softTimeout: true,
                onlyIfRunning: true,
            });
        }
        catch {
            return undefined;
        }
    }
    // ---- background (ComputerBackgroundDriver) ----
    async bindApp(app, o) {
        const args = { app, ...actorArgs(o) };
        if (o?.blockedAppIds?.length) {
            this.assertImplemented('bind_app_blocked_ids', 'bind_app blockedAppIds');
            args['blocked_bundle_ids'] = [...o.blockedAppIds];
        }
        const r = await this.input('bind_app', args, BIND_APP_TIMEOUT_MS);
        const appId = String(r['resolved_bundle_id'] ?? '');
        return {
            appId,
            appName: String(r['app_name'] ?? appId),
            pid: Number(r['pid'] ?? 0),
        };
    }
    async openFile(app, filePath, o) {
        this.assertImplemented('open_file', 'background file opening (open_file)');
        const args = {
            app,
            file_path: filePath,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...this.bgInputArgs(),
            ...this.bgPermissiveArgs(),
        };
        if (o.blockedAppIds?.length) {
            args['blocked_bundle_ids'] = [...o.blockedAppIds];
        }
        const r = await this.input('open_file', args, BIND_APP_TIMEOUT_MS);
        const rawWid = Number(r['window_id'] ?? 0);
        const windowId = Number.isFinite(rawWid) && rawWid > 0 ? Math.trunc(rawWid) : 0;
        return {
            appId: String(r['bundle_id'] ?? ''),
            appName: String(r['name'] ?? ''),
            pid: Number(r['pid'] ?? 0),
            windowId,
            windowTitle: String(r['window_title'] ?? ''),
        };
    }
    async axMenu(app, menuPath, o) {
        this.assertImplemented('ax_menu', 'background menu-bar invocation (ax_menu)');
        const trimmed = menuPath.map((s) => s.trim());
        const bgArgs = this.bgInputArgs();
        const args = {
            app,
            menu_path: trimmed,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
            ...bgArgs,
            ...this.bgPermissiveArgs(),
        };
        if (o.blockedAppIds?.length) {
            args['blocked_bundle_ids'] = [...o.blockedAppIds];
        }
        const r = await this.input('ax_menu', args, AX_ACTION_TIMEOUT_MS + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
        if ('bg_input' in bgArgs) {
            this.noteBgInput('ax_menu', r);
        }
        const rawPath = r['path'];
        const path = Array.isArray(rawPath) &&
            rawPath.length > 0 &&
            rawPath.every((x) => typeof x === 'string')
            ? rawPath
            : trimmed;
        const selected = typeof r['selected'] === 'string' && r['selected']
            ? r['selected']
            : (path[path.length - 1] ?? '');
        const bundleId = typeof r['bundle_id'] === 'string' && r['bundle_id']
            ? r['bundle_id']
            : typeof r['resolved_bundle_id'] === 'string'
                ? r['resolved_bundle_id']
                : '';
        const mark = typeof r['mark'] === 'string' && r['mark'].length > 0
            ? r['mark']
            : undefined;
        const checked = typeof r['checked'] === 'boolean' ? r['checked'] : undefined;
        return {
            appId: bundleId,
            selected,
            path,
            ...(mark !== undefined ? { mark } : {}),
            ...(checked !== undefined ? { checked } : {}),
        };
    }
    async axSnapshot(o) {
        if (o.includeMenubar) {
            this.assertImplemented('ax_snapshot_menubar', 'a separate menu bar snapshot (include_menubar)');
        }
        const args = {
            app: o.appId,
            ...(o.includeMenubar === true ? { include_menubar: true } : {}),
            ...policyArgs(o.policy),
            ...actorArgs(o),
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
        if (o.pinBaseline) {
            args['pin_baseline'] = true;
        }
        Object.assign(args, this.bgPermissiveArgs());
        const r = await this.input('ax_snapshot', args, AX_SNAPSHOT_TIMEOUT_MS);
        const snap = {
            text: String(r['text'] ?? ''),
            epoch: Number(r['epoch'] ?? 0),
            nodeCount: Number(r['node_count'] ?? 0),
            truncated: r['truncated'] === true,
        };
        if (r['window']) {
            snap.targetWindow = windowOf(r['window']);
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
        return this.element('ax_press', { ref, ...this.bgInputArgs(), ...this.bgPermissiveArgs() }, o);
    }
    /** Whether background input is currently enabled and not degraded. */
    bgInputEnabled() {
        return this.opts.bgInput?.() === true && !this.bgInputDegraded;
    }
    /** `bg_input: true` while the flag is on and the bridge isn't degraded. */
    bgInputArgs() {
        return this.bgInputEnabled() ? { bg_input: true } : {};
    }
    /** `bg_permissive: true` only while the permissive flag is on (else omitted). */
    bgPermissiveArgs() {
        return this.opts.bgPermissive?.() === true ? { bg_permissive: true } : {};
    }
    /** Logs how a background-input-eligible op acted (codes only). */
    noteBgInput(op, r) {
        const viaOf = (k) => r[k]?.via;
        const vias = [
            viaOf('pressed'),
            viaOf('selected'),
            viaOf('scrolled'),
            viaOf('typed'),
            viaOf('confirmed'),
            viaOf('keyed'),
        ];
        for (const v of vias) {
            if (v === 'background_click' ||
                v === 'background_scroll' ||
                v === 'background_type' ||
                v === 'background_return' ||
                v === 'background_key') {
                this.opts.log?.(`[ComputerUse] ${op} via ${v}`);
            }
        }
        const ff = r['focused_first'];
        if (ff === 'true' ||
            ff === 'already' ||
            ff === 'late' ||
            ff === 'refused') {
            this.opts.log?.(`[ComputerUse] ${op} focused_first=${ff}`);
        }
        const se = r['bg_side_effect'];
        if (typeof se === 'string') {
            this.opts.log?.(`[ComputerUse] ${op} bg_side_effect=${se.replace(/[^a-z_:]/g, '').slice(0, 40)}`);
        }
        const d = r['bg_degraded'];
        if (typeof d === 'string' && !this.bgInputDegraded) {
            this.bgInputDegraded = true;
            this.opts.log?.(`[ComputerUse] background input degraded for this session (${d.replace(/[^a-z_:]/g, '').slice(0, 40)})`);
            for (const l of [...this.capabilityListeners]) {
                l();
            }
        }
    }
    async flushBgPointerBatch(o) {
        this.assertImplemented('bg_pointer_batch_flush', 'background pointer batch flush');
        const args = {
            bg_input: true,
            ...actorArgs(o),
            ...(o.appId ? { app: o.appId } : {}),
            ...(o.windowId && o.windowId > 0 ? { window_id: o.windowId } : {}),
            ...(o.discard ? { discard: true } : {}),
        };
        const r = await this.helper.call('bg_pointer_batch_flush', args, AX_ACTION_TIMEOUT_MS);
        if (!r.ok) {
            if (typeof r['bg_degraded'] === 'string') {
                this.noteBgInput('bg_pointer_batch_flush', r);
            }
            rethrowBgFallbackError(failure(r));
        }
        this.noteBgInput('bg_pointer_batch_flush', r);
        const flushed = r['flushed'] === true;
        const bgLanded = r['bg_landed'] === true;
        const occludedSourceFrozen = flushed && !bgLanded && r['occluded_source_frozen'] === true;
        const bgAmbiguous = r['bg_ambiguous'] === true || occludedSourceFrozen;
        if (flushed) {
            const t = r['timing'];
            this.opts.log?.(`[ComputerUse] bg_first_timing route=${bgAmbiguous ? 'bg_ambiguous' : 'bg_batch_flush'} op=batch op_count=${String(r['op_count'] ?? 0)} diff_px=${String(r['diff_pixels'] ?? -1)} noise_px=${String(r['noise_pixels'] ?? 0)} verify_ms=${String(t?.['verify_ms'] ?? 0)}` +
                (occludedSourceFrozen ? ' occluded_source_frozen=true' : ''));
        }
        return {
            flushed,
            bgAmbiguous,
            ...(occludedSourceFrozen ? { occludedSourceFrozen: true } : {}),
            repeatSuppressed: r['repeat_suppressed'] === true,
            ...(r['bg_landed'] === false ? { bgLanded: false } : {}),
        };
    }
    async axSetValue(ref, text, o) {
        const confirm = o.confirm === true;
        if (this.profile.requireLiveProbeCaps &&
            confirm &&
            (!this.bgInputEnabled() || !this.bgKeysSupported)) {
            // Checked before the value is written: a set without its confirm would
            // leave the app half way.
            const degraded = this.bgInputDegraded;
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: confirming a value after setting it (confirm) is not supported by this desktop helper, so this action was not performed.', {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: degraded ? 'BRIDGE_DEGRADED' : 'NO_AX_ACTION',
                    fallback: 'NONE',
                    code: degraded ? 'degraded' : 'bg_input_unavailable',
                    ref,
                },
            });
        }
        return this.element('ax_set_value', {
            ref,
            text,
            confirm,
            // With the flag the helper focuses the field first (focus-first),
            // may fall back to background typing when AXValue writes are ignored,
            // and a confirm without AXConfirm may use a background Return. Profiles
            // enforcing live-probe caps forward bg_input only when confirm is true.
            ...(!this.profile.requireLiveProbeCaps || confirm
                ? this.bgInputArgs()
                : {}),
            ...this.bgPermissiveArgs(),
        }, o);
    }
    axSelect(ref, o) {
        return this.element('ax_select', { ref, ...this.bgInputArgs(), ...this.bgPermissiveArgs() }, o);
    }
    /**
     * Read-only (helper resolve_app): never launches or activates. Undefined
     * when no app matches; throws when the helper couldn't answer (e.g. a
     * timeout), which is not a verdict on the app.
     */
    async resolveApp(app) {
        if (this.isUnimplemented('resolve_app')) {
            const key = (0, appIdCodec_1.normalizeAppId)(app);
            return key
                ? (this.resolvedAppAliases.get(key) ??
                    this.profile.staticAppAliases?.get(key))
                : undefined;
        }
        const r = await this.helper.call('resolve_app', { app }, RESOLVE_APP_TIMEOUT_MS);
        if (!r.ok) {
            if (r['error_code'] === 'APP_NOT_FOUND') {
                return undefined;
            }
            throw failure(r);
        }
        const id = r['bundle_id'];
        return typeof id === 'string' && id ? id : undefined;
    }
    /**
     * Read-only pre-consent batch app lookup (helper `resolve_apps`): never
     * launches, activates, binds, locks, or exposes window titles/paths/PIDs.
     */
    async resolveApps(apps, o) {
        this.assertImplemented('resolve_apps', 'batch app resolution (resolve_apps)');
        const blocked = (o?.blockedAppIds ?? []).filter((b) => typeof b === 'string' && b.length > 0);
        const r = await this.helper.call('resolve_apps', {
            apps: [...apps],
            ...(blocked.length > 0 ? { blocked_bundle_ids: blocked } : {}),
            ...(o?.includeRunningCandidates
                ? { include_running_candidates: true }
                : {}),
            ...(o?.consentedBundleIds && o.consentedBundleIds.length > 0
                ? { consented_bundle_ids: [...o.consentedBundleIds] }
                : {}),
        }, RESOLVE_APP_TIMEOUT_MS);
        if (!r.ok) {
            throw failure(r);
        }
        const rawResolved = Array.isArray(r['resolved_apps'])
            ? r['resolved_apps']
            : [];
        const parseStatus = (s) => {
            switch (s) {
                case 'found':
                case 'not_found':
                case 'denied':
                case 'blocked_by_user':
                case 'hosted_by_denied':
                    return s;
                default:
                    return 'not_found';
            }
        };
        const resolvedApps = apps.map((query, i) => {
            const row = i < rawResolved.length &&
                typeof rawResolved[i] === 'object' &&
                rawResolved[i] !== null
                ? rawResolved[i]
                : undefined;
            if (!row) {
                return {
                    query,
                    status: 'not_found',
                    bundleId: '',
                    appName: '',
                };
            }
            const status = parseStatus(row['status']);
            if (status === 'not_found') {
                return {
                    query,
                    status: 'not_found',
                    bundleId: '',
                    appName: '',
                };
            }
            const bundleId = typeof row['bundle_id'] === 'string'
                ? row['bundle_id'].slice(0, 256)
                : '';
            const appName = typeof row['app_name'] === 'string'
                ? row['app_name'].slice(0, 256)
                : '';
            return { query, status, bundleId, appName };
        });
        const hasNotFound = resolvedApps.some((x) => x.status === 'not_found');
        const runningCandidates = [];
        if (hasNotFound && Array.isArray(r['running_candidates'])) {
            const seen = new Set();
            for (const item of r['running_candidates']) {
                if (runningCandidates.length >= 5) {
                    break;
                }
                if (typeof item !== 'object' || item === null) {
                    continue;
                }
                const rec = item;
                const bundleId = typeof rec['bundle_id'] === 'string'
                    ? rec['bundle_id'].trim().slice(0, 256)
                    : '';
                const appName = typeof rec['app_name'] === 'string'
                    ? rec['app_name'].trim().slice(0, 256)
                    : '';
                if (!bundleId || !appName) {
                    continue;
                }
                const key = (0, appIdCodec_1.appIdKey)(bundleId);
                if (seen.has(key)) {
                    continue;
                }
                seen.add(key);
                runningCandidates.push({ bundleId, appName });
            }
        }
        return { resolvedApps, runningCandidates };
    }
    /**
     * Read-only (helper code_identity): the signing identity of an app named
     * by bundle id or display name; never launches or activates it, and reads
     * only bundles in standard locations (no file-access prompt). Undefined
     * when no app matches; throws when the helper couldn't answer.
     */
    async codeIdentity(app, o = {}) {
        this.assertImplemented('code_identity', 'code signing identity (code_identity)');
        const callOpts = {};
        if (o.softTimeout) {
            callOpts.softTimeout = true;
        }
        if (o.onlyIfRunning) {
            callOpts.onlyIfRunning = true;
        }
        const r = await this.helper.call('code_identity', o.icon ? { app, icon: true } : { app }, o.softTimeout ? ICON_CODE_IDENTITY_TIMEOUT_MS : CODE_IDENTITY_TIMEOUT_MS, callOpts.softTimeout || callOpts.onlyIfRunning ? callOpts : undefined);
        if (!r.ok) {
            if (r['error_code'] === 'APP_NOT_FOUND') {
                return undefined;
            }
            throw failure(r);
        }
        const id = codeIdentityOf(r);
        if (!id) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'code_identity returned no bundle id');
        }
        return id;
    }
    /**
     * Read-only display icon + signing metadata lookup. Delegates verbatim to
     * {@link codeIdentity} when supported; otherwise calls the helper's
     * dedicated `app_icon` op with `{softTimeout: true}` (never launches,
     * prompts, or updates preview targets; returns `undefined` for invalid,
     * missing, denied, or malformed replies).
     */
    async appIcon(app, o = {}) {
        if (this.supportsCodeIdentity) {
            return this.codeIdentity(app, o);
        }
        if (!(0, appIconFormat_1.isValidAppIconBundleId)(app)) {
            return undefined;
        }
        const callOpts = { softTimeout: true };
        if (o.onlyIfRunning) {
            callOpts.onlyIfRunning = true;
        }
        const r = await this.helper.call('app_icon', { app }, o.softTimeout ? ICON_CODE_IDENTITY_TIMEOUT_MS : CODE_IDENTITY_TIMEOUT_MS, callOpts);
        if (!r.ok) {
            if (r.error_code === 'APP_NOT_FOUND' ||
                r.error_code === 'APP_DENIED' ||
                r['reason'] === 'APP_NOT_FOUND' ||
                r['reason'] === 'APP_DENIED') {
                return undefined;
            }
            throw failure(r);
        }
        return windowsAppIconOf(r);
    }
    async clickRef(ref, o) {
        if (o.backgroundOnly === true) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: background click_ref unavailable (requires foreground); try accessibility actions or a distinct background route.', {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: 'NO_AX_ACTION',
                    fallback: 'FOREGROUND_STEP',
                    code: 'bg_input_unavailable',
                    ref,
                },
            });
        }
        if (this.profile.requireLiveProbeCaps && !this.foregroundStepSupported) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: click_ref is not supported by this desktop helper, so this action was not performed.', { reason: 'ACTION_NOT_SUPPORTED' });
        }
        if (!o.restoreFront) {
            return this.element('click_ref', { ref, ...this.fgSessionArgs(o) }, o, CLICK_REF_TIMEOUT_MS);
        }
        // The consented foreground step: the helper brings the user's front
        // app back afterwards when that is safe (+ the restore's 450 ms).
        let step;
        const t = await this.element('click_ref', { ref, restore_front: true }, o, CLICK_REF_TIMEOUT_MS + 1000, (r) => {
            step = r;
        });
        const fs = foregroundStepOf(step?.['foreground_step']);
        if (fs) {
            t.foregroundStep = fs;
        }
        return t;
    }
    /**
     * AX_KEY: a background key combo to a snapshot element (`ref`) or bound app
     * window (`o.app`, optional `o.windowId`); see bgInputArgs / bgPermissiveArgs.
     */
    async axKey(ref, keys, o) {
        if (this.profile.requireLiveProbeCaps &&
            (!this.bgInputEnabled() || !this.bgKeysSupported)) {
            const degraded = this.bgInputDegraded;
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: background ax_key is not supported by this desktop helper, so this action was not performed.', {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: degraded ? 'BRIDGE_DEGRADED' : 'NO_AX_ACTION',
                    fallback: ref ? 'FOREGROUND_STEP' : 'NONE',
                    code: degraded ? 'degraded' : 'bg_input_unavailable',
                    ref,
                },
            });
        }
        const args = {
            keys,
            ...this.bgInputArgs(),
            ...this.bgPermissiveArgs(),
        };
        if (ref) {
            args['ref'] = ref;
        }
        if (o.app) {
            args['app'] = o.app;
        }
        if (o.windowId !== undefined && o.windowId !== 0) {
            args['window_id'] = o.windowId;
        }
        return this.element('ax_key', args, o);
    }
    /**
     * AX_TYPE: background Unicode typing into a snapshot element (`ref`) or
     * window (`app`, optional `windowId`); see bgInputArgs.
     */
    async axType(text, o) {
        if (this.profile.requireLiveProbeCaps &&
            (!this.bgInputEnabled() || !this.bgTypeSupported)) {
            const degraded = this.bgInputDegraded;
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: background ax_type is not supported by this desktop helper, so this action was not performed.', {
                reason: 'ACTION_NOT_SUPPORTED',
                unsupported: {
                    reason: degraded ? 'BRIDGE_DEGRADED' : 'NO_AX_ACTION',
                    fallback: 'NONE',
                    code: degraded ? 'degraded' : 'bg_input_unavailable',
                    ref: o.ref ?? '',
                },
            });
        }
        const args = {
            text,
            ...this.bgInputArgs(),
            ...this.bgPermissiveArgs(),
        };
        if (o.ref) {
            args['ref'] = o.ref;
        }
        if (o.app) {
            args['app'] = o.app;
        }
        if (o.windowId !== undefined && o.windowId !== 0) {
            args['window_id'] = o.windowId;
        }
        return this.element('ax_type', args, o, axTypeTimeoutMs(text));
    }
    axScroll(ref, delta, o) {
        return this.element('ax_scroll', {
            ref,
            dx: delta.deltaXLines,
            dy: delta.deltaYLines,
            ...this.bgInputArgs(),
            ...this.bgPermissiveArgs(),
        }, o);
    }
    async windowScreenshot(o) {
        const args = {
            app: o.appId,
            max_long_edge_px: o.maxLongEdgePx,
            ...policyArgs(o.policy),
            ...actorArgs(o),
        };
        if (o.windowId !== undefined) {
            args['window_id'] = o.windowId;
        }
        const r = await this.input('window_screenshot', args, WINDOW_CAPTURE_TIMEOUT_MS);
        const shot = {
            png: new Uint8Array(Buffer.from(String(r['png_b64'] ?? ''), 'base64')),
            widthPx: Number(r['width_px'] ?? 0),
            heightPx: Number(r['height_px'] ?? 0),
            targetWindow: windowOf(r['window']),
        };
        const pages = browserPagesOf(r['browser_pages']);
        if (pages) {
            shot.browserPages = pages;
        }
        if (typeof r['bundle_id'] === 'string' && r['bundle_id']) {
            shot.appId = r['bundle_id'];
        }
        if (r['occluded_source_frozen'] === true &&
            r['window_occluded_100pct'] === true) {
            const rawPct = r['occluded_pct'];
            const occludedPct = typeof rawPct === 'number' && Number.isFinite(rawPct)
                ? Math.max(0, Math.min(100, Math.round(rawPct)))
                : 100;
            const rawFps = r['content_fps'];
            const contentFps = typeof rawFps === 'number' && Number.isFinite(rawFps) && rawFps >= 0
                ? rawFps
                : undefined;
            const rawReason = r['occluded_freeze_reason'];
            const reason = typeof rawReason === 'string' && rawReason.length > 0
                ? rawReason.slice(0, 64)
                : undefined;
            shot.occludedFreeze = {
                windowOccluded100Pct: occludedPct >= 100,
                occludedPct,
                ...(contentFps !== undefined ? { contentFps } : {}),
                occludedSourceFrozen: true,
                ...(reason ? { reason } : {}),
            };
        }
        return shot;
    }
    // ---- fence, arming, events ----
    /** True while the helper runs agents concurrently (from the last probe). */
    multiAgent() {
        return this.agentQueues;
    }
    abort(o) {
        // A helper that isn't running has no op to stop and no fence to keep:
        // Layer 2 fences paused and stopped agents itself and fences a helper
        // again when it (re)starts. Never start one just to abort.
        if (this.helper.running === false) {
            return;
        }
        // Out of band in the helper: also stops an op that is already running.
        // Profiles without agent_queues send {} to fence everything.
        void this.helper.call('abort', this.isUnimplemented('agent_queues') ? {} : actorArgs(actorOf(o)));
    }
    async clearAbort(o) {
        // A helper that isn't running starts unfenced.
        if (this.helper.running === false) {
            return;
        }
        // Queues behind the running helper op (that agent's, with an actor).
        await this.helper.call('clear_abort', this.isUnimplemented('agent_queues') ? {} : actorArgs(actorOf(o)));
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
    onWindowBoundsChange(listener) {
        this.windowBoundsListeners.add(listener);
        return () => {
            this.windowBoundsListeners.delete(listener);
        };
    }
    emitExecutor(e) {
        for (const l of [...this.executorListeners]) {
            l(e);
        }
    }
    /**
     * P0-1B fail closed: non-click pointer ops and element ops outside
     * {@link GATED_ELEMENT_OPS} must never run unchecked when gated.
     */
    assertNoGate(o) {
        if (o.gate) {
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the desktop helper does not support sensitive-action confirmation for this action, so this action was not performed.', { reason: 'GATE_UNSUPPORTED' });
        }
    }
    /**
     * Whether the running helper honors the gate: known from the last live
     * probe; if not, asks the (now started) helper once more. Updates only
     * `gateSupported` and `passiveShotSupport` (never `applyLiveProbe`, because
     * this probe omits `{bgInput: true}`).
     */
    async ensureGate() {
        if (!this.gateSupported) {
            try {
                const p = await this.helper.probe();
                this.gateSupported = windowIdOf(p.sensitive_gate) >= 1;
                this.notePassiveShotProbe(p);
            }
            catch (_e) {
                return false;
            }
        }
        return this.gateSupported;
    }
    /** An AX action on a ref: resolves with the element's app and frame. */
    async element(op, args, o, timeoutMs = AX_ACTION_TIMEOUT_MS, raw) {
        if (!exports.GATED_ELEMENT_OPS.has(op)) {
            this.assertNoGate(o);
        }
        let r;
        try {
            r = await this.input(op, {
                ...args,
                ...policyArgs(o.policy),
                ...actorArgs(o),
                ...gateArgs(o, this.profile.forwardReplayMetadata !== false),
            }, timeoutMs + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
        }
        catch (err) {
            if ('bg_input' in args &&
                err instanceof driver_1.ComputerDriverError &&
                isBgSkyLightFallbackFailedError(err)) {
                rethrowBgFallbackError(err);
            }
            throw err;
        }
        raw?.(r);
        if ('bg_input' in args) {
            this.noteBgInput(op, r);
        }
        const t = { appId: String(r['bundle_id'] ?? '') };
        const b = boundsOf(r['bounds']);
        if (b) {
            t.bounds = b;
        }
        // The element's window frame at action time (display only: Layer 2
        // places an agent's visual hint in it, #1456).
        const w = boundsOf(r['window_bounds']);
        if (w && w.width > 0 && w.height > 0) {
            t.windowBounds = w;
        }
        if (op !== 'click_ref') {
            if (r['bg_ambiguous'] === true) {
                t.bgAmbiguous = true;
            }
            if (r['repeat_suppressed'] === true) {
                t.repeatSuppressed = true;
            }
        }
        return t;
    }
    async input(op, args, timeoutMs) {
        if ((args['gate'] === true || 'expect_fingerprint' in args) &&
            !(await this.ensureGate())) {
            // P0-1B fail closed: a helper that doesn't know the gate would ignore
            // it and run the op unchecked.
            throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the AGY Hub desktop helper is too old to check sensitive actions, so this action was not performed; update the AGY Hub.', { reason: 'GATE_UNSUPPORTED' });
        }
        const r = await this.helper.call(op, args, timeoutMs);
        if (!r.ok) {
            if ('bg_input' in args && typeof r['bg_degraded'] === 'string') {
                this.noteBgInput(op, r);
            }
            this.noteFinalCaptureRefusal(args, r);
            throw failure(r);
        }
        if ('gated' in r) {
            // P0-1B: the helper's gate stopped the op; it did not run. Only a call
            // that asked for the gate can get this answer.
            const g = args['gate'] === true ? gatedOf(r['gated']) : undefined;
            if (!g) {
                throw new driver_1.ComputerDriverError('ACTION_FAILED', 'ACTION_FAILED: the desktop helper answered an unexpected confirmation request');
            }
            if (g.secureField) {
                this.recordFinalCaptureSuppression(args, g.bundleId, !g.bundleId.trim());
            }
            throw new driver_1.ComputerGatedError(g, typeof r['fg_session_opened'] === 'boolean'
                ? { fgSessionOpened: r['fg_session_opened'] }
                : undefined);
        }
        this.recordResolvedAppAlias(args['app'], r['resolved_bundle_id'] ?? r['bundle_id']);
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
        this.suppressedFinalCaptures.delete(actorId);
        this.previewTracker.forget(actorId);
    }
    /**
     * Immediately forgets any window preview targets whose bundle ID is in
     * `revokedBundles` (matched case-insensitively) and prunes revoked bundle
     * IDs from remaining target `allowed_bundle_ids` (dropping targets left with
     * zero allowed apps). When `options.excludeActorIds` is supplied (for
     * example on `Always -> Ask` downgrade, where live in-flight agents keep
     * their active `app_lock` shield while non-live targets are revoked),
     * targets belonging to those actors are left intact.
     */
    forgetPreviewTargetsForBundles(revokedBundles, options) {
        return this.previewTracker.forgetForBundles(revokedBundles, options);
    }
    /** Cached capability state for `window_screenshot` with `passive: true`. */
    passiveWindowScreenshotState() {
        return this.disposed ? 'unsupported' : this.passiveShotSupport;
    }
    /**
     * Verifies that the running helper advertises `passive_window_screenshot >= 1`,
     * probing once via a non-killing soft timeout when not yet known from a live
     * `describe()` / `prewarm()`. Fails closed so older helpers never receive an
     * ignored `passive: true` flag.
     */
    ensurePassiveWindowScreenshot(timeoutMs = 1500) {
        if (this.disposed || this.passiveShotSupport === 'unsupported') {
            return Promise.resolve(false);
        }
        if (this.passiveShotSupport === 'supported') {
            return Promise.resolve(true);
        }
        if (this.helper.running === false) {
            return Promise.resolve(false);
        }
        if (this.passiveShotProbeInFlight) {
            return this.passiveShotProbeInFlight;
        }
        const boundedMs = Math.max(1, Math.min(2500, Math.floor(timeoutMs)));
        const task = this.callIfRunning('probe', {}, boundedMs)
            .then((r) => {
            if (!r?.ok || this.disposed || this.passiveShotProbeInFlight !== task) {
                return false;
            }
            this.notePassiveShotProbe(r);
            return this.passiveShotSupport === 'supported';
        })
            .finally(() => {
            if (this.passiveShotProbeInFlight === task) {
                this.passiveShotProbeInFlight = null;
            }
        });
        this.passiveShotProbeInFlight = task;
        return task;
    }
    notePassiveShotProbe(p) {
        this.passiveShotSupport =
            windowIdOf(p.passive_window_screenshot) >= 1
                ? 'supported'
                : 'unsupported';
    }
    /**
     * Whether `actorId` hit a privacy/security refusal (secure field, protected
     * window, elevated target, denied app, blocked URL, or locked screen) on
     * `appId` during its current lease, suppressing passive post-control final
     * screenshot capture for that app.
     */
    isFinalCaptureSuppressed(actorId, appId) {
        const key = (0, appIdCodec_1.normalizeAppId)(appId);
        if (!actorId || !key) {
            return false;
        }
        const set = this.suppressedFinalCaptures.get(actorId);
        return !!set && (set.has(SUPPRESS_ALL_FINAL_CAPTURES) || set.has(key));
    }
    recordResolvedAppAlias(rawApp, resolvedApp) {
        if (!this.isUnimplemented('resolve_app') ||
            typeof resolvedApp !== 'string') {
            return;
        }
        const canonical = (0, appIdCodec_1.normalizeAppId)(resolvedApp);
        if (!canonical || !canonical.includes('.')) {
            return;
        }
        const put = (alias) => {
            if (!alias || alias === canonical) {
                return;
            }
            this.resolvedAppAliases.delete(alias);
            this.resolvedAppAliases.set(alias, canonical);
            while (this.resolvedAppAliases.size > MAX_RESOLVED_APP_ALIASES) {
                const oldest = this.resolvedAppAliases.keys().next().value;
                if (oldest === undefined) {
                    break;
                }
                this.resolvedAppAliases.delete(oldest);
            }
        };
        if (typeof rawApp === 'string') {
            put((0, appIdCodec_1.normalizeAppId)(rawApp));
        }
        if ((0, appIdCodec_1.hasExecutableSuffix)(canonical)) {
            put((0, appIdCodec_1.stripExecutableSuffix)(canonical));
        }
    }
    resolveSuppressedApp(raw) {
        const lower = typeof raw === 'string' ? (0, appIdCodec_1.normalizeAppId)(raw) : '';
        if (!lower) {
            return { raw: '', fromAlias: false };
        }
        const aliased = this.resolvedAppAliases.get(lower);
        if (aliased && this.profile.isCanonicalAppId(aliased)) {
            return { raw: lower, canonical: aliased, fromAlias: true };
        }
        if (this.profile.isCanonicalAppId(lower)) {
            return { raw: lower, canonical: lower, fromAlias: false };
        }
        return { raw: lower, fromAlias: false };
    }
    recordFinalCaptureSuppression(args, repliedApp, forceAll = false) {
        const rawActor = args['actor'];
        const actorId = rawActor !== null &&
            typeof rawActor === 'object' &&
            'id' in rawActor &&
            typeof rawActor.id === 'string'
            ? rawActor.id
            : '';
        if (!actorId) {
            return;
        }
        let set = this.suppressedFinalCaptures.get(actorId);
        const add = (id) => {
            if (!id) {
                return;
            }
            if (!set) {
                set = new Set();
                this.suppressedFinalCaptures.set(actorId, set);
            }
            set.add(id);
        };
        const rep = this.resolveSuppressedApp(repliedApp);
        const req = this.resolveSuppressedApp(args['app']);
        add(rep.raw);
        add(rep.canonical);
        add(req.raw);
        add(req.canonical);
        // Error replies may omit bundle_id; fail closed for the rest of this
        // actor's lease (including later-tracked windows) unless the reply carries
        // a canonical app ID or the request maps to a known alias or an
        // already-tracked canonical app.
        let trackedReq = !!req.canonical && req.fromAlias;
        if (!trackedReq && req.canonical) {
            for (const t of this.previewTracker.values()) {
                if (t.actorId === actorId &&
                    t.mode === 'window' &&
                    (0, appIdCodec_1.normalizeAppId)(t.appId) === req.canonical) {
                    trackedReq = true;
                    break;
                }
            }
        }
        if (forceAll || (!rep.canonical && !trackedReq)) {
            add(SUPPRESS_ALL_FINAL_CAPTURES);
        }
    }
    noteFinalCaptureRefusal(args, r) {
        const code = typeof r.error_code === 'string' ? r.error_code : '';
        const reason = typeof r['reason'] === 'string' ? r['reason'] : '';
        const unsupported = r['unsupported'] && typeof r['unsupported'] === 'object'
            ? r['unsupported']['reason']
            : undefined;
        const suppress = reason === 'SECURE_FIELD_REFUSED' ||
            reason === 'WINDOW_PROTECTED' ||
            reason === 'TARGET_ELEVATED' ||
            unsupported === 'SECURE_FIELD' ||
            code === 'WINDOW_PROTECTED' ||
            code === 'APP_DENIED' ||
            code === 'APP_NOT_ALLOWED' ||
            code === 'URL_BLOCKED' ||
            code === 'URL_UNREADABLE' ||
            code === 'SCREEN_LOCKED';
        if (!suppress) {
            return;
        }
        this.recordFinalCaptureSuppression(args, r['bundle_id'], code === 'SCREEN_LOCKED');
    }
}
exports.DesktopHelperDriver = DesktopHelperDriver;
