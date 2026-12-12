"use strict";
/**
 * When computer use runs in the Hub, and which environment it reads.
 *
 * Computer use (the `computer` actuator, the desktop helper and the live
 * preview) starts when, in this order:
 * 1. in an unpackaged build only, AGY_ENABLE_CUA=1 (dev / E2E harness): on;
 * 2. the custom flag override of the running OS's flag is a boolean (Hub
 *    Developer Settings, persisted as `jetski.developer.customFlagOverrides`):
 *    that value, so `false` opts out of a server-side rollout;
 * 3. otherwise the server's Mendel value of that flag, cached in app storage
 *    by src/mendelFlagSync.ts at the last poll: on iff `'true'`.
 * Anything else (no cache yet, `'false'`, unreadable storage) is off.
 *
 * The flag is per OS ({@link cuaFlagFor}): `enable-agy-hub-cua-macos` on
 * macOS, `enable-agy-hub-cua-windows` on Windows. Neither OS reads the
 * other's flag, and an OS without a flag is always off.
 *
 * Evaluated at startup and re-evaluated live whenever src/mendelFlagSync.ts or
 * Developer Settings updates app storage (src/main.ts): on Insiders (or when
 * already enabled at startup), the loopback WebRTC switch and viewer allowlist
 * are configured before app ready so computer use activates live on the first
 * Mendel poll and tears down live when turned off, while Stable keeps WebRTC
 * untouched until enabled and picked up on launch.
 *
 * Storage is renderer-writable, so this is a convenience gate, not a security
 * boundary: the LS's own flag, per-app consent and the macOS TCC grants stay
 * authoritative.
 *
 * Node-only, no Electron (callers pass `app.isPackaged`).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUA_FG_SCREEN_INDICATOR_FLAG = exports.CUA_FG_STAGE_MODE_FLAG = exports.CUA_AX_DIFF_FLAG = exports.CUA_BG_PERMISSIVE_FLAG = exports.CUA_BG_PASSTHROUGH_FLAG = exports.CUA_BG_INPUT_FLAG = exports.WINDOWS_HELPER_ENV_ALLOWLIST = exports.HELPER_ENV_ALLOWLIST = exports.MAX_PREVIEW_SLOTS = exports.MIN_PREVIEW_SLOTS = exports.DEFAULT_PREVIEW_SLOTS = exports.MAX_PREVIEW_SLOTS_KEY = exports.STOP_ALL_SHORTCUT_KEY = exports.CUA_TRAY_FLAG = exports.CUSTOM_FLAG_OVERRIDES_KEY = exports.CUA_FLAG = void 0;
exports.cuaFlagFor = cuaFlagFor;
exports.cuaFlagOverride = cuaFlagOverride;
exports.customFlagOverride = customFlagOverride;
exports.isCuaTrayEnabled = isCuaTrayEnabled;
exports.stopAllShortcut = stopAllShortcut;
exports.resolveMaxPreviewSlots = resolveMaxPreviewSlots;
exports.cuaServerFlagCached = cuaServerFlagCached;
exports.isComputerUseEnabled = isComputerUseEnabled;
exports.cuaEnv = cuaEnv;
exports.helperEnv = helperEnv;
exports.isCuaBgInputEnabled = isCuaBgInputEnabled;
exports.isCuaBgPassthroughEnabled = isCuaBgPassthroughEnabled;
exports.isCuaBgPermissiveEnabled = isCuaBgPermissiveEnabled;
exports.isCuaAxDiffEnabled = isCuaAxDiffEnabled;
exports.isCuaFgStageModeEnabled = isCuaFgStageModeEnabled;
exports.isCuaFgScreenIndicatorEnabled = isCuaFgScreenIndicatorEnabled;
const constants_1 = require("../constants");
Object.defineProperty(exports, "CUA_AX_DIFF_FLAG", { enumerable: true, get: function () { return constants_1.CUA_AX_DIFF_FLAG; } });
Object.defineProperty(exports, "CUA_BG_INPUT_FLAG", { enumerable: true, get: function () { return constants_1.CUA_BG_INPUT_FLAG; } });
Object.defineProperty(exports, "CUA_BG_PASSTHROUGH_FLAG", { enumerable: true, get: function () { return constants_1.CUA_BG_PASSTHROUGH_FLAG; } });
Object.defineProperty(exports, "CUA_BG_PERMISSIVE_FLAG", { enumerable: true, get: function () { return constants_1.CUA_BG_PERMISSIVE_FLAG; } });
Object.defineProperty(exports, "CUA_FG_STAGE_MODE_FLAG", { enumerable: true, get: function () { return constants_1.CUA_FG_STAGE_MODE_FLAG; } });
Object.defineProperty(exports, "CUA_FG_SCREEN_INDICATOR_FLAG", { enumerable: true, get: function () { return constants_1.CUA_FG_SCREEN_INDICATOR_FLAG; } });
Object.defineProperty(exports, "CUA_TRAY_FLAG", { enumerable: true, get: function () { return constants_1.CUA_TRAY_FLAG; } });
const protocol_1 = require("../desktopHost/protocol");
/** The macOS flag (the default of the functions below). */
exports.CUA_FLAG = constants_1.CUA_MACOS_FLAG;
exports.CUSTOM_FLAG_OVERRIDES_KEY = constants_1.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY;
/** The flag that turns computer use on for `platform`; undefined: never on. */
function cuaFlagFor(platform) {
    switch (platform) {
        case 'darwin':
            return constants_1.CUA_MACOS_FLAG;
        case 'win32':
            return constants_1.CUA_WINDOWS_FLAG;
        default:
            return undefined;
    }
}
/** The override's value: true / false when set to a boolean, else undefined. */
function cuaFlagOverride(items, flag = exports.CUA_FLAG) {
    return customFlagOverride(items, flag);
}
/** A custom flag override's boolean value, else undefined. */
function customFlagOverride(items, flag) {
    // A store that failed to load reads as no override.
    const raw = items?.[exports.CUSTOM_FLAG_OVERRIDES_KEY];
    if (typeof raw !== 'string' || !raw) {
        return undefined;
    }
    try {
        const o = JSON.parse(raw);
        if (!o || typeof o !== 'object' || Array.isArray(o)) {
            return undefined;
        }
        const v = o[flag];
        return typeof v === 'boolean' ? v : undefined;
    }
    catch {
        return undefined;
    }
}
/**
 * Reads an Insiders default-on CUA sub-flag (`insiders = true` -> default on,
 * `false` -> default off on Stable unless explicitly enabled):
 * 1. Explicit boolean `customFlagOverrides[flag]` (`true` / `false`);
 * 2. Unpackaged env override `<envName>=0|1`;
 * 3. Synced Mendel kill switch `'false'` / `false` -> `false` (`'true'` does not
 *    override channel gating, so Stable stays default-off even when the server
 *    emits `default_value = true`);
 * 4. Channel default (`insiders`: `true` on Insiders, `false` on Stable).
 */
