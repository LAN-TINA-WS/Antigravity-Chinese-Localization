"use strict";
/**
 * @fileoverview Pure helpers of the computer action layer (Layer 2): the
 * `computer` actuator type's constants and model-facing error texts, and the
 * mappings between the wire messages (computerpb, actuator_pb) and the Layer 3
 * driver's plain types: Hello and health from a surface's description, the
 * geometry fence, the per-call confinement policy, driver calls for wire
 * actions, and browser-page / focused-app reports.
 *
 * Platform-free: no DOM, React, Electron or Node built-ins (deps_test.ts).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_ACTOR_LABEL_BYTES = exports.AGENT_COLOR_COUNT = exports.ERR_TEXT = exports.MAX_BROWSER_PAGES = exports.MAX_MENU_ITEM_BYTES = exports.MAX_MENU_PATH_ITEMS = exports.MIN_MENU_PATH_ITEMS = exports.FINDER_BUNDLE_ID = exports.MAX_OPEN_FILE_PATH_BYTES = exports.MAX_POINTER_HOLD_MS = exports.MAX_DRAG_VIA_POINTS = exports.MAX_SCROLL_LINES = exports.MAX_AX_TYPE_RUNES = exports.MAX_TEXT_RUNES = exports.MAX_ACTIONS = exports.MAX_SETTLE_MS = exports.MAX_WAIT_MS = exports.MAX_LONG_EDGE_PX = exports.MIN_LONG_EDGE_PX = exports.DEFAULT_LONG_EDGE_PX = exports.MAX_VERSION_BYTES = exports.MAX_FOCUSED_BYTES = exports.MAX_TITLE_BYTES = exports.AX_SNAPSHOT_TRUNCATED_NOTICE = exports.MAX_AX_SNAPSHOT_BYTES = exports.BACKGROUND_CONFINEMENT_VERSION = exports.FOREGROUND_CONFINEMENT_VERSION = exports.HANDLER_CONFINEMENT_VERSION = exports.COMPUTER_ACTUATOR_TYPE_VERSION = exports.COMPUTER_ACTUATOR_TYPE = void 0;
exports.truncateUtf8 = truncateUtf8;
exports.truncateSnapshot = truncateSnapshot;
exports.clamp = clamp;
exports.toProtoGeometry = toProtoGeometry;
exports.confinementVersion = confinementVersion;
exports.buildHello = buildHello;
exports.advertKey = advertKey;
exports.healthOf = healthOf;
exports.toStatusReport = toStatusReport;
exports.healthKey = healthKey;
exports.isPointerAction = isPointerAction;
exports.isRawFgSelfHubBounceAction = isRawFgSelfHubBounceAction;
exports.remapFgSelfHubBounce = remapFgSelfHubBounce;
exports.geometryChanged = geometryChanged;
exports.toDriverPolicy = toDriverPolicy;
exports.isFinderAppSpec = isFinderAppSpec;
exports.openFilePathError = openFilePathError;
exports.openFileActionArgsError = openFileActionArgsError;
exports.deniedMenuBundleId = deniedMenuBundleId;
exports.isStickyFgExcludedApp = isStickyFgExcludedApp;
exports.isStickyFgEligibleApp = isStickyFgEligibleApp;
exports.isSystemSettingsOpenFileSpec = isSystemSettingsOpenFileSpec;
exports.normalizeMenuPath = normalizeMenuPath;
exports.menuActionArgsError = menuActionArgsError;
exports.axTypeTextError = axTypeTextError;
exports.axKeyActionArgsError = axKeyActionArgsError;
exports.axTypeActionArgsError = axTypeActionArgsError;
exports.isBackgroundWindowPointerAction = isBackgroundWindowPointerAction;
exports.isForegroundAction = isForegroundAction;
exports.isBackgroundAction = isBackgroundAction;
exports.isForegroundBatch = isForegroundBatch;
exports.hasBackgroundAction = hasBackgroundAction;
exports.requiredConfinement = requiredConfinement;
exports.agentColorIndex = agentColorIndex;
exports.actionKind = actionKind;
exports.toProtoRect = toProtoRect;
exports.toProtoWindowGeometry = toProtoWindowGeometry;
exports.driverCallFor = driverCallFor;
exports.toProtoBrowserPages = toProtoBrowserPages;
exports.setFocused = setFocused;
const protobuf_1 = require("@bufbuild/protobuf"); // from //third_party/javascript/bufbuild_protobuf
const appTiers_1 = require("../computer/appTiers");
const actuator_pb_1 = require("../proto/actuator_pb"); // from //third_party/jetski/actuator_pb:actuator_ts_proto
const computer_payload_pb_1 = require("../proto/computer_payload_pb"); // from //third_party/jetski/cortex/ext/plugins/computer/computerpb:computer_payload_ts_proto
const driver_1 = require("./driver");
Object.defineProperty(exports, "HANDLER_CONFINEMENT_VERSION", { enumerable: true, get: function () { return driver_1.HANDLER_CONFINEMENT_VERSION; } });
/** The wire actuator type (actuator_pb `actuator_type`). */
exports.COMPUTER_ACTUATOR_TYPE = 'computer';
/** The wire actuator type version (actuator_pb `actuator_type_version`). */
exports.COMPUTER_ACTUATOR_TYPE_VERSION = 1;
/** The level a batch with only foreground (or neutral) actions needs. */
exports.FOREGROUND_CONFINEMENT_VERSION = 2;
/** The level a batch with any background action needs. */
exports.BACKGROUND_CONFINEMENT_VERSION = 3;
/** Cap on a result's ax_snapshot_text. */
exports.MAX_AX_SNAPSHOT_BYTES = 32 * 1024;
/** The last line of an ax_snapshot_text that {@link truncateSnapshot} cut. */
exports.AX_SNAPSHOT_TRUNCATED_NOTICE = '[AX snapshot truncated at 32 KiB: later elements were omitted; snapshot one window (window_id) to see them]';
// The result and Hello caps below mirror the language server's checks; a
// value over them fails every result (INVALID_DESKTOP_RESPONSE) or the Hello.
// LINT.IfChange(wire_caps)
/** Cap on the focused window title in a result. */
exports.MAX_TITLE_BYTES = 512;
/** Cap on the focused app name / id in a result. */
exports.MAX_FOCUSED_BYTES = 512;
/** The language server's cap on ComputerHello.os_version / helper_version. */
exports.MAX_VERSION_BYTES = 128;
/** Screenshot long edge when the request names none. */
exports.DEFAULT_LONG_EDGE_PX = 1440;
/** Smallest screenshot long edge a request may ask for. */
exports.MIN_LONG_EDGE_PX = 256;
/** Largest screenshot long edge a request may ask for. */
exports.MAX_LONG_EDGE_PX = 2048;
/** Longest WAIT action. */
exports.MAX_WAIT_MS = 5000;
/** Longest settle before the final capture. */
exports.MAX_SETTLE_MS = 5000;
/** Most actions in one request. */
exports.MAX_ACTIONS = 20;
/** Longest TYPE text, in characters. */
exports.MAX_TEXT_RUNES = 2000;
/** Longest AX_TYPE text, in Unicode scalar runes (matches LS parseAXTypeText). */
exports.MAX_AX_TYPE_RUNES = 1500;
/** Largest scroll per action, in lines per axis. */
exports.MAX_SCROLL_LINES = 20;
/** Most intermediate waypoints on a single DRAG action. */
exports.MAX_DRAG_VIA_POINTS = 32;
/** Maximum hold/dwell duration (`hold_ms` / `holdMs`) on CLICK, DRAG, and MOVE. */
exports.MAX_POINTER_HOLD_MS = 5000;
/** Maximum UTF-8 byte length of `file_path` / `filePath` on OPEN_FILE. */
exports.MAX_OPEN_FILE_PATH_BYTES = 1024;
/** Finder bundle ID (on OPEN_FILE, opens a plain folder or reveals a regular file non-activating). */
exports.FINDER_BUNDLE_ID = 'com.apple.finder';
/** Canonical macOS system Finder bundle path. */
const FINDER_SYSTEM_APP_PATH = '/system/library/coreservices/finder.app';
/** Minimum and maximum number of items in `menu_path` on MENU / `app.menu`. */
exports.MIN_MENU_PATH_ITEMS = 2;
exports.MAX_MENU_PATH_ITEMS = 8;
/** Maximum UTF-8 byte length of each trimmed item in `menu_path`. */
exports.MAX_MENU_ITEM_BYTES = 128;
/** Most browser page reports in one result. */
exports.MAX_BROWSER_PAGES = 16;
// LINT.ThenChange(
//     //depot/google3/third_party/jetski/cortex/ext/plugins/computer/validate.go:response_caps,
//     //depot/google3/third_party/jetski/cortex/ext/plugins/computer/actuatorhost/backend.go:hello_caps
// )
/** Request-level texts the model reads (unchanged from the desktop Kind). */
exports.ERR_TEXT = {
    USER_TAKEOVER: 'USER_TAKEOVER: the user took control of the Mac (real mouse/keyboard input or the Stop button). Stop now and return control to the parent agent; do not retry until the user resumes.',
    USER_STOP: 'USER_STOP: the user pressed Stop in AGY. Stop now and return control to the parent agent; do not retry until the user resumes.',
    GEOMETRY_CHANGED: 'GEOMETRY_CHANGED: the display changed since your last screenshot; take a new screenshot before acting.',
    ABANDONED: 'ACTION_FAILED: the language server abandoned this request (cancelled, timed out, disconnected or superseded); remaining actions were not run.',
    TARGET_CHANGED_LOCKED: 'TARGET_CHANGED: that input would reach an app this batch does not hold (another agent may be working in it); call focus_app on the app you need first, then take a fresh screenshot.',
    AGENT_STOPPED: 'AGENT_STOPPED: the user stopped this agent in AGY. Stop now and return control to the parent agent; other agents may continue.',
    AGENT_TAKEN_OVER: "AGENT_STOPPED: the user took over this agent's app. Stop now and return control to the parent agent; other agents may continue.",
    AGENT_PAUSED: "AGENT_PAUSED: the user took over this agent's app in the AGY Hub. Stop now and return control to the parent agent; you can be re-invoked after the user hands it back.",
    POINTER_BUSY: 'POINTER_BUSY: another computer subagent is using the mouse and keyboard. Do this step with background actions (bind_app, ax_snapshot, ax_*) if they can do it; otherwise stop and report back to the parent agent instead of retrying.',
};
const utf8 = new TextEncoder();
/** Truncates to at most `maxBytes` UTF-8 bytes without splitting a character. */
function truncateUtf8(s, maxBytes) {
    const bytes = utf8.encode(s);
    if (bytes.length <= maxBytes) {
        return s;
    }
    // One encode, then step back over UTF-8 continuation bytes (10xxxxxx).
    let end = Math.max(0, maxBytes);
    while (end > 0 && (bytes[end] & 0xc0) === 0x80) {
        end--;
    }
    return new TextDecoder().decode(bytes.subarray(0, end));
}
/**
 * Caps an accessibility snapshot at `maxBytes` UTF-8 bytes on a line boundary
 * (a cut inside a line could turn a ref like s1:e123 into the valid ref
 * s1:e12 of another element) and ends a cut snapshot with
 * {@link AX_SNAPSHOT_TRUNCATED_NOTICE}.
 */
