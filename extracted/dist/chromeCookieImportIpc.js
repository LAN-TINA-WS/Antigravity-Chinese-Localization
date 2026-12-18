"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IMPORT_CHROME_COOKIES_FOR_SITE_CHANNEL = exports.LIST_CHROME_COOKIE_SITES_CHANNEL = exports.LIST_CHROME_PROFILES_CHANNEL = void 0;
exports.registerChromeCookieImportIpcHandlers = registerChromeCookieImportIpcHandlers;
const chromeCookieImporter_1 = require("./chromeCookieImporter");
const chromeCookieWriter_1 = require("./chromeCookieWriter");
const constants_1 = require("./constants");
const wcvIpcHandlers_1 = require("./wcvIpcHandlers");
exports.LIST_CHROME_PROFILES_CHANNEL = 'list-chrome-profiles';
exports.LIST_CHROME_COOKIE_SITES_CHANNEL = 'list-chrome-cookie-sites';
exports.IMPORT_CHROME_COOKIES_FOR_SITE_CHANNEL = 'import-chrome-cookies-for-site';
function assertAuthorizedSender(event, channel) {
    let authorized = false;
    try {
        // Require an explicit window getType and non-null mainFrame match before
        // isAuthorizedHubMainFrameEvent, which treats missing getType as 'window'
        // and skips frame identity when mainFrame becomes null during teardown.
        const s = event?.sender;
        authorized = Boolean(s &&
            typeof s.getType === 'function' &&
            s.getType() === 'window' &&
            Boolean(s.mainFrame) &&
            event.senderFrame === s.mainFrame &&
            (0, wcvIpcHandlers_1.isAuthorizedHubMainFrameEvent)(event));
    }
    catch {
        authorized = false;
    }
    if (!authorized) {
        throw new Error(`Unauthorized ${channel} sender`);
    }
}
function readPlainProperty(value, key) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return undefined;
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
        return undefined;
    }
    return Object.getOwnPropertyDescriptor(value, key)?.value;
}
function sanitizeListCookieSitesResult(result) {
    const status = readPlainProperty(result, 'status');
    if (status === 'remote_debugging_required' ||
        status === 'cdp_profile_ineligible') {
        return { status, sites: [] };
    }
    const rawSites = readPlainProperty(result, 'sites');
    if (status === 'ok' && Array.isArray(rawSites)) {
        const sites = [];
        for (const item of rawSites) {
            const site = readPlainProperty(item, 'site');
            const cookieCount = readPlainProperty(item, 'cookieCount');
            if (typeof site === 'string' &&
                site.length > 0 &&
                !(0, chromeCookieImporter_1.isExcludedGoogleAuthSite)(site) &&
                typeof cookieCount === 'number' &&
                Number.isInteger(cookieCount) &&
                cookieCount > 0) {
                sites.push({ site, cookieCount });
            }
        }
        return { status: 'ok', sites };
    }
    return { status: 'error', sites: [] };
}
function sanitizeImportCookiesResult(result) {
    const status = readPlainProperty(result, 'status');
    const importedCount = readPlainProperty(result, 'importedCount');
    if (status === 'imported' &&
        typeof importedCount === 'number' &&
        Number.isInteger(importedCount) &&
        importedCount > 0) {
        return { status: 'imported', importedCount };
    }
    if (status === 'empty' ||
        status === 'remote_debugging_required' ||
        status === 'cdp_profile_ineligible') {
        return { status, importedCount: 0 };
    }
    return { status: 'error', importedCount: 0 };
}
/**
 * Registers main-frame-authorized Chrome cookie import IPC handlers through
 * `registerChannel` (typically `localOnly` in `ipcHandlers.ts`).
 */
