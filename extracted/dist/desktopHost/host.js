"use strict";
/**
 * The desktop host: everything a machine needs to serve the `computer`
 * actuator and its live preview, with no Electron:
 *
 * - the helper supervisor (DesktopHelper, with the fd 3 frame pipe when the
 *   preview is on) and the surface (Layer 3): the Mac one, or on Windows the
 *   reduced WindowsComputerSurfaceDriver (none of the optional features
 *   below exists there);
 * - Layer 2 (`registerComputerActuator`) on a Layer 1 ActuatorClient;
 * - the kill switch and the user's Stop (it ends the turn; nothing is kept);
 * - the preview (P3-1): PreviewManager (helper streams for what the agents
 *   work in) feeding RtcSender (WebRTC to viewers, loopback only).
 *
 * The Hub embeds it (src/computer/index.ts adds the Electron lifecycle);
 * `main.ts` runs it headless.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.scriptRunnerFor = scriptRunnerFor;
exports.stopLikePause = stopLikePause;
exports.endsTileTakeovers = endsTileTakeovers;
exports.endsUserStop = endsUserStop;
exports.focusEventLine = focusEventLine;
exports.typingActivity = typingActivity;
exports.isDisplayStreamForCursorStart = isDisplayStreamForCursorStart;
exports.cursorStartActivity = cursorStartActivity;
exports.cursorEndActivity = cursorEndActivity;
exports.startDesktopHost = startDesktopHost;
const computerActuator_1 = require("../computerActuator");
const desktopHelper_1 = require("../computer/desktopHelper");
const macComputerDriver_1 = require("../computer/macComputerDriver");
const windowsComputerDriver_1 = require("../computer/windowsComputerDriver");
const config_1 = require("./config");
const activityThrottle_1 = require("./activityThrottle");
const scriptSelftest_1 = require("./scriptSelftest");
const colors_1 = require("./colors");
const previewManager_1 = require("./previewManager");
const takeovers_1 = require("./takeovers");
const appLock_1 = require("./appLock");
const agentCursor_1 = require("./agentCursor");
const protocol_1 = require("./protocol");
const pairing_1 = require("./pairing");
const rtcSender_1 = require("./rtcSender");
const viewerHandler_1 = require("./viewerHandler");
const rtcTransport_1 = require("./rtcTransport");
/**
 * What the Windows surface doesn't have: asking for one is a wiring bug, so
 * the host refuses to start rather than run it half-on.
 */
function assertWindowsOptions(o) {
    const unsupported = [
        o.preview ? 'the live preview' : '',
        o.remoteView ? 'remote viewing' : '',
        o.scriptPath ? 'script mode' : '',
        o.confirmation ? 'sensitive-action confirmation' : '',
        o.appPolicy ? 'app policies' : '',
        o.bgInput ? 'background input' : '',
        o.bgPermissive ? 'permissive background input' : '',
        o.axDiff ? 'AX snapshot diffs' : '',
        o.fgStage ? 'foreground stage mode' : '',
        o.fgScreenIndicator ? 'foreground screen indicator' : '',
    ].filter(Boolean);
    if (unsupported.length) {
        throw new Error(`the Windows desktop host does not support ${unsupported.join(', ')}`);
    }
}
/**
 * Script mode's runner: a fresh ScriptRunner (one sandboxed child) per
 * script. Logs only the runner's content-free fields (lengths, codes, a
 * sha256 prefix; never source, text or values). `available` gates it (the
 * sandbox selftest); by default it always is.
 */
function scriptRunnerFor(binaryPath, log, available) {
    return {
        ...(available ? { available } : {}),
        run: (source, o) => new computerActuator_1.ScriptRunner({
            binaryPath,
            log: (event, fields) => log(`[ComputerUse] ${event} ${Object.entries(fields)
                .map(([k, v]) => `${k}=${String(v)}`)
                .join(' ')}`),
        }).run(source, o),
    };
}
/**
 * A pause that must end the previews like the user's Stop: Layer 2 names a
 * cause other than a takeover (USER_STOP from the LS, the LS fence;
 * rt-security P3-SEC-UC-3). Without a cause (older Layer 2) a pause reads
 * as a takeover.
 */
