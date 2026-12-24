# Antigravity 本地化引擎架构与深度工程文档 (Architecture & Engineering)

本文档面向对 Antigravity-Chinese-Localization 内部实现原理感兴趣的开发者，详细剖析本补丁在 Electron 原生层、Web 容器层、DOM 调度层以及底层算力优化方面的工业级设计。

---

## 一、系统全景架构拓扑

```text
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
  • Map O(1) + 821 规则首词分桶    • 联合词边界流式正则 (CORE_WORDS_UNION_REGEX)
  • ASCII 短路 + LRU / longMiss    • 单周期 O(1) 祖先位图剪枝 + 零 querySelector
  • WeakMap 文本/属性双记忆化      • queueMicrotask 帧聚合 + 路由空闲防抖
        │                       │
        └───────────┬───────────┘
                    │
        ┌───────────┴───────────────────────┐
        ▼                                   ▼
  [ 绝对物理免疫沙盒 ]                 [ 生命周期自愈与防毒化 ]
  • Monaco / 10 类文件目录名隔离       • Ctrl + R 重载生命周期与占位节点保护
  • INPUT / TEXTAREA 与 AI 正文免疫    • React 多节点原位合句与切片自愈
  • 控制中心增量轮询与流式 ASAR 检测    • 菜单兄弟节点防毒化与原生置顶侧栏兼容
```

---

## 二、基础算力层重构 (Computational Layer)

在复杂的 AI 工作台交互中，单次页面重绘可能涉及数千个 DOM 文本节点。若汉化引擎开销过大，将直接抢占浏览器渲染主线程，造成掉帧与卡顿。

### 1. 预编译 Map 哈希索引
- **传统实现痛点**：社区旧版在主字典未直接命中时，通过 `for...in` 循环遍历全字典（早期 1,300+ 项，现已扩充至 `7,067` 项）进行小写不区分大小写匹配，导致单次查表算法复杂度退化为 $O(N)$；
- **重构方案**：在引擎初始化阶段建立 `lowerDictionary = new Map()`，将全量零重复词典预编译入哈希表。查找时通过 `dictionary[core] || lowerDictionary.get(core.toLowerCase())` 瞬间获取译文，算法复杂度强制收敛为标准的 $O(1)$。

### 2. ASCII 纯中文极速短路 (Fast Short-Circuit)
- **原理分析**：界面在初次渲染完成后，90% 以上的可见 DOM 节点已经是中文、符号或纯数字，根本不需要反复进入分词管道；
- **优化实现**：在 `translateString` 的入口处增设微秒级短路断言：
  ```javascript
  if (!/[a-zA-Z]/.test(trimmed)) {
    return text;
  }
  ```
  该检查仅消耗极微小的 CPU 周期，使绝大多数已翻译内容在 0 运算开销下瞬间返回。

### 3. WeakMap 文本/属性双记忆化与多级缓存体系
- **文本节点值记忆化 (`translatedNodes`)**：由早期 `WeakSet` 升级为 `translatedNodes = new WeakMap()`，记录 `node -> 上次处理后的 nodeValue`。窗口重新聚焦或父容器重绘时，未变化的文本节点与英文长段落直接短路跳过；一旦 React 原位改写 `nodeValue`，值不匹配即自动重新翻译，既省去冗余遍历又杜绝骨架屏占位符被提前锁死。
- **元素属性记忆化 (`translatedAttrs`)**：PR #139 新增 `translatedAttrs = new WeakMap()`，缓存元素 `aria-label` / `title` / `placeholder` 的最近属性值，避免高频重绘时反复进入属性翻译管线。
- **有界字符串缓存与长文未命中缓存 (`stringCache` & `longMissCache`)**：
  - `stringCache`：最多保留 `8,000` 条（`MAX_STRING_CACHE`）热点翻译与短文未命中结果（长度上限 `512` 字符），超限按最旧访问淘汰；
  - `longMissCache`：针对 `513 ~ 4,096` 字符的未命中英文长段落，以 FNV-1a-32 摘要存入 `256` 槽位有界 `Set`，避免超长对话内容反复穿过全量动态规则管线。

