"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComputerGatedError = exports.ComputerDriverError = exports.NON_FG_POLICY_TOKENS = exports.SKYLIGHT_FALLBACK_BLOCKED_TOKENS = exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE = void 0;
exports.isSkyLightFallbackBlockedToken = isSkyLightFallbackBlockedToken;
exports.isCleanSkyLightFallbackCode = isCleanSkyLightFallbackCode;
exports.hasSkyLightFallbackCodeHead = hasSkyLightFallbackCodeHead;
exports.unsupportedCodeBase = unsupportedCodeBase;
exports.isFgPostRaiseCoverCode = isFgPostRaiseCoverCode;
exports.hasNonFgPolicyToken = hasNonFgPolicyToken;
exports.isWaitForUserPolicyToken = isWaitForUserPolicyToken;
exports.canonicalNonFgPolicyCode = canonicalNonFgPolicyCode;
exports.isBgImmediateStructuralNonePair = isBgImmediateStructuralNonePair;
exports.normalizeConfirmTier = normalizeConfirmTier;
/**
 * Canonical `unsupported.code` head emitted by `desktop-helper` when a
 * background AX action fell back directly to SkyLight and SkyLight ALSO failed
 * for a non-policy reason, requesting immediate 1-hit `FOREGROUND_STEP`.
 */
exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE = 'bg_skylight_fallback_failed';
/**
 * Closed 1:1 92-token set of policy, security, permission, confirmation,
 * takeover/stop, caller-syntax, budget, intrinsic-invalid-control, and
 * transient-TOCTOU tokens (plus `url_*` and `confirmation_*` prefixes) that
 * must NEVER promote or unlock foreground via `bg_skylight_fallback_failed`.
 * Kept in exact 1:1 lockstep with `desktop-helper/Fallback.swift` and Go LS.
 */
exports.SKYLIGHT_FALLBACK_BLOCKED_TOKENS = new Set([
    // Caller-syntax, lookup, budget, timeout, abort, and frontmost non-strike codes.
    'stale_ref',
    'menu_bar_title',
    'invalid_args',
    'invalid_argument',
    'window_not_found',
    'window_moved',
    'op_budget_exceeded',
    'script_timeout',
    'app_frontmost',
    'aborted',
    'interrupted',
    'screenshot_budget_exceeded',
    'protocol_violation',
    'script_error',
    // Durable security, denial, permission/TCC/confinement, confirmation, and takeover codes.
    'secure_field',
    'secure_field_refused',
    'password_field',
    'gate_unsupported',
    'window_protected',
    'app_identity_changed',
    'app_denied',
    'app_not_allowed',
    'app_blocked_by_user',
    'background_not_allowed',
    'user_denied_sensitive_action',
    'needs_confirmation_unsupported',
    'confirmation_declined',
    'permission_denied',
    'permission_missing',
    'confinement_outdated',
    'tcc_revoked',
    'foreground_takeover_required',
    'foreground_disabled',
    'user_takeover',
    'user_stop',
    // Per-call policy, environment, consent, elevation, and stop codes.
    'window_control',
    'screen_changed',
    'user_idle',
    'app_needs_permission',
    'app_not_found',
    'app_not_locked',
    'app_locked',
    'app_busy',
    'action_denied',
    'key_denied',
    'system_hotkey_denied',
    'wait_for_user',
    'sensitive_action_not_confirmed',
    'screen_locked',
    'needs_confirmation',
    'confirmation_required',
    'confirmation_timeout',
    'confirmation_not_recorded',
    'consent_required',
    'desktop_in_use',
    'desktop_busy',
    'no_desktop_actuator',
    'parked_op_unavailable',
    'circuit_breaker',
    'invalid_desktop_response',
    'script_rejected',
    'try_background_first',
    'foreground_not_declared',
    'agent_stopped',
    'agent_paused',
    'stopped',
    'cancelled',
    'target_elevated',
    'elevation_required',
    // Helper intrinsic invalid-control, format, budget, side-effect, secure-scan, and TOCTOU codes.
    'flag_off',
    'disabled',
    'element_disabled',
    'read_only',
    'not_text',
    'numeric_value',
    'value_changed_by_field',
    'single_line_newline',
    'single_line_tab',
    'messaging_newline',
    'address_newline',
    'sensitive_default_button',
    'multiline_table_cell',
    'event_budget',
    'deadline',
    'depth_limit',
    'in_menu',
    'menu',
    'web_area',
    'window_gone',
    'element_gone',
    'element_moved',
    'user_yield',
]);
/** True when a single normalized token is blocked from 1-hit SkyLight escalation. */
function isSkyLightFallbackBlockedToken(raw) {
    const token = (raw ?? '').trim().toLowerCase();
    if (!token) {
        return false;
    }
    return (token.startsWith('url_') ||
        token.startsWith('confirmation_') ||
        token.startsWith('covered_by_overlay') ||
        token.startsWith('covered_after_raise') ||
        exports.SKYLIGHT_FALLBACK_BLOCKED_TOKENS.has(token));
}
/**
 * True iff `rawCode` has canonical head `bg_skylight_fallback_failed` (either
 * bare or `bg_skylight_fallback_failed:<subcode>[:...]`) AND after stripping all
 * leading `bg_skylight_fallback_failed:` prefixes in a loop, every remaining
 * colon-delimited segment is non-empty and outside
 * {@link SKYLIGHT_FALLBACK_BLOCKED_TOKENS} / `url_*` / `confirmation_*`.
 */
