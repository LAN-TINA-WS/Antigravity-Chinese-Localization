"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PREVIEW_CHANNELS = exports.STOP_CHANNELS = void 0;
exports.trackedPreviewOpenSeqCountForTest = trackedPreviewOpenSeqCountForTest;
exports.registerComputerStopIpc = registerComputerStopIpc;
exports.previewUnavailable = previewUnavailable;
exports.previewOpenFailed = previewOpenFailed;
exports.unregisterComputerPreviewIpc = unregisterComputerPreviewIpc;
exports.registerComputerPreviewIpc = registerComputerPreviewIpc;
/**
 * Local signaling for the computer pane's live preview (P3-1): the renderer
 * (preload `window.agyComputerPreview`) opens a WebRTC session with the
 * embedded desktop host over IPC. Renderer <-> main only; media never
 * touches IPC.
 *
 * Only the top frame of a registered local Hub UI window showing the Hub UI
 * may call it (previewViewers.ts; not SSH windows, popups, webview guests or
 * subframes), and
 * a session belongs to the webContents that opened it: only
 * it can answer, renew or close it, and its sessions close when it goes
 * away. SDP is never logged.
 *
 * Stop all / Stop agent (`computer-preview:stop-all`, `:stop-agent`) take the
 * same host path as the viewer's DataChannel messages but need no session,
 * so the Agents pane can stop agents while the preview is down.
 */
const electron_1 = require("electron");
const remoteWindowSecurity_1 = require("../remote/remoteWindowSecurity");
const protocol_1 = require("../desktopHost/protocol");
const finalScreenshots_1 = require("../desktopHost/finalScreenshots");
const appTiers_1 = require("./appTiers");
const index_1 = require("./index");
const permissionsIpc_1 = require("./permissionsIpc");
const previewViewers_1 = require("./previewViewers");
const owners = new Map();
const watched = new Map();
/** Latest in-flight/accepted `open` sequence per Hub `webContents.id`. */
const openSeqByWc = new Map();
let nextPreviewOpenSeq = 0;
/** Test-only: number of `webContents` currently tracked in `openSeqByWc`. */
function trackedPreviewOpenSeqCountForTest() {
    return openSeqByWc.size;
}
/** Previews whose session closes we already listen to (owner cleanup). */
const hooked = new WeakSet();
function checkSender(e) {
    const wc = e.sender;
    if (wc.getType() !== 'window' ||
        e.senderFrame !== wc.mainFrame ||
        // An SSH window shows another computer's Hub, never this desktop.
        (0, remoteWindowSecurity_1.isRemoteContents)(wc) ||
        !(0, previewViewers_1.isPreviewViewer)(wc)) {
        throw new Error('computer preview: not allowed from this frame');
    }
    return wc;
}
function owned(e, sessionId) {
    const wc = checkSender(e);
    if (typeof sessionId !== 'string' || owners.get(sessionId) !== wc.id) {
        throw new Error('computer preview: unknown session');
    }
    return sessionId;
}
function preview() {
    const p = (0, index_1.computerPreview)();
    if (!p) {
        throw new Error('computer preview is not available');
    }
    return p;
}
exports.STOP_CHANNELS = Object.freeze({
    stopAll: 'computer-preview:stop-all',
    stopAgent: 'computer-preview:stop-agent',
});
exports.PREVIEW_CHANNELS = Object.freeze({
    open: 'computer-preview:open',
    getActive: 'computer-preview:get-active',
    getActiveAgents: 'computer-preview:get-active-agents',
    getActiveAgentScopes: 'computer-preview:get-active-agent-scopes',
    getFinalScreenshots: 'computer-preview:get-final-screenshots',
    dismissFinalScreenshots: 'computer-preview:dismiss-final-screenshots',
    clearConversationFinalScreenshots: 'computer-preview:clear-conversation-final-screenshots',
    openFinishedApp: 'computer-preview:open-finished-app',
    answer: 'computer-preview:answer',
    renew: 'computer-preview:renew',
    close: 'computer-preview:close',
});
/**
 * Stop all / Stop agent for the Hub UI. With computer use off they resolve
 * as no-ops (nothing can run), so the Agents pane's Stop never errors.
 * Safe to call repeatedly as computer use toggles on and off live.
 */
