"use strict";
// The Hub page can draw its own minimize / maximize / close buttons on Windows
// and Linux instead of the native caption-button overlay, behind the Mendel
// flag enable-custom-window-controls (isCustomWindowControlsEnabled in
// utils.ts). macOS keeps its traffic lights, and SSH windows keep the native
// buttons for now (see createWindow in utils.ts).
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAXIMIZED_CHANGED_CHANNEL = exports.CUSTOM_WINDOW_CONTROLS_ARG = void 0;
exports.forwardMaximizedState = forwardMaximizedState;
/**
 * Passed to the Hub renderer in `additionalArguments` so the preload can tell
 * the page it must draw the buttons. The preload repeats this constant: a
 * sandboxed preload can't import this module.
 */
exports.CUSTOM_WINDOW_CONTROLS_ARG = '--agy-custom-window-controls=1';
/** Sent to a Hub window's page with `isMaximized` whenever that changes. */
exports.MAXIMIZED_CHANGED_CHANNEL = 'window:maximized-changed';
/**
 * Tells `getContents()` (the window's Hub page) whether `win` is maximized
 * each time it maximizes, restores, or enters or leaves full screen, so a
 * page-drawn maximize button shows the right icon. Harmless when the page
 * draws no buttons: nothing listens.
 */
function forwardMaximizedState(win, getContents) {
    const send = () => {
        if (win.isDestroyed?.()) {
            return;
        }
        const contents = getContents();
        if (!contents || contents.isDestroyed?.()) {
            return;
        }
        contents.send(exports.MAXIMIZED_CHANGED_CHANNEL, win.isMaximized() === true);
    };
    win.on('maximize', send);
    win.on('unmaximize', send);
    win.on('enter-full-screen', send);
    win.on('leave-full-screen', send);
}