function truncateSnapshot(text, maxBytes) {
    if (utf8.encode(text).length <= maxBytes) {
        return text;
    }
    const notice = `\n${exports.AX_SNAPSHOT_TRUNCATED_NOTICE}`;
    const head = truncateUtf8(text, Math.max(0, maxBytes - utf8.encode(notice).length));
    const cut = head.lastIndexOf('\n');
    return cut < 0 ? exports.AX_SNAPSHOT_TRUNCATED_NOTICE : head.slice(0, cut) + notice;
}
/**
 * Truncates `v` to an integer within [lo, hi]. NaN counts as 0 before the
 * clamp (an invalid scroll delta scrolls nothing).
 */
function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.trunc(v) || 0));
}
/** A driver display as the wire geometry. */
function toProtoGeometry(d) {
    return {
        displayId: d.displayId,
        widthPoints: d.widthPoints,
        heightPoints: d.heightPoints,
        widthPixels: d.widthPixels,
        heightPixels: d.heightPixels,
        scaleFactor: d.scaleFactor,
    };
}
/**
 * min(surface, layer) confinement level; anything but a positive integer from
 * the surface counts as 0. `max` (a host test hook) can only lower it.
 */
function confinementVersion(info, max) {
    const surface = info.appConfinementVersion;
    let v = Math.min(Number.isInteger(surface) && surface > 0 ? surface : 0, driver_1.HANDLER_CONFINEMENT_VERSION);
    if (max !== undefined && Number.isInteger(max) && max >= 0) {
        v = Math.min(v, max);
    }
    return v;
}
/**
 * The Hello the actuator advertises for a surface at confinement `level`;
 * `concurrentAgents` when it runs different agents' batches concurrently.
 */