function registerChromeCookieImportIpcHandlers(registerChannel, deps) {
    const isEnabled = () => {
        try {
            return deps?.isEnabled?.() === true;
        }
        catch {
            return false;
        }
    };
    const listProfiles = deps?.listProfiles ?? (() => (0, chromeCookieImporter_1.listChromeProfiles)());
    const listCookieSites = deps?.listCookieSites ??
        ((profileId) => (0, chromeCookieImporter_1.listChromeCookieSites)(profileId));
    const importCookiesForSite = deps?.importCookiesForSite ??
        ((partition, profileId, site) => (0, chromeCookieWriter_1.importChromeCookiesForSite)(partition, profileId, site));
    // Closure-scoped per-profile single-flight guards (never global).
    // Coalesces concurrent list calls (e.g., React StrictMode double-mount) while
    // rejecting any concurrent import or list-during-import on the same profile.
    const inFlightList = new Map();
    const inFlightImport = new Set();
    registerChannel(exports.LIST_CHROME_PROFILES_CHANNEL, async (event) => {
        assertAuthorizedSender(event, exports.LIST_CHROME_PROFILES_CHANNEL);
        if (!isEnabled()) {
            return [];
        }
        try {
            const rawProfiles = await listProfiles();
            if (!Array.isArray(rawProfiles)) {
                throw new Error('Failed to list Chrome profiles');
            }
            const profiles = [];
            for (const entry of rawProfiles) {
                const id = readPlainProperty(entry, 'id');
                const displayName = readPlainProperty(entry, 'displayName');
                if (typeof id === 'string' &&
                    id.length > 0 &&
                    typeof displayName === 'string' &&
                    displayName.length > 0) {
                    profiles.push({ id, displayName });
                }
            }
            return profiles;
        }
        catch {
            throw new Error('Failed to list Chrome profiles');
        }
    });
    registerChannel(exports.LIST_CHROME_COOKIE_SITES_CHANNEL, async (event, profileId) => {
        assertAuthorizedSender(event, exports.LIST_CHROME_COOKIE_SITES_CHANNEL);
        if (!isEnabled()) {
            return { status: 'error', sites: [] };
        }
        if (typeof profileId !== 'string' || !(0, chromeCookieImporter_1.isValidChromeProfileId)(profileId)) {
            return { status: 'error', sites: [] };
        }
        if (inFlightImport.has(profileId)) {
            return { status: 'error', sites: [] };
        }
        const existing = inFlightList.get(profileId);
        if (existing) {
            return existing;
        }
        let finished = false;
        const task = (async () => {
            try {
                return sanitizeListCookieSitesResult(await listCookieSites(profileId));
            }
            catch {
                return { status: 'error', sites: [] };
            }
            finally {
                finished = true;
                inFlightList.delete(profileId);
            }
        })();
        if (!finished) {
            inFlightList.set(profileId, task);
        }
        return task;
    });
    registerChannel(exports.IMPORT_CHROME_COOKIES_FOR_SITE_CHANNEL, async (event, partition, profileId, site) => {
        assertAuthorizedSender(event, exports.IMPORT_CHROME_COOKIES_FOR_SITE_CHANNEL);
        if (!isEnabled()) {
            return { status: 'error', importedCount: 0 };
        }
        if (typeof partition !== 'string' ||
            !constants_1.VALID_PARTITION_RE.test(partition) ||
            typeof profileId !== 'string' ||
            !(0, chromeCookieImporter_1.isValidChromeProfileId)(profileId) ||
            typeof site !== 'string') {
            return { status: 'error', importedCount: 0 };
        }
        const normalizedSite = (0, chromeCookieImporter_1.getCookieSiteForDomain)(site);
        if (!normalizedSite ||
            (0, chromeCookieImporter_1.isExcludedGoogleAuthSite)(site) ||
            (0, chromeCookieImporter_1.isExcludedGoogleAuthSite)(normalizedSite)) {
            return { status: 'error', importedCount: 0 };
        }
        if (inFlightImport.has(profileId) || inFlightList.has(profileId)) {
            return { status: 'error', importedCount: 0 };
        }
        inFlightImport.add(profileId);
        try {
            return sanitizeImportCookiesResult(await importCookiesForSite(partition, profileId, site));
        }
        catch {
            return { status: 'error', importedCount: 0 };
        }
        finally {
            inFlightImport.delete(profileId);
        }
    });
}