function stopLikePause(s) {
    return (s.paused && s.pauseCause !== undefined && s.pauseCause !== 'user_takeover');
}
/**
 * A Stop or takeover (from anywhere: Stop all, the agent UI, real input)
 * ends the tile takeovers too: the handler ends their per-agent pauses with
 * the turn.
 */
function endsTileTakeovers(s) {
    return s.paused;
}
/**
 * The user's Stop ends the previews until the LS hands out new agent work
 * (a request or an active lease). The fence lifts right after a Stop (no
 * pause is kept), which alone must not bring the previews back.
 */
function endsUserStop(s) {
    return s.agentActive && !s.paused;
}
/**
 * The log line for a helper focus guard event (focus_restored,
 * activation_unexplained): app ids, reason and outcome only. A restore is
 * only requested (activate()); whether it landed is not confirmed.
 */
function focusEventLine(m) {
    const s = (k) => {
        const v = m[k];
        return typeof v === 'string' ? v.slice(0, 256) : '';
    };
    if (m['event'] === 'focus_restored') {
        return `[DesktopHost] focus_restored reason=${s('reason')} app=${s('app_id')} restored=${s('restored_bundle_id')} restore_requested=${m['restore_requested'] === true}`;
    }
    if (m['event'] === 'activation_unexplained') {
        return `[DesktopHost] activation_unexplained app=${s('app_id')} actor=${s('actor_tag')} restore_requested=${m['restore_requested'] === true} focus_guard=${s('focus_guard')} window=${s('window')} skip=${s('skip_reason')}`;
    }
    return undefined;
}
const TYPING_OPS = new Set([
    'ax_set_value',
    'ax_key',
    'ax_type',
    'type',
    'key',
]);
/**
 * The activity of a helper `typing` event: caret progress (`ax_set_value`) or
 * live keyboard typing (`type`, `key`, `ax_key`) of a running agent of the
 * lease. Never carries text content. Undefined for an unknown, stopped, or
 * paused agent, or a malformed event.
 */
function typingActivity(m, agents, opts) {
    const id = m['actor_id'];
    const agent = typeof id === 'string' && id
        ? agents.find((x) => x.actor.id === id && !x.stopped && !x.paused)
        : undefined;
    if (!agent) {
        return undefined;
    }
    const rawOp = m['op'];
    let kind;
    if (rawOp === undefined) {
        kind = 'ax_set_value';
    }
    else if (typeof rawOp === 'string' && TYPING_OPS.has(rawOp)) {
        kind = rawOp;
    }
    else {
        return undefined;
    }
    const bounds = (0, macComputerDriver_1.boundsOf)(m['bounds']);
    // Legacy ax_set_value caret chunks require valid bounds; type/key/ax_key
    // may omit bounds when the focused element has no AX frame (stays at parked cursor).
    if (kind === 'ax_set_value' && !bounds) {
        return undefined;
    }
    const mode = kind === 'type' || kind === 'key' ? 'foreground' : 'background';
    const a = {
        actor: agent.actor,
        rootConversationId: agent.rootConversationId,
        kind,
        mode,
        ok: true,
        ...(bounds ? { bounds } : {}),
    };
    const app = m['bundle_id'];
    // Mirror cursorStartActivity: display-mode liveview streams have empty appId
    // on the preview tile, so omit appId on foreground typing events when streaming a display.
    if (typeof app === 'string' &&
        app &&
        !(opts?.displayStream && mode === 'foreground')) {
        a.appId = app;
    }
    return a;
}
/**
 * Kinds accepted by AUIT liveview `model.ts` `INTENTS` for pre-action
 * `cursor_start` (cl/1033440212) and live `cursor_step` updates. Excludes
 * `ax_set_value` (progressive typing chunks + 2-pt insertion carets stay
 * unphased).
 */
