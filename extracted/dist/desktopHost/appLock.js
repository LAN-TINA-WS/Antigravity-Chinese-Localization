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
exports.fgScreenIndicatorFor = fgScreenIndicatorFor;
exports.appLocksFor = appLocksFor;
exports.fgStageFor = fgStageFor;
exports.handleAppLockTakeover = handleAppLockTakeover;
exports.appLockTakeoverOf = appLockTakeoverOf;
const appIdCodec_1 = require("../computer/appIdCodec");
const fgStage_1 = require("../computer/fgStage");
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
    // macOS (mirrors kAppLockSystemUI in AppLock.swift)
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
    // Windows (mirrors IsOverlaySystemUiExe in overlay_pure.cc; explorer.exe
    // stays allowed and is class-filtered to CabinetWClass by the helper)
    'applicationframehost.exe',
    'consent.exe',
    'csrss.exe',
    'ctfmon.exe',
    'dwm.exe',
    'lockapp.exe',
    'logonui.exe',
    'osk.exe',
    'searchhost.exe',
    'shellexperiencehost.exe',
    'shellhost.exe',
    'sihost.exe',
    'startmenuexperiencehost.exe',
    'tabtip.exe',
    'textinputhost.exe',
    'werfault.exe',
    'wininit.exe',
    'winlogon.exe',
].map(appIdCodec_1.appIdKey));
/**
 * Computes whether the full-screen foreground indicator should show and which
 * foreground app / actors it represents. Returns `{active: false}` unless
 * `enabled` is true and at least one non-stopped/paused/taken-over agent holds
 * active foreground screen control.
 */
function fgScreenIndicatorFor(input) {
    if (!input.enabled ||
        input.connected === false ||
        input.paused ||
        input.userStopped) {
        return { active: false };
    }
    const fgAgents = input.agents.filter((a) => {
        if (a.stopped || a.paused || input.userControl(a.actor.id)) {
            return false;
        }
        if (a.foregroundSession !== undefined) {
            return a.foregroundSession;
        }
        if (a.foreground !== undefined) {
            return a.foreground;
        }
        return a.mode === 'foreground' && input.agentMode !== 'background';
    });
    if (fgAgents.length === 0) {
        return { active: false };
    }
    const sorted = [...fgAgents].sort((a, b) => (b.lastActivityMs ?? 0) - (a.lastActivityMs ?? 0));
    const primary = sorted[0];
    const rawFgBundle = primary?.foregroundBundleId?.trim() || undefined;
    const primaryLocks = primary?.lockedApps ?? [];
    const matchingLockBundle = rawFgBundle
        ? primaryLocks.length > 0
            ? primaryLocks.find((id) => id.toLowerCase() === rawFgBundle.toLowerCase())
            : (input.targets?.find((t) => t.mode === 'window' &&
                Boolean(t.appId) &&
                t.appId.toLowerCase() === rawFgBundle.toLowerCase())?.appId ?? rawFgBundle)
        : undefined;
    let bundleId = matchingLockBundle ?? primaryLocks[0];
    if (!bundleId && input.targets?.length) {
        const fgIds = new Set(sorted.map((a) => a.actor.id));
        const fgTargets = input.targets
            .filter((t) => t.mode === 'window' && Boolean(t.appId))
            .filter((t) => fgIds.has(t.actorId))
            .sort((a, b) => b.atMs - a.atMs);
        bundleId =
            fgTargets.find((t) => t.actorId === primary.actor.id)?.appId ??
                fgTargets[0]?.appId;
    }
    const overrideBundle = input.activeBundleOverride?.trim() || undefined;
    const bundleOverridden = Boolean(overrideBundle &&
        (!bundleId || overrideBundle.toLowerCase() !== bundleId.toLowerCase()));
    if (overrideBundle) {
        bundleId = overrideBundle;
    }
    const rawPrimaryName = (primary?.appName || '').trim();
    const fallbackName = (input.appName || '').trim();
    let appName;
    if (bundleOverridden) {
        appName = bundleId ?? '';
    }
    else if (rawPrimaryName && !(0, appIdCodec_1.looksLikeAppId)(rawPrimaryName, bundleId)) {
        appName = rawPrimaryName;
    }
    else if (fallbackName && !(0, appIdCodec_1.looksLikeAppId)(fallbackName, bundleId)) {
        appName = fallbackName;
    }
    else {
        appName = rawPrimaryName || fallbackName;
    }
    return {
        active: true,
        ...(appName ? { app_name: appName } : {}),
        ...(bundleId ? { bundle_id: bundleId } : {}),
        actor_ids: sorted.map((a) => a.actor.id),
    };
}
/**
 * The apps to lock, sorted by bundle id: one entry per app with the agents
 * working in it (most recent first); the label is the most recent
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
        if (i.isHubApp?.(t.appId) || exports.APP_LOCK_SYSTEM_UI.has((0, appIdCodec_1.appIdKey)(t.appId))) {
            continue;
        }
        // Deduplicate case-insensitively (LS locked_bundle_ids are lowercased,
        // while macOS preview targets carry canonical mixed-case bundle ids).
        const key = (0, appIdCodec_1.appIdKey)(t.appId);
        const e = byApp.get(key) ?? { app: t.appId, agents: [], atMs: t.atMs };
        if (e.app === key && t.appId !== key) {
            e.app = t.appId;
        }
        if (!e.agents.includes(a)) {
            e.agents.push(a);
        }
        byApp.set(key, e);
    }
    const bgPassthrough = i.bgPassthrough ?? true;
    return [...byApp.values()]
        .sort((x, y) => y.atMs - x.atMs)
        .slice(0, exports.MAX_APP_LOCKS)
        .map((e) => {
        const first = e.agents[0].actor;
        const foreground = !bgPassthrough ||
            e.agents.some((a) => a.foreground === true ||
                (a.foreground === undefined && a.mode === 'foreground'));
        return {
            app: e.app,
            actor_ids: e.agents.map((a) => a.actor.id),
            label: (0, overlay_1.overlayLabel)(first.label ?? ''),
            foreground,
        };
    })
        .sort((x, y) => (x.app < y.app ? -1 : x.app > y.app ? 1 : 0));
}
/**
 * Computes whether Foreground Side-by-Side Stage Mode should be active and
 * which foreground app / actors it represents.
 */
