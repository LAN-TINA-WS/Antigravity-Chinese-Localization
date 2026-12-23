"use strict";
/**
 * @fileoverview Zone B supervisor running untrusted CUA scripts inside Hub's
 * Electron `scriptJail` (disposable sandboxed `WebContentsView` + dedicated
 * `Worker` over a `MessagePortMain`).
 *
 * Node-only (zero Electron imports): callers inject a tiny {@link ScriptJailHost}
 * adapter (see `src/computer/scriptJailRunner.ts` for the Electron wiring).
 *
 * Enforces the same host-side invariants as {@link ScriptRunner}:
 *   - Strictly 1 RPC in flight, strictly increasing positive safe-integer `id`,
 *     `method.length <= 64`, and strict plain-object `params` (rejecting
 *     structured-cloned `Date`, `Map`, `Set`, `RegExp`, `Uint8Array`, `Error`,
 *     and arrays).
 *   - `done` (or a Worker-level error) arriving while an RPC is in flight is a
 *     `PROTOCOL_VIOLATION`.
 *   - Return value JSON capped at `maxValueBytes` (default 256 KiB).
 *   - `AbortSignal` and `{kill}` abort the jail immediately and settle with the
 *     host-side code winning; untrusted Worker `errorDetailCode` is filtered
 *     against `DEFAULT_SCRIPT_JAIL_ERROR_CODES` so a script can never spoof
 *     `USER_STOP`, `USER_TAKEOVER`, `NEEDS_FOREGROUND`, or `NEEDS_CONFIRMATION`.
 *   - `mode: 'fg'` fails closed until Slice 6b registers an `fg` facade.
 *   - SM-7 content-free logging (lengths, counts, codes, sha256 prefix only).
 */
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
exports.ScriptJailRunner = exports.DEFAULT_SCRIPT_JAIL_ERROR_CODES = exports.MIN_SCRIPT_JAIL_TIMEOUT_MS = exports.MAX_SCRIPT_JAIL_TIMEOUT_MS = exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_DEPTH = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES = exports.MAX_SCRIPT_JAIL_VALUE_BYTES = void 0;
const crypto = __importStar(require("node:crypto"));
const intentFacade_1 = require("./intentFacade");
const scriptMediator_1 = require("./scriptMediator");
const scriptRunner_1 = require("./scriptRunner");
/** Maximum JSON-encoded return value size in UTF-8 bytes (matches Bootstrap.swift). */
exports.MAX_SCRIPT_JAIL_VALUE_BYTES = 256 * 1024;
/** Bounds on structured-cloned RPC `params` accepted from a jail over MessagePortMain. */
exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES = 64 * 1024;
exports.MAX_SCRIPT_JAIL_RPC_PARAMS_DEPTH = 8;
exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES = 1024;
/** Default and maximum wall-clock timeout for `scriptJail` runs (matches scriptJail.ts). */
exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS = 30000;
exports.MAX_SCRIPT_JAIL_TIMEOUT_MS = 30000;
exports.MIN_SCRIPT_JAIL_TIMEOUT_MS = 50;
/**
 * Error codes an untrusted Worker may surface via `errorDetailCode` on
 * `RUNTIME_ERROR`. Everything else (including `GATE_BG_UNRESOLVABLE`, since
 * real v2 `FOREGROUND_STEP` refusals exit via a host `NEEDS_FOREGROUND` kill)
 * collapses to `SCRIPT_ERROR`.
 */
exports.DEFAULT_SCRIPT_JAIL_ERROR_CODES = new Set([
    ...scriptRunner_1.DEFAULT_SCRIPT_ERROR_CODES,
    ...[...scriptMediator_1.CATCHABLE_CODES].filter((c) => c !== 'GATE_BG_UNRESOLVABLE'),
    'ELEMENT_DISABLED',
    'NOT_IMPLEMENTED',
]);
const DEFAULT_BG_FACADE = Object.freeze({
    facadeParam: 'desktop',
    bundle: intentFacade_1.INTENT_FACADE_BUNDLE,
});
const WORKER_DONE_ERROR_CODES = new Set([
    'FACADE_ERROR',
    'SYNTAX_ERROR',
    'RUNTIME_ERROR',
    'SERIALIZATION_ERROR',
]);
/** Strict plain-object check (rejects structured-cloned built-ins and arrays). */
function isPlainObject(v) {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
        return false;
    }
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
}
const hasOwn = Object.prototype.hasOwnProperty;
/**
 * Bounded recursive JSON-value check for untrusted `MessagePortMain` RPC
 * `params`. Rejects sparse arrays (in O(1) against the remaining node budget),
 * array expandos/subclasses, cycles, DAG bombs, getters, symbols, `undefined`,
 * `BigInt`, non-finite numbers, structured-cloned built-ins, and oversized
 * strings/keys before `onRpc` runs in the Electron main process.
 */
