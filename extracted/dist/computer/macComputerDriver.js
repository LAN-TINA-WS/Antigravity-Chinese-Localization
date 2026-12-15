"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MacComputerSurfaceDriver = exports.PreviewTargetTracker = exports.WINDOW_OPS = exports.FOREGROUND_OPS = exports.MAX_PREVIEW_TARGETS = exports.GATE_EXTRA_TIMEOUT_MS = void 0;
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
exports.windowBgPointerFallsBack = windowBgPointerFallsBack;
exports.windowClickInBackground = windowClickInBackground;
exports.windowClickFallsBack = windowClickFallsBack;
exports.foregroundStepOf = foregroundStepOf;
exports.unsupportedOf = unsupportedOf;
exports.failure = failure;
exports.codeIdentityOf = codeIdentityOf;
exports.windowIdOf = windowIdOf;
exports.targetWindowId = targetWindowId;
exports.policyPart = policyPart;
const driver_1 = require("../computerActuator/driver");
/**
 * The AGY Hub's macOS computer surface (Layer 3 of the computer actuator):
 * implements the vendored ComputerSurfaceDriver contract on top of the
 * `agy-desktop-helper` Swift CLI (desktopHelper.ts supervises it). Each
 * primitive is one helper op; the helper stays authoritative for the deny
 * lists, the per-call allowed apps (§9), system hotkey denies, the browser page
 * policy (R3) and capture redaction, and it enforces the policy each input op
 * carries before posting any event.
 *
 * It also implements the optional background capability
 * (ComputerBackgroundDriver): bind_app, ax_snapshot, ax_press / ax_set_value /
 * ax_select / ax_scroll on snapshot refs, and window_screenshot, which the
 * helper serves without activating apps, moving the cursor or posting HID
 * events, each confined by the same per-call policy.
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
const WINDOW_CAPTURE_TIMEOUT_MS = 15000;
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
    const bgAmbiguous = r['bg_ambiguous'] === true;
    const repeatSuppressed = r['repeat_suppressed'] === true;
    const cursorStreamed = r['cursor_streamed'] === true;
    if (!point &&
        !fromPoint &&
        !appId &&
        !bounds &&
        !windowBounds &&
        !background &&
        !bgAmbiguous &&
        !repeatSuppressed &&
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
        ...(repeatSuppressed ? { repeatSuppressed: true } : {}),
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
function gateArgs(o) {
    const g = o?.gate;
    if (!g) {
        return {};
    }
    if ('expectFingerprint' in g) {
        return { expect_fingerprint: g.expectFingerprint };
    }
    const args = { gate: true };
    if (g.hardOnly === true && !g.force) {
        args['gate_mode'] = 'hard_only';
    }
    if (g.force) {
        args['gate_force'] = true;
        args['approval_category'] = g.force.category;
    }
    return args;
}
/** Extra time a gated call may take (the receipt's window capture). */
exports.GATE_EXTRA_TIMEOUT_MS = 6000;
const MAX_CROP_BYTES = 256 * 1024;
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
    const rawOrigin = typeof r['web_origin'] === 'string' ? r['web_origin'].trim() : '';
    const originTooLong = rawOrigin.length > 2048;
    const webOrigin = rawOrigin.length > 0 && !originTooLong
        ? rawOrigin.toLowerCase()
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
        ...(r['always_confirm_bundle'] === true ? { alwaysConfirmBundle: true } : {}),
        ...(hostUnreadable ? { hostUnreadable: true } : {}),
        ...(webOrigin ? { webOrigin } : {}),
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
    const b64 = g['crop_png_b64'];
    const w = g['crop_width_px'];
    const h = g['crop_height_px'];
    if (!op.secureField &&
        typeof b64 === 'string' &&
        b64.length <= Math.ceil(MAX_CROP_BYTES / 3) * 4 &&
        typeof w === 'number' &&
        typeof h === 'number' &&
        w > 0 &&
        h > 0 &&
        w <= 800 &&
        h <= 800) {
        const png = new Uint8Array(Buffer.from(b64, 'base64'));
        // A PNG signature, within the cap.
        if (png.length > 8 &&
            png.length <= MAX_CROP_BYTES &&
            png[0] === 0x89 &&
            png[1] === 0x50 &&
            png[2] === 0x4e &&
            png[3] === 0x47) {
            op.crop = { png, widthPx: w, heightPx: h };
        }
    }
    if (!op.crop) {
        const reason = g['crop_reason'];
        op.cropReason =
            typeof b64 === 'string'
                ? 'invalid_crop'
                : typeof reason === 'string' && CROP_REASONS.has(reason)
                    ? reason
                    : typeof reason === 'string'
                        ? 'other'
                        : 'unreported';
    }
    return op;
}
/** The helper's crop_reason codes (anything else logs as "other"). */
const CROP_REASONS = new Set([
    'secure',
    'no_screen_recording',
    'no_element_frame',
    'no_window',
    'no_window_frame',
    'no_window_id',
    'capture_failed',
    'outside_window',
    'draw_failed',
    'too_big',
]);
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
                    ...(a.holdMs && a.holdMs > 0 ? { hold_ms: a.holdMs } : {}),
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
                    ...(a.holdMs && a.holdMs > 0 ? { hold_ms: a.holdMs } : {}),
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
                    ...(a.holdMs && a.holdMs > 0 ? { hold_ms: a.holdMs } : {}),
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
function isHoverOccludedError(de) {
    const code = (de.unsupported?.code ?? '').split(':')[0].toLowerCase();
    return code === 'hover_occluded' || de.reason === 'HOVER_OCCLUDED';
}
function isRetryOnlyEscalationCode(code) {
    const base = (code ?? '').split(':')[0].toLowerCase();
    return base === 'not_focused' || base.startsWith('covered_');
}
function rethrowBgFallbackError(err) {
    if (err instanceof driver_1.ComputerDriverError && isHoverOccludedError(err)) {
        const u = err.unsupported;
        throw new driver_1.ComputerDriverError('ACTION_FAILED', err.message, {
            appId: err.appId,
            reason: 'HOVER_OCCLUDED',
            unsupported: {
                reason: u?.reason ?? 'TARGET_COVERED',
                fallback: u?.fallback === 'ASK_USER' || u?.fallback === 'WAIT_FOR_USER'
                    ? u.fallback
                    : 'FOREGROUND_STEP',
                code: u?.code || 'hover_occluded',
                ref: u?.ref ?? '',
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
                reason: u?.reason ?? 'NO_AX_ACTION',
                fallback,
                code: u?.code ?? 'bg_pointer_unavailable',
                ref: u?.ref ?? '',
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
    // Older helper without window_bg_pointer falls through cleanly.
    if (err.message.includes("unknown op 'window_bg_pointer'")) {
        return true;
    }
    return (!!err.unsupported?.reason &&
        BG_POINTER_FALLBACK_REASONS.has(err.unsupported.reason));
}
/** A window-scoped left single click with no modifiers: background first. */
function windowClickInBackground(a) {
    return (a.type === 'click' &&
        !!a.window &&
        (a.button ?? 'left') === 'left' &&
        (a.clickCount ?? 1) === 1 &&
        !(a.modifiers?.length ?? 0));
}
/**
 * Background window-click refusals the foreground route may do instead:
 * the bridge can't run here or for this window, the app is in front, or
 * AX has no element at the point (what coordinates are for). Never after a
 * policy, page, gate or password-field refusal.
 */
const WINDOW_CLICK_FALLBACK = new Set([
    'NO_AX_ACTION',
    'OS_UNTESTED',
    'BRIDGE_UNAVAILABLE',
    'BRIDGE_DEGRADED',
    'NON_STANDARD_WINDOW',
    'WINDOW_UNIDENTIFIED',
    'APP_FRONTMOST',
]);
function windowClickFallsBack(err) {
    return (err instanceof driver_1.ComputerDriverError &&
        !(err instanceof driver_1.ComputerGatedError) &&
        !!err.unsupported &&
        WINDOW_CLICK_FALLBACK.has(err.unsupported.reason));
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
/** The helper's structured refusal, only with known reason and fallback. */
function unsupportedOf(v) {
    if (!v || typeof v !== 'object') {
        return undefined;
    }
    const o = v;
    const reason = o['reason'];
    const fallback = o['fallback'];
    if (typeof reason !== 'string' ||
        !UNSUPPORTED_REASONS.has(reason) ||
        typeof fallback !== 'string' ||
        !UNSUPPORTED_FALLBACKS.has(fallback)) {
        return undefined;
    }
    const code = typeof o['code'] === 'string' && /^[a-z0-9_:A-Z]{1,64}$/.test(o['code'])
        ? o['code']
        : '';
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
    const unsupported = unsupportedOf(r['unsupported']);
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
    return new driver_1.ComputerDriverError((r.error_code ?? 'ACTION_FAILED'), r.error ?? 'ACTION_FAILED: unknown helper error', blocked || app || reason || unsupported || foregroundStep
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
    // 64 px PNGs are a few KB; anything far larger isn't an icon.
    const icon = s('icon_png', 256 * 1024);
    if (icon && /^[A-Za-z0-9+/]+=*$/.test(icon)) {
        out.iconPng = icon;
    }
    return out;
}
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
function targetWindowId(appId, r, args, previous, normalizeAppId) {
    const w = r['window'];
    const replied = w && typeof w === 'object'
        ? windowIdOf(w['window_id'])
        : 0;
    const askedApp = typeof args['app'] === 'string' ? normalizeAppId(args['app']) : undefined;
    const sameApp = askedApp !== undefined &&
        askedApp.toLowerCase() === normalizeAppId(appId).toLowerCase();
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
        this.listeners = new Set();
        this.now = opts.now ?? (() => Date.now());
        this.normalizeAppId = opts.normalizeAppId ?? ((id) => id);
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
        this.record('bind_app', { app: appId, ...policyArgs(o.policy), ...actorArgs(o) }, { ok: true });
    }
    /** Forgets an agent's targets (its lease ended or it was stopped). */
    forget(actorId) {
        let changed = false;
        for (const [k, t] of this.targets) {
            if (t.actorId === actorId) {
                this.targets.delete(k);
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
            const lower = raw.trim().toLowerCase();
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
            if (t.mode === 'window' && normalized.has(t.appId.trim().toLowerCase())) {
                this.targets.delete(k);
                changed = true;
                continue;
            }
            const allowed = t.policyArgs['allowed_bundle_ids'];
            if (Array.isArray(allowed)) {
                const filtered = allowed.filter((x) => typeof x === 'string' && !normalized.has(x.trim().toLowerCase()));
                if (filtered.length !== allowed.length) {
                    if (filtered.length === 0) {
                        this.targets.delete(k);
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
            let appId = rawAppId ? this.normalizeAppId(rawAppId) : '';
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
            const wid = targetWindowId(appId, r, args, this.targets.get(`${actorId}\nwindow\n${appId}`), this.normalizeAppId);
            if (wid) {
                t.windowId = wid;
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
/** See the file overview. */
class MacComputerSurfaceDriver {
    constructor(helper, 
    /** The actuator_id (e.g. a persisted "desktop-<sha8>"). */
    surfaceId, opts = {}) {
        this.helper = helper;
        this.surfaceId = surfaceId;
        this.opts = opts;
        this.inputListeners = new Set();
        /** The last probe said the helper keeps per-agent state (agent_queues). */
        this.agentQueues = false;
        /** P0-1B: the helper's probe reported sensitive_gate (see input()). */
        this.gateSupported = false;
        /** The helper's probe reported fg_restore (foreground batch restores). */
        this.fgRestoreSupported = false;
        /**
         * Running helper's probe capability for fail-closed passive post-control
         * `window_screenshot` (`passive_window_screenshot >= 1`).
         */
        this.passiveShotSupport = 'unknown';
        this.passiveShotProbeInFlight = null;
        /** Coalesces concurrent prewarm() triggers and stops late warmups on dispose. */
        this.prewarmInFlight = null;
        this.disposed = false;
        this.executorListeners = new Set();
        this.capabilityListeners = new Set();
        this.windowBoundsListeners = new Set();
        /** Host clock (tests). */
        this.now = () => Date.now();
        this.previewTracker = new PreviewTargetTracker({
            now: () => this.now(),
        });
        /** Set once the helper reported the bridge degraded (for this session). */
        this.bgInputDegraded = false;
        this.suppressedFinalCaptures = new Map();
        helper.onTakeover((ev) => {
            const e = { reason: ev.reason, observedAtMs: ev.observed_at_unix_ms };
            for (const l of [...this.inputListeners]) {
                l(e);
            }
        });
        helper.onReady(() => this.emitExecutor({ state: 'ready' }));
        helper.onExit?.((reason) => {
            this.passiveShotSupport = 'unknown';
            this.passiveShotProbeInFlight = null;
            this.emitExecutor({ state: 'exited', reason });
        });
        helper.onEvent?.('fg_stage_bounds', (m) => {
            const appId = typeof m['bundle_id'] === 'string' ? m['bundle_id'] : '';
            const windowId = windowIdOf(m['window_id']) ?? 0;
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
    async describe() {
        const idle = this.opts.idleProbe;
        const bgOn = this.opts.bgInput?.() === true && !this.bgInputDegraded;
        // Idle answers only for a helper that never started: one that crashed (in
        // restart backoff) is probed, so its failure isn't reported HEALTHY.
        const fromIdle = !!idle && this.helper.running === false && this.helper.started !== true;
        const p = fromIdle
            ? await idle()
            : await this.helper.probe(bgOn ? { bgInput: true } : undefined);
        if (!fromIdle) {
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
        else {
            this.lastIdleGrants = {
                accessibility: p.grants.accessibility === true,
                screenRecording: p.grants.screen_recording === true,
            };
        }
        const level = Number(p.confinement_version ?? 0);
        this.agentQueues = p.agent_queues === true;
        this.gateSupported = Number(p.sensitive_gate ?? 0) >= 1;
        this.fgRestoreSupported = Number(p.fg_restore ?? 0) >= 1;
        if (!fromIdle) {
            this.notePassiveShotProbe(p);
        }
        return {
            mainDisplay: geometryOf(p.geometry),
            permissions: {
                accessibility: p.grants.accessibility,
                screenCapture: p.grants.screen_recording,
            },
            osVersion: p.os_version,
            executorVersion: p.helper_version,
            appConfinementVersion: Number.isInteger(level) && level > 0 ? level : 0,
            sensitiveGate: this.gateSupported,
            // Background keys: the flag on, the helper's key path ok, not degraded.
            ...(bgOn && p.bg_keys === 'ok' ? { backgroundKeys: true } : {}),
            // Background Unicode typing: the flag on, the helper's type path ok.
            ...(bgOn && p.bg_type === 'ok' ? { backgroundType: true } : {}),
            // Background window pointer: flag on, window_coordinates supported,
            // helper's background pointer path ok, not degraded.
            ...(bgOn &&
                p.bg_window_pointer === 'ok' &&
                Number(p.window_coordinates ?? 0) >= 1
                ? { backgroundWindowPointer: true }
                : {}),
            ...(Number(p.unsupported_reasons ?? 0) >= 1
                ? { unsupportedReasons: true }
                : {}),
            // The consented foreground step: a helper whose click_ref restores the
            // front app (no flag of its own; the Hello also needs confirmations).
            ...(Number(p.window_coordinates ?? 0) >= 1
                ? { windowCoordinates: true }
                : {}),
            ...(Number(p.foreground_step ?? 0) >= 1 ? { foregroundStep: true } : {}),
            ...(this.fgRestoreSupported ? { fgRestore: true } : {}),
            ...(Number(p.drag_waypoints ?? 0) >= 1 ? { dragWaypoints: true } : {}),
            ...(Number(p.extended_window_pointer ?? 0) >= 1 &&
                Number(p.window_coordinates ?? 0) >= 1
                ? { extendedWindowPointer: true }
                : {}),
            // Background file opening: advertised only while background input is
            // active (flag on, not degraded) and the helper reports open_file >= 1.
            ...(bgOn && Number(p.open_file ?? 0) >= 1
                ? { backgroundOpenFile: true }
                : {}),
            // Read-only pre-consent batch app lookup: advertised when confinement >= 3
            // and helper probe.app_precheck >= 1 (read-only; no TCC or bg bridge needed).
            ...(Number.isInteger(level) &&
                level >= 3 &&
                Number(p.app_precheck ?? 0) >= 1
                ? { appPrecheck: true }
                : {}),
            // Background menu-bar invocation: advertised only while confinement >= 3,
            // background input is active (flag on, not degraded), and ax_menu >= 1.
            ...(bgOn &&
                Number.isInteger(level) &&
                level >= 3 &&
                Number(p.ax_menu ?? 0) >= 1
                ? { axMenu: true }
                : {}),
        };
    }
    /**
     * Asynchronously pre-spawns/warms `agy-desktop-helper serve` on actuator
     * subscribe/connect so the first real call avoids ~1.5s cold startup. Never
     * blocks, never throws, skips cleanly when Accessibility is not granted, and
     * stops immediately if disposed while warming.
     */
    prewarm() {
        if (this.disposed ||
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
                const bgOn = this.opts.bgInput?.() === true && !this.bgInputDegraded;
                const p = await this.helper.probe(bgOn ? { bgInput: true } : undefined);
                if (this.disposed) {
                    this.helper.stop();
                    return;
                }
                this.agentQueues = p.agent_queues === true;
                this.gateSupported = Number(p.sensitive_gate ?? 0) >= 1;
                this.fgRestoreSupported = Number(p.fg_restore ?? 0) >= 1;
                this.notePassiveShotProbe(p);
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
        return {
            png: new Uint8Array(Buffer.from(String(r['png_b64'] ?? ''), 'base64')),
            widthPx: Number(r['width_px'] ?? 0),
            heightPx: Number(r['height_px'] ?? 0),
            display: g ? geometryOf(g) : undefined,
            focused: focusedOf(r['focused']),
            browserPages: browserPagesOf(r['browser_pages']),
            windowOffDisplay: typeof offDisplay === 'string' && offDisplay ? offDisplay : undefined,
        };
    }
    async mouse(action, o) {
        const { op, args } = mouseOp(action);
        const extraHoldMs = 'holdMs' in action &&
            typeof action.holdMs === 'number' &&
            action.holdMs > 0
            ? action.holdMs
            : 0;
        const t0 = Date.now();
        let bgAttemptMs = 0;
        let fellBackFromBg = false;
        if (o.backgroundOnly === true) {
            if (!windowPointerInBackground(action) || !this.bgInputArgs().bg_input) {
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
        }
        // Direct foreground hover: when the caller explicitly requested foreground
        // `move` (or already holds an active same-app `fgSession` under
        // `req.foreground === true`), route directly to foreground CGEvent `move`
        // with `hold_ms` dwell instead of dropping into occluded `window_bg_pointer`.
        // Never bypasses `backgroundOnly === true` (zero silent BG -> FG).
        const directFgMove = op === 'move' && o.forceForeground === true && o.backgroundOnly !== true;
        if (!directFgMove &&
            windowPointerInBackground(action) &&
            this.bgInputArgs().bg_input) {
            // Background first via M4 + hardened landing verification; fall back to
            // foreground on any non-policy refusal or error ("never worse than today"),
            // EXCEPT when o.backgroundOnly is true (req.foreground === false), where we
            // never silently activate foreground and instead return structured
            // ComputerUnsupported{fallback: FOREGROUND_STEP}.
            const helperOp = 'window_bg_pointer';
            try {
                const r = await this.input(helperOp, {
                    ...args,
                    op_kind: op,
                    bg_input: true,
                    ...(o.batchVerify ? { batch_verify: o.batchVerify } : {}),
                    ...policyArgs(o.policy),
                    ...actorArgs(o),
                    ...gateArgs(o),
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
                if (!windowBgPointerFallsBack(err)) {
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
        const r = await this.input(op, {
            ...args,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS + extraHoldMs + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
        const fgMs = Date.now() - tFg0;
        this.opts.log?.(`[ComputerUse] bg_first_timing route=${fellBackFromBg ? 'bg_fallback_fg' : 'foreground'} op=${op} bg_attempt_ms=${bgAttemptMs} fg_ms=${fgMs} total_ms=${Date.now() - t0}`);
        return mouseOutcomeOf(r, false);
    }
    async key(keys, o) {
        await this.input('key', {
            keys,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o),
            ...this.fgSessionArgs(o),
        }, INPUT_TIMEOUT_MS + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
    }
    async text(text, o) {
        await this.input('type', {
            text,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o),
            ...this.fgSessionArgs(o),
        }, typeTimeoutMs(text) + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
    }
    async focusApp(app, o) {
        // With the agent: its Stop fences this op like its other input.
        const r = await this.input('focus_app', {
            app,
            ...actorArgs(o),
            ...this.fgSessionArgs(o),
            ...(o?.noLaunch ? { no_launch: true } : {}),
            ...(o?.windowId && o.windowId > 0 ? { window_id: o.windowId } : {}),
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
        if (!this.fgRestoreSupported || !session) {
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
        // Keep caller teardown bounded (via ComputerActuatorHandler's 500ms
        // Promise.race) while giving the underlying shared helper RPC >=2000ms so
        // desktopHelper.call() never SIGKILLs the shared helper mid cursor/focus
        // restore or drops sibling background ops / live preview streams.
        const rpcTimeoutMs = o?.teardown ? Math.max(timeoutMs, 2000) : timeoutMs;
        const r = await this.helper.call('fg_restore', {
            fg_session: session,
            ...actorArgs(o),
            ...(o?.teardown ? { teardown: true } : {}),
        }, rpcTimeoutMs);
        return r.ok ? foregroundStepOf(r['foreground_step']) : undefined;
    }
    async focused() {
        const r = await this.helper.call('focused', {}, FOCUSED_TIMEOUT_MS);
        return r.ok
            ? focusedOf(r['focused'])
            : undefined;
    }
    // ---- background (ComputerBackgroundDriver) ----
    async bindApp(app, o) {
        const args = { app, ...actorArgs(o) };
        if (o?.blockedAppIds?.length) {
            args['blocked_bundle_ids'] = [...o.blockedAppIds];
        }
        const r = await this.input('bind_app', args, BIND_APP_TIMEOUT_MS);
        return {
            appId: String(r['resolved_bundle_id'] ?? ''),
            appName: String(r['app_name'] ?? ''),
            pid: Number(r['pid'] ?? 0),
        };
    }
    async openFile(app, filePath, o) {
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
        const trimmed = menuPath.map((s) => s.trim());
        const bgArgs = this.bgInputArgs();
        const args = {
            app,
            menu_path: trimmed,
            ...policyArgs(o.policy),
            ...actorArgs(o),
            ...gateArgs(o),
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
        const args = {
            app: o.appId,
            include_menubar: o.includeMenubar === true,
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
    /** `bg_input: true` while the flag is on and the bridge isn't degraded. */
    bgInputArgs() {
        return this.opts.bgInput?.() && !this.bgInputDegraded
            ? { bg_input: true }
            : {};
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
            viaOf('typed'),
            viaOf('confirmed'),
            viaOf('keyed'),
        ];
        for (const v of vias) {
            if (v === 'background_click' ||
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
        if (flushed) {
            const t = r['timing'];
            this.opts.log?.(`[ComputerUse] bg_first_timing route=${r['bg_ambiguous'] === true ? 'bg_ambiguous' : 'bg_batch_flush'} op=batch op_count=${String(r['op_count'] ?? 0)} diff_px=${String(r['diff_pixels'] ?? -1)} noise_px=${String(r['noise_pixels'] ?? 0)} verify_ms=${String(t?.['verify_ms'] ?? 0)}`);
        }
        return {
            flushed,
            bgAmbiguous: r['bg_ambiguous'] === true,
            repeatSuppressed: r['repeat_suppressed'] === true,
        };
    }
    axSetValue(ref, text, o) {
        return this.element('ax_set_value', {
            ref,
            text,
            confirm: o.confirm === true,
            // With the flag the helper focuses the field first (focus-first),
            // may fall back to background typing when AXValue writes are ignored,
            // and a confirm without AXConfirm may use a background Return.
            ...this.bgInputArgs(),
            ...this.bgPermissiveArgs(),
        }, o);
    }
    axSelect(ref, o) {
        return this.element('ax_select', { ref }, o);
    }
    /**
     * Read-only (helper resolve_app): never launches or activates. Undefined
     * when no app matches; throws when the helper couldn't answer (e.g. a
     * timeout), which is not a verdict on the app.
     */
    async resolveApp(app) {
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
                const key = bundleId.toLowerCase();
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
        const r = await this.helper.call('code_identity', o.icon ? { app, icon: true } : { app }, CODE_IDENTITY_TIMEOUT_MS);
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
    async clickRef(ref, o) {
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
    axKey(ref, keys, o) {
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
    axType(text, o) {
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
        return this.element('ax_scroll', { ref, dx: delta.deltaXLines, dy: delta.deltaYLines }, o);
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
        // With an actor, only that agent's (a helper without agent queues
        // ignores it and fences everything, which is safe).
        void this.helper.call('abort', actorArgs(actorOf(o)));
    }
    async clearAbort(o) {
        // A helper that isn't running starts unfenced.
        if (this.helper.running === false) {
            return;
        }
        // Queues behind the running helper op (that agent's, with an actor).
        await this.helper.call('clear_abort', actorArgs(actorOf(o)));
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
     * Whether the running helper honors the gate: known from the last probe;
     * if not, asks the (now started) helper once more.
     */
    async ensureGate() {
        if (!this.gateSupported) {
            try {
                const p = await this.helper.probe();
                this.gateSupported = Number(p.sensitive_gate ?? 0) >= 1;
            }
            catch (_e) {
                return false;
            }
        }
        return this.gateSupported;
    }
    /** An AX action on a ref: resolves with the element's app and frame. */
    async element(op, args, o, timeoutMs = AX_ACTION_TIMEOUT_MS, raw) {
        const r = await this.input(op, { ...args, ...policyArgs(o.policy), ...actorArgs(o), ...gateArgs(o) }, timeoutMs + (o.gate ? exports.GATE_EXTRA_TIMEOUT_MS : 0));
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
                this.suppressFinalCaptureForArgs(args, g.bundleId);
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
        const task = this.helper
            .call('probe', {}, boundedMs, { softTimeout: true, onlyIfRunning: true })
            .then((r) => {
            if (!r.ok || this.disposed) {
                return false;
            }
            this.notePassiveShotProbe(r);
            return this.passiveShotSupport === 'supported';
        })
            .catch(() => false)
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
            Number(p.passive_window_screenshot ?? 0) >= 1
                ? 'supported'
                : 'unsupported';
    }
    /**
     * Whether `actorId` hit a privacy/security refusal (secure field, protected
     * window, denied app, or blocked URL) on `appId` during its current lease,
     * suppressing passive post-control final screenshot capture for that app.
     */
    isFinalCaptureSuppressed(actorId, appId) {
        if (!actorId || !appId) {
            return false;
        }
        return (this.suppressedFinalCaptures.get(actorId)?.has(appId.toLowerCase()) ===
            true);
    }
    suppressFinalCaptureForArgs(args, explicitApp) {
        const actor = args['actor'];
        const actorId = typeof actor?.id === 'string' ? actor.id : '';
        const appId = (typeof explicitApp === 'string' && explicitApp) ||
            (typeof args['app'] === 'string' ? args['app'] : '');
        if (!actorId || !appId) {
            return;
        }
        let set = this.suppressedFinalCaptures.get(actorId);
        if (!set) {
            set = new Set();
            this.suppressedFinalCaptures.set(actorId, set);
        }
        set.add(appId.toLowerCase());
    }
    noteFinalCaptureRefusal(args, r) {
        const code = typeof r.error_code === 'string' ? r.error_code : '';
        const reason = typeof r['reason'] === 'string' ? r['reason'] : '';
        const unsupported = r['unsupported'] && typeof r['unsupported'] === 'object'
            ? r['unsupported']['reason']
            : undefined;
        const suppress = reason === 'SECURE_FIELD_REFUSED' ||
            reason === 'WINDOW_PROTECTED' ||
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
        const replied = typeof r['bundle_id'] === 'string' && r['bundle_id']
            ? r['bundle_id']
            : undefined;
        const requested = typeof args['app'] === 'string' && args['app'] ? args['app'] : undefined;
        if (replied || requested) {
            if (replied) {
                this.suppressFinalCaptureForArgs(args, replied);
            }
            if (requested && requested.toLowerCase() !== replied?.toLowerCase()) {
                this.suppressFinalCaptureForArgs(args, requested);
            }
            return;
        }
        // Fail closed on ref-only refusals that omitted bundle_id: suppress every
        // window target currently held by that actor.
        const actor = args['actor'];
        const actorId = typeof actor?.id === 'string' ? actor.id : '';
        if (!actorId) {
            return;
        }
        for (const t of this.previewTracker.values()) {
            if (t.actorId === actorId && t.mode === 'window' && t.appId) {
                this.suppressFinalCaptureForArgs(args, t.appId);
            }
        }
    }
}
exports.MacComputerSurfaceDriver = MacComputerSurfaceDriver;