function defaultOnCuaSubFlag(items, env, packaged, flag, envName, insiders = false) {
    const override = customFlagOverride(items, flag);
    if (override !== undefined) {
        return override;
    }
    if (!packaged) {
        if (env[envName] === '0') {
            return false;
        }
        if (env[envName] === '1') {
            return true;
        }
    }
    const saved = items?.[flag];
    if (saved === false || saved === 'false') {
        return false;
    }
    return insiders;
}
/**
 * The computer-use section of the menu bar status item (P0-2): default on for
 * Insiders (Mendel `disabled: true` / cached `'false'`, boolean custom flag
 * override `false`, or unpackaged `AGY_CUA_TRAY=0` disables it). Refreshed
 * live via `refreshComputerSubFlags()`.
 */
function isCuaTrayEnabled(items, env, packaged, insiders = false) {
    return defaultOnCuaSubFlag(items, env, packaged, constants_1.CUA_TRAY_FLAG, 'AGY_CUA_TRAY', insiders);
}
/**
 * The accelerator of the global Stop all shortcut (P0-2): the
 * `computer.stopAllShortcut` app storage item (a JSON string or a bare one),
 * else none. Electron accelerator syntax, e.g. "CommandOrControl+Shift+.".
 */
exports.STOP_ALL_SHORTCUT_KEY = 'computer.stopAllShortcut';
function stopAllShortcut(items) {
    const raw = items?.[exports.STOP_ALL_SHORTCUT_KEY];
    if (typeof raw !== 'string' || !raw.trim()) {
        return undefined;
    }
    let v = raw;
    try {
        v = JSON.parse(raw);
    }
    catch {
        // a bare string
    }
    return typeof v === 'string' && v.trim() ? v.trim().slice(0, 64) : undefined;
}
/**
 * How many windows the live preview shows at once: the single
 * `computer.maxPreviewSlots` setting (an app storage item, or a custom flag
 * override of that name in Developer Settings), 1..12, default 6. In an
 * unpackaged build AGY_MAX_PREVIEW_SLOTS wins (dev / E2E). Read at startup.
 */