function buildHello(info, level, concurrentAgents = false) {
    return (0, protobuf_1.create)(computer_payload_pb_1.ComputerHelloSchema, {
        appConfinementVersion: level,
        concurrentAgents,
        mainDisplay: toProtoGeometry(info.mainDisplay),
        grants: {
            accessibility: info.permissions.accessibility,
            screenRecording: info.permissions.screenCapture,
        },
        // The language server rejects a Hello with either over 128 bytes.
        osVersion: truncateUtf8(String(info.osVersion ?? ''), exports.MAX_VERSION_BYTES),
        helperVersion: truncateUtf8(String(info.executorVersion ?? ''), exports.MAX_VERSION_BYTES),
    });
}
/** What the Hello advertises, as a comparable key (re-advertise on change). */
function advertKey(info, level, concurrentAgents = false) {
    const d = info.mainDisplay;
    return [
        d.displayId,
        d.widthPoints,
        d.heightPoints,
        d.widthPixels,
        d.heightPixels,
        d.scaleFactor,
        info.permissions.accessibility,
        info.permissions.screenCapture,
        level,
        info.osVersion,
        info.executorVersion,
        concurrentAgents ? 'agents' : '',
    ].join('|');
}
/** The wire degraded reason of `reason` (UNSPECIFIED for an unknown one). */
function toDegradedReason(reason) {
    switch (reason) {
        case 'permission_missing':
            return actuator_pb_1.DegradedReason.PERMISSION_MISSING;
        case 'executor_crashed':
            return actuator_pb_1.DegradedReason.EXECUTOR_CRASHED;
        case 'executor_not_installed':
            return actuator_pb_1.DegradedReason.EXECUTOR_NOT_INSTALLED;
        default:
            return actuator_pb_1.DegradedReason.UNSPECIFIED;
    }
}
/** The surface's health from its permissions. */
function healthOf(info) {
    const missing = [
        info.permissions.accessibility ? '' : 'Accessibility',
        info.permissions.screenCapture ? '' : 'Screen Recording',
    ].filter(Boolean);
    return missing.length === 0
        ? { healthy: true }
        : {
            healthy: false,
            reason: 'permission_missing',
            detail: `missing macOS grant: ${missing.join(', ')}`,
        };
}
/** The actuator status report of `health`. */
function toStatusReport(health) {
    const report = health.healthy
        ? { status: actuator_pb_1.ActuatorStatus.HEALTHY }
        : {
            status: actuator_pb_1.ActuatorStatus.DEGRADED,
            degradedReason: health.reason
                ? toDegradedReason(health.reason)
                : actuator_pb_1.DegradedReason.UNSPECIFIED,
        };
    if (health.detail !== undefined) {
        report.detail = health.detail;
    }
    return report;
}
/**
 * A comparable key of `health` (report only changes). The detail counts: a
 * surface that gets one of two missing grants reports the one still missing.
 */
function healthKey(health) {
    const detail = health.detail ? `:${health.detail}` : '';
    return health.healthy
        ? `healthy${detail}`
        : `degraded:${health.reason ?? ''}${detail}`;
}
/** Whether the action targets display coordinates (needs a geometry fence). */
function isPointerAction(a) {
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.CLICK:
        case computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.RIGHT_CLICK:
        case computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.MOVE:
        case computer_payload_pb_1.ComputerActionType.DRAG:
            return true;
        case computer_payload_pb_1.ComputerActionType.SCROLL:
            return a.hasPoint;
        default:
            return false;
    }
}
/**
 * Pure: true only for raw foreground HID input actions (`KEY`, `TYPE`, `CLICK`
 * variants, `MOVE`, `DRAG`, `SCROLL`). Excludes all explicit app/element/read
 * ops (`FOCUS_APP`, `BIND_APP`, `OPEN_FILE`, `MENU`, `AX_*`, `SCREENSHOT`,
 * `WINDOW_SCREENSHOT`, `WAIT`) so explicit Hub/Electron targeting always stays
 * hard-refused `APP_DENIED`.
 */
function isRawFgSelfHubBounceAction(a) {
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.KEY:
        case computer_payload_pb_1.ComputerActionType.TYPE:
        case computer_payload_pb_1.ComputerActionType.CLICK:
        case computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.RIGHT_CLICK:
        case computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.MOVE:
        case computer_payload_pb_1.ComputerActionType.DRAG:
        case computer_payload_pb_1.ComputerActionType.SCROLL:
            return true;
        default:
            return false;
    }
}
/**
 * Pure: returns `raw` (trimmed) only when it is a well-formed non-denied,
 * non-Hub bundle ID eligible to be an admitted foreground target.
 */
function cleanFgTargetBundleId(raw, refusedAppId) {
    const t = raw.trim();
    if (!t || !t.includes('.') || !appTiers_1.BUNDLE_ID_RE.test(t)) {
        return undefined;
    }
    const low = t.toLowerCase();
    if ((low.endsWith('.app') && low.split('.').length < 3) ||
        low.startsWith('.') ||
        low.endsWith('.') ||
        low.includes('..')) {
        return undefined;
    }
    if (refusedAppId && low === refusedAppId.trim().toLowerCase()) {
        return undefined;
    }
    if ((0, appTiers_1.appTierOf)(low) === 'denied' || low.startsWith('com.github.electron.')) {
        return undefined;
    }
    return t;
}
/**
 * Pure: when a non-replay foreground input action (`KEY`, `TYPE`, `CLICK`,
 * `MOVE`, `DRAG`, `SCROLL`) under a non-empty admitted foreground allowlist
 * executes without targeting Hub/Electron and the helper refuses with
 * `APP_DENIED` because macOS focus bounced onto — or the target closed its
 * window exposing — the running Hub's own process (`errorIsSelfHub === true`
 * AND `errorPid === hubSelfPid`, identical for dev `com.github.Electron` and
 * packaged `com.google.antigravity*`), returns a clean recoverable
 * `TARGET_CHANGED` refusal (no input sent to self Hub) instead of poisoning
 * the consecutive `APP_DENIED` stopper.
 *
 * Returns `undefined` (preserving `APP_DENIED`) for:
 * - any explicit Hub/Electron/denied targeting (`bind_app`, `focus_app`,
 *   `open_file`, `ax_*`, `click_ref`, raw Hub `windowId`, denied/non-bundle or
 *   unallowed `action.app`, or an empty / filtered-to-empty / denied-only
 *   `allowedBundleIds`);
 * - any non-self denied app (including separate `com.github.Electron` or
 *   cross-install `com.google.antigravity*` PIDs, browsers, Terminal, password
 *   managers, OS auth/lock UI, or a non-self denied frontmost app);
 * - missing/mismatched `errorPid`, `hubSelfPid`, or `selfHubBounce`;
 * - background actions and confirmation replays.
 */
