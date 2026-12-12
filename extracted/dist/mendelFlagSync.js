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
exports.MENDEL_EMPTY_RETRY_DELAY_MS = exports.MENDEL_POLL_INTERVAL_MS = exports.MENDEL_POLL_TIMEOUT_MS = void 0;
exports.parseMendelBoolFlag = parseMendelBoolFlag;
exports.parseMendelKillSwitchFlag = parseMendelKillSwitchFlag;
exports.evaluateRemoteControlBrowserStreamEnabled = evaluateRemoteControlBrowserStreamEnabled;
exports.startMendelFlagSync = startMendelFlagSync;
const http = __importStar(require("node:http"));
const constants_1 = require("./constants");
/** Wall-clock deadline in milliseconds for a single GetMendelFlags loopback RPC. */
exports.MENDEL_POLL_TIMEOUT_MS = 15000;
/** Interval in milliseconds between background GetMendelFlags loopback polls. */
exports.MENDEL_POLL_INTERVAL_MS = 60000;
/**
 * Delay in milliseconds before one follow-up poll when an explicit `refresh()`
 * observes an empty snapshot. Set deliberately just above the Language
 * Server's on-demand Mendel retry cooldown (`onDemandRetryCooldown`, 3s, in
 * google3 `third_party/jetski/experiments/mendel_state_cache.go`); the two
 * values must change together.
 */
exports.MENDEL_EMPTY_RETRY_DELAY_MS = 3500;
const GET_MENDEL_FLAGS_PATH = '/exa.language_server_pb.LanguageServerService/GetMendelFlags';
const REQUEST_BODY = '{}';
const MAX_RESPONSE_BYTES = 1024 * 1024;
function isRecord(value) {
    return typeof value === 'object' && value !== null;
}
/**
 * Evaluates `flagKey` against a decoded `GetMendelFlags` JSON response payload.
 * Returns `undefined` when `experimentConfig.experiments` is absent or empty so
 * callers preserve prior persisted state until a non-empty snapshot arrives.
 */
function parseMendelBoolFlag(body, flagKey) {
    const config = isRecord(body) ? body.experimentConfig : undefined;
    const experiments = isRecord(config) ? config.experiments : undefined;
    if (!Array.isArray(experiments) || experiments.length === 0) {
        return undefined;
    }
    return experiments.some((entry) => isRecord(entry) &&
        entry.keyString === flagKey &&
        (entry.disabled === undefined || entry.disabled === false));
}
/**
 * Evaluates a default-on (kill-switch) boolean flag against a decoded
 * `GetMendelFlags` response payload. Returns `undefined` when the snapshot is
 * empty OR when `flagKey` is omitted (so older servers never flip a default-true
 * flag off); returns `false` when present with `disabled === true`, and `true`
 * when present and not disabled.
 */
function parseMendelKillSwitchFlag(body, flagKey) {
    const config = isRecord(body) ? body.experimentConfig : undefined;
    const experiments = isRecord(config) ? config.experiments : undefined;
    if (!Array.isArray(experiments) || experiments.length === 0) {
        return undefined;
    }
    let sawFlag = false;
    let enabled = false;
    for (const entry of experiments) {
        if (!isRecord(entry) || entry.keyString !== flagKey) {
            continue;
        }
        sawFlag = true;
        if (entry.disabled === undefined || entry.disabled === false) {
            enabled = true;
        }
    }
    return sawFlag ? enabled : undefined;
}
/**
 * Evaluates whether the Remote Control built-in browser stream actuator is
 * enabled (default off), giving boolean `customFlagOverrides` precedence over
 * unpackaged `AGY_ENABLE_RC_BROWSER_STREAM=1` and synced Mendel storage.
 */
