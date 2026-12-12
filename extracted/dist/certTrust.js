"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NETWORK_SERVICE_NAME = void 0;
exports.setPersistentCertificateVerifyProc = setPersistentCertificateVerifyProc;
exports.reapplySessionCertificateVerifyProc = reapplySessionCertificateVerifyProc;
exports.reapplyAllCertificateVerifyProcs = reapplyAllCertificateVerifyProcs;
exports.NETWORK_SERVICE_NAME = 'network.mojom.NetworkService';
const sessionVerifyProcs = new Map();
/**
 * Installs `proc` on `ses` and remembers it so certificate verification can be
 * re-bound if Electron's Network Service restarts and creates a fresh
 * `NetworkContext` without the previous `CertVerifierClient`.
 */
function setPersistentCertificateVerifyProc(ses, proc) {
    if (proc === null) {
        sessionVerifyProcs.delete(ses);
    }
    else {
        sessionVerifyProcs.set(ses, proc);
    }
    ses.setCertificateVerifyProc(proc);
}
/**
 * Re-binds the remembered certificate verify proc on `ses`, if any.
 * Returns `true` if a proc was re-applied.
 */
function reapplySessionCertificateVerifyProc(ses) {
    const proc = sessionVerifyProcs.get(ses);
    if (!proc) {
        return false;
    }
    try {
        ses.setCertificateVerifyProc(proc);
        return true;
    }
    catch (err) {
        console.warn('[CertTrust] Failed to re-apply certificate verify proc for session:', err);
        return false;
    }
}
const MAX_RESOLVE_HOST_ATTEMPTS = 3;
const RESOLVE_HOST_RETRY_DELAY_MS = 25;
let restartGeneration = 0;
async function reapplySessionAfterRestart(ses, shouldContinue) {
    if (!shouldContinue() || !sessionVerifyProcs.has(ses)) {
        return false;
    }
    if (typeof ses.resolveHost !== 'function') {
        return reapplySessionCertificateVerifyProc(ses);
    }
    // Probe the session's NetworkContext with a local IP lookup so we observe
    // dying-pipe teardown and bind once onto the recreated NetworkContext before
    // any TLS handshake can populate CachingCertVerifier with -202.
    let lastError;
    for (let attempt = 0; attempt < MAX_RESOLVE_HOST_ATTEMPTS; attempt++) {
        if (!shouldContinue() || !sessionVerifyProcs.has(ses)) {
            return false;
        }
        try {
            await ses.resolveHost('127.0.0.1');
            return shouldContinue() && reapplySessionCertificateVerifyProc(ses);
        }
        catch (err) {
            lastError = err;
            if (attempt < MAX_RESOLVE_HOST_ATTEMPTS - 1) {
                await new Promise((resolve) => {
                    if (attempt === 0) {
                        setImmediate(resolve);
                    }
                    else {
                        setTimeout(resolve, RESOLVE_HOST_RETRY_DELAY_MS);
                    }
                });
            }
        }
    }
    if (!shouldContinue() || !sessionVerifyProcs.has(ses)) {
        return false;
    }
    console.warn('[CertTrust] Failed to confirm NetworkContext after restart; certificate verify proc may not be bound:', lastError);
    return false;
}
/**
 * Re-binds all remembered certificate verify procs across tracked sessions
 * after a Network Service restart. Returns the number of sessions updated.
 */
async function reapplyAllCertificateVerifyProcs(shouldContinue = () => true) {
    const generation = ++restartGeneration;
    const isCurrent = () => generation === restartGeneration && shouldContinue();
    const sessions = [...sessionVerifyProcs.keys()];
    const results = await Promise.all(sessions.map((ses) => reapplySessionAfterRestart(ses, isCurrent)));
    return results.filter(Boolean).length;
}
