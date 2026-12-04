"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getChromeUserDataDirs = getChromeUserDataDirs;
const os = __importStar(require("os"));
const path = __importStar(require("path"));
/**
 * Pure, Electron-free resolver for candidate Chrome `User Data` directories in
 * channel priority order (Stable, Beta, Canary/Unstable).
 *
 * On `darwin` and `linux`, passing `appDataPath = ''` explicitly disables OS
 * fallback and returns `[]`. On `win32`, `localAppDataPath` takes precedence
 * over `appDataPath` (Chrome stores `User Data` under `%LOCALAPPDATA%`); pass
 * `localAppDataPath = ''` and `homePath = ''` (with empty or omitted
 * `appDataPath`) to return `[]`.
 */
function getChromeUserDataDirs(platform = process.platform, appDataPath, localAppDataPath = process.env.LOCALAPPDATA, homePath = os.homedir(), xdgConfigHome = process.env.XDG_CONFIG_HOME) {
    const dirs = (base, names, tail = '') => base
        ? names.map((c) => path.join(base, ...c.split('/'), ...(tail ? [tail] : [])))
        : [];
    if (platform === 'darwin') {
        const base = appDataPath ??
            (homePath ? path.join(homePath, 'Library/Application Support') : '');
        return dirs(base, [
            'Google/Chrome',
            'Google/Chrome Beta',
            'Google/Chrome Canary',
        ]);
    }
    if (platform === 'linux') {
        const base = appDataPath ??
            (xdgConfigHome || (homePath ? path.join(homePath, '.config') : ''));
        return dirs(base, [
            'google-chrome',
            'google-chrome-beta',
            'google-chrome-unstable',
        ]);
    }
    if (platform === 'win32') {
        const base = localAppDataPath ||
            appDataPath ||
            (homePath ? path.join(homePath, 'AppData/Local') : '');
        return dirs(base, ['Google/Chrome', 'Google/Chrome Beta', 'Google/Chrome SxS'], 'User Data');
    }
    return [];
}
