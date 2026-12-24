# Changelog

This document tracks all version releases, core architecture adaptations, and feature updates for Antigravity-Chinese-Localization.

---

<a id="v2431-2026-12-24"></a>
## v2.43.1 (2026-12-24) — Zero-Delta Official v2.43.1 Hotfix Adaptation & Upstream Cold-Start Language Deadlock Fix Verification (Refs #203/#204/#205)

### 1. Official v2.43.1 Audit & Cold-Start Deadlock Fix Verification
- **Upstream Hotfix Audit**: Inspected official `v2.43.1` `language_server.exe` embedded `main.js` (`+1,189` bytes): confirmed Google's single patch fix (`Restores the Language setting in Appearance for returning signed-in users.`) refactors `v2.43.0`'s deadlocking `V6e` callback into `v7e` / `t7e` so `setEnabled(true)` is no longer trapped behind signed-out/onboarding transitions (#203).
- **Staged Rollout Status**: `customFlag: "enable-i18n"` remains behind server-side Mendel staged rollout — accounts already in the experiment cohort now see the official Language menu immediately on `v2.43.1`, while non-bucketed accounts still default to English and remain fully supported by this patch.
- **Exact Zero-Delta Sync**: Verified all `1,204` entries in official `v2.43.1` (`826` packed + `378/378` `app.asar.unpacked`) and embedded `i18n/` — apart from `package.json` bumping `2.43.0 -> 2.43.1`, all `212/212` `dist/*.js` modules, `7,577` `en.json` / `zh-CN.json` strings, `1,830` `data-testid`s, and Electron Fuses (`101100011`) are byte-identical to `v2.43.0` (`+0/-0/~0`).

### 2. Packaging & Full Regression Verification
- **Version Parity & Ready Archive**: Bumped `package.json`, `extracted/package.json`, `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), and Control Center `index.html` to `2.43.1`; retains all **`7,067` static keys (`0` duplicates, `0` case conflicts)**, **`118` `coreWords`**, **`821` `DYNAMIC_RULES` (`736` prefix-indexed + `85` wildcards)**, and **0 regressions** across all `7,418` official `zh-CN.json` CJK entries.
- **Slim Spec & TDD Gate**: Rebuilt `app.asar.ready` at **`11,288,863` bytes (`10.77 MiB`)** (SHA-256: `6f9e6c9d64048d78cf6edfe68c66d2cc9d2f248bce48d08c0b5518efee603b4f`, `212/212` `dist/*.js` + `378/378` unpacked aligned), with **94/94 TDD suites 100% ALL GREEN**.

---

<a id="v2430-2026-12-23"></a>
## v2.43.0 (2026-12-23) — Full Official v2.43.0 Adaptation: Rewritten Onboarding Modal, Native Memory, Response Language, Custom Marketplaces, Media/CSV/PDF Viewers & P0/P1 User-Content Shields (PR #194 `@mojingjing-git`, PR #195 `@renayorha`, PR #196 `@Violet-Evergarden1041`, PR #198 & PR #199 `@zzj2004`)

### 1. Official v2.43.0 Audit & Main-Process Architecture Sync
- **Upstream `enable-i18n` Audit**: Inspected official `v2.43.0` `language_server.exe` embedded web UI and `app.asar`: upstream `i18n/zh-CN.json` reached **`97.90%`** CJK coverage (`7,418 / 7,577` entries), while `enable-i18n` remains behind server-side Mendel staged rollout, leaving standard installations in English by default.
- **Full Main-Process & Unpacked Parity (PR #194 `@mojingjing-git`)**: Synced all **`1,204`** entries in official `v2.43.0` (`826` packed files including `212/212` `dist/*.js` with `+1` new `dist/computer/hubWindowSpace.js` for Foreground Side-by-Side Stage Mode, plus exact `378/378` `app.asar.unpacked` parity and zero CRLF drift in `extracted/node_modules/`); Electron Fuses remain unchanged at `101100011`, and `localize.js` applies with **0 skips**.
- **Native Context Menus & Clipboard Permission Dialog (PR #195 `@renayorha`)**: Added 4 Command-ID context menu entries (`feedback-good`, `feedback-bad`, `holiday-hat-hide-menu-item`, `open-in-new-tab`) to `localize.js`, and localized `dist/webviewBrowser.js` `promptClipboardRead` Clipboard access prompts while preserving `origin`, `defaultId: 1`, `cancelId: 1`, and `noLink: true`.
- **Windows Batch Unlocalized-Archive Guard & Save Prompts (PR #199 `@zzj2004`)**: Added `Test-LocalizedAsar` verification (exit code `23` -> `:LEGACY_NOT_LOCALIZED`) to both precheck and install phases in `一键更新汉化.bat`, and fixed truncated pre-close save reminders in install/restore flows.

### 2. Full v2.43.0 Web UI Coverage, 4 Partial-Translation Fixes & 7 Media `aria-label` Trap Fixes
- **Community PR Integrations & 32 Audit-Delta Entries (`+180` net zero-duplicate static keys, `+6` dynamic rule buckets)**:
  - **PR #194 (`@mojingjing-git`)**: Integrated 20 quota/plan, custom workspace creation, and remote-peer entries aligned with upstream `zh-CN.json` wording and the `账户` terminology guard.
  - **PR #195 (`@renayorha`)**: Integrated 122 unique entries covering media/PDF controls, custom marketplaces, native Memory (`Memory` / `Saved memories`), Local Machine Bridge / paired devices, Response Language, Notification badge, Holiday Hat, redesigned Settings Import modal (including `Prompts -> 提示词`), and remote computer permissions; polished `Manage your plan, model quota, and credits.` -> `管理您的订阅方案、模型配额和 AI 点数。` and `bundle-detail` to `由您的组织管理`; upgraded `Cost summary:` to preserve `$0.020` / `1.2K/42` precision and expanded `settingsKeywords`.
  - **PR #196 (`@Violet-Evergarden1041`)**: Integrated 6 media/memory/account-connection entries and 8 dynamic rules (`<field> color picker`, `Open image/video preview N of M`, `View video attachment N`, `Delete side question: <title>` -> `删除分支问题：<title>`, `Authenticated as <user>`); reconciled `<name> has not synced yet...` with DOM-scoped `[data-testid="marketplace-unsynced"]` protection (no global wildcard) and official `zh-CN.json` copy.
  - **PR #198 (`@zzj2004`)**: Protected `context-provider-hover-card-{link,title,description}` (keeping `context-provider-hover-card-copy` translatable) and scoped `Red` / `Amber` / `Subtle` strictly to toggle buttons inside `sidebar-notification-badge-color-setting-row`.
  - **v2.43.0 Audit Delta (`+32` static keys)**: Added 20 `v2.43.0` static UI entries (`Authorize`, `Beta`, `Summary`, `Archive Cloud Conversation`, `Daily Limit Remaining`, `Custom Language`, `Add marketplace`, `Failed to load video/audio`, `Remote Execution/Project/Agents/Permissions/Conversations`, `New Custom Workspace`, etc.) plus all 12 strings from the rewritten `Before you get started` onboarding modal (both curly and straight apostrophe variants).
- **4 Partial-Translation Bugs & 7 Media `aria-label` Verb-Fallback Traps Fixed**:
  - Fixed `Managed by the Memory plugin. Disable the plugin to turn off or switch to built-in Memory.` and rejected multi-sentence `Managed by X. Y.` strings from generic fallback corruption;
  - Fixed `Connecting to your cloud conversations...`/`…` and excluded `your cloud conversations` / `terminal` from the generic host regex;
  - Fixed both `Could not apply the selected permissions: ...` (`remote computer permissions` / `organization permission policy`) strings and custom remote machine permission-unavailable reasons;
  - Checked exact `dictionary` / `lowerDictionary` and `ARIA_EXACT_MEDIA_LABELS` before verb fallbacks in `translateAriaActionLabel`, eliminating all 7 media `aria-label` traps (`Pause/Play/Mute/Unmute video/audio`, `Toggle loop`);
  - Added `Select workspace, current: ` parity and new v2.43.0 dynamic templates (`Imported N items.`, `Loaded (image|video|audio) from ...`, `Click to load ...`, `Playback speed ...`, `Subagent: ...`, all 5 rate-limit refresh duration templates with `less than a minute` formatting, guarded `Import from <app>`, `Authorize in <app>`, `Stop all N items`, `View [all] N comments`, `Comment on <title>. Open`, etc.).

### 3. P0 & P1 DOM User-Content Shields & Packaging Verification
- **P0 Deep Container Shields (`PROTECTED_CONTENT_CONTAINER_TESTIDS`, unlimited nesting depth)**: Shielded `csv-scroll-viewport` (all headers/cells & `title` protected while keeping filter bar translated), `pdf-text-layer` (PDF.js text overlay shielded while viewer chrome stays translated), `inline-artifact-comment-quote` & `inline-artifact-comment-body` (while carving out `inline-artifact-comment-header` & `inline-artifact-comment-view-all` both standalone and inside `.group/user-input-step`), plus `running-subagent-title`.
- **P1 Scoped Shields**: Shielded `inline-artifact-comment-header` inner artifact titles (while translating outer `评论于` / `打开` & `title`/`aria-label`), `settings-fullscreen-breadcrumbs` 2nd crumb under `Projects`/`Workspace` (allowing `Unknown Project`/`Unknown Workspace` and normal settings paths), `mcp-app-context-group-pill` / `mcp-app-context-group-item` body & popover header (keeping remove button `aria-label` translated), custom `marketplace-*` names/descriptions (keeping built-in `All marketplaces`/`Built-in marketplace` translated), `run-command-target-badge` inner `environmentId` (keeping outer `title="环境：..."`), and `inline-audio-player` / `inline-video-player` filenames, captions & `<video aria-label>` (allowing `Generated media` and playback controls).
- **Packaging & Verification**: Static dictionary expanded to **`7,067` keys (`+180` net, `0` duplicates, `0` case conflicts)**, `coreWords` **`118`**, `DYNAMIC_RULES` **`821` groups (`736` prefix-indexed + `85` wildcards)**, **0 regressions** across all `7,418` CJK entries of official `zh-CN.json`, slim `app.asar.ready` **`11,288,863` bytes (`10.77 MiB`)** (SHA-256: `0c76f60e9f4c237fe500024a6e91b2b664a15b08cf3f7ab7db9e1dd0ce31ac8a`, `212/212` `dist/*.js` + `378/378` unpacked aligned), added `tests/ticket-76-v2430-features.test.js` and `tests/v243-preview-retry-copy.test.js`, with **94/94 TDD suites 100% ALL GREEN**.

---

<a id="v2420-2026-12-18"></a>
## v2.42.0 (2026-12-18) — Full Official v2.42.0 Adaptation: Computer Use, Remote Control Pairing, Native Audio Dictation, Plugin Bundle Auto-Updates & Paused Environments, plus Auto-Restore Guard & Code/WSL Protections (PR #183 `@jchen0102`, PR #186 & PR #187 `@zzj2004`)

### 1. Official v2.42.0 Teardown & Main-Process Architecture Sync
- **Upstream `enable-i18n` Progress Audit**: Inspected official `v2.42.0` `language_server.exe` embedded web UI and `app.asar`: upstream expanded bundled locales from 16 to 30 and grew `i18n/zh-CN.json` to `7,311` keys (`7,003` CJK / `95.79%`, `245` still English), adding the Settings display-language string and `userCohort: ["google", "external"]`; however, `i18n` remains default-disabled (`enabled: false`, gated behind remote flag `enable-i18n`), so standard upgrades still render in English.
- **Full Main-Process & Unpacked Parity**: Synced all `825` packed files (`211/211` `dist/*.js`: `+14` added including `computer/desktopHelperDriver.js`, `computer/browserDeniedNotice.js`, `computerActuator/intentFacade.js`, `scriptJailLockdown.js`; `-5` deprecated `browserEngine/*` & per-OS computer drivers removed; `80` updated) and `378/378` `app.asar.unpacked` files; Electron Fuses remain `101100011` and `localize.js` applies with **0 skips**.

### 2. Full v2.42.0 Web UI Coverage, Zero Half-Translations & 9 New User-Content Shields
- **Complete v2.42.0 Feature Coverage (`+144` net zero-duplicate entries, `+7` first-token-bucketed rule groups)**: Added full translations for Computer Use progress & org browser policy notices, Remote Control 10-digit/QR pairing & device management, Native Audio Dictation & network/TLS/quota errors, Plugin Bundle auto-updates, expanded Chrome Cookie Import templates, Paused Environment media/PDF/workspace resume prompts, Token Cost popover (`Input`/`Output`/`Cache` / `Turn` / `Tot`), Fork in New Sandbox, and Display Language Settings; resolved 5 half-translation collisions (`Updated N plugins/sites`, `Add bundle installs N plugins`, `Added plugins sync...`, `Retry loading media`, `Imported N cookies from Chrome.`).
- **9 New User-Content Shields & 4 Markdown Widget Carve-Outs**: Protected `computer-app-policy-path`, `permission-upload-file-{label,path,stem,tail}`, `configure-branches-folder-label`, `compact-media-caption`, `rc-pairing-code`, and `custom-mcp-server-url-readonly` inside `V241_USER_CONTENT_TESTIDS`; carved out `chat-automation-card-{enable,open}` and `webview-picked-element-{add-to-chat,comment}` inside Markdown; expanded `translateAriaActionLabel` for automation details and `Update`/`Updating`/`Dismiss`/`Unpair` actions.
- **Zero Regressions on Official `zh-CN.json`**: Verified **0** accidental modifications across all `7,003` CJK entries in upstream `v2.42.0` `zh-CN.json` while covering `203/308` remaining untranslated English strings.

### 3. Community PR Integrations (PR #183, PR #186, PR #187, PR #192)
- **Built-in `zh-CN` Verification Guide (PR #183 `@jchen0102`)**: Added `docs/native-zh-cn-verification.md` and bilingual README links for window-level locale verification and offline dictionary compatibility checks.
- **Auto-Restore Unlocalized Archive Guard (PR #186 `@zzj2004`)**: Reused `isLocalizedAsar` across candidate discovery, pre-flight checks, and pre-rename staging verification in `auto-restore.js` so misplaced official stock archives never shadow valid cached/remote patches or falsely report `RESTORED` (+4 regression tests).
- **Empty Code Attribute Shield, WSL Distro Preservation & Native A11y Labels (PR #187 `@zzj2004`)**: Fixed empty-value `data-code=""` bypass via `hasCodeMarker()`, preserved user WSL distro names under `Connect to WSL`, fixed untitled `Open image 2 of 4, 3 more` parsing, added `<html lang="zh-CN">` to 5 standalone native HTML pages, and localized the Passkey QR code `aria-label`.
- **Automation Dates, Command-ID Context Menus & User-Name/Diagnostics Isolation (PR #192 `@renayorha` + follow-up hardening)**: Localized 3 `main.js` startup error dialog bodies at display time only (keeping raw `err.message` & console logs in English); upgraded `ipcHandlers.js` context menus to Command-ID translation while preserving user-named `group-`/`project-` items; added leap-year/timezone-aware automation dates, ICU `\u202f` NNBSP time handling, straight/curly quote terms matching, multi-dot `Web search prioritized` domain support, same-screen "Local Permissions" copy alignment, and `extracted/** -text` in `.gitattributes` to stop Windows `autocrlf` drift.
- **Packaging & Verification**: Dictionary updated to **`6,887` keys (`0` duplicates, `0` case conflicts)**, `coreWords` **`118`**, `DYNAMIC_RULES` **`815` groups (`730` prefix-indexed + `85` wildcards)**, slim `app.asar.ready` **`10,748,443` bytes (`10.25 MiB`)** (`211/211` `dist/*.js` + `378/378` unpacked aligned), with **92/92 TDD suites 100% ALL GREEN**.

---

<a id="v2412-2026-12-17"></a>
## v2.41.2 (2026-12-17) — Official v2.41.2 Sync, 24.7x Faster Settings Tab Switching, macOS Session Preservation & Native Chinese Launcher (PR #176 `@renayorha`, Fixes #178, PR #179 & PR #180 `@jchen0102`)

### 1. Official v2.41.2 Verification & Zero-Diff Main-Process Sync
- **Upstream Release & `enable-i18n` Audit**: Official `v2.41.2` is a targeted session-stability hotfix (fixing an issue that could unexpectedly sign users out of active sessions); inspected `language_server.exe` embedded web UI and `app.asar`, confirming `enable-i18n` remains gated behind the remote feature flag with no user-facing Settings language switcher yet, and both `i18n/en.json` and `i18n/zh-CN.json` are byte-identical to `v2.41.1`.
- **Full Main-Process & Unpacked Parity**: Verified all `816` packed files (`202/202` `dist/*.js` + `node_modules`) and `378/378` `app.asar.unpacked` files in official `v2.41.2` — every file except `package.json` (`2.41.1 -> 2.41.2`) is byte-identical, Electron Fuses remain patch-friendly, and `localize.js` applies with **0 skips**.

### 2. Web UI Polish, Sidebar Location Carve-Out, PR #176 & Issue #178 Speedup
- **Sidebar `· This computer` Carve-Out, Top-Bar `Apps` Title & Remaining Native UI Copy**: Whitelisted system location suffixes (`· This computer -> · 本机`) inside `project-header-machine` while keeping project names and custom SSH hostnames 100% shielded, and whitelisted built-in `Apps -> 应用` inside `plugin-view-title-bar-title` / `mobile-plugin-view-title` for sidebar/top-bar consistency; also added 7 remaining native UI entries/rules (`Hey there!`, `example:\n...`, `e.g. Api-Token`, `N item(s)`, `<coverage> · Expires ...`, `<reason> N skill(s) was/were not uploaded.`).
- **Bundled PR #176 (`@renayorha`) & Issue #178 Fix**: Ships PR #176 (sidebar relative times, expanded Markdown table modal, automation copy & custom-name protection) alongside the Issue #178 DOM engine optimization (per-pass O(1) 21-bit ancestor bitmask, zero `querySelector`, `requestIdleCallback` route debounce: `144.97 -> 5.88 ms` incremental Settings switch, **`24.7x` faster**).

### 3. macOS Signed-Launch Session Preservation & Optional Native Launcher (PR #179 & PR #180 by `@jchen0102`)
- **Preserve Running App on Localization Failure (PR #179)**: Refined `src/macos-launch.js` across all 4 lifecycle states so `--launch-signed` timeouts, injection errors, or pipe disconnects never send `SIGTERM`/`SIGKILL` to a live official Antigravity session, instead leaving it running in English with clear guidance while releasing all timers, listeners, and pipe fds (`child.once('error')` + `connectPipe.close()` cleanup fixes).
- **Optional Native macOS One-Click Chinese Launcher `Antigravity 中文版.app` (PR #180)**: Added an opt-in `macos-launcher/` toolkit (`./macos-launcher/build.sh --install`) reusing `src/` dictionary and anonymous pipe launch logic directly (zero TCP ports, Google `EQHXZ8M8AV` `codesign` + `spctl` verification, `getpgid`/`ESRCH` liveness checks, graceful `terminate()`), leaving Windows/Linux and `default.zip` untouched; added `tests/macos-native-launcher.test.js`.
- **Full Packaging & Verification**: Dictionary now holds **`6,742` keys (`0` duplicates, `0` case conflicts)**, **`118`** `coreWords`, **`808` `DYNAMIC_RULES` (`724` prefix + `84` wildcards)**, **0 mangles** across all 6,299 official `zh-CN.json` entries, slim `app.asar.ready` **`10,060,730` bytes (`9.59 MiB`)** (`202/202` `dist/*.js` + `378/378` unpacked parity), and **92/92 TDD test suites 100% ALL GREEN**.

---

<a id="v2411-2026-12-15"></a>
## v2.41.1 (2026-12-15) — Official v2.41.1 Sync: Inline Widgets, Upload Limits, Org Allowlists & Cloud Automations, Markdown Carve-Outs & User-Content Shields, Official `enable-i18n` Coexistence, Opt-In Cloud Auto-Restore & System Proxy Tunneling (Closes #171/#154/#160/#165, PR #170 `@zzj2004`, PR #161 `@pingshengyanyuren-a11y`, PR #162, PR #159 `@Muzhen2000`, PR #158 `@renayorha`, Curated PR #169 `@Justin-Mai`)

### 1. Official v2.41.1 Main-Process Sync, Unpacked Parity & macOS Signed-Launch Hardening (PR #170, Issue #165, Issue #171)
- **File-by-File `v2.41.1` `app.asar` Sync**: Audited all `202` `dist/` modules in official `v2.41.1` (removed 3 retired TLS cert modules `dist/actuator/pinnedLsCert.js`, `dist/actuator/testCerts.js`, `dist/certTrust.js` as local/SSH language-server connections migrated to loopback HTTP/h2c; synced 44 upstream-modified modules; `node_modules/` 987/987 byte-identical), achieving **0 skipped** main-process patches in `localize.js` plus 2 new disconnect details in `dist/remote/remoteManager.js` (`无法加载 ${label} (...)。` and `窗口意外停止 (${reason})。`).
- **Fixed `chrome-devtools-mcp` Root Unpacked Parity (PR #170 by `@zzj2004`)**: Updated `packAsar()` `--unpack-dir` to `**/chrome-devtools-mcp{,/**}` so root `LICENSE` and `package.json` stay `unpacked: true`, matching official `v2.41.1` `app.asar.unpacked` at exact **378/378** parity with automated assertions in `tests/verify-ready-asar.js` and `tests/asar-version.test.js`.
- **macOS `--launch-signed` Hardening (PR #159 by `@Muzhen2000` + Issue #165)**: Adapted upstream `v2.40.0+` `WINDOW_ORIGIN` shift to `http://127.0.0.1`; hardened `src/macos-launch.js` with `probe?.result?.value` guards, `Page.loadEventFired` injection retry, and opt-in sanitized diagnostics (`ANTIGRAVITY_LAUNCH_DEBUG=1`, zero new CLI flags, never logging URLs, tokens, or page titles).

### 2. Full v2.41.1 Web UI Coverage, PR #169 Cherry-Picks & `chrome.i18n` Single-Node Adaptation
- **Full v2.41.0 / v2.41.1 Feature Coverage (`+325` net zero-duplicate static entries, `+43` dynamic rule buckets, `+16` scoped `aria-label` action rules)**: Localized manual plan/quota refresh (`Refresh plan and quota`, etc.), Overview browser launcher & high-stakes browser actions, inline interactive widgets & `Add to Chat` quoting, local binary/Office `Reveal in Finder` / `Show in File Explorer` / `Show in File Manager` & `Download <file>`, upload limit modal & Google Drive (`@drive`) CTAs, MCP Store org allowlist banner + `by Organization` / scoped `Approved` / `Blocked by Organization Policy` badges, cloud automation credential expiry, config migration (Claude Code/Codex/Cursor), and Hooks lifecycle copy.
- **Curated PR #169 (`@Justin-Mai`) & Half-Translation Elimination**: Integrated `Enlarged media` / `Secondary action`, the `No messages in last N steps, load older, showing X of Y` pre-wildcard fix, and all 16 dynamic rules (with `(optional)` protection on `Sign in to X` and dotted-domain support on `Couldn't import cookies`); tightened 15 colliding rules eliminating partial-translation bugs like `Added plugins are available...`, achieving **0 half-translations, 0 non-idempotent hits, and 0 `$` corruptions** across all 5,307 unique `en.json` strings.
- **Collapsed Single-Node `chrome.i18n` Templates & 4-Arg Media Previews**: Added single-node rules for formerly multi-`TextNode` JSX templates collapsed by upstream `chrome.i18n.getMessage` (`Invited by @<handle>`, `You're in control — the agent has stopped. Finish in <app>...`, `Already turned on <feature>?`, `<N> of <M> tokens` / `<N> / <M> tokens (<P>%)`, `Review N comments` → `审查 N 条评论`, `N available` → `N 次可用`, `Open <APP> to review and allow this action.`, `Command:`, `Opened from <path>`, etc.), and extended `translateMediaAccessibility` for 4-arg `, N more` media previews.

### 3. Markdown Widget Chrome Carve-Outs, v2.41.1 User-Content Shields & Official `enable-i18n` Coexistence
- **Selective `[data-markdown-root]` Official Chrome Carve-Outs**: Verified inline widget iframes (`agent-embed-iframe` / `artifact-dynamic-ui-iframe` / `cos-canvas-iframe`) run sandboxed without `allow-same-origin` (completely isolated from our translator), and added bounded `translateMarkdownCarvedOutSubtrees` + blocker ancestor guards to translate 8 official Markdown-embedded controls (`html-selection-add-to-chat`, `html-selection-comment`, `agent-embed-open-button`, `code-block-preview-toggle`, `markdown-table-menu`, `plugin-card-fallback`, `chat-credential-card-action`/`scope`) while strictly skipping adjacent AI prose, `<pre>`/`<code>`, `markdown-code-block-preview`, and `chat-credential-card-hosts`.
- **v2.41.1 User-Content & Dynamic-Name Shields (`isProtectedV241UserContentSelf`)**: Protected sidebar agent hover cards & threads (`sidebar-agent-hover-card-*`, `sidebar-agent-thread-*` + `title`), coordinator cards & `selected-agent-chip`, side-question/subagent/running-group dynamic titles, bare filenames in binary/Office no-preview fallbacks (`binary-file-no-preview`, etc.), MCP store titles (carving out inner `by Google`/`by Organization` trust badges) & custom MCP server names/commands/outer `title`, `permission-trigger-command` `span.font-mono` + parent `title`, `plugin-detail-footer-author`, automation/doc titles, Webview download/prompt content, external link URIs, browser URL/IME preedit, live user turns, credential hosts, LSP hovers, frontmatter, mention chips, and feed replies.
- **Official `enable-i18n` (`zh-CN.json`) Stress Test & 8 Official Sentinel Guards**: Stress-tested all `6,299` official CJK entries in `v2.41.1` `zh-CN.json` — **0 mangles** across `translateString` (raw & with `"Settings"` substituted) and `translateAriaActionLabel`, while cleanly backfilling **450/658** strings left untranslated upstream; added all 8 official `zh-CN` sentinel protections (`文件路径面包屑导航`, `修改项目/工作区名称`, `按轮次`, `回溯到以下消息之前：`, `此计算机`/`这台电脑`, `新工作树`, `原始对话`, optional trailing `。` on empty settings search) so protection stays intact if upstream ever enables `enable-i18n`.

### 4. Opt-In Cloud Release Fetch for `--auto-restore --fetch-remote` (PR #161 by `@pingshengyanyuren-a11y`, Closes #154)
- **Offline-First Default with Opt-In Cloud Recovery**: Preserves pure-offline default behavior for `node localize.js --auto-restore` while adding explicit `--auto-restore --fetch-remote`; queries GitHub Releases via proxy-aware `release-manager.js`, selects the highest normalized matching version on the page (`compareNormalizedVersionsDesc`), enforces SHA-256 + `withCachedFile` version checks & `writeLock`, and fails closed with exit code `2` on unadapted/offline/verification failures.

### 5. System Proxy Tunneling, Markdown Release Notes, Settings Search & Full 47-Bug Hardening (Issue #160, PR #158 `@renayorha`, PR #162/#164/#166/#172/#173)
- **Zero-Dependency System & Env Proxy HTTP `CONNECT` Tunneling (Issue #160)**: Added `src/proxy-https.js` to auto-discover `HTTPS_PROXY`/`HTTP_PROXY`/`ALL_PROXY` (`NO_PROXY`-aware) and Windows Registry / macOS `scutil --proxy` settings with end-to-end `tls.connect({ rejectUnauthorized: true })` and strict credential isolation.
- **Control Center Markdown Release Notes, Settings Quick-Chips & 24-Hour Schedules (PR #158 / PR #162)**: Added safe Markdown rendering for release notes and a GitHub repository footer link; hardened Settings Search quick-chips and added `formatAutomationSchedule` 24-hour schedule formatting.
- **4-Domain 47-Bug Hardening & Packaging Verification**: Resolved offline batch Enter crash, `/api/launch` uncaught errors, UNC bypass, `utils.js` re-patch, `ENOTDIR` invalid `.app` 500s, proxy mid-CONNECT abort, backup TOCTOU/SemVer, DOM carve-out/idempotency fixes, and Control Center UI state races. Dictionary now stands at **`6,737` keys (`0` duplicates, `0` case conflicts)**, **`118`** `coreWords`, **`807` `DYNAMIC_RULES` (`723` prefix + `84` wildcards)**, slim `app.asar.ready` **`10,055,190` bytes (`9.59 MiB`)** (`202/202` `dist/*.js` + `378/378` unpacked parity), with `tests/ticket-75-v2411-features.test.js`, `tests/auto-restore-fetch-remote.test.js`, and Settings tab-switch DOM budget/debounce assertions in `tests/ticket-61-long-conversation-perf.test.js` (**91/91 TDD test suites 100% ALL GREEN**).

### 6. v2.41.1 Hotfix Hardening: Settings Tab-Switch Lag Elimination & Sidebar/Table/Automation Polish (PR #176 `@renayorha`, Fixes #178)
- **Eliminated Settings Tab-Switch Lag & Frame Drops (Issue #178)**: Root-caused and resolved the `+102%` `v2.41.1` Settings tab-switch regression across 4 hotspots: (1) added per-sync-pass O(1) `syncPassSkipCache`, top-down inherited 21-bit ancestor bitmask context (`syncPassAncCache`), and `syncPassNonComposerSelfCache` / `syncPassNonComposerTreeCache` inside `beginSyncPass` / `endSyncPass`, collapsing $O(D^2)$ repeated ancestor walks in `shouldSkipNode`, `isNonComposerProtectedSelf`, and `collectSafeLeafTextNodes` to at most one O(1) evaluation per element; (2) replaced `querySelector(':scope > button[data-testid="thinking-collapsible-trigger"]')` with parent-cached `findDirectThinkingTriggerChild` (dropping `17,036` CSS engine queries per switch to `0`); (3) added class/attribute pre-guards in `isProtectedV241UserContentSelf` and fixed `hasAttr` falsy fallthrough; (4) debounced route-change / `focus` / `visibilitychange` backstop scans through `scheduleDeferredSafeScan` + `requestIdleCallback` to stop synchronous full-`document.body` scan storms during tab transitions. On an 800-node Settings + Sidebar tab-switch benchmark: incremental tab mount dropped from `144.97 ms` to **`5.88 ms` (`24.7x` faster)**, full panel + scan dropped from `279.59 ms` to **`14.96 ms` (`18.7x` faster)**, `getAttribute` fell **97.1%** (`634,339 -> 18,243`), `closest` fell **99.7%** (`17,224 -> 51`), `querySelector` hit **`0`** (`17,036 -> 0`), and `matches` fell **99.8%** (`236,907 -> 409`).
- **Completed v2.41.1 Sidebar Relative Times, Markdown Table Modal & Automation Copy (PR #176 by `@renayorha`)**: Added sidebar relative-time phrases, Markdown expanded-table modal labels (`Expanded table` / `Table`), and automation/rule hints while strictly shielding custom conversation titles and `composer-connector-row` connector names.

---

<a id="v2400-2026-12-12"></a>
## v2.40.0 (2026-12-12) — Official v2.40.0 Sync: Mode-Based Model Selector, Live Workspace/Local Chrome Browser, Project Invitations, Plugin Sync, Rewind/Queue Shields, Plus Core Performance & Control Center Upgrades (PR #139 `@Justin-Mai`, PR #153 `@liominsb`, Curated PR #156 `@renayorha`)

### 1. Official v2.40.0 Main-Process Audit & Refactoring Adaptation
- **Full `v2.40.0` `app.asar` File-by-File Sync**: Audited all `210` non-`node_modules` files in official `v2.40.0` (`+3` new internal modules `dist/actuator/rendererProxy.js`, `dist/certTrust.js`, `dist/desktopHost/finalScreenshots.js`; `69` modified modules; `0` diffs across `node_modules/`; Electron Fuses remain patch-friendly), synced in pure LF into `extracted/` with **0 skipped main-process patches**.
- **Adapted 4 Upstream Main-Process Refactors**:
  - Official builds extracted custom window control labels from `dist/loadingOverlay.js` into `dist/customWindowControls.js` (`WINDOW_CONTROL_LABELS`); added a dedicated patch in `localize.js` while retaining legacy `loadingOverlay.js` compatibility;
  - Updated `dist/remote/disconnectedPage.js` for the `BUTTON_LABELS` → `BODY_BUTTON_LABELS` rename (backward-compatible);
  - Updated `dist/remote/remoteManager.js` and `dist/remote/sshArgs.js` to drop the removed `restartSheet` deferred-restart flow and localize the new `SERVER_TOO_OLD` error copy.

### 2. Full v2.40.0 Web UI Coverage & Multi-Node Stitching Fixes
- **Mode-Based Model Selector & Banked Resets**: Localized the redesigned mode-based model picker (`Mode`, `Choose model`, `Out of quota`, `Out of quota · resets in ...`, `About thinking effort`, `Low–High`, `<model> · High`, and all mode/effort `aria-label` templates); fixed singular `Redeemed ... Gemini 5-hour limit` translation; added `N left` and `Banked resets vault` while keeping `Orchestrator` verbatim.
- **Workspace/Local Chrome Live Browser, Project Invitations & Org Policies**: Localized `Local Chrome`, `Open in Workspace`, `Watch live`, `Browser is working`, `No active browser session`, embed slow/blocked banners, Computer Subagent watch-live status (`Starting/Started Computer Use, Watch live`), `Cloud (cloning)` run-location status, Project Invitations (`project-invites-*` counts/actions/status), org-disabled remote-agent banners, cross-device plugin sync notes, OAuth callback completion pages, ABFS Workspaces, archived sidebar sections, dictation error states, automation search empty states & duplicate ID validation, Gerrit review badges, and citation source labels.
- **Multi-Node Stitching & Accessibility Fixes**: Added 2/3/4-`TextNode` rules in `tryCombinedSentenceTranslation` to eliminate trailing plural `s` glitches in `artifact-review-popup` (`Submit comments` → `提交评论`, `Review 3 comments` → `审查 3 条评论`), localize `project-invites-list` `Invited by @{user}` while locking the username node, and handle 3-slot `Hold <kbd>Shift</kbd> to upload`; upgraded `translateMediaAccessibility` for indexed carousel labels (`Open image/video preview N of M`) and added tab `Mute/Unmute/Unpin` + built-in tab role `aria-label` rules inside `translateAriaActionLabel` (without disturbing plain-text anti-false-positive guards).
- **Curated Community PR #156 (`@renayorha`)**: Adopted 30 genuinely uncovered net-new entries valid in `v2.40.0`, 2 translation accuracy fixes (removing inaccurate "免费" from AI credit overages and fixing `Cut me off` → `打断我说话`), and 2 `dom-translator.js` isolation fixes (bare `file-title-name` without `data-file-uri` and localized `Forked from` prefixes) while preserving repository terminology.

### 3. 10 New v2.40.0 User-Content & Dynamic-Name Shields
- Extended `shouldSkipNode` (`isProtectedV240UserContentSelf`) and `translateElementAttr` with zero-`.textContent` hot-path shields covering: `mobile-deployment-name`, `model-selector-row-label-text` (allowing `Default (Gemini Pro)`) & `model-selector-custom-item`, `update-confirm-modal` active conversation `<li>` titles, `project-invites-list` project names & execution identities (allowing `Admin`/`Member` and action buttons), `rewind-request-step` user summaries & `title` attributes (allowing `Rewind to before`), `queued-message-drag-overlay` & `[data-queued-msg-id]` queued message bodies (allowing `Empty message` / `N comments` & action bars), `coordinators-show-item` (allowing fallback `Coordinator`), `sidebar-agents-show-item` names/identities & wrapper `title` (allowing `Non-admin` badge), and `sidebar-agent-row-*` names & plain `title` (translating only trailing `(Disabled)` while preserving shared icons and provisioning status).

### 4. Core Performance Upgrades & Control Center State Consistency Refactor (PR #139 `@Justin-Mai`, PR #153 `@liominsb`)
- **Streaming Partial ASAR Fingerprinting & Batched File I/O**: Exported `readAsarHeader` / `resolveAsarEntry` from `asar-version.js` and unified `isLocalizedAsar` in `src/backup-utils.js` (eliminating 3 duplicate implementations by reading targeted slices via header offsets with a 256 KiB sliding-window fallback); introduced `createBatchFilePatcher()` in `localize.js` to collapse 250+ synchronous main-process replacements into at most one read and one write per file.
- **First-Token Dynamic Rule Bucketing, Attribute Memoization & Deduplication**: Refactored dynamic matching into **`769` `DYNAMIC_RULES`** (`685` first-token indexed in `DYNAMIC_PREFIX_BUCKETS` + `84` fallback `DYNAMIC_WILDCARD_RULES` merged in strict order), paired with `translatedAttrs` `WeakMap` and `longMissCache` (256-entry FNV-1a-32) for a **`4.24x` speedup** on 2,000 unmatched English prose strings; deduplicated 4 identical `coreWords`/`dictionary` entries (`coreWords` now **`118` entries**).
- **Decoupled Patch vs. Script Update Checks, Incremental Logs & UI State Consistency (PR #153)**: `/api/status` uses TOCTOU-safe bounded LRU `getAsarSha256Cached` to expose `installedSha256` / `installedReleaseTag` / `installedCacheId` while `/api/check-release` splits `patchHasUpdate` from `controlCenterHasUpdate` filtered by `baseClientVersion`; added `DELETE /api/release-download` (same-origin + CSRF + `409` active-download guard), `?since=&gen=` incremental log polling with visibility pause, and macOS `--launch-signed` guidance on version mismatch.
- **Full Packaging & Verification**: Dictionary expanded to **`6,358` keys (`+132` net new, `0` duplicates, `0` case conflicts)**, slim `app.asar.ready` weighs **`9,729,290` bytes (`9.28 MiB`)**, added `tests/ticket-74-v2400-features.test.js`, and **88/88 TDD test suites pass 100% ALL GREEN**.

---

<a id="v2390-2026-12-08"></a>
## v2.39.0 (2026-12-08) — Official v2.39.0 Sync: Conversation Forking, Redesigned Pinned Sidebar, Settings Search Assist, Personal Gemini API Keys, Consolidated Permissions, 5-Hour Limits, File/Dir Protection & Material 3 Control Center

### 1. Official v2.39.0 Main-Process & Electron Fuse Audit
- **Fuse Verification & Unpacked `icon.ico` Parity**: Verified `Antigravity.exe` (`Electron/44.9.1`) fuses remain patch-friendly (`EnableEmbeddedAsarIntegrityValidation = 0`); synced clean official `v2.39.0` `app.asar` (`+1` `dist/computer/fgStage.js`, `+1` `icon.ico`, `55` changed `dist/` modules) into `extracted/`; updated `localize.js` `packAsar` to pass `--unpack icon.ico` automatically when present.
- **Fixed 3 Broken Main-Process Tray Anchors (v2.38.0 & v2.39.0 Compatible)**: Adapted `dist/tray.js` (`formatRunningAgentsLabel(count)` and `offset + position` async WSL insertion) and `dist/computer/desktopTrayController.js` (`Stop all desktop agents` → `停止全部桌面智能体`); expanded native menu & context-menu maps with 27 new `v2.39.0` entries (`Fork`, `Snooze`, `Auto Pin`, `Word Wrap`, etc.).

### 2. DOM Engine P0 Fixes, Multi-Surface Protection & Settings Search Enhancements
- **Retired Legacy Sidebar Drag Hijack**: Official `v2.39.0` rewrote variable `slotOffsets` drag measurement and introduced `Pinned` workspaces; retired the old `Element.prototype.getBoundingClientRect` override so pinned and unpinned drag-and-drop remain accurate.
- **Fixed 5 Upstream Copy/DOM Regressions**: Restored single-node `context-usage-panel` `N% used` (`42% 已使用`) and generic timed quota windows (`7d limit` / `24h limit`); updated API Key relaunch regex (`after restarting|relaunching`); extended the composite quota parser for `5-hour usage limit` 1/2/3-part variants; handled `Always isn't offered` Oxford comma & single-node collapse plus `Open {app} to review and allow this action.`.
- **10-Surface File/Directory Protection (PR #144 Fixes #140 by `@liominsb`) + v2.39.0 Content Shields**: Integrated PR #144 across file trees, directory views, path breadcrumbs, file titles, file tabs, FastPick items, and terminal CWD; extended zero-`textContent` protection to `v2.39.0` HTML artifact comment cards (`comment-card-text` / `pill-comment-anchor-text`), live terminal tabs/panels (`bottom-terminal-panel-row-*` / `.agy-aux-tab-title`), custom conversation groups (`conversation-group-header`), branch/worktree labels, `Forked from` parent titles, Diff `For Turn` prompts, and remote search snippets, while selectively allowing `project-header-offline` (` · 离线`).
- **Fixed `app-logo-menu` `Check for Updates` Skip & Sibling-Stack Anti-Poisoning**: Tightened the `Version` regex to match valid version strings only, and hardened `tryCombinedSentenceTranslation` anchor stitching to require at least one non-empty static text node while rejecting collection roles (`menu`/`group`/`list`) and block/item elements (`DIV`/`P`/`menuitem`/`presentation`), preventing sibling stacks from being concatenated and permanently cached as untranslated anchors in `translatedNodes`.
- **Settings Search Breadcrumbs & Chinese Quick-Chips**: Added generic `Screen › Section` breadcrumb translation covering 15+ multi-word paths; supported `v2.39.0` single-node `settings-search-empty`, expanded 80+ Chinese-to-English mappings, and added non-destructive one-click English search chips on empty state.

### 3. Full v2.39.0 Web UI Coverage & Control Center Upgrades (PR #136/#137/#143/#144)
- **Complete Wave 1–3 Coverage**: Localized Conversation Forking, Redesigned Sidebar & `Customize Sidebar`, consolidated `Request Review` permission preset & granular plugin approvals, Personal Gemini API Keys, 5-hour rolling limits, prepaid credit exhaustion & disabled overage banners, `{tier} for {org}` Workspace license cards & Unified Plan Picker, Remote Desktop tools & streamed browser preview, HTML artifact commenting & Word Wrap, automation status & conflict banners, Custom Remote MCP by URL, Computer Use View, PixelBots (`Agent emotes` / `Aurora` / `Ember` / `Ice`), Inbox Snooze, Notebook execution steps, and Team Agent thread routing with `$`-safe linear dynamic rules.
- **Material 3 Control Center & Verification**: Integrated PR #136/#137/#143 (`@liominsb`) bringing Google Material 3 layout, GitHub API rate-limit fallback, non-persistent OS-following 2-state theme toggle, and `打开汉化控制中心.bat`. Dictionary expanded to **`6,226` keys (`0` duplicates, `0` case conflicts)**, slim `app.asar.ready` weighs **`9,266,012` bytes (`8.84 MiB`)**, and **87/87 TDD test suites pass 100% ALL GREEN**.

---

<a id="v23801-2026-12-06"></a>
## v2.38.0.1 (2026-12-06) — Community PR Refinements, Context Window "Free → 剩余" Fix, MCP Empty Search, Onboarding & Conversation Accessibility

### 1. Community PR Integrations (Merged PR #127/#128/#129/#134/#135 `@12cjn`, PR #130 `@yanhualengleng`, PR #132 `@angel12538`, Curated PR #133 `@renayorha`)
- **Marketplace Cards, Account Data & Media Accessibility (PR #127 / PR #128 by `@12cjn`)**: Completed `v2.38.0` Marketplace card descriptions and curated category buttons; localized Cloud Agents account data copy and media preview `alt` / `aria-label` accessibility strings while preserving strict media-element isolation.
- **One-Command Reproducible Packaging & Release Hygiene (PR #129 by `@12cjn`, PR #130 by `@yanhualengleng`)**: Added `scripts/build-ready.js` (`npm run build:ready`) for deterministic rebuilds of both preloads and `app.asar.ready`; preserved legacy model display names from accidental translation, included offline test docs inside `default.zip`, and fixed Windows `resources` path casing.
- **Onboarding Dialog, Account Disabled Page & Settings Search Hints (PR #132 by `@angel12538`, Curated PR #133 by `@renayorha`)**: Completed first-run onboarding dialog and account-disabled copy (`tests/ticket-71-onboarding-copy-i18n.test.js`); curated 55 conflict-free entries covering settings search hints, preset selector dedup, and Windows tray `在 Antigravity 中查看` (`tests/settings-search-and-preset.test.js`) without disturbing existing translations or PR #128 media isolation.
- **MCP Empty Search State & Conversation Navigation Accessibility (PR #134 / PR #135 by `@12cjn`)**: Localized both single-text-node and 3-text-node MCP search empty states (`未找到与“...”匹配的 MCP 服务器。`) while locking user search queries verbatim (even dictionary words like `Settings` or `Orchestrator`); localized active conversation filter counts (`排序并筛选对话（已启用 N 项）`) and the in-chat message searchbox default `aria-label` (`搜索此对话中的消息`) while preserving custom names and English mode names (`tests/v238-mcp-search-empty.test.js`, `tests/v238-conversation-navigation-accessibility.test.js`).

### 2. Scoped Context Fixes & Terminology Alignment (Issue #126)
- **Context Window Usage Panel `Free` Fix**: Scoped `Free` inside `[data-testid="context-usage-panel"]` to translate accurately as **「剩余」** (Remaining) instead of「免费」(Free of charge).
- **`Orchestrator` Terminology Alignment (Issue #126)**: Scoped translation strictly to `Orchestrator Model → 编排器模型` while preserving native English `Orchestrator` everywhere else across the UI.

### 3. End-to-End Verification & Slim Packaging
- Dictionary expanded to **`5,895` keys (`+89` net new, `0` duplicates, `0` case-insensitive value conflicts)**; `CURRENT_VERSION` stays strictly **`2.38.0`** for official `v2.38.0` client compatibility while `RELEASE_VERSION` bumps to **`2.38.0.1`**; rebuilt slim `app.asar.ready` at **`8,971,096` bytes (`8.56 MiB`)** with **84/84 TDD test suites & 3-OS CI 100% ALL GREEN**.

---

<a id="v2380-2026-12-04"></a>
## v2.38.0 (2026-12-04) — Official v2.38.0 Sync: Chrome Cookie Import, Windows Computer Use Tray & App Consent, Gemini API Keys, Banked Resets & Workspace Trust

### 1. Official v2.38.0 Main-Process Audit & Sync (Curating PR #122 by `@jigongke` & PR #123 by `@Sierror0908`)
- **File-by-File `app.asar` Verification**: Diffed all 201 `dist/` modules in official `v2.38.0` `app.asar` against `v2.37.0` (23 added: 10 Chrome Cookie import modules `chromeCookie*.js` / `chromePaths.js` / `chromeProfileGate.js` / `siteSuffixes.js` / `webviewCookieSites.js`, 13 Windows native Computer Use driver & app-tier policy/tray modules `computer/windowsComputerDriver.js` / `computerTray.js` / `desktopTrayController.js` / `appConsent.js` / `appPolicyHooks.js` / `appPolicyStore.js` / `appTiers.js` / `actuatorGrants.js` / `computerActuator/appAdmission.js` / `axDiff.js` / `parkedOps.js` / `desktopHost/agentCursor.js` / `appLock.js`; 42 modified; `0` changes in `node_modules/`), synced cleanly into `extracted/` with 0 skipped hits across all 248 main-process patches/injections (including `utils.js`'s `plugin://` subframe hook).
- **Computer Use Tray, Default Tray, Edit Menu & WSL Prompts**: Added idempotent localization patches for `dist/computer/computerTray.js`, `dist/computer/desktopTrayController.js`, `dist/main.js`, `dist/menu.js`, `dist/ipcHandlers.js`, and `dist/wsl.js`, translating native attention notifications (`An agent needs your confirmation / permission`), tray menu items (`Stop all agents`, `Review in Hub`, `Deny && Stop`, `Stop`, status labels, and default fallback name), `main.js` default tray items (`No agents running`, `Open <AppName>`, `Quit`, via PR #122), `v2.38.0` `configureEditMenu`'s `Delete` / `Paste and Match Style` / `Paste And Match Style` entries whose `role` was stripped upstream, and the new `Invalid WSL server version:` error.
- **Version Baseline & Slim `app.asar.ready` Rebuild**: Bumped `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), `package.json`, `extracted/package.json`, `index.html`, and slim `app.asar.ready` to **`2.38.0`**; after pure-LF normalization and `--unpack-dir "**/chrome-devtools-mcp/**"` packaging, `app.asar.ready` weighs **`8,918,310` bytes (`8.51 MiB`)** with 201/201 `dist/*.js` modules syntax-verified and 0 patch skips.

### 2. Web UI v2.38.0 Full Coverage (+338 Zero-Duplicate Static Entries, +81 `$`-Safe Linear Dynamic Rules, +19 React Multi-TextNode In-Place Rules & +7 `aria-label` Action Rules)
- **Chrome Cookie Import & Unified Site Access**: Covered `Import from Chrome`, `Sites in Chrome`, `Select Chrome profile`, `Signed in in Chrome`, `Browser File Downloads`, `Allowed Domains`, Chrome remote-debugging guidance (including inline `<code>chrome://inspect/#remote-debugging</code>` anchor stitching), `Site Access` / `Approved Sites`, shared-list footers, nested `<span><a>Google Chrome</a></span>` guidance, and dot-safe dynamic import/delete/empty/error toast rules (handling real domains like `github.com` and dotted profile names) plus 3-TextNode in-place translation.
- **Gemini API Keys (BYOK) & Banked Resets**: Covered `API Keys`, `Gemini API Key`, `Manage API Key`, `API key saved.` / `API key reset.`, `Saved Gemini API key ending in <tail>`, `Using your Gemini API key`, nested `<span><a>your Google AI Studio key</a></span>` subtitle, `Banked Resets`, `Gemini 5h + 7d`, linear generalized `Gemini <windows> limits`, `1 banked reset available` / `<N> available`, `Use 1 banked reset?`, multi-node confirmation modal & offer banner (3/4-TextNode & `<strong>` variants), `Use banked reset (<N> left)`, `Redeemed <label>! <limits> back to 100%.`, `· Expires <date> (<N>d left)` (including prefixed form and fixing a legacy ReDoS backtracking risk), and quota-refill / family-plan notices.
- **Computer Use App Permissions, Identity Verification & Sensitive Action Confirmation**: Covered `Computer app access`, `Computer use: app permissions`, `Device Control and Data Access`, `Always allow <app> (still asks before deleting or sending)`, `Never allow <app>`, `Revoke all Always`, dot-safe host verification status notices, `Sensitive action confirmation` (including 2-TextNode receipt rows `Action:/App:/Window:/Element:/Text to type:/Text to send:/To:/Site:`, 5-TextNode `Open <app> to approve or take over.`, 3/4-TextNode `Finish in <app>`, and `Click again in <app>.`), `Take control` / `Take over myself` / `You're in control`, `Deny & Stop`, `Stopped <N> agents · Always-allowed apps unchanged`, full `Waiting for approval to ...` verb set, and live-tab hand-back banners.
- **Workspace Trust (Restricted Mode), Remote Skill Upload, Context Window, Voice Call Feedback, Privacy & Seasonal Touches**: Covered `This project is in Restricted Mode`, `Trust folders in <project>?`, `Trusted (inherited)` / `Trusted through <dirs>`, `Personal Agents` / `Team Agents` (adding `section-team-agents` to `NON_PROJECT_DROP_IDS` in the sidebar drag hot-fix, via PR #123), `Delete All <agents> Data?` (including 7-TextNode modal body & anti-hijack guards), `Upload all local (<N>)` / `<N> skills uploaded to Remote` / replace-skill modal (preserving `<strong>` skill names) & validation errors, `Context window <N>% full` (plus 2-TextNode % and 5-TextNode token counters), MCP App view error stitching, `No settings match`, voice call rating tags (fixing `Clear answers -> 回答清晰`) & dictation errors, `/feedback` hints, `Hide name and email`, and `Seasonal touches` / `Hide snow`; hardened with `padCjk` CJK/punctuation boundary spacing, `lowerDictionary` non-regression guards, and negative anti-hijack checks.
- **Pre-Release Hardening, Release Tooling Fixes & Community Integrations**: Includes PR #115 (`--launch-signed` macOS CDP localization mode), Issue #116 terminology/ellipsis alignment (`Worktree -> 工作树`, `Turn -> 轮次`, `Monokai（暗黑高彩）`, 100% ellipsis parity), full P0/P1/P2 audit fixes including 18 `O(N^2)` prefix-backtracking regex linearizations, 3-OS GitHub Actions CI, plus fixes in `release-assets/generate-release-assets.js` to strip trailing `<a id=...>` anchors from extracted release notes and normalize `LICENSE` line endings to LF in `default.zip`.

### 3. End-to-End Verification
- Dictionary expanded to **`5,806` keys (`0` duplicates, `0` case-insensitive value conflicts)** and pure i18n corpus updated to **`5,806` static entries + `58` ICU templates**; added `tests/ticket-70-v2380-features.test.js` (287 assertions covering strict semver, real domains, mock-DOM inline `<code>` / multi-node / nested links, `aria-label` rules, negative anti-hijack guards & ReDoS timing) with **79/79 TDD test suites 100% ALL GREEN**.

---

<a id="v2370-2026-12-01"></a>
## v2.37.0 (2026-12-01) — Official v2.37.0 Sync: MCP App Views & Loading-Overlay Window Controls, Model Plan Prompts (Issue #110), Remote Automation Chat Cards & Reaction Popovers

### 1. Official v2.37.0 Main-Process Audit & Sync
- **File-by-File `app.asar` Verification**: Diffed all 182 non-`node_modules` files in the official `v2.37.0` `app.asar` against `v2.36.0` (2 added: `dist/mcpAppViews.js`, `dist/mcpAppViewPreload.js`; 11 modified: `dist/constants.js`, `dist/customScheme.js`, `dist/customWindowControls.js`, `dist/ipcHandlers.js`, `dist/loadingOverlay.js`, `dist/main.js`, `dist/mendelFlagSync.js`, `dist/preload.js`, `dist/utils.js`, `dist/__mocks__/electron.js`, `package.json`; `0` changes in `node_modules/`), synced cleanly into `extracted/`, and verified `utils.js`'s `plugin://` subframe localization hook stays strictly isolated from `agy-mcp-app://` MCP App views.
- **Loading Overlay Custom Window Controls**: Localized the new Windows/Linux custom window-control tooltips and `aria-label` strings (`Minimize` / `Maximize` / `Close`) in `dist/loadingOverlay.js` while leaving internal action tokens (`ACTIONS`) untouched.
- **Version Baseline & Slim `app.asar.ready` Rebuild**: Bumped `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), `package.json`, `extracted/package.json`, `index.html`, and slim `app.asar.ready` to **`2.37.0`**; after pure-LF normalization and `--unpack-dir "**/chrome-devtools-mcp/**"` packaging, `app.asar.ready` weighs **`8,199,498` bytes (`7.82 MiB`)** with 178/178 JS modules syntax-verified and 0 patch skips.

### 2. Web UI v2.37.0 Coverage & Issue #110 Fix (+46 Zero-Duplicate Entries, +16 `$`-Safe Dynamic Rules & `aria-label`-Scoped Action Rules)
- **Model Selector Plan-Locked Group & Upgrade Prompts (Fixes Issue #110, thanks `@wpp8055-source`)**: Covered the new `model-selector-plan-locked-group` section and server-supplied plan tags/descriptions including `Paid Pro`, `Paid Ultra`, `Upgrade for access`, `Not available on your plan`, `Starter Quota`, `Higher limits on AI Pro/Ultra`, `Start paid Pro for Argon & Neon`, `Upgrade to AI Pro/Ultra`, `Upgrade to Google AI Pro/Ultra`, `Upgrade for highest rate limits`, `View plans`, screen-reader `(opens in your browser)` suffixes, and a generalized dynamic rule for `Available on (paid )?<plans> plan(s).` (supporting `or`, Oxford commas, and optional `Not included with your current plan.` suffix).
- **Remote Automation Chat Setup Card & Detail Edit**: Localized `Set up or change a remote automation in chat`, `Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.`, `Set up in chat`, `Edit in chat`, and dynamic `Edit <name> in chat` labels.
- **Reaction Detail Popovers, Thread Links & Quoted Messages**: Added `People` (mention section header), `Quoted message`, `Copy/Copied/Thread link copied`, `Remove your reaction` (eliminating a legacy partial fallback), `Thumbs up / Thumbs down`, `1 person` / `1 other`, plus dynamic rules for emoji-scoped `React with <emoji>` (immune to dev titles like `React with TypeScript/Vite`), `<N> people`, `<N> others`, `and <N> other(s)`, filename-guarded `<names> and <N> other(s)`, and multi-person `reacted with` summaries.
- **Generic Provider Link Errors, Plugin Themes, Sign-In & Sandbox/Pointer States**: Generalized `${provider} link` title-resolution error rules replacing the old Google Drive-only strings; localized `Sign-in is currently unavailable.`, `Retry loading sign-in for <name>`, `Add & apply` / `Enable & apply`, `Adding...` / `Enabling...`, `Unnamed Theme`, `aria-label`-scoped theme/plugin action labels, sandbox preview errors, and remote pointer status tags (`<name> · <intent> · waiting for the pointer`).
- **DOM Attribute Safety Hardening (2 Subtle Interaction Bugs Fixed)**: Stopped mutating HTML `value` attributes on non-`<input>` elements so native `<select><option value="...">` controls (workspace filter `value="all"`, MCP JSON-schema enum forms) never receive corrupted Chinese enum values; preserved `aria-label="Cancel"` on inline permission-rule cancel buttons adjacent to `<input>` so `onBlur` cancellation never accidentally saves.

### 3. End-to-End Verification
- Dictionary expanded to **`5,409` keys (`0` duplicates, `0` case-insensitive value conflicts)**; added `tests/ticket-67-v2370-features.test.js` with **74/74 TDD test suites 100% ALL GREEN**.

---

<a id="v23601-2026-11-30"></a>
## v2.36.0.1 (2026-11-30) — Terminology Unification, v2.36.0 Quota-Exhaustion Rules, Deep Swarm Localization & Pure MIT i18n Corpus Exporter

### 1. Community PR Integrations & Repository-Wide Terminology Unification (PR #101 `@Speechlessmanbilibili`, PR #102/#103 `@yangx378`, PR #107 `@Justin-Mai`)
- **Voice Call Summary Fix & Unified Terminology (PR #101, Ticket-64)**: Fixed `Summarizing call…` mistranslation, unified **Artifacts → 产物**, **Account → 账户** (including main-process `remoteManager.js` org sign-in dialog), **Sandbox → 沙盒**, **Google DeepMind** brand casing, and full-width Chinese quotation marks with regression guards.
- **v2.36.0 Model Quota-Exhaustion Rules & Legacy Comma Cleanup (PR #107 / Issue #104 / Issue #106)**: Added full dynamic coverage for `You have hit your <type> limit, it refreshes in <duration>.` (including optional paid-plan/AI credits suffix), `the 5-hour limit does not currently apply.`, and standalone `Your <type> limit will fully refresh in <duration>.`; polished `< 1 minute` spacing and eliminated comma artifacts in legacy `You have used some of your ... limit` sentences.
- **Curated Live-Verified UI Copy & `Turbo` Permission Preset Alignment (PR #102 / PR #103, Ticket-65)**: Audited and curated **41** net-new live-verified UI strings from official `v2.36.0` frontend source (attachment size limits, plugin/diff/credential errors, `Virtual File Viewer`, `Directory Viewer`, `Reveal in Finder`, `Appears larger on mobile`); fixed `Connecting to language server...` regex preemption; aligned high-risk `Turbo / Turbo mode` permission preset across dictionary, dynamic selector, and tests to **「无限制 / 无限制模式」** to clearly differentiate from `Full Machine` (完整本机访问).

### 2. Deep Swarm Sidecar Localization Alignment (Ticket-53 Expanded to 370 Assertions)
- **Unread Divider & Custom Title Protection**: Fixed Swarm unread divider `New` mistranslation (`新建` → `新消息`); added `.swarm-title` and `.sys-text` to `SWARM_PROTECTED_CLASSES` so user-chosen swarm names (`Review`, `Build`, etc.) remain intact while preserving placeholder `Untitled swarm → 未命名 Swarm`.
- **Pagination, Filters, Replay Counter & Narrator Notices**: Added **+36** static strings and dynamic templates covering `Show N earlier posts...`, `Showing latest N of M posts`, `Filters (active)`, `Clear filters`, `To no one`, `To @all`, `not on roster`, `watching`, `system:`, `Last change:`, single-digit & full replay counters (`N of M · #K at ...`), and narrator status/error notices.

### 3. Pure MIT i18n Corpus Exporter for Upstream Collaboration (Ticket-66)
- Added zero-dependency `scripts/export-i18n-corpus.js` (`npm run export:i18n`, outputting to gitignored `dist/i18n-corpus/`) to generate a clean, non-invasive 6-file pure-data bundle containing zero injection/binary code: `zh-CN.json` (5,363 sorted entries), `zh-CN.icu.json` (48 standard ICU MessageFormat templates), `GLOSSARY.md`, `manifest.json` (SHA-256 + version metadata), `README.md`, and `LICENSE` (MIT).

### 4. End-to-End Verification & Slim Packaging
- Dictionary expanded to **`5,363` keys (`0` duplicates, `0` case-insensitive value conflicts)**; `CURRENT_VERSION` strictly stays **`2.36.0`** to match official `v2.36.0` clients while `RELEASE_VERSION` bumps to **`2.36.0.1`**; rebuilt slim `app.asar.ready` at **`8,159,055` bytes (`7.78 MiB`)** with **73/73 TDD test suites 100% ALL GREEN**.

---

<a id="v2360-2026-11-28"></a>
## v2.36.0 (2026-11-28) — Official v2.36.0 Sync: Git Worktree Forking, Env Vars & Network Secrets, Feed Stream, Session Threads/FYI & Billing Notices

### 1. Official v2.36.0 Verification & Version Baseline Alignment (Merged PR #96 by `@Justin-Mai`, Curated PR #98 by `@mojingjing-git`, plus PR #92 by `@Jzhiyshen` & PR #93/#94 by `@omsd512-W`)
- **Main-Process (`app.asar`) & Embedded Web UI Diff Audit**: Diffed all 180 non-`node_modules` files in the official `v2.36.0` `app.asar` against `v2.35.2`; confirmed only `package.json` version changed upstream (`0` added/removed/modified JS modules) and all patch points in `localize.js` hit with `0` skips; extracted `language_server.exe` (`CL: 1029995663`) embedded `main.js` (expanded from `12,798,822` to **`13,177,377` bytes**) and audited all new & uncovered UI copy.
- **Version Gate & Clean LF-Slim `app.asar.ready` Rebuild**: Bumped `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), `package.json`, `extracted/package.json`, `index.html`, and slim `app.asar.ready` to **`2.36.0`**; after LF normalization and `--unpack-dir "**/chrome-devtools-mcp/**"` packaging, `app.asar.ready` weighs **`8,122,187` bytes (`7.75 MiB`)** for seamless `--auto-restore` and zero-Node offline compatibility.

### 2. Web UI v2.36.0 Coverage & Dynamic Rules (+328 Zero-Duplicate Entries, +66 `$`-Safe Dynamic Rules, 6 React Multi-Node In-Place Rules)
- **Git Worktree Conversation Forking**: Localized `Fork in Current Folder`, `Fork in New Git Worktree`, worktree creation progress & rewind tooltips, plus hardened `Work locally on ...` / `Work in ...` / `Checked out in ...` dynamic labels.
- **Environment Variables & Network Secrets (`.env` / Validation / Credentials / Plugin Keys)**: Covered `.env` paste/parse UI, `Network Secret` / `Environment Variable` dropdown options with unified terminology, credential add/replace/delete & scope selectors (`Global (all projects)` / `Project: <name>`), full form validation & system-reserved/duplicate-name notices, and plugin credential modals (`Configure <Plugin>`, Arize AX, Dynatrace, Meshy).
- **Dynamic Feed & Background Agent Status**: Localized `Feeds`, `Filter feed`, `Approve & proceed`, `Approve & run`, `Back to split view`, `Expand full view`, `Full screen`, `Hide from Sidebar`, `Subagent worker`, `Run error`, `Unread message`, `View plan`, `<N> needing your input`, `<N> tasks running`, `<N> agent(s) are working quietly in the background...`, and 4 React 3-node in-place buttons (`Show all (N)`, `Show all (N hidden)`, `Reset (N cleared)`, `Restore N cleared`).
- **Session Threads, Reactions, Quiet FYI & Search**: Covered `Reply in Thread`, `Add reaction`, `FYI` badges & tooltips, dynamic reaction counters/removal, link copy/preview toggles, `<N+?> match(es)` counters, React 4-node `No messages matching “q” ...` and React 6-node `Searching <N> loaded message(s) — older history available` in-place translations (backed by parent-level `characterData` combined-sentence handling in `processBatchTranslation` to prevent duplicated words on live React updates), pagination, and ID-guarded `Thread/Topic <id>` rules.
- **Organization Prepaid Wallet, Project Operations & Google Cloud Licensing**: Localized `Organization prepaid wallet is empty`, `Billing model`, `Available licenses`, `Auto-assignment not configured`, `Non-admin`, project/workspace duplicate/save/create/delete/unarchive/folder-resolution dynamic errors, and project trust notices.
- **Remote Control, Browser Actions & High-Frequency UI Gaps**: Added `Get started with Remote Control`, exact Unicode `…` ellipsis strings (`Loading Remote Control QR code…`, `Filter agents…`, `Searching messages…`, `Resuming environment…`, `Waiting for you to finish signing in…`), `Failed to load instances:`, `Remove <host> from Recent`, Hooks delete confirmation, Sidecar/automation lifecycle notices, terminal corp password warning, remote preview port guidance, GitHub token errors, `2x playback speed` & player shortcuts, comment draft capsule, Diff find toggles, Notebook notices, and annotation accessibility labels.
- **Performance & Guardrail Hardening**: Includes PR #92 zero-reflow long-conversation traversal & `injectOrUpdate` end-marker safety, plus PR #93/#94 project-selector guards and global `.google-symbols` font-ligature protection.

### 3. End-to-End Verification & Gate
- Zero-duplicate dictionary expanded to **`5,282` entries (`0` exact duplicates, `0` case-insensitive value conflicts)**; added `tests/ticket-63-v2360-features.test.js` (280 assertions including WHATWG-spec `MutationObserver` `characterData` zero-loop regressions) in `tests/run-all-tests.js`, verified `app.asar.ready` and injection syntax; **70/70 TDD test suites 100% ALL GREEN**.

---

<a id="v2352-2026-11-26"></a>
## v2.35.2 (2026-11-26) — Official v2.35.2 Sync: Mid-Turn Model Switch Notices, Navigation/Error Prefix Rules & Agent Error-Card Combined Sentence Fix

### 1. Official v2.35.2 Verification & Version Baseline Alignment (Merged PR #90 by `@Justin-Mai`)
- **Main-Process (`app.asar`) & Embedded Web UI Diff Audit**: Diffed all 180 non-`node_modules` files in the official `v2.35.2` `app.asar` against `v2.35.1`; confirmed only `package.json` version changed upstream (`0` added/removed/modified JS modules) and all 231 patch points in `localize.js` hit with `0` skips; inspected `language_server.exe` (`CL: 1029311855`) embedded `main.js` (`12,798,822` bytes) and confirmed the updated mid-turn `ModelSelector` switch notices.
- **Version Gate & Clean LF-Slim `app.asar.ready` Rebuild**: Bumped `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), `package.json`, `extracted/package.json`, `index.html`, and slim `app.asar.ready` to **`2.35.2`**; after eliminating residual CRLF inflation, `app.asar.ready` aligns strictly with the official slim spec at **`7,981,627` bytes (`7.61 MiB`)** for seamless `--auto-restore` and zero-Node offline compatibility.

### 2. Web UI v2.35.2 Coverage, Dynamic Error Rules & Community PR Integrations (PR #86 / PR #90)
- **Mid-Turn Model Switch Notices (PR #90)**: Added `Applies to /btw and messages sent after this turn`, `Applies to messages sent after this turn`, and backward-compatible `Model cannot be changed while the agent is running`.
- **Navigation Blocks, Sign-In Prompts & Operation Error Prefixes (10 `$`-Safe Dynamic Rules, Hardened)**: Added `Blocked navigation to "<url>"`, `Sign in from the <panel> panel.`, `Sign in to use <app>!` (tightened to `[^.!?\r\n]{1,40}` to prevent cross-sentence false positives), and project/workspace/settings/permissions/folder/MCP/agent failure prefixes (`Failed to create/save/unarchive/delete ...:`, `Could not attach folder/attach image/open folder:`, `Error installing/refreshing/restarting MCP server/updating agent:`, `Error restarting <name>:`, `Added MCP server "...", but it failed to start:`, `Failed to send interaction:`; explicitly mapped `Error restarting MCP server:` -> `重启 MCP 服务器出错：` to eliminate mixed-language fallback).
- **Agent Error-Card Troubleshooting Guide Combined Sentence Fix (Merged PR #86 by `@angel12538`, Fixed Issue #85)**: Added zero-duplicate combined-sentence entries for `See our troubleshooting guide for more help.` aligned with `故障排除指南`, eliminating mixed-language rendering on the upstream 6-child `<span>` (`[" ", "See our", " ", <a>troubleshooting guide</a>, " ", "for more help."]`).

### 3. End-to-End Verification & Gate
- Zero-duplicate dictionary expanded to **`4,928` entries**; added `tests/ticket-59-agent-error-card.test.js` (including real 6-child `<span>` assertions) and `tests/ticket-60-v2352-features.test.js` in `tests/run-all-tests.js`, verified zero syntax errors across all 176 `extracted/dist/**/*.js` files and strict `.bat`/`.sh`/`.command` line endings; **67/67 TDD test suites 100% ALL GREEN**.

---

<a id="v2351-2026-11-25"></a>
## v2.35.1 (2026-11-25) — Official v2.35.1 Sync, AI Chat Markdown & Inline-Code Isolation (Issue #80) & Web UI Coverage Expansion

### 1. Official v2.35.1 Verification & Version Baseline Alignment (Merged PR #82 by `@Justin-Mai`, with thanks to PR #83 by `@wyun100`)
- **Main-Process (`app.asar`) & Embedded Web UI Diff Audit**: Diffed all 180 non-`node_modules` files in the official `v2.35.1` `app.asar` and all 548 embedded Web UI assets against `v2.35.0`; confirmed only `package.json` version changed upstream (`0` added/removed modules, `0` UI byte diffs) and all 231 main-process patch points in `localize.js` hit with `0` skips.
- **Version Gate & Clean Slim `app.asar.ready` Rebuild**: Bumped `localize.js` (`CURRENT_VERSION` / `RELEASE_VERSION`), `package.json`, `extracted/package.json`, `index.html`, and slim `app.asar.ready` to **`2.35.1`**; after eliminating Windows CRLF packaging inflation, `app.asar.ready` aligns cleanly with the official slim spec at **`7,970,885` bytes (`7.60 MiB`)** for seamless `--auto-restore` and zero-Node offline compatibility.

### 2. AI Chat Body, Markdown & Inline-Code Physical Isolation (Fixed Issue #80 by `@Miafetta` & PR #82 by `@Justin-Mai`)
- **`[data-markdown-root]` Isolation & Targeted UI Whitelist**: Audited all 11 upstream `w1` Markdown renderer callers to physically shield AI chat replies, Side Question replies, artifacts, Markdown previews, `markdown-code-block-preview`, `automation-instructions-markdown`, and hover docs from accidental translation, while whitelisting only `toast-notification` and `nux-card` system UI chrome (keeping their inner `<code>`/`<pre>` nodes locked).
- **Inline-Code Shielding & 4 Edge-Case Hardening Fixes**: Protected `CODE`/`PRE`/`KBD`/`SAMP`/`VAR` across ancestor chains and combined-sentence anchors; closed the pre-existing `Quote`/`Ask /btw` privileged-bypass loophole inside protected Markdown/code/thinking containers; extracted a unified `hasAttr` helper fixing `undefined !== null` false positives on `data-markdown-root` and `data-project-glyph`; added a `shouldSkipNode` guard at the entry of `tryCombinedSentenceTranslation`; and upgraded `collectSafeLeafTextNodes` to skip all `isNonComposerProtectedSelf` containers uniformly.

### 3. Web UI Coverage Expansion (+86 Zero-Duplicate Static Entries, +16 `$`-Safe Dynamic Rules)
- **Feedback Dialog & Upload Validation (`XUb` / `YUb`)**: Localized Auth & Billing feedback guidance bullets, Google Chat space links, `Screenshot must be under 10 MB`, `Attaching logs requires an email address`, and `Submitting...`.
- **Hooks & Organization MCP Allowlist (`c0b` / `d0b` / `e0b`)**: Localized `Organization MCP Allowlist (Read-Only)`, `Pre Tool Use` / `Post Tool Use`, hook trigger descriptions, `Timeout:` / `Handler #` / `Matcher:`, and terminology-aligned dynamic `Hook will only trigger if the tool name matches/starts with ...` rules.
- **Onboarding Terms, AI Credits & Verification**: Localized `Terms of Service & Data Use` risk notice, Onboarding subtitles, sidebar sign-in/verification prompts, `Models Tab` (fixing the `"模型制表符"` coreWords fallback), and `AI Credits are used when ...` (aligned with repository-wide `AI 点数` terminology).
- **Workflow Migration, Queue Announcements, Viewers, Trajectory Stats & Git/Schedule Rules**: Localized workflow migration banner (`Migrate with Agent`), tool-approval guidance, subagent/composer placeholders, `Trajectory Stats` table, PDF smart-text notice, LaTeX (fixed CJK spacing)/Mermaid error prefixes, full queued-message accessibility announcements, `Proceed with implementation plan and N comment(s)`, `Show N earlier steps`, `Turn/Go to turn X of Y`, `N File(s) With Changes`, Git commit/push/publish statuses, and strict time-guarded `Every hour` / `Today HH:MM` rules.

### 4. End-to-End Verification & Gate
- Zero-duplicate dictionary expanded to **`4,923` entries**; added `tests/ticket-57-v2351-features.test.js` and `tests/ticket-58-chat-markdown-skip.test.js` (covering all 8 AI reply, inline-code, `Quote`-bypass, and minimal-mock regression groups) in `tests/run-all-tests.js`, verified zero syntax errors across all 176 `extracted/dist/**/*.js` files and strict `.bat`/`.sh`/`.command` line endings; **65/65 TDD test suites 100% ALL GREEN**.

---

<a id="v2350-2026-11-24"></a>
## v2.35.0 (2026-11-24) — Full Official v2.35.0 Support: Inbox Mode & Auto-Resolve, Plugin Permissions, Multi-Language Voice Dictation, Side Question Promotion, Onboarding/WIF Auth & Remote Agents

### 1. Official v2.35.0 Main-Process Sync & Patch Verification
- **Synced Main-Process Tree, CRLF Idempotency Fix & Slim `app.asar.ready`**: Synced the 4 newly added upstream `v2.35.0` modules (`dist/appChannel.js`, `dist/customWindowControls.js`, `dist/computer/idleProbe.js`, `dist/computer/permissionGuide.js`) and 24 modified modules while removing upstream-deleted `dist/computer/hud.js`, `hudAgents.js`, and `hudState.js` (keeping backward-compatible guards in `localize.js` for `v2.33.0 ~ v2.34.0` clients); fixed `replaceInFile` CRLF/LF idempotency on single-line-to-multiline replacements (`dist/utils.js` hook strictly registered/unregistered once); all 231 main-process patches hit with `0` skips. Rebuilt slim `app.asar.ready` (`7,926,656` bytes / `7.56 MiB`, version `2.35.0`).
- **Expanded Native & Context Menus (`dist/menu.js`, `dist/ipcHandlers.js`)**: Added 28 `v2.35.0` menu mappings (`Resolve`, `Return to Inbox`, `Inbox Mode`, `Working Section`, `Auto-Resolve`, `Subtitle`, `Move to Project/Workspace`, `Remove from Project/Workspace`, `Continue as a New Conversation` / workspace targets, `Open with` viewers, `Application Menu`, `For Me` / `For My Team`) plus dynamic `(Not running)` / `(Sidecar disabled)` suffix handling in `translateContextLabel`.

### 2. Full Web UI v2.35.0 Localization & Anti-Chinglish Refinements (+181 Zero-Duplicate Keys, +31 `$`-Safe Dynamic Rules)
- **Inbox Mode & Sidebar Controls (`Inbox Mode`, `Auto-Resolve`, `Working Section`)**: Localized Inbox mode switch, Working section grouping, Auto-Resolve interval tooltips, `Resolve` / `Return to Inbox` actions & `Resolved "<title>"` toasts, `All caught up`, `Subtitle`, status-grouping sort lock, and Auto Pin tooltip.
- **Plugin Permissions Settings (`Plugin permissions`)**: Covered `Allowed by you`, `Included with plugin`, non-revocable notices, project-scoped `Allowed in <project>`, single/bulk revoke modals (`Revoke:`, `Revoke all:`, `All N will be revoked...`), plugin command previews, and MCP sign-in errors.
- **Voice Dictation Language Picker (`Dictation languages`)**: Covered priority-order guidance, `Reset to auto`, `Auto-detect (browser defaults)`, search input placeholder, multi-select/reorder hint, `#1 Primary` badge, 28 language display names (keeping native subtitles non-duplicated), and no-match search messages.
- **Side Question Promotion, Move Conversation & `Open with` Viewers**: Localized Side Question promotion to new conversation across current/shared/new workspaces and disabled guards, Move/Remove conversation dialogs (eliminating `Remove from Project` composite fallback), remote/local clone menus, built-in file viewers (`Text/Image/HTML/Notebook/PDF viewer`, `Video/Audio player`, `System default app`), and `Application Menu`.
- **Remote Agents & Orchestrator Model Selection**: Localized `For Me` / `For My Team` creation menu, `Provisioning` / `Updating` / `Stalled` / `No longer active` states, identity search, `N waiting on you`, and `Orchestrator` default/custom model routing descriptions (preserving `Orchestrator`, `Swarm`, model names, and Thinking chains in native English).
- **Refreshed Onboarding, Authorization Code & WIF SSO**: Localized updated capability headers, persona prompt, Google Cloud Project Details form, authorization-code sign-in & rejection messages, WIF Config panel, `Last Used` badge, and account ineligibility / verification headers.
- **Permissions, MCP Elicitation Validation, Queue/Pagination, Google Drive & CEL Triggers**: Fixed `Yes, always allow in this project` mixed-language leak (`是，在此项目中始终允许`), added permission decision/admin escalation & `Wants to run:` rules, full `$`-safe MCP form validation messages (`Minimum/Maximum length/value`, `Select at least/most`, `Input must match`), queued-message & newer-message pagination notices, Google Drive title failure toasts, and Automation CEL `Self-watch` diagnostics.

### 3. Community PR Integrations & Issue Fixes (PR #74 / PR #76 / PR #77 / PR #79 / Issue #73)
- **Complete Path & URL Permission Title Family Fix (Merged PR #74 by `@angel12538`)**: Merged `Allow read/write access to this path?` and unified all 9 upstream `Hzc` actions in `src/dom-translator.js` (`read/write access to this path`, `reading this URL`, `executing actions on this URL`, `browser downloads from this site`, etc.), eliminating mixed-language output across all 18 `Allow ...?` and `Save rule to always allow ...?` combinations.
- **Version-Match Guardrails & macOS Signing Guidance (Merged PR #76 by `@UncleLiu-0306`)**: Hardened README and release-notes installation guidance with strict exact-version verification, original `app.asar.bak` backup requirements, prominent macOS signature-invalidation warnings & official installer recovery steps, while retaining the optional `xattr -cr` / `codesign` local troubleshooting command with explicit risk notices.
- **Complete AI Credits Exhaustion, Baseline Quota & Overage Notice Family (Merged PR #77 by `@angel12538`)**: Extended the notice matcher against upstream `v2.35.0` source to cover all combinations of `at least N` / `more` AI Credits, `this model` fallback, localized period-containing timestamps (e.g., `Nov. 25, 2026, 2:30 p.m.`), `Your plan's baseline quota will refresh on ...`, `enable AI Credit overages.`, and the sibling `Your quota for <model> will reset on / has been reached. Switch to another available model to continue.` notices.
- **Hydrogen Quota Tooltip & Hardened Model Deprecation Date Rules (Merged PR #79 by `@angel12538`)**: Added `Use Hydrogen for better quality with lower quota usage.` and hardened `leaving on` with strict English month/day validation (`parseEnglishDateCn` supporting `Sept`, `Nov.`, and ordinals) plus model-subject constraints to eliminate false positives on ordinary English sentences (`John is leaving on vacation.`, `Leaving on Monday`), while also tightening `will be removed on` so it never crosses sentence boundaries.
- **Fixed Zero-Node Batch Window Auto-Close & Added Offline Safe Restore to English (Issue #73 by `@yeli008`)**: Fixed `一键更新汉化.bat` exiting immediately without pausing at `:LEGACY_ALREADY_LOCALIZED` when already localized without Node.js; offline mode now explains that the web dashboard requires Node.js and lets users press `R` to safely restore the official English build offline with version-matching, non-polluted backup checks, and SHA-256 atomic replacement.

### 4. End-to-End Verification & Gate
- Zero-duplicate dictionary expanded to **`4,837` entries**; added `tests/ticket-56-v2350-features.test.js` (covering PR #77/#79 full-family & anti-false-positive regressions plus real Windows `cmd.exe` offline restore success, cross-version stale-backup block, and polluted-backup block tests) and updated `Ticket-44` / `Ticket-48` to validate legacy HUD backward compatibility via isolated temporary fixtures when `extracted/dist/computer/hud*.js` is absent on `v2.35.0+`; **63/63 TDD test suites 100% ALL GREEN**.

---

<a id="v23401-2026-11-23"></a>
## v2.34.0.1 (2026-11-23) — Swarm & `plugin://` Subframe Localization, Scoped Sidebar Project Protection, High-Frequency UI & Native Context Menu Upgrades

### 1. Swarm Multi-Agent Panel & `plugin://` Subframe Hook (Ticket-53)
- **`plugin://` Subframe DOM Injection Hook (`dist/utils.js`)**: Attaches a `did-frame-finish-load` listener on `hubContents` strictly scoped to `/^plugin:\/\//i` subframes (reusing the cached DOM engine slice from `preload.js` with a `window.__agyDomTranslatorInitialized` idempotency guard and window-close cleanup).
- **Swarm Chrome Coverage & Dynamic Content Isolation**: Keeps the `Swarm` brand name in native English (consistent with `Orchestrator`), adds **+131** dictionary entries and **+30** dynamic templates (`Overview`, `Board`, `Members`, `Graph`, `Raw`, `Hive`, `Mentions`, `Live`, `Coordinator`, progress/playback/GIF export), keeps leading digits intact for `hive.js` slider replacement, and isolates AI post bodies, task titles, and `@mention`/member badges.
- **Cross-Platform CRLF Patching (`localize.js`)**: Added CRLF/LF auto-adaptation to `replaceInFile` and atomic pre-check gating for the `utils.js` hook.

### 2. Community PR Integrations & Source-Level Refinements (PR #69 / #70 / #71)
- **Home Suggestions, Shortcuts & Input Accessibility (PR #69 by `@12cjn`, Ticket-51)**: Localized home suggestions, shortcut labels, and composer accessibility labels, alongside composer container penetration, O(1) draft pruning, and shortcut regex boundary fixes.
- **Scoped Sidebar Project Name Protection (PR #70 by `@omsd512-W`, Ticket-52)**: Protects real user project cards and custom conversation groups (`convgroup:*`) from accidental translation, while allowing built-in system group headers reusing `project-header` (`status-*`, `location-*`, `standalone`, `Unknown Project`) to translate normally.
- **v2.34.0 High-Frequency UI Gaps & Credentials/Site-Data Rules (PR #71 by `@dsasanim4-source`, Ticket-54)**: Added **+61** high-frequency UI entries across loading states, Voice sign-in, mic permissions, cloud setup, remote update guides, feedback lists, and browser tools; extended `JXb` cloud-credential dynamic matching to handle multi-sentence `.join(" ")` output and corrected "domains listed" directionality; added `Site data cleared for` and React 3-TextNode in-place stitching preserving the middle `host` node reference.

### 3. Preview Pane Native Context Menus, Send Shortcut Tooltips & Cloud Disclosure Modal (Ticket-55)
- **Full Native Context Menu Audit (`dist/ipcHandlers.js`, `dist/menu.js`)**: Added `Copy File Path`, `Copy File Name`, `Copy Content`, `Hide`, `Reply`, `Manual Order`, `Send Message`, `Queue Message`, `Send Immediately`, and top-bar `Add to Chat`.
- **Send Button Shortcut Tooltips**: Added dynamic rules covering `Send Message` / `Queue Message` / `Send Immediately` with `Enter`, `Ctrl+Enter`, `⏎`, `⌘⏎`, `(Alt+Enter)`, and `(⌥⏎)`.
- **Cloud Workspace Files & Resources Modal**: Localized the modal subtitle, inline banner, project/workspace settings subtitle, and the 4-link disclaimer paragraph via in-place anchor stitching preserving all four `<a>` hyperlinks.

### 4. End-to-End Verification & Gate
- Zero-duplicate dictionary expanded to **`4,653` entries**; slim `app.asar.ready` at `7,838,954` bytes (`7.48 MiB`, base client version strictly pinned to `2.34.0`); **62/62 TDD test suites 100% ALL GREEN**.

---

## v2.34.0 (2026-11-21) — Full Official v2.34.0 Support: Input Box Shortcuts, Orchestrator Settings & Thinking Effort, Inline Approval/Question Cards, Sidebar Filter & Sort, and Computer Use HUD Upgrade

### 1. Official v2.34.0 Main-Process Patch Alignment & Compatibility
- **Updater State Machine Update (`dist/updater.js`)**: Adapted to upstream `v2.34.0` adding `void` in `() => void quitAndInstall()`, with backward fallback for existing test mocks, achieving `0` skipped patches in `applyTranslations`.
- **Computer Use HUD & Takeover Banner Upgrade (`dist/computer/hud.js`, `hudState.js`)**: Updated the resume button and tooltip (`Allow again` ➔ `重新允许`) plus `hudView` pause-cause distinction (`user_takeover` ➔ `您已接管 — 智能体已停止` vs `智能体已停止`), preserving all `agy-hud:` IPC tokens and v2.33.0 fallback compatibility.
- **Synced New Upstream Modules & Slim `app.asar.ready`**: Synced upstream `v2.34.0` files including `dist/authBootstrap.js`, `dist/browserStream/*` (7 modules), `dist/computer/screenLock.js`, and `dist/proto/browser_viewer_pb.js` while leaving protocol/internal strings untouched; rebuilt slim `app.asar.ready` (`7,756,964` bytes / `7.40 MiB`, version `2.34.0`).

### 2. Complete Web UI Delta Coverage, PR #67 & Issue #68 Resolution (+150 Dictionary Keys, +40 Dynamic Rules)
- **Input Box & Immediate Sending (`Input Box` & `Send message`)**: Localized `Cmd+Enter` / `Ctrl+Enter` / `Enter` composer shortcuts, immediate-sending inline notice (`Messages now send immediately. Configure in` / `Instead of queueing...`), `Cmd+click to open` / `Ctrl+click to open`, and lowercase `Sync JJ worktrees to head`.
- **Orchestrator Settings, Thinking Effort & `Extra High` Fix**: Kept the `Orchestrator` mode name in native English (`Orchestrator 设置` / `Orchestrator 模型`), localized `Thinking effort` & `ELMO Composite`, and explicitly mapped `Extra High` ➔ `极高` (preventing composite word fallback from producing `"极高高"`).
- **Inline Question & Runtime/Command Permission Cards (Issue #68)**: Localized `Skip`, `Skipped`, `Add note`, `Resolved in chat`, `Replaced by newer request`, `Expired · Action not taken`, `Ask to retry`, `Yes, allow this time` / `Yes, allow this download` / `Yes, save rule ...` / `Yes, and always allow ...` static/dynamic option families, `No (tell the agent what to do instead)`, `Allow <action/command>?`, `Recursively deleting the pre-existing directory ...`, `Runtime permission`, and `Deny with note`.
- **Customize Sidebar, Filter & Sort, and Archive Toast v2.34.0**: Added `Customize Sidebar` options, `Filter and Sort` menu, `Pin Entire Workspace/Project`, and `(![tune](icon://tune) Customize Sidebar).` archive toast split handling.
- **Computer Use Screen Lock, Preview & macOS Permission Guide**: Localized `Screen locked: agents can't use this Mac until you unlock it`, `Connecting to the live preview…`, `Live preview unavailable · ...`, `N agent(s) working, live preview unavailable`, and macOS permission walkthrough fragments.
- **Skills, Swarm Card, Outside-Project Settings & Shortcut Recording (PR #67)**: Added 7 built-in skill descriptions, `Unlock the power of agent swarms.`, `Recording shortcut for ...`, and `Settings / Agent settings for conversations outside of ...` variants.
- **Account Telemetry, Pagination, UI Plugins, Schedules & Keybinding Conflicts**: Added telemetry opt-out paragraph matching, older-message pagination strings, `UI Plugin (SidePanel)` / `Start Plugin`, `Weekdays` / `Weekly`, `Open image X of Y`, `Show N More`, `(experimental)`, `Line X → Y`, task countdowns, and `reserved for sidebar switching` chord conflict hints.

### 3. End-to-End Verification & Test Gate
- Zero-duplicate dictionary expanded to **`4,444` entries**, added `tests/ticket-48-v2340-features.test.js`, `tests/ticket-49-v2340-remaining-gaps.test.js`, and `tests/ticket-50-issue68-and-tier-fixes.test.js`, and verified **57/57 TDD test suites 100% ALL GREEN**.

---

## v2.33.0 (2026-11-18) — Full Official v2.33.0 Support: Computer Use & Agents Live Preview, Remote SSH Lifecycle Upgrade, 9 New Voices & Dictation, Marketplace Bundles & Modular Hardening

### 1. Comprehensive Localization for Official v2.33.0 Features
- **Computer Use Desktop HUD & Agents Live Preview**: Full native and web localization for the new desktop control HUD (`dist/computer/hud.js`, `hudState.js`, `hudAgents.js`, `overlay.js`), `Agents Live` streaming tiles, pause/takeover banners, pointer intent badges, and macOS Screen Recording / Privacy permission cards.
- **Remote SSH Subsystem Expansion**: Adapted to refactored server-restarting/disconnected pages (`disconnectedPage.js`), unified password/passphrase/PIN/host-key prompts (`sshPrompts.js`), shared-home takeover & version-mismatch restart sheets (`remoteManager.js`), remote microphone access & sign-in confirmation dialogs, SSH config BOM/UTF-16/permission diagnostics (`sshConfigHosts.js`), and OAuth callback pages (`signInCallback.js`).
- **9 Gemini Live Voices & Voice Dictation**: Added all 9 voice profiles (`Arlo, Cleo, Finn, Fola, Gero, Lora, Neno, Olin, Tari`) to `VOICE_NAMES` and covered live audio transcription states and 12 host microphone diagnostic notices.
- **Browser Per-Site Cookies, Keybinding Schemes & Marketplace Bundles**: Localized built-in browser `Browsing Data` & `Cookies by Site` management, `VS Code Default` vs `Antigravity (AGY) Style` keybinding schemes (with chord conflict notices), Marketplace `Bundles` & source-review modals, Step Plan progress pills, `Setup Routine` statuses, sidebar `Repo` grouping, and `NEW` model badges.

### 2. Modular Engine Refactoring & End-to-End Security Hardening
- **Modular `src/` Engine & Dictionary Deduplication**: Decoupled `src/dictionary.js`, `src/dom-translator.js`, and `src/build-injection.js`; eliminated all 619 duplicate keys; hoisted `O(1)` exact dictionary lookup ahead of dynamic regexes; enforced leaf-TextNode React Fiber safety and 100%-hit `coreWords` anti-Chinglish guards, keeping `app.asar.ready` compact at ~`7.08 MB`.
- **Loopback Security & Cross-Platform Tooling**: Enforced `127.0.0.1` binding, `Host`/`Origin` + per-session CSRF token validation, explicit TLS verification, unified version-checked backups, fail-closed process checks, PowerShell ASAR version guards in offline `.bat` fallback, and reproducible UTF-8/POSIX ZIP packaging; **51/51 TDD test suites 100% ALL GREEN**.

---

## v2.32.2.1 (2026-11-17) — Conversation Page `Send all (N)` Button, Model Effort Tiers (`Extra`/`Max`) & Confirm Undo Completion

### New Features & Fixes
- **Queued Messages & `Send all (N)` Button Localization**: Added dynamic count regex `/^Send\s+all\s*\((\d+)\)$/i` (`Send all (1)` ➔ `全部发送 (1)`) alongside queued message card copy (`Sends after agent finishes working`, `Empty message`, `Queued message deleted`, `+N attachments`, `Send now: ...`).
- **Model Effort Tiers Completion (`Extra` / `Max`)**: Added `Extra` (➔ `极高`) and `Max` (➔ `最高`) alongside existing `Low`/`Medium`/`High`, plus combined effort + context-window label matching and multi-model count formatting.
- **Undo Confirmation Modal, Cleared-Step Notice & Battle Survey**: Covered undo eligibility tooltips, file/conversation-only rewind explanations, `View Diff for <file>`, the long-conversation cleared notice (`This conversation grew too large...`), approval/answer waiting states, and the Best of N preference survey (**+44** dictionary entries and **+8** dynamic regex rules).
- **Scoped Decorator Exemption & Untouched Timestamps**: Exempted `[data-testid="queued-decorators"]` and `[data-testid="user-message-actions"]` in `shouldSkipNode` while preserving strict protection for `[data-testid="user-message-content"]` and keeping relative timestamps (`2m ago`, `24m`, `11h`) untouched.
- **TDD Regression Gate**: Added [Ticket-40](tests/ticket-40-conversation-queue-and-tiers.test.js) covering all 45 test suites at **100% ALL GREEN**.

---

## v2.32.2 (2026-11-17) — Full Support for Official v2.32.2, Robotics Plugin, GitHub Fine-Grained Policies & Automation Schedule Editor

### New Features & Core Improvements
- **Zero-Day Support for Official v2.32.2**: Synchronized version metadata, pre-packaged `app.asar.ready`, and `extracted/` source tree with official Antigravity `v2.32.2`.
- **Official Robotics Plugin Localization**: Full Chinese localization for the newly added official `Robotics` marketplace plugin description and all 9 suggested prompts (3D RGB localization, MuJoCo trajectory planning, eye-in-hand visual servoing, Sim-to-Real Gauntlet, quadruped RL, and SimReady asset authoring).
- **GitHub Fine-Grained Permissions & Policies**: Complete coverage for `GitHub Policies` and `GitHub Permissions` settings UI (Organizations, Repositories, Contents, Issues, Pull Requests, Remote branches, and Workflow runs access rules).
- **Coordinator, Cross-Device Handoff & Automation Schedule Editor**: Added **140** new unique dictionary entries, **9** dynamic regex rules, and **13** native menu mappings for `New Coordinator`, `Open on phone` / `Open on another device`, `New Side Question`, and the step-by-step Automation creation & schedule editor.
- **Static Injection Engine Fix**: Improved `replaceInFile` idempotency check when multiple distinct English targets share the same Chinese replacement in the same file, ensuring `Open workspaces` in `dist/ipcHandlers.js` is translated cleanly.

---

## v2.32.1.2 (2026-11-16)

### 1. Context Menus, Settings Copy, Bilingual Themes & Quota Regex Completion
- **Native Tab & Sidebar Context Menu Completion (40 Items)**: Added 40 native menu items in `ipcHandlers.js` and `menu.js` covering tab management (Close Tab / Others / Left / Right / All / Terminal Tab, Pin/Unpin, Keep Open), Open In submenus, media actions, comment drafts, group management, shortcut actions, and `Proceed with Plan`, plus dynamic `(Default)` ➔ `（默认）` suffix translation.
- **UI Dictionary & Dynamic Pattern Expansion (117 Entries)**: Covered right-sidebar Customize Sections, Side Questions, Skills Used, Cookies and site data, Browser downloads, experimental feature notices, `Show N more subagents`, case-insensitive `not found` / `File not found` guard, and upgraded quota regex to support model-prefixed strings (`Model — 100% · ...`).
- **Bilingual Theme Preset Labels**: Upgraded all light and dark theme preset options to bilingual palette labels preserving recognizable names (e.g., `Catppuccin（猫布奇诺）`, `Everforest（森屿青）`, `Gruvbox Material（复古暖棕）`, `Dracula（德古拉）`, `Monokai（莫奈高彩）`, `Vesper（暮星）`) alongside `霓虹夜幕（深靛蓝）`.
- **Home Greetings, Model Notices & Settings Overlays**: Bundles PR #57 (6 home greeting templates, third-party model launch/deprecation notices with localized Chinese dates, quota countdowns, AI credit balances, voice picker copy, queued message shortcut tooltips, and 48 detailed settings items; thanks to @angel12538).

### 2. Upstream Bug Hot-Fix
- **Sidebar Project Drag Offset Hot-Fix**: Injected `setupSidebarProjectDragFix` in the runtime layer to fix upstream Antigravity v2.32.1 measurement race conditions and first-item `topBound` lockup when dragging projects with expanded folders.

### 3. Community Governance, 1,000-Star Milestone & Test Safeguards
- **Community Org Migration & GitHub Discussions**: Transitioned repository maintenance to [`antigravity-cn-community`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization), enabled Discussions, refreshed bilingual READMEs with the 1,000-Star growth chart, and merged PR #58 (cumulative MIT copyright notice confirmed by original creator `@liominsb`).
- **4-Segment Update Tag & All-Green Gate**: Uses `v2.32.1.2` for the control center and Release tag so existing `v2.32.1` control centers automatically detect the update, while keeping the internal `app.asar.ready` package version at `2.32.1` for strict compatibility with upstream `auto-restore` checks; all **42 TDD test suites 100% ALL GREEN**.

---

## v2.32.1 (2026-11-14)

### 1. Seamless Adaptation to Official Antigravity v2.32.1 & Remote SSH Subsystem
- **Core Architecture Synchronization**: Closely tracked the official major release of 2.32.1 pushed on November 14, upgrading application version definitions and metadata to `2.32.1`.
- **Deep Localization for New Remote SSH Subsystem**:
  - Full native localization for remote connection lifecycle screens: reconnection/disconnection transition overlay (`disconnectedPage.js`), credential and security key prompts (`sshPrompts.js` / `sshPromptPreload.js`).
  - Full native localization for SSH host management dialogs (`remoteManager.js`): stopping remote server warnings, organization sign-in authorization, SSH config file selector.
  - Comprehensive localization for SSH error diagnostics and user guides (`sshArgs.js`): invalid host aliases, key authentication failures, port forwarding restrictions, unsupported architectures.
- **Dependency Clean-up & Alignment**: Aligned with official refactoring by stripping legacy shell dependencies and adopting official internal login shell env policies and `catcherPreload.js` input channels.
- **100% Native Patch Hit Rate**: Confirmed that all 62+ active native injection points (application menu, tray, provisioning splash, WSL prompts, WebAuthn, device chooser, and Webview security) remain 100% stable with zero regressions.

### 2. Comprehensive UI & Interaction Consolidation & Edge-Case Refinements
- **Retained All Localization Assets**: Fully carried over the comprehensive Marketplace plugin ecosystem, settings layouts, Gemini Live voice attributes, and input isolation rules.
- **Native Context Submenu Localization**: Completely localized native right-click submenus including "Copy" (Conversation Name, Conversation ID, Project Name, Workspace Path, etc.) and "Split" (Split Right, Split Down, Replace with New).
- **Selection Floating Bubble & Quick Ask**: Localized the floating action bubble `Ask /btw` to "通过 /btw 提问" with privileged bypass handling for instant responsiveness.
- **Empty State Container-Level Convergence**: Introduced container-level pre-inspection for React-split empty state text nodes (e.g., `No 自动化 yet`), seamlessly consolidating them into idiomatic "暂无自动化", "暂无对话", and "暂无分组".
- **Official Plugin Ecosystem Deep Translation**: Fully localized the updated Google Workspace slogan, official Gmail plugin (overview, prompts, commands, descriptions), and 16 newly added Marketplace plugins including Arize AX, Better Stack, Cloudflare, CodeRabbit, Tavily, and SonarQube.
- **Home Greetings, Model Notices & Settings Copy**: Added deep regex templates for 6 home greeting styles (retaining username interpolation); structured matching for third-party model release and deprecation notices with localized Chinese dates; covered quota reset countdowns, AI credit balances, and voice picker actions; added 48 detailed settings long descriptions; added Ticket-37 and Ticket-38 with 115 test assertions (special thanks to @angel12538 in #57).
- **Added Remote SSH UI & Command Patterns**: Added dictionary and dynamic rules for SSH remote host connections and command palette prompts.

### 3. Artifacts & Test Safeguards
- **Pre-compiled Core Ready Package**: Built and validated lightweight `app.asar.ready` (6.21 MB), supporting zero-restart atomic hot deployment.
- **TDD Regression Suite All Green**: Added Ticket-36 dedicated test suite, achieving **100% ALL GREEN** across all automated test suites.

---

## v2.31.2 (2026-11-12)

### 1. Seamless Adaptation to Official Antigravity v2.31.2 Maintenance Release
- **Smooth Version Transition**: Closely synchronized with the official 2.31.2 maintenance update pushed on November 12, advancing core version definitions and metadata to `2.31.2`.
- **100% Native Patch Hit Rate**: Comprehensively analyzed all 1,112 native files between 2.31.0 and 2.31.2, confirming that all 62 active native injection points remain 100% hit with zero regressions.
- **macOS Double-Click Offline Restore & Version Hardening**: Added dedicated macOS `一键更新汉化.command` offline restore launcher with automated Node.js environment discovery across login shells (NVM, fnm, asdf); strictly hardened version validation in `auto-restore.js` by checking the true binary archive to eliminate white-screen risks from unknown or spoofed versions (thanks to @mutezebra in #52).

### 2. Comprehensive UI & Interaction Consolidation & Settings Refinement
- **Retained All Localization Assets**: Fully carried over the comprehensive Marketplace plugin details, categorized shelves, Settings interface layout & Chat layout options, adaptive shortcut search, browser subagent rules, and full Gemini Live voice descriptions.
- **Settings & Project Management Refinement**:
  - Added browser settings subtitle localization: `Configure built-in browser, link opening, and browser subagent preferences.` ➔ `配置内置浏览器、链接打开方式以及浏览器子智能体偏好设置。`.
  - Added project settings subtitle localization: `Manage project folders and settings.` ➔ `管理项目文件夹与设置。`.
  - Added adaptive pattern for setting override scope: `Modified in <scope>` ➔ `已在 <scope> 中修改`.
  - Fixed project deletion confirmation dialog with dynamic conversation statistics: intelligently handles composite sentence fragmentation (`Permanently delete ... including <X> active conversation(s) and <Y> archived conversation(s).`), producing clean and fluent Chinese copy.
- **Zero Token Contamination & Instant Response**: Maintained zero-latency DOM micro-batch translation engine and strict physical isolation for all user input and editor fields.

### 3. Artifacts & Test Safeguards
- **Pre-compiled Core Ready Package**: Built and validated `app.asar.ready` for 2.31.2, ready for instant zero-lag atomic deployment.
- **TDD Regression Suite All Green**: Added Ticket-35 dedicated test suite, achieving **100% ALL GREEN** across all automated tests.

---

## v2.31.0 (2026-11-10)

### 1. Comprehensive Deep Adaptation for Antigravity v2.31.0 Official Major Release
- **Seamless Official Version Upgrade**: Closely tracks official release 2.31.0 pushed on Nov 10, updating all project version metadata to `2.31.0`.
- **100% Native Patch Hit Rate**: Validated all 50+ native patch points across application menu, tray, splash screen, IPC handlers, WSL, WebAuthn, device chooser, and webview popup security, achieving 100% hit rate.

### 2. UI & Interaction Consolidation
- **Inherited Full Localization Assets**: Fully carried over marketplace plugin details, layout settings, shortcut search placeholder translation, browser actuation rules, and Gemini Live voice chooser tone descriptors.
- **Zero Tokenization Pollution**: Ensured million-level queries/sec DOM localization throughput and absolute physical immunity for code editors.

### 3. Build & Test Guarantee
- **Latest Precompiled Asar**: Packaged `app.asar.ready` for instant hot-reload and atomic replacement on v2.31.0.
- **100% Green TDD Test Suite**: Added Ticket-34 suite; all 37 test suites pass with zero failures.

---

## v2.30.0 (2026-11-10)

### 1. Comprehensive Deep Adaptation for Antigravity v2.30.0 Official Major Release
- **Seamless Official Version Upgrade**: Closely tracks official release 2.30.0 pushed on Nov 10, updating all project version metadata to `2.30.0`.
- **Native Deep Integration for 20 New Subsystems**: Fully adapts 20 new upstream modules including built-in browser engine (`browserEngine/`), CDP pipe communication (`cdpPipe.js`), Chrome auto-discovery (`chromeDiscovery.js`), guest Web MCP controller (`guestWebMcpController.js`), and file chooser controller (`guestFileChooserController.js`).
- **Native Security & Device Chooser Patch Injections**:
  - Added native dialog localization for `dist/deviceChooser.js` (HID, USB, and Serial port selection and cancellation prompts).
  - Added native dialog localization for `dist/webviewPopupSecurity.js` (connection info, certificate details, and security level indicators).

### 2. UI & Interaction Polish
- **Marketplace Shelf Alignment**: Thoroughly translated all shelf titles and descriptions ("Design, Creative & Media", "Productivity & Project Management", "Cloud Hosting & Deployment", "Developer Tools", and "Business").
- **Search Input Placeholder Adaptation**: Matched `Search customizations...` with placeholder attribute pass-through.
- **Project & Pinned Chat Menus**: Completed native right-click menus for projects and sorting options for pinned chats.
- **Automation Empty State**: Intercepted single/plural variations (`No automation yet` / `No automations yet` / `No 自动化 yet` ➔ "暂无自动化").
- **Settings Layout & Presets Localization**: Fully translated "Interface Layout", "Knowledge Work" with simplified interface description, and "Software Engineering" with full developer tools description.
- **Advanced Settings & Shortcut Search**: Translated "Chat Layout" title and "Fill" width option; completely resolved hybrid text in shortcut search placeholder ("Search shortcuts..." ➔ "搜索快捷键...").
- **Sidebar Filter Menu & Voice Chooser Localization**: Added translation for "Auto Pin" in the project filter menu; comprehensively localized Gemini Live's "Choose Antigravity's Voice" modal, dynamic "Use <VoiceName>" buttons, and fixed tone description Chinglish issues ("Clear and friendly" ➔ "清晰友好").
- **Browser Subagent URL Rules Description**: Seamlessly translated official actuation rules description (`Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires Google Chrome.`).

### 3. Build & Test Guarantee
- **Latest Precompiled Asar**: Packaged `app.asar.ready` for instant hot-reload and atomic replacement on v2.30.0.
- **100% Green TDD Test Suite**: Added Ticket-33 suite; all 36 test suites pass with zero failures.

---

## v2.29.1 (2026-11-08)

### 1. Full Deep Adaptation for Antigravity v2.29.1
- **Official Version Smooth Upgrade**: Synchronized with the official 2.29.1 maintenance release pushed on November 8, upgrading package metadata and version definitions to `2.29.1`.
- **100% Native Module Compatibility**: Verified official native architecture and dependencies; 49 of 50 native patch points hit cleanly.

### 2. Major: Complete Marketplace Ecosystem & Plugin Details Localization
- **Full Coverage of 71 Official & Partner Plugins**: Extracted and translated all plugin descriptions from local cache (including Notion, Stripe, Semrush, Intercom, Wispr Flow, Looker, invideo, Neo4j, Postman, Sentry, Supabase, Figma, Databricks, Datadog, etc.).
- **Plugin Detail Pages & Suggested Prompts**: Translated implementation plan prompts, weekly update prompts, installation commands, and OAuth authorization notices.
- **Full Alignment of 5 Marketplace Shelves**: Translated "Design, Creative & Media", "Productivity & Project Management", "Cloud Hosting & Deployment", "Developer Tools" (fixed tokenization defect), and "Business" along with all their descriptions.
- **Input Placeholder Architecture Refactor & Disclaimer Penetration**: Refactored attribute translation in `translateNode` to enable `placeholder` translation (e.g., `Search customizations...` ➔ "搜索自定义项...") without risking user input values; penetrated composite disclaimer blocks containing external links.
- **Zero Duplicate Key Additions**: Strictly maintained dictionary health below the upstream baseline.

### 3. Native Context Menus & Interaction Refinements
- **Pinned Conversations Sort Menu**: Added `Sort By` ➔ "排序方式", `Last Updated` ➔ "最近更新", `Last Prompt` ➔ "最新提示词", `Custom Order` ➔ "自定义排序".
- **Selection Quote Tooltip (Quote Ctrl+L)**: Added bypass privilege in `shouldSkipNode` and adaptive regex matching for `Quote`, `Quote Ctrl+L`, and `Quote Cmd+L`.
- **Project & Conversation Native Menus**: Completed project folder menus (Copy Project Name, Project Settings, Delete Project) and conversation menus (Mark Unread, Split Conversation, Stop Agent).
- **Automations Empty State**: Fixed tokenization flaw to render standard "暂无自动化" and translated scheduling descriptions.

### 4. Build Artifacts & Quality Assurance
- **Instant Ready-to-Use Artifact**: Packed latest `app.asar.ready` (5.35 MB, 5,611,177 bytes) supporting zero-downtime hot replacement.
- **100% TDD Regression Suite Pass**: Ticket-32 expanded to **95 assertions, all passing**; all 35 suites in the project remain **100% ALL GREEN**.

---

## v2.29.0 (2026-11-05)

### 1. Comprehensive Adaptation to Antigravity v2.29.0
- **Seamless Official Version Update**: Tracks the official 2.29.0 release of November 3; the application version and project metadata move to `2.29.0`. This release adds a Jupyter notebook viewer, Gemini Live powered voice mode, remote agents (cloud conversations), a redesigned Automations page, browser downloads and an address-bar redesign, the Onyx theme with Google Sans, and customizable keyboard shortcuts.
- **Seven New Native Modules, Fully Compatible**: `externalUrl.js` (external URL scheme dispatch), `guestDialogController.js` (in-page dialogs in the built-in browser), `wcvBrowserRegistry.js` / `wcvIpcHandlers.js` / `wcvZOrderController.js` (WebContentsView browser registry, IPC and z-order control), `webviewDownloadRouting.js` (download routing) and `windowState.js` (window state persistence). Each was inspected item by item and contains only internal logic and IPC channels — **no user-visible copy** — so no new native string patches are required. All 50 existing native replacement targets keep hitting in the official 2.29.0 package (the one remaining miss is a historical dead patch that has been absent since 2.26.0).
- **100 New Web UI Entries**: covers **voice mode and recordings** (mute voice mic / speaker, save audio recordings, naming a voice variant, input device for voice mode and dictation), **accessibility** (Screen Reader Mode, optimizing the interface and terminal output for screen readers), **remote agents and cloud environments** (remote agents are busy, runs remotely, too many environments running, connect an account so the agent can run automations), **usage and quota** (context and quota indicator, daily and overall conversation limits, daily environment time used), **built-in browser and downloads** (download location, cancel download, browsing history, connection-security notices), **automations and schedules** (on a schedule, every day / hour / week / weekday, change schedule), **layout** (terminal placement, chat width, toggle and maximize the side panel, close tabs to the left, new conversation button) and **conversations and tasks** (could not edit a queued message, conversation unarchived, conversation steps).
- **How it was produced**: 1309 candidates were extracted from the official 2.29.0 renderer bundle (11.19 MB, 535 KB larger than 2.28.2) using interface-copy context keys (`title` / `label` / `placeholder` / `description` / `tooltip` / `message` etc.); 254 noise entries (protobuf enums, LaTeX/Markdown internals, third-party component names, internal state keys) were discarded and 100 were added after manual review. Every one of the 100 keys was compared character by character against the official candidate list.
- **Dictionary health**: unique dictionary keys 3583 → 3683 (+100), source-level duplicate keys unchanged at 619 (zero new duplicates), no empty translations and no "translation equals source" leftovers (`Google Chat` is kept as a product name).
- **Added Missing Settings Copy for Built-in Browser & Voice Mode**: Added descriptions for built-in browser download directory (`Folder where files downloaded in the built-in browser are saved.`), clear browsing history (`Clear visited URLs and autocomplete suggestions from the built-in browser.`), voice mode section header (`Voice mode`), Gemini Live voice explanation (`The voice used in Voice mode. Powered by Gemini Live.`), and voice volume description (`How loud Antigravity's voice is.`).
- **New `tests/ticket-31-v2290-features.test.js`** (56 assertions): self-consistent version metadata checks, existence of the seven new native modules, representative entries from the five new copy groups, the zero-omission and zero-empty checks, dictionary size and duplicate-key health, plus artifact-level verification that the new entries really landed in `extracted/dist/preload.js` and `app.asar.ready`.
- **Synced the `app.asar.ready` Offline Patch Bundle**: `auto-restore.js` matches patch versions exactly and rejects a mismatch with `VERSION_MISMATCH` (exit code 2), while the `--now` deploy flow never refreshes that file. The bundle is repackaged for 2.29.0 (5,538,793 bytes, version 2.29.0) so the one-click restore keeps working after an official update.

---

## v2.28.2 (2026-10-30)

### 1. Comprehensive Adaptation for Antigravity v2.28.2
- **Seamless Official Version Update**: Synchronized with the latest official 2.28.2 maintenance release on October 30; upgraded application version and project metadata to `2.28.2`.
- **Native Patch Verification**: Verified that all native injection points hit with 100% stability against 2.28.2 official unpacked files.
- **Complete Translation Maintenance**: Fully retained all 878+ UI text entries (Chief of Staff dashboard & canvas, built-in browser CDP/toolbar, CitC/ABFS/Cog remote workspaces, Autonomous Mode, Best-of-N, AI credits, etc.).
- **Bundled app.asar.ready Pre-compiled Patch**: Packaged a ready-to-use 2.28.2 patch artifact (5.1 MB) for one-click installation and deployment.
- **Automated Regression Test Suite**: Added Ticket-30 test suite, all 33 TDD test suites 100% passed (ALL GREEN).

---

## v2.28.1 (2026-10-29)

### 1. Comprehensive Adaptation for Antigravity v2.28.1
- **Seamless Official Version Update**: Synchronized with the latest official 2.28.1 release on October 29; upgraded application version and project metadata to `2.28.1`.
- **Integrated PR #44 Contributions**: Fully absorbed 465 UI text entries (Chief of Staff dashboard & canvas, built-in browser CDP/toolbar, CitC/ABFS/Cog remote workspaces, Autonomous Mode, Best-of-N, AI credits, etc.).
- **Native Patch Verification**: Verified that all native injection points hit with 100% stability against 2.28.1 official unpacked files.
- **Bundled app.asar.ready Pre-compiled Patch**: Packaged a ready-to-use 2.28.1 patch artifact (5.1 MB) for one-click installation and deployment.
- **Automated Regression Test Suite**: All TDD test suites 100% passed (ALL GREEN).

---

## v2.28.0 (2026-10-28)

### 1. Comprehensive Adaptation to Antigravity v2.28.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.28.0`, following Google's official Oct 28 release.
- **Upstream Native Modules & Core Files 100% Compatible**: Synchronized official 2.28.0 native architecture updates (including WebAuthn/Passkey module `webauthn.js`, built-in multi-tab browser `webviewBrowser.js`, sandbox `scriptJail.js`, and QR encoder `qrEncoder.js`), maintaining full parity with upstream.
- **Passkey Modal Dialog Localization**: Injected comprehensive Chinese localization for native WebAuthn dialogs, account selectors, labels, and cancellation flows.
- **Webview Browser & Security Vocabulary**: Enriched Web UI translation terms for browser tab controls, navigation, and connection security states.
- **New Packaged Archive app.asar.ready**: Injected deep Chinese localization into official 2.28.0 archives and repacked, perfectly conforming to official 4.98 MB standards.
- **Full TDD Regression Suite 100% Green**: Added Ticket-26 automated test suite; all regression pipelines pass 100% (ALL GREEN).

### 2. Completing the 2.28.0 UI Copy Missed Upstream
- **465 New Web UI Entries**: Fills the interface copy that upstream's 2.28.0 adaptation left out — the **Chief of Staff** dashboard and voice mode, the **built-in browser** tool panel (CDP port, Chrome binary path, console logs, screenshot, site information), **connection security state** (certificate validity, secure/insecure connection), **remote workspaces** (ABFS / CitC / Cog creation, cloning, unmounting and workspace type), **Autonomous Mode** and execution policies, **Best-of-N** toggles, **background tasks / background commands / standalone terminals**, **hook trigger conditions**, **AI credits and billing**, **fine-grained GitHub permissions**, and **voice engine / device settings**.
- **How it was produced**: 1342 candidates were extracted from the official 2.28.0 renderer bundle (10.6 MB) using interface-copy context keys (`title` / `label` / `placeholder` / `description` / `tooltip` / `message` etc.); 465 were added after manual review, while 263 noise entries were discarded (protobuf enums, LaTeX/Markdown internals, third-party component names, internal state keys). Interface-copy candidate coverage rose from 44.6% to 99.6%.
- **Dictionary health**: unique dictionary keys 3105 → 3570 (+465), source-level duplicate keys unchanged at 619 (zero new duplicates), no empty translations and no "translation equals source" leftovers.
- **New `tests/ticket-28-v2280-coverage.test.js`** (70 assertions): representative entries across the five new feature groups, the zero-omission check, dictionary size and duplicate-key health, plus artifact-level verification that the new entries really landed in `extracted/dist/preload.js` and `app.asar.ready`.
- **Fixed a Version-Assertion Regression**: upstream `ticket-26-v2280-features.test.js` had reverted the version metadata assertions to hard-coded "strictly equals 2.28.0", which would report a false failure on every future official update. Restored to self-consistent checks (valid version, not below baseline, equal to `CURRENT_VERSION`), matching the existing ticket-24 / ticket-25 approach.
- **Synced the `app.asar.ready` Offline Patch Bundle**: the `--now` deploy flow never refreshes this file, yet `--auto-restore` and the one-click update script rely on it to restore the localization. Without syncing it, a one-click restore after an official update would fall back to an old bundle missing the new entries. The complete localized bundle is now committed (5,340,451 bytes, version 2.28.0).
---

## v2.27.0 (2026-10-28)

### 1. Comprehensive Adaptation to Antigravity v2.27.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded the application definition and project metadata to `2.27.0`, following Google's latest official 2.27.0 release.
- **Upstream Native Layer 100% Compatible**: Synchronized official 2.27.0 native modules; 49 of 50 exact-match native string replacement targets resolve and apply. The remaining one (`Loading Antigravity` in `loadingOverlay.js`) was already absent from the official 2.26.0 package, so it is a historical dead patch. Six new native modules were added (`webauthn.js`, `cablev2.js`, `qrEncoder.js`, `webviewBrowser.js`, `webviewWebAuthnPreload.js`, `__mocks__/electron-log`); `package.json` dependencies are unchanged.
- **New Passkey / WebAuthn UI Localization**: Covers the new native passkey account chooser (`Choose a Passkey` / `Sign in to` / `Select a passkey account to continue:`), the caBLEv2 QR dialog (`Passkeys` / `Use your phone or tablet` / scan prompt), and its live connect/verify status strings.
- **413 New Web UI Entries**: Covers browser actuation permissions and authorization panels, ABFS / CitC / Cog / Fig / JJ remote workspaces, SSO and enterprise account sign-in, MCP servers and plugins, conversations and automations, hooks and terminal permissions. Candidate coverage rose from 0% to 57%.
- **Fixed a Template-String Regex Escaping Defect**: The dynamic rule `/^Models within this group:\s*(.*)$/i` lost its backslash inside a template literal and degraded to `s*`, silently disabling the rule. Corrected to a double backslash and added an "evaluate-then-match" verification that closes the syntax-only blind spot of upstream `check-injection-syntax.js`.
- **Fixed CLI Documentation / Implementation Mismatch (issue #40)**: The long-documented `--restore`, `--extract-only` and `--pack-only` flags never existed in `localize.js`; passing them was silently ignored, falling through to starting the web dashboard and holding its port, so the command looked successful while doing nothing. The docs now describe the four real flags (`--now` / `--auto-restore` / `--check-status` / `--apply-only`) plus the actual way to restore the official build, and an argument whitelist rejects unknown flags immediately with exit code `1`.
- **Version-Decoupled Test Assertions**: Ticket-25 version metadata assertions were upgraded from "strictly equals 2.26.0" to self-consistent checks (valid version, not below baseline, and equal to `CURRENT_VERSION`) so future releases do not produce false failures.

---

## v2.26.0 (2026-10-24)

### 1. Comprehensive Adaptation to Antigravity v2.26.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.26.0`, following Google's official Oct 24 release.
- **Upstream Native Modules & Core Files 100% Compatible**: Synchronized official 2.26.0 native modules and core architecture adaptations (including Google BeyondCorp proxy support `beyondcorpPac.js` and `debugConsole.js`), keeping full parity with the upstream baseline.
- **New Packaged Archive app.asar.ready**: Injected deep Chinese localization into official 2.26.0 archives and repacked, perfectly conforming to the official packaging standards.
- **Settings & Feedback Localization**: Completed localization for sidebar "Give Feedback", "Send Feedback", and feedback modal elements.
- **Community Contribution Integration (PR #39 by @mojingjing-git)**: Integrated 427 deep Web UI vocabulary entries; optimized case-insensitive dictionary lookup to O(1) (reducing DOM translation latency by 94%); fixed template regex escaping & functional replacements; added React Fragment sentence fallback.
- **Full TDD Regression Suite 100% Green**: Added Ticket-25 automated test suite; all regression pipelines (Ticket-03 to Ticket-25 and 4 architecture suites, 29 in total) pass 100% (ALL GREEN).

---

## v2.25.0 (2026-10-22)

### 1. Comprehensive Adaptation to Antigravity v2.25.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.25.0`, following Google's official Oct 22 release.
- **Upstream Native Modules & Core Files 100% Compatible**: Synchronized official 2.25.0 native modules and core dependency tree (including updated `@connectrpc/connect` modules), keeping full parity with the upstream baseline.
- **New Packaged Archive app.asar.ready**: Injected deep Chinese localization into official 2.25.0 archives and repacked, perfectly conforming to the official packaging standards.
- **Full TDD Regression Suite 100% Green**: Added Ticket-24 automated test suite; all regression pipelines (Ticket-03 to Ticket-24 and 4 architecture suites, 28 in total) pass 100% (ALL GREEN).

---

## v2.24.0 (2026-10-16)

### 1. Comprehensive Adaptation to Antigravity v2.24.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.24.0`, following Google's official Oct 16 release.
- **Upstream Native Modules & Core Files 100% Compatible**: Synchronized official 2.24.0 native modules and core dependency tree, keeping full parity with the upstream baseline.
- **New Packaged Archive app.asar.ready**: Injected deep Chinese localization into official 2.24.0 archives and repacked, perfectly conforming to the official packaging standards.
- **Full TDD Regression Suite 100% Green**: Added Ticket-23 automated test suite; all regression pipelines (Ticket-03 to Ticket-23 and 4 architecture suites, 27 in total) pass 100% (ALL GREEN).

---

## v2.23.1-p1 (2026-10-15)

### 1. Auto Check & Safe Recovery on Official Updates (Issue #35)
- **Batch Script Enhancements**: Upgraded `一键更新汉化.bat` and `双击运行汉化.bat` to prioritize Node.js-powered safe checks while retaining fallback for environments without Node.js.
- **Strict Version Compatibility Guard & Anti-Crash Mechanism**: Integrated `auto-restore.js` to inspect the installed client version against the candidate patch; version-matched archives are atomically installed, while mismatched versions are safely blocked from corrupting the client.
- **Web Dashboard Notification**: Added an update-detection banner to the dashboard home page for one-click recovery.
- **Full TDD Regression Suite 100% Green**: Added Ticket-22 test suite (8 assertions passing 100%); full regression suite (26 suites) remains ALL GREEN.

---

## v2.23.1 (2026-10-14)

### 1. Comprehensive Adaptation to Antigravity v2.23.1 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.23.1`, following Google's official Oct 14 release.
- **Upstream Modules & Dependency Tree 100% Compatible**: Synchronized official 2.23.1 native modules and core dependencies, keeping full parity with the upstream baseline.
- **Full TDD Regression Suite 100% Green**: Added Ticket-21 automated test suite; all regression pipelines (Ticket-03 to Ticket-21) continue to pass 100% (ALL GREEN).

---

## v2.23.0 (2026-10-13)

### 1. Comprehensive Adaptation to Antigravity v2.23.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.23.0`, following Google's official Oct 13 release.
- **Upstream Modules & Dependency Tree Compatibility**: Synchronized official 2.23.0 native modules and core dependencies.
- **Full TDD Regression Suite 100% Green**: Added Ticket-20 automated test suite; all regression pipelines (Ticket-03 to Ticket-20) pass 100% (ALL GREEN).

---

## v2.22.0 (2026-10-09)

### 1. Comprehensive Adaptation to Antigravity v2.22.0 Architecture
- **Official Version Seamless Upgrade**: Upgraded application definition and project metadata to `2.22.0`, following Google's official Oct 9 release.
- **Upstream Modules & Dependency Compatibility**: Synchronized official 2.22.0 native unpacked modules and dependencies.
- **Full TDD Regression Suite 100% Green**: Added Ticket-19 automated test suite (30 assertions passed); all regression pipelines pass 100% (ALL GREEN).

---

## v2.17.0 (2026-09-24)

### 1. Comprehensive Adaptation to Antigravity v2.17.0 Architecture
- **Version Metadata & Environment Seamless Upgrade**: Upgraded application definition to `2.17.0`, tracking Google official Sep 24 build with 100% compatibility with new dependencies (e.g. `js-yaml`) and main/renderer architectures.
- **Complete TDD Test Suite**: Added Ticket-12 test suite, passing all 45 automated regression test cases and keeping the full test suite 100% green.

### 2. Deep WSL (Windows Subsystem for Linux) Integration Localization
- **Native File Menu & Dynamic Submenu**: Localized `Connect to WSL` and `Reopen Locally`, and implemented a two-way matching fallback engine in `addItemToSubmenu` to eliminate parent menu lookup failures when adding WSL menu entries asynchronously.
- **WSL Provision Splash Window**: Localized the dedicated frameless setup splash `Setting up WSL: <distro>` along with real-time status notifications: `Downloading the Antigravity binary…` and `Installing into <distro>…`.
- **WSL Cross-System Paths & Filesystem Warnings**: Localized performance warnings when opening folders across Windows and WSL filesystems, distro mismatch errors, and path parsing alerts.
- **WSL Failure & Fallback Dialogs**: Localized `WSL distro not found`, `WSL setup failed`, and automatic fallback notifications when opening locally on Windows.

### 3. Sandbox Mode, Advanced Settings, View Folding & Project Permission Inheritance
- **Local Sandbox Mode**: Fully translated `Enable Sandbox Mode (Preview)`, `Restricts agent tools to a secure, isolated local sandbox.`, and `Security Preset`.
- **Application Advanced Settings & Review Actions**: Translated `Advanced Settings` in Settings, and `Collapse All` / `Expand All` in review views.
- **Project-Specific Permissions & Global Inheritance**: Translated `Inherit Global` and `Also includes Global Permissions when working in this project.`.

---

## v2.15.1 (2026-09-21)

### 1. Comprehensive Adaptation to Antigravity v2.15.1 Architecture
- **Version Metadata & Environment Seamless Upgrade**: Upgraded application definition to `2.15.1`, tracking Google official Sep 21 build with 100% compatibility with updater and dependencies.
- **Localization Engine Full Inheritance**: Maintained 100% localization coverage across DOM mutation, Electron native menus, tray, and overlays.
- **Complete TDD Test Suite**: Added Ticket-11 test suite, passing all 305 automated regression test cases and 37 dist JS AST syntax check gates.

### 2. Sidebar Pinned Conversations & Grouping Titles Localization
- **Pinned & Recent Group Titles**: Translated left sidebar section headers including `Pinned Conversations` / `pinned conversations`, `Recent Conversations`, `All Conversations`, and `Other Conversations`.
- **Status & Accessibility Labels**: Normalized `Pinned` and `Unpinned` UI interaction labels.

---

## v2.15.0 (2026-09-19)

### 1. Comprehensive Adaptation to Antigravity v2.15.0 Architecture
- **Version Metadata & Updater Headers**: Bumped application definition to `2.15.0`, tracking Google official Sep 19 build and new updater request header specifications.
- **Localization Engine Full Inheritance**: Maintained 100% localization coverage across DOM mutation, Electron native menus, tray, and overlays.
- **Complete TDD Test Suite**: Added Ticket-10 test suite, passing all 239 automated test cases and 37 dist JS AST syntax check gates.

### 2. Custom Agent Controls & Default Tools Localization
- **Agent Prompts & Tools Controls**: Deeply translated custom agent controls: `Default tools`, `Default prompt sections`, `Switch off default tools`, `Switch off default prompts`, `Add back tools`.
- **Main Agent State & Fallback**: Translated `Main Agent`, `Main Agent (Default)`, and reset fallback interactions.

### 3. Project Picker, Prompts & Error Presentation
- **Project Picker Unbound State**: Translated `No Project` and `Working outside of a project`.
- **Malformed Tool Call Handling**: Translated compact model failure status `Invalid tool call`.
- **Binary File Error & Cancelled Command**: Translated clear binary reading errors `Cannot display binary file` and restart cancelled status `Command canceled`.

### 4. High-frequency UI Interactions, Accessibility Labels & Dynamic Templates
- **Conversation Feedback & Actions**: Translated `Good response`, `Bad response`, `More actions`, `More options`, `Pin conversation` / `Pinned Conversations`, `Recent Conversations`, `All Conversations`, `Undo to this point`.
- **Code Block Actions & Floating Controls**: Translated `Copy code`, `At mention code block`, `Add inline comment`, `Fold code block`, `User message`, `Send message`.
- **Error Banners & Dynamic Templates**: Translated `Agent execution terminated due to error.` and added dynamic regex handlers for `See all (N)`, `Ran N commands`, `Load older messages, showing N of M`, and `Fold lines N-M`.

---

## v2.14.0 (2026-09-16)

### 1. Comprehensive Adaptation to Antigravity v2.14.0 Architecture
- **Version Metadata & Environment Seamless Upgrade**: Upgraded to 2.14.0, fully compatible with Google official Sep 16 release build.
- **Full Localization Engine Inheritance & Syntax Hardening**: Maintained 100% localization coverage across DOM mutation, Electron native application menus, tray, and splash overlays.
- **Full TDD Test Suite Validation**: Added Ticket-09 test suite, passing all 37 dist JS AST static syntax check gates.

---

## v2.13.0 (2026-09-13)

### 1. Comprehensive Adaptation to Antigravity v2.13.0 Architecture
- **Frontend Bundle Structure Adaptation**: Deep support for official 2.13.0 frontend build updates, extracting and localizing 116+ new interface strings.
- **Preload Injection Engine Synchronization**: Upgraded main renderer and install wizard preload injection modules, guaranteeing 100% coverage and high-framerate throughput.

### 2. Side Question & Questionnaire System In-depth Localization
- **Independent Side Question Flyout**: Localized new side questionnaire interactions: `Side Question`, `Side question answered.`, `View side question`, `Minimize side question`, `Delete side question`.
- **Questionnaire Form Controls**: Localized `Cancel questionnaire` and `Cancel questionnaire and stop the agent`.

### 3. Source Control Git Amend Flow Full Localization
- **Amend Capabilities**: Localized primary Amend actions: `Amend`, `Amending...`.
- **Commit Strategies & Status Notices**: Localized `Amend staged changes into the current commit`, `Stage and amend all changes into the current commit`, `No changes to amend`, `No commit to amend`, and conflict resolution notices.

### 4. General Settings Advanced Area Reorganization Adaptation
- **Settings Reorganization**: Adapted to 2.13.0 migration of `Best of N`, `CitC`, and `Labs` into General Settings -> Advanced.
- **Migration Guidance & VCS Notes**: Localized migration guidance sentences and version control selector notices.

### 5. Artifact & Table Width Display Customization
- **Display Preferences**: Localized `Markdown Artifact Width`, `Configure the default width of markdown artifacts.`, and `Table Width`.
- **Layout Modes**: Localized `Fit to content` and `Fit to width`.

### 6. Windows Administrator Elevation (UAC) Flow Localization
- **Elevation Interaction**: Localized Windows one-time UAC elevation notices: `Administrator access (UAC)`, `Grant administrator access for`, `Grant one-time administrator access`, `Requesting a one-time administrator (UAC) elevation`, and `Yes, allow`.

### 7. Natural Language Plugin Builder & Customization View Categorization
- **Plugin Builder**: Localized `Create plugin`, `Describe a plugin and the agent builds it`.
- **Customization View Category Tags**: Localized `Installed by you`, `Bundled with the app`, `Listed in your config`, `Found in this workspace`, `Pre-installed`, `Builtin`.
- **Recommended Skills Switch**: Localized `Enable recommended skills` and `Disable recommended skills`.

### 8. Conversation Pinning, Scratch Files & Diff Inspector Enhancements
- **Pinning & Forking**: Localized `Pin this conversation`, `Unpin this conversation`, `Rename this conversation`, `Forked conversation`.
- **Scratch Files Panel**: Localized `Scratch Files` and `No scratch files`.
- **Diff Inspector Whitespace Toggle**: Localized `Show Whitespace Changes` and `Hide Whitespace Changes`.

### 9. Split, Fork & Conversation Group Menu In-Depth Localization & Hardening
- **Split Submenus Flow**: Localized left sidebar conversation `Split`, `Split Right`, `Split Down`, `Replace With New`, `Remove From Split`, `Split Terminal`, `Split Conversation Vertically`, `Split Conversation Horizontally`, `Equalize Split Panes`.
- **Fork & Group Management**: Localized `Fork`, `Create fork in current/shared/new workspace`, `Move to Group`, `New Group`, `Create Group`, `Group By Project/Workspace`.
- **Native Menu Parsing Hardening**: Fixed `menu.js` recursive traversal closure issue to eliminate startup AST syntax errors in Electron.

---

## v2.12.2 (2026-09-08)

### 1. Comprehensive Adaptation to Antigravity v2.12.2 Architecture
- **Updated Lexicon & Model Menus**: Adapted Gemini 3.8 Flash and enterprise release notes and model selection menus.
- **Pre-installed MCP Ecosystem Full Localization**: Localized 63 official and community MCP service cards, descriptions, and permission notices in Settings.

### 2. Slash Commands & Floating Cards Localization
- **Commands & Popup Cards**: Localized slash commands (`/boost`, `/goal`, `/schedule`, `/browser`, `/grill-me`, `/plan`, `/teamwork-preview`, `/learn`, etc.) and descriptions.
- **Trigger Identifiers Protection**: Strict shielding for native trigger characters (e.g. `boost`, `goal` remain in English).

### 3. Context Mention (@ Mention) Menu Localization & Parameter Protection
- **Context Categories Full Localization**: Localized `@` trigger categories (Rules, Conversation, PDF Document, Commit, Diff, Directory, etc.).
- **Tagging & File Name Shielding**: Category whitelist and file extension isolation protecting project file names and arguments.

### 4. General Settings In-depth Completion
- **Browser Subagent Localization**: Completed segmented sentences and lab features for Browser Subagent settings.

### 5. Native Application Menu & Sidebar Experience Refinements
- **Native Top Menus**: Localized `Create Project`, `New Project`, `Open Project`, `Copy`, etc.
- **Conversation Details & Copy Submenus**: Localized `Copy trajectory ID`, `Trajectory Metadata`, etc.
- **Hover Card Timestamps & Multi-state Indicators**: Localized hover cards with dynamic update times (`Updated <time>` -> `更新于 <time>`) and status badges (`Idle`, `Active`, `Action Required`, `Unread`).

---

## v2.12.0.1 (2026-09-04)

### 1. Thinking Process Physical Containment
- Completely eliminated token-level mistranslation inside AI streaming thoughts.
- Double-layer filtering: safely bypassed `.cursor-edit` and thinking content blocks.
- Preserved action pills: `Thought for 4s` -> `思考了 4s`, `Thinking...` -> `正在思考...`.

### 2. Dynamic Regex Escaping Corrections
- Fixed template string double-escaping restoring numeric and file diff patterns.
- Restored escaped quota matching expressions.

### 3. Dashboard Enhancements
- Added persistent light/dark theme toggle.
- Added online GitHub Release check button and update indicator badge.
- Improved light mode modal contrast.
- Added one-click frontend cache cleaner.
