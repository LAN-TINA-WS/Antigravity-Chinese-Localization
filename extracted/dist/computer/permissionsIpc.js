"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.APPROVE_FOCUS_SETTLE_MS = exports.ATTENTION_MAX_ACTORS = exports.PERMISSIONS_CHANNELS = void 0;
exports.parkedConfirmationResponse = parkedConfirmationResponse;
exports.parseAttentionSnapshot = parseAttentionSnapshot;
exports.unregisterComputerPermissionsIpc = unregisterComputerPermissionsIpc;
exports.registerComputerPermissionsIpc = registerComputerPermissionsIpc;
/**
 * @fileoverview IPC for the Hub UI's macOS permission onboarding card
 * (preload `window.agyComputerPreview.getPermissions`, `openPermissionSettings`,
 * `closePermissionGuide` and `relaunchApp`), and the cards' attention
 * snapshot for the menu bar status item (`syncAgentAttention`, P0-2).
 * Registered by main.ts while computer use is on; onboarding and P0-1A
 * app-policy channels are opt-in via {@link PermissionsIpcDeps}.
 *
 * Only the top frame of a Hub UI window may call it (not popups, webview
 * guests or subframes). Reading the grants is passive (Electron's TCC queries;
 * the desktop helper is never started for it, and nothing prompts). The card
 * shows the grants the actuator's Hello carries, the ones the LS gates on
 * (actuatorGrants.ts): the running helper's own read once it has started,
 * else the Hub's read minus any grant the helper reported missing. Settings
 * panes are named, not passed as URLs, and a relaunch quits gracefully (the
 * language server and the helper are shut down) before the Hub starts again.
 *
 * Open never asks macOS for a permission (no prompting TCC call, so no
 * "would like to control this computer" alert): it opens the named pane and
 * reports whether that pane is already granted, read passively. Unless the
 * pane is granted, it then shows the permission guide (permissionGuide.ts)
 * beside System Settings, always starting with the drag tile; a grant read
 * that sees the pane flip on closes it.
 */
const electron_1 = require("electron");
const utils_1 = require("../utils");
const index_1 = require("./index");
const appIconFormat_1 = require("./appIconFormat");
const appIdCodec_1 = require("./appIdCodec");
const appTiers_1 = require("./appTiers");
const appConsent_1 = require("./appConsent");
const parkedOps_1 = require("../computerActuator/parkedOps");
const permissions_1 = require("./permissions");
const previewViewers_1 = require("./previewViewers");
exports.PERMISSIONS_CHANNELS = Object.freeze({
    get: 'computer-permissions:get',
    openSettings: 'computer-permissions:open-settings',
    relaunch: 'computer-permissions:relaunch',
    closeGuide: 'computer-permissions:close-guide',
    getParkedConfirmation: 'computer-permissions:get-parked-confirmation',
    confirmParkedOp: 'computer-permissions:confirm-parked-op',
    getAppPolicies: 'computer-permissions:get-app-policies',
    setAppPolicy: 'computer-permissions:set-app-policy',
    revokeAllAlways: 'computer-permissions:revoke-all-always',
    getAppConsent: 'computer-permissions:get-app-consent',
    setAppPolicyFromCard: 'computer-permissions:set-app-policy-from-card',
    syncAttention: 'computer-permissions:sync-attention',
});
const CONFIRM_CHOICES = new Set(['approve', 'take_over', 'deny']);
/** Pure: a parked op as the card gets it (never the nonce). */
function parkedConfirmationResponse(v) {
    const r = v.receipt;
    const orNull = (s) => (s ? s : null);
    return {
        category: r.category,
        source: r.source,
        ruleId: r.ruleId,
        appName: r.appName,
        bundleId: r.bundleId,
        windowTitle: r.windowTitle,
        element: { role: r.role, subrole: r.subrole, label: r.label },
        method: r.method,
        textToSend: orNull(r.textToSend),
        recipient: orNull(r.recipient),
        host: orNull(r.host),
        secureField: r.secureField,
        agentSays: null,
        expiresAtMs: v.expiresAtMs,
        canApprove: v.canApprove,
    };
}
/** At most this many actors per attention snapshot. */
exports.ATTENTION_MAX_ACTORS = 64;
const ACTOR_ID_RE = /^[A-Za-z0-9._:-]{1,128}$/;
/**
 * Pure: a renderer's attention snapshot as main takes it: a plain object of
 * actor id (a subagent cascade id) to kind. Entries with a malformed id or
 * any other kind (e.g. 'none') are dropped; anything that isn't a plain
 * object, or has more than {@link ATTENTION_MAX_ACTORS} keys, is refused.
 */
