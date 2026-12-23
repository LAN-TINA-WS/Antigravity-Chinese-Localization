"use strict";
/**
 * Foreground Side-by-Side Stage Mode.
 *
 * When enabled and an agent holds an active foreground session (`fg_stage`),
 * computes the non-overlapping 30% / 70% side-by-side stage layout on the
 * primary display's workArea (floored at `FG_STAGE_MIN_HUB_WIDTH_PT` = 500 pt),
 * saves the target Hub window's pre-stage bounds and minimum size, tiles Hub on
 * the left (~30%, gap 12 pt, dynamically flexing down to
 * `FG_STAGE_MIN_HUB_WIDTH_PT` = 500 pt when a wide min-width target needs extra
 * right-slot width) on session entry, holds the split across idle gaps, pauses,
 * takeovers, and task completion, and cleanly restores the original Hub window
 * bounds and minimum size on explicit exit ("Exit split"), USER_STOP, Hub
 * window close, conversation deletion, or Stage Mode teardown.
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
exports.IDLE_FG_STAGE_SNAPSHOT = exports.FG_STAGE_EXIT_REASONS = exports.FG_STAGE_LIFECYCLE_STATES = exports.FG_STAGE_TARGET_USER_DISRUPTED = exports.FG_STAGE_HUB_USER_DISRUPTED = exports.FG_STAGE_HUB_BOUNDS_TOLERANCE_PT = exports.FG_STAGE_COLOCATE_SETTLE_MAX_WAIT_MS = exports.FG_STAGE_COLOCATE_EVENT_TTL_MS = exports.FG_STAGE_CROSS_SPACE_CARRY_TIMEOUT_MS = exports.FG_STAGE_EXIT_BUDGET_MS = exports.FG_STAGE_MIN_HUB_WIDTH_PT = exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = exports.FG_STAGE_GAP_PT = exports.FG_STAGE_WIN32_HUB_RATIO = exports.FG_STAGE_HUB_RATIO = void 0;
exports.isHubSelfDisruptionReason = isHubSelfDisruptionReason;
exports.fgStageLayout = fgStageLayout;
exports.fgStageFlexHubWidth = fgStageFlexHubWidth;
exports.evaluateFgStageColocation = evaluateFgStageColocation;
exports.parseMacHubWindowId = parseMacHubWindowId;
exports.createHubFgStageController = createHubFgStageController;
const hubWindowSpace_1 = require("./hubWindowSpace");
exports.FG_STAGE_HUB_RATIO = 0.3;
/** Windows Stage Mode Hub ratio while `desktophelper_windows` tiles at 0.38. */
exports.FG_STAGE_WIN32_HUB_RATIO = 0.38;
exports.FG_STAGE_GAP_PT = 12;
exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT = 1280;
/**
 * Stage-scoped macOS minimum Hub pane width (pt). Held at `MIN_WINDOW_WIDTH`
 * (500 pt) until AUIT narrow Stage Mode title-bar chrome lands, so Stage Mode
 * never lowers Hub's minimum width below 500 pt while dynamically flexing
 * wider displays (e.g. 1728/1920/2560 pt) down to 500 pt for wide targets.
 */
exports.FG_STAGE_MIN_HUB_WIDTH_PT = 500;
/** Hard wall-clock budget for `exitFgStageSplit()` (strictly below AUIT's 8 s deadline). */
exports.FG_STAGE_EXIT_BUDGET_MS = 4500;
/** Bounded safety auto-unpin & single-Space rebind timeout for an armed cross-Space carry. */
exports.FG_STAGE_CROSS_SPACE_CARRY_TIMEOUT_MS = 3000;
/**
 * Cross-Space `fg_stage_colocate` wire TTL and helper settle-wait ceiling (ms),
 * mirrored 1:1 with `kFgStageColocateEventTTL` (0.36 s) and
 * `kFgStageColocateSettleMaxWait` (0.45 s) in `desktop-helper/FgStage.swift`.
 * TTL stays strictly below the wait ceiling so a delayed event expires before
 * the helper returns and can never move or `moveTop()` Hub mid-op.
 */
exports.FG_STAGE_COLOCATE_EVENT_TTL_MS = 360;
exports.FG_STAGE_COLOCATE_SETTLE_MAX_WAIT_MS = 450;
/** Maximum per-axis drift (pt) tolerated as window-manager jitter on staged bounds. */
exports.FG_STAGE_HUB_BOUNDS_TOLERANCE_PT = 8;
/** Minimum usable right-slot width (pt) required after left Hub tiling/flex. */
const FG_STAGE_MIN_APP_SLOT_WIDTH_PT = 80;
const MAX_OWNER_ROOT_ID = 512;
/** Explicit disruption reasons distinguishing Hub-self vs target-window disruption. */
exports.FG_STAGE_HUB_USER_DISRUPTED = 'hub_user_disrupted';
exports.FG_STAGE_TARGET_USER_DISRUPTED = 'target_user_disrupted';
/**
 * Returns `true` iff `reason` represents a user-initiated disruption of the
 * Hub window itself (the only disruption class that may preserve current Hub
 * bounds instead of restoring pre-stage `origBounds`).
 */
function isHubSelfDisruptionReason(reason) {
    return reason === exports.FG_STAGE_HUB_USER_DISRUPTED;
}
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
 * Pure: computes non-overlapping left Hub (~30%, floored at `minHubWidth` on
 * `>= FG_STAGE_MIN_DISPLAY_WIDTH_PT` displays) + right controlled-app (~70%)
 * rectangles with a `gap` pt gutter inside `workArea`.
 */
function fgStageLayout(workArea, gap = exports.FG_STAGE_GAP_PT, ratio = exports.FG_STAGE_HUB_RATIO, minHubWidth = exports.FG_STAGE_MIN_HUB_WIDTH_PT) {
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
    const ratioHubWidth = Math.round(usableWidth * clampedRatio);
    const floorHub = Number.isFinite(minHubWidth) && minHubWidth > 0
        ? Math.round(minHubWidth)
        : 0;
    const maxFlooredHub = Math.max(0, usableWidth - FG_STAGE_MIN_APP_SLOT_WIDTH_PT);
    const hubWidth = width >= exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT && floorHub > 0
        ? Math.max(ratioHubWidth, Math.min(floorHub, maxFlooredHub))
        : ratioHubWidth;
    const appWidth = Math.max(0, usableWidth - hubWidth);
    return {
        hub: { x, y, width: hubWidth, height },
        app: { x: x + hubWidth + effectiveGap, y, width: appWidth, height },
    };
}
/**
 * Pure: computes a dynamically flexed left-pane Hub width (never below
 * `minHubWidth`, default 500 pt) that leaves at least `ceil(requiredTargetWidth)`
 * on the right of a `gap` pt gutter inside `workArea`, accounting for any left
 * or right margin (`hubX >= workArea.x`, `rightMargin >= 0`). Returns
 * `undefined` when `requiredTargetWidth` cannot fit side-by-side even at
 * `minHubWidth`.
 */