### 4. 动态规则首词分桶与严格顺序归并 (`DYNAMIC_PREFIX_BUCKETS`, PR #139)
- **顺序扫描痛点**：随着官方版本持续迭代，动态模板规则已增长至 **`821` 条**；若对每段未命中英文逐条串行执行 `.test()` 与 `.replace()`，既会触发数百次无效正则扫描，也会在命中时重复跑两遍正则。
- **首词索引 + 双指针原序归并**：引擎在初始化时将 `DYNAMIC_RULES`（`821` 条）编译为两张索引结构：
  - `DYNAMIC_PREFIX_BUCKETS`：提取首词/前缀特征覆盖 **`736` 条**规则，查询时仅取出当前文本首词对应的候选桶；
  - `DYNAMIC_WILDCARD_RULES`：收容 **`85` 条**跨前缀通配规则；
  - 执行期用双指针按原始声明索引 `order` 严格归并两条有序链表，同时改为单次匹配直接构造结果，彻底消灭重复 `.test()` + `.replace()` 双正则执行，在保持与原串行语义 100% 等价（12,102 组样本校验 **`0` 差异**）的前提下大幅裁剪候选集。

### 5. 算力压测基准数据 (Benchmark)
- **核心引擎 50,000 次混合文本压测**（纯中文、英文单词、长句、未命中词及数字符号）：
  - **旧版全遍历耗时**：`1,982.59 ms`
  - **重构后耗时**：**`29.70 ms`**（总延迟下降 **98.5%**）
  - **单次调用平均耗时**：**0.59 微秒**
  - **瞬时文本吞吐量**：**168 万次/秒**
- **PR #139 动态规则首词分桶长文压测**（2,000 条未命中英文长文本）：
  - 相比串行全量扫描实测提速 **`4.24x`**，全量 12,102 组样本输出字节级零差异。
- **Issue #178 设置（Settings）页切换压测**（775 节点设置面板 + 侧栏，20 次切换均值）：
  - **单次增量切换**：`144.97 ms` 降至 **`5.88 ms`**（提速 **`24.7x`**，远低于 60Hz 单帧 `16.6 ms` 预算）；
  - **全量切换（panel + scan）**：`279.59 ms` 降至 **`14.96 ms`**（提速 **`18.7x`**）；
  - **DOM 桥接调用**：`getAttribute` `634,339 -> 18,243`（**-97.1%**），`closest` `17,224 -> 51`（**-99.7%**），`querySelector` `17,036 -> 0`（**-100%**），`matches` `236,907 -> 409`（**-99.8%**）。

---

## 三、DOM 调度层与高帧率保障 (DOM Scheduling)

### 1. 单次流式联合正则扫描 (CORE_WORDS_UNION_REGEX)
- **循环正则痛点**：短语分词若采用 `for` 循环遍历百余个独立单正则，长文本需要经历上百次 `.test()` 与 `.replace()` 字符串拷贝；
- **联合编译与零冗余守卫**：
  在启动时将去重后的 `118` 个核心词（`coreWords`，已通过回归测试锁死与 `dictionary` 无同键同值冗余）按长度降序拼接为单一联合词边界正则：
  ```javascript
  const escapedKeys = Object.keys(coreWords).sort((a, b) => b.length - a.length);
  const CORE_WORDS_UNION_REGEX = new RegExp('\\b(' + escapedKeys.join('|') + ')\\b', 'gi');
  ```
  文本仅需经过**单次流式扫描**，在回调中基于哈希字典直接替换，分词速度直接提升 **3.1 倍**（10 万次分词耗时从 `301 ms` 降至 `98 ms`）。

### 2. DOM 树祖先包含剪枝 (Ancestor Pruning)
- **嵌套遍历放大问题**：当 React 挂载一个多层深层卡片时，外层容器被报告为 `addedNodes`，其内部的数十个子元素也被同时报告为 `addedNodes`，引发严重的 $O(N^2)$ 递归遍历浪费；
- **集合剪枝算法**：在批处理执行前对新增节点队列进行祖先过滤：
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
  若节点任意祖先已在待处理集合中，直接剔除该节点，仅对最高层的公共祖先执行单次深度扫描，实际深搜节点数减少 80% 以上。

