"use strict";
/**
 * @fileoverview The ops the actuator parked behind a NEEDS_CONFIRMATION
 * (P0-1B). One parked op per actor at most. Each has a secret 32-byte nonce
 * (only the LS gets it, in ComputerResult.confirmation) and a non-secret
 * display id (the Hub UI's card fetches the receipt and crop with it over the
 * preload bridge, and records the user's choice).
 *
 * An op runs only when BOTH hold: the LS sends parked_op EXECUTE with its
 * nonce, and the Hub UI recorded an approve for its display id. Everything
 * is in memory; a parked op is dropped on expiry (10 min), when its nonce is
 * consumed, and on the discard triggers the handler calls (lease end, stream
 * loss, helper restart, Stop / Stop all, takeover or pause, real user input,
 * another request of the actor).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApprovalCarryOverStore = exports.CARRY_OVER_TTL_MS = exports.ParkedOpStore = exports.NONCE_BYTES = exports.DISPLAY_ID_RE = exports.CONFIRM_MIN_DWELL_MS = exports.PARKED_OP_TTL_MS = void 0;
exports.confirmCategory = confirmCategory;
const crypto_1 = require("crypto");
const driver_1 = require("./driver");
/** How long a parked op waits for the LS's parked_op (contract v3). */
exports.PARKED_OP_TTL_MS = 10 * 60000;
/** The card may not record a choice sooner than this after it fetched it. */
exports.CONFIRM_MIN_DWELL_MS = 500;
/** Non-secret display id: 16 random bytes, base64url. */
exports.DISPLAY_ID_RE = /^[A-Za-z0-9_-]{22}$/;
exports.NONCE_BYTES = 32;
const CATEGORIES = new Set([
    'delete',
    'send',
    'purchase',
    'share',
    'auth',
    'foreground',
    'other',
]);
/** Pure: a category from the wire, anything unknown being 'other'. */
function confirmCategory(v) {
    return typeof v === 'string' && CATEGORIES.has(v)
        ? v
        : 'other';
}
function base64url(b) {
    return Buffer.from(b)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}
