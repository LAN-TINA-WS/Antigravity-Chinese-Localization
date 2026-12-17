# macOS 原生中文启动器（可选，保留 Google 官方签名）

[English](README.en.md) | 中文

将仓库现有的 `--launch-signed` 免改包流程（`src/macos-launch.js`）与词典/注入引擎封装为可双击运行的 **`Antigravity 中文版.app`**，不影响现有默认安装方式或 `default.zip` 发行流程。

## 特性

- **双击启动**：无需手动开终端或保留终端窗口。
- **零修改官方应用**：不修改 `app.asar`、不重签官方 `Antigravity.app`、不清除系统隔离属性，继续使用现有账号、配置与历史会话。
- **匿名管道注入**：仅使用 `--remote-debugging-pipe`，不开放 TCP 调试端口。
- **进程安全与优雅重启**：结合 `getpgid(2)` / `ESRCH` 校验进程真实存活状态；原版运行时弹窗确认并仅调用正常退出（`terminate()`）；已处于中文模式时再次点击聚焦现有窗口；汉化失败/超时绝不强制终止原版。
- **常见 Node.js 探测**：支持 `ANTIGRAVITY_NODE_BIN`、Homebrew、MacPorts、Volta、asdf、mise、fnm、nvm、`PATH` 与登录 Shell（要求 Node.js `>= 18.18.0`）。

## 构建、安装与卸载

需 macOS 13.0+、Xcode Command Line Tools（`swiftc`、`iconutil`）与 Node.js `>= 18.18.0`：

```bash
# 构建并安装到 /Applications（无权限时安装到 ~/Applications）
./macos-launcher/build.sh --install

# 仅构建到 macos-launcher/dist/Antigravity 中文版.app
./macos-launcher/build.sh

# 仅卸载中文启动器（不影响官方 Antigravity.app 与用户数据）
./macos-launcher/build.sh --uninstall
```

- 默认查找 `~/Applications/Antigravity.app` 或 `/Applications/Antigravity.app`，也可通过环境变量 `ANTIGRAVITY_APP_PATH` 指定路径。
- 恢复纯英文界面：正常退出 Antigravity（`⌘Q`）后直接打开原版 `Antigravity.app`。

## 兼容性说明

- **已验证**：macOS Apple Silicon + Google Antigravity `2.41.1`（官方签名校验、`build.sh` 构建与签名验证）。
- **未实机验证**：Intel Mac 机型与未来官方版本自动更新后的实机流程。由于官方客户端未被篡改，自动更新机制预期保持完整；若升级重启后恢复英文，退出后重新打开中文启动器即可。翻译覆盖 Hub 窗口与插件侧栏，原生菜单与托盘保留英文。