### 3. 微任务高保真调度 (queueMicrotask)
- **rAF 节流陷阱**：在窗口失焦、最小化、或者刚刚按下 `Ctrl + R` 重载的瞬间，Chromium 会主动节流甚至挂起 `requestAnimationFrame`；
- **微任务并发合并**：采用 `queueMicrotask` 作为突变合并调度器。微任务在当前事件循环结束时即刻执行，既实现了对同一帧内多次零碎突变的合并防抖，又彻底消除了渲染延迟与掉帧。

### 4. 单周期 O(1) 祖先位图剪枝、零 `querySelector` 与路由空闲防抖 (Issue #178)
- **深层设置页回退根因**：在包含 20+ 类用户内容保护规则与深层嵌套设置卡片的页面中，若对每个元素及其子文本节点、合句扫描反复向上执行 `hasAncestorTestIdWithin` / `closest` 与 `querySelector(':scope > button[data-testid="thinking-collapsible-trigger"]')`，单次标签切换会触发数十万次 DOM 桥接调用与上万次 CSS 选择器求值，导致明显掉帧；同时点击设置标签触发 `history.pushState` 后未防抖的 `setTimeout(safeScan, 50)` 会在切页动画期间叠加同步全页重扫。
- **四级收敛方案**：
  1. **单周期 O(1) 记忆化与 21 位祖先位图（`syncPassSkipCache` / `syncPassAncCache` / `syncPassNonComposerSelfCache`）**：在 `beginSyncPass` / `endSyncPass` 内自顶向下继承每个元素的 21 位特征位图（`ancMask`）与保护深度，精准剪枝全部 `hasAncestorTestIdWithin` / `closest` 爬树，扫描结束立即销毁杜绝跨 tick React DOM 复用毒化；
  2. **零 CSS 引擎开销思考块检测（`findDirectThinkingTriggerChild`）**：按父节点在周期上下文缓存直接子级触发按钮查找，将 `querySelector` 降至 `0`；
  3. **前置类名/属性守卫与 `hasAttr` 修复**：避免无目标类名的 `<span>` 无效爬树及 `hasAttribute === false` 时的冗余 `getAttribute` 穿透；
  4. **路由/焦点兜底空闲防抖（`scheduleDeferredSafeScan`）**：合并连续路由切换并通过 `requestIdleCallback(..., { timeout: 250 })` 延后至浏览器空闲帧执行全量兜底扫描，彻底消除切页瞬时掉帧。

---

## 四、复杂生命周期与动态切片自愈 (Lifecycle & Slicing)

### 1. `Ctrl + R` 重载生命周期闭环
在 Electron 中按下 `Ctrl + R` 会清空渲染上下文重载页面。引擎通过三道防线保证重载时的 100% 稳定性：
1. **值比对自失效**：`translatedNodes` (`WeakMap`) 绑定精确 `nodeValue`，异步骨架屏一旦刷新文本即自然失效重译；
2. **突变解绑清除**：在 `MutationObserver` 捕获到 `characterData` 变动时，执行 `translatedNodes.delete(mutation.target)`，响应 React 重新赋值；
3. **多阶渐进式兜底**：在挂载初期按 `[50, 150, 400, 1000, 2500]` 毫秒阶梯执行增量扫描，捕获晚到达的异步数据。

### 2. React 动态切片拼接自愈
在 React JSX 语法中，数值变量或局部强调（如 `{val}% of the budget...` 或在 `the Agent in` 之后插入样式标签）会导致一段语义在物理 DOM 树中被拆分成两个甚至多个兄弟 TextNode。
引擎针对切片特征构建了切片级前置拦截规则：
- 前半截：`Plugins are packaged collections of skills and MCPs to help the Agent in` ➔ 拦截为 `插件是技能和 MCP 的打包集合，用于协助智能体在`
- 后半截：`Antigravity work with Google developer products...` ➔ 拦截为 `Antigravity 中协同 Google 开发者产品工作。你可以随时在设置中更改你的选择。`
两个兄弟节点在界面渲染时自然接驳，拼合后语法通顺、浑然天成。

