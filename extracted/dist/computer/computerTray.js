"use strict";
/**
 * @fileoverview The Electron side of the menu bar status item for computer
 * use (P0-2; the logic is desktopTrayController.ts): the Hub's existing tray
 * gets the count and the computer-use section, a native notification when an
 * agent starts waiting on the user while no Hub window is focused, and an
 * optional global Stop all shortcut.
 *
 * Always enabled when computer use is active. Stop and Stop all go
 * through the same host paths as the Agents pane (DesktopHost.stopAll /
 * stopAgent, the global USER_STOP path), so they don't depend on the
 * renderer.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.windowsRaiseHubWindow = windowsRaiseHubWindow;
exports.startComputerTray = startComputerTray;
const electron_1 = require("electron");
const languageServer_1 = require("../languageServer");
const tray_1 = require("../tray");
const utils_1 = require("../utils");
const desktopTrayController_1 = require("./desktopTrayController");
function toElectron(items) {
    return items.map((i) => ({
        ...(i.id ? { id: i.id } : {}),
        ...(i.label !== undefined ? { label: i.label } : {}),
        ...(i.type ? { type: i.type } : {}),
        ...(i.enabled !== undefined ? { enabled: i.enabled } : {}),
        ...(i.click ? { click: i.click } : {}),
        ...(i.submenu ? { submenu: toElectron(i.submenu) } : {}),
    }));
}
function nativeWindowIdOf(win) {
    try {
        const buf = win.getNativeWindowHandle?.();
        if (!buf || (buf.length !== 4 && buf.length !== 8)) {
            return undefined;
        }
        const lo = buf.readUInt32LE(0);
        if (buf.length === 8) {
            const hi = buf.readUInt32LE(4);
            // Accept both zero-extended and sign-extended 32-bit Win64 HWNDs;
            // reject invalid sign extensions and values wider than 32 bits.
            if (hi !== 0 && !(hi === 0xffffffff && lo >= 0x80000000)) {
                return undefined;
            }
        }
        return lo > 0 ? lo : undefined;
    }
    catch {
        return undefined;
    }
}
/** Raises a shown Hub window on Windows via a brief topmost bump and helper lift. */
function windowsRaiseHubWindow(win, host) {
    win.moveTop?.();
    const wasTop = win.isAlwaysOnTop?.() === true;
    if (!wasTop) {
        win.setAlwaysOnTop?.(true);
    }
    try {
        win.focus();
    }
    finally {
        if (!wasTop) {
            try {
                if (!win.isDestroyed()) {
                    win.setAlwaysOnTop?.(false);
                }
            }
            catch {
                // Best-effort cleanup if the window closed during focus.
            }
        }
    }
    if ((0, utils_1.getFocusedHubWindow)() === win) {
        return;
    }
    try {
        const lift = host?.focusHub?.(nativeWindowIdOf(win));
        if (lift !== undefined) {
            return Promise.resolve(lift).then((res) => res !== false, () => false);
        }
    }
    catch {
        // Best-effort helper lift; never interrupts tray or notification flow.
    }
}
/** Brings the last-focused local Hub window forward, creating one if closed (navigation only). */
function focusHub(host, raiseWindow) {
    const win = (0, utils_1.getLastFocusedLocalHubWindow)() ?? (0, utils_1.getLocalHubWindows)()[0];
    if (!win || win.isDestroyed()) {
        const port = (0, languageServer_1.getLsPort)();
        if (port > 0) {
            (0, utils_1.showOrCreateWindow)(port);
        }
        electron_1.app?.focus?.({ steal: true });
        return;
    }
    if (win.isMinimized()) {
        win.restore();
    }
    win.show();
    void raiseWindow(win, host);
    electron_1.app?.focus?.({ steal: true });
}
/**
 * Starts the status item. `host()` is read at click time (the host is
 * created after the state hook that feeds the controller).
 */
function startComputerTray(o) {
    let disposed = false;
    const raiseWindow = o.raiseWindow ?? ((win) => win.focus());
    const tryFocusHub = (h) => {
        try {
            focusHub(h, raiseWindow);
        }
        catch (err) {
            o.log(`[ComputerTray] focusHub failed: ${String(err)}`);
        }
    };
    const logGateErr = (err) => o.log(`[ComputerTray] shouldFocusOnAttention failed: ${String(err)}`);
    const controller = new desktopTrayController_1.DesktopTrayController({
        setTitle: (t) => (0, tray_1.setTrayTitle)(t),
        setSection: (items) => (0, tray_1.setTrayComputerSection)(items ? toElectron(items) : []),
        stopAll: () => o.host()?.stopAll('menu bar Stop all', 'tray'),
        stopAgent: (id) => o.host()?.stopAgent(id),
        mainOwnsConfirmations: o.mainOwnsConfirmations,
        // Navigation only: never approves (security review P0-2 item 14).
        review: () => focusHub(o.host(), raiseWindow),
        notifyAttention: (row) => {
            if ((0, utils_1.getFocusedHubWindow)()) {
                return;
            }
            const h = o.host();
            // Navigation only: never approves (security review P0-2 item 14).
            if (o.focusOnAttention &&
                h?.shouldFocusOnAttention &&
                !h.isScreenLocked?.()) {
                try {
                    const decision = h.shouldFocusOnAttention();
                    if (decision === true) {
                        tryFocusHub(h);
                    }
                    else if (decision) {
                        void Promise.resolve(decision)
                            .then((should) => {
                            if (should &&
                                !disposed &&
                                o.host() === h &&
                                !(0, utils_1.getFocusedHubWindow)() &&
                                !h.isScreenLocked?.() &&
                                controller.hasAttention(row.actorId, row.status)) {
                                tryFocusHub(h);
                            }
                        })
                            .catch(logGateErr);
                    }
                }
                catch (err) {
                    logGateErr(err);
                }
            }
            if (!electron_1.Notification.isSupported()) {
                return;
            }
            const n = new electron_1.Notification({
                title: row.status === 'needs_confirmation'
                    ? '有智能体需要您确认'
                    : '有智能体需要您授权',
                body: row.appName ? `${row.label} — ${row.appName}` : row.label,
            });
            n.on('click', () => focusHub(o.host(), raiseWindow));
            n.show();
        },
        log: o.log,
    });
    // A hidden app's timers can run late while the screen is locked or the
    // Mac sleeps: re-check the hide hysteresis when the user is back.
    const tick = () => controller.tick();
    const power = electron_1.powerMonitor;
    power?.on?.('unlock-screen', tick);
    power?.on?.('resume', tick);
    let shortcut;
    if (o.stopAllShortcut) {
        try {
            if (electron_1.globalShortcut.register(o.stopAllShortcut, () => {
                void o.host()?.stopAll('global shortcut Stop all', 'shortcut');
            })) {
                shortcut = o.stopAllShortcut;
            }
            else {
                o.log('[ComputerTray] the Stop all shortcut is taken by another app; not registered');
            }
        }
        catch (err) {
            o.log(`[ComputerTray] invalid Stop all shortcut: ${String(err)}`);
        }
    }
    return {
        controller,
        dispose: () => {
            disposed = true;
            controller.dispose();
            power?.removeListener?.('unlock-screen', tick);
            power?.removeListener?.('resume', tick);
            if (shortcut) {
                electron_1.globalShortcut.unregister(shortcut);
                shortcut = undefined;
            }
        },
    };
}
