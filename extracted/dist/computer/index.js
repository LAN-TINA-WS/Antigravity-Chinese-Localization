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
exports.actuatorGrants = exports.BUNDLED_HELPER_CONFINEMENT = exports.BUNDLED_HELPER_VERSION = exports.BUNDLED_HELPER_PROTOCOL = exports.persistedActuatorId = exports.makeActuatorId = exports.killSwitchEngaged = exports.KILL_SWITCH_FILE = exports.confinementCap = exports.clearSavedPause = void 0;
exports.evaluateComputerUseEnabled = evaluateComputerUseEnabled;
exports.computerUseEnabledAtStartup = computerUseEnabledAtStartup;
exports.computerUseSupportedHere = computerUseSupportedHere;
exports.previewSlotsAtStartup = previewSlotsAtStartup;
exports.hubTccGrants = hubTccGrants;
exports.electronHelperProbe = electronHelperProbe;
exports.windowsIdleProbe = windowsIdleProbe;
exports.idleHelperProbe = idleHelperProbe;
exports.desktopHelperPath = desktopHelperPath;
exports.windowsHubHelperArgs = windowsHubHelperArgs;
exports.desktopScriptPath = desktopScriptPath;
exports.desktopRtcPath = desktopRtcPath;
exports.previewEnabled = previewEnabled;
exports.previewSidecarInstalled = previewSidecarInstalled;
exports.previewSidecarMissing = previewSidecarMissing;
exports.configurePreviewWebRtc = configurePreviewWebRtc;
exports.remoteViewEnabled = remoteViewEnabled;
exports.computerPreview = computerPreview;
exports.onComputerConfirmationAttention = onComputerConfirmationAttention;
exports.getParkedConfirmation = getParkedConfirmation;
exports.confirmParkedOp = confirmParkedOp;
exports.appPolicies = appPolicies;
exports.computerCodeIdentity = computerCodeIdentity;
exports.appConsent = appConsent;
exports.stopAllComputerAgents = stopAllComputerAgents;
exports.stopComputerAgent = stopComputerAgent;
exports.getComputerFinalScreenshots = getComputerFinalScreenshots;
exports.dismissComputerFinalScreenshots = dismissComputerFinalScreenshots;
exports.clearConversationComputerFinalScreenshots = clearConversationComputerFinalScreenshots;
exports.openComputerFinishedApp = openComputerFinishedApp;
exports.setComputerAgentAttention = setComputerAgentAttention;
exports.syncComputerAgentAttention = syncComputerAgentAttention;
exports.hubHelperArgs = hubHelperArgs;
exports.registerComputerUse = registerComputerUse;
exports.refreshComputerHello = refreshComputerHello;
exports.refreshComputerAppLocks = refreshComputerAppLocks;
exports.refreshComputerSubFlags = refreshComputerSubFlags;
exports.onComputerUseTeardown = onComputerUseTeardown;
exports.exitComputerFgStage = exitComputerFgStage;
exports.unregisterComputerUse = unregisterComputerUse;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const electron_1 = require("electron");
const appPolicyStore_1 = require("./appPolicyStore");
const appConsent_1 = require("./appConsent");
const appPolicyHooks_1 = require("./appPolicyHooks");
const macComputerDriver_1 = require("./macComputerDriver");
const windowsComputerDriver_1 = require("./windowsComputerDriver");
const mainClient_1 = require("../actuator/mainClient");
const appChannel_1 = require("../appChannel");
const config_1 = require("../desktopHost/config");
const paths_1 = require("../paths");
const storage_1 = require("../storage");
const desktopHelper_1 = require("./desktopHelper");
const actuatorGrants_1 = require("./actuatorGrants");
const idleProbe_1 = require("./idleProbe");
const computerTray_1 = require("./computerTray");
const utils_1 = require("../utils");
const windowState_1 = require("../windowState");
const fgStage_1 = require("./fgStage");
const gate_1 = require("./gate");
const host_1 = require("../desktopHost/host");
const finalScreenshots_1 = require("../desktopHost/finalScreenshots");
const previewViewers_1 = require("./previewViewers");
const screenLock_1 = require("./screenLock");
var config_2 = require("../desktopHost/config");
Object.defineProperty(exports, "clearSavedPause", { enumerable: true, get: function () { return config_2.clearSavedPause; } });
Object.defineProperty(exports, "confinementCap", { enumerable: true, get: function () { return config_2.confinementCap; } });
Object.defineProperty(exports, "KILL_SWITCH_FILE", { enumerable: true, get: function () { return config_2.KILL_SWITCH_FILE; } });
Object.defineProperty(exports, "killSwitchEngaged", { enumerable: true, get: function () { return config_2.killSwitchEngaged; } });
Object.defineProperty(exports, "makeActuatorId", { enumerable: true, get: function () { return config_2.makeActuatorId; } });
Object.defineProperty(exports, "persistedActuatorId", { enumerable: true, get: function () { return config_2.persistedActuatorId; } });
/** The overrides computer use reads: none (no AGY_*) in a packaged app. */
function env() {
    return (0, gate_1.cuaEnv)(process.env, electron_1.app.isPackaged);
}
/**
 * Whether computer use should run for `items` (defaults to current app storage;
 * see src/computer/gate.ts): the running OS's flag (`enable-agy-hub-cua-macos`
 * / `enable-agy-hub-cua-windows`) as an override in app storage, else the
 * server flag value mendelFlagSync synced there (AGY_ENABLE_CUA=1 in an
 * unpackaged build wins). Evaluated at startup and on live app storage changes.
 */