exports.MAX_PREVIEW_SLOTS_KEY = 'computer.maxPreviewSlots';
exports.DEFAULT_PREVIEW_SLOTS = protocol_1.DEFAULT_VIDEO_SLOTS;
exports.MIN_PREVIEW_SLOTS = 1;
exports.MAX_PREVIEW_SLOTS = protocol_1.MAX_VIDEO_SLOTS;
function resolveMaxPreviewSlots(items, env, packaged) {
    if (!packaged && env.AGY_MAX_PREVIEW_SLOTS) {
        return (0, protocol_1.clampVideoSlots)(env.AGY_MAX_PREVIEW_SLOTS);
    }
    const direct = items[exports.MAX_PREVIEW_SLOTS_KEY];
    if (typeof direct === 'string' && direct.trim()) {
        // Stored by the renderer as JSON (a number or a numeric string).
        let v = direct;
        try {
            v = JSON.parse(direct);
        }
        catch {
            // a bare string
        }
        return (0, protocol_1.clampVideoSlots)(v);
    }
    const raw = items[exports.CUSTOM_FLAG_OVERRIDES_KEY];
    if (typeof raw === 'string' && raw) {
        try {
            const o = JSON.parse(raw);
            if (o && typeof o === 'object' && !Array.isArray(o)) {
                const v = o[exports.MAX_PREVIEW_SLOTS_KEY];
                if (v !== undefined) {
                    return (0, protocol_1.clampVideoSlots)(v);
                }
            }
        }
        catch {
            // ignore a bad overrides blob
        }
    }
    return exports.DEFAULT_PREVIEW_SLOTS;
}
/**
 * The server's flag value as cached by mendelFlagSync at the last poll:
 * true / false, or undefined if never cached (or the store failed to load).
 */
function cuaServerFlagCached(items, flag = exports.CUA_FLAG) {
    const raw = items?.[flag];
    return raw === 'true' ? true : raw === 'false' ? false : undefined;
}
/**
 * Whether computer use starts (see the file comment) on `platform` (macOS
 * when omitted). An OS without a flag is off, AGY_ENABLE_CUA included.
 */
function isComputerUseEnabled(items, env, packaged, platform = 'darwin') {
    const flag = cuaFlagFor(platform);
    if (flag === undefined) {
        return false;
    }
    if (!packaged && env.AGY_ENABLE_CUA === '1') {
        return true;
    }
    return (cuaFlagOverride(items, flag) ?? cuaServerFlagCached(items, flag) === true);
}
/**
 * The environment computer use reads its overrides from: as is in an
 * unpackaged build; without any AGY_* variable in a packaged app.
 */
