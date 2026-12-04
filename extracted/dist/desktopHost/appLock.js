"use strict";
/**
 * The app lock (helper: desktop-helper/AppLock.swift): while an agent works
 * in an app, the user's mouse input on that app's windows is swallowed by a
 * helper panel with a "Take over" button (the same per-agent takeover as the
 * Agents pane tile).
 *
 * Which apps are locked is decided here from active lease membership — the
 * same single source of truth as liveview tiles — for every agent in the lease
 * that the user has not stopped, paused or taken over: the union of the apps
 * its in-flight batches are locked to (locked_bundle_ids,
 * ComputerAgentState.lockedApps) and the apps its AX / window ops reached
 * (window-mode preview targets). Locks stay active for the entire agent
 * session (no idle drop while the agent remains in the lease) and release
 * immediately on Take over, Esc, Stop, lease end, or stream loss.
 *
 * System UI (Dock, menu extras, Control Center, ...) and the Hub itself are
 * never locked: they have no standard agent window to cover, and their use is
 * never a takeover.
 * The whole set goes to the helper on every change and as a heartbeat; the
 * helper unlocks everything if the heartbeat stops ({@link APP_LOCK_TTL_MS}),
 * preventing a crashed or frozen Hub from leaving an app locked forever.
 *
 * Node-only, no Electron.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppLockSync = exports.APP_LOCK_SYSTEM_UI = exports.MAX_APP_LOCKS = exports.APP_LOCK_HEARTBEAT_MS = exports.APP_LOCK_TTL_MS = void 0;
exports.appLocksFor = appLocksFor;
exports.handleAppLockTakeover = handleAppLockTakeover;
exports.appLockTakeoverOf = appLockTakeoverOf;
const overlay_1 = require("../computer/overlay");
/** The helper drops every lock without a fresh set within this (crash fail-safe). */
exports.APP_LOCK_TTL_MS = 30000;
/** The set is re-sent this often while it is not empty. */
exports.APP_LOCK_HEARTBEAT_MS = 10000;
/** At most this many apps are locked (the helper caps it too). */
exports.MAX_APP_LOCKS = 16;
/**
 * System UI, never locked (mirrors kAppLockSystemUI in AppLock.swift): no
 * standard window to cover, and the user's normal use of it must never read
 * as taking an agent's app over.
 */
exports.APP_LOCK_SYSTEM_UI = new Set([
    'com.apple.dock',
    'com.apple.systemuiserver',
    'com.apple.controlcenter',
    'com.apple.notificationcenterui',
    'com.apple.WindowManager',
    'com.apple.loginwindow',
    'com.apple.Spotlight',
    'com.apple.UserNotificationCenter',
    'com.apple.coreservices.uiagent',
    'com.apple.screencaptureui',
    'com.apple.TextInputMenuAgent',
].map((b) => b.toLowerCase()));
/**
 * The apps to lock, sorted by bundle id: one entry per app with the agents
 * working in it (most recent first); the label and color are the most recent
 * agent's. Active for the whole agent session (while the agent stays in the
 * lease and is not stopped, paused, or taken over); fails closed when the
 * stream is disconnected, paused, or user-stopped.
 */
function appLocksFor(i) {
    if (i.connected === false || i.paused || i.userStopped) {
        return [];
    }
    const nowMs = i.nowMs ?? Date.now();
    const agents = new Map(i.agents.map((a) => [a.actor.id, a]));
    const byApp = new Map();
    // An in-flight batch's apps count as touched now; then the targets, most
    // recent first, so an app's first agent is the one that acted last.
    const inFlight = i.agents.flatMap((a) => (a.lockedApps ?? []).map((appId) => ({
        actorId: a.actor.id,
        mode: 'window',
        appId,
        atMs: nowMs,
    })));
    const targets = [...inFlight, ...i.targets].sort((a, b) => b.atMs - a.atMs);
    for (const t of targets) {
        if (t.mode !== 'window' || !t.appId) {
            continue;
        }
        const a = agents.get(t.actorId);
        if (!a || a.stopped || a.paused || i.userControl(t.actorId)) {
            continue;
        }
        if (i.isHubApp?.(t.appId) ||
            exports.APP_LOCK_SYSTEM_UI.has(t.appId.toLowerCase())) {
            continue;
        }
        // Deduplicate case-insensitively (LS locked_bundle_ids are lowercased,
        // while macOS preview targets carry canonical mixed-case bundle ids).
        const key = t.appId.toLowerCase();
        const e = byApp.get(key) ?? { app: t.appId, agents: [], atMs: t.atMs };
        if (e.app === key && t.appId !== key) {
            e.app = t.appId;
        }
        if (!e.agents.includes(a)) {
            e.agents.push(a);
        }
        byApp.set(key, e);
    }
    return [...byApp.values()]
        .sort((x, y) => y.atMs - x.atMs)
        .slice(0, exports.MAX_APP_LOCKS)
        .map((e) => {
        const first = e.agents[0].actor;
        return {
            app: e.app,
            actor_ids: e.agents.map((a) => a.actor.id),
            label: (0, overlay_1.overlayLabel)(first.label ?? ''),
            color: (0, overlay_1.overlayColorHex)((0, overlay_1.overlayColorIndex)(first.id, first.colorIndex)),
        };
    })
        .sort((x, y) => (x.app < y.app ? -1 : x.app > y.app ? 1 : 0));
}
/**
 * Keeps the helper's lock set equal to `compute()`: sends it when it
 * changes ({@link sync}) and re-sends it every {@link APP_LOCK_HEARTBEAT_MS}
 * while it is not empty (which also re-arms a restarted helper and keeps the
 * helper's crash watchdog {@link APP_LOCK_TTL_MS} alive).
 */
