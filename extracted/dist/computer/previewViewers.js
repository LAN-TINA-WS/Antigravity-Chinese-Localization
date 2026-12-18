"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_ACTIVE_AGENT_IDS = exports.FG_STAGE_PUSH_CHANNELS = void 0;
exports.isHubUiUrl = isHubUiUrl;
exports.previewPolicyFor = previewPolicyFor;
exports.isPreviewViewer = isPreviewViewer;
exports.configurePreviewWebRtc = configurePreviewWebRtc;
exports.previewAgentsActive = previewAgentsActive;
exports.setPreviewAgentsActive = setPreviewAgentsActive;
exports.activeAgentIds = activeAgentIds;
exports.activeAgentScopes = activeAgentScopes;
exports.previewActiveAgents = previewActiveAgents;
exports.previewActiveAgentScopes = previewActiveAgentScopes;
exports.setPreviewActiveAgents = setPreviewActiveAgents;
exports.setPreviewActiveAgentScopes = setPreviewActiveAgentScopes;
exports.notifyPreviewStopAll = notifyPreviewStopAll;
exports.notifyPreviewBrowserDenied = notifyPreviewBrowserDenied;
exports.notifyPreviewFinalScreenshots = notifyPreviewFinalScreenshots;
exports.notifyPreviewFgStageTransition = notifyPreviewFgStageTransition;
exports.registerPreviewViewer = registerPreviewViewer;
/**
 * Which WebContents may use loopback WebRTC (the computer pane's preview,
 * P3-1). `--allow-loopback-in-peer-connection` is process-wide, so it is
 * paired with an allowlist (rt-security P2-SEC-P3H-1):
 *
 * - every WebContents starts on `default_public_interface_only` (no loopback
 *   or LAN candidates): popups, webview guests, views, offscreen pages;
 * - only a Hub UI window registered at creation (utils.createWindow) gets
 *   `default`, and only while its main frame shows the Hub UI origin; any
 *   other navigation puts it back first;
 * - the preview IPC accepts only those WebContents (previewIpc.ts).
 */
const electron_1 = require("electron");
const constants_1 = require("../constants");
const remoteWindowSecurity_1 = require("../remote/remoteWindowSecurity");
const finalScreenshots_1 = require("../desktopHost/finalScreenshots");
const browserDeniedNotice_1 = require("./browserDeniedNotice");
exports.FG_STAGE_PUSH_CHANNELS = Object.freeze({
    active: 'computer:fg-stage-active',
    splitHeld: 'computer:fg-stage-split-held',
});
const RESTRICTED = 'default_public_interface_only';
const viewers = new Set();
/** Whether Hub UI viewer tracking is on (Stop IPC on macOS and Windows). */
let configured = false;
/** Whether preview state broadcasts (active agents, stop-all, final frames) are on. */
let broadcastsEnabled = false;
/** Whether loopback WebRTC switch and per-WebContents IP policies are on (macOS). */
let webrtcConfigured = false;
/** The LS port the Hub UI is served on (0 while unknown). */
let lsPort = () => 0;
/**
 * True for the Hub UI: https://127.0.0.1:<the LS port>/ (the LS-served app;
 * no other local TLS server qualifies, and nothing does while the port is
 * unknown), or the DEV_URL origin in development.
 */
function isHubUiUrl(url, devUrl = process.env.DEV_URL, port = lsPort()) {
    let u;
    try {
        u = new URL(url);
    }
    catch {
        return false;
    }
    if (devUrl) {
        try {
            if (u.origin === new URL(devUrl).origin) {
                return true;
            }
        }
        catch {
            // a bad DEV_URL allows nothing extra
        }
    }
    const hub = new URL(constants_1.WINDOW_ORIGIN);
    return (u.protocol === hub.protocol &&
        u.hostname === hub.hostname &&
        Number.isInteger(port) &&
        port > 0 &&
        u.port === String(port));
}
/** The WebRTC IP handling policy a WebContents gets. */
function previewPolicyFor(registered, url, devUrl, port) {
    return registered && isHubUiUrl(url, devUrl, port) ? 'default' : RESTRICTED;
}
/** May this WebContents signal with the desktop host? */
function isPreviewViewer(wc) {
    return (configured &&
        !wc.isDestroyed() &&
        !(0, remoteWindowSecurity_1.isRemoteContents)(wc) &&
        viewers.has(wc.id) &&
        wc.getType() === 'window' &&
        isHubUiUrl(wc.getURL()));
}
/**
 * Registers the Hub UI origin (`currentLsPort`) so local Hub UI windows can
 * pass {@link isPreviewViewer} (e.g. for Stop IPC). With `enabled`:
 * - on macOS, enables loopback WebRTC and preview broadcasts for those windows;
 * - on Windows, enables preview broadcasts without loopback WebRTC because
 *   local preview streams over an Electron `MessagePort` + WebCodecs instead of
 *   Chromium `RTCPeerConnection` (avoiding first-run Windows Firewall modals).
 * With `enabled === false` (e.g. AGY_DESKTOP_PREVIEW=0), still tracks local
 * Hub UI windows on macOS and Windows for Stop and foreground-stage IPC/pushes
 * without enabling preview broadcasts or loopback WebRTC.
 * Call before the app is ready.
 */
