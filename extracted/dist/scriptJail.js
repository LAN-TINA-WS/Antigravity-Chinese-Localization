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
exports.SCRIPT_JAIL_PRELOAD_PATH = exports.SCRIPT_JAIL_KILL_GRACE_MS = exports.MAX_SCRIPT_JAIL_STACK_BYTES = exports.MAX_SCRIPT_JAIL_ERROR_DETAIL_CODE_LENGTH = exports.MAX_SCRIPT_JAIL_ERROR_MESSAGE_LENGTH = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES = exports.MAX_SCRIPT_JAIL_RESULT_BYTES = exports.SCRIPT_JAIL_RSS_POLL_INTERVAL_MS = exports.MAX_SCRIPT_JAIL_RSS_KB = exports.MAX_CONSECUTIVE_IDLE_DEATHS = exports.SCRIPT_JAIL_POOL_TARGET_IDLE = exports.MAX_QUEUED_JAILS_GLOBAL = exports.MAX_QUEUED_JAILS_PER_SENDER = exports.MAX_CONCURRENT_JAILS_GLOBAL = exports.MAX_CONCURRENT_JAILS_PER_SENDER = exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS = exports.MIN_SCRIPT_JAIL_TIMEOUT_MS = exports.MAX_SCRIPT_JAIL_TIMEOUT_MS = exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS = exports.SCRIPT_JAIL_BLACKHOLE_PROXY_BYPASS_RULES = exports.SCRIPT_JAIL_BLACKHOLE_PROXY_RULES = exports.SCRIPT_JAIL_PARTITION = exports.SCRIPT_JAIL_PORT_MESSAGE_TYPE = exports.SCRIPT_JAIL_PORT_CHANNEL = exports.SCRIPT_JAIL_PROTOCOL_VERSION = exports.SCRIPT_JAIL_LOCKDOWN_CSP = void 0;
exports.isScriptJailAvailable = isScriptJailAvailable;
exports.isScriptJailSession = isScriptJailSession;
exports.getScriptJailPoolSnapshot = getScriptJailPoolSnapshot;
exports.waitForScriptJailPoolIdle = waitForScriptJailPoolIdle;
exports.resetScriptJailStateForTests = resetScriptJailStateForTests;
exports.resolveScriptJailTimeoutMs = resolveScriptJailTimeoutMs;
exports.assertAuthorizedJailSender = assertAuthorizedJailSender;
exports.hardenScriptJailSession = hardenScriptJailSession;
exports.hardenScriptJailWebContents = hardenScriptJailWebContents;
exports.buildScriptJailWorkerCode = buildScriptJailWorkerCode;
exports.buildScriptJailBootstrapCode = buildScriptJailBootstrapCode;
exports.warmScriptJail = warmScriptJail;
exports.warmScriptJailMain = warmScriptJailMain;
exports.abortScriptInJail = abortScriptInJail;
exports.abortScriptInJailMain = abortScriptInJailMain;
exports.runScriptInJail = runScriptInJail;
exports.runScriptInJailMain = runScriptInJailMain;
/**
 * Ephemeral, zero-egress Electron Script Jail (`runScriptInJail` / `abortScriptInJail` / `warmScriptJail`).
 *
 * Security & Consumer Contract (for AUIT `CL_0` callers, `scriptJailProtocol === 2`):
 * 1. **Hub-side global FIFO admission & Port-as-admission (`window.addEventListener('message', onPort)`)**:
 *    - Register the `message` listener BEFORE calling `electronNative.runScriptInJail(...)`.
 *    - `runScriptInJail` accepts requests into a main-process global FIFO queue (`QUEUED` state,
 *      bounded at `MAX_QUEUED_JAILS_PER_SENDER = 8` / `MAX_QUEUED_JAILS_GLOBAL = 32`) when the
 *      running caps (`MAX_CONCURRENT_JAILS_PER_SENDER = 4` / `MAX_CONCURRENT_JAILS_GLOBAL = 8`)
 *      are full, and only delivers the `MessagePort` on `agy-script-jail:port` once a jail is
 *      actually assigned (`RUNNING` state).
 *    - The per-script `timeoutMs` clock and `512 MB` RSS watchdog start at jail assignment,
 *      not while waiting in the queue. Callers should start their execution budget, capture
 *      page baselines, and mark active actuation upon receiving the `agy-script-jail-port` event.
 *    - Always verify `event.source === window`, `event.data?.type === 'agy-script-jail-port'`,
 *      `event.data?.jailId === jailId`, and `event.ports[0]` so embedded subframes cannot
 *      spoof the port handoff.
 *    - Generate a fresh random `jailId` (e.g. `crypto.randomUUID()`) per invocation.
 * 2. **Host-side RPC validation (`port.onmessage`)**:
 *    - Stage 1 (`pageFacadeBundle`) executes in the same untrusted Worker realm as Stage 2
 *      (`modelScript`) and is NOT a security boundary (Stage 2 can intercept
 *      `MessagePort.prototype.postMessage` and send arbitrary RPC messages).
 *    - The host handler MUST enforce an explicit per-method allowlist with param schemas
 *      (defined AUIT-side), enforce a per-script operation budget (`maxOps`),
 *      call `electronNative.abortScriptJail(jailId)` on the first fatal/schema/budget error,
 *      and call `port.close()` when the run finishes.
 *    - Host-side first failure wins: classify navigation, domain-gate, and takeover errors
 *      from host-side state rather than trusting `result.errorCode` from the jail.
 */
const electron_1 = require("electron");
const crypto = __importStar(require("crypto"));
const path = __importStar(require("path"));
const utils_1 = require("./utils");
const isolatedWorldExec_1 = require("./isolatedWorldExec");
const scriptJailLockdown_1 = require("./scriptJailLockdown");
Object.defineProperty(exports, "SCRIPT_JAIL_LOCKDOWN_CSP", { enumerable: true, get: function () { return scriptJailLockdown_1.SCRIPT_JAIL_LOCKDOWN_CSP; } });
exports.SCRIPT_JAIL_PROTOCOL_VERSION = 2;
exports.SCRIPT_JAIL_PORT_CHANNEL = 'agy-script-jail:port';
exports.SCRIPT_JAIL_PORT_MESSAGE_TYPE = 'agy-script-jail-port';
/** Random per-process non-persistent partition so no `<webview partition="...">` can guess it. */
exports.SCRIPT_JAIL_PARTITION = `agy-script-jail-${crypto.randomUUID()}`;
/** Blackhole proxy routing all proxyable traffic to dead loopback port 9 without localhost bypass. */
exports.SCRIPT_JAIL_BLACKHOLE_PROXY_RULES = 'http://127.0.0.1:9';
exports.SCRIPT_JAIL_BLACKHOLE_PROXY_BYPASS_RULES = '<-loopback>';
// Matches the agent browser's 30 s per-script budget.
exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS = 30000;
exports.MAX_SCRIPT_JAIL_TIMEOUT_MS = 30000;
exports.MIN_SCRIPT_JAIL_TIMEOUT_MS = 50;
exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS = 10000;
exports.MAX_CONCURRENT_JAILS_PER_SENDER = 4;
exports.MAX_CONCURRENT_JAILS_GLOBAL = 8;
exports.MAX_QUEUED_JAILS_PER_SENDER = 8;
exports.MAX_QUEUED_JAILS_GLOBAL = 32;
exports.SCRIPT_JAIL_POOL_TARGET_IDLE = 2;
exports.MAX_CONSECUTIVE_IDLE_DEATHS = 3;
exports.MAX_SCRIPT_JAIL_RSS_KB = 512 * 1024;
exports.SCRIPT_JAIL_RSS_POLL_INTERVAL_MS = 200;
exports.MAX_SCRIPT_JAIL_RESULT_BYTES = 1024 * 1024;
/** Maximum JSON-encoded `params` size (UTF-8 bytes) under `lockdownGlobals`. */
exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES = 64 * 1024;
/** Maximum JSON node count in `params` under `lockdownGlobals`. */
exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES = 1024;
exports.MAX_SCRIPT_JAIL_ERROR_MESSAGE_LENGTH = 4096;
exports.MAX_SCRIPT_JAIL_ERROR_DETAIL_CODE_LENGTH = 64;
exports.MAX_SCRIPT_JAIL_STACK_BYTES = 2 * 1024;
/** Grace period after `close()` on timeout/abort before SIGKILLing an exclusive hung renderer. */
exports.SCRIPT_JAIL_KILL_GRACE_MS = 250;
exports.SCRIPT_JAIL_PRELOAD_PATH = path.join(__dirname, 'scriptJailPreload.js');
const WORKER_ERROR_CODES = new Set([
    'FACADE_ERROR',
    'SYNTAX_ERROR',
    'RUNTIME_ERROR',
    'SERIALIZATION_ERROR',
]);
const MAIN_OWNER_KEY = 'main';
const rendererOwnerKey = (senderId) => `renderer:${senderId}`;
const RESERVED_FACADE_PARAMS = new Set([
    'await',
    'break',
    'case',
    'catch',
    'class',
    'const',
    'continue',
    'debugger',
    'default',
    'delete',
    'do',
    'else',
    'enum',
    'export',
    'extends',
    'false',
    'finally',
    'for',
    'function',
    'if',
    'implements',
    'import',
    'in',
    'instanceof',
    'interface',
    'let',
    'new',
    'null',
    'package',
    'private',
    'protected',
    'public',
    'return',
    'static',
    'super',
    'switch',
    'this',
    'throw',
    'true',
    'try',
    'typeof',
    'undefined',
    'var',
    'void',
    'while',
    'with',
    'yield',
    'eval',
    'arguments',
    'console',
    ...scriptJailLockdown_1.SHADOWED_SCRIPT_JAIL_GLOBALS,
]);
class JailSpawnError extends Error {
}
const queuedJails = new Map();
const activeJails = new Map();
const senderWatchers = new Map();
const pendingKillTimers = new Set();
const idleWarmJails = [];
const inFlightWarmups = new Set();
/**
 * Strong reference anchor for every live detached `WebContentsView` (warming, idle,
 * running, or orphaned acquire). Because jail views are never attached to a window,
 * dropping the JS `WebContentsView` reference while `webContents` is in use allows V8
 * GC to finalize the C++ view and destroy its `webContents` mid-run.
 */
