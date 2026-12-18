"use strict";
/**
 * Foreground Side-by-Side Stage Mode.
 *
 * When enabled and an agent holds an active foreground session (`fg_stage`),
 * computes the non-overlapping 38% / 62% side-by-side stage layout on the
 * primary display's workArea, saves and tiles the target Hub window on the
 * left (~38%, gap 12 pt) on session entry, holds the split across idle gaps,
 * pauses, takeovers, and task completion, and cleanly restores the original
 * Hub window bounds on explicit exit ("Exit split"), USER_STOP, Hub window
 * close, conversation deletion, or Stage Mode teardown.
 *
 * Native full-screen (`isFullScreen` / `isSimpleFullScreen`), minimized, and
 * narrow-display (`< 1280` pt) Hub windows are never tiled; they transition to
 * `FG_UNTILED` (with `splitHeld: true` so the user can still exit foreground
 * mode) and native full-screen reports `hubFullscreen: true` so the desktop
 * helper also skips tiling and dims nothing. Maximized windows are unmaximized
 * before tiling and re-maximized on restore.
 *
 * Node-only, no static Electron import (tested directly in Vitest).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.IDLE_FG_STAGE_SNAPSHOT = exports.FG_STAGE_EXIT_REASONS = exports.FG_STAGE_LIFECYCLE_STATES = exports.FG_STAGE_EXIT_BUDGET_MS = exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = exports.FG_STAGE_GAP_PT = exports.FG_STAGE_HUB_RATIO = void 0;
exports.fgStageLayout = fgStageLayout;
exports.createHubFgStageController = createHubFgStageController;
exports.FG_STAGE_HUB_RATIO = 0.38;
exports.FG_STAGE_GAP_PT = 12;
exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = 1280;
/** Hard wall-clock budget for `exitFgStageSplit()` (strictly below AUIT's 8 s deadline). */
exports.FG_STAGE_EXIT_BUDGET_MS = 4500;
const MAX_OWNER_ROOT_ID = 512;
exports.FG_STAGE_LIFECYCLE_STATES = Object.freeze(['IDLE', 'FG_TILED', 'BG_HELD', 'FG_UNTILED']);
exports.FG_STAGE_EXIT_REASONS = Object.freeze(['user_exit', 'bg_app_switch', 'user_resize', 'teardown']);
const FG_STAGE_EXIT_REASON_SET = new Set(exports.FG_STAGE_EXIT_REASONS);
/** Canonical idle snapshot returned for unstaged windows or when CUA is off. */
exports.IDLE_FG_STAGE_SNAPSHOT = Object.freeze({
    active: false,
    splitHeld: false,
    stageState: 'IDLE',
});
function sanitizeOwnerRoot(raw) {
    if (typeof raw !== 'string') {
        return undefined;
    }
    const trimmed = raw.trim();
    return trimmed.length > 0 && trimmed.length <= MAX_OWNER_ROOT_ID
        ? trimmed
        : undefined;
}
function sanitizeExitReason(raw) {
    return raw !== undefined && FG_STAGE_EXIT_REASON_SET.has(raw)
        ? raw
        : 'teardown';
}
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
function isHubWindowHidden(win) {
    try {
        return win.isVisible?.() === false;
    }
    catch {
        return false;
    }
}
function shouldDeferWindowRestore(win) {
    return (isHubWindowFullscreen(win) || win.isMinimized() || isHubWindowHidden(win));
}
/**
 * Process-wide monotonic `stagedSessionId` counter so re-registering computer
 * use never resets IDs below a surviving renderer's `highestSessionId` /
 * `releasedSessionId` watermark.
 */