function evaluateRemoteControlBrowserStreamEnabled(items, env = process.env, packaged = true) {
    const rawOverrides = items?.[constants_1.CUSTOM_FLAG_OVERRIDES_STORAGE_KEY];
    if (typeof rawOverrides === 'string') {
        try {
            const parsed = JSON.parse(rawOverrides);
            if (isRecord(parsed) && !Array.isArray(parsed)) {
                const override = parsed[constants_1.RC_BROWSER_STREAM_FLAG];
                if (typeof override === 'boolean') {
                    return override;
                }
            }
        }
        catch {
            // Ignore malformed customFlagOverrides JSON and fall through.
        }
    }
    if (!packaged && env.AGY_ENABLE_RC_BROWSER_STREAM === '1') {
        return true;
    }
    const saved = items?.[constants_1.RC_BROWSER_STREAM_FLAG];
    return saved === true || saved === 'true';
}
function fetchMendelFlags(port, csrfToken, requestImpl, setAbort) {
    return new Promise((resolve) => {
        let settled = false;
        let hasResponse = false;
        let req;
        let activeRes;
        const destroyStreams = () => {
            for (const stream of [activeRes, req]) {
                try {
                    stream?.destroy();
                }
                catch {
                    // Ignore teardown errors on already-closed streams.
                }
            }
        };
        const timer = setTimeout(() => {
            settle(undefined);
            destroyStreams();
        }, exports.MENDEL_POLL_TIMEOUT_MS);
        timer.unref?.();
        function settle(value) {
            if (settled) {
                return;
            }
            settled = true;
            clearTimeout(timer);
            setAbort(undefined);
            resolve(value);
        }
        setAbort(() => {
            settle(undefined);
            destroyStreams();
        });
        try {
            req = requestImpl({
                hostname: '127.0.0.1',
                port,
                path: GET_MENDEL_FLAGS_PATH,
                method: 'POST',
                // Disable global keep-alive pooling across LS restarts and quit.
                agent: false,
                headers: {
                    'content-type': 'application/json',
                    'connect-protocol-version': '1',
                    'x-codeium-csrf-token': csrfToken,
                    'content-length': '2',
                },
            }, (res) => {
                hasResponse = true;
                activeRes = res;
                res.on('error', () => settle(undefined));
                res.on('close', () => settle(undefined));
                if (res.statusCode !== 200) {
                    res.resume();
                    settle(undefined);
                    return;
                }
                const chunks = [];
                let totalBytes = 0;
                res.on('data', (chunk) => {
                    if (settled) {
                        return;
                    }
                    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                    totalBytes += buf.length;
                    if (totalBytes > MAX_RESPONSE_BYTES) {
                        settle(undefined);
                        destroyStreams();
                        return;
                    }
                    chunks.push(buf);
                });
                res.on('end', () => {
                    if (settled || res.complete === false) {
                        settle(undefined);
                        return;
                    }
                    try {
                        const raw = Buffer.concat(chunks, totalBytes).toString('utf8');
                        settle(raw ? JSON.parse(raw) : undefined);
                    }
                    catch {
                        settle(undefined);
                    }
                });
            });
            req.on('error', () => settle(undefined));
            req.on('close', () => {
                if (!hasResponse) {
                    settle(undefined);
                }
            });
            if (settled) {
                destroyStreams();
                return;
            }
            req.end(REQUEST_BODY);
        }
        catch {
            settle(undefined);
            destroyStreams();
        }
    });
}
/**
 * Polls the local Language Server's `GetMendelFlags` endpoint on startup, port
 * transitions, explicit refreshes, and a background interval, persisting changes
 * to `WCV_THREE_LAYER_STACK_FLAG`, `RC_BROWSER_STREAM_FLAG`, `CUA_MACOS_FLAG`,
 * `CUA_WINDOWS_FLAG` and `CUSTOM_WINDOW_CONTROLS_FLAG` in `storageManager`. The default-off flags (RC, CUA) are written `'true'`
 * when on, and `'false'` only over an earlier value, so a user who never had
 * them on gets no new key.
 */