function isCleanSkyLightFallbackCode(rawCode) {
    const trimmed = (rawCode ?? '').trim();
    if (!trimmed) {
        return false;
    }
    const lower = trimmed.toLowerCase();
    if (lower === exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE) {
        return true;
    }
    const prefix = `${exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE}:`;
    if (!lower.startsWith(prefix)) {
        return false;
    }
    let rest = trimmed;
    while (rest.toLowerCase().startsWith(prefix)) {
        rest = rest.slice(prefix.length).trim();
    }
    if (!rest) {
        return false;
    }
    for (const rawSeg of rest.split(':')) {
        const seg = rawSeg.trim().toLowerCase();
        if (!seg ||
            seg === exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE ||
            isSkyLightFallbackBlockedToken(seg)) {
            return false;
        }
    }
    return true;
}
/** True iff `rawCode` starts with `bg_skylight_fallback_failed` (case-insensitive). */
function hasSkyLightFallbackCodeHead(rawCode) {
    const head = ((rawCode ?? '').split(':')[0] ?? '').trim().toLowerCase();
    return head === exports.BG_SKYLIGHT_FALLBACK_FAILED_CODE;
}
/**
 * Canonical never-unlock policy, security, confirmation, caller-syntax, stop,
 * and lifecycle tokens shared by Layer 3 surface drivers and Layer 2
 * `ComputerActuatorHandler`, kept in 1:1 lockstep with the Go LS escalation
 * ladder (`bgSignalSpecs` caller/policy entries + `covered_by_overlay`,
 * `app_not_locked`, `system_hotkey_denied`, plus `url_*` prefix).
 */
