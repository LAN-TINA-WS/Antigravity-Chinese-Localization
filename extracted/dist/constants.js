"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VALID_PARTITION_RE = exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = exports.CHROME_COOKIE_IMPORT_FLAG = exports.CUA_AX_DIFF_FLAG = exports.CUA_BG_INPUT_FLAG = exports.CUA_TRAY_FLAG = exports.CUA_BG_PERMISSIVE_FLAG = exports.CUA_BG_PASSTHROUGH_FLAG = exports.CUA_FG_SCREEN_INDICATOR_FLAG = exports.CUA_FG_STAGE_MODE_FLAG = exports.CUA_WINDOWS_FLAG = exports.CUA_MACOS_FLAG = exports.RC_BROWSER_STREAM_FLAG = exports.CUSTOM_WINDOW_CONTROLS_FLAG = exports.WCV_THREE_LAYER_STACK_FLAG = exports.WINDOW_ORIGIN = exports.LS_LOG_FILE_NAME = exports.DYNAMIC_PORT = void 0;
/** Pass 0 to the LS so the OS assigns an available port automatically. */
exports.DYNAMIC_PORT = 0;
exports.LS_LOG_FILE_NAME = 'language_server.log';
exports.WINDOW_ORIGIN = 'https://127.0.0.1';
exports.WCV_THREE_LAYER_STACK_FLAG = 'enable-wcv-three-layer-stack';
/**
 * Whether local Windows and Linux Hub windows draw their own window buttons
 * (isCustomWindowControlsEnabled in utils.ts). Also the app storage key under
 * which mendelFlagSync caches the server value.
 */
exports.CUSTOM_WINDOW_CONTROLS_FLAG = 'enable-custom-window-controls';
exports.RC_BROWSER_STREAM_FLAG = 'enable-remote-control-hub-browser-stream';
/**
 * Computer use on macOS (src/computer/gate.ts). Also the app storage key under
 * which mendelFlagSync caches the server value for the next launch.
 */
exports.CUA_MACOS_FLAG = 'enable-agy-hub-cua-macos';
/**
 * Computer use on Windows (src/computer/gate.ts), cached like
 * {@link CUA_MACOS_FLAG}. Each OS reads only its own flag.
 */
exports.CUA_WINDOWS_FLAG = 'enable-agy-hub-cua-windows';
/**
 * Foreground Side-by-Side Stage Mode: tiles AGY Hub left (~38%) and controlled
 * app right (~62%) with a dimmed normal-level backdrop behind those 2 windows
 * during active foreground control (src/computer/gate.ts, default off).
 */
exports.CUA_FG_STAGE_MODE_FLAG = 'enable-agy-hub-cua-fg-stage-mode';
/**
 * Full-screen perimeter glow + floating HUD banner when an agent actively
 * controls the foreground screen (src/computer/gate.ts, default off). Cached
 * under this key by mendelFlagSync.
 */
exports.CUA_FG_SCREEN_INDICATOR_FLAG = 'enable-agy-hub-cua-fg-screen-indicator';
/**
 * Allow user mouse/keyboard pass-through on apps locked by background agents
 * (default on; Mendel `disabled: true` or `AGY_CUA_BG_PASSTHROUGH=0` restores
 * legacy blocking AppLock panels).
 */
exports.CUA_BG_PASSTHROUGH_FLAG = 'enable-agy-hub-cua-bg-passthrough';
/**
 * Permissive background computer use on macOS (`src/computer/gate.ts`, default
 * off): permits background focus and typing/keys (`ax_type`, `ax_key`,
 * `ax_set_value`) into unfocused `AXWebArea` inputs of bound non-browser apps.
 */
exports.CUA_BG_PERMISSIVE_FLAG = 'enable-agy-hub-cua-bg-permissive';
/**
 * Menu bar computer-use status section (`src/computer/gate.ts`, default on for
 * Insiders; Mendel `disabled: true` or `AGY_CUA_TRAY=0` disables it).
 */
exports.CUA_TRAY_FLAG = 'enable-agy-hub-cua-tray';
/**
 * Background input through private SkyLight SPI (`src/computer/gate.ts`,
 * default on for Insiders; Mendel `disabled: true` or `AGY_CUA_BG_INPUT=0`
 * disables it).
 */
exports.CUA_BG_INPUT_FLAG = 'enable-agy-hub-cua-bg-input';
/**
 * AX snapshot diffs (`src/computer/gate.ts`, default on for Insiders; Mendel
 * `disabled: true` or `AGY_CUA_AX_DIFF=0` disables it).
 */
exports.CUA_AX_DIFF_FLAG = 'enable-agy-hub-cua-ax-diff';
exports.CHROME_COOKIE_IMPORT_FLAG = 'enable-browser-chrome-cookie-import';
exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = 'jetski.developer.customFlagOverrides';
/** Matches valid persistent Antigravity Hub browser session partition names. */
exports.VALID_PARTITION_RE = /^persist:hub-browser-[a-zA-Z0-9_-]+$/;