function configurePreviewWebRtc(enabled, currentLsPort) {
    if (configured) {
        return;
    }
    if (process.platform !== 'darwin' && process.platform !== 'win32') {
        return;
    }
    if (!enabled) {
        configured = true;
        lsPort = currentLsPort;
        return;
    }
    configured = true;
    broadcastsEnabled = true;
    lsPort = currentLsPort;
    if (process.platform === 'win32') {
        return;
    }
    webrtcConfigured = true;
    electron_1.app.commandLine.appendSwitch('allow-loopback-in-peer-connection');
    electron_1.app.on('web-contents-created', (_event, wc) => {
        wc.setWebRTCIPHandlingPolicy(RESTRICTED);
    });
}
let agentsActive = false;
/** Whether some agent works on the computer now (for the pane's auto-open). */
function previewAgentsActive() {
    return agentsActive;
}
/**
 * Tells the Hub UI windows whether some agent works on the computer now
 * (`computer-preview:active`), so the Agents pane can auto-open without a
 * session. Sent on change only, to registered windows showing the Hub UI.
 */
function setPreviewAgentsActive(active) {
    if (active === agentsActive) {
        return;
    }
    agentsActive = active;
    if (!broadcastsEnabled) {
        return;
    }
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send('computer-preview:active', active);
        }
    }
}
/** Most actor ids sent to the UI (the LS caps concurrent agents far lower). */
exports.MAX_ACTIVE_AGENT_IDS = 32;
const ACTOR_ID = /^[\x21-\x7e]{1,128}$/;
const ROOT_CONVERSATION_ID = /^[\x21-\x7e]{0,256}$/;
/** Well-formed actor ids, de-duplicated, sorted and capped. */
function activeAgentIds(ids) {
    return [
        ...new Set(ids.filter((x) => typeof x === 'string' && ACTOR_ID.test(x))),
    ]
        .sort()
        .slice(0, exports.MAX_ACTIVE_AGENT_IDS);
}
/** Well-formed active agent scopes, de-duplicated by actorId, sorted and capped. */
function activeAgentScopes(scopes) {
    const byActor = new Map();
    for (const item of scopes) {
        if (!item || typeof item !== 'object') {
            continue;
        }
        const { actorId, rootConversationId } = item;
        if (typeof actorId !== 'string' ||
            !ACTOR_ID.test(actorId) ||
            typeof rootConversationId !== 'string' ||
            !ROOT_CONVERSATION_ID.test(rootConversationId)) {
            continue;
        }
        const prev = byActor.get(actorId);
        if (prev === undefined || (prev === '' && rootConversationId !== '')) {
            byActor.set(actorId, rootConversationId);
        }
    }
    return [...byActor.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .slice(0, exports.MAX_ACTIVE_AGENT_IDS)
        .map(([actorId, rootConversationId]) => ({ actorId, rootConversationId }));
}
let activeAgents = [];
let activeAgentScopeList = [];
/** The agents holding a computer lease that the user did not stop. */
function previewActiveAgents() {
    return [...activeAgents];
}
/** Active (non-stopped) agents with their root conversation ids. */
function previewActiveAgentScopes() {
    return activeAgentScopeList.map((s) => ({ ...s }));
}
/**
 * Tells the Hub UI windows which agents hold a computer lease and were not
 * stopped (`computer-preview:active-agents`), so the Agents pane can auto-open
 * per new agent without a session. Sent on change only, to registered windows
 * showing the Hub UI.
 */
function setPreviewActiveAgents(ids) {
    const next = activeAgentIds(ids);
    if (next.join('\n') === activeAgents.join('\n')) {
        return;
    }
    activeAgents = next;
    if (!broadcastsEnabled) {
        return;
    }
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send('computer-preview:active-agents', [...next]);
        }
    }
}
/**
 * Tells the Hub UI windows which agents hold a computer lease along with their
 * root conversation ids (`computer-preview:active-agent-scopes`), so each
 * conversation can scope pre-session auto-open to its own agents. Sent on
 * change only, to registered windows showing the Hub UI.
 */
function setPreviewActiveAgentScopes(scopes) {
    const next = activeAgentScopes(scopes);
    const keyOf = (xs) => xs.map((s) => `${s.actorId}\t${s.rootConversationId}`).join('\n');
    if (keyOf(next) === keyOf(activeAgentScopeList)) {
        return;
    }
    activeAgentScopeList = next;
    if (!broadcastsEnabled) {
        return;
    }
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send('computer-preview:active-agent-scopes', next.map((s) => ({ ...s })));
        }
    }
}
/**
 * Tells the Hub UI windows that a whole Stop all happened
 * (`computer-preview:stopped-all`): how many agents it stopped and where it
 * came from, so the Agents pane can show its notice for a Stop all from the
 * menu bar or the shortcut too. An event, not state: never replayed.
 */