let nextStagedSessionId = 0;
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
function cloneRect(r) {
    return { x: r.x, y: r.y, width: r.width, height: r.height };
}
function isValidRect(r) {
    return (!!r &&
        Number.isFinite(r.x) &&
        Number.isFinite(r.y) &&
        Number.isFinite(r.width) &&
        r.width > 0 &&
        Number.isFinite(r.height) &&
        r.height > 0);
}
function restoreWindowState(win, state) {
    // Unmaximize even when re-maximizing below so setBounds updates the saved
    // normal-state frame if the user maximized the window mid-session.
    if (win.isMaximized?.() === true) {
        win.unmaximize?.();
    }
    win.setBounds(state.bounds);
    if (state.wasMaximized) {
        win.maximize?.();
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
    let sessionWin;
    let detachSessionClose;
    let stageState = 'IDLE';
    let stagedSessionId = 0;
    let ownerRootConversationId;
    let lastSnapshot = exports.IDLE_FG_STAGE_SNAPSHOT;
    const pendingOrigState = new WeakMap();
    const deferredCleanups = new WeakMap();
    const buildSnapshot = (nextState, sessionId, owner, exitReason) => {
        const active = nextState === 'FG_TILED';
        const splitHeld = nextState !== 'IDLE';
        const meta = {
            stageState: nextState,
            splitHeld,
            ...(sessionId > 0 ? { stagedSessionId: sessionId } : {}),
            ...(splitHeld && owner !== undefined
                ? { ownerRootConversationId: owner }
                : {}),
            ...(!splitHeld && exitReason !== undefined ? { exitReason } : {}),
        };
        return {
            snapshot: { active, splitHeld, stageState: nextState, ...meta },
            meta,
        };
    };
    const emitTransition = (win, nextState, sessionId, owner, exitReason, splitHeldReason) => {
        const prev = lastSnapshot;
        const { snapshot, meta } = buildSnapshot(nextState, sessionId, owner, exitReason);
        const changed = prev.active !== snapshot.active ||
            prev.splitHeld !== snapshot.splitHeld ||
            prev.stageState !== snapshot.stageState ||
            prev.stagedSessionId !== snapshot.stagedSessionId ||
            prev.ownerRootConversationId !== snapshot.ownerRootConversationId ||
            prev.exitReason !== snapshot.exitReason;
        stageState = nextState;
        ownerRootConversationId = nextState === 'IDLE' ? undefined : owner;
        lastSnapshot = snapshot;
        if (changed && win) {
            try {
                opts.onTransition?.({
                    win,
                    snapshot,
                    meta,
                    ...(splitHeldReason !== undefined ? { splitHeldReason } : {}),
                });
            }
            catch {
                // Never let an observer error interrupt window-bounds management.
            }
        }
    };
    const clearSessionWindow = () => {
        const detach = detachSessionClose;
        detachSessionClose = undefined;
        sessionWin = undefined;
        detach?.();
    };
    const attachSessionWindow = (win) => {
        if (sessionWin === win) {
            return;
        }
        clearSessionWindow();
        sessionWin = win;
        if (typeof win.on !== 'function') {
            return;
        }
        const onClosed = () => {
            if (sessionWin !== win) {
                return;
            }
            const closedOwner = ownerRootConversationId;
            const closedSessionId = stagedSessionId;
            clearSessionWindow();
            if (saved?.win === win) {
                saved = undefined;
                tiledForSession = false;
            }
            clearDeferredRestore(win);
            pendingOrigState.delete(win);
            try {
                opts.setTransientBounds?.(win, false);
            }
            catch {
                // Ignore teardown errors on destroyed window.
            }
            if (stageState !== 'IDLE') {
                emitTransition(win, 'IDLE', closedSessionId, undefined, 'teardown', 'teardown');
            }
            try {
                opts.onWindowClosed?.(win, closedOwner);
            }
            catch {
                // Ignore observer errors during window close.
            }
        };
        const onUntileable = () => {
            if (sessionWin !== win ||
                (stageState !== 'FG_TILED' && stageState !== 'BG_HELD')) {
                return;
            }
            const curOwner = ownerRootConversationId;
            transitionUntiled(win, curOwner, false);
            try {
                opts.onWindowUntiled?.(win, curOwner);
            }
            catch {
                // Ignore observer errors during minimize/hide handling.
            }
        };
        detachSessionClose = () => {
            const remove = win.off?.bind(win) ?? win.removeListener?.bind(win) ?? undefined;
            if (remove) {
                try {
                    remove('closed', onClosed);
                    remove('minimize', onUntileable);
                    remove('hide', onUntileable);
                    remove('enter-full-screen', onUntileable);
                }
                catch {
                    // Best-effort listener cleanup on closing window.
                }
            }
        };
        win.on('closed', onClosed);
        win.on('minimize', onUntileable);
        win.on('hide', onUntileable);
        win.on('enter-full-screen', onUntileable);
    };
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
                    remove('show', tryRestore);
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
            pendingOrigState.delete(win);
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
            if (shouldDeferWindowRestore(win)) {
                return;
            }
            cleanup();
            const orig = pendingOrigState.get(win);
            pendingOrigState.delete(win);
            try {
                if (orig) {
                    restoreWindowState(win, orig);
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
        win.on('show', tryRestore);
        win.on('closed', onClosed);
    };
    const restoreSavedBounds = () => {
        const entry = saved;
        saved = undefined;
        tiledForSession = false;
        if (!entry) {
            return;
        }
        if (!hubWindowAlive(entry.win)) {
            clearDeferredRestore(entry.win);
            pendingOrigState.delete(entry.win);
            opts.setTransientBounds?.(entry.win, false);
            return;
        }
        let deferred = false;
        try {
            if (shouldDeferWindowRestore(entry.win)) {
                // Window cannot be resized while full-screen, minimized, or hidden
                // (setBounds/maximize can unhide a hidden window): keep
                // transient-bounds protection armed until restore, show, or
                // leave-full-screen restores pre-stage bounds (or re-enter picks up).
                pendingOrigState.set(entry.win, entry.state);
                scheduleDeferredRestore(entry.win);
                deferred = true;
                return;
            }
            clearDeferredRestore(entry.win);
            pendingOrigState.delete(entry.win);
            restoreWindowState(entry.win, entry.state);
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
    const exit = (reason) => {
        const prevWin = sessionWin ?? saved?.win;
        const wasHeld = stageState !== 'IDLE';
        const closedSessionId = stagedSessionId;
        const exitReason = sanitizeExitReason(reason);
        clearSessionWindow();
        restoreSavedBounds();
        if (wasHeld) {
            emitTransition(prevWin, 'IDLE', closedSessionId, undefined, exitReason, exitReason);
        }
    };
    const transitionUntiled = (win, owner, wasIdle) => {
        restoreSavedBounds();
        attachSessionWindow(win);
        emitTransition(win, 'FG_UNTILED', stagedSessionId, owner, undefined, wasIdle ? 'enter' : 'untiled');
    };
    const markUntiled = (markOpts) => {
        if (stageState !== 'IDLE' && sessionWin && !hubWindowAlive(sessionWin)) {
            exit('teardown');
            return;
        }
        const win = (sessionWin && hubWindowAlive(sessionWin) ? sessionWin : undefined) ??
            opts.getTargetWindow();
        if (!win || !hubWindowAlive(win)) {
            exit('teardown');
            return;
        }
        const wasIdle = stageState === 'IDLE';
        if (wasIdle) {
            stagedSessionId = ++nextStagedSessionId;
        }
        const nextOwner = sanitizeOwnerRoot(markOpts?.ownerRootConversationId) ??
            ownerRootConversationId;
        transitionUntiled(win, nextOwner, wasIdle);
    };
    const enter = (enterOpts) => {
        const heldOnly = enterOpts?.heldOnly === true;
        // If the pinned window died before emitting 'closed', tear down instead of
        // silently migrating the held session onto a second Hub window.
        if (stageState !== 'IDLE' && sessionWin && !hubWindowAlive(sessionWin)) {
            exit('teardown');
            return { hubFullscreen: false, noWindow: true };
        }
        // Pin the staged Hub window for the whole non-IDLE session so a 10 s
        // heartbeat while the user focuses a second Hub window cannot hijack it.
        const win = stageState !== 'IDLE' && sessionWin ? sessionWin : opts.getTargetWindow();
        if (!win || !hubWindowAlive(win)) {
            exit('teardown');
            return { hubFullscreen: false, noWindow: true };
        }
        const prevWin = sessionWin ?? saved?.win;
        if (prevWin && prevWin !== win) {
            exit('teardown');
        }
        const wasUntiled = stageState === 'FG_UNTILED';
        const wasIdle = stageState === 'IDLE';
        if (wasIdle) {
            stagedSessionId = ++nextStagedSessionId;
        }
        const nextOwner = sanitizeOwnerRoot(enterOpts?.ownerRootConversationId) ??
            ownerRootConversationId;
        if (isHubWindowFullscreen(win)) {
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen: true };
        }
        try {
            if (win.isMinimized() || win.isVisible?.() === false) {
                transitionUntiled(win, nextOwner, wasIdle);
                return { hubFullscreen: false };
            }
        }
        catch {
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen: false };
        }
        const workArea = opts.getPrimaryWorkArea();
        if (!workArea ||
            !Number.isFinite(workArea.width) ||
            !Number.isFinite(workArea.height) ||
            workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
            workArea.height < 100) {
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen: false };
        }
        if (heldOnly && !tiledForSession) {
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen: false };
        }
        if (!tiledForSession) {
            clearDeferredRestore(win);
            try {
                const preserved = pendingOrigState.get(win);
                pendingOrigState.delete(win);
                const currentlyMaximized = win.isMaximized?.() === true;
                // Read normal bounds before unmaximize() because async window managers
                // can still report workArea from getBounds() immediately afterward.
                const normal = !preserved && currentlyMaximized
                    ? win.getNormalBounds?.()
                    : undefined;
                opts.setTransientBounds?.(win, true);
                if (currentlyMaximized) {
                    win.unmaximize?.();
                }
                const state = preserved ?? {
                    bounds: cloneRect(isValidRect(normal) ? normal : win.getBounds()),
                    wasMaximized: currentlyMaximized,
                };
                saved = { win, state };
                const layout = fgStageLayout(workArea, gap, ratio);
                win.setBounds(layout.hub);
                win.moveTop?.();
                tiledForSession = true;
            }
            catch {
                opts.setTransientBounds?.(win, false);
                saved = undefined;
                tiledForSession = false;
                transitionUntiled(win, nextOwner, wasIdle);
                return { hubFullscreen: false };
            }
        }
        let hubRight;
        try {
            const actual = (saved?.win ?? win).getBounds();
            if (!Number.isFinite(actual.x) ||
                !Number.isFinite(actual.width) ||
                actual.width <= 0) {
                transitionUntiled(win, nextOwner, wasIdle);
                return { hubFullscreen: false };
            }
            hubRight = Math.round(actual.x + actual.width);
            if (!Number.isFinite(hubRight)) {
                transitionUntiled(win, nextOwner, wasIdle);
                return { hubFullscreen: false };
            }
        }
        catch {
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen: false };
        }
        const nextState = heldOnly ? 'BG_HELD' : 'FG_TILED';
        if (wasUntiled && nextState === 'FG_TILED') {
            // Bump across FG_UNTILED -> FG_TILED so baseline AUIT builds that mark
            // FG_UNTILED sessions released never silently drop the new FG_TILED
            // transition and trap Hub at 38% without an Exit split chip.
            stagedSessionId = ++nextStagedSessionId;
        }
        attachSessionWindow(win);
        emitTransition(win, nextState, stagedSessionId, nextOwner, undefined, wasIdle || wasUntiled ? 'enter' : heldOnly ? 'hold' : 'active');
        return { hubFullscreen: false, hubRight };
    };
    const getState = () => ({ ...lastSnapshot });
    const getStateForWindow = (win) => stageState !== 'IDLE' && sessionWin === win
        ? { ...lastSnapshot }
        : { ...exports.IDLE_FG_STAGE_SNAPSHOT };
    return {
        enter,
        exit,
        markUntiled,
        getState,
        getStateForWindow,
        isActiveForWindow: (win) => stageState === 'FG_TILED' && sessionWin === win,
        isSplitHeld: () => stageState !== 'IDLE',
        isSplitHeldForWindow: (win) => stageState !== 'IDLE' && sessionWin === win,
        getWindow: () => sessionWin,
    };
}