/** The parked ops of one actuator. */
class ParkedOpStore {
    constructor(deps = {}) {
        this.deps = deps;
        this.byActor = new Map();
        this.timers = new Map();
        /** Ops the user chose take over or deny for: kept for DECLINED. */
        this.declined = new Map();
    }
    now() {
        return (this.deps.now ?? Date.now)();
    }
    /** Parks an op for its actor, replacing (discarding) any earlier one. */
    park(init) {
        this.discard(init.actorId, 'replaced by a new parked op');
        const rnd = this.deps.randomBytes ?? ((n) => (0, crypto_1.randomBytes)(n));
        const nonce = rnd(exports.NONCE_BYTES);
        let displayId = base64url(rnd(16));
        while (!exports.DISPLAY_ID_RE.test(displayId)) {
            displayId = base64url(rnd(16));
        }
        const op = {
            ...init,
            nonce,
            displayId,
            expiresAtMs: this.now() + (this.deps.ttlMs ?? exports.PARKED_OP_TTL_MS),
            canApprove: !!init.crop && !init.receipt.secureField,
            shown: new Map(),
        };
        this.byActor.set(init.actorId, op);
        const st = this.deps.setTimeout ?? setTimeout;
        this.timers.set(init.actorId, st(() => this.discard(init.actorId, 'expired'), this.deps.ttlMs ?? exports.PARKED_OP_TTL_MS));
        this.deps.onChange?.(init.actorId, true);
        return op;
    }
    /** The actor's parked op, if any. */
    of(actorId) {
        return this.byActor.get(actorId);
    }
    /** Every actor with a parked op. */
    actors() {
        return [...this.byActor.keys()];
    }
    /** The user chose take over or deny for `actorId`'s op (not yet taken). */
    hasDeclined(actorId) {
        return this.declined.has(actorId);
    }
    /** The parked op with this display id, if it is still alive. */
    byDisplayId(displayId) {
        if (!exports.DISPLAY_ID_RE.test(displayId)) {
            return undefined;
        }
        for (const op of this.byActor.values()) {
            if (op.displayId === displayId && op.expiresAtMs > this.now()) {
                return op;
            }
        }
        return undefined;
    }
    /** The card fetched it (the dwell before a choice starts now). */
    noteShown(displayId, viewer) {
        const op = this.byDisplayId(displayId);
        if (op && !op.shown.has(viewer)) {
            op.shown.set(viewer, this.now());
        }
        return op;
    }
    /**
     * Records the Hub UI's choice. Deny and take over may replace a pending
     * approve (the safe direction); approve never replaces either. Take over
     * and deny are acted on at once: the op is dropped (take over also pauses
     * the agent, through onTakeOver), and DECLINED later reads what was chosen.
     */
    record(displayId, choice, viewer) {
        const op = this.byDisplayId(displayId);
        if (!op) {
            return { ok: false, reason: 'unavailable' };
        }
        const shownAt = op.shown.get(viewer);
        if (shownAt === undefined) {
            return { ok: false, reason: 'not_shown' };
        }
        if (choice === 'approve' && this.now() - shownAt < exports.CONFIRM_MIN_DWELL_MS) {
            return { ok: false, reason: 'too_soon' };
        }
        if (choice === 'approve') {
            if (!op.canApprove) {
                return { ok: false, reason: 'cannot_approve' };
            }
            if (op.decision && op.decision !== 'approve') {
                return { ok: false, reason: 'already_decided' };
            }
            op.decision = 'approve';
            return { ok: true };
        }
        op.decision = choice;
        this.declined.set(op.actorId, {
            actorId: op.actorId,
            nonce: op.nonce,
            choice,
        });
        this.drop(op.actorId, `the user chose ${choice}`);
        if (choice === 'take_over') {
            try {
                this.deps.onTakeOver?.(op);
            }
            catch (err) {
                this.deps.log?.(`[ParkedOps] take over failed: ${String(err)}`);
            }
        }
        return { ok: true };
    }
    /**
     * Consumes `nonce` for `actorId` on stream `streamGen` (atomically: the op
     * is gone afterwards whatever happens next). An unknown, discarded, other
     * actor's or other stream's nonce is refused.
     */
    consume(nonce, actorId, streamGen) {
        const op = this.byActor.get(actorId);
        if (!op ||
            op.streamGen !== streamGen ||
            op.expiresAtMs <= this.now() ||
            !sameNonce(op.nonce, nonce)) {
            return { refused: 'PARKED_OP_UNAVAILABLE' };
        }
        this.drop(actorId, 'consumed');
        return { op };
    }
    /**
     * DECLINED: resolves `nonce` for `actorId` on `streamGen`. Returns the
     * recorded Hub UI choice (`take_over` or `deny`), `{choice: undefined}` if
     * a matching live parked op had no card choice yet (dropping it), or
     * `{refused: 'PARKED_OP_UNAVAILABLE'}` on unknown, expired, cross-stream,
     * or mismatched nonces without touching any unrelated active parked op.
     */
    takeDeclined(nonce, actorId, streamGen) {
        const d = this.declined.get(actorId);
        if (d && sameNonce(d.nonce, nonce)) {
            this.declined.delete(actorId);
            return { choice: d.choice };
        }
        const c = this.consume(nonce, actorId, streamGen);
        if ('refused' in c) {
            return c;
        }
        return { choice: c.op.decision === 'take_over' ? 'take_over' : undefined };
    }
    /**
     * Drops the actor's parked op (idempotent). `keepDecision` keeps a choice
     * the Hub UI already recorded for DECLINED to read: the card's "Take over
     * myself" pauses the agent, and that pause drops the op again.
     */
    discard(actorId, reason, o = {}) {
        if (!o.keepDecision) {
            this.declined.delete(actorId);
        }
        return this.drop(actorId, reason);
    }
    /** Drops every parked op. */
    discardAll(reason) {
        this.declined.clear();
        for (const id of [...this.byActor.keys()]) {
            this.drop(id, reason);
        }
    }
    drop(actorId, reason) {
        const op = this.byActor.get(actorId);
        const t = this.timers.get(actorId);
        if (t !== undefined) {
            (this.deps.clearTimeout ?? clearTimeout)(t);
            this.timers.delete(actorId);
        }
        if (!op) {
            return false;
        }
        this.byActor.delete(actorId);
        // The crop never outlives its op.
        op.crop?.png.fill(0);
        this.deps.log?.(`[ParkedOps] dropped ${actorId}'s parked op: ${reason}`);
        this.deps.onChange?.(actorId, false);
        return true;
    }
}
exports.ParkedOpStore = ParkedOpStore;
/** Constant-time nonce comparison. */
function sameNonce(a, b) {
    return (a.length === exports.NONCE_BYTES &&
        b.length === exports.NONCE_BYTES &&
        (0, crypto_1.timingSafeEqual)(Buffer.from(a), Buffer.from(b)));
}
/** Monotonic lifetime of a single-use 1-hop approval carry-over lease (ms). */
exports.CARRY_OVER_TTL_MS = 45000;
/** Maximum length accepted for a canonical `http(s)://host[:port]` origin key. */
const MAX_CARRY_WEB_ORIGIN_CHARS = 2048;
const CARRY_OVER_CATEGORIES = new Set([
    'delete',
    'send',
    'share',
]);
const DIALOG_CONFIRM_RULES = new Set([
    'sheet.default',
    'sheet.affirmative',
    'bgkey.return.default_button',
]);
const CARRY_OVER_DENY_RULES = new Set([
    '',
    'secure_field',
    'sheet.system',
    'sheet.browser_upload',
    'fg.step',
    'unlabeled.button',
]);
function effectiveWindowId(windowId, ownerWindowId) {
    const resolved = ownerWindowId !== undefined && ownerWindowId > 0 ? ownerWindowId : windowId;
    return Number.isInteger(resolved) && resolved > 0 ? resolved : 0;
}
function normalizeProcessId(pid) {
    return pid !== undefined && Number.isInteger(pid) && pid > 0 ? pid : 0;
}
const STRICT_HTTP_ORIGIN_RE = /^(https?):\/\/(\[[0-9a-f:]+\]|[^[\]:/?#@\\%\s]+)(?::([0-9]+))?$/;
function hasControlChar(s) {
    for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) {
            return true;
        }
    }
    return false;
}
/**
 * Validates and canonicalizes an `http(s)://host[:port]` carry-over origin key
 * (defense-in-depth parity with `canonicalHttpOrigin` in `BrowserPolicy.swift`),
 * rejecting userinfo `@`, `\`, `%`, control/whitespace chars, empty hosts,
 * paths/queries/fragments, trailing `:`, and ports outside `1..65535`.
 */