### 3. 菜单兄弟节点防毒化与原生置顶侧栏兼容 (v2.39.0)
- **组合句锚点安全边界**：`tryCombinedSentenceTranslation` 仅在父元素包含至少 1 个非空静态 `TEXT_NODE` 时才触发锚点拼句，并显式拒绝 `menu` / `group` / `list` 等集合容器以及 `DIV` / `P` / `menuitem` / `presentation` 等块级或菜单项兄弟节点无缝拼接；同时收紧 `Version` 正则仅匹配合法版本号，彻底消除左上角菜单将 `Version 2.39.0` 与 `Check for Updates` 拼在一起后把后者永久写入 `translatedNodes` 跳过翻译的问题。
- **退役旧版侧栏拖拽坐标劫持**：官方 `v2.39.0` 已重写变高 `slotOffsets` 拖拽算法并引入 `Pinned` 置顶工作区分区，引擎同步移除旧版 `Element.prototype.getBoundingClientRect` 覆写，与原生侧栏零冲突。

---

## 五、渲染安全与物理沙盒 (Safety & Sandbox)

### 1. 代码编辑区、用户输入与 AI 正文绝对免疫
- **穿透 Shadow DOM**：递归检测目标节点直至根级；
- **全方位白名单过滤**：严格免疫 `INPUT`、`TEXTAREA`、`contenteditable`、Monaco Editor 容器及内部行、带有 `.group/user-input-step` / `[data-testid="user-message-content"]` 的用户对话气泡，以及 `CODE` / `PRE` / `KBD` / `SAMP` / `VAR` 行内代码标签；
- **AI 对话正文 `[data-markdown-root]` 物理隔离与官方内嵌控件放行（v2.41.1 升级）**：对 AI 回复正文、侧边提问回复、产物预览、`markdown-code-block-preview`、`automation-instructions-markdown` 与悬浮文档正文实施物理跳过，仅白名单放行 `toast-notification` 与 `nux-card` 两类系统 UI 提示组件；针对 `v2.41.1` 内嵌于 Markdown 中的官方交互控件，通过有界 `translateMarkdownCarvedOutSubtrees` + 阻断祖先校验精准放行 `html-selection-add-to-chat`、`html-selection-comment`、`agent-embed-open-button`、`code-block-preview-toggle`、`markdown-table-menu`、`plugin-card-fallback` 及 `chat-credential-card-action`/`scope`（内联组件 `agent-embed-iframe` 等均运行在无 `allow-same-origin` 沙盒 iframe 中完全物理隔离），同时严格跳过相邻 AI 正文、`<pre>`/`<code>`、`markdown-code-block-preview` 与 `chat-credential-card-hosts`；
- **10 类文件目录名与 `v2.39.0` ~ `v2.43.0` P0/P1 用户内容护盾（PR #144 + v2.39.0 ~ v2.43.0）**：全面隔离文件树、目录视图、路径面包屑、文件标题/标签页（含无 `data-file-uri` 裸 `file-title-name`）、FastPick 文件项、终端 CWD、HTML 产物划词评论、新版动态终端标签与底栏、自定义会话分组、分支与工作树名称、`Forked from` 父对话标题、Diff `For Turn` 原始提问、远程搜索摘要、`v2.40.0` ~ `v2.42.0` 部署名/模型基名/项目邀请/排队回退/侧栏与协调器名/上传文件名/配对码/MCP URL，`v2.43.0` 新增不限深度的 P0 深度用户内容容器（`PROTECTED_CONTENT_CONTAINER_TESTIDS`：`csv-scroll-viewport`、`pdf-text-layer`、`inline-artifact-comment-quote`、`inline-artifact-comment-body`，同时在 `.group/user-input-step` 内外放行 `inline-artifact-comment-header` 与 `inline-artifact-comment-view-all`）与 `running-subagent-title`，以及 P1 作用域护盾（`context-provider-hover-card-{link,title,description}`、`settings-fullscreen-breadcrumbs` 项目/工作区段、`mcp-app-context-group-pill`/`-item` 与浮层标题、自定义 `marketplace-*` 名称与描述、`run-command-target-badge` 环境名、`inline-audio-player`/`inline-video-player` 文件名与字幕，以及 `translateAriaActionLabel` 媒体精确查表前置守卫）；并补齐 8 项官方 `zh-CN` 哨兵，确保与官方 `chrome.i18n`（`enable-i18n`、`v2.43.0` 7,418 条中文）零破坏无损共存；
- **属性锁死**：对于输入控件的 `value` 属性，无论匹配到何种词条均绝对拒绝替换，严防篡改用户的代码与指令。