function parseAttentionSnapshot(state) {
    if (typeof state !== 'object' ||
        state === null ||
        Array.isArray(state) ||
        Object.getPrototypeOf(state) !== Object.prototype) {
        throw new Error('syncAgentAttention: expected an object');
    }
    const keys = Object.keys(state);
    if (keys.length > exports.ATTENTION_MAX_ACTORS) {
        throw new Error('syncAgentAttention: too many agents');
    }
    const out = new Map();
    for (const id of keys) {
        const kind = state[id];
        if (ACTOR_ID_RE.test(id) &&
            (kind === 'needs_permission' || kind === 'needs_confirmation')) {
            out.set(id, kind);
        }
    }
    return out;
}
function makeHubUiCheck(isHubUi) {
    return (e) => {
        const wc = e.sender;
        if (wc.isDestroyed() ||
            wc.getType() !== 'window' ||
            e.senderFrame !== wc.mainFrame ||
            !isHubUi(wc)) {
            throw new Error('computer permissions: not allowed from this frame');
        }
    };
}
function defaultIsFocused(wc) {
    return !!(0, utils_1.resolveHubWindowFromWebContents)(wc)?.isFocused();
}
/** Max wait for macOS click-to-focus activation when approving from a tiled FG window. */
exports.APPROVE_FOCUS_SETTLE_MS = 100;
async function waitForApproveFocus(wc, isFocused) {
    if (isFocused(wc)) {
        return true;
    }
    const win = (0, utils_1.resolveHubWindowFromWebContents)(wc);
    if (win) {
        if ((typeof win.isDestroyed === 'function' && win.isDestroyed()) ||
            (typeof win.isMinimized === 'function' && win.isMinimized()) ||
            (typeof win.isVisible === 'function' && !win.isVisible())) {
            return false;
        }
    }
    return new Promise((resolve) => {
        let settled = false;
        const finish = (ok) => {
            if (settled) {
                return;
            }
            settled = true;
            clearTimeout(timer);
            if (win && typeof win.removeListener === 'function') {
                win.removeListener('focus', onFocus);
            }
            resolve(ok);
        };
        const onFocus = () => {
            if (!wc.isDestroyed() && isFocused(wc)) {
                finish(true);
            }
        };
        if (win && typeof win.once === 'function') {
            win.once('focus', onFocus);
        }
        const timer = setTimeout(() => {
            finish(!wc.isDestroyed() && isFocused(wc));
        }, exports.APPROVE_FOCUS_SETTLE_MS);
    });
}
let confirmationIpcGen = 0;
function registerConfirmationHandlers(check, isFocused, deps) {
    const gen = ++confirmationIpcGen;
    // P0-1B: the confirmation card. Only the Hub UI's own top frame reads a
    // parked op (text-only receipt; never its nonce) and records the user's
    // choice; the op runs only once the LS also sends EXECUTE with its nonce.
    const getParked = deps.getParked ?? index_1.getParkedConfirmation;
    const confirmParked = deps.confirmParked ?? index_1.confirmParkedOp;
    handleChannel(exports.PERMISSIONS_CHANNELS.getParkedConfirmation, (e, displayId) => {
        check(e);
        if (typeof displayId !== 'string' || !parkedOps_1.DISPLAY_ID_RE.test(displayId)) {
            return null;
        }
        const v = getParked(displayId, e.sender.id);
        return v ? parkedConfirmationResponse(v) : null;
    });
    handleChannel(exports.PERMISSIONS_CHANNELS.confirmParkedOp, async (e, displayId, choice) => {
        check(e);
        if (typeof displayId !== 'string' ||
            !parkedOps_1.DISPLAY_ID_RE.test(displayId) ||
            typeof choice !== 'string' ||
            !CONFIRM_CHOICES.has(choice)) {
            return { ok: false, reason: 'unavailable' };
        }
        // Fail-closed `deny` and `take_over` immediately drop the parked op with
        // zero desktop actuation and never bounce on focus; `approve` requires a
        // focused (or visible tiled click-through settled) Hub window.
        if (choice === 'approve') {
            const focused = await waitForApproveFocus(e.sender, isFocused);
            if (gen !== confirmationIpcGen) {
                return { ok: false, reason: 'unavailable' };
            }
            check(e);
            if (!focused) {
                return { ok: false, reason: 'not_focused' };
            }
        }
        return confirmParked(displayId, choice, e.sender.id);
    });
}
/**
 * A local Hub window (never an SSH remote window) showing the Hub UI (not a
 * page it navigated to). Independent of the preview, so onboarding works with
 * AGY_DESKTOP_PREVIEW=0.
 */
