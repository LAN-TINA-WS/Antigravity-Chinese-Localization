"use strict";
/**
 * Narrowly-scoped macOS own-window Space query & move wrapper for Foreground
 * Side-by-Side Stage Mode (`bin/hub_window_space.node`).
 *
 * Dynamically loads the ABI-stable N-API addon on macOS when present and fails
 * safe (graceful public-only fallback, zero throws) on non-macOS platforms,
 * unbuilt dev checkouts, and any macOS release where the 5 disclosed dynamic
 * SkyLight symbols (`SLSMainConnectionID`, `SLSGetActiveSpace`,
 * `SLSCopyManagedDisplaySpaces`, `SLSCopySpacesForWindows`,
 * `SLSMoveWindowsToManagedSpace`) are absent or decline a move.
 *
 * Cross-process window movement is never attempted (and rejected by `getpid()`
 * enforcement inside `hub_window_space.c`). Single-Space own-PID moves via
 * `moveOwnWindowToSpace` are always verified against `SLSCopySpacesForWindows`
 * readback so staged Hub windows bind to one live user Desktop Space (never
 * leaking across all Spaces) and return cleanly to their original home Space
 * on Stage Mode exit.
 *
 * Node-only, no static Electron import (tested directly in Vitest).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UNAVAILABLE_HUB_WINDOW_SPACE = exports.HUB_WINDOW_SPACE_DISCLOSED_SYMBOLS = exports.MAC_SPACE_TYPE_FULLSCREEN = exports.MAC_SPACE_TYPE_USER_DESKTOP = void 0;
exports.isValidSpaceId = isValidSpaceId;
exports.wrapHubWindowSpaceAddon = wrapHubWindowSpaceAddon;
exports.lookupManagedSpaceType = lookupManagedSpaceType;
exports.isLiveUserDesktopSpace = isLiveUserDesktopSpace;
exports.lookupManagedDisplayIdentifier = lookupManagedDisplayIdentifier;
exports.classifyTargetSpaceRelation = classifyTargetSpaceRelation;
exports.loadHubWindowSpaceBridge = loadHubWindowSpaceBridge;
/** Standard macOS user Desktop Space type in `SLSCopyManagedDisplaySpaces`. */
exports.MAC_SPACE_TYPE_USER_DESKTOP = 0;
/** Native macOS full-screen / Split View Space type in `SLSCopyManagedDisplaySpaces`. */
exports.MAC_SPACE_TYPE_FULLSCREEN = 4;
/** Exact 5 dynamically `dlsym`-resolved SkyLight symbols in `hub_window_space.node`. */
exports.HUB_WINDOW_SPACE_DISCLOSED_SYMBOLS = Object.freeze([
    'SLSMainConnectionID',
    'SLSGetActiveSpace',
    'SLSCopyManagedDisplaySpaces',
    'SLSCopySpacesForWindows',
    'SLSMoveWindowsToManagedSpace',
]);
const MAX_CG_WINDOW_ID = 4294967295;
function isValidSpaceId(value) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function isValidWindowId(value) {
    return (typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value > 0 &&
        value <= MAX_CG_WINDOW_ID);
}
function sanitizeSpaceIds(raw) {
    if (!Array.isArray(raw)) {
        return [];
    }
    const out = [];
    const seen = new Set();
    for (const item of raw) {
        if (isValidSpaceId(item) && !seen.has(item)) {
            seen.add(item);
            out.push(item);
        }
    }
    return out;
}
/** Pure: builds a fail-safe bridge returning unavailable / empty results. */
exports.UNAVAILABLE_HUB_WINDOW_SPACE = Object.freeze({
    isAvailable: () => false,
    getActiveSpaceId: () => 0,
    getManagedSpaces: () => [],
    getWindowSpaceIds: () => [],
    moveOwnWindowToSpace: () => ({
        ok: false,
        verified: false,
        spaceIds: [],
        reason: 'unavailable',
    }),
});
/** Pure: wraps a raw N-API addon object with defensive input/output validation. */
function wrapHubWindowSpaceAddon(raw) {
    if (!raw ||
        typeof raw !== 'object' ||
        typeof raw.isAvailable !== 'function' ||
        typeof raw.getActiveSpaceId !== 'function' ||
        typeof raw.getManagedSpaces !== 'function' ||
        typeof raw.getWindowSpaceIds !== 'function' ||
        typeof raw.moveOwnWindowToSpace !== 'function') {
        return exports.UNAVAILABLE_HUB_WINDOW_SPACE;
    }
    const isAvailable = () => {
        try {
            return raw.isAvailable?.() === true;
        }
        catch {
            return false;
        }
    };
    const getActiveSpaceId = () => {
        try {
            const v = raw.getActiveSpaceId?.();
            return isValidSpaceId(v) ? v : 0;
        }
        catch {
            return 0;
        }
    };
    const getManagedSpaces = () => {
        try {
            const list = raw.getManagedSpaces?.();
            if (!Array.isArray(list)) {
                return [];
            }
            const out = [];
            for (const item of list) {
                if (!item || typeof item !== 'object') {
                    continue;
                }
                const rec = item;
                const displayIdentifier = typeof rec['displayIdentifier'] === 'string'
                    ? rec['displayIdentifier']
                    : '';
                const currentSpaceId = isValidSpaceId(rec['currentSpaceId'])
                    ? rec['currentSpaceId']
                    : 0;
                const spaces = [];
                if (Array.isArray(rec['spaces'])) {
                    for (const sp of rec['spaces']) {
                        if (!sp || typeof sp !== 'object') {
                            continue;
                        }
                        const srec = sp;
                        const id = srec['id'];
                        const type = srec['type'];
                        if (isValidSpaceId(id) &&
                            typeof type === 'number' &&
                            Number.isSafeInteger(type)) {
                            spaces.push({ id, type });
                        }
                    }
                }
                out.push({ displayIdentifier, currentSpaceId, spaces });
            }
            return out;
        }
        catch {
            return [];
        }
    };
    const getWindowSpaceIds = (windowId) => {
        if (!isValidWindowId(windowId)) {
            return [];
        }
        try {
            return sanitizeSpaceIds(raw.getWindowSpaceIds?.(windowId));
        }
        catch {
            return [];
        }
    };
    const moveOwnWindowToSpace = (windowId, spaceId) => {
        if (!isValidWindowId(windowId) || !isValidSpaceId(spaceId)) {
            return {
                ok: false,
                verified: false,
                spaceIds: [],
                reason: 'invalid_args',
            };
        }
        try {
            const res = raw.moveOwnWindowToSpace?.(windowId, spaceId);
            if (!res || typeof res !== 'object') {
                return {
                    ok: false,
                    verified: false,
                    spaceIds: [],
                    reason: 'invalid_result',
                };
            }
            const rec = res;
            const spaceIds = sanitizeSpaceIds(rec['spaceIds']);
            const verified = rec['verified'] === true && spaceIds.includes(spaceId);
            const ok = rec['ok'] === true && verified;
            const reason = typeof rec['reason'] === 'string' && rec['reason']
                ? rec['reason']
                : ok
                    ? undefined
                    : 'readback_mismatch';
            return {
                ok,
                verified,
                spaceIds,
                ...(reason ? { reason } : {}),
            };
        }
        catch {
            return {
                ok: false,
                verified: false,
                spaceIds: [],
                reason: 'addon_error',
            };
        }
    };
    return {
        isAvailable,
        getActiveSpaceId,
        getManagedSpaces,
        getWindowSpaceIds,
        moveOwnWindowToSpace,
    };
}
/** Pure: looks up `spaceId` in `displays` and returns its type (`0` = Desktop, `4` = fullscreen). */
function lookupManagedSpaceType(displays, spaceId) {
    if (!isValidSpaceId(spaceId)) {
        return undefined;
    }
    for (const d of displays) {
        for (const s of d.spaces) {
            if (s.id === spaceId) {
                return s.type;
            }
        }
    }
    return undefined;
}
/** Pure: true iff `spaceId` is currently a live user Desktop Space (`type === 0`). */
function isLiveUserDesktopSpace(displays, spaceId) {
    return (lookupManagedSpaceType(displays, spaceId) === exports.MAC_SPACE_TYPE_USER_DESKTOP);
}
/** Pure: looks up the `displayIdentifier` owning `spaceId` in `displays` (when non-empty). */
function lookupManagedDisplayIdentifier(displays, spaceId) {
    if (!isValidSpaceId(spaceId)) {
        return undefined;
    }
    for (const d of displays) {
        for (const s of d.spaces) {
            if (s.id === spaceId) {
                const id = d.displayIdentifier.trim();
                return id.length > 0 ? id : undefined;
            }
        }
    }
    return undefined;
}
function isValidDisplayId(raw) {
    return (typeof raw === 'number' &&
        Number.isSafeInteger(raw) &&
        raw > 0 &&
        raw <= MAX_CG_WINDOW_ID);
}
function classifyTargetSpaceRelation(input) {
    if (input.targetFullScreen) {
        return { kind: 'target_fullscreen' };
    }
    const hubDid = isValidDisplayId(input.hubDisplayId)
        ? input.hubDisplayId
        : undefined;
    const targetDid = isValidDisplayId(input.targetDisplayId)
        ? input.targetDisplayId
        : undefined;
    const hasExplicitDisplayIds = hubDid !== undefined && targetDid !== undefined;
    const crossDisplayById = hasExplicitDisplayIds && hubDid !== targetDid;
    const crossDisplayByPrimaryFlag = !hasExplicitDisplayIds &&
        input.hubOnPrimaryDisplay !== undefined &&
        input.targetOnPrimaryDisplay !== undefined &&
        input.hubOnPrimaryDisplay !== input.targetOnPrimaryDisplay;
    const makeCrossDisplay = (origHubSpaceId, targetSpaceId) => ({
        kind: 'cross_display_desktop',
        ...(origHubSpaceId !== undefined ? { origHubSpaceId } : {}),
        ...(targetSpaceId !== undefined ? { targetSpaceId } : {}),
        ...(hubDid !== undefined ? { hubDisplayId: hubDid } : {}),
        ...(targetDid !== undefined ? { targetDisplayId: targetDid } : {}),
    });
    const bridge = input.bridge && input.bridge.isAvailable() ? input.bridge : undefined;
    if (bridge) {
        const displays = bridge.getManagedSpaces();
        const activeSpace = bridge.getActiveSpaceId();
        const hubSpaces = isValidWindowId(input.hubWindowId)
            ? bridge.getWindowSpaceIds(input.hubWindowId)
            : [];
        const origHubSpaceId = (hubSpaces.length === 1
            ? hubSpaces[0]
            : (hubSpaces.find((id) => id === activeSpace) ?? hubSpaces[0])) ??
            (isValidSpaceId(activeSpace) ? activeSpace : undefined);
        const targetSpaces = isValidWindowId(input.targetWindowId)
            ? bridge.getWindowSpaceIds(input.targetWindowId)
            : [];
        if (targetSpaces.length > 0) {
            const fsSpace = targetSpaces.find((id) => lookupManagedSpaceType(displays, id) === exports.MAC_SPACE_TYPE_FULLSCREEN);
            if (fsSpace !== undefined) {
                return { kind: 'target_fullscreen', targetSpaceId: fsSpace };
            }
            const targetSpaceId = targetSpaces[0];
            const targetType = lookupManagedSpaceType(displays, targetSpaceId);
            if (targetType !== undefined &&
                targetType !== exports.MAC_SPACE_TYPE_USER_DESKTOP) {
                return { kind: 'target_fullscreen', targetSpaceId };
            }
            const hubDispIdent = origHubSpaceId !== undefined
                ? lookupManagedDisplayIdentifier(displays, origHubSpaceId)
                : undefined;
            const targetDispIdent = lookupManagedDisplayIdentifier(displays, targetSpaceId);
            const crossDisplayByManagedSpace = !hasExplicitDisplayIds &&
                hubDispIdent !== undefined &&
                targetDispIdent !== undefined &&
                hubDispIdent !== targetDispIdent;
            if (crossDisplayById ||
                crossDisplayByManagedSpace ||
                crossDisplayByPrimaryFlag) {
                return makeCrossDisplay(origHubSpaceId, targetSpaceId);
            }
            if (origHubSpaceId !== undefined &&
                targetSpaces.includes(origHubSpaceId)) {
                return { kind: 'same_space', origHubSpaceId };
            }
            return {
                kind: 'cross_space_desktop',
                ...(origHubSpaceId !== undefined ? { origHubSpaceId } : {}),
                targetSpaceId,
            };
        }
        if (crossDisplayById || crossDisplayByPrimaryFlag) {
            return makeCrossDisplay(origHubSpaceId);
        }
        if (!input.targetOnScreen &&
            !input.targetMinimized &&
            !input.targetHidden) {
            return {
                kind: 'cross_space_desktop',
                ...(origHubSpaceId !== undefined ? { origHubSpaceId } : {}),
            };
        }
        return {
            kind: 'same_space',
            ...(origHubSpaceId !== undefined ? { origHubSpaceId } : {}),
        };
    }
    if (crossDisplayById || crossDisplayByPrimaryFlag) {
        return makeCrossDisplay();
    }
    if (!input.targetOnScreen && !input.targetMinimized && !input.targetHidden) {
        return { kind: 'cross_space_desktop' };
    }
    return { kind: 'same_space' };
}
/**
 * Loads `hub_window_space.node` from its fixed bundle-relative location
 * relative to compiled `dist/computer/hubWindowSpace.js`:
 *   - Packaged (`Contents/Resources/app.asar/dist/computer` or
 *     `Contents/Resources/app/dist/computer`):
 *     `Contents/Resources/bin/hub_window_space.node` (outside `app.asar`).
 *   - Unpackaged dev (`<repo>/dist/computer`):
 *     `<repo>/bin/hub_window_space.node`.
 */
