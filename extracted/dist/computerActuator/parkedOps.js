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
exports.ParkedOpStore = exports.NONCE_BYTES = exports.DISPLAY_ID_RE = exports.CONFIRM_MIN_DWELL_MS = exports.PARKED_OP_TTL_MS = void 0;
exports.confirmCategory = confirmCategory;
const crypto_1 = require("crypto");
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
