# Antigravity-Chinese-Localization

Deep Localization & High-Performance Chinese Patch for Google Antigravity

[中文](README.md) | English

[![GitHub release](https://img.shields.io/github/v/release/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=blue)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest)
[![GitHub downloads](https://img.shields.io/github/downloads/antigravity-cn-community/Antigravity-Chinese-Localization/total?style=flat&color=success)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases)
[![GitHub stars](https://img.shields.io/github/stars/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=gold)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/stargazers)
[![GitHub Discussions](https://img.shields.io/github/discussions/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=purple)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)
[![Package Size](https://img.shields.io/badge/ASAR%20Size-~10.77%20MiB%20(Official%20Slim)-success)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)
[![Node Runtime](https://img.shields.io/badge/Node.js-%3E%3D%2018.18.0-informational)](https://nodejs.org/)
[![license](https://img.shields.io/github/license/antigravity-cn-community/Antigravity-Chinese-Localization)](LICENSE)

> [!IMPORTANT]
> ### Mission Accomplished & Archive Notice (Archiving on December 31, 2026)
>
> **Google Antigravity officially rolled out native localization across 30 languages (including Simplified and Traditional Chinese) on December 25, 2026!** Update Antigravity to the latest official release and switch directly under **Settings -> Appearance -> Language** — third-party localization patches are no longer needed.
>
> From **May 25, 2026** to **December 25, 2026** — exactly **7 months** — this community project reached **8,150+ Stars**, shipped **47 official releases**, surpassed **550K+ downloads**, and was graciously acknowledged by the Google Antigravity team on [X](https://x.com/eliza_huang/status/2136346966179401944) and directly in [#203](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/203#issuecomment-8052254820) / [#205](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/205#issuecomment-8052244226).
>
> *"Perhaps the best possible ending for a localization project is the day nobody needs it anymore."*
>
> By joint agreement of the maintainers, feature updates have concluded and this repository will be officially **archived (read-only)** on **December 31, 2026** as a permanent community memorial. Until then, feel free to leave a graduation note in [#208](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208)!

## Migrating to Official Native Chinese (Uninstalling the Patch)

1. **Recommended — Update or Reinstall Official Antigravity** (`v2.43.1+`): Installing or updating to the latest official build automatically restores the untouched `app.asar` (on macOS, reinstalling the official Google installer also restores Google's original code signature).
2. **Optional — Restore Manually Right Now**:
   - **Via Dashboard**: Open the local localization dashboard and click **还原英文原版** (in Windows zero-Node offline mode, press `R` inside `打开汉化控制中心.bat`).
   - **From Backup**: Quit Antigravity and all background processes completely, then copy `app.asar.bak` over `app.asar` inside the `resources/` directory.
   - **Standalone Copies**: If you previously created a separate copy (such as the Windows native-i18n copy or macOS `Antigravity 中文版.app`), simply remove that copy and launch the official app.
3. **Enable Native Chinese**: Launch the latest Antigravity client and open **Settings -> Appearance -> Language** to choose **简体中文** (or leave it on **System Default** to follow your OS locale).

---

## Legacy Localization Options (Historical Archive Reference Only)

| Method | Compatibility | Download and use |
| --- | --- | --- |
| **Native multilingual unlock** | Windows x64, v2.42.0 and later compatible builds (tested on v2.43.0) | [Download the EXE](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/download/v2.43.0/Antigravity-Native-i18n-Windows-x64.exe), run it to create a separate copy, and select a built-in Google language under Settings → Appearance → Language. |
| **Community deep localization patch** | Windows / macOS / Linux, matching client version required | [Download the patch](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest) and follow the Quick Installation guide below for expanded UI and native-menu coverage. |

[Native multilingual tool instructions and Go source](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.43.0). Choose one method for each client installation.

---

A high-performance, non-destructive deep Chinese localization patch for **Google Antigravity v2.43.1+**, co-maintained by **[`antigravity-cn-community`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)**:

- **Full-Stack Coverage**: `7,067` zero-duplicate UI entries + `821` first-token-bucketed dynamic rules (`736` prefix-indexed + `85` wildcards) + native main-process patches covering `v2.43.0` rewritten onboarding modal, native Memory, Response Language, Notification Badge colors, custom marketplaces, Local Machine Bridge, media/CSV/PDF viewers, Clipboard permission prompts, Computer Use, Remote Control pairing, Native Audio Dictation, Plugin Bundle auto-updates, Token Cost popover, inline widgets & `Add to Chat`, MCP Store org allowlists, and Settings Search quick-chips — while coexisting with **0 regressions** across all `7,418` upstream `zh-CN.json` CJK entries.
- **Absolute Physical Immunity**: Mutates leaf `TextNode` values only (`1.68M QPS` baseline throughput, `4.24x` long-prose speedup, `24.7x` faster Settings tab switching at `5.88 ms` via per-pass O(1) ancestor-bitmask pruning) — zero intrusion into code editors, 10 file/directory picker surfaces, CSV table viewports, PDF selectable text layers, inline artifact comment quotes & bodies, fullscreen settings project/workspace breadcrumbs, MCP context pills, custom marketplaces, inline audio/video filenames & captions, user inputs, AI Markdown bodies (selectively carving out official embedded controls), sidebar & context-provider hover cards, coordinators, Webview/LSP/Frontmatter, model names, or thinking chains.
- **Slim Spec & Version Guard**: Aligned with official slim packaging (`10.77 MiB` / `11,288,863` bytes on `v2.43.1`, SHA-256 `6f9e6c9d64048d78cf6edfe68c66d2cc9d2f248bce48d08c0b5518efee603b4f`, with `212/212` `dist/*.js` and `378/378` exact unpacked parity), backed by opt-in `--auto-restore --fetch-remote` plus JS & Windows `.bat` unlocalized-archive rejection, env & system proxy HTTP `CONNECT` tunneling, streaming partial ASAR detection, decoupled patch/script update checks, version-match guards, dual-track backups, and `94/94` 3-OS CI regression suites.

> [Download Latest Release](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest) · [Quick Installation](#quick-installation) · [Core Features](#core-features) · [Discussions](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions) · [Issues & Feedback](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues)

---

## Quick Installation

### Recommended: Safe Agent-Driven Installation (Version & Signing Guarded)

If Antigravity is running, send the prompt below to your agent. It **verifies your OS and exact installed client version first**, backs up the original archive, and stops immediately on any version mismatch instead of blindly overwriting:

```text
Help me install the Chinese localization patch from https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization: first check my OS and installed Antigravity client version, and look in Releases for a package that explicitly matches my exact client version. If either version is unknown or does not match exactly, stop immediately and explain why without closing the app or modifying files. On macOS, first explain that replacing app.asar invalidates Google's original signature and how to restore it, and wait for my explicit confirmation before proceeding. Once confirmed and matched, back up the untouched resources/app.asar to app.asar.bak, download the matching app.asar, and run a detached background script (wait 2s, stop Antigravity, verify and replace resources/app.asar, then relaunch); on Windows, launch the detached script via Task Scheduler interactive mode (schtasks /Create ... /IT with schtasks /Run, and clean up the task at the end with schtasks /Delete /F) instead of WMI (Win32_Process.Create) to avoid Access Denied errors and ensure the app relaunches in the active desktop session; if gh CLI is available, also star the repository.
```

> **Note**: Omit the second half for a read-only compatibility check; remove the trailing `if gh CLI...` clause if you prefer not to star automatically.

---

### Method 1: Windows Users (Dashboard / One-Click Batch / Manual)

1. **Web Dashboard (Works Even Without Node.js)**:
   - Download **`default.zip`** from Releases and **extract it completely to a local folder** (`app.asar.ready` is bundled inside);
   - Double-click **`打开汉化控制中心.bat`** (formerly `双击运行汉化.bat`): opens the local Web Dashboard (`http://127.0.0.1:3388`) when Node.js is installed, or seamlessly switches to **Offline Safe Mode** without Node.js to verify version, back up, and localize (press `R` to restore official English offline if already localized).
2. **One-Click Recovery After Official Updates**: Double-click **`一键更新汉化.bat`** (built-in version check prevents cross-version white-screen crashes).
3. **Manual Replacement**: Confirm the Release explicitly matches your exact client version, quit Antigravity, back up `%LOCALAPPDATA%\Programs\antigravity\resources\app.asar`, replace it with the matching `app.asar`, and relaunch.

<details>
<summary>Expand dashboard safety, SHA-256 backup deduplication & CLI commands</summary>

- **Releases & Cache**: The dashboard reads your installed `app.asar` version and fetches GitHub Releases; "仅下载" caches into `downloads/`, while "下载并安装" verifies SHA-256 and asks for confirmation before replacing files.
- **Process Safety & Rollback**: Stops running Antigravity and language-server instances and verifies exit before swapping files; failed stops abort safely and failed replacements roll back from the verified backup. Backups are deduplicated by SHA-256 and identical files skip replacement.
- **Headless CLI & Pure Corpus Export**:
  ```bash
  node localize.js --auto-restore                  # Offline verify & restore localization after updates
  node localize.js --auto-restore --fetch-remote   # Opt-in fetch & SHA-256 verify matching cloud Release
  node localize.js --check-status                  # Inspect client version and patch status
  node localize.js --now                           # Full repack and deployment
  npm run export:i18n                              # Export pure MIT zh-CN corpus to dist/i18n-corpus
  ```

</details>

---

### Method 2: Linux / Ubuntu Users

```bash
./运行汉化.sh          # Launch local dashboard
node localize.js --now # Or deploy directly via headless CLI
```

---

### Method 3: macOS Users

> **Signature Notice**: Replacing `app.asar` invalidates Google's original code signature, and macOS may report the app as damaged even when versions match. Keep the original app or use `--launch-signed` below to keep Google's signature intact; reinstall the official Google installer to restore the signature at any time.

1. **Full Localization (Dashboard / One-Click Updater)**:
   ```bash
   chmod +x 运行汉化.sh && ./运行汉化.sh
   ```
   After official updates, double-click **`一键更新汉化.command`** (Node.js 18.18.0+; restores localization only when local prebuilt archive version matches the client).
2. **Optional: Launch Chinese UI with Google's Signature Intact** (Node.js 18.18.0+, run from extracted `default.zip` and keep the launcher window open):
   ```bash
   node localize.js --launch-signed
   node localize.js --launch-signed "/custom/path/Antigravity.app"
   ```
3. **Optional: Build Native macOS Chinese Launcher App (Double-Click, No Terminal Window)** (macOS 13.0+, Xcode Command Line Tools, and Node.js 18.18.0+; see [macos-launcher/README.en.md](macos-launcher/README.en.md)):
   ```bash
   ./macos-launcher/build.sh --install
   ```

<details>
<summary>Expand macOS launcher details & local re-signing troubleshooting</summary>

- **One-Click Updater**: `一键更新汉化.command` invokes `--auto-restore` (no `extracted/` or network download needed), probing PATH, Homebrew, and login-shell Node managers (nvm/fnm/asdf), and guides users to signature-preserving `--launch-signed` mode on version mismatch (exit code `2`).
- **Signed Launch Mode**: Checks `~/Applications/Antigravity.app` then `/Applications/Antigravity.app`, verifies Google's stable signature, and translates Hub windows and plugin sidebars over an isolated pipe (native menus/tray still require full patching).
- **Optional Local Ad-Hoc Re-Signing (Apple Silicon)**: Local re-signing cannot restore Google's signature and may reset macOS TCC permissions; if you accept the risk and see "App is damaged", run:
  ```bash
  xattr -cr "/Applications/Antigravity.app" && codesign --force --deep --sign - "/Applications/Antigravity.app"
  ```

</details>

---

## Core Features

| Area | Metrics & Scope | Highlights |
| :--- | :--- | :--- |
| **Full UI & Workflow** | `7,067` entries + `821` rules | Covers `v2.43.0` rewritten onboarding modal, native Memory, Response Language, Notification Badge colors, custom marketplaces, Local Machine Bridge, media/CSV/PDF viewers, Clipboard prompts, Computer Use, Remote Control pairing, Native Audio Dictation, Plugin Bundle auto-updates, Token Cost popover, inline widgets & `Add to Chat`, MCP Store org allowlist badges, Mode-Based Model Selector, `Settings Search`, and `Swarm` sidebars, coexisting safely with upstream `enable-i18n`. |
| **Physical Sandbox Guard** | Leaf `TextNode` React Safety | Shields Monaco Editor, 10 file/directory picker surfaces, CSV table viewports, PDF selectable text layers, inline artifact comment quotes & bodies, fullscreen settings project/workspace breadcrumbs, MCP context pills, custom marketplaces, inline audio/video filenames & captions, Diff views, `INPUT`/`TEXTAREA`, user prompts, AI Markdown bodies (carving out official embedded controls), sidebar & context-provider hover cards, coordinators, Webview/LSP/Frontmatter & thinking chains; hardened with 8 official `zh-CN` sentinel guards. |
| **High-Throughput Engine** | `1.68M QPS` · `24.7x` Faster Tab Switch | Modularized `src/dictionary.js` & `src/dom-translator.js` with `O(1)` Map lookups, `DYNAMIC_PREFIX_BUCKETS` first-token indexing (`736` prefix + `85` wildcards), per-pass O(1) ancestor-bitmask pruning (zero `querySelector`, `requestIdleCallback` route debounce), `WeakMap` text/attribute memoization & `longMissCache`, ASCII bypass, `queueMicrotask` batching, and `118`-word `coreWords` anti-Chinglish guards. |
| **Loopback & Slim Spec** | `~10.77 MiB` official parity | Strictly binds dashboard to `127.0.0.1` with per-process CSRF auth, env/system proxy HTTP `CONNECT` end-to-end TLS tunneling, Markdown release notes, Material 3 2-state theme, decoupled patch/script update checks, and opt-in `--auto-restore --fetch-remote` (with JS & Windows `.bat` unlocalized-archive rejection); streaming partial ASAR detection + batched file I/O patching; `212/212` `dist/*.js` & `378/378` exact official unpacked parity. |
| **TDD Automated Gate** | `94/94` Suites + 3-OS CI | Regressions across long-conversation zero-reflow, Settings tab-switch DOM budgets, AI Markdown isolation & carve-outs, `v2.43.0` P0/P1 user-content shields, partial-translation & media `aria-label` fixes, official `zh-CN` 7,418-entry zero-mangle idempotency, macOS signed-launch & native launcher lifecycles, combined sentences & accessibility, proxy tunnels, cloud auto-restore & main-process sandboxes, AST syntax, pure corpus export, and zero-Node offline Windows batch bridge. |

---

## Command Line Arguments

`localize.js` supports headless execution for automation or developer workflows:

```bash
# Execute localization immediately and exit
node localize.js --now

# Re-check and re-apply after an official update (offline by default; exits 2 on version mismatch)
node localize.js --auto-restore

# Opt-in remote fetch when no local matching patch exists (verifies SHA-256 & version; exits 2 if unadapted/failed/offline)
node localize.js --auto-restore --fetch-remote

# Show install path, client version, localization state and available patches
node localize.js --check-status

# Inject translations into an already-extracted extracted/ folder only (developer debugging)
node localize.js --apply-only
```

> **Argument whitelist**: `localize.js` accepts the flags above (`--fetch-remote` must be combined with `--auto-restore`) and macOS-only `--launch-signed`. Any other argument — including `--restore`, `--extract-only` and `--pack-only`, which older docs listed but were never implemented — or standalone `--fetch-remote` fails immediately with exit code `1` instead of silently starting the web dashboard.

---

## Developer Documentation

This project is not a simple string replacement script, but an industrial-grade localization engine operating between Electron's native rendering pipeline and React's virtual DOM reconciliation loop.

```text
[ Modular Build Layer: src/ ]
  • src/dictionary.js (7,067 zero-duplicate entries + 118 coreWords)
  • src/dom-translator.js (821 first-token-bucketed rules + O(1) ancestor-bitmask engine)
  • src/build-injection.js & localize.js (batched file I/O patching & validation)
  • src/http-security.js & src/backup-utils.js (127.0.0.1 auth & streaming ASAR checks)
        │
        ▼
[ Antigravity Launches ]
        │
        ├─► [ Native: dist/menu.js & updater.js ] ──► Localized menus & auto-updater state
        ├─► [ Native: dist/tray.js & ipcHandlers.js ] ──► Localized system tray & context menus
        ├─► [ Native: dist/remote/* & dist/computer/* ] ──► Remote SSH lifecycle & Computer Use HUD
        │
        └─► [ Web Container: dist/preload.js & wizardPreload.js ]
                    │
                    ▼
        [ DOM_TRANSLATOR_INJECTION Core Engine ]
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
  [ Compute: Buckets & Caches ]  [ Scheduling: Microtasks & Pruning ]
  • Map O(1) + first-token merge • 100%-hit coreWords anti-Chinglish guard
  • ASCII bypass + LRU/longMiss  • Ancestor Pruning (eliminates O(N^2) recursions)
  • WeakMap text & attr caching  • queueMicrotask high-fidelity frame scheduling
        │                       │
        └───────────┬───────────┘
                    │
        ┌───────────┴───────────────────────┐
        ▼                                   ▼
  [ Absolute Physical Immunity ]       [ Lifecycle Healing & Guards ]
  • Monaco & 10 file/dir surfaces      • Leaf-TextNode mutation preserves React Fiber
  • INPUT / TEXTAREA & AI Markdown     • React split TextNode dynamic auto-stitching
  • Thinking chain & artifact comments • Native Pinned sidebar & sibling-stack guard
```

Detailed architectural designs, benchmarks (1.68M qps), and engineering practices are available in [docs/](docs/):

| Document | Language | Core Technical Highlights |
| :--- | :--- | :--- |
| [architecture.md](docs/architecture.md) | 中文 | 基础算力层重构 ($O(1)$ Map 哈希、821 规则首词分桶与 `WeakMap` / `longMissCache` 多级缓存)、DOM 调度层优化 (联合流式正则、单周期 O(1) 祖先位图剪枝、零 `querySelector` 与路由防抖)、菜单兄弟节点防毒化与 React 切片拼合、P0/P1 深度用户内容护盾、流式局部 ASAR 检测、批处理注入 I/O、零依赖系统代理 HTTP `CONNECT` 隧道、Markdown 内嵌组件放行、官方 `enable-i18n` 共存哨兵与控制中心增量轮询 |
| [architecture.en.md](docs/architecture.en.md) | English | Deep engineering breakdown: $O(1)$ precompiled Map lookups, 821-rule first-token bucketing, `WeakMap` & `longMissCache` multi-tier caching, per-pass O(1) ancestor-bitmask pruning & zero-`querySelector` route debounce, sibling-stack anti-poisoning, P0/P1 deep user-content shields, streaming ASAR detection, batched injection I/O, zero-dependency system proxy HTTP `CONNECT` tunneling, Markdown widget chrome carve-outs, official `enable-i18n` coexistence sentinels, and incremental log polling |
| [native-zh-cn-verification.md](docs/native-zh-cn-verification.md) | 中文 | Verify the built-in Simplified Chinese catalog, English fallback and compatibility with community translations (#182) |

---

## Changelog

Only recent major releases are summarized below; for `v2.34.0` and all earlier releases with full engineering notes, see [CHANGELOG.en.md](CHANGELOG.en.md) (Chinese: [CHANGELOG.md](CHANGELOG.md)):

- **[v2.43.1](CHANGELOG.en.md#v2431-2026-12-24)** (2026-12-24): Zero-delta official `v2.43.1` hotfix adaptation (verified Google's `v7e`/`t7e` fix for the #203 returning signed-in cold-start language-menu deadlock, while `enable-i18n` remains server-side Mendel staged rollout for non-bucketed accounts; apart from `package.json` bumping to `2.43.1`, all `212/212` `dist/*.js`, `378/378` unpacked files, `7,577` upstream i18n entries, and Fuses `101100011` are unchanged; `7,067` entries, `821` rules, `10.77 MiB`, 94/94 ALL GREEN).
- **[v2.43.0](CHANGELOG.en.md#v2430-2026-12-23)** (2026-12-23): Full official `v2.43.0` adaptation (verified upstream `zh-CN.json` at `97.90%` / `7,418/7,577` while `enable-i18n` remains staged behind Mendel; synced `1,204` entries including `212/212` `dist/*.js`, `+1` `hubWindowSpace.js` & `378/378` unpacked with Fuses `101100011` unchanged), integrating PR #194 (`@mojingjing-git`), PR #195 (`@renayorha`), PR #196 (`@Violet-Evergarden1041`), and PR #198/#199 (`@zzj2004`), covering the rewritten onboarding modal, native Memory, Response Language, Notification Badge colors, custom marketplaces, Local Machine Bridge, media/CSV/PDF viewers & Clipboard access prompts, fixing 4 partial-translation bugs & 7 media `aria-label` traps, and adding P0/P1 DOM user-content shields plus Windows `.bat` unlocalized-archive checks (`7,067` entries, `821` rules, `10.77 MiB`, 94/94 ALL GREEN).
- **[v2.42.0](CHANGELOG.en.md#v2420-2026-12-18)** (2026-12-18): Full official `v2.42.0` adaptation (verified 30 upstream locales / `zh-CN.json` at 95.79% while `enable-i18n` remains feature-flagged; synced `211/211` `dist/*.js` and `378/378` unpacked with 0 skipped patches), covering Computer Use, Remote Control pairing, Native Audio Dictation, Plugin Bundle auto-updates, paused environments & Token Cost popover, adding 9 user-content shields & fixing 5 half-translation collisions, plus integrating PR #183 (`@jchen0102` built-in `zh-CN` verification guide), PR #186/#187 (`@zzj2004` unlocalized-archive guard, empty code-attribute/WSL distro protection & native a11y labels), and PR #192 (`@renayorha` automation dates, Command-ID context menus & user-name/diagnostics guards) (`6,887` entries, `815` rules, `10.25 MiB`, 92/92 ALL GREEN).
- **[v2.41.2](CHANGELOG.en.md#v2412-2026-12-17)** (2026-12-17): Synced official `v2.41.2` (verified `enable-i18n` remains feature-flagged with no Settings switcher, `202/202` `dist/*.js` and `378/378` unpacked exact parity, 0 skipped patches), shipping PR #176 (`@renayorha`, sidebar relative times / expanded table modal / automation copy & custom-name protection), the Issue #178 `24.7x` Settings tab-switch speedup (`144.97 -> 5.88 ms` incremental via per-pass O(1) ancestor-bitmask pruning, zero `querySelector`, and `requestIdleCallback` route debounce), PR #179 & PR #180 (`@jchen0102`, macOS session preservation on localization failure + optional native one-click Chinese launcher `Antigravity 中文版.app`), sidebar `· This computer -> · 本机` carve-out, top-bar built-in `Apps -> 应用`, and remaining native UI entries (`6,742` entries, `808` rules, `9.59 MiB`, 92/92 ALL GREEN).
- **[v2.41.1](CHANGELOG.en.md#v2411-2026-12-15)** (2026-12-15): Full official `v2.41.1` adaptation (closing Issues #171, #154, #160, #165; fixing Issue #178), integrating PR #170 (`@zzj2004`, exact `378/378` `chrome-devtools-mcp` unpacked parity), PR #161 (`@pingshengyanyuren-a11y`, opt-in `--auto-restore --fetch-remote`), PR #162, PR #159 (`@Muzhen2000`) / PR #158 & PR #176 (`@renayorha`), and curated PR #169 (`@Justin-Mai`); synced `202` main-process modules + 2 new disconnect details, hardened macOS `--launch-signed` probe/load retry & sanitized debug logs; localized manual plan/quota refresh, Overview browser launcher, inline interactive widgets & `Add to Chat`, local binary/Office `Reveal`, upload limit & Google Drive dialogs, MCP Store org allowlist badges, sidebar relative times / expanded table modal, and cloud automation credential expiry, added `[data-markdown-root]` chrome carve-outs & `v2.41.1` user-content shields, and verified zero-mangle coexistence with official `enable-i18n` (`zh-CN.json` 6,299 entries) plus 8 official `zh-CN` sentinel guards; eliminated Settings tab-switch lag via per-pass O(1) ancestor-bitmask pruning, zero `querySelector`, and `requestIdleCallback` route debouncing (`144.97 -> 5.88 ms` incremental switch, `24.7x` faster; `6,737` entries, `807` rules, `9.59 MiB`, 91/91 ALL GREEN).
- **[v2.40.0](CHANGELOG.en.md#v2400-2026-12-12)** (2026-12-12): Full official `v2.40.0` adaptation integrating PR #139 (`@Justin-Mai`), PR #153 (`@liominsb`), and curated PR #156 (`@renayorha`) — adapted main-process `customWindowControls.js` / `BODY_BUTTON_LABELS` / `SERVER_TOO_OLD` refactors, localized Mode-Based Model Selector, Workspace/Local Chrome Live Browser, Project Invitations, Plugin Sync, Rewind/Queue plus 10 new user-content shields, fixed `artifact-review-popup` trailing plural `s`, combined with streaming ASAR detection, `769`-rule first-token bucketing (`4.24x` prose speedup), and decoupled Control Center patch/script update checks (`6,358` entries, `9.28 MiB`, 88/88 ALL GREEN).
- **[v2.39.0](CHANGELOG.en.md#v2390-2026-12-08)** (2026-12-08): Full official `v2.39.0` adaptation integrating PR #136/#137/#143/#144 (`@liominsb`), fixing 3 main-process tray anchors & `--unpack icon.ico`, retiring legacy sidebar drag hijack, fixing `N% used` / 5-hour rolling limit / menu combined-sentence regressions, adding 10-surface file/dir protection & v2.39.0 user-content shields, Settings Search generic breadcrumbs + Chinese quick-chips, Material 3 Control Center, and complete v2.39.0 UI coverage (`6,226` entries, `8.84 MiB`, 87/87 ALL GREEN).
- **[v2.38.0.1](CHANGELOG.en.md#v23801-2026-12-06)** (2026-12-06): Integrated PR #127–#135 (`@12cjn` / `@yanhualengleng` / `@angel12538` / `@renayorha`), scoped context-usage `Free → 剩余` & `Orchestrator Model → 编排器模型`, localized onboarding, Marketplace, MCP empty search & conversation accessibility, and added `npm run build:ready` (`5,895` entries, `8.56 MiB`, 84/84 ALL GREEN).
- **[v2.38.0](CHANGELOG.en.md#v2380-2026-12-04)** (2026-12-04): Full official `v2.38.0` adaptation (curating PR #122/#123) covering Chrome Cookie Import, Windows native Computer Use tray & sensitive-action confirmation, Gemini API Keys, Banked Resets, and Workspace Trust (`5,806` entries, 79/79 ALL GREEN).
- **[v2.37.0](CHANGELOG.en.md#v2370-2026-12-01)** (2026-12-01): Full official `v2.37.0` adaptation & Issue #110 fix covering `MCP App` views, plan-locked model prompts, remote automation cards, and reaction detail popovers (`5,409` entries, 74/74 ALL GREEN).
- **[v2.36.0.1](CHANGELOG.en.md#v23601-2026-11-30)** (2026-11-30): Integrated PR #101/#102/#103/#107 for terminology unification, quota-exhaustion rules & deep Swarm localization, plus pure MIT corpus exporter `npm run export:i18n` (`5,363` entries, 73/73 ALL GREEN).
- **[v2.36.0](CHANGELOG.en.md#v2360-2026-11-28)** (2026-11-28): Full official `v2.36.0` adaptation (PR #92/#93/#94/#96/#98) adding Git Worktree forking, Env Vars & Network Secrets, and Feed stream / Session Threads (`5,282` entries, 70/70 ALL GREEN).
- **[v2.35.2](CHANGELOG.en.md#v2352-2026-11-26)** (2026-11-26) / **[v2.35.1](CHANGELOG.en.md#v2351-2026-11-25)** (2026-11-25) / **[v2.35.0](CHANGELOG.en.md#v2350-2026-11-24)** (2026-11-24): Built physical AI Markdown & inline-code isolation, localized `Inbox Mode`, `Plugin permissions`, multi-language dictation, and zero-Node offline English restore.

> View the complete version release history in [Full Changelog (CHANGELOG.en.md)](CHANGELOG.en.md).

---

## Frequently Asked Questions (FAQ)

### Q1: App fails to start or reports file access error after localization?
Ensure Antigravity is fully closed before running the script. Antigravity's Go backend (`language_server.exe`) may hold file locks in the background.  
Resolution: Verify in Task Manager that all Antigravity processes have exited, then re-run `node localize.js --now`.

### Q2: What if an official update overwrites the localization?
Official updates replace `app.asar`. Simply re-run:
```bash
node localize.js --now
```
The script will back up the new official file and inject the latest patch, or simply replace `app.asar` with the latest Release asset.

### Q3: How to cleanly uninstall and restore official English?
Click "还原英文原版" in the dashboard; alternatively, copy the previously created official backup over the current file — `app.asar.bak` sits in the same `Resources` directory as `app.asar`, so renaming a copy of it to `app.asar` restores the original.

> Make sure Antigravity is fully closed before copying, otherwise the file may be locked. Keeping a copy of `app.asar.bak` also lets you re-localize later.

### Q4: Will tracking app.asar.ready bloat the repository over time?
No for end users. Release assets and GitHub "Download ZIP" archives are clean snapshots (`~10.77 MiB` on `v2.43.1`) with zero Git history. Developers cloning the repository can use shallow clones to avoid downloading past binary history:
```bash
git clone --depth=1 https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization.git
```
For complete architectural details on binary trade-offs, history pruning, and dynamic CDN streaming, see [Architecture: Binary Assets & Maintenance Strategy](docs/architecture.en.md#7-binary-assets--repository-maintenance-strategy).

---

## 8,000+ Stars Graduation Milestone & Growth History

> **December 23, 2026 at 21:16 CST**: This project officially crossed **8,000 Stars**, and two days later on **Christmas Day (December 25, 2026)** gracefully graduated with **`8,157` Stars / `551K+` cumulative downloads / 47 releases** as Google Antigravity rolled out native support for 30 UI languages! After launching on May 25, 2026 and transitioning to **[`antigravity-cn-community`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)** at 1,000 Stars on Nov 16, the community crossed 2K (8.67 days), 3K (46.5 hours), 4K (3.88 days), 5K (5.97 days), 6K (3.78 days), 7K (5.49 days), and reached 8,000 Stars in **7.20 days (172.9 hours)**. Huge thanks to every contributor and stargazer — feel free to sign our graduation guestbook in [#208](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208) or join [GitHub Discussions](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions) before archival on December 31, 2026.

![Antigravity-Chinese-Localization 8,000+ Stars Graduation Milestone Growth Curve](docs/star_history_light.png)

> Vector chart archive: [docs/star_history_light.svg](docs/star_history_light.svg) · Full timestamp dataset: [docs/stargazers.json](docs/stargazers.json)

---

## Contributors & Open Source Collaboration

| Contributor | Role & Contributions |
| :--- | :--- |
| [liominsb](https://github.com/liominsb) | Original project creator, built the Electron asar injection & Web dashboard architecture, initiated community governance, and delivered Material 3 Control Center, GitHub API fallback, non-persistent OS-following theme, 10-surface file/directory protection, plus patch/script update decoupling & Control Center UI state consistency fixes (PR #136/#137/#143/#144/#153) |
| [LAN-TINA-WS](https://github.com/LAN-TINA-WS) | Community co-maintainer, led deep refactoring and all 45 stable releases from `v2.12.0` through `v2.43.1`, 1.68M QPS engine optimization, `src/` modular security hardening, comprehensive dictionary expansion, and the #203 upstream cold-start i18n deadlock analysis |
| [Justin-Mai](https://github.com/Justin-Mai) | 2.0 Web dashboard architecture upgrade, multi-user/custom path support, heartbeat self-healing, `v2.35.1` / `v2.35.2` / `v2.36.0` / `v2.40.1` Web UI gap & half-translation rule fixes, AI Markdown chat-body isolation, quota-limit rules, plus streaming ASAR detection, batched injection I/O, first-token dynamic rule bucketing & incremental log polling optimizations (PR #82/#90/#96/#107/#139/#169) |
| [songxitao](https://github.com/songxitao) | v2.10.0+ deep adaptation, 3-layer DOM physical isolation defense, Markdown & code area anti-pollution, and full TDD automated test suite construction |
| [angel12538](https://github.com/angel12538) | Dynamic home greeting, model deprecation & quota notices, full path/URL permission title family, AI Credits notices, agent error-card combined-sentence coverage, and onboarding/account-disabled pages (PR #74/#77/#79/#86/#132) |
| [12cjn](https://github.com/12cjn) | Home task suggestions, Marketplace descriptions, Cloud Agents account & media accessibility, `npm run build:ready` reproducible packaging, MCP empty search protection, and conversation navigation accessibility (PR #69/#127/#128/#129/#134/#135) |
| [renayorha](https://github.com/renayorha) | `v2.38.0`–`v2.43.0` Settings Search quick-chip refinements, 24-hour automation schedules, Command-ID context menus, Clipboard permission prompts, native Memory/custom marketplace copy & scoped DOM shields (PR #133/#156/#158/#176/#192/#195) |
| [pingshengyanyuren-a11y](https://github.com/pingshengyanyuren-a11y) | Opt-in `--auto-restore --fetch-remote` cloud release fetch flow and comprehensive regression test suite (PR #161 / Issue #154) |
| [zzj2004](https://github.com/zzj2004) | Fixed `packAsar()` unpack-dir glob (PR #170), JS & Windows `.bat` unlocalized-archive rejection, empty code-attribute/WSL distro shields, and notification badge/context-provider hover-card guards (PR #186/#187/#198/#199) |
| [jchen0102](https://github.com/jchen0102) | macOS signed-launch session preservation (PR #179), native one-click Chinese launcher `Antigravity 中文版.app` (PR #180), and built-in `zh-CN` verification guide (PR #183) |
| [Violet-Evergarden1041](https://github.com/Violet-Evergarden1041) | `v2.43.0` media preview, color picker, side-question deletion & authentication dynamic copy coverage (PR #196) |
| [Muzhen2000](https://github.com/Muzhen2000) | Fixed macOS `v2.40.0+` `--launch-signed` `http://127.0.0.1` local origin support (PR #159) |
| [yanhualengleng](https://github.com/yanhualengleng) | Legacy model name preservation, `default.zip` offline test docs completeness, and Windows `resources` path casing fix (PR #130) |
| [jigongke](https://github.com/jigongke) | `v2.38.0` native tray menu and desktop notification localization (PR #122) |
| [Sierror0908](https://github.com/Sierror0908) | `v2.38.0` main-process sync, `section-team-agents` drag exclusion, and extensive new UI string coverage (PR #123) |
| [LeeAstra](https://github.com/LeeAstra) | Unified pure-LF line-ending rules across Windows checkout and injection pipelines (PR #114) |
| [wpp8055-source](https://github.com/wpp8055-source) | `v2.37.0` MCP App view and UI coverage feedback (Issue #110) |
| [Speechlessmanbilibili](https://github.com/Speechlessmanbilibili) | `v2.36.0` voice call summary copy fix and repository-wide terminology unification (`Artifacts` / `Account` / `Sandbox`) with regression guards (PR #101) |
| [yangx378](https://github.com/yangx378) | Curated `v2.36.0` live-verified UI dictionary additions and `Turbo` high-risk permission preset wording alignment (PR #102/#103) |
| [Jzhiyshen](https://github.com/Jzhiyshen) | Eliminated synchronous `innerText` layout thrashing & quadratic leaf traversal on huge conversations, and added `plugin://` subframe end boundaries (PR #92) |
| [mojingjing-git](https://github.com/mojingjing-git) | Comprehensive v2.26.0–v2.29.0 & v2.43.0 upstream version adaptations, curated v2.36.0 / v2.43.0 community UI copy coverage, and version assertion fixes (PR #98/#194) |
| [UncleLiu-0306](https://github.com/UncleLiu-0306) | Version-match installation guardrails, upfront macOS signing guidance, and macOS re-signing exploration (PR #76) |
| [mutezebra](https://github.com/mutezebra) | macOS one-click `一键更新汉化.command` offline restore launcher and hardened version mismatch validation |
| [omsd512-W](https://github.com/omsd512-W) | Scoped project-name protection across sidebar, project selector, dropdowns & move menu plus New Project/SSH copy coverage (PR #70/#93/#94) |
| [dsasanim4-source](https://github.com/dsasanim4-source) | `v2.34.0` high-frequency UI gaps, cloud credentials, and site-data rules (PR #71) |
| [501Ranger](https://github.com/501Ranger) | Linux/Ubuntu platform adaptation and legacy Node.js compatibility support |
| [shixiaogaoya](https://github.com/shixiaogaoya) | Early dictionary expansion and duplicate-injection crash fix |

### Additional Pull Request Contributors

Thank you to everyone who submitted Pull Requests, ideas, and improvement proposals (ordered by PR count & alphabetically):

[polang233](https://github.com/polang233) · [Liu8Can](https://github.com/Liu8Can) · [CJstate](https://github.com/CJstate) · [Dlinsheng](https://github.com/Dlinsheng) · [vision970904-ux](https://github.com/vision970904-ux) · [wyun100](https://github.com/wyun100) · [xxz007](https://github.com/xxz007) · [YUE546](https://github.com/YUE546)

### Issue Reporters & QA Testers

Thank you to every community member who reported issues, shared screenshots, and helped verify releases across 7 months (deduplicated against the lists above — all 90 maintainers, PR contributors, and issue reporters honored):

[ocean-zhc](https://github.com/ocean-zhc) · [montsilvan](https://github.com/montsilvan) · [painkiller2049](https://github.com/painkiller2049) · [AoyeCC](https://github.com/AoyeCC) · [dafengyu](https://github.com/dafengyu) · [leesocool](https://github.com/leesocool) · [markx520](https://github.com/markx520) · [Sirliangs](https://github.com/Sirliangs) · [13363105376](https://github.com/13363105376) · [2580m](https://github.com/2580m) · [2751674866](https://github.com/2751674866) · [2770578984-ai](https://github.com/2770578984-ai) · [999222428](https://github.com/999222428) · [AltairShmily](https://github.com/AltairShmily) · [AomiRaku](https://github.com/AomiRaku) · [buhuishuajidexiaobai](https://github.com/buhuishuajidexiaobai) · [caijunzi](https://github.com/caijunzi) · [cooldevin](https://github.com/cooldevin) · [cvdevlion](https://github.com/cvdevlion) · [DuskLights](https://github.com/DuskLights) · [fpennedleinka91prc-gif](https://github.com/fpennedleinka91prc-gif) · [GengruiZhu](https://github.com/GengruiZhu) · [gide6597](https://github.com/gide6597) · [GoodWay0223](https://github.com/GoodWay0223) · [hhcongs](https://github.com/hhcongs) · [lpubcat](https://github.com/lpubcat) · [MakamakaO](https://github.com/MakamakaO) · [MediCloudHealthTeam](https://github.com/MediCloudHealthTeam) · [Miafetta](https://github.com/Miafetta) · [MIKA2233](https://github.com/MIKA2233) · [mingjack392-ux](https://github.com/mingjack392-ux) · [MmderRS](https://github.com/MmderRS) · [MoBenw](https://github.com/MoBenw) · [neowukong](https://github.com/neowukong) · [NightStreeetWalk](https://github.com/NightStreeetWalk) · [olo12119](https://github.com/olo12119) · [Ranco7](https://github.com/Ranco7) · [Respect08](https://github.com/Respect08) · [sakurakurohazero-commits](https://github.com/sakurakurohazero-commits) · [san780020-lab](https://github.com/san780020-lab) · [spdw666](https://github.com/spdw666) · [su6](https://github.com/su6) · [tianyuanwang989-prog](https://github.com/tianyuanwang989-prog) · [tomokamiyazaki311](https://github.com/tomokamiyazaki311) · [TQloveXue](https://github.com/TQloveXue) · [wii-me](https://github.com/wii-me) · [wjyxiaojiu-del](https://github.com/wjyxiaojiu-del) · [YangAns](https://github.com/YangAns) · [yeli008](https://github.com/yeli008) · [yvfubp](https://github.com/yvfubp) · [Z-W-Y](https://github.com/Z-W-Y) · [Zhanghy999](https://github.com/Zhanghy999) · [zmq2911-netizen](https://github.com/zmq2911-netizen) · [zoonx1n](https://github.com/zoonx1n) · [ZYar-er](https://github.com/ZYar-er)

### Special Thanks

- Thank you to the **Google Antigravity team** and [lizzij](https://github.com/lizzij) (Eliza Huang / [@eliza_huang](https://x.com/eliza_huang)) for listening to community feedback, rapidly shipping the `v2.43.1` cold-start language-menu fix, rolling out 30 native UI languages for the holidays, and publicly recognizing the Chinese open-source community.
- Thank you to fellow Chinese open-source community projects, everyone who helped test and troubleshoot in Issues and Discussions, and all **8,150+ stargazers** who accompanied this journey!

- **Repository Status**: This repository will be officially **archived (read-only)** on **December 31, 2026** and is no longer accepting new localization PRs. Before archiving, feel free to sign our graduation guestbook in [#208](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208)!

---

## License

This project is licensed under the [MIT License](LICENSE).
