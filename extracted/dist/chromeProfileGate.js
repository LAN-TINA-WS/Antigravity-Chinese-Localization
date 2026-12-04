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
exports.isCorpOrManagedInfoCacheEntry = exports.matchesSuffix = exports.hasAsciiControlChar = exports.errnoCode = exports.prop = exports.isPlainObject = exports.toDirPrefix = exports.LOCK_ERRNOS = void 0;
exports.resolveChromeUserDataDir = resolveChromeUserDataDir;
exports.isValidChromeProfileId = isValidChromeProfileId;
exports.openContainedFileNoFollow = openContainedFileNoFollow;
exports.readContainedTextNoFollow = readContainedTextNoFollow;
exports.readJsonObjectNoFollow = readJsonObjectNoFollow;
exports.readLocalState = readLocalState;
exports.isCorpOrManagedPreferences = isCorpOrManagedPreferences;
exports.resolveRealUserDataRoot = resolveRealUserDataRoot;
exports.resolveProfileDirUnderRealRoot = resolveProfileDirUnderRealRoot;
exports.resolveAllowedProfileContext = resolveAllowedProfileContext;
/**
 * Pure, Electron-free local Chrome Stable profile containment, symlink-safe
 * POSIX `O_NOFOLLOW` + `fstat` file reads, and personal-profile-only gating.
 *
 * Blocks corporate, Google Workspace, and enterprise-managed profiles using
 * profile-level metadata in `Local State` (`profile.info_cache`) and
 * `<profile>/Preferences` (`account_info[]`, `accountcapabilities`,
 * `google.services`, `profile`), failing closed on corrupt or symlinked files
 * while allowing personal `@gmail.com`, `NO_HOSTED_DOMAIN` consumer accounts,
 * signed-out local profiles, and Family Link `managed_user_id`.
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const chromePaths_1 = require("./chromePaths");
/** Email domains treated as corporate/internal Google accounts. */
const CORP_EMAIL_DOMAINS = [
    'google.com',
    'googleplex.com',
    'googlers.com',
    'corp.goog',
    'cloud.goog',
    'googleprod.com',
];
/**
 * Chromium `Local State` / `Preferences` string keys indicating enterprise
 * profile management (verified against `profile_attributes_entry.cc`).
 */
const ENTERPRISE_STR_KEYS = [
    'enterprise_label',
    'profile_management_id',
    'profile_management_enrollment_token',
    'profile_management_oidc_auth_token',
    'profile_management_oidc_id_token',
    'profile_management_oidc_state',
];
const CAPABILITY_KEYS = [
    'is_subject_to_enterprise_policies',
    'is_subject_to_account_level_enterprise_policies',
    'accountcapabilities/is_subject_to_enterprise_policies',
    'accountcapabilities/is_subject_to_account_level_enterprise_policies',
];
const FORBIDDEN_PROFILE_ID_CHAR_RE = /[/\\:]/;
const MAX_METADATA_FILE_BYTES = 16 * 1024 * 1024;
/** Errno codes indicating Chrome currently holds a lock on a Windows DB file. */
exports.LOCK_ERRNOS = new Set([
    'EBUSY',
    'EPERM',
    'EACCES',
]);
// Guard POSIX-only flags with `?? 0` so `win32` falls back without NaN.
const NOFOLLOW_READ_FLAGS = fs.constants.O_RDONLY |
    (fs.constants.O_NOFOLLOW ?? 0) |
    (fs.constants.O_NONBLOCK ?? 0);
const toDirPrefix = (d) => d.endsWith(path.sep) ? d : `${d}${path.sep}`;
exports.toDirPrefix = toDirPrefix;
const isPlainObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
exports.isPlainObject = isPlainObject;
const prop = (v, key) => (0, exports.isPlainObject)(v) ? Object.getOwnPropertyDescriptor(v, key)?.value : undefined;
exports.prop = prop;
const errnoCode = (err) => {
    const code = typeof err === 'object' && err !== null
        ? Object.getOwnPropertyDescriptor(err, 'code')?.value
        : undefined;
    return typeof code === 'string' ? code : '';
};
exports.errnoCode = errnoCode;
const hasAsciiControlChar = (s) => {
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        if (c <= 0x1f || c === 0x7f) {
            return true;
        }
    }
    return false;
};
exports.hasAsciiControlChar = hasAsciiControlChar;
const matchesSuffix = (host, list) => list.some((s) => host === s || host.endsWith(`.${s}`));
exports.matchesSuffix = matchesSuffix;
/**
 * Chromium `signin::Tribool`: kUnknown = -1, kFalse = 0, kTrue = 1 (also accept
 * boolean true/false). Treating `-1` as false avoids false-positiving on fresh
 * or signed-out personal profiles (`profile_attributes_entry.cc`).
 */