const liveJailViews = new Set();
let poolActivated = false;
let consecutiveIdleDeaths = 0;
let preloadEpoch = 0;
let jailSessionInstance = null;
function sandboxUnavailableReason() {
    if (electron_1.app.commandLine.hasSwitch('no-sandbox')) {
        return 'Script jail requires Chromium OS sandboxing (--no-sandbox is active)';
    }
    if (electron_1.app.commandLine.hasSwitch('single-process')) {
        return 'Script jail requires Chromium OS sandboxing (--single-process is active)';
    }
    return null;
}
/**
 * Returns `true` if Chromium OS sandboxing is active (not disabled via
 * `--no-sandbox` or `--single-process`).
 */
function isScriptJailAvailable() {
    return sandboxUnavailableReason() === null;
}
/** Returns `true` if `targetSession` is the dedicated script-jail session. */
function isScriptJailSession(targetSession) {
    return Boolean(targetSession && targetSession === jailSessionInstance);
}
/** Returns a read-only snapshot of the script-jail pool and admission queue. */
function getScriptJailPoolSnapshot() {
    const liveWarmIds = [];
    for (const entry of idleWarmJails) {
        if (!entry.jailContents.isDestroyed()) {
            liveWarmIds.push(entry.jailContents.id);
        }
    }
    return {
        poolActivated,
        idleWarmJails: liveWarmIds.length,
        idleWarmWebContentsIds: liveWarmIds,
        warmingJails: inFlightWarmups.size,
        runningJails: activeJails.size,
        runningIds: [...activeJails.keys()],
        queuedJails: queuedJails.size,
        queuedIds: [...queuedJails.keys()],
    };
}
/** Waits for all in-flight background pool warmup tasks to settle. */
async function waitForScriptJailPoolIdle() {
    while (inFlightWarmups.size > 0) {
        await Promise.allSettled([...inFlightWarmups]);
    }
    return getScriptJailPoolSnapshot();
}
function closeJailView(jailView, jailContents) {
    if (jailView) {
        liveJailViews.delete(jailView);
    }
    if (jailContents && !jailContents.isDestroyed()) {
        jailContents.close();
    }
}
function closeAllIdleWarmJails() {
    while (idleWarmJails.length > 0) {
        const entry = idleWarmJails.shift();
        entry.detachIdleListeners();
        closeJailView(entry.jailView, entry.jailContents);
    }
}
function readOsPid(wc) {
    if (!wc) {
        return 0;
    }
    try {
        if (wc.isDestroyed() || typeof wc.getOSProcessId !== 'function') {
            return 0;
        }
        const pid = wc.getOSProcessId();
        return typeof pid === 'number' && Number.isInteger(pid) && pid > 0
            ? pid
            : 0;
    }
    catch {
        return 0;
    }
}
function readTabCreationTime(pid) {
    if (!Number.isInteger(pid) || pid <= 0) {
        return undefined;
    }
    try {
        const metric = electron_1.app.getAppMetrics().find((m) => m.pid === pid);
        if (metric?.type === 'Tab' &&
            typeof metric.creationTime === 'number' &&
            Number.isFinite(metric.creationTime) &&
            metric.creationTime > 0) {
            return metric.creationTime;
        }
    }
    catch {
        // Fail safe: unknown creationTime skips SIGKILL fallback.
    }
    return undefined;
}
function isPidSharedWithOtherWebContents(pid, targetView, targetContents) {
    for (const view of liveJailViews) {
        if (view === targetView) {
            continue;
        }
        const wc = view.webContents;
        if (wc && wc !== targetContents && readOsPid(wc) === pid) {
            return true;
        }
    }
    try {
        if (typeof electron_1.webContents?.getAllWebContents !== 'function') {
            // Fail closed: cannot enumerate live WebContents, so avoid killing PID.
            return true;
        }
        for (const wc of electron_1.webContents.getAllWebContents()) {
            if (wc && wc !== targetContents && readOsPid(wc) === pid) {
                return true;
            }
        }
    }
    catch {
        // Fail safe: if we cannot enumerate live WebContents, avoid killing the PID.
        return true;
    }
    try {
        for (const win of (0, utils_1.getHubWindows)()) {
            if (!win || win.isDestroyed()) {
                continue;
            }
            const hubWc = (0, utils_1.getHubWebContents)(win);
            if (hubWc && hubWc !== targetContents && readOsPid(hubWc) === pid) {
                return true;
            }
        }
    }
    catch {
        // Fail closed: if we cannot enumerate Hub windows, avoid killing the PID.
        return true;
    }
    return false;
}
function scheduleForceKillIfLingering(pid, initialCreationTime, jailView, jailContents, isProcessGone) {
    if (!Number.isInteger(pid) ||
        pid <= 0 ||
        pid === process.pid ||
        typeof initialCreationTime !== 'number' ||
        !Number.isFinite(initialCreationTime) ||
        initialCreationTime <= 0) {
        return;
    }
    const timer = setTimeout(() => {
        pendingKillTimers.delete(timer);
        if (isProcessGone()) {
            return;
        }
        if (isPidSharedWithOtherWebContents(pid, jailView, jailContents)) {
            return;
        }
        // Only kill a live Electron-owned renderer ('Tab') matching the original
        // positive finite creationTime (guards against PID reuse and non-Tab PIDs).
        const currentCreationTime = readTabCreationTime(pid);
        if (currentCreationTime !== initialCreationTime) {
            return;
        }
        try {
            process.kill(pid, 'SIGKILL');
        }
        catch {
            // Ignore if the process already exited.
        }
    }, exports.SCRIPT_JAIL_KILL_GRACE_MS);
    timer.unref?.();
    pendingKillTimers.add(timer);
}
/** Resets pool and queue state (closing any idle warm jails). Intended for shutdown and unit tests. */
function resetScriptJailStateForTests() {
    poolActivated = false;
    consecutiveIdleDeaths = 0;
    preloadEpoch = 0;
    for (const timer of pendingKillTimers) {
        clearTimeout(timer);
    }
    pendingKillTimers.clear();
    closeAllIdleWarmJails();
    liveJailViews.clear();
    for (const entry of [...queuedJails.values()]) {
        entry.settleQueued(failResult('SCRIPT_ABORTED', 'Script jail state reset'));
    }
    queuedJails.clear();
}
function truncateUtf8Bytes(s, maxBytes) {
    if (Buffer.byteLength(s, 'utf8') <= maxBytes) {
        return s;
    }
    let out = '';
    let bytes = 0;
    for (const ch of s) {
        const n = Buffer.byteLength(ch, 'utf8');
        if (bytes + n > maxBytes) {
            break;
        }
        out += ch;
        bytes += n;
    }
    return out;
}
function failResult(errorCode, errorMessage, details) {
    const res = {
        ok: false,
        errorCode,
        errorMessage: errorMessage.slice(0, exports.MAX_SCRIPT_JAIL_ERROR_MESSAGE_LENGTH),
    };
    if (details?.errorDetailCode) {
        res.errorDetailCode = details.errorDetailCode.slice(0, exports.MAX_SCRIPT_JAIL_ERROR_DETAIL_CODE_LENGTH);
    }
    if (details?.stack) {
        res.stack = truncateUtf8Bytes(details.stack, exports.MAX_SCRIPT_JAIL_STACK_BYTES);
    }
    return res;
}
function resolveScriptJailTimeoutMs(req) {
    const candidate = req?.timeoutMs;
    if (typeof candidate !== 'number' || !Number.isFinite(candidate)) {
        return exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS;
    }
    return Math.min(exports.MAX_SCRIPT_JAIL_TIMEOUT_MS, Math.max(exports.MIN_SCRIPT_JAIL_TIMEOUT_MS, Math.floor(candidate)));
}
function isValidJailId(rawJailId) {
    return (typeof rawJailId === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(rawJailId));
}
function isValidFacadeParam(raw) {
    return (typeof raw === 'string' &&
        /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(raw) &&
        !RESERVED_FACADE_PARAMS.has(raw));
}
function getRunningCountForOwner(ownerKey) {
    let count = 0;
    for (const entry of activeJails.values()) {
        if (entry.ownerKey === ownerKey) {
            count++;
        }
    }
    return count;
}
function getQueuedCountForOwner(ownerKey) {
    let count = 0;
    for (const entry of queuedJails.values()) {
        if (entry.ownerKey === ownerKey) {
            count++;
        }
    }
    return count;
}
function registerSenderAbortCallback(sender, cb) {
    let watcher = senderWatchers.get(sender);
    if (!watcher) {
        const callbacks = new Set();
        const fireAll = (res) => {
            for (const fn of [...callbacks]) {
                fn(res);
            }
        };
        const onDestroyed = () => fireAll(failResult('SCRIPT_ABORTED', 'Requesting sender WebContents was destroyed'));
        const onGone = () => fireAll(failResult('SCRIPT_ABORTED', 'Requesting sender renderer process exited'));
        const onNavigate = (details) => {
            if (details?.isMainFrame && !details.isSameDocument) {
                fireAll(failResult('SCRIPT_ABORTED', 'Requesting sender WebContents navigated'));
            }
        };
        sender.on('destroyed', onDestroyed);
        sender.on('render-process-gone', onGone);
        sender.on('did-start-navigation', onNavigate);
        watcher = { sender, callbacks, onDestroyed, onGone, onNavigate };
        senderWatchers.set(sender, watcher);
    }
    watcher.callbacks.add(cb);
    let removed = false;
    return () => {
        if (removed) {
            return;
        }
        removed = true;
        const current = senderWatchers.get(sender);
        if (!current) {
            return;
        }
        current.callbacks.delete(cb);
        if (current.callbacks.size === 0) {
            senderWatchers.delete(sender);
            sender.removeListener('destroyed', current.onDestroyed);
            sender.removeListener('render-process-gone', current.onGone);
            sender.removeListener('did-start-navigation', current.onNavigate);
        }
    };
}
/** Verifies `sender` belongs to the main frame of an active Hub `BrowserWindow`. */
function assertAuthorizedJailSender(sender, senderFrame) {
    if (!sender || sender.isDestroyed()) {
        throw new Error('Unauthorized script-jail sender: WebContents is missing or destroyed');
    }
    if (sender.getType() !== 'window') {
        throw new Error(`Unauthorized script-jail sender: expected type "window", got "${sender.getType()}"`);
    }
    if (senderFrame?.parent) {
        throw new Error('Unauthorized script-jail sender: subframe cannot invoke script jail');
    }
    const matchingHubWindow = (0, utils_1.getHubWindows)().find((win) => {
        if (!win || win.isDestroyed()) {
            return false;
        }
        const hubContents = (0, utils_1.getHubWebContents)(win);
        return (hubContents === sender ||
            (typeof sender.id === 'number' && hubContents?.id === sender.id));
    });
    if (!matchingHubWindow) {
        throw new Error('Unauthorized script-jail sender: WebContents is not an active Hub BrowserWindow');
    }
}
function scrubAndAssertZeroSessionPreloads(jailSession) {
    const modernPreloads = jailSession.getPreloadScripts();
    for (const script of modernPreloads) {
        jailSession.unregisterPreloadScript(script.id);
    }
    const legacySession = jailSession;
    const legacyPreloadCount = typeof legacySession.getPreloads === 'function'
        ? legacySession.getPreloads().length
        : 0;
    if (legacyPreloadCount > 0 &&
        typeof legacySession.setPreloads === 'function') {
        legacySession.setPreloads([]);
    }
    const remainingModern = jailSession.getPreloadScripts().length;
    const remainingLegacy = typeof legacySession.getPreloads === 'function'
        ? legacySession.getPreloads().length
        : 0;
    if (remainingModern !== 0 || remainingLegacy !== 0) {
        throw new Error('Script jail session has unexpected preload scripts registered');
    }
    const removedCount = modernPreloads.length + legacyPreloadCount;
    if (removedCount > 0) {
        preloadEpoch++;
        closeAllIdleWarmJails();
    }
    return removedCount;
}
/**
 * Re-asserts full fail-closed hardening on the script-jail `Session` before each run.
 *
 * Actively strips any session-level preload scripts (such as `electron-log-preload`
 * injected by `electron-log`'s `app.on('session-created')` listener via
 * `registerPreloadScript`, or legacy `setPreloads` entries) so only
 * `SCRIPT_JAIL_PRELOAD_PATH` runs in the jail, then asserts zero session preloads
 * remain (failing closed if removal did not stick). Returns the number of preloads removed.
 */
