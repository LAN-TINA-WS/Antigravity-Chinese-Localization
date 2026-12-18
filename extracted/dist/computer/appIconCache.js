"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppIconCache = exports.MAX_QUEUED_APP_ICON_LOOKUPS = exports.MAX_CONCURRENT_APP_ICON_LOOKUPS = exports.APP_ICON_SOFT_TIMEOUT_COOLDOWN_MS = exports.APP_ICON_MISS_TTL_MS = void 0;
/**
 * @fileoverview Read-only, bounded in-memory cache of verified desktop app
 * display icons (`{bundleId, name, iconDataUrl}`) backed by `code_identity`
 * (macOS) or `app_icon` (Windows). Node-only (zero Electron imports).
 *
 * Security & concurrency invariants:
 * - Never caches, queues, or deduplicates `code_identity` security verdicts.
 *   {@link AppIconCache.readIdentity} always invokes the underlying reader
 *   immediately (forwarding only `{icon: true}` or `{}`) and observes its reply
 *   solely to warm or invalidate the display icon cache.
 * - Fail-closed: only non-denied (`appTierOf !== 'denied'`), verified, anchored
 *   identities (`platform`, a valid 10-char Apple `teamId`, or — for Windows
 *   display icons only, never P0-1A app policies — a lowercase 64-hex
 *   Authenticode leaf `signerSha256`) are cached or returned
 *   by {@link AppIconCache.get}. `AppIcon` carries no `identityVerified` flag;
 *   unverified/unanchored replies invalidate any older hit and return `null`
 *   (with a bounded miss TTL cleared on a later verified observation). Consent
 *   prompts still receive the raw `CodeIdentity` via `readIdentity`.
 * - Bounded, non-killing lookups: `get()` passes `{icon: true, softTimeout: true}`
 *   so slow icon reads never `SIGKILL` the shared helper, caps active RPCs at
 *   {@link MAX_CONCURRENT_APP_ICON_LOOKUPS}, and queues up to
 *   {@link MAX_QUEUED_APP_ICON_LOOKUPS} FIFO waiters (shedding overflow as `null`
 *   without poisoning the miss cache).
 * - Monotonic per-key sequence fencing: `Serve.swift` runs `code_identity` on a
 *   concurrent `readQ`, so replies can finish out of order. Each probe gets a
 *   strictly increasing `seq` at dispatch; per-key fences live only while an
 *   older probe is active and are capped with a conservative `evictedFenceSeq`
 *   watermark. Stale probes never write hits, poison misses, or remove newer
 *   `inFlight` entries, while invalidations still drop hits and `inFlight`
 *   entries strictly older than `seq` even after `evictedFenceSeq` advances.
 * - Process fields (`running`, `pid`, `launchMs`) are excluded from the
 *   fingerprint so launching or restarting the same verified app stays warm.
 * - Transient errors (including `SOFT_TIMEOUT`), queue overflow, denied apps,
 *   and disabled states are never cached; genuine misses live briefly
 *   ({@link APP_ICON_MISS_TTL_MS}) in a separate bounded LRU.
 */
const appIconFormat_1 = require("./appIconFormat");
const appIdCodec_1 = require("./appIdCodec");
/** How long a genuine lookup miss stays cached before retrying. */
exports.APP_ICON_MISS_TTL_MS = 60000;
/**
 * Cooldown after a `SOFT_TIMEOUT` during which queued and new miss lookups
 * shed immediately instead of piling tasks onto a stalled helper.
 */
exports.APP_ICON_SOFT_TIMEOUT_COOLDOWN_MS = 15000;
/** Maximum concurrent `code_identity` RPCs dispatched by {@link AppIconCache.get}. */
exports.MAX_CONCURRENT_APP_ICON_LOOKUPS = 4;
/**
 * Maximum queued `get()` lookups awaiting a concurrency slot (sized to fit a
 * full 64-entry `getAppPolicies({icons: true})` burst without dropping rows).
 */