function evaluateComputerUseEnabled(items) {
    if (!computerUseSupportedHere()) {
        return false;
    }
    return (0, gate_1.isComputerUseEnabled)(items ?? appItems(), process.env, electron_1.app.isPackaged, process.platform);
}
/**
 * Whether computer use is enabled at startup from persisted app storage
 * (delegates to {@link evaluateComputerUseEnabled}).
 */
function computerUseEnabledAtStartup() {
    return evaluateComputerUseEnabled();
}
/**
 * Whether this machine can run computer use at all, whatever the flag says:
 * - macOS 14+ (the helper's ScreenCaptureKit APIs; the build target);
 * - Windows 10+ with the helper .exe present. No Hub build ships that .exe
 *   yet, so on Windows the flag alone turns nothing on.
 */
function computerUseSupportedHere(platform = process.platform, osMajor = systemMajor(), exists = fs.existsSync) {
    switch (platform) {
        case 'darwin':
            return osMajor >= 14;
        case 'win32':
            return osMajor >= 10 && exists(desktopHelperPath(platform));
        default:
            return false;
    }
}
/** The app storage items (the startup settings), {} if unreadable. */
function appItems() {
    try {
        return new storage_1.StorageManager((0, paths_1.getAppStoragePath)()).getItemsSync();
    }
    catch (err) {
        console.error('[ComputerUse] could not read app storage:', err);
        return {};
    }
}
/**
 * Windows the live preview shows at once: `computer.maxPreviewSlots`
 * (1..12, default 6), read at startup.
 */
function previewSlotsAtStartup() {
    return (0, gate_1.resolveMaxPreviewSlots)(appItems(), process.env, electron_1.app.isPackaged);
}
/**
 * The running OS's major version (Electron): e.g. 15 on macOS 15.1, 10 on
 * Windows 10 and 11 (both are 10.0.x); 0 when unknown.
 */
function systemMajor() {
    const v = typeof process.getSystemVersion === 'function'
        ? process.getSystemVersion()
        : '';
    return Number.parseInt(v.split('.')[0] ?? '', 10) || 0;
}
/** Bundled helper constants (desktop-helper/Common.swift, Confinement.swift). */
exports.BUNDLED_HELPER_PROTOCOL = 1;
exports.BUNDLED_HELPER_VERSION = '0.2.0';
exports.BUNDLED_HELPER_CONFINEMENT = 3;
/**
 * The Hub main process's TCC grants, read without prompting: what
 * {@link idleHelperProbe} reports (the helper, the Hub's child, is charged to
 * the same responsible process, so it has the same grants). Accessibility
 * updates live; Electron caches the Screen Recording read for the Hub's
 * lifetime, so a new grant shows after a relaunch.
 */
function hubTccGrants() {
    return {
        accessibility: electron_1.systemPreferences.isTrustedAccessibilityClient(false),
        screen_recording: electron_1.systemPreferences.getMediaAccessStatus('screen') === 'granted',
    };
}
/**
 * The surface info from Electron: the main display, the Hub process's TCC
 * grants ({@link hubTccGrants}) and the bundled helper's versions. The
 * fallback for {@link idleHelperProbe} when the helper's probe fails.
 */
function electronHelperProbe() {
    const d = electron_1.screen.getPrimaryDisplay();
    const scale = d.scaleFactor || 1;
    return {
        ok: true,
        protocol_version: exports.BUNDLED_HELPER_PROTOCOL,
        helper_version: exports.BUNDLED_HELPER_VERSION,
        confinement_version: exports.BUNDLED_HELPER_CONFINEMENT,
        agent_queues: true,
        os_version: typeof process.getSystemVersion === 'function'
            ? `macOS ${process.getSystemVersion()}`
            : 'macOS',
        geometry: {
            display_id: d.id,
            width_points: d.bounds.width,
            height_points: d.bounds.height,
            width_pixels: Math.round(d.bounds.width * scale),
            height_pixels: Math.round(d.bounds.height * scale),
            scale_factor: scale,
        },
        grants: hubTccGrants(),
    };
}
/**
 * The grants the actuator's Hello last carried (actuatorGrants.ts): the
 * permission card shows these, not the Hub's own read.
 */
exports.actuatorGrants = new actuatorGrants_1.ActuatorGrants();
/**
 * What an idle Hello (the helper hasn't started) reports: the Hub's read,
 * minus a grant the helper reported missing in this run (actuatorGrants.ts).
 */
function idleGrants(since) {
    const hub = hubTccGrants();
    const g = exports.actuatorGrants.idle({
        accessibility: hub.accessibility,
        screenRecording: hub.screen_recording,
    }, since);
    return { accessibility: g.accessibility, screen_recording: g.screenRecording };
}
/**
 * The actuator Hello's surface info while the helper hasn't started
 * (idleProbe.ts): a one-shot `agy-desktop-helper probe --no-tcc` (geometry,
 * versions, the frontmost app) with both grants from the Hub main process. It
 * never makes a TCC check in a fresh process, which makes macOS list the app
 * (or re-add a deleted row) and show its alert. Screen Recording is
 * Electron's per-process cached read: the LS sees a new grant after the Hub
 * relaunches, as the card's "Relaunch to finish" says.
 */