function remapFgSelfHubBounce(input) {
    if (input.errorCode !== 'APP_DENIED' ||
        input.errorIsSelfHub !== true ||
        (input.selfHubBounce !== 'frontmost' &&
            input.selfHubBounce !== 'point' &&
            input.selfHubBounce !== 'after_action') ||
        !input.foreground ||
        input.mouseBgOnly === true ||
        input.isConfirmationReplay === true ||
        typeof input.errorPid !== 'number' ||
        !Number.isSafeInteger(input.errorPid) ||
        input.errorPid <= 1 ||
        typeof input.hubSelfPid !== 'number' ||
        !Number.isSafeInteger(input.hubSelfPid) ||
        input.hubSelfPid <= 1 ||
        input.errorPid !== input.hubSelfPid ||
        !isRawFgSelfHubBounceAction(input.action)) {
        return undefined;
    }
    // Any explicit action/window `app` (and any window-scoped pointer action with
    // `windowId > 0`) must resolve to a well-formed non-denied, non-Hub bundle
    // ID that is also present in the effective foreground allowlist; display-name,
    // path, denied, unallowed, and raw Hub `windowId` probes fail closed with
    // APP_DENIED.
    const explicitApp = (input.action.app || input.mouseTargetApp || '').trim();
    const cleanExplicit = explicitApp
        ? cleanFgTargetBundleId(explicitApp, input.errorAppId)
        : undefined;
    if ((explicitApp || input.action.windowId > 0) && !cleanExplicit) {
        return undefined;
    }
    const cleanAllowed = [];
    const seenLower = new Set();
    for (const raw of input.allowedBundleIds) {
        const trimmed = raw.trim();
        if (!trimmed) {
            continue;
        }
        const clean = cleanFgTargetBundleId(trimmed, input.errorAppId);
        if (clean) {
            const low = clean.toLowerCase();
            if (!seenLower.has(low)) {
                seenLower.add(low);
                cleanAllowed.push(clean);
            }
        }
    }
    // Fail closed whenever the effective foreground allowlist has no eligible
    // non-denied target app (empty, filtered to empty by Never/Always/lock
    // rules, or containing only denied/Hub bundles).
    if (cleanAllowed.length === 0) {
        return undefined;
    }
    if (cleanExplicit && !seenLower.has(cleanExplicit.toLowerCase())) {
        return undefined;
    }
    let targetBundle = cleanExplicit;
    if (!targetBundle && cleanAllowed.length === 1) {
        targetBundle = cleanAllowed[0];
    }
    else if (!targetBundle && input.preferredTargetApp) {
        const pref = cleanFgTargetBundleId(input.preferredTargetApp, input.errorAppId);
        if (pref && seenLower.has(pref.toLowerCase())) {
            targetBundle = pref;
        }
    }
    const subject = targetBundle
        ? `target app ${targetBundle}`
        : 'the target app';
    const refocus = targetBundle
        ? `Call focus_app (or bind_app if it closed) on ${targetBundle} to bring it back, then take a fresh screenshot (checking whether any partial input landed before focus changed) before retrying.`
        : 'Call focus_app (or bind_app if it closed) on the admitted target app first, then take a fresh screenshot (checking whether any partial input landed before focus changed) before retrying.';
    if (input.selfHubBounce === 'point') {
        return {
            code: 'TARGET_CHANGED',
            text: `TARGET_CHANGED: ${subject} lost focus or closed its window, leaving Antigravity Hub under that point; no input was sent to Antigravity Hub. ${refocus}`,
        };
    }
    if (input.selfHubBounce === 'after_action') {
        return {
            code: 'TARGET_CHANGED',
            text: `TARGET_CHANGED: after that action, ${subject} lost focus or closed and macOS returned focus to Antigravity Hub; no input was sent to Antigravity Hub. ${refocus}`,
        };
    }
    return {
        code: 'TARGET_CHANGED',
        text: `TARGET_CHANGED: ${subject} is no longer frontmost — it lost focus, closed, or dismissed a dialog and macOS returned focus to Antigravity Hub; no input was sent to Antigravity Hub. ${refocus}`,
    };
}
/** True if the live display no longer matches what the LS scaled against. */
function geometryChanged(req, live) {
    // Window-scoped pointer actions (window_id) fence themselves on their
    // window's size (WINDOW_GEOMETRY_CHANGED), not on the display's.
    const displayPointers = req.actions.some((a) => isPointerAction(a) && !(a.windowId > 0));
    const windowPointers = req.actions.some((a) => isPointerAction(a) && a.windowId > 0);
    if (!req.expectedWidthPoints &&
        !req.expectedHeightPoints &&
        !req.expectedDisplayId) {
        // No cached geometry is fine only for a batch without display-point
        // pointer actions (e.g. the first screenshot); they need a fence.
        return displayPointers;
    }
    if (windowPointers && !displayPointers) {
        return false;
    }
    if (req.expectedDisplayId && req.expectedDisplayId !== live.displayId) {
        return true;
    }
    return (Math.abs(req.expectedWidthPoints - live.widthPoints) > 0.5 ||
        Math.abs(req.expectedHeightPoints - live.heightPoints) > 0.5);
}
/**
 * The confinement policy of one call: the allowed apps (always sent, [] when
 * the LS sent none: fail closed) and the batch's browser page policy.
 */
function toDriverPolicy(allowedAppIds, urlPolicy) {
    const policy = { allowedAppIds: [...allowedAppIds] };
    if (urlPolicy) {
        policy.pagePolicy = {
            enforce: urlPolicy.enforce,
            epoch: Number(urlPolicy.epoch),
            blockedDomains: [...urlPolicy.policyBlockedDomains],
        };
    }
    return policy;
}
/**
 * Whether `app` explicitly names macOS Finder (`com.apple.finder`, `Finder`,
 * `Finder.app`, or canonical `/System/Library/CoreServices/Finder.app`).
 */
function isFinderAppSpec(app) {
    const lower = app.trim().toLowerCase();
    return (lower === exports.FINDER_BUNDLE_ID ||
        lower === 'finder' ||
        lower === 'finder.app' ||
        lower === FINDER_SYSTEM_APP_PATH);
}
/**
 * Validates `filePath` for OPEN_FILE / `app.openFile(filePath)`: non-empty
 * absolute POSIX path starting with `/`, at most {@link MAX_OPEN_FILE_PATH_BYTES}
 * UTF-8 bytes, valid Unicode scalars, no NUL or control characters, not `/`,
 * and no `.` or `..` path segments. Trailing `/` on non-root paths is permitted
 * only when `allowTrailingSlash` is true (Finder folder targets). Undefined when valid.
 */
function openFilePathError(filePath, allowTrailingSlash = false) {
    if (!filePath) {
        return 'open_file requires a non-empty absolute file_path';
    }
    for (const ch of filePath) {
        const cp = ch.codePointAt(0);
        if (cp === undefined || (cp >= 0xd800 && cp <= 0xdfff)) {
            return 'open_file file_path must contain valid Unicode scalars';
        }
        if (cp === 0 || cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp <= 0x9f)) {
            return 'open_file file_path must not contain NUL or control characters';
        }
    }
    if (utf8.encode(filePath).length > exports.MAX_OPEN_FILE_PATH_BYTES) {
        return `open_file file_path exceeds max ${exports.MAX_OPEN_FILE_PATH_BYTES} bytes`;
    }
    if (!filePath.startsWith('/')) {
        return "open_file file_path must be an absolute POSIX path starting with '/'";
    }
    if (!allowTrailingSlash && filePath.endsWith('/')) {
        return "open_file file_path must name a file and must not end with '/'";
    }
    const segments = filePath.split('/');
    if (segments.some((seg) => seg === '..' || seg === '.')) {
        return "open_file file_path must not contain '.' or '..' path segments";
    }
    if (!segments.some((seg) => seg !== '' && seg !== '.')) {
        return 'open_file file_path must name a file, not the root directory';
    }
    return undefined;
}
/**
 * Validates `app`, `filePath`, and disallowed extra fields for OPEN_FILE.
 */