function canonicalCarryWebOrigin(raw) {
    if (hasControlChar(raw)) {
        return undefined;
    }
    const s = raw.trim().toLowerCase();
    if (s.length === 0 ||
        s.length > MAX_CARRY_WEB_ORIGIN_CHARS ||
        s.includes(' ')) {
        return undefined;
    }
    const m = STRICT_HTTP_ORIGIN_RE.exec(s);
    if (!m) {
        return undefined;
    }
    const [, scheme, rawHost, rawPort] = m;
    if (!rawHost || rawHost === '[]') {
        return undefined;
    }
    let explicitPort;
    if (rawPort !== undefined) {
        explicitPort = Number(rawPort);
        if (!Number.isInteger(explicitPort) ||
            explicitPort < 1 ||
            explicitPort > 65535 ||
            rawPort !== String(explicitPort)) {
            return undefined;
        }
    }
    let parsed;
    try {
        parsed = new URL(s);
    }
    catch {
        return undefined;
    }
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== `${scheme}:` ||
        parsed.username !== '' ||
        parsed.password !== '' ||
        parsed.pathname !== '/' ||
        parsed.search !== '' ||
        parsed.hash !== '' ||
        host.length === 0 ||
        host.includes('%')) {
        return undefined;
    }
    const defaultPort = scheme === 'http' ? 80 : 443;
    return explicitPort !== undefined && explicitPort !== defaultPort
        ? `${scheme}://${host}:${explicitPort}`
        : `${scheme}://${host}`;
}
function normalizeOriginKey(candidate) {
    const rawOrigin = candidate.webOrigin ?? '';
    if (rawOrigin.length > 0 && rawOrigin.trim().length > 0) {
        return canonicalCarryWebOrigin(rawOrigin);
    }
    if (rawOrigin.length > 0 && hasControlChar(rawOrigin)) {
        return undefined;
    }
    return candidate.host.trim().length === 0 ? '' : undefined;
}
function isEligibleForCarryOver(candidate, category, pid, windowId, originKey) {
    return (pid > 0 &&
        windowId > 0 &&
        originKey !== undefined &&
        candidate.canApprove !== false &&
        !candidate.foreground &&
        !candidate.explicitLayer2 &&
        !candidate.secureField &&
        !candidate.alwaysConfirmBundle &&
        !candidate.hostUnreadable &&
        CARRY_OVER_CATEGORIES.has(category) &&
        !CARRY_OVER_DENY_RULES.has(candidate.ruleId) &&
        !candidate.ruleId.startsWith('layer2.'));
}
/**
 * Single-use 1-hop carry-over covering only an initial action's follow-up
 * modal confirmation dialog in the same actor, bundle, process, window, origin,
 * and category (with `step2.tier <= step1.tier`).
 */
