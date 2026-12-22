# Antigravity Localization Engine: Architecture & Deep Engineering

This document is dedicated to developers and contributors interested in the inner workings of Antigravity-Chinese-Localization. It details the industrial-grade engineering practices implemented across Electron native layers, web containers, DOM mutation scheduling, and low-level computational optimizations.

---

## 1. System Architecture Topology

```text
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
  • Map O(1) + 815-rule buckets  • Unified word-boundary regex (CORE_WORDS_UNION_REGEX)
  • ASCII bypass + LRU/longMiss  • Per-pass O(1) ancestor-bitmask pruning & zero querySelector
  • WeakMap text & attr caching  • queueMicrotask batching + idle route debounce
        │                       │
        └───────────┬───────────┘
                    │
        ┌───────────┴───────────────────────┐
        ▼                                   ▼
  [ Absolute Physical Immunity ]       [ Lifecycle Healing & Guards ]
  • Monaco & 10 file/dir surfaces      • Ctrl + R reload lifecycle & placeholder protection
  • INPUT / TEXTAREA & AI Markdown     • React split TextNode dynamic auto-stitching
  • Incremental logs & streaming ASAR  • Sibling-stack anti-poisoning & native Pinned sidebar
```

---

## 2. Fundamental Computational Optimization

In dynamic AI workstation workflows, a single UI render may involve thousands of text nodes. Excessive overhead in the localization engine would block the browser main thread and cause visible frame drops.

### 1. Precompiled Map Hash Lookups
- **Legacy Issue**: Previous community versions iterated over the entire dictionary (originally 1,300+ keys, now `6,907` keys) via `for...in` loops on misses, degrading lookup complexity to $O(N)$.
- **Solution**: At startup, all zero-duplicate keys are compiled into `lowerDictionary = new Map()`. Lookups execute via `dictionary[core] || lowerDictionary.get(core.toLowerCase())`, reducing lookup time strictly to $O(1)$.

### 2. ASCII Short-Circuit (Fast Path)
- **Principle**: After initial rendering, over 90% of DOM text nodes are already localized Chinese, numbers, or symbols.
- **Optimization**: A microsecond short-circuit check runs at the entrance of `translateString`:
  ```javascript
  if (!/[a-zA-Z]/.test(trimmed)) {
    return text;
  }
  ```
  This immediately skips pure Chinese content with zero computational cost.

### 3. WeakMap Text & Attribute Memoization + Multi-Tier Caching
- **Value-Memoized Text Cache (`translatedNodes`)**: Upgraded from the legacy `WeakSet` to `translatedNodes = new WeakMap()`, storing `node -> last processed nodeValue`. Unchanged text nodes and English prose paragraphs short-circuit on window focus or parent re-renders, while any live React value mutation automatically invalidates the cached entry without prematurely locking skeleton placeholders.
- **Element Attribute Cache (`translatedAttrs`)**: Added in PR #139 as `translatedAttrs = new WeakMap()` to memoize `aria-label` / `title` / `placeholder` snapshots and eliminate redundant attribute translation work during high-frequency UI updates.
- **Bounded String & Long-Miss Caches (`stringCache` & `longMissCache`)**:
  - `stringCache`: retains up to `8,000` hot translations and short misses (up to `512` chars) with oldest-entry eviction;
  - `longMissCache`: hashes `513–4,096` char unmatched paragraphs with FNV-1a-32 into a bounded `256`-entry `Set`, keeping long conversation text from re-running the full dynamic rule pipeline.

### 4. First-Token Dynamic Rule Bucketing & Order-Preserving Merge (`DYNAMIC_PREFIX_BUCKETS`, PR #139)
- **Linear Scan Bottleneck**: As upstream coverage grew to **`815` dynamic rules**, testing every unmatched English sentence linearly caused hundreds of wasted regex evaluations and double `.test()` + `.replace()` overhead on hits.
- **First-Token Buckets + Two-Pointer Priority Merge**: At startup, `DYNAMIC_RULES` (`815` entries) are indexed into:
  - `DYNAMIC_PREFIX_BUCKETS`: **`730` rules** keyed by leading token / prefix feature;
  - `DYNAMIC_WILDCARD_RULES`: **`85` fallback rules** without a fixed prefix;
  - At runtime, a two-pointer merge walks the matched prefix bucket and wildcard list strictly by declaration `order` while computing replacements in a single match pass — preserving exact sequential semantics (`0` diffs across 12,102 verification samples) while sharply shrinking candidate rules.

