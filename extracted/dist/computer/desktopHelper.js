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
exports.DesktopHelper = exports.JsonLinesProcess = exports.NAMED_PIPE_SERVER_AUTH_TIMEOUT_MS = exports.MAX_PENDING_PIPE_CONNECTIONS = exports.NAMED_PIPE_AUTH_TIMEOUT_MS = exports.NAMED_PIPE_TOKEN_BYTES = exports.MAX_MEDIA_BACKLOG_BYTES = void 0;
exports.probeHelperOnce = probeHelperOnce;
const child_process_1 = require("child_process");
const crypto_1 = require("crypto");
const events_1 = require("events");
const net = __importStar(require("net"));
const readline = __importStar(require("readline"));
const frames_1 = require("../desktopHost/frames");
const runFile = (file, args, o) => new Promise((resolve, reject) => {
    (0, child_process_1.execFile)(file, args, { timeout: o.timeoutMs, windowsHide: true, ...(o.env ? { env: o.env } : {}) }, (err, stdout) => (err ? reject(err) : resolve(String(stdout))));
});
const ONE_SHOT_PROBE_TIMEOUT_MS = 5000;
/**
 * Runs `agy-desktop-helper probe` once and parses its JSON line: the TCC
 * grants as the actuating binary reads them (the code path `serve` uses),
 * fresh rather than a long-lived process's cached
 * CGPreflightScreenCaptureAccess(). Read-only (it never prompts, activates
 * or takes input).
 *
 * `noTcc` adds `--no-tcc`: no TCC check at all, and both grants are false
 * (`checked: false`). Even the non-prompting checks, from a fresh process,
 * make macOS 15 add the app to the Accessibility / Screen Recording list (or
 * re-add a deleted row) and show its alert, so frequent probes must use it
 * (index.ts's idle probe; it never runs a plain one).
 */
async function probeHelperOnce(binaryPath, env, run = runFile, opts = {}) {
    const args = ['probe'];
    if (opts.noTcc) {
        args.push('--no-tcc');
    }
    if (opts.bgInput) {
        args.push('--bg-input');
    }
    const out = await run(binaryPath, args, {
        env,
        timeoutMs: ONE_SHOT_PROBE_TIMEOUT_MS,
    });
    const line = out.trim().split('\n').pop() ?? '';
    const p = JSON.parse(line);
    if (typeof p.grants?.accessibility !== 'boolean' ||
        typeof p.grants?.screen_recording !== 'boolean') {
        throw new Error('helper probe: no grants in its output');
    }
    return { ...p, ok: true };
}
/**
 * Media fd backlog above which writeMedia drops instead of buffering (8 MiB,
 * matched to MAX_FRAME_PAYLOAD_BYTES so multi-viewer / multi-stream 2560 px
 * IDR keyframe bursts pass without spurious drops while keeping memory bounded).
 */