function startMendelFlagSync(options) {
    const { csrfToken, storageManager, requestImpl = http.request } = options;
    let activePort = 0;
    let epoch = 0;
    let disposed = false;
    let intervalHandle;
    let retryTimer;
    let inFlight;
    let trailingInFlight;
    let abortInFlight;
    let chromeCookieImportEnabled = false;
    let syncedSnapshot = false;
    function clearRetryTimer() {
        clearTimeout(retryTimer);
        retryTimer = undefined;
    }
    function resetCycle(nextPort) {
        epoch += 1;
        activePort = nextPort;
        chromeCookieImportEnabled = false;
        syncedSnapshot = false;
        clearInterval(intervalHandle);
        intervalHandle = undefined;
        clearRetryTimer();
        trailingInFlight = undefined;
        const abort = abortInFlight;
        abortInFlight = undefined;
        inFlight = undefined;
        abort?.();
    }
    async function runPoll(port, runEpoch, retryOnEmpty) {
        const body = await fetchMendelFlags(port, csrfToken, requestImpl, (abort) => {
            if (!disposed && runEpoch === epoch) {
                abortInFlight = abort;
            }
        });
        if (disposed || runEpoch !== epoch) {
            return;
        }
        const wcvEnabled = parseMendelBoolFlag(body, constants_1.WCV_THREE_LAYER_STACK_FLAG);
        const rcEnabled = parseMendelBoolFlag(body, constants_1.RC_BROWSER_STREAM_FLAG);
        // Same snapshot, so undefined exactly when wcv / rc are.
        const cuaEnabled = parseMendelBoolFlag(body, constants_1.CUA_MACOS_FLAG);
        const cuaWindowsEnabled = parseMendelBoolFlag(body, constants_1.CUA_WINDOWS_FLAG);
        const bgPermissiveEnabled = parseMendelBoolFlag(body, constants_1.CUA_BG_PERMISSIVE_FLAG);
        const cuaFgStageModeEnabled = parseMendelBoolFlag(body, constants_1.CUA_FG_STAGE_MODE_FLAG);
        const customControlsEnabled = parseMendelBoolFlag(body, constants_1.CUSTOM_WINDOW_CONTROLS_FLAG);
        const cookieImportEnabled = parseMendelBoolFlag(body, constants_1.CHROME_COOKIE_IMPORT_FLAG);
        const fgScreenIndicatorEnabled = parseMendelBoolFlag(body, constants_1.CUA_FG_SCREEN_INDICATOR_FLAG);
        const killSwitches = [
            constants_1.CUA_BG_PASSTHROUGH_FLAG,
            constants_1.CUA_BG_INPUT_FLAG,
            constants_1.CUA_AX_DIFF_FLAG,
            constants_1.CUA_TRAY_FLAG,
        ].map((flag) => [flag, parseMendelKillSwitchFlag(body, flag)]);
        if (wcvEnabled === undefined ||
            rcEnabled === undefined ||
            cuaEnabled === undefined ||
            cuaWindowsEnabled === undefined ||
            bgPermissiveEnabled === undefined ||
            cuaFgStageModeEnabled === undefined ||
            customControlsEnabled === undefined ||
            cookieImportEnabled === undefined ||
            fgScreenIndicatorEnabled === undefined) {
            syncedSnapshot = false;
            if (retryOnEmpty && retryTimer === undefined && activePort > 0) {
                retryTimer = setTimeout(() => {
                    retryTimer = undefined;
                    void launchPoll(false);
                }, exports.MENDEL_EMPTY_RETRY_DELAY_MS);
                retryTimer.unref?.();
            }
            return;
        }
        clearRetryTimer();
        chromeCookieImportEnabled = cookieImportEnabled;
        const nextWcvVal = wcvEnabled ? 'true' : 'false';
        const nextRcVal = rcEnabled ? 'true' : 'false';
        try {
            const currentItems = await storageManager.getItems();
            if (disposed || runEpoch !== epoch) {
                return;
            }
            const updates = {};
            if (currentItems[constants_1.WCV_THREE_LAYER_STACK_FLAG] !== nextWcvVal) {
                updates[constants_1.WCV_THREE_LAYER_STACK_FLAG] = nextWcvVal;
            }
            if (rcEnabled
                ? currentItems[constants_1.RC_BROWSER_STREAM_FLAG] !== 'true'
                : currentItems[constants_1.RC_BROWSER_STREAM_FLAG] !== undefined &&
                    currentItems[constants_1.RC_BROWSER_STREAM_FLAG] !== nextRcVal) {
                updates[constants_1.RC_BROWSER_STREAM_FLAG] = nextRcVal;
            }
            // Synced for live computer-use activation/teardown (storageManager.onDidChange
            // in src/main.ts) and cached for the next launch (src/computer/gate.ts).
            // Each OS's flag is cached under its own key; the gate reads only the
            // running OS's.
            for (const [flag, enabled] of [
                [constants_1.CUA_MACOS_FLAG, cuaEnabled],
                [constants_1.CUA_WINDOWS_FLAG, cuaWindowsEnabled],
                [constants_1.CUA_BG_PERMISSIVE_FLAG, bgPermissiveEnabled],
                [constants_1.CUA_FG_STAGE_MODE_FLAG, cuaFgStageModeEnabled],
                [constants_1.CUA_FG_SCREEN_INDICATOR_FLAG, fgScreenIndicatorEnabled],
            ]) {
                const saved = currentItems[flag];
                if (enabled ? saved !== 'true' : saved !== undefined && saved !== 'false') {
                    updates[flag] = enabled ? 'true' : 'false';
                }
            }
            // Written like WCV_THREE_LAYER_STACK_FLAG, so turning it off reaches
            // users who had it on (read when a window is created).
            const nextCustomControlsVal = customControlsEnabled ? 'true' : 'false';
            if (currentItems[constants_1.CUSTOM_WINDOW_CONTROLS_FLAG] !== nextCustomControlsVal) {
                updates[constants_1.CUSTOM_WINDOW_CONTROLS_FLAG] = nextCustomControlsVal;
            }
            for (const [flag, enabled] of killSwitches) {
                if (enabled === undefined) {
                    continue;
                }
                const nextVal = enabled ? 'true' : 'false';
                if (currentItems[flag] !== nextVal) {
                    updates[flag] = nextVal;
                }
            }
            if (Object.keys(updates).length === 0) {
                syncedSnapshot = true;
                return;
            }
            await storageManager.updateItems(updates);
            if (!disposed && runEpoch === epoch) {
                syncedSnapshot = true;
            }
        }
        catch {
            // Contain StorageFullError and transient disk errors so background polls
            // never emit unhandled rejections or wedge inFlight.
        }
    }
    function launchPoll(retryOnEmpty) {
        if (disposed || activePort <= 0) {
            return Promise.resolve();
        }
        if (inFlight) {
            return inFlight;
        }
        if (retryOnEmpty) {
            clearRetryTimer();
        }
        const runEpoch = epoch;
        const port = activePort;
        const runPromise = runPoll(port, runEpoch, retryOnEmpty).finally(() => {
            if (inFlight === runPromise) {
                inFlight = undefined;
            }
        });
        inFlight = runPromise;
        return runPromise;
    }
    function refresh() {
        if (disposed || activePort <= 0) {
            return Promise.resolve();
        }
        if (!inFlight) {
            return launchPoll(true);
        }
        if (!trailingInFlight) {
            const queuedEpoch = epoch;
            const trailing = inFlight.then(() => {
                if (trailingInFlight === trailing) {
                    trailingInFlight = undefined;
                }
                if (!disposed && queuedEpoch === epoch && activePort > 0) {
                    return launchPoll(true);
                }
            });
            trailingInFlight = trailing;
        }
        return trailingInFlight;
    }
    function onPortChanged(newPort) {
        if (disposed) {
            return;
        }
        resetCycle(newPort);
        if (newPort <= 0) {
            return;
        }
        void launchPoll(false);
        intervalHandle = setInterval(() => {
            void launchPoll(false);
        }, exports.MENDEL_POLL_INTERVAL_MS);
        intervalHandle.unref?.();
    }
    function dispose() {
        if (disposed) {
            return;
        }
        disposed = true;
        resetCycle(0);
    }
    onPortChanged(options.port);
    const isChromeCookieImportEnabled = () => !disposed && chromeCookieImportEnabled;
    const hasSyncedSnapshot = () => !disposed && syncedSnapshot;
    return {
        refresh,
        onPortChanged,
        isChromeCookieImportEnabled,
        hasSyncedSnapshot,
        dispose,
    };
}