let idleSince = 0;
const idleProbe = new idleProbe_1.IdleHelperProbe({
    probeOnce: () => {
        // The generation this probe started in: if the helper starts (and
        // reports) while it runs, its grants are stale (actuatorGrants.ts).
        idleSince = exports.actuatorGrants.generation();
        return (0, desktopHelper_1.probeHelperOnce)(desktopHelperPath(), (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged), undefined, {
            noTcc: true,
            ...((0, gate_1.isCuaBgInputEnabled)(appItems(), process.env, electron_1.app.isPackaged, (0, appChannel_1.isInsidersBuild)())
                ? { bgInput: true }
                : {}),
        });
    },
    hubGrants: () => idleGrants(idleSince),
    fallback: () => ({ ...electronHelperProbe(), grants: idleGrants(idleSince) }),
});
/**
 * The surface info on Windows while the helper hasn't started, from Electron
 * alone. It runs no helper (the Windows helper has no one-shot `probe` mode)
 * and reads no macOS TCC state (those Electron APIs don't exist on Windows).
 *
 * - Geometry is in physical pixels with scale 1, as the Windows helper
 *   reports it.
 * - Both grants are true: Windows has no per-app permission to grant for UI
 *   Automation or window capture, so there is nothing to onboard. Whether UI
 *   Automation actually works is known once the helper runs (its own probe).
 * - Advertises WINDOWS_APP_CONFINEMENT_VERSION, window_coordinates, and
 *   fg_restore for the initial idle Hello; execution-time
 *   describe({live: true}) probes the real binary and fails closed if it
 *   reports lower, missing, or invalid capabilities.
 */
function windowsIdleProbe(d, systemVersion) {
    const scale = d.scaleFactor || 1;
    const width = Math.round(d.bounds.width * scale);
    const height = Math.round(d.bounds.height * scale);
    return {
        ok: true,
        protocol_version: exports.BUNDLED_HELPER_PROTOCOL,
        helper_version: 'not-started',
        confinement_version: windowsComputerDriver_1.WINDOWS_APP_CONFINEMENT_VERSION,
        window_coordinates: 1,
        fg_restore: 1,
        os_version: systemVersion ? `Windows ${systemVersion}` : 'Windows',
        geometry: {
            display_id: d.id,
            width_points: width,
            height_points: height,
            width_pixels: width,
            height_pixels: height,
            scale_factor: 1,
        },
        grants: { accessibility: true, screen_recording: true },
    };
}
/**
 * See {@link idleProbe} (macOS) and {@link windowsIdleProbe}. Concurrent
 * calls share one probe.
 */
function idleHelperProbe() {
    if (process.platform === 'win32') {
        return Promise.resolve().then(() => windowsIdleProbe(electron_1.screen.getPrimaryDisplay(), typeof process.getSystemVersion === 'function'
            ? process.getSystemVersion()
            : ''));
    }
    return idleProbe.probe();
}
/**
 * Wires computer use into the Hub main process: the desktop host
 * (src/desktopHost: helper, Mac surface, Layer 2 on the shared main-process
 * ActuatorClient, kill switch, the Stop path, and the P3 live preview) plus
 * what needs Electron: the screen-lock watcher and the userData paths
 * (main.ts tears it down on a confirmed quit). There is no floating HUD and
 * no desktop cursor overlay: Stop lives in the Agents pane and the agent UI,
 * and the pane draws the agents' cursors on its preview. macOS, and Windows
 * with the reduced surface of windowsComputerDriver.ts (see
 * registerWindowsComputerUse); a no-op elsewhere.
 */
let host;
let unwatchScreenLock;
/** The menu bar status item's computer-use section (P0-2), when on. */
let computerTray;
/** Latest actuator state reported by `host`, re-synced if the tray starts/recreates mid-session. */
let lastHostState;
/** Monotonic host lifecycle generation; guards async callbacks once teardown starts. */
let hostGeneration = 0;
/** Generation currently draining inside `unregisterComputerUse` (purge-only). */
let teardownGeneration = 0;
/** Cached foreground stage mode flag; updated only on startup/storage change. */
let cachedFgStageMode = false;
/** Cached background AppLock pass-through flag; updated only on startup/storage change. */
let cachedBgPassthrough = true;
/** Cached permissive background CUA flag (default false); updated on startup/storage change. */
let cachedBgPermissive = false;
/** Cached foreground screen indicator flag; updated only on startup/storage change. */
let cachedFgScreenIndicator = false;
/** Cached background input flag; updated at startup and via refreshComputerSubFlags(). */
let cachedBgInput = false;
/** Cached AX diff flag; updated at startup and via refreshComputerSubFlags(). */
let cachedAxDiff = false;
/**
 * Path of the desktop helper next to the language server binary: the Swift
 * helper on macOS, `agy-desktop-helper.exe` on Windows.
 */