### 5. Stress-Test Benchmarks
- **Core Engine 50,000-Query Mixed Text Stress Test**:
  - **Legacy Iterative Latency**: `1,982.59 ms`
  - **Refactored Engine Latency**: **`29.70 ms`** (**98.5%** latency drop)
  - **Average Single-Call Latency**: **0.59 microseconds**
  - **Throughput**: **1.68 million queries/second**
- **PR #139 First-Token Bucketing Benchmark (2,000 Unmatched English Prose Strings)**:
  - Measured **`4.24x` speedup** over full linear rule scanning, with byte-identical output across all 12,102 verification samples.
- **Issue #178 Settings Tab-Switch Benchmark (775-Node Settings + Sidebar, 20-Switch Average)**:
  - **Incremental Tab Mount**: dropped from `144.97 ms` to **`5.88 ms`** (**`24.7x` faster**, well under one 60Hz `16.6 ms` frame budget);
  - **Full Switch (panel + scan)**: dropped from `279.59 ms` to **`14.96 ms`** (**`18.7x` faster**);
  - **DOM Bridge Calls**: `getAttribute` `634,339 -> 18,243` (**-97.1%**), `closest` `17,224 -> 51` (**-99.7%**), `querySelector` `17,036 -> 0` (**-100%**), `matches` `236,907 -> 409` (**-99.8%**).

---

## 3. DOM Micro-Batching & High Frame Rate Scheduling

### 1. Unified Regex Stream Scanning (CORE_WORDS_UNION_REGEX)
- **Regex Loop Problem**: Iterating through 100+ individual regexes causes excessive string copies and regex executions on every sentence.
- **Unified Compilation & Zero-Redundancy Guard**: The `118` deduplicated `coreWords` entries (guarded by tests against identical key-value overlap with `dictionary`) are sorted by length and unified into a single boundary regex:
  ```javascript
  const escapedKeys = Object.keys(coreWords).sort((a, b) => b.length - a.length);
  const CORE_WORDS_UNION_REGEX = new RegExp('\\b(' + escapedKeys.join('|') + ')\\b', 'gi');
  ```
  Text undergoes a single-pass scan with $O(1)$ dictionary lookup callbacks, accelerating phrase tokenization by **3.1x** (100k queries down from 301 ms to 98 ms).

### 2. DOM Ancestor Pruning
- **Nested Traversal Bloat**: When React mounts nested cards, the outer container and all descendant elements are both pushed into `addedNodes`, triggering $O(N^2)$ recursive traversals.
- **Pruning Algorithm**: Descendant nodes whose parents are already present in the mutation queue are filtered out before traversal:
  ```javascript
  const rootNodes = [];
  for (const node of pendingAddedNodes) {
    let hasAncestor = false;
    let p = node.parentElement;
    while (p) {
      if (pendingAddedNodes.has(p)) { hasAncestor = true; break; }
      p = p.parentElement;
    }
    if (!hasAncestor) rootNodes.push(node);
  }
  ```
  This reduces the number of deep-walked nodes by over 80%.

### 3. queueMicrotask High-Fidelity Scheduling
- **rAF Throttling Trap**: Chromium heavily throttles `requestAnimationFrame` when windows lose focus or during page reloads.
- **Microtask Concurrency**: `queueMicrotask` flushes mutation queues at the end of the current microtask tick. This merges fragmented mutations while guaranteeing zero-delay response.