function openFileActionArgsError(a) {
    const app = a.app.trim();
    if (!app) {
        return "open_file requires non-empty 'app'";
    }
    if (utf8.encode(app).length > 256) {
        return "open_file 'app' exceeds max 256 bytes";
    }
    for (const ch of app) {
        const cp = ch.codePointAt(0);
        if (cp === undefined ||
            cp < 0x20 ||
            cp === 0x7f ||
            (cp >= 0x80 && cp <= 0x9f)) {
            return "open_file 'app' must not contain control characters";
        }
    }
    const pathErr = openFilePathError(a.filePath, isFinderAppSpec(app));
    if (pathErr) {
        return pathErr;
    }
    if (a.ref !== '' ||
        a.windowId !== 0 ||
        a.hasPoint ||
        a.xPoints !== 0 ||
        a.yPoints !== 0 ||
        a.toXPoints !== 0 ||
        a.toYPoints !== 0 ||
        a.text !== '' ||
        a.keys !== '' ||
        a.scrollDx !== 0 ||
        a.scrollDy !== 0 ||
        a.waitMs !== 0 ||
        a.confirm ||
        a.includeMenubar ||
        a.modifiers.length > 0 ||
        a.viaPoints.length > 0 ||
        a.holdMs > 0 ||
        a.expectedWindowWidthPoints !== 0 ||
        a.expectedWindowHeightPoints !== 0 ||
        a.visualHint !== undefined ||
        (a.menuPath?.length ?? 0) > 0) {
        return "open_file only accepts 'app' and 'file_path'";
    }
    return undefined;
}
/**
 * Returns the canonical lowercased bundle ID when `app` names a browser or
 * hard-denied bundle ID/prefix refused by MENU / `app.menu` (delegating to
 * {@link appTierOf}, which mirrors `BrowserPolicy.swift` and
 * `Confinement.swift`); else undefined.
 */
function deniedMenuBundleId(app) {
    const lower = app.trim().toLowerCase();
    if (!lower) {
        return undefined;
    }
    return (0, appTiers_1.appTierOf)(lower) === 'denied' ? lower : undefined;
}
/**
 * Apps excluded from automatic Sticky FG promotion, slot swap, and retention
 * even when a foreground Stage split is active/held: `System Settings`,
 * `Xcode`, IDEs/code editors, generic Electron, self-Hub, browsers, terminals,
 * password managers, scripting/automation hosts, and security UIs. For
 * non-denied apps, explicit background, menu, `focus_app`, `openFile`, and
 * `foreground: true` operations remain allowed; only automatic Sticky FG
 * promotion, slot swap, and retention are skipped.
 */
const STICKY_FG_EXCLUDED_BUNDLE_IDS = new Set([
    'com.apple.systempreferences',
    'com.apple.preferences',
    'com.apple.dt.xcode',
    'com.github.electron',
    'com.microsoft.vscode',
    'com.microsoft.vscodeinsiders',
    'com.vscodium',
    'com.todesktop.230313mzl4w4u92',
    'com.exafunction.windsurf',
    'dev.zed.zed',
    'com.google.android.studio',
    'co.zeit.hyper',
    'com.github.wez.wezterm',
    'com.googlecode.iterm2',
    'com.mitchellh.ghostty',
    'dev.warp.warp-stable',
    'net.kovidgoyal.kitty',
    'org.alacritty',
    'com.apple.automator',
    'com.apple.scripteditor2',
    'com.apple.shortcuts',
]);
const STICKY_FG_EXCLUDED_BUNDLE_PREFIXES = [
    'com.apple.systempreferences.',
    'com.apple.dt.xcode.',
    'com.github.electron.',
    'com.google.antigravity',
    'com.google.jetski',
    'com.jetbrains.',
    'com.sublimetext.',
    'com.microsoft.vscode.',
];
const STICKY_FG_EXCLUDED_WIN_EXES = new Set([
    'antigravity.exe',
    'jetski.exe',
    'electron.exe',
    'systemsettings.exe',
    'applicationframehost.exe',
    'cmd.exe',
    'powershell.exe',
    'pwsh.exe',
    'windowsterminal.exe',
    'wt.exe',
    'conhost.exe',
    'mintty.exe',
    'wezterm-gui.exe',
    'alacritty.exe',
    'regedit.exe',
    'taskmgr.exe',
    'mmc.exe',
    'chrome.exe',
    'msedge.exe',
    'firefox.exe',
    'brave.exe',
    'opera.exe',
    'vivaldi.exe',
    'arc.exe',
    '1password.exe',
    'bitwarden.exe',
    'keepass.exe',
    'keepassxc.exe',
    'code.exe',
    'code - insiders.exe',
    'cursor.exe',
    'windsurf.exe',
    'zed.exe',
    'devenv.exe',
    'studio64.exe',
    'idea64.exe',
    'pycharm64.exe',
    'webstorm64.exe',
    'clion64.exe',
    'goland64.exe',
    'rider64.exe',
    'rustrover64.exe',
    'sublime_text.exe',
]);
/**
 * Fail-closed static exclusion check for automatic Sticky FG retention/swap.
 * Requires a concrete bundle identifier (containing `.`) or `.exe` name so an
 * unresolved display name never auto-promotes before bundle resolution.
 */
function isStickyFgExcludedApp(appId, selfBundleIds, extraBackgroundOnlyIds) {
    const trimmed = appId.trim();
    if (!trimmed || trimmed.length > 256 || !trimmed.includes('.')) {
        return true;
    }
    for (let i = 0; i < trimmed.length; i++) {
        const ch = trimmed.charCodeAt(i);
        if (ch < 0x20 || ch === 0x7f) {
            return true;
        }
    }
    const lower = trimmed.toLowerCase();
    const base = lower.split(/[/\\]/).pop() ?? lower;
    if (deniedMenuBundleId(lower) !== undefined ||
        STICKY_FG_EXCLUDED_BUNDLE_IDS.has(lower) ||
        STICKY_FG_EXCLUDED_BUNDLE_PREFIXES.some((p) => lower.startsWith(p)) ||
        STICKY_FG_EXCLUDED_WIN_EXES.has(base)) {
        return true;
    }
    if (selfBundleIds) {
        for (const selfId of selfBundleIds) {
            const s = selfId.trim().toLowerCase();
            if (s && (lower === s || base === s)) {
                return true;
            }
        }
    }
    if (extraBackgroundOnlyIds) {
        for (const bgId of extraBackgroundOnlyIds) {
            const b = bgId.trim().toLowerCase();
            if (b && (lower === b || base === b)) {
                return true;
            }
        }
    }
    return false;
}
/**
 * Fail-closed Sticky FG eligibility check combining static app exclusions with
 * user app-policy (`Never` and background-only `Always` without FG admission)
 * and active request consent (`allowedBundleIds` and `lockedBundleIds`).
 */