class ApprovalCarryOverStore {
    constructor(deps = {}) {
        this.deps = deps;
        this.leases = new Map();
        this.monotonicNow = deps.now ?? (() => performance.now());
    }
    record(actorId, streamGen, receipt, context = {}) {
        const bundleId = receipt.bundleId.trim().toLowerCase();
        const pid = normalizeProcessId(receipt.pid);
        const windowId = effectiveWindowId(receipt.windowId, receipt.ownerWindowId);
        const category = confirmCategory(receipt.category);
        const merged = { ...receipt, ...context };
        const originKey = normalizeOriginKey(merged);
        if (!actorId ||
            !bundleId ||
            (receipt.source !== undefined && receipt.source !== 'layer1') ||
            DIALOG_CONFIRM_RULES.has(receipt.ruleId) ||
            !isEligibleForCarryOver(merged, category, pid, windowId, originKey) ||
            originKey === undefined) {
            this.leases.delete(actorId);
            return false;
        }
        this.leases.set(actorId, {
            actorId,
            streamGen,
            bundleId,
            pid,
            windowId,
            host: originKey,
            category,
            tier: (0, driver_1.normalizeConfirmTier)(receipt.tier),
            hardOnly: Boolean(context.hardOnly),
            wasLocked: Boolean(context.locked),
            ruleId: receipt.ruleId,
            expiresAtMs: this.monotonicNow() + (this.deps.ttlMs ?? exports.CARRY_OVER_TTL_MS),
        });
        return true;
    }
    consumeIfCovered(actorId, streamGen, candidate, source) {
        const lease = this.leases.get(actorId);
        if (!lease ||
            lease.streamGen !== streamGen ||
            lease.expiresAtMs <= this.monotonicNow() ||
            (lease.hardOnly && !candidate.hardOnly) ||
            (lease.wasLocked && candidate.locked === false)) {
            if (lease) {
                this.leases.delete(actorId);
            }
            return false;
        }
        const category = confirmCategory(candidate.category);
        const tier = (0, driver_1.normalizeConfirmTier)(candidate.tier);
        const windowId = effectiveWindowId(candidate.windowId, candidate.ownerWindowId);
        const originKey = normalizeOriginKey(candidate);
        const candidatePid = normalizeProcessId(candidate.pid);
        if (source !== 'layer1' ||
            !isEligibleForCarryOver(candidate, category, candidatePid, windowId, originKey) ||
            !DIALOG_CONFIRM_RULES.has(candidate.ruleId) ||
            category !== lease.category ||
            (lease.tier === 'standard' && tier === 'hard') ||
            candidate.bundleId.trim().toLowerCase() !== lease.bundleId ||
            lease.pid <= 0 ||
            candidatePid !== lease.pid ||
            windowId !== lease.windowId ||
            originKey !== lease.host) {
            return false;
        }
        this.leases.delete(actorId);
        this.deps.log?.(`[CarryOver] consumed 1-hop actor=${actorId} bundle=${lease.bundleId} pid=${lease.pid} win=${windowId} cat=${category} tier=${lease.tier}->${tier} rule=${lease.ruleId}->${candidate.ruleId}`);
        return true;
    }
    of(actorId) {
        const lease = this.leases.get(actorId);
        if (lease && lease.expiresAtMs <= this.monotonicNow()) {
            this.leases.delete(actorId);
            return undefined;
        }
        return lease;
    }
    clear(actorId) {
        this.leases.delete(actorId);
    }
    clearAll() {
        this.leases.clear();
    }
    clearOthers(exceptActorId) {
        for (const actorId of this.leases.keys()) {
            if (actorId !== exceptActorId) {
                this.leases.delete(actorId);
            }
        }
    }
    clearBundle(bundleId, exceptActorId) {
        const normalized = bundleId.trim().toLowerCase();
        if (!normalized) {
            return false;
        }
        let cleared = false;
        for (const [actorId, lease] of this.leases) {
            if (actorId !== exceptActorId && lease.bundleId === normalized) {
                this.leases.delete(actorId);
                cleared = true;
            }
        }
        return cleared;
    }
    clearOnShift(actorId, shift) {
        const lease = this.leases.get(actorId);
        if (!lease) {
            return;
        }
        const bundleId = shift.bundleId?.trim().toLowerCase();
        const switchedBundle = Boolean(bundleId && bundleId.includes('.') && bundleId !== lease.bundleId);
        const switchedWindow = shift.windowId !== undefined &&
            shift.windowId > 0 &&
            shift.windowId !== lease.windowId;
        const lostAppLock = Boolean(lease.wasLocked &&
            shift.locked &&
            !shift.locked.some((lockedId) => lockedId.trim().toLowerCase() === lease.bundleId));
        if (switchedBundle || switchedWindow || lostAppLock) {
            this.leases.delete(actorId);
        }
    }
}
exports.ApprovalCarryOverStore = ApprovalCarryOverStore;