function desktopHelperPath(platform = process.platform) {
    const name = platform === 'win32' ? 'agy-desktop-helper.exe' : 'agy-desktop-helper';
    return electron_1.app.isPackaged
        ? path.join(process.resourcesPath, 'bin', name)
        : path.join(__dirname, '..', '..', 'bin', name);
}
/**
 * {@link hubHelperArgs} for Windows, which has no app bundle: the Hub's pid
 * and its executable.
 */
function windowsHubHelperArgs(pid, execPath) {
    return ['--hub-pid', String(pid), '--hub-path', execPath];
}
/**
 * Path of agy-desktop-script (script mode's sandboxed child), next to the
 * helper; undefined when it isn't there (supports_script stays off).
 */
function desktopScriptPath(exists = fs.existsSync) {
    const p = electron_1.app.isPackaged
        ? path.join(process.resourcesPath, 'bin', 'agy-desktop-script')
        : path.join(__dirname, '..', '..', 'bin', 'agy-desktop-script');
    return exists(p) ? p : undefined;
}
/**
 * Path of the agy-desktop-rtc sidecar (pion WebRTC, P3 d1), next to the
 * helper; AGY_DESKTOP_RTC overrides it.
 */
function desktopRtcPath(e = env()) {
    if (e.AGY_DESKTOP_RTC) {
        return e.AGY_DESKTOP_RTC;
    }
    return electron_1.app.isPackaged
        ? path.join(process.resourcesPath, 'bin', 'agy-desktop-rtc')
        : path.join(__dirname, '..', '..', 'bin', 'agy-desktop-rtc');
}
/**
 * AGY_DESKTOP_PREVIEW=0 turns the live preview (P3) off; it is on by
 * default in the Hub.
 */
function previewEnabled(e = env()) {
    return e.AGY_DESKTOP_PREVIEW !== '0';
}
/**
 * Whether the agy-desktop-rtc sidecar is at `rtcPath`. A checkout run
 * without scripts/install_desktop_rtc.sh has none: the host then starts
 * without the preview, logged here once, instead of every pane open failing
 * with a spawn ENOENT.
 */
function previewSidecarInstalled(rtcPath, exists = fs.existsSync, log = (m) => console.warn(m)) {
    if (exists(rtcPath)) {
        return true;
    }
    log(`[ComputerUse] live preview unavailable: no agy-desktop-rtc at ${rtcPath} (scripts/install_desktop_rtc.sh installs it)`);
    return false;
}
/** Set when the preview is on but its sidecar isn't installed. */
let rtcMissing = false;
/** Whether the preview is off because agy-desktop-rtc isn't installed. */
function previewSidecarMissing() {
    return rtcMissing;
}
/**
 * Tracks local Hub UI windows (for Stop IPC on macOS and Windows) and, on
 * macOS with the preview on, lets them reach the desktop host over loopback
 * WebRTC; see previewViewers.ts. Call before the app is ready.
 */
function configurePreviewWebRtc(lsPort, e = env()) {
    (0, previewViewers_1.configurePreviewWebRtc)(previewEnabled(e), lsPort);
}
/**
 * AGY_DESKTOP_REMOTE_VIEW=1 turns remote viewing (P3-2, paired devices via
 * the LS) on; it is off by default and needs the preview.
 */
function remoteViewEnabled(e = env()) {
    return e.AGY_DESKTOP_REMOTE_VIEW === '1' && previewEnabled(e);
}
/** The live preview for the renderer's computer pane, if running. */
function computerPreview() {
    return host?.preview;
}
const confirmationAttention = new Set();
/**
 * P0-1B: an agent starts or stops waiting on the confirmation card (e.g.
 * for the menu bar status item's needs_confirmation). Returns an unsubscribe.
 */
function onComputerConfirmationAttention(cb) {
    confirmationAttention.add(cb);
    return () => confirmationAttention.delete(cb);
}
/**
 * P0-1B: the parked op with this display id, as the Hub UI's card shows it
 * (marks it shown to `viewer`); undefined when unknown, expired or gone, or
 * while computer use isn't running.
 */
function getParkedConfirmation(displayId, viewer) {
    return host?.registration.confirmations.get(displayId, viewer);
}
/** P0-1B: records the user's choice on the card (see ParkedOpStore.record). */
function confirmParkedOp(displayId, choice, viewer) {
    const c = host?.registration.confirmations;
    return c
        ? c.record(displayId, choice, viewer)
        : { ok: false, reason: 'unavailable' };
}
let appPolicyStore;
let unwatchAppPolicies;
/**
 * P0-1A: the persistent app permissions (Hub main is the only writer). Made
 * on first use; safeStorage (the Keychain) is touched only when the policy
 * file exists and is read, or on the first write.
 */
function appPolicies() {
    if (!appPolicyStore) {
        const userData = electron_1.app.getPath('userData');
        appPolicyStore = new appPolicyStore_1.AppPolicyStore({
            file: path.join(userData, 'computer_app_policies.json'),
            keyFile: path.join(userData, 'computer_app_policies.key'),
            keyWrap: () => ({
                available: () => electron_1.safeStorage.isEncryptionAvailable(),
                encrypt: (b) => electron_1.safeStorage.encryptString(b.toString('base64')),
                decrypt: (b) => Buffer.from(electron_1.safeStorage.decryptString(b), 'base64'),
            }),
            log: (m) => console.log(m),
        });
    }
    return appPolicyStore;
}
/**
 * P0-1A H2: an app's signing identity through the helper's code_identity
 * (read-only; may start the helper). Undefined while computer use is off or
 * when no app matches.
 */