async function hardenScriptJailSession(jailSession) {
    const removedCount = scrubAndAssertZeroSessionPreloads(jailSession);
    jailSession.webRequest.onBeforeRequest((_details, callback) => {
        callback({ cancel: true });
    });
    jailSession.setPermissionRequestHandler((_wc, _permission, callback) => {
        callback(false);
    });
    jailSession.setPermissionCheckHandler(() => false);
    await jailSession.setProxy({
        mode: 'fixed_servers',
        proxyRules: exports.SCRIPT_JAIL_BLACKHOLE_PROXY_RULES,
        proxyBypassRules: exports.SCRIPT_JAIL_BLACKHOLE_PROXY_BYPASS_RULES,
    });
    if (removedCount > 0 && poolActivated) {
        schedulePoolRefill();
    }
    return removedCount;
}
function hardenScriptJailWebContents(jailContents) {
    jailContents.setWebRTCIPHandlingPolicy('disable_non_proxied_udp');
    jailContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    jailContents.on('will-navigate', (event) => event.preventDefault());
    jailContents.on('will-frame-navigate', (event) => event.preventDefault());
}
/**
 * Builds the dedicated Worker script that executes Stage 1 and Stage 2 in
 * `DedicatedWorkerGlobalScope`.
 *
 * When `init.lockdownGlobals` is `true`, the Worker asserts an opaque `"null"`
 * origin, scrubs `globalThis` and its prototype chain to an explicit allowlist,
 * pins ambient globals as non-writable non-configurable `undefined` on
 * `globalThis`, disables `Function`/`AsyncFunction`/`GeneratorFunction`/
 * `AsyncGeneratorFunction` constructors and string timers, emits a one-time
 * `{type: 'lockdown-ok'}` marker, and injects a frozen no-op `console` stub
 * before evaluating Stage 1 or compiling Stage 2. Dynamic `import()` is blocked
 * by {@link SCRIPT_JAIL_LOCKDOWN_CSP} injected into `about:blank` before
 * spawning the `blob:` Worker; `import.meta` is a native `SyntaxError` in
 * classic `AsyncFunction` bodies.
 */