function notifyPreviewStopAll(e) {
    if (!broadcastsEnabled) {
        return;
    }
    const payload = {
        stoppedAgents: Math.max(0, Math.min(1000, Math.floor(e.stoppedAgents))),
        source: e.source,
    };
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send('computer-preview:stopped-all', payload);
        }
    }
}
/**
 * Pushes a validated, closed 4-key browser hard-deny notice
 * (`computer-preview:browser-denied`) to registered top-frame local Hub UI
 * windows on macOS while preview broadcasts are on. An event, not state: never
 * replayed, and dropped if malformed or called on a non-macOS host.
 */
function notifyPreviewBrowserDenied(event) {
    if (!broadcastsEnabled || process.platform !== 'darwin') {
        return;
    }
    const payload = (0, browserDeniedNotice_1.validateBrowserDeniedEvent)(event);
    if (!payload) {
        return;
    }
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send(browserDeniedNotice_1.BROWSER_DENIED_CHANNEL, { ...payload });
        }
    }
}
/**
 * Pushes a conversation-scoped final-screenshot update to registered local Hub
 * UI windows (`computer-preview:final-screenshots`).
 */
function notifyPreviewFinalScreenshots(update) {
    if (!broadcastsEnabled) {
        return;
    }
    const isGlobal = update.rootConversationId === finalScreenshots_1.FINAL_SCREENSHOTS_ALL_ROOTS;
    const suppressedLower = new Set((update.suppressedBundleIds ?? []).map((id) => id.toLowerCase()));
    const allowedBundleIds = isGlobal && update.purgeAll !== true && update.allowedBundleIds
        ? update.allowedBundleIds.filter((id) => (0, finalScreenshots_1.isEligibleFinalBundleId)(id) &&
            !suppressedLower.has(id.toLowerCase()))
        : [];
    const payload = {
        rootConversationId: update.rootConversationId,
        screenshots: update.screenshots.map((s) => ({ ...s })),
        ...(update.suppressedBundleIds
            ? { suppressedBundleIds: [...update.suppressedBundleIds] }
            : {}),
        ...(allowedBundleIds.length > 0 ? { allowedBundleIds } : {}),
        ...(isGlobal &&
            typeof update.policyRevision === 'number' &&
            Number.isSafeInteger(update.policyRevision) &&
            update.policyRevision > 0
            ? { policyRevision: update.policyRevision }
            : {}),
        ...(update.purgeAll === true ? { purgeAll: true } : {}),
    };
    for (const wc of electron_1.webContents.getAllWebContents()) {
        if (isPreviewViewer(wc)) {
            wc.send('computer-preview:final-screenshots', payload);
        }
    }
}
/**
 * Pushes a per-window foreground-stage lifecycle transition
 * (`computer:fg-stage-active` and `computer:fg-stage-split-held`) to the
 * staged local Hub UI window's main `WebContents`. Checks `isPreviewViewer`
 * (not `broadcastsEnabled`) so "Exit split" remains live even when live-preview
 * streaming is disabled (e.g. `AGY_DESKTOP_PREVIEW=0`).
 */
function notifyPreviewFgStageTransition(wc, event) {
    if (!wc || !isPreviewViewer(wc)) {
        return;
    }
    const meta = { ...event.meta };
    if (event.snapshot.splitHeld) {
        wc.send(exports.FG_STAGE_PUSH_CHANNELS.active, event.snapshot.active, meta);
        wc.send(exports.FG_STAGE_PUSH_CHANNELS.splitHeld, true, event.splitHeldReason, meta);
        return;
    }
    wc.send(exports.FG_STAGE_PUSH_CHANNELS.splitHeld, false, event.splitHeldReason ?? meta.exitReason, meta);
    wc.send(exports.FG_STAGE_PUSH_CHANNELS.active, false, meta);
}
/** Registers a Hub UI window's WebContents (from utils.createWindow). */
function registerPreviewViewer(wc) {
    if (!configured) {
        return;
    }
    const id = wc.id;
    viewers.add(id);
    wc.once('destroyed', () => viewers.delete(id));
    if (!webrtcConfigured) {
        return;
    }
    const apply = (url) => {
        if (!wc.isDestroyed()) {
            wc.setWebRTCIPHandlingPolicy(previewPolicyFor(viewers.has(id), url));
        }
    };
    // Restrict before a main-frame navigation leaves the Hub UI; re-check once
    // it committed.
    wc.on('did-start-navigation', (details) => {
        if (details.isMainFrame) {
            apply(details.url);
        }
    });
    wc.on('did-navigate', (_e, url) => apply(url));
    apply(wc.getURL());
}