function cuaEnv(env, packaged) {
    if (!packaged) {
        return env;
    }
    const out = {};
    for (const [k, v] of Object.entries(env)) {
        if (!k.startsWith('AGY_')) {
            out[k] = v;
        }
    }
    return out;
}
/** The only variables a packaged app passes to its helper processes. */
exports.HELPER_ENV_ALLOWLIST = [
    'PATH',
    'HOME',
    'TMPDIR',
    'LANG',
];
/**
 * The same on Windows, where the helper is one .exe:
 * - SystemRoot: Windows needs it in every process to find its own DLLs (COM,
 *   WinRT and UI Automation fail to load without it);
 * - PATH and LOCALAPPDATA: how the helper resolves an app name to an .exe
 *   (PATH, and the app execution aliases under LOCALAPPDATA);
 * - TEMP and TMP: the temp directory.
 * Nothing else: no AGY_* (so not AGY_DESKTOP_ALLOW_NO_INPUT_DESKTOP, which
 * lifts the helper's locked-screen gate), no proxy or credential variables.
 */
exports.WINDOWS_HELPER_ENV_ALLOWLIST = [
    'SystemRoot',
    'PATH',
    'LOCALAPPDATA',
    'TEMP',
    'TMP',
];
/**
 * The environment of the desktop helper and the RTC sidecar: the full
 * environment in an unpackaged build (dev and E2E overrides), only
 * {@link HELPER_ENV_ALLOWLIST} in a packaged app (no AGY_*, DYLD_*, ...);
 * {@link WINDOWS_HELPER_ENV_ALLOWLIST} when `platform` is Windows.
 */
function helperEnv(env, packaged, platform = 'darwin') {
    if (!packaged) {
        return env;
    }
    const out = {};
    const allow = platform === 'win32' ? exports.WINDOWS_HELPER_ENV_ALLOWLIST : exports.HELPER_ENV_ALLOWLIST;
    for (const k of allow) {
        if (env[k] !== undefined) {
            out[k] = env[k];
        }
    }
    return out;
}
/**
 * Background input (the helper's SkyLightBridge.swift: background click / key /
 * window_bg_pointer posted through private window server SPI): default on for
 * Insiders (Mendel `disabled: true` / cached `'false'`, boolean custom flag
 * override `false`, or unpackaged `AGY_CUA_BG_INPUT=0` disables it). Gates
 * `ComputerHello.background_keys` and `ComputerHello.background_window_pointer`.
 */
function isCuaBgInputEnabled(items, env, packaged, insiders = false) {
    return defaultOnCuaSubFlag(items, env, packaged, constants_1.CUA_BG_INPUT_FLAG, 'AGY_CUA_BG_INPUT', insiders);
}
/**
 * Whether background-locked apps let user mouse/keyboard input pass through
 * (`enable-agy-hub-cua-bg-passthrough`, default `true`). Precedence:
 * 1. Boolean `customFlagOverrides[CUA_BG_PASSTHROUGH_FLAG]`
 * 2. Unpackaged env override `AGY_CUA_BG_PASSTHROUGH=0|1`
 * 3. Synced Mendel value `'false'` -> false; otherwise `true`.
 */
function isCuaBgPassthroughEnabled(items, env = process.env, packaged = true) {
    const override = customFlagOverride(items, constants_1.CUA_BG_PASSTHROUGH_FLAG);
    if (override !== undefined) {
        return override;
    }
    if (!packaged) {
        if (env.AGY_CUA_BG_PASSTHROUGH === '0') {
            return false;
        }
        if (env.AGY_CUA_BG_PASSTHROUGH === '1') {
            return true;
        }
    }
    const saved = items?.[constants_1.CUA_BG_PASSTHROUGH_FLAG];
    if (saved === false || saved === 'false') {
        return false;
    }
    return true;
}
/**
 * Whether permissive background computer use is enabled
 * (`enable-agy-hub-cua-bg-permissive`, default `false`). Precedence:
 * 1. Boolean `customFlagOverrides[CUA_BG_PERMISSIVE_FLAG]`
 * 2. Unpackaged env override `AGY_CUA_BG_PERMISSIVE=0|1`
 * 3. Synced Mendel value `'true'` -> `true`; otherwise `false`.
 */