function defaultIsHubUi(wc) {
    return ((0, utils_1.getLocalHubWindows)().some((w) => (0, utils_1.getHubWebContents)(w) === wc) &&
        (0, previewViewers_1.isHubUiUrl)(wc.getURL()));
}
/** How long a grant flip waits for the Hello refresh before answering. */
const REFRESH_HELLO_TIMEOUT_MS = 2000;
function defaultRelaunch() {
    electron_1.app.relaunch();
    // A graceful quit ('before-quit' stops the LS and the helper), then the
    // relaunch.
    electron_1.app.quit();
}
let cleanupPermissionsIpc;
const registeredChannels = new Set();
function handleChannel(channel, listener) {
    electron_1.ipcMain.handle(channel, listener);
    registeredChannels.add(channel);
}
function registerSyncAttentionHandler(check, syncAttention) {
    // Attention snapshots, one per renderer. A renderer that reloads,
    // navigates, crashes or goes away waits on nothing (its next snapshot, if
    // any, restores what is still up).
    const watched = new Map();
    handleChannel(exports.PERMISSIONS_CHANNELS.syncAttention, (e, state) => {
        check(e);
        const snapshot = parseAttentionSnapshot(state);
        const wc = e.sender;
        const source = `wc:${wc.id}`;
        if (!watched.has(wc)) {
            const drop = () => syncAttention(source, null);
            const onDestroyed = () => {
                watched.delete(wc);
                drop();
            };
            // did-navigate: main-frame, cross-document only (a reload too), not
            // the Hub UI's in-page route changes.
            wc.on('did-navigate', drop);
            wc.on('render-process-gone', drop);
            wc.once('destroyed', onDestroyed);
            watched.set(wc, () => {
                if (!wc.isDestroyed()) {
                    wc.removeListener?.('did-navigate', drop);
                    wc.removeListener?.('render-process-gone', drop);
                    wc.removeListener?.('destroyed', onDestroyed);
                }
                drop();
            });
        }
        syncAttention(source, snapshot);
    });
    return () => {
        for (const detach of watched.values()) {
            detach();
        }
        watched.clear();
    };
}
/** Removes active computer-permissions IPC handlers and tears down active state. */
function unregisterComputerPermissionsIpc() {
    confirmationIpcGen++;
    const cleanup = cleanupPermissionsIpc;
    cleanupPermissionsIpc = undefined;
    try {
        cleanup?.();
    }
    finally {
        for (const channel of registeredChannels) {
            electron_1.ipcMain.removeHandler?.(channel);
        }
        registeredChannels.clear();
    }
}
/**
 * Registers confirmation and attention-sync IPC handlers, plus optional
 * onboarding (sampling grants now) and P0-1A app-policy handlers.
 */