function registerComputerStopIpc(computerUseOn) {
    electron_1.ipcMain.removeHandler?.(exports.STOP_CHANNELS.stopAll);
    electron_1.ipcMain.removeHandler?.(exports.STOP_CHANNELS.stopAgent);
    if (!computerUseOn) {
        electron_1.ipcMain.handle(exports.STOP_CHANNELS.stopAll, () => { });
        electron_1.ipcMain.handle(exports.STOP_CHANNELS.stopAgent, () => { });
        return;
    }
    electron_1.ipcMain.handle(exports.STOP_CHANNELS.stopAll, async (e) => {
        checkSender(e);
        await (0, index_1.stopAllComputerAgents)('Agents pane Stop');
    });
    electron_1.ipcMain.handle(exports.STOP_CHANNELS.stopAgent, (e, actorId) => {
        checkSender(e);
        if (!(0, protocol_1.isActorId)(actorId)) {
            throw new Error('computer preview: bad actor id');
        }
        (0, index_1.stopComputerAgent)(actorId);
    });
}
/** The failure for an open with no preview running. */
function previewUnavailable(sidecarMissing) {
    return sidecarMissing
        ? {
            ok: false,
            error: {
                code: 'SIDECAR_MISSING',
                message: 'live preview unavailable: agy-desktop-rtc is not installed',
            },
        }
        : {
            ok: false,
            error: {
                code: 'UNAVAILABLE',
                message: 'computer preview is not available',
            },
        };
}
/** The failure for an open that threw (never SDP: an error message only). */
function previewOpenFailed(err) {
    const message = (err instanceof Error ? err.message : String(err)).slice(0, 200);
    // DesktopHelper fails what waits on a child that never spawned this way.
    const code = /helper spawn error/.test(message)
        ? 'SPAWN_FAILED'
        : 'OPEN_FAILED';
    return { ok: false, error: { code, message } };
}
let permissionsIpcRegistered = false;
let previewIpcGeneration = 0;
/**
 * Removes the live preview and macOS permission IPC handlers, closes any
 * tracked preview sessions, and detaches per-WebContents listeners.
 */
