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
exports.extractViaSqlite = extractViaSqlite;
/**
 * Pure, Electron-free Tier 2 SQLite cookie decryption for local Chrome
 * profiles (`linux` `v10` peanuts and `v11` keyring via fixed `secret-tool`
 * paths). Encrypted `darwin` (`v10`) and `win32` (`v10`/`v20`) rows return
 * `'remote_debugging_required'` without spawning OS keyring subprocesses.
 *
 * Applies target-site and `!isExcludedGoogleAuthSite` filtering BEFORE keyring
 * lookup or decryption, and tracks mixed Linux `v10`/`v11` decryption outcomes
 * per scheme to handle AES-128-CBC ~1/255 PKCS#7 wrong-key collisions safely.
 */
const child_process_1 = require("child_process");
const crypto = __importStar(require("crypto"));
const fs = __importStar(require("fs"));
const chromeCookieCdp_1 = require("./chromeCookieCdp");
const chromeCookieSqlite_1 = require("./chromeCookieSqlite");
const chromeProfileGate_1 = require("./chromeProfileGate");
const AES_CBC_IV = Buffer.alloc(16, 0x20);
const SECRET_TOOL_PATHS = [
    '/usr/bin/secret-tool',
    '/bin/secret-tool',
    '/usr/local/bin/secret-tool',
];
async function resolveSecretToolBin() {
    for (const p of SECRET_TOOL_PATHS) {
        try {
            if ((await fs.promises.stat(p)).isFile()) {
                await fs.promises.access(p, fs.constants.X_OK);
                return p;
            }
        }
        catch {
            /* try next */
        }
    }
    return null;
}
async function readSystemKeyringSecret(scheme, platform, timeoutMs) {
    if (platform !== 'linux' || scheme !== 'v11') {
        return null;
    }
    const cmd = await resolveSecretToolBin();
    if (!cmd) {
        return null;
    }
    return new Promise((resolve) => {
        (0, child_process_1.execFile)(cmd, ['lookup', 'application', 'chrome'], { encoding: 'utf8', timeout: timeoutMs, windowsHide: true }, (err, stdout) => {
            resolve(!err && typeof stdout === 'string'
                ? stdout.replace(/\r?\n$/, '') || null
                : null);
        });
    });
}
function decryptPayload(ciphertext, key, hostKey, metaVer) {
    if (ciphertext.length === 0 || ciphertext.length % 16 !== 0) {
        return { kind: 'decrypt_error' };
    }
    let dec;
    try {
        const d = crypto.createDecipheriv('aes-128-cbc', key, AES_CBC_IV);
        dec = Buffer.concat([d.update(ciphertext), d.final()]);
    }
    catch {
        return { kind: 'decrypt_error' };
    }
    if (metaVer < 24) {
        return { kind: 'ok', value: dec.toString('utf8') };
    }
    if (dec.length < 32) {
        return { kind: 'decrypt_error' };
    }
    const exp = crypto.createHash('sha256').update(hostKey, 'utf8').digest();
    return crypto.timingSafeEqual(exp, dec.subarray(0, 32))
        ? { kind: 'ok', value: dec.subarray(32).toString('utf8') }
        : { kind: 'digest_mismatch' };
}
/**
 * Extracts matching non-excluded cookies from Chrome's SQLite snapshot
 * (Tier 2 fallback). Returns `'remote_debugging_required'` on `win32` `v10`/`v20`
 * and `darwin` `v10` encrypted rows without spawning OS keyring subprocesses.
 */