function fgStageFor(input) {
    if (!input.enabled || input.userStopped) {
        return { active: false };
    }
    const canAct = input.connected !== false && !input.paused;
    const fgAgents = canAct
        ? input.agents.filter((a) => {
            if (a.stopped || a.paused || input.userControl(a.actor.id)) {
                return false;
            }
            if (a.foregroundSession !== undefined) {
                return a.foregroundSession;
            }
            if (a.foreground !== undefined) {
                return a.foreground;
            }
            return a.mode === 'foreground' && input.agentMode !== 'background';
        })
        : [];
    if (fgAgents.length === 0) {
        if (input.held) {
            return {
                active: true,
                ...(input.held.bundleId ? { bundle_id: input.held.bundleId } : {}),
                actor_ids: [],
            };
        }
        return { active: false };
    }
    const sorted = [...fgAgents].sort((a, b) => (b.lastActivityMs ?? 0) - (a.lastActivityMs ?? 0));
    const primary = sorted[0];
    const rawFgBundle = primary?.foregroundBundleId?.trim() || undefined;
    const primaryLocks = primary?.lockedApps ?? [];
    const matchingLockBundle = rawFgBundle
        ? primaryLocks.length > 0
            ? primaryLocks.find((id) => id.toLowerCase() === rawFgBundle.toLowerCase())
            : (input.targets?.find((t) => t.mode === 'window' &&
                Boolean(t.appId) &&
                t.appId.toLowerCase() === rawFgBundle.toLowerCase())?.appId ?? rawFgBundle)
        : undefined;
    let bundleId = matchingLockBundle ?? primaryLocks[0];
    if (!bundleId && input.targets?.length) {
        const fgIds = new Set(sorted.map((a) => a.actor.id));
        const fgTargets = input.targets
            .filter((t) => t.mode === 'window' && Boolean(t.appId))
            .filter((t) => fgIds.has(t.actorId))
            .sort((a, b) => b.atMs - a.atMs);
        bundleId =
            fgTargets.find((t) => t.actorId === primary.actor.id)?.appId ??
                fgTargets[0]?.appId;
    }
    return {
        active: true,
        ...(bundleId ? { bundle_id: bundleId } : {}),
        actor_ids: sorted.map((a) => a.actor.id),
    };
}
/**
 * Keeps the helper's lock set equal to `compute()`: sends it when it
 * changes ({@link sync}) and re-sends it every {@link APP_LOCK_HEARTBEAT_MS}
 * while it is not empty (which also re-arms a restarted helper and keeps the
 * helper's crash watchdog {@link APP_LOCK_TTL_MS} alive).
 */