const isTriboolTrueOrInvalid = (v) => v !== undefined && v !== null && v !== false && v !== 0 && v !== -1;
const isHostedDomainManaged = (raw) => {
    if (raw === undefined || raw === null) {
        return false;
    }
    if (typeof raw !== 'string') {
        return true;
    }
    const t = raw.trim();
    return t.length > 0 && t.toUpperCase() !== 'NO_HOSTED_DOMAIN';
};
const isCorpGoogleEmail = (raw) => {
    if (typeof raw !== 'string') {
        return false;
    }
    const s = raw.trim().toLowerCase();
    const at = s.lastIndexOf('@');
    const d = at > 0 ? s.slice(at + 1).replace(/\.+$/, '') : '';
    return d.length > 0 && (0, exports.matchesSuffix)(d, CORP_EMAIL_DOMAINS);
};
const hasEnterpriseMarkers = (obj) => isTriboolTrueOrInvalid((0, exports.prop)(obj, 'is_managed')) ||
    isTriboolTrueOrInvalid((0, exports.prop)(obj, 'user_accepted_account_management')) ||
    ENTERPRISE_STR_KEYS.some((k) => {
        const v = (0, exports.prop)(obj, k);
        return (v !== undefined &&
            v !== null &&
            (typeof v !== 'string' || v.trim() !== ''));
    });
const classifyErr = (err) => {
    const code = (0, exports.errnoCode)(err);
    if (code === 'ENOENT' || code === 'ENOTDIR') {
        return { kind: 'missing' };
    }
    return exports.LOCK_ERRNOS.has(code) ? { kind: 'locked' } : { kind: 'error' };
};
/**
 * Resolves Chrome Stable's local User Data directory
 * (`getChromeUserDataDirs()[0]`). Beta/Canary-only installs return `null`
 * unless `chromeUserDataDir` override is provided.
 */
function resolveChromeUserDataDir(deps) {
    return deps?.chromeUserDataDir !== undefined
        ? deps.chromeUserDataDir || null
        : ((0, chromePaths_1.getChromeUserDataDirs)()[0] ?? null);
}
/** Validates that `profileId` is a single safe directory name under User Data. */
function isValidChromeProfileId(profileId) {
    return (typeof profileId === 'string' &&
        profileId.length > 0 &&
        profileId.trim() === profileId &&
        profileId !== '.' &&
        !profileId.includes('..') &&
        !FORBIDDEN_PROFILE_ID_CHAR_RE.test(profileId) &&
        !(0, exports.hasAsciiControlChar)(profileId));
}
/**
 * Opens a regular file inside `realRoot` without following symlinks on any
 * intermediate directory or the final component, using POSIX
 * `O_NOFOLLOW | O_NONBLOCK` (`?? 0` guarded for `win32`) plus `fstat`.
 */