### 4. Per-Pass O(1) Ancestor-Bitmask Pruning, Zero `querySelector` & Idle Route Debounce (Issue #178)
- **Root Cause of Deep Settings Lag**: Across 20+ user-content protection shields and deeply nested Settings cards, repeatedly running `hasAncestorTestIdWithin`, `closest`, and `querySelector(':scope > button[data-testid="thinking-collapsible-trigger"]')` on every element, its child text nodes, and leaf collectors produced hundreds of thousands of DOM bridge crossings per tab switch, compounded by un-debounced `setTimeout(safeScan, 50)` full-`document.body` scans triggered on `history.pushState` route changes.
- **Four-Layer Elimination**:
  1. **Per-Sync-Pass O(1) Memoization & 21-Bit Ancestor Bitmask (`syncPassSkipCache` / `syncPassAncCache` / `syncPassNonComposerSelfCache`)**: Inherits a 21-bit `ancMask` and protection depths top-down inside `beginSyncPass` / `endSyncPass`, pruning `hasAncestorTestIdWithin` / `closest` walks and tearing down immediately at pass exit so cross-tick React DOM reuse can never poison cached states;
  2. **Zero-CSS-Engine Thinking Trigger Lookup (`findDirectThinkingTriggerChild`)**: Caches direct trigger child lookup per parent element, reducing `querySelector` calls to `0`;
  3. **Leading Class/Attribute Guards & `hasAttr` Fix**: Prevents unguarded `<span>` ancestor walks and eliminates redundant `getAttribute` fallthrough when `hasAttribute` returns `false`;
  4. **Idle Route/Focus Backstop Debounce (`scheduleDeferredSafeScan`)**: Coalesces rapid route changes and defers full-body backstop scans to `requestIdleCallback(..., { timeout: 250 })` so Settings tab animations stay silky smooth.

---

## 4. Lifecycle Healing & React Slicing

### 1. `Ctrl + R` Reload Lifecycle Healing
Pressing `Ctrl + R` destroys and recreates the rendering pipeline. The engine handles this cleanly through three safeguards:
1. **Value-Based Auto-Invalidation**: `translatedNodes` (`WeakMap`) tracks exact `nodeValue`, so skeleton placeholders re-translate immediately once async text arrives;
2. **Mutation Invalidation**: `characterData` mutations trigger `translatedNodes.delete(mutation.target)` to allow React re-renders to be translated;
3. **Progressive Backstop**: Incremental safe scans trigger at `[50, 150, 400, 1000, 2500]` ms intervals to capture late-arriving async data.

### 2. React Split-Node Auto-Stitching
React JSX splits phrases into separate sibling TextNodes (e.g. `% of customization budget`, or sentences wrapped around stylized spans).  
The engine implements slice-level leading interceptors that match and format both halves seamlessly:
- Sliced Prefix: `Plugins are packaged collections of skills and MCPs to help the Agent in` ➔ translated to `插件是技能和 MCP 的打包集合，用于协助智能体在`
- Sliced Suffix: `Antigravity work with Google developer products...` ➔ translated to `Antigravity 中协同 Google 开发者产品工作。你可以随时在设置中更改你的选择。`

### 3. Sibling-Stack Anti-Poisoning & Native Pinned Sidebar Compatibility (v2.39.0)
- **Anchor-Stitching Safety Boundary**: `tryCombinedSentenceTranslation` requires at least one non-empty static `TEXT_NODE` and rejects collection roles (`menu`/`group`/`list`) as well as block/menu item elements (`DIV`/`P`/`menuitem`/`presentation`); combined with strict version-identifier matching in the `Version` regex, this prevents stacked menu siblings (such as `Version 2.39.0` + `Check for Updates`) from being concatenated and permanently cached as untranslated anchors in `translatedNodes`.
- **Retired Legacy Sidebar Drag Override**: Official `v2.39.0` rewrote variable-height `slotOffsets` drag measurement and added `Pinned` workspaces; the legacy `Element.prototype.getBoundingClientRect` override was retired so native drag-and-drop stays completely intact.

---

## 5. Render Security & Password Manager Armor

