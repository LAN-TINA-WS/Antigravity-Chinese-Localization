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
exports.normalizeSameSite = exports.DEFAULT_TIMEOUT_MS = void 0;
exports.canUseCdpForProfile = canUseCdpForProfile;
exports.isChromeProfileEligibleForCdp = isChromeProfileEligibleForCdp;
exports.parseDevToolsWsUrl = parseDevToolsWsUrl;
exports.tryExtractViaCdp = tryExtractViaCdp;
/**
 * Pure, Electron-free Tier 1 Chrome DevTools Protocol (CDP) eligibility gate
 * and WebSocket cookie extractor (`Browser.getVersion` handshake followed by
 * `Storage.getCookies`).
 *
 * Points strictly to Chrome 144+'s per-connection-consent
 * `chrome://inspect/#remote-debugging` toggle — never `--remote-debugging-port`
 * and never HTTP `/json/version` (which returns 404 on Chrome 144+ WS-only
 * servers).
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const chromeProfileGate_1 = require("./chromeProfileGate");
/** Default timeout for Chrome 144+ interactive CDP consent & OS keyring unlock dialogs. */
exports.DEFAULT_TIMEOUT_MS = 60000;
const SAME_SITE_MAP = new Map([
    ['none', 'no_restriction'],
    ['no_restriction', 'no_restriction'],
    ['lax', 'lax'],
    ['strict', 'strict'],
]);
const CHROME_NAMED_PROFILE_RE = /^Profile \d+$/;
const SIBLING_PROFILE_MARKERS = [
    ['Preferences'],
    ['Cookies'],
    ['Network', 'Cookies'],
];
/** Normalizes a CDP string or SQLite integer SameSite field. */
const normalizeSameSite = (raw) => {
    if (typeof raw === 'string') {
        return SAME_SITE_MAP.get(raw.trim().toLowerCase()) ?? 'unspecified';
    }
    if (raw === 0n || raw === 0) {
        return 'no_restriction';
    }
    return raw === 1n || raw === 1
        ? 'lax'
        : raw === 2n || raw === 2
            ? 'strict'
            : 'unspecified';
};
exports.normalizeSameSite = normalizeSameSite;
const decodeWsData = (d) => {
    if (typeof d === 'string') {
        return d;
    }
    if (d instanceof ArrayBuffer) {
        return Buffer.from(d).toString('utf8');
    }
    return ArrayBuffer.isView(d)
        ? Buffer.from(d.buffer, d.byteOffset, d.byteLength).toString('utf8')
        : null;
};
/**
 * Checks whether any Chrome profile directory not listed in `skipNames` exists
 * under `realRoot`, ignoring Chrome's non-profile directories (`Crashpad`,
 * `ShaderCache`, `Singleton*`). Fails closed (`true`) if `readdir` fails or a
 * sibling marker cannot be lstat'd.
 */
async function hasSiblingProfileDir(realRoot, skipNames) {
    let entries;
    try {
        entries = await fs.promises.readdir(realRoot, { withFileTypes: true });
    }
    catch {
        return true;
    }
    for (const entry of entries) {
        if (skipNames.has(entry.name)) {
            continue;
        }
        if (!entry.isDirectory() && !entry.isSymbolicLink()) {
            continue;
        }
        if (CHROME_NAMED_PROFILE_RE.test(entry.name)) {
            return true;
        }
        if (entry.isSymbolicLink() && entry.name.startsWith('Singleton')) {
            continue;
        }
        const siblingDir = path.join(realRoot, entry.name);
        for (const marker of SIBLING_PROFILE_MARKERS) {
            try {
                await fs.promises.lstat(path.join(siblingDir, ...marker));
                return true;
            }
            catch (err) {
                const code = (0, chromeProfileGate_1.errnoCode)(err);
                if (code !== 'ENOENT' && code !== 'ENOTDIR') {
                    return true;
                }
            }
        }
    }
    return false;
}
/**
 * Checks Tier 1 CDP eligibility via `Local State` `last_used` / `last_active_profiles`.
 * Fails closed if any active (or, when `last_active_profiles` is missing/empty,
 * known) sibling profile is corporate/managed, or when `Local State` is absent
 * and any non-`Default` profile directory exists under `realRoot`.
 */