exports.MAX_QUEUED_APP_ICON_LOOKUPS = 64;
const MAX_CACHED_APP_ICONS = 64;
const MIN_KEY_FENCES = 16;
const TEAM_ID_RE = /^[A-Z0-9]{10}$/;
/** Signing + display-name fingerprint used only for cache invalidation. */
function codeIdentityFingerprint(id) {
    const verified = id.verified === true;
    const platform = verified && id.platform === true;
    return JSON.stringify([
        (0, appIdCodec_1.appIdKey)(id.bundleId),
        verified,
        platform,
        verified && !platform ? (id.teamId ?? '') : '',
        verified ? (id.signerSha256 ?? '') : '',
        verified ? (id.signerAnchor ?? '') : '',
        id.signingId ?? '',
        verified ? '' : (id.reason ?? ''),
        (0, appIconFormat_1.sanitizeAppIconName)(id.appName, id.bundleId),
    ]);
}
function isCacheableIdentity(id) {
    return (id.verified === true &&
        (id.platform === true ||
            (typeof id.teamId === 'string' && TEAM_ID_RE.test(id.teamId)) ||
            (typeof id.signerSha256 === 'string' &&
                appIconFormat_1.SIGNER_SHA256_RE.test(id.signerSha256))));
}
function nonNegInt(raw, fallback) {
    return raw !== undefined && Number.isFinite(raw)
        ? Math.max(0, Math.floor(raw))
        : fallback;
}
function appIconFromIdentity(id) {
    const iconDataUrl = (0, appIconFormat_1.appIconDataUrlOf)(id.iconPng);
    if (!iconDataUrl) {
        return null;
    }
    return {
        bundleId: id.bundleId,
        name: (0, appIconFormat_1.sanitizeAppIconName)(id.appName, id.bundleId),
        iconDataUrl,
    };
}
function setBoundedLru(map, key, value, maxEntries, onEvict) {
    if (maxEntries <= 0) {
        return;
    }
    if (map.has(key)) {
        map.delete(key);
    }
    map.set(key, value);
    while (map.size > maxEntries) {
        const oldest = map.entries().next().value;
        if (!oldest) {
            break;
        }
        map.delete(oldest[0]);
        onEvict?.(oldest[1]);
    }
}
/**
 * Bounded LRU verified display-icon cache with in-flight dedup, bounded FIFO
 * lookup concurrency, monotonic per-key sequence fencing, and short miss TTL.
 */