const CALLER_SYNTAX_NON_FG_TOKENS = new Set([
    'stale_ref',
    'menu_bar_title',
    'invalid_args',
    'invalid_argument',
    'window_not_found',
    'window_moved',
    'op_budget_exceeded',
    'script_timeout',
    'aborted',
    'app_frontmost',
    'interrupted',
]);
const BLOCKING_NON_FG_POLICY_TOKENS = new Set([
    'secure_field',
    'secure_field_refused',
    'password_field',
    'user_idle',
    'app_denied',
    'app_not_allowed',
    'app_not_locked',
    'app_needs_permission',
    'app_blocked_by_user',
    'app_not_found',
    'app_locked',
    'app_busy',
    'app_identity_changed',
    'background_not_allowed',
    'action_denied',
    'key_denied',
    'system_hotkey_denied',
    'wait_for_user',
    'screen_locked',
    'screen_changed',
    'window_protected',
    'window_control',
    'needs_confirmation',
    'needs_confirmation_unsupported',
    'confirmation_required',
    'confirmation_declined',
    'confirmation_timeout',
    'confirmation_not_recorded',
    'user_denied_sensitive_action',
    'sensitive_action_not_confirmed',
    'permission_denied',
    'permission_missing',
    'consent_required',
    'gate_unsupported',
    'confinement_outdated',
    'tcc_revoked',
    'desktop_in_use',
    'desktop_busy',
    'no_desktop_actuator',
    'parked_op_unavailable',
    'circuit_breaker',
    'invalid_desktop_response',
    'script_rejected',
    'try_background_first',
    'foreground_takeover_required',
    'foreground_not_declared',
    'foreground_disabled',
    'agent_stopped',
    'agent_paused',
    'stopped',
    'cancelled',
    'user_takeover',
    'user_stop',
    'covered_by_overlay',
]);
exports.NON_FG_POLICY_TOKENS = new Set([
    ...CALLER_SYNTAX_NON_FG_TOKENS,
    ...BLOCKING_NON_FG_POLICY_TOKENS,
]);
const COMPOUND_BLOCKING_POLICY_TOKENS = [
    ...BLOCKING_NON_FG_POLICY_TOKENS,
].filter((t) => t.includes('_'));
const COMPOUND_CALLER_NON_FG_TOKENS = [
    ...CALLER_SYNTAX_NON_FG_TOKENS,
].filter((t) => t.includes('_') && t !== 'app_frontmost');
const COMPOUND_NON_FG_POLICY_TOKENS = [
    ...exports.NON_FG_POLICY_TOKENS,
].filter((t) => t.includes('_'));
const WAIT_FOR_USER_POLICY_TOKENS = new Set([
    'user_idle',
    'screen_locked',
    'wait_for_user',
]);
/** Closed `(reason, codeBase)` pairs eligible for BG `NONE -> FOREGROUND_STEP` promotion. */
const BG_IMMEDIATE_STRUCTURAL_NONE_PAIRS = {
    NON_STANDARD_WINDOW: new Set([
        'non_standard_window',
        'no_standard_window',
        'window_minimized',
        'window_off_screen',
        'offscreen_or_minimized',
        'window_hidden_while_inactive',
        'hides_on_deactivate',
        'deactivated_hidden',
        'window_fullscreen',
        'native_fullscreen',
        'space_switch',
    ]),
    WINDOW_UNIDENTIFIED: new Set([
        'window_unidentified',
        'window_ambiguous',
        'ancestry_truncated',
        'window_mismatch',
    ]),
    BRIDGE_DEGRADED: new Set([
        'degraded',
        'bridge_degraded',
        'bg_win_ptr_degraded',
    ]),
    BRIDGE_UNAVAILABLE: new Set(['bridge_unavailable', 'no_process']),
};
/** Trims whitespace and normalizes camelCase/PascalCase to lowercase snake_case. */
function normalizePolicyCode(raw) {
    return raw
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .toLowerCase();
}
/** Trimmed, lowercased head token before `:` of an `unsupported.code`. */
function unsupportedCodeBase(raw) {
    return (raw ?? '').trim().split(':')[0].trim().toLowerCase();
}
/** Matches foreground post-raise or overlay cover codes (`covered_after_raise*`, `covered_by_overlay*`). */
function isFgPostRaiseCoverCode(raw) {
    const norm = unsupportedCodeBase(normalizePolicyCode(raw ?? ''));
    return /^covered_(?:after_raise|by_overlay)(?:$|[^a-z0-9])/.test(norm);
}
function hasSecureMarker(norm) {
    const s = norm.replace(/[\s-]+/g, '_');
    return (s.includes('secure_field') ||
        s.includes('secure_text_field') ||
        s.includes('secure_event_input') ||
        s.includes('axsecuretextfield') ||
        s.includes('ax_secure_text_field') ||
        s.includes('password'));
}
function hasMenuBarTitleMarker(norm) {
    return norm.replace(/[\s-]+/g, '_').includes('menu_bar_title');
}
function hasSecureOrMenuBarMarker(norm) {
    return hasSecureMarker(norm) || hasMenuBarTitleMarker(norm);
}
function hasUnderscoreBoundedToken(seg, tok) {
    return (seg === tok ||
        seg.startsWith(`${tok}_`) ||
        seg.endsWith(`_${tok}`) ||
        seg.includes(`_${tok}_`));
}
/**
 * True if `raw` (full value, any `:` segment, any non-`[a-z0-9_]` token, any
 * `covered_by_`/`covered_` policy tail, any underscore-joined compound policy
 * token, or any camelCase/snake_case secure/password/menu-bar marker) carries a
 * never-unlock policy or caller-syntax stop.
 */