function isCuaBgPermissiveEnabled(items, env = process.env, packaged = true) {
    const override = customFlagOverride(items, constants_1.CUA_BG_PERMISSIVE_FLAG);
    if (override !== undefined) {
        return override;
    }
    if (!packaged) {
        if (env.AGY_CUA_BG_PERMISSIVE === '0') {
            return false;
        }
        if (env.AGY_CUA_BG_PERMISSIVE === '1') {
            return true;
        }
    }
    const saved = items?.[constants_1.CUA_BG_PERMISSIVE_FLAG];
    return saved === true || saved === 'true';
}
/**
 * P0-3B AX snapshot diffs (`ComputerHello.ax_diff`): default on for Insiders
 * (Mendel `disabled: true` / cached `'false'`, boolean custom flag override
 * `false`, or unpackaged `AGY_CUA_AX_DIFF=0` disables it). The LS has no flag
 * of its own: it diffs only for an actuator whose Hello advertises `ax_diff`.
 */
function isCuaAxDiffEnabled(items, env, packaged, insiders = false) {
    return defaultOnCuaSubFlag(items, env, packaged, constants_1.CUA_AX_DIFF_FLAG, 'AGY_CUA_AX_DIFF', insiders);
}
/**
 * Whether Foreground Side-by-Side Stage Mode is enabled
 * (`enable-agy-hub-cua-fg-stage-mode`, default `false`). Precedence:
 * 1. Boolean `customFlagOverrides[CUA_FG_STAGE_MODE_FLAG]`
 * 2. Unpackaged env override `AGY_CUA_FG_STAGE_MODE=0|1`
 * 3. Cached Mendel value `'true'` -> true; otherwise `false`.
 */
function isCuaFgStageModeEnabled(items, env = process.env, packaged = true) {
    const override = customFlagOverride(items, constants_1.CUA_FG_STAGE_MODE_FLAG);
    if (override !== undefined) {
        return override;
    }
    if (!packaged) {
        if (env.AGY_CUA_FG_STAGE_MODE === '0') {
            return false;
        }
        if (env.AGY_CUA_FG_STAGE_MODE === '1') {
            return true;
        }
    }
    const saved = items?.[constants_1.CUA_FG_STAGE_MODE_FLAG];
    return saved === true || saved === 'true';
}
/**
 * Whether active foreground execution displays a full-screen perimeter glow +
 * floating HUD banner (`enable-agy-hub-cua-fg-screen-indicator`, default
 * `false`). Precedence:
 * 1. Boolean `customFlagOverrides[CUA_FG_SCREEN_INDICATOR_FLAG]`
 * 2. Unpackaged env override `AGY_CUA_FG_SCREEN_INDICATOR=0|1`
 * 3. Cached Mendel value `'true'` -> true; otherwise `false`.
 */
function isCuaFgScreenIndicatorEnabled(items, env = process.env, packaged = true) {
    const override = customFlagOverride(items, constants_1.CUA_FG_SCREEN_INDICATOR_FLAG);
    if (override !== undefined) {
        return override;
    }
    if (!packaged) {
        if (env.AGY_CUA_FG_SCREEN_INDICATOR === '0') {
            return false;
        }
        if (env.AGY_CUA_FG_SCREEN_INDICATOR === '1') {
            return true;
        }
    }
    const saved = items?.[constants_1.CUA_FG_SCREEN_INDICATOR_FLAG];
    return saved === true || saved === 'true';
}
