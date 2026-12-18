"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppConsent = exports.CONSENT_MIN_DWELL_MS = exports.CONSENT_TOKEN_TTL_MS = void 0;
exports.validAppKey = validAppKey;
exports.storedIdentityOf = storedIdentityOf;
exports.sameIdentity = sameIdentity;
/**
 * @fileoverview P0-1A H2: the "Always allow / Never allow" choice from the
 * AUIT consent card in the Hub UI.
 *
 * The card names an app with an untrusted key (a bundle id or display name
 * from the model's request). {@link AppConsent.view} resolves it read-only
 * through the helper's code_identity (never launches the app, reads only
 * bundles in standard locations, no prompt) and answers what the card shows:
 * the app's verified name and icon, its tier, whether "Always" can be offered
 * and a one-time token. {@link AppConsent.choose} records the user's choice
 * for that token only:
 *
 * - the token is bound to the Hub UI frame (webContents id) that fetched it,
 *   lives 2 minutes and is used once;
 * - no choice before a 500 ms dwell after the card fetched it (a click meant
 *   for something else lands on nothing);
 * - "Always" only for a normal-tier app with a verified signing identity, and
 *   only if the identity read again at the click still matches the one shown
 *   (an app swapped in the meantime gets "ask");
 * - the IPC adds: Hub UI top frame only, focused window; the preload adds:
 *   a real user activation in that frame.
 *
 * Nothing here reads or writes the policy store before the user's choice, so
 * showing the card never touches the Keychain.
 */
const crypto_1 = require("crypto");
const appIdCodec_1 = require("./appIdCodec");
const appIconFormat_1 = require("./appIconFormat");
const appTiers_1 = require("./appTiers");
exports.CONSENT_TOKEN_TTL_MS = 120000;
exports.CONSENT_MIN_DWELL_MS = 500;
/** Tokens kept at once (older ones are dropped first). */
const MAX_TOKENS = 32;
const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
/** Pure: an untrusted app key the card may ask about. */
function validAppKey(k) {
    return (typeof k === 'string' &&
        k.trim().length > 0 &&
        k.length <= 255 &&
        // eslint-disable-next-line no-control-regex
        !/[\u0000-\u001f\u007f]/.test(k));
}
/** Pure: the store's identity for a verified code identity. */
function storedIdentityOf(id) {
    if (!id.verified) {
        return undefined;
    }
    if (id.platform) {
        return { platform: true };
    }
    return id.teamId ? { teamId: id.teamId } : undefined;
}
/** Pure: the same app and signer (bundle id case-insensitively). */
function sameIdentity(a, b) {
    const bi = storedIdentityOf(b);
    return (!!a.identity &&
        !!bi &&
        (0, appIdCodec_1.sameAppId)(a.bundleId, b.bundleId) &&
        (a.identity.teamId ?? '') === (bi.teamId ?? '') &&
        (a.identity.platform === true) === (bi.platform === true));
}
class AppConsent {
    constructor(deps) {
        this.deps = deps;
        this.tokens = new Map();
        this.now = deps.now ?? Date.now;
    }
    /** What the card shows for `appKey`, or null (no such app, or off). */
    async view(appKey, viewer) {
        if (!validAppKey(appKey)) {
            return null;
        }
        let id;
        try {
            id = await this.deps.identity(appKey.trim(), { icon: true });
        }
        catch (err) {
            this.deps.log?.(`[AppConsent] code_identity failed: ${String(err)}`);
            return null;
        }
        if (!id) {
            return null;
        }
        const tier = (0, appTiers_1.appTierOf)(id.bundleId);
        const identity = storedIdentityOf(id);
        const canAlways = tier === 'normal' && !!identity;
        this.prune(true);
        const token = (0, crypto_1.randomBytes)(16).toString('base64url');
        this.tokens.set(token, {
            viewer,
            bundleId: id.bundleId,
            name: id.appName.slice(0, 256),
            ...(identity ? { identity } : {}),
            canAlways,
            issuedAt: this.now(),
        });
        return {
            token,
            bundleId: id.bundleId,
            name: id.appName.slice(0, 256),
            iconDataUrl: (0, appIconFormat_1.appIconDataUrlOf)(id.iconPng),
            tier,
            canAlways,
            identityVerified: !!identity,
        };
    }
    /**
     * Records the user's choice for the card's token (see the fileoverview).
     * The caller has checked the frame and focus.
     */
    async choose(token, choice, viewer, opts) {
        if (typeof token !== 'string' ||
            !TOKEN_RE.test(token) ||
            (choice !== 'always' && choice !== 'never')) {
            return { ok: false, reason: 'unavailable' };
        }
        this.prune(false);
        const p = this.tokens.get(token);
        if (!p || p.viewer !== viewer) {
            return { ok: false, reason: 'not_shown' };
        }
        if (this.now() - p.issuedAt < exports.CONSENT_MIN_DWELL_MS) {
            return { ok: false, reason: 'too_soon' };
        }
        // Used once from here, whatever the outcome.
        this.tokens.delete(token);
        if ((0, appTiers_1.appTierOf)(p.bundleId) === 'denied') {
            return { ok: false, reason: 'denied' };
        }
        if (choice === 'always') {
            if (!p.canAlways) {
                return { ok: false, reason: 'cannot_always' };
            }
            const st = this.deps.store();
            const genBefore = st.generation?.();
            const epochBefore = st.mutationEpoch?.();
            let fresh;
            try {
                fresh = await this.deps.identity(p.bundleId, {});
            }
            catch (_e) {
                fresh = undefined;
            }
            if (!fresh || !sameIdentity(p, fresh)) {
                this.deps.log?.(`[AppConsent] ${p.bundleId}: identity changed or unreadable since the card was shown; not stored`);
                return { ok: false, reason: 'cannot_always' };
            }
            const stAfter = this.deps.store();
            if ((genBefore !== undefined && stAfter.generation?.() !== genBefore) ||
                (epochBefore !== undefined &&
                    stAfter.mutationEpoch?.() !== epochBefore) ||
                (opts?.beforeWrite && !opts.beforeWrite())) {
                // Another policy write (e.g. Never, Ask, or Revoke all) occurred while
                // code_identity was in flight; never silently overwrite the newer choice.
                return { ok: false, reason: 'unavailable' };
            }
        }
        else if (opts?.beforeWrite && !opts.beforeWrite()) {
            return { ok: false, reason: 'unavailable' };
        }
        const r = this.deps.store().set(p.bundleId, choice, {
            name: p.name,
            ...(p.identity ? { identity: p.identity } : {}),
        });
        if (r.ok) {
            return r;
        }
        switch (r.reason) {
            case 'denied':
                return { ok: false, reason: 'denied' };
            case 'never_always':
                return { ok: false, reason: 'cannot_always' };
            default:
                return { ok: false, reason: 'unavailable' };
        }
    }
    /** Drops expired tokens, then (before adding one) the oldest at the cap. */
    prune(makeRoom) {
        const t = this.now();
        for (const [k, p] of this.tokens) {
            if (t - p.issuedAt > exports.CONSENT_TOKEN_TTL_MS) {
                this.tokens.delete(k);
            }
        }
        while (makeRoom && this.tokens.size >= MAX_TOKENS) {
            const oldest = this.tokens.keys().next().value;
            if (oldest === undefined) {
                break;
            }
            this.tokens.delete(oldest);
        }
    }
}
exports.AppConsent = AppConsent;
