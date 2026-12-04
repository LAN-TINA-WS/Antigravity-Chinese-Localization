"use strict";
/**
 * @fileoverview Persistent app permissions (P0-1A): the per-app policy the
 * user chose ("Always allow" / "Never allow"; absent = ask), stored by Hub
 * main, its only writer (security review B1).
 *
 * - File: `computer_app_policies.json` in userData, 0600, written atomically
 *   (temp + rename). Its contents carry an HMAC-SHA256 over the canonical
 *   entries; the HMAC key is 32 random bytes kept next to it encrypted with
 *   Electron `safeStorage` (the app's own Keychain item, bound to the Hub's
 *   code signature). An agent running as the user can edit the file but
 *   can't forge the MAC: a file that doesn't verify (or a key that can't be
 *   read) loads as "ask" for every app.
 * - Nothing touches safeStorage (the Keychain) until the file exists and is
 *   first read, or the user's first "Always"/"Never" choice is written: a
 *   user who never uses it never meets a Keychain prompt.
 * - The file carries a generation, +1 per write and covered by the MAC.
 *   Nothing checks it against a trusted counter yet, so restoring an older
 *   valid file + key pair rolls the policies back (residual risk; a
 *   monotonic Keychain counter compared on load closes it with no format
 *   change, pending a decision).
 * - No hot reload: the file is read once, then kept in memory with the
 *   Hub's own writes.
 * - "Always" is refused for hard-denied and never-always apps (appTiers.ts),
 *   and honored only with a verified signing identity (P0-1A H2).
 *
 * Nothing reads these policies for consent yet (the Hello field comes with
 * the google3 contract), so behaviour is unchanged until then.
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
exports.AppPolicyStore = exports.MAX_APP_POLICIES = void 0;
exports.canonicalEntries = canonicalEntries;
const crypto_1 = require("crypto");
const nodeFs = __importStar(require("fs"));
const path = __importStar(require("path"));
const appTiers_1 = require("./appTiers");
exports.MAX_APP_POLICIES = 64;
const FORMAT = 1;
/** Pure: the bytes the MAC covers (stable key order). */
function canonicalEntries(entries) {
    return JSON.stringify([...entries]
        .sort((a, b) => (a.bundleId < b.bundleId ? -1 : 1))
        .map((e) => [
        e.bundleId,
        e.name,
        e.policy,
        e.identity?.teamId ?? '',
        e.identity?.platform === true,
        e.addedAt,
        e.lastUsedAt ?? 0,
    ]));
}
/** The largest generation a file may carry (a JSON-safe integer). */
const MAX_GEN = 2 ** 31;
function macOf(key, gen, entries) {
    return (0, crypto_1.createHmac)('sha256', key)
        .update(`v${FORMAT}\ngen=${gen}\n${canonicalEntries(entries)}`)
        .digest('hex');
}
function validEntry(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) {
        return false;
    }
    const o = e;
    const id = o['identity'];
    return (typeof o['bundleId'] === 'string' &&
        appTiers_1.BUNDLE_ID_RE.test(o['bundleId']) &&
        typeof o['name'] === 'string' &&
        o['name'].length <= 256 &&
        (o['policy'] === 'always' || o['policy'] === 'never') &&
        typeof o['addedAt'] === 'number' &&
        (o['lastUsedAt'] === undefined || typeof o['lastUsedAt'] === 'number') &&
        (id === undefined ||
            (id !== null &&
                typeof id === 'object' &&
                !Array.isArray(id) &&
                (id['teamId'] === undefined ||
                    (typeof id['teamId'] === 'string' &&
                        /^[A-Z0-9]{10}$/.test(id['teamId']))) &&
                (id['platform'] === undefined || typeof id['platform'] === 'boolean'))));
}
/** The store (see the fileoverview). */
class AppPolicyStore {
    constructor(deps) {
        this.deps = deps;
        this.loaded = false;
        this.entries = [];
        /**
         * The verified file's generation (0 before the first write): +1 on every
         * write and covered by the MAC, so a later rollback check (a monotonic
         * counter kept in the Keychain, compared on load) needs no format change.
         */
        this.gen = 0;
        /**
         * Monotonic in-memory mutation counter incremented on every store write and
         * every `revokeAllAlways()` call (even on an empty or `'never'`-only store),
         * so concurrent async `"always"` flows detect a revoke and refuse to commit.
         */
        this.writeEpoch = 0;
        this.st = 'none';
        this.listeners = new Set();
        this.fs = deps.fs ?? nodeFs;
    }
    /** Called after every change (e.g. to re-advertise the Hello). */
    onChange(cb) {
        this.listeners.add(cb);
        return () => this.listeners.delete(cb);
    }
    /** The status, loading the file first if it exists. */
    status() {
        this.load();
        return this.st;
    }
    /** The verified file's generation (0: none written or none verified). */
    generation() {
        this.load();
        return this.st === 'ok' ? this.gen : 0;
    }
    /** Monotonic in-memory mutation counter (bumps on writes and revokeAllAlways). */
    mutationEpoch() {
        return this.writeEpoch;
    }
    /** Every stored entry (empty unless the file verified). */
    list() {
        this.load();
        return this.entries.map((e) => ({
            ...e,
            ...(e.identity ? { identity: { ...e.identity } } : {}),
        }));
    }
    /**
     * The policy in force for an app: "always" only for a normal-tier app with
     * a verified identity that matches `identity`; "never" whenever stored
     * (the safe direction); else "ask".
     */
    policyOf(bundleId, identity) {
        this.load();
        const tier = (0, appTiers_1.appTierOf)(bundleId);
        if (tier === 'denied') {
            return 'never';
        }
        const e = this.entries.find((x) => x.bundleId.toLowerCase() === bundleId.toLowerCase());
        if (!e) {
            return 'ask';
        }
        if (e.policy === 'never') {
            return 'never';
        }
        if (tier !== 'normal' || !e.identity || !identity) {
            return 'ask';
        }
        const same = (e.identity.teamId ?? '') === (identity.teamId ?? '') &&
            (e.identity.platform === true) === (identity.platform === true) &&
            (!!e.identity.teamId || e.identity.platform === true);
        return same ? 'always' : 'ask';
    }
    /**
     * Stores the user's choice for an app ("ask" removes it). Refuses
     * "Always" for denied and never-always apps, and any write without
     * Keychain access.
     */
    set(bundleId, choice, meta) {
        if (typeof bundleId !== 'string' ||
            !appTiers_1.BUNDLE_ID_RE.test(bundleId) ||
            !['always', 'never', 'ask'].includes(choice)) {
            return { ok: false, reason: 'invalid' };
        }
        const tier = (0, appTiers_1.appTierOf)(bundleId);
        if (tier === 'denied' && choice !== 'ask') {
            return { ok: false, reason: 'denied' };
        }
        if (choice === 'always' && tier === 'never_always') {
            return { ok: false, reason: 'never_always' };
        }
        this.load();
        // A file that didn't verify is replaced by the user's next choice.
        const base = this.st === 'ok' ? this.entries : [];
        const others = base.filter((e) => e.bundleId.toLowerCase() !== bundleId.toLowerCase());
        const prior = base.find((e) => e.bundleId.toLowerCase() === bundleId.toLowerCase());
        let next = others;
        if (choice !== 'ask') {
            if (others.length >= exports.MAX_APP_POLICIES) {
                return { ok: false, reason: 'full' };
            }
            const e = {
                bundleId,
                name: meta.name.slice(0, 256),
                policy: choice,
                addedAt: prior?.policy === choice
                    ? prior.addedAt
                    : (this.deps.now ?? Date.now)(),
            };
            if (meta.identity) {
                e.identity = { ...meta.identity };
            }
            next = [...others, e];
        }
        else if (!prior) {
            this.writeEpoch++;
            return { ok: true }; // nothing to remove: no write, no Keychain
        }
        this.writeEpoch++;
        return this.write(next);
    }
    /**
     * Records that an "Always" app was used (Settings' "last used"), at most
     * once per `minIntervalMs` per app, so it costs a write rarely. A no-op
     * for an app with no verified entry.
     */
    noteUsed(bundleId, minIntervalMs = 60 * 60000) {
        this.load();
        if (this.st !== 'ok') {
            return { ok: true };
        }
        const t = (this.deps.now ?? Date.now)();
        const i = this.entries.findIndex((e) => e.bundleId.toLowerCase() === bundleId.toLowerCase());
        const e = this.entries[i];
        if (!e ||
            (e.lastUsedAt !== undefined && t - e.lastUsedAt < minIntervalMs)) {
            return { ok: true };
        }
        const next = this.entries.map((x) => ({ ...x }));
        next[i] = { ...e, lastUsedAt: t };
        return this.write(next);
    }
    /** Removes every "Always" (keeps "Never"). */
    revokeAllAlways() {
        this.load();
        this.writeEpoch++;
        if (this.st !== 'ok' || !this.entries.some((e) => e.policy === 'always')) {
            return { ok: true };
        }
        return this.write(this.entries.filter((e) => e.policy !== 'always'));
    }
    load() {
        if (this.loaded) {
            return;
        }
        this.loaded = true;
        if (!this.fs.existsSync(this.deps.file)) {
            this.st = 'none';
            return;
        }
        let parsed;
        try {
            parsed = JSON.parse(String(this.fs.readFileSync(this.deps.file, 'utf8')));
        }
        catch (_e) {
            this.fail('tampered', 'the policy file is not valid JSON');
            return;
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            this.fail('tampered', 'the policy file is malformed');
            return;
        }
        const entries = parsed.entries;
        const gen = parsed.gen;
        if (parsed.v !== FORMAT ||
            typeof gen !== 'number' ||
            !Number.isInteger(gen) ||
            gen < 1 ||
            gen > MAX_GEN ||
            !Array.isArray(entries) ||
            entries.length > exports.MAX_APP_POLICIES ||
            !entries.every(validEntry) ||
            typeof parsed.mac !== 'string' ||
            !/^[0-9a-f]{64}$/.test(parsed.mac)) {
            this.fail('tampered', 'the policy file is malformed');
            return;
        }
        const key = this.readKey();
        if (!key) {
            this.fail('unavailable', 'the policy key could not be read');
            return;
        }
        const want = Buffer.from(macOf(key, gen, entries), 'hex');
        const got = Buffer.from(parsed.mac, 'hex');
        if (!(0, crypto_1.timingSafeEqual)(want, got)) {
            this.fail('tampered', 'the policy file does not verify');
            return;
        }
        this.key = key;
        this.gen = gen;
        this.entries = entries.map((e) => ({ ...e }));
        this.st = 'ok';
    }
    fail(st, why) {
        this.st = st;
        this.entries = [];
        this.deps.log?.(`[AppPolicies] ${why}: every app is "ask"`);
    }
    /** The existing key, or undefined (no file, or no Keychain access). */
    readKey() {
        try {
            if (!this.fs.existsSync(this.deps.keyFile)) {
                return undefined;
            }
            const wrap = this.deps.keyWrap();
            if (!wrap.available()) {
                return undefined;
            }
            const raw = Buffer.from(String(this.fs.readFileSync(this.deps.keyFile, 'utf8')).trim(), 'base64');
            const key = wrap.decrypt(raw);
            return key.length === 32 ? key : undefined;
        }
        catch (_e) {
            return undefined;
        }
    }
    write(entries) {
        let key = this.key ?? this.readKey();
        // A file that didn't verify has no trusted generation: start again at 1.
        const gen = this.st === 'ok' ? Math.min(this.gen + 1, MAX_GEN) : 1;
        try {
            if (!key) {
                const wrap = this.deps.keyWrap();
                if (!wrap.available()) {
                    return { ok: false, reason: 'unavailable' };
                }
                key = (0, crypto_1.randomBytes)(32);
                this.atomicWrite(this.deps.keyFile, wrap.encrypt(key).toString('base64'));
            }
            this.atomicWrite(this.deps.file, JSON.stringify({ v: FORMAT, gen, entries, mac: macOf(key, gen, entries) }));
        }
        catch (err) {
            this.deps.log?.(`[AppPolicies] write failed: ${String(err)}`);
            return { ok: false, reason: 'unavailable' };
        }
        this.key = key;
        this.gen = gen;
        this.entries = entries.map((e) => ({ ...e }));
        this.st = 'ok';
        for (const l of [...this.listeners]) {
            try {
                l();
            }
            catch (_e) {
                // A listener's failure never undoes the write.
            }
        }
        return { ok: true };
    }
    atomicWrite(file, data) {
        this.fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = `${file}.${process.pid}.tmp`;
        try {
            this.fs.writeFileSync(tmp, data, { mode: 0o600 });
            this.fs.renameSync(tmp, file);
        }
        catch (err) {
            try {
                this.fs.unlinkSync(tmp);
            }
            catch (_e) {
                // already gone
            }
            throw err;
        }
    }
}
exports.AppPolicyStore = AppPolicyStore;