function isBoundedJsonParams(root) {
    if (!isPlainObject(root)) {
        return false;
    }
    let nodes = 0;
    let remainingBytes = exports.MAX_SCRIPT_JAIL_RPC_PARAMS_BYTES;
    const active = new Set();
    const visit = (v, depth) => {
        if (++nodes > exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES) {
            return false;
        }
        if (v === null || typeof v === 'boolean') {
            return true;
        }
        if (typeof v === 'number') {
            return Number.isFinite(v);
        }
        if (typeof v === 'string') {
            if (v.length > remainingBytes) {
                return false;
            }
            remainingBytes -= Buffer.byteLength(v, 'utf8');
            return remainingBytes >= 0;
        }
        if (typeof v !== 'object') {
            return false;
        }
        if (depth >= exports.MAX_SCRIPT_JAIL_RPC_PARAMS_DEPTH || active.has(v)) {
            return false;
        }
        if (Array.isArray(v)) {
            if (Object.getPrototypeOf(v) !== Array.prototype ||
                v.length > exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES - nodes ||
                Object.getOwnPropertySymbols(v).length > 0 ||
                Object.keys(v).length !== v.length) {
                return false;
            }
            active.add(v);
            for (let i = 0; i < v.length; i++) {
                if (!hasOwn.call(v, i)) {
                    return false;
                }
                const desc = Object.getOwnPropertyDescriptor(v, i);
                if (!desc || !('value' in desc) || !visit(desc.value, depth + 1)) {
                    return false;
                }
            }
            active.delete(v);
            return true;
        }
        if (!isPlainObject(v) || Object.getOwnPropertySymbols(v).length > 0) {
            return false;
        }
        const keys = Object.keys(v);
        if (keys.length > exports.MAX_SCRIPT_JAIL_RPC_PARAMS_NODES - nodes) {
            return false;
        }
        active.add(v);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k.length > remainingBytes) {
                return false;
            }
            remainingBytes -= Buffer.byteLength(k, 'utf8');
            if (remainingBytes < 0) {
                return false;
            }
            const desc = Object.getOwnPropertyDescriptor(v, k);
            if (!desc || !('value' in desc) || !visit(desc.value, depth + 1)) {
                return false;
            }
        }
        active.delete(v);
        return true;
    };
    return visit(root, 0);
}
function clampJailTimeout(timeoutMs) {
    if (typeof timeoutMs !== 'number' ||
        !Number.isFinite(timeoutMs) ||
        timeoutMs <= 0) {
        return exports.DEFAULT_SCRIPT_JAIL_TIMEOUT_MS;
    }
    return Math.max(exports.MIN_SCRIPT_JAIL_TIMEOUT_MS, Math.min(Math.floor(timeoutMs), exports.MAX_SCRIPT_JAIL_TIMEOUT_MS));
}
function abortReason(reason) {
    if (typeof reason === 'object' && reason !== null) {
        const { code, message } = reason;
        if (typeof code === 'string' && code.length > 0) {
            return {
                code,
                message: typeof message === 'string' ? message : 'script run aborted',
            };
        }
    }
    return { code: scriptRunner_1.ScriptRunnerCode.ABORTED, message: 'script run aborted' };
}
function safeClosePort(port) {
    if (!port) {
        return;
    }
    try {
        port.close();
    }
    catch {
        // Ignore close errors during teardown.
    }
}
/**
 * Supervises one `scriptJail` run at a time (matching {@link ScriptRunner}).
 * For concurrent runs sharing `scriptJail`'s FIFO queue, construct one
 * instance per `run()` (as `createScriptJailRunner()` does).
 */