async function openContainedFileNoFollow(realRoot, relSegments) {
    if (relSegments.length === 0) {
        return { kind: 'error' };
    }
    const prefix = (0, exports.toDirPrefix)(realRoot);
    let cur = realRoot;
    for (let i = 0; i < relSegments.length; i++) {
        const seg = relSegments[i];
        if (!seg || seg === '.' || seg === '..' || /[/\\]/.test(seg)) {
            return { kind: 'error' };
        }
        cur = path.resolve(cur, seg);
        if (!cur.startsWith(prefix)) {
            return { kind: 'error' };
        }
        try {
            const ls = await fs.promises.lstat(cur);
            const isFinal = i === relSegments.length - 1;
            if (ls.isSymbolicLink() || (isFinal ? !ls.isFile() : !ls.isDirectory())) {
                return { kind: 'error' };
            }
        }
        catch (err) {
            return classifyErr(err);
        }
    }
    let handle;
    try {
        handle = await fs.promises.open(cur, NOFOLLOW_READ_FLAGS);
    }
    catch (err) {
        return classifyErr(err);
    }
    try {
        const stat = await handle.stat();
        if (!stat.isFile()) {
            await handle.close().catch(() => { });
            return { kind: 'error' };
        }
        return { kind: 'open', handle, size: stat.size };
    }
    catch (err) {
        await handle.close().catch(() => { });
        return exports.LOCK_ERRNOS.has((0, exports.errnoCode)(err)) ? { kind: 'locked' } : { kind: 'error' };
    }
}
/** Reads a contained UTF-8 text file without following symlinks, capped at `maxBytes`. */
async function readContainedTextNoFollow(realRoot, relSegments, maxBytes = MAX_METADATA_FILE_BYTES) {
    const opened = await openContainedFileNoFollow(realRoot, relSegments);
    if (opened.kind !== 'open') {
        return opened;
    }
    try {
        if (opened.size > maxBytes) {
            return { kind: 'error' };
        }
        const buf = await opened.handle.readFile();
        return buf.byteLength > maxBytes
            ? { kind: 'error' }
            : { kind: 'ok', text: buf.toString('utf8') };
    }
    catch (err) {
        return exports.LOCK_ERRNOS.has((0, exports.errnoCode)(err)) ? { kind: 'locked' } : { kind: 'error' };
    }
    finally {
        await opened.handle.close().catch(() => { });
    }
}
/** Reads and parses a contained JSON object without following symlinks. */
async function readJsonObjectNoFollow(realRoot, fileName) {
    const raw = await readContainedTextNoFollow(realRoot, [fileName]);
    if (raw.kind !== 'ok') {
        return raw.kind === 'missing' ? { kind: 'missing' } : { kind: 'error' };
    }
    try {
        const parsed = JSON.parse(raw.text);
        return (0, exports.isPlainObject)(parsed)
            ? { kind: 'ok', value: parsed }
            : { kind: 'error' };
    }
    catch {
        return { kind: 'error' };
    }
}
/** Reads `Local State` under `realRoot` without following symlinks. */
async function readLocalState(realRoot) {
    const res = await readJsonObjectNoFollow(realRoot, 'Local State');
    if (res.kind !== 'ok') {
        return res;
    }
    const prof = (0, exports.prop)(res.value, 'profile');
    if (prof === undefined) {
        return {
            kind: 'ok',
            infoCache: null,
            lastUsed: null,
            lastActiveProfiles: null,
        };
    }
    if (!(0, exports.isPlainObject)(prof)) {
        return { kind: 'error' };
    }
    const rawCache = (0, exports.prop)(prof, 'info_cache');
    const rawActive = (0, exports.prop)(prof, 'last_active_profiles');
    if ((rawCache !== undefined && !(0, exports.isPlainObject)(rawCache)) ||
        (rawActive !== undefined &&
            (!Array.isArray(rawActive) ||
                !rawActive.every((x) => typeof x === 'string')))) {
        return { kind: 'error' };
    }
    const rawLastUsed = (0, exports.prop)(prof, 'last_used');
    return {
        kind: 'ok',
        infoCache: rawCache ? new Map(Object.entries(rawCache)) : null,
        lastUsed: typeof rawLastUsed === 'string' && rawLastUsed.trim()
            ? rawLastUsed
            : null,
        lastActiveProfiles: rawActive ?? null,
    };
}
/** Returns true if a `Local State` `info_cache` entry signals corp/managed ownership. */
const isCorpOrManagedInfoCacheEntry = (entry) => !(0, exports.isPlainObject)(entry) ||
    isHostedDomainManaged((0, exports.prop)(entry, 'hosted_domain')) ||
    hasEnterpriseMarkers(entry) ||
    isCorpGoogleEmail((0, exports.prop)(entry, 'user_name'));