async function computerCodeIdentity(appKey, o = {}) {
    // The Windows helper has no code_identity: no identity, so no consent
    // card or app policy can name an app there.
    const d = host?.driver;
    return d instanceof macComputerDriver_1.MacComputerSurfaceDriver
        ? d.codeIdentity(appKey, o)
        : undefined;
}
let appConsentInstance;
/** P0-1A H2: the consent card's tokens (see appConsent.ts). */
function appConsent() {
    appConsentInstance ?? (appConsentInstance = new appConsent_1.AppConsent({
        identity: computerCodeIdentity,
        store: appPolicies,
        log: (m) => console.log(m),
    }));
    return appConsentInstance;
}
/**
 * The user's Stop all from the Hub UI: the same host path as the live
 * preview's `stopAll` viewer message, so it works without a preview session.
 * A no-op while computer use isn't running.
 */
async function stopAllComputerAgents(detail) {
    await host?.stopAll(detail, 'pane');
}
/**
 * The user stopped one agent from the Hub UI: the same host path as the live
 * preview's `stopAgent` viewer message. A no-op while computer use isn't
 * running.
 */
function stopComputerAgent(actorId) {
    host?.stopAgent(actorId);
}
/** Retained post-control final screenshots for `rootConversationId` (newest first). */
function getComputerFinalScreenshots(rootConversationId) {
    return host?.getFinalScreenshots(rootConversationId) ?? [];
}
/** Dismisses one finished app or all finished screenshots for `rootConversationId`. */
function dismissComputerFinalScreenshots(rootConversationId, bundleId) {
    host?.dismissFinalScreenshots(rootConversationId, bundleId);
}
/** Purges all retained final screenshots for a closed/deleted conversation. */
function clearConversationComputerFinalScreenshots(rootConversationId) {
    host?.clearConversationFinalScreenshots(rootConversationId);
}
/**
 * Brings a finished, non-denied, already-running app controlled in
 * `rootConversationId` to the front (never launches arbitrary apps).
 */
async function openComputerFinishedApp(rootConversationId, bundleId) {
    if (!host) {
        return { ok: false, reason: 'unavailable' };
    }
    return host.openFinishedApp(rootConversationId, bundleId);
}
/**
 * An agent starts or stops waiting on the user (a permission or confirmation
 * card), for the menu bar status item (P0-2): it sorts first, the title
 * shows `⚠ N`, and a native notification fires if no Hub window is focused.
 * A no-op while the status item is off. The actuator's parked
 * confirmations (P0-1B) set needs_confirmation here; the renderer's cards
 * sync theirs through syncComputerAgentAttention.
 */
function setComputerAgentAttention(actorId, kind) {
    computerTray?.controller.setAttention(actorId, kind);
}
/**
 * A Hub UI renderer's whole attention snapshot (preload
 * `agyComputerPreview.syncAgentAttention`, validated by permissionsIpc.ts):
 * the actors (subagent cascade ids) whose permission or confirmation card is
 * up. `source` names the renderer; null drops it (reload, destroyed). Actors
 * the actuator hasn't seen yet are listed pending. A no-op while the status
 * item is off.
 */
function syncComputerAgentAttention(source, snapshot) {
    computerTray?.controller.syncAttention(source, snapshot);
}
/**
 * Computer use on Windows: the helper and Layer 2 only, with the reduced
 * surface of windowsComputerDriver.ts. Only with the helper .exe present.
 *
 * None of the macOS features is passed to the host: no live preview (so no
 * RTC sidecar), remote view, script mode, status item, sensitive-action
 * confirmation, app policies, background input, AX diffs or screen-lock
 * watch. The Windows helper has none of them, and the host refuses to start
 * on Windows if given one.
 */
function registerWindowsComputerUse(opts) {
    if (!computerUseSupportedHere('win32')) {
        return;
    }
    try {
        const userData = electron_1.app.getPath('userData');
        // No Stop outlives its turn: drop one an older Hub saved.
        (0, config_1.clearSavedPause)(path.join(userData, 'desktop_pause.json'));
        const e = env();
        host = (0, host_1.startDesktopHost)({
            platform: 'win32',
            client: opts.client ?? (0, mainClient_1.getMainActuatorClient)(),
            clientName: opts.client ? 'custom' : 'hub-main',
            helperPath: desktopHelperPath('win32'),
            // The helper is told which process and install path are the Hub's.
            helperArgs: windowsHubHelperArgs(process.pid, process.execPath),
            // Packaged: the Windows allowlist only (gate.ts; no AGY_*).
            helperEnv: (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged, 'win32'),
            // The helper starts with the first desktop request, not here.
            idleProbe: idleHelperProbe,
            killSwitch: () => (0, config_1.killSwitchEngaged)(e),
            maxConfinementVersion: () => (0, config_1.confinementCap)(e),
            actuatorId: (0, config_1.persistedActuatorId)(path.join(userData, 'desktop_endpoint_id')),
            // Live preview and `computer-preview:get-active*` IPC stay off on
            // Windows, so do not push preview active-agent broadcasts here.
            log: (m) => console.log(m),
        });
    }
    catch (err) {
        // Never let computer use break Hub startup.
        console.error('[ComputerUse] failed to register:', err);
    }
}
/**
 * Registers computer use with the main-process ActuatorClient (by default
 * `getMainActuatorClient()`), which owns the LS connection (port changes,
 * reconnects). Safe to call repeatedly.
 */