const CURSOR_START_KINDS = new Set([
    'ax_press',
    'click',
    'click_ref',
    'double_click',
    'right_click',
    'ax_select',
    'ax_key',
    'ax_scroll',
    'scroll',
    'move',
    'drag',
    'pointer',
]);
/** Caps mirroring AUIT `model.ts` `MAX_TRAVEL_MS` / `MAX_PRESS_MS`. */
const CURSOR_START_MAX_TRAVEL_MS = 2000;
const CURSOR_START_MAX_PRESS_MS = 1500;
/**
 * Pure: whether a foreground `cursor_start` for `actorId` targeting `rawAppId`
 * renders on a `display`-mode stream (empty `appId`/`bundleId` on the tile)
 * rather than a matching `window`-mode stream.
 */
function isDisplayStreamForCursorStart(actorId, rawAppId, streams, previewTargets) {
    if (!actorId) {
        return false;
    }
    const app = (rawAppId ?? '').toLowerCase();
    const hasWindowStream = !!app &&
        streams.some((st) => st.mode === 'window' &&
            st.state !== 'ended' &&
            (st.bundleId.toLowerCase() === app || st.appId.toLowerCase() === app));
    if (hasWindowStream) {
        return false;
    }
    if (streams.some((st) => st.mode === 'display' && st.state !== 'ended' && st.actorId === actorId)) {
        return true;
    }
    const hasWindowTarget = !!app &&
        previewTargets.some((t) => t.mode === 'window' && t.appId.toLowerCase() === app);
    return (!hasWindowTarget &&
        previewTargets.some((t) => t.mode === 'display' && t.actorId === actorId));
}
/**
 * The activity of a helper `cursor_start` event (paired with AUIT
 * cl/1033440212): emitted right as cursor-first travel begins BEFORE the
 * action executes so liveview glides and presses ahead of the video frame.
 *
 * Matches cl/1033440212's contract:
 * - Drops stopped or paused agents (matching `ComputerActuatorHandler`'s
 *   `phase: 'end'` suppression).
 * - Maps helper `"window_click"` to `"click"` (matching `phase: 'end'`).
 * - Excludes `"ax_set_value"` (kept unphased).
 * - Includes `"drag"` (`cursor_start` at `from`, followed by `cursor_step` updates).
 * - Foreground `cursor_start` without an `app_id` — or when the actor is on a
 *   `display`-mode stream — emits `kind: 'pointer'` with `appId` omitted so
 *   AUIT matches `stream.actorId` and never inherits a stale previous `appId`
 *   across a cross-app switch (`model.ts:800,1319`), while preserving `pressMs`
 *   so clicks still animate their press ripple (`model.ts:983`).
 */
function cursorPhaseActivity(m, agents, phase, opts) {
    const id = m['actor_id'];
    const agent = typeof id === 'string' && id
        ? agents.find((x) => x.actor.id === id && !x.stopped && !x.paused)
        : undefined;
    const pt = m['point'];
    if (!agent || !pt || typeof pt !== 'object') {
        return undefined;
    }
    const px = pt['x'];
    const py = pt['y'];
    if (typeof px !== 'number' ||
        typeof py !== 'number' ||
        !Number.isFinite(px) ||
        !Number.isFinite(py)) {
        return undefined;
    }
    const rawKind = typeof m['kind'] === 'string' ? m['kind'] : '';
    const normKind = rawKind === 'window_click' ? 'click' : rawKind;
    if (!CURSOR_START_KINDS.has(normKind)) {
        return undefined;
    }
    const mode = m['mode'] === 'foreground' ? 'foreground' : 'background';
    const rawApp = m['app_id'];
    const rawAppId = typeof rawApp === 'string' && rawApp ? rawApp : undefined;
    const omitAppForDisplay = mode === 'foreground' && opts?.displayStream === true;
    const appId = omitAppForDisplay ? undefined : rawAppId;
    const kind = mode === 'foreground' && !appId ? 'pointer' : normKind;
    const a = {
        actor: agent.actor,
        rootConversationId: agent.rootConversationId,
        kind,
        mode,
        ok: phase === 'end' ? m['ok'] === true : true,
        point: { x: px, y: py },
        phase,
    };
    if (appId) {
        a.appId = appId;
    }
    const bounds = (0, macComputerDriver_1.boundsOf)(m['bounds']);
    if (bounds) {
        a.bounds = bounds;
    }
    if (phase === 'start') {
        const travelMs = m['travel_ms'];
        if (typeof travelMs === 'number' &&
            Number.isFinite(travelMs) &&
            travelMs >= 0) {
            a.travelMs = Math.min(CURSOR_START_MAX_TRAVEL_MS, Math.round(travelMs));
        }
        const pressMs = m['press_ms'];
        if (typeof pressMs === 'number' &&
            Number.isFinite(pressMs) &&
            pressMs >= 0) {
            a.pressMs = Math.min(CURSOR_START_MAX_PRESS_MS, Math.round(pressMs));
        }
    }
    return a;
}
function cursorStartActivity(m, agents, opts) {
    return cursorPhaseActivity(m, agents, 'start', opts);
}
/**
 * The cancellation/end activity of a helper `cursor_end` event when a
 * background pointer op falls back or fails after emitting `cursor_start`,
 * keeping AUIT `pendingStarts` 1:1 paired.
 */
