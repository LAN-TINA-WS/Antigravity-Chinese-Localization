"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VALID_PARTITION_RE = exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = exports.CHROME_COOKIE_IMPORT_FLAG = exports.CUA_WINDOWS_FLAG = exports.CUA_MACOS_FLAG = exports.RC_BROWSER_STREAM_FLAG = exports.CUSTOM_WINDOW_CONTROLS_FLAG = exports.WCV_THREE_LAYER_STACK_FLAG = exports.WINDOW_ORIGIN = exports.LS_LOG_FILE_NAME = exports.DYNAMIC_PORT = void 0;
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
exports.CHROME_COOKIE_IMPORT_FLAG = 'enable-browser-chrome-cookie-import';
exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = 'jetski.developer.customFlagOverrides';
/** Matches valid persistent Antigravity Hub browser session partition names. */
exports.VALID_PARTITION_RE = /^persist:hub-browser-[a-zA-Z0-9_-]+$/;
