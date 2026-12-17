# macOS Native Chinese Launcher (Optional, Signature-Preserving)

English | [中文](README.md)

Wraps the repository's existing `--launch-signed` workflow (`src/macos-launch.js`) and localization engine into a double-clickable **`Antigravity 中文版.app`** bundle without changing default install flows or `default.zip`.

## Features

- **Double-Click Launch**: No manual terminal command or open terminal window required.
- **Zero Modification to Official App**: Never modifies `app.asar`, never re-signs `Antigravity.app`, and never strips quarantine attributes; shares your existing account, settings, and history.
- **Anonymous Pipe Only**: Uses `--remote-debugging-pipe` with zero TCP debugging ports.
- **Safe Process Detection & Graceful Restart**: Pairs `NSRunningApplication` with read-only `getpgid(2)` / `ESRCH` liveness checks; prompts and uses graceful `terminate()` when Antigravity is running; focuses existing windows on reopen; preserves the running app in English if localization fails or times out.
- **Node.js Discovery**: Detects Node.js `>= 18.18.0` from `ANTIGRAVITY_NODE_BIN`, Homebrew, MacPorts, Volta, asdf, mise, fnm, nvm, `PATH`, and login shells.

## Build, Install & Uninstall

Requires macOS 13.0+, Xcode Command Line Tools (`swiftc`, `iconutil`), and Node.js `>= 18.18.0`:

```bash
# Build and install to /Applications (or ~/Applications if not writable)
./macos-launcher/build.sh --install

# Build only into macos-launcher/dist/Antigravity 中文版.app
./macos-launcher/build.sh

# Remove only the Chinese launcher (never touches Antigravity.app or user data)
./macos-launcher/build.sh --uninstall
```

- Searches `~/Applications/Antigravity.app` then `/Applications/Antigravity.app` (override with `ANTIGRAVITY_APP_PATH`).
- To switch back to English, quit Antigravity normally (`⌘Q`) and open the official `Antigravity.app`.

## Compatibility Scope

- **Verified**: Built, ad-hoc signed (launcher bundle only), and verified on macOS Apple Silicon with official Antigravity `2.41.1`.
- **Not Yet Hardware-Verified**: Intel Macs and future official auto-update runs. Because `Antigravity.app` stays unmodified, native updates are expected to keep working; relaunch `Antigravity 中文版.app` after quitting an updated English restart. Native menus/tray remain English.