function cursorEndActivity(m, agents, opts) {
    return cursorPhaseActivity(m, agents, 'end', opts);
}
function startDesktopHost(o) {
    const log = o.log ?? ((m) => console.log(m));
    const windows = (o.platform ?? process.platform) === 'win32';
    if (windows) {
        assertWindowsOptions(o);
    }
    const helper = new desktopHelper_1.DesktopHelper(o.helperPath, log, o.helperArgs ?? [], {
        framePipe: !!o.preview,
        ...(o.helperEnv ? { env: o.helperEnv } : {}),
    });
    const driver = windows
        ? new windowsComputerDriver_1.WindowsComputerSurfaceDriver(helper, o.actuatorId, {
            idleProbe: o.idleProbe,
        })
        : new macComputerDriver_1.MacComputerSurfaceDriver(helper, o.actuatorId, {
            idleProbe: o.idleProbe,
            onHelperGrants: o.onHelperGrants,
            ...(o.bgInput ? { bgInput: o.bgInput.enabled, log } : {}),
            ...(o.bgPermissive ? { bgPermissive: o.bgPermissive.enabled, log } : {}),
        });
    /**
     * The agents' targets (the preview and the app lock): only the Mac surface
     * records any, so on Windows there is never a preview stream or a lock.
     */
    const previews = driver instanceof macComputerDriver_1.MacComputerSurfaceDriver ? driver : undefined;
    /**
     * Where the Mac-helper-only notifications go (app_lock_set, agent_colors):
     * the helper on macOS, nowhere on Windows, whose helper has no such ops.
     */
    const macHelperOnly = previews ? helper : { notify: () => { } };
    let wasConnected = false;
    const clientName = o.clientName ?? 'desktop-host';
    let latest;
    /** One color per agent in the lease, the same on every surface. */
    const colors = new colors_1.AgentColors();
    /** The same colours for the helper's on-screen agent cursor. */
    const cursorColors = new agentCursor_1.AgentColorSync(macHelperOnly);
    /** Typing chunks: at most ~15 activities/s per agent, the latest kept. */
    const activities = new activityThrottle_1.ActivityThrottle((a) => {
        sender?.sendActivity(a);
        safe(() => o.onAgentActivity?.(a), log);
    });
    /** The user pressed Stop (until new agent work): previews end. */
    let userStopped = false;
    /** The lease's agents plus the retained taken-over ones. */
    const agentsView = () => takeovers.view(latest?.agents ?? []);
    let sender;
    let transport;
    let manager;
    let latestStreams = [];
    // Set once registered (the callbacks below run only afterwards).
    const ref = {};
    const syncPreview = () => {
        if (!manager || !latest) {
            return;
        }
        manager.update(previews?.previewTargets() ?? [], agentsView().map((a) => ({
            actorId: a.actor.id,
            stopped: a.stopped,
            mode: a.mode,
            root: a.rootConversationId,
            userControl: takeovers.has(a.actor.id),
        })), latest.paused, userStopped || stopLikePause(latest) || !latest.connected);
    };
    /** The agents as viewers see them (colors, who the user controls). */
    const pushAgents = () => {
        if (!latest) {
            return;
        }
        sender?.setAgents(agentsView().map((a) => takeovers.has(a.actor.id)
            ? { ...a, userInControl: true, takenOverBy: 'local' }
            : a), latest.paused);
    };
    const stopAgent = (actorId) => {
        takeovers.end(actorId);
        // C13b per-agent stop: that agent's batches answer AGENT_STOPPED (also
        // after its lease ends); other agents continue.
        ref.reg?.stopAgent(actorId);
        previews?.forgetPreviewTargets(actorId);
        pushAgents();
        syncPreview();
        appLock.sync();
    };
    /** Agents the user took over from their tile (stopped, still streamed). */
    const takeovers = new takeovers_1.Takeovers({
        // Its batches answer AGENT_STOPPED until handBack; the targets (and so
        // the stream) are kept.
        // A non-sticky per-agent pause (AGENT_PAUSED, #1377) when Layer 2 has
        // it; otherwise a stop (AGENT_STOPPED: hand-back then can't revive the
        // agent on the LS side).
        stopAgent: (id) => {
            const reg = ref.reg;
            if (reg?.pauseAgent) {
                reg.pauseAgent(id);
            }
            else {
                reg?.stopAgent(id);
            }
        },
        resumeAgent: async (id) => {
            await ref.reg?.resumeAgent(id);
        },
        // A retained agent's tile goes with its takeover.
        onReleased: (id) => previews?.forgetPreviewTargets(id),
        onExpired: (id) => {
            log('[DesktopHost] takeover not handed back in time: stopping the agent');
            stopAgent(id);
            pushAgents();
            syncPreview();
        },
    });
    const takeOver = (actorId) => {
        const agent = latest?.agents.find((a) => a.actor.id === actorId);
        if (!agent) {
            log('[DesktopHost] takeOver: not an agent of this lease');
            return;
        }
        if (agent.stopped) {
            return;
        }
        // Take over stops the computer subagent immediately (no Pause/Resume or
        // Hand back state); if the user wants to resume, they prompt the main agent.
        takeovers.end(actorId);
        if (ref.reg?.takeOverAgent) {
            ref.reg.takeOverAgent(actorId);
        }
        else {
            ref.reg?.stopAgent(actorId);
        }
        previews?.forgetPreviewTargets(actorId);
        pushAgents();
        syncPreview();
        appLock.sync();
    };
    /**
     * The app lock (appLock.ts): the apps running agents work in, minus what
     * the user stopped, paused or took over. Declared before the registration,
     * whose first state push already syncs it.
     */
    const bgPassthrough = o.bgPassthrough;
    const fgStage = o.fgStage;
    const fgScreenIndicator = o.fgScreenIndicator;
    const appLock = new appLock_1.AppLockSync(
    // Only the Mac helper has app locks: on Windows nothing is sent.
    macHelperOnly, (bgPassthrough) => (0, appLock_1.appLocksFor)({
        targets: previews?.previewTargets() ?? [],
        agents: latest?.agents ?? [],
        connected: latest?.connected ?? false,
        paused: latest?.paused ?? false,
        userStopped,
        userControl: (id) => takeovers.has(id),
        bgPassthrough: bgPassthrough ?? true,
        nowMs: Date.now(),
    }), log, {
        ...(bgPassthrough ? { bgPassthrough: () => bgPassthrough.enabled() } : {}),
        ...(fgStage
            ? {
                fgStage: () => {
                    const enabled = fgStage.enabled();
                    return {
                        enabled,
                        controller: fgStage.controller,
                        state: (0, appLock_1.fgStageFor)({
                            enabled,
                            targets: previews?.previewTargets() ?? [],
                            agents: latest?.agents ?? [],
                            agentMode: latest?.mode,
                            connected: latest?.connected ?? false,
                            paused: latest?.paused ?? false,
                            userStopped,
                            userControl: (id) => takeovers.has(id),
                        }),
                    };
                },
            }
            : {}),
        ...(fgScreenIndicator
            ? {
                fgIndicator: () => {
                    const enabled = fgScreenIndicator.enabled();
                    return {
                        enabled,
                        state: (0, appLock_1.fgScreenIndicatorFor)({
                            enabled,
                            targets: previews?.previewTargets() ?? [],
                            agents: latest?.agents ?? [],
                            agentMode: latest?.mode,
                            appName: latest?.appName,
                            connected: latest?.connected ?? false,
                            paused: latest?.paused ?? false,
                            userStopped,
                            userControl: (id) => takeovers.has(id),
                        }),
                    };
                },
            }
            : {}),
    });
    const handBack = async (actorId) => {
        // Pause / Resume / Hand back removed: Take over terminates the subagent.
        log(`[DesktopHost] handBack(${actorId}) ignored (Take over stops the agent; prompt the main agent to resume)`);
    };
    const stopAll = async (detail, source = 'viewer') => {
        const stoppedAgents = agentsView().filter((a) => !a.stopped).length;
        userStopped = true;
        takeovers.clear();
        syncPreview();
        appLock.sync();
        await ref.reg?.stop(detail);
        safe(() => o.onStopAll?.({ stoppedAgents, source }), log);
    };
    const resume = async () => {
        userStopped = false;
        syncPreview();
        appLock.sync();
        await ref.reg?.resume();
    };
    /** The running agents of a root conversation. */
    const agentsOf = (root) => (latest?.agents ?? []).filter((a) => a.rootConversationId === root && !a.stopped);
    const onControl = (m, sessionId, root) => {
        log(`[DesktopHost] ${root === undefined ? 'viewer' : 'remote viewer'} ${sessionId.slice(0, 8)}: ${m.t}`);
        if (root !== undefined) {
            // A remote viewer controls only its own conversation's agents: its
            // Stop all stops those agents one by one, never the whole actuator.
            const mine = (latest?.agents ?? [])
                .filter((a) => a.rootConversationId === root)
                .map((a) => a.actor.id);
            const running = agentsOf(root).map((a) => a.actor.id);
            switch (m.t) {
                case 'stopAgent':
                    if (mine.includes(m.actorId)) {
                        stopAgent(m.actorId);
                    }
                    break;
                case 'stopAll':
                    running.forEach(stopAgent);
                    break;
                case 'takeOver':
                case 'handBack':
                    // Remote takeover is P3-3 (the remote user must keep seeing the
                    // window, which remote sessions don't while the user is in
                    // control); not accepted yet.
                    log(`[DesktopHost] remote ${m.t} ignored (P3-3)`);
                    break;
            }
            return;
        }
        switch (m.t) {
            case 'stopAgent':
                stopAgent(m.actorId);
                break;
            case 'stopAll':
                void stopAll('viewer Stop', 'viewer');
                break;
            case 'takeOver':
                takeOver(m.actorId);
                break;
            case 'handBack':
                void handBack(m.actorId);
                break;
        }
    };
    const closedListeners = new Set();
    if (o.preview) {
        const p = o.preview;
        if (!p.transport && !p.rtcPath) {
            throw new Error('the preview needs the agy-desktop-rtc path');
        }
        transport =
            p.transport ?? new rtcTransport_1.SidecarRtcTransport(p.rtcPath, log, o.helperEnv);
        const slots = (0, protocol_1.clampVideoSlots)(p.maxSlots ?? protocol_1.DEFAULT_VIDEO_SLOTS);
        sender = new rtcSender_1.RtcSender(transport, {
            onControl,
            onDemand: (local, roots) => {
                manager?.setDemand(local, roots);
            },
            onNeedKeyframe: () => manager?.requestKeyframes(),
            onStreamKeyframe: (id) => manager?.requestKeyframe(id),
            onSessionClosed: (id) => {
                for (const l of [...closedListeners]) {
                    safe(() => l(id), log);
                }
            },
            log,
        }, undefined, { slots });
        const s = sender;
        manager = new previewManager_1.PreviewManager(helper, {
            onStreams: (streams) => {
                latestStreams = streams;
                s.setStreams(streams);
            },
            onFrame: (stream, r) => s.sendFrame(stream, r),
        }, {
            maxFps: p.maxFps,
            maxLongEdgePx: p.maxLongEdgePx,
            maxStreams: slots,
            log,
        });
        previews?.onPreviewTargets(syncPreview);
    }
    let viewer;
    if (o.remoteView) {
        if (!sender) {
            throw new Error('remote viewing needs the preview');
        }
        viewer = new viewerHandler_1.ComputerViewerHandler({
            actuatorId: o.actuatorId,
            desktopLabel: o.remoteView.desktopLabel,
            sender,
            pairing: new pairing_1.PairingStore(o.remoteView.pairingFile),
            prompter: helper,
            log,
        });
        viewer.register(o.client);
        log('[DesktopHost] remote viewing on (computer_viewer)');
    }
    // Script mode only once the child's sandbox selftest passed (then the
    // Hello is re-sent with supports_script).
    let scriptVerified = false;
    const scriptPath = o.scriptPath;
    const registration = (0, computerActuator_1.registerComputerActuator)({
        client: o.client,
        driver,
        script: scriptPath
            ? scriptRunnerFor(scriptPath, log, () => scriptVerified)
            : undefined,
        scriptTimeoutMs: o.scriptTimeoutMs,
        ...(o.confirmation
            ? {
                confirmation: {
                    ...o.confirmation,
                    // "Take over myself" on the card: the tile's per-agent takeover
                    // (AGENT_PAUSED, the LS waits for the hand back), then the app
                    // comes forward for the user (best effort; never for the agent).
                    onTakeOver: (actorId, bundleId) => {
                        takeOver(actorId);
                        if (bundleId) {
                            driver.focusApp(bundleId).catch((err) => {
                                log(`[DesktopHost] could not bring the app forward for the user: ${String(err)}`);
                            });
                        }
                    },
                },
            }
            : {}),
        ...(o.appPolicy ? { appPolicy: o.appPolicy } : {}),
        ...(o.axDiff ? { axDiff: o.axDiff } : {}),
        onAgentActivity: (raw) => activities.push(colors.recolor(raw)),
        onState: (raw) => {
            colors.sync(raw.agents.map((a) => a.actor.id));
            const s = {
                ...raw,
                agents: raw.agents.map((a) => colors.recolor(a)),
            };
            if (s.connected && !wasConnected) {
                log(`[ComputerUse] subscribed actuator_type=computer actuator_id=${driver.surfaceId} client=${clientName}`);
            }
            wasConnected = s.connected;
            if (endsTileTakeovers(s)) {
                // The handler ended them with the turn: their timers go now, and
                // their tiles with the rows below (as after Stop all).
                takeovers.clear();
            }
            // Agents that left the lease no longer get a preview.
            if (latest) {
                const now = new Set(s.agents.map((a) => a.actor.id));
                for (const a of latest.agents) {
                    if (now.has(a.actor.id)) {
                        continue;
                    }
                    // A taken-over agent returned on AGENT_STOPPED: its tile stays.
                    if (!takeovers.leftLease(a)) {
                        previews?.forgetPreviewTargets(a.actor.id);
                    }
                }
            }
            for (const a of raw.agents) {
                takeovers.inLease(a.actor.id);
            }
            if (endsUserStop(s)) {
                userStopped = false;
            }
            latest = s;
            cursorColors.update(s.agents);
            pushAgents();
            syncPreview();
            appLock.sync();
            safe(() => o.onState?.(s), log);
        },
        maxConfinementVersion: o.maxConfinementVersion ?? (() => (0, config_1.confinementCap)()),
        log,
    });
    ref.reg = registration;
    if (scriptPath) {
        void (0, scriptSelftest_1.scriptSandboxVerified)(scriptPath, {
            run: o.scriptSelftest,
            log,
        }).then((ok) => {
            scriptVerified = ok;
            if (ok) {
                void registration.refreshHello();
            }
        });
    }
    // The helper's caret progress while it types (#1459): an activity for that
    // agent (bounds only, never text), throttled like the rest.
    helper.onEvent('typing', (m) => {
        const actorId = typeof m['actor_id'] === 'string' ? m['actor_id'] : '';
        const rawApp = typeof m['bundle_id'] === 'string' ? m['bundle_id'] : undefined;
        const displayStream = isDisplayStreamForCursorStart(actorId, rawApp, latestStreams, previews?.previewTargets() ?? []);
        const a = typingActivity(m, latest?.agents ?? [], { displayStream });
        if (a && !takeovers.has(a.actor.id)) {
            activities.push(colors.recolor(a));
        }
    });
    // Cursor-first pre-action events (paired with AUIT cl/1033440212): forwarded
    // immediately so liveview glides and presses BEFORE the frame changes, and
    // cancelled via `cursor_end` if a background op falls back on error.
    const forwardCursorPhase = (m, phase) => {
        const actorId = typeof m['actor_id'] === 'string' ? m['actor_id'] : '';
        const rawApp = typeof m['app_id'] === 'string' ? m['app_id'] : undefined;
        const displayStream = isDisplayStreamForCursorStart(actorId, rawApp, latestStreams, previews?.previewTargets() ?? []);
        const a = phase === 'start'
            ? cursorStartActivity(m, latest?.agents ?? [], { displayStream })
            : cursorEndActivity(m, latest?.agents ?? [], { displayStream });
        if (a && !takeovers.has(a.actor.id)) {
            activities.push(colors.recolor(a));
        }
    };
    helper.onEvent('cursor_start', (m) => forwardCursorPhase(m, 'start'));
    helper.onEvent('cursor_step', (m) => forwardCursorPhase(m, 'end'));
    helper.onEvent('cursor_end', (m) => forwardCursorPhase(m, 'end'));
    // The app lock: the set follows the agents' targets; a (re)started helper
    // holds none, so it gets the set again. Take over on a lock panel is the
    // tile's per-agent takeover for each agent there, then the app comes
    // forward for the user (as the card's "Take over myself").
    previews?.onPreviewTargets(() => appLock.sync());
    helper.onReady(() => {
        appLock.resend();
        cursorColors.resend();
    });
    helper.onEvent('fg_stage_skipped', () => {
        appLock.markFgStageSkipped();
    });
    helper.onEvent('app_lock_takeover', (m) => {
        (0, appLock_1.handleAppLockTakeover)(m, {
            agents: latest?.agents ?? [],
            takeOver,
            focusApp: (bundleId) => {
                driver.focusApp(bundleId).catch((err) => {
                    log(`[DesktopHost] could not bring the app forward for the user: ${String(err)}`);
                });
            },
            resend: () => appLock.resend(),
            log,
        });
    });
    // The focus guard (agent apps never take focus from the user): log each
    // self-activation and each restore requested for the user's app, so how
    // often it happens can be measured.
    for (const ev of ['focus_restored', 'activation_unexplained']) {
        helper.onEvent(ev, (m) => {
            const line = focusEventLine(m);
            if (line) {
                log(line);
            }
        });
    }
    const killSwitch = o.killSwitch ?? (() => (0, config_1.killSwitchEngaged)());
    const poll = () => void registration.setEnabled(!killSwitch());
    poll();
    const killTimer = setInterval(poll, config_1.KILL_SWITCH_POLL_MS);
    const preview = sender
        ? {
            open: () => sender.open(),
            answer: (id, sdp) => sender.answer(id, sdp),
            renew: (id) => sender.renew(id),
            close: (id) => sender.close(id),
            onClosed: (cb) => {
                closedListeners.add(cb);
                return () => {
                    closedListeners.delete(cb);
                };
            },
        }
        : undefined;
    let stopped = false;
    return {
        registration,
        helper,
        driver,
        preview,
        stopAgent,
        takeOver,
        handBack,
        stopAll,
        resume,
        revokeViewerDevice: (id) => viewer?.revokeDevice(id) ?? false,
        setScreenLocked: (l) => sender?.setScreenLocked(l),
        syncAppLocks: () => appLock.sync(),
        stop: async () => {
            if (stopped) {
                return;
            }
            stopped = true;
            clearInterval(killTimer);
            takeovers.clear();
            activities.clear();
            appLock.stop();
            sender?.closeAll();
            transport?.stop();
            await manager?.stop();
            await registration.dispose();
            await viewer?.dispose();
            helper.stop();
        },
    };
}
function safe(f, log) {
    try {
        f();
    }
    catch (err) {
        log(`[DesktopHost] embedder hook failed: ${String(err)}`);
    }
}
