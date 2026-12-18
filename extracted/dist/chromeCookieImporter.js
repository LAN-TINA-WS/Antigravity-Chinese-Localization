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
exports.resolveChromeUserDataDir = exports.isValidChromeProfileId = exports.isChromeProfileEligibleForCdp = void 0;
exports.getCookieSiteForDomain = getCookieSiteForDomain;
exports.isExcludedGoogleAuthSite = isExcludedGoogleAuthSite;
exports.resolveExistingChromeProfileDir = resolveExistingChromeProfileDir;
exports.listChromeProfiles = listChromeProfiles;
exports.extractChromeCookies = extractChromeCookies;
exports.listChromeCookieSites = listChromeCookieSites;
/**
 * Pure, Electron-free local Chrome Stable profile discovery, domain grouping,
 * Google/corporate domain exclusion, and cookie site listing helpers.
 */
const net = __importStar(require("net"));
const chromeCookieCdp_1 = require("./chromeCookieCdp");
Object.defineProperty(exports, "isChromeProfileEligibleForCdp", { enumerable: true, get: function () { return chromeCookieCdp_1.isChromeProfileEligibleForCdp; } });
const chromeCookieDecrypt_1 = require("./chromeCookieDecrypt");
const chromeCookieSqlite_1 = require("./chromeCookieSqlite");
const chromeProfileGate_1 = require("./chromeProfileGate");
Object.defineProperty(exports, "isValidChromeProfileId", { enumerable: true, get: function () { return chromeProfileGate_1.isValidChromeProfileId; } });
Object.defineProperty(exports, "resolveChromeUserDataDir", { enumerable: true, get: function () { return chromeProfileGate_1.resolveChromeUserDataDir; } });
const siteSuffixes_1 = require("./siteSuffixes");
const EXCLUDED_SUFFIX_SITES = [
    'youtu.be',
    'gmail.com',
    'googlemail.com',
    'googleplex.com',
    'googlers.com',
    'goog',
    'google',
    'googleprod.com',
    'googlesource.com',
];
const FORBIDDEN_HOST_CHAR_RE = /[\s/\\@#?%]/;
const isTwoLetterAscii = (s) => /^[a-z]{2}$/.test(s);
/**
 * Classifies a cookie domain or hostname into a normalized site key for
 * grouping. Preserves distinct loopback and IP hosts (`localhost`,
 * `127.0.0.1`, `[::1]`) and brackets unbracketed IPv6 addresses.
 */
function getCookieSiteForDomain(domainOrHost) {
    if (typeof domainOrHost !== 'string') {
        return '';
    }
    const trimmed = domainOrHost.trim().toLowerCase();
    const host = (trimmed.startsWith('.') ? trimmed.slice(1) : trimmed).replace(/\.+$/, '');
    if (!host || (0, chromeProfileGate_1.hasAsciiControlChar)(host) || FORBIDDEN_HOST_CHAR_RE.test(host)) {
        return '';
    }
    const canonV6 = (addr) => {
        try {
            return new URL(`http://[${addr}]`).hostname.toLowerCase();
        }
        catch {
            return '';
        }
    };
    if (host.startsWith('[') && host.endsWith(']')) {
        const inner = host.slice(1, -1);
        return net.isIPv6(inner) ? canonV6(inner) : '';
    }
    if (net.isIPv6(host)) {
        return canonV6(host);
    }
    if (host.includes(':') || host.startsWith('.') || host.includes('..')) {
        return '';
    }
    let parsed;
    try {
        parsed = new URL(`http://${host}`);
    }
    catch {
        return '';
    }
    if (parsed.port || parsed.pathname !== '/' || parsed.search || parsed.hash) {
        return '';
    }
    const canonical = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    if (!canonical) {
        return '';
    }
    return net.isIPv4(canonical) ||
        canonical === 'localhost' ||
        canonical.endsWith('.localhost')
        ? canonical
        : (0, siteSuffixes_1.extractRegistrableDomain)(canonical);
}
/**
 * Returns whether `siteOrHost` belongs to an excluded Google auth/DBSC or
 * corp/internal domain (`google.*` 187/187 ccTLDs incl. `google.cat`,
 * `youtube.*`, `youtu.be`, `gmail.com`, `googlemail.com`, `googleplex.com`,
 * `googlers.com`, `*.goog`, `*.google`, `googleprod.com`,
 * `googlesource.com`). Fails closed (`true`) on non-string, empty, or
 * empty-interior-label input (`foo..bar.google.de`).
 */
function isExcludedGoogleAuthSite(siteOrHost) {
    if (typeof siteOrHost !== 'string') {
        return true;
    }
    const normalized = siteOrHost
        .trim()
        .toLowerCase()
        .replace(/^\.+|\.+$/g, '');
    const labels = normalized ? normalized.split('.') : [];
    if (labels.length === 0 || labels.some((l) => !l)) {
        return true;
    }
    if ((0, chromeProfileGate_1.matchesSuffix)(normalized, EXCLUDED_SUFFIX_SITES)) {
        return true;
    }
    const n = labels.length;
    const last = labels[n - 1];
    const prev = n >= 2 ? labels[n - 2] : '';
    const prev2 = n >= 3 ? labels[n - 3] : '';
    return (((prev === 'google' || prev === 'youtube') &&
        (last === 'com' || last === 'cat' || isTwoLetterAscii(last))) ||
        ((prev2 === 'google' || prev2 === 'youtube') &&
            (prev === 'co' || prev === 'com') &&
            isTwoLetterAscii(last)));
}
/**
 * Resolves `profileId` under `userDataDir` with lexical/realpath containment,
 * symlink rejection, and the personal-profile-only gate (`Local State` +
 * `<profileId>/Preferences`, failing closed on corrupt/symlinked metadata).
 */
async function resolveExistingChromeProfileDir(userDataDir, profileId) {
    return ((await (0, chromeProfileGate_1.resolveAllowedProfileContext)(userDataDir, profileId))?.profileDir ??
        null);
}
/**
 * Discovers personal and signed-out local Chrome Stable profiles under the
 * resolved User Data directory (`getChromeUserDataDirs()[0]`; Beta/Canary-only
 * installs return `[]` unless `chromeUserDataDir` is supplied). Excludes corp,
 * Workspace, and managed profiles via profile-level signals in `Local State`
 * and `<profile>/Preferences` (never machine-wide enrollment).
 */
async function listChromeProfiles(deps) {
    try {
        const realRoot = await (0, chromeProfileGate_1.resolveRealUserDataRoot)((0, chromeProfileGate_1.resolveChromeUserDataDir)(deps));
        const state = realRoot ? await (0, chromeProfileGate_1.readLocalState)(realRoot) : null;
        if (!realRoot || !state || state.kind === 'error') {
            return [];
        }
        if (state.kind === 'ok' && state.infoCache !== null) {
            const profiles = [];
            for (const [id, entry] of state.infoCache.entries()) {
                if ((0, chromeProfileGate_1.isCorpOrManagedInfoCacheEntry)(entry)) {
                    continue;
                }
                const dir = await (0, chromeProfileGate_1.resolveProfileDirUnderRealRoot)(realRoot, id);
                if (!dir || (await (0, chromeProfileGate_1.isCorpOrManagedPreferences)(dir))) {
                    continue;
                }
                const raw = (0, chromeProfileGate_1.prop)(entry, 'name');
                profiles.push({
                    id,
                    displayName: (typeof raw === 'string' ? raw.trim() : '') || id,
                });
            }
            return profiles.sort((a, b) => a.id === b.id
                ? 0
                : a.id === 'Default'
                    ? -1
                    : b.id === 'Default'
                        ? 1
                        : a.id.localeCompare(b.id, undefined, { numeric: true }));
        }
        const def = await (0, chromeProfileGate_1.resolveProfileDirUnderRealRoot)(realRoot, 'Default');
        return def && !(await (0, chromeProfileGate_1.isCorpOrManagedPreferences)(def))
            ? [{ id: 'Default', displayName: 'Default' }]
            : [];
    }
    catch {
        return [];
    }
}
function importableSiteFor(domain) {
    if (isExcludedGoogleAuthSite(domain)) {
        return '';
    }
    const site = getCookieSiteForDomain(domain);
    return site && !isExcludedGoogleAuthSite(site) ? site : '';
}
function addSiteCount(counts, domain) {
    const site = importableSiteFor(domain);
    if (site) {
        counts.set(site, (counts.get(site) ?? 0) + 1);
    }
}
const toSortedSites = (counts) => Array.from(counts.entries())
    .map(([site, cookieCount]) => ({ site, cookieCount }))
    .sort((a, b) => a.site.localeCompare(b.site));
/**
 * Extracts cookies from a personal/signed-out local Chrome profile via Tier 1
 * CDP (gated by `Local State` `last_used` / `last_active_profiles`) with Tier 2
 * SQLite fallback. Filters by `deps.site` and `!isExcludedGoogleAuthSite`
 * before decryption; encrypted `darwin` (`v10`) and `win32` (`v10`/`v20`) rows
 * require live CDP (`'remote_debugging_required'`). Never throws.
 */
async function extractChromeCookies(profileId, deps) {
    try {
        let target = null;
        if (deps?.site !== undefined) {
            target = getCookieSiteForDomain(deps.site);
            if (!target ||
                isExcludedGoogleAuthSite(deps.site) ||
                isExcludedGoogleAuthSite(target)) {
                return { status: 'error' };
            }
        }
        const ctx = await (0, chromeProfileGate_1.resolveAllowedProfileContext)((0, chromeProfileGate_1.resolveChromeUserDataDir)(deps), profileId);
        if (!ctx) {
            return { status: 'error' };
        }
        const platform = deps?.platform ?? process.platform;
        const nowSec = deps?.nowSec ?? (() => Math.floor(Date.now() / 1000));
        const matchesDomain = (domain) => {
            const site = importableSiteFor(domain);
            return Boolean(site) && (!target || site === target);
        };
        const cdpEligible = await (0, chromeCookieCdp_1.canUseCdpForProfile)(ctx.realRoot, profileId, ctx.state);
        if (cdpEligible) {
            const cdp = await (0, chromeCookieCdp_1.tryExtractViaCdp)(ctx.realRoot, deps, nowSec, deps?.cdpTimeoutMs ?? chromeCookieCdp_1.DEFAULT_TIMEOUT_MS, matchesDomain);
            if (cdp !== null) {
                return { status: 'ok', cookies: cdp };
            }
        }
        const sqlite = await (0, chromeCookieDecrypt_1.extractViaSqlite)(ctx.profileDir, platform, deps, nowSec, deps?.keyringTimeoutMs ?? chromeCookieCdp_1.DEFAULT_TIMEOUT_MS, matchesDomain);
        if (!cdpEligible && sqlite.status === 'remote_debugging_required') {
            return { status: 'cdp_profile_ineligible' };
        }
        return sqlite;
    }
    catch {
        return { status: 'error' };
    }
}
/**
 * Lists distinct importable cookie sites and counts for `profileId`, sorted
 * alphabetically. Reads ONLY plaintext `host_key`/expiry/CHIPS metadata from
 * SQLite (zero `encrypted_value`, zero keyring/Keychain access, works on
 * unlocked Windows `v20` DBs). Excludes corp/managed profiles and excluded
 * Google/corp domains; falls back to CDP on `win32` only when SQLite is locked.
 */
async function listChromeCookieSites(profileId, deps) {
    try {
        const ctx = await (0, chromeProfileGate_1.resolveAllowedProfileContext)((0, chromeProfileGate_1.resolveChromeUserDataDir)(deps), profileId);
        if (!ctx) {
            return { status: 'error', sites: [] };
        }
        const platform = deps?.platform ?? process.platform;
        const nowSec = deps?.nowSec ?? (() => Math.floor(Date.now() / 1000));
        const nowBig = BigInt(Math.floor(nowSec()));
        const counts = new Map();
        const opened = await (0, chromeCookieSqlite_1.openCookiesSnapshot)(ctx.profileDir, platform);
        if (opened.status === 'missing') {
            return { status: 'ok', sites: [] };
        }
        if (opened.status === 'ok') {
            const { db, cols, cleanup } = opened.snap;
            try {
                const hasTop = cols.has('top_frame_site_key');
                const rows = db
                    .prepare(`SELECT host_key, expires_utc, is_persistent${hasTop ? ', top_frame_site_key' : ''} FROM cookies`)
                    .all();
                for (const row of rows) {
                    const hk = (0, chromeProfileGate_1.prop)(row, 'host_key');
                    if (typeof hk === 'string' &&
                        hk.trim() &&
                        (0, chromeCookieSqlite_1.rowExpirySec)(row, nowBig) !== 'expired' &&
                        !(0, chromeCookieSqlite_1.sqlitePartition)(row, hasTop, false).partitionKeyOpaque) {
                        addSiteCount(counts, hk);
                    }
                }
            }
            finally {
                await cleanup();
            }
            return { status: 'ok', sites: toSortedSites(counts) };
        }
        if (opened.status === 'remote_debugging_required' && platform === 'win32') {
            if (!(await (0, chromeCookieCdp_1.canUseCdpForProfile)(ctx.realRoot, profileId, ctx.state))) {
                return { status: 'cdp_profile_ineligible', sites: [] };
            }
            const cdp = await (0, chromeCookieCdp_1.tryExtractViaCdp)(ctx.realRoot, deps, nowSec, deps?.cdpTimeoutMs ?? chromeCookieCdp_1.DEFAULT_TIMEOUT_MS, (domain) => Boolean(importableSiteFor(domain)));
            if (cdp !== null) {
                for (const c of cdp) {
                    if (!c.partitionKeyOpaque) {
                        addSiteCount(counts, c.domain);
                    }
                }
                return { status: 'ok', sites: toSortedSites(counts) };
            }
        }
        return { status: opened.status, sites: [] };
    }
    catch {
        return { status: 'error', sites: [] };
    }
}