function isStickyFgEligibleApp(appId, policy, selfBundleIds, extraBackgroundOnlyIds) {
    if (isStickyFgExcludedApp(appId, selfBundleIds, extraBackgroundOnlyIds)) {
        return false;
    }
    const lower = appId.trim().toLowerCase();
    if (policy.blocked.has(lower)) {
        return false;
    }
    if (policy.admitted.has(lower) && !policy.foregroundAdmitted.has(lower)) {
        return false;
    }
    if (policy.consented && !policy.consented.has(lower)) {
        return false;
    }
    if (policy.locked && !policy.locked.has(lower)) {
        return false;
    }
    return true;
}
/** True when an `openFile` target or path addresses macOS System Settings. */
function isSystemSettingsOpenFileSpec(app, filePath) {
    const lower = app.trim().toLowerCase();
    if (lower === 'com.apple.systempreferences' ||
        lower.startsWith('com.apple.systempreferences.') ||
        lower === 'com.apple.preferences' ||
        lower === 'system settings' ||
        lower === 'system preferences') {
        return true;
    }
    return /^x-apple\.systempreferences:/i.test(filePath.trim());
}
/**
 * Validates and trims `menu_path` for MENU / `app.menu(path)`: 2..8 strings,
 * each 1..128 UTF-8 bytes after trim, valid Unicode scalars, and no NUL or
 * control characters (`< 0x20` or `0x7f`).
 */
function normalizeMenuPath(menuPath) {
    if (menuPath.length < exports.MIN_MENU_PATH_ITEMS ||
        menuPath.length > exports.MAX_MENU_PATH_ITEMS) {
        return {
            error: `ax_menu menu_path must contain ${exports.MIN_MENU_PATH_ITEMS}..${exports.MAX_MENU_PATH_ITEMS} items (got ${menuPath.length})`,
        };
    }
    const path = [];
    for (let i = 0; i < menuPath.length; i++) {
        const raw = menuPath[i];
        if (typeof raw !== 'string') {
            return { error: `ax_menu menu_path[${i}] must be a string` };
        }
        for (let j = 0; j < raw.length; j++) {
            const cu = raw.charCodeAt(j);
            if (cu < 0x20 || cu === 0x7f) {
                return {
                    error: `ax_menu menu_path[${i}] must not contain NUL or control characters`,
                };
            }
            if (cu >= 0xd800 && cu <= 0xdbff) {
                const next = j + 1 < raw.length ? raw.charCodeAt(j + 1) : 0;
                if (next < 0xdc00 || next > 0xdfff) {
                    return {
                        error: `ax_menu menu_path[${i}] must contain valid Unicode scalars`,
                    };
                }
                j++;
            }
            else if (cu >= 0xdc00 && cu <= 0xdfff) {
                return {
                    error: `ax_menu menu_path[${i}] must contain valid Unicode scalars`,
                };
            }
        }
        const trimmed = raw.trim();
        if (!trimmed) {
            return { error: `ax_menu menu_path[${i}] must be non-empty after trim` };
        }
        if (utf8.encode(trimmed).length > exports.MAX_MENU_ITEM_BYTES) {
            return {
                error: `ax_menu menu_path[${i}] exceeds max ${exports.MAX_MENU_ITEM_BYTES} UTF-8 bytes`,
            };
        }
        path.push(trimmed);
    }
    return { path };
}
/**
 * Validates `app`, `menuPath`, and disallowed extra fields for MENU.
 */
function menuActionArgsError(a) {
    for (let i = 0; i < a.app.length; i++) {
        const cu = a.app.charCodeAt(i);
        if (cu < 0x20 || cu === 0x7f || (cu >= 0x80 && cu <= 0x9f)) {
            return "ax_menu 'app' must not contain control characters";
        }
    }
    const app = a.app.trim();
    if (!app) {
        return "ax_menu requires non-empty 'app'";
    }
    if (utf8.encode(app).length > 256) {
        return "ax_menu 'app' exceeds max 256 bytes";
    }
    const norm = normalizeMenuPath(a.menuPath);
    if ('error' in norm) {
        return norm.error;
    }
    if (a.hasPoint ||
        a.xPoints !== 0 ||
        a.yPoints !== 0 ||
        a.toXPoints !== 0 ||
        a.toYPoints !== 0 ||
        a.modifiers.length > 0 ||
        a.text !== '' ||
        a.keys !== '' ||
        a.scrollDx !== 0 ||
        a.scrollDy !== 0 ||
        a.waitMs !== 0 ||
        a.ref !== '' ||
        a.confirm ||
        a.includeMenubar ||
        a.windowId !== 0 ||
        a.visualHint !== undefined ||
        a.expectedWindowWidthPoints !== 0 ||
        a.expectedWindowHeightPoints !== 0 ||
        a.viaPoints.length > 0 ||
        a.holdMs !== 0 ||
        a.filePath !== '') {
        return "ax_menu only accepts 'app' and 'menu_path'";
    }
    return undefined;
}
/**
 * Validates `text` for AX_TYPE: non-empty valid Unicode scalars, at most
 * {@link MAX_AX_TYPE_RUNES} runes, and no ASCII/Unicode control characters
 * (including `\n`, `\r`, `\t`). Undefined when valid.
 */
function axTypeTextError(text) {
    if (!text) {
        return 'ax_type requires non-empty text';
    }
    let count = 0;
    for (const ch of text) {
        count++;
        if (count > exports.MAX_AX_TYPE_RUNES) {
            return `text has more than ${exports.MAX_AX_TYPE_RUNES} characters (max ${exports.MAX_AX_TYPE_RUNES} per ax_type action)`;
        }
        const cp = ch.codePointAt(0);
        if (cp === undefined || (cp >= 0xd800 && cp <= 0xdfff)) {
            return 'ax_type text must contain valid Unicode scalars';
        }
        if (cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp <= 0x9f)) {
            return 'ax_type text must not contain control characters (such as \\n, \\r, or \\t); use ax_key for return, tab, or escape';
        }
    }
    return undefined;
}
/**
 * Validates hybrid targeting for AX_KEY (`ref` XOR `app`, optional `windowId`
 * only with `app`, optional `visualHint` only with `ref`, non-empty `keys`).
 */
function axKeyActionArgsError(a) {
    if (a.keys.trim() === '') {
        return "ax_key requires non-empty 'keys'";
    }
    const hasRef = a.ref.trim() !== '';
    const hasApp = a.app.trim() !== '';
    if (hasRef && hasApp) {
        return "ax_key accepts either 'ref' or 'app', not both";
    }
    if (!hasRef && !hasApp) {
        return "ax_key requires 'ref' or 'app'";
    }
    if (a.windowId < 0) {
        return "ax_key requires non-negative 'window_id'";
    }
    if (hasRef && a.windowId !== 0) {
        return "ax_key does not take 'window_id' when 'ref' is set";
    }
    if (!hasRef && a.visualHint) {
        return "'visual_hint' is only valid when 'ref' is set";
    }
    return undefined;
}
/**
 * Validates hybrid targeting + text for AX_TYPE (`ref` XOR `app`, optional
 * `windowId` only with `app`, optional `visualHint` only with `ref`).
 */