### 1. Code Editor, Input & AI Chat Body Physical Immunity
- **Shadow DOM Penetration**: Recursively verifies ancestors up to the root level;
- **Absolute Whitelist Exclusion**: Excludes `INPUT`, `TEXTAREA`, `contenteditable`, Monaco Editor containers/lines, `.group/user-input-step` / `[data-testid="user-message-content"]` user message bubbles, and inline literal/code tags (`CODE`, `PRE`, `KBD`, `SAMP`, `VAR`);
- **AI Chat Body `[data-markdown-root]` Physical Isolation & Embedded Chrome Carve-Outs (v2.41.1)**: Skips AI chat replies, Side Question replies, artifact previews, `markdown-code-block-preview`, `automation-instructions-markdown`, and hover docs, whitelisting only `toast-notification` and `nux-card` system UI chrome; for `v2.41.1` Markdown-embedded official UI controls, uses bounded `translateMarkdownCarvedOutSubtrees` + blocker ancestor validation to selectively translate 8 controls (`html-selection-add-to-chat`, `html-selection-comment`, `agent-embed-open-button`, `code-block-preview-toggle`, `markdown-table-menu`, `plugin-card-fallback`, and `chat-credential-card-action`/`scope`) while inline widget iframes (`agent-embed-iframe`, etc.) stay sandboxed without `allow-same-origin` and adjacent AI prose, `<pre>`/`<code>`, `markdown-code-block-preview`, and `chat-credential-card-hosts` stay strictly skipped;
- **10-Surface File/Directory & `v2.39.0` / `v2.40.0` / `v2.41.1` User-Content Shields (PR #144 + v2.39.0 + v2.40.0 + v2.41.1)**: Shields file trees, directory views, path breadcrumbs, file titles/tabs (including bare `file-title-name` without `data-file-uri`), FastPick items, terminal CWD, HTML artifact comments (`comment-card-text` / `pill-comment-anchor-text`), dynamic terminal rows/tabs (`bottom-terminal-panel-row-*` / `.agy-aux-tab-title`), custom conversation groups, branch/worktree labels, `Forked from` parent titles, Diff `For Turn` prompts, remote search snippets, `v2.40.0`'s `mobile-deployment-name`/model base & custom names/`update-confirm-modal` active lists/`project-invites-list`/`rewind-request-step`/`queued-message-drag-overlay`/coordinator & sidebar agent names, plus `v2.41.1`'s `isProtectedV241UserContentSelf` (sidebar agent hover cards & threads, coordinator cards & `selected-agent-chip`, side-question/subagent/running-group titles, bare filenames in binary/Office no-preview fallbacks, MCP store titles with inner `by Google`/`by Organization` badges carved out, custom MCP server names/commands/outer `title`, `permission-trigger-command` `span.font-mono` + parent `title`, plugin author & view titles, automation/doc titles, Webview download/prompt content, external link URIs, browser URL/IME preedit, live user turns, LSP hovers, frontmatter, mention chips, and feed replies); hardened with 8 official `zh-CN` sentinels (`文件路径面包屑导航`, `修改项目/工作区名称`, `按轮次`, `回溯到以下消息之前：`, `此计算机`/`这台电脑`, `新工作树`, `原始对话`, optional trailing `。` on empty settings search) for zero-mangle coexistence with upstream `chrome.i18n` (`enable-i18n`);
- **Value Attribute Lockdown**: Strict refusal to translate input `value` attributes.

### 2. Dashboard Shield Against Password Managers
To prevent password managers (1Password, Bitwarden, etc.) from falsely recognizing username inputs as credentials:
1. **Decoy Inputs**: Hidden inputs placed at `-9999px` consume autofill hooks;
2. **Readonly Armor**: Inputs remain `readonly` until focused (`onfocus`), re-locking immediately `onblur`;
3. **HTML Attributes**: Enforces `autocomplete="new-password"` and `spellcheck="false"`.

### 3. Loopback Auth, State Consistency, Incremental Log Polling & Streaming ASAR Detection (PR #136/#137/#139/#143/#153)
- **Loopback Security & Material 3 UI**: Strictly binds the Control Center to `127.0.0.1` with a per-process CSRF token (including `DELETE /api/release-download` same-origin/CSRF checks and `409` active-download guard), Material 3 layout, GitHub API fallback channel, and non-persistent OS-following 2-state theme toggle.
- **Patch/Script Update Decoupling & UI State Consistency**: `/api/status` uses TOCTOU-safe bounded LRU `getAsarSha256Cached` (pre/post `lstat` verification + symlink rejection) in `src/backup-utils.js` to return `installedSha256` / `installedReleaseTag` / `installedCacheId`, pairing with `/api/check-release` (`patchHasUpdate` vs `controlCenterHasUpdate`), `baseClientVersion` filtering, and passive download reconciliation to keep UI states consistent across page refreshes.
- **Incremental Log Polling**: `/api/logs?since=&gen=` fetches only new sequence entries with a process-unique `logGeneration` token to prevent stale sequence mismatch across restarts, pausing automatically when the tab is hidden (`visibilitychange`).
- **Zero-Dependency System/Env Proxy HTTP `CONNECT` Tunneling (Issue #160)**: `src/proxy-https.js` supplies automatic proxy resolution for `release-manager.js` (`HTTPS_PROXY`/`HTTP_PROXY`/`ALL_PROXY` + `NO_PROXY`, falling back to Windows Registry `Internet Settings` and macOS `scutil --proxy` with a 15s cache), establishing native `http.request({ method: 'CONNECT' })` tunnels followed by end-to-end `tls.connect({ rejectUnauthorized: true })` with strict credential isolation.
- **Opt-In Cloud Release Fetch for Auto-Restore (Issue #154)**: Preserves pure offline default behavior for `node localize.js --auto-restore` while adding explicit `--auto-restore --fetch-remote`, reusing non-HTTP programmatic exports from `release-manager.js` (`listReleases`, `downloadReleaseById`, `fetchReleaseForVersion`) to inherit proxy tunneling, 403/429 web fallback, 128 MB limits, streaming SHA-256 checks, and `withCachedFile` double version verification; unadapted versions, verification errors, and offline states fail closed with exit code `2`.
- **Streaming Partial ASAR Fingerprinting**: `asar-version.js` exports `readAsarHeader` / `resolveAsarEntry`, and `src/backup-utils.js` centralizes `isLocalizedAsar` (shared by `auto-restore.js` and `package-installer.js`) to read only target slices of `dist/preload.js` and `dist/ideInstall/wizardPreload.js` by header offset with a 256 KiB sliding-window fallback.

---

## 6. Package Slimming & Upgrades

After modifying localization sources, run from the repository root:

```bash
npm run build:ready
npm test
```

This rebuild script reapplies translations to `extracted/`, packs with the pinned `@electron/asar` version and `--unpack-dir` exclusion rules, validates the resulting archive version, and atomically replaces `app.asar.ready`. Commit the updated `extracted/` files together with `app.asar.ready`. This workflow touches only the repository workspace.

### 1. Official Slim Size Guarantee (4.53 MB on v2.12.0 / ~6.23 MB on v2.33.0 / ~7.40 MiB on v2.34.0 / ~7.56 MiB on v2.35.0 / ~7.60 MiB on v2.35.1 / ~7.61 MiB on v2.35.2 / ~7.75 MiB on v2.36.0 / ~7.89 MiB on v2.37.0 / ~8.51 MiB on v2.38.0 / ~8.56 MiB on v2.38.0.1 / 8.84 MiB on v2.39.0 / ~9.28 MiB on v2.40.0 / ~9.59 MiB on v2.41.1 & v2.41.2 / ~10.25 MiB on v2.42.0 / ~10.66 MiB on v2.43.0)
Native modules like `chrome-devtools-mcp` and Windows multi-DPI `icon.ico` reside in `resources/app.asar.unpacked/`. Packing rules must explicitly decouple them (PR #170 preserves root `LICENSE` and `package.json` for exact `378/378` unpacked parity):
```bash
npx --yes @electron/asar@3.2.18 pack "<extract_dir>" "<output_asar>" --unpack-dir "**/chrome-devtools-mcp{,/**}" --unpack "icon.ico"
```
This prevents 21MB+ bundle bloat and keeps `app.asar` strictly aligned with each upstream version's official distribution size (4.53 MB on v2.12.0, ~6.23 MB on v2.33.0, ~7.40 MiB on v2.34.0, ~7.56 MiB on v2.35.0, ~7.60 MiB on v2.35.1, ~7.61 MiB on v2.35.2, ~7.75 MiB on v2.36.0, ~7.89 MiB on v2.37.0, ~8.51 MiB on v2.38.0, ~8.56 MiB on v2.38.0.1, `8.84 MiB` on `v2.39.0`, `~9.28 MiB` on `v2.40.0`, `~9.59 MiB` on `v2.41.1` / `v2.41.2`, and `~10.25 MiB` on `v2.42.0`, and `~10.66 MiB` on `v2.43.0`). In addition, the dictionary and DOM runtime engine are modularized under `src/dictionary.js`, `src/dom-translator.js`, and `src/build-injection.js` to eliminate backtick template-escaping bugs.

### 2. `injectOrUpdate` Seamless Upgrades & Batched Injection I/O (PR #139)
- **Clean Payload Replacement**: Truncates legacy injection blocks cleanly and writes the updated engine payload, ensuring smooth upgrades without manual cleanups.
- **Per-File Batched Patcher (`createBatchFilePatcher`)**: `localize.js` aggregates 250+ main-process replacements in memory per file (bridging seamlessly into `injectOrUpdate` via `flushFile` / `read`), reducing synchronous disk I/O to at most one read and one write per file.

---

## 7. Binary Assets & Repository Maintenance Strategy

### 1. Architectural Trade-off (UX vs Repository Size)
To give end users a seamless out-of-the-box experience without build toolchain prerequisites, PR #42 tracked the pre-compiled patch `app.asar.ready` directly in Git.
- **Core Benefit**: Users downloading the source archive (via GitHub "Download ZIP" or clone) get the pre-built patch ready for instant execution. Running the one-click batch script requires zero local Node.js/asar dependencies.
- **Physical Cost**: As a content-addressable storage engine, Git cannot perform efficient line-by-line delta compression on monolithic binary archives (`.asar`). Each version bump writes a ~10.66 MiB (~11.18 MB) standalone Blob object into `.git/objects`, causing linear history growth over time.

### 2. Scope of Impact
- **End Users (Completely Unaffected)**:
  1. Users downloading release assets (`app.asar` / `default.zip`) receive clean snapshots with zero Git history (`~10.25 MiB` on `v2.42.0`, and `~10.66 MiB` on `v2.43.0`);
  2. Users clicking "Download ZIP" on GitHub download branch snapshots with no `.git` metadata;
  3. Local installation directories maintain only the single active file.
- **Developers & Full Clones (Historical Accumulation)**:
  Running a full `git clone` pulls the entire commit history, which accumulates ~5 MB per release.

### 3. Three-Tier Maintenance & Evolution Strategy

#### Solution 1: Developer Shallow Clone (Zero Cost, Immediate)
Developers contributing or working on source code should use shallow clones to skip large historical blobs:
```bash
# Clone only the latest commit; historical payload drops to zero (~5 MB download)
git clone --depth=1 https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization.git
```
Unshallow can be performed on demand (`git fetch --unshallow`) if full history is ever required.

#### Solution 2: Git History Pruning & Blob Decoupling (Mid-term Maintenance)
When cumulative history approaches the 200 MB+ threshold after dozens of releases, maintainers can run standard historical pruning using `git-filter-repo` to strip obsolete intermediate blobs:
```bash
# 1. Install git-filter-repo
pip install git-filter-repo

# 2. Strip obsolete historical asar blobs (retaining only current tracking)
git filter-repo --path app.asar.ready --invert-paths --refs <old-release-tags>

# 3. Aggressive GC and repack
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```

#### Solution 3: Release CDN Dynamic Streaming (Long-term Evolution)
If release frequency increases significantly, distribution can evolve into on-demand cloud retrieval:
1. **Pure Text Mainline**: Remove `app.asar.ready` from Git tracking and restore `.gitignore` ignore rules, returning the repository to pure source code (~hundreds of KB);
2. **Intelligent On-demand Streaming**: Upgrade `auto-restore.js` and batch scripts to automatically stream and cache the matching `app.asar.ready` from GitHub Releases CDN if absent locally;
3. **Outcome**: Achieves an ultralight codebase and hassle-free end-user execution simultaneously.
