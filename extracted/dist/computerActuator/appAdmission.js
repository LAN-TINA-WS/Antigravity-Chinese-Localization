"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADMISSION_TEXT = exports.MAX_HELLO_POLICIES = void 0;
exports.helloPoliciesOf = helloPoliciesOf;
exports.policiesKey = policiesKey;
exports.admissionSetsOf = admissionSetsOf;
exports.remapRefusal = remapRefusal;
/**
 * @fileoverview P0-1A on the wire: the user's persistent app policies (the
 * Hub's AppPolicyStore) as the actuator sees them.
 *
 * - The Hello lists them (`persisted_app_policies`, only while P0-1B's
 *   sensitive_action_confirmation is advertised), so the LS can admit an
 *   "Always" app without a consent card and never offer a "Never" app.
 * - Each request is checked against them, whatever the LS sent:
 *   - "Never" apps are refused (APP_BLOCKED_BY_USER): never in a policy's
 *     allowed apps, never focused or bound;
 *   - `always_admitted_bundle_ids` (within locked_bundle_ids) must still be
 *     "Always" here (else APP_NEEDS_PERMISSION) and keep their verified code
 *     identity (else APP_IDENTITY_CHANGED, and the host drops the "Always");
 *   - "Always" is background only: foreground input or focus on an
 *     always-admitted app is refused (APP_NEEDS_PERMISSION).
 */
const protobuf_1 = require("@bufbuild/protobuf"); // from //third_party/javascript/bufbuild_protobuf
const computer_payload_pb_1 = require("../proto/computer_payload_pb"); // from //third_party/jetski/cortex/ext/plugins/computer/computerpb:computer_payload_ts_proto
const crypto_1 = require("crypto");
const appIdCodec_1 = require("../computer/appIdCodec");
exports.MAX_HELLO_POLICIES = 64;
const MAX_NAMES = 4;
const MAX_NAME_BYTES = 64;
function truncBytes(s, max) {
    let out = '';
    for (const ch of s) {
        if (Buffer.byteLength(out + ch, 'utf8') > max) {
            break;
        }
        out += ch;
    }
    return out;
}
/** Pure: the Hello's persisted_app_policies (<= 64; names <= 4 x 64 B). */
function helloPoliciesOf(entries) {
    return [...entries]
        .sort((a, b) => (a.bundleId < b.bundleId ? -1 : 1))
        .slice(0, exports.MAX_HELLO_POLICIES)
        .map((e) => {
        const names = [];
        for (const n of e.names) {
            const t = truncBytes(n.trim(), MAX_NAME_BYTES);
            if (t && !names.includes(t) && names.length < MAX_NAMES) {
                names.push(t);
            }
        }
        return (0, protobuf_1.create)(computer_payload_pb_1.ComputerAppPolicySchema, {
            bundleId: e.bundleId,
            teamId: e.platform ? '' : (e.teamId ?? ''),
            platform: e.platform === true,
            policy: e.policy === 'always'
                ? computer_payload_pb_1.ComputerAppPolicy_Policy.ALWAYS
                : computer_payload_pb_1.ComputerAppPolicy_Policy.NEVER,
            names,
        });
    });
}
/** Pure: a short key of the policies for the advert key (changes re-send). */
function policiesKey(entries) {
    if (entries.length === 0) {
        return '';
    }
    const canon = helloPoliciesOf(entries).map((p) => [
        (0, appIdCodec_1.appIdKey)(p.bundleId),
        p.policy,
        p.teamId,
        p.platform,
        p.names,
    ]);
    return (0, crypto_1.createHash)('sha256')
        .update(JSON.stringify(canon))
        .digest('hex')
        .slice(0, 16);
}
/** Pure: the sets for a request. */
function admissionSetsOf(o) {
    const { entries, lockedBundleIds, alwaysAdmittedBundleIds, foregroundAlwaysBundleIds = [], } = o;
    const blocked = new Set(entries.filter((e) => e.policy === 'never').map((e) => (0, appIdCodec_1.appIdKey)(e.bundleId)));
    const always = new Set(entries
        .filter((e) => e.policy === 'always')
        .map((e) => (0, appIdCodec_1.appIdKey)(e.bundleId)));
    const locked = new Set(lockedBundleIds.map(appIdCodec_1.appIdKey));
    const admitted = new Set(alwaysAdmittedBundleIds.map(appIdCodec_1.appIdKey).filter((b) => locked.has(b)));
    const foregroundAdmitted = new Set(foregroundAlwaysBundleIds.map(appIdCodec_1.normalizeAppId).filter((b) => b.length > 0));
    return {
        blocked,
        admitted,
        notAlways: [...admitted].filter((b) => !always.has(b)),
        foregroundAdmitted,
        foregroundNotAlways: [...foregroundAdmitted].filter((b) => !always.has(b)),
    };
}
exports.ADMISSION_TEXT = {
    blocked: (app) => `APP_BLOCKED_BY_USER: the user set ${app} to Never allow on this Mac; the agent may not use it. Use another approach or ask the user to do this step.`,
    identityChanged: (app) => `APP_IDENTITY_CHANGED: ${app} is not the app the user set to Always allow (its code signature changed), so its Always allow was removed. Ask the user for consent before using it again.`,
    notAlways: (app) => `APP_NEEDS_PERMISSION: ${app} is no longer set to Always allow on this Mac; ask the user for consent before using it.`,
    unverified: (app) => `APP_NEEDS_PERMISSION: the AGY Hub could not verify ${app}'s code signature, so its Always allow doesn't apply now; ask the user for consent before using it.`,
    backgroundOnly: (app) => `APP_NEEDS_PERMISSION: ${app} is allowed only in the background (Always allow); foreground input to it needs the user's consent in this conversation.`,
    foregroundAlwaysRequiresForeground: () => 'FOREGROUND_NOT_DECLARED: foreground_always_bundle_ids requires foreground=true on the request; nothing was performed.',
};
/**
 * Pure: the code and text a surface refusal maps to under the policies: an
 * app refused as not allowed/locked is "blocked by the user" when it is a
 * "Never" app, and "needs permission" when it is always-admitted (only
 * background calls reach it). Undefined: keep the surface's error.
 */
function remapRefusal(code, appId, sets) {
    if (!appId || (code !== 'APP_NOT_ALLOWED' && code !== 'APP_NOT_LOCKED')) {
        return undefined;
    }
    const b = (0, appIdCodec_1.appIdKey)(appId);
    if (sets.blocked.has(b)) {
        return { code: 'APP_BLOCKED_BY_USER', text: exports.ADMISSION_TEXT.blocked(appId) };
    }
    if (sets.admitted.has(b)) {
        return {
            code: 'APP_NEEDS_PERMISSION',
            text: exports.ADMISSION_TEXT.backgroundOnly(appId),
        };
    }
    return undefined;
}