function axTypeActionArgsError(a) {
    const textErr = axTypeTextError(a.text);
    if (textErr) {
        return textErr;
    }
    const hasRef = a.ref.trim() !== '';
    const hasApp = a.app.trim() !== '';
    if (hasRef && hasApp) {
        return "ax_type accepts either 'ref' or 'app', not both";
    }
    if (!hasRef && !hasApp) {
        return "ax_type requires 'ref' or 'app'";
    }
    if (a.windowId < 0) {
        return "ax_type requires non-negative 'window_id'";
    }
    if (hasRef && a.windowId !== 0) {
        return "ax_type does not take 'window_id' when 'ref' is set";
    }
    if (!hasRef && a.visualHint) {
        return "'visual_hint' is only valid when 'ref' is set";
    }
    return undefined;
}
/**
 * Whether `a` is a window-scoped pointer action eligible for background-first
 * routing when `ComputerHello.background_window_pointer` is active.
 */
function isBackgroundWindowPointerAction(a) {
    if (!(a.windowId > 0)) {
        return false;
    }
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.CLICK:
        case computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.RIGHT_CLICK:
        case computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK:
        case computer_payload_pb_1.ComputerActionType.DRAG:
            return true;
        case computer_payload_pb_1.ComputerActionType.MOVE:
        case computer_payload_pb_1.ComputerActionType.SCROLL:
            return a.hasPoint;
        default:
            return false;
    }
}
/**
 * Foreground actions take over the screen, cursor or keyboard (and so need
 * control_desktop consent and arm takeover detection): FOCUS_APP, the pointer
 * actions, TYPE, KEY, SCROLL, SCREENSHOT and CLICK_REF. Background actions work through
 * an app's accessibility tree and window capture. When `bgWindowPointer` is
 * true (`ComputerHello.background_window_pointer`), window-scoped pointer ops
 * (`window_id > 0`) are background-eligible too. WAIT is neutral. Any other
 * type (unspecified, or one this layer doesn't know) counts as foreground, so
 * it can only arm. The language server's computeriface uses the same table.
 */
function isForegroundAction(a, bgWindowPointer = false) {
    return (a.type !== computer_payload_pb_1.ComputerActionType.WAIT &&
        !isBackgroundAction(a, bgWindowPointer));
}
/** See {@link isForegroundAction}. */
function isBackgroundAction(a, bgWindowPointer = false) {
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.BIND_APP:
        case computer_payload_pb_1.ComputerActionType.OPEN_FILE:
        case computer_payload_pb_1.ComputerActionType.MENU:
        case computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT:
        case computer_payload_pb_1.ComputerActionType.AX_PRESS:
        case computer_payload_pb_1.ComputerActionType.AX_SET_VALUE:
        case computer_payload_pb_1.ComputerActionType.AX_SELECT:
        case computer_payload_pb_1.ComputerActionType.AX_SCROLL:
        case computer_payload_pb_1.ComputerActionType.AX_KEY:
        case computer_payload_pb_1.ComputerActionType.AX_TYPE:
        case computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT:
            return true;
        default:
            return bgWindowPointer && isBackgroundWindowPointerAction(a);
    }
}
/**
 * Whether takeover detection may be armed for the batch: the LS's
 * `foreground` bit OR any foreground action here (a disagreement can only
 * arm, never disarm).
 */