class AppIconCache {
    constructor(deps) {
        this.hits = new Map();
        this.misses = new Map();
        this.inFlight = new Map();
        this.queue = [];
        /**
         * Dispatch sequence numbers of outstanding probes in the current `epoch`.
         * Because `nextSeq` strictly increases, Set iteration order is ascending, so
         * the first element is the minimum active seq in O(1).
         */
        this.activeProbeSeqs = new Set();
        /** Per-key fences retained only while an older probe is still outstanding. */
        this.keyFence = new Map();
        /** Conservative watermark if `keyFence` evicts while a probe is stalled. */
        this.evictedFenceSeq = 0;
        this.softTimeoutCooldownUntil = 0;
        this.activeLookups = 0;
        this.pumping = false;
        this.epoch = 0;
        this.nextSeq = 0;
        this.deps = deps;
        this.isEnabled = deps.isEnabled ?? (() => true);
        this.now = deps.now ?? Date.now;
        this.maxEntries = nonNegInt(deps.maxEntries, MAX_CACHED_APP_ICONS);
        this.missTtlMs =
            deps.missTtlMs !== undefined && Number.isFinite(deps.missTtlMs)
                ? Math.max(0, deps.missTtlMs)
                : exports.APP_ICON_MISS_TTL_MS;
        this.softTimeoutCooldownMs =
            deps.softTimeoutCooldownMs !== undefined &&
                Number.isFinite(deps.softTimeoutCooldownMs)
                ? Math.max(0, deps.softTimeoutCooldownMs)
                : exports.APP_ICON_SOFT_TIMEOUT_COOLDOWN_MS;
        this.maxConcurrent = nonNegInt(deps.maxConcurrent, exports.MAX_CONCURRENT_APP_ICON_LOOKUPS);
        this.maxQueued = nonNegInt(deps.maxQueued, exports.MAX_QUEUED_APP_ICON_LOOKUPS);
        this.maxKeyFences = Math.max(this.maxEntries * 4, MIN_KEY_FENCES);
        this.onlyIfRunning = deps.onlyIfRunning === true;
    }
    /**
     * Always invokes the underlying `code_identity` reader immediately (never
     * cached, queued, or deduplicated), forwarding only `{icon: true}` or `{}`,
     * then observes the reply under a dispatch-time sequence fence.
     */
    async readIdentity(appKey, o = {}) {
        const iconRequested = o.icon === true;
        const opts = iconRequested ? { icon: true } : {};
        if (!this.isEnabled()) {
            return this.deps.identity(appKey, opts);
        }
        const probe = this.beginProbe();
        try {
            const id = await this.deps.identity(appKey, opts);
            if (this.epoch === probe.epoch && this.isEnabled()) {
                this.observeWithSeq(appKey, id, iconRequested, probe.seq);
            }
            return id;
        }
        finally {
            this.endProbe(probe);
        }
    }
    /**
     * Returns the verified display icon for `bundleId`, or null when invalid,
     * denied, unverified, disabled, unavailable, saturated, or unknown. Never
     * launches an app or prompts.
     */
    async get(bundleId) {
        if (!this.isEnabled() || !(0, appIconFormat_1.isValidAppIconBundleId)(bundleId)) {
            return null;
        }
        const key = (0, appIdCodec_1.appIdKey)(bundleId);
        const hit = this.hits.get(key);
        if (hit) {
            setBoundedLru(this.hits, key, hit, this.maxEntries);
            return { ...hit.icon };
        }
        if (this.now() < this.softTimeoutCooldownUntil) {
            // Shed misses without poisoning the negative-miss cache while the helper
            // is in post-soft-timeout cooldown.
            return null;
        }
        const missUntil = this.misses.get(key);
        if (missUntil !== undefined) {
            if (this.now() < missUntil) {
                return null;
            }
            this.misses.delete(key);
        }
        const existing = this.inFlight.get(key);
        if (existing && !existing.invalidated) {
            // Queued entries receive a fresh dispatch seq in pump(), so only active
            // entries below evictedFenceSeq (or a write fence) are doomed.
            if (existing.state === 'queued' ||
                !this.isStaleForWrite(key, existing.seq)) {
                const icon = await existing.promise;
                return icon ? { ...icon } : null;
            }
            existing.invalidated = true;
            this.inFlight.delete(key);
        }
        if (this.maxConcurrent <= 0 ||
            (this.activeLookups >= this.maxConcurrent &&
                this.queue.length >= this.maxQueued)) {
            // Shed overflow without poisoning the negative-miss cache.
            return null;
        }
        let resolveEntry;
        const promise = new Promise((resolve) => {
            resolveEntry = resolve;
        });
        const entry = {
            key,
            bundleId,
            epoch: this.epoch,
            seq: ++this.nextSeq,
            state: 'queued',
            invalidated: false,
            promise,
            resolve: resolveEntry,
        };
        this.inFlight.set(key, entry);
        this.queue.push(entry);
        this.pump();
        const icon = await promise;
        return icon ? { ...icon } : null;
    }
    /**
     * Drops all cached icons, misses, and fences, cancels and resolves queued
     * lookups to null, and fences any still-running probes.
     */
    clear() {
        this.epoch++;
        for (const entry of this.inFlight.values()) {
            entry.invalidated = true;
        }
        this.inFlight.clear();
        const queued = this.queue.splice(0);
        this.hits.clear();
        this.misses.clear();
        this.activeProbeSeqs.clear();
        this.keyFence.clear();
        this.evictedFenceSeq = 0;
        this.softTimeoutCooldownUntil = 0;
        for (const entry of queued) {
            entry.invalidated = true;
            entry.resolve(null);
        }
    }
    shedQueued() {
        const queued = this.queue.splice(0);
        for (const entry of queued) {
            if (this.inFlight.get(entry.key) === entry) {
                this.inFlight.delete(entry.key);
            }
            entry.invalidated = true;
            entry.resolve(this.currentIconIfLive(entry.key, entry.epoch));
        }
    }
    pump() {
        if (this.pumping) {
            return;
        }
        this.pumping = true;
        try {
            while (this.activeLookups < this.maxConcurrent && this.queue.length > 0) {
                const entry = this.queue.shift();
                if (!entry) {
                    break;
                }
                if (entry.invalidated ||
                    entry.epoch !== this.epoch ||
                    !this.isEnabled() ||
                    this.now() < this.softTimeoutCooldownUntil) {
                    if (this.inFlight.get(entry.key) === entry) {
                        this.inFlight.delete(entry.key);
                    }
                    entry.invalidated = true;
                    entry.resolve(this.currentIconIfLive(entry.key, entry.epoch));
                    continue;
                }
                entry.state = 'active';
                const probe = this.beginProbe();
                entry.seq = probe.seq;
                this.activeLookups++;
                void this.runEntry(entry, probe);
            }
        }
        finally {
            this.pumping = false;
        }
    }
    async runEntry(entry, probe) {
        let result = null;
        try {
            let id;
            try {
                id = await this.deps.identity(entry.bundleId, this.onlyIfRunning
                    ? { icon: true, softTimeout: true, onlyIfRunning: true }
                    : { icon: true, softTimeout: true });
            }
            catch (err) {
                if (this.epoch === probe.epoch &&
                    this.isEnabled() &&
                    typeof err === 'object' &&
                    err !== null &&
                    err.reason === 'SOFT_TIMEOUT' &&
                    this.softTimeoutCooldownMs > 0) {
                    this.softTimeoutCooldownUntil = Math.max(this.softTimeoutCooldownUntil, this.now() + this.softTimeoutCooldownMs);
                    this.shedQueued();
                }
                // Leave transient errors (including SOFT_TIMEOUT) uncached for retry.
                if (entry.invalidated) {
                    result = this.currentIconIfLive(entry.key, probe.epoch);
                }
                return;
            }
            if (this.epoch !== probe.epoch || !this.isEnabled()) {
                return;
            }
            if (entry.invalidated || this.inFlight.get(entry.key) !== entry) {
                result = this.currentIconIfLive(entry.key, probe.epoch);
                return;
            }
            const outcome = this.applyIconReply(entry.key, id, probe.seq);
            if (outcome.status === 'stored') {
                result = { ...outcome.icon };
            }
            else if (outcome.status === 'stale') {
                result = this.currentIconIfLive(entry.key, probe.epoch);
            }
            else {
                this.recordMiss(entry.key);
            }
        }
        finally {
            if (this.inFlight.get(entry.key) === entry) {
                this.inFlight.delete(entry.key);
            }
            this.endProbe(probe);
            this.activeLookups = Math.max(0, this.activeLookups - 1);
            entry.resolve(result);
            this.pump();
        }
    }
    /**
     * Shared `{icon: true}` commit/invalidation path for `runEntry` and
     * `observeWithSeq`. Fails closed on missing, mismatched, denied, unverified,
     * or iconless replies, and invalidates entries strictly older than `seq` even
     * when `seq` is stale (closing watermark-eviction and ABA races).
     */
    applyIconReply(key, id, seq) {
        const icon = id &&
            (0, appIconFormat_1.isValidAppIconBundleId)(id.bundleId) &&
            (0, appIdCodec_1.appIdKey)(id.bundleId) === key &&
            isCacheableIdentity(id)
            ? appIconFromIdentity(id)
            : null;
        if (!id || !icon) {
            const stale = this.isStaleForNonHit(key, seq);
            this.invalidateKey(key, seq);
            return { status: stale ? 'stale' : 'miss' };
        }
        const fingerprint = codeIdentityFingerprint(id);
        if (this.isStaleForVerified(key, seq, fingerprint)) {
            this.invalidateKey(key, seq);
            return { status: 'stale' };
        }
        this.misses.delete(key);
        setBoundedLru(this.hits, key, { icon, fingerprint, seq }, this.maxEntries);
        this.recordWriteFence(key, seq, fingerprint);
        this.cancelInFlightOlderThan(key, seq);
        return { status: 'stored', icon };
    }
    observeWithSeq(appKey, id, iconRequested, seq) {
        const trimmed = typeof appKey === 'string' ? appKey.trim() : '';
        const requestedKey = (0, appIconFormat_1.isValidAppIconBundleId)(trimmed)
            ? (0, appIdCodec_1.appIdKey)(trimmed)
            : undefined;
        const resolvedKey = id && (0, appIconFormat_1.isValidAppIconBundleId)(id.bundleId)
            ? (0, appIdCodec_1.appIdKey)(id.bundleId)
            : undefined;
        if (requestedKey && requestedKey !== resolvedKey) {
            this.invalidateKey(requestedKey, seq);
        }
        if (!id || !resolvedKey) {
            return;
        }
        if (iconRequested) {
            this.applyIconReply(resolvedKey, id, seq);
            return;
        }
        if (!isCacheableIdentity(id)) {
            this.invalidateKey(resolvedKey, seq);
            return;
        }
        // Without `icon: true`, keep a matching cached icon, drop a mismatched
        // one, and clear any stale negative miss now that a verified app exists.
        const fingerprint = codeIdentityFingerprint(id);
        const existing = this.hits.get(resolvedKey);
        if (this.isStaleForWrite(resolvedKey, seq)) {
            if (existing &&
                existing.seq < seq &&
                existing.fingerprint !== fingerprint) {
                this.invalidateKey(resolvedKey, seq);
            }
            return;
        }
        const prevFence = this.keyFence.get(resolvedKey);
        if (prevFence && seq < prevFence.observedSeq) {
            if (prevFence.observedFingerprint !== fingerprint) {
                // Intermediate probe saw a different identity (ABA): drop and fence
                // entries strictly older than `seq` without disturbing newer ones.
                this.invalidateKey(resolvedKey, seq);
            }
            return;
        }
        this.misses.delete(resolvedKey);
        const changedHit = !!existing && existing.fingerprint !== fingerprint;
        const changedObserved = prevFence?.observedFingerprint !== undefined &&
            prevFence.observedFingerprint !== fingerprint;
        if (changedHit || changedObserved) {
            if (existing && existing.seq < seq) {
                this.hits.delete(resolvedKey);
            }
            this.recordWriteFence(resolvedKey, seq, fingerprint);
            this.cancelInFlightOlderThan(resolvedKey, seq);
        }
        else {
            this.recordObservedFence(resolvedKey, seq, fingerprint);
        }
    }
    beginProbe() {
        const seq = ++this.nextSeq;
        this.activeProbeSeqs.add(seq);
        return { epoch: this.epoch, seq };
    }
    endProbe(probe) {
        if (probe.epoch !== this.epoch) {
            return;
        }
        this.activeProbeSeqs.delete(probe.seq);
        const minActive = this.activeProbeSeqs.values().next().value;
        if (minActive === undefined) {
            this.keyFence.clear();
            this.evictedFenceSeq = 0;
            return;
        }
        if (this.evictedFenceSeq <= minActive) {
            this.evictedFenceSeq = 0;
        }
        for (const [k, f] of this.keyFence) {
            if (f.writeSeq <= minActive && f.observedSeq <= minActive) {
                this.keyFence.delete(k);
            }
        }
    }
    hasOlderActiveProbe(seq) {
        const minActive = this.activeProbeSeqs.values().next().value;
        return minActive !== undefined && minActive < seq;
    }
    isStaleForWrite(key, seq) {
        if (seq < this.evictedFenceSeq) {
            return true;
        }
        const fence = this.keyFence.get(key);
        return fence !== undefined && seq < fence.writeSeq;
    }
    isStaleForNonHit(key, seq) {
        if (seq < this.evictedFenceSeq) {
            return true;
        }
        const fence = this.keyFence.get(key);
        return (fence !== undefined && (seq < fence.writeSeq || seq < fence.observedSeq));
    }
    isStaleForVerified(key, seq, fingerprint) {
        if (seq < this.evictedFenceSeq) {
            return true;
        }
        const fence = this.keyFence.get(key);
        if (!fence) {
            return false;
        }
        if (seq < fence.writeSeq) {
            return true;
        }
        return seq < fence.observedSeq && fence.observedFingerprint !== fingerprint;
    }
    recordWriteFence(key, seq, fingerprint) {
        if (!this.hasOlderActiveProbe(seq)) {
            return;
        }
        const prev = this.keyFence.get(key);
        const writeSeq = Math.max(prev?.writeSeq ?? 0, seq);
        let observedSeq = prev?.observedSeq ?? 0;
        let observedFingerprint = prev?.observedFingerprint;
        if (seq >= observedSeq) {
            observedSeq = seq;
            observedFingerprint = fingerprint;
        }
        this.setKeyFence(key, { writeSeq, observedSeq, observedFingerprint });
    }
    recordObservedFence(key, seq, fingerprint) {
        if (!this.hasOlderActiveProbe(seq)) {
            return;
        }
        const prev = this.keyFence.get(key);
        if (prev && seq < prev.observedSeq) {
            return;
        }
        this.setKeyFence(key, {
            writeSeq: prev?.writeSeq ?? 0,
            observedSeq: seq,
            observedFingerprint: fingerprint,
        });
    }
    setKeyFence(key, fence) {
        setBoundedLru(this.keyFence, key, fence, this.maxKeyFences, (evicted) => {
            this.evictedFenceSeq = Math.max(this.evictedFenceSeq, evicted.writeSeq, evicted.observedSeq);
        });
    }
    invalidateKey(key, seq) {
        const existing = this.hits.get(key);
        if (existing && existing.seq < seq) {
            this.hits.delete(key);
        }
        if (!this.isStaleForWrite(key, seq)) {
            this.recordWriteFence(key, seq);
        }
        this.cancelInFlightOlderThan(key, seq);
    }
    cancelInFlightOlderThan(key, seq) {
        const entry = this.inFlight.get(key);
        if (!entry || entry.seq >= seq) {
            return;
        }
        entry.invalidated = true;
        this.inFlight.delete(key);
        if (entry.state === 'queued') {
            const idx = this.queue.indexOf(entry);
            if (idx >= 0) {
                this.queue.splice(idx, 1);
            }
            entry.resolve(this.currentIconIfLive(key, entry.epoch));
        }
    }
    currentIconIfLive(key, epoch) {
        if (this.epoch !== epoch || !this.isEnabled()) {
            return null;
        }
        const current = this.hits.get(key);
        return current ? { ...current.icon } : null;
    }
    recordMiss(key) {
        if (this.missTtlMs <= 0) {
            return;
        }
        setBoundedLru(this.misses, key, this.now() + this.missTtlMs, this.maxEntries);
    }
}
exports.AppIconCache = AppIconCache;
