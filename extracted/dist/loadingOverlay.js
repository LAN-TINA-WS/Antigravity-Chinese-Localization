"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadingOverlayAction = loadingOverlayAction;
exports.attachLoadingOverlay = attachLoadingOverlay;
const crypto = __importStar(require("crypto"));
const electron_1 = require("electron");
const customWindowControls_1 = require("./customWindowControls");
const utils_1 = require("./utils");
/**
 * Origin of the window buttons' links (`.invalid` names never resolve). The
 * overlay has no script or preload: a press is a navigation to
 * `<origin>/<action>?token=<token>`, which will-navigate cancels and acts on
 * if the token is this overlay's (as in remote/disconnectedPage.ts).
 */
const ACTION_ORIGIN = 'https://agy-loading.invalid';
/**
 * The window button a navigation to `url` presses, if it carries `token`.
 */
function loadingOverlayAction(url, token) {
    if (!token || typeof url !== 'string') {
        return undefined;
    }
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        return undefined;
    }
    if (parsed.origin !== ACTION_ORIGIN ||
        parsed.searchParams.get('token') !== token) {
        return undefined;
    }
    return customWindowControls_1.WINDOW_CONTROL_ACTIONS.find((action) => parsed.pathname === `/${action}`);
}
/**
 * Generates the HTML content for the initial loading screen overlay.
 * This is injected into a WebContentsView and shown to the user before
 * the main application bundle finishes loading.
 *
 * @param foregroundColor - The text and loader animation color (hex or CSS color string).
 * @param backgroundColor - The background color of the loading view.
 * @param controlsToken - When set, draws window buttons whose links carry it.
 */
function getLoadingHtml(foregroundColor, backgroundColor, controlsToken) {
    const controls = controlsToken
        ? (0, customWindowControls_1.windowControlsHtml)(foregroundColor, (action) => `${ACTION_ORIGIN}/${action}?token=${controlsToken}`)
        : { style: '', markup: '' };
    return `
<!DOCTYPE html>
<html>
<head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>
  body {
    margin: 0;
    padding: 0;
    background: ${backgroundColor};
    color: ${foregroundColor};
    font-family: system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    overflow: hidden;
    -webkit-app-region: drag;
    -webkit-user-select: none;
  }
  .logo {
    width: 64px;
    height: 64px;
    color: ${foregroundColor};
    animation: logo-pulse 2.2s infinite ease-in-out;
  }
  @keyframes logo-pulse {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 0.5; }
  }${controls.style}
</style>
</head>
<body>
  ${controls.markup}
  <svg
    class="logo"
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg">
    <path
      d="M144.248 149.062C151.748 154.688 162.998 150.938 152.685 140.625C121.748 110.625 128.31 28.125 89.8727 28.125C51.4352 28.125 57.9977 110.625 27.0602 140.625C15.8102 151.875 27.9977 154.688 35.4977 149.062C64.5602 129.375 62.6852 94.6875 89.8727 94.6875C117.06 94.6875 115.185 129.375 144.248 149.062Z"
      fill="currentColor"
    />
  </svg>
</body>
</html>
  `;
}
/**
 * Attaches a temporary WebContentsView overlay that shows a loading animation.
 * It is automatically removed when the window's main content finishes loading.
 */
function attachLoadingOverlay(win, foregroundColor, backgroundColor, options = {}) {
    const view = new electron_1.WebContentsView({
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
        },
    });
    const token = options.drawWindowControls
        ? crypto.randomBytes(16).toString('hex')
        : undefined;
    const html = getLoadingHtml(foregroundColor, backgroundColor, token);
    // The overlay never navigates or opens anything: a link is a window button
    // press (only with this overlay's token) or nothing.
    view.webContents.setWindowOpenHandler?.(() => ({ action: 'deny' }));
    const onWillNavigate = (event, legacyUrl) => {
        event.preventDefault();
        const action = loadingOverlayAction(event.url ?? legacyUrl, token);
        if (!action || win.isDestroyed?.()) {
            return;
        }
        if (action === 'minimize') {
            win.minimize();
        }
        else if (action === 'maximize') {
            if (win.isMaximized()) {
                win.unmaximize();
            }
            else {
                win.maximize();
            }
        }
        else {
            win.close();
        }
    };
    view.webContents.on?.('will-navigate', onWillNavigate);
    void view.webContents.loadURL(
    // eslint-disable-next-line no-restricted-syntax -- draws custom window controls via windowControlsHtml when controlsToken is set
    `data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    win.contentView.addChildView(view);
    const updateBounds = () => {
        if (win.isDestroyed?.() || view.webContents?.isDestroyed?.()) {
            return;
        }
        const [width, height] = win.getContentSize();
        view.setBounds({ x: 0, y: 0, width, height });
    };
    updateBounds();
    win.on('resize', updateBounds);
    const hubContents = (0, utils_1.getHubWebContents)(win) ?? win.webContents;
    let cleanedUp = false;
    const cleanupOverlay = () => {
        if (cleanedUp) {
            return;
        }
        cleanedUp = true;
        view.webContents.off?.('will-navigate', onWillNavigate);
        try {
            if (!win.isDestroyed?.()) {
                win.contentView.removeChildView(view);
            }
        }
        catch (_) {
            // In case window was closed quickly
        }
        if (!win.isDestroyed?.()) {
            win.off?.('resize', updateBounds);
        }
    };
    hubContents?.once('did-finish-load', cleanupOverlay);
    win.once?.('closed', () => {
        hubContents?.off?.('did-finish-load', cleanupOverlay);
        cleanupOverlay();
        if (!view.webContents?.isDestroyed?.()) {
            view.webContents.close?.();
        }
    });
}