async function canUseCdpForProfile(realRoot, profileId, state) {
    if (state.kind !== 'ok') {
        return (state.kind === 'missing' &&
            profileId === 'Default' &&
            !(await hasSiblingProfileDir(realRoot, new Set(['Default']))));
    }
    const active = state.lastActiveProfiles;
    const isBlocked = async (id, requireDir) => {
        if (!(0, chromeProfileGate_1.isValidChromeProfileId)(id) ||
            (state.infoCache?.has(id) &&
                (0, chromeProfileGate_1.isCorpOrManagedInfoCacheEntry)(state.infoCache.get(id)))) {
            return true;
        }
        const dir = await (0, chromeProfileGate_1.resolveProfileDirUnderRealRoot)(realRoot, id);
        return dir ? (0, chromeProfileGate_1.isCorpOrManagedPreferences)(dir) : requireDir;
    };
    if (active !== null && active.length > 0) {
        for (const id of active) {
            if (await isBlocked(id, true)) {
                return false;
            }
        }
        if (!active.includes(profileId)) {
            return false;
        }
    }
    else {
        const checked = new Set([profileId]);
        if (state.infoCache) {
            for (const id of state.infoCache.keys()) {
                checked.add(id);
                if (id !== profileId && (await isBlocked(id, false))) {
                    return false;
                }
            }
        }
        if (await hasSiblingProfileDir(realRoot, checked)) {
            return false;
        }
    }
    if (state.lastUsed !== null) {
        return state.lastUsed === profileId;
    }
    return active?.length === 1 && active[0] === profileId
        ? true
        : state.infoCache !== null
            ? state.infoCache.size === 1 && state.infoCache.has(profileId)
            : profileId === 'Default';
}
/**
 * Returns whether `profileId` is a valid personal/signed-out profile AND
 * eligible for Tier 1 CDP (`last_used` matches; zero active corp profiles).
 */
async function isChromeProfileEligibleForCdp(userDataDir, profileId) {
    const ctx = await (0, chromeProfileGate_1.resolveAllowedProfileContext)(userDataDir, profileId);
    return ctx ? canUseCdpForProfile(ctx.realRoot, profileId, ctx.state) : false;
}
function cdpPartition(raw) {
    const key = (0, chromeProfileGate_1.prop)(raw, 'partitionKey');
    const opaque = (0, chromeProfileGate_1.prop)(raw, 'partitionKeyOpaque');
    if ((key === null || key === undefined) && opaque !== true) {
        return {};
    }
    if (opaque === true) {
        return { partitionKeyOpaque: true };
    }
    const rawSite = (0, chromeProfileGate_1.isPlainObject)(key) ? (0, chromeProfileGate_1.prop)(key, 'topLevelSite') : undefined;
    const s = typeof key === 'string'
        ? key.trim()
        : (0, chromeProfileGate_1.isPlainObject)(key) &&
            (0, chromeProfileGate_1.prop)(key, 'hasOpaqueOrigin') !== true &&
            typeof rawSite === 'string'
            ? rawSite.trim()
            : '';
    if (!s || s === 'null') {
        return { partitionKeyOpaque: true };
    }
    const hasCross = typeof key === 'string'
        ? true
        : Boolean((0, chromeProfileGate_1.prop)(key, 'hasCrossSiteAncestor') ?? true);
    return { partitionTopLevelSite: s, hasCrossSiteAncestor: hasCross };
}
function normalizeCdpCookies(rawList, nowSec, matchesDomain) {
    const out = [];
    for (const raw of rawList) {
        const domain = (0, chromeProfileGate_1.prop)(raw, 'domain');
        const name = (0, chromeProfileGate_1.prop)(raw, 'name');
        const value = (0, chromeProfileGate_1.prop)(raw, 'value');
        if (typeof domain !== 'string' ||
            !domain.trim() ||
            typeof name !== 'string' ||
            typeof value !== 'string' ||
            !matchesDomain(domain)) {
            continue;
        }
        const re = (0, chromeProfileGate_1.prop)(raw, 'expires');
        const session = Boolean((0, chromeProfileGate_1.prop)(raw, 'session')) ||
            typeof re !== 'number' ||
            !Number.isFinite(re) ||
            re <= 0;
        if (!session && re <= nowSec) {
            continue;
        }
        const rp = (0, chromeProfileGate_1.prop)(raw, 'path');
        out.push({
            name,
            value,
            domain,
            path: typeof rp === 'string' && rp ? rp : '/',
            secure: Boolean((0, chromeProfileGate_1.prop)(raw, 'secure')),
            httpOnly: Boolean((0, chromeProfileGate_1.prop)(raw, 'httpOnly')),
            session,
            ...(session ? {} : { expirationDate: Math.floor(re) }),
            sameSite: (0, exports.normalizeSameSite)((0, chromeProfileGate_1.prop)(raw, 'sameSite')),
            ...cdpPartition(raw),
        });
    }
    return out;
}
/** Parses Chrome's `DevToolsActivePort` contents into a loopback WebSocket URL. */
function parseDevToolsWsUrl(text) {
    const [portLine = '', wsPath = ''] = text.split(/\r?\n/);
    const port = /^\d+$/.test(portLine) ? Number(portLine) : 0;
    return Number.isSafeInteger(port) &&
        port >= 1 &&
        port <= 65535 &&
        wsPath.startsWith('/devtools/browser/') &&
        !/\s/.test(wsPath) &&
        !(0, chromeProfileGate_1.hasAsciiControlChar)(wsPath)
        ? `ws://127.0.0.1:${port}${wsPath}`
        : null;
}
/**
 * Attempts to read cookies over Chrome's loopback CDP WebSocket endpoint
 * after verifying the peer reports a `Chrome/` or `Chromium/` product via
 * `Browser.getVersion`. Returns `null` on missing port file, timeout, or error.
 */