function requireBundledHubWindowSpaceAddon(isPackaged) {
    if (isPackaged) {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return require('../../../bin/hub_window_space.node');
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../../bin/hub_window_space.node');
}
let cachedBridge;
/**
 * Loads (and caches) `bin/hub_window_space.node` on macOS, returning a
 * fail-safe unavailable bridge whenever absent or unsupported.
 */
function loadHubWindowSpaceBridge(options) {
    const useCache = !options?.bypassCache && !options?.loadAddon;
    if (useCache && cachedBridge) {
        return cachedBridge;
    }
    const platform = options?.platform ?? process.platform;
    if (platform !== 'darwin') {
        if (useCache) {
            cachedBridge = exports.UNAVAILABLE_HUB_WINDOW_SPACE;
        }
        return exports.UNAVAILABLE_HUB_WINDOW_SPACE;
    }
    const isPackaged = options?.isPackaged ?? /[\\/]app\.asar(?:[\\/]|$)/.test(__dirname);
    try {
        const load = options?.loadAddon ?? requireBundledHubWindowSpaceAddon;
        const bridge = wrapHubWindowSpaceAddon(load(isPackaged));
        if (useCache) {
            cachedBridge = bridge;
        }
        return bridge;
    }
    catch (err) {
        options?.log?.(`[ComputerUse] hub_window_space addon unavailable (using public fallback): ${String(err)}`);
        if (useCache) {
            cachedBridge = exports.UNAVAILABLE_HUB_WINDOW_SPACE;
        }
        return exports.UNAVAILABLE_HUB_WINDOW_SPACE;
    }
}