/**
 * The helper args that name this Hub: its pid and its app bundle (packaged:
 * Antigravity.app; dev: node_modules/electron/dist/Electron.app). The helper
 * refuses every input and read on them (isHub), the only barrier between an
 * agent and the Hub's own consent / confirmation cards.
 */
function hubHelperArgs(pid = process.pid, execPath = process.execPath) {
    const args = ['--hub-pid', String(pid)];
    const m = /^(.*?\.app)\/Contents\//.exec(execPath);
    if (m) {
        args.push('--hub-path', m[1]);
    }
    return args;
}
function registerComputerUse(opts = {}) {
    if (host) {
        return;
    }
    if (process.platform === 'win32') {
        registerWindowsComputerUse(opts);
        return;
    }
    if (process.platform !== 'darwin') {
        return;
    }
    try {
        const userData = electron_1.app.getPath('userData');
        // No Stop outlives its turn: drop one an older Hub saved.
        (0, config_1.clearSavedPause)(path.join(userData, 'desktop_pause.json'));
        const e = env();
        const rtcPath = desktopRtcPath(e);
        // previewEnabled() alone still gates the viewer allowlist and the pane's
        // agents-active pushes, so the pane auto-opens and can say why.
        const preview = previewEnabled(e) && previewSidecarInstalled(rtcPath);
        rtcMissing = previewEnabled(e) && !preview;
        // The status item (P0-2; default on for Insiders): created before the
        // host so the first state (the lease starting) already reaches it.
        const items = appItems();
        const insiders = (0, appChannel_1.isInsidersBuild)();
        cachedFgStageMode = (0, gate_1.isCuaFgStageModeEnabled)(items, process.env, electron_1.app.isPackaged);
        cachedBgPassthrough = (0, gate_1.isCuaBgPassthroughEnabled)(items, process.env, electron_1.app.isPackaged);
        cachedBgPermissive = (0, gate_1.isCuaBgPermissiveEnabled)(items, process.env, electron_1.app.isPackaged);
        cachedFgScreenIndicator = (0, gate_1.isCuaFgScreenIndicatorEnabled)(items, process.env, electron_1.app.isPackaged);
        cachedBgInput = (0, gate_1.isCuaBgInputEnabled)(items, process.env, electron_1.app.isPackaged, insiders);
        cachedAxDiff = (0, gate_1.isCuaAxDiffEnabled)(items, process.env, electron_1.app.isPackaged, insiders);
        if ((0, gate_1.isCuaTrayEnabled)(items, process.env, electron_1.app.isPackaged, insiders)) {
            computerTray = (0, computerTray_1.startComputerTray)({
                host: () => host,
                stopAllShortcut: (0, gate_1.stopAllShortcut)(items),
                mainOwnsConfirmations: true,
                log: (m) => console.log(m),
            });
        }
        const activeGeneration = ++hostGeneration;
        const started = (0, host_1.startDesktopHost)({
            client: opts.client ?? (0, mainClient_1.getMainActuatorClient)(),
            clientName: opts.client ? 'custom' : 'hub-main',
            helperPath: desktopHelperPath(),
            helperArgs: hubHelperArgs(),
            // Packaged: PATH, HOME, TMPDIR and LANG only (no AGY_*, DYLD_*).
            helperEnv: (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged),
            // Script mode when the sandboxed child ships next to the helper.
            scriptPath: desktopScriptPath(),
            // The helper starts with the first desktop request, not here.
            idleProbe: idleHelperProbe,
            onHelperGrants: (g) => exports.actuatorGrants.noteLive(g),
            killSwitch: () => (0, config_1.killSwitchEngaged)(e),
            maxConfinementVersion: () => (0, config_1.confinementCap)(e),
            actuatorId: (0, config_1.persistedActuatorId)(path.join(userData, 'desktop_endpoint_id')),
            preview: preview
                ? { rtcPath, maxSlots: previewSlotsAtStartup() }
                : undefined,
            // Remote viewing needs the preview (startDesktopHost throws without).
            remoteView: preview && remoteViewEnabled(e)
                ? {
                    desktopLabel: electron_1.app.getName(),
                    pairingFile: path.join(userData, 'desktop_view_pairings.json'),
                }
                : undefined,
            // P0-1B: sensitive-action confirmation, on with computer use (the CUA
            // flag); the Hub UI's card reads and answers it over the preload bridge.
            confirmation: {
                onAttention: (actorId, waiting) => {
                    // The menu bar status item (P0-2): the agent sorts first under
                    // needs_confirmation while its card is up.
                    setComputerAgentAttention(actorId, waiting ? 'needs_confirmation' : null);
                    for (const l of confirmationAttention) {
                        try {
                            l(actorId, waiting);
                        }
                        catch (_e) {
                            // A listener's failure never affects the actuator.
                        }
                    }
                },
            },
            onStopAll: (ev) => {
                if (activeGeneration !== hostGeneration) {
                    return;
                }
                (0, previewViewers_1.notifyPreviewStopAll)(ev);
            },
            onFinalScreenshots: (update) => {
                const isTeardownPurge = host === undefined &&
                    activeGeneration === teardownGeneration &&
                    update.screenshots.length === 0 &&
                    update.allowedBundleIds === undefined;
                if (activeGeneration !== hostGeneration && !isTeardownPurge) {
                    return;
                }
                (0, previewViewers_1.notifyPreviewFinalScreenshots)(update);
            },
            // Background input (SkyLightBridge), default on for Insiders;
            // Mendel / override toggles refresh cachedBgInput + re-send Hello.
            bgInput: {
                enabled: () => cachedBgInput,
            },
            // P0-3B: AX snapshot diffs, default on for Insiders;
            // Mendel / override toggles refresh cachedAxDiff + re-send Hello.
            axDiff: {
                enabled: () => cachedAxDiff,
            },
            // Side-by-side foreground stage mode (default off; refreshed via refreshComputerAppLocks).
            fgStage: {
                enabled: () => cachedFgStageMode,
                controller: (fgStageController = (0, fgStage_1.createHubFgStageController)({
                    getTargetWindow: () => (0, utils_1.getLastFocusedLocalHubWindow)() ?? (0, utils_1.getHubWindows)()[0],
                    getPrimaryWorkArea: () => electron_1.screen.getPrimaryDisplay().workArea,
                    setTransientBounds: (win, active) => (0, windowState_1.setTransientWindowBoundsActive)(win, active),
                })),
            },
            // Full-screen perimeter glow + HUD banner during foreground control
            // (default off; refreshed via refreshComputerAppLocks).
            fgScreenIndicator: {
                enabled: () => cachedFgScreenIndicator,
            },
            // Background AppLock pass-through (default on; Mendel / override toggle
            // re-syncs live locks via refreshComputerAppLocks, which refreshes cachedBgPassthrough).
            bgPassthrough: {
                enabled: () => cachedBgPassthrough,
            },
            // Permissive background CUA (default off; refreshed live on Mendel / override changes).
            bgPermissive: {
                enabled: () => cachedBgPermissive,
            },
            // P0-1A: the user's persistent app policies. Read at the Hello only
            // while confirmation is on; a user with no policy file never touches
            // the Keychain.
            appPolicy: (0, appPolicyHooks_1.appPolicyHooks)({
                store: appPolicies,
                codeIdentity: computerCodeIdentity,
                onRevoked: () => host?.registration.onAppPoliciesChanged(),
                log: (m) => console.log(m),
            }),
            onState: (s) => {
                if (activeGeneration !== hostGeneration) {
                    return;
                }
                lastHostState = s;
                const active = s.agents.filter((a) => !a.stopped);
                (0, previewViewers_1.setPreviewAgentsActive)(s.agentActive && !s.paused);
                (0, previewViewers_1.setPreviewActiveAgents)(active.map((a) => a.actor.id));
                (0, previewViewers_1.setPreviewActiveAgentScopes)(active.map((a) => ({
                    actorId: a.actor.id,
                    rootConversationId: a.rootConversationId,
                })));
                computerTray?.controller.update(s);
            },
            log: (m) => console.log(m),
        });
        host = started;
        if (fs.existsSync(path.join(userData, 'computer_app_policies.json'))) {
            started.syncFinalScreenshotPolicies();
        }
        // P0-1A live revocation: any policy change re-sends the Hello at once and
        // syncs final-screenshot 'never' revocations and 'never' -> allow lifts.
        unwatchAppPolicies = appPolicies().onChange(() => {
            started.registration.onAppPoliciesChanged();
            started.syncFinalScreenshotPolicies();
        });
        // The Agents pane says agents wait for an unlock instead of "idle".
        unwatchScreenLock = (0, screenLock_1.watchScreenLock)(electron_1.powerMonitor, (l) => started.setScreenLocked(l));
        // main.ts's confirmed-quit path calls unregisterComputerUse() (rt P3-21):
        // a bare 'before-quit' hook would run before the Cmd+Q confirmation, so
        // Cancel would leave computer use torn down.
    }
    catch (err) {
        if (!host) {
            computerTray?.dispose();
            computerTray = undefined;
        }
        // Never let computer use break Hub startup.
        console.error('[ComputerUse] failed to register:', err);
    }
}
/**
 * Re-sends the computer actuator's Hello, e.g. after a TCC grant changed, so
 * the LS sees the new permission state at once. A no-op while computer use is
 * off.
 */
