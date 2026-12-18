"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IDENTITY_OK_CACHE_MS = void 0;
exports.appPolicyHooks = appPolicyHooks;
const appConsent_1 = require("./appConsent");
const appIdCodec_1 = require("./appIdCodec");
exports.IDENTITY_OK_CACHE_MS = 30000;
function identityKey(id) {
    if (!id) {
        return '';
    }
    return id.platform ? 'platform' : `team:${id.teamId ?? ''}`;
}
function appPolicyHooks(deps) {
    const now = deps.now ?? Date.now;
    /**
     * Revoked stale entries (lowercased bundleId -> {addedAt, identity}) so a
     * revoked entry stays suppressed even if persistence failed AND unrelated
     * store writes (such as noteUsed on another app) occur, while a later user
     * re-allow (new addedAt or new identity) takes effect without Hub restart.
     */
    const revokedEntry = new Map();
    const okUntil = new Map();
    const isRevokedEntry = (e) => {
        const r = revokedEntry.get((0, appIdCodec_1.appIdKey)(e.bundleId));
        if (!r) {
            return false;
        }
        return r.addedAt === e.addedAt && r.identity === identityKey(e.identity);
    };
    const find = (bundleId) => deps
        .store()
        .list()
        .find((e) => (0, appIdCodec_1.sameAppId)(e.bundleId, bundleId));
    return {
        entries: () => {
            const s = deps.store();
            const out = [];
            for (const e of s.list()) {
                const p = s.policyOf(e.bundleId, e.identity);
                if (p === 'never') {
                    out.push({ bundleId: e.bundleId, policy: 'never', names: [e.name] });
                }
                else if (p === 'always' && e.identity && !isRevokedEntry(e)) {
                    out.push({
                        bundleId: e.bundleId,
                        policy: 'always',
                        ...(e.identity.platform
                            ? { platform: true }
                            : { teamId: e.identity.teamId }),
                        names: [e.name],
                    });
                }
            }
            return out;
        },
        verifyIdentity: async (bundleId) => {
            const key = (0, appIdCodec_1.appIdKey)(bundleId);
            const e = find(bundleId);
            if (!e?.identity || isRevokedEntry(e)) {
                return 'unverified';
            }
            if ((okUntil.get(key) ?? 0) > now()) {
                return 'ok';
            }
            let id;
            try {
                id = await deps.codeIdentity(bundleId, {});
            }
            catch (err) {
                deps.log?.(`[AppPolicies] ${bundleId}: code identity unreadable: ${String(err)}`);
                return 'unverified';
            }
            if (!id) {
                return 'absent';
            }
            if (!id.verified) {
                // Outside a readable location we can't tell; a bad, missing or
                // foreign signature is not the app the user allowed.
                return id.reason === 'location' ? 'unverified' : 'changed';
            }
            if (!(0, appConsent_1.sameIdentity)({ bundleId: e.bundleId, identity: e.identity }, id)) {
                return 'changed';
            }
            okUntil.set(key, now() + exports.IDENTITY_OK_CACHE_MS);
            return 'ok';
        },
        onIdentityChanged: (bundleId) => {
            const key = (0, appIdCodec_1.appIdKey)(bundleId);
            okUntil.delete(key);
            const e = find(bundleId);
            if (!e || e.policy !== 'always') {
                revokedEntry.set(key, {
                    addedAt: e?.addedAt,
                    identity: identityKey(e?.identity),
                });
                deps.onRevoked?.();
                return;
            }
            const r = deps.store().set(e.bundleId, 'ask', { name: e.name });
            revokedEntry.set(key, {
                addedAt: e.addedAt,
                identity: identityKey(e.identity),
            });
            if (!r.ok) {
                deps.log?.(`[AppPolicies] ${bundleId}: could not remove Always allow (${r.reason}); dropped until re-allowed or restart`);
                deps.onRevoked?.();
            }
        },
        onUsed: (bundleId) => {
            try {
                deps.store().noteUsed(bundleId);
            }
            catch (_e) {
                // Bookkeeping only.
            }
        },
    };
}
