"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsService = exports.DEFAULTS = exports.SettingKey = void 0;
const utils_1 = require("../utils");
// Setting keys
var SettingKey;
(function (SettingKey) {
    SettingKey["RUN_IN_BACKGROUND"] = "runInBackground";
    SettingKey["KEEP_COMPUTER_AWAKE"] = "keepComputerAwake";
    SettingKey["AUTO_CHECK_FOR_UPDATES"] = "autoCheckForUpdates";
})(SettingKey || (exports.SettingKey = SettingKey = {}));
// Default values
exports.DEFAULTS = new Map([
    // The following setting is only on by default for macOS because closing
    // all windows without quitting is standard macOS behavior. On Linux and
    // Windows, tray icons are less discoverable or unsupported by default,
    // and closing all windows is expected to quit the application.
    [SettingKey.RUN_IN_BACKGROUND, process.platform === 'darwin'],
    [SettingKey.KEEP_COMPUTER_AWAKE, false],
    [SettingKey.AUTO_CHECK_FOR_UPDATES, true],
]);
/**
 * A thin wrapper around StorageManager to listen for changes
 * in settings and apply their side effects.
 */
class SettingsService {
    constructor(storageManager) {
        this.storageManager = storageManager;
        this.storageManager.onDidChange((changes) => {
            this.applySideEffects(changes);
        });
        void this.initialize();
    }
    async initialize() {
        const items = await this.storageManager.getItems();
        this.applySideEffects(items);
    }
    applySideEffects(settings) {
        const val = settings[SettingKey.KEEP_COMPUTER_AWAKE];
        if (val !== undefined) {
            const preventSleep = val === null
                ? exports.DEFAULTS.get(SettingKey.KEEP_COMPUTER_AWAKE)
                : val === 'true';
            utils_1.SleepBlocker.getInstance().shouldKeepComputerAwake(preventSleep);
        }
    }
    async getSetting(key) {
        const items = await this.storageManager.getItems();
        const val = items[key];
        if (val === undefined || val === null) {
            return exports.DEFAULTS.get(key) ?? false;
        }
        return val === 'true';
    }
    onSettingChanged(key, listener) {
        return this.storageManager.onDidChange((changes) => {
            const val = changes[key];
            if (val !== undefined) {
                listener(val === null ? exports.DEFAULTS.get(key) : val === 'true');
            }
        });
    }
}
exports.SettingsService = SettingsService;
