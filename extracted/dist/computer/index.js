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
exports.hubTccGrants = hubTccGrants;
exports.electronHelperProbe = electronHelperProbe;
exports.windowsIdleProbe = windowsIdleProbe;
exports.idleHelperProbe = idleHelperProbe;
exports.isComputerTrayActive = isComputerTrayActive;
exports.onComputerTrayActiveChanged = onComputerTrayActiveChanged;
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
exports.getComputerAppIcon = getComputerAppIcon;
exports.appConsent = appConsent;
exports.stopAllComputerAgents = stopAllComputerAgents;
exports.stopComputerAgent = stopComputerAgent;
exports.getComputerFinalScreenshots = getComputerFinalScreenshots;
exports.dismissComputerFinalScreenshots = dismissComputerFinalScreenshots;
exports.clearConversationComputerFinalScreenshots = clearConversationComputerFinalScreenshots;
exports.resetComputerBrowserDeniedState = resetComputerBrowserDeniedState;
exports.openComputerFinishedApp = openComputerFinishedApp;
exports.setComputerAgentAttention = setComputerAgentAttention;
exports.syncComputerAgentAttention = syncComputerAgentAttention;
exports.hubHelperArgs = hubHelperArgs;
exports.computerPermissionsIpcDeps = computerPermissionsIpcDeps;
exports.registerComputerUse = registerComputerUse;
exports.refreshComputerHello = refreshComputerHello;
exports.onComputerUseTeardown = onComputerUseTeardown;
exports.focusHubStageWindow = focusHubStageWindow;
exports.isComputerFgStageActiveForWindow = isComputerFgStageActiveForWindow;
exports.isComputerFgStageSplitHeldForWindow = isComputerFgStageSplitHeldForWindow;
exports.getComputerFgStageStateForWindow = getComputerFgStageStateForWindow;
exports.exitComputerFgStageSplitForWindow = exitComputerFgStageSplitForWindow;
exports.exitComputerFgStage = exitComputerFgStage;
exports.unregisterComputerUse = unregisterComputerUse;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const electron_1 = require("electron");
const appPolicyStore_1 = require("./appPolicyStore");
const appConsent_1 = require("./appConsent");
const appIconCache_1 = require("./appIconCache");
const appPolicyHooks_1 = require("./appPolicyHooks");
const mainClient_1 = require("../actuator/mainClient");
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
const hubWindowSpace_1 = require("./hubWindowSpace");
const scriptJailRunner_1 = require("./scriptJailRunner");
const gate_1 = require("./gate");
const host_1 = require("../desktopHost/host");
const finalScreenshots_1 = require("../desktopHost/finalScreenshots");
const previewViewers_1 = require("./previewViewers");
const browserDeniedNotice_1 = require("./browserDeniedNotice");
const permissionGuide_1 = require("./permissionGuide");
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
        return (0, desktopHelper_1.probeHelperOnce)(desktopHelperPath(), (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged), undefined, { noTcc: true, bgInput: true });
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
 * - Advertises WINDOWS_APP_CONFINEMENT_VERSION, sensitive_gate,
 *   window_coordinates, foreground_step, fg_restore, drag_waypoints,
 *   extended_window_pointer, unsupported_reasons, and background PostMessageW
 *   capabilities for the initial idle Hello; execution-time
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
        confinement_version: exports.BUNDLED_HELPER_CONFINEMENT,
        sensitive_gate: 1,
        window_coordinates: 1,
        foreground_step: 1,
        fg_restore: 1,
        drag_waypoints: 1,
        extended_window_pointer: 1,
        unsupported_reasons: 1,
        bg_keys: 'ok',
        bg_type: 'ok',
        bg_window_pointer: 'ok',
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
    return (platformHostAdapterFor(process.platform)?.idleProbe?.() ?? idleProbe.probe());
}
/**
 * Wires computer use into the Hub main process: the desktop host
 * (src/desktopHost: helper, Mac surface, Layer 2 on the shared main-process
 * ActuatorClient, kill switch, the Stop path, and the P3 live preview) plus
 * what needs Electron: the screen-lock watcher and the userData paths
 * (main.ts tears it down on a confirmed quit). There is no floating HUD and
 * no desktop cursor overlay: Stop lives in the Agents pane and the agent UI,
 * and the pane draws the agents' cursors on its preview. macOS and Windows via
 * {@link PlatformHostAdapter}; a no-op elsewhere.
 */
