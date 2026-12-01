"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = exports.CUA_MACOS_FLAG = exports.RC_BROWSER_STREAM_FLAG = exports.CUSTOM_WINDOW_CONTROLS_FLAG = exports.WCV_THREE_LAYER_STACK_FLAG = exports.WINDOW_ORIGIN = exports.LS_LOG_FILE_NAME = exports.DYNAMIC_PORT = void 0;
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
exports.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY = 'jetski.developer.customFlagOverrides';