### 2. 控制中心防密码管理器篡改装甲 (Autofill Armor)
针对第三方密码管理器（1Password、Bitwarden、Edge/Chrome 密码保存插件）容易将控制中心配置面板误判为登录表单并强制覆盖保存凭据的问题：
1. **诱饵隔离**：在 DOM 顶层插入坐标位于 `-9999px` 的诱饵账号密码输入框，吸引并消耗外部密码钩子；
2. **只读保护装甲**：账户名输入框默认处于 `readonly` 状态，仅在鼠标焦点（`onfocus`）进入时解开，失焦（`onblur`）时立即重新锁死；
3. **元属性声明**：显式声明 `autocomplete="new-password"` 与 `spellcheck="false"`，彻底阻断外部脚本的恶意注入与改写。

### 3. 控制中心安全边界、增量日志轮询、状态一致性与流式 ASAR 检测 (PR #136/#137/#139/#143/#153)
- **回环鉴权与 Material 3 界面**：控制中心强制绑定 `127.0.0.1` + 进程级一次性 CSRF Token（含 `DELETE /api/release-download` 同源与活跃下载 `409` 门禁）；采用 Material 3 界面布局、GitHub API 限流降级通道与纯二态跟随系统主题。
- **补丁/脚本更新分离与 UI 状态一致性**：`/api/status` 借助 `src/backup-utils.js` 的 TOCTOU 安全有界 LRU `getAsarSha256Cached`（计算前后 `lstat` 核验并拒绝符号链接）返回 `installedSha256` / `installedReleaseTag` / `installedCacheId`，与 `/api/check-release` 的 `patchHasUpdate` / `controlCenterHasUpdate` 协同按客户端基线版本（`baseClientVersion`）隔离跨版本提示，配合被动下载对账消除刷新后状态错乱。
- **增量序号日志轮询**：`/api/logs?since=&gen=` 仅拉取增量日志条目并携带进程唯一 `logGeneration` 防止重启后序号错位，标签页失活隐藏（`visibilitychange`）时自动暂停轮询。
- **零依赖系统代理与环境变量 HTTP `CONNECT` 隧道（Issue #160）**：`src/proxy-https.js` 为 `release-manager.js` 提供自动代理发现（优先读取 `HTTPS_PROXY`/`HTTP_PROXY`/`ALL_PROXY` 并遵守 `NO_PROXY`，回落读取 Windows 注册表 `Internet Settings` 与 macOS `scutil --proxy` 且带 15 秒缓存），通过原生 `http.request({ method: 'CONNECT' })` 建立隧道后再执行 `tls.connect({ rejectUnauthorized: true })` 严格保持端到端证书校验与凭据隔离。
- **一键恢复显式云端拉取闭环（Issue #154）**：保持 `node localize.js --auto-restore` 默认纯离线行为不变，通过显式开关 `--auto-restore --fetch-remote` 复用 `release-manager.js` 导出的无 HTTP 依赖方法（`listReleases` / `downloadReleaseById` / `fetchReleaseForVersion`）自动继承上述代理隧道、403/429 网页降级、128 MB 限制、SHA-256 校验与 `withCachedFile` 二次版本核验；若云端未适配、校验异常或处于离线状态，仍严格保持退出码 `2` 安全拦截，绝不跨版本覆盖。
- **流式局部 ASAR 指纹检测**：`asar-version.js` 导出 `readAsarHeader` / `resolveAsarEntry`，`src/backup-utils.js` 的 `isLocalizedAsar` 优先按 ASAR 头部偏移精准读取 `dist/preload.js` 与 `dist/ideInstall/wizardPreload.js` 局部切片（异常时自动回退 256 KiB 滑动窗口扫描），由 `auto-restore.js` 与 `package-installer.js` 统一复用，消除全文件整包读入内存的开销。

---

