"use strict";
/**
 * Foreground Side-by-Side Stage Mode (`enable-agy-hub-cua-fg-stage-mode`).
 *
 * When enabled and an agent holds an active foreground session (`fg_stage`),
 * computes the non-overlapping 38% / 62% side-by-side stage layout on the
 * primary display's workArea, saves and tiles the target Hub window on the
 * left (~38%, gap 12 pt) on session entry, and cleanly restores the original
 * Hub window bounds when the foreground session exits, parks, aborts, or
 * turns off Stage Mode.
 *
 * Native macOS full-screen (`isFullScreen` / `isSimpleFullScreen`) and
 * minimized Hub windows are never modified; native full-screen reports
 * `hubFullscreen: true` so the desktop helper also skips tiling and dims
 * nothing.
 *
 * Node-only, no static Electron import (tested directly in Vitest).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = exports.FG_STAGE_GAP_PT = exports.FG_STAGE_HUB_RATIO = void 0;
exports.fgStageLayout = fgStageLayout;
exports.createHubFgStageController = createHubFgStageController;
exports.FG_STAGE_HUB_RATIO = 0.38;
exports.FG_STAGE_GAP_PT = 12;
exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = 1280;
/**
 * Pure: computes non-overlapping left Hub (~38%) + right controlled-app (~62%)
 * rectangles with a `gap` pt gutter inside `workArea`.
 */
function fgStageLayout(workArea, gap = exports.FG_STAGE_GAP_PT, ratio = exports.FG_STAGE_HUB_RATIO) {
    const x = Number.isFinite(workArea.x) ? Math.round(workArea.x) : 0;
    const y = Number.isFinite(workArea.y) ? Math.round(workArea.y) : 0;
    const width = Number.isFinite(workArea.width) && workArea.width > 0
        ? Math.round(workArea.width)
        : 0;
    const height = Number.isFinite(workArea.height) && workArea.height > 0
        ? Math.round(workArea.height)
        : 0;
    const clampedRatio = Number.isFinite(ratio)
        ? Math.max(0.1, Math.min(0.9, ratio))
        : exports.FG_STAGE_HUB_RATIO;
    const requestedGap = Number.isFinite(gap) && gap >= 0 ? Math.round(gap) : exports.FG_STAGE_GAP_PT;
    const effectiveGap = width >= 200
        ? Math.min(requestedGap, width)
        : Math.min(requestedGap, Math.floor(width / 10));
    const usableWidth = Math.max(0, width - effectiveGap);
    const hubWidth = Math.round(usableWidth * clampedRatio);
    const appWidth = Math.max(0, usableWidth - hubWidth);
    return {
        hub: { x, y, width: hubWidth, height },
        app: { x: x + hubWidth + effectiveGap, y, width: appWidth, height },
    };
}
function isHubWindowFullscreen(win) {
    try {
        if (win.isFullScreen()) {
            return true;
        }
        if (win.isSimpleFullScreen?.()) {
            return true;
        }
    }
    catch {
        return false;
    }
    return false;
}
function hubWindowAlive(win) {
    if (!win) {
        return false;
    }
    try {
        return win.isDestroyed?.() !== true;
    }
    catch {
        return false;
    }
}
/**
 * Stateful Hub-window stage manager for foreground stage sessions.
 * Saves the Hub window's pre-stage bounds once per session, tiles Hub onto the
 * left ~38% of the primary work area (bringing it forward without stealing
 * keyboard focus), and restores the original bounds on {@link exit}.
 */
