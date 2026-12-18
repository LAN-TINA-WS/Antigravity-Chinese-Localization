"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Preload for MCP App view guests (mcpAppViews.ts): the `<webview>`'s main
 * frame, the bridge page at `agy-mcp-app://h-<id>/v/<view id>/`. Runs
 * sandboxed and only in the main frame, so the app frame and pages it embeds
 * never see it.
 *
 * Gives the bridge page one channel to the Hub page that owns the
 * `<webview>`: `send` posts to it (`ipc-message` on the element) and
 * `onMessage` hears what it sends (`<webview>.send`). The main process is not
 * involved.
 */
const electron_1 = require("electron");
/** Repeats the toolkit's channel name (a sandboxed preload imports nothing). */
const MCP_APP_MESSAGE_CHANNEL = 'mcp-app:message';
function isBridgePage() {
    // No DOM lib in this project's tsconfig.
    const location = globalThis.location;
    return (location?.protocol === 'agy-mcp-app:' &&
        (location.hostname ?? '').startsWith('h-'));
}
if (isBridgePage()) {
    let subscribed = false;
    electron_1.contextBridge.exposeInMainWorld('agyMcpAppHost', {
        send: (message) => {
            electron_1.ipcRenderer.sendToHost(MCP_APP_MESSAGE_CHANNEL, message);
        },
        onMessage: (callback) => {
            // One subscriber: the bridge script, which runs before any app code.
            if (subscribed) {
                return;
            }
            subscribed = true;
            electron_1.ipcRenderer.on(MCP_APP_MESSAGE_CHANNEL, (_event, message) => {
                callback(message);
            });
        },
    });
}