async function refreshComputerHello() {
    await host?.registration.refreshHello();
}
/**
 * Re-syncs helper AppLock / stage / indicator state after a live Mendel flag
 * or custom flag override change. A no-op while computer use is off.
 */
function refreshComputerAppLocks() {
    const items = appItems();
    cachedFgStageMode = (0, gate_1.isCuaFgStageModeEnabled)(items, process.env, electron_1.app.isPackaged);
    cachedBgPassthrough = (0, gate_1.isCuaBgPassthroughEnabled)(items, process.env, electron_1.app.isPackaged);
    cachedBgPermissive = (0, gate_1.isCuaBgPermissiveEnabled)(items, process.env, electron_1.app.isPackaged);
    cachedFgScreenIndicator = (0, gate_1.isCuaFgScreenIndicatorEnabled)(items, process.env, electron_1.app.isPackaged);
    host?.syncAppLocks();
}
/**
 * Re-reads CUA sub-flags (`enable-agy-hub-cua-tray`,
 * `enable-agy-hub-cua-bg-input`, and `enable-agy-hub-cua-ax-diff`) after Mendel
 * or Developer Settings storage changes: disposes/recreates the tray section and
 * re-sends `ComputerHello` when `bg-input` or `ax-diff` changed so server kill
 * switches apply live without waiting for a restart.
 */