function buildScriptJailWorkerCode() {
    const allowedJson = JSON.stringify(scriptJailLockdown_1.ALLOWED_SCRIPT_JAIL_WORKER_GLOBALS);
    const shadowedJson = JSON.stringify(scriptJailLockdown_1.SHADOWED_SCRIPT_JAIL_GLOBALS);
    return `(() => {
  'use strict';
  const globalObj = typeof globalThis === 'object' && globalThis ? globalThis : self;
  const selfObj = typeof self !== 'undefined' && self ? self : globalObj;
  const postOutcome = selfObj.postMessage.bind(selfObj);
  const rawGlobalOrigin = Reflect.get(globalObj, 'origin');
  const rawOrigin = rawGlobalOrigin !== undefined ? rawGlobalOrigin : Reflect.get(selfObj, 'origin');
  const initialOrigin = typeof rawOrigin === 'string' ? rawOrigin : '';
  const origEval = typeof eval === 'function' ? eval : Reflect.get(globalObj, 'eval');
  const origFunction = typeof Function === 'function' ? Function : Reflect.get(globalObj, 'Function');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const GeneratorFunction = Object.getPrototypeOf(function* () {}).constructor;
  const AsyncGeneratorFunction = Object.getPrototypeOf(async function* () {}).constructor;
  const origConsole = typeof console !== 'undefined' ? console : undefined;
  const callBind = Function.prototype.call.bind.bind(Function.prototype.call);
  const origPromise = Promise;
  const origPromiseResolve = Promise.resolve.bind(Promise);
  const origPromiseReject = Promise.reject.bind(Promise);
  const promiseThen = callBind(Promise.prototype.then);
  const origMap = Map;
  const mapGet = callBind(Map.prototype.get);
  const mapSet = callBind(Map.prototype.set);
  const mapDelete = callBind(Map.prototype.delete);
  const mapClear = callBind(Map.prototype.clear);
  const mapSize = callBind(Object.getOwnPropertyDescriptor(Map.prototype, 'size').get);
  const arrayPush = callBind(Array.prototype.push);
  const arraySplice = callBind(Array.prototype.splice);
  const origIsArray = Array.isArray;
  const origError = Error;
  const origTypeError = TypeError;
  const origDefineProperty = Object.defineProperty;
  const origObjectCreate = Object.create;
  const origSetPrototypeOf = Object.setPrototypeOf;
  const origHasOwn = callBind(Object.prototype.hasOwnProperty);
  const origString = String;
  const sliceStr = callBind(String.prototype.slice);
  const charCodeAt = callBind(String.prototype.charCodeAt);
  const origStringify = JSON.stringify;
  const origParse = JSON.parse;
  const rawSetTimeout = Reflect.get(globalObj, 'setTimeout');
  const origSetTimeout = typeof rawSetTimeout === 'function' ? rawSetTimeout.bind(globalObj) : null;
  const origNoop = () => {};
  const ALLOWED_GLOBALS = ${allowedJson};
  const SHADOWED_GLOBALS = ${shadowedJson};
  const lockdownWorkerGlobal = ${scriptJailLockdown_1.LOCKDOWN_WORKER_GLOBAL_JS};
  const MAX_DETAIL_CODE = ${exports.MAX_SCRIPT_JAIL_ERROR_DETAIL_CODE_LENGTH};
  const MAX_STACK_CHARS = ${exports.MAX_SCRIPT_JAIL_STACK_BYTES};
  const MAX_RPC_PARAMS_BYTES = ${exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES};
  const MAX_RPC_PARAMS_NODES = ${exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES};

  const utf8ByteLen = (s) => {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = charCodeAt(s, i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const lo = charCodeAt(s, i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) { n += 4; i++; }
        else n += 3;
      } else n += 3;
    }
    return n;
  };

  const formatErr = (err, fallback) => {
    try {
      if (err && typeof err === 'object') {
        const msg = err.message;
        if (typeof msg === 'string' && msg) return msg;
      } else if (typeof err === 'string' && err) {
        return err;
      }
    } catch (_e) {}
    return fallback;
  };

  // Build null-prototype outcomes without object-spread or plain-object
  // property writes so user-installed Object.prototype setters/toJSON cannot
  // forge ok, errorCode, or errorDetailCode (e.g. LOCKDOWN_FAILED).
  const makeOkOutcome = (hasValue, value) => {
    const out = origObjectCreate(null);
    out.ok = true;
    if (hasValue) out.value = value;
    return out;
  };

  const makeErrorOutcome = (errorCode, errorMessage, err, includeDetails) => {
    let detailCode;
    let stack;
    if (includeDetails && err && typeof err === 'object') {
      try {
        const rawCode = err.code;
        if (typeof rawCode === 'string' && rawCode) {
          detailCode = sliceStr(rawCode, 0, MAX_DETAIL_CODE);
        }
      } catch (_e) {}
      try {
        const rawStack = err.stack;
        if (typeof rawStack === 'string' && rawStack) {
          stack = sliceStr(rawStack, 0, MAX_STACK_CHARS);
        }
      } catch (_e) {}
    }
    const out = origObjectCreate(null);
    out.ok = false;
    out.errorCode = errorCode;
    out.errorMessage = errorMessage;
    if (detailCode !== undefined) out.errorDetailCode = detailCode;
    if (stack !== undefined) out.stack = stack;
    return out;
  };

  const applyLockdown = () => {
    if (initialOrigin !== 'null') {
      throw new origError(
        'Worker environment lockdown failed: expected opaque origin "null", got ' +
          origStringify(initialOrigin)
      );
    }
    lockdownWorkerGlobal(globalObj, ALLOWED_GLOBALS, SHADOWED_GLOBALS);
    const blockedConstructor = function BlockedFunction() {
      throw new origTypeError('Dynamic code evaluation is disabled in isolated script worker');
    };
    if (origFunction && origFunction.prototype) {
      blockedConstructor.prototype = origFunction.prototype;
    }
    const fnProtos = [
      origFunction && origFunction.prototype,
      AsyncFunction && AsyncFunction.prototype,
      GeneratorFunction && GeneratorFunction.prototype,
      AsyncGeneratorFunction && AsyncGeneratorFunction.prototype,
    ];
    for (let i = 0; i < fnProtos.length; i++) {
      if (fnProtos[i]) {
        origDefineProperty(fnProtos[i], 'constructor', {
          value: blockedConstructor,
          writable: false,
          configurable: false,
        });
      }
    }
    origDefineProperty(globalObj, 'Function', {
      value: blockedConstructor,
      writable: false,
      configurable: false,
    });
    const forbidden =
      'eval WebAssembly SharedArrayBuffer Atomics WeakRef FinalizationRegistry fetch WebSocket XMLHttpRequest EventSource BroadcastChannel importScripts navigator location self window document caches indexedDB Worker SharedWorker WebTransport process require electronNative electronAPI'.split(' ');
    for (const key of forbidden) {
      if (Reflect.get(globalObj, key) !== undefined) {
        throw new origError(
          'Worker environment lockdown self-test failed: global "' + key + '" remained reachable'
        );
      }
    }
    const allowedSet = new Set(ALLOWED_GLOBALS);
    for (const ownKey of Object.getOwnPropertyNames(globalObj)) {
      if (!allowedSet.has(ownKey) && Reflect.get(globalObj, ownKey) !== undefined) {
        throw new origError(
          'Worker environment lockdown self-test failed: unallowlisted global "' + ownKey + '" remained reachable'
        );
      }
    }
    const lockedUrl = Reflect.get(globalObj, 'URL');
    if (
      (typeof lockedUrl === 'function' || (typeof lockedUrl === 'object' && lockedUrl !== null)) &&
      (Reflect.get(lockedUrl, 'createObjectURL') !== undefined ||
        Reflect.get(lockedUrl, 'revokeObjectURL') !== undefined)
    ) {
      throw new origError('Worker environment lockdown self-test failed: URL object-URL API remained reachable');
    }
    const ctors = [
      ['Function', Reflect.get(globalObj, 'Function')],
      ['AsyncFunction', AsyncFunction && AsyncFunction.prototype ? Reflect.get(AsyncFunction.prototype, 'constructor') : undefined],
      ['GeneratorFunction', GeneratorFunction && GeneratorFunction.prototype ? Reflect.get(GeneratorFunction.prototype, 'constructor') : undefined],
      ['AsyncGeneratorFunction', AsyncGeneratorFunction && AsyncGeneratorFunction.prototype ? Reflect.get(AsyncGeneratorFunction.prototype, 'constructor') : undefined],
    ];
    for (const [name, ctor] of ctors) {
      let threw = false;
      if (typeof ctor === 'function') {
        try { ctor('return 1'); } catch (e) { threw = e instanceof origTypeError; }
      }
      if (!threw) {
        throw new origError(
          'Worker environment lockdown self-test failed: ' + name + ' constructor did not throw TypeError'
        );
      }
    }
    for (const timerName of ['setTimeout', 'setInterval']) {
      const timerFn = Reflect.get(globalObj, timerName);
      if (timerFn === undefined) continue;
      let threw = false;
      if (typeof timerFn === 'function') {
        try {
          const id = timerFn('1', 0);
          const clearFn = Reflect.get(
            globalObj,
            timerName === 'setTimeout' ? 'clearTimeout' : 'clearInterval'
          );
          if (typeof clearFn === 'function') clearFn(id);
        } catch (e) {
          threw = e instanceof origTypeError;
        }
      }
      if (!threw) {
        throw new origError(
          'Worker environment lockdown self-test failed: ' + timerName + ' did not reject string handler'
        );
      }
    }
  };

  let initialized = false;
  selfObj.onmessage = (initEvent) => {
    const data = initEvent && initEvent.data;
    const port = initEvent && initEvent.ports && initEvent.ports[0];
    if (!data || data.type !== 'init' || initialized || !port) return;
    initialized = true;

    const lockdownGlobals = data.lockdownGlobals === true;
    const includeErrorDetails = data.includeErrorDetails === true;
    const drainPendingRpcs = data.drainPendingRpcs === true;
    const facadeParam =
      typeof data.facadeParam === 'string' && /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(data.facadeParam)
        ? data.facadeParam
        : 'page';

    // Capture and attach MessagePort hooks BEFORE lockdownGlobals scrubs
    // EventTarget.prototype (shared with DedicatedWorkerGlobalScope's chain).
    const portPostMessage = port.postMessage.bind(port);
    const portAddEventListener = port.addEventListener.bind(port);
    const portStart = port.start.bind(port);

    let nextRpcId = 1;
    let finished = false;
    const pendingRpcs = new origMap();
    const pendingIdleWaiters = origSetPrototypeOf([], null);
    let facadeDrain = null;
    let facadeIsIdle = null;

    const notifyPendingIdle = () => {
      if (mapSize(pendingRpcs) !== 0 || pendingIdleWaiters.length === 0) return;
      const waiters = arraySplice(pendingIdleWaiters, 0, pendingIdleWaiters.length);
      for (let i = 0; i < waiters.length; i++) waiters[i]();
    };

    const finish = (outcome) => {
      if (finished) return;
      finished = true;
      mapClear(pendingRpcs);
      notifyPendingIdle();
      postOutcome(outcome);
    };

    const settle = async (outcome) => {
      if (!drainPendingRpcs) {
        finish(outcome);
        return;
      }
      for (;;) {
        if (finished) return;
        if (facadeDrain) {
          try { await facadeDrain(); } catch (_e) {}
        }
        while (!finished && mapSize(pendingRpcs) > 0) {
          await new origPromise((resolve) => { arrayPush(pendingIdleWaiters, resolve); });
        }
        if (finished) return;
        // Drain the full microtask queue via a macrotask turn so arbitrarily
        // deep .then()/async continuations attached to the last settled RPC
        // enqueue any follow-up call before finish(). Fall back to microtask
        // hops only in bare vm contexts lacking setTimeout.
        if (origSetTimeout) {
          await new origPromise((resolve) => { origSetTimeout(resolve, 0); });
        } else {
          await origPromiseResolve();
          await origPromiseResolve();
          await origPromiseResolve();
        }
        if (finished) return;
        let facadeBusy = false;
        if (facadeIsIdle) {
          try { facadeBusy = facadeIsIdle() !== true; } catch (_e) { facadeBusy = false; }
        }
        if (mapSize(pendingRpcs) === 0 && !facadeBusy) {
          // Call finish() synchronously (no await after the idle check) so no
          // continuation can enqueue an RPC between the check and finished=true.
          finish(outcome);
          return;
        }
      }
    };

    portAddEventListener('message', (pEvent) => {
      const msg = pEvent && pEvent.data;
      if (!msg || msg.type !== 'rpc-result' || typeof msg.id !== 'number') return;
      const entry = mapGet(pendingRpcs, msg.id);
      if (!entry) return;
      mapDelete(pendingRpcs, msg.id);
      if (msg.ok) {
        entry.resolve(msg.value);
      } else {
        const errObj = msg.error && typeof msg.error === 'object' ? msg.error : null;
        const rawErrMsg = errObj && origHasOwn(errObj, 'message') ? errObj.message : undefined;
        const errMsg = typeof rawErrMsg === 'string' && rawErrMsg ? rawErrMsg : 'RPC call failed';
        const err = new origError(errMsg);
        const rawErrCode = errObj && origHasOwn(errObj, 'code') ? errObj.code : undefined;
        if (typeof rawErrCode === 'string' && rawErrCode) {
          const desc = origObjectCreate(null);
          desc.value = rawErrCode;
          desc.enumerable = true;
          desc.writable = false;
          desc.configurable = true;
          origDefineProperty(err, 'code', desc);
        }
        entry.reject(err);
      }
      notifyPendingIdle();
    });
    portStart();

    const normalizeLockedParams = (rawParams) => {
      let nodes = 0;
      let strChars = 0;
      const encoded = origStringify(rawParams, (k, v) => {
        if (++nodes > MAX_RPC_PARAMS_NODES) {
          throw new origTypeError('callRpc: params exceeds maximum node count');
        }
        if (typeof k === 'string' && k.length > 0) {
          strChars += k.length;
          if (strChars > MAX_RPC_PARAMS_BYTES) {
            throw new origTypeError('callRpc: params exceeds maximum size');
          }
        }
        if (typeof v === 'string') {
          strChars += v.length;
          if (strChars > MAX_RPC_PARAMS_BYTES) {
            throw new origTypeError('callRpc: params exceeds maximum size');
          }
        } else if (origIsArray(v) && v.length > MAX_RPC_PARAMS_NODES - nodes) {
          throw new origTypeError('callRpc: params array exceeds maximum length');
        }
        return v;
      });
      if (typeof encoded !== 'string') {
        throw new origTypeError('callRpc: params must be JSON-serializable');
      }
      if (
        encoded.length > MAX_RPC_PARAMS_BYTES ||
        (encoded.length * 3 > MAX_RPC_PARAMS_BYTES && utf8ByteLen(encoded) > MAX_RPC_PARAMS_BYTES)
      ) {
        throw new origTypeError('callRpc: params exceeds maximum size');
      }
      return origParse(encoded);
    };

    const callRpc = (method, params) => {
      if (finished) return origPromiseReject(new origError('Script execution has already finished'));
      if (typeof method !== 'string' || !method) {
        return origPromiseReject(new origTypeError('callRpc: method must be a non-empty string'));
      }
      let wireParams = params;
      if (lockdownGlobals) {
        if (method.length > 64) {
          return origPromiseReject(new origTypeError('callRpc: method exceeds maximum length'));
        }
        if (params !== undefined) {
          try {
            wireParams = normalizeLockedParams(params);
          } catch (normErr) {
            return origPromiseReject(normErr);
          }
        }
      }
      const id = nextRpcId++;
      const promise = new origPromise((resolve, reject) => {
        const entry = origObjectCreate(null);
        entry.resolve = resolve;
        entry.reject = reject;
        mapSet(pendingRpcs, id, entry);
        try {
          portPostMessage({type: 'rpc', id, method, params: wireParams});
        } catch (postErr) {
          mapDelete(pendingRpcs, id);
          notifyPendingIdle();
          reject(postErr);
        }
      });
      promiseThen(promise, undefined, origNoop);
      return promise;
    };

    const registerDrain = (drainFn, isIdleFn) => {
      if (typeof drainFn === 'function') facadeDrain = drainFn;
      if (typeof isIdleFn === 'function') facadeIsIdle = isIdleFn;
    };

    (async () => {
      if (lockdownGlobals) {
        try {
          applyLockdown();
        } catch (lockErr) {
          const lockOut = makeErrorOutcome(
            'FACADE_ERROR',
            formatErr(lockErr, 'Worker environment lockdown failed'),
            null,
            false
          );
          if (includeErrorDetails) lockOut.errorDetailCode = 'LOCKDOWN_FAILED';
          finish(lockOut);
          return;
        }
        // One-time marker sent before Stage 1/2 so the main-world bootstrap
        // rejects any later forged LOCKDOWN_FAILED outcome.
        const okMarker = origObjectCreate(null);
        okMarker.type = 'lockdown-ok';
        postOutcome(okMarker);
      }

      let pageFacade;
      try {
        const createPageFacade = origEval(data.pageFacadeBundle);
        if (typeof createPageFacade !== 'function') {
          throw new origError('pageFacadeBundle must evaluate to a createPageFacade function');
        }
        const facadeInit = drainPendingRpcs ? {callRpc, registerDrain} : {callRpc};
        pageFacade = await createPageFacade(facadeInit);
        if (!pageFacade || (typeof pageFacade !== 'object' && typeof pageFacade !== 'function')) {
          throw new origError('createPageFacade({callRpc}) must return a valid page facade');
        }
      } catch (facadeErr) {
        finish(makeErrorOutcome('FACADE_ERROR', formatErr(facadeErr, 'Failed to initialize pageFacadeBundle'), null, false));
        return;
      }

      let modelFn;
      try {
        modelFn = new AsyncFunction(
          facadeParam,
          'console',
          "'use strict';\\n" + origString(data.modelScript || '') + '\\n'
        );
      } catch (syntaxErr) {
        finish(makeErrorOutcome(
          'SYNTAX_ERROR',
          formatErr(syntaxErr, 'Failed to compile modelScript'),
          syntaxErr,
          includeErrorDetails
        ));
        return;
      }

      const noop = Object.freeze(() => undefined);
      const consoleArg = lockdownGlobals
        ? Object.freeze({log: noop, info: noop, warn: noop, error: noop, debug: noop, trace: noop})
        : origConsole;

      try {
        const rawValue = await modelFn(pageFacade, consoleArg);
        if (rawValue === undefined) {
          await settle(makeOkOutcome(false));
          return;
        }
        let serializedValue;
        try {
          const encoded = origStringify(rawValue);
          if (encoded === undefined) throw new origTypeError('script return value is not JSON-serializable');
          serializedValue = origParse(encoded);
        } catch (serErr) {
          let serFallback = 'unserializable value';
          try { serFallback = origString(serErr); } catch (_e) {}
          await settle(makeErrorOutcome(
            'SERIALIZATION_ERROR',
            'script return value is not JSON-serializable: ' + formatErr(serErr, serFallback),
            null,
            false
          ));
          return;
        }
        await settle(makeOkOutcome(true, serializedValue));
      } catch (runErr) {
        await settle(makeErrorOutcome(
          'RUNTIME_ERROR',
          formatErr(runErr, 'Script execution failed'),
          runErr,
          includeErrorDetails
        ));
      }
    })();
  };
})()`;
}
/** Builds the main-world bootstrap that spawns the dedicated Worker and enforces result/error size caps. */
function buildScriptJailBootstrapCode(params) {
    const serializedParams = JSON.stringify({
        pageFacadeBundle: params.pageFacadeBundle,
        modelScript: params.modelScript,
        facadeParam: params.facadeParam ?? 'page',
        lockdownGlobals: params.lockdownGlobals === true,
        lockdownCsp: scriptJailLockdown_1.SCRIPT_JAIL_LOCKDOWN_CSP,
        includeErrorDetails: params.includeErrorDetails === true,
        drainPendingRpcs: params.drainPendingRpcs === true,
        portMessageType: exports.SCRIPT_JAIL_PORT_MESSAGE_TYPE,
        maxResultBytes: exports.MAX_SCRIPT_JAIL_RESULT_BYTES,
        maxErrorLength: exports.MAX_SCRIPT_JAIL_ERROR_MESSAGE_LENGTH,
        maxDetailCodeLength: exports.MAX_SCRIPT_JAIL_ERROR_DETAIL_CODE_LENGTH,
        maxStackChars: exports.MAX_SCRIPT_JAIL_STACK_BYTES,
        workerCode: buildScriptJailWorkerCode(),
    });
    return `(() => {
  'use strict';
  const __cfg = ${serializedParams};
  return new Promise((resolveBootstrap) => {
    if (__cfg.lockdownGlobals) {
      // HTML only enforces CSP <meta> inside <head>, so fail closed if absent.
      const head = typeof document === 'object' && document ? document.head : null;
      if (!head || typeof document.createElement !== 'function' || typeof head.appendChild !== 'function') {
        const cspErr = {
          ok: false,
          errorCode: 'FACADE_ERROR',
          errorMessage: 'Cannot install script jail CSP on document head',
        };
        if (__cfg.includeErrorDetails) cspErr.errorDetailCode = 'LOCKDOWN_FAILED';
        resolveBootstrap(cspErr);
        return;
      }
      const meta = document.createElement('meta');
      meta.setAttribute('http-equiv', 'Content-Security-Policy');
      meta.setAttribute('content', __cfg.lockdownCsp);
      head.appendChild(meta);
    }
    const blobUrl = URL.createObjectURL(new Blob([__cfg.workerCode], {type: 'text/javascript'}));
    const worker = new Worker(blobUrl);
    let portTransferred = false;
    let lockdownCompleted = !__cfg.lockdownGlobals;

    const cleanup = () => {
      window.removeEventListener('message', onWindowMessage);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };

    worker.onmessage = (event) => {
      const data = event && event.data;
      if (data && typeof data === 'object' && data.type === 'lockdown-ok') {
        if (__cfg.lockdownGlobals && !lockdownCompleted) {
          lockdownCompleted = true;
          return;
        }
        cleanup();
        resolveBootstrap({ok: false, errorCode: 'RUNTIME_ERROR', errorMessage: 'Invalid Worker outcome'});
        return;
      }
      cleanup();
      if (!data || typeof data !== 'object') {
        resolveBootstrap({ok: false, errorCode: 'RUNTIME_ERROR', errorMessage: 'Invalid Worker outcome'});
        return;
      }
      if (data.ok === true) {
        if (!lockdownCompleted) {
          const lockErr = {
            ok: false,
            errorCode: 'FACADE_ERROR',
            errorMessage: 'Worker completed without lockdown confirmation',
          };
          if (__cfg.includeErrorDetails) lockErr.errorDetailCode = 'LOCKDOWN_FAILED';
          resolveBootstrap(lockErr);
          return;
        }
        if (data.value === undefined) {
          resolveBootstrap({ok: true});
          return;
        }
        let encoded;
        try {
          encoded = JSON.stringify(data.value);
        } catch (_err) {
          resolveBootstrap({ok: false, errorCode: 'SERIALIZATION_ERROR', errorMessage: 'Script return value is not JSON-serializable'});
          return;
        }
        if (typeof encoded === 'string' && encoded.length > __cfg.maxResultBytes) {
          resolveBootstrap({
            ok: false,
            errorCode: 'SERIALIZATION_ERROR',
            errorMessage: 'Script return value exceeded maximum size (' + __cfg.maxResultBytes + ' bytes)',
          });
          return;
        }
        resolveBootstrap({ok: true, value: JSON.parse(encoded)});
        return;
      }
      let rawErrorCode = typeof data.errorCode === 'string' ? data.errorCode : 'RUNTIME_ERROR';
      const rawDetailCode =
        typeof data.errorDetailCode === 'string' && data.errorDetailCode
          ? data.errorDetailCode.slice(0, __cfg.maxDetailCodeLength)
          : '';
      const rejectLockdownFailed =
        rawDetailCode === 'LOCKDOWN_FAILED' && (!__cfg.lockdownGlobals || lockdownCompleted);
      if (rejectLockdownFailed && rawErrorCode === 'FACADE_ERROR') {
        rawErrorCode = 'RUNTIME_ERROR';
      }
      const errOutcome = {
        ok: false,
        errorCode: rawErrorCode,
        errorMessage: String(data.errorMessage || 'Script execution failed').slice(0, __cfg.maxErrorLength),
      };
      if (__cfg.includeErrorDetails) {
        if (
          rawDetailCode &&
          !rejectLockdownFailed &&
          (rawErrorCode !== 'FACADE_ERROR' || rawDetailCode === 'LOCKDOWN_FAILED')
        ) {
          errOutcome.errorDetailCode = rawDetailCode;
        }
        if (rawErrorCode !== 'FACADE_ERROR' && typeof data.stack === 'string' && data.stack) {
          errOutcome.stack = data.stack.slice(0, __cfg.maxStackChars);
        }
      }
      resolveBootstrap(errOutcome);
    };

    worker.onerror = (err) => {
      if (err && typeof err.preventDefault === 'function') err.preventDefault();
      cleanup();
      resolveBootstrap({
        ok: false,
        errorCode: 'RUNTIME_ERROR',
        errorMessage: String((err && err.message) || 'Worker execution failed').slice(0, __cfg.maxErrorLength),
      });
    };

    const onWindowMessage = (event) => {
      const data = event && event.data;
      if (!data || data.type !== __cfg.portMessageType) return;
      const port = event.ports && event.ports[0];
      if (!port || portTransferred) return;
      portTransferred = true;
      window.removeEventListener('message', onWindowMessage);
      worker.postMessage(
        {
          type: 'init',
          pageFacadeBundle: __cfg.pageFacadeBundle,
          modelScript: __cfg.modelScript,
          facadeParam: __cfg.facadeParam,
          lockdownGlobals: __cfg.lockdownGlobals,
          includeErrorDetails: __cfg.includeErrorDetails,
          drainPendingRpcs: __cfg.drainPendingRpcs,
        },
        [port]
      );
    };

    window.addEventListener('message', onWindowMessage);
    window.postMessage({type: 'agy-script-jail-ready'}, '*');
  });
})()`;
}
/**
 * Spawns and initializes a single hardened `WebContentsView` (`about:blank`) for either the
 * warm pool or an on-demand cold start. Closes the view on any initialization failure or timeout.
 */