function effectiveStageGap(workAreaWidth, rawGap) {
    const width = Number.isFinite(workAreaWidth) && workAreaWidth > 0
        ? Math.round(workAreaWidth)
        : 0;
    const requestedGap = Number.isFinite(rawGap) && rawGap >= 0
        ? Math.round(rawGap)
        : exports.FG_STAGE_GAP_PT;
    return width >= 200
        ? Math.min(requestedGap, width)
        : Math.min(requestedGap, Math.floor(width / 10));
}
function fgStageFlexHubWidth(workArea, requiredTargetWidth, opts) {
    if (!isValidRect(workArea) ||
        workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
        workArea.height < 100 ||
        !Number.isFinite(requiredTargetWidth) ||
        requiredTargetWidth <= 0) {
        return undefined;
    }
    const width = Math.round(workArea.width);
    const effectiveGap = effectiveStageGap(width, opts?.gap ?? exports.FG_STAGE_GAP_PT);
    const rawMinHub = opts?.minHubWidth ?? exports.FG_STAGE_MIN_HUB_WIDTH_PT;
    const minHubWidth = Number.isFinite(rawMinHub) && rawMinHub > 0
        ? Math.round(rawMinHub)
        : exports.FG_STAGE_MIN_HUB_WIDTH_PT;
    const rawLeft = opts?.leftMargin ?? 0;
    const leftMargin = Number.isFinite(rawLeft) && rawLeft > 0 ? Math.round(rawLeft) : 0;
    const rawRight = opts?.rightMargin ?? 0;
    const rightMargin = Number.isFinite(rawRight) && rawRight > 0 ? Math.round(rawRight) : 0;
    const targetWidth = Math.ceil(requiredTargetWidth);
    const maxHubWidth = width - leftMargin - rightMargin - effectiveGap - targetWidth;
    if (maxHubWidth < minHubWidth) {
        return undefined;
    }
    return maxHubWidth;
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
function rectsWithinTolerance(a, b, tol = exports.FG_STAGE_HUB_BOUNDS_TOLERANCE_PT) {
    if (!isValidRect(a) || !isValidRect(b)) {
        return false;
    }
    return (Math.abs(a.x - b.x) <= tol &&
        Math.abs(a.y - b.y) <= tol &&
        Math.abs(a.width - b.width) <= tol &&
        Math.abs(a.height - b.height) <= tol);
}
function readLiveBounds(win) {
    try {
        const b = win.getBounds();
        return isValidRect(b) ? cloneRect(b) : undefined;
    }
    catch {
        return undefined;
    }
}
function readMinimumSize(win) {
    if (typeof win.getMinimumSize !== 'function') {
        return undefined;
    }
    try {
        const raw = win.getMinimumSize();
        if (!Array.isArray(raw) || raw.length < 2) {
            return undefined;
        }
        const minW = raw[0];
        const minH = raw[1];
        if (typeof minW !== 'number' ||
            typeof minH !== 'number' ||
            !Number.isFinite(minW) ||
            !Number.isFinite(minH) ||
            minW < 0 ||
            minH < 0) {
            return undefined;
        }
        return [Math.round(minW), Math.round(minH)];
    }
    catch {
        return undefined;
    }
}
function applyMinimumSizeBestEffort(win, minSize) {
    if (!minSize || typeof win.setMinimumSize !== 'function') {
        return;
    }
    try {
        win.setMinimumSize(minSize[0], minSize[1]);
    }
    catch {
        // Best-effort minimumSize update (e.g. closing window or partial platform stub).
    }
}
const MAX_UINT32_ID = 4294967295;
const STAGE_ALL_WORKSPACES_OPTS = Object.freeze({
    visibleOnFullScreen: false,
    skipTransformProcessType: true,
});
function sanitizePositiveUint32(raw) {
    return typeof raw === 'number' &&
        Number.isSafeInteger(raw) &&
        raw > 0 &&
        raw <= MAX_UINT32_ID
        ? raw
        : undefined;
}
function sanitizePositiveSpaceList(raw) {
    if (!Array.isArray(raw)) {
        return [];
    }
    const out = [];
    const seen = new Set();
    for (const id of raw) {
        if ((0, hubWindowSpace_1.isValidSpaceId)(id) && !seen.has(id)) {
            seen.add(id);
            out.push(id);
        }
    }
    return out;
}
function readAllWorkspaces(win) {
    if (typeof win.isVisibleOnAllWorkspaces !== 'function') {
        return undefined;
    }
    try {
        const val = win.isVisibleOnAllWorkspaces();
        return typeof val === 'boolean' ? val : undefined;
    }
    catch {
        return undefined;
    }
}
function applyAllWorkspacesBestEffort(win, visible) {
    if (typeof win.setVisibleOnAllWorkspaces !== 'function') {
        return false;
    }
    try {
        win.setVisibleOnAllWorkspaces(visible, { ...STAGE_ALL_WORKSPACES_OPTS });
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Pure: evaluates post-tile co-location of the staged Hub left pane and the
 * controlled app right pane across physical displays and macOS Spaces.
 */
function evaluateFgStageColocation(input) {
    const hubSpaceIds = sanitizePositiveSpaceList(input.hubSpaceIds);
    const targetSpaceIds = sanitizePositiveSpaceList(input.targetSpaceIds);
    const activeSpaceId = (0, hubWindowSpace_1.isValidSpaceId)(input.activeSpaceId)
        ? input.activeSpaceId
        : 0;
    const hubDisplayId = sanitizePositiveUint32(input.hubDisplayId) ?? 0;
    const targetDisplayId = sanitizePositiveUint32(input.targetDisplayId) ?? 0;
    const sameDisplay = hubDisplayId > 0 && targetDisplayId > 0
        ? hubDisplayId === targetDisplayId
        : true;
    if (input.activeSpaceFullscreen === true || input.targetOnScreen === false) {
        return {
            sameDisplay,
            sameSpace: false,
            colocated: false,
            hubSpaceIds,
            targetSpaceIds,
            activeSpaceId,
            hubDisplayId,
            targetDisplayId,
        };
    }
    const pinnedAll = input.allWorkspacesPinned === true;
    const hubSingleSpace = pinnedAll || hubSpaceIds.length <= 1;
    let sameSpace;
    if (activeSpaceId > 0 &&
        (hubSpaceIds.length > 0 || pinnedAll) &&
        targetSpaceIds.length > 0) {
        const hubOnActive = pinnedAll || (hubSingleSpace && hubSpaceIds.includes(activeSpaceId));
        sameSpace = hubOnActive && targetSpaceIds.includes(activeSpaceId);
    }
    else if (hubSpaceIds.length > 0 && targetSpaceIds.length > 0) {
        sameSpace =
            pinnedAll ||
                (hubSingleSpace && targetSpaceIds.some((id) => hubSpaceIds.includes(id)));
    }
    else if (activeSpaceId > 0 && (hubSpaceIds.length > 0 || pinnedAll)) {
        const hubOnActive = pinnedAll || (hubSingleSpace && hubSpaceIds.includes(activeSpaceId));
        sameSpace = hubOnActive;
    }
    else if (input.hubOnScreen !== undefined &&
        input.targetOnScreen !== undefined) {
        sameSpace =
            (pinnedAll || input.hubOnScreen === true) &&
                input.targetOnScreen === true;
    }
    else {
        sameSpace = pinnedAll || input.hubOnScreen !== false;
    }
    return {
        sameDisplay,
        sameSpace,
        colocated: sameDisplay && sameSpace,
        hubSpaceIds,
        targetSpaceIds,
        activeSpaceId,
        hubDisplayId,
        targetDisplayId,
    };
}
function restoreWindowState(win, state) {
    // Unmaximize even when re-maximizing below so setBounds updates the saved
    // normal-state frame if the user maximized the window mid-session.
    if (win.isMaximized?.() === true) {
        win.unmaximize?.();
    }
    // Apply `setBounds` before restoring `minimumSize` (handled by
    // `applyVerifiedRestore` only after confirming the window left `stagedBounds`)
    // so an immediate backend min-width clamp back up to `minimumSize[0]` cannot mask a
    // silently ignored or throwing `setBounds` and drop `unrestoredOrigState`.
    win.setBounds(state.bounds);
    if (state.wasMaximized) {
        win.maximize?.();
    }
}
/**
 * Extracts a positive 32-bit native macOS `CGWindowID` from Electron's
 * `BaseWindow` / `BrowserWindow.getMediaSourceId()` (`"window:<id>:<other_id>"`),
 * returning `undefined` on non-macOS platforms or when unavailable/malformed.
 */
function parseMacHubWindowId(win, platform = process.platform) {
    if (platform !== 'darwin' || typeof win.getMediaSourceId !== 'function') {
        return undefined;
    }
    try {
        const raw = win.getMediaSourceId();
        if (typeof raw !== 'string') {
            return undefined;
        }
        const match = /^window:([1-9][0-9]*):[0-9]+$/.exec(raw.trim());
        if (!match) {
            return undefined;
        }
        const id = Number(match[1]);
        return Number.isSafeInteger(id) && id > 0 && id <= 4294967295
            ? id
            : undefined;
    }
    catch {
        return undefined;
    }
}
/**
 * Stateful Hub-window stage manager for foreground stage sessions.
 * Saves the Hub window's pre-stage bounds and minimum size once per session,
 * tiles Hub onto the left ~30% of the primary work area (dynamically flexing
 * down to `minHubWidth` (default 500 pt) for wide min-width target apps, and bringing Hub forward
 * without stealing keyboard focus), and restores original bounds and minimum
 * size on {@link exit}.
 */
function createHubFgStageController(opts) {
    const gap = opts.gap ?? exports.FG_STAGE_GAP_PT;
    const ratio = opts.ratio ?? exports.FG_STAGE_HUB_RATIO;
    const minHubWidth = opts.minHubWidth !== undefined &&
        Number.isFinite(opts.minHubWidth) &&
        opts.minHubWidth > 0
        ? Math.round(opts.minHubWidth)
        : exports.FG_STAGE_MIN_HUB_WIDTH_PT;
    const allowDynamicFlex = opts.allowDynamicFlex !== false;
    const platform = opts.platform ?? process.platform;
    let saved;
    let tiledForSession = false;
    let hubDisruptedForSession = false;
    let applyingProgrammaticBounds = false;
    let sessionWin;
    let detachSessionClose;
    let stageState = 'IDLE';
    let stagedSessionId = 0;
    let ownerRootConversationId;
    let lastSnapshot = exports.IDLE_FG_STAGE_SNAPSHOT;
    let crossSpaceCarrySafetyTimer;
    const clearCrossSpaceTimers = () => {
        if (crossSpaceCarrySafetyTimer !== undefined) {
            clearTimeout(crossSpaceCarrySafetyTimer);
            crossSpaceCarrySafetyTimer = undefined;
        }
    };
    const liveSpaceBridge = () => {
        const bridge = opts.spaceBridge;
        if (!bridge) {
            return undefined;
        }
        try {
            return bridge.isAvailable() ? bridge : undefined;
        }
        catch {
            return undefined;
        }
    };
    const resolveHubWindowId = (win) => {
        if (opts.getWindowId) {
            try {
                const explicit = sanitizePositiveUint32(opts.getWindowId(win));
                if (explicit !== undefined) {
                    return explicit;
                }
            }
            catch {
                // Fall through to `getMediaSourceId()` parsing.
            }
        }
        return parseMacHubWindowId(win, platform);
    };
    const resolveHubDisplayId = (win) => {
        if (!opts.getDisplayIdForWindow) {
            return undefined;
        }
        try {
            return sanitizePositiveUint32(opts.getDisplayIdForWindow(win));
        }
        catch {
            return undefined;
        }
    };
    const resolveWorkArea = (win) => {
        if (opts.getWorkAreaForWindow) {
            try {
                const perWin = opts.getWorkAreaForWindow(win);
                if (isValidRect(perWin)) {
                    return { workArea: perWin, fromWindow: true };
                }
            }
            catch {
                // Fall back to primary display workArea.
            }
        }
        return { workArea: opts.getPrimaryWorkArea(), fromWindow: false };
    };
    const resolveWindowSpaceId = (hubWindowId) => {
        const bridge = liveSpaceBridge();
        if (!bridge) {
            return undefined;
        }
        const active = bridge.getActiveSpaceId();
        if (hubWindowId !== undefined) {
            const spaces = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(hubWindowId));
            if (spaces.length === 1) {
                return spaces[0];
            }
            if (spaces.length > 1) {
                if ((0, hubWindowSpace_1.isValidSpaceId)(active) && spaces.includes(active)) {
                    return active;
                }
                return spaces[0];
            }
        }
        return (0, hubWindowSpace_1.isValidSpaceId)(active) ? active : undefined;
    };
    const pendingOrigState = new WeakMap();
    const unrestoredOrigState = new WeakMap();
    /**
     * Authoritative pre-stage `minimumSize` while a stage-scoped `setMinimumSize`
     * override is active on `win`, guaranteeing nested/repeated entries and exit
     * paths never capture a lowered `minHubWidth` floor or leak it past `IDLE`.
     */
    const stageOrigMinSize = new WeakMap();
    const deferredCleanups = new WeakMap();
    let userExitFocusDeferred = false;
    let deferredExitWindow;
    const releaseStageMinSize = (win, fallback) => {
        if (!stageOrigMinSize.has(win)) {
            return;
        }
        const origMin = stageOrigMinSize.get(win) ?? fallback;
        stageOrigMinSize.delete(win);
        if (origMin && hubWindowAlive(win)) {
            runProgrammaticBounds(() => {
                applyMinimumSizeBestEffort(win, origMin);
            });
        }
    };
    const runProgrammaticBounds = (fn) => {
        const prev = applyingProgrammaticBounds;
        applyingProgrammaticBounds = true;
        try {
            return fn();
        }
        finally {
            applyingProgrammaticBounds = prev;
        }
    };
    const parseValidDisplayId = (raw) => typeof raw === 'number' &&
        Number.isSafeInteger(raw) &&
        raw > 0 &&
        raw <= 4294967295
        ? raw
        : undefined;
    /**
     * True iff `win` is currently displaying manual user-chosen normal bounds
     * that diverged from `entry.stagedBounds` (including a single-step user move
     * to another display while `entry.stagedDisplayId` remains unchanged).
     */
    const didUserAdjustHubBounds = (entry) => {
        if (!entry.stagedBounds ||
            !hubWindowAlive(entry.win) ||
            shouldDeferWindowRestore(entry.win) ||
            entry.win.isMaximized?.() === true) {
            return false;
        }
        const curDisplayId = parseValidDisplayId(opts.getDisplayIdForWindow?.(entry.win));
        let origDisplayMissing = false;
        let origByDisplayId;
        if (entry.stagedDisplayId !== undefined && opts.getWorkAreaForDisplayId) {
            origByDisplayId = opts.getWorkAreaForDisplayId(entry.stagedDisplayId);
            origDisplayMissing = !isValidRect(origByDisplayId);
        }
        const movedToAnotherDisplay = !origDisplayMissing &&
            entry.stagedDisplayId !== undefined &&
            curDisplayId !== undefined &&
            curDisplayId !== entry.stagedDisplayId;
        const readWindowWorkArea = (target) => {
            if (!opts.getWorkAreaForWindow) {
                return undefined;
            }
            try {
                const wa = opts.getWorkAreaForWindow(target);
                return isValidRect(wa) ? wa : undefined;
            }
            catch {
                return undefined;
            }
        };
        if (entry.stagedWorkArea) {
            let origWorkArea;
            if (origByDisplayId !== undefined && !origDisplayMissing) {
                origWorkArea = origByDisplayId;
            }
            else if (origDisplayMissing) {
                // Original display was disconnected or swapped out; compare against
                // Hub's current display work area (ignoring display-relocation changes
                // while still catching subsequent manual resizes on same-sized swaps).
                origWorkArea =
                    readWindowWorkArea(entry.win) ?? opts.getPrimaryWorkArea();
            }
            else if (movedToAnotherDisplay) {
                // Without a by-ID resolver, fall back to primary when Hub left it, or
                // treat the confirmed display-ID change as a user move rather than
                // masking it with the destination display's distinct work area.
                const primary = opts.getPrimaryWorkArea();
                origWorkArea =
                    isValidRect(primary) &&
                        rectsWithinTolerance(primary, entry.stagedWorkArea, 2)
                        ? primary
                        : entry.stagedWorkArea;
            }
            else {
                origWorkArea = entry.stagedWorkAreaFromWindow
                    ? readWindowWorkArea(entry.win)
                    : (readWindowWorkArea(entry.win) ?? opts.getPrimaryWorkArea());
            }
            if (!isValidRect(origWorkArea) ||
                !rectsWithinTolerance(origWorkArea, entry.stagedWorkArea, 2)) {
                return false;
            }
        }
        if (movedToAnotherDisplay) {
            return true;
        }
        const cur = readLiveBounds(entry.win);
        return !!cur && !rectsWithinTolerance(cur, entry.stagedBounds);
    };
    /**
     * Returns any still-unrestored pre-stage `SavedWindowState` when `win` is
     * physically stuck at its prior staged left-slot bounds, or clears stale
     * tracking if the user resized/moved `win` while idle.
     */
    const consumeUnrestoredOrigIfStillStaged = (win) => {
        const lingering = unrestoredOrigState.get(win);
        if (!lingering) {
            return undefined;
        }
        const cur = readLiveBounds(win);
        if (cur &&
            win.isMaximized?.() !== true &&
            rectsWithinTolerance(cur, lingering.stagedBounds)) {
            return lingering.orig;
        }
        unrestoredOrigState.delete(win);
        return undefined;
    };
    const applyVerifiedRestore = (win, orig, stagedBounds) => {
        const finalizeMinSize = () => {
            releaseStageMinSize(win, orig.minimumSize);
        };
        runProgrammaticBounds(() => {
            restoreWindowState(win, orig);
        });
        if (!stagedBounds) {
            unrestoredOrigState.delete(win);
            finalizeMinSize();
            return true;
        }
        // Verify the window actually left `stagedBounds` (unless `orig.bounds`
        // itself matched `stagedBounds` or the window was re-maximized).
        if ((orig.wasMaximized && win.isMaximized?.() === true) ||
            rectsWithinTolerance(orig.bounds, stagedBounds)) {
            unrestoredOrigState.delete(win);
            finalizeMinSize();
            return true;
        }
        const after = readLiveBounds(win);
        if (after &&
            !rectsWithinTolerance(after, orig.bounds) &&
            rectsWithinTolerance(after, stagedBounds)) {
            unrestoredOrigState.set(win, {
                orig,
                stagedBounds: cloneRect(stagedBounds),
            });
            return false;
        }
        unrestoredOrigState.delete(win);
        finalizeMinSize();
        return true;
    };
    /**
     * Non-focus-stealing z-order raise keeping a live staged Hub left pane above
     * unrelated background windows while the foreground target app retains focus.
     */
    const raiseHubWindowZOrder = (win) => {
        if (!hubWindowAlive(win)) {
            return;
        }
        try {
            win.moveTop?.();
        }
        catch {
            // Best-effort z-order raise; never fail stage tiling.
        }
    };
    const sameManagedDisplay = (a, b) => a.id !== undefined && b.id !== undefined
        ? a.id.toLowerCase() === b.id.toLowerCase()
        : a.index === b.index;
    const resolveManagedDisplayForSpace = (displays, spaceId) => {
        if (!(0, hubWindowSpace_1.isValidSpaceId)(spaceId)) {
            return undefined;
        }
        for (let i = 0; i < displays.length; i++) {
            const group = displays[i];
            if (group.spaces.some((s) => s.id === spaceId)) {
                const id = (0, hubWindowSpace_1.lookupManagedDisplayIdentifier)(displays, spaceId);
                return { group, index: i, ...(id !== undefined ? { id } : {}) };
            }
        }
        return undefined;
    };
    const resolveManagedDisplaysForSpaces = (displays, spaceIds) => {
        const out = [];
        for (const sid of spaceIds) {
            const match = resolveManagedDisplayForSpace(displays, sid);
            if (match && !out.some((prev) => sameManagedDisplay(prev, match))) {
                out.push(match);
            }
        }
        return out;
    };
    const resolveHubManagedDisplay = (displays, hubSpaces, fallbackSpaceIds) => {
        if (hubSpaces.length === 1) {
            const single = resolveManagedDisplayForSpace(displays, hubSpaces[0]);
            if (single) {
                return single;
            }
        }
        for (const fallback of fallbackSpaceIds) {
            const resolved = resolveManagedDisplayForSpace(displays, fallback);
            if (resolved) {
                return resolved;
            }
        }
        const all = resolveManagedDisplaysForSpaces(displays, hubSpaces);
        return all.length === 1 ? all[0] : undefined;
    };
    /**
     * Reads the live per-display `currentSpaceId` for `stageDisplay` from
     * `getManagedSpaces()`, avoiding global `getActiveSpaceId()` overrides across
     * multiple displays and never falling back to stale event Space IDs when a
     * live bridge readback returns `0`.
     */
    const resolveLiveDisplayActiveSpace = (bridge, displays, stageDisplay) => {
        if (stageDisplay) {
            return (0, hubWindowSpace_1.isValidSpaceId)(stageDisplay.group.currentSpaceId)
                ? stageDisplay.group.currentSpaceId
                : 0;
        }
        if (displays.length === 1) {
            const cur = displays[0].currentSpaceId;
            return (0, hubWindowSpace_1.isValidSpaceId)(cur) ? cur : 0;
        }
        if (displays.length === 0) {
            const globalActive = bridge.getActiveSpaceId();
            return (0, hubWindowSpace_1.isValidSpaceId)(globalActive) ? globalActive : 0;
        }
        return 0;
    };
    const isNonDesktopSpaceType = (spaceType) => spaceType === hubWindowSpace_1.MAC_SPACE_TYPE_FULLSCREEN ||
        (spaceType !== undefined && spaceType !== hubWindowSpace_1.MAC_SPACE_TYPE_USER_DESKTOP);
    /**
     * Commits Hub's own window to the single live user Desktop Space
     * `targetSpaceId` via `hub_window_space.node` and verifies the settled
     * `getWindowSpaceIds(wid)` readback, retrying once after re-applying
     * `setVisibleOnAllWorkspaces(false)` if WindowServer still reports leaked
     * multi-Space membership (`length > 1`) or omits `targetSpaceId`.
     */
    const MAX_SINGLE_SPACE_COMMIT_ATTEMPTS = 2;
    const commitOwnWindowToSingleSpace = (win, bridge, wid, targetSpaceId, reapplyUnpinOnRetry) => {
        let lastSpaces = [];
        let anyMoved = false;
        for (let attempt = 0; attempt < MAX_SINGLE_SPACE_COMMIT_ATTEMPTS; attempt++) {
            if (attempt > 0 && reapplyUnpinOnRetry) {
                runProgrammaticBounds(() => {
                    applyAllWorkspacesBestEffort(win, false);
                });
            }
            const moved = runProgrammaticBounds(() => bridge.moveOwnWindowToSpace(wid, targetSpaceId));
            const movedSpaces = sanitizePositiveSpaceList(moved.spaceIds);
            const movedOk = moved.ok && moved.verified && movedSpaces.includes(targetSpaceId);
            if (movedOk) {
                anyMoved = true;
            }
            const reread = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(wid));
            const settled = reread.length > 0 ? reread : movedOk ? movedSpaces : lastSpaces;
            lastSpaces = settled;
            if (settled.length === 1 && settled[0] === targetSpaceId) {
                return { committed: true, singleSpace: true, spaceIds: settled };
            }
            if (!movedOk && attempt > 0) {
                break;
            }
        }
        return {
            committed: anyMoved && lastSpaces.length === 1 && lastSpaces[0] === targetSpaceId,
            singleSpace: lastSpaces.length === 1 && lastSpaces[0] === targetSpaceId,
            spaceIds: lastSpaces,
        };
    };
    /**
     * Rebinds a live held/staged entry to its authoritative single live user
     * Desktop Space after a cancelled, timed-out, or early-failed cross-Space
     * swap/carry — clearing `crossSpaceCarrySafetyTimer`, dropping any
     * stage-scoped pin, and committing single-Space affinity via
     * `moveOwnWindowToSpace` so the window is never left unpinned on the wrong
     * Space or leaked across multiple Spaces.
     */
    const rebindEntrySpaceAfterCancelledSwap = (entry, preferredRollbackSpaceId) => {
        clearCrossSpaceTimers();
        const win = entry.win;
        const swap = entry.pendingCrossSpaceSwap;
        const hadStagePin = Boolean(entry.workspaceCarryPinned || entry.allWorkspacesPinned);
        entry.pendingCrossSpaceSwap = undefined;
        entry.workspaceCarryPinned = false;
        entry.allWorkspacesPinned = false;
        if (!hubWindowAlive(win)) {
            return;
        }
        const prePinned = entry.state.wasVisibleOnAllWorkspaces === true;
        const stageToggledPin = hadStagePin || entry.state.didStageTogglePin === true;
        const hadArmedSwap = stageToggledPin || swap !== undefined;
        const canSetAll = typeof win.setVisibleOnAllWorkspaces === 'function';
        let unpinApplied = false;
        if (!prePinned && stageToggledPin) {
            unpinApplied = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
        }
        const clearStagePinIfUnpinned = () => {
            if (!prePinned &&
                stageToggledPin &&
                unpinApplied &&
                readAllWorkspaces(win) !== true) {
                entry.state.didStageTogglePin = false;
            }
        };
        if (!hadArmedSwap ||
            prePinned ||
            (!stageToggledPin && readAllWorkspaces(win) === true) ||
            shouldDeferWindowRestore(win)) {
            return;
        }
        const bridge = liveSpaceBridge();
        if (!bridge) {
            clearStagePinIfUnpinned();
            return;
        }
        const wid = entry.hubWindowId ?? resolveHubWindowId(win);
        if (wid === undefined) {
            clearStagePinIfUnpinned();
            return;
        }
        const displays = bridge.getManagedSpaces();
        const candidates = [
            preferredRollbackSpaceId,
            swap?.rollbackSpaceId,
            entry.heldSpaceId,
            entry.state.origSpaceId,
            swap?.origSpaceId,
        ];
        const targetSpace = candidates.find((id) => (0, hubWindowSpace_1.isValidSpaceId)(id) &&
            (displays.length === 0 || (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, id)));
        const curSpaces = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(wid));
        if (targetSpace !== undefined) {
            const needsCommit = stageToggledPin ||
                Boolean(swap?.directMoved) ||
                curSpaces.length !== 1 ||
                curSpaces[0] !== targetSpace;
            if (needsCommit) {
                const res = commitOwnWindowToSingleSpace(win, bridge, wid, targetSpace, canSetAll && stageToggledPin);
                if (res.committed) {
                    entry.heldSpaceId = targetSpace;
                    entry.state.needsHomeAffinityCommit = false;
                    if (entry.state.origSpaceId === targetSpace) {
                        entry.state.didStageMoveSpace = false;
                        entry.state.lastStageSpaceId = targetSpace;
                    }
                    else if (entry.state.didStageMoveSpace === true) {
                        entry.state.lastStageSpaceId = targetSpace;
                    }
                    if (readAllWorkspaces(win) !== true) {
                        entry.state.didStageTogglePin = false;
                    }
                }
                else if (curSpaces.length === 1 && curSpaces[0] === targetSpace) {
                    clearStagePinIfUnpinned();
                    if (stageToggledPin &&
                        (0, hubWindowSpace_1.isValidSpaceId)(entry.state.origSpaceId) &&
                        targetSpace === entry.state.origSpaceId) {
                        entry.state.needsHomeAffinityCommit = true;
                        entry.state.lastStageSpaceId = targetSpace;
                    }
                }
            }
            else {
                entry.heldSpaceId = targetSpace;
                clearStagePinIfUnpinned();
            }
            return;
        }
        if (stageToggledPin && curSpaces.length > 1) {
            const hubDisp = resolveHubManagedDisplay(displays, curSpaces, [
                entry.heldSpaceId,
                entry.state.origSpaceId,
            ]);
            const active = resolveLiveDisplayActiveSpace(bridge, displays, hubDisp);
            if ((0, hubWindowSpace_1.isValidSpaceId)(active) &&
                (displays.length === 0 || (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, active))) {
                const res = commitOwnWindowToSingleSpace(win, bridge, wid, active, canSetAll);
                if (res.committed) {
                    entry.heldSpaceId = active;
                    entry.state.lastStageSpaceId = active;
                    entry.state.needsHomeAffinityCommit = false;
                    if (readAllWorkspaces(win) !== true) {
                        entry.state.didStageTogglePin = false;
                    }
                    if ((0, hubWindowSpace_1.isValidSpaceId)(entry.state.origSpaceId) &&
                        active !== entry.state.origSpaceId) {
                        entry.state.didStageMoveSpace = true;
                    }
                }
            }
        }
        else if (stageToggledPin && curSpaces.length === 1) {
            clearStagePinIfUnpinned();
            if ((0, hubWindowSpace_1.isValidSpaceId)(entry.state.origSpaceId) &&
                curSpaces[0] !== entry.state.origSpaceId) {
                entry.heldSpaceId = curSpaces[0];
                entry.state.lastStageSpaceId = curSpaces[0];
                entry.state.didStageMoveSpace = true;
                entry.state.needsHomeAffinityCommit = true;
            }
        }
    };
    /**
     * Atomically drops any stage-scoped `setVisibleOnAllWorkspaces` pin and,
     * when `allowSpaceRestore` is true and `origSpaceId` is a live user Desktop
     * Space, commits Hub's own window back to its pre-stage home Space via
     * `moveOwnWindowToSpace` (preserving user pre-pinned windows and settling any
     * residual multi-Space membership in place when `allowSpaceRestore` is false).
     */
    const restoreWindowWorkspaceAndSpace = (win, entryOrState, allowSpaceRestore) => {
        clearCrossSpaceTimers();
        if (!hubWindowAlive(win)) {
            return false;
        }
        const isEntry = entryOrState !== undefined &&
            'win' in entryOrState &&
            'state' in entryOrState;
        const state = isEntry ? entryOrState.state : entryOrState;
        const hadStagePin = isEntry
            ? Boolean(entryOrState.workspaceCarryPinned || entryOrState.allWorkspacesPinned)
            : false;
        const priorStageSpace = state?.lastStageSpaceId;
        const priorHeldSpace = isEntry
            ? (priorStageSpace ?? entryOrState.heldSpaceId)
            : priorStageSpace;
        if (isEntry) {
            entryOrState.pendingCrossSpaceSwap = undefined;
        }
        // Revert the workspace pin ONLY when Stage Mode itself toggled it, never
        // clearing an All Desktops pin enabled by the user before or mid-session.
        // Keep `didStageTogglePin` set until single-Space settle is confirmed when
        // `spaceBridge` is available so deferred or retried restores finish settling.
        const stageToggledPin = hadStagePin || state?.didStageTogglePin === true;
        const prePinned = state?.wasVisibleOnAllWorkspaces === true;
        const canSetAll = typeof win.setVisibleOnAllWorkspaces === 'function';
        const clearStagePinFlagIfRestored = () => {
            if (state && stageToggledPin && readAllWorkspaces(win) === prePinned) {
                state.didStageTogglePin = false;
            }
        };
        if (stageToggledPin) {
            const curPinned = readAllWorkspaces(win);
            if (curPinned !== prePinned || hadStagePin) {
                runProgrammaticBounds(() => {
                    applyAllWorkspacesBestEffort(win, prePinned);
                });
            }
            if (isEntry) {
                entryOrState.workspaceCarryPinned = false;
                entryOrState.allWorkspacesPinned = false;
            }
        }
        // Preserve both pre-stage and mid-session user-enabled All Desktops pins.
        const userPinnedNow = prePinned || (!stageToggledPin && readAllWorkspaces(win) === true);
        if (userPinnedNow) {
            clearStagePinFlagIfRestored();
            return false;
        }
        const stageMovedSpace = state?.didStageMoveSpace === true;
        const needsAffinityCommit = state?.needsHomeAffinityCommit === true;
        if (!stageMovedSpace && !stageToggledPin && !needsAffinityCommit) {
            return false;
        }
        const origSpace = state?.origSpaceId;
        const bridge = liveSpaceBridge();
        if (!bridge) {
            clearStagePinFlagIfRestored();
            return false;
        }
        const wid = (isEntry ? entryOrState.hubWindowId : undefined) ??
            resolveHubWindowId(win);
        if (wid === undefined) {
            clearStagePinFlagIfRestored();
            return false;
        }
        if (shouldDeferWindowRestore(win)) {
            return false;
        }
        const displays = bridge.getManagedSpaces();
        const curSpaces = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(wid));
        if (allowSpaceRestore &&
            (0, hubWindowSpace_1.isValidSpaceId)(origSpace) &&
            (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, origSpace)) {
            // Restore `origSpaceId` only when Stage moved Hub and Hub is still on the
            // exact single `lastStageSpaceId` where Stage placed it (or a live
            // stage-scoped pin was just cleared above), never yanking a window the
            // user manually moved to another Space in Mission Control.
            const stillOnStageSpace = (0, hubWindowSpace_1.isValidSpaceId)(priorStageSpace) &&
                curSpaces.length === 1 &&
                curSpaces[0] === priorStageSpace;
            const stagePinStillSettling = stageToggledPin &&
                (curSpaces.length > 1 ||
                    (curSpaces.length === 1 && curSpaces[0] !== origSpace));
            const needsHomeCommit = (stageMovedSpace &&
                stillOnStageSpace &&
                (priorStageSpace !== origSpace || needsAffinityCommit)) ||
                (!stageMovedSpace && needsAffinityCommit && stillOnStageSpace) ||
                stagePinStillSettling;
            if (!needsHomeCommit) {
                if (curSpaces.length === 1) {
                    clearStagePinFlagIfRestored();
                }
                return false;
            }
            const res = commitOwnWindowToSingleSpace(win, bridge, wid, origSpace, canSetAll && stageToggledPin);
            if (res.committed) {
                if (isEntry) {
                    entryOrState.heldSpaceId = origSpace;
                }
                if (state) {
                    state.lastStageSpaceId = origSpace;
                    state.didStageMoveSpace = false;
                    state.needsHomeAffinityCommit = false;
                }
                clearStagePinFlagIfRestored();
            }
            return res.committed;
        }
        // In-place unpin after a stage-scoped pin (manual Hub drag/resize, deleted
        // origSpace, or deferred exit): settle any residual stage-created
        // multi-Space leak without touching user-pinned windows or yanking Spaces.
        if (stageToggledPin) {
            if (curSpaces.length > 1) {
                const hubDisp = resolveHubManagedDisplay(displays, curSpaces, [
                    priorHeldSpace,
                    origSpace,
                ]);
                const activeSpace = resolveLiveDisplayActiveSpace(bridge, displays, hubDisp);
                const candidate = [activeSpace, priorHeldSpace, origSpace].find((id) => (0, hubWindowSpace_1.isValidSpaceId)(id) &&
                    (displays.length === 0 ||
                        (0, hubWindowSpace_1.lookupManagedSpaceType)(displays, id) === undefined ||
                        (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, id)) &&
                    (!hubDisp ||
                        (() => {
                            const cd = resolveManagedDisplayForSpace(displays, id);
                            return !cd || sameManagedDisplay(hubDisp, cd);
                        })()));
                if (candidate !== undefined) {
                    const res = commitOwnWindowToSingleSpace(win, bridge, wid, candidate, canSetAll);
                    if (res.committed) {
                        if (isEntry) {
                            entryOrState.heldSpaceId = candidate;
                        }
                        if (state) {
                            state.lastStageSpaceId = candidate;
                            state.needsHomeAffinityCommit = false;
                        }
                        clearStagePinFlagIfRestored();
                    }
                    return res.committed;
                }
            }
            else if (curSpaces.length === 1) {
                clearStagePinFlagIfRestored();
            }
        }
        return false;
    };
    const armCrossSpaceSafetyTimer = (entry, timeoutMs) => {
        clearCrossSpaceTimers();
        const boundedMs = Number.isFinite(timeoutMs) && timeoutMs > 0
            ? Math.min(Math.max(50, Math.round(timeoutMs)), 15000)
            : exports.FG_STAGE_CROSS_SPACE_CARRY_TIMEOUT_MS;
        const timer = setTimeout(() => {
            if (crossSpaceCarrySafetyTimer !== timer) {
                return;
            }
            crossSpaceCarrySafetyTimer = undefined;
            if (saved !== entry ||
                (!entry.workspaceCarryPinned &&
                    !entry.allWorkspacesPinned &&
                    !entry.pendingCrossSpaceSwap)) {
                return;
            }
            rebindEntrySpaceAfterCancelledSwap(entry);
        }, boundedMs);
        timer.unref?.();
        crossSpaceCarrySafetyTimer = timer;
    };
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
    const emitTransition = (win, nextState, sessionId, owner, exitReason, splitHeldReason, extra) => {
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
                    ...(extra?.disruptionReason !== undefined
                        ? { disruptionReason: extra.disruptionReason }
                        : {}),
                    ...(extra?.hubRestoredSilently !== undefined
                        ? { hubRestoredSilently: extra.hubRestoredSilently }
                        : {}),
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
            clearCrossSpaceTimers();
            if (saved?.win === win) {
                saved = undefined;
                tiledForSession = false;
            }
            if (deferredExitWindow === win) {
                deferredExitWindow = undefined;
            }
            hubDisruptedForSession = false;
            clearDeferredRestore(win);
            pendingOrigState.delete(win);
            unrestoredOrigState.delete(win);
            stageOrigMinSize.delete(win);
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
        const onHubManualBounds = () => {
            if (applyingProgrammaticBounds ||
                sessionWin !== win ||
                (stageState !== 'FG_TILED' && stageState !== 'BG_HELD') ||
                !saved ||
                saved.win !== win ||
                !didUserAdjustHubBounds(saved)) {
                return;
            }
            const curOwner = ownerRootConversationId;
            transitionUntiled(win, curOwner, false, {
                reason: exports.FG_STAGE_HUB_USER_DISRUPTED,
                preserveHubBounds: true,
            });
            try {
                opts.onWindowUntiled?.(win, curOwner, exports.FG_STAGE_HUB_USER_DISRUPTED);
            }
            catch {
                // Ignore observer errors during manual Hub move/resize handling.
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
                    remove('move', onHubManualBounds);
                    remove('resize', onHubManualBounds);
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
        win.on('move', onHubManualBounds);
        win.on('resize', onHubManualBounds);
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
            unrestoredOrigState.delete(win);
            stageOrigMinSize.delete(win);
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
            const stagedBounds = unrestoredOrigState.get(win)?.stagedBounds;
            pendingOrigState.delete(win);
            let keepTransient = false;
            try {
                if (orig) {
                    keepTransient = !applyVerifiedRestore(win, orig, stagedBounds);
                    const movedHome = restoreWindowWorkspaceAndSpace(win, orig, true);
                    if (movedHome && !orig.wasMaximized) {
                        const live = readLiveBounds(win);
                        if (live && !rectsWithinTolerance(live, orig.bounds, 2)) {
                            runProgrammaticBounds(() => {
                                win.setBounds(orig.bounds);
                            });
                        }
                    }
                }
                else {
                    unrestoredOrigState.delete(win);
                    releaseStageMinSize(win);
                }
            }
            catch {
                // Retain pre-stage `orig` if deferred restore failed while still at `stagedBounds`.
                if (orig && stagedBounds) {
                    unrestoredOrigState.set(win, { orig, stagedBounds });
                    keepTransient = true;
                }
                else {
                    releaseStageMinSize(win, orig?.minimumSize);
                }
            }
            finally {
                if (!keepTransient) {
                    opts.setTransientBounds?.(win, false);
                }
            }
        };
        deferredCleanups.set(win, cleanup);
        win.on('leave-full-screen', tryRestore);
        win.on('restore', tryRestore);
        win.on('show', tryRestore);
        win.on('closed', onClosed);
    };
    /**
     * Drops staged-bounds restore tracking when the user manually adjusted the
     * Hub window itself, keeping the user's current Hub bounds/state intact.
     */
    const preserveUserHubBounds = (win) => {
        const entry = saved;
        saved = undefined;
        tiledForSession = false;
        hubDisruptedForSession = true;
        const targetWin = entry?.win ?? win;
        // Drop any stage-scoped pin and settle single-Space membership in place
        // without yanking a user-adjusted Hub window back to `origSpaceId`.
        restoreWindowWorkspaceAndSpace(targetWin, entry, false);
        clearDeferredRestore(targetWin);
        pendingOrigState.delete(targetWin);
        unrestoredOrigState.delete(targetWin);
        const origMin = stageOrigMinSize.get(targetWin) ?? entry?.state.minimumSize;
        if (origMin && hubWindowAlive(targetWin)) {
            const cur = readLiveBounds(targetWin);
            if (!cur || cur.width >= origMin[0]) {
                releaseStageMinSize(targetWin, origMin);
            }
            // If user dragged Hub narrower than `origMin[0]` mid-session, preserve
            // their width while held and restore `origMin` when exiting to `IDLE`.
        }
        try {
            opts.setTransientBounds?.(targetWin, false);
        }
        catch {
            // Best-effort transient-bounds release.
        }
    };
    const restoreSavedBounds = (fallbackWin, allowSpaceRestore = true) => {
        clearCrossSpaceTimers();
        const entry = saved;
        saved = undefined;
        tiledForSession = false;
        if (!entry) {
            // If a prior target-disrupted untile left `fallbackWin` physically stuck
            // at its staged left-slot bounds (e.g. a transient WM/setBounds failure),
            // retry restoring true pre-stage `origBounds` instead of leaving Hub shrunk.
            if (fallbackWin &&
                !hubDisruptedForSession &&
                hubWindowAlive(fallbackWin) &&
                !shouldDeferWindowRestore(fallbackWin)) {
                const lingering = unrestoredOrigState.get(fallbackWin);
                const orig = lingering
                    ? consumeUnrestoredOrigIfStillStaged(fallbackWin)
                    : undefined;
                if (orig && lingering) {
                    let restored = false;
                    try {
                        restored = applyVerifiedRestore(fallbackWin, orig, lingering.stagedBounds);
                        restoreWindowWorkspaceAndSpace(fallbackWin, orig, allowSpaceRestore);
                    }
                    catch {
                        restored = false;
                    }
                    if (restored) {
                        opts.setTransientBounds?.(fallbackWin, false);
                        return true;
                    }
                }
            }
            return false;
        }
        if (!hubWindowAlive(entry.win)) {
            clearDeferredRestore(entry.win);
            pendingOrigState.delete(entry.win);
            unrestoredOrigState.delete(entry.win);
            stageOrigMinSize.delete(entry.win);
            opts.setTransientBounds?.(entry.win, false);
            return false;
        }
        let keepTransient = false;
        let restoredNow = false;
        try {
            if (shouldDeferWindowRestore(entry.win)) {
                // Drop any stage-scoped all-workspaces pin immediately while deferring
                // bounds and home-Space restore until leave-full-screen/restore/show.
                restoreWindowWorkspaceAndSpace(entry.win, entry, false);
                // Window cannot be resized while full-screen, minimized, or hidden
                // (setBounds/maximize can unhide a hidden window): keep
                // transient-bounds protection armed until restore, show, or
                // leave-full-screen restores pre-stage bounds (or re-enter picks up).
                pendingOrigState.set(entry.win, entry.state);
                if (entry.stagedBounds) {
                    unrestoredOrigState.set(entry.win, {
                        orig: entry.state,
                        stagedBounds: cloneRect(entry.stagedBounds),
                    });
                }
                scheduleDeferredRestore(entry.win);
                keepTransient = true;
                return false;
            }
            clearDeferredRestore(entry.win);
            pendingOrigState.delete(entry.win);
            restoredNow = applyVerifiedRestore(entry.win, entry.state, entry.stagedBounds);
            const movedHome = restoreWindowWorkspaceAndSpace(entry.win, entry, allowSpaceRestore);
            if (movedHome && restoredNow && !entry.state.wasMaximized) {
                const afterMove = readLiveBounds(entry.win);
                if (afterMove &&
                    !rectsWithinTolerance(afterMove, entry.state.bounds, 2)) {
                    runProgrammaticBounds(() => {
                        entry.win.setBounds(entry.state.bounds);
                    });
                }
            }
            keepTransient = !restoredNow;
        }
        catch {
            restoreWindowWorkspaceAndSpace(entry.win, entry, allowSpaceRestore);
            // Never discard true pre-stage `origBounds` if `setBounds` failed while
            // Hub is still physically stuck at its staged left-slot bounds.
            if (entry.stagedBounds) {
                const cur = readLiveBounds(entry.win);
                if (!cur || rectsWithinTolerance(cur, entry.stagedBounds)) {
                    unrestoredOrigState.set(entry.win, {
                        orig: entry.state,
                        stagedBounds: cloneRect(entry.stagedBounds),
                    });
                    keepTransient = true;
                }
                else {
                    unrestoredOrigState.delete(entry.win);
                    releaseStageMinSize(entry.win, entry.state.minimumSize);
                }
            }
            else {
                releaseStageMinSize(entry.win, entry.state.minimumSize);
            }
        }
        finally {
            if (!keepTransient) {
                opts.setTransientBounds?.(entry.win, false);
            }
        }
        return restoredNow;
    };
    const focusStageWindow = (win) => {
        if (!win || !hubWindowAlive(win)) {
            return;
        }
        try {
            if (opts.focusWindow) {
                opts.focusWindow(win);
                return;
            }
            if (win.isMinimized()) {
                win.restore?.();
                if (!hubWindowAlive(win)) {
                    return;
                }
            }
            win.show?.();
            if (!hubWindowAlive(win)) {
                return;
            }
            win.focus?.();
        }
        catch {
            // Never let a focus failure interrupt stage teardown or transition state.
        }
    };
    const setUserExitFocusDeferred = (deferred) => {
        if (deferred) {
            userExitFocusDeferred = true;
            const curWin = sessionWin ?? saved?.win;
            if (curWin && hubWindowAlive(curWin) && !deferredExitWindow) {
                deferredExitWindow = curWin;
            }
            return;
        }
        userExitFocusDeferred = false;
        deferredExitWindow = undefined;
    };
    const flushUserExitFocus = (shouldFocus) => {
        const targetWin = deferredExitWindow;
        deferredExitWindow = undefined;
        userExitFocusDeferred = false;
        if (shouldFocus && targetWin && stageState === 'IDLE') {
            focusStageWindow(targetWin);
        }
    };
    const exit = (reason) => {
        const prevWin = sessionWin ?? saved?.win;
        const wasHeld = stageState !== 'IDLE';
        const hadSaved = saved !== undefined;
        const closedSessionId = stagedSessionId;
        const exitReason = sanitizeExitReason(reason);
        clearSessionWindow();
        restoreSavedBounds(prevWin);
        if (prevWin &&
            stageOrigMinSize.has(prevWin) &&
            !pendingOrigState.has(prevWin) &&
            !unrestoredOrigState.has(prevWin)) {
            releaseStageMinSize(prevWin);
        }
        hubDisruptedForSession = false;
        if (wasHeld) {
            emitTransition(prevWin, 'IDLE', closedSessionId, undefined, exitReason, exitReason);
        }
        if ((wasHeld || hadSaved) && prevWin && hubWindowAlive(prevWin)) {
            if (userExitFocusDeferred) {
                if (!deferredExitWindow || exitReason === 'user_exit') {
                    deferredExitWindow = prevWin;
                }
            }
            else if (exitReason === 'user_exit') {
                focusStageWindow(prevWin);
            }
        }
    };
    const transitionUntiled = (win, owner, wasIdle, untileOpts) => {
        let hubRestoredSilently = false;
        if (untileOpts?.preserveHubBounds) {
            preserveUserHubBounds(win);
        }
        else {
            hubRestoredSilently = restoreSavedBounds(win);
        }
        attachSessionWindow(win);
        emitTransition(win, 'FG_UNTILED', stagedSessionId, owner, undefined, wasIdle ? 'enter' : 'untiled', untileOpts?.reason !== undefined || hubRestoredSilently
            ? {
                ...(untileOpts?.reason !== undefined
                    ? { disruptionReason: untileOpts.reason }
                    : {}),
                hubRestoredSilently,
            }
            : undefined);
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
        const reason = typeof markOpts?.reason === 'string' && markOpts.reason.trim().length > 0
            ? markOpts.reason.trim()
            : undefined;
        // Critical Hub-bounds invariant: `preserveCurrentHubBounds` applies ONLY
        // when the user actually moved, resized, minimized, or fullscreened the
        // Hub window itself — never on a target-window disruption while Hub is
        // still sitting at its staged left-slot bounds.
        const hubSelfDisrupted = (isHubSelfDisruptionReason(reason) &&
            markOpts?.preserveCurrentHubBounds !== false) ||
            (markOpts?.preserveCurrentHubBounds === true &&
                reason !== exports.FG_STAGE_TARGET_USER_DISRUPTED &&
                saved !== undefined &&
                saved.win === win &&
                didUserAdjustHubBounds(saved));
        transitionUntiled(win, nextOwner, wasIdle, {
            ...(reason !== undefined ? { reason } : {}),
            preserveHubBounds: hubSelfDisrupted,
        });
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
        const wasHeld = stageState === 'BG_HELD';
        const wasUntiled = stageState === 'FG_UNTILED';
        const wasIdle = stageState === 'IDLE';
        let raisedOnEntry = false;
        // Capture any inherited armed cross-Space swap on a live `BG_HELD` slot
        // BEFORE mutating flags so every early-failure exit atomically cancels
        // `crossSpaceCarrySafetyTimer`, drops any stage-scoped pin, rebinds the
        // held window's single-Space affinity, and preserves held `stagedBounds`.
        const heldSameWin = wasHeld && tiledForSession && saved?.win === win ? saved : undefined;
        const inheritedSwap = heldSameWin?.pendingCrossSpaceSwap;
        const hadInheritedArmedSwap = Boolean(heldSameWin &&
            (inheritedSwap !== undefined ||
                heldSameWin.workspaceCarryPinned ||
                heldSameWin.allWorkspacesPinned));
        const inheritedRollbackSpaceId = inheritedSwap?.rollbackSpaceId ??
            heldSameWin?.heldSpaceId ??
            heldSameWin?.state.origSpaceId ??
            inheritedSwap?.origSpaceId;
        const explicitCrossPlan = !heldOnly ? enterOpts?.crossSpacePlan : undefined;
        const effectiveCrossPlan = explicitCrossPlan ??
            (!heldOnly && inheritedSwap
                ? {
                    ...((heldSameWin?.state.origSpaceId ??
                        inheritedSwap.origSpaceId) !== undefined
                        ? {
                            origSpaceId: heldSameWin?.state.origSpaceId ?? inheritedSwap.origSpaceId,
                        }
                        : {}),
                    ...(inheritedSwap.targetSpaceId !== undefined
                        ? { targetSpaceId: inheritedSwap.targetSpaceId }
                        : {}),
                }
                : undefined);
        const hasCrossSpaceHandoff = !heldOnly &&
            (hadInheritedArmedSwap ||
                (effectiveCrossPlan !== undefined &&
                    ((0, hubWindowSpace_1.isValidSpaceId)(effectiveCrossPlan.targetSpaceId) ||
                        (0, hubWindowSpace_1.isValidSpaceId)(effectiveCrossPlan.origSpaceId))));
        const rollbackHeldCrossSpaceAttempt = (heldEntry) => {
            rebindEntrySpaceAfterCancelledSwap(heldEntry, inheritedRollbackSpaceId);
            if (heldEntry.stagedBounds && !shouldDeferWindowRestore(heldEntry.win)) {
                const live = readLiveBounds(heldEntry.win);
                if (!live || !rectsWithinTolerance(live, heldEntry.stagedBounds, 2)) {
                    runProgrammaticBounds(() => {
                        try {
                            heldEntry.win.setBounds(cloneRect(heldEntry.stagedBounds));
                        }
                        catch {
                            // Best-effort held stagedBounds preservation.
                        }
                    });
                }
            }
            return { hubFullscreen: false, hubUnavailable: true };
        };
        let directMovedForEntry;
        const failEnterToUntiled = (hubFullscreen) => {
            if (saved?.win === win) {
                rebindEntrySpaceAfterCancelledSwap(saved, directMovedForEntry?.rollbackSpaceId ?? inheritedRollbackSpaceId);
            }
            else {
                clearCrossSpaceTimers();
            }
            transitionUntiled(win, nextOwner, wasIdle);
            return { hubFullscreen };
        };
        if (wasIdle) {
            stagedSessionId = ++nextStagedSessionId;
        }
        const nextOwner = sanitizeOwnerRoot(enterOpts?.ownerRootConversationId) ??
            ownerRootConversationId;
        if (hubDisruptedForSession) {
            clearCrossSpaceTimers();
            // User manually moved/resized Hub during this session: never re-shrink
            // or overwrite their chosen Hub bounds until the session exits to IDLE.
            attachSessionWindow(win);
            emitTransition(win, 'FG_UNTILED', stagedSessionId, nextOwner, undefined, 'untiled', {
                disruptionReason: exports.FG_STAGE_HUB_USER_DISRUPTED,
                hubRestoredSilently: false,
            });
            return { hubFullscreen: false };
        }
        if (isHubWindowFullscreen(win)) {
            return failEnterToUntiled(true);
        }
        try {
            if (win.isMinimized() || win.isVisible?.() === false) {
                return failEnterToUntiled(false);
            }
        }
        catch {
            return failEnterToUntiled(false);
        }
        const resolvedWA = resolveWorkArea(win);
        const workArea = resolvedWA.workArea;
        if (!workArea ||
            !Number.isFinite(workArea.width) ||
            !Number.isFinite(workArea.height) ||
            workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
            workArea.height < 100) {
            if (heldSameWin && hasCrossSpaceHandoff) {
                return rollbackHeldCrossSpaceAttempt(heldSameWin);
            }
            return failEnterToUntiled(false);
        }
        if (heldOnly && !tiledForSession) {
            return failEnterToUntiled(false);
        }
        if (!tiledForSession) {
            clearCrossSpaceTimers();
            clearDeferredRestore(win);
            let preservedForFailure;
            let mutatedInitialState;
            let prePinnedSnapshot;
            let entryHubWindowId;
            let entryOrigSpaceId;
            try {
                const pending = pendingOrigState.get(win);
                pendingOrigState.delete(win);
                const lingeringEntry = unrestoredOrigState.get(win);
                const unrestored = pending
                    ? undefined
                    : consumeUnrestoredOrigIfStillStaged(win);
                const preserved = pending ?? unrestored;
                if (preserved && lingeringEntry) {
                    preservedForFailure = lingeringEntry;
                }
                unrestoredOrigState.delete(win);
                entryHubWindowId = resolveHubWindowId(win);
                const hubDisplayId = resolveHubDisplayId(win);
                prePinnedSnapshot =
                    preserved?.wasVisibleOnAllWorkspaces ?? readAllWorkspaces(win);
                const resolvedSpace = resolveWindowSpaceId(entryHubWindowId);
                entryOrigSpaceId =
                    preserved?.origSpaceId ??
                        ((0, hubWindowSpace_1.isValidSpaceId)(effectiveCrossPlan?.origSpaceId)
                            ? effectiveCrossPlan.origSpaceId
                            : resolvedSpace);
                const origDisplayId = preserved?.origDisplayId ?? hubDisplayId;
                const currentlyMaximized = win.isMaximized?.() === true;
                // Read and validate normal/live bounds plus any explicit crossSpacePlan
                // BEFORE unmaximize(), setMinimumSize(), setBounds(), or
                // setTransientBounds(true) so a rejected/unavailable cross-Space move
                // never leaves Hub shrunk, unmaximized, or missing original bounds.
                const normal = !preserved && currentlyMaximized
                    ? win.getNormalBounds?.()
                    : undefined;
                const preOrigBounds = !preserved && !currentlyMaximized
                    ? isValidRect(normal)
                        ? normal
                        : win.getBounds()
                    : normal;
                if (!preserved && !currentlyMaximized && !isValidRect(preOrigBounds)) {
                    throw new Error('invalid_orig_bounds');
                }
                let heldSpaceId = preserved?.lastStageSpaceId ?? entryOrigSpaceId;
                let didStageMoveSpace = preserved?.didStageMoveSpace === true;
                const planTargetSpace = effectiveCrossPlan?.targetSpaceId;
                const userPinnedAtEntry = prePinnedSnapshot === true || readAllWorkspaces(win) === true;
                if ((0, hubWindowSpace_1.isValidSpaceId)(planTargetSpace) &&
                    planTargetSpace !== entryOrigSpaceId &&
                    !userPinnedAtEntry) {
                    const bridge = liveSpaceBridge();
                    const displays = bridge?.getManagedSpaces() ?? [];
                    const origDisp = resolveManagedDisplayForSpace(displays, entryOrigSpaceId);
                    const planDisp = resolveManagedDisplayForSpace(displays, planTargetSpace);
                    if (!bridge ||
                        entryHubWindowId === undefined ||
                        !(0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, planTargetSpace) ||
                        (origDisp !== undefined &&
                            planDisp !== undefined &&
                            !sameManagedDisplay(origDisp, planDisp))) {
                        throw new Error('cross_space_move_unavailable');
                    }
                    const committed = commitOwnWindowToSingleSpace(win, bridge, entryHubWindowId, planTargetSpace, false);
                    if (!committed.committed) {
                        throw new Error('cross_space_move_failed');
                    }
                    directMovedForEntry = {
                        wid: entryHubWindowId,
                        ...(entryOrigSpaceId !== undefined
                            ? { rollbackSpaceId: entryOrigSpaceId }
                            : {}),
                    };
                    heldSpaceId = planTargetSpace;
                    didStageMoveSpace = true;
                }
                opts.setTransientBounds?.(win, true);
                const layout = fgStageLayout(workArea, gap, ratio, minHubWidth);
                const origMinSize = preserved?.minimumSize ??
                    stageOrigMinSize.get(win) ??
                    readMinimumSize(win);
                const loweredMinSize = allowDynamicFlex &&
                    origMinSize !== undefined &&
                    origMinSize[0] > minHubWidth &&
                    typeof win.setMinimumSize === 'function';
                const state = runProgrammaticBounds(() => {
                    const rawOrigBounds = isValidRect(preOrigBounds)
                        ? preOrigBounds
                        : (() => {
                            if (currentlyMaximized) {
                                win.unmaximize?.();
                            }
                            return win.getBounds();
                        })();
                    if (!preserved && !isValidRect(rawOrigBounds)) {
                        if (currentlyMaximized) {
                            try {
                                win.maximize?.();
                            }
                            catch {
                                // Best-effort maximize rollback on invalid bounds.
                            }
                        }
                        throw new Error('invalid_orig_bounds');
                    }
                    const captured = preserved
                        ? {
                            ...preserved,
                            ...(origMinSize !== undefined
                                ? { minimumSize: origMinSize }
                                : {}),
                            ...(prePinnedSnapshot !== undefined &&
                                preserved.wasVisibleOnAllWorkspaces === undefined
                                ? { wasVisibleOnAllWorkspaces: prePinnedSnapshot }
                                : {}),
                            ...(entryOrigSpaceId !== undefined &&
                                preserved.origSpaceId === undefined
                                ? { origSpaceId: entryOrigSpaceId }
                                : {}),
                            ...(origDisplayId !== undefined &&
                                preserved.origDisplayId === undefined
                                ? { origDisplayId }
                                : {}),
                            ...(didStageMoveSpace ? { didStageMoveSpace: true } : {}),
                            ...(didStageMoveSpace && heldSpaceId !== undefined
                                ? { lastStageSpaceId: heldSpaceId }
                                : {}),
                        }
                        : {
                            bounds: cloneRect(rawOrigBounds),
                            wasMaximized: currentlyMaximized,
                            ...(origMinSize !== undefined
                                ? { minimumSize: origMinSize }
                                : {}),
                            ...(prePinnedSnapshot !== undefined
                                ? { wasVisibleOnAllWorkspaces: prePinnedSnapshot }
                                : {}),
                            ...(entryOrigSpaceId !== undefined
                                ? { origSpaceId: entryOrigSpaceId }
                                : {}),
                            ...(origDisplayId !== undefined ? { origDisplayId } : {}),
                            ...(didStageMoveSpace ? { didStageMoveSpace: true } : {}),
                            ...(didStageMoveSpace && heldSpaceId !== undefined
                                ? { lastStageSpaceId: heldSpaceId }
                                : {}),
                        };
                    mutatedInitialState = captured;
                    if (currentlyMaximized && isValidRect(preOrigBounds)) {
                        win.unmaximize?.();
                    }
                    if (loweredMinSize && origMinSize) {
                        stageOrigMinSize.set(win, origMinSize);
                        win.setMinimumSize(minHubWidth, origMinSize[1]);
                    }
                    win.setBounds(layout.hub);
                    return captured;
                });
                const actualTiled = readLiveBounds(win);
                const stagedBounds = cloneRect(actualTiled ?? layout.hub);
                const stagedDisplayId = resolveHubDisplayId(win) ?? hubDisplayId;
                saved = {
                    win,
                    state,
                    stagedBounds,
                    stagedWorkArea: cloneRect(workArea),
                    ...(resolvedWA.fromWindow ? { stagedWorkAreaFromWindow: true } : {}),
                    ...(stagedDisplayId !== undefined ? { stagedDisplayId } : {}),
                    ...(stagedDisplayId !== undefined
                        ? { hubDisplayId: stagedDisplayId }
                        : {}),
                    ...(entryHubWindowId !== undefined
                        ? { hubWindowId: entryHubWindowId }
                        : {}),
                    ...(heldSpaceId !== undefined ? { heldSpaceId } : {}),
                    ...(directMovedForEntry !== undefined
                        ? {
                            pendingCrossSpaceSwap: {
                                ...(directMovedForEntry.rollbackSpaceId !== undefined
                                    ? { rollbackSpaceId: directMovedForEntry.rollbackSpaceId }
                                    : {}),
                                ...((0, hubWindowSpace_1.isValidSpaceId)(planTargetSpace)
                                    ? { targetSpaceId: planTargetSpace }
                                    : {}),
                                ...(entryOrigSpaceId !== undefined
                                    ? { origSpaceId: entryOrigSpaceId }
                                    : {}),
                                directMoved: true,
                            },
                        }
                        : {}),
                };
                raiseHubWindowZOrder(win);
                raisedOnEntry = true;
                tiledForSession = true;
            }
            catch {
                clearCrossSpaceTimers();
                const rollbackSpace = directMovedForEntry?.rollbackSpaceId;
                const rollbackWid = directMovedForEntry?.wid;
                if (directMovedForEntry !== undefined &&
                    prePinnedSnapshot !== true &&
                    rollbackWid !== undefined &&
                    (0, hubWindowSpace_1.isValidSpaceId)(rollbackSpace)) {
                    const bridge = liveSpaceBridge();
                    if (bridge &&
                        (0, hubWindowSpace_1.isLiveUserDesktopSpace)(bridge.getManagedSpaces(), rollbackSpace)) {
                        commitOwnWindowToSingleSpace(win, bridge, rollbackWid, rollbackSpace, false);
                    }
                }
                directMovedForEntry = undefined;
                let keepTransientAfterFailure = false;
                if (preservedForFailure) {
                    unrestoredOrigState.set(win, preservedForFailure);
                    keepTransientAfterFailure = true;
                }
                else if (mutatedInitialState) {
                    try {
                        const restored = applyVerifiedRestore(win, mutatedInitialState, undefined);
                        keepTransientAfterFailure = !restored;
                    }
                    catch {
                        releaseStageMinSize(win, mutatedInitialState.minimumSize);
                    }
                    if (!keepTransientAfterFailure) {
                        opts.setTransientBounds?.(win, false);
                    }
                }
                else {
                    releaseStageMinSize(win);
                    opts.setTransientBounds?.(win, false);
                }
                saved = undefined;
                tiledForSession = false;
                transitionUntiled(win, nextOwner, wasIdle);
                return { hubFullscreen: false };
            }
        }
        else if (heldSameWin && hasCrossSpaceHandoff) {
            // Execute or settle an armed cross-Space swap from a live `BG_HELD` slot
            // BEFORE reading final bounds, rolling back timers, pins, single-Space
            // affinity, and held `stagedBounds` atomically on any failure.
            const planTargetSpace = effectiveCrossPlan?.targetSpaceId;
            const hadHeldStagePin = Boolean(heldSameWin.workspaceCarryPinned ||
                heldSameWin.allWorkspacesPinned ||
                heldSameWin.state.didStageTogglePin);
            const userPinned = heldSameWin.state.wasVisibleOnAllWorkspaces === true ||
                (!hadHeldStagePin && readAllWorkspaces(win) === true);
            if ((0, hubWindowSpace_1.isValidSpaceId)(planTargetSpace) && !userPinned) {
                const bridge = liveSpaceBridge();
                const wid = heldSameWin.hubWindowId ?? resolveHubWindowId(win);
                const canSetAll = typeof win.setVisibleOnAllWorkspaces === 'function';
                const displays = bridge?.getManagedSpaces() ?? [];
                const heldDisp = resolveManagedDisplayForSpace(displays, heldSameWin.heldSpaceId ?? heldSameWin.state.origSpaceId);
                const planDisp = resolveManagedDisplayForSpace(displays, planTargetSpace);
                if (!bridge ||
                    wid === undefined ||
                    !(0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, planTargetSpace) ||
                    (heldDisp !== undefined &&
                        planDisp !== undefined &&
                        !sameManagedDisplay(heldDisp, planDisp))) {
                    return rollbackHeldCrossSpaceAttempt(heldSameWin);
                }
                if (hadHeldStagePin) {
                    const unpinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
                    if (!unpinned && readAllWorkspaces(win) === true) {
                        return rollbackHeldCrossSpaceAttempt(heldSameWin);
                    }
                }
                const committed = commitOwnWindowToSingleSpace(win, bridge, wid, planTargetSpace, canSetAll && hadHeldStagePin);
                if (!committed.committed) {
                    return rollbackHeldCrossSpaceAttempt(heldSameWin);
                }
                if (hadHeldStagePin && readAllWorkspaces(win) !== true) {
                    heldSameWin.state.didStageTogglePin = false;
                }
                directMovedForEntry = {
                    wid,
                    ...(inheritedRollbackSpaceId !== undefined
                        ? { rollbackSpaceId: inheritedRollbackSpaceId }
                        : {}),
                };
                heldSameWin.hubWindowId = wid;
                heldSameWin.heldSpaceId = planTargetSpace;
                heldSameWin.state.lastStageSpaceId = planTargetSpace;
                heldSameWin.state.needsHomeAffinityCommit = false;
                if (heldSameWin.state.origSpaceId === undefined ||
                    planTargetSpace !== heldSameWin.state.origSpaceId ||
                    inheritedRollbackSpaceId !== planTargetSpace) {
                    heldSameWin.state.didStageMoveSpace = true;
                }
                heldSameWin.workspaceCarryPinned = false;
                heldSameWin.allWorkspacesPinned = false;
                heldSameWin.pendingCrossSpaceSwap = {
                    ...(inheritedRollbackSpaceId !== undefined
                        ? { rollbackSpaceId: inheritedRollbackSpaceId }
                        : {}),
                    targetSpaceId: planTargetSpace,
                    ...(heldSameWin.state.origSpaceId !== undefined
                        ? { origSpaceId: heldSameWin.state.origSpaceId }
                        : {}),
                    directMoved: true,
                };
            }
        }
        let hubRight;
        try {
            const actual = (saved?.win ?? win).getBounds();
            if (!Number.isFinite(actual.x) ||
                !Number.isFinite(actual.y) ||
                !Number.isFinite(actual.width) ||
                !Number.isFinite(actual.height) ||
                actual.width <= 0 ||
                actual.height <= 0) {
                if (heldSameWin && hasCrossSpaceHandoff) {
                    return rollbackHeldCrossSpaceAttempt(heldSameWin);
                }
                return failEnterToUntiled(false);
            }
            hubRight = Math.round(actual.x + actual.width);
            if (!Number.isFinite(hubRight)) {
                if (heldSameWin && hasCrossSpaceHandoff) {
                    return rollbackHeldCrossSpaceAttempt(heldSameWin);
                }
                return failEnterToUntiled(false);
            }
            if (raisedOnEntry) {
                // Guard only the initial programmatic tile against window-manager
                // rejection/clamping; repeat `enter()` calls (heartbeats, flex acks,
                // app switches) must never unmaximize a window the user maximized
                // mid-session.
                const workMinX = Number.isFinite(workArea.x)
                    ? Math.round(workArea.x)
                    : 0;
                const workMaxX = workMinX + Math.round(workArea.width);
                const effGap = effectiveStageGap(workArea.width, gap);
                if (Math.round(actual.x) < workMinX - exports.FG_STAGE_HUB_BOUNDS_TOLERANCE_PT ||
                    hubRight + effGap > workMaxX - FG_STAGE_MIN_APP_SLOT_WIDTH_PT) {
                    return failEnterToUntiled(false);
                }
            }
        }
        catch {
            if (heldSameWin && hasCrossSpaceHandoff) {
                return rollbackHeldCrossSpaceAttempt(heldSameWin);
            }
            return failEnterToUntiled(false);
        }
        // Commit completion of a direct cross-Space `BG_HELD -> FG_TILED` swap now
        // that bounds and single-Space binding both succeeded; if only an unpinned
        // carry was inherited (awaiting `colocateToActiveSpace`), keep its safety
        // timer live until `colocateToActiveSpace()` or `exit()` settles it.
        if (directMovedForEntry && saved && !heldSameWin) {
            saved.pendingCrossSpaceSwap = undefined;
        }
        if (heldSameWin && directMovedForEntry) {
            clearCrossSpaceTimers();
            heldSameWin.pendingCrossSpaceSwap = undefined;
            if (heldSameWin.stagedBounds) {
                const live = readLiveBounds(win);
                if (live && !rectsWithinTolerance(live, heldSameWin.stagedBounds, 2)) {
                    runProgrammaticBounds(() => {
                        win.setBounds(cloneRect(heldSameWin.stagedBounds));
                    });
                    const settled = readLiveBounds(win);
                    if (settled) {
                        hubRight = Math.round(settled.x + settled.width);
                    }
                }
            }
        }
        const nextState = heldOnly ? 'BG_HELD' : 'FG_TILED';
        if (!raisedOnEntry &&
            nextState === 'FG_TILED' &&
            tiledForSession &&
            (wasHeld ||
                enterOpts?.raiseZOrder === true ||
                directMovedForEntry !== undefined)) {
            // Re-raise Hub's left pane without calling focus() on active re-entry
            // from passive `BG_HELD`, cross-Space swap, or staged target-app switch
            // so background windows never stay over Hub or above the Stage backdrop.
            raiseHubWindowZOrder(win);
        }
        if (wasUntiled && nextState === 'FG_TILED') {
            // Bump across FG_UNTILED -> FG_TILED so baseline AUIT builds that mark
            // FG_UNTILED sessions released never silently drop the new FG_TILED
            // transition and trap Hub at 38% without an Exit split chip.
            stagedSessionId = ++nextStagedSessionId;
        }
        attachSessionWindow(win);
        emitTransition(win, nextState, stagedSessionId, nextOwner, undefined, wasIdle || wasUntiled ? 'enter' : heldOnly ? 'hold' : 'active');
        const liveHubWindowId = resolveHubWindowId(win);
        const hubWindowId = liveHubWindowId ?? saved?.hubWindowId;
        const liveDisplayId = resolveHubDisplayId(win);
        if (saved && saved.win === win) {
            if (liveHubWindowId !== undefined) {
                saved.hubWindowId = liveHubWindowId;
            }
            if (liveDisplayId !== undefined) {
                saved.hubDisplayId = liveDisplayId;
            }
            if (liveDisplayId !== undefined &&
                saved.stagedDisplayId !== liveDisplayId &&
                opts.getWorkAreaForDisplayId &&
                (saved.stagedDisplayId === undefined ||
                    !isValidRect(opts.getWorkAreaForDisplayId(saved.stagedDisplayId)))) {
                // Refresh `stagedDisplayId` once the prior display ID disappears, but
                // keep `stagedWorkArea` pinned to the frame `stagedBounds` was computed
                // for unless the replacement work area has matching geometry (avoiding
                // misclassifying an OS height/width clamp on a smaller fallback display
                // as a user resize before `flexForTargetWidth` / `resetFlex` re-anchors).
                saved.stagedDisplayId = liveDisplayId;
                if (saved.stagedWorkArea &&
                    rectsWithinTolerance(workArea, saved.stagedWorkArea, 2)) {
                    saved.stagedWorkArea = cloneRect(workArea);
                    saved.stagedWorkAreaFromWindow = resolvedWA.fromWindow
                        ? true
                        : undefined;
                }
            }
        }
        const hubDisplayId = liveDisplayId ?? saved?.stagedDisplayId ?? saved?.hubDisplayId;
        const rawReportedWA = resolvedWA.fromWindow
            ? (saved?.stagedWorkArea ?? workArea)
            : undefined;
        const hubWorkArea = rawReportedWA
            ? {
                x: Math.round(rawReportedWA.x),
                y: Math.round(rawReportedWA.y),
                width: Math.round(rawReportedWA.width),
                height: Math.round(rawReportedWA.height),
            }
            : undefined;
        return {
            hubFullscreen: false,
            hubRight,
            ...(hubWorkArea !== undefined ? { hubWorkArea } : {}),
            ...(hubDisplayId !== undefined ? { hubDisplayId } : {}),
            ...(hubWindowId !== undefined ? { hubWindowId } : {}),
        };
    };
    const raiseZOrder = (raiseOpts) => {
        if (!tiledForSession ||
            hubDisruptedForSession ||
            stageState !== 'FG_TILED' ||
            !saved ||
            !hubWindowAlive(saved.win) ||
            shouldDeferWindowRestore(saved.win)) {
            return false;
        }
        if (raiseOpts?.expiresAtMs !== undefined) {
            const nowMs = raiseOpts.nowMs ?? Date.now();
            if (!Number.isFinite(raiseOpts.expiresAtMs) ||
                !Number.isFinite(nowMs) ||
                nowMs > raiseOpts.expiresAtMs) {
                return false;
            }
        }
        if (raiseOpts?.hubWindowId !== undefined &&
            (!Number.isSafeInteger(raiseOpts.hubWindowId) ||
                raiseOpts.hubWindowId <= 0 ||
                raiseOpts.hubWindowId > 4294967295)) {
            return false;
        }
        // Strict fail-closed match whenever either side supplies a window ID (e.g.
        // `fg_stage_colocate`), while still permitting no-arg internal raises on
        // windows/platforms without a macOS `CGWindowID`.
        const stagedHubWindowId = resolveHubWindowId(saved.win);
        if (raiseOpts?.hubWindowId !== stagedHubWindowId) {
            return false;
        }
        raiseHubWindowZOrder(saved.win);
        return true;
    };
    const armCrossSpaceCarry = (req) => {
        if (!tiledForSession ||
            hubDisruptedForSession ||
            (stageState !== 'FG_TILED' && stageState !== 'BG_HELD') ||
            !saved ||
            !hubWindowAlive(saved.win) ||
            shouldDeferWindowRestore(saved.win)) {
            return false;
        }
        const entry = saved;
        const win = entry.win;
        if (typeof win.setVisibleOnAllWorkspaces !== 'function') {
            return false;
        }
        // Capture pre-stage workspace visibility & home Space once without ever
        // overwriting original session state.
        if (entry.state.wasVisibleOnAllWorkspaces === undefined) {
            const cur = readAllWorkspaces(win);
            if (cur !== undefined) {
                entry.state = { ...entry.state, wasVisibleOnAllWorkspaces: cur };
            }
        }
        if (entry.state.origSpaceId === undefined) {
            const hubWid = entry.hubWindowId ?? resolveHubWindowId(win);
            if (hubWid !== undefined) {
                entry.hubWindowId = hubWid;
            }
            const origSpaceId = resolveWindowSpaceId(hubWid);
            if (origSpaceId !== undefined) {
                entry.state = { ...entry.state, origSpaceId };
                if (entry.heldSpaceId === undefined) {
                    entry.heldSpaceId = origSpaceId;
                }
            }
        }
        const hasStagePin = Boolean(entry.workspaceCarryPinned ||
            entry.allWorkspacesPinned ||
            entry.state.didStageTogglePin);
        if (entry.state.wasVisibleOnAllWorkspaces === true ||
            (!hasStagePin && readAllWorkspaces(win) === true)) {
            return true;
        }
        const plannedTarget = (0, hubWindowSpace_1.isValidSpaceId)(req?.targetSpaceId)
            ? req.targetSpaceId
            : undefined;
        if (entry.workspaceCarryPinned || entry.allWorkspacesPinned) {
            const rollbackSpaceId = entry.pendingCrossSpaceSwap?.rollbackSpaceId ??
                entry.heldSpaceId ??
                entry.state.origSpaceId;
            entry.pendingCrossSpaceSwap = {
                ...(rollbackSpaceId !== undefined ? { rollbackSpaceId } : {}),
                ...(plannedTarget !== undefined
                    ? { targetSpaceId: plannedTarget }
                    : entry.pendingCrossSpaceSwap?.targetSpaceId !== undefined
                        ? { targetSpaceId: entry.pendingCrossSpaceSwap.targetSpaceId }
                        : {}),
                ...(entry.state.origSpaceId !== undefined
                    ? { origSpaceId: entry.state.origSpaceId }
                    : {}),
            };
            armCrossSpaceSafetyTimer(entry, req?.safetyTimeoutMs ?? exports.FG_STAGE_CROSS_SPACE_CARRY_TIMEOUT_MS);
            return true;
        }
        // Skip `setVisibleOnAllWorkspaces(true)` whenever the target window is
        // already verified on Hub's exact single active user Desktop Space (or on
        // a different managed display).
        const bridge = liveSpaceBridge();
        const displays = bridge ? bridge.getManagedSpaces() : [];
        const reqActiveSpace = (0, hubWindowSpace_1.isValidSpaceId)(req?.activeSpaceId)
            ? req.activeSpaceId
            : 0;
        const haveLiveHubSpaces = Boolean(bridge && entry.hubWindowId !== undefined);
        const hubSpaces = haveLiveHubSpaces
            ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(entry.hubWindowId))
            : sanitizePositiveSpaceList(req?.hubSpaceIds);
        const reqTargetSpaces = sanitizePositiveSpaceList(req?.targetSpaceIds);
        const targetWid = sanitizePositiveUint32(req?.targetWindowId);
        const haveLiveTargetSpaces = Boolean(bridge && targetWid !== undefined);
        const targetSpaces = haveLiveTargetSpaces
            ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(targetWid))
            : reqTargetSpaces.length > 0
                ? reqTargetSpaces
                : plannedTarget !== undefined
                    ? [plannedTarget]
                    : [];
        const hubManagedDisplay = displays.length > 0
            ? resolveHubManagedDisplay(displays, hubSpaces, [
                entry.heldSpaceId,
                entry.state.origSpaceId,
            ])
            : undefined;
        const targetProbeSpaces = plannedTarget !== undefined ? [plannedTarget] : targetSpaces;
        const targetManagedDisplays = displays.length > 0
            ? resolveManagedDisplaysForSpaces(displays, targetProbeSpaces)
            : [];
        if (hubManagedDisplay &&
            targetManagedDisplays.length > 0 &&
            !targetManagedDisplays.some((d) => sameManagedDisplay(d, hubManagedDisplay))) {
            return false;
        }
        const stageManagedDisplay = hubManagedDisplay ??
            (targetManagedDisplays.length === 1
                ? targetManagedDisplays[0]
                : undefined) ??
            (reqActiveSpace > 0
                ? resolveManagedDisplayForSpace(displays, reqActiveSpace)
                : undefined);
        const activeSpaceId = bridge
            ? resolveLiveDisplayActiveSpace(bridge, displays, stageManagedDisplay)
            : reqActiveSpace;
        const activeIsUserDesktop = activeSpaceId > 0 &&
            (displays.length === 0 ||
                (0, hubWindowSpace_1.lookupManagedSpaceType)(displays, activeSpaceId) === undefined ||
                (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, activeSpaceId));
        if (activeIsUserDesktop &&
            hubSpaces.length === 1 &&
            hubSpaces[0] === activeSpaceId &&
            targetSpaces.length === 1 &&
            targetSpaces[0] === activeSpaceId) {
            return false;
        }
        const inferredTarget = plannedTarget ??
            (targetSpaces.length === 1 ? targetSpaces[0] : undefined);
        const rollbackSpaceId = entry.heldSpaceId ??
            (hubSpaces.length === 1 ? hubSpaces[0] : undefined) ??
            entry.state.origSpaceId;
        const applied = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, true));
        if (applied) {
            entry.state.didStageTogglePin = true;
            entry.workspaceCarryPinned = true;
            entry.pendingCrossSpaceSwap = {
                ...(rollbackSpaceId !== undefined ? { rollbackSpaceId } : {}),
                ...(inferredTarget !== undefined
                    ? { targetSpaceId: inferredTarget }
                    : {}),
                ...(entry.state.origSpaceId !== undefined
                    ? { origSpaceId: entry.state.origSpaceId }
                    : {}),
            };
            armCrossSpaceSafetyTimer(entry, req?.safetyTimeoutMs ?? exports.FG_STAGE_CROSS_SPACE_CARRY_TIMEOUT_MS);
        }
        return applied;
    };
    const colocateToActiveSpace = (req) => {
        const reqHubSpaces = sanitizePositiveSpaceList(req?.hubSpaceIds);
        const reqTargetSpaces = sanitizePositiveSpaceList(req?.targetSpaceIds);
        const reqActive = (0, hubWindowSpace_1.isValidSpaceId)(req?.activeSpaceId)
            ? req.activeSpaceId
            : 0;
        const reqHubDisplay = sanitizePositiveUint32(req?.hubDisplayId) ?? 0;
        const reqTargetDisplay = sanitizePositiveUint32(req?.targetDisplayId) ?? 0;
        const makeSkipped = (reason) => ({
            sameDisplay: reqHubDisplay > 0 && reqTargetDisplay > 0
                ? reqHubDisplay === reqTargetDisplay
                : false,
            sameSpace: false,
            colocated: false,
            hubSpaceIds: reqHubSpaces,
            targetSpaceIds: reqTargetSpaces,
            activeSpaceId: reqActive,
            hubDisplayId: reqHubDisplay,
            targetDisplayId: reqTargetDisplay,
            repaired: false,
            allWorkspacesPinned: false,
            ...(saved?.state.origSpaceId !== undefined
                ? { origSpaceId: saved.state.origSpaceId }
                : {}),
            ...(saved?.heldSpaceId !== undefined
                ? { heldSpaceId: saved.heldSpaceId }
                : {}),
            skippedReason: reason,
        });
        if (!tiledForSession ||
            hubDisruptedForSession ||
            stageState !== 'FG_TILED' ||
            !saved ||
            !hubWindowAlive(saved.win)) {
            return makeSkipped('not_staged');
        }
        const isExpired = () => {
            if (req?.expiresAtMs === undefined) {
                return false;
            }
            const nowMs = req.nowMs ?? Date.now();
            return (!Number.isFinite(req.expiresAtMs) ||
                !Number.isFinite(nowMs) ||
                nowMs > req.expiresAtMs);
        };
        if (isExpired()) {
            return makeSkipped('expired');
        }
        const entry = saved;
        const win = entry.win;
        if (shouldDeferWindowRestore(win)) {
            return makeSkipped('hub_deferred');
        }
        const stagedHubWid = resolveHubWindowId(win) ?? entry.hubWindowId;
        if (req?.hubWindowId !== undefined) {
            const requestedHubWid = sanitizePositiveUint32(req.hubWindowId);
            if (requestedHubWid === undefined ||
                stagedHubWid === undefined ||
                requestedHubWid !== stagedHubWid) {
                return makeSkipped('hub_window_mismatch');
            }
        }
        if (stagedHubWid !== undefined) {
            entry.hubWindowId = stagedHubWid;
        }
        const bridge = liveSpaceBridge();
        const displays = bridge ? bridge.getManagedSpaces() : [];
        const hubDisplayId = entry.hubDisplayId ?? resolveHubDisplayId(win) ?? reqHubDisplay;
        if (hubDisplayId > 0) {
            entry.hubDisplayId = hubDisplayId;
        }
        const targetDisplayId = reqTargetDisplay > 0 ? reqTargetDisplay : hubDisplayId;
        const haveLiveHubQuery = Boolean(bridge && stagedHubWid !== undefined);
        const initialHubSpaces = haveLiveHubQuery
            ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid))
            : reqHubSpaces;
        const targetWid = sanitizePositiveUint32(req?.targetWindowId);
        const haveLiveTargetQuery = Boolean(bridge && targetWid !== undefined);
        // When the live SkyLight bridge queried `targetWid`, never fall back to
        // stale wire `targetSpaceIds` if the target window vanished (`[]`).
        const targetSpaces = haveLiveTargetQuery
            ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(targetWid))
            : reqTargetSpaces;
        const hubManagedDisplay = displays.length > 0
            ? resolveHubManagedDisplay(displays, initialHubSpaces, [
                entry.heldSpaceId,
                entry.state.origSpaceId,
            ])
            : undefined;
        const targetManagedDisplays = displays.length > 0
            ? resolveManagedDisplaysForSpaces(displays, targetSpaces)
            : [];
        const reqActiveManagedDisplay = displays.length > 0 && reqActive > 0
            ? resolveManagedDisplayForSpace(displays, reqActive)
            : undefined;
        const managedCrossDisplay = Boolean(hubManagedDisplay &&
            (targetManagedDisplays.length > 0
                ? !targetManagedDisplays.some((d) => sameManagedDisplay(d, hubManagedDisplay))
                : !haveLiveTargetQuery &&
                    targetSpaces.length === 0 &&
                    reqActiveManagedDisplay !== undefined &&
                    !sameManagedDisplay(hubManagedDisplay, reqActiveManagedDisplay)));
        const stageManagedDisplay = hubManagedDisplay ??
            (targetManagedDisplays.length === 1
                ? targetManagedDisplays[0]
                : undefined) ??
            reqActiveManagedDisplay;
        // Resolve the per-display `currentSpaceId` for Hub/target's own managed
        // display (never letting another display's global `getActiveSpaceId()`
        // overwrite it or falling back to stale wire `activeSpaceId` on `0`).
        const activeSpaceId = bridge
            ? resolveLiveDisplayActiveSpace(bridge, displays, stageManagedDisplay)
            : reqActive;
        const activeManagedDisplay = displays.length > 0 && activeSpaceId > 0
            ? resolveManagedDisplayForSpace(displays, activeSpaceId)
            : undefined;
        const activeCrossDisplay = Boolean(hubManagedDisplay &&
            activeManagedDisplay &&
            !sameManagedDisplay(hubManagedDisplay, activeManagedDisplay));
        const activeSpaceType = activeSpaceId > 0
            ? (0, hubWindowSpace_1.lookupManagedSpaceType)(displays, activeSpaceId)
            : undefined;
        const canSetAll = typeof win.setVisibleOnAllWorkspaces === 'function';
        const hadStagePinAtEntry = Boolean(entry.workspaceCarryPinned ||
            entry.allWorkspacesPinned ||
            entry.state.didStageTogglePin);
        const prePinned = entry.state.wasVisibleOnAllWorkspaces === true ||
            (!hadStagePinAtEntry && readAllWorkspaces(win) === true);
        const origSpaceId = entry.state.origSpaceId;
        const prevHeldSpaceId = entry.heldSpaceId;
        // 1. Reject cross-display co-location (via either CGDirectDisplayID or live
        //    `lookupManagedDisplayIdentifier` if the target moved displays mid-flight)
        //    without moving Hub across Spaces or misreporting another display's
        //    fullscreen Space as `target_fullscreen_space`.
        if ((hubDisplayId > 0 &&
            targetDisplayId > 0 &&
            hubDisplayId !== targetDisplayId) ||
            managedCrossDisplay ||
            activeCrossDisplay) {
            rebindEntrySpaceAfterCancelledSwap(entry);
            const curHubSpaces = bridge && stagedHubWid !== undefined
                ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid))
                : reqHubSpaces;
            return {
                sameDisplay: false,
                sameSpace: false,
                colocated: false,
                hubSpaceIds: curHubSpaces,
                targetSpaceIds: targetSpaces,
                activeSpaceId,
                hubDisplayId,
                targetDisplayId,
                repaired: false,
                allWorkspacesPinned: prePinned,
                ...(origSpaceId !== undefined ? { origSpaceId } : {}),
                ...(entry.heldSpaceId !== undefined
                    ? { heldSpaceId: entry.heldSpaceId }
                    : {}),
                skippedReason: 'cross_display',
            };
        }
        // 2. Return `target_fullscreen_space` ONLY when the target itself resides
        //    on a non-Desktop Space (e.g. native macOS full-screen / Split View
        //    `type === 4`) — never when an unrelated display is fullscreen or when
        //    the display swiped mid-flight to a fullscreen Space while the target
        //    remained on a normal user Desktop Space.
        const targetOnSameDisplaySpaces = hubManagedDisplay && targetSpaces.length > 0
            ? targetSpaces.filter((sid) => {
                const d = resolveManagedDisplayForSpace(displays, sid);
                return !d || sameManagedDisplay(d, hubManagedDisplay);
            })
            : targetSpaces;
        const targetInNonDesktopSpace = displays.length > 0 && targetOnSameDisplaySpaces.length > 0
            ? targetOnSameDisplaySpaces.some((sid) => isNonDesktopSpaceType((0, hubWindowSpace_1.lookupManagedSpaceType)(displays, sid)))
            : false;
        const targetKnownOnDesktopSpace = displays.length > 0 &&
            targetOnSameDisplaySpaces.length > 0 &&
            targetOnSameDisplaySpaces.every((sid) => (0, hubWindowSpace_1.lookupManagedSpaceType)(displays, sid) === hubWindowSpace_1.MAC_SPACE_TYPE_USER_DESKTOP);
        const fallbackTargetInFullscreen = !targetKnownOnDesktopSpace &&
            req?.targetOnScreen !== false &&
            (targetSpaces.length > 0
                ? displays.length === 0 &&
                    req?.activeSpaceFullscreen === true &&
                    activeSpaceId > 0 &&
                    targetSpaces.includes(activeSpaceId)
                : !haveLiveTargetQuery &&
                    req?.targetOnScreen === true &&
                    ((activeSpaceId > 0 && isNonDesktopSpaceType(activeSpaceType)) ||
                        (displays.length === 0 &&
                            req?.activeSpaceFullscreen === true &&
                            (!bridge || reqActive === 0 || activeSpaceId === reqActive))));
        if (targetInNonDesktopSpace || fallbackTargetInFullscreen) {
            rebindEntrySpaceAfterCancelledSwap(entry);
            const curHubSpaces = bridge && stagedHubWid !== undefined
                ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid))
                : reqHubSpaces;
            return {
                sameDisplay: hubDisplayId > 0 && targetDisplayId > 0
                    ? hubDisplayId === targetDisplayId
                    : true,
                sameSpace: false,
                colocated: false,
                hubSpaceIds: curHubSpaces,
                targetSpaceIds: targetSpaces,
                activeSpaceId,
                hubDisplayId,
                targetDisplayId,
                repaired: false,
                allWorkspacesPinned: prePinned,
                ...(origSpaceId !== undefined ? { origSpaceId } : {}),
                ...(entry.heldSpaceId !== undefined
                    ? { heldSpaceId: entry.heldSpaceId }
                    : {}),
                skippedReason: 'target_fullscreen_space',
            };
        }
        // 3. Require the target window to be on-screen and present on this
        //    display's live user Desktop `activeSpaceId` so a Space-switch race, a
        //    mid-flight swipe to a fullscreen/other Space, another window of a
        //    multi-window app, or disabled auto-Space-switching never pulls or
        //    raises Hub onto an unrelated Space.
        const targetOffScreen = req?.targetOnScreen === false;
        const activeNonDesktop = isNonDesktopSpaceType(activeSpaceType);
        const targetNotOnActiveSpace = !targetOffScreen &&
            (activeNonDesktop ||
                (activeSpaceId > 0
                    ? targetSpaces.length > 0
                        ? !targetSpaces.includes(activeSpaceId)
                        : haveLiveTargetQuery || req?.targetOnScreen !== true
                    : Boolean(bridge) ||
                        targetSpaces.length > 0 ||
                        req?.targetOnScreen !== true));
        if (targetOffScreen || targetNotOnActiveSpace) {
            rebindEntrySpaceAfterCancelledSwap(entry);
            const curHubSpaces = bridge && stagedHubWid !== undefined
                ? sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid))
                : reqHubSpaces;
            return {
                sameDisplay: true,
                sameSpace: false,
                colocated: false,
                hubSpaceIds: curHubSpaces,
                targetSpaceIds: targetSpaces,
                activeSpaceId,
                hubDisplayId,
                targetDisplayId,
                repaired: false,
                allWorkspacesPinned: prePinned,
                ...(origSpaceId !== undefined ? { origSpaceId } : {}),
                ...(entry.heldSpaceId !== undefined
                    ? { heldSpaceId: entry.heldSpaceId }
                    : {}),
                skippedReason: targetOffScreen
                    ? 'target_off_screen'
                    : 'target_not_on_active_space',
            };
        }
        if (isExpired()) {
            return makeSkipped('expired');
        }
        clearCrossSpaceTimers();
        entry.pendingCrossSpaceSwap = undefined;
        let repaired = false;
        let stageMovedOnColocate = false;
        let needsHomeAffinityAfterColocate = false;
        let hubSpaces = [...initialHubSpaces];
        let hubOnScreen = req?.hubOnScreen;
        if (bridge && stagedHubWid !== undefined && activeSpaceId > 0) {
            const spaceIsUserDesktop = displays.length === 0 ||
                activeSpaceType === undefined ||
                (0, hubWindowSpace_1.isLiveUserDesktopSpace)(displays, activeSpaceId);
            const targetVerifiedOnActive = targetSpaces.length > 0
                ? targetSpaces.includes(activeSpaceId)
                : req?.targetOnScreen === true;
            if (spaceIsUserDesktop && targetVerifiedOnActive && !prePinned) {
                const wasOnActive = hubSpaces.includes(activeSpaceId);
                const hadCarry = Boolean(entry.workspaceCarryPinned ||
                    entry.allWorkspacesPinned ||
                    entry.state.didStageTogglePin);
                if (!wasOnActive && !hadCarry) {
                    // Single-Space-first: move Hub's own window directly to
                    // `activeSpaceId` via `moveOwnWindowToSpace` without ever enabling
                    // `setVisibleOnAllWorkspaces(true)`.
                    const direct = commitOwnWindowToSingleSpace(win, bridge, stagedHubWid, activeSpaceId, false);
                    if (direct.committed) {
                        hubSpaces = direct.spaceIds;
                        repaired = true;
                        stageMovedOnColocate = true;
                        hubOnScreen = true;
                    }
                    else if (canSetAll) {
                        // Graceful fallback when `moveOwnWindowToSpace` rejects: try a
                        // synchronous carry + immediate unpin, keeping strict single-Space
                        // membership (`allWorkspacesPinned = false`) so `canJoinAllSpaces`
                        // never leaks across unrelated user Spaces.
                        const pinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, true));
                        let unpinned = false;
                        if (pinned) {
                            entry.state.didStageTogglePin = true;
                            unpinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
                        }
                        entry.workspaceCarryPinned = false;
                        entry.allWorkspacesPinned = false;
                        const reread = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid));
                        if (reread.length > 0) {
                            hubSpaces = reread;
                        }
                        // Clear `didStageTogglePin` only after BOTH unpinning AND
                        // confirming single-Space settle so a residual multi-Space leak or
                        // empty readback is still cleaned up on subsequent settle / exit.
                        if (reread.length === 1 && reread[0] === activeSpaceId) {
                            if (pinned && unpinned && readAllWorkspaces(win) !== true) {
                                entry.state.didStageTogglePin = false;
                            }
                            repaired = true;
                            stageMovedOnColocate = true;
                            needsHomeAffinityAfterColocate = true;
                            hubOnScreen = true;
                        }
                        else if (pinned &&
                            unpinned &&
                            readAllWorkspaces(win) !== true &&
                            reread.length === 1 &&
                            origSpaceId !== undefined &&
                            reread[0] === origSpaceId) {
                            entry.state.didStageTogglePin = false;
                        }
                    }
                }
                else if (hadCarry) {
                    // Unpin immediately and commit single-Space home affinity via
                    // `moveOwnWindowToSpace` (even when macOS reports `[activeSpaceId]`
                    // right after unpin while holding stale prior-Space affinity, or
                    // leaves leaked multi-Space membership `hubSpaces.length > 1` from a
                    // Stage-toggled pin). Keep `didStageTogglePin` set until single-Space
                    // settle is confirmed.
                    const unpinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
                    entry.workspaceCarryPinned = false;
                    entry.allWorkspacesPinned = false;
                    hubSpaces = sanitizePositiveSpaceList(bridge.getWindowSpaceIds(stagedHubWid));
                    const alreadyOnActive = hubSpaces.includes(activeSpaceId);
                    const hadMultiSpaceLeak = hubSpaces.length > 1;
                    const crossedSpace = (origSpaceId !== undefined && activeSpaceId !== origSpaceId) ||
                        (prevHeldSpaceId !== undefined &&
                            activeSpaceId !== prevHeldSpaceId);
                    const needsHomeSpaceCommit = !alreadyOnActive || hadMultiSpaceLeak || crossedSpace;
                    if (needsHomeSpaceCommit) {
                        const commit = commitOwnWindowToSingleSpace(win, bridge, stagedHubWid, activeSpaceId, canSetAll);
                        if (commit.committed) {
                            hubSpaces = commit.spaceIds;
                            repaired = true;
                            if (crossedSpace || !wasOnActive) {
                                stageMovedOnColocate = true;
                            }
                            if (readAllWorkspaces(win) !== true) {
                                entry.state.didStageTogglePin = false;
                            }
                            hubOnScreen = true;
                        }
                        else if (alreadyOnActive && !hadMultiSpaceLeak) {
                            // `moveOwnWindowToSpace` rejected while Hub already settled onto
                            // the single `[activeSpaceId]`: keep `[activeSpaceId]` unpinned.
                            if (unpinned && readAllWorkspaces(win) !== true) {
                                entry.state.didStageTogglePin = false;
                            }
                            if (!wasOnActive || crossedSpace) {
                                repaired = true;
                                stageMovedOnColocate = true;
                            }
                            needsHomeAffinityAfterColocate = true;
                            hubOnScreen = true;
                        }
                        else if (commit.spaceIds.length > 0) {
                            hubSpaces = commit.spaceIds;
                        }
                    }
                    else {
                        if (unpinned &&
                            readAllWorkspaces(win) !== true &&
                            hubSpaces.length === 1) {
                            entry.state.didStageTogglePin = false;
                        }
                        if (!wasOnActive || crossedSpace) {
                            repaired = true;
                            stageMovedOnColocate = true;
                        }
                        needsHomeAffinityAfterColocate = true;
                        hubOnScreen = true;
                    }
                }
            }
        }
        else if (!prePinned) {
            // Public-only fallback when `hub_window_space.node` is unavailable: never
            // leave `setVisibleOnAllWorkspaces(true)` persistently pinned; perform a
            // synchronous carry-then-unpin onto the current Desktop Space.
            if (entry.workspaceCarryPinned ||
                entry.allWorkspacesPinned ||
                entry.state.didStageTogglePin) {
                if (canSetAll) {
                    const unpinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
                    if (unpinned && readAllWorkspaces(win) !== true) {
                        entry.state.didStageTogglePin = false;
                    }
                }
                entry.workspaceCarryPinned = false;
                entry.allWorkspacesPinned = false;
                if (req?.hubOnScreen === false) {
                    repaired = true;
                    stageMovedOnColocate = true;
                }
                hubOnScreen = true;
            }
            else if (canSetAll &&
                req?.hubOnScreen === false &&
                req?.targetOnScreen === true) {
                const carried = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, true));
                if (carried) {
                    entry.state.didStageTogglePin = true;
                    const unpinned = runProgrammaticBounds(() => applyAllWorkspacesBestEffort(win, false));
                    if (unpinned && readAllWorkspaces(win) !== true) {
                        entry.state.didStageTogglePin = false;
                    }
                    entry.workspaceCarryPinned = false;
                    entry.allWorkspacesPinned = false;
                    repaired = true;
                    stageMovedOnColocate = true;
                    hubOnScreen = true;
                    if (activeSpaceId > 0) {
                        hubSpaces = [activeSpaceId];
                    }
                }
            }
        }
        const singleOnActive = activeSpaceId > 0 &&
            hubSpaces.length === 1 &&
            hubSpaces[0] === activeSpaceId;
        // Only advance `heldSpaceId` / `lastStageSpaceId` when Stage itself moved
        // or settled Hub on this colocate (or to seed an unset `heldSpaceId`), so
        // a no-op colocate after a manual user Mission Control move to a third
        // Space never overwrites Stage's last placed Space or pulls Hub back on exit.
        const settledOnActive = singleOnActive ||
            (!bridge && activeSpaceId > 0 && hubOnScreen === true && !prePinned);
        if (settledOnActive) {
            if (stageMovedOnColocate ||
                needsHomeAffinityAfterColocate ||
                (entry.heldSpaceId === undefined &&
                    entry.state.didStageMoveSpace !== true)) {
                entry.heldSpaceId = activeSpaceId;
            }
            if (stageMovedOnColocate || needsHomeAffinityAfterColocate) {
                entry.state.lastStageSpaceId = activeSpaceId;
            }
        }
        if (stageMovedOnColocate) {
            if (origSpaceId !== undefined &&
                activeSpaceId === origSpaceId &&
                !needsHomeAffinityAfterColocate) {
                entry.state.didStageMoveSpace = false;
            }
            else if (origSpaceId === undefined ||
                activeSpaceId !== origSpaceId ||
                entry.state.didStageMoveSpace === true) {
                entry.state.didStageMoveSpace = true;
            }
            if (activeSpaceId > 0) {
                entry.state.lastStageSpaceId = activeSpaceId;
            }
        }
        if (needsHomeAffinityAfterColocate) {
            entry.state.needsHomeAffinityCommit = true;
        }
        else if (repaired) {
            entry.state.needsHomeAffinityCommit = false;
        }
        // Re-assert exact staged left-pane bounds (preserving any active `#694`
        // dynamic 500 pt flex!) after a Space repair without calling `focus()`,
        // then raise Hub's z-order above background windows on the target Space.
        if (repaired && entry.stagedBounds) {
            const live = readLiveBounds(win);
            if (!live || !rectsWithinTolerance(live, entry.stagedBounds, 2)) {
                runProgrammaticBounds(() => {
                    win.setBounds(cloneRect(entry.stagedBounds));
                });
            }
        }
        const crossSpaceMoved = activeSpaceId > 0 &&
            ((origSpaceId !== undefined && activeSpaceId !== origSpaceId) ||
                (prevHeldSpaceId !== undefined && activeSpaceId !== prevHeldSpaceId));
        const allWorkspacesPinned = prePinned || Boolean(entry.allWorkspacesPinned);
        const hubPresentOnActive = allWorkspacesPinned ||
            (activeSpaceId > 0
                ? hubSpaces.length > 0
                    ? hubSpaces.includes(activeSpaceId)
                    : hubOnScreen !== false
                : hubOnScreen !== false);
        const stagePinStillOwned = Boolean(entry.workspaceCarryPinned ||
            entry.allWorkspacesPinned ||
            entry.state.didStageTogglePin);
        const skipRaiseForMultiSpace = !repaired && (prePinned || hubSpaces.length > 1);
        if (!isExpired() &&
            !skipRaiseForMultiSpace &&
            hubPresentOnActive &&
            (repaired || crossSpaceMoved || activeSpaceId > 0 || hubOnScreen === true)) {
            raiseHubWindowZOrder(win);
        }
        const userOwnedMultiSpace = !hadStagePinAtEntry && !stagePinStillOwned && hubSpaces.length > 1;
        const verdict = evaluateFgStageColocation({
            hubSpaceIds: hubSpaces,
            targetSpaceIds: targetSpaces,
            activeSpaceId,
            activeSpaceFullscreen: false,
            hubDisplayId,
            targetDisplayId,
            hubOnScreen,
            targetOnScreen: req?.targetOnScreen,
            allWorkspacesPinned: allWorkspacesPinned || userOwnedMultiSpace,
        });
        // Enforce single-Space invariant whenever Stage itself touched the pin (or
        // moved Hub); preserve user-pinned All Desktops windows untouched.
        const singleSpaceOk = prePinned || userOwnedMultiSpace || verdict.hubSpaceIds.length <= 1;
        const sameSpace = verdict.sameSpace && singleSpaceOk;
        const colocated = verdict.sameDisplay && sameSpace;
        const report = {
            ...verdict,
            sameSpace,
            colocated,
            repaired,
            allWorkspacesPinned,
            ...(entry.state.origSpaceId !== undefined
                ? { origSpaceId: entry.state.origSpaceId }
                : {}),
            ...(entry.heldSpaceId !== undefined
                ? { heldSpaceId: entry.heldSpaceId }
                : {}),
        };
        opts.log?.(`[ComputerUse] stage_colocation_verified bundle=${req?.bundleId ?? ''} sameDisplay=${report.sameDisplay} sameSpace=${report.sameSpace} colocated=${report.colocated} repaired=${report.repaired} pinned=${report.allWorkspacesPinned} hubSpaceIds=[${report.hubSpaceIds.join(',')}] targetSpaceIds=[${report.targetSpaceIds.join(',')}] activeSpaceId=${report.activeSpaceId} origSpaceId=${report.origSpaceId ?? 0} heldSpaceId=${report.heldSpaceId ?? 0} hubDisplayId=${report.hubDisplayId} targetDisplayId=${report.targetDisplayId}`);
        return report;
    };
    const getColocationState = () => {
        if (!tiledForSession || !saved) {
            return undefined;
        }
        const hasStagePin = Boolean(saved.workspaceCarryPinned ||
            saved.allWorkspacesPinned ||
            saved.state.didStageTogglePin);
        const prePinned = saved.state.wasVisibleOnAllWorkspaces === true ||
            (!hasStagePin && readAllWorkspaces(saved.win) === true);
        const stagedRight = saved.stagedBounds !== undefined &&
            Number.isFinite(saved.stagedBounds.x + saved.stagedBounds.width)
            ? Math.round(saved.stagedBounds.x + saved.stagedBounds.width)
            : undefined;
        return {
            ...(saved.state.origSpaceId !== undefined
                ? { origSpaceId: saved.state.origSpaceId }
                : {}),
            ...(saved.heldSpaceId !== undefined
                ? { heldSpaceId: saved.heldSpaceId }
                : {}),
            ...(saved.state.origDisplayId !== undefined
                ? { origDisplayId: saved.state.origDisplayId }
                : {}),
            ...(saved.hubDisplayId !== undefined
                ? { hubDisplayId: saved.hubDisplayId }
                : {}),
            ...(saved.hubWindowId !== undefined
                ? { hubWindowId: saved.hubWindowId }
                : {}),
            ...(saved.stagedWorkArea !== undefined
                ? { hubWorkArea: cloneRect(saved.stagedWorkArea) }
                : {}),
            ...(stagedRight !== undefined ? { hubRight: stagedRight } : {}),
            allWorkspacesPinned: prePinned || Boolean(saved.allWorkspacesPinned),
            carryPinned: hasStagePin,
            pendingCrossSpaceSwap: saved.pendingCrossSpaceSwap !== undefined,
        };
    };
    const flexForTargetWidth = (requiredTargetWidth) => {
        if (!allowDynamicFlex ||
            !tiledForSession ||
            hubDisruptedForSession ||
            stageState !== 'FG_TILED' ||
            !saved ||
            !hubWindowAlive(saved.win)) {
            return { flexed: false };
        }
        const entry = saved;
        const win = entry.win;
        let cur;
        try {
            if (shouldDeferWindowRestore(win) ||
                win.isMaximized?.() === true ||
                didUserAdjustHubBounds(entry)) {
                return { flexed: false };
            }
            const resolvedWA = resolveWorkArea(win);
            const workArea = resolvedWA.workArea;
            if (!isValidRect(workArea) ||
                workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
                workArea.height < 100) {
                return { flexed: false };
            }
            cur = readLiveBounds(win) ?? entry.stagedBounds;
            if (!cur) {
                return { flexed: false };
            }
            const priorBounds = cloneRect(cur);
            const workX = Math.round(workArea.x);
            const leftMargin = Math.max(0, Math.round(priorBounds.x) - workX);
            const desiredHubWidth = fgStageFlexHubWidth(workArea, requiredTargetWidth, {
                gap,
                minHubWidth,
                leftMargin,
                rightMargin: 0,
            });
            if (desiredHubWidth === undefined ||
                desiredHubWidth >= Math.round(priorBounds.width)) {
                return {
                    flexed: false,
                    hubRight: Math.round(priorBounds.x + priorBounds.width),
                };
            }
            const layout = fgStageLayout(workArea, gap, ratio, minHubWidth);
            const targetBounds = {
                x: workX + leftMargin,
                y: layout.hub.y,
                width: desiredHubWidth,
                height: layout.hub.height,
            };
            const hadStageMinBefore = stageOrigMinSize.has(win);
            const origMinSize = entry.state.minimumSize ??
                stageOrigMinSize.get(win) ??
                readMinimumSize(win);
            let loweredMinHere = false;
            runProgrammaticBounds(() => {
                if (origMinSize &&
                    origMinSize[0] > minHubWidth &&
                    typeof win.setMinimumSize === 'function') {
                    if (!entry.state.minimumSize) {
                        entry.state = { ...entry.state, minimumSize: origMinSize };
                    }
                    stageOrigMinSize.set(win, origMinSize);
                    win.setMinimumSize(minHubWidth, origMinSize[1]);
                    loweredMinHere = !hadStageMinBefore;
                }
                win.setBounds(targetBounds);
            });
            const after = readLiveBounds(win) ?? targetBounds;
            const hubRight = Math.round(after.x + after.width);
            const effectiveGap = effectiveStageGap(workArea.width, gap);
            const workMaxX = workX + Math.round(workArea.width);
            const fits = Number.isFinite(hubRight) &&
                after.width > 0 &&
                Math.round(after.x) >= workX - exports.FG_STAGE_HUB_BOUNDS_TOLERANCE_PT &&
                hubRight + effectiveGap <= workMaxX - FG_STAGE_MIN_APP_SLOT_WIDTH_PT &&
                hubRight + effectiveGap + Math.ceil(requiredTargetWidth) <= workMaxX;
            if (!fits || after.width >= priorBounds.width) {
                // Revert any partial window-manager clamp so a declined flex never
                // leaves Hub narrowed when another anchor remains or tiling cancels.
                if (after.x !== priorBounds.x ||
                    after.y !== priorBounds.y ||
                    after.width !== priorBounds.width ||
                    after.height !== priorBounds.height) {
                    runProgrammaticBounds(() => {
                        try {
                            win.setBounds(priorBounds);
                        }
                        catch {
                            // Best-effort revert to pre-flex staged bounds.
                        }
                    });
                }
                const reverted = readLiveBounds(win) ?? priorBounds;
                if (loweredMinHere && origMinSize && reverted.width >= origMinSize[0]) {
                    releaseStageMinSize(win, origMinSize);
                }
                const revertedRight = Math.round(reverted.x + reverted.width);
                return Number.isFinite(revertedRight) && reverted.width > 0
                    ? { flexed: false, hubRight: revertedRight }
                    : { flexed: false };
            }
            entry.stagedBounds = cloneRect(after);
            entry.stagedWorkArea = cloneRect(workArea);
            entry.stagedWorkAreaFromWindow = resolvedWA.fromWindow ? true : undefined;
            const flexDisplayId = resolveHubDisplayId(win);
            if (flexDisplayId !== undefined) {
                entry.stagedDisplayId = flexDisplayId;
                entry.hubDisplayId = flexDisplayId;
            }
            else {
                delete entry.stagedDisplayId;
            }
            entry.flexed = after.width < layout.hub.width;
            return { flexed: true, hubRight };
        }
        catch {
            if (!cur) {
                return { flexed: false };
            }
            const fallbackRight = Math.round(cur.x + cur.width);
            return Number.isFinite(fallbackRight)
                ? { flexed: false, hubRight: fallbackRight }
                : { flexed: false };
        }
    };
    const resetFlex = () => {
        if (!tiledForSession ||
            hubDisruptedForSession ||
            (stageState !== 'FG_TILED' && stageState !== 'BG_HELD') ||
            !saved ||
            !saved.flexed ||
            !hubWindowAlive(saved.win)) {
            return { flexed: false };
        }
        const entry = saved;
        const win = entry.win;
        try {
            if (shouldDeferWindowRestore(win) ||
                win.isMaximized?.() === true ||
                didUserAdjustHubBounds(entry)) {
                return { flexed: false };
            }
            const resolvedWA = resolveWorkArea(win);
            const workArea = resolvedWA.workArea;
            if (!isValidRect(workArea) ||
                workArea.width < exports.FG_STAGE_MIN_DISPLAY_WIDTH_PT ||
                workArea.height < 100) {
                return { flexed: false };
            }
            const layout = fgStageLayout(workArea, gap, ratio, minHubWidth);
            runProgrammaticBounds(() => {
                win.setBounds(layout.hub);
            });
            const after = readLiveBounds(win) ?? layout.hub;
            entry.stagedBounds = cloneRect(after);
            entry.stagedWorkArea = cloneRect(workArea);
            entry.stagedWorkAreaFromWindow = resolvedWA.fromWindow ? true : undefined;
            const resetDisplayId = resolveHubDisplayId(win);
            if (resetDisplayId !== undefined) {
                entry.stagedDisplayId = resetDisplayId;
                entry.hubDisplayId = resetDisplayId;
            }
            else {
                delete entry.stagedDisplayId;
            }
            entry.flexed = false;
            return { flexed: true, hubRight: Math.round(after.x + after.width) };
        }
        catch {
            return { flexed: false };
        }
    };
    const getState = () => ({ ...lastSnapshot });
    const getStateForWindow = (win) => stageState !== 'IDLE' && sessionWin === win
        ? { ...lastSnapshot }
        : { ...exports.IDLE_FG_STAGE_SNAPSHOT };
    return {
        enter,
        exit,
        flexForTargetWidth,
        resetFlex,
        setUserExitFocusDeferred,
        flushUserExitFocus,
        markUntiled,
        raiseZOrder,
        armCrossSpaceCarry,
        canDirectMoveSpace: () => liveSpaceBridge() !== undefined,
        colocateToActiveSpace,
        getColocationState,
        getState,
        getStateForWindow,
        isActiveForWindow: (win) => stageState === 'FG_TILED' && sessionWin === win,
        isSplitHeld: () => stageState !== 'IDLE',
        isSplitHeldForWindow: (win) => stageState !== 'IDLE' && sessionWin === win,
        getWindow: () => sessionWin,
    };
}