class AppLockSync {
    constructor(helper, compute, log = () => { }, optsOrBgPassthrough = {}) {
        this.helper = helper;
        this.compute = compute;
        this.log = log;
        this.lastKey = '[]';
        this.stopped = false;
        this.fgStageSkipped = false;
        this.lastFgStageApp = '';
        if (typeof optsOrBgPassthrough === 'function') {
            this.opts = {};
            this.bgPassthrough = optsOrBgPassthrough;
        }
        else {
            this.opts = optsOrBgPassthrough;
            this.bgPassthrough = optsOrBgPassthrough.bgPassthrough;
        }
    }
    /**
     * Marks the active Stage Mode session skipped/untiled (e.g. controlled app
     * window is native full-screen, `target_user_disrupted`, or
     * `hub_user_disrupted`). Restores pre-stage Hub bounds on all target-side
     * reasons and preserves current Hub bounds only for `hub_user_disrupted`.
     */
    markFgStageSkipped(reason) {
        this.fgStageSkipped = true;
        const trimmed = typeof reason === 'string' ? reason.trim() : '';
        this.fgStageSkipReason = trimmed.length > 0 ? trimmed : undefined;
        this.sync(true);
    }
    /**
     * Clears any target-specific `fgStageSkipped` latch when swapping to a new
     * staged target app, preserving Hub-self disruption (`hub_user_disrupted`).
     */
    clearTargetFgStageSkipped() {
        this.deniedHeldEnterKey = undefined;
        if (this.fgStageSkipped &&
            !(0, fgStage_1.isHubSelfDisruptionReason)(this.fgStageSkipReason)) {
            this.fgStageSkipped = false;
            this.fgStageSkipReason = undefined;
        }
    }
    /**
     * Dynamically flexes the staged Hub left pane (down to `FG_STAGE_MIN_HUB_WIDTH_PT`,
     * 500 pt) for a wide
     * min-width target window during active `FG_TILED` control and immediately
     * pushes updated `hub_right` (plus correlated one-shot `flex_ack_id` when
     * `requestId` is provided) via `app_lock_set`, acknowledging declined or
     * raced requests immediately so the helper never stalls before rolling back.
     */
    flexFgStageTargetWidth(requiredTargetWidth, bundleId, requestId) {
        if (this.stopped) {
            return false;
        }
        const validAckId = typeof requestId === 'number' &&
            Number.isSafeInteger(requestId) &&
            requestId > 0
            ? requestId
            : undefined;
        const sendAck = () => {
            this.pendingFlexAckId = validAckId;
            try {
                this.sync(true);
            }
            finally {
                this.pendingFlexAckId = undefined;
            }
        };
        const rawStage = this.opts.fgStage?.();
        if (this.fgStageSkipped ||
            !Number.isFinite(requiredTargetWidth) ||
            requiredTargetWidth <= 0 ||
            !rawStage?.enabled ||
            !rawStage.state.active ||
            rawStage.heldOnly ||
            !rawStage.controller) {
            if (validAckId !== undefined && rawStage?.enabled) {
                sendAck();
            }
            return false;
        }
        const reqApp = typeof bundleId === 'string' ? (0, appIdCodec_1.appIdKey)(bundleId) : '';
        const curApp = (0, appIdCodec_1.appIdKey)(rawStage.state.bundle_id ?? '');
        if (reqApp && curApp && reqApp !== curApp) {
            if (validAckId !== undefined) {
                sendAck();
            }
            return false;
        }
        let res;
        try {
            res = rawStage.controller.flexForTargetWidth?.(requiredTargetWidth);
        }
        finally {
            sendAck();
        }
        return res?.flexed === true;
    }
    exitControllers(current, reason) {
        current?.exit(reason);
        if (this.lastStageController && this.lastStageController !== current) {
            this.lastStageController.exit(reason);
        }
        this.lastStageController = undefined;
    }
    buildHeldFallbackPayload(controller, fallbackBundleId) {
        const coloc = controller.getColocationState?.();
        const heldBundle = this.lastTiledStagePayload?.bundle_id ?? fallbackBundleId;
        const heldRight = coloc?.hubRight ?? this.lastTiledStagePayload?.hub_right;
        const heldWid = coloc?.hubWindowId ?? this.lastTiledStagePayload?.hub_window_id;
        const heldDisplay = coloc?.hubDisplayId ?? this.lastTiledStagePayload?.hub_display_id;
        const heldWorkArea = this.lastTiledStagePayload !== undefined
            ? this.lastTiledStagePayload.hub_work_area
            : coloc?.hubWorkArea;
        if (heldRight === undefined || !Number.isFinite(heldRight)) {
            return { active: false };
        }
        return {
            active: true,
            ...(heldBundle ? { bundle_id: heldBundle } : {}),
            actor_ids: [],
            hub_right: heldRight,
            ...(heldWid !== undefined &&
                Number.isSafeInteger(heldWid) &&
                heldWid > 0 &&
                heldWid <= 4294967295
                ? { hub_window_id: heldWid }
                : {}),
            ...(heldDisplay !== undefined &&
                Number.isSafeInteger(heldDisplay) &&
                heldDisplay > 0 &&
                heldDisplay <= 4294967295
                ? { hub_display_id: heldDisplay }
                : {}),
            ...(heldWorkArea !== undefined &&
                Number.isFinite(heldWorkArea.x) &&
                Number.isFinite(heldWorkArea.y) &&
                Number.isFinite(heldWorkArea.width) &&
                heldWorkArea.width > 0 &&
                Number.isFinite(heldWorkArea.height) &&
                heldWorkArea.height > 0
                ? { hub_work_area: heldWorkArea }
                : {}),
            ...(coloc?.carryPinned === true ? { carry_pinned: true } : {}),
        };
    }
    /** Recomputes the set; sends it if it changed (or `force`). */
    sync(force = false) {
        if (this.stopped) {
            return;
        }
        const bgPassthrough = this.bgPassthrough ? this.bgPassthrough() : true;
        let locks;
        try {
            locks = this.compute(bgPassthrough);
        }
        catch (err) {
            this.log(`[DesktopHost] app lock: compute failed: ${String(err)}`);
            locks = [];
        }
        const rawStage = this.opts.fgStage?.();
        let stagePayload;
        let windowUnavailableWasHeld;
        if (rawStage?.enabled) {
            const nextStageApp = rawStage.state.active
                ? (0, appIdCodec_1.appIdKey)(rawStage.state.bundle_id ?? '')
                : '';
            const prevStageApp = this.lastFgStageApp;
            const prevSkipped = this.fgStageSkipped;
            const prevSkipReason = this.fgStageSkipReason;
            const stageAppSwitched = Boolean(nextStageApp && prevStageApp && nextStageApp !== prevStageApp);
            if (this.fgStageSkipped &&
                !(0, fgStage_1.isHubSelfDisruptionReason)(this.fgStageSkipReason) &&
                stageAppSwitched) {
                this.fgStageSkipped = false;
                this.fgStageSkipReason = undefined;
            }
            if (rawStage.state.active && !this.fgStageSkipped) {
                if (this.lastStageController &&
                    this.lastStageController !== rawStage.controller) {
                    this.lastStageController.exit();
                    this.deniedHeldEnterKey = undefined;
                }
                if (rawStage.controller) {
                    this.lastStageController = rawStage.controller;
                }
                const wasSplitHeld = rawStage.controller?.isSplitHeld?.() === true;
                const enterKey = `${nextStageApp}\0${(rawStage.state.actor_ids ?? []).join(',')}`;
                const hasPendingSwap = rawStage.controller?.getColocationState?.()?.pendingCrossSpaceSwap ===
                    true;
                if (rawStage.heldOnly ||
                    !wasSplitHeld ||
                    hasPendingSwap ||
                    (this.deniedHeldEnterKey !== undefined &&
                        this.deniedHeldEnterKey !== enterKey)) {
                    this.deniedHeldEnterKey = undefined;
                }
                if (this.deniedHeldEnterKey === enterKey &&
                    rawStage.controller &&
                    wasSplitHeld) {
                    // A cross-Space swap from `BG_HELD` already rolled back for this
                    // exact `(bundle_id, actor_ids)` turn: preserve the flexed held slot
                    // and held bundle across repeat `sync()` / 10 s heartbeats without
                    // calling `resetFlex()`, flipping `heldFgStage`, or tearing down the
                    // held app window.
                    this.fgStageSkipped = prevSkipped;
                    this.fgStageSkipReason = prevSkipReason;
                    stagePayload = this.buildHeldFallbackPayload(rawStage.controller, rawStage.state.bundle_id);
                }
                else {
                    const ctl = rawStage.controller?.enter({
                        ...(rawStage.ownerRootConversationId
                            ? { ownerRootConversationId: rawStage.ownerRootConversationId }
                            : {}),
                        ...(rawStage.heldOnly ? { heldOnly: true } : {}),
                        ...(stageAppSwitched && !rawStage.heldOnly
                            ? { raiseZOrder: true }
                            : {}),
                    });
                    if (ctl?.noWindow) {
                        this.deniedHeldEnterKey = undefined;
                        if (nextStageApp) {
                            this.lastFgStageApp = nextStageApp;
                        }
                        stagePayload = { active: false };
                        this.lastTiledStagePayload = undefined;
                        windowUnavailableWasHeld = wasSplitHeld;
                    }
                    else if (ctl?.hubFullscreen) {
                        this.deniedHeldEnterKey = undefined;
                        if (nextStageApp) {
                            this.lastFgStageApp = nextStageApp;
                        }
                        rawStage.onEnterCommitted?.();
                        stagePayload = { ...rawStage.state, hub_fullscreen: true };
                        this.lastTiledStagePayload = undefined;
                    }
                    else if (ctl?.hubUnavailable &&
                        wasSplitHeld &&
                        rawStage.controller &&
                        rawStage.controller.isSplitHeld?.() === true) {
                        // Cross-Space `enter()` from `BG_HELD` aborted and rolled back
                        // before `resetFlex()` or `onEnterCommitted()`: keep `lastFgStageApp`,
                        // `heldFgStage`, flexed Hub width, and a passive `BG_HELD` payload
                        // (`actor_ids: []`) intact across subsequent `sync()` / heartbeats.
                        this.fgStageSkipped = prevSkipped;
                        this.fgStageSkipReason = prevSkipReason;
                        if (!rawStage.heldOnly) {
                            this.deniedHeldEnterKey = enterKey;
                        }
                        stagePayload = this.buildHeldFallbackPayload(rawStage.controller, rawStage.state.bundle_id);
                    }
                    else if (rawStage.controller &&
                        (ctl?.hubRight === undefined || !Number.isFinite(ctl.hubRight))) {
                        // Hub window is untileable (< 1280 pt, minimized, hidden, or
                        // setBounds failed): keep `FG_UNTILED` on the controller without
                        // asking the helper to tile the target app against an untiled Hub.
                        this.deniedHeldEnterKey = undefined;
                        if (nextStageApp) {
                            this.lastFgStageApp = nextStageApp;
                        }
                        rawStage.onEnterCommitted?.();
                        stagePayload = { active: false };
                        this.lastTiledStagePayload = undefined;
                    }
                    else {
                        this.deniedHeldEnterKey = undefined;
                        let hubRight = ctl?.hubRight;
                        let hubDisplayId = ctl?.hubDisplayId;
                        let hubWorkArea = ctl?.hubWorkArea;
                        if (stageAppSwitched) {
                            // Restore default 30/70 width ONLY after `enter()` succeeds so a
                            // rolled-back cross-Space `BG_HELD` swap never widens a flexed Hub.
                            const flexReset = rawStage.controller?.resetFlex?.();
                            if (flexReset?.flexed &&
                                flexReset.hubRight !== undefined &&
                                Number.isFinite(flexReset.hubRight)) {
                                hubRight = flexReset.hubRight;
                                const postResetColoc = rawStage.controller?.getColocationState?.();
                                if (postResetColoc?.hubDisplayId !== undefined) {
                                    hubDisplayId = postResetColoc.hubDisplayId;
                                }
                                if (hubWorkArea !== undefined &&
                                    postResetColoc?.hubWorkArea !== undefined) {
                                    hubWorkArea = postResetColoc.hubWorkArea;
                                }
                            }
                        }
                        if (nextStageApp) {
                            this.lastFgStageApp = nextStageApp;
                        }
                        rawStage.onEnterCommitted?.();
                        const carryPinned = rawStage.controller?.getColocationState?.()?.carryPinned === true;
                        stagePayload = {
                            ...rawStage.state,
                            ...(hubRight !== undefined ? { hub_right: hubRight } : {}),
                            ...(ctl?.hubWindowId !== undefined &&
                                Number.isSafeInteger(ctl.hubWindowId) &&
                                ctl.hubWindowId > 0 &&
                                ctl.hubWindowId <= 4294967295
                                ? { hub_window_id: ctl.hubWindowId }
                                : {}),
                            ...(hubDisplayId !== undefined &&
                                Number.isSafeInteger(hubDisplayId) &&
                                hubDisplayId > 0 &&
                                hubDisplayId <= 4294967295
                                ? { hub_display_id: hubDisplayId }
                                : {}),
                            ...(hubWorkArea !== undefined &&
                                Number.isFinite(hubWorkArea.x) &&
                                Number.isFinite(hubWorkArea.y) &&
                                Number.isFinite(hubWorkArea.width) &&
                                hubWorkArea.width > 0 &&
                                Number.isFinite(hubWorkArea.height) &&
                                hubWorkArea.height > 0
                                ? { hub_work_area: hubWorkArea }
                                : {}),
                            ...(carryPinned ? { carry_pinned: true } : {}),
                        };
                        this.lastTiledStagePayload = stagePayload;
                    }
                }
            }
            else if (rawStage.state.active && this.fgStageSkipped) {
                this.deniedHeldEnterKey = undefined;
                if (nextStageApp) {
                    this.lastFgStageApp = nextStageApp;
                }
                if (rawStage.controller?.markUntiled) {
                    if (this.lastStageController &&
                        this.lastStageController !== rawStage.controller) {
                        this.lastStageController.exit('teardown');
                    }
                    this.lastStageController = rawStage.controller;
                    const wasSplitHeld = rawStage.controller.isSplitHeld?.() === true;
                    const skipReason = this.fgStageSkipReason;
                    const preserveHubBounds = (0, fgStage_1.isHubSelfDisruptionReason)(skipReason);
                    rawStage.controller.markUntiled(rawStage.ownerRootConversationId || skipReason
                        ? {
                            ...(rawStage.ownerRootConversationId
                                ? {
                                    ownerRootConversationId: rawStage.ownerRootConversationId,
                                }
                                : {}),
                            ...(skipReason ? { reason: skipReason } : {}),
                            ...(preserveHubBounds
                                ? { preserveCurrentHubBounds: true }
                                : {}),
                        }
                        : undefined);
                    if (rawStage.controller.isSplitHeld?.() === false) {
                        windowUnavailableWasHeld = wasSplitHeld;
                    }
                    else {
                        rawStage.onEnterCommitted?.();
                    }
                }
                else {
                    rawStage.onEnterCommitted?.();
                    this.exitControllers(rawStage.controller, rawStage.exitReason);
                }
                stagePayload = { active: false };
                this.lastTiledStagePayload = undefined;
            }
            else {
                this.fgStageSkipped = false;
                this.fgStageSkipReason = undefined;
                this.lastFgStageApp = '';
                this.deniedHeldEnterKey = undefined;
                this.exitControllers(rawStage.controller, rawStage.exitReason);
                stagePayload = { active: false };
                this.lastTiledStagePayload = undefined;
            }
        }
        else {
            this.fgStageSkipped = false;
            this.fgStageSkipReason = undefined;
            this.lastFgStageApp = '';
            this.lastTiledStagePayload = undefined;
            this.deniedHeldEnterKey = undefined;
            this.exitControllers(rawStage?.controller, rawStage?.exitReason);
        }
        const stageKey = rawStage?.enabled ? stagePayload : undefined;
        const ind = this.opts.fgIndicator?.();
        const indicatorKey = ind?.enabled ? ind.state : undefined;
        const keyPayload = { locks };
        if (stageKey) {
            keyPayload['fg_stage'] = stageKey;
        }
        if (!bgPassthrough) {
            keyPayload['bg_passthrough'] = false;
        }
        if (indicatorKey) {
            keyPayload['fg_indicator'] = indicatorKey;
        }
        const key = stageKey || indicatorKey || !bgPassthrough
            ? JSON.stringify(keyPayload)
            : JSON.stringify(locks);
        if (force || key !== this.lastKey) {
            if (key !== this.lastKey) {
                const apps = locks.length
                    ? ` (${locks.map((l) => l.app).join(', ')})`
                    : '';
                this.log(`[DesktopHost] app lock: ${locks.length} app(s)${apps}`);
            }
            this.lastKey = key;
            const flexAckId = this.pendingFlexAckId;
            this.pendingFlexAckId = undefined;
            const wireStagePayload = rawStage?.enabled && stagePayload && flexAckId !== undefined
                ? { ...stagePayload, flex_ack_id: flexAckId }
                : stagePayload;
            this.helper.notify('app_lock_set', {
                locks,
                ttl_ms: exports.APP_LOCK_TTL_MS,
                ...(rawStage?.enabled
                    ? { fg_stage_mode: true, fg_stage: wireStagePayload }
                    : {}),
                ...(bgPassthrough ? {} : { bg_passthrough: false }),
                ...(ind?.enabled
                    ? { fg_screen_indicator: true, fg_indicator: ind.state }
                    : {}),
            });
        }
        const stageKeepAlive = Boolean(rawStage?.enabled && stagePayload?.active && !stagePayload.hub_fullscreen);
        const keepAlive = locks.length > 0 ||
            stageKeepAlive ||
            Boolean(ind?.enabled && ind.state.active);
        if (keepAlive && !this.timer) {
            // Heartbeat keeps the helper's APP_LOCK_TTL_MS crash watchdog armed.
            this.timer = setInterval(() => {
                this.sync(true);
            }, exports.APP_LOCK_HEARTBEAT_MS);
            this.timer.unref?.();
        }
        else if (!keepAlive && this.timer) {
            clearInterval(this.timer);
            this.timer = undefined;
        }
        // Invoke after sending `app_lock_set` and updating `lastKey`/`timer` so a
        // teardown callback that triggers `sync()` cannot be overwritten by stale
        // outer state.
        if (windowUnavailableWasHeld !== undefined) {
            rawStage?.onWindowUnavailable?.(windowUnavailableWasHeld);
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
        this.lastStageController?.exit('teardown');
        this.lastStageController = undefined;
        this.lastTiledStagePayload = undefined;
        this.deniedHeldEnterKey = undefined;
        this.opts.fgStage?.().controller?.exit('teardown');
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
    if (t.reason !== 'user_esc' && t.bundleId) {
        d.focusApp(t.bundleId); // Esc only fires when the locked app is already frontmost
    }
    return true;
}
/**
 * The agents a helper `app_lock_takeover` event names that are running
 * agents of the lease (only those are taken over), and its bundle id.
 * Foreground HUD takeovers (`reason: 'fg_hud_button'`) may omit `bundle_id`
 * when acting unlocked across apps and take over every named running actor.
 */
function appLockTakeoverOf(m, agents) {
    const bundleId = typeof m['bundle_id'] === 'string' ? m['bundle_id'] : '';
    const ids = Array.isArray(m['actor_ids']) ? m['actor_ids'] : [];
    const running = new Set(agents.filter((a) => !a.stopped && !a.paused).map((a) => a.actor.id));
    const actorIds = ids.filter((x) => typeof x === 'string' && running.has(x));
    const reason = m['reason'] === 'user_esc'
        ? 'user_esc'
        : m['reason'] === 'fg_hud_button'
            ? 'fg_hud_button'
            : 'button';
    if (actorIds.length === 0 || (!bundleId && reason !== 'fg_hud_button')) {
        return undefined;
    }
    return { bundleId, actorIds: [...new Set(actorIds)], reason };
}