exports.MAX_MEDIA_BACKLOG_BYTES = 8 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 20000;
const MAX_RESTART_DELAY_MS = 10000;
/** Raw byte length of the Windows named-pipe handshake token (64 hex chars). */
exports.NAMED_PIPE_TOKEN_BYTES = 32;
/** Time allowed for a connecting client to deliver the 32-byte auth token. */
exports.NAMED_PIPE_AUTH_TIMEOUT_MS = 5000;
/** Max concurrent unauthenticated connections before evicting the oldest. */
exports.MAX_PENDING_PIPE_CONNECTIONS = 16;
/** Time after spawn for the child to authenticate before closing the server. */
exports.NAMED_PIPE_SERVER_AUTH_TIMEOUT_MS = 30000;
class JsonLinesProcess extends events_1.EventEmitter {
    constructor(binaryPath, log = (m) => console.log(m), 
    /** Extra `serve` args, e.g. ['--hub-pid', '123', '--hub-path', '/x.app']. */
    serveArgs = [], opts = {}) {
        super();
        this.binaryPath = binaryPath;
        this.log = log;
        this.serveArgs = serveArgs;
        this.opts = opts;
        this.proc = null;
        this.nextId = 1;
        this.pending = new Map();
        this.stopped = false;
        this.restartDelay = 500;
        this.restartTimer = null;
        /** Stdin JSON lines queued while a Windows named-pipe server is binding. */
        this.pendingStdin = null;
        this.spawnGeneration = 0;
        this.everStarted = false;
    }
    onReady(cb) {
        this.on('ready', cb);
    }
    onExit(cb) {
        this.on('helper_exit', cb);
        let removed = false;
        return () => {
            if (removed) {
                return;
            }
            removed = true;
            this.off('helper_exit', cb);
        };
    }
    onFrame(cb) {
        this.on('frame', cb);
        let removed = false;
        return () => {
            if (removed) {
                return;
            }
            removed = true;
            this.off('frame', cb);
        };
    }
    onEvent(name, cb) {
        const listener = cb;
        this.on(name, listener);
        let removed = false;
        return () => {
            if (removed) {
                return;
            }
            removed = true;
            this.off(name, listener);
        };
    }
    /**
     * Writes bytes to the child's fd 3 (`mediaOut`). False, and nothing
     * written, when the child isn't running or appending `buf` would push the
     * queued backlog past {@link MAX_MEDIA_BACKLOG_BYTES}: media is dropped
     * rather than buffered beyond the cap, while a single valid record up to
     * {@link MAX_MEDIA_BACKLOG_BYTES} on an empty queue is admitted.
     */
    writeMedia(buf) {
        const out = this.mediaPipe;
        if (!out || out.destroyed || !out.writable) {
            return false;
        }
        if (out.writableLength + buf.byteLength > exports.MAX_MEDIA_BACKLOG_BYTES) {
            return false;
        }
        out.write(buf);
        return true;
    }
    notify(op, args = {}) {
        if (this.stopped) {
            return;
        }
        const line = JSON.stringify({ ...args, op }) + '\n';
        if (this.pendingStdin !== null) {
            this.pendingStdin.push(line);
            return;
        }
        const proc = this.proc;
        if (!proc || proc.exitCode !== null || proc.killed) {
            return;
        }
        proc.stdin?.write(line);
    }
    /** True once the child was spawned (see DesktopHelperLike.started). */
    get started() {
        return this.everStarted;
    }
    /** True while the child process runs or binds its Windows named pipe. */
    get running() {
        if (this.stopped) {
            return false;
        }
        if (this.pendingStdin !== null) {
            return true;
        }
        return !!this.proc && this.proc.exitCode === null && !this.proc.killed;
    }
    /** Starts the child now (otherwise the first call starts it). */
    start() {
        if (!this.stopped) {
            this.ensureStarted();
        }
    }
    get tag() {
        return `[${this.opts.name ?? 'DesktopHelper'}]`;
    }
    get useWindowsNamedPipe() {
        const platform = this.opts.platform ?? process.platform;
        return (platform === 'win32' && (!!this.opts.framePipe || !!this.opts.mediaOut));
    }
    teardownPipe() {
        const fn = this.cleanupPipe;
        this.cleanupPipe = undefined;
        fn?.();
    }
    /**
     * Starts the helper if it is not running (or already binding its Windows
     * sideband pipe). Returns the running ChildProcess, or null when stdin lines
     * should be appended to {@link pendingStdin} until the pipe finishes binding.
     */
    ensureStarted() {
        if (this.proc && this.proc.exitCode === null && !this.proc.killed) {
            return this.proc;
        }
        if (this.pendingStdin !== null) {
            return null;
        }
        // Tear down any superseded generation before starting a new one (e.g. a
        // killed process whose async 'exit' event has not fired yet), failing any
        // orphan pending calls still bound to the dead process immediately.
        const prevProc = this.proc;
        const prevGen = this.spawnGeneration;
        this.teardownPipe();
        this.mediaPipe = undefined;
        this.proc = null;
        this.lastBindError = undefined;
        if (prevProc !== null) {
            const detail = prevProc.exitCode !== null
                ? `code=${prevProc.exitCode}`
                : 'killed before exit';
            this.failGeneration(prevGen, `helper superseded (${detail}); starting replacement`);
        }
        this.everStarted = true;
        const gen = ++this.spawnGeneration;
        if (this.useWindowsNamedPipe) {
            this.startWithWindowsNamedPipe(gen);
            return this.proc;
        }
        return this.spawnProcess([], undefined, !!this.opts.framePipe || !!this.opts.mediaOut, gen, undefined);
    }
    /**
     * On Windows, Go's `os.NewFile(3, ...)` cannot inherit MSVCRT extra stdio
     * fds, so frame/media streams run over a single-use local named pipe
     * authenticated by a 32-byte random token sent as the first bytes on the
     * socket before any AGYF frames flow.
     */
    startWithWindowsNamedPipe(gen) {
        const kind = this.opts.framePipe ? 'frame' : 'media';
        const suffix = (0, crypto_1.randomBytes)(16).toString('hex');
        const pipePath = `\\\\.\\pipe\\agy-desktop-${kind}-${process.pid}-${suffix}`;
        const token = (0, crypto_1.randomBytes)(exports.NAMED_PIPE_TOKEN_BYTES);
        const tokenHex = token.toString('hex');
        const extraArgs = kind === 'frame'
            ? ['--frame-pipe', pipePath]
            : ['--media-pipe', pipePath];
        // Pass the handshake token in the child's environment rather than argv so
        // it does not appear in process command lines (PEB / WMI / ETW audit logs).
        const extraEnv = kind === 'frame'
            ? { AGY_FRAME_PIPE_TOKEN: tokenHex }
            : {
                AGY_MEDIA_PIPE_TOKEN: tokenHex,
                AGY_MEDIA_PIPE_SERVER_PID: String(process.pid),
            };
        this.pendingStdin = [];
        const server = net.createServer();
        const pendingAborts = new Map();
        let authedSocket;
        let serverAuthTimer;
        let authenticated = false;
        let closed = false;
        let spawned = false;
        const clearServerAuthTimer = () => {
            if (serverAuthTimer !== undefined) {
                clearTimeout(serverAuthTimer);
                serverAuthTimer = undefined;
            }
        };
        const destroySocket = (socket) => {
            socket.on('error', () => { });
            socket.destroy();
        };
        const cleanup = () => {
            if (closed) {
                return;
            }
            closed = true;
            clearServerAuthTimer();
            for (const abort of [...pendingAborts.values()]) {
                abort();
            }
            pendingAborts.clear();
            if (authedSocket) {
                const s = authedSocket;
                authedSocket = undefined;
                if (this.mediaPipe === s) {
                    this.mediaPipe = undefined;
                }
                s.destroy();
            }
            try {
                server.close();
            }
            catch {
                // Already closed or never started listening.
            }
        };
        this.cleanupPipe = cleanup;
        server.on('connection', (socket) => {
            if (closed || authenticated || this.spawnGeneration !== gen) {
                destroySocket(socket);
                return;
            }
            while (pendingAborts.size >= exports.MAX_PENDING_PIPE_CONNECTIONS) {
                const next = pendingAborts.values().next();
                if (next.done) {
                    break;
                }
                next.value();
            }
            let authBuf = Buffer.alloc(0);
            let done = false;
            const finishPending = () => {
                done = true;
                clearTimeout(authTimer);
                pendingAborts.delete(socket);
                socket.removeListener('data', onAuthData);
                socket.removeListener('close', onAuthClose);
                socket.removeListener('error', onAuthError);
            };
            const abortSilent = () => {
                if (done) {
                    return;
                }
                finishPending();
                destroySocket(socket);
            };
            pendingAborts.set(socket, abortSilent);
            const failSocket = (reason) => {
                if (done) {
                    return;
                }
                finishPending();
                this.log(`${this.tag} ${kind} pipe rejected: ${reason}`);
                destroySocket(socket);
            };
            const authTimer = setTimeout(() => {
                failSocket('auth timeout');
            }, exports.NAMED_PIPE_AUTH_TIMEOUT_MS);
            authTimer.unref?.();
            const onAuthError = (err) => failSocket(err.message);
            const onAuthClose = () => {
                if (!done) {
                    finishPending();
                }
            };
            const onAuthData = (chunk) => {
                if (done || closed || authenticated || this.spawnGeneration !== gen) {
                    failSocket('superseded');
                    return;
                }
                const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                authBuf = authBuf.length === 0 ? buf : Buffer.concat([authBuf, buf]);
                if (authBuf.length < exports.NAMED_PIPE_TOKEN_BYTES) {
                    return;
                }
                const received = authBuf.subarray(0, exports.NAMED_PIPE_TOKEN_BYTES);
                const rest = authBuf.subarray(exports.NAMED_PIPE_TOKEN_BYTES);
                authBuf = Buffer.alloc(0);
                if (!(0, crypto_1.timingSafeEqual)(received, token)) {
                    // Drop the unauthenticated client while keeping the server open for
                    // the real child process to connect.
                    failSocket('invalid token');
                    return;
                }
                authenticated = true;
                clearServerAuthTimer();
                finishPending();
                authedSocket = socket;
                for (const abort of [...pendingAborts.values()]) {
                    abort();
                }
                pendingAborts.clear();
                try {
                    server.close();
                }
                catch {
                    // Ignore close races.
                }
                if (kind === 'media') {
                    socket.on('error', (err) => {
                        this.log(`${this.tag} media pipe error: ${err.message}`);
                    });
                    socket.on('close', () => {
                        if (this.mediaPipe === socket) {
                            this.mediaPipe = undefined;
                        }
                    });
                    this.mediaPipe = socket;
                }
                else {
                    // One parser per process: a restart never continues a partial record.
                    const parser = new frames_1.FrameParser((r) => {
                        if (!closed && this.spawnGeneration === gen) {
                            this.emit('frame', r);
                        }
                    }, (m) => this.log(m));
                    socket.on('data', (d) => parser.push(d));
                    socket.on('close', () => parser.reset());
                    socket.on('error', (err) => {
                        this.log(`${this.tag} frame pipe error: ${err.message}`);
                    });
                    if (rest.length > 0) {
                        parser.push(rest);
                    }
                }
            };
            socket.on('data', onAuthData);
            socket.on('close', onAuthClose);
            socket.on('error', onAuthError);
        });
        server.on('error', (err) => {
            this.log(`${this.tag} ${kind} pipe server error: ${err.message}`);
            if (this.spawnGeneration !== gen || spawned) {
                return;
            }
            this.lastBindError = err.message;
            this.pendingStdin = null;
            if (this.cleanupPipe === cleanup) {
                this.cleanupPipe = undefined;
            }
            cleanup();
            this.failAll(`helper spawn error: ${err.message}`);
        });
        server.once('listening', () => {
            if (closed || this.stopped || this.spawnGeneration !== gen) {
                cleanup();
                return;
            }
            spawned = true;
            const queued = this.pendingStdin ?? [];
            this.pendingStdin = null;
            let proc;
            try {
                proc = this.spawnProcess(extraArgs, extraEnv, false, gen, cleanup);
            }
            catch (err) {
                if (this.cleanupPipe === cleanup) {
                    this.cleanupPipe = undefined;
                }
                cleanup();
                this.failAll(`helper spawn error: ${err instanceof Error ? err.message : String(err)}`);
                return;
            }
            serverAuthTimer = setTimeout(() => {
                serverAuthTimer = undefined;
                if (closed || authenticated || this.spawnGeneration !== gen) {
                    return;
                }
                this.log(`${this.tag} ${kind} pipe server auth timeout`);
                if (this.cleanupPipe === cleanup) {
                    this.cleanupPipe = undefined;
                }
                cleanup();
            }, exports.NAMED_PIPE_SERVER_AUTH_TIMEOUT_MS);
            serverAuthTimer.unref?.();
            for (const line of queued) {
                proc.stdin?.write(line);
            }
        });
        try {
            server.listen(pipePath);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.log(`${this.tag} ${kind} pipe server error: ${msg}`);
            if (this.spawnGeneration === gen && !spawned) {
                this.lastBindError = msg;
                this.pendingStdin = null;
                if (this.cleanupPipe === cleanup) {
                    this.cleanupPipe = undefined;
                }
                cleanup();
                this.failAll(`helper spawn error: ${msg}`);
            }
        }
    }
    spawnProcess(extraArgs, extraEnv, useStdio3, gen, pipeCleanup) {
        this.log(`${this.tag} spawning ${this.binaryPath} serve`);
        const spawnEnv = extraEnv
            ? { ...(this.opts.env ?? process.env), ...extraEnv }
            : this.opts.env;
        const proc = (0, child_process_1.spawn)(this.binaryPath, ['serve', ...this.serveArgs, ...extraArgs], {
            ...(spawnEnv ? { env: spawnEnv } : {}),
            windowsHide: true,
            stdio: useStdio3
                ? ['pipe', 'pipe', 'pipe', 'pipe']
                : ['pipe', 'pipe', 'pipe'],
        });
        this.proc = proc;
        if (useStdio3 && this.opts.mediaOut) {
            const out = proc.stdio[3];
            this.mediaPipe = out ?? undefined;
            out?.on('error', (err) => {
                this.log(`${this.tag} media pipe error: ${err.message}`);
            });
        }
        if (useStdio3 && this.opts.framePipe) {
            // One parser per process: a restart never continues a partial record.
            const parser = new frames_1.FrameParser((r) => {
                if (this.spawnGeneration === gen) {
                    this.emit('frame', r);
                }
            }, (m) => this.log(m));
            const frames = proc.stdio[3];
            frames?.on('data', (d) => parser.push(d));
            frames?.on('error', (err) => {
                this.log(`${this.tag} frame pipe error: ${err.message}`);
            });
        }
        const rl = readline.createInterface({ input: proc.stdout });
        rl.on('line', (line) => this.onLine(line));
        proc.stderr.on('data', (d) => {
            const s = d.toString().trim();
            if (s) {
                this.log(`${this.tag} ${s}`);
            }
        });
        // A write after the child died fails with EPIPE here, not as an uncaught
        // exception; the exit (or the call's timeout) reports it.
        proc.stdin?.on('error', (err) => {
            this.log(`${this.tag} stdin error: ${err.message}`);
        });
        proc.on('error', (err) => {
            this.log(`${this.tag} spawn error: ${err.message}`);
            // A failed spawn (ENOENT, EACCES) emits no 'exit': forget the process
            // so the next call spawns again, and fail what waits on it.
            if (this.proc === proc &&
                this.spawnGeneration === gen &&
                (proc.pid === undefined || proc.exitCode !== null)) {
                if (this.cleanupPipe === pipeCleanup) {
                    this.cleanupPipe = undefined;
                }
                pipeCleanup?.();
                this.proc = null;
                this.mediaPipe = undefined;
                this.failAll(`helper spawn error: ${err.message}`);
            }
        });
        proc.on('exit', (code, signal) => {
            pipeCleanup?.();
            // A superseded process (killed on a timeout, or stopped) must fail only
            // pending calls still bound to `gen`, never the calls of the process that
            // replaced it, and must not schedule a duplicate restart.
            if (this.proc !== proc || this.spawnGeneration !== gen) {
                const failed = this.failGeneration(gen, `helper exited (code=${code}, signal=${signal})`);
                if (!this.stopped) {
                    this.log(`${this.tag} superseded generation ${gen} exited (code=${code}, signal=${signal}, failed_pending=${failed})`);
                }
                return;
            }
            if (this.cleanupPipe === pipeCleanup) {
                this.cleanupPipe = undefined;
            }
            this.proc = null;
            this.mediaPipe = undefined;
            this.failAll(`helper exited (code=${code}, signal=${signal})`);
            if (!this.stopped) {
                this.emit('helper_exit', `code=${code}, signal=${signal}`);
                this.log(`${this.tag} exited (code=${code}, signal=${signal}); restarting in ${this.restartDelay}ms`);
                if (this.restartTimer) {
                    clearTimeout(this.restartTimer);
                }
                this.restartTimer = setTimeout(() => {
                    this.restartTimer = null;
                    if (!this.stopped) {
                        this.ensureStarted();
                    }
                }, this.restartDelay);
                this.restartDelay = Math.min(this.restartDelay * 2, MAX_RESTART_DELAY_MS);
            }
        });
        return proc;
    }
    onLine(line) {
        let msg;
        try {
            const parsed = JSON.parse(line);
            if (!parsed || typeof parsed !== 'object') {
                this.log(`${this.tag} non-object line: ${line.slice(0, 200)}`);
                return;
            }
            msg = parsed;
        }
        catch {
            this.log(`${this.tag} bad line: ${line.slice(0, 200)}`);
            return;
        }
        if (typeof msg.event === 'string') {
            if (msg.event === 'ready') {
                this.restartDelay = 500;
            }
            // An 'error' event without a listener would throw out of emit().
            if (msg.event === 'error' && this.listenerCount('error') === 0) {
                this.log(`${this.tag} helper error event: ${line.slice(0, 200)}`);
                return;
            }
            this.emit(msg.event, msg);
            return;
        }
        const id = typeof msg.id === 'number' ? msg.id : -1;
        const p = this.pending.get(id);
        if (!p) {
            return;
        }
        this.pending.delete(id);
        clearTimeout(p.timer);
        p.resolve(msg);
    }
    failGeneration(gen, reason) {
        let failed = 0;
        for (const [id, p] of this.pending) {
            if (p.gen !== gen) {
                continue;
            }
            clearTimeout(p.timer);
            p.resolve({
                ok: false,
                error_code: 'ACTION_FAILED',
                error: `ACTION_FAILED: ${reason}`,
            });
            this.pending.delete(id);
            failed++;
        }
        return failed;
    }
    failAll(reason) {
        for (const [id, p] of this.pending) {
            clearTimeout(p.timer);
            p.resolve({
                ok: false,
                error_code: 'ACTION_FAILED',
                error: `ACTION_FAILED: ${reason}`,
            });
            this.pending.delete(id);
        }
    }
    call(op, args = {}, timeoutMs = DEFAULT_TIMEOUT_MS, opts) {
        if (this.stopped) {
            return Promise.resolve({
                ok: false,
                error_code: 'ACTION_FAILED',
                error: 'ACTION_FAILED: desktop helper stopped',
            });
        }
        if (opts?.onlyIfRunning && !this.running) {
            return Promise.resolve({
                ok: false,
                error_code: 'ACTION_FAILED',
                reason: 'HELPER_NOT_RUNNING',
                error: 'ACTION_FAILED: desktop helper not running',
            });
        }
        const proc = this.ensureStarted();
        if (!proc && this.pendingStdin === null) {
            const msg = this.lastBindError ?? 'named pipe bind failed';
            return Promise.resolve({
                ok: false,
                error_code: 'ACTION_FAILED',
                error: `ACTION_FAILED: helper spawn error: ${msg}`,
            });
        }
        const targetGen = this.spawnGeneration;
        const id = this.nextId++;
        const softTimeout = opts?.softTimeout === true;
        const line = JSON.stringify({ ...args, id, op }) + '\n';
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                this.pending.delete(id);
                resolve({
                    ok: false,
                    error_code: 'ACTION_FAILED',
                    ...(softTimeout ? { reason: 'SOFT_TIMEOUT' } : {}),
                    error: `ACTION_FAILED: helper op '${op}' timed out after ${timeoutMs}ms`,
                });
                if (!softTimeout && this.spawnGeneration === targetGen) {
                    if (this.pendingStdin !== null) {
                        this.spawnGeneration++;
                        this.pendingStdin = null;
                        this.teardownPipe();
                        this.failAll('helper spawn error: named pipe bind timed out');
                    }
                    else if (this.proc) {
                        // A wedged helper would serialize every later op behind this one.
                        this.proc.kill('SIGKILL');
                    }
                }
            }, timeoutMs);
            this.pending.set(id, { resolve, timer, gen: targetGen });
            if (proc) {
                proc.stdin.write(line);
            }
            else {
                this.pendingStdin?.push(line);
            }
        });
    }
    stop() {
        this.stopped = true;
        this.spawnGeneration++;
        this.pendingStdin = null;
        if (this.restartTimer) {
            clearTimeout(this.restartTimer);
            this.restartTimer = null;
        }
        this.teardownPipe();
        this.mediaPipe = undefined;
        this.failAll('desktop helper stopped');
        if (this.proc) {
            this.proc.stdin?.end();
            this.proc.kill('SIGTERM');
            this.proc = null;
        }
    }
}
exports.JsonLinesProcess = JsonLinesProcess;
/**
 * Typed supervisor for `agy-desktop-helper serve`.
 *
 * Keeps thin own-prototype overrides for `running`, `onEvent`, `notify`,
 * `call`, and `stop` so `vi.spyOn(DesktopHelper.prototype, ...)` never mutates
 * `JsonLinesProcess.prototype`. `writeMedia` stays inherited and returns
 * `false` because `DesktopHelperOptions` omits `mediaOut`.
 */
class DesktopHelper extends JsonLinesProcess {
    constructor(binaryPath, log, 
    /** Extra `serve` args, e.g. ['--hub-pid', '123', '--hub-path', '/x.app']. */
    serveArgs, opts = {}) {
        super(binaryPath, log, serveArgs, opts);
    }
    onTakeover(cb) {
        this.on('takeover', cb);
    }
    get running() {
        return super.running;
    }
    onEvent(name, cb) {
        return super.onEvent(name, cb);
    }
    notify(op, args = {}) {
        super.notify(op, args);
    }
    call(op, args = {}, timeoutMs = DEFAULT_TIMEOUT_MS, opts) {
        return super.call(op, args, timeoutMs, opts);
    }
    async probe(opts) {
        const r = await this.call('probe', opts?.bgInput ? { bg_input: true } : {}, 10000);
        if (!r.ok) {
            throw new Error(r.error ?? 'helper probe failed');
        }
        return r;
    }
    stop() {
        super.stop();
    }
}
exports.DesktopHelper = DesktopHelper;