let host;
let unwatchScreenLock;
/** The menu bar status item's computer-use section (P0-2), when on. */
let computerTray;
/** Listeners notified whenever {@link computerTray} starts or is cleared. */
const computerTrayActiveListeners = new Set();
function setComputerTray(next) {
    const prevActive = computerTray !== undefined;
    computerTray = next;
    const nextActive = next !== undefined;
    if (prevActive === nextActive) {
        return;
    }
    for (const cb of [...computerTrayActiveListeners]) {
        try {
            cb(nextActive);
        }
        catch (err) {
            console.error('[ComputerUse] tray state listener failed:', err);
        }
    }
}
function clearComputerTray() {
    const prev = computerTray;
    try {
        prev?.dispose();
    }
    finally {
        setComputerTray(undefined);
    }
}
/** Whether the computer-use tray section is currently active. */
function isComputerTrayActive() {
    return computerTray !== undefined;
}
/** Subscribes to transitions of {@link isComputerTrayActive}. */
function onComputerTrayActiveChanged(cb) {
    computerTrayActiveListeners.add(cb);
    return () => {
        computerTrayActiveListeners.delete(cb);
    };
}
/** Monotonic host lifecycle generation; guards async callbacks once teardown starts. */
let hostGeneration = 0;
/** Generation currently draining inside `unregisterComputerUse` (purge-only). */
let teardownGeneration = 0;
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
function desktopRtcPath(e = env(), platform = process.platform) {
    if (e.AGY_DESKTOP_RTC) {
        return e.AGY_DESKTOP_RTC;
    }
    const name = platform === 'win32' ? 'agy-desktop-rtc.exe' : 'agy-desktop-rtc';
    return electron_1.app.isPackaged
        ? path.join(process.resourcesPath, 'bin', name)
        : path.join(__dirname, '..', '..', 'bin', name);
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
 * Tracks local Hub UI windows (for Stop IPC on macOS and Windows) and, when
 * the preview is on, lets them reach the desktop host over loopback WebRTC;
 * see previewViewers.ts. Call before the app is ready.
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
function canReadComputerCodeIdentity() {
    return host?.driver.supportsCodeIdentity === true;
}
function canReadComputerAppIcon() {
    return Boolean(host?.driver);
}
function rawComputerAppIconIdentity(appKey, o = {}) {
    return host?.driver
        ? host.driver.appIcon(appKey, o)
        : Promise.resolve(undefined);
}
let appIconCacheInstance;
function appIconCache() {
    appIconCacheInstance ?? (appIconCacheInstance = new appIconCache_1.AppIconCache({
        identity: rawComputerAppIconIdentity,
        isEnabled: canReadComputerAppIcon,
        onlyIfRunning: true,
    }));
    return appIconCacheInstance;
}
/**
 * P0-1A H2: an app's signing identity through the helper's code_identity
 * (read-only; may start the helper). Never cached: always queries the helper,
 * observing the reply solely to warm or invalidate the display icon cache.
 * Undefined while computer use is off, on platforms without code_identity, or
 * when no app matches.
 */
async function computerCodeIdentity(appKey, o = {}) {
    // The Windows helper has no code_identity: no identity, so no consent
    // card or app policy can name an app there.
    if (!canReadComputerCodeIdentity()) {
        return undefined;
    }
    return appIconCache().readIdentity(appKey, o);
}
/**
 * Read-only cached verified display icon for `bundleId` (uses
 * `onlyIfRunning: true` and a non-killing soft timeout on a cache miss so it
 * never cold-spawns the helper or triggers a TCC check, never launches the app,
 * and never prompts). Returns null cleanly for invalid, denied, or unverified
 * apps, while the helper is not yet running, while computer use is off, or on
 * platforms without a display-icon helper op.
 */
async function getComputerAppIcon(bundleId) {
    if (!canReadComputerAppIcon()) {
        return null;
    }
    return appIconCache().get(bundleId);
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
    browserDeniedDeduper.forgetConversation(rootConversationId);
    host?.clearConversationFinalScreenshots(rootConversationId);
}
const browserDeniedDeduper = new browserDeniedNotice_1.BrowserDeniedDeduper();
/**
 * Clears per-conversation browser-denied dedupe state (called on LS exit,
 * LS port change, CUA teardown, and app quit).
 */
function resetComputerBrowserDeniedState() {
    browserDeniedDeduper.reset();
}
function handleMacBrowserDenied(activeGeneration, event) {
    if (activeGeneration !== hostGeneration) {
        return;
    }
    if (browserDeniedDeduper.tryRecordCurrentTurn(event.rootConversationId)) {
        (0, previewViewers_1.notifyPreviewBrowserDenied)(event);
    }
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
function notifyConfirmationAttention(actorId, waiting) {
    // The menu bar status item (P0-2): the agent sorts first under
    // needs_confirmation while its card is up (no-op when tray is off).
    setComputerAgentAttention(actorId, waiting ? 'needs_confirmation' : null);
    for (const l of confirmationAttention) {
        try {
            l(actorId, waiting);
        }
        catch (_e) {
            // A listener's failure never affects the actuator.
        }
    }
}
function existingHelperPath() {
    const p = desktopHelperPath('darwin');
    return fs.existsSync(p) ? p : undefined;
}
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
const macHostAdapter = {
    platform: 'darwin',
    helperArgs: hubHelperArgs,
    idleProbe: () => idleProbe.probe(),
    scriptPath: () => desktopScriptPath(),
    resolvePreview(e, items, userData) {
        // previewEnabled() alone still gates the viewer allowlist and the pane's
        // agents-active pushes, so the pane auto-opens and can say why.
        if (!previewEnabled(e)) {
            return { rtcMissing: false };
        }
        const rtcPath = desktopRtcPath(e, 'darwin');
        if (!previewSidecarInstalled(rtcPath)) {
            return { rtcMissing: true };
        }
        return {
            preview: {
                rtcPath,
                maxSlots: (0, gate_1.resolveMaxPreviewSlots)(items, process.env, electron_1.app.isPackaged),
            },
            rtcMissing: false,
            // Remote viewing needs the preview (startDesktopHost throws without).
            ...(remoteViewEnabled(e)
                ? {
                    remoteView: {
                        desktopLabel: electron_1.app.getName(),
                        pairingFile: path.join(userData, 'desktop_view_pairings.json'),
                    },
                }
                : {}),
        };
    },
    onHelperGrants: (g) => exports.actuatorGrants.noteLive(g),
    bgPermissive: true,
    browserDeniedNotices: true,
    appPolicies: true,
    permissionsIpcDeps: () => ({
        onboarding: {
            readGrants: () => {
                const g = hubTccGrants();
                return {
                    accessibility: g.accessibility,
                    screenRecording: g.screen_recording,
                };
            },
            createGuide: () => {
                let unsub;
                const guide = new permissionGuide_1.PermissionGuide({
                    helperPath: existingHelperPath,
                    app: () => (0, permissionGuide_1.resolveGuideApp)(process.execPath, electron_1.app.isPackaged),
                    fallbackName: () => electron_1.app.getName(),
                    env: () => (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged, 'darwin'),
                    // The confirmed quit / computer-use teardown only (not 'before-quit',
                    // which runs before the Cmd+Q confirmation, so Cancel would close
                    // the guide too). PermissionGuide calls onQuit once synchronously.
                    onQuit: (cb) => {
                        unsub = onComputerUseTeardown(cb);
                    },
                });
                return {
                    guide,
                    dispose: () => {
                        unsub?.();
                        unsub = undefined;
                    },
                };
            },
        },
        includeAppPolicies: true,
    }),
};
/**
 * Windows host wiring: wires lazy `scriptJail`-backed `scriptRunner` (dark
 * until L1 flips Windows `supportsScript` and `scriptOffered()`). Remote view,
 * `scriptPath` (`agy-desktop-script`), app policies, and `bgPermissive` remain
 * macOS-only (refused by `startDesktopHost` on Windows), along with
 * browser-denied notices and TCC onboarding.
 */
const windowsHostAdapter = {
    platform: 'win32',
    helperArgs: windowsHubHelperArgs,
    idleProbe: () => Promise.resolve().then(() => windowsIdleProbe(electron_1.screen.getPrimaryDisplay(), typeof process.getSystemVersion === 'function'
        ? process.getSystemVersion()
        : '')),
    // Lazy Electron scriptJail runner (no startup warm; dark until L1 flips
    // Windows supportsScript and scriptOffered()).
    scriptRunner: ({ onSandboxFailed }) => (0, scriptJailRunner_1.createScriptJailRunner)({
        log: (m) => console.log(m),
        onSandboxFailed,
    }),
    resolvePreview(e, items) {
        // Windows local preview streams exclusively over MessagePort + WebCodecs;
        // omit rtcPath so a skewed renderer can never spawn agy-desktop-rtc or
        // trigger the Windows Firewall modal.
        if (!previewEnabled(e)) {
            return { rtcMissing: false };
        }
        return {
            preview: {
                localPort: true,
                maxSlots: (0, gate_1.resolveMaxPreviewSlots)(items, process.env, electron_1.app.isPackaged),
            },
            rtcMissing: false,
        };
    },
    focusOnAttention: true,
    raiseWindow: computerTray_1.windowsRaiseHubWindow,
    bgPermissive: false,
    browserDeniedNotices: false,
    appPolicies: false,
    permissionsIpcDeps: () => ({}),
};
function platformHostAdapterFor(platform) {
    switch (platform) {
        case 'darwin':
            return macHostAdapter;
        case 'win32':
            return windowsHostAdapter;
        default:
            return undefined;
    }
}
/**
 * Platform-specific dependencies for `registerComputerPermissionsIpc`.
 * Side-effect-free (safe to call before {@link registerComputerUse}); returns
 * `{}` on Windows and unsupported platforms.
 */
function computerPermissionsIpcDeps() {
    return platformHostAdapterFor(process.platform)?.permissionsIpcDeps() ?? {};
}
/**
 * Registers computer use with the main-process ActuatorClient (by default
 * `getMainActuatorClient()`), which owns the LS connection (port changes,
 * reconnects). Safe to call repeatedly.
 */
function registerComputerUse(opts = {}) {
    const adapter = opts.adapter ?? platformHostAdapterFor(process.platform);
    if (host || !adapter || !computerUseSupportedHere(adapter.platform)) {
        return;
    }
    try {
        const userData = electron_1.app.getPath('userData');
        // No Stop outlives its turn: drop one an older Hub saved.
        (0, config_1.clearSavedPause)(path.join(userData, 'desktop_pause.json'));
        const e = env();
        const items = appItems();
        const resolvedPreview = adapter.resolvePreview(e, items, userData);
        rtcMissing = resolvedPreview.rtcMissing;
        // The status item (P0-2): created before the host so the first state
        // (the lease starting) already reaches it.
        setComputerTray((0, computerTray_1.startComputerTray)({
            host: () => host,
            stopAllShortcut: (0, gate_1.stopAllShortcut)(items),
            mainOwnsConfirmations: true,
            ...(adapter.focusOnAttention ? { focusOnAttention: true } : {}),
            ...(adapter.raiseWindow ? { raiseWindow: adapter.raiseWindow } : {}),
            log: (m) => console.log(m),
        }));
        const scriptPath = adapter.scriptPath?.();
        const activeGeneration = ++hostGeneration;
        const scriptRunner = adapter.scriptRunner?.({
            onSandboxFailed: () => {
                if (activeGeneration === hostGeneration) {
                    void refreshComputerHello().catch(() => { });
                }
            },
        });
        const started = (0, host_1.startDesktopHost)({
            platform: adapter.platform,
            client: opts.client ?? (0, mainClient_1.getMainActuatorClient)(),
            clientName: opts.client ? 'custom' : 'hub-main',
            helperPath: desktopHelperPath(adapter.platform),
            helperArgs: adapter.helperArgs(process.pid, process.execPath),
            // Packaged: the platform allowlist only (gate.ts; no AGY_*, DYLD_*).
            helperEnv: (0, gate_1.helperEnv)(process.env, electron_1.app.isPackaged, adapter.platform),
            // Script mode: sandboxed child path (macOS) or pre-built runner (Windows);
            // startDesktopHost rejects passing both.
            ...(scriptPath !== undefined ? { scriptPath } : {}),
            ...(scriptRunner !== undefined ? { scriptRunner } : {}),
            // The helper starts with the first desktop request, not here.
            ...(adapter.idleProbe ? { idleProbe: adapter.idleProbe } : {}),
            ...(adapter.onHelperGrants
                ? { onHelperGrants: adapter.onHelperGrants }
                : {}),
            killSwitch: () => (0, config_1.killSwitchEngaged)(e),
            maxConfinementVersion: () => (0, config_1.confinementCap)(e),
            actuatorId: (0, config_1.persistedActuatorId)(path.join(userData, 'desktop_endpoint_id')),
            preview: resolvedPreview.preview,
            ...(resolvedPreview.remoteView
                ? { remoteView: resolvedPreview.remoteView }
                : {}),
            // P0-1B: sensitive-action confirmation, on with computer use (the CUA
            // flag); the Hub UI's card reads and answers it over the preload bridge.
            confirmation: {
                onAttention: notifyConfirmationAttention,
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
            ...(adapter.browserDeniedNotices
                ? {
                    onBrowserDenied: (ev) => {
                        handleMacBrowserDenied(activeGeneration, ev);
                    },
                    onRootTurnIdle: (rootConversationId) => {
                        if (activeGeneration !== hostGeneration) {
                            return;
                        }
                        browserDeniedDeduper.advanceTurn(rootConversationId);
                    },
                }
                : {}),
            // Background input (always on with computer use).
            bgInput: {
                enabled: () => true,
            },
            // P0-3B: AX snapshot diffs (always on with computer use).
            axDiff: {
                enabled: () => true,
            },
            // Side-by-side foreground stage mode (always on with computer use).
            fgStage: {
                enabled: () => true,
                controller: (fgStageController = makeHubFgStageController(activeGeneration, adapter)),
            },
            // Full-screen perimeter glow + HUD banner during foreground control.
            fgScreenIndicator: {
                enabled: () => true,
            },
            // Background AppLock pass-through.
            bgPassthrough: {
                enabled: () => true,
            },
            ...(adapter.bgPermissive
                ? {
                    // Permissive background CUA.
                    bgPermissive: {
                        enabled: () => true,
                    },
                }
                : {}),
            ...(adapter.appPolicies
                ? {
                    // P0-1A: the user's persistent app policies. Read at the Hello only
                    // while confirmation is on; a user with no policy file never
                    // touches the Keychain.
                    appPolicy: (0, appPolicyHooks_1.appPolicyHooks)({
                        store: appPolicies,
                        codeIdentity: computerCodeIdentity,
                        onRevoked: () => host?.registration.onAppPoliciesChanged(),
                        log: (m) => console.log(m),
                    }),
                }
                : {}),
            onState: (s) => {
                if (activeGeneration !== hostGeneration) {
                    return;
                }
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
        if (adapter.appPolicies) {
            if (fs.existsSync(path.join(userData, 'computer_app_policies.json'))) {
                started.syncFinalScreenshotPolicies();
            }
            // P0-1A live revocation: any policy change re-sends the Hello at once
            // and syncs final-screenshot 'never' revocations and 'never' -> allow
            // lifts.
            unwatchAppPolicies = appPolicies().onChange(() => {
                started.registration.onAppPoliciesChanged();
                started.syncFinalScreenshotPolicies();
            });
        }
        // The Agents pane says agents wait for an unlock instead of "idle".
        unwatchScreenLock = (0, screenLock_1.watchScreenLock)(electron_1.powerMonitor, (l) => {
            if (l) {
                screenLockGeneration++;
            }
            started.setScreenLocked(l);
        }, adapter.platform);
        // main.ts's confirmed-quit path calls unregisterComputerUse() (rt P3-21):
        // a bare 'before-quit' hook would run before the Cmd+Q confirmation, so
        // Cancel would leave computer use torn down.
    }
    catch (err) {
        if (!host) {
            fgStageController = undefined;
            clearComputerTray();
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
/** Monotonic counter bumped on each screen lock to fence async post-raise focus. */
let screenLockGeneration = 0;
/**
 * Restores (if minimized), shows, and focuses the exiting local Hub window
 * after an explicit `user_exit` ("Exit split"). Never called on non-user exits.
 */
function focusHubStageWindow(win, opts = {}) {
    if (win.isDestroyed?.() === true) {
        return;
    }
    const wasMinimized = win.isMinimized();
    if (wasMinimized) {
        win.restore?.();
        if (win.isDestroyed?.() === true) {
            return;
        }
    }
    const platform = opts.platform ?? process.platform;
    if (platform === 'darwin') {
        const focusApp = opts.focusApp ??
            (typeof electron_1.app?.focus === 'function'
                ? (focusOpts) => electron_1.app.focus(focusOpts)
                : undefined);
        focusApp?.({ steal: true });
        if (win.isDestroyed?.() === true) {
            return;
        }
    }
    if (opts.raiseWindow) {
        if (opts.isWindowFocused?.(win) === true &&
            !wasMinimized &&
            win.isVisible?.() !== false) {
            opts.focusContents?.(win);
            return;
        }
        win.show?.();
        if (win.isDestroyed?.() === true) {
            return;
        }
        const lifted = opts.raiseWindow(win);
        if (opts.isWindowFocused?.(win) === true) {
            if (win.isDestroyed?.() !== true) {
                opts.focusContents?.(win);
            }
            return;
        }
        if (lifted !== undefined &&
            lifted !== null &&
            typeof lifted.then === 'function') {
            void Promise.resolve(lifted)
                .then((raised) => {
                if (raised !== false &&
                    win.isDestroyed?.() !== true &&
                    win.isMinimized() !== true &&
                    win.isVisible?.() !== false &&
                    (opts.isWindowFocused ? opts.isWindowFocused(win) : true) &&
                    (opts.canFocusContentsAfterRaise
                        ? opts.canFocusContentsAfterRaise(win)
                        : true)) {
                    opts.focusContents?.(win);
                }
            })
                .catch(() => { });
            return;
        }
    }
    else {
        win.show?.();
        if (win.isDestroyed?.() === true) {
            return;
        }
        win.focus?.();
    }
    if (win.isDestroyed?.() !== true) {
        opts.focusContents?.(win);
    }
}
function makeHubFgStageController(activeGeneration, adapter) {
    const targetPlatform = adapter?.platform ?? process.platform;
    const raiseWindow = adapter?.raiseWindow;
    const spaceBridge = targetPlatform === 'darwin'
        ? (0, hubWindowSpace_1.loadHubWindowSpaceBridge)({
            isPackaged: electron_1.app?.isPackaged,
            log: (m) => console.log(m),
        })
        : undefined;
    // Keep Windows on 0.38 + MIN_WINDOW_WIDTH (with dynamic flex disabled) until
    // `desktophelper_windows` (`overlay_pure.{h,cc}`) moves off its 0.38 ratio,
    // avoiding a dead gap between Hub and the Windows helper's right-pane slot.
    const win32StageOverrides = targetPlatform === 'win32'
        ? {
            ratio: 0.38,
            minHubWidth: windowState_1.MIN_WINDOW_WIDTH,
            allowDynamicFlex: false,
        }
        : {};
    const controller = (0, fgStage_1.createHubFgStageController)({
        ...win32StageOverrides,
        platform: targetPlatform,
        // Only `createWindow`-registered local Hub windows (never unregistered dialogs).
        getTargetWindow: () => (0, utils_1.getLastFocusedLocalHubWindow)(),
        getPrimaryWorkArea: () => electron_1.screen.getPrimaryDisplay().workArea,
        // Keep Hub's stage display `D_hub` on the primary display (matching full-screen
        // capture and pointer bounds while pulling secondary-display target windows onto
        // primary); expose per-display ID + work-area lookup so single-step cross-display
        // user moves of staged Hub still register cleanly as user adjustments, and wire
        // the macOS own-window CGS Space bridge for single-Space cross-Space co-location.
        ...(targetPlatform === 'darwin'
            ? {
                getDisplayIdForWindow: (win) => {
                    try {
                        const bounds = win.isMaximized?.() === true &&
                            typeof win.getNormalBounds === 'function'
                            ? win.getNormalBounds()
                            : win.getBounds();
                        const id = electron_1.screen.getDisplayMatching(bounds).id;
                        return typeof id === 'number' &&
                            Number.isSafeInteger(id) &&
                            id > 0 &&
                            id <= 4294967295
                            ? id
                            : undefined;
                    }
                    catch {
                        return undefined;
                    }
                },
                getWorkAreaForDisplayId: (displayId) => {
                    try {
                        return electron_1.screen.getAllDisplays().find((d) => d.id === displayId)
                            ?.workArea;
                    }
                    catch {
                        return undefined;
                    }
                },
                ...(spaceBridge ? { spaceBridge } : {}),
                log: (m) => console.log(m),
            }
            : {}),
        focusWindow: (win) => {
            if (activeGeneration !== hostGeneration) {
                return;
            }
            const activeHost = host;
            const exitSessionId = controller.getState?.().stagedSessionId;
            const exitLockGeneration = screenLockGeneration;
            focusHubStageWindow(win, {
                platform: targetPlatform,
                ...(raiseWindow
                    ? {
                        isWindowFocused: (target) => (0, utils_1.getFocusedHubWindow)() === target,
                        canFocusContentsAfterRaise: () => {
                            const state = controller.getState?.();
                            return (activeGeneration === hostGeneration &&
                                host === activeHost &&
                                activeHost?.isScreenLocked?.() !== true &&
                                screenLockGeneration === exitLockGeneration &&
                                fgStageController === controller &&
                                state?.stageState === 'IDLE' &&
                                state.stagedSessionId === exitSessionId);
                        },
                        raiseWindow: (target) => raiseWindow(target, activeHost),
                    }
                    : {}),
                focusContents: (target) => {
                    if (activeGeneration !== hostGeneration) {
                        return;
                    }
                    const hubWc = (0, utils_1.getHubWebContents)(target);
                    if (hubWc && !hubWc.isDestroyed?.() && !hubWc.isFocused?.()) {
                        hubWc.focus?.();
                    }
                },
            });
        },
        setTransientBounds: (win, active) => (0, windowState_1.setTransientWindowBoundsActive)(win, active),
        onTransition: (event) => {
            if (activeGeneration !== hostGeneration) {
                return;
            }
            (0, previewViewers_1.notifyPreviewFgStageTransition)((0, utils_1.getHubWebContents)(event.win), event);
        },
        onWindowClosed: () => {
            if (activeGeneration !== hostGeneration) {
                return;
            }
            void host?.exitFgStageSplit?.('teardown');
        },
        onWindowUntiled: () => {
            if (activeGeneration !== hostGeneration) {
                return;
            }
            host?.syncAppLocks();
        },
    });
    return controller;
}
/** Whether `win` is actively tiled in `FG_TILED` foreground stage mode. */
function isComputerFgStageActiveForWindow(win) {
    return fgStageController?.isActiveForWindow?.(win) ?? false;
}
/** Whether `win` currently holds an exitable foreground-stage session. */
function isComputerFgStageSplitHeldForWindow(win) {
    return fgStageController?.isSplitHeldForWindow?.(win) ?? false;
}
/** Structured per-window foreground-stage snapshot for `win`. */
function getComputerFgStageStateForWindow(win) {
    return (fgStageController?.getStateForWindow?.(win) ?? {
        active: false,
        splitHeld: false,
        stageState: 'IDLE',
    });
}
/**
 * Exits the held foreground-stage split owned by `win`, restoring target and
 * Hub window bounds and returning `true` once acknowledged.
 */
async function exitComputerFgStageSplitForWindow(win) {
    if (!fgStageController?.isSplitHeldForWindow?.(win)) {
        return false;
    }
    if (host?.exitFgStageSplit) {
        return host.exitFgStageSplit('user_exit');
    }
    fgStageController.exit('user_exit');
    return true;
}
/**
 * Synchronously exits Stage Mode and restores any staged Hub bounds before
 * window-state flush or teardown runs.
 */
function exitComputerFgStage() {
    fgStageController?.exit('teardown');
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
    resetComputerBrowserDeniedState();
    appIconCacheInstance?.clear();
    appIconCacheInstance = undefined;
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
    clearComputerTray();
    unwatchAppPolicies?.();
    unwatchAppPolicies = undefined;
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