class AppLockSync {
    constructor(helper, compute, log = () => { }) {
        this.helper = helper;
        this.compute = compute;
        this.log = log;
        this.lastKey = '[]';
        this.stopped = false;
    }
    /** Recomputes the set; sends it if it changed (or `force`). */
    sync(force = false) {
        if (this.stopped) {
            return;
        }
        let locks;
        try {
            locks = this.compute();
        }
        catch (err) {
            this.log(`[DesktopHost] app lock: compute failed: ${String(err)}`);
            locks = [];
        }
        const key = JSON.stringify(locks);
        if (force || key !== this.lastKey) {
            if (key !== this.lastKey) {
                const apps = locks.length
                    ? ` (${locks.map((l) => l.app).join(', ')})`
                    : '';
                this.log(`[DesktopHost] app lock: ${locks.length} app(s)${apps}`);
            }
            this.lastKey = key;
            this.helper.notify('app_lock_set', { locks, ttl_ms: exports.APP_LOCK_TTL_MS });
        }
        if (locks.length > 0 && !this.timer) {
            // Heartbeat keeps the helper's APP_LOCK_TTL_MS crash watchdog armed.
            this.timer = setInterval(() => {
                this.sync(true);
            }, exports.APP_LOCK_HEARTBEAT_MS);
            this.timer.unref?.();
        }
        else if (locks.length === 0 && this.timer) {
            clearInterval(this.timer);
            this.timer = undefined;
        }
    }
    /** The helper (re)started: it holds no locks, so send the set again. */
    resend() {
        this.lastKey = '[]';
        this.sync(true);
    }
    /** Unlocks everything and stops the heartbeat. */
    stop() {
        if (this.stopped) {
            return;
        }
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = undefined;
        }
        if (this.lastKey !== '[]') {
            this.helper.notify('app_lock_set', { locks: [], ttl_ms: exports.APP_LOCK_TTL_MS });
        }
        this.lastKey = '[]';
        this.stopped = true;
    }
}
exports.AppLockSync = AppLockSync;
/**
 * The host's handling of a helper `app_lock_takeover` event (the panel's
 * Take over button, or unmodified Esc while the locked app is frontmost): each
 * running agent there is taken over synchronously, so Layer 2's scoped
 * USER_TAKEOVER report is issued (and becomes its lastReport) before any
 * later Fulfill, e.g. a parked op's resolution, which awaits it. Returns
 * whether anything was taken over.
 */
function handleAppLockTakeover(m, d) {
    const t = appLockTakeoverOf(m, d.agents);
    if (!t) {
        d.log('[DesktopHost] app lock takeover: no running agent of the lease');
        d.resend();
        return false;
    }
    d.log(`[DesktopHost] app lock takeover (${t.reason}): ${t.actorIds.length} agent(s)`);
    t.actorIds.forEach((id) => d.takeOver(id));
    if (t.reason !== 'user_esc') {
        d.focusApp(t.bundleId); // Esc only fires when the locked app is already frontmost
    }
    return true;
}
/**
 * The agents a helper `app_lock_takeover` event names that are running
 * agents of the lease (only those are taken over), and its bundle id.
 */
function appLockTakeoverOf(m, agents) {
    const bundleId = typeof m['bundle_id'] === 'string' ? m['bundle_id'] : '';
    const ids = Array.isArray(m['actor_ids']) ? m['actor_ids'] : [];
    const running = new Set(agents.filter((a) => !a.stopped && !a.paused).map((a) => a.actor.id));
    const actorIds = ids.filter((x) => typeof x === 'string' && running.has(x));
    if (!bundleId || actorIds.length === 0) {
        return undefined;
    }
    // 'button' (Take over pill) or 'user_esc' (Esc while the locked app is
    // frontmost in background mode). Activating a locked app never takes over.
    const reason = m['reason'] === 'user_esc' ? 'user_esc' : 'button';
    return { bundleId, actorIds: [...new Set(actorIds)], reason };
}
