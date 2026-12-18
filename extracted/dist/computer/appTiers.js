"use strict";
/**
 * @fileoverview App tiers for persistent app permissions (P0-1A, security
 * review B3 and P1-1).
 *
 * - `denied`: the helper's hard deny list (desktop-helper/Confinement.swift,
 *   the authoritative copy, mirrored here; appTiers.test.ts checks parity
 *   by reading the Swift source), and every listed browser (computer use
 *   leaves web pages to browser use). Never upgradable, never stored.
 * - `never_always`: Mail, Messages and Finder may be allowed for a task or a
 *   conversation, never "Always" in P0: their content can be read (reads
 *   aren't confirmed) and sent out through another tool, and Finder opens
 *   files that run code.
 * - `normal`: everything else.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BUNDLE_ID_RE = exports.NEVER_ALWAYS_BUNDLE_IDS = exports.HARD_DENIED_SYSTEM_UTILITY_BUNDLE_IDS = exports.BROWSER_WEB_APP_PREFIXES = exports.BROWSER_BUNDLE_PREFIXES = exports.BROWSER_BUNDLE_IDS = exports.HARD_DENIED_BUNDLE_PREFIXES = exports.HARD_DENIED_BUNDLE_IDS = void 0;
exports.appTierOf = appTierOf;
/**
 * Mirrors desktop-helper/Confinement.swift `denyBundleIds` (lowercased):
 * passwords and secrets, terminals, scriptable automation apps, code editors /
 * IDEs, Antigravity / Jetski installs, and system settings / consent prompts.
 * The helper also denies the running Hub itself by pid and bundle path.
 */
exports.HARD_DENIED_BUNDLE_IDS = new Set([
    // Passwords and secrets.
    'com.apple.keychainaccess',
    'com.apple.Passwords',
    'com.1password.1password',
    'com.agilebits.onepassword7',
    'com.bitwarden.desktop',
    'com.dashlane.Dashlane',
    'com.dashlane.dashlanephonefinal',
    'com.lastpass.LastPass',
    'com.lastpass.lastpassmacdesktop',
    'com.keepersecurity.passwordmanager',
    // Terminals.
    'com.apple.Terminal',
    'com.googlecode.iterm2',
    'dev.warp.Warp-Stable',
    'com.mitchellh.ghostty',
    'net.kovidgoyal.kitty',
    'org.alacritty',
    'com.github.wez.wezterm',
    'co.zeit.hyper',
    // Scriptable automation apps.
    'com.apple.ScriptEditor2',
    'com.apple.Automator',
    'com.apple.shortcuts',
    // Code editors / IDEs.
    'com.apple.dt.Xcode',
    'com.microsoft.VSCode',
    'com.microsoft.VSCodeInsiders',
    'com.google.android.studio',
    'dev.zed.Zed',
    'com.todesktop.230313mzl4w4u92',
    'com.exafunction.windsurf',
    // Antigravity / Jetski installs and Electron dev host.
    'com.google.antigravity',
    'com.google.antigravity.insiders',
    'com.google.antigravity.dev',
    'com.google.antigravity.companion',
    'com.google.jetski',
    'com.github.Electron',
    // System settings and consent prompts.
    'com.apple.systempreferences',
    'com.apple.SecurityAgent',
    'com.apple.loginwindow',
    'com.apple.UserNotificationCenter',
    'com.apple.coreservices.uiagent',
    'com.apple.installer',
].map((b) => b.toLowerCase()));
/** Mirrors desktop-helper/Confinement.swift `denyBundlePrefixes`. */
exports.HARD_DENIED_BUNDLE_PREFIXES = [
    'com.google.antigravity',
    'com.google.jetski',
].map((b) => b.toLowerCase());
/** Mirrors desktop-helper/BrowserPolicy.swift `browserBundleIds`. */
exports.BROWSER_BUNDLE_IDS = new Set([
    'ai.perplexity.comet',
    'app.zen-browser.zen',
    'com.apple.Safari',
    'com.apple.SafariTechnologyPreview',
    'com.brave.Browser',
    'com.duckduckgo.macos.browser',
    'com.google.Chrome',
    'com.google.Chrome.beta',
    'com.google.Chrome.canary',
    'com.google.Chrome.dev',
    'com.google.chrome.for.testing',
    'com.kagi.kagimacOS',
    'com.kagi.orion',
    'com.microsoft.edgemac',
    'com.openai.atlas',
    'com.operasoftware.Opera',
    'com.sigmaos.sigmaos.macos',
    'com.vivaldi.Vivaldi',
    'company.thebrowser.Browser',
    'company.thebrowser.dia',
    'org.chromium.Chromium',
    'org.mozilla.firefox',
    'org.mozilla.firefoxdeveloperedition',
    'org.mozilla.nightly',
    'org.mozilla.zen',
    'org.torproject.torbrowser',
].map((b) => b.toLowerCase()));
/** Mirrors desktop-helper/BrowserPolicy.swift `browserBundlePrefixes`. */
exports.BROWSER_BUNDLE_PREFIXES = [
    'com.brave.Browser.',
    'com.google.Chrome.',
    'com.microsoft.edgemac.',
    'com.operasoftware.Opera',
    'com.vivaldi.Vivaldi.',
    'org.mozilla.firefox.',
].map((b) => b.toLowerCase());
/**
 * Standalone Web App shim prefixes (macOS 14+ Safari and Safari Technology
 * Preview "Add to Dock" Web Apps, Orion Web Apps, and Chromium app shims);
 * mirrors desktop-helper/BrowserPolicy.swift `browserWebAppPrefixes`.
 */