async function spawnJail() {
    jailSessionInstance ?? (jailSessionInstance = electron_1.session.fromPartition(exports.SCRIPT_JAIL_PARTITION, {
        cache: false,
    }));
    scrubAndAssertZeroSessionPreloads(jailSessionInstance);
    const spawnEpoch = preloadEpoch;
    const jailView = new electron_1.WebContentsView({
        webPreferences: {
            sandbox: true,
            contextIsolation: true,
            navigateOnDragDrop: false,
            partition: exports.SCRIPT_JAIL_PARTITION,
            preload: exports.SCRIPT_JAIL_PRELOAD_PATH,
        },
    });
    liveJailViews.add(jailView);
    const jailContents = jailView.webContents;
    jailContents.once('destroyed', () => {
        liveJailViews.delete(jailView);
    });
    hardenScriptJailWebContents(jailContents);
    let timer;
    let onDead;
    try {
        await Promise.race([
            jailContents.loadURL('about:blank'),
            new Promise((_, reject) => {
                onDead = () => reject(new JailSpawnError('Script jail renderer exited during initialization'));
                jailContents.once('render-process-gone', onDead);
                jailContents.once('destroyed', onDead);
                timer = setTimeout(() => reject(new JailSpawnError(`Script jail initialization timed out after ${exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS}ms`)), exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS);
            }),
        ]);
        if (jailContents.isDestroyed()) {
            throw new JailSpawnError('Script jail WebContents was destroyed during initialization');
        }
        return { jailView, jailContents, spawnEpoch };
    }
    catch (err) {
        closeJailView(jailView, jailContents);
        throw err instanceof JailSpawnError
            ? err
            : new JailSpawnError(err instanceof Error ? err.message : String(err));
    }
    finally {
        if (timer !== undefined) {
            clearTimeout(timer);
        }
        if (onDead) {
            jailContents.removeListener('render-process-gone', onDead);
            jailContents.removeListener('destroyed', onDead);
        }
    }
}
async function createWarmJailEntry(attempt = 0) {
    try {
        const { jailView, jailContents, spawnEpoch } = await spawnJail();
        if (!poolActivated ||
            preloadEpoch !== spawnEpoch ||
            jailContents.isDestroyed()) {
            closeJailView(jailView, jailContents);
            return poolActivated && preloadEpoch !== spawnEpoch && attempt < 2
                ? createWarmJailEntry(attempt + 1)
                : null;
        }
        const onIdleDead = () => {
            const idx = idleWarmJails.indexOf(entryRef);
            if (idx !== -1) {
                idleWarmJails.splice(idx, 1);
            }
            entryRef.detachIdleListeners();
            closeJailView(jailView, jailContents);
            consecutiveIdleDeaths++;
            schedulePoolRefill();
        };
        const detachIdleListeners = () => {
            jailContents.removeListener('render-process-gone', onIdleDead);
            jailContents.removeListener('destroyed', onIdleDead);
        };
        const entryRef = {
            jailView,
            jailContents,
            detachIdleListeners,
        };
        jailContents.once('render-process-gone', onIdleDead);
        jailContents.once('destroyed', onIdleDead);
        return entryRef;
    }
    catch {
        return null;
    }
}
function schedulePoolRefill() {
    if (!poolActivated || consecutiveIdleDeaths > exports.MAX_CONSECUTIVE_IDLE_DEATHS) {
        return;
    }
    while (idleWarmJails.length + inFlightWarmups.size <
        exports.SCRIPT_JAIL_POOL_TARGET_IDLE) {
        const taskPromise = createWarmJailEntry()
            .then((entry) => {
            if (!entry) {
                return;
            }
            if (poolActivated &&
                idleWarmJails.length < exports.SCRIPT_JAIL_POOL_TARGET_IDLE &&
                !entry.jailContents.isDestroyed()) {
                idleWarmJails.push(entry);
            }
            else {
                entry.detachIdleListeners();
                closeJailView(entry.jailView, entry.jailContents);
            }
        })
            .finally(() => {
            inFlightWarmups.delete(taskPromise);
        });
        inFlightWarmups.add(taskPromise);
    }
}
async function ensurePoolReady() {
    jailSessionInstance ?? (jailSessionInstance = electron_1.session.fromPartition(exports.SCRIPT_JAIL_PARTITION, {
        cache: false,
    }));
    await hardenScriptJailSession(jailSessionInstance);
    poolActivated = true;
    consecutiveIdleDeaths = 0;
}
async function acquireJailForRun() {
    await ensurePoolReady();
    while (idleWarmJails.length > 0) {
        const warm = idleWarmJails.shift();
        warm.detachIdleListeners();
        if (!warm.jailContents.isDestroyed()) {
            schedulePoolRefill();
            return { jailView: warm.jailView, jailContents: warm.jailContents };
        }
        liveJailViews.delete(warm.jailView);
    }
    try {
        const { jailView, jailContents } = await spawnJail();
        return { jailView, jailContents };
    }
    finally {
        schedulePoolRefill();
    }
}
async function warmScriptJailInternal() {
    if (!isScriptJailAvailable()) {
        return false;
    }
    try {
        await ensurePoolReady();
        schedulePoolRefill();
        await waitForScriptJailPoolIdle();
        return idleWarmJails.length > 0;
    }
    catch {
        return false;
    }
}
/**
 * Activates and pre-warms the disposable script-jail pool (`SCRIPT_JAIL_POOL_TARGET_IDLE = 2`).
 *
 * The pool is NOT warmed at Hub startup so flag-off users pay zero memory or process cost.
 * Once activated via `warmScriptJail` or the first `runScriptInJail` call, the pool maintains
 * 2 idle pre-warmed jails (with `about:blank` loaded) and refills asynchronously as jails are consumed.
 */