class ScriptJailRunner {
    constructor(options) {
        this.options = options;
        this.contractVersion = intentFacade_1.INTENT_CONTRACT_VERSION;
        this.active = null;
        this.diagnostics = null;
        this.sandboxFailed = false;
    }
    /** True when a facade is registered for `mode` (`fg` stays false until Slice 6b). */
    supportsMode(mode) {
        if (mode === 'bg') {
            return true;
        }
        if (mode === 'fg') {
            return this.options.facades?.fg !== undefined;
        }
        return false;
    }
    /** False when `--no-sandbox` is active, `sandboxProbe` fails, or lockdown failed. */
    available() {
        if (this.sandboxFailed) {
            return false;
        }
        try {
            if (!this.options.host.isAvailable()) {
                return false;
            }
            if (this.options.sandboxProbe && !this.options.sandboxProbe()) {
                return false;
            }
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * Optional explicit probe executing a trivial locked-down script to verify
     * opaque-origin lockdown end-to-end. Latches `available() === false` on
     * `SANDBOX_UNAVAILABLE` or `LOCKDOWN_FAILED`. Not called automatically at
     * startup so idle hosts pay zero process cost.
     */
    async probe(timeoutMs = 5000) {
        if (!this.available()) {
            return false;
        }
        const outcome = await this.run('return true;', {
            timeoutMs,
            mode: 'bg',
            onRpc: async () => ({
                kill: {
                    code: scriptRunner_1.ScriptRunnerCode.PROTOCOL_VIOLATION,
                    message: 'probe script must not issue RPCs',
                },
            }),
        });
        if (outcome.ok && outcome.valueJson === 'true') {
            return true;
        }
        if (!outcome.ok && outcome.code === 'SANDBOX_UNAVAILABLE') {
            this.markSandboxFailed();
        }
        return false;
    }
    /** Runs `source` inside a fresh disposable `scriptJail`. Never rejects. */
    run(source, options) {
        if (this.active) {
            return Promise.resolve({
                ok: false,
                code: scriptRunner_1.ScriptRunnerCode.RUNNER_BUSY,
                message: 'another script is already running',
                killed: false,
            });
        }
        return new Promise((resolve) => {
            const run = new ScriptJailRun(this.options, String(source), options, () => this.available(), () => this.markSandboxFailed(), (outcome, diagnostics) => {
                if (this.active === run) {
                    this.active = null;
                }
                this.diagnostics = diagnostics;
                resolve(outcome);
            });
            this.active = run;
            run.start();
        });
    }
    /** Aborts the active jail immediately and settles with `code`. */
    abort(code, message) {
        return this.active?.abort(code, message) ?? false;
    }
    get running() {
        return this.active !== null;
    }
    get lastDiagnostics() {
        return this.diagnostics;
    }
    markSandboxFailed() {
        if (this.sandboxFailed) {
            return;
        }
        this.sandboxFailed = true;
        try {
            this.options.onSandboxFailed?.();
        }
        catch {
            // Never let a listener break run settlement.
        }
    }
}
exports.ScriptJailRunner = ScriptJailRunner;
class ScriptJailRun {
    constructor(runnerOptions, source, runOptions, isAvailable, onSandboxFailed, onSettle) {
        this.runnerOptions = runnerOptions;
        this.source = source;
        this.runOptions = runOptions;
        this.isAvailable = isAvailable;
        this.onSandboxFailed = onSandboxFailed;
        this.onSettle = onSettle;
        this.settled = false;
        this.hostStarted = false;
        this.portDelivered = false;
        this.port = null;
        this.detachPort = null;
        this.detachAbort = null;
        this.pendingRpcId = null;
        this.lastRpcId = 0;
        this.rpcCount = 0;
        this.jailId = `cua-${crypto.randomUUID()}`;
        this.startedAt = Date.now();
        this.lastFailedRpcCode = null;
        this.timeoutMs = clampJailTimeout(runOptions.timeoutMs);
        this.sourceBytes = Buffer.byteLength(source, 'utf8');
        this.sourceSha256Prefix = crypto
            .createHash('sha256')
            .update(source, 'utf8')
            .digest('hex')
            .slice(0, 12);
        this.maxValueBytes =
            typeof runnerOptions.maxValueBytes === 'number' &&
                Number.isFinite(runnerOptions.maxValueBytes) &&
                runnerOptions.maxValueBytes > 0
                ? Math.floor(runnerOptions.maxValueBytes)
                : exports.MAX_SCRIPT_JAIL_VALUE_BYTES;
        this.allowedErrorCodes =
            runnerOptions.allowedScriptErrorCodes ?? exports.DEFAULT_SCRIPT_JAIL_ERROR_CODES;
        this.mode = runOptions.mode ?? 'bg';
    }
    start() {
        this.runnerOptions.log?.('script_run_start', {
            sourceBytes: this.sourceBytes,
            sourceSha256Prefix: this.sourceSha256Prefix,
            timeoutMs: this.timeoutMs,
            mode: this.mode === 'bg' || this.mode === 'fg' ? this.mode : 'invalid',
            contractVersion: intentFacade_1.INTENT_CONTRACT_VERSION,
        });
        const { signal } = this.runOptions;
        if (signal?.aborted) {
            const { code, message } = abortReason(signal.reason);
            this.fail(code, message, false);
            return;
        }
        if (this.runOptions.contractVersion !== undefined &&
            this.runOptions.contractVersion !== intentFacade_1.INTENT_CONTRACT_VERSION) {
            this.fail('ACTION_NOT_SUPPORTED', 'script jail runner only supports intent contract version 2', false);
            return;
        }
        const facade = this.resolveFacade();
        if (!facade) {
            this.fail('ACTION_NOT_SUPPORTED', this.mode === 'fg'
                ? 'foreground script mode is not registered on this runner'
                : 'unsupported script mode', false);
            return;
        }
        if (!this.isAvailable()) {
            this.fail('SANDBOX_UNAVAILABLE', 'script jail sandbox is unavailable', false);
            return;
        }
        if (signal) {
            const onAbort = () => {
                const { code, message } = abortReason(signal.reason);
                this.abort(code, message);
            };
            signal.addEventListener('abort', onAbort, { once: true });
            this.detachAbort = () => signal.removeEventListener('abort', onAbort);
        }
        this.hostStarted = true;
        let pending;
        try {
            pending = Promise.resolve(this.runnerOptions.host.run({
                jailId: this.jailId,
                pageFacadeBundle: facade.bundle,
                modelScript: this.source,
                timeoutMs: this.timeoutMs,
                facadeParam: facade.facadeParam,
                lockdownGlobals: true,
                drainPendingRpcs: true,
                onPort: (port) => this.onPort(port),
            }));
        }
        catch {
            this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_SPAWN_FAILED, 'script jail failed to start', false);
            return;
        }
        pending.then((res) => this.onJailResult(res), () => {
            if (!this.settled) {
                this.fail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'script jail host rejected unexpectedly', false);
            }
        });
    }
    abort(code, message) {
        if (this.settled) {
            return false;
        }
        this.killAndFail(String(code) || scriptRunner_1.ScriptRunnerCode.ABORTED, String(message ?? ''));
        return true;
    }
    resolveFacade() {
        if (this.mode === 'bg') {
            return this.runnerOptions.facades?.bg ?? DEFAULT_BG_FACADE;
        }
        if (this.mode === 'fg') {
            return this.runnerOptions.facades?.fg;
        }
        return undefined;
    }
    onPort(port) {
        if (this.settled) {
            safeClosePort(port);
            return;
        }
        if (this.port !== null) {
            safeClosePort(port);
            this.killAndFail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'script jail delivered a duplicate port');
            return;
        }
        this.portDelivered = true;
        this.port = port;
        const listener = (event) => {
            this.onPortMessage(event?.data);
        };
        port.on('message', listener);
        this.detachPort = () => {
            try {
                if (typeof port.off === 'function') {
                    port.off('message', listener);
                }
                else if (typeof port.removeListener === 'function') {
                    port.removeListener('message', listener);
                }
            }
            catch {
                // Ignore listener removal errors on teardown.
            }
        };
        port.start();
    }
    onPortMessage(msg) {
        if (this.settled) {
            return;
        }
        if (!isPlainObject(msg) || msg['type'] !== 'rpc') {
            this.protocolViolation('port message must be an rpc object');
            return;
        }
        const { id, method, params } = msg;
        if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
            this.protocolViolation('rpc id must be a positive integer');
            return;
        }
        if (this.pendingRpcId !== null) {
            this.protocolViolation('rpc sent while another rpc is in flight');
            return;
        }
        if (id <= this.lastRpcId) {
            this.protocolViolation('rpc id is not strictly increasing');
            return;
        }
        if (typeof method !== 'string' ||
            method.length === 0 ||
            method.length > scriptRunner_1.MAX_RPC_METHOD_LENGTH) {
            this.protocolViolation('rpc method must be a non-empty string');
            return;
        }
        if (!isBoundedJsonParams(params)) {
            this.protocolViolation('rpc params must be a bounded plain JSON object');
            return;
        }
        this.lastRpcId = id;
        this.pendingRpcId = id;
        this.rpcCount++;
        let pending;
        try {
            pending = Promise.resolve(this.runOptions.onRpc(method, params, id));
        }
        catch {
            this.onRpcHandlerFailed(id);
            return;
        }
        pending.then((result) => this.onRpcResult(id, result), () => this.onRpcHandlerFailed(id));
    }
    onRpcResult(id, r) {
        if (this.settled || this.pendingRpcId !== id) {
            return;
        }
        this.pendingRpcId = null;
        if (isPlainObject(r) && isPlainObject(r['kill'])) {
            const { code, message } = r['kill'];
            this.killAndFail(typeof code === 'string' && code
                ? code
                : scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, typeof message === 'string' ? message : '');
            return;
        }
        if (isPlainObject(r) && isPlainObject(r['error'])) {
            const { code, message } = r['error'];
            const errCode = typeof code === 'string' ? code : scriptRunner_1.ScriptRunnerCode.SCRIPT_ERROR;
            this.lastFailedRpcCode = errCode;
            this.postReply({
                type: 'rpc-result',
                id,
                ok: false,
                error: {
                    code: errCode,
                    message: typeof message === 'string' ? message : '',
                },
            });
            return;
        }
        if (isPlainObject(r) && isPlainObject(r['result'])) {
            this.lastFailedRpcCode = null;
            this.postReply({
                type: 'rpc-result',
                id,
                ok: true,
                value: r['result'],
            });
            return;
        }
        this.killAndFail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'rpc handler returned a malformed result');
    }
    onRpcHandlerFailed(id) {
        if (this.settled || this.pendingRpcId !== id) {
            return;
        }
        this.pendingRpcId = null;
        this.killAndFail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'rpc handler failed');
    }
    postReply(reply) {
        if (this.settled || !this.port) {
            return;
        }
        try {
            // Ensure replies remain JSON-safe before crossing structured clone.
            const encoded = JSON.stringify(reply);
            this.port.postMessage(JSON.parse(encoded));
        }
        catch {
            this.killAndFail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'failed to serialize a message for the script');
        }
    }
    onJailResult(res) {
        if (this.settled) {
            return;
        }
        if (!res || typeof res !== 'object') {
            this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_CRASHED, 'script jail returned an invalid outcome', false);
            return;
        }
        const isWorkerDone = res.ok === true ||
            (res.ok === false && WORKER_DONE_ERROR_CODES.has(res.errorCode));
        if (isWorkerDone && this.pendingRpcId !== null) {
            this.protocolViolation('done sent while an rpc is in flight');
            return;
        }
        if (res.ok === true) {
            let valueJson;
            try {
                valueJson =
                    res.value === undefined
                        ? 'null'
                        : (JSON.stringify(res.value) ?? 'null');
            }
            catch {
                this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_ERROR, 'the return value is not JSON-serializable', false);
                return;
            }
            const bytes = Buffer.byteLength(valueJson, 'utf8');
            if (bytes > this.maxValueBytes) {
                this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_ERROR, `the return value is ${Math.ceil(bytes / 1024)} KiB of JSON; the limit is ${Math.floor(this.maxValueBytes / 1024)} KiB`, false);
                return;
            }
            this.settle({ ok: true, valueJson });
            return;
        }
        switch (res.errorCode) {
            case 'SANDBOX_UNAVAILABLE':
                this.onSandboxFailed();
                this.fail('SANDBOX_UNAVAILABLE', 'script jail sandbox is unavailable', false);
                return;
            case 'FACADE_ERROR':
                if (res.errorDetailCode === 'LOCKDOWN_FAILED') {
                    this.onSandboxFailed();
                    this.fail('SANDBOX_UNAVAILABLE', 'script jail worker lockdown failed', false);
                }
                else {
                    this.fail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'script jail facade initialization failed', false);
                }
                return;
            case 'TIMEOUT':
                this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_TIMEOUT, `script exceeded its ${this.timeoutMs} ms wall-clock limit`, true);
                return;
            case 'RESOURCE_LIMIT':
                if (this.portDelivered) {
                    this.fail(scriptRunner_1.ScriptRunnerCode.MEMORY_LIMIT_EXCEEDED, 'script jail exceeded memory limit', true);
                }
                else {
                    this.fail(scriptRunner_1.ScriptRunnerCode.RUNNER_BUSY, 'script jail queue is full', false);
                }
                return;
            case 'JAIL_CRASHED':
                this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_CRASHED, 'script jail exited without done', false);
                return;
            case 'SCRIPT_ABORTED':
                this.fail(scriptRunner_1.ScriptRunnerCode.ABORTED, 'script run aborted', true);
                return;
            case 'INVALID_REQUEST':
                this.fail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'script jail rejected request', false);
                return;
            case 'INTERNAL_ERROR':
                this.fail(scriptRunner_1.ScriptRunnerCode.INTERNAL_ERROR, 'script jail internal error', false);
                return;
            case 'RUNTIME_ERROR':
            case 'SYNTAX_ERROR':
            case 'SERIALIZATION_ERROR': {
                const detail = res.errorCode === 'RUNTIME_ERROR' ? res.errorDetailCode : undefined;
                const verifiedDetail = typeof detail === 'string' &&
                    detail &&
                    this.lastFailedRpcCode !== null &&
                    detail === this.lastFailedRpcCode
                    ? detail
                    : undefined;
                const code = typeof detail === 'string' &&
                    (this.allowedErrorCodes.has(detail) ||
                        verifiedDetail === 'TARGET_CHANGED')
                    ? detail
                    : scriptRunner_1.ScriptRunnerCode.SCRIPT_ERROR;
                const message = typeof res.errorMessage === 'string'
                    ? (0, scriptRunner_1.truncateUtf8)(res.errorMessage, scriptRunner_1.MAX_SCRIPT_ERROR_TEXT_BYTES)
                    : '';
                const outcome = {
                    ok: false,
                    code,
                    message,
                    killed: false,
                    ...(typeof detail === 'string' &&
                        detail &&
                        this.lastFailedRpcCode !== null &&
                        detail === this.lastFailedRpcCode
                        ? { desktopCode: detail }
                        : {}),
                };
                if (typeof res.stack === 'string' && res.stack) {
                    outcome.stack = (0, scriptRunner_1.truncateUtf8)(res.stack, scriptRunner_1.MAX_SCRIPT_ERROR_TEXT_BYTES);
                }
                this.settle(outcome);
                return;
            }
            default:
                this.fail(scriptRunner_1.ScriptRunnerCode.SCRIPT_ERROR, 'script execution failed', false);
        }
    }
    protocolViolation(message) {
        this.killAndFail(scriptRunner_1.ScriptRunnerCode.PROTOCOL_VIOLATION, message);
    }
    killAndFail(code, message) {
        if (this.settled) {
            return;
        }
        const hadHost = this.hostStarted;
        if (hadHost) {
            try {
                this.runnerOptions.host.abort(this.jailId);
            }
            catch {
                // Ignore abort errors during teardown.
            }
        }
        this.fail(code, message, hadHost);
    }
    fail(code, message, killed) {
        this.settle({ ok: false, code, message, killed });
    }
    settle(outcome) {
        if (this.settled) {
            return;
        }
        this.settled = true;
        this.detachAbort?.();
        this.detachAbort = null;
        this.detachPort?.();
        this.detachPort = null;
        const p = this.port;
        this.port = null;
        safeClosePort(p);
        const durationMs = Math.max(0, Date.now() - this.startedAt);
        const diagnostics = {
            sourceBytes: this.sourceBytes,
            sourceSha256Prefix: this.sourceSha256Prefix,
            durationMs,
            rpcCount: this.rpcCount,
            stderrBytes: 0,
            stderrHead: '',
            exitCode: null,
            exitSignal: null,
        };
        this.runnerOptions.log?.('script_run_end', {
            sourceBytes: this.sourceBytes,
            sourceSha256Prefix: this.sourceSha256Prefix,
            durationMs,
            rpcCount: this.rpcCount,
            ok: outcome.ok,
            ...(outcome.ok
                ? { valueBytes: Buffer.byteLength(outcome.valueJson, 'utf8') }
                : { code: outcome.code, killed: outcome.killed }),
        });
        this.onSettle(outcome, diagnostics);
    }
}