function hasNonFgPolicyToken(raw, opts) {
    if (!raw) {
        return false;
    }
    const norm = normalizePolicyCode(raw);
    if (!norm) {
        return false;
    }
    if (hasSecureOrMenuBarMarker(norm)) {
        return true;
    }
    const allowFront = opts?.allowAppFrontmost === true;
    const isBlockedAtom = (tok) => {
        if (!tok || (allowFront && tok === 'app_frontmost')) {
            return false;
        }
        if (tok.startsWith('url_') ||
            tok.includes('_url_') ||
            /^covered_by_overlay(?:$|[^a-z0-9])/.test(tok) ||
            exports.NON_FG_POLICY_TOKENS.has(tok)) {
            return true;
        }
        for (const c of COMPOUND_NON_FG_POLICY_TOKENS) {
            if (allowFront && c === 'app_frontmost') {
                continue;
            }
            if (hasUnderscoreBoundedToken(tok, c)) {
                return true;
            }
        }
        return false;
    };
    const isBlockedSeg = (seg) => {
        if (!seg) {
            return false;
        }
        if (isBlockedAtom(seg)) {
            return true;
        }
        if (seg.startsWith('covered_by_')) {
            const rem = seg.slice('covered_by_'.length);
            if (rem && isBlockedAtom(rem)) {
                return true;
            }
        }
        if (seg.startsWith('covered_')) {
            const rem = seg.slice('covered_'.length);
            if (rem && isBlockedAtom(rem)) {
                return true;
            }
        }
        return false;
    };
    return (isBlockedSeg(norm) ||
        norm.split(':').some((seg) => isBlockedSeg(seg.trim())) ||
        norm.split(/[^a-z0-9_]+/).some(isBlockedSeg));
}
/** True when `raw` denotes a user-idle / screen-locked `WAIT_FOR_USER` policy stop. */
function isWaitForUserPolicyToken(raw) {
    if (!raw) {
        return false;
    }
    const norm = normalizePolicyCode(raw);
    if (!norm) {
        return false;
    }
    return norm.split(/[^a-z0-9_]+/).some((seg) => {
        if (!seg) {
            return false;
        }
        if (WAIT_FOR_USER_POLICY_TOKENS.has(seg)) {
            return true;
        }
        for (const t of WAIT_FOR_USER_POLICY_TOKENS) {
            if (hasUnderscoreBoundedToken(seg, t)) {
                return true;
            }
        }
        return false;
    });
}
/**
 * Maps a raw policy-tainted `unsupported.code` (including values outside the
 * wire `/^[a-z0-9_:A-Z]{1,64}$/` pattern) to a safe canonical policy code so
 * wire sanitization never strips a policy veto down to `''`.
 *
 * Priority across all delimited segments:
 * 1. Secure/password markers (`secure_field`, `secure_text_field`,
 *    `secure_event_input`, `axsecuretextfield`, `password`, including space-,
 *    hyphen-, and camelCase variants) -> `'secure_field'`.
 * 2. Blocking policy / `WAIT_FOR_USER` / `url_*` / `covered_by_overlay` tokens
 *    (so caller-syntax or `app_frontmost` prefixes never shadow a hard policy
 *    stop).
 * 3. `menu_bar_title` and non-`app_frontmost` caller-syntax tokens.
 * 4. Pure `app_frontmost` only when every segment is `'app_frontmost'`; any
 *    extra non-`app_frontmost` token falls back to `'gate_unsupported'` so
 *    malformed compound codes never pass `isPureAppFrontmostAskUser`.
 */