async function extractViaSqlite(profileDir, platform, deps, nowSec, keyringTimeoutMs, matchesDomain) {
    const opened = await (0, chromeCookieSqlite_1.openCookiesSnapshot)(profileDir, platform);
    if (opened.status !== 'ok') {
        return opened.status === 'missing'
            ? { status: 'ok', cookies: [] }
            : { status: opened.status };
    }
    const { db, metaVer, cols, cleanup } = opened.snap;
    try {
        const hasTop = cols.has('top_frame_site_key');
        const hasCross = cols.has('has_cross_site_ancestor');
        const sql = `host_key, name, value, encrypted_value, path, expires_utc, is_secure, is_httponly, is_persistent, samesite${hasTop ? ', top_frame_site_key' : ''}${hasCross ? ', has_cross_site_ancestor' : ''}`;
        const rows = db.prepare(`SELECT ${sql} FROM cookies`).all();
        const readSecret = deps?.readOsCookieSecret ?? readSystemKeyringSecret;
        const cache = new Map();
        const getKey = async (scheme) => {
            if (cache.has(scheme)) {
                return cache.get(scheme) ?? null;
            }
            const s = scheme === 'v10' && platform === 'linux'
                ? 'peanuts'
                : await readSecret(scheme, platform, keyringTimeoutMs);
            const k = s ? crypto.pbkdf2Sync(s, 'saltysalt', 1, 16, 'sha1') : null;
            cache.set(scheme, k);
            return k;
        };
        const nowBig = BigInt(Math.floor(nowSec()));
        const cookies = [];
        const schemeStats = {
            v10: { ok: 0, err: 0, mm: 0 },
            v11: { ok: 0, err: 0, mm: 0 },
        };
        let encCount = 0;
        let decCount = 0;
        let skipped = 0;
        for (const row of rows) {
            const hk = (0, chromeProfileGate_1.prop)(row, 'host_key');
            const name = (0, chromeProfileGate_1.prop)(row, 'name');
            if (typeof hk !== 'string' ||
                !hk.trim() ||
                typeof name !== 'string' ||
                !matchesDomain(hk)) {
                continue;
            }
            const exp = (0, chromeCookieSqlite_1.rowExpirySec)(row, nowBig);
            if (exp === 'expired') {
                continue;
            }
            const rawEnc = (0, chromeProfileGate_1.prop)(row, 'encrypted_value');
            if (rawEnc !== null &&
                rawEnc !== undefined &&
                !(rawEnc instanceof Uint8Array)) {
                return { status: 'error' };
            }
            const encBuf = rawEnc instanceof Uint8Array
                ? Buffer.from(rawEnc.buffer, rawEnc.byteOffset, rawEnc.byteLength)
                : Buffer.alloc(0);
            let value;
            if (encBuf.length === 0) {
                const plain = (0, chromeProfileGate_1.prop)(row, 'value');
                value = typeof plain === 'string' ? plain : '';
            }
            else {
                encCount++;
                if (encBuf.length < 3) {
                    if (platform === 'win32') {
                        return { status: 'error' };
                    }
                    skipped++;
                    continue;
                }
                const prefix = encBuf.subarray(0, 3).toString('latin1');
                if (platform === 'win32') {
                    return prefix === 'v20' || prefix === 'v10'
                        ? { status: 'remote_debugging_required' }
                        : { status: 'error' };
                }
                if (platform === 'darwin' && prefix === 'v10') {
                    return { status: 'remote_debugging_required' };
                }
                if (!(platform === 'linux' && (prefix === 'v10' || prefix === 'v11'))) {
                    skipped++;
                    continue;
                }
                const key = await getKey(prefix);
                const res = key
                    ? decryptPayload(encBuf.subarray(3), key, hk, metaVer)
                    : { kind: 'decrypt_error' };
                if (res.kind !== 'ok') {
                    schemeStats[prefix][res.kind === 'digest_mismatch' ? 'mm' : 'err']++;
                    skipped++;
                    continue;
                }
                schemeStats[prefix].ok++;
                decCount++;
                value = res.value;
            }
            const rp = (0, chromeProfileGate_1.prop)(row, 'path');
            cookies.push({
                name,
                value,
                domain: hk,
                path: typeof rp === 'string' && rp ? rp : '/',
                secure: Boolean((0, chromeProfileGate_1.prop)(row, 'is_secure')),
                httpOnly: Boolean((0, chromeProfileGate_1.prop)(row, 'is_httponly')),
                session: exp === 'session',
                ...(typeof exp === 'number' ? { expirationDate: exp } : {}),
                sameSite: (0, chromeCookieCdp_1.normalizeSameSite)((0, chromeProfileGate_1.prop)(row, 'samesite')),
                ...(0, chromeCookieSqlite_1.sqlitePartition)(row, hasTop, hasCross),
            });
        }
        // Fail closed on digest_mismatch if key is valid (ok > 0) or has 0 padding errors
        // (ignores ~1/255 wrong-key PKCS#7 collisions when ok === 0 && err > 0).
        const badDigest = [schemeStats.v10, schemeStats.v11].some((s) => s.mm > 0 && (s.ok > 0 || s.err === 0));
        if (badDigest || (encCount > 0 && decCount === 0)) {
            return { status: 'error' };
        }
        return {
            status: 'ok',
            cookies,
            ...(skipped > 0 ? { skippedUndecryptableCount: skipped } : {}),
        };
    }
    catch {
        return { status: 'error' };
    }
    finally {
        await cleanup();
    }
}
