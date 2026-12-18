"use strict";
/**
 * Thin Electron main-process factory binding {@link ScriptJailRunner} to
 * `src/scriptJail.ts`'s internal main-process entrypoints.
 *
 * Intentionally does NOT import `src/main.ts` and does NOT warm the script-jail
 * pool at startup, so idle hosts pay zero process cost and standalone Electron
 * test harnesses can import `dist/computer/scriptJailRunner.js` directly.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createElectronScriptJailHost = createElectronScriptJailHost;
exports.createScriptJailRunner = createScriptJailRunner;
const scriptJail_1 = require("../scriptJail");
const intentFacade_1 = require("../computerActuator/intentFacade");
const scriptJailRunner_1 = require("../computerActuator/scriptJailRunner");
/** Default {@link ScriptJailHost} backed by `src/scriptJail.ts` main-process APIs. */
function createElectronScriptJailHost() {
    return {
        isAvailable: () => (0, scriptJail_1.isScriptJailAvailable)(),
        run: (req) => (0, scriptJail_1.runScriptInJailMain)(req),
        abort: (jailId) => (0, scriptJail_1.abortScriptInJailMain)(jailId),
        warm: () => (0, scriptJail_1.warmScriptJailMain)(),
    };
}
/**
 * Creates a reusable, concurrency-safe {@link ScriptRunnerLike} backed by
 * `scriptJail`. Each `run()` instantiates a fresh {@link ScriptJailRunner} so
 * concurrent runs share `scriptJail`'s global FIFO queue while sharing one
 * fail-closed `sandboxFailed` latch.
 */
function createScriptJailRunner(options = {}) {
    const host = options.host ?? createElectronScriptJailHost();
    let sandboxFailed = false;
    const structuredLog = options.log
        ? (event, fields) => {
            options.log(`[ComputerUse] ${event} ${Object.entries(fields)
                .map(([k, v]) => `${k}=${String(v)}`)
                .join(' ')}`);
        }
        : undefined;
    const makeRunner = () => new scriptJailRunner_1.ScriptJailRunner({
        host,
        facades: options.facades,
        sandboxProbe: () => !sandboxFailed &&
            (options.sandboxProbe ? options.sandboxProbe() : true),
        onSandboxFailed: () => {
            if (sandboxFailed) {
                return;
            }
            sandboxFailed = true;
            try {
                options.onSandboxFailed?.();
            }
            catch {
                // Never let a listener break run settlement.
            }
        },
        log: structuredLog,
    });
    return {
        contractVersion: intentFacade_1.INTENT_CONTRACT_VERSION,
        supportsMode: (mode) => mode === 'bg' || (mode === 'fg' && options.facades?.fg !== undefined),
        available: () => {
            if (sandboxFailed) {
                return false;
            }
            try {
                return (host.isAvailable() &&
                    (options.sandboxProbe ? options.sandboxProbe() : true));
            }
            catch {
                return false;
            }
        },
        probe: (timeoutMs) => makeRunner().probe(timeoutMs),
        run: (source, o) => makeRunner().run(source, o),
    };
}