exports.BROWSER_WEB_APP_PREFIXES = [
    'com.apple.Safari.WebApp.',
    'com.apple.SafariTechnologyPreview.WebApp.',
    'com.kagi.kagimacOS.WebApp.',
    'com.kagi.orion.WebApp.',
    'org.chromium.Chromium.app.',
].map((b) => b.toLowerCase());
/**
 * System archive-expansion and disk-image mounter utilities that stay denied
 * across Hub and helper confinement (mirrors desktop-helper/Confinement.swift
 * `denySystemUtilityBundleIds` alongside the vendored golden `denyBundleIds`).
 */
exports.HARD_DENIED_SYSTEM_UTILITY_BUNDLE_IDS = new Set(['com.apple.archiveutility', 'com.apple.DiskImageMounter'].map((b) => b.toLowerCase()));
/** Apps that are never "Always" besides browsers. */
exports.NEVER_ALWAYS_BUNDLE_IDS = new Set(['com.apple.mail', 'com.apple.MobileSMS', 'com.apple.finder'].map((b) => b.toLowerCase()));
/** A bundle id as macOS allows it (reverse DNS; no spaces or controls). */
var appIdCodec_1 = require("./appIdCodec");
Object.defineProperty(exports, "BUNDLE_ID_RE", { enumerable: true, get: function () { return appIdCodec_1.BUNDLE_ID_RE; } });
/** Pure: the tier of a bundle id (case-insensitive, like macOS). */
function appTierOf(bundleId) {
    const b = bundleId.toLowerCase();
    if (exports.HARD_DENIED_BUNDLE_IDS.has(b) ||
        exports.HARD_DENIED_SYSTEM_UTILITY_BUNDLE_IDS.has(b) ||
        exports.HARD_DENIED_BUNDLE_PREFIXES.some((p) => b.startsWith(p)) ||
        exports.BROWSER_BUNDLE_IDS.has(b) ||
        exports.BROWSER_BUNDLE_PREFIXES.some((p) => b.startsWith(p)) ||
        exports.BROWSER_WEB_APP_PREFIXES.some((p) => b.startsWith(p))) {
        return 'denied';
    }
    if (exports.NEVER_ALWAYS_BUNDLE_IDS.has(b)) {
        return 'never_always';
    }
    return 'normal';
}
