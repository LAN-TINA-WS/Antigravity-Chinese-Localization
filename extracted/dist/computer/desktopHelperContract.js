"use strict";
/**
 * @fileoverview Self-contained, OS-neutral TypeScript contract for the live
 * `agy-desktop-helper serve` JSON-lines protocol (stdio requests, responses,
 * fire-and-forget notifications, and unsolicited events).
 *
 * Matches the live wire protocol 1:1 across:
 * - macOS: `desktop-helper/*.swift` (in this repo)
 * - Windows: `//third_party/jetski/cortex/ext/plugins/computer/desktophelper_windows/`
 *
 * Wire fields intentionally keep `bundle_id` as the OS-native canonical app ID
 * (reverse-DNS bundle ID on macOS, bare `.exe` basename on Windows).
 *
 * Scope exclusions (not part of the live `serve` contract):
 * - `AGY_DESKTOP_SELFTEST=1`-only ops in `desktop-helper/*.swift` (Windows has
 *   none). Note: `gate_verdict` collides with a selftest-only op at
 *   `desktop-helper/Serve.swift:6383`, so the unshipped Phase 3b shared-gate
 *   design reserves `gate_decision` instead.
 * - Unshipped Phase 3b shared-gate payloads (e.g. `ElementFacts`,
 *   `gate_classify`, `gate_decision`).
 * - The separate `agy-desktop-helper perm-guide` CLI subcommand, its
 *   `perm_guide_*` events, and its `BAD_ARGS` error code (macOS TCC guidance).
 * - The separate `agy-desktop-rtc` sidecar protocol (`open`, `answer`, `close`,
 *   `stats`, `dc_send`, `state`, `dc_open`, `dc_message`, `keyframe`), which
 *   temporarily shares `DesktopHelper` as a process supervisor until Phase 1a-3.
 *
 * Wire payload shapes use `type` aliases (rather than `interface`s) so they
 * carry implicit index signatures assignable to `Record<string, unknown>` and
 * {@link HelperResult} while still enforcing excess-property checks on fresh
 * object literals.
 *
 * Pure types only (no runtime code, no Electron imports).
 */
Object.defineProperty(exports, "__esModule", { value: true });