## 六、打包瘦身与热升级机制 (Packaging & Upgrades)

修改汉化源码后，在仓库根目录运行：

```bash
npm run build:ready
npm test
```

构建命令从仓库的 `extracted/` 重新应用汉化，使用与控制中心相同的固定版本 ASAR 工具和外置目录规则，在版本校验通过后替换 `app.asar.ready`。提交时将变更的 `extracted/` 文件和 `app.asar.ready` 一并提交。此流程只操作仓库目录。

### 1. 官方基准瘦身原理（v2.12.0 基线 4.53 MB / v2.33.0 约 6.23 MB / v2.34.0 约 7.40 MiB / v2.35.0 约 7.56 MiB / v2.35.1 约 7.60 MiB / v2.35.2 约 7.61 MiB / v2.36.0 约 7.75 MiB / v2.37.0 约 7.89 MiB / v2.38.0 约 8.51 MiB / v2.38.0.1 约 8.56 MiB / v2.39.0 约 8.84 MiB / v2.40.0 约 9.28 MiB / v2.41.1 & v2.41.2 约 9.59 MiB / v2.42.0 约 10.25 MiB / v2.43.0 & v2.43.1 约 10.77 MiB）
官方 Antigravity 在打包时将 `chrome-devtools-mcp` 等原生依赖模块及 Windows 多分辨率 `icon.ico` 存放在 `resources/app.asar.unpacked/` 中。若重新打包时不加过滤，打包工具会将外置文件冗余压缩进 `app.asar` 导致体积大幅膨胀至 21MB+。  
本项目在重打包命令中严谨注入（PR #170 补齐 `chrome-devtools-mcp` 根目录 `LICENSE` 与 `package.json`，达成 `378/378` 精确对齐）：
```bash
npx --yes @electron/asar@3.2.18 pack "<extract_dir>" "<output_asar>" --unpack-dir "**/chrome-devtools-mcp{,/**}" --unpack "icon.ico"
```
保持外置目录解耦，使输出的 `app.asar` 物理体积严格对齐各版本的官方原生轻量基准（v2.12.0 基线 4.53 MB，v2.33.0 约 6.23 MB，v2.34.0 约 7.40 MiB，v2.35.0 约 7.56 MiB，v2.35.1 约 7.60 MiB，v2.35.2 约 7.61 MiB，v2.36.0 约 7.75 MiB，v2.37.0 约 7.89 MiB，v2.38.0 约 8.51 MiB，v2.38.0.1 约 8.56 MiB，v2.39.0 约 `8.84 MiB`，v2.40.0 约 `9.28 MiB`，v2.41.1 / v2.41.2 约 `9.59 MiB`，v2.42.0 约 `10.25 MiB`，v2.43.0 / v2.43.1 约 `10.77 MiB` / `11,288,863` 字节，含 `212/212` `dist/*.js` 与 `378/378` unpacked）。同时前端词典与运行时引擎已解耦为 `src/dictionary.js`、`src/dom-translator.js` 与 `src/build-injection.js` 模块化架构，杜绝单文件模板字符串转义腐蚀。

### 2. `injectOrUpdate` 平滑升级与按文件批处理 I/O (PR #139)
- **无损截断更新**：摒弃检测到标记即跳过的旧版逻辑，采用正确定位与截断技术，确保全新安装或跨版本热升级均能无损刷入最新引擎与词库规则：
  ```javascript
  const markerIndex = existing.indexOf('// Antigravity 2.0 Chinese Localization Engine');
  if (markerIndex !== -1) {
    existing = existing.substring(0, markerIndex).trimEnd() + '\n\n' + newPayload;
  }
  ```
- **按文件批处理注入器 (`createBatchFilePatcher`)**：`localize.js` 在 `applyTranslations` 中按目标文件在内存中聚合全部 250+ 处主进程字符串替换，通过 `flushFile` / `read` 与 `injectOrUpdate` 无缝衔接，将数百次同步磁盘读写收敛为「单文件至多一次读、一次写」。

---

## 七、版本分发与二进制资产维护策略 (Binary Assets & Repository Maintenance Strategy)