async function warmScriptJail(sender, senderFrame) {
    assertAuthorizedJailSender(sender, senderFrame);
    return warmScriptJailInternal();
}
/**
 * Internal main-process-only variant of {@link warmScriptJail}. Never expose
 * through `preload.ts` or `ipcHandlers.ts`.
 */
async function warmScriptJailMain() {
    return warmScriptJailInternal();
}
function abortScriptInJailForOwner(ownerKey, jailId) {
    if (!isValidJailId(jailId)) {
        return false;
    }
    const queued = queuedJails.get(jailId);
    if (queued) {
        if (queued.ownerKey !== ownerKey) {
            return false;
        }
        queued.settleQueued(failResult('SCRIPT_ABORTED', 'Script aborted by host'));
        return true;
    }
    const active = activeJails.get(jailId);
    if (!active || active.ownerKey !== ownerKey) {
        return false;
    }
    active.abort(failResult('SCRIPT_ABORTED', 'Script aborted by host'));
    return true;
}
/** Aborts a queued or running script-jail execution owned by `sender`. */
function abortScriptInJail(sender, jailId, senderFrame) {
    assertAuthorizedJailSender(sender, senderFrame);
    return abortScriptInJailForOwner(rendererOwnerKey(sender.id), jailId);
}
/**
 * Internal main-process-only variant of {@link abortScriptInJail}; only aborts
 * runs started via {@link runScriptInJailMain}. Never expose over IPC.
 */