function refreshComputerSubFlags() {
    const items = appItems();
    const insiders = (0, appChannel_1.isInsidersBuild)();
    const trayOn = (0, gate_1.isCuaTrayEnabled)(items, process.env, electron_1.app.isPackaged, insiders);
    if (!trayOn && computerTray) {
        computerTray.dispose();
        computerTray = undefined;
    }
    else if (trayOn && !computerTray && host && process.platform === 'darwin') {
        computerTray = (0, computerTray_1.startComputerTray)({
            host: () => host,
            stopAllShortcut: (0, gate_1.stopAllShortcut)(items),
            mainOwnsConfirmations: true,
            log: (m) => console.log(m),
        });
        if (lastHostState) {
            computerTray.controller.update(lastHostState);
        }
    }
    const nextBgInput = (0, gate_1.isCuaBgInputEnabled)(items, process.env, electron_1.app.isPackaged, insiders);
    const nextAxDiff = (0, gate_1.isCuaAxDiffEnabled)(items, process.env, electron_1.app.isPackaged, insiders);
    if (nextBgInput === cachedBgInput && nextAxDiff === cachedAxDiff) {
        return;
    }
    cachedBgInput = nextBgInput;
    cachedAxDiff = nextAxDiff;
    void refreshComputerHello();
}
/** Callbacks run by {@link unregisterComputerUse}. */
const teardownHooks = new Set();
/**
 * Runs `cb` on computer use's teardown: main.ts's confirmed quit
 * ({@link unregisterComputerUse}), never before the Cmd+Q confirmation (a
 * bare 'before-quit' hook would, so Cancel would still tear it down; rt
 * P3-21). E.g. the permission guide closes here. Returns an unsubscribe
 * function.
 */
function onComputerUseTeardown(cb) {
    teardownHooks.add(cb);
    return () => {
        teardownHooks.delete(cb);
    };
}
/** Active Stage Mode controller for synchronous exit before quit flush. */
let fgStageController;
/**
 * Synchronously exits Stage Mode and restores any staged Hub bounds before
 * window-state flush or teardown runs.
 */
function exitComputerFgStage() {
    fgStageController?.exit();
}
/**
 * Unsubscribes (GOING_AWAY), stops the host and runs the teardown hooks
 * ({@link onComputerUseTeardown}).
 */
async function unregisterComputerUse() {
    exitComputerFgStage();
    fgStageController = undefined;
    const h = host;
    const stoppingGeneration = h && hostGeneration > 0 ? hostGeneration : 0;
    host = undefined;
    hostGeneration++;
    if (h) {
        // Push a cross-conversation purge to live (`!isDestroyed()`) registered
        // viewers before tearing down subscriptions (also clearing fallback-only
        // renderer frames), and permit `h.stop()`'s synchronous per-conversation
        // `clearAll()` empty purges while keeping non-empty & state updates fenced.
        (0, previewViewers_1.notifyPreviewFinalScreenshots)({
            rootConversationId: finalScreenshots_1.FINAL_SCREENSHOTS_ALL_ROOTS,
            screenshots: [],
            purgeAll: true,
        });
    }
    for (const cb of [...teardownHooks]) {
        try {
            cb();
        }
        catch (err) {
            console.error('[ComputerUse] teardown hook failed:', err);
        }
    }
    unwatchScreenLock?.();
    unwatchScreenLock = undefined;
    computerTray?.dispose();
    computerTray = undefined;
    lastHostState = undefined;
    unwatchAppPolicies?.();
    unwatchAppPolicies = undefined;
    cachedFgStageMode = false;
    cachedBgPassthrough = true;
    cachedBgPermissive = false;
    cachedFgScreenIndicator = false;
    cachedBgInput = false;
    cachedAxDiff = false;
    rtcMissing = false;
    (0, previewViewers_1.setPreviewAgentsActive)(false);
    (0, previewViewers_1.setPreviewActiveAgents)([]);
    (0, previewViewers_1.setPreviewActiveAgentScopes)([]);
    if (h) {
        teardownGeneration = stoppingGeneration;
        try {
            await h.stop();
        }
        finally {
            if (teardownGeneration === stoppingGeneration) {
                teardownGeneration = 0;
            }
        }
    }
}