function canonicalNonFgPolicyCode(raw) {
    const norm = normalizePolicyCode(raw);
    if (hasSecureMarker(norm)) {
        return 'secure_field';
    }
    const segs = norm.split(/[^a-z0-9_]+/).filter(Boolean);
    for (const seg of segs) {
        if (/^covered_by_overlay(?:$|[^a-z0-9])/.test(seg)) {
            return 'covered_by_overlay';
        }
        if (seg.startsWith('url_') && /^[a-z0-9_]{1,64}$/.test(seg)) {
            return seg;
        }
        if (BLOCKING_NON_FG_POLICY_TOKENS.has(seg)) {
            return seg;
        }
        for (const pfx of ['covered_by_', 'covered_']) {
            if (seg.startsWith(pfx)) {
                const rem = seg.slice(pfx.length);
                if (rem.startsWith('url_') && /^[a-z0-9_]{1,64}$/.test(rem)) {
                    return rem;
                }
                if (BLOCKING_NON_FG_POLICY_TOKENS.has(rem)) {
                    return rem;
                }
            }
        }
    }
    for (const seg of segs) {
        for (const c of COMPOUND_BLOCKING_POLICY_TOKENS) {
            if (hasUnderscoreBoundedToken(seg, c)) {
                return c;
            }
        }
        if (seg.includes('_url_')) {
            return 'url_blocked';
        }
    }
    if (hasMenuBarTitleMarker(norm)) {
        return 'menu_bar_title';
    }
    for (const seg of segs) {
        if (seg !== 'app_frontmost' && CALLER_SYNTAX_NON_FG_TOKENS.has(seg)) {
            return seg;
        }
        for (const pfx of ['covered_by_', 'covered_']) {
            if (seg.startsWith(pfx)) {
                const rem = seg.slice(pfx.length);
                if (rem !== 'app_frontmost' && CALLER_SYNTAX_NON_FG_TOKENS.has(rem)) {
                    return rem;
                }
            }
        }
    }
    for (const seg of segs) {
        for (const c of COMPOUND_CALLER_NON_FG_TOKENS) {
            if (hasUnderscoreBoundedToken(seg, c)) {
                return c;
            }
        }
    }
    if (segs.length > 0 && segs.every((s) => s === 'app_frontmost')) {
        return 'app_frontmost';
    }
    return 'gate_unsupported';
}
/** True if `(reason, codeBase)` is in the closed BG `NONE -> FOREGROUND_STEP` structural set. */
function isBgImmediateStructuralNonePair(reason, codeBase) {
    if (!reason || !codeBase) {
        return false;
    }
    return BG_IMMEDIATE_STRUCTURAL_NONE_PAIRS[reason]?.has(codeBase) === true;
}
/** A failed driver call. Its message reaches the model as is. */
class ComputerDriverError extends Error {
    constructor(code, message, options) {
        super(message);
        this.code = code;
        this.name = 'ComputerDriverError';
        this.blockedHost = options?.blockedHost;
        this.appId = options?.appId;
        this.reason = options?.reason;
        this.unsupported = options?.unsupported;
        this.foregroundStep = options?.foregroundStep;
        this.pid = options?.pid;
        this.isSelfHub = options?.isSelfHub;
        this.selfHubBounce = options?.selfHubBounce;
        this.fgSessionOpened = options?.fgSessionOpened;
    }
}
exports.ComputerDriverError = ComputerDriverError;
/** Normalizes a wire confirmation tier, failing closed to `'hard'`. */
function normalizeConfirmTier(raw) {
    return raw === 'standard' ? 'standard' : 'hard';
}
/**
 * The surface's Layer 1 gate stopped the call (it was sent with `gate`): the
 * op did NOT run. Not a failure the model sees: the actuator parks the op.
 */
class ComputerGatedError extends ComputerDriverError {
    constructor(gated, options) {
        super('ACTION_FAILED', "ACTION_FAILED: the op needs the user's confirmation", {
            appId: gated.bundleId || undefined,
            ...(options?.fgSessionOpened !== undefined
                ? { fgSessionOpened: options.fgSessionOpened }
                : {}),
        });
        this.gated = gated;
        this.name = 'ComputerGatedError';
    }
}
exports.ComputerGatedError = ComputerGatedError;
