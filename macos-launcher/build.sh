#!/usr/bin/env bash
set -euo pipefail

CALLER_PWD="$(pwd)"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
APP_NAME="Antigravity 中文版.app"
BUNDLE_ID="io.github.antigravity-cn-community.zh-launcher"

MODE="build"
OUTPUT_DIR="$SCRIPT_DIR/dist"
INSTALL=0
INSTALL_DIR=""
UNINSTALL_PATH=""
ASSUME_YES=0

usage() {
  cat <<'EOF'
Usage: build.sh [options]

Build, install, or uninstall "Antigravity 中文版.app" using the repository's
shared localization engine and signature-preserving pipe launcher.

Options:
  --output <dir>       Output directory for the built .app (default: macos-launcher/dist)
  --install            Install the built .app after building
  --install-dir <dir>  Target Applications directory (default: /Applications or ~/Applications)
  --uninstall          Remove only "Antigravity 中文版.app" (never touches Antigravity.app)
  --path <dir>         Directory to uninstall from (used with --uninstall)
  -y, --yes            Skip uninstall confirmation prompt
  -h, --help           Show this help message
EOF
}

resolve_path() {
  [[ "$1" = /* ]] && printf '%s\n' "$1" || printf '%s/%s\n' "$CALLER_PWD" "$1"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --output) OUTPUT_DIR="$(resolve_path "${2:?--output requires a directory}")"; shift 2 ;;
    --install) INSTALL=1; shift ;;
    --install-dir) INSTALL_DIR="$(resolve_path "${2:?--install-dir requires a directory}")"; shift 2 ;;
    --uninstall) MODE="uninstall"; shift ;;
    --path) UNINSTALL_PATH="$(resolve_path "${2:?--path requires a directory}")"; shift 2 ;;
    -y|--yes) ASSUME_YES=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 1 ;;
  esac
done

if [[ "$MODE" == "uninstall" ]]; then
  candidates=()
  if [[ -n "$UNINSTALL_PATH" ]]; then
    candidates+=("$UNINSTALL_PATH/$APP_NAME")
  else
    candidates+=("/Applications/$APP_NAME" "$HOME/Applications/$APP_NAME")
  fi
  found=()
  for item in "${candidates[@]}"; do [[ -d "$item" ]] && found+=("$item"); done
  if [[ ${#found[@]} -eq 0 ]]; then echo "未发现已安装的「$APP_NAME」。"; exit 0; fi
  echo "将仅移除以下中文启动器（不影响官方 Antigravity.app 与用户数据）："
  printf '  - %s\n' "${found[@]}"
  if [[ "$ASSUME_YES" -ne 1 ]]; then
    read -r -p "输入 y 确认移除，其他输入取消: " answer
    [[ "$answer" == "y" || "$answer" == "Y" ]] || { echo "已取消。"; exit 0; }
  fi
  for item in "${found[@]}"; do rm -rf "$item"; echo "已移除: $item"; done
  exit 0
fi

[[ "$(uname -s)" == "Darwin" ]] || { echo "Error: build.sh requires macOS." >&2; exit 1; }
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
for tool in swiftc iconutil codesign plutil node; do
  command -v "$tool" >/dev/null 2>&1 || { echo "Error: '$tool' not found." >&2; exit 1; }
done
node -e 'const [M, m] = process.versions.node.split(".").map(Number); process.exit((M > 18 || (M === 18 && m >= 18)) ? 0 : 1)' || {
  echo "Error: Node.js >= 18.18.0 is required." >&2; exit 1;
}

TMP_BASE="${TMPDIR:-/tmp}"
WORK_TMP="$(mktemp -d "${TMP_BASE%/}/antigravity-zh-launcher.XXXXXXXX")"
trap 'rm -rf "$WORK_TMP"' EXIT
mkdir -p "$WORK_TMP/swift-cache" "$WORK_TMP/Chinese.iconset"

swiftc -module-cache-path "$WORK_TMP/swift-cache" "$SCRIPT_DIR/swift/Icon.swift" -o "$WORK_TMP/IconGen"
"$WORK_TMP/IconGen" "$WORK_TMP/Chinese.iconset"
iconutil -c icns "$WORK_TMP/Chinese.iconset" -o "$WORK_TMP/Chinese.icns"
swiftc -module-cache-path "$WORK_TMP/swift-cache" -O "$SCRIPT_DIR/swift/Launcher.swift" -o "$WORK_TMP/ZhLauncher"

APP_BUNDLE="$OUTPUT_DIR/$APP_NAME"
CONTENTS_DIR="$APP_BUNDLE/Contents"
RESOURCES_DIR="$CONTENTS_DIR/Resources"
rm -rf "$APP_BUNDLE"
mkdir -p "$CONTENTS_DIR/MacOS" "$RESOURCES_DIR/src"

cp "$WORK_TMP/ZhLauncher" "$CONTENTS_DIR/MacOS/ZhLauncher"
chmod 755 "$CONTENTS_DIR/MacOS/ZhLauncher"
cp "$WORK_TMP/Chinese.icns" "$RESOURCES_DIR/Chinese.icns"
cp "$REPO_ROOT/LICENSE" "$RESOURCES_DIR/LICENSE"
cp "$SCRIPT_DIR/helper.js" "$RESOURCES_DIR/helper.js"
for js_file in macos-launch.js build-injection.js dictionary.js dom-translator.js; do
  cp "$REPO_ROOT/src/$js_file" "$RESOURCES_DIR/src/$js_file"
done

node - "$REPO_ROOT/package.json" "$CONTENTS_DIR/Info.plist" "$BUNDLE_ID" <<'NODE'
'use strict';
const fs = require('fs');
const [pkgPath, plistPath, bundleId] = process.argv.slice(2);
const ver = String(JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '1.0.0').trim();
const buildVer = ver.replace(/[^0-9.]/g, '').split('.').filter(Boolean).join('.') || '1';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
fs.writeFileSync(plistPath, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
\t<key>CFBundleDevelopmentRegion</key><string>zh-Hans</string>
\t<key>CFBundleDisplayName</key><string>Antigravity 中文版</string>
\t<key>CFBundleExecutable</key><string>ZhLauncher</string>
\t<key>CFBundleIconFile</key><string>Chinese.icns</string>
\t<key>CFBundleIdentifier</key><string>${esc(bundleId)}</string>
\t<key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
\t<key>CFBundleName</key><string>Antigravity 中文版</string>
\t<key>CFBundlePackageType</key><string>APPL</string>
\t<key>CFBundleShortVersionString</key><string>${esc(ver)}</string>
\t<key>CFBundleVersion</key><string>${esc(buildVer)}</string>
\t<key>LSMinimumSystemVersion</key><string>13.0</string>
\t<key>LSUIElement</key><true/>
\t<key>NSHighResolutionCapable</key><true/>
</dict></plist>\n`, 'utf8');
NODE

plutil -lint "$CONTENTS_DIR/Info.plist" >/dev/null
node --check "$RESOURCES_DIR/helper.js"
for js_file in macos-launch.js build-injection.js dictionary.js dom-translator.js; do
  node --check "$RESOURCES_DIR/src/$js_file"
done

codesign --force --sign - --timestamp=none "$APP_BUNDLE"
codesign --verify --deep --strict "$APP_BUNDLE"
echo "Built: $APP_BUNDLE"

if [[ "$INSTALL" -eq 1 ]]; then
  [[ -n "$INSTALL_DIR" ]] || INSTALL_DIR=$([[ -w "/Applications" ]] && echo "/Applications" || echo "$HOME/Applications")
  mkdir -p "$INSTALL_DIR"
  rm -rf "$INSTALL_DIR/$APP_NAME"
  ditto "$APP_BUNDLE" "$INSTALL_DIR/$APP_NAME"
  codesign --verify --deep --strict "$INSTALL_DIR/$APP_NAME"
  echo "Installed: $INSTALL_DIR/$APP_NAME"
fi
