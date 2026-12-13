#!/bin/bash
# Antigravity 2.0 Chinese Localizer Service Startup Script for Linux/macOS

cd -- "$(dirname -- "$0")" || exit 1

if [ "$(uname)" = "Darwin" ]; then
  export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
fi

echo "======================================================="
echo "  Antigravity 2.0 Chinese Localizer Service"
echo "======================================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js was not found in your PATH."
  echo "Please install Node.js (>= 18.18.0) before starting the localization service:"
  echo "  https://nodejs.org"
  echo ""
  if [ -t 0 ]; then
    read -r -p "Press Enter to exit..." _
  fi
  exit 1
fi

if ! node -e 'const [M, m] = process.versions.node.split(".").map(Number); process.exit((M > 18 || (M === 18 && m >= 18)) ? 0 : 1)' >/dev/null 2>&1; then
  echo "[ERROR] Node.js $(node -v 2>/dev/null) is too old. Node.js >= 18.18.0 is required:"
  echo "  https://nodejs.org"
  echo ""
  if [ -t 0 ]; then
    read -r -p "Press Enter to exit..." _
  fi
  exit 1
fi

if [ ! -f "localize.js" ]; then
  echo "[ERROR] localize.js was not found in $(pwd)."
  echo "Please make sure you extracted the complete localization package."
  exit 1
fi

SERVER_PORT="${PORT:-3388}"
case "$SERVER_PORT" in
  ''|*[!0-9]*)
    SERVER_PORT="3388"
    ;;
  *)
    if [ "${#SERVER_PORT}" -gt 5 ] || [ "$((10#$SERVER_PORT))" -lt 1 ] || [ "$((10#$SERVER_PORT))" -gt 65535 ]; then
      SERVER_PORT="3388"
    else
      SERVER_PORT="$((10#$SERVER_PORT))"
    fi
    ;;
esac
SHOULD_OPEN_BROWSER=1
for arg in "$@"; do
  case "$arg" in
    --apply-only|--auto-restore|--check-status|--now|--launch-signed|--*)
      SHOULD_OPEN_BROWSER=0
      ;;
  esac
done

echo "Starting localization backend service..."
if [ "$SHOULD_OPEN_BROWSER" -eq 1 ]; then
  echo "Opening dashboard in your default browser: http://127.0.0.1:${SERVER_PORT}"
  echo ""

  # Delay browser launch by 1 second in the background so the HTTP server is listening first
  (
    sleep 1
    if [ "$(uname)" = "Darwin" ] && command -v open >/dev/null 2>&1; then
      open "http://127.0.0.1:${SERVER_PORT}" >/dev/null 2>&1 || true
    elif command -v xdg-open >/dev/null 2>&1; then
      xdg-open "http://127.0.0.1:${SERVER_PORT}" >/dev/null 2>&1 || true
    elif command -v gnome-open >/dev/null 2>&1; then
      gnome-open "http://127.0.0.1:${SERVER_PORT}" >/dev/null 2>&1 || true
    elif command -v x-www-browser >/dev/null 2>&1; then
      x-www-browser "http://127.0.0.1:${SERVER_PORT}" >/dev/null 2>&1 || true
    fi
  ) &
fi

exec node localize.js "$@"