function isForegroundBatch(req, bgWindowPointer = false) {
    return (req.foreground ||
        req.actions.some((a) => isForegroundAction(a, bgWindowPointer)));
}
/** Whether the batch has any background action. */
function hasBackgroundAction(req, bgWindowPointer = false) {
    return req.actions.some((a) => isBackgroundAction(a, bgWindowPointer));
}
/** The confinement level the batch needs from the surface. */
function requiredConfinement(req, bgWindowPointer = false) {
    return hasBackgroundAction(req, bgWindowPointer)
        ? exports.BACKGROUND_CONFINEMENT_VERSION
        : exports.FOREGROUND_CONFINEMENT_VERSION;
}
/** Size of the agent color palette surfaces index with `colorIndex`. */
exports.AGENT_COLOR_COUNT = 8;
/** Longest agent label passed to a surface. */
exports.MAX_ACTOR_LABEL_BYTES = 64;
/** A stable palette index for an agent id (FNV-1a). */
function agentColorIndex(id) {
    let h = 0x811c9dc5;
    for (let i = 0; i < id.length; i++) {
        h ^= id.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h % exports.AGENT_COLOR_COUNT;
}
/** The activity name of a wire action, e.g. 'ax_press' or 'click'. */
function actionKind(a) {
    return (computer_payload_pb_1.ComputerActionType[a.type] ?? 'UNSPECIFIED').toLowerCase();
}
/** A surface's element or window frame as the wire rectangle (points). */
function toProtoRect(b) {
    return {
        xPoints: Number(b.x) || 0,
        yPoints: Number(b.y) || 0,
        widthPoints: Number(b.width) || 0,
        heightPoints: Number(b.height) || 0,
    };
}
/** A window capture's geometry for the result (window-local points). */
function toProtoWindowGeometry(appId, w) {
    return {
        windowId: w.windowId,
        bundleId: truncateUtf8(appId, 256),
        widthPoints: w.widthPoints,
        heightPoints: w.heightPoints,
        scaleFactor: w.scaleFactor,
    };
}
/**
 * The driver call of an input or background action; null for SCREENSHOT,
 * WAIT and unknown types.
 */
function driverCallFor(a) {
    // Window-scoped coordinates (Hello window_coordinates): window_id on a
    // pointer action makes its points window points of that window.
    const win = a.windowId > 0
        ? {
            window: {
                id: a.windowId,
                appId: a.app,
                expectedWidth: a.expectedWindowWidthPoints,
                expectedHeight: a.expectedWindowHeightPoints,
            },
        }
        : {};
    const mods = { modifiers: [...a.modifiers], ...win };
    const hold = a.holdMs > 0 ? { holdMs: a.holdMs } : {};
    switch (a.type) {
        case computer_payload_pb_1.ComputerActionType.CLICK:
            return {
                kind: 'mouse',
                action: { type: 'click', x: a.xPoints, y: a.yPoints, ...hold, ...mods },
            };
        case computer_payload_pb_1.ComputerActionType.DOUBLE_CLICK:
            return {
                kind: 'mouse',
                action: {
                    type: 'click',
                    x: a.xPoints,
                    y: a.yPoints,
                    clickCount: 2,
                    ...mods,
                },
            };
        case computer_payload_pb_1.ComputerActionType.TRIPLE_CLICK:
            return {
                kind: 'mouse',
                action: {
                    type: 'click',
                    x: a.xPoints,
                    y: a.yPoints,
                    clickCount: 3,
                    ...mods,
                },
            };
        case computer_payload_pb_1.ComputerActionType.RIGHT_CLICK:
            return {
                kind: 'mouse',
                action: {
                    type: 'click',
                    x: a.xPoints,
                    y: a.yPoints,
                    button: 'right',
                    ...mods,
                },
            };
        case computer_payload_pb_1.ComputerActionType.MIDDLE_CLICK:
            return {
                kind: 'mouse',
                action: {
                    type: 'click',
                    x: a.xPoints,
                    y: a.yPoints,
                    button: 'middle',
                    ...mods,
                },
            };
        case computer_payload_pb_1.ComputerActionType.MOVE:
            return {
                kind: 'mouse',
                action: {
                    type: 'move',
                    x: a.xPoints,
                    y: a.yPoints,
                    ...(a.windowId > 0 && a.modifiers.length
                        ? { modifiers: [...a.modifiers] }
                        : {}),
                    ...hold,
                    ...win,
                },
            };
        case computer_payload_pb_1.ComputerActionType.DRAG:
            return {
                kind: 'mouse',
                action: {
                    type: 'drag',
                    x: a.xPoints,
                    y: a.yPoints,
                    toX: a.toXPoints,
                    toY: a.toYPoints,
                    ...(a.viaPoints.length
                        ? {
                            viaPoints: a.viaPoints.map((pt) => ({
                                x: pt.xPoints,
                                y: pt.yPoints,
                            })),
                        }
                        : {}),
                    ...hold,
                    ...mods,
                },
            };
        case computer_payload_pb_1.ComputerActionType.TYPE:
            return { kind: 'text', text: a.text };
        case computer_payload_pb_1.ComputerActionType.KEY:
            return { kind: 'key', keys: a.keys };
        case computer_payload_pb_1.ComputerActionType.SCROLL: {
            const action = {
                type: 'scroll',
                deltaXLines: clamp(a.scrollDx, -exports.MAX_SCROLL_LINES, exports.MAX_SCROLL_LINES),
                deltaYLines: clamp(a.scrollDy, -exports.MAX_SCROLL_LINES, exports.MAX_SCROLL_LINES),
                ...mods,
            };
            // Without a point the surface scrolls at the pointer: x/y stay absent.
            if (a.hasPoint) {
                action.x = a.xPoints;
                action.y = a.yPoints;
            }
            return { kind: 'mouse', action };
        }
        case computer_payload_pb_1.ComputerActionType.FOCUS_APP:
            return { kind: 'focusApp', app: a.app };
        case computer_payload_pb_1.ComputerActionType.BIND_APP:
            return { kind: 'bindApp', app: a.app };
        case computer_payload_pb_1.ComputerActionType.OPEN_FILE:
            return { kind: 'openFile', app: a.app, filePath: a.filePath };
        case computer_payload_pb_1.ComputerActionType.MENU: {
            const norm = normalizeMenuPath(a.menuPath);
            return {
                kind: 'axMenu',
                app: a.app.trim(),
                menuPath: 'path' in norm ? norm.path : [...a.menuPath],
            };
        }
        case computer_payload_pb_1.ComputerActionType.AX_SNAPSHOT: {
            const call = {
                kind: 'axSnapshot',
                appId: a.app,
                includeMenubar: a.includeMenubar,
            };
            if (a.windowId) {
                call.windowId = a.windowId;
            }
            return call;
        }
        case computer_payload_pb_1.ComputerActionType.AX_PRESS:
            return { kind: 'axPress', ref: a.ref };
        case computer_payload_pb_1.ComputerActionType.CLICK_REF:
            return { kind: 'axPress', ref: a.ref, clickRef: true };
        case computer_payload_pb_1.ComputerActionType.AX_SET_VALUE:
            return { kind: 'axSetValue', ref: a.ref, text: a.text, confirm: a.confirm };
        case computer_payload_pb_1.ComputerActionType.AX_SELECT:
            return { kind: 'axSelect', ref: a.ref };
        case computer_payload_pb_1.ComputerActionType.AX_SCROLL:
            return {
                kind: 'axScroll',
                ref: a.ref,
                deltaXLines: clamp(a.scrollDx, -exports.MAX_SCROLL_LINES, exports.MAX_SCROLL_LINES),
                deltaYLines: clamp(a.scrollDy, -exports.MAX_SCROLL_LINES, exports.MAX_SCROLL_LINES),
            };
        case computer_payload_pb_1.ComputerActionType.AX_KEY: {
            const call = {
                kind: 'axKey',
                ref: a.ref,
                keys: a.keys,
            };
            if (a.app) {
                call.appId = a.app;
            }
            if (a.windowId) {
                call.windowId = a.windowId;
            }
            return call;
        }
        case computer_payload_pb_1.ComputerActionType.AX_TYPE: {
            const call = {
                kind: 'axType',
                text: a.text,
            };
            if (a.ref) {
                call.ref = a.ref;
            }
            if (a.app) {
                call.appId = a.app;
            }
            if (a.windowId) {
                call.windowId = a.windowId;
            }
            return call;
        }
        case computer_payload_pb_1.ComputerActionType.WINDOW_SCREENSHOT: {
            const call = {
                kind: 'windowScreenshot',
                appId: a.app,
            };
            if (a.windowId) {
                call.windowId = a.windowId;
            }
            return call;
        }
        default:
            return null;
    }
}
/** The wire verdict of `v` (UNSPECIFIED for an unknown one). */
function toPageVerdict(v) {
    switch (v) {
        case 'allowed':
            return computer_payload_pb_1.ComputerPageVerdict.ALLOWED;
        case 'neutral':
            return computer_payload_pb_1.ComputerPageVerdict.NEUTRAL;
        case 'needs_permission':
            return computer_payload_pb_1.ComputerPageVerdict.NEEDS_PERMISSION;
        case 'unreadable':
            return computer_payload_pb_1.ComputerPageVerdict.UNREADABLE;
        case 'policy_blocked':
            return computer_payload_pb_1.ComputerPageVerdict.POLICY_BLOCKED;
        default:
            return computer_payload_pb_1.ComputerPageVerdict.UNSPECIFIED;
    }
}
/** The capture's browser pages as wire reports (at most 16, truncated). */
function toProtoBrowserPages(pages) {
    return (pages ?? []).slice(0, exports.MAX_BROWSER_PAGES).map((p) => (0, protobuf_1.create)(computer_payload_pb_1.ComputerBrowserPageSchema, {
        bundleId: truncateUtf8(String(p.appId ?? ''), 256),
        host: truncateUtf8(String(p.host ?? ''), 253),
        url: truncateUtf8(String(p.url ?? ''), 2048),
        verdict: toPageVerdict(p.verdict),
        redacted: p.redacted === true,
    }));
}
/** Copies the focused app into the result, truncated. */
function setFocused(r, f) {
    if (!f) {
        return;
    }
    r.focusedAppName = truncateUtf8(String(f.appName ?? ''), exports.MAX_FOCUSED_BYTES);
    r.focusedBundleId = truncateUtf8(String(f.appId ?? ''), exports.MAX_FOCUSED_BYTES);
    r.focusedPid = Number(f.pid ?? 0);
    r.focusedWindowTitle = truncateUtf8(String(f.windowTitle ?? ''), exports.MAX_TITLE_BYTES);
}