async function tryExtractViaCdp(realRoot, deps, nowSec, timeoutMs, matchesDomain) {
    const pf = await (0, chromeProfileGate_1.readContainedTextNoFollow)(realRoot, ['DevToolsActivePort']);
    const wsUrl = pf.kind === 'ok' ? parseDevToolsWsUrl(pf.text) : null;
    if (!wsUrl) {
        return null;
    }
    const createWs = deps?.createWebSocket ?? ((u) => new WebSocket(u));
    return new Promise((resolve) => {
        let settled = false;
        let verified = false;
        let ws;
        const finish = (res, closeWs) => {
            if (settled) {
                return;
            }
            settled = true;
            clearTimeout(timer);
            if (closeWs && ws) {
                try {
                    ws.close();
                }
                catch {
                    /* ignore */
                }
            }
            resolve(res);
        };
        const timer = setTimeout(() => finish(null, true), timeoutMs);
        try {
            ws = createWs(wsUrl);
            ws.binaryType = 'arraybuffer';
        }
        catch {
            finish(null, false);
            return;
        }
        // Never call ws.close() in error/close handlers: undici recurses if CONNECTING.
        ws.addEventListener('error', () => finish(null, false));
        ws.addEventListener('close', () => finish(null, false));
        ws.addEventListener('open', () => {
            if (settled) {
                return;
            }
            try {
                // Verify Chrome/Chromium via WS Browser.getVersion (never HTTP /json/version,
                // which returns 404 on Chrome 144+ WS-only server).
                ws?.send(JSON.stringify({ id: 0, method: 'Browser.getVersion' }));
            }
            catch {
                finish(null, true);
            }
        });
        ws.addEventListener('message', (event) => {
            if (settled) {
                return;
            }
            try {
                const text = decodeWsData(event.data);
                if (text === null) {
                    return;
                }
                const msg = JSON.parse(text);
                const id = (0, chromeProfileGate_1.prop)(msg, 'id');
                if (!verified) {
                    if (id === 0) {
                        const p = (0, chromeProfileGate_1.prop)((0, chromeProfileGate_1.prop)(msg, 'result'), 'product');
                        if ((0, chromeProfileGate_1.prop)(msg, 'error') === undefined &&
                            typeof p === 'string' &&
                            (p.startsWith('Chrome/') || p.startsWith('Chromium/'))) {
                            verified = true;
                            ws?.send(JSON.stringify({ id: 1, method: 'Storage.getCookies' }));
                        }
                        else {
                            finish(null, true);
                        }
                    }
                    else if (id === 1) {
                        finish(null, true);
                    }
                    return;
                }
                if (id === 1) {
                    const raw = (0, chromeProfileGate_1.prop)((0, chromeProfileGate_1.prop)(msg, 'result'), 'cookies');
                    finish((0, chromeProfileGate_1.prop)(msg, 'error') === undefined && Array.isArray(raw)
                        ? normalizeCdpCookies(raw, Math.floor(nowSec()), matchesDomain)
                        : null, true);
                }
            }
            catch {
                finish(null, true);
            }
        });
    });
}
