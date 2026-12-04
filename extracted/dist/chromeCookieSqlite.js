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
exports.toBigInt = void 0;
exports.openCookiesSnapshot = openCookiesSnapshot;
exports.sqlitePartition = sqlitePartition;
exports.rowExpirySec = rowExpirySec;
/**
 * Pure, Electron-free SQLite `Cookies` snapshot reader for local Chrome
 * profiles using Node 22 built-in `node:sqlite`.
 *
 * Copies `Network/Cookies` (prioritized ahead of legacy `Cookies`, never by
 * mtime) plus `-wal`/`-shm` sidecars via open POSIX `O_NOFOLLOW` file handles
 * into a `0o700` temp directory with `0o600` files, unlinking partial sidecars
 * on mid-copy `ENOENT`/`ENOTDIR` races.
 */
const fs = __importStar(require("fs"));
const module_1 = require("module");
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const chromeProfileGate_1 = require("./chromeProfileGate");
const WEBKIT_EPOCH_SEC = 11644473600n;
const loadDatabaseSync = () => {
    const ctor = (0, chromeProfileGate_1.prop)((0, module_1.createRequire)(__filename)('node:sqlite'), 'DatabaseSync');
    if (typeof ctor !== 'function') {
        throw new Error('node:sqlite DatabaseSync unavailable');
    }
    return ctor;
};
/** Converts a SQLite bigint/integer value to `bigint`, returning `fallback` otherwise. */
const toBigInt = (v, fallback) => {
    if (typeof v === 'bigint') {
        return v;
    }
    return typeof v === 'number' && Number.isInteger(v) ? BigInt(v) : fallback;
};
exports.toBigInt = toBigInt;
const mapOpenErr = (kind, platform) => kind === 'missing'
    ? 'missing'
    : kind === 'locked' && platform === 'win32'
        ? 'remote_debugging_required'
        : 'error';
const copyHandle = async (handle, dest) => {
    try {
        await fs.promises.writeFile(dest, handle.createReadStream({ autoClose: false }), { mode: 0o600, flag: 'wx' });
    }
    finally {
        await handle.close().catch(() => { });
    }
};
/**
 * Opens a read-only `node:sqlite` snapshot of `<profileDir>/Network/Cookies`
 * (or legacy `<profileDir>/Cookies`) without following symlinks on any segment.
 */
async function openCookiesSnapshot(profileDir, platform) {
    // Prioritize active Network/Cookies (Chrome 96+) over legacy Cookies (never by mtime).
    let sel = ['Network', 'Cookies'];
    let mainOpen = await (0, chromeProfileGate_1.openContainedFileNoFollow)(profileDir, sel);
    if (mainOpen.kind === 'missing') {
        sel = ['Cookies'];
        mainOpen = await (0, chromeProfileGate_1.openContainedFileNoFollow)(profileDir, sel);
    }
    if (mainOpen.kind !== 'open') {
        return { status: mapOpenErr(mainOpen.kind, platform) };
    }
    if (sel.length === 1) {
        console.debug('[ChromeCookieImporter] Reading legacy Cookies fallback');
    }
    const mapIo = (err) => platform === 'win32' && chromeProfileGate_1.LOCK_ERRNOS.has((0, chromeProfileGate_1.errnoCode)(err))
        ? 'remote_debugging_required'
        : 'error';
    let snapDir = null;
    let db = null;
    const cleanup = async () => {
        try {
            db?.close();
        }
        catch {
            /* ignore */
        }
        if (snapDir) {
            await fs.promises
                .rm(snapDir, { recursive: true, force: true })
                .catch(() => { });
        }
    };
    try {
        snapDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'agy-chrome-cookies-'));
        await fs.promises.chmod(snapDir, 0o700);
        const snapDb = path.join(snapDir, 'Cookies');
        await copyHandle(mainOpen.handle, snapDb);
        for (const sfx of ['-wal', '-shm']) {
            const side = await (0, chromeProfileGate_1.openContainedFileNoFollow)(profileDir, [
                ...sel.slice(0, -1),
                `${sel[sel.length - 1]}${sfx}`,
            ]);
            if (side.kind === 'missing') {
                continue;
            }
            if (side.kind !== 'open') {
                await cleanup();
                return { status: mapOpenErr(side.kind, platform) };
            }
            try {
                await copyHandle(side.handle, `${snapDb}${sfx}`);
            }
            catch (err) {
                if ((0, chromeProfileGate_1.errnoCode)(err) !== 'ENOENT' && (0, chromeProfileGate_1.errnoCode)(err) !== 'ENOTDIR') {
                    await cleanup();
                    return { status: mapIo(err) };
                }
                await fs.promises.unlink(`${snapDb}${sfx}`).catch(() => { });
            }
        }
        db = new (loadDatabaseSync())(snapDb, { readOnly: true, readBigInts: true });
        const rawVer = (0, chromeProfileGate_1.prop)(db.prepare("SELECT value FROM meta WHERE key = 'version'").all()[0], 'value');
        const verStr = typeof rawVer === 'string' ||
            typeof rawVer === 'number' ||
            typeof rawVer === 'bigint'
            ? String(rawVer)
            : '';
        const metaVer = /^\d+$/.test(verStr) ? Number(verStr) : 0;
        const cols = new Set(db
            .prepare('PRAGMA table_info(cookies)')
            .all()
            .map((c) => (0, chromeProfileGate_1.prop)(c, 'name'))
            .filter((n) => typeof n === 'string'));
        if (!Number.isSafeInteger(metaVer) || metaVer < 1 || cols.size === 0) {
            await cleanup();
            return { status: 'error' };
        }
        return { status: 'ok', snap: { db, metaVer, cols, cleanup } };
    }
    catch (err) {
        await mainOpen.handle.close().catch(() => { });
        const status = snapDir && !db ? mapIo(err) : 'error';
        await cleanup();
        return { status };
    }
}
/** Extracts CHIPS partition key fields from a SQLite `cookies` row. */
function sqlitePartition(row, hasTop, hasCross) {
    if (!hasTop) {
        return {};
    }
    const raw = (0, chromeProfileGate_1.prop)(row, 'top_frame_site_key');
    if (raw === null || raw === undefined || raw === '') {
        return {};
    }
    const s = typeof raw === 'string' ? raw.trim() : '';
    return !s || s === 'null'
        ? { partitionKeyOpaque: true }
        : {
            partitionTopLevelSite: s,
            hasCrossSiteAncestor: hasCross
                ? (0, exports.toBigInt)((0, chromeProfileGate_1.prop)(row, 'has_cross_site_ancestor'), 1n) !== 0n
                : true,
        };
}
/** Classifies a SQLite `cookies` row expiration timestamp into session/expired/epoch seconds. */
function rowExpirySec(row, nowBig) {
    const exp = (0, exports.toBigInt)((0, chromeProfileGate_1.prop)(row, 'expires_utc'), 0n);
    if ((0, exports.toBigInt)((0, chromeProfileGate_1.prop)(row, 'is_persistent'), 0n) === 0n || exp <= 0n) {
        return 'session';
    }
    const sec = exp / 1000000n - WEBKIT_EPOCH_SEC;
    return sec <= nowBig ? 'expired' : Number(sec);
}