function abortScriptInJailMain(jailId) {
    return abortScriptInJailForOwner(MAIN_OWNER_KEY, jailId);
}
function pumpJailQueue() {
    while (activeJails.size < exports.MAX_CONCURRENT_JAILS_GLOBAL) {
        let nextEntry;
        for (const entry of queuedJails.values()) {
            if (getRunningCountForOwner(entry.ownerKey) <
                exports.MAX_CONCURRENT_JAILS_PER_SENDER) {
                nextEntry = entry;
                break;
            }
        }
        if (!nextEntry) {
            break;
        }
        queuedJails.delete(nextEntry.jailId);
        admitAndRunJailEntry(nextEntry);
    }
}
function admitAndRunJailEntry(entry) {
    const { jailId, owner, ownerKey, req, config, timeoutMs, resolveRun } = entry;
    let earlyResult;
    let resolveEarlyResult;
    const earlyExitPromise = new Promise((resolve) => {
        resolveEarlyResult = (res) => {
            earlyResult ?? (earlyResult = res);
            resolve(earlyResult);
        };
    });
    entry.detachQueuedWatcher();
    const unregisterRunningSenderAbort = owner.kind === 'renderer'
        ? registerSenderAbortCallback(owner.sender, (res) => resolveEarlyResult(res))
        : () => { };
    activeJails.set(jailId, {
        ownerKey,
        abort: (res) => resolveEarlyResult(res ?? failResult('SCRIPT_ABORTED', 'Script aborted by host')),
    });
    void (async () => {
        // Keep jailView anchored in the run closure (in addition to liveJailViews)
        // so V8 GC cannot finalize the detached WebContentsView while webContents is executing.
        let jailView;
        let jailContents;
        let port1;
        let port2;
        let timeoutHandle;
        let rssWatchdogHandle;
        let processGone = false;
        let acquiredPid = 0;
        let acquiredCreationTime;
        try {
            let acquireTimeoutHandle;
            const acquirePromise = acquireJailForRun();
            const closeOrphanAcquire = () => {
                void acquirePromise.then((j) => {
                    closeJailView(j.jailView, j.jailContents);
                }, () => { });
            };
            try {
                const acquiredOrEarly = await Promise.race([
                    acquirePromise.then((jail) => ({ kind: 'acquired', jail })),
                    earlyExitPromise.then((res) => ({ kind: 'early', res })),
                    new Promise((_, reject) => {
                        acquireTimeoutHandle = setTimeout(() => reject(new JailSpawnError(`Script jail acquisition timed out after ${exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS}ms`)), exports.SCRIPT_JAIL_ACQUIRE_TIMEOUT_MS);
                    }),
                ]);
                if (acquiredOrEarly.kind === 'early') {
                    closeOrphanAcquire();
                    return acquiredOrEarly.res;
                }
                ({ jailView, jailContents } = acquiredOrEarly.jail);
                // Sample PID and creationTime at acquire (not teardown) so a PID
                // reused before finally can never match the SIGKILL guard.
                acquiredPid = readOsPid(jailContents);
                acquiredCreationTime = readTabCreationTime(acquiredPid);
            }
            catch (acquireErr) {
                closeOrphanAcquire();
                throw acquireErr;
            }
            finally {
                if (acquireTimeoutHandle !== undefined) {
                    clearTimeout(acquireTimeoutHandle);
                }
            }
            if (earlyResult) {
                return earlyResult;
            }
            // Start execution timeout at jail assignment (not while queued or acquiring a jail).
            timeoutHandle = setTimeout(() => {
                resolveEarlyResult(failResult('TIMEOUT', `Script execution timed out after ${timeoutMs}ms`));
            }, timeoutMs);
            ({ port1, port2 } = new electron_1.MessageChannelMain());
            const bootstrapCode = buildScriptJailBootstrapCode({
                pageFacadeBundle: req.pageFacadeBundle,
                modelScript: req.modelScript,
                facadeParam: config.facadeParam,
                lockdownGlobals: config.lockdownGlobals,
                includeErrorDetails: config.includeErrorDetails,
                drainPendingRpcs: config.drainPendingRpcs,
            });
            jailContents.once('render-process-gone', (_event, details) => {
                processGone = true;
                resolveEarlyResult(failResult('JAIL_CRASHED', `Script jail renderer process exited (${details?.reason ?? 'unknown'})`));
            });
            jailContents.once('destroyed', () => {
                resolveEarlyResult(failResult('JAIL_CRASHED', 'Script jail WebContents was destroyed'));
            });
            rssWatchdogHandle = setInterval(() => {
                if (!jailContents || jailContents.isDestroyed()) {
                    return;
                }
                const pid = jailContents.getOSProcessId();
                if (typeof pid !== 'number' || pid <= 0) {
                    return;
                }
                const rssKB = electron_1.app.getAppMetrics().find((m) => m.pid === pid)?.memory
                    ?.workingSetSize ?? 0;
                if (rssKB > exports.MAX_SCRIPT_JAIL_RSS_KB) {
                    resolveEarlyResult(failResult('RESOURCE_LIMIT', `Script jail exceeded memory limit (${exports.MAX_SCRIPT_JAIL_RSS_KB / 1024} MB)`));
                    try {
                        process.kill(pid, 'SIGKILL');
                    }
                    catch {
                        // Ignore if process already exited.
                    }
                }
            }, exports.SCRIPT_JAIL_RSS_POLL_INTERVAL_MS);
            const execPromise = (0, isolatedWorldExec_1.executeJavaScriptWhenReady)(jailContents, bootstrapCode, false).then((rawOutcome) => {
                if (!rawOutcome || typeof rawOutcome !== 'object') {
                    return failResult('JAIL_CRASHED', 'Script jail returned an invalid bootstrap response');
                }
                const outcome = rawOutcome;
                if (outcome.ok === true) {
                    return outcome.value === undefined
                        ? { ok: true }
                        : { ok: true, value: outcome.value };
                }
                const mappedErrorCode = typeof outcome.errorCode === 'string' &&
                    WORKER_ERROR_CODES.has(outcome.errorCode)
                    ? outcome.errorCode
                    : 'RUNTIME_ERROR';
                const allowDetails = config.includeErrorDetails &&
                    (mappedErrorCode === 'RUNTIME_ERROR' ||
                        mappedErrorCode === 'SYNTAX_ERROR' ||
                        mappedErrorCode === 'FACADE_ERROR');
                const details = allowDetails
                    ? {
                        ...(typeof outcome.errorDetailCode === 'string' &&
                            outcome.errorDetailCode &&
                            (mappedErrorCode !== 'FACADE_ERROR' ||
                                (config.lockdownGlobals &&
                                    outcome.errorDetailCode === 'LOCKDOWN_FAILED'))
                            ? { errorDetailCode: outcome.errorDetailCode }
                            : {}),
                        ...(typeof outcome.stack === 'string' &&
                            outcome.stack &&
                            mappedErrorCode !== 'FACADE_ERROR'
                            ? { stack: outcome.stack }
                            : {}),
                    }
                    : undefined;
                return failResult(mappedErrorCode, typeof outcome.errorMessage === 'string' && outcome.errorMessage
                    ? outcome.errorMessage
                    : 'Script execution failed', details);
            }, (err) => failResult('JAIL_CRASHED', err instanceof Error ? err.message : String(err)));
            // Port-as-admission: deliver port2 to the caller ONLY when a jail has
            // been assigned and started (before forwarding port1 into the jail).
            if (owner.kind === 'renderer') {
                owner.sender.postMessage(exports.SCRIPT_JAIL_PORT_CHANNEL, { jailId }, [port2]);
            }
            else {
                owner.onPort(port2);
            }
            jailContents.postMessage(exports.SCRIPT_JAIL_PORT_CHANNEL, null, [port1]);
            return await Promise.race([execPromise, earlyExitPromise]);
        }
        catch (err) {
            if (earlyResult) {
                return earlyResult;
            }
            const code = err instanceof JailSpawnError ? 'JAIL_CRASHED' : 'INTERNAL_ERROR';
            return failResult(code, err instanceof Error ? err.message : String(err));
        }
        finally {
            activeJails.delete(jailId);
            unregisterRunningSenderAbort();
            if (timeoutHandle !== undefined) {
                clearTimeout(timeoutHandle);
            }
            if (rssWatchdogHandle !== undefined) {
                clearInterval(rssWatchdogHandle);
            }
            const needsForceKillFallback = !processGone &&
                earlyResult !== undefined &&
                !earlyResult.ok &&
                (earlyResult.errorCode === 'TIMEOUT' ||
                    earlyResult.errorCode === 'SCRIPT_ABORTED');
            const teardownPid = needsForceKillFallback ? readOsPid(jailContents) : 0;
            const teardownCreationTime = teardownPid > 0 && teardownPid === acquiredPid
                ? acquiredCreationTime
                : undefined;
            try {
                port1?.close();
                port2?.close();
                closeJailView(jailView, jailContents);
            }
            finally {
                if (teardownPid > 0) {
                    scheduleForceKillIfLingering(teardownPid, teardownCreationTime, jailView, jailContents, () => processGone);
                }
                // A throwing teardown step must not stall the queue or the warm pool.
                pumpJailQueue();
                schedulePoolRefill();
            }
        }
    })().then(resolveRun, (err) => resolveRun(failResult('INTERNAL_ERROR', err instanceof Error ? err.message : String(err))));
}
async function enqueueScriptJailRun(owner, req, config) {
    const unavailable = sandboxUnavailableReason();
    if (unavailable !== null) {
        return failResult('SANDBOX_UNAVAILABLE', unavailable);
    }
    if (!req || typeof req !== 'object') {
        return failResult('INVALID_REQUEST', 'Request payload must be an object');
    }
    if (!isValidJailId(req.jailId)) {
        return failResult('INVALID_REQUEST', 'jailId must be a valid non-empty identifier');
    }
    const jailId = req.jailId;
    if (activeJails.has(jailId) || queuedJails.has(jailId)) {
        return failResult('INVALID_REQUEST', `Duplicate active jailId: ${jailId}`);
    }
    if (typeof req.pageFacadeBundle !== 'string' ||
        req.pageFacadeBundle.trim() === '') {
        return failResult('INVALID_REQUEST', 'pageFacadeBundle must be a non-empty string');
    }
    if (typeof req.modelScript !== 'string') {
        return failResult('INVALID_REQUEST', 'modelScript must be a string');
    }
    if (!isValidFacadeParam(config.facadeParam)) {
        return failResult('INVALID_REQUEST', 'facadeParam must be a valid non-reserved JS identifier');
    }
    const { ownerKey } = owner;
    const canAdmitImmediately = activeJails.size < exports.MAX_CONCURRENT_JAILS_GLOBAL &&
        getRunningCountForOwner(ownerKey) < exports.MAX_CONCURRENT_JAILS_PER_SENDER &&
        getQueuedCountForOwner(ownerKey) === 0;
    if (!canAdmitImmediately) {
        if (getQueuedCountForOwner(ownerKey) >= exports.MAX_QUEUED_JAILS_PER_SENDER) {
            return failResult('RESOURCE_LIMIT', `Too many queued script jails for sender (max ${exports.MAX_QUEUED_JAILS_PER_SENDER})`);
        }
        if (queuedJails.size >= exports.MAX_QUEUED_JAILS_GLOBAL) {
            return failResult('RESOURCE_LIMIT', `Too many queued script jails globally (max ${exports.MAX_QUEUED_JAILS_GLOBAL})`);
        }
    }
    const timeoutMs = resolveScriptJailTimeoutMs(req);
    return new Promise((resolveRun) => {
        const detachQueuedWatcher = owner.kind === 'renderer'
            ? registerSenderAbortCallback(owner.sender, (res) => entry.settleQueued(res))
            : () => { };
        const entry = {
            jailId,
            owner,
            ownerKey,
            req,
            config,
            timeoutMs,
            resolveRun,
            detachQueuedWatcher,
            settleQueued: (res) => {
                if (!queuedJails.delete(jailId)) {
                    return;
                }
                detachQueuedWatcher();
                resolveRun(res);
            },
        };
        queuedJails.set(jailId, entry);
        pumpJailQueue();
    });
}
/**
 * Enqueues or admits an untrusted agent script for execution inside a single-use,
 * zero-egress `WebContentsView` from the pre-warmed pool (or cold-started on demand).
 */
