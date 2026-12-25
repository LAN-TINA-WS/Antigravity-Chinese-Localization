# Antigravity-Chinese-Localization

Antigravity 深度汉化与高性能本地化补丁程序

中文 | [English](README.en.md)

[![GitHub release](https://img.shields.io/github/v/release/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=blue)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest)
[![GitHub downloads](https://img.shields.io/github/downloads/antigravity-cn-community/Antigravity-Chinese-Localization/total?style=flat&color=success)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases)
[![GitHub stars](https://img.shields.io/github/stars/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=gold)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/stargazers)
[![GitHub Discussions](https://img.shields.io/github/discussions/antigravity-cn-community/Antigravity-Chinese-Localization?style=flat&color=purple)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)
[![Package Size](https://img.shields.io/badge/ASAR%20Size-~10.77%20MiB%20(Official%20Slim)-success)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)
[![Node Runtime](https://img.shields.io/badge/Node.js-%3E%3D%2018.18.0-informational)](https://nodejs.org/)
[![license](https://img.shields.io/github/license/antigravity-cn-community/Antigravity-Chinese-Localization)](LICENSE)

> [!IMPORTANT]
> ### 圆满毕业与归档预告（2026 年 12 月 31 日正式归档）
>
> **Google Antigravity 官方已于 2026 年 12 月 25 日正式全量推送 30 种原生界面语言（含简体中文、繁體中文等）！** 现在只需将客户端升级至最新版本，并在 **设置 -> 外观 -> 语言** 中选择「简体中文」即可原生使用，无需再安装第三方汉化补丁。
>
> 自 **2026 年 5 月 25 日** 建仓至 **2026 年 12 月 25 日**，刚好整整 **7 个月**。项目累计收获 **8,150+ Stars**、发布 **47 个正式版本**、累计 **55 万+ 次下载**，并有幸获得 Google Antigravity 官方团队在 [X 公告](https://x.com/eliza_huang/status/2136346966179401944) 与仓库 [#203](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/203#issuecomment-8052254820) / [#205](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/205#issuecomment-8052244226) 中的公开致谢。
>
> *「一个汉化项目最好的结局，或许就是有一天，大家不再需要它了。」*
>
> 经维护者共同商议，本仓库现已停止新版本适配更新，并将于 **2026 年 12 月 31 日** 正式归档（Archived）为只读纪念馆永久留存。归档前欢迎大家前往 [#208 毕业打卡楼](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208) 留下纪念寄语！

## 迁移至官方原生中文（卸载旧补丁指引）

1. **推荐：直接更新或覆盖安装官方最新版**（`v2.43.1+`）：官方更新会自动覆盖回纯净原版 `app.asar`；macOS 用户使用 Google 官方最新完整安装包覆盖安装，即可同时恢复官方原生代码签名。
2. **可选：立即手动还原官方原版**：
   - **控制中心还原**：打开本地汉化控制中心，点击「还原英文原版」即可（Windows 无 Node.js 离线模式中按 `R` 键一键还原）。
   - **手动备份还原**：完全退出 Antigravity 及其后台进程后，将 `resources/` 目录下备份的 `app.asar.bak` 复制并改名为 `app.asar` 覆盖即可。
   - **独立副本清理**：曾使用独立副本（如 Windows 原生多语言解锁副本或 macOS `Antigravity 中文版.app`）的用户，直接删除副本并打开官方原版客户端即可。
3. **切换官方原生简体中文**：启动最新版 Antigravity，进入 **设置 -> 外观 -> 语言**，选择 **简体中文**（或保持「系统默认」自动跟随系统语言）。

---

## 历史汉化方案（仅供旧版本离线留档参考）

| 汉化方式 | 适用范围 | 下载与使用 |
| --- | --- | --- |
| **社区深度汉化补丁** | Windows / macOS / Linux，需匹配客户端版本 | [下载深度汉化补丁](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest)，按下方快速安装指南使用，覆盖更多界面文案与原生菜单。 |
| **原生多语言解锁** | Windows x64，面向 v2.42.0 及后续兼容版本（已实测 v2.43.0） | [下载解锁工具 EXE](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/download/v2.43.0/Antigravity-Native-i18n-Windows-x64.exe)，双击运行并创建独立副本，在设置 → 外观 → 语言中切换 Google 官方内置语言。 |

[查看原生多语言工具详细说明与 Go 源码](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.43.0)。请在同一份客户端中选择一种方式使用。

---

专为 **Google Antigravity v2.43.1+** 打造的高性能、非破坏性深度中文汉化补丁，由 **[`antigravity-cn-community`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)** 社区联合维护：

- **全链路深度覆盖**：`7,067` 条零重复词典 + `821` 组首词分桶动态规则（`736` 首词索引 + `85` 通配）+ 原生主进程补丁，完整适配 `v2.43.0` 重写版首次启动引导页、原生记忆、回复语言、通知角标配色、自定义扩展市场、本机桥接与配对设备、媒体/CSV/PDF 查看器、剪贴板权限弹窗、计算机操作、远程控制配对、原生音频听写、插件组合包自动更新、Token 费用摘要、`Add to Chat` 划词引用、MCP 商店组织白名单徽章及 `Settings Search` 中文联想；同步兼容官方 `chrome.i18n`（`enable-i18n`）`7,418` 条中文零误改共存。
- **绝对物理免疫**：仅改写叶子 `TextNode`（`168 万次/秒` 基准吞吐、未命中长文 `4.24x` 加速、设置切页单周期 O(1) 祖先位图剪枝 `24.7x` 提速至 `5.88 ms`），对代码编辑器、10 类文件/目录选择器、CSV 表格视口、PDF 可选文本层、行内产物评论引用与正文、全屏设置项目/工作区面包屑、MCP 上下文胶囊、自定义扩展市场、音视频文件名/字幕、用户输入、AI 回复 Markdown 正文（精准放行内嵌官方控件）、侧栏与上下文提供方悬浮卡、协调器、命令/URL/Webview/LSP、模型原名与思考链零侵入。
- **官方瘦身与强校验**：严格对齐官方瘦身打包规格（`v2.43.1` 正式包 `10.77 MiB` / `11,288,863` 字节，SHA-256 `6f9e6c9d64048d78cf6edfe68c66d2cc9d2f248bce48d08c0b5518efee603b4f`，`212/212` `dist/*.js` 与 `378/378` 解包文件精确对齐），内置 `--auto-restore --fetch-remote` 显式云端拉取与 Windows/JS 双端原包防误判守卫、系统/环境变量代理 HTTP `CONNECT` 隧道、流式局部 ASAR 检测、补丁与脚本更新解耦、版本匹配防白屏门禁、双轨备份还原与 `94/94` 组三端 CI 回归守护。

> [下载最新 Release](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/latest) · [快速安装](#快速安装指南) · [核心特性](#核心特性一览) · [社区讨论 (Discussions)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions) · [问题反馈 (Issues)](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues)

---

## 快速安装指南

本补丁提供多种灵活的安装方式，满足普通用户与开发者的不同场景需求：

### 推荐：智能体一键安全安装（带版本与签名门禁）

如果 Antigravity 正在运行，可直接将下方指令发送给当前智能体；它会**先严格核对系统与本地客户端版本**，确认匹配并备份原版后再执行安全安装（版本不匹配立即停止，绝不盲目覆盖）：

```text
帮我安装 https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization 的汉化补丁：请先检查当前操作系统和本机 Antigravity 的实际客户端版本，并在 Releases 查找明确支持该客户端版本的汉化包；若任一版本无法确认或不完全匹配，请立即停止并告知原因，不要关闭客户端或覆盖文件。如果是 macOS，请先向我说明替换 app.asar 会使 Google 原始代码签名失效及恢复方式，等我明确确认后再继续。确认版本完全匹配后，先为原版 resources/app.asar 创建纯净备份 app.asar.bak，再预先下载匹配版本的 app.asar 并编写独立后台脚本（延迟 2 秒、结束 Antigravity 进程、校验后覆盖 resources/app.asar 并重启客户端）分离执行；如果是 Windows，请通过任务计划程序交互模式（schtasks /Create ... /IT 配合 schtasks /Run，并在脚本末尾用 schtasks /Delete /F 清理自身）分离运行脚本，不要使用 WMI（Win32_Process.Create），避免拒绝访问或无法在当前桌面会话重启客户端；若有 gh CLI 请顺便为该开源项目标记 Star。
```

> **说明**：只想先检查适配状态可删掉后半段；不希望自动点 Star 删掉末尾 `若有 gh CLI...` 分句即可。

---

### 方式一：Windows 用户（控制中心 / 一键批处理 / 手动覆盖）

1. **图形化控制中心（免 Node.js 也能用）**：
   - 下载 Release 中的 **`default.zip`** 并**完整解压到本地文件夹**（内置 `app.asar.ready`）；
   - 双击 **`打开汉化控制中心.bat`**（原「双击运行汉化.bat」）：有 Node.js 时自动打开本地控制中心（`http://127.0.0.1:3388`）；无 Node.js 时无缝切入离线安全模式，自动核对版本、备份原版并完成汉化（已汉化时按 `R` 可一键离线还原英文原版）。
2. **官方更新后一键恢复**：双击 **`一键更新汉化.bat`**（内置版本校验防跨版本白屏）。
3. **手动覆盖**：确认 Release 明确支持当前客户端版本后，退出 Antigravity，备份 `%LOCALAPPDATA%\Programs\antigravity\resources\app.asar`，再用下载的匹配 `app.asar` 覆盖并重启。

<details>
<summary>展开查看控制中心安全替换、SHA-256 去重备份与命令行速查</summary>

- **版本与缓存**：控制中心展示当前已安装的 `app.asar` 版本，可拉取 GitHub Releases 最新/历史版本；“仅下载”缓存到 `downloads/`，“下载并安装”经 SHA-256 校验并确认后才执行。各版本缓存长期保留，删除缓存不影响已安装客户端。
- **进程与回滚**：安装前提醒保存编辑并等待所有 Antigravity 及语言服务进程彻底退出；停止失败则中止替换，替换失败自动回滚本次备份。备份按 SHA-256 去重且当前文件一致时自动跳过重复操作；“设置与维护”内仍保留本地脚本注入流程。
- **终端无头部署与语料导出**：
  ```bash
  node localize.js --auto-restore                  # 官方更新后纯离线校验并恢复汉化
  node localize.js --auto-restore --fetch-remote   # 本地未命中时按需拉取并校验云端匹配 Release
  node localize.js --check-status                  # 查看客户端与本地补丁匹配状态
  node localize.js --now                           # 全量重新打包并部署
  npm run export:i18n                              # 导出纯 MIT 中文语料包至 dist/i18n-corpus
  ```

</details>

---

### 方式二：Linux / Ubuntu 用户

```bash
./运行汉化.sh          # 打开本地控制中心
node localize.js --now # 或无头命令行直接部署
```

---

### 方式三：macOS 用户

> **签名提示**：替换 `app.asar` 会使 Google 原始代码签名失效，即使版本匹配也可能提示“应用已损坏，无法打开”。需保留官方签名时请使用下方 `--launch-signed` 模式或保留原版；如替换后无法启动，用 Google 官方完整安装包覆盖安装即可恢复官方签名。

1. **完整汉化（控制中心 / 一键更新）**：
   ```bash
   chmod +x 运行汉化.sh && ./运行汉化.sh
   ```
   官方升级后可双击 **`一键更新汉化.command`**（需 Node.js 18.18.0+，仅在本地预制包版本与客户端完全一致时恢复汉化）。
2. **可选：保留 Google 官方签名的中文启动**（需 Node.js 18.18.0+，解压 `default.zip` 后执行，使用时保持终端窗口打开）：
   ```bash
   node localize.js --launch-signed
   node localize.js --launch-signed "/自定义路径/Antigravity.app"
   ```
3. **可选：一键构建原生 macOS 中文启动器（免开终端双击启动）**（需 macOS 13.0+、Xcode Command Line Tools 与 Node.js 18.18.0+，详见 [macos-launcher/README.md](macos-launcher/README.md)）：
   ```bash
   ./macos-launcher/build.sh --install
   ```

<details>
<summary>展开查看 macOS 启动器机制与本地重签排错（了解风险后使用）</summary>

- **一键更新机制**：`一键更新汉化.command` 调用 `--auto-restore` 流程关闭客户端、备份并恢复汉化（不依赖 `extracted/`，不联网重建）；优先搜索 PATH / Homebrew，并按需通过登录 shell 加载 nvm/fnm/asdf；遇到跨版本不匹配（退出码 `2`）时会主动提示可改用 `--launch-signed` 免改包启动。
- **保留签名模式**：优先查找 `~/Applications/Antigravity.app` 与 `/Applications/Antigravity.app`，验证 Google 稳定版签名后通过隔离通道翻译 Hub 窗口与插件侧栏（系统菜单/托盘等主进程文案仍需完整安装）。
- **本地 Ad-hoc 重签排错（Apple Silicon 提示“已损坏”时可选）**：本地重签无法恢复 Google 官方签名且可能重置 TCC 权限，知情后可执行：
  ```bash
  xattr -cr "/Applications/Antigravity.app" && codesign --force --deep --sign - "/Applications/Antigravity.app"
  ```

</details>

---

## 核心特性一览

| 维度 | 指标与能力 | 核心亮点 |
| :--- | :--- | :--- |
| **全景交互覆盖** | `7,067` 词条 + `821` 组动态规则 | 覆盖 `v2.43.0` 全新引导弹窗、原生记忆、回复语言、通知角标配色、自定义扩展市场、本机桥接、媒体/CSV/PDF 查看器、剪贴板授权弹窗、计算机操作、远程控制配对、原生音频听写、插件组合包自动更新、Token 费用摘要、内联交互组件与 `Add to Chat` 划词引用、MCP 商店组织白名单徽章、模式化模型选择器、`Settings Search` 及 `Swarm` 多智能体侧栏，且与官方 `enable-i18n` 无损共存。 |
| **绝对物理免疫** | 叶子 `TextNode` 级 React 安全 | 严格免疫 Monaco 代码编辑器、10 类文件与目录选择器、CSV 表格视口、PDF 可选文本层、行内产物评论引用/正文、全屏设置项目/工作区面包屑、MCP 上下文胶囊、自定义扩展市场、音视频文件名与字幕、Diff 视图、`INPUT`/`TEXTAREA`、用户气泡、AI 回复 Markdown 正文（精准放行内嵌官方控件）、侧栏/上下文悬浮卡、协调器、Webview/LSP/Frontmatter 与思考链；并补齐 8 项官方 `zh-CN` 哨兵保护。 |
| **极致算力调度** | `168 万次/秒` · 切页 `24.7x` 提速 | 解耦 `src/dictionary.js` 与 `src/dom-translator.js`，前置 `O(1)` 哈希查找、`DYNAMIC_PREFIX_BUCKETS` 首词分桶（`736` 首词 + `85` 通配）、单周期 O(1) 祖先位图剪枝（零 `querySelector`、路由 `requestIdleCallback` 防抖）、`WeakMap` 文本/属性双记忆化与 `longMissCache`、ASCII 纯中文短路、`queueMicrotask` 帧聚合与 `118` 词 `coreWords` 防夹生守卫。 |
| **安全与轻量打包** | 约 `10.77 MiB` 官方瘦身规格 | 控制中心强制绑定 `127.0.0.1` + 一次性 CSRF 鉴权，支持系统代理/环境变量 HTTP `CONNECT` 端到端 TLS 隧道、Markdown 更新说明渲染、Material 3 二态主题、补丁/脚本更新解耦与 `--auto-restore --fetch-remote` 云端拉取（含 Windows `.bat` 与 JS 双端原包防误判守卫）；流式局部 ASAR 检测 + 按文件批处理注入 I/O；`212/212` `dist/*.js` 与 `378/378` 解包精确对齐。 |
| **自动化质量门禁** | `94/94` 组 TDD + 三端 CI | 覆盖长对话零回流、设置页切换调用预算、AI 正文隔离与放行边界、`v2.43.0` 全量 P0/P1 用户内容护盾、半译碰撞与媒体 `aria-label` 防回退、官方 `zh-CN` 7,418 条零误改幂等、macOS 免改包与原生启动器生命周期、组合句与无障碍标签、代理隧道、云端恢复与主进程沙盒、AST 语法门禁、纯语料导出与 Windows 无 Node 离线桥接验证。 |

---

## 常用命令行参数

`localize.js` 支持直接通过参数进行静默操作，适合自动化脚本或开发者快速调用：

```bash
# 立即执行汉化并静默退出（不启动 Web 界面）
node localize.js --now

# 官方更新后自动检查并恢复汉化（默认纯离线，版本不兼容时自动拦截，退出码 2）
node localize.js --auto-restore

# 官方更新后自动恢复；本地无匹配版本时按需查询并 SHA-256 校验云端匹配 Release（未适配/校验失败/离线仍以退出码 2 拦截）
node localize.js --auto-restore --fetch-remote

# 查看安装路径、客户端版本、汉化状态与可用补丁
node localize.js --check-status

# 仅对已解包的 extracted 目录注入汉化文本（开发者调试用）
node localize.js --apply-only
```

> **参数白名单**：`localize.js` 接受上述参数（`--fetch-remote` 须配合 `--auto-restore` 使用）及 macOS 的 `--launch-signed`。传入其它参数（包括旧版文档里曾出现、但从未实现的 `--restore`、`--extract-only`、`--pack-only`）或单独传入 `--fetch-remote` 会立即报错并以退出码 `1` 结束，不会再静默启动 Web 面板。

---

## 开发者文档 (Developer Documentation)

本项目并非单纯的文本查找替换脚本，而是在 Electron 原生渲染管线与 React 虚拟 DOM 调度层之间构建的一套高韧性、高吞吐的工业级本地化引擎。

```text
[ 模块化构建层: src/ ]
  • src/dictionary.js (7,067 零重复词典 + 118 实词库)
  • src/dom-translator.js (821 组首词分桶动态规则 + O(1) 祖先位图实时引擎)
  • src/build-injection.js & localize.js (按文件批处理注入 I/O 与载荷校验)
  • src/http-security.js & src/backup-utils.js (127.0.0.1 鉴权与流式局部 ASAR 双轨校验)
        │
        ▼
[ Antigravity 启动 ]
        │
        ├─► [ 原生层: dist/menu.js & updater.js ] ──► 本地化原生菜单栏与更新状态机
        ├─► [ 原生层: dist/tray.js & ipcHandlers.js ] ──► 本地化系统托盘与全量右键菜单
        ├─► [ 原生层: dist/remote/* & dist/computer/* ] ──► Remote SSH 生命周期与 Computer Use HUD
        │
        └─► [ Web 容器: dist/preload.js & wizardPreload.js ]
                    │
                    ▼
        [ DOM_TRANSLATOR_INJECTION 核心引擎 ]
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
  [ 算力层: 分桶哈希与多级缓存 ]   [ 调度层: 微任务与剪枝 ]
  • Map O(1) 索引 + 首词分桶归并   • 100% 实词命中防夹生守卫
  • ASCII 短路 + LRU / longMiss    • DOM 树祖先剪枝 (消灭 O(N^2) 嵌套递归)
  • WeakMap 文本/属性双记忆化      • queueMicrotask 高保真帧聚合调度
        │                       │
        └───────────┬───────────┘
                    │
        ┌───────────┴───────────────────────┐
        ▼                                   ▼
  [ 绝对物理免疫沙盒 ]                 [ 生命周期自愈与防毒化 ]
  • Monaco / 10 类文件目录名隔离       • 叶子 TextNode 改写保护 React Fiber
  • INPUT / TEXTAREA 与 AI 正文免疫    • React 多节点原位合句与切片自愈
  • 思考链与 HTML 产物评论隔离         • 原生置顶侧栏兼容与菜单兄弟节点防毒化
```

完整架构设计、底层算力算法、50,000 次压测基准数据与工程工艺详见 [docs/](docs/)：

| 文档 | 语言 | 核心技术要点 |
| :--- | :--- | :--- |
| [architecture.md](docs/architecture.md) | 中文 | 基础算力层重构 ($O(1)$ Map 哈希、821 规则首词分桶与 `WeakMap` / `longMissCache` 多级缓存)、DOM 调度层优化 (联合流式正则、单周期 O(1) 祖先位图剪枝、零 `querySelector` 与路由防抖)、菜单兄弟节点防毒化与 React 切片拼合、P0/P1 深度用户内容护盾、流式局部 ASAR 检测、批处理注入 I/O、零依赖系统代理 HTTP `CONNECT` 隧道、Markdown 内嵌组件放行、官方 `enable-i18n` 共存哨兵与控制中心增量轮询 |
| [architecture.en.md](docs/architecture.en.md) | English | Deep engineering breakdown: $O(1)$ precompiled Map lookups, 821-rule first-token bucketing, `WeakMap` & `longMissCache` multi-tier caching, per-pass O(1) ancestor-bitmask pruning & zero-`querySelector` route debounce, sibling-stack anti-poisoning, P0/P1 deep user-content shields, streaming ASAR detection, batched injection I/O, zero-dependency system proxy HTTP `CONNECT` tunneling, Markdown widget chrome carve-outs, official `enable-i18n` coexistence sentinels, and incremental log polling |
| [native-zh-cn-verification.md](docs/native-zh-cn-verification.md) | 中文 | 复测内置简中词典加载、英文回退与社区翻译兼容性（#182） |

---

## 版本更新日志 (Changelog)

以下仅展示近期主要版本摘要；`v2.34.0` 及更早历史版本的完整更新记录与底层演进细节，请参阅 [CHANGELOG.md](CHANGELOG.md)（英文版见 [CHANGELOG.en.md](CHANGELOG.en.md)）：

- **[v2.43.1](CHANGELOG.md#v2431-2026-12-24)** (2026-12-24)：零差异快速适配官方 `v2.43.1` 热修版（核验官方通过 `v7e`/`t7e` 修复了 #203 定位的老用户冷启动中文菜单竞态死锁，但 `enable-i18n` 仍处于服务端 Mendel 灰度阶段，未命中灰度的账户仍需社区补丁；除 `package.json` 升至 `2.43.1` 外，全部 `212/212` `dist/*.js`、`378/378` unpacked 与 `7,577` 条官方词库零差异，Fuses `101100011` 保持放行；`7,067` 词条、`821` 规则、`10.77 MiB`、94/94 ALL GREEN）。
- **[v2.43.0](CHANGELOG.md#v2430-2026-12-23)** (2026-12-23)：全面适配官方 `v2.43.0`（核验官方 `zh-CN.json` 达 `97.90%` / `7,418/7,577` 但 `enable-i18n` 仍受服务端灰度门控，同步 `1,204` 条目含 `212/212` `dist/*.js`、`+1` `hubWindowSpace.js` 与 `378/378` unpacked，Fuses `101100011` 保持放行），整合 PR #194（`@mojingjing-git`）、PR #195（`@renayorha`）、PR #196（`@Violet-Evergarden1041`）与 PR #198/#199（`@zzj2004`），补齐重写版引导弹窗、原生记忆、回复语言、通知角标配色、自定义扩展市场、本机桥接、媒体/CSV/PDF 查看器与剪贴板授权弹窗，修复 4 类半译碰撞与 7 项媒体 `aria-label` 陷阱并全面加固 P0/P1 DOM 用户内容护盾及 Windows `.bat` 原包防误判校验（`7,067` 词条、`821` 规则、`10.77 MiB`、94/94 ALL GREEN）。
- **[v2.42.0](CHANGELOG.md#v2420-2026-12-18)** (2026-12-18)：全面适配官方 `v2.42.0`（核验官方 30 语言包 / `zh-CN.json` 95.79% 但 `enable-i18n` 仍受门控，同步 `211/211` `dist/*.js` 与 `378/378` unpacked，0 跳过），覆盖计算机操作、远程控制配对、原生音频听写、插件组合包自动更新、暂停环境恢复与 Token 费用摘要，新增 9 项用户内容护盾并清零 5 类半译碰撞，整合 PR #183（`@jchen0102` 内置中文复测指南）、PR #186 & PR #187（`@zzj2004` 自动恢复原包拦截、空属性代码区/WSL 发行版保护与无障碍补全）及 PR #192（`@renayorha` 自动化日期/Command-ID 原生菜单与用户命名保护）（`6,887` 词条、`815` 规则、`10.25 MiB`、92/92 ALL GREEN）。
- **[v2.41.2](CHANGELOG.md#v2412-2026-12-17)** (2026-12-17)：同步适配官方 `v2.41.2`（核验官方 `enable-i18n` 仍未开放语言切换入口，主进程 `202/202` 与 `378/378` unpacked 精确对齐、0 跳过），整合 PR #176（`@renayorha`，侧栏相对时间/表格弹窗/自动化文案与自定义名称保护）、Issue #178 设置页切换 `24.7x` 性能优化（单周期 O(1) 祖先位图剪枝、零 `querySelector`、`requestIdleCallback` 路由防抖，增量切换 `144.97 -> 5.88 ms`）、PR #179 & PR #180（`@jchen0102`，macOS 免改包失败防误杀会话 + 可选原生一键中文启动器 `Antigravity 中文版.app`），并补齐侧栏 `· This computer -> · 本机` 放行、顶栏内置 `Apps -> 应用` 及剩余原生 UI 词条（`6,742` 词条、`808` 规则、`9.59 MiB`、92/92 全绿）。
- **[v2.41.1](CHANGELOG.md#v2411-2026-12-15)** (2026-12-15)：全面适配官方 `v2.41.1`（关闭 Issue #171、#154、#160、#165，热修复 Issue #178），整合 PR #170（`@zzj2004`，`chrome-devtools-mcp` `378/378` 解包对齐）、PR #161（`@pingshengyanyuren-a11y`，`--auto-restore --fetch-remote` 显式云端拉取）、PR #162、PR #159（`@Muzhen2000`）/ PR #158 & PR #176（`@renayorha`）及精选吸收 PR #169（`@Justin-Mai`）；同步 `202` 个主进程模块与 2 条新断连详情、macOS `--launch-signed` 探测/加载重试与脱敏诊断日志；补齐手动方案/配额刷新、概览浏览器入口、内联交互组件 `Add to Chat`、本地二进制/Office `Reveal`、上传限额与 Google Drive 弹窗、MCP 商店组织白名单徽章、侧栏相对时间/表格弹窗及云自动化凭据过期，新增 `[data-markdown-root]` 官方控件精准放行与 `v2.41.1` 用户内容护盾，验证与官方 `enable-i18n`（`zh-CN.json` 6,299 条）零破坏共存并加固 8 项中文哨兵；引入单周期 O(1) 祖先位图剪枝、零 `querySelector` 与路由防抖彻底根治设置页切换卡顿（增量切换 `144.97 -> 5.88 ms`，提速 `24.7x`；`6,737` 词条、`807` 规则、`9.59 MiB`、91/91 全绿）。
- **[v2.40.0](CHANGELOG.md#v2400-2026-12-12)** (2026-12-12)：全面适配官方 `v2.40.0` 大版本并整合 PR #139（`@Justin-Mai`）、PR #153（`@liominsb`）与精选 PR #156（`@renayorha`）——适配主进程 `customWindowControls.js` / `BODY_BUTTON_LABELS` / `SERVER_TOO_OLD` 重构，补齐模式化模型选择器、工作区/本地 Chrome 实时浏览器、项目邀请、插件同步、排队/回退与 10 项新用户内容防误译护盾，修复 `artifact-review-popup` 复数残余 `s`，叠加流式局部 ASAR 检测、`769` 规则首词分桶（长文 `4.24x` 提速）与控制中心补丁/脚本更新解耦（`6,358` 词条、`9.28 MiB`、88/88 全绿）。
- **[v2.39.0](CHANGELOG.md#v2390-2026-12-08)** (2026-12-08)：全面适配官方 `v2.39.0` 大版本并整合 PR #136/#137/#143/#144（`@liominsb`），修复主进程 3 处托盘锚点与 `icon.ico` 外置打包、退役旧侧栏拖拽劫持并修复 `N% used` / 5 小时限流 / 菜单组合句误拼等回归，新增 10 类文件目录名与新界面防误译保护、Settings Search 通用面包屑与中文联想胶囊、Material 3 纯二态控制中心及全量新界面词条（`6,226` 词条、`8.84 MiB`、87/87 全绿）。
- **[v2.38.0.1](CHANGELOG.md#v23801-2026-12-06)** (2026-12-06)：整合 PR #127~#135（`@12cjn` / `@yanhualengleng` / `@angel12538` / `@renayorha`），修正上下文窗口 `Free -> 剩余` 与 `Orchestrator Model -> 编排器模型`，补齐引导页、扩展市场、MCP 搜索空态防误翻与会话无障碍标签，新增 `npm run build:ready`（`5,895` 词条、`8.56 MiB`、84/84 全绿）。
- **[v2.38.0](CHANGELOG.md#v2380-2026-12-04)** (2026-12-04)：同步官方 `v2.38.0` 大版本（精选吸收 PR #122/#123），完整适配 Chrome Cookie 导入、Windows 原生 Computer Use 托盘与敏感操作确认、Gemini API 密钥、备用配额重置与工作区信任（`5,806` 词条、79/79 全绿）。
- **[v2.37.0](CHANGELOG.md#v2370-2026-12-01)** (2026-12-01)：同步官方 `v2.37.0` 大版本与 Issue #110 修复，适配 `MCP App` 隔离视图、模型套餐锁定升级提示、远程自动化卡片与表情回应详情（`5,409` 词条、74/74 全绿）。
- **[v2.36.0.1](CHANGELOG.md#v23601-2026-11-30)** (2026-11-30)：整合 PR #101/#102/#103/#107 实现全库术语统一、额度耗尽新句式与 Swarm 侧栏补全，新增纯 MIT 语料导出 `npm run export:i18n`（`5,363` 词条、73/73 全绿）。
- **[v2.36.0](CHANGELOG.md#v2360-2026-11-28)** (2026-11-28)：同步官方 `v2.36.0` 大版本（PR #92/#93/#94/#96/#98），新增 Git Worktree 对话派生、环境变量与网络密钥、Feed 动态流与会话线程（`5,282` 词条、70/70 全绿）。
- **[v2.35.2](CHANGELOG.md#v2352-2026-11-26)** (2026-11-26) / **[v2.35.1](CHANGELOG.md#v2351-2026-11-25)** (2026-11-25) / **[v2.35.0](CHANGELOG.md#v2350-2026-11-24)** (2026-11-24)：建立 AI 回复 Markdown 正文与行内代码物理隔离防线，适配 `Inbox Mode`、插件权限、多语言听写与离线一键还原英文原版。

> 查看全部历史版本与详细技术变更：[完整更新日志 (CHANGELOG.md)](CHANGELOG.md)

---

## 常见问题与排错 (FAQ)

### Q1: 运行汉化后，启动应用提示找不到文件或报错？
请检查是否在 Antigravity 尚未完全关闭的情况下执行了打包。Antigravity 的 Go 语言后端进程（`language_server.exe`）可能在后台占用文件句柄。  
解决办法：在任务管理器中确保 `Antigravity.exe` 及相关进程已完全退出，然后重新运行 `node localize.js --now`。

### Q2: 官方推送新版本后，汉化失效了怎么办？
官方推送更新后会静默覆盖 `app.asar`。只需在更新完成后重新执行一次汉化命令即可：
```bash
node localize.js --now
```
脚本会自动备份新的官方 `app.asar` 并重新注入最新的深度汉化补丁。或者直接下载最新 Release 预制的 `app.asar` 进行覆盖。

### Q3: 如何完全卸载汉化、恢复官方原版？
在控制中心点击“还原英文原版”；也可以直接用此前备份的官方原版覆盖当前文件——`app.asar.bak` 与 `app.asar` 位于同一个 `Resources` 目录，把 `.bak` 复制过去改名为 `app.asar` 即可。

> 覆盖前请确认 Antigravity 已完全退出，否则文件可能被占用而复制失败；同时建议保留一份 `app.asar.bak`，以便下次重新汉化。

### Q4: 源码包中自带的 app.asar.ready 会导致仓库体积无限膨胀吗？
不会。终端用户下载的 Release 资产包或网页 "Download ZIP" 仅包含单版本快照（`v2.43.1` 约 `10.77 MiB`），零历史冗余包。对于通过 `git clone` 参与贡献的开发者，推荐使用浅克隆（Shallow Clone）：
```bash
git clone --depth=1 https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization.git
```
更多关于工程权衡、历史修剪与云端动态按需拉取的架构演进设计，请参阅 [架构与工程文档：二进制资产维护策略](docs/architecture.md#七版本分发与二进制资产维护策略-binary-assets--repository-maintenance-strategy)。

---

## 8,000+ Stars 八千星毕业里程碑与 Star 增长趋势

> **2026 年 12 月 23 日 21:16（北京时间）**：项目正式突破 **8,000 Stars**，并在两天后的 **2026 年 12 月 25 日圣诞节** 随着 Google Antigravity 官方 30 种原生界面语言全量上线，以 **`8,157` Stars / `551K+` 累计下载 / 47 个版本** 圆满完成历史使命！自 2026-05-25 第 1 颗星起航、11 月 16 日突破千星并迁入开源社区组织 **[`antigravity-cn-community`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)** 联合运营后，社区一路跨越 2K（8.67 天）、3K（46.5 小时）、4K（3.88 天）、5K（5.97 天）、6K（3.78 天）、7K（5.49 天），最终历时 **7.20 天（172.9 小时）** 站上 8K 毕业新高度。感谢每一位点星、提 PR 与反馈问题的社区伙伴，归档前欢迎前往 [#208 毕业打卡楼](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208) 或 [Discussions 社区讨论区](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/discussions) 留下纪念！

![Antigravity-Chinese-Localization 8,000+ Stars 八千星毕业里程碑历史增长曲线](docs/star_history_light.png)

> 矢量图表存档：[docs/star_history_light.svg](docs/star_history_light.svg) · 全量时间戳数据：[docs/stargazers.json](docs/stargazers.json)

---

## 贡献者与开源协作

| 贡献者 | 角色与主要贡献 |
| :--- | :--- |
| [liominsb](https://github.com/liominsb) | 原项目创作者，搭建 Electron asar 注入与 Web 控制中心基础架构，推动社区组织联合运营，贡献 Material 3 控制中心重构、GitHub API 限流降级、二态跟随系统主题、10 类文件/目录名全界面防误译保护，以及控制中心补丁/脚本更新分离与 UI 状态一致性修复（PR #136/#137/#143/#144/#153） |
| [LAN-TINA-WS](https://github.com/LAN-TINA-WS) | 组织化联合维护者，主导 `v2.12.0`–`v2.43.1` 全部 45 个正式版本深度重构与持续适配发布、算力与 DOM 调度飞跃优化（168 万次/秒）、`src/` 模块化安全加固、全量词库扩充及 #203 官方冷启动竞态死锁技术通告 |
| [Justin-Mai](https://github.com/Justin-Mai) | 2.0 汉化控制中心架构升级、多用户/自定义路径、心跳自愈与防劫持、`v2.35.1` / `v2.35.2` / `v2.36.0` / `v2.40.1` Web UI 漏译与半译规则补齐、AI 对话正文 Markdown 物理隔离、额度耗尽新句式规则，以及 ASAR 流式局部检测、批处理注入 I/O、翻译引擎动态规则首词分桶与控制中心增量日志轮询优化（PR #82/#90/#96/#107/#139/#169） |
| [songxitao](https://github.com/songxitao) | 2.10.0+ 深度适配、三层 DOM 物理隔离防护、Markdown 与代码区防污染、全套 TDD 自动化测试套件构建 |
| [angel12538](https://github.com/angel12538) | 首页动态问候语、第三方模型公告与下线日期规则、权限审批标题全家族、AI 点数/配额提示、智能体错误卡片组合句及首次启动引导与账户停用页补齐（PR #74/#77/#79/#86/#132） |
| [12cjn](https://github.com/12cjn) | 首页任务建议卡片、扩展市场描述、云端账户数据与媒体无障碍标签、`npm run build:ready` 一键复现打包、MCP 搜索空态防误翻及会话导航无障碍计数（PR #69/#127/#128/#129/#134/#135） |
| [renayorha](https://github.com/renayorha) | `v2.38.0` ~ `v2.43.0` 设置搜索中文改搜精修、24 小时制自动化日程、Command-ID 原生菜单、剪贴板权限弹窗、原生记忆/自定义扩展市场及海量高价值界面词条与作用域护盾贡献（PR #133/#156/#158/#176/#192/#195） |
| [pingshengyanyuren-a11y](https://github.com/pingshengyanyuren-a11y) | `--auto-restore --fetch-remote` 显式云端匹配 Release 拉取闭环与回归测试套件（PR #161 / Issue #154） |
| [zzj2004](https://github.com/zzj2004) | 修复 `packAsar()` 外置目录规则（PR #170）、自动恢复与 Windows 批处理原包防误判守卫、空属性代码区/WSL 发行版保护及通知角标/上下文悬浮卡护盾（PR #186/#187/#198/#199） |
| [jchen0102](https://github.com/jchen0102) | macOS 免改包失败保留会话（PR #179）、原生一键中文启动器 `Antigravity 中文版.app`（PR #180）及内置简中复测指南（PR #183） |
| [Violet-Evergarden1041](https://github.com/Violet-Evergarden1041) | `v2.43.0` 媒体预览、颜色选择器、分支问题删除及身份验证动态文案补全（PR #196） |
| [Muzhen2000](https://github.com/Muzhen2000) | macOS `v2.40.0+` `--launch-signed` 免改包模式 `http://127.0.0.1` 协议适配修复（PR #159） |
| [yanhualengleng](https://github.com/yanhualengleng) | 历史模型原名保护、`default.zip` 离线测试依赖补全及 Windows `resources` 目录大小写修复（PR #130） |
| [jigongke](https://github.com/jigongke) | `v2.38.0` 原生托盘菜单与系统通知补译（PR #122） |
| [Sierror0908](https://github.com/Sierror0908) | `v2.38.0` 主进程适配、`section-team-agents` 拖拽排除及大量新界面文案补齐（PR #123） |
| [LeeAstra](https://github.com/LeeAstra) | 统一 Windows 检出与注入链路的纯 LF 行尾规范（PR #114） |
| [wpp8055-source](https://github.com/wpp8055-source) | `v2.37.0` MCP App 视图与界面漏译排查反馈（Issue #110） |
| [Speechlessmanbilibili](https://github.com/Speechlessmanbilibili) | `v2.36.0` 语音通话摘要误译修正及全库「产物 / 账户 / 沙盒」术语口径统一与回归守卫测试（PR #101） |
| [yangx378](https://github.com/yangx378) | `v2.36.0` 实机验收高频 UI 词条精选补充及 `Turbo` 权限档位「无限制」安全译法指正（PR #102/#103） |
| [Jzhiyshen](https://github.com/Jzhiyshen) | 消除超长对话下 `innerText` 同步回流与嵌套遍历卡死，规范 `plugin://` 子框架注入结束边界（PR #92） |
| [mojingjing-git](https://github.com/mojingjing-git) | 2.26.0 ~ 2.29.0 及 2.43.0 多轮官方大版本适配、`v2.36.0` / `v2.43.0` 社区高价值词条补充及版本校验修复（PR #98/#194） |
| [UncleLiu-0306](https://github.com/UncleLiu-0306) | 智能体安全安装版本强校验门禁、macOS 签名风险前置指引及 macOS 重签方案探索（PR #76） |
| [mutezebra](https://github.com/mutezebra) | macOS 双击「一键更新汉化.command」离线恢复启动器及自动恢复版本校验安全加固 |
| [omsd512-W](https://github.com/omsd512-W) | 左侧项目栏、项目选择器、下拉列表及移动菜单的项目名防误翻保护与新建项目/SSH 补漏（PR #70/#93/#94） |
| [dsasanim4-source](https://github.com/dsasanim4-source) | `v2.34.0` 高频遗漏界面文案、云端凭据与站点数据规则补全（PR #71） |
| [501Ranger](https://github.com/501Ranger) | Linux / Ubuntu 平台适配及低版本 Node.js 兼容性支持 |
| [shixiaogaoya](https://github.com/shixiaogaoya) | 早期词典扩充及重复注入崩溃问题修复 |

### 其他 PR 提案伙伴

感谢同样为本项目提交 Pull Request、分享实现思路与改进提案的社区伙伴（按提交与字母序排列）：

[polang233](https://github.com/polang233) · [Liu8Can](https://github.com/Liu8Can) · [CJstate](https://github.com/CJstate) · [Dlinsheng](https://github.com/Dlinsheng) · [vision970904-ux](https://github.com/vision970904-ux) · [wyun100](https://github.com/wyun100) · [xxz007](https://github.com/xxz007) · [YUE546](https://github.com/YUE546)

### Issue 反馈与排障贡献者

感谢每一位在 7 个月迭代周期中第一时间发现问题、截图反馈、协助验证版本的社区伙伴（已与上方名单去重，总计 90 位社区贡献者与反馈者全部收录）：

[ocean-zhc](https://github.com/ocean-zhc) · [montsilvan](https://github.com/montsilvan) · [painkiller2049](https://github.com/painkiller2049) · [AoyeCC](https://github.com/AoyeCC) · [dafengyu](https://github.com/dafengyu) · [leesocool](https://github.com/leesocool) · [markx520](https://github.com/markx520) · [Sirliangs](https://github.com/Sirliangs) · [13363105376](https://github.com/13363105376) · [2580m](https://github.com/2580m) · [2751674866](https://github.com/2751674866) · [2770578984-ai](https://github.com/2770578984-ai) · [999222428](https://github.com/999222428) · [AltairShmily](https://github.com/AltairShmily) · [AomiRaku](https://github.com/AomiRaku) · [buhuishuajidexiaobai](https://github.com/buhuishuajidexiaobai) · [caijunzi](https://github.com/caijunzi) · [cooldevin](https://github.com/cooldevin) · [cvdevlion](https://github.com/cvdevlion) · [DuskLights](https://github.com/DuskLights) · [fpennedleinka91prc-gif](https://github.com/fpennedleinka91prc-gif) · [GengruiZhu](https://github.com/GengruiZhu) · [gide6597](https://github.com/gide6597) · [GoodWay0223](https://github.com/GoodWay0223) · [hhcongs](https://github.com/hhcongs) · [lpubcat](https://github.com/lpubcat) · [MakamakaO](https://github.com/MakamakaO) · [MediCloudHealthTeam](https://github.com/MediCloudHealthTeam) · [Miafetta](https://github.com/Miafetta) · [MIKA2233](https://github.com/MIKA2233) · [mingjack392-ux](https://github.com/mingjack392-ux) · [MmderRS](https://github.com/MmderRS) · [MoBenw](https://github.com/MoBenw) · [neowukong](https://github.com/neowukong) · [NightStreeetWalk](https://github.com/NightStreeetWalk) · [olo12119](https://github.com/olo12119) · [Ranco7](https://github.com/Ranco7) · [Respect08](https://github.com/Respect08) · [sakurakurohazero-commits](https://github.com/sakurakurohazero-commits) · [san780020-lab](https://github.com/san780020-lab) · [spdw666](https://github.com/spdw666) · [su6](https://github.com/su6) · [tianyuanwang989-prog](https://github.com/tianyuanwang989-prog) · [tomokamiyazaki311](https://github.com/tomokamiyazaki311) · [TQloveXue](https://github.com/TQloveXue) · [wii-me](https://github.com/wii-me) · [wjyxiaojiu-del](https://github.com/wjyxiaojiu-del) · [YangAns](https://github.com/YangAns) · [yeli008](https://github.com/yeli008) · [yvfubp](https://github.com/yvfubp) · [Z-W-Y](https://github.com/Z-W-Y) · [Zhanghy999](https://github.com/Zhanghy999) · [zmq2911-netizen](https://github.com/zmq2911-netizen) · [zoonx1n](https://github.com/zoonx1n) · [ZYar-er](https://github.com/ZYar-er)

### 特别致谢

- 感谢 **Google Antigravity 团队**及 [lizzij](https://github.com/lizzij)（Eliza Huang / [@eliza_huang](https://x.com/eliza_huang)）倾听中文社区声音、快速修复 `v2.43.1` 冷启动语言菜单问题并在圣诞节正式推出 30 种原生界面语言，以及对中文开源社区工作的公开认可。
- 感谢中文开源社区的同行伙伴（包括细致整理术语的社区项目）、在 Issue 与 Discussions 评论区热心参与讨论测包的每一位朋友，以及为本项目点下 **8,150+ Stars** 的所有用户！

- **仓库状态**：本仓库将于 **2026 年 12 月 31 日** 正式归档（Archived）为只读纪念馆，不再受理新的翻译适配 PR；归档前欢迎前往 [#208](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/208) 打卡留念！

---

## 开源许可

本项目采用 [MIT License](LICENSE) 许可协议。