### 1. 架构权衡背景 (Trade-off: 体验 vs 仓库体积)
为了让非技术用户享受“解压即用、零环境依赖”的极致体验，工程在 PR #42 中将预编译补丁包 `app.asar.ready` 纳入了 Git 版本追踪。
- **核心收益**：用户从 GitHub 点击 "Download ZIP" 下载源码包或克隆后，目录内直接包含预制补丁镜像，双击批处理无需安装 Node.js/asar 编译工具链即可一键无缝替换。
- **物理代价**：Git 作为内容寻址数据库，无法对二进制打包文件（.asar）进行有效的行级差分压缩（Delta Compression）。每次发版更新 `app.asar.ready` 时，Git 会向 `.git/objects` 历史树中写入一个约 10.77 MiB（约 11.29 MB）的完整独立 Blob 对象，使 Git 提交历史呈现线性膨胀。

### 2. 影响范围清晰界定
- **终端用户（完全不受影响）**：
  1. 通过 GitHub Releases 页面下载 `app.asar` 或 `default.zip` 的用户：仅包含当前版本纯净文件，不含 Git 历史，体积恒定为单版本快照（`v2.43.1` 约 `10.77 MiB`）；
  2. 通过 GitHub 网页点击 "Download ZIP" 下载源码的用户：GitHub 动态打包当前分支的快照（Snapshot），不含 `.git` 目录，体积恒定为单版本快照大小；
  3. 本地安装与更新目录：工作区始终只保留最新一份物理文件，不产生历史冗余。
- **开发者与源码克隆者（受历史累加影响）**：
  使用完整 `git clone` 拉取全部提交历史时，下载体积会随迭代版本数量逐渐累加（每次迭代增加约 5 MB 历史包）。

### 3. 三大治理与演进方案 (Maintenance Solutions)

针对 Git 二进制历史膨胀问题，工程制定了“即时防护 - 中期修剪 - 长期解耦”三阶治理策略：

#### 方案一：开发者浅克隆规范（即时生效，零维护成本）
面向通过源码参与贡献或拉取工程的开发者，推荐使用浅克隆（Shallow Clone），直接忽略历史所有大文件 commit：
```bash
# 只克隆最新一次提交，历史体积归零，拉取体积恒定为 ~5 MB
git clone --depth=1 https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization.git
```
若后续需要提交 PR，可通过 `git fetch --unshallow` 按需拉取历史，或直接在浅克隆分支上提交改动。

#### 方案二：Git 历史修剪与大文件剥离（中长期维护）
当版本经过几十上百次频繁迭代，若 `.git` 文件夹体积累积接近 200 MB ~ 500 MB 警戒线时，仓库管理员可执行一次性历史瘦身操作，剥离过往已被废弃的历史版本 asar blob，使仓库瞬间瘦身回初始几十 MB：
```bash
# 使用官方推荐的 git-filter-repo 工具剥离历史旧包（保留最新 HEAD 的文件）
# 1. 安装 git-filter-repo
pip install git-filter-repo

# 2. 从历史提交中剥离大文件，仅保留当前最新版本的跟踪
git filter-repo --path app.asar.ready --invert-paths --refs <old-release-tags>

# 3. 强力回收与压缩无引用对象
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```
*注：该操作会重写 Git 提交哈希，仅建议在跨大版本架构重构时统一执行。*

#### 方案三：架构演进——基于 Release CDN 的按需动态拉取（终极解耦）
随着项目规模扩大，若需彻底消除 Git 仓库中包含二进制文件的负担，可将分发架构演进为“云端按需拉取”：
1. **主分支纯文本化**：从 Git 版本管理中移除 `app.asar.ready`，重新恢复 `.gitignore` 规则，保持仓库历史为 100% 极轻量纯代码（仅几百 KB）；
2. **脚本智能按需下载**：升级 `一键更新汉化.bat` 与 `auto-restore.js`，在本地未检测到补丁包时，自动根据客户端版本从 GitHub Releases CDN（或国内高速镜像）静默流式下载对应的预编译 `app.asar.ready` 缓存至 `downloads/` 目录；
3. **优势**：兼顾“源码仓库极致轻盈”与“小白用户开箱即用”的双重优势，彻底终结二进制膨胀隐患。