async function runScriptInJail(sender, req, senderFrame) {
    assertAuthorizedJailSender(sender, senderFrame);
    const authorizedSender = sender;
    return enqueueScriptJailRun({
        kind: 'renderer',
        ownerKey: rendererOwnerKey(authorizedSender.id),
        sender: authorizedSender,
    }, req, {
        facadeParam: 'page',
        lockdownGlobals: false,
        includeErrorDetails: false,
        drainPendingRpcs: false,
    });
}
/**
 * Internal main-process-only entrypoint sharing the global FIFO queue, warm
 * pool, `--no-sandbox` fail-closed gate, 30 s timeout cap, 512 MB RSS watchdog,
 * and session hardening with {@link runScriptInJail}. Delivers `port2` directly
 * to `req.onPort` on admission. Never expose through `preload.ts` or `ipcHandlers.ts`.
 */
async function runScriptInJailMain(req) {
    const unavailable = sandboxUnavailableReason();
    if (unavailable !== null) {
        return failResult('SANDBOX_UNAVAILABLE', unavailable);
    }
    if (!req || typeof req !== 'object') {
        return failResult('INVALID_REQUEST', 'Request payload must be an object');
    }
    if (typeof req.onPort !== 'function') {
        return failResult('INVALID_REQUEST', 'onPort must be a function');
    }
    const facadeParam = req.facadeParam === undefined ? 'page' : req.facadeParam;
    if (typeof facadeParam !== 'string' || !isValidFacadeParam(facadeParam)) {
        return failResult('INVALID_REQUEST', 'facadeParam must be a valid non-reserved JS identifier');
    }
    return enqueueScriptJailRun({ kind: 'main', ownerKey: MAIN_OWNER_KEY, onPort: req.onPort }, req, {
        facadeParam,
        lockdownGlobals: req.lockdownGlobals === true,
        includeErrorDetails: true,
        drainPendingRpcs: req.drainPendingRpcs === true,
    });
}