exports.isCorpOrManagedInfoCacheEntry = isCorpOrManagedInfoCacheEntry;
const isAccountManaged = (acc) => {
    if (!(0, exports.isPlainObject)(acc)) {
        return true;
    }
    if (isHostedDomainManaged((0, exports.prop)(acc, 'hd')) ||
        isHostedDomainManaged((0, exports.prop)(acc, 'hosted_domain')) ||
        isTriboolTrueOrInvalid((0, exports.prop)(acc, 'is_managed_account')) ||
        hasEnterpriseMarkers(acc) ||
        isCorpGoogleEmail((0, exports.prop)(acc, 'email'))) {
        return true;
    }
    const caps = (0, exports.prop)(acc, 'accountcapabilities');
    if (caps !== undefined && caps !== null) {
        if (!(0, exports.isPlainObject)(caps)) {
            return true;
        }
        if (CAPABILITY_KEYS.some((k) => isTriboolTrueOrInvalid((0, exports.prop)(caps, k)))) {
            return true;
        }
    }
    return false;
};
/** Returns true if `<realProfileDir>/Preferences` signals corp/managed ownership or cannot be parsed. */
async function isCorpOrManagedPreferences(realProfileDir) {
    const res = await readJsonObjectNoFollow(realProfileDir, 'Preferences');
    if (res.kind !== 'ok') {
        return res.kind !== 'missing';
    }
    const accounts = (0, exports.prop)(res.value, 'account_info');
    if (accounts !== undefined &&
        accounts !== null &&
        (!Array.isArray(accounts) || accounts.some(isAccountManaged))) {
        return true;
    }
    const google = (0, exports.prop)(res.value, 'google');
    if (google !== undefined && google !== null) {
        const svc = (0, exports.isPlainObject)(google) ? (0, exports.prop)(google, 'services') : null;
        if (!(0, exports.isPlainObject)(google) ||
            (svc !== undefined &&
                svc !== null &&
                (!(0, exports.isPlainObject)(svc) ||
                    isHostedDomainManaged((0, exports.prop)(svc, 'hosted_domain')) ||
                    isCorpGoogleEmail((0, exports.prop)(svc, 'username')) ||
                    isCorpGoogleEmail((0, exports.prop)(svc, 'last_username')) ||
                    isCorpGoogleEmail((0, exports.prop)(svc, 'last_signed_in_username'))))) {
            return true;
        }
    }
    const prof = (0, exports.prop)(res.value, 'profile');
    return (prof !== undefined &&
        prof !== null &&
        (!(0, exports.isPlainObject)(prof) || hasEnterpriseMarkers(prof)));
}
/** Resolves a User Data directory to its real path, returning `null` if missing or not a directory. */
async function resolveRealUserDataRoot(dir) {
    if (typeof dir !== 'string' || !dir) {
        return null;
    }
    try {
        const realRoot = await fs.promises.realpath(path.resolve(dir));
        return (await fs.promises.stat(realRoot)).isDirectory() ? realRoot : null;
    }
    catch {
        return null;
    }
}
/** Resolves a single profile directory under `realRoot`, rejecting symlinks and escapes. */
async function resolveProfileDirUnderRealRoot(realRoot, profileId) {
    if (!isValidChromeProfileId(profileId)) {
        return null;
    }
    const candidate = path.resolve(realRoot, profileId);
    if (!candidate.startsWith((0, exports.toDirPrefix)(realRoot))) {
        return null;
    }
    try {
        const ls = await fs.promises.lstat(candidate);
        if (ls.isSymbolicLink() || !ls.isDirectory()) {
            return null;
        }
        const realTarget = await fs.promises.realpath(candidate);
        return realTarget.startsWith((0, exports.toDirPrefix)(realRoot)) ? realTarget : null;
    }
    catch {
        return null;
    }
}
/** Resolves and verifies that `profileId` is an existing personal/signed-out profile. */
async function resolveAllowedProfileContext(userDataDir, profileId) {
    const realRoot = isValidChromeProfileId(profileId)
        ? await resolveRealUserDataRoot(userDataDir)
        : null;
    const profileDir = realRoot
        ? await resolveProfileDirUnderRealRoot(realRoot, profileId)
        : null;
    if (!realRoot || !profileDir) {
        return null;
    }
    const state = await readLocalState(realRoot);
    const blocked = state.kind === 'error' ||
        (state.kind === 'ok' &&
            state.infoCache?.has(profileId) &&
            (0, exports.isCorpOrManagedInfoCacheEntry)(state.infoCache.get(profileId))) ||
        (await isCorpOrManagedPreferences(profileDir));
    return blocked ? null : { realRoot, profileDir, state };
}