function createHubFgStageController(opts) {
    const gap = opts.gap ?? exports.FG_STAGE_GAP_PT;
    const ratio = opts.ratio ?? exports.FG_STAGE_HUB_RATIO;
    let saved;
    let tiledForSession = false;
    const pendingOrigBounds = new WeakMap();
    const deferredCleanups = new WeakMap();
    const clearDeferredRestore = (win) => {
        const cleanup = deferredCleanups.get(win);
        if (cleanup) {
            deferredCleanups.delete(win);
            cleanup();
        }
    };
    const scheduleDeferredRestore = (win) => {
        clearDeferredRestore(win);
        if (typeof win.on !== 'function') {
            return;
        }
        const detach = () => {
            const remove = win.off?.bind(win) ?? win.removeListener?.bind(win) ?? undefined;
            if (remove) {
                try {
                    remove('leave-full-screen', tryRestore);
                    remove('restore', tryRestore);
                    remove('closed', onClosed);
                }
                catch {
                    // Best-effort listener cleanup on closing window.
                }
            }
        };
        const cleanup = () => {
            detach();
            if (deferredCleanups.get(win) === cleanup) {
                deferredCleanups.delete(win);
            }
        };
        const onClosed = () => {
            cleanup();
            pendingOrigBounds.delete(win);
            try {
                opts.setTransientBounds?.(win, false);
            }
            catch {
                // Ignore teardown errors on destroyed window.
            }
        };
        const tryRestore = () => {
            if (!hubWindowAlive(win)) {
                onClosed();
                return;
            }
            if (isHubWindowFullscreen(win) || win.isMinimized()) {
                return;
            }
            cleanup();
            const orig = pendingOrigBounds.get(win);
            pendingOrigBounds.delete(win);
            try {
                if (orig) {
                    win.setBounds(orig);
                }
            }
            catch {
                // Best-effort restore on un-fullscreen / un-minimize.
            }
            finally {
                opts.setTransientBounds?.(win, false);
            }
        };
        deferredCleanups.set(win, cleanup);
        win.on('leave-full-screen', tryRestore);
        win.on('restore', tryRestore);
        win.on('closed', onClosed);
    };
    const exit = () => {
        const entry = saved;
        saved = undefined;
        tiledForSession = false;
        if (!entry) {
            return;
        }
        if (!hubWindowAlive(entry.win)) {
            clearDeferredRestore(entry.win);
            pendingOrigBounds.delete(entry.win);
            opts.setTransientBounds?.(entry.win, false);
            return;
        }
        let deferred = false;
        try {
            if (isHubWindowFullscreen(entry.win) || entry.win.isMinimized()) {
                // Window cannot be resized while full-screen or minimized: keep
                // transient-bounds protection armed until a one-shot restore or
                // leave-full-screen restores pre-stage bounds (or re-enter picks up).
                pendingOrigBounds.set(entry.win, entry.bounds);
                scheduleDeferredRestore(entry.win);
                deferred = true;
                return;
            }
            clearDeferredRestore(entry.win);
            pendingOrigBounds.delete(entry.win);
            entry.win.setBounds(entry.bounds);
        }
        catch {
            // Best-effort restore on window close / shutdown.
        }
        finally {
            if (!deferred) {
                opts.setTransientBounds?.(entry.win, false);
            }
        }
    };
    const enter = () => {
        const win = opts.getTargetWindow();
        if (!win || !hubWindowAlive(win)) {
            exit();
            return { hubFullscreen: false };
        }
        if (saved && saved.win !== win) {
            exit();
        }
        if (isHubWindowFullscreen(win)) {
            exit();
            return { hubFullscreen: true };
        }
        try {
            if (win.isMinimized() || win.isVisible?.() === false) {
                exit();
                return { hubFullscreen: false };
            }
        }
        catch {
            exit();
            return { hubFullscreen: false };
        }
        const workArea = opts.getPrimaryWorkArea();
        if (!workArea ||
            !Number.isFinite(workArea.width) ||
            !Number.isFinite(workArea.height) ||
            workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
            workArea.height < 100) {
            exit();
            return { hubFullscreen: false };
        }
        if (!tiledForSession) {
            clearDeferredRestore(win);
            try {
                const preserved = pendingOrigBounds.get(win);
                pendingOrigBounds.delete(win);
                const orig = preserved ?? win.getBounds();
                saved = {
                    win,
                    bounds: {
                        x: orig.x,
                        y: orig.y,
                        width: orig.width,
                        height: orig.height,
                    },
                };
                const layout = fgStageLayout(workArea, gap, ratio);
                opts.setTransientBounds?.(win, true);
                win.setBounds(layout.hub);
                win.moveTop?.();
                tiledForSession = true;
            }
            catch {
                opts.setTransientBounds?.(win, false);
                saved = undefined;
                tiledForSession = false;
                return { hubFullscreen: false };
            }
        }
        try {
            const actual = (saved?.win ?? win).getBounds();
            return {
                hubFullscreen: false,
                hubRight: Math.round(actual.x + actual.width),
            };
        }
        catch {
            return { hubFullscreen: false };
        }
    };
    return { enter, exit };
}