function unregisterComputerPreviewIpc() {
    previewIpcGeneration++;
    if (permissionsIpcRegistered) {
        permissionsIpcRegistered = false;
        (0, permissionsIpc_1.unregisterComputerPermissionsIpc)();
    }
    for (const channel of Object.values(exports.PREVIEW_CHANNELS)) {
        electron_1.ipcMain.removeHandler?.(channel);
    }
    const p = (0, index_1.computerPreview)();
    for (const sid of [...owners.keys()]) {
        owners.delete(sid);
        p?.close(sid);
    }
    for (const detach of watched.values()) {
        detach();
    }
    watched.clear();
    openSeqByWc.clear();
}
function registerComputerPreviewIpc() {
    unregisterComputerPreviewIpc();
    // The permission onboarding card (macOS TCC) and P0-1A app-policy IPC are
    // macOS-only; Windows registers confirmation-only IPC separately in main.ts.
    if (process.platform === 'darwin') {
        (0, permissionsIpc_1.registerComputerPermissionsIpc)();
        permissionsIpcRegistered = true;
    }
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.open, async (e) => {
        const wc = checkSender(e);
        const mine = previewIpcGeneration;
        const p = (0, index_1.computerPreview)();
        if (!p) {
            return previewUnavailable((0, index_1.previewSidecarMissing)());
        }
        if (!hooked.has(p)) {
            hooked.add(p);
            // TTL expiry, PC failure, DataChannel close: forget the owner too.
            p.onClosed((sid) => owners.delete(sid));
        }
        const wcId = wc.id;
        const openSeq = ++nextPreviewOpenSeq;
        openSeqByWc.set(wcId, openSeq);
        let offer;
        try {
            offer = await p.open();
        }
        catch (err) {
            if (openSeqByWc.get(wcId) === openSeq && !watched.has(wcId)) {
                openSeqByWc.delete(wcId);
            }
            console.warn('[ComputerUse] preview open failed:', err);
            return previewOpenFailed(err);
        }
        if (mine !== previewIpcGeneration) {
            p.close(offer.sessionId);
            return previewUnavailable((0, index_1.previewSidecarMissing)());
        }
        if (wc.isDestroyed()) {
            // The window went away while the offer was gathered.
            if (openSeqByWc.get(wcId) === openSeq) {
                openSeqByWc.delete(wcId);
            }
            p.close(offer.sessionId);
            throw new Error('computer preview: the window closed');
        }
        if (openSeqByWc.get(wcId) !== openSeq) {
            // A newer open from the same webContents superseded this gather (e.g.
            // rapid pane remount or task switch): close immediately so stale idle
            // `streams=[]` sessions never accumulate or displace the newer session.
            p.close(offer.sessionId);
            return previewOpenFailed(new Error('computer preview: superseded by a newer session'));
        }
        // Retire any prior local session opened by the same Hub webContents (e.g.
        // pane remount/reconnect) so duplicate idle `streams=[]` sessions never stack.
        for (const [prevSid, prevOwner] of [...owners]) {
            if (prevOwner === wcId && prevSid !== offer.sessionId) {
                owners.delete(prevSid);
                p.close(prevSid);
            }
        }
        owners.set(offer.sessionId, wcId);
        if (!watched.has(wcId)) {
            const id = wcId;
            const onDestroyed = () => {
                watched.delete(id);
                openSeqByWc.delete(id);
                for (const [sid, owner] of [...owners]) {
                    if (owner === id) {
                        owners.delete(sid);
                        (0, index_1.computerPreview)()?.close(sid);
                    }
                }
            };
            wc.once('destroyed', onDestroyed);
            watched.set(id, () => {
                if (!wc.isDestroyed()) {
                    wc.removeListener?.('destroyed', onDestroyed);
                }
            });
        }
        return { ok: true, ...offer };
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.getActive, (e) => {
        checkSender(e);
        return (0, previewViewers_1.previewAgentsActive)();
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.getActiveAgents, (e) => {
        checkSender(e);
        return (0, previewViewers_1.previewActiveAgents)();
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.getActiveAgentScopes, (e) => {
        checkSender(e);
        return (0, previewViewers_1.previewActiveAgentScopes)();
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.getFinalScreenshots, (e, rootConversationId) => {
        checkSender(e);
        if (!(0, finalScreenshots_1.isFinalRootConversationId)(rootConversationId)) {
            return [];
        }
        return (0, index_1.getComputerFinalScreenshots)(rootConversationId);
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.dismissFinalScreenshots, (e, rootConversationId, bundleId) => {
        checkSender(e);
        if (!(0, finalScreenshots_1.isFinalRootConversationId)(rootConversationId)) {
            return;
        }
        if (bundleId === undefined) {
            (0, index_1.dismissComputerFinalScreenshots)(rootConversationId);
            return;
        }
        if (typeof bundleId === 'string' && appTiers_1.BUNDLE_ID_RE.test(bundleId)) {
            (0, index_1.dismissComputerFinalScreenshots)(rootConversationId, bundleId);
        }
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.clearConversationFinalScreenshots, (e, rootConversationId) => {
        checkSender(e);
        if (!(0, finalScreenshots_1.isFinalRootConversationId)(rootConversationId)) {
            return;
        }
        (0, index_1.clearConversationComputerFinalScreenshots)(rootConversationId);
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.openFinishedApp, async (e, rootConversationId, bundleId) => {
        checkSender(e);
        if (!(0, finalScreenshots_1.isFinalRootConversationId)(rootConversationId) ||
            typeof bundleId !== 'string' ||
            !appTiers_1.BUNDLE_ID_RE.test(bundleId)) {
            return { ok: false, reason: 'invalid_request' };
        }
        return (0, index_1.openComputerFinishedApp)(rootConversationId, bundleId);
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.answer, async (e, sessionId, sdp) => {
        await preview().answer(owned(e, sessionId), sdp);
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.renew, (e, sessionId) => {
        const id = owned(e, sessionId);
        const ok = preview().renew(id);
        if (!ok) {
            owners.delete(id);
        }
        return ok;
    });
    electron_1.ipcMain.handle(exports.PREVIEW_CHANNELS.close, (e, sessionId) => {
        let id;
        try {
            id = owned(e, sessionId);
        }
        catch {
            return; // closing something unknown is a no-op
        }
        owners.delete(id);
        (0, index_1.computerPreview)()?.close(id);
    });
}