function registerComputerPermissionsIpc(deps = {}) {
    unregisterComputerPermissionsIpc();
    const isHubUi = deps.isHubUi ?? defaultIsHubUi;
    const check = makeHubUiCheck(isHubUi);
    let policyWriteEpoch = 0;
    let cleanupOnboarding;
    if (deps.onboarding) {
        const { readGrants } = deps.onboarding;
        const tracker = new permissions_1.PermissionTracker(readGrants);
        const openExternal = deps.openExternal ?? ((url) => electron_1.shell.openExternal(url));
        const relaunch = deps.relaunch ?? defaultRelaunch;
        const refreshHello = deps.refreshHello ?? index_1.refreshComputerHello;
        const { guide, dispose: disposeGuide } = deps.onboarding.createGuide();
        const grants = deps.grants ?? index_1.actuatorGrants;
        /** What the card shows now (no TCC read but the Hub's passive one). */
        const cardGrants = () => grants.card((0, permissions_1.readGrantsSafely)(readGrants));
        /**
         * Bumped by every Open and close-guide: an Open whose
         * `await openExternal` was overtaken (a close or a newer Open meanwhile)
         * shows no guide, so no guide outlives a close and only the newest Open's
         * pane gets one.
         */
        let generation = 0;
        let guideShown = false;
        /** What an Open reports: the pane's grant, read passively; never asks. */
        const paneState = (pane) => {
            const granted = cardGrants()[pane];
            return {
                registered: granted ? 'already-granted' : 'skipped',
                promptedThisSession: false,
            };
        };
        let last = tracker.track(cardGrants());
        handleChannel(exports.PERMISSIONS_CHANNELS.get, async (e) => {
            check(e);
            // Every check re-reads the helper's grants (the ones the LS gates on),
            // which can change without the Hub's own read flipping. The card waits
            // for that refresh (bounded) when what it would show changed, so the LS
            // sees the new grants before the card offers to continue (not a stale
            // PERMISSION_MISSING on the next Hello timer), and whenever it would
            // show both granted: the card stops polling once ready, so a grant the
            // helper has seen removed since the last Hello must show on this read,
            // not stick at "Ready".
            const before = cardGrants();
            const refreshed = refreshHello().catch(() => { });
            if (before.accessibility !== last.accessibility ||
                before.screenRecording !== last.screenRecording ||
                (before.accessibility && before.screenRecording)) {
                let timer;
                await Promise.race([
                    refreshed,
                    new Promise((resolve) => {
                        timer = setTimeout(resolve, REFRESH_HELLO_TIMEOUT_MS);
                    }),
                ]);
                clearTimeout(timer);
            }
            // The latest Hello's grants, read after the refresh: a grant the helper
            // has seen removed shows missing even while the Hub's own (cached) read
            // still says granted.
            const now = tracker.track(cardGrants());
            // A pane granted since the last read: its guide is done (Screen
            // Recording's only close path; the guide sees Accessibility itself).
            for (const pane of ['accessibility', 'screenRecording']) {
                if (now[pane] && !last[pane]) {
                    guide.setGranted(pane);
                }
            }
            last = now;
            // The pane's name on this Mac (macOS 27: Device Control and Data Access).
            return {
                ...now,
                accessibilityPaneName: (0, permissions_1.accessibilityPaneName)((0, permissions_1.currentMacOSMajor)()),
            };
        });
        handleChannel(exports.PERMISSIONS_CHANNELS.openSettings, async (e, pane) => {
            check(e);
            // Validated before anything runs: only the two named panes.
            const url = (0, permissions_1.permissionPaneUrl)(pane);
            const p = pane;
            const mine = ++generation;
            let result = paneState(p);
            await openExternal(url);
            if (mine !== generation) {
                // Overtaken while System Settings opened: the close or the newer
                // Open decides about the guide; this one leaves it alone.
                return { ...result, guide: 'unavailable', appName: guide.appName() };
            }
            // Granted while System Settings opened: report the fresh read
            // (already-granted, as if it had been granted before) and show no guide.
            if (result.registered !== 'already-granted') {
                result = paneState(p);
            }
            if (result.registered === 'already-granted') {
                // Nothing to add or turn on: no guide over System Settings (nor the
                // other pane's, beside this one).
                guideShown = false;
                guide.close();
                return { ...result, guide: 'unavailable', appName: guide.appName() };
            }
            // Nothing asked macOS to list the app, so the guide starts with the
            // drag tile (its text also covers an app that is already listed).
            guideShown = true;
            return { ...result, ...guide.show(p, 'add') };
        });
        handleChannel(exports.PERMISSIONS_CHANNELS.closeGuide, (e) => {
            check(e);
            generation++;
            guideShown = false;
            guide.close();
        });
        let relaunching = false;
        handleChannel(exports.PERMISSIONS_CHANNELS.relaunch, (e) => {
            check(e);
            if (!relaunching) {
                relaunching = true;
                relaunch();
            }
        });
        cleanupOnboarding = () => {
            generation++;
            try {
                if (guideShown) {
                    guideShown = false;
                    guide.close();
                }
            }
            finally {
                disposeGuide?.();
            }
        };
    }
    const syncAttention = deps.syncAttention ?? index_1.syncComputerAgentAttention;
    const detachSyncAttention = registerSyncAttentionHandler(check, syncAttention);
    cleanupPermissionsIpc = () => {
        detachSyncAttention();
        policyWriteEpoch++;
        cleanupOnboarding?.();
    };
    const isFocused = deps.isFocused ?? defaultIsFocused;
    registerConfirmationHandlers(check, isFocused, deps);
    if (deps.includeAppPolicies) {
        // P0-1A: persistent app permissions. Reads are passive (and never touch
        // the Keychain unless a policy file exists); writes come only from the
        // Hub UI's focused top frame with a user gesture (the preload checks the
        // activation), never from an agent or a page.
        const policies = deps.appPolicies ?? index_1.appPolicies;
        const codeIdentity = deps.codeIdentity ?? index_1.computerCodeIdentity;
        const getAppIcon = deps.getAppIcon ?? index_1.getComputerAppIcon;
        handleChannel(exports.PERMISSIONS_CHANNELS.getAppPolicies, async (e, opts) => {
            check(e);
            const s = policies();
            const list = s.list();
            // Icons only when Settings' section asks (passive cached lookup via
            // getAppIcon; never cold-spawns the helper on a miss, never launches an
            // app, and returns null on any miss, unverified entry, or denied id).
            const withIcons = !!opts &&
                typeof opts === 'object' &&
                opts['icons'] === true;
            const icons = withIcons
                ? await Promise.all(list.map((x) => !(0, appIconFormat_1.isValidAppIconBundleId)(x.bundleId)
                    ? Promise.resolve(null)
                    : getAppIcon(x.bundleId).then((icon) => icon &&
                        (0, appIconFormat_1.isValidAppIconBundleId)(icon.bundleId) &&
                        (0, appIdCodec_1.sameAppId)(icon.bundleId, x.bundleId)
                        ? (0, appIconFormat_1.parseAppIconDataUrl)(icon.iconDataUrl)
                        : null, () => null)))
                : [];
            const apps = list.map((x, i) => ({
                bundleId: x.bundleId,
                name: x.name,
                iconDataUrl: icons[i] ?? null,
                policy: x.policy,
                tier: (0, appTiers_1.appTierOf)(x.bundleId),
                identityVerified: !!(x.identity?.teamId || x.identity?.platform),
                lastUsedAt: x.lastUsedAt ?? null,
            }));
            return { status: s.status(), apps };
        });
        handleChannel(exports.PERMISSIONS_CHANNELS.setAppPolicy, async (e, bundleId, choice, name) => {
            check(e);
            if (!isFocused(e.sender)) {
                return { ok: false, reason: 'not_focused' };
            }
            if (!(0, appIdCodec_1.isAppId)(bundleId) ||
                (choice !== 'always' && choice !== 'never' && choice !== 'ask')) {
                return { ok: false, reason: 'invalid' };
            }
            const meta = {
                name: typeof name === 'string' ? name.slice(0, 256) : bundleId,
            };
            if (choice !== 'always') {
                policyWriteEpoch++;
                return policies().set(bundleId, choice, meta);
            }
            // "Always" binds to the signing identity read now (read-only helper
            // code_identity); an app that can't be verified stays "ask".
            if ((0, appTiers_1.appTierOf)(bundleId) !== 'normal') {
                policyWriteEpoch++;
                return policies().set(bundleId, choice, meta); // the store refuses
            }
            const epochBefore = policyWriteEpoch;
            const genBefore = policies().generation?.();
            const storeEpochBefore = policies().mutationEpoch?.();
            let id;
            try {
                id = await codeIdentity(bundleId, {});
            }
            catch (_e) {
                id = undefined;
            }
            const identity = id && (0, appIdCodec_1.sameAppId)(id.bundleId, bundleId)
                ? (0, appConsent_1.storedIdentityOf)(id)
                : undefined;
            if (!identity || !id) {
                return { ok: false, reason: 'cannot_always' };
            }
            if (policyWriteEpoch !== epochBefore ||
                (genBefore !== undefined &&
                    policies().generation?.() !== genBefore) ||
                (storeEpochBefore !== undefined &&
                    policies().mutationEpoch?.() !== storeEpochBefore)) {
                return { ok: false, reason: 'unavailable' };
            }
            policyWriteEpoch++;
            return policies().set(bundleId, choice, { name: id.appName, identity });
        });
        // P0-1A H2: the consent card. Only the Hub UI's own top frame fetches a
        // token and records the choice; appConsent.ts checks the token, dwell and
        // identity, the preload the user activation.
        const consent = deps.appConsent ?? index_1.appConsent;
        handleChannel(exports.PERMISSIONS_CHANNELS.getAppConsent, (e, appKey) => {
            check(e);
            return consent().view(appKey, e.sender.id);
        });
        handleChannel(exports.PERMISSIONS_CHANNELS.setAppPolicyFromCard, async (e, token, choice) => {
            check(e);
            if (!isFocused(e.sender)) {
                return { ok: false, reason: 'not_focused' };
            }
            const epochBefore = policyWriteEpoch;
            const r = await consent().choose(token, choice, e.sender.id, {
                beforeWrite: () => policyWriteEpoch === epochBefore,
            });
            if (r.ok) {
                policyWriteEpoch++;
            }
            return r;
        });
        handleChannel(exports.PERMISSIONS_CHANNELS.revokeAllAlways, (e) => {
            check(e);
            if (!isFocused(e.sender)) {
                return { ok: false, reason: 'not_focused' };
            }
            policyWriteEpoch++;
            return policies().revokeAllAlways();
        });
    }
}
