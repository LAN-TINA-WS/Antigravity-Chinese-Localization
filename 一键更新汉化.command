#!/bin/bash
# Finder 启动时工作目录不固定，始终使用启动器所在目录的恢复脚本。
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

node_is_usable() {
  [ -n "$1" ] && [ -x "$1" ] && "$1" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' >/dev/null 2>&1
}

NODE_BIN="$(command -v node 2>/dev/null)"
if ! node_is_usable "$NODE_BIN"; then
  # 由用户自己的 shell 加载配置，避免 Bash 解释 Zsh 语法；标记行隔离启动输出。
  NODE_BIN="$("${SHELL:-/bin/zsh}" -lic 'printf "\n__ANTIGRAVITY_NODE__=%s\n" "$(command -v node)"' </dev/null 2>/dev/null | sed -n 's/^__ANTIGRAVITY_NODE__=//p' | tail -n 1)"
fi
if ! node_is_usable "$NODE_BIN"; then
  # NVM 可能尚未写入 shell 配置，加载后必须显式选择默认版本。
  NODE_BIN="$(NVM_DIR="${NVM_DIR:-$HOME/.nvm}" /bin/bash -c '
    [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" --no-use >/dev/null 2>&1 &&
    nvm use --silent default >/dev/null 2>&1 && command -v node
  ' </dev/null 2>/dev/null)"
fi

echo 'Antigravity 一键更新与恢复汉化（macOS）'
if ! node_is_usable "$NODE_BIN"; then
  echo '需要 Node.js 18 或更新版本。请安装后重试。'
  read -r -p '按回车关闭…' _
  exit 1
fi

echo '请先保存工作并正常退出 Antigravity。此入口保留 Google 原版及签名。'
read -r -p '输入 y 继续，其他输入取消：' answer
case "$answer" in
  y|Y) ;;
  *) echo '已取消，未修改应用。'; exit 0 ;;
esac

"$NODE_BIN" "$SCRIPT_DIR/localize.js" --auto-restore
LAUNCH_CODE=$?
if [ "$LAUNCH_CODE" -ne 0 ]; then
  read -r -p '按回车关闭…' _
fi
exit "$LAUNCH_CODE"
