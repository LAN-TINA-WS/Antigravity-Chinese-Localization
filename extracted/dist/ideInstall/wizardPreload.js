"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Preload script for the IDE Install Wizard window.
 *
 * This is a minimal, self-contained preload that exposes only the APIs
 * needed by the wizard's inline HTML UI. It runs in its own
 * BrowserWindow, separate from the main app window and its preload.
 */
const electron_1 = require("electron");
const wizardAPI = {
    completeWizard: (shouldDownload) => electron_1.ipcRenderer.invoke('wizard:complete', shouldDownload),
    onSetupComplete: (callback) => {
        const handler = () => {
            callback();
        };
        electron_1.ipcRenderer.on('wizard:setup-complete', handler);
        return () => {
            electron_1.ipcRenderer.removeListener('wizard:setup-complete', handler);
        };
    },
};
electron_1.contextBridge.exposeInMainWorld('wizardAPI', wizardAPI);

// Antigravity 2.0 Chinese Localization Engine Enhanced
(function() {
  if (typeof window !== 'undefined') {
    if (window.__agyDomTranslatorInitialized) return;
    window.__agyDomTranslatorInitialized = true;
  }
  // 2.29.1 扩展市场全量插件、提示词与生态卡片汉化
  const dictionary = {
    "File": "文件",
    "Edit": "编辑",
    "View": "视图",
    "Selection": "选择",
    "Find": "查找",
    "Help": "帮助",
    "Docs": "文档",
    "Docs & API Reference": "文档与 API 参考",
    "Toggle Developer Tools": "开发者工具",
    "New Window": "新建窗口",
    "Quit": "退出",
    "Cancel": "取消",
    "Confirm Quit": "确认退出",
    "Are you sure you want to quit?": "您确定要退出吗？",
    "There may be agents or background tasks running.": "可能还有智能体或后台任务正在运行。",
    "Connect to WSL": "连接到 WSL",
    "Reopen Locally": "本地重新打开",
    "WSL": "WSL",
    "WSL Environment": "WSL 环境",
    "Distro": "发行版",
    "Distros": "发行版",
    "Default Distro": "默认发行版",
    "Setting up WSL": "正在配置 WSL",
    "Setting up WSL…": "正在配置 WSL…",
    "Downloading the Antigravity binary…": "正在下载 Antigravity 二进制组件…",
    "Downloading the Antigravity binary": "正在下载 Antigravity 二进制组件",
    "Installing into": "正在安装到",
    "Folder is on the Windows filesystem": "文件夹位于 Windows 文件系统",
    "Cannot open folder": "无法打开文件夹",
    "WSL distro not found": "未找到 WSL 发行版",
    "WSL setup failed": "WSL 配置失败",
    "Open Workspace": "打开工作区",
    "Open workspace": "打开工作区",
    "Open Workspaces": "打开工作区",
    "Welcome to the new Antigravity!": "欢迎使用全新 Antigravity！",
    "Antigravity has been redesigned to put agents first with new capabilities. If you'd still like a code editor, you can download it as a separate app named": "Antigravity 经过全面重构，赋予智能体更强大的原生能力。如果您仍需要代码编辑器，可单独下载独立应用",
    "Antigravity IDE": "Antigravity IDE 编辑器",
    "Download the Antigravity IDE": "下载 Antigravity IDE",
    "Explore the new Antigravity": "探索全新 Antigravity",
    "Setting up…": "正在启动/设置中…",
    "Agent": "智能体",
    "Agents": "智能体",
    "Subagent": "子智能体",
    "Subagents": "子智能体",
    "Task": "任务",
    "Tasks": "任务",
    "Workspace": "工作区",
    "Workspaces": "工作区",
    "Command": "命令",
    "Run": "运行",
    "Settings": "设置",
    "Model": "模型",
    "Stop": "停止",
    "Approve": "批准",
    "Reject": "拒绝",
    "Terminal": "终端",
    "Output": "输出",
    "Codebase": "代码库",
    "Error": "错误",
    "Success": "成功",
    "Pending": "等待中",
    "Running": "正在运行",
    "Completed": "已完成",
    "Failed": "已失败",
    "Branch": "分支",
    "Merge": "合并",
    "Conflict": "冲突",
    "Generate Image": "生成图像",
    "Web Search": "网页搜索",
    "Grep Search": "全局搜索",
    "Active Agents": "活跃智能体",
    "No agents running": "没有运行中的智能体",
    "Active Workspace": "活动工作区",
    "Search": "搜索",
    "Search...": "搜索...",
    "Type a command...": "输入命令...",
    "Settings & Preferences": "设置与偏好",
    "General": "通用",
    "Themes": "主题",
    "Language": "语言",
    "Model Selection": "模型选择",
    "Advanced": "高级",
    "Developer": "开发者",
    "Save": "保存",
    "Close": "关闭",
    "Status": "状态",
    "Progress": "进度",
    "Logs": "日志",
    "Console": "控制台",
    "Running task...": "任务运行中...",
    "Task completed successfully": "任务成功完成",
    "An error occurred": "发生错误",
    "Connecting to Language Server...": "正在连接语言服务器...",
    "Connecting to Language Server…": "正在连接语言服务器…",
    "Language Server": "语言服务器",
    "Connected": "已连接",
    "Disconnected": "已断开",
    "Select a folder": "选择文件夹",
    "Open Folder": "打开文件夹",
    "Create Project": "创建项目",
    "New Project": "新建项目",
    "Create New Project": "创建新项目",
    "Open Project": "打开项目",
    "Reset Zoom": "重置缩放",
    "Toggle Fullscreen": "切换全屏",
    "Antigravity": "Antigravity",
    "Antigravity 2.0": "Antigravity 2.0",
    "Google DeepMind": "Google DeepMind",
    "Advanced Agentic Coding": "高级智能体编码",
    "Welcome to Antigravity": "欢迎使用 Antigravity",
    "Get Started": "开始使用",
    "Create an agent to get started": "创建一个智能体以开始",
    "New Agent": "新建智能体",
    "Agent Name": "智能体名称",
    "System Prompt": "系统提示词",
    "Description": "描述",
    "Capabilities": "能力",
    "Write Files": "写入文件",
    "Run Commands": "运行命令",
    "Web Browsing": "网页浏览",
    "Define Subagents": "定义子智能体",
    "Call MCP Tools": "调用 MCP 工具",
    "Inherit Workspace": "继承工作区",
    "Branch Workspace": "分支隔离工作区",
    "Share Workspace": "共享工作区",
    "timer": "定时器",
    "Timers": "定时器",
    "Cron Jobs": "计划任务",
    "Schedule": "计划调度",
    "Directory analysis": "目录分析",
    "File edit": "文件编辑",
    "Command execution": "命令执行",
    "Semantic search": "语义搜索",
    "Permissions": "权限",
    "Configure global allowed and denied resource permissions. Learn more.": "配置全局允许与拒绝的资源访问权限。了解更多。",
    "Configure global allowed and denied resource permissions.": "配置全局允许与拒绝的资源访问权限。",
    "Learn more.": "了解更多。",
    "Learn more": "了解更多",
    "Project-Specific Settings": "项目专属设置",
    "Project-Specific": "项目专属",
    "Modify scoped permissions, folders, and Agent settings like Sandbox and Terminal command execution.": "修改项目专属访问权限、工作文件夹以及智能体设置（例如沙盒和终端命令执行）。",
    "Modify scoped permissions, folders, and Agent settings": "修改项目专属访问权限、工作文件夹以及智能体设置",
    "like Sandbox and Terminal command execution.": "例如沙盒与终端命令执行。",
    "Go to Projects": "转到项目",
    "File Permissions": "文件权限",
    "File Access Rules": "文件访问规则",
    "Configure allowed and denied paths for file reads and writes.": "配置文件读写的允许与拒绝路径。",
    "Network Permissions": "网络权限",
    "Network Access Rules": "网络访问规则",
    "Configure allowed and denied URLs for reading.": "配置允许或禁止读取的 URL。",
    "Terminal & Tooling Permissions": "终端与工具权限",
    "Terminal Commands": "终端命令",
    "Configure allowed terminal commands.": "配置允许执行的终端命令。",
    "Commands Outside Sandbox": "沙盒外命令",
    "Configure allowed commands outside the sandbox.": "配置允许在沙盒外执行的终端命令。",
    "MCP Tools": "MCP 工具",
    "Tool Permissions": "工具权限",
    "Configure external tools via Model Context Protocol.": "通过模型上下文协议 (MCP) 配置外部工具。",
    "Global": "全局",
    "Sandbox": "沙盒",
    "Sandbox enabled": "沙盒已启用",
    "Sandbox disabled": "沙盒已禁用",
    "Allowed": "已允许",
    "Denied": "已拒绝",
    "Paths": "路径",
    "URLs": "URL",
    "Tools": "工具",
    "Appearance": "外观",
    "Configure the Agent's visual theme and display preferences.": "配置智能体的视觉主题与显示偏好。",
    "Chat Settings": "聊天设置",
    "Verbose Agent Chat": "显示智能体详细输出",
    "Display and preserve intermediate thinking steps": "显示并保留智能体中间思考过程",
    "Choose light, dark, or inherit system settings.": "选择浅色、深色，或继承系统设置。",
    "Dark": "深色",
    "Light": "浅色",
    "Light Theme": "浅色主题",
    "Preset": "预设",
    "Default Light": "默认浅色",
    "Background": "背景色",
    "Foreground": "前景色",
    "Accent": "强调色",
    "Dark Theme": "深色主题",
    "Default Dark": "默认深色",
    "Customizations": "自定义",
    "Configure default behaviors, skills, and MCP servers.": "配置默认行为、技能以及 MCP 服务器。",
    "Token Usage": "Token 使用详情",
    "The breakdown below shows token usage from customizations like skills, rules, and MCP. If the budget is exceeded, large customizations will be truncated automatically.": "以下详情展示了来自技能、规则和 MCP 等自定义项的 Token 使用情况。如果额度超限，大型自定义内容将被自动截断。",
    "of the customization budget is available.": "的自定义额度可用。",
    "% of the customization budget is available.": "% 的自定义额度可用。",
    "% of the customization budget is available。": "% 的自定义额度可用。",
    "% of the customization budget is available": "% 的自定义额度可用。",
    "% of the budget is available.": "% 的自定义额度可用。",
    "% of the budget is available。": "% 的自定义额度可用。",
    "% of the customization budget is used.": "% 的自定义额度已使用。",
    "% of the customization budget is used。": "% 的自定义额度已使用。",
    "100.0% of the customization budget is available.": "100.0% 的自定义额度可用。",
    "No customizations found for this workspace.": "未找到此工作区的自定义项。",
    "Installed MCP Servers": "已安装的 MCP 服务器",
    "No MCP Servers": "无已安装的 MCP 服务器",
    "You currently don't have any MCP Servers installed.": "您当前未安装任何 MCP 服务器。",
    "Add an MCP server above": "在上方添加一个 MCP 服务器",
    "Build With Google Plugins": "Build With Google 插件",
    "Google Plugins": "Google 插件",
    "Official Google plugins": "Google 官方插件",
    "Official Google plugins designed for Antigravity.": "专为 Antigravity 设计的 Google 官方扩展插件。",
    "Plugins are packaged collections of skills and MCPs to help the Agent in Antigravity work with Google developer products. You can always change your choices in Settings.": "插件是技能与 MCP 服务器的打包集合，用于帮助 Antigravity 中的智能体更好地协同 Google 开发者产品。您可以随时在设置中更改配置。",
    "Plugins are packaged collections of skills and MCPs to help the Agent in Antigravity work with Google developer products. You can always change your choices in Settings": "插件是技能和 MCP 的打包集合，用于协助 Antigravity 中的智能体使用 Google 开发者产品。你可以随时在设置中更改你的选择",
    "Plugins are packaged collections of skills and MCPs to help the Agent in Antigravity work with Google developer products.": "插件是技能与 MCP 服务器的打包集合，用于帮助 Antigravity 中的智能体更好地协同 Google 开发者产品。",
    "Plugins are packaged collections of skills and MCPs to help the Agent in Antigravity work with Google developer products": "插件是技能和 MCP 的打包集合，用于协助 Antigravity 中的智能体使用 Google 开发者产品",
    "You can always change your choices in Settings.": "您可以随时在设置中更改配置。",
    "You can always change your choices in Settings": "你可以随时在设置中更改你的选择",
    "Plugins are packaged collections of skills and MCPs to help the Agent in": "插件是技能和 MCP 的打包集合，用于协助智能体在",
    "Antigravity work with Google developer products. You can always change your choices in Settings.": "Antigravity 中协同 Google 开发者产品工作。你可以随时在设置中更改你的选择。",
    "Antigravity work with Google developer products. You can always change your choices in Settings": "Antigravity 中协同 Google 开发者产品工作。你可以随时在设置中更改你的选择",
    "Antigravity work with Google developer products.": "Antigravity 中协同 Google 开发者产品工作。",
    "Antigravity work with Google developer products": "Antigravity 中协同 Google 开发者产品工作",
    "work with Google developer products. You can always change your choices in Settings.": "协同 Google 开发者产品工作。你可以随时在设置中更改你的选择。",
    "work with Google developer products. You can always change your choices in Settings": "协同 Google 开发者产品工作。你可以随时在设置中更改你的选择",
    "work with Google developer products.": "协同 Google 开发者产品工作。",
    "work with Google developer products": "协同 Google 开发者产品工作",
    "Plugins built and maintained by Google to extend Antigravity capabilities.": "由 Google 官方构建并维护，用于全面扩展 Antigravity 各项能力的插件。",
    "Explore, install, and manage plugins to enhance your agent with specialized skills, MCP servers, and rules.": "浏览、安装并管理插件，为智能体扩展专属技能、MCP 服务器与执行规则。",
    "Discover plugins to integrate with Google APIs, Cloud services, and developer tools.": "发现并集成适用于 Google API、云服务及开发者工具的官方插件。",
    "Install Plugin": "安装插件",
    "Uninstall Plugin": "卸载插件",
    "Enable Plugin": "启用插件",
    "Disable Plugin": "禁用插件",
    "Installed Plugins": "已安装插件",
    "Available Plugins": "可用插件",
    "All Plugins": "全部插件",
    "Featured Plugins": "精选插件",
    "Search and retrieve official Google Health API documentation on developers.google.com/health through the Google Health Developer MCP server.": "通过 Google Health Developer MCP 服务器，从 developers.google.com/health 搜索并获取 Google Health API 官方文档。",
    "Search official Google Home, Matter, and OpenThread documentation and query Cloud-to-cloud user feedback integration diagnostics through the Google Home Developer MCP server.": "通过 Google Home Developer MCP 服务器，搜索 Google Home、Matter 和 OpenThread 的官方文档，并查询云到云集成的用户反馈诊断信息。",
    "Connect Harvey's legal AI to Antigravity for general legal Q&A, Vault project document analysis, and specialized knowledge source research.": "将 Harvey 的法律 AI 接入 Antigravity，用于通用法律问答、Vault 项目文档分析和专业知识来源检索。",
    "CodeRabbit is the governance and control layer for agentic software development helping developers trust AI written code.": "CodeRabbit 为智能体软件开发提供治理与控制，帮助开发者提高对 AI 编写代码的信任。",
    "Search U.S. case law, federal dockets and filings, judges and oral arguments from CourtListener, and verify legal citations. Includes skills for legal research, citation checking, docket research and judge research.": "在 CourtListener 检索美国判例、联邦法院案件记录与提交文件、法官和口头辩论，并核验法律引文。包含法律研究、引文核查、案件记录与法官检索技能。",
    "Civil legal guidance for people handling a U.S. court case without a lawyer: assess a case, find procedural deadlines, and get next steps.": "为自行处理美国法院案件的人提供民事法律指引，协助评估案件、查找程序期限和了解后续步骤。",
    "Databricks skills for the CLI, Apps, Lakebase, Model Serving, Lakeflow Jobs, Spark Declarative Pipelines, Declarative Automation Bundles (DABs), and classic-to-serverless migration. On CLI v1.27.0+, the skills tag CLI requests with loaded skill names in the User-Agent, sent to your Databricks workspace or account and, for some auth types, the token provider. Opt out with DATABRICKS_CLI_DISABLE_TELEMETRY=1.": "Databricks 技能涵盖 CLI、Apps、Lakebase、模型服务、Lakeflow 作业、Spark 声明式管道、声明式自动化捆绑包（DAB）和从经典计算迁移到无服务器计算。在 CLI v1.27.0 及以上版本中，技能会将已加载的技能名称写入 CLI 请求的 User-Agent，并发送到您的 Databricks 工作区或账户。部分身份验证方式也会将其发送给令牌提供方。设置 DATABRICKS_CLI_DISABLE_TELEMETRY=1 可关闭此功能。",
    "Use Datadog directly in Antigravity through a preconfigured Datadog MCP server. Query logs, metrics, traces, dashboards, and more through natural conversation.": "通过预配置的 Datadog MCP 服务器直接在 Antigravity 中使用 Datadog，以自然语言查询日志、指标、调用链、仪表板等。",
    "Export Google Antigravity agent, model, tool, and sub-agent spans through the CoreWeave Forge SDK.": "通过 CoreWeave Forge SDK 导出 Google Antigravity 智能体、模型、工具及子智能体的追踪跨度。",
    "Create and edit images with Kling Image 4.0, generate Kling 4.0 and Flash videos with supported HDR settings, reuse Elements, and track tasks.": "用 Kling Image 4.0 创建和编辑图像，用 Kling 4.0 和 Flash 生成视频并使用受支持的 HDR 设置，还可复用 Elements 并跟踪任务进度。",
    "Use legal methods and guidance shared by practitioners directly in Antigravity. Discover legal agent skills and apply their authors' methodologies.": "在 Antigravity 中使用法律从业者分享的方法和指引，查找法律智能体技能并采用作者的方法。",
    "Search and resolve primary legal sources across 230+ jurisdictions: legislation, case law, and citations, via the Legal Data Hunter MCP.": "通过 Legal Data Hunter MCP 查找 230 多个司法管辖区的一手法律资料，定位立法、判例及引文对应的原始来源。",
    "Search what LegalQuants members know about legal AI: community discussions, curated notes and your member profile. Sign in with your LegalQuants account.": "登录 LegalQuants 账户，检索成员分享的法律 AI 知识，包括社区讨论、精选笔记和您的会员资料。",
    "Generate 3D models from text or images with Meshy, then texture them and download game-ready GLB, FBX, OBJ and USDZ files, using your Meshy credits.": "使用 Meshy 点数从文本或图像生成 3D 模型、添加纹理，并下载可用于游戏的 GLB、FBX、OBJ 和 USDZ 文件。",
    "Research US case law, statutes, and regulations, plus live dockets from federal and state courts. A Midpage account is required.": "检索美国判例、成文法、法规，以及联邦和州法院实时案件记录。需要 Midpage 账户。",
    "Bring Claude, GPT, Muse, Kimi & more into Antigravity. Run a multi-model panel with cross-model reactions, or ask one model for a second opinion.": "将 Claude、GPT、Muse、Kimi 等模型接入 Antigravity，组织多模型讨论并让模型相互回应，也可向单个模型征求第二意见。",
    "Investigate cloud risk from your IDE: query Orca alerts, assets, attack paths, CVEs and compliance posture, and triage findings with Orca's MCP server.": "在 IDE 中通过 Orca 的 MCP 服务器调查云风险，查询告警、资产、攻击路径、CVE 和合规状态，并对发现的问题分类处理。",
    "U.S. immigration law research: published and unpublished BIA/AAO and federal cases, INA/CFR, USCIS policy, citator validity checks, and visa bulletins.": "研究美国移民法，包括移民上诉委员会（BIA）、行政上诉办公室（AAO）和联邦法院已公开或未公开的案件，以及 INA、CFR、USCIS 政策、引证有效性核查和签证公告。",
    "Search legislation, regulation, hearings and transcripts, and read your PolicyMate feed, daily briefings and upcoming events.": "检索立法、法规、听证会和逐字记录，查看您的 PolicyMate 动态、每日简报和即将举行的活动。",
    "Skills for integrating the Scandit Data Capture SDK: product selection, docs and implementation guides for barcode scanning, ID capture and smart label capture.": "为集成 Scandit Data Capture SDK 提供技能，涵盖产品选型，以及条码扫描、证件采集和智能标签采集的文档与实施指南。",
    "Transcribe meetings, interviews, podcasts and videos in 119 languages, then write minutes, show notes and subtitles from the transcripts.": "以 119 种语言转录会议、采访、播客和视频，根据转录稿生成会议纪要、节目笔记和字幕。",
    "Run, debug and triage tests on the TestMu AI cloud, plus Kane CLI for browser and mobile test automation and Rook CLI for testing AI agents.": "在 TestMu AI 云端运行、调试测试并分流故障，使用 Kane CLI 自动化浏览器和移动端测试，使用 Rook CLI 测试 AI 智能体。",
    "Direct access to the US state trial court system, enabling legal research and insights on cases, verdicts, judges, attorneys, motions, litigation trends, and more - all grounded and sourced from trial court data and documents.": "直接检索美国州初审法院的案件、裁决、法官、律师、动议和诉讼趋势。研究结果均基于初审法院数据和文件。",
    "See what GPTBot, ClaudeBot, PerplexityBot and other AI crawlers get from a website. Skills and a remote MCP server for robots.txt checks, AI visibility scans and agent directory listings.": "查看 GPTBot、ClaudeBot、PerplexityBot 等 AI 爬虫访问网站时获得的内容。提供技能和远程 MCP 服务器，用于检查 robots.txt、扫描 AI 可见性并查看智能体目录收录情况。",
    "Automate workflows across 10,000+ apps. Run one-off actions or build automations for YouTube, Instagram, Gmail, Facebook Pages, LinkedIn, Slack, Pinterest.": "跨 10,000 多款应用实现工作流自动化。可运行一次性操作，也可为 YouTube、Instagram、Gmail、Facebook 主页、LinkedIn、Slack 和 Pinterest 构建自动化流程。",
    "Add Notion": "添加 Notion",
    "Add Context7": "添加 Context7",
    "Add Linear": "添加 Linear",
    "Add Dynatrace": "添加 Dynatrace",
    "Add Stripe": "添加 Stripe",
    "Access and clone GitHub repositories in remote projects": "在远程项目中访问和克隆 GitHub 仓库",
    "Featured": "精选",
    "Search plugins...": "搜索插件...",
    "Search plugins": "搜索插件",
    "No plugins found": "未找到相关插件",
    "No plugins installed": "尚未安装任何插件",
    "Loading plugins...": "正在加载插件列表...",
    "Failed to load plugins": "加载插件列表失败",
    "Reload plugins": "重新加载插件",
    "Check for plugin updates": "检查插件更新",
    "Plugin Settings": "插件设置",
    "Plugin details": "插件详情",
    "View details": "查看详情",
    "View Documentation": "查看文档",
    "Build applications and shell workflows with the Gemini Interactions API, Decisions API, Live API, Genie 4 interactive worlds, and Gemini API CLI, including text, image, video, speech, and music generation, managed agents, and real-time multimodal streaming.": "使用 Gemini Interactions API、Decisions API、Live API、Genie 4 交互世界和 Gemini API CLI 构建应用与终端工作流。支持生成文本、图像、视频、语音和音乐，以及托管智能体与实时多模态流传输。",
    "Connect Antigravity to your ClickUp workspace — manage tasks, track time, and collaborate with your team without switching context.": "将 Antigravity 连接到 ClickUp 工作区，直接管理任务、记录工时并与团队协作。",
    "Build, test, and debug Docusign integrations with developer skills for authentication, template-based signing, envelope status, and troubleshooting.": "构建、测试和调试 Docusign 集成。开发技能涵盖身份验证、模板签署、签署文件包状态和故障排查。",
    "Add authentication and user management with Clerk. Skills for setup, frameworks, organizations, billing, webhooks, and testing, plus the Clerk MCP server.": "使用 Clerk 添加身份验证和用户管理。包含用于配置、框架集成、组织、计费、Webhook 与测试的技能，以及 Clerk MCP 服务器。",
    "Build, test, and manage n8n workflows and Agents through your instance MCP server. Use official skills for node setup, credentials, and debugging.": "通过 n8n 实例的 MCP 服务器构建、测试和管理工作流及智能体。使用官方技能进行节点配置、凭据管理和调试。",
    "Salaries, jobs & career advice. Levels.fyi is your career companion to ensure you get paid fairly and find jobs you'll love.": "通过 Levels.fyi 查看薪酬和职位信息、获取职业建议，了解合理薪资并寻找心仪工作。",
    "Read-only marketing analytics: report spend, conversions, CPA and ROAS across ad platforms, GA4 and Search Console. It never changes your accounts.": "只读营销分析：跨广告平台、GA4 和 Search Console 汇总支出、转化、单次转化费用（CPA）和广告支出回报率（ROAS），不会更改你的账户数据。",
    "Manage Any.do personal tasks, workspace boards and sections, subtasks, reminders, and connected calendar events from your agent.": "通过智能体管理 Any.do 的个人任务、工作区看板和分区、子任务、提醒及已连接的日历活动。",
    "Search European procurement data and manage your tender pipeline.": "检索欧洲采购数据并管理投标流程。",
    "Research U.S. case law, statutes, regulations, and court rules. Find authorities, check quotations against opinions, and see how later courts cite a case.": "检索美国判例、成文法、法规和法院规则。查找权威依据，对照判决意见核验引文，查看后续判决如何引用案件。",
    "Bundled Skills": "内置技能",
    "Bundled Rules": "内置规则",
    "Bundled MCP Servers": "内置 MCP 服务器",
    "Bundled Hooks": "内置生命周期钩子",
    "Skills included": "包含技能",
    "Rules included": "包含规则",
    "MCP servers included": "包含 MCP 服务器",
    "Hooks included": "包含钩子",
    "Author: Google": "作者：Google",
    "Browse and enable plugins from the Build With Google catalog.": "浏览并启用来自 Build With Google 目录的官方插件。",
    "Browse and enable plugins from the Build With Google catalog": "浏览并启用来自 Build With Google 目录的官方插件",
    "Use Add MCP to browse the store, or add a custom server via the MCP config.": "使用“添加 MCP”浏览应用商店，或通过 MCP 配置文件添加自定义服务器。",
    "Use Add MCP to browse the store, or add a custom server via the MCP config": "使用“添加 MCP”浏览应用商店，或通过 MCP 配置文件添加自定义服务器",
    "No MCP servers installed": "未安装任何 MCP 服务器",
    "Add MCP": "添加 MCP",
    "Open MCP Config": "打开 MCP 配置文件",
    "Guidelines for interacting with GitHub and request permissions from the user when commands fail due to restrictions in the agent environment.": "与 GitHub 交互的操作准则，当命令因智能体环境限制执行失败时向用户申请授权。",
    "Skills and MCP servers for building with Firebase.": "用于基于 Firebase 构建应用的专属技能与 MCP 服务器。",
    "Skills and MCP servers for building with Firebase": "用于基于 Firebase 构建应用的专属技能与 MCP 服务器",
    "Skills and MCP servers for working with Google Cloud.": "用于在 Google Cloud 云平台上进行开发的技能与 MCP 服务器。",
    "Skills and MCP servers for working with Google Cloud": "用于在 Google Cloud 云平台上进行开发的技能与 MCP 服务器",
    "Configure agent execution, queued message delivery, and permissions.": "配置智能体执行策略、消息队列发送机制以及安全权限。",
    "Configure agent execution, queued message delivery, and permissions": "配置智能体执行策略、消息队列发送机制以及安全权限",
    "Use Build With Google Plugins": "使用 Google 插件构建",
    "Use Build With Google Plugins to": "使用 Google 插件构建以",
    "queued message delivery": "消息队列发送",
    "queued message": "排队消息",
    "Queued Messages": "排队消息",
    "Build With Antigravity Plugins": "使用 Antigravity 插件构建",
    "Core tools and knowledge required to develop for Android.": "面向 Android 应用开发所需的核心工具集与专业领域知识。",
    "Core tools and knowledge required to develop for Android": "面向 Android 应用开发所需的核心工具集与专业领域知识",
    "develop for Android": "Android 应用开发",
    "Modern Web Guidance": "现代 Web 开发指南",
    "Keep your coding agent up to date with the latest web best practices.": "让您的编码智能体紧跟最新的 Web 最佳实践与现代技术规范。",
    "Keep your coding agent up to date with the latest web best practices": "让您的编码智能体紧跟最新的 Web 最佳实践与现代技术规范",
    "latest web best practices": "最新的 Web 最佳实践",
    "Google Antigravity SDK": "Google Antigravity SDK",
    "Using the Antigravity Python SDK to build AI agents.": "使用官方 Antigravity Python SDK 构建自定义 AI 智能体。",
    "Using the Antigravity Python SDK to build AI agents": "使用官方 Antigravity Python SDK 构建自定义 AI 智能体",
    "build AI agents": "构建 AI 智能体",
    "Science": "科学研究",
    "Agent skills, databases, and interactive viewers for scientific research.": "用于科学研究的智能体技能、数据库和交互式查看器。",
    "Antigravity for science highlights, and an overview of the main science plugins.": "Antigravity 科研亮点与核心科研插件概览。",
    "Scientific Literature": "科学文献",
    "Search, synthesize, and review scientific literature, clinical trials, and preprints.": "检索、综合和审阅科学文献、临床试验和预印本。",
    "Structural Biology": "结构生物学",
    "Tools to analyze protein sequence, structure, function, interactions, and pathways.": "用于分析蛋白质序列、结构、功能、相互作用及通路的工具。",
    "Genomics": "基因组学",
    "AlphaGenome and major genetics databases to analyze DNA variants, gene regulation, and links between genes and disease.": "使用 AlphaGenome 和主要遗传数据库分析 DNA 变异、基因调控及基因与疾病的关联。",
    "Chemistry": "化学",
    "Tools to work with molecules, their properties, and the data associated with them.": "处理分子、分子性质和相关数据的工具。",
    "Mass Spectrometry": "质谱分析",
    "Collection of tools for tandem mass spectrometry (MS/MS) analysis, including spectrum preprocessing, GNPS and MoNA spectral library search, SIRIUS formula prediction, and MetFrag and MAGMa fragment annotation.": "用于串联质谱（MS/MS）分析的工具集，包括谱图预处理、GNPS 和 MoNA 谱库检索、SIRIUS 分子式预测，以及 MetFrag 和 MAGMa 碎片注释。",
    "Curated collection of agent skills for science.": "专为科学计算、学术研究与实验探索精选的智能体技能集合。",
    "Curated collection of agent skills for science": "专为科学计算、学术研究与实验探索精选的智能体技能集合",
    "agent skills for science": "科学研究智能体技能",
    "Prototype, build & run modern apps users love with Firebase's backend, AI, and operational infrastructure.": "借助 Firebase 强大的后端、AI 与运维基础设施，原型设计、构建并运行深受用户喜爱的现代应用程序。",
    "Prototype, build & run modern apps users love with Firebase's backend, AI, and operational infrastructure": "借助 Firebase 强大的后端、AI 与运维基础设施，原型设计、构建并运行深受用户喜爱的现代应用程序",
    "backend, AI, and operational infrastructure": "后端、AI 与运维基础设施",
    "Reliable automation, in-depth debugging, and performance analysis in Chrome using Chrome DevTools and Puppeteer.": "在 Chrome 中结合 Chrome DevTools 与 Puppeteer，实现高可靠的自动化操作、深度调试与性能分析。",
    "Reliable automation, in-depth debugging, and performance analysis in Chrome using Chrome DevTools and Puppeteer": "在 Chrome 中结合 Chrome DevTools 与 Puppeteer，实现高可靠的自动化操作、深度调试与性能分析",
    "in-depth debugging, and performance analysis in Chrome": "在 Chrome 中进行深度调试与性能分析",
    "Dart and Flutter": "Dart 与 Flutter",
    "Skills providing tailored instructions for happy path Dart and Flutter development workflows.": "为流畅、标准的 Dart 与 Flutter 开发工作流提供定制化指令与实践技能。",
    "Skills providing tailored instructions for happy path Dart and Flutter development workflows": "为流畅、标准的 Dart 与 Flutter 开发工作流提供定制化指令与实践技能",
    "happy path Dart and Flutter development workflows": "标准的 Dart 与 Flutter 开发工作流",
    "Google Maps Platform": "Google Maps 平台",
    "Build and prototype location-aware applications with Google Maps Platform. Integrate interactive maps, search and inspect Places details, calculate optimal routes.": "基于 Google Maps Platform 构建并原型设计位置感知应用。支持集成交互式地图、搜索与查看地点详情、计算最优行车路线。",
    "Build and prototype location-aware applications with Google Maps Platform. Integrate interactive maps, search and inspect Places details, calculate optimal routes": "基于 Google Maps Platform 构建并原型设计位置感知应用。支持集成交互式地图、搜索与查看地点详情、计算最优行车路线",
    "Integrate interactive maps, search and inspect Places details, calculate optimal routes.": "集成交互式地图、搜索与查看地点详情、计算最优行车路线。",
    "Integrate interactive maps, search and inspect Places details, calculate optimal routes": "集成交互式地图、搜索与查看地点详情、计算最优行车路线",
    "Data Agent Kit": "数据智能体套件",
    "Specialized suite of skills for data engineers and database practitioners on Google Cloud.": "专为 Google Cloud 上的数据工程师与数据库从业者打造的专业技能套件。",
    "Specialized suite of skills for data engineers and database practitioners on Google Cloud": "专为 Google Cloud 上的数据工程师与数据库从业者打造的专业技能套件",
    "data engineers and database practitioners on Google Cloud": "Google Cloud 数据工程师与数据库从业者",
    "Build applications with the Gemini Interactions API and Live API, including text generation, multi-turn chat, streaming, function calling, managed agents, and real-time audio/video.": "使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式响应、函数调用、托管智能体以及实时音视频处理。",
    "Use this skill when building applications with Gemini API hosted models, including Gemini and Gemma 4, working with multimodal content (text, images, audio, video), implementing function calling, using structured outputs, or needing current model specifications. Covers SDK usage (google-genai for Python, @google/genai for JavaScript/TypeScript, com.google.genai:google-genai for Java, google.golang.org/genai for Go), model selection, and API capabilities.": "在使用 Gemini API 托管模型（包括 Gemini 与 Gemma 4）构建应用、处理多模态内容（文本/图像/音频/视频）、实现函数调用、使用结构化输出或需要当前模型规格时使用此技能。覆盖各主流语言 SDK 使用、模型选择及 API 核心能力。",
    "Use this skill when writing code that calls the Gemini API for text generation, multi-turn chat, multimodal understanding, image generation, video generation, streaming responses, background research tasks, function calling, structured output, or migrating from the old generateContent API. This skill covers the Interactions API, the recommended way to use Gemini models and agents in Python and TypeScript.": "在编写调用 Gemini API 进行文本生成、多轮对话、多模态理解、图像/视频生成、流式响应、后台调研、函数调用、结构化输出或从旧版迁移时使用此技能。本技能覆盖 Interactions API，这是在 Python 和 TypeScript 中使用 Gemini 模型与智能体的官方推荐方式。",
    "Use this skill when building real-time, bidirectional streaming applications with the Gemini Live API. Covers WebSocket-based audio/video/text streaming, voice activity detection (VAD), native audio features, function calling, session management, ephemeral tokens for client-side auth, live translation, and all Live API configuration options. SDKs covered - google-genai (Python), @google/genai (JavaScript/TypeScript).": "在通过 Gemini Live API 构建低延迟双向实时流式应用时使用此技能。覆盖基于 WebSocket 的音视频/文本流、语音活动检测 (VAD)、原生音频特性、函数调用、会话管理、客户端临时令牌认证、实时翻译及所有 Live API 配置项。",
    "Use this skill for generative video editing, text-to-video, image-referenced video generation, first-frame-to-video, first-and-last-frame transitions, and video extensions using Gemini Omni 1.1 Flash (gemini-omni-1.1-flash) via the official google-genai SDK. Includes workflows for pre-processing/optimizing high-resolution or long source videos with ffmpeg, stripping audio for full sound regeneration, and handling turn-by-turn video editing and parallel execution.": "在使用 Gemini Omni 1.1 Flash (gemini-omni-1.1-flash) 通过官方 google-genai SDK 进行生成式视频编辑、文生视频、图像参考视频生成、首尾帧过渡及视频拓展时使用此技能。包含使用 ffmpeg 预处理优化高分辨率源视频、音频分离以及多轮分步编辑工作流。",
    "How to render rich interactive HTML widgets inline in the chat or as standalone artifacts. Use this skill when you want to show the user diagrams, data visualizations, interactive controls, educational walkthroughs, or any rich visual content beyond plain text and markdown.": "如何在对话中以内联方式或作为独立产物渲染丰富的交互式 HTML 小部件。当需要向用户展示架构图表、数据可视化、交互式控件、教程回顾或超出纯文本与 Markdown 的丰富视觉内容时使用此技能。",
    "Comprehensive guide and reference for the Antigravity Customization System. Use to explain how customizations work, their loading priority, discovery mechanisms, and to guide the creation of skills, rules, plugins, hooks, and MCP servers.": "Antigravity 自定义扩展系统的完整指南与技术参考。用于阐述自定义项的工作机制、加载优先级、自动发现机制，并指导技能、规则、插件、钩子及 MCP 服务器的创建。",
    "Provides a comprehensive guide, quick reference, and sitemap for Google Antigravity (AGY), including the Antigravity CLI (agy), Antigravity 2.0, Antigravity IDE, Python SDK, slash commands, keybindings, and customizations (skills, rules, MCP, sidecars). Activate this skill when the user asks questions about how to use, configure, or customize Antigravity, AGY, the agy CLI, the Antigravity IDE, or Antigravity 2.0.": "提供 Google Antigravity (AGY) 的完整指南、速查参考与系统导航，涵盖 Antigravity CLI (agy)、Antigravity 2.0、Antigravity IDE、Python SDK、斜杠命令、快捷键及自定义扩展（技能、规则、MCP、Sidecar）。",
    "Account": "账户",
    "Manage your plan, credentials, and general preferences.": "管理您的计划、凭据和常规偏好。",
    "Enable Telemetry": "启用遥测",
    "When toggled on, Antigravity collects usage data to help Google enhance performance and features.": "开启后，Antigravity 会收集使用情况数据，帮助 Google 改进性能和功能。",
    "Marketing Emails": "营销电子邮件",
    "Receive product updates, tips, and promotions from Google Antigravity via email.": "通过电子邮件接收来自 Google Antigravity 的产品更新、技巧与促销信息。",
    "Your Plan:": "您的计划：",
    "Your Plan: Google AI Pro": "您的计划：Google AI Pro",
    "You can upgrade to a Google AI Ultra plan to receive the highest rate limits.": "您可以升级到 Google AI Ultra 计划以获得更高额的使用速率限制。",
    "Email": "电子邮件",
    "Labs": "实验室",
    "For help, visit": "如需帮助，请访问",
    "Follow the guide at": "请参考此指南：",
    "to back up your data and run the migration.": "以备份您的数据并执行迁移。",
    "Browser Settings": "浏览器设置",
    "Configure the browser subagent. It requires Google Chrome to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.": "配置浏览器子智能体。这需要安装 Google Chrome。可以在对话输入框中输入 /browser 来调用浏览器子智能体。",
    "Configure the browser subagent. It requires Google Chrome to be installed. The browser subagent can be invoked by typing": "配置浏览器子智能体。这需要安装 Google Chrome。可以通过输入",
    "Configure the browser subagent. It requires": "配置浏览器子智能体。这需要",
    "in the conversation input box.": "在对话输入框中调用该子智能体。",
    "Browser Javascript Execution Policy": "浏览器 JavaScript 执行策略",
    "Controls whether the agent can run custom JavaScript to automate complex browser actions.": "控制智能体是否可以运行自定义 JavaScript 以自动化复杂的浏览器操作。",
    "Request Review": "请求人工审查",
    "Disabled": "已禁用",
    "Block all browser JavaScript execution.": "禁止执行所有浏览器 JavaScript。",
    "Prompt for approval before running browser scripts.": "在运行浏览器脚本前需人工批准。",
    "Allow full browser script execution without prompting.": "允许执行所有浏览器脚本（无需提示）。",
    "Actuation Permissions": "动作执行权限",
    "Browser Actuation Rules": "浏览器操作控制规则",
    "Configure allowed and denied URLs for browser actuation.": "配置允许或禁止浏览器执行动作的 URL 列表。",
    "App Settings": "应用设置",
    "Prevent Sleep": "防止计算机休眠",
    "Prevent the computer from sleeping while the app is running.": "在应用运行时防止计算机进入休眠状态。",
    "Keep In Menu Bar": "常驻系统托盘",
    "The app will be accessible from the menu bar and will keep running in the background when all windows are closed.": "关闭所有窗口后，应用将常驻菜单栏并在后台保持运行。",
    "Notifications": "通知",
    "Notification Settings": "通知设置",
    "To modify notification settings, open your operating system's system preferences.": "如需修改通知设置，请打开您操作系统的系统偏好设置。",
    "Agent Settings": "智能体设置",
    "Security Preset": "安全预设",
    "Choose a predefined security preset for the agent. This controls terminal auto-execution policy, and file access policy.": "为智能体选择预定义的安全预设。这将控制终端自动执行策略和文件访问策略。",
    "Choose a predefined security preset for the agent.": "为智能体选择预定义的安全预设。",
    "This controls terminal auto-execution policy, and file access policy.": "这将控制终端自动执行策略和文件访问策略。",
    "Learn more about Default": "了解关于默认预设的更多信息",
    "Default": "默认",
    "Agent Behavior": "智能体行为",
    "Artifact Review Policy": "产物审核策略",
    "Specifies agent's behavior when asking for review on artifacts, which are documents it creates to enable a richer conversation experience.": "设置智能体在请求审核产物时的行为方式。产物是其为提供更丰富对话体验而创建的文档。",
    "Always Ask": "始终询问",
    "Plan Review": "计划审核",
    "Plan Review Policy": "计划审核策略",
    "Policy": "策略",
    "Type / and select plan to have the agent generate a plan.": "输入 / 并选择 plan 来让智能体生成计划。",
    "Type / and select plan to have the agent generate a plan": "输入 / 并选择 plan 来让智能体生成计划",
    "Type / and select 'plan' to have the agent generate a plan.": "输入 / 并选择 'plan' 来让智能体生成计划。",
    "Type / and select 'plan' to have the agent generate a plan": "输入 / 并选择 'plan' 来让智能体生成计划",
    "Type / and": "输入 / 并",
    "Type / and select": "输入 / 并选择",
    "Type /": "输入 /",
    "to have the agent generate a plan.": "来让智能体生成计划。",
    "to have the agent generate a plan": "来让智能体生成计划",
    "have the agent generate a plan.": "来让智能体生成计划。",
    "have the agent generate a plan": "来让智能体生成计划",
    "generate a plan.": "生成计划。",
    "generate a plan": "生成计划",
    "plan to have the agent generate a plan.": "plan 来让智能体生成计划。",
    "plan to have the agent generate a plan": "plan 来让智能体生成计划",
    "Never": "从不",
    "Always": "总是",
    "Auto": "自动",
    "Manual": "手动",
    "Ask": "询问",
    "Binary not found": "未找到核心二进制组件",
    "No updates available": "当前已是最新版本",
    "No updates available.": "当前已是最新版本，暂无可用更新。",
    "Up to date": "已是最新版本",
    "Permission denied": "权限不足 / 无访问权限",
    "Permission denied.": "权限不足 / 无访问权限。",
    "Permissions and Memberships": "权限与成员资格",
    "Select all options that apply": "选择所有适用的选项",
    "Press ENTER to continue": "按回车键继续",
    "Additional Context": "附加上下文",
    "Directory not empty": "目录非空",
    "File already exists": "文件已存在",
    "File too large": "文件过大",
    "Filename too long": "文件名过长",
    "Not a directory": "不是有效目录",
    "Review this code": "审核此代码",
    "Review my design": "审核我的设计",
    "Review this paper": "审核此论文/文档",
    "Local Permissions": "项目专属权限",
    "Inherits from global settings. Local permissions have higher priority.": "继承自全局设置。项目专属权限具有更高的优先级。",
    "Inherits from global settings.": "继承自全局设置。",
    "Local permissions have higher priority.": "项目专属权限具有更高的优先级。",
    "Danger Zone": "危险区域",
    "Delete Project": "删除项目",
    "Permanently delete this project and all of its conversations.": "永久删除当前项目及其所有历史对话。",
    "Custom": "自定义",
    "Outside of folders file access policy": "工作文件夹外文件访问策略",
    "Configures how the agent tries to access files outside of its working folders.": "配置智能体尝试访问其工作文件夹之外的文件时的访问策略。",
    "Terminal Command Auto Execution": "终端命令自动执行",
    "Controls whether terminal commands require your approval before running.": "控制终端命令在运行前是否需要您的批准。",
    "Require Review": "需要审查",
    "Add Context": "添加上下文",
    "Media": "媒体",
    "Mentions": "提及",
    "Actions": "操作",
    "Browser": "浏览器",
    "Worktree": "工作树",
    "Projects": "项目",
    "Review Changes": "审核更改",
    "Ask anything, @ to mention, / for actions": "输入任何问题，输入 @ 提及，/ 触发操作",
    "Ask anything, @to mention, /for actions": "输入任何问题，输入 @ 提及，/ 触发操作",
    "Ask anything, @ to mention, / for commands": "输入任何问题，输入 @ 提及，/ 触发命令",
    "Ask anything, @to mention, /for commands": "输入任何问题，输入 @ 提及，/ 触发命令",
    "Overview": "概览",
    "Artifacts": "产物",
    "Conversations": "对话",
    "Not in Project": "不在项目中",
    "Manage project folders, agent settings, and permissions.": "管理项目文件夹、智能体设置和专属权限。",
    "Requires manual review for all terminal commands and file accesses outside of the working folders.": "对所有终端命令以及工作区文件夹之外的文件访问均需要手动审查。",
    "Full Machine": "完整本机访问",
    "All terminal commands require review. The agent can read or write to any file in the machine.": "所有终端命令均需审查。智能体可以读写本机上的任意文件。",
    "Unrestricted": "无限制模式",
    "Disables all safety barriers for maximal iteration velocity.": "禁用所有安全防护以换取最快的迭代速度。",
    "Manually customize individual settings.": "手动自定义各项独立设置。",
    "Always Proceed": "总是直接执行",
    "One Light": "One Light（One 浅色）",
    "Solarized Light": "Solarized Light（Solarized 浅色）",
    "One Dark Pro": "One Dark Pro（One 深色 Pro）",
    "Catppuccin": "Catppuccin（猫布奇诺）",
    "Everforest": "Everforest（森屿青）",
    "Gruvbox Material": "Gruvbox Material（复古暖棕）",
    "Dracula": "Dracula（德古拉）",
    "Monokai": "Monokai（暗黑高彩）",
    "Tokyo Night": "霓虹夜幕（深靛蓝）",
    "Vesper": "Vesper（暮星）",
    "Configure AI models and view your quota.": "配置 AI 模型并查看您的配额与可用点数。",
    "Refresh": "刷新",
    "Model Credits": "模型 AI 点数",
    "Enable AI Credit Overages": "允许 AI 点数超限使用",
    "When toggled on, Antigravity will use your AI credits to fulfill model requests once you're out of model quota. Antigravity will always use your model quota first before using AI credits.": "开启后，Antigravity 始终先使用模型配额。配额用尽后，后续请求将消耗 AI 点数。",
    "Model Quota": "模型配额",
    "View your available model quota and AI credits. Model quota refreshes periodically based on your plan. Enable AI Credit Overages to continue using models when your quota is exhausted.": "查看您的可用模型配额与 AI 点数。模型配额会根据您的订阅计划定期刷新。配额耗尽后，可开启 AI 点数超限使用以继续体验。",
    "Shortcuts": "快捷键",
    "Keyboard shortcuts for quick navigation and control.": "用于快速导航与控制的键盘快捷键。",
    "Recommended": "推荐",
    "Open Conversation Picker": "打开对话选择器",
    "Open File Search": "打开文件搜索",
    "Focus Input": "聚焦输入框",
    "New Conversation": "新建对话",
    "Navigation": "导航",
    "Go Back": "后退",
    "Go Forward": "前进",
    "File Picker": "文件选择器",
    "Scheduled Tasks": "计划任务",
    "Select Previous Conversation": "选择上一个对话",
    "Select Next Conversation": "选择下一个对话",
    "Open Settings": "打开设置",
    "Conversation": "对话",
    "Conversation History": "历史对话",
    "Toggle Model Selector": "切换模型选择器",
    "Toggle Voice Recording": "切换录音",
    "Find in Pane": "在窗格中查找",
    "Layout Controls": "布局控制",
    "Toggle Sidebar": "切换侧边栏",
    "Toggle Auxiliary Pane": "切换辅助窗格",
    "Zoom In": "放大",
    "Zoom Out": "缩小",
    "Give Feedback": "提供反馈",
    "Send Feedback": "发送反馈",
    "Share Feedback": "分享反馈",
    "Provide Feedback": "提供反馈",
    "Feedback Type": "反馈类型",
    "Bug Report": "Bug 报告",
    "Feature Request": "功能请求",
    "Auth and Billing": "账户与计费",
    "General Feedback": "常规反馈",
    "Please describe the feature you'd like to see. The more detailed the requirements, the easier it will be for our team to incorporate your ideas. Some helpful information includes:": "请描述您希望获得的新功能。需求描述越详尽，我们的团队就越容易采纳您的想法。以下是一些建议提供的信息：",
    "What is missing in your workflow": "您的工作流中缺少了什么",
    "What you would like to see to address this gap in your workflow": "您希望通过什么功能来解决这一需求",
    "How this feature would help you and other users": "此功能如何帮助您和其他用户",
    "Describe the feature you would like to see...": "请描述您希望获得的新功能...",
    "Attach a screenshot (optional)": "添加屏幕截图（可选）",
    "Attach Antigravity server logs": "附带 Antigravity 服务器日志",
    "Send feedback as": "发送反馈身份",
    "We recommend attaching logs. Attaching logs will help the Antigravity team act on and prioritize your feedback.": "我们建议附带日志。这将有助于 Antigravity 团队更快速、更有针对性地处理您的问题。",
    "Checking for Updates...": "正在检查更新...",
    "Downloading Update...": "正在下载更新...",
    "Restart to Update": "重启以应用更新",
    "Check for Updates": "检查更新",
    "Update available": "发现新版本",
    "Downloading...": "正在下载...",
    "Update downloaded": "更新已下载完成",
    "Error checking for updates": "检查更新失败",
    "Window": "窗口",
    "Install IDE": "安装 IDE",
    "App": "应用",
    "Inherits from": "继承自",
    "Rules": "规则",
    "Skills": "技能",
    "Plugin": "插件",
    "Plugins": "插件",
    "Customize": "自定义",
    "Setup": "设置",
    "Google AI Pro": "Google AI Pro",
    "Upgrade": "升级",
    "Sign Out": "退出登录",
    "By using this app, you agree to its": "使用本应用即表示您同意其",
    "Terms of Service": "服务条款",
    "Google Drive integration not available": "Google 云端硬盘集成不可用",
    "Select light, dark, or inherit system settings.": "选择浅色、深色，或继承系统设置。",
    "Configure editor-specific behaviors and shortcuts.": "配置编辑器专属行为与快捷键。",
    "Tab": "Tab",
    "Configure tab completion, suggestions, and navigation behavior.": "配置 Tab 补全、建议以及导航行为。",
    "Marketplace": "扩展市场",
    "Marketplace Item URL": "扩展市场项目 URL",
    "Marketplace Gallery URL": "扩展市场图库 URL",
    "Changes the base URL on each extension page. You must restart Antigravity to use the new marketplace after changing this value.": "更改每个扩展页面的基础 URL。更改此值后，必须重启 Antigravity 才能使用新的扩展市场。",
    "Changes the base URL for marketplace search results. You must restart Antigravity to use the new marketplace after changing this value.": "更改扩展市场搜索结果的基础 URL。更改此值后，必须重启 Antigravity 才能使用新的扩展市场。",
    "To modify editor settings, open Settings within the editor window.": "如需修改编辑器设置，请在编辑器窗口中打开“设置”。",
    "Editor": "编辑器",
    "Editor Settings": "编辑器设置",
    "Open Editor Settings": "打开编辑器设置",
    "Configure the browser subagent.": "配置浏览器子智能体。",
    "It requires": "它需要",
    "Google Chrome to be installed.": "安装 Google Chrome。",
    "The browser subagent can be invoked by typing": "浏览器子智能体可以通过输入",
    "/browser": "/browser",
    "PDF Document": "PDF 文档",
    "MCP Resource": "MCP 资源",
    "Browser Page": "浏览器页面",
    "Browser Text": "浏览器文本",
    "Git Commit": "Git 提交",
    "Git Diff": "Git 差异",
    "Directory": "目录",
    "Conversation Width": "对话区宽度",
    "Configure the maximum width of the conversation panel.": "配置对话面板的最大宽度。",
    "New Conversation in Project": "项目内新建对话",
    "Show": "显示",
    "all": "全部",
    "breakdown": "明细",
    "breakdowns": "明细",
    "Configure a chat bot so you can use Jetski directly from Google Chat.": "配置一个聊天机器人，以便您可以直接在 Google Chat 中使用 Jetski。",
    "Jetski Chat": "Jetski 聊天",
    "Setup Jetski Chat": "设置 Jetski 聊天",
    "Bot Name": "机器人名称",
    "Avatar URL": "头像 URL",
    "Enter bot name (optional)": "输入机器人名称（可选）",
    "Enter avatar URL (optional)": "输入头像 URL（可选）",
    "Chat Space": "聊天空间",
    "Continue to help, visit": "如需继续获取帮助，请访问",
    "Please describe the issue in detail. The more actionable your feedback, the quicker our team can address your request. Some helpful information includes:": "请详细描述您遇到的问题。反馈越具可操作性，我们的团队就能越快处理您的请求。以下是一些有用的信息：",
    "Steps to reproduce the issue": "问题复现步骤",
    "Expected behavior": "预期行为",
    "Actual behavior": "实际行为",
    "Any relevant information": "任何相关信息",
    "Any error messages": "任何错误消息",
    "Steps to Reproduce": "复现步骤",
    "Submit": "提交",
    "Describe the bug you encountered...": "请描述您遇到的 Bug...",
    "Please list the steps to reproduce the issue": "请列出复现该问题的步骤",
    "Manage your notification preferences.": "管理您的通知偏好。",
    "Manage application settings.": "管理应用设置。",
    "Refresh quota and credits data": "刷新配额与点数数据",
    "No conversations yet": "暂无对话",
    "No conversation yet": "暂无对话",
    "Add an MCP Server": "添加 MCP 服务器",
    "width": "宽度",
    "priority": "优先级",
    "quota": "配额",
    "credits": "点数",
    "preference": "偏好",
    "preferences": "偏好",
    "application": "应用",
    "notification": "通知",
    "bot": "机器人",
    "space": "空间",
    "visit": "访问",
    "avatar": "头像",
    "name": "名称",
    "messages": "消息",
    "message": "消息",
    "Weekly Limit": "每周限额",
    "Five Hour Limit": "5 小时限额",
    "Hourly Limit": "每小时限额",
    "Daily Limit": "每日限额",
    "Monthly Limit": "每月限额",
    "limit": "限额",
    "limits": "限额",
    "weekly": "每周",
    "hourly": "每小时",
    "customization": "自定义",
    "budget": "额度",
    "available": "可用",
    "to be installed.": "需要安装。",
    "to be installed": "需要安装",
    "or join the": "或加入",
    "Ran command": "已运行命令",
    "Ran commands": "已运行命令",
    "Running command": "正在运行命令",
    "Running commands": "正在运行命令",
    "Run command": "运行命令",
    "Explored files, ran commands, edited files": "已探索文件、已执行命令、已编辑文件",
    "Explored files, ran commands, edited artifact": "已探索文件、已执行命令、已编辑产物",
    "Explored files, ran commands, edited artifacts": "已探索文件、已执行命令、已编辑产物",
    "Running commands, editing files": "正在运行命令、编辑文件",
    "Running commands, editing artifact": "正在运行命令、编辑产物",
    "Running commands, editing artifacts": "正在运行命令、编辑产物",
    "Checking command status": "正在检查命令状态",
    "Checked command status": "已检查命令状态",
    "Analyzing Task Log": "正在分析任务日志",
    "Analyzed Task Log": "已分析任务日志",
    "Analyzing content": "正在分析内容",
    "Analyzed content": "已分析内容",
    "Unknown file edit": "未知文件编辑",
    "termination request": "终止请求",
    "User cancelled agent execution.": "用户已取消智能体执行。",
    "User cancelled agent execution": "用户已取消智能体执行",
    "Agent execution failed.": "智能体执行失败。",
    "Agent execution failed": "智能体执行失败",
    "The agent has encountered an internal error.": "智能体遇到了内部错误。",
    "Used MCP tool": "调用 MCP 工具",
    "Used tool": "调用工具",
    "Generated image": "已生成图像",
    "Browser task": "浏览器任务",
    "Opened browser": "已打开浏览器",
    "Read URL": "读取 URL",
    "Searched web": "网页搜索",
    "Invoked subagent": "调用子智能体",
    "Searched for files": "搜索文件",
    "Searched files": "已搜索文件",
    "Code search": "代码搜索",
    "Internal search": "内部搜索",
    "Select Environment": "选择环境",
    "Local": "本地",
    "Toggle Environment Selector": "切换环境选择器",
    "Toggle Project Selector": "切换项目选择器",
    "Select Billing Model": "选择计费模型",
    "Select Default Branch": "选择默认分支",
    "Select All": "全选",
    "Select Agent": "选择智能体",
    "Select Project": "选择项目",
    "Select Resource(s)": "选择资源",
    "Select Theme": "选择主题",
    "Select Workspace": "选择工作区",
    "Select Worktree": "选择工作树",
    "Select Folder(s)": "选择文件夹",
    "Select category to search...": "选择要搜索的分类...",
    "Select a model in the model selector": "在模型选择器中选择模型",
    "Select a model to send message": "选择要发送消息的模型",
    "Select workspace to send message": "选择要发送消息的工作区",
    "Select your license": "选择你的许可证",
    "Select an option": "选择一个选项",
    "Choose Region": "选择区域",
    "Choose a License": "选择许可证",
    "Open Agent on Reload": "窗口重载时打开智能体面板",
    "Open the agent panel on window reload": "窗口重载时打开智能体面板",
    "Open Browser Setup": "打开浏览器设置",
    "Open Command Palette": "打开命令面板",
    "Open Commit Graph": "打开提交图",
    "Open Conversation": "打开对话",
    "Open Conversation History": "打开对话历史",
    "Open File": "打开文件",
    "Open Keyboard Shortcuts": "打开键盘快捷键",
    "Open Preferences": "打开首选项",
    "Open Preview": "打开预览",
    "Open Project Picker": "打开项目选择器",
    "Open Search": "打开搜索",
    "Open Tabs": "打开标签页列表",
    "Open Terminal": "打开终端",
    "Open Workspace Selector": "打开工作区选择器",
    "Open in Browser": "在浏览器中打开",
    "Open in Built-in Browser": "在内置浏览器中打开",
    "Open in External Browser": "在外部浏览器中打开",
    "Open in New Tab": "在新标签页中打开",
    "Open in New Window": "在新窗口中打开",
    "Open in Preview": "在预览中打开",
    "Open in Preview Tab": "在预览标签页中打开",
    "Open in Side Pane": "在侧边窗格中打开",
    "Open in Tab": "在标签页中打开",
    "Open in Notebook View": "在笔记本视图中打开",
    "Open in Critique": "在 Critique 中打开",
    "Open link": "打开链接",
    "Open plugin page": "打开插件页面",
    "Open project settings": "打开项目设置",
    "Open settings menu": "打开设置菜单",
    "Open skill page": "打开技能页面",
    "Open the change": "打开该更改",
    "Open the page in system browser": "在系统浏览器中打开该页面",
    "Open search in external browser": "在外部浏览器中搜索",
    "Open System Browser": "打开系统浏览器",
    "Open System Preferences": "打开系统偏好设置",
    "Open Launchpad": "打开 Launchpad",
    "Open Hub": "打开 Hub",
    "View Debug": "查看调试",
    "View Diff": "查看差异",
    "View File": "查看文件",
    "View Logs": "查看日志",
    "View Page": "查看页面",
    "View comments": "查看评论",
    "View network request": "查看网络请求",
    "View network requests": "查看网络请求",
    "View or edit comment": "查看或编辑评论",
    "View archived in the sidebar": "在侧边栏中查看已归档",
    "View full search results": "查看完整搜索结果",
    "Toggle Editor": "切换编辑器",
    "Toggle File Viewer": "切换文件查看器",
    "Toggle Overview Panel": "切换概览面板",
    "Toggle Status Bar": "切换状态栏",
    "Toggle Thumbnails": "切换缩略图",
    "Toggle Sidebar, conversations need attention": "切换侧边栏（有对话需要关注）",
    "Show All": "显示全部",
    "Show details": "显示详情",
    "Show or Hide Plugins": "显示或隐藏插件",
    "Show suggestions when typing in the editor": "在编辑器中输入时显示建议",
    "Show temporary and forked workspaces": "显示临时及派生工作区",
    "Show token": "显示令牌",
    "Hide token": "隐藏令牌",
    "Hide Thumbnail Sidebar": "隐藏缩略图侧边栏",
    "Show Thumbnail Sidebar": "显示缩略图侧边栏",
    "Show all resources": "显示全部资源",
    "Show fewer resources": "显示更少资源",
    "Show more results on Agent Market": "在智能体市场显示更多结果",
    "Show settings anyway": "仍然显示设置",
    "Close Sidebar": "关闭侧边栏",
    "Close panel": "关闭面板",
    "Close skills panel": "关闭技能面板",
    "Close Logs Modal": "关闭日志弹窗",
    "Close Other Tabs": "关闭其他标签页",
    "Close Settings": "关闭设置",
    "Close Tab": "关闭标签页",
    "Close Tabs to the Right": "关闭右侧标签页",
    "Close Terminal Tab": "关闭终端标签页",
    "Pin Tab": "固定标签页",
    "Unpin Tab": "取消固定标签页",
    "Tab to Jump": "Tab 键跳转",
    "Tab to Import": "Tab 键导入",
    "Next Page": "下一页",
    "Previous Page": "上一页",
    "Next match": "下一个匹配",
    "Previous match": "上一个匹配",
    "Next question": "下一个问题",
    "Previous question": "上一个问题",
    "Next side question": "下一个侧边问题",
    "Previous side question": "上一个侧边问题",
    "Next Aux Pane Tab": "下一个辅助窗格标签",
    "Previous Aux Pane Tab": "上一个辅助窗格标签",
    "Next toast": "下一个通知",
    "Previous toast": "上一个通知",
    "Collapse Diffs": "折叠差异",
    "Expand Diffs": "展开差异",
    "Collapse queued messages": "折叠排队消息",
    "Expand queued messages": "展开排队消息",
    "Collapse subagents": "折叠子智能体",
    "Expand subagents": "展开子智能体",
    "Collapse idle": "折叠空闲项",
    "Collapse string": "折叠字符串",
    "Expand long string": "展开长字符串",
    "Collapse toast": "折叠通知",
    "Add All": "全部添加",
    "Add Custom Model": "添加自定义模型",
    "Add Model": "添加模型",
    "Add Workspace": "添加工作区",
    "Add Terminal": "添加终端",
    "Add Folder": "添加文件夹",
    "Add Resource": "添加资源",
    "Add Handler": "添加处理器",
    "Add Hook Card": "添加钩子卡片",
    "Add to Chat": "添加到对话",
    "Add to allowlist": "添加到允许列表",
    "Create New": "新建",
    "Create a Project": "创建项目",
    "Create project from scratch": "从零开始创建项目",
    "Create a Plugin with the Agent": "借助智能体创建插件",
    "Create with Prompt": "使用提示词创建",
    "Remove All": "全部移除",
    "Remove audio": "移除音频",
    "Remove policy": "移除策略",
    "Remove resource": "移除资源",
    "Delete Task": "删除任务",
    "Delete Terminal": "删除终端",
    "Delete agent": "删除智能体",
    "Delete plugin": "删除插件",
    "Delete workspace": "删除工作区",
    "Delete Handler": "删除处理器",
    "Delete Hook": "删除钩子",
    "Delete comment": "删除评论",
    "Delete Data Directory": "删除数据目录",
    "Delete Permanently": "永久删除",
    "Delete organization policy": "删除组织策略",
    "Delete repository policy": "删除仓库策略",
    "Rename Conversation": "重命名对话",
    "Edit Conversation Title": "编辑对话标题",
    "Restore Conversation": "恢复对话",
    "Archive This Conversation": "归档此对话",
    "Conversation Archived": "对话已归档",
    "Conversation unavailable": "对话不可用",
    "Conversation turns": "对话轮次",
    "Conversation navigator off": "对话导航器已关闭",
    "Conversation copied as Markdown to clipboard": "对话已以 Markdown 复制到剪贴板",
    "Move Down": "下移",
    "Move Up": "上移",
    "Move to New Group": "移到新分组",
    "Group Actions": "分组操作",
    "Sort By": "排序方式",
    "Sort By Input Model": "按输入模型排序",
    "Sort Projects": "排序项目",
    "Sort Workspaces": "排序工作区",
    "Sort and filter conversations": "排序并筛选对话",
    "Review pending conversations": "审查待处理的对话",
    "Copy Message": "复制消息",
    "Copy as Markdown": "复制为 Markdown",
    "Copy output": "复制输出",
    "Copy response": "复制回复",
    "Copy value": "复制值",
    "Copy email address": "复制邮箱地址",
    "Copy sign-in link": "复制登录链接",
    "Link copied to clipboard.": "链接已复制到剪贴板。",
    "Paste code": "粘贴代码",
    "Paste code here": "在此粘贴代码",
    "Paste key": "粘贴密钥",
    "Paste auth code": "粘贴认证码",
    "Replace with": "替换为",
    "Search conversations...": "搜索对话...",
    "Search files...": "搜索文件...",
    "Search across files...": "跨文件搜索...",
    "Search projects...": "搜索项目...",
    "Search workspaces...": "搜索工作区...",
    "Search for commands...": "搜索命令...",
    "Search for conversations...": "搜索对话...",
    "Search for files in the project...": "在项目中搜索文件...",
    "Search for content to open": "搜索要打开的内容",
    "Search complete": "搜索完成",
    "Search failed": "搜索失败",
    "Search results": "搜索结果",
    "Find in Conversation": "在对话中查找",
    "Clear Search": "清除搜索",
    "Clear filter": "清除筛选",
    "Clear all": "全部清除",
    "Filter resources...": "筛选资源...",
    "Loading apps...": "正在加载应用...",
    "Loading available plugins...": "正在加载可用插件...",
    "Loading custom agents...": "正在加载自定义智能体...",
    "Loading customizations...": "正在加载自定义项...",
    "Loading events...": "正在加载事件...",
    "Loading hooks...": "正在加载钩子...",
    "Loading installed plugins...": "正在加载已安装插件...",
    "Loading instances...": "正在加载实例...",
    "Loading licenses...": "正在加载许可证...",
    "Loading models...": "正在加载模型...",
    "Loading page": "正在加载页面",
    "Loading resources...": "正在加载资源...",
    "Loading skills...": "正在加载技能...",
    "Loading subagent...": "正在加载子智能体...",
    "Loading token usage...": "正在加载令牌用量...",
    "Loading trajectory...": "正在加载轨迹...",
    "Loading workspace customizations...": "正在加载工作区自定义项...",
    "Loading worktrees...": "正在加载工作树...",
    "Loading Notebook View...": "正在加载笔记本视图...",
    "Agent Auto-Fix Lints": "智能体自动修复 Lint",
    "Agent Edits": "智能体编辑",
    "Agent Team": "智能体团队",
    "Agent options": "智能体选项",
    "Agent Hooks Configuration": "智能体钩子配置",
    "Agent Security Settings": "智能体安全设置",
    "Agent security mode": "智能体安全模式",
    "Agent finished": "智能体已完成",
    "Agent stopped": "智能体已停止",
    "Agent encountered an internal error.": "智能体遇到内部错误。",
    "Agent terminated due to error": "智能体因错误而终止",
    "You can prompt the model to try again or start a new conversation if the error persists. See our troubleshooting guide for more help.": "您可以提示模型重试，若错误持续出现，请发起新对话。更多帮助请参阅我们的故障排除指南。",
    "See our troubleshooting guide for more help.": "更多帮助请参阅我们的故障排除指南。",
    "Agent data is not available": "智能体数据不可用",
    "Accept Step": "接受步骤",
    "Reject Step": "拒绝步骤",
    "Cancel Step": "取消步骤",
    "Cancel All Tasks": "取消所有任务",
    "Cancel Generation": "取消生成",
    "Cancel recording": "取消录音",
    "Cancel Sending Message": "取消发送消息",
    "Stop All Subagents": "停止所有子智能体",
    "Stop Subagent": "停止子智能体",
    "Stop Task": "停止任务",
    "Stop Voice Recording": "停止语音录制",
    "Stop recording": "停止录音",
    "Task Log": "任务日志",
    "Task Logs": "任务日志",
    "Task not found": "未找到任务",
    "Continue Response": "继续回复",
    "Explain and Fix": "解释并修复",
    "Debug and fix": "调试并修复",
    "Help me understand the current context.": "帮我理解当前上下文。",
    "Run Now": "立即运行",
    "Send Now": "立即发送",
    "Stop Recording and Send": "停止录音并发送",
    "Mute mic": "静音麦克风",
    "Unmute mic": "取消静音麦克风",
    "Project Settings": "项目设置",
    "Project Folders": "项目文件夹",
    "Project Agent": "项目智能体",
    "Project not found": "未找到项目",
    "Project already exists": "项目已存在",
    "Project management is not available": "项目管理不可用",
    "Workspace Settings": "工作区设置",
    "Workspace Creation": "创建工作区",
    "Workspace File Access": "工作区文件访问",
    "Workspace Web Access": "工作区网络访问",
    "Workspace Command Access": "工作区命令访问",
    "Workspace File Explorer": "工作区文件浏览器",
    "Workspace name cannot be empty": "工作区名称不能为空",
    "Workspace setup warning": "工作区设置警告",
    "Workspace mismatch actions": "工作区不匹配操作",
    "Workspace folder suggestions": "工作区文件夹建议",
    "Fork in Current Workspace": "在当前工作区中派生",
    "Fork in New Workspace": "在新工作区中派生",
    "Fork in Shared Workspace": "在共享工作区中派生",
    "Fork conversation in this folder": "在此文件夹中派生对话",
    "Fork warning": "派生警告",
    "Archive Workspace": "归档工作区",
    "Archive project": "归档项目",
    "Allow List Terminal Commands": "终端命令允许列表",
    "Deny List Terminal Commands": "终端命令拒绝列表",
    "Advanced Command Access": "高级命令访问",
    "Advanced File Access": "高级文件访问",
    "Advanced Web Access": "高级网络访问",
    "Agent Non-Workspace File Access": "智能体非工作区文件访问",
    "Run terminal commands with sandbox restrictions.": "在沙盒限制下运行终端命令。",
    "Terminal commands the agent can execute.": "智能体可执行的终端命令。",
    "Review permissions": "审查权限",
    "Confirm Browser Interaction": "确认浏览器交互",
    "Manage Permissions": "管理权限",
    "Manage Hooks": "管理钩子",
    "Manage Skills": "管理技能",
    "Configure Branches": "配置分支",
    "Configure Worktree Branches": "配置工作树分支",
    "Configure GitHub access policies.": "配置 GitHub 访问策略。",
    "Review Policy": "审查策略",
    "Enable Notifications": "启用通知",
    "Enable Chat": "启用对话",
    "Enable Overages": "启用超额用量",
    "Enable Shell Integration": "启用 Shell 集成",
    "Enable Text Selection": "启用文本选择",
    "Disable Text Selection": "禁用文本选择",
    "Font Size": "字号",
    "Zoom Level": "缩放级别",
    "Tab Speed": "标签建议速度",
    "Debug Mode": "调试模式",
    "General Compactor": "常规压缩器",
    "General Punctuation": "常规标点",
    "General work": "常规工作",
    "Settings Unavailable": "设置不可用",
    "Reset Onboarding": "重置引导流程",
    "Reset to preset": "重置为预设",
    "Switch to Dark Mode": "切换到深色模式",
    "Switch to Light Mode": "切换到浅色模式",
    "Switch Roles": "切换角色",
    "Set the speed of tab suggestions": "设置标签建议速度",
    "Set Project Name": "设置项目名称",
    "Editor background color.": "编辑器背景色。",
    "Editor default foreground color.": "编辑器默认前景色。",
    "Input box background.": "输入框背景色。",
    "Input box border.": "输入框边框色。",
    "Input box foreground.": "输入框前景色。",
    "Input box foreground color for placeholder text.": "输入框占位文本前景色。",
    "Output view background color.": "输出视图背景色。",
    "Output view sticky scroll background color.": "输出视图粘性滚动背景色。",
    "Font size used for a label.": "标签使用的字号。",
    "Layout Hierarchy": "布局层级",
    "Layout Partition": "布局分区",
    "Layout Partitioning": "布局分区",
    "Debug view layout": "调试视图布局",
    "Apply layout results": "应用布局结果",
    "Find roots": "查找根目录",
    "Branch Changes": "分支更改",
    "Stage change": "暂存更改",
    "Stage and commit all changes": "暂存并提交所有更改",
    "Discard unstaged changes": "丢弃未暂存的更改",
    "Revert file changes": "还原文件更改",
    "Commit message cannot be empty": "提交信息不能为空",
    "Commit staged changes": "提交已暂存的更改",
    "Commit succeeded": "提交成功",
    "Push succeeded": "推送成功",
    "Pull Requests": "拉取请求 (PR)",
    "Pull request creation": "创建拉取请求",
    "Open a pull request": "打开拉取请求",
    "Open a merge request": "打开合并请求",
    "Merge Conflict": "合并冲突",
    "Undo to Here": "撤销到此处",
    "Run in a new worktree": "在新的工作树中运行",
    "Run in a new git worktree": "在新的 Git 工作树中运行",
    "Run in your current workspace": "在当前工作区中运行",
    "Download File": "下载文件",
    "Download image": "下载图片",
    "Download video": "下载视频",
    "Download Diagnostics": "下载诊断信息",
    "Upload Files": "上传文件",
    "Upload to Agent": "上传给智能体",
    "Upload to Google Drive": "上传到 Google 云端硬盘",
    "Upload Debug Bundle": "上传调试包",
    "Show in File Explorer": "在文件资源管理器中显示",
    "Show in File Manager": "在文件管理器中显示",
    "Read Files": "读取文件",
    "Read URLs": "读取网址",
    "Read page": "已读取页面",
    "Read Browser Page in Browser": "在浏览器中读取页面",
    "Export Artifact": "导出产物",
    "Install Update": "安装更新",
    "Update Anyway": "仍然更新",
    "Reload app": "重新加载应用",
    "Reload this window.": "重新加载此窗口。",
    "Restart Main Language Server": "重启主语言服务器",
    "Confirm Window Reload": "确认重载窗口",
    "Confirm Undo": "确认撤销",
    "Confirm Selection": "确认选择",
    "Back to": "返回到",
    "Back to home": "返回首页",
    "Generate Share Link": "生成分享链接",
    "Generate personalized rules": "生成个性化规则",
    "Mention Page": "提及页面",
    "Command Center": "命令中心",
    "Command Setup Script": "命令设置脚本",
    "Agent Market Search Results": "智能体市场搜索结果",
    "Connect your account to browse": "连接账户以浏览",
    "Continue with Google": "使用 Google 继续",
    "Continue with Google Cloud": "使用 Google Cloud 继续",
    "Continue with different account": "使用其他账户继续",
    "Sign in again": "重新登录",
    "Sign in with a different account": "使用其他账户登录",
    "Log back in": "重新登录",
    "Log in to use the agent": "登录以使用智能体",
    "Refresh Skills": "刷新技能",
    "Refresh all credentials": "刷新全部凭据",
    "Refresh custom agents": "刷新自定义智能体",
    "Refresh customizations": "刷新自定义项",
    "Refresh skills paths": "刷新技能路径",
    "Write a comment...": "写评论...",
    "Write and edit docs": "编写和编辑文档",
    "Save Comment": "保存评论",
    "Edit Comment": "编辑评论",
    "Submit comment": "提交评论",
    "Submit Appeal": "提交申诉",
    "Pick at most 2 reasons": "最多选择 2 个原因",
    "Input required": "需要输入",
    "Model quota reached": "已达模型配额",
    "Model selector loading": "正在加载模型选择器",
    "Model Label": "模型标签",
    "Add not supported on this list": "此列表不支持添加",
    "Remove not supported on this list": "此列表不支持移除",
    "Set not supported on this list": "此列表不支持设置",
    "write access to this path": "对此路径的写入权限",
    "read access to this path": "对此路径的读取权限",
    "terminal auto execution policy value": "终端自动执行策略值",
    "lint error": "Lint 错误",
    "Models within this group": "本组内的模型",
    "Windows Subsystem for Linux": "适用于 Linux 的 Windows 子系统",
    "Run the app against a Linux environment. Connecting relaunches the app into the selected WSL distro.": "在 Linux 环境中运行应用。连接后会将应用重新启动到所选的 WSL 发行版。",
    "Choose a Passkey": "选择通行密钥 (Passkey)",
    "Select a passkey account to continue:": "选择通行密钥账户以继续：",
    "Select a passkey account to continue": "选择通行密钥账户以继续",
    "Passkey": "通行密钥",
    "Passkeys": "通行密钥",
    "Passkey QR Code": "通行密钥二维码",
    "Scan with your phone": "使用手机扫码",
    "Use a phone or tablet": "使用手机或平板电脑",
    "Security State": "安全状态",
    "Secure Connection": "安全连接",
    "Insecure Connection": "不安全连接",
    "Connection is secure": "连接安全",
    "Connection is not secure": "连接不安全",
    "Certificate valid": "证书有效",
    "Certificate invalid": "证书无效",
    "Script Jail": "脚本安全沙箱",
    "Script execution failed": "脚本执行失败",
    "Script aborted by host": "脚本已被宿主中止",
    "Webview Browser": "内置浏览器",
    "Open in Default Browser": "在默认浏览器中打开",
    "Open Link in New Tab": "在新标签页中打开链接",
    "New Tab": "新标签页",
    "Reload Tab": "重新加载标签页",
    "Duplicate Tab": "复制标签页",
    "Mute Tab": "静音标签页",
    "Unmute Tab": "取消静音标签页",
    "Back": "返回",
    "Forward": "前进",
    "Copy URL": "复制链接",
    "Copy Link Address": "复制链接地址",
    "View Page Source": "查看网页源代码",
    "Inspect Element": "检查元素",
    "Zoom 100%": "缩放 100%",
    "Sidebar": "侧边栏",
    "Display Options": "显示选项",
    "Message input": "消息输入框",
    "Build me a web app": "帮我构建一个 Web 应用",
    "Add a Gemini feature to my app": "给我的应用添加 Gemini 功能",
    "Bring over my setup from other Agentic Developer Tools": "从其他智能体开发工具迁移我的配置",
    "Dismiss suggestion": "关闭建议",
    "Background color picker": "背景颜色选择器",
    "Foreground color picker": "前景颜色选择器",
    "Accent color picker": "强调色选择器",
    "Breadcrumb": "面包屑导航",
    "Record voice memo": "录制语音备忘",
    "Typeahead menu": "预输入菜单",
    "voice memo": "语音备忘",
    "memo": "备忘",
    "typeahead": "预输入",
    "current": "当前",
    "Choose a model": "选择模型",
    "Select model": "选择模型",
    "current model": "当前模型",
    "Group By": "分组方式",
    "Last Updated": "最近更新",
    "Alphabetical (A-Z)": "字母顺序 (A-Z)",
    "Date Added": "添加日期",
    "Subtitles": "副标题",
    "No Subtitle": "无副标题",
    "Filter": "筛选",
    "Scheduled": "已计划",
    "Environment": "环境",
    "None": "无",
    "Fast": "快速",
    "Sort Conversations": "对话排序",
    "Last Prompt": "最新提示词",
    "Archived Only": "仅已归档",
    "Active Only": "仅活跃",
    "Pinned Only": "仅置顶",
    "Unarchived Only": "仅未归档",
    "Last 7 Days": "最近 7 天",
    "Last 24 Hours": "最近 24 小时",
    "Last 30 Days": "最近 30 天",
    "Display": "显示",
    "Project": "项目",
    "Repo": "仓库",
    "Repo default": "仓库默认",
    "Remote Projects": "远程项目",
    "Minimize": "最小化",
    "Maximize": "最大化",
    "No scheduled tasks configured.": "暂无已配置的计划任务。",
    "You have used some of your weekly limit": "您已使用部分每周限额",
    "You have used some of your weekly limit.": "您已使用部分每周限额。",
    "You have used some of your 5-hour limit": "您已使用部分 5 小时限额",
    "You have used some of your 5-hour limit.": "您已使用部分 5 小时限额。",
    "You have used some of your Five Hour Limit": "您已使用部分 5 小时限额",
    "You have used some of your five-hour limit": "您已使用部分 5 小时限额",
    "it will fully refresh in": "它将在以下时间后完全刷新：",
    "If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier.": "若您使用受支持的付费方案，在此期间可使用 AI 点数或升级至更高套餐。",
    "the 5-hour limit does not currently apply.": "当前不适用 5 小时限额。",
    "upgrade to a higher tier": "升级至更高套餐",
    "hours": "小时",
    "minutes": "分钟",
    "days": "天",
    "Folders": "文件夹",
    "including": "包括",
    "Allow/deny agent read access to specific files or directories.": "允许/拒绝智能体读取特定文件或目录。",
    "Allow/deny agent write access to specific files or directories.": "允许/拒绝智能体写入特定文件或目录。",
    "Allow/Deny": "允许/拒绝",
    "Read access": "读取权限",
    "write access": "写入权限",
    "specific files or directories": "特定文件或目录",
    "The browser subagent can be invoked by typing /browser in the conversation input box.": "可以在对话输入框中输入 /browser 来调用浏览器子智能体。",
    "Missing": "缺失",
    "Missing Folder": "缺失文件夹",
    "does not exist": "不存在",
    "Not Found": "未找到",
    "No longer available": "已不可用",
    "Path": "路径",
    "Planning Mode": "规划模式",
    "Planning Mode is ON": "规划模式已开启",
    "Planning Mode is OFF": "规划模式已关闭",
    "Implementation Plan": "实施计划",
    "implementation_plan.md": "实施计划.md",
    "Walkthrough": "变更回顾",
    "walkthrough.md": "变更回顾.md",
    "User Review Required": "需用户审批",
    "Open Questions": "待确认问题",
    "Proposed Changes": "拟定变更",
    "Verification Plan": "验证计划",
    "Automated Tests": "自动化测试",
    "Manual Verification": "手动验证",
    "Proceed": "继续执行",
    "Plan Execution": "计划执行",
    "Approve Plan": "批准计划",
    "Reject Plan": "拒绝计划",
    "Plan approved": "计划已批准",
    "Plan rejected": "计划已拒绝",
    "Creating plan...": "正在生成计划...",
    "Updating plan...": "正在更新计划...",
    "Reviewing plan...": "正在审核计划...",
    "Implementation plan created": "实施计划已创建",
    "Implementation plan updated": "实施计划已更新",
    "Exit Planning Mode": "退出规划模式",
    "Enter Planning Mode": "进入规划模式",
    "Plan Mode": "规划模式",
    "Plan": "计划",
    "Goal Description": "目标描述",
    "Component Name": "组件名称",
    "Default model": "默认模型",
    "Inherit model": "继承模型",
    "Select a model": "选择模型",
    "Model tier": "模型级别",
    "Remaining tokens": "剩余 Token",
    "Remaining": "剩余",
    "Weekly Limit Remaining": "每周限额剩余",
    "5-Hour Limit Remaining": "5 小时限额剩余",
    "Five Hour Limit Remaining": "5 小时限额剩余",
    "Five-Hour Limit Remaining": "5 小时限额剩余",
    "Five-Hour Limit": "5 小时限额",
    "5-Hour Limit": "5 小时限额",
    "5h Limit": "5 小时限额",
    "5h limit": "5 小时限额",
    "5 Hour Limit": "5 小时限额",
    "Claude and GPT Models": "Claude 与 GPT 模型",
    "Gemini Models": "Gemini 模型",
    "Gemini 3.8 Flash": "Gemini 3.8 Flash",
    "Gemini 3.8 Flash using ADC in AGY Enterprise": "AGY 企业版通过 ADC 使用 Gemini 3.8 Flash",
    "Gemini 3.8 Flash using ADC": "通过 ADC 使用 Gemini 3.8 Flash",
    "Enterprise users can now select and use Gemini 3.8 Flash via ADC for agentic tasks.": "企业用户现可通过 ADC 为智能体任务选用 Gemini 3.8 Flash 推理模型。",
    "Application Default Credentials": "应用默认凭据 (ADC)",
    "Application Default Credentials (ADC)": "应用默认凭据 (ADC)",
    "Quoting, /boost, and improved Settings": "划词引用、/boost 与设置优化",
    "Rename": "重命名",
    "Mark Unread": "标记为未读",
    "Mark as Unread": "标记为未读",
    "Mark Read": "标记为已读",
    "Mark as Read": "标记为已读",
    "Pin": "置顶",
    "Unpin": "取消置顶",
    "Archive": "归档",
    "Unarchive": "取消归档",
    "Copy Conversation Name": "复制对话名称",
    "Copy Conversation ID": "复制对话 ID",
    "Copy Project Name": "复制项目名称",
    "Copy Terminal": "复制终端命令",
    "Copy terminal command": "复制终端命令",
    "Conversation Name": "对话名称",
    "Conversation ID": "对话 ID",
    "Workspace Name": "工作区名称",
    "Worktree Name": "工作树名称",
    "Project Name": "项目名称",
    "Copy": "复制",
    "Copied": "已复制",
    "Copied!": "已复制！",
    "Copy Content": "复制内容",
    "Copy Link": "复制链接",
    "Copy Path": "复制路径",
    "Copy Image": "复制图片",
    "Copy prompt": "复制提示词",
    "Copy Command": "复制命令",
    "Copy error": "复制错误信息",
    "Copy error to clipboard": "复制错误信息到剪贴板",
    "Copy Config File Path": "复制配置文件路径",
    "Copy full URL to clipboard": "复制完整 URL 到剪贴板",
    "Copy to clipboard": "复制到剪贴板",
    "Copy File Path": "复制文件路径",
    "Copy File Name": "复制文件名",
    "Copy workspace": "复制工作区",
    "Copy project": "复制项目",
    "Copy debug info": "复制调试信息",
    "Copy Conversation Markdown": "复制对话 Markdown",
    "Copy Trajectory ID": "复制轨迹 ID",
    "Copy the trajectory ID": "复制轨迹 ID",
    "Trajectory ID": "轨迹 ID",
    "Attach the trajectory ID to the feedback form": "将轨迹 ID 附加到反馈表单中",
    "Open in Trajectory Dashboard": "在轨迹仪表盘中打开",
    "Trajectory Metadata": "轨迹元数据",
    "No trajectory metadata available": "暂无轨迹元数据",
    "Delete Conversation": "删除对话",
    "Updated": "已更新",
    "Action Required": "需要操作",
    "Unread": "未读",
    "Active": "活跃",
    "Idle": "空闲",
    "Canceling": "正在取消",
    "Side Question": "侧边提问",
    "Side question answered.": "侧边提问已回答。",
    "Side question answered": "侧边提问已回答",
    "View side question": "查看侧边提问",
    "Minimize side question": "最小化侧边提问",
    "Delete Side Question": "删除侧边提问",
    "Cancel questionnaire": "取消问答",
    "Cancel questionnaire and stop the agent": "取消问答并停止智能体",
    "Amend": "追加提交",
    "Amending...": "正在追加提交...",
    "Amend staged changes into the current commit": "将已暂存改动追加合并至当前提交",
    "Stage and amend all changes into the current commit": "暂存并将所有改动追加合并至当前提交",
    "Amend succeeded": "追加提交成功",
    "Failed to Amend": "追加提交失败",
    "No changes to amend": "没有可追加的改动",
    "No commit to amend": "没有可追加的目标提交",
    "Resolve conflicts first": "请先解决冲突",
    "Best of N settings have moved": "Best of N 设置已迁移",
    "Best of N settings have moved to the Advanced section of General settings.": "Best of N 设置已移至通用设置中的“高级”区域。",
    "CitC settings have moved": "CitC 设置已迁移",
    "CitC settings have moved to the Advanced section of General settings.": "CitC 设置已移至通用设置中的“高级”区域。",
    "Labs settings have moved": "实验室设置已迁移",
    "Labs settings have moved to the Advanced section of General settings.": "实验室设置已移至通用设置中的“高级”区域。",
    "Change VCS in General settings, under Advanced": "在通用设置的“高级”区域中更改版本控制系统",
    "Skills and rules settings": "技能与规则设置",
    "Markdown Artifact Width": "Markdown 产物宽度",
    "Configure the default width of markdown artifacts.": "配置 Markdown 产物的默认显示宽度。",
    "Table Width": "表格宽度",
    "Configure the default width of tables.": "配置表格的默认显示宽度。",
    "Fit to content": "适应内容",
    "Fit to width": "适应宽度",
    "Administrator access (UAC)": "管理员权限 (UAC)",
    "Grant administrator access for": "授予管理员权限至",
    "Grant one-time administrator access": "授予一次性管理员权限",
    "Requesting a one-time administrator (UAC) elevation": "正在请求一次性管理员 (UAC) 权限提升",
    "Yes, allow": "允许授权",
    "Create plugin": "创建插件",
    "Describe a plugin and the agent builds it": "描述插件功能，智能体将自动构建",
    "Delete Skill": "删除技能",
    "Enable recommended skills": "启用推荐技能",
    "Disable recommended skills": "禁用推荐技能",
    "Customizations views": "自定义项视图",
    "Installed by you": "由您安装",
    "Bundled with the app": "随应用内置",
    "Listed in your config": "已在您的配置中列出",
    "Found in this workspace": "在此工作区中找到",
    "No custom agents yet.": "暂无自定义智能体。",
    "No customizations match your search.": "没有匹配您搜索的自定义项。",
    "No skills or rules match this filter.": "没有匹配此筛选条件的技能或规则。",
    "No skills or rules yet.": "暂无技能或规则。",
    "Pre-installed": "预置",
    "Builtin": "内置",
    "Split": "分屏",
    "Split Right": "向右分屏",
    "Split Down": "向下分屏",
    "Replace With New": "替换为新建",
    "Remove From Split": "从分屏中移除",
    "Split Terminal": "拆分终端",
    "Split Conversation Vertically": "垂直分屏对话",
    "Split Conversation Horizontally": "水平分屏对话",
    "Equalize Split Panes": "均分分屏窗格",
    "Restore split view": "恢复分屏视图",
    "Close split view and go to forked conversation": "关闭分屏视图并转到派生的对话",
    "View Split Diff": "查看分屏差异",
    "Resize terminal panes": "调整终端窗格大小",
    "Fork": "派生",
    "Fork Conversation": "派生对话",
    "Create fork in current workspace": "在当前工作区创建派生",
    "Create fork in shared workspace": "在共享工作区创建派生",
    "Create fork in new workspace": "在新建工作区创建派生",
    "Failed to fork conversation": "派生对话失败",
    "Forked from": "派生自",
    "Fork Environment Notice": "派生环境提示",
    "The server returned no conversation to fork into.": "服务器未返回可供派生的对话。",
    "Move to Group": "移动到分组",
    "New Group": "新建分组",
    "Create Group": "创建分组",
    "Delete Group": "删除分组",
    "Rename Group": "重命名分组",
    "Remove from Group": "从分组中移除",
    "No groups yet": "暂无分组",
    "Group Name": "分组名称",
    "Enter group name": "输入分组名称",
    "A group with this name already exists.": "已存在同名分组。",
    "Group By Project": "按项目分组",
    "Group By Workspace": "按工作区分组",
    "Sidebar grouped by project": "侧边栏已按项目分组",
    "Sidebar grouped by workspace": "侧边栏已按工作区分组",
    "New chats will be grouped by workspace.": "新会话将按工作区进行分组。",
    "Maximize Pane": "最大化窗格",
    "Restore Pane": "恢复窗格",
    "Auxiliary Pane": "辅助窗格",
    "Open in Preview Pane": "在预览窗格中打开",
    "No Plugins Available": "暂无可用插件",
    "Pin This Conversation": "置顶此对话",
    "Unpin This Conversation": "取消置顶此对话",
    "Rename This Conversation": "重命名此对话",
    "Forked conversation": "派生的对话",
    "Scratch Files": "暂存文件",
    "No scratch files": "暂无暂存文件",
    "Show Whitespace Changes": "显示空白字符变动",
    "Hide Whitespace Changes": "隐藏空白字符变动",
    "Search Conversations": "搜索对话",
    "Search Projects": "搜索项目",
    "Search Workspaces": "搜索工作区",
    "Scroll to Bottom": "滚动到底部",
    "Code block": "代码块",
    "Code snippet": "代码片段",
    "Comment on Selection": "针对所选内容添加注释",
    "Configure MCP Server": "配置 MCP 服务器",
    "Conversation Log": "对话日志",
    "Copy error messages": "复制错误信息",
    "Failed to display native context menu:": "无法显示原生上下文菜单：",
    "Failed to load media": "加载媒体资源失败",
    "Failed to parse settings. Fix and restart.": "设置解析失败，请修正后重启软件。",
    "Failed to save image:": "保存图片失败：",
    "Loading media...": "正在加载媒体...",
    "More info": "更多信息",
    "No documents": "暂无文档",
    "No matching items": "无匹配项",
    "Reason for opting out": "退出原因",
    "Remote Control channel closed": "远程控制通道已关闭",
    "This cannot be undone.": "此操作无法撤销。",
    "Vetted (Preview)": "官方审核（预览版）",
    "What counts as a document": "哪些内容属于文档",
    "Your changes were not saved. Please try again.": "您的更改未保存，请重试。",
    "License Required": "需要许可证",
    "Project Required": "需要关联项目",
    "Manage License": "管理许可证",
    "A Google Cloud project is required to use Antigravity.": "使用 Antigravity 需要关联 Google Cloud 项目。",
    "A license or project selection is required to use Antigravity.": "使用 Antigravity 需要具备许可证或选择关联项目。",
    "Teamwork": "团队协作",
    "Manage Subagents": "管理子智能体",
    "Active Subagents": "活跃子智能体",
    "Invoke subagent": "调用子智能体",
    "Define subagent": "定义子智能体",
    "Kill subagent": "终止子智能体",
    "Kill all": "终止全部",
    "Waiting for input": "等待输入",
    "Waiting for dependents": "等待依赖任务",
    "Waiting for message": "等待消息",
    "Errored": "已出错",
    "Unspecified": "未指定",
    "Research Agent": "调研智能体",
    "Codebase Researcher": "代码库调研员",
    "Conversation transcript": "对话记录",
    "Transcript logs": "转录日志",
    "Reactive Wakeup": "响应式唤醒",
    "No polling needed": "无需轮询",
    "Subagent conversation": "子智能体对话",
    "Parent agent": "父智能体",
    "Child agent": "子智能体",
    "Isolated branch": "隔离分支",
    "Shared repository": "共享仓库",
    "Workspace directory permissions": "工作区目录权限",
    "Switch workspace": "切换工作区",
    "Add folder to workspace": "添加文件夹到工作区",
    "Remove from workspace": "从工作区移除",
    "MCP Servers": "MCP 服务器",
    "MCP Server": "MCP 服务器",
    "Active MCPs": "活跃 MCP 服务",
    "Connectors": "连接器",
    "Inspect parameters": "检查参数",
    "Tool execution": "工具执行",
    "Tool call": "工具调用",
    "Tool calls": "工具调用",
    "Tool summary": "工具摘要",
    "Tool action": "工具操作",
    "Built-in tools": "内置工具",
    "External tools": "外部工具",
    "Analyzing directory": "分析目录",
    "Analyzed directory": "分析目录",
    "Analyzed": "已分析",
    "Searching the web": "搜索网页",
    "Editing file": "正在编辑文件",
    "Viewing file": "查看文件",
    "Semantic searching": "语义搜索",
    "Sandboxed": "沙盒内",
    "Unsandboxed": "沙盒外",
    "Allowed paths": "允许路径",
    "Denied paths": "拒绝路径",
    "Allowed commands": "允许命令",
    "Denied commands": "拒绝命令",
    "Allowed URLs": "允许的 URL",
    "Denied URLs": "拒绝的 URL",
    "Always allow": "总是允许",
    "Ask every time": "每次询问",
    "Deny by default": "默认拒绝",
    "Allowlist": "白名单",
    "Denylist": "黑名单",
    "Global Permissions": "全局权限",
    "Project permissions": "项目权限",
    "One-shot timer": "单次定时器",
    "Recurring cron": "循环定时任务",
    "Cron expression": "Cron 表达式",
    "Duration in seconds": "持续秒数",
    "Max iterations": "最大执行次数",
    "Timer condition": "定时条件",
    "Early termination": "提前终止",
    "Any message": "任何消息",
    "Specific sender": "特定发送者",
    "Expired": "已过期",
    "Skill": "技能",
    "Rule": "规则",
    "Sidecars": "伴生进程 (Sidecars)",
    "Hooks": "钩子",
    "App Data Directory": "应用数据目录",
    "Artifact": "产物",
    "Artifact metadata": "产物元数据",
    "Loading Antigravity": "正在加载 Antigravity",
    "Setting up...": "正在启动/设置中...",
    "Recent Workspaces": "最近工作区",
    "Clear Cache": "清除缓存",
    "Reset Settings": "重置设置",
    "Log Out": "退出登录",
    "Sign In": "登录",
    "Sign in with Google": "使用 Google 账户登录",
    "Signed in as": "当前登录账户",
    "New version available": "有新版本可用",
    "Automatic Check for Updates": "自动检查更新",
    "Automatic Updates": "自动更新",
    "Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu.": "当有新版本可用时，自动提示您重启应用以完成更新。禁用后，您可以在应用菜单中手动检查更新。",
    "Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu": "当有新版本可用时，自动提示您重启应用以完成更新。禁用后，您仍可通过应用菜单手动检查更新",
    "Automatically prompt you to restart the app when a new update is available.": "当有新版本可用时，自动提示您重启应用以完成更新。",
    "Automatically prompt you to restart the app when a new update is available": "当有新版本可用时，自动提示您重启应用以完成更新",
    "When disabled, you can check for updates manually from the app menu.": "禁用后，您可以在应用菜单中手动检查更新。",
    "When disabled, you can check for updates manually from the app menu": "禁用后，您仍可通过应用菜单手动检查更新",
    "Copy code": "复制代码",
    "Collapse": "折叠",
    "Expand": "展开",
    "Show more": "显示更多",
    "Show less": "显示更少",
    "Details": "详情",
    "Ran": "已运行",
    "Thought": "思考过程",
    "Thinking...": "思考中...",
    "Thinking": "深度思考",
    "Explored": "已探索",
    "Exploring": "正在探索",
    "Edited": "已编辑",
    "Editing": "正在编辑",
    "Viewed": "已查看",
    "Viewing": "正在查看",
    "Searched": "已搜索",
    "Searching": "正在搜索",
    "Working...": "正在工作...",
    "Working": "正在工作",
    "Load older messages": "加载更早消息",
    "Artifact not found": "未找到产物文件",
    "could not be opened": "无法打开",
    "Tool definitions": "工具定义",
    "Subagent definitions": "子智能体定义",
    "Command Palette": "命令面板",
    "Command Palette...": "命令面板...",
    "Palette": "面板",
    "Open Folder...": "打开文件夹...",
    "Open Workspace...": "打开工作区...",
    "Save As...": "另存为...",
    "Save As": "另存为",
    "Save All": "全部保存",
    "Close Window": "关闭窗口",
    "Close Workspace": "关闭工作区",
    "Close Editor": "关闭编辑器",
    "Close Folder": "关闭文件夹",
    "Quit Antigravity": "退出 Antigravity",
    "Exit": "退出",
    "Theme": "主题",
    "Theme Mode": "主题模式",
    "Color theme": "颜色主题",
    "Custom theme": "自定义主题",
    "System": "跟随系统",
    "Follow system": "跟随系统",
    "Inherit from system": "跟随系统设置",
    "Compact": "紧凑",
    "Comfortable": "适中",
    "Wide": "加宽",
    "Full Width": "全宽",
    "Keep computer awake": "保持电脑唤醒",
    "Keep computer awake while running tasks": "运行任务时防止电脑休眠",
    "Prevent the system from sleeping during long-running agent tasks.": "在智能体执行长时间任务期间防止系统进入休眠。",
    "Run in background": "后台运行",
    "Run in background when closed": "关闭窗口后在后台继续运行",
    "Run in background when all windows are closed": "关闭所有窗口后在后台继续运行",
    "Keep Antigravity running in the background when all windows are closed.": "关闭所有窗口后，保持 Antigravity 在系统后台运行。",
    "Auto-check for updates": "自动检查更新",
    "Auto check for updates": "自动检查更新",
    "Automatically check for updates": "自动检查软件更新",
    "Automatically check for and notify about application updates.": "自动检查并提示新版本应用程序更新。",
    "Notification Preferences": "通知偏好设置",
    "Manage your notification preferences": "管理您的通知偏好",
    "Enable Notifications for Agent": "启用智能体通知",
    "Show system notifications when your action is needed or the agent finishes.": "当需要您的操作或智能体完成任务时显示系统通知。",
    "Show system notifications when your action is needed or the agent finishes": "当需要您的操作或智能体完成任务时显示系统通知",
    "Enable system notifications": "启用系统通知",
    "Enable system notifications on task completion": "任务完成时发送系统通知",
    "Task completion notifications": "任务完成通知",
    "Receive desktop notifications when background tasks or agent turns finish.": "当后台任务或智能体轮次完成时接收桌面通知。",
    "Play sound on task completion": "任务完成时播放提示音",
    "Sound effects": "声音效果",
    "Sound": "声音",
    "Sounds": "声音",
    "Enable Sounds for Agent": "启用智能体提示音",
    "Play a sound when your action is needed or the agent finishes.": "当需要您的操作或智能体完成任务时播放提示音。",
    "Play a sound when your action is needed or the agent finishes": "当需要您的操作或智能体完成任务时播放提示音",
    "Volume": "音量",
    "Set the volume of agent sounds.": "设置智能体提示音的音量。",
    "Set the volume of agent sounds": "设置智能体提示音的音量",
    "Agent sounds": "智能体提示音",
    "Agent sound": "智能体提示音",
    "No Project": "无项目",
    "Invalid Tool Call": "无效的工具调用",
    "Invalid tool call": "无效的工具调用",
    "Main Agent": "主智能体",
    "Main Agent (Default)": "主智能体（默认）",
    "Default Tools": "默认工具",
    "Default tools": "默认工具",
    "Default prompt sections": "默认提示词小节",
    "Default prompts": "默认提示词",
    "Switch off default tools": "关闭默认工具",
    "Switch off default prompts": "关闭默认提示词",
    "Switch off default prompt sections": "关闭默认提示词小节",
    "Add back tools": "重新添加工具",
    "Cannot display binary file": "无法显示二进制文件",
    "Binary file cannot be displayed": "无法显示二进制文件",
    "Unable to display binary file": "无法显示二进制文件",
    "Command canceled": "命令已取消",
    "Command cancelled": "命令已取消",
    "Canceled on restart": "重启时已取消",
    "Cancelled on restart": "重启时已取消",
    "Working outside of a project": "在项目外部工作",
    "Working outside of a project.": "在项目外部工作。",
    "Good response": "好评回复",
    "Bad response": "差评回复",
    "More Actions": "更多操作",
    "More actions": "更多操作",
    "More options": "更多选项",
    "Pin Conversation": "置顶对话",
    "Pin conversation": "置顶对话",
    "Unpin Conversation": "取消置顶对话",
    "Archive conversation": "归档对话",
    "Pinned Conversations": "置顶对话",
    "pinned conversations": "置顶对话",
    "Pinned Conversation": "置顶对话",
    "Pinned": "已置顶",
    "Unpinned": "未置顶",
    "Recent Conversations": "最近对话",
    "All Conversations": "全部对话",
    "Other Conversations": "其他对话",
    "Undo to this point": "撤销至此处",
    "At mention code block": "提及代码块",
    "Add inline comment": "添加行内注释",
    "Fold code block": "折叠代码块",
    "User message": "用户消息",
    "Send message": "发送消息",
    "Agent execution terminated due to error.": "智能体执行因错误而终止。",
    "Agent execution terminated due to error": "智能体执行因错误而终止",
    "Agent execution terminated": "智能体执行已终止",
    "See all": "查看全部",
    "Media actions": "媒体操作",
    "Overview tab": "概览标签页",
    "Review tab": "评审标签页",
    "Terminal tab": "终端标签页",
    "Resolve Merge": "解决合并",
    "Add comment": "添加注释",
    "Open in Remote Control": "在远程控制中打开",
    "Continue your work from another device with Remote Control. Scan the QR code or open the link below.": "借助远程控制从另一台设备继续工作。请扫描下方二维码或打开下方链接。",
    "Continue your work from another device with Remote Control. Scan the QR code or open the link below": "借助远程控制从另一台设备继续工作。请扫描下方二维码或打开下方链接",
    "Continue your work from another device with Remote Control.": "借助远程控制从另一台设备继续工作。",
    "Continue your work from another device with Remote Control": "借助远程控制从另一台设备继续工作",
    "Continue your work from another device": "从另一台设备继续工作",
    "Scan the QR code or open the link below.": "扫描二维码或打开下方链接。",
    "Scan the QR code or open the link below": "扫描二维码或打开下方链接",
    "Scan the QR code": "扫描二维码",
    "open the link below.": "打开下方链接。",
    "open the link below": "打开下方链接",
    "Remote Control": "远程控制",
    "Scan the code to open this device in Remote Control, or copy link.": "扫描二维码以在远程控制中打开此设备，或复制链接。",
    "Scan the code to open this device in Remote Control, or copy link": "扫描二维码以在远程控制中打开此设备，或复制链接",
    "Scan the code to open this device in Remote Control, or": "扫描二维码以在远程控制中打开此设备，或",
    "Scan the code to": "扫描二维码以",
    "open this device in Remote Control": "在远程控制中打开此设备",
    "this device in Remote Control": "在远程控制中的此设备",
    "Control": "控制",
    "Scan the code to open this device": "扫描二维码以打开此设备",
    "in Remote Control": "在远程控制中",
    "or copy link.": "或复制链接。",
    "or copy link": "或复制链接",
    "Link copied": "链接已复制",
    "Link copied!": "链接已复制！",
    "Scan the code": "扫描二维码",
    "Scan code": "扫描二维码",
    "QR Code": "二维码",
    "Connect device": "连接设备",
    "Connect your device": "连接您的设备",
    "Open on your mobile device": "在移动设备上打开",
    "Open on this device": "在此设备上打开",
    "This device": "此设备",
    "Tool Execution Policy": "工具执行策略",
    "Auto-Execution Policy": "自动执行策略",
    "Auto Execution Policy": "自动执行策略",
    "Execution Policy": "执行策略",
    "Controls whether terminal commands require approval before running": "控制终端命令在运行前是否需要人工审批",
    "Controls whether terminal commands require approval before running.": "控制终端命令在运行前是否需要人工审批。",
    "always-proceed": "总是直接执行",
    "Always proceed (Run without asking)": "总是直接执行（无需询问）",
    "request-review": "请求人工审查",
    "Request review (Ask before every command)": "请求人工审查（每次运行命令前询问）",
    "Proceed in Sandbox": "在沙盒中执行",
    "proceed-in-sandbox": "在沙盒中直接执行",
    "Proceed in sandbox (Run in sandbox without asking)": "在沙盒中直接执行（沙盒内无需询问）",
    "Strict": "严格模式",
    "Strict (Ask for all tools)": "严格模式（所有工具调用均需确认）",
    "Agent decides": "智能体自主决定",
    "agent-decides": "智能体自主决定",
    "Agent decides (Request review when recommended)": "智能体自主决定（仅在有风险时请求审查）",
    "Asks for review": "询问审查",
    "Ask for review": "询问审查",
    "asks-for-review": "询问审查",
    "Turbo": "无限制",
    "Turbo mode": "无限制模式",
    "Learn more about Turbo mode": "了解关于无限制模式的更多信息",
    "Every command requires approval.": "每条命令都需要审批。",
    "Every command requires approval": "每条命令都需要审批",
    "Ask before sensitive operations.": "在执行敏感操作前询问。",
    "Ask before sensitive operations": "在执行敏感操作前询问",
    "Run all commands without restrictions.": "无限制运行所有命令。",
    "Run all commands without restrictions": "无限制运行所有命令",
    "Run all commands in sandbox without restrictions.": "在沙盒中无限制运行所有命令。",
    "Run all commands in sandbox without restrictions": "在沙盒中无限制运行所有命令",
    "Run in sandbox without asking.": "在沙盒中直接运行，无需询问。",
    "Run in sandbox without asking": "在沙盒中直接运行，无需询问",
    "Every tool requires approval.": "每个工具调用均需审批。",
    "Every tool requires approval": "每个工具调用均需审批",
    "Learn more about": "了解更多关于",
    "Configure when follow-up messages are sent.": "配置后续跟进消息的发送时机。",
    "Configure when follow-up messages are sent": "配置后续跟进消息的发送时机",
    "Queue": "排队等待",
    "Send Immediately": "立即发送",
    "Steer": "实时插话指导",
    "Interrupt": "中断当前执行",
    "Controls the actions the agent can take.": "控制智能体可以执行的具体操作范围。",
    "Controls the actions the agent can take": "控制智能体可以执行的具体操作范围",
    "Whether the agent asks you to review its documents.": "控制智能体是否提请您审查其生成的文档产物。",
    "Whether the agent asks you to review its documents": "控制智能体是否提请您审查其生成的文档产物",
    "Modify permissions for files, terminal, and MCP tools.": "修改针对文件系统、终端命令以及 MCP 工具的安全权限。",
    "Modify permissions for files, terminal, and MCP tools": "修改针对文件系统、终端命令以及 MCP 工具的安全权限",
    "You can upgrade to a Google AI Ultra plan to receive higher rate limits.": "您可以升级至 Google AI Ultra 计划以获得更高额度的调用速率上限。",
    "You can upgrade to a Google AI Ultra plan to receive higher rate limits": "您可以升级至 Google AI Ultra 计划以获得更高额度的调用速率上限",
    "Keyboard Shortcuts": "键盘快捷键",
    "Narrow": "紧凑",
    "Terminal Sandbox": "终端沙盒",
    "Sandbox Mode": "沙盒模式",
    "Enable Sandbox Mode (Preview)": "启用沙盒模式（预览）",
    "Enable Sandbox Mode": "启用沙盒模式",
    "Sandbox Mode (Preview)": "沙盒模式（预览）",
    "Enable Terminal Sandbox": "启用终端沙盒",
    "Restricts agent tools to a secure, isolated local sandbox.": "将智能体工具限制在安全、隔离的本地沙盒环境中。",
    "Restricts agent tools to a secure, isolated local sandbox": "将智能体工具限制在安全、隔离的本地沙盒环境中",
    "Run agent commands inside a restricted sandbox environment for added security.": "在受限沙盒环境中运行智能体命令以提高系统安全性。",
    "Run agent commands inside a restricted sandbox environment": "在受限沙盒环境中运行智能体命令",
    "for added security.": "以提高安全性。",
    "Commands executed outside the sandbox require approval.": "在沙盒外执行的命令必须经过用户明确批准。",
    "Commands executed outside the sandbox require explicit user confirmation.": "在沙盒外执行的命令需要用户显式确认。",
    "Sandbox Allowed Domains": "沙盒允许访问的域名",
    "Security Presets": "安全预设",
    "Custom Preset": "自定义预设",
    "Standard Preset": "标准预设",
    "Strict Preset": "严格预设",
    "Inherit Global": "继承全局",
    "Inherits Global": "继承全局",
    "Inherit Global Permissions": "继承全局权限",
    "Inherit Global Permissions.": "继承全局权限。",
    "Inherits your Global Permissions when working in this project.": "在此项目中工作时继承您的全局权限。",
    "Inherits your Global Permissions when working in this project": "在此项目中工作时继承您的全局权限",
    "Inherits your Global Permissions": "继承您的全局权限",
    "Manually customize individual settings": "手动自定义各项独立设置",
    "also includes": "在当前项目中工作时亦继承",
    "When working in this project.": "在当前项目中工作时。",
    "When working in this project": "在当前项目中工作时",
    "This project was created for": "此项目创建用于",
    "automation. Automations do not inherit Global Permissions.": "自动化任务。自动化任务不会继承全局权限。",
    "Automations do not inherit Global Permissions.": "自动化任务不会继承全局权限。",
    "Automations do not inherit Global Permissions": "自动化任务不会继承全局权限",
    "Configures how the agent tries to access files outside of its working folders": "配置智能体尝试访问其工作文件夹之外的文件时的访问策略",
    "Controls whether terminal commands require your approval before running": "控制终端命令在运行前是否需要您的批准",
    "Permission Preset": "权限预设",
    "Permission Presets": "权限预设",
    "Permission Settings": "权限设置",
    "Agent Settings (For Project)": "智能体设置（适用于项目）",
    "Requires manual review for all terminal commands and file accesses outside of the working folders": "对所有终端命令以及工作区文件夹之外的文件访问均需要手动审查",
    "All terminal commands require review.": "所有终端命令均需审查。",
    "The agent can read or write to any file in the machine.": "智能体可以读写本机上的任意文件。",
    "Useful for typical development with an emphasis on security. It prioritizes safety over speed by requiring manual approval for all terminal commands and files outside the project directory.": "适用于注重安全性的常规开发场景。通过要求对所有终端命令及项目目录之外的文件操作进行手动批准，将安全性置于速度之上。",
    "Useful for tasks that require file access across your full machine. The agent has full read and write access to all local files, but all proposed terminal commands require manual review and approval before running.": "适用于需要跨整台计算机访问文件的任务。智能体对所有本地文件拥有完全读写权限，但所有拟执行的终端命令在运行前均需手动审查与批准。",
    "A high-risk mode that disables all safety barriers. The agent operates with full system access, auto-executes all terminal commands, and reads or writes to all local files without review prompts.": "高风险模式，禁用所有安全防护。智能体拥有完整的系统访问权限，会自动执行所有终端命令，并在读写任意本地文件时均不弹出审查提示。",
    "managed by your organization": "由您的组织统一管理",
    "Disabled by organization policy": "已由组织策略禁用",
    "Non-Workspace File Access": "工作区外文件访问",
    "Non-Workspace File Access Policy": "工作区外文件访问策略",
    "File Access Policy": "文件访问策略",
    "Controls whether the agent can read or write files outside the current workspace root": "控制智能体是否可以读写当前工作区根目录之外的文件",
    "Controls whether the agent can read or write files outside the current workspace root.": "控制智能体是否可以读写当前工作区根目录之外的文件。",
    "Internet Access Policy": "网络访问策略",
    "Controls whether the agent can make network requests": "控制智能体是否可以发起网络外部请求",
    "Controls whether the agent can make network requests.": "控制智能体是否可以发起网络外部请求。",
    "Allow agent access to .gitignore files": "允许智能体访问 .gitignore 忽略的文件",
    "Allow agent access to .gitignore files.": "允许智能体访问 .gitignore 忽略的文件。",
    "Allow": "允许",
    "Deny": "拒绝",
    "Permission Grants": "权限授予规则",
    "Global permission grants": "全局权限规则",
    "Project-scoped permission grants": "项目专属权限规则",
    "Command Allowlist": "命令白名单",
    "Command Denylist": "命令黑名单",
    "Command Allowlist / Denylist": "命令白名单 / 黑名单",
    "Specify terminal commands that are always permitted or always blocked.": "指定始终允许直接执行或始终禁止执行的终端命令。",
    "Browser Allowlist": "浏览器白名单",
    "Restrict which domains the agent's browser tools can navigate to.": "限制智能体浏览器工具可以访问的域名范围。",
    "Define global allow/deny rules for specific files, commands, and URLs.": "为特定的文件路径、终端命令及网络 URL 定义全局允许/拒绝规则。",
    "Add Path": "添加路径",
    "Add Command": "添加命令",
    "Add URL": "添加 URL",
    "Add Domain": "添加域名",
    "Add Rule": "添加规则",
    "Edit rule": "编辑规则",
    "Remove rule": "移除规则",
    "Delete rule": "删除规则",
    "Artifact Review Mode": "产物审查模式",
    "Artifact Review": "产物审查",
    "Controls when the agent asks for artifact review": "控制智能体何时向用户提请产物审查",
    "Controls when the agent asks for artifact review.": "控制智能体何时向用户提请产物审查。",
    "Override artifact review behavior per project.": "在当前项目中覆盖产物审查行为设置。",
    "Browser JavaScript Execution": "浏览器 JavaScript 执行策略",
    "Browser JS Execution Policy": "浏览器 JS 执行策略",
    "Controls whether the browser tool can execute JavaScript on web pages.": "控制浏览器工具是否可以在网页上执行 JavaScript 脚本。",
    "Enable Remote Control": "启用远程控制",
    "Remote Control Hostname": "远程控制主机名",
    "Allow controlling this agent instance remotely via CLI or web.": "允许通过命令行工具或 Web 端远程控制当前智能体实例。",
    "Staying disconnected: Remote Control user setting is off": "保持断开：远程控制用户设置已关闭",
    "Data & Storage": "数据与存储",
    "Data and Storage": "数据与存储",
    "Storage": "存储空间",
    "Clear temporary data and cached assets.": "清除临时数据和缓存资源。",
    "Reset all settings": "重置所有设置",
    "Reset all settings to default": "恢复所有设置为默认值",
    "Restore all settings back to their factory default values.": "将所有配置选项还原为出厂默认设置。",
    "Open configuration folder": "打开配置所在文件夹",
    "Open application logs": "打开应用程序日志",
    "Open Logs Folder": "打开日志文件夹",
    "Data storage path": "数据存储路径",
    "AI Credits": "AI 点数",
    "Use AI credits": "使用个人 AI 点数",
    "Use Hydrogen for better quality with lower quota usage.": "使用 Hydrogen 可获得更好的质量，同时消耗更少配额。",
    "Consume personal tier credits for faster inference and higher rate limits.": "使用个人等级点数以获得更快的推理速度和更高的调用限额。",
    "Account & Profile": "账户与个人中心",
    "Manage subscription": "管理订阅计划",
    "Manage Google account": "管理 Google 账户",
    "Manage Antigravity app settings.": "管理 Antigravity 应用程序偏好设置。",
    "Keep the app accessible from the menu bar and running in the background when all windows are closed.": "关闭所有窗口后，保持应用常驻系统托盘并继续在后台运行。",
    "Work with local agents from another device.": "支持从其他设备远程协同与控制本地智能体。",
    "Browser settings have moved": "浏览器设置已迁移",
    "Browser settings have moved to the Browser section of General settings.": "浏览器设置已移动到“常规设置”的“浏览器”板块中。",
    "Go to General settings": "前往常规设置",
    "Models & Usage": "模型配额与用量",
    "Manage your model quota and credits.": "管理您的模型配额与个人 AI 点数。",
    "Show Selection Actions": "显示划词快捷操作",
    "Show Selection Actions when selecting text": "选中文本时显示划词操作",
    "Show \"Edit\" and \"Chat\" buttons when selecting text in the editor.": "在编辑器中选中代码或文本时，浮动显示“编辑”与“聊天”快捷按钮。",
    "Selection Actions": "划词操作",
    "Previous Pane Tab": "切换到上一个窗格",
    "Next Pane Tab": "切换到下一个窗格",
    "Toggle Terminal": "切换终端面板",
    "Add to Chat/Quote": "添加到对话或引用",
    "Try out early-stage features before they ship. These may change or be removed at any time.": "在正式发布前抢先体验早期新特性。这些功能可能会随时变更或移除。",
    "Experimental features": "实验性功能",
    "Conversation Sharing": "对话分享",
    "Generate a link that lets any Googler load a read-only copy of a conversation. Sharing exports the conversation history to your public x20 folder, so it needs that folder to be readable by others.": "生成一个只读对话分享链接。分享操作会将对话记录导出至公开目录，需要该目录对外具备读取权限。",
    "Inline Actions": "内联操作卡片",
    "Show a floating notification card when background conversations need your input. Answer questions, approve commands, and grant permissions without leaving your current conversation. Share feedback at go/inline-actions-feedback.": "当后台对话需要您的输入时显示浮动通知卡片。无需切换离开当前对话即可直接回答问题、审批命令及授予权限。",
    "CitC Settings": "CitC 工作区设置",
    "Manage settings specific to Google CitC workspaces development.": "管理专用于 Google CitC 工作区开发的配置项。",
    "Best of N": "Best of N 策略配置",
    "Manage how Best of N sets up the workspaces its arms run in.": "配置 Best of N 在各分支运行时的工作区环境。",
    "Developer-only tools. These settings are stored locally in this browser and do not affect other users.": "仅限开发者使用的内部工具。这些设置仅保存在本地，不会影响其他用户。",
    "Regroup Google3 Chats": "重新归类 Google3 对话",
    "Google3 chats will be regrouped into their workspaces in the sidebar.": "侧边栏中的 Google3 对话将按所属工作区重新归类分组。",
    "This migration may mess up your settings, chats, and sidebar.": "此项迁移可能会影响您的偏好设置、对话记录及侧边栏布局。",
    "Follow the guide at go/jetski-project-migration to back up your data and run the migration.": "请按照 go/jetski-project-migration 指南备份您的数据后再执行迁移。",
    "Google Kubernetes Engine (Remote)": "Google Kubernetes Engine（远程）",
    "Google Cloud Bigtable Admin": "Google Cloud Bigtable 管理",
    "Google Cloud CLI (Preview)": "Google Cloud CLI（预览版）",
    "Google Cloud Apigee API hub": "Google Cloud Apigee API Hub",
    "Knowledge Catalog": "Knowledge Catalog 数据资产目录",
    "MCP Toolbox for Databases": "数据库 MCP 工具箱 (MCP Toolbox for Databases)",
    "Oracle Database": "Oracle 数据库",
    "Google Home Developer": "Google Home 开发者",
    "Perplexity Ask": "Perplexity 搜索 (Perplexity Ask)",
    "Sequential Thinking": "顺序思考 (Sequential Thinking)",
    "Sonatype Guide": "Sonatype 指南 (Sonatype Guide)",
    "Google Maps Platform Code Assist": "Google Maps Platform 编程助手",
    "ArizeTracingAssistant": "Arize Tracing 助手",
    "Google Developer Knowledge": "Google 开发者知识库",
    "Android Management API": "Android 管理 API",
    "Google Cloud Resource Manager": "Google Cloud 资源管理器",
    "Vertex AI Search": "Vertex AI 搜索",
    "Google Cloud Logging": "Google Cloud 日志",
    "Google Managed Service for Apache Kafka": "Google Cloud 托管 Apache Kafka 服务",
    "Google Cloud Monitoring": "Google Cloud 监控",
    "Google Cloud Quotas": "Google Cloud 配额管理",
    "Chrome DevTools for agents": "面向智能体的 Chrome DevTools",
    "Cloud Run": "Cloud Run",
    "Search MCP servers...": "搜索 MCP 服务器...",
    "Search MCP servers": "搜索 MCP 服务器",
    "Available MCP Servers": "可用 MCP 服务器",
    "All MCP Servers": "全部 MCP 服务器",
    "Featured MCP Servers": "精选 MCP 服务器",
    "Custom MCP Server": "自定义 MCP 服务器",
    "Add Custom MCP Server": "添加自定义 MCP 服务器",
    "Install MCP Server": "安装 MCP 服务器",
    "Add Server": "添加服务器",
    "Remove MCP Server": "移除 MCP 服务器",
    "Configured MCP Servers": "已配置的 MCP 服务器",
    "Investigate and fix software issues using AI-powered root cause analysis. This MCP server connects to your Antimetal account to search issues, read investigative reports with causal graphs, retrieve observability artifacts (logs, traces, metrics), and apply remediations—directly from your AI tools.": "利用 AI 驱动的根因分析调查并修复软件问题。该 MCP 服务器可连接到您的 Antimetal 账户，支持检索问题、阅读带因果关系图的调查报告、提取可观测性产物（日志、链路追踪、指标），并直接在您的 AI 工具中应用修复方案。",
    "Query and act on your marketing, analytics, CRM, e-commerce, and warehouse data across 325+ connectors (Meta Ads, Google Ads, TikTok Ads, GA4, HubSpot, Salesforce, Shopify, Stripe, BigQuery, Snowflake, and more) using natural language. Read live data and write changes back (pause or enable campaigns, set budgets, upload conversions) with no SQL and no custom integrations.": "通过自然语言查询并操作跨 325+ 个连接器（Meta Ads、Google Ads、TikTok Ads、GA4、HubSpot、Salesforce、Shopify、Stripe、BigQuery、Snowflake 等）的营销、分析、CRM、电商及数据仓库数据。无需编写 SQL 或定制集成，即可读取实时数据并回写变更（如暂停/启用营销活动、调整预算、上传转化数据）。",
    "Query your GitLab SDLC as a knowledge graph. Orbit indexes groups, projects, source code, merge requests, pipelines, work items, and security findings into a single graph so agents can answer blast radius, onboarding, and dependency mapping questions by traversing real relationships instead of grepping across separate systems.": "将您的 GitLab 软件开发生命周期 (SDLC) 作为知识图谱进行查询。Orbit 会将群组、项目、源码、合并请求 (MR)、流水线、工作项及安全漏洞索引到一个统一的图谱中，使智能体能通过遍历真实关联关系来解答影响范围 (blast radius)、新人上手以及依赖拓扑映射等问题，而无需在不同系统间进行机械 grep 搜索。",
    "Enable Antigravity to deploy apps to Google Cloud Run.": "让 Antigravity 能够直接将应用部署到 Google Cloud Run 无服务器容器平台。",
    "Ask questions. Get answers. The MCP is a server your coding agent talks to. Ask a question in English. It runs the query against your PostHog data. The answer lands in your editor. No SQL. No dashboards. No tabs full of charts you forgot you opened. Try things like: - \"How many unique users signed up in the last 7 days, broken down by day?\" - \"Create an A/B test for our pricing page that measures conversion to checkout.\" - \"What are the top 5 errors in my project this week?\"": "提出问题，获取答案。该 MCP 服务器为您的编程智能体提供数据对话能力。直接用自然语言提问，它将对您的 PostHog 数据执行查询，并直接在编辑器中返回结果。无需编写 SQL，无需翻找仪表盘，也无需打开一堆遗忘的图表标签页。您可以尝试提问：“过去 7 天每天有多少独立用户注册？”、“为定价页面创建 A/B 测试以衡量结账转化率”、“本周我项目中排名前 5 的错误是什么？”",
    "Search and reference over 600,000 real-world app screens, user flows, and UI patterns from Mobbin directly within your AI tools.": "直接在您的 AI 工具中检索并参考来自 Mobbin 的 60 多万个真实移动应用界面、用户旅程流程及 UI 设计模式。",
    "Build, edit, deploy, and manage full-stack web apps with Lovable, the AI-powered app builder, using natural language. This MCP server connects your AI client to Lovable so you can create projects and workspaces, send build instructions to the Lovable agent, inspect generated code via diffs and file trees, read and write project knowledge, manage Postgres databases and connectors, and deploy apps directly from your AI tools.": "通过自然语言使用 AI 应用构建工具 Lovable 构建、编辑、部署和管理全栈 Web 应用。该 MCP 服务器将您的 AI 客户端连接至 Lovable，支持创建项目与工作区、向 Lovable 智能体发送构建指令、通过 Diff 和文件树审查生成代码、读写项目知识库、管理 Postgres 数据库与连接器，并直接在 AI 工具中完成应用部署。",
    "The GKE remote MCP server provides read write access to your GKE Kubernetes resources. It allows an AI agent to inspect and observe your environment.": "GKE 远程 MCP 服务器提供对您 GKE Kubernetes 资源的读写访问权限，允许 AI 智能体检查和观测您的集群与运行环境。",
    "The Dart and Flutter MCP server exposes Dart (and Flutter) development tool actions to compatible AI-assistant clients.": "Dart 与 Flutter MCP 服务器向兼容的 AI 助手客户端开放 Dart（及 Flutter）开发工具的各项操作指令。",
    "The Firebase Model Context Protocol (MCP) Server gives AI-powered development tools the ability to work with your Firebase projects and your app's codebase.": "Firebase MCP 服务器让 AI 驱动的开发工具具备协同操作 Firebase 项目及应用程序代码库的能力。",
    "The Genkit Model Context Protocol (MCP) Server gives AI-powered development tools the ability to build, debug and inspect your Genkit app.": "Genkit MCP 服务器让 AI 驱动的开发工具具备构建、调试和检查 Genkit 应用的能力。",
    "The gopls Model Context Protocol (MCP) server provides tools for semantic code analysis, live diagnostics, and transformation of your Go codebase.": "gopls MCP 服务器为您的 Go 代码库提供语义代码分析、实时诊断以及代码重构转换工具。",
    "Interact with your BigQuery data using natural language. This MCP server allows you to securely connect to your datasets to search the datasets, inspect table metadata, execute SQL queries, generate time-series forecasts, and perform contribution analysis directly from your AI tools.": "使用自然语言与您的 BigQuery 数据交互。该 MCP 服务器让您能够安全连接到数据集，直接在 AI 工具中搜索数据集、检查数据表元数据、执行 SQL 查询、生成时间序列预测并执行贡献度归因分析。",
    "The AlloyDB for PostgreSQL remote MCP server lets you access and run AlloyDB tools to manage AlloyDB clusters and instances, manage users, create and restore backups, administer users, import and export data, and run SQL queries from your AI-enabled development environments and AI agent platforms.": "AlloyDB for PostgreSQL 远程 MCP 服务器让您能从 AI 开发环境和智能体平台访问并运行 AlloyDB 工具，用以管理集群与实例、管理用户权限、创建与恢复备份、导入导出数据以及执行 SQL 查询。",
    "The Bigtable Admin remote MCP server lets you manage Bigtable resources.": "Bigtable Admin 远程 MCP 服务器让您能够全面管理 Google Cloud Bigtable 资源。",
    "Manage Google Cloud resources with gcloud and bq CLI tools in a remote sandbox environment": "在远程沙盒环境中通过 gcloud 和 bq 命令行工具管理 Google Cloud 云资源",
    "The Cloud SQL remote MCP server lets you access and run Cloud SQL tools to manage Cloud SQL instances, manage users, create and restore backups, administer users, import and export data, and run SQL queries from your AI-enabled development environments and AI agent platforms.": "Cloud SQL 远程 MCP 服务器让您能从 AI 开发环境和智能体平台访问并运行 Cloud SQL 工具，用以管理实例、管理用户权限、创建与恢复备份、导入导出数据以及执行 SQL 查询。",
    "The Spanner remote MCP server lets you access and run Spanner tools to create, manage, and query Spanner resources from your AI-enabled development environments and AI agent platforms.": "Spanner 远程 MCP 服务器让您能从 AI 开发环境和智能体平台访问并运行 Spanner 工具，以创建、管理和查询 Spanner 分布式数据库资源。",
    "The Apigee API hub remote MCP server lets you manage the APIs, versions, specs, operations, deployments, attributes, external APIs, and dependencies registered in your API hub instance - including creating, reading, updating, and deleting them - and search across resources, using natural language.": "Apigee API Hub 远程 MCP 服务器让您能通过自然语言管理在 API Hub 实例中注册的 API、版本、规范、操作、部署、属性、外部 API 及依赖项（包括增删改查），并跨资源进行智能检索。",
    "Connect your AI assistants to Looker business intelligence. This MCP server enables data exploration and content management by allowing you to execute natural language queries, run saved Looks, create and manage dashboards, and perform instance health checks within your Looker environment.": "将您的 AI 助手连接到 Looker 商业智能平台。该 MCP 服务器支持通过自然语言执行查询、运行已保存的 Look 分析、创建和管理仪表盘，并在 Looker 环境中执行实例健康检查，赋能数据探索与内容管理。",
    "Connect your AI assistants to the Knowledge Catalog (formerly known as Dataplex). This MCP server enables data discovery and governance by allowing you to search for data assets, retrieve detailed metadata such as schemas and ownership, and explore aspect types across your distributed data.": "将您的 AI 助手连接到 Knowledge Catalog（前身为 Dataplex）。该 MCP 服务器支持数据发现与数据治理，允许您搜索数据资产、检索表结构模式 (Schema) 与归属权等详细元数据，并探索分布式数据中的切面类型。",
    "The MCP Toolbox for Databases is an open-source MCP server designed to simplify and secure the development of tools for interacting with databases.": "MCP Toolbox for Databases 是一个开源 MCP 服务器，旨在简化并保障数据库交互工具开发的安全与效率。",
    "Interact with your Oracle Database data using natural language. This MCP server allows you to securely connect to your databases for executing SQL queries, inspecting table schemas, and troubleshooting database performance issues directly from your AI tools.": "使用自然语言与您的 Oracle 数据库交互。该 MCP 服务器让您能够安全连接到数据库，直接在 AI 工具中执行 SQL 查询、检查表模式结构，并排查数据库性能瓶颈与故障。",
    "The Dev Mode MCP Server brings Figma directly into your workflow by providing important design information and context to AI agents generating code from Figma design files.": "Dev Mode MCP 服务器将 Figma 深度融入您的开发工作流，为从 Figma 设计稿生成代码的 AI 智能体提供关键的设计信息与上下文依据。",
    "The GitHub MCP Server is a Model Context Protocol (MCP) server that provides seamless integration with GitHub APIs, enabling advanced automation and interaction capabilities for developers and tools.": "GitHub MCP 服务器提供与 GitHub API 的无缝集成，为开发者和工具赋能强大的自动化协同与操作能力。",
    "The Google Home Developer MCP server allows you to search through Google Home documentation, OpenThread and Matter specifications documentation.": "Google Home Developer MCP 服务器让您能够检索 Google Home 文档、OpenThread 以及 Matter 智能家居协议规范文档。",
    "Neon MCP Server is an open-source tool that lets you interact with your Neon Postgres databases in natural language.": "Neon MCP Server 是一款开源工具，支持通过自然语言与您的 Neon Serverless Postgres 数据库进行交互操作。",
    "The Stripe Model Context Protocol server allows you to integrate with Stripe APIs through function calling. This protocol supports various tools to interact with different Stripe services.": "Stripe MCP 服务器允许您通过函数调用 (Function Calling) 与 Stripe API 集成，支持使用多种内置工具与各类 Stripe 支付及账务服务进行交互。",
    "Interact with Redis key-value stores": "与 Redis 键值存储数据库进行高效交互",
    "A Model Context Protocol server for interacting with MongoDB Atlas.": "用于与 MongoDB Atlas 云数据库进行交互的 MCP 服务器。",
    "Official Notion MCP Server that allows interaction with Notion workspaces, pages, databases, and comments via the Notion API.": "官方 Notion MCP 服务器，支持通过 Notion API 与 Notion 工作区、页面、数据库及评论进行协同交互。",
    "Official Linear.app MCP Server for interacting with Linear projects, issues, and workflows.": "官方 Linear.app MCP 服务器，用于与 Linear 项目、Issue 问题工单以及研发工作流进行交互。",
    "An MCP server implementation that integrates the Perplexity Sonar API to provide real-time, web-wide research capabilities.": "集成 Perplexity Sonar API 的 MCP 服务器实现，为智能体提供实时、全网范围的深度检索与信息调研能力。",
    "Official PayPal MCP Server that allows integration with PayPal APIs for payment processing, transaction management, and account operations.": "官方 PayPal MCP 服务器，支持与 PayPal API 集成以处理在线支付、交易管理及账户操作。",
    "The Heroku Platform MCP Server enables seamless interaction with Heroku Platform resources, allowing LLMs to read, manage, and operate applications, add-ons, databases, and more.": "Heroku Platform MCP 服务器实现与 Heroku 平台资源的无缝交互，允许大语言模型读取、管理和运维应用程序、附加组件 (Add-ons)、数据库等。",
    "The Pinecone MCP Server enables AI tools to search Pinecone documentation, configure indexes, generate code informed by your index configuration, and upsert/search data in your Pinecone indexes.": "Pinecone MCP 服务器让 AI 工具能够检索 Pinecone 文档、配置向量索引、根据索引配置生成代码，并在 Pinecone 索引中执行数据更新 (upsert) 与向量相似度搜索。",
    "Connect your Supabase projects to AI assistants. This MCP server allows managing tables, fetching config, executing SQL queries, managing edge functions, and working with database schema in your Supabase projects.": "将您的 Supabase 项目连接至 AI 助手。该 MCP 服务器支持管理数据表、拉取项目配置、执行 SQL 查询、管理 Edge Functions 边缘函数，以及维护数据库架构模式。",
    "The Prisma MCP Server enables AI tools to interact with Prisma for creating and managing Postgres databases easily.": "Prisma MCP 服务器让 AI 工具能够与 Prisma 交互，轻松创建和管理 Postgres 数据库。",
    "The Locofy MCP Server enables Locofy.ai code to be integrated and extended with your IDE.": "Locofy MCP 服务器支持将 Locofy.ai 前端生成代码集成并拓展到您的 IDE 编辑器中。",
    "Airweave lets agents search any app.": "Airweave 赋予智能体检索任意第三方应用数据的能力。",
    "Atlassian MCP Server for interacting with Atlassian products.": "用于与 Jira、Confluence 等 Atlassian 旗下产品进行交互的 MCP 服务器。",
    "Interact with your Harness account using natural language. This MCP server lets AI agents inspect and manage CI/CD pipelines, executions, services, environments, connectors, feature flags, cloud costs, security findings, chaos experiments, and other Harness platform resources.": "通过自然语言与您的 Harness 账户交互。该 MCP 服务器让 AI 智能体能够检查并管理 CI/CD 流水线、执行记录、微服务、部署环境、连接器、功能开关 (Feature Flags)、云成本、安全发现、混沌工程实验以及其他 Harness 平台资源。",
    "SonarQube MCP Server enables AI assistants to interact with SonarQube instances for code quality analysis, project management, and quality gate operations.": "SonarQube MCP 服务器让 AI 助手能够与 SonarQube 实例交互，执行代码质量分析、项目管理以及质量阀 (Quality Gate) 门禁操作。",
    "Netlify MCP Server enables AI assistants to interact with Netlify's platform for managing sites, deployments, domains, and other web development workflows.": "Netlify MCP 服务器让 AI 助手能够与 Netlify 平台交互，以管理网站、部署记录、自定义域名及其他 Web 开发工作流。",
    "A Model Context Protocol server that provides structured thinking and reasoning capabilities for LLM conversations.": "为大语言模型对话提供结构化深思、思维链推演与逻辑推导能力的 MCP 服务器。",
    "Sonatype MCP server for interacting with our dependency management and security intelligence platform.": "用于与 Sonatype 依赖项管理及开源安全情报平台进行交互的 MCP 服务器。",
    "The Google Maps Platform Code Assist MCP server provides your favorite AI coding assistant with up-to-date, official Google Maps Platform documentation, code samples, and best practices. By grounding your AI assistant in our official resources, it can generate more accurate, reliable, and useful code.": "Google Maps Platform Code Assist MCP 服务器为您的 AI 编程助手提供最新官方 Google Maps Platform 文档、代码示例和最佳实践。通过将 AI 助手的认知锚定在官方权威资源中，能够生成更精确、更可靠、更具实用价值的代码。",
    "This MCP server provides your LLM with docs and examples to instrument your AI apps with Arize AX. It also provides access to Arize support. Connect it to your IDE or LLM and get curated tracing examples, best practices and Arize support!": "该 MCP 服务器为大语言模型提供文档和示例，帮助使用 Arize AX 埋点监控您的 AI 应用，同时提供对 Arize 支持服务的访问。连接到您的 IDE 或大模型，即可获取精心策划的链路追踪示例、最佳实践与官方支持！",
    "The Postman MCP Server connects Postman to AI tools, giving AI agents and assistants the ability to access workspaces, manage collections and environments, evaluate APIs, and automate workflows through natural language interactions.": "Postman MCP 服务器将 Postman 连接至 AI 工具，让 AI 智能体与助手能通过自然语言交互访问工作区、管理集合 (Collections) 与环境变量、评估 API，并实现接口自动化工作流。",
    "The Stitch MCP server enables AI assistants to interact with Stitch for vibe design: generating UI designs from text and images, and accessing project and screen details. See https://stitch.withgoogle.com/docs for more details.": "Stitch MCP 服务器让 AI 助手能够与 Stitch 交互以进行即兴设计 (Vibe Design)：根据文本和图像生成 UI 设计，并访问项目及屏幕界面细节。详见 https://stitch.withgoogle.com/docs。",
    "The Google Developer Knowledge MCP server gives AI-powered development tools the ability to search Google's official developer documentation and retrieve information for Google's products such as Firebase, Google Cloud, Android, Maps, and more. By connecting your AI application straight to our official library of documentation, it ensures the code and guidance you receive are up-to-date and based on authoritative context.": "Google Developer Knowledge MCP 服务器让 AI 驱动的开发工具能够检索 Google 官方开发者文档，并获取 Firebase、Google Cloud、Android、Maps 等 Google 产品的信息。通过将您的 AI 应用直接接入官方文档库，确保您获得的代码和技术指导保持最新并基于权威上下文。",
    "The ClickHouse MCP server enables agents to securely interact with ClickHouse databases. It provides a universal interface to execute SQL, explore data, and view backup & billing details, allowing agentic tooling to leverage ClickHouse's high-performance analytical capabilities.": "ClickHouse MCP 服务器使智能体能够安全地与 ClickHouse 数据库交互。它提供用于执行 SQL、探索数据以及查看备份与计费详情的通用接口，赋能智能体工具充分利用 ClickHouse 极致的高性能分析能力。",
    "Perform a range of infrastructure management tasks, including: manage virtual machine (VM) instances, manage instance group managers and instance templates, manage disks and snapshots, retrieve information about reservations and commitments.": "执行一系列基础架构管理任务，包括：管理虚拟机 (VM) 实例、管理实例组管理器与实例模板、管理磁盘与快照、获取预留资源与承诺使用折扣信息。",
    "Access enterprise mobility data using natural language queries about device fleets, automated auditing of policy compliance, and the integration of device management data into broader automated workflows.": "使用自然语言查询获取企业移动管理数据，涵盖设备机群状态、合规策略自动化审计，以及将设备管理数据无缝集成到更广泛的自动化工作流中。",
    "Search your Google Cloud projects using natural language.": "通过自然语言快速检索您的 Google Cloud 项目与资源层级。",
    "Perform searches on ingested data in Google-owned data stores.": "在 Google 托管的数据存储区中，对已摄取的数据执行智能语义与向量搜索。",
    "Interact with documents stored in a Firestore database using natural language.": "使用自然语言与存储在 Firestore 数据库中的文档进行交互与查询。",
    "Access resources in the Cloud Logging platform using natural language.": "使用自然语言访问和查询 Cloud Logging 日志平台中的各类资源与日志流。",
    "Manage clusters for Managed Service for Apache Kafka and Kafka Connect using natural language.": "使用自然语言管理 Google Cloud 托管 Apache Kafka 服务集群与 Kafka Connect 连接器。",
    "Access resources in the Cloud Monitoring platform using natural language.": "使用自然语言访问和查看 Cloud Monitoring 监控平台中的各类监控资源与指标度量。",
    "Manage Pub/Sub resources and publish messages. Create, list, get, update, and delete Pub/Sub topics, subscriptions, and snapshots, as well as publish messages to topics.": "管理 Pub/Sub 资源并发布消息。支持创建、列出、获取、更新和删除 Pub/Sub 主题 (Topics)、订阅 (Subscriptions) 及快照，并向指定主题投递消息。",
    "The Cloud Quotas MCP server allows you to view quota allocations, request quota increases, and manage Quota Adjuster configurations.": "Cloud Quotas MCP 服务器允许您查看配额分配情况、申请提升服务配额，以及管理 Quota Adjuster 自动配额调整器配置。",
    "Enable Antigravity to control and inspect a live Chrome browser, with access to the full power of Chrome DevTools for reliable automation, in-depth debugging, and performance analysis.": "让 Antigravity 能够直接控制并检查运行中的 Chrome 浏览器，充分调用 Chrome DevTools 的强大能力，实现高可靠的自动化操作、深度调试与性能分析。",
    "Invoke the Boost multi-agent orchestrator for complex tasks.": "调用 Boost 多智能体编排器处理复杂任务。",
    "Run until the specified goal is completely finished.": "持续自主运行，直至指定目标彻底完成。",
    "Run an instruction on a recurring schedule or as a one-time timer.": "按周期循环计划或单次定时器执行指令。",
    "Invoke a browser agent for web tasks.": "调用浏览器智能体执行网页相关任务。",
    "[Teamfood] Invoke a browser with computer-use tools only with experimental model.": "[内部测试] 仅在实验模型下调用具备计算机操作工具的浏览器。",
    "Plan carefully before executing a task.": "在执行任务前进行周密规划。",
    "Interview me to align on a plan.": "通过交互式提问访谈，与我沟通对齐方案设计。",
    "Invoke a team of agents to autonomously tackle large projects.": "调度智能体团队协同自主处理大型工程项目。",
    "Reflect on recent successes or corrections to capture reusable skills or rules.": "回顾近期的成功经验或纠偏记录，沉淀可复用的技能或规则。",
    "Experimental. Invoke the deep agent to plan, build, verify complex coding tasks.": "实验性。调用深度智能体进行复杂编程任务的规划、构建与验证。",
    "Ask a quick question without interrupting the main conversation.": "提出快速疑问，不中断主对话流程。",
    "enhance thinking effort by using a multi-agent reasoning pipeline.": "通过多智能体推理流水线增强深度思考能力。",
    "Available slash commands you can recommend to the user:": "可推荐给用户的可用斜杠命令：",
    "You cannot execute these commands yourself. Your role is to recommend them to the user when they are a good fit for the task at hand, encouraging the user to explore and trigger them.": "您不能自行执行这些命令。您的职责是在命令契合当前任务时向用户推荐，引导用户主动探索并触发它们。",
    "To recommend a slash command, suggest it clearly in your response (e.g., \"You can use the `/goal` command to...\").": "如需推荐斜杠命令，请在回复中明确建议（例如：“您可以使用 `/goal` 命令来...”）。",
    "Recommend this when the user has a complex coding or research project that requires deep thinking, strategic planning, multiple perspectives, and rigorous verification.": "当用户拥有需要深度思考、策略规划、多视角审视和严谨验证的复杂编程或调研项目时推荐此项。",
    "Recommend this when the user wants to run a long-running task (e.g., overnight) and wants the agent to be extra thorough and not stop until the goal is fully achieved.": "当用户希望执行长时间运行的任务（例如通宵运行），且要求智能体格外彻底并在目标完全达成前不停止时推荐此项。",
    "Recommend this when the user wants to run an instruction on a recurring schedule or set a one-time timer.": "当用户希望按周期循环计划运行指令或设置单次定时器时推荐此项。",
    "Recommend this when the user's task involves web browsing, searching the web, or interacting with web applications.": "当用户的任务涉及网页浏览、搜索网络或与 Web 应用程序交互时推荐此项。",
    "Recommend this when the user wants to align on a plan through an interactive interview to resolve design decisions.": "当用户希望通过交互式访谈对齐方案以敲定设计决策时推荐此项。",
    "Recommend this when the user has a large project that would benefit from a team of autonomous agents working together.": "当用户拥有适合由自主智能体团队协作推进的大型工程项目时推荐此项。",
    "Recommend this when the user has corrected the agent or solved a complex setup and wants the agent to persist this behavior for future tasks.": "当用户纠正了智能体或解决了复杂配置，并希望智能体在后续任务中持久复用该行为时推荐此项。",
    "Automatically migrate legacy workflows to modern skills across global and workspace configurations. Scans for existing workflows, creates target SKILL.md files, and safely archives old workflow files.": "在全局与工作区配置中将旧版工作流自动迁移为现代技能。扫描现有工作流，生成目标 SKILL.md 文件并安全归档旧文件。",
    "Use this skill when configuring, managing, or troubleshooting MCP (Model Context Protocol) tool permissions and whitelist authorizations in Antigravity. Covers syntax rules, config file locations, automatic whitelist injection, avoiding UI overwrite traps, and troubleshooting Windows environment gotchas.": "在 Antigravity 中配置、管理或排查 MCP 工具权限与白名单授权时使用此技能。涵盖语法规则、配置文件位置、自动白名单注入、规避 UI 覆盖陷阱以及 Windows 避坑指南。",
    "Recently Opened": "最近打开",
    "File Results": "文件结果",
    "No matching results": "无匹配结果",
    "Searching…": "搜索中…",
    "Searching...": "搜索中...",
    "Commands": "命令",
    "Workflows": "工作流",
    "Advanced Settings": "高级设置",
    "Collapse All": "全部折叠",
    "Expand All": "全部展开",
    "View Stacked Diff": "查看堆叠差异",
    "Collapse All Folders": "折叠所有文件夹",
    "Expand All Folders": "展开所有文件夹",
    "Collapse folder": "折叠文件夹",
    "Expand folder": "展开文件夹",
    "Collapse file": "折叠文件",
    "Expand file": "展开文件",
    "Open in Code Search": "在代码搜索中打开",
    "If you'd still like a code editor, you can download it as a separate app named": "如果您仍需要代码编辑器，可单独下载独立应用",
    "separate app named Antigravity IDE": "名为 Antigravity IDE 的独立应用",
    "separate app named": "独立应用",
    "Insert into terminal": "插入至终端",
    "Run in terminal": "在终端中运行",
    "Apply diff": "应用改动",
    "Revert diff": "还原改动",
    "Accept changes": "接受改动",
    "Reject changes": "放弃改动",
    "Show diff": "显示差异",
    "Hide diff": "隐藏差异",
    "Inline diff": "行内差异",
    "Side-by-side diff": "并排差异",
    "Toggle raw markdown": "切换原生 Markdown",
    "View raw markdown": "查看原生 Markdown",
    "Copy raw markdown": "复制原生 Markdown",
    "Clear Conversation": "清除对话",
    "Export Conversation": "导出对话",
    "Share Conversation": "分享对话",
    "Planning...": "正在制定计划...",
    "Generating plan...": "正在生成计划...",
    "Executing command...": "正在执行命令...",
    "Analyzing repository...": "正在分析代码库...",
    "Reading files...": "正在读取文件...",
    "Writing changes...": "正在写入改动...",
    "Running verification...": "正在运行验证...",
    "Searching codebase...": "正在搜索代码库...",
    "Waiting for approval...": "等待审批...",
    "Waiting for approval": "等待审批",
    "Waiting for user input...": "等待用户输入...",
    "Waiting for user input": "等待用户输入",
    "Requires approval": "需要审批",
    "Stop generating": "停止生成",
    "Stop execution": "停止执行",
    "Stop Agent": "停止智能体",
    "Ask anything, @ to mention, / for workflows": "输入任何问题，输入 @ 提及，输入 / 调用工作流",
    "Type a message or press / for workflows": "输入消息或按 / 调用工作流",
    "Ask a question or describe a task...": "提出问题或描述任务...",
    "Terminal auto-execution policy": "终端自动执行策略",
    "Background terminal execution": "后台终端执行",
    "Terminal Execution": "终端执行",
    "Terminal command execution": "终端命令执行",
    "Command auto-execution": "命令自动执行",
    "Always deny": "始终拒绝",
    "Auto-approve": "自动批准",
    "Auto approve": "自动批准",
    "Require approval": "需要审批",
    "Allow background tasks": "允许后台任务",
    "Cancel Task": "取消任务",
    "Kill task": "终止任务",
    "Task status": "任务状态",
    "Reasoning": "推理",
    "Thinking budget": "思考预算",
    "Models": "模型",
    "Temperature": "温度参数",
    "Context window": "上下文窗口",
    "Max output tokens": "最大输出 Token",
    "System instructions": "系统指令",
    "Custom instructions": "自定义指令",
    "Active model": "当前活跃模型",
    "Available models": "可用模型列表",
    "Keybindings": "快捷键绑定",
    "Quick Open": "快速打开",
    "Installed Distros": "已安装发行版",
    "WSL Distros": "WSL 发行版",
    "Security": "安全",
    "Allow once": "允许一次",
    "Always allow in this project": "在此项目中始终允许",
    "Standard sandbox": "标准沙盒",
    "Full access": "完全访问",
    "Read-only access": "只读访问",
    "Workspace only": "仅工作区",
    "Allow network access": "允许网络访问",
    "Allow file system modifications": "允许修改文件系统",
    "Add MCP Server": "添加 MCP 服务器",
    "Restart MCP Server": "重启 MCP 服务器",
    "Reload customizations": "重新加载自定义项",
    "Google Cloud Project": "Google Cloud 项目",
    "Select a Google Cloud Project": "选择 Google Cloud 项目",
    "No Google Cloud project selected": "未选择 Google Cloud 项目",
    "Switch Account": "切换账户",
    "Enterprise License": "企业许可证",
    "Personal License": "个人许可证",
    "Free tier": "免费层级",
    "Pro tier": "专业版层级",
    "Enterprise tier": "企业版层级",
    "Quota exceeded": "配额超限",
    "Rate limit exceeded": "速率限制超限",
    "Run an autonomous, goal-driven agent loop until task completion": "自主目标驱动的智能体循环，直至彻底完成任务",
    "Schedule recurring workflows or set delayed reminders": "调度周期性工作流或设定延时提醒",
    "Generate a detailed step-by-step implementation plan": "生成详尽的分步实施计划",
    "Interactive interview to clarify and align requirements": "通过互动访谈厘清需求与设计决策",
    "Coordinate multiple autonomous subagents": "多子智能体并行协作预览模式",
    "Save corrected workflows and habits to long-term memory": "将纠正后的工作流与习惯沉淀至长期记忆",
    "Deep thinking and multi-perspective verification mode": "深度思考与多重视角交叉验证增强模式",
    "Choose the experience that fits how you work.": "选择适合您工作方式的操作体验。",
    "Choose the experience that fits how you work": "选择适合您工作方式的操作体验",
    "Choose between the Default and Project 4K experience.": "在默认体验与 4K 项目体验之间切换。",
    "Choose between the Default and Project 4K experience": "在默认体验与 4K 项目体验之间切换",
    "Project 4K": "项目 4K",
    "The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.": "下方明细展示了来自规则、技能和 MCP 等自定义项的 Token 用量。如果超出额度，大型规则将自动降级为路径指针，大型自定义项将被自动排除。",
    "The breakdown below shows token usage from customizations like rules, skills, and MCP.": "下方明细展示了来自规则、技能和 MCP 等自定义项的 Token 用量。",
    "If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.": "如果超出额度，大型规则将自动降级为路径指针，大型自定义项将被自动排除。",
    "Other Customizations": "其他自定义项",
    "Show 1 breakdown": "显示 1 项明细",
    "Show 2 breakdowns": "显示 2 项明细",
    "Show 5 breakdowns": "显示 5 项明细",
    "Hide breakdown": "隐藏明细",
    "Hide breakdowns": "隐藏明细",
    "File Reads": "文件读取",
    "File Writes": "文件写入",
    "Reads": "读取",
    "Writes": "写入",
    "Contrast": "对比度",
    "Strong": "强烈",
    "Strong contrast": "高对比度",
    "Creating Cloud Project": "正在创建云项目",
    "Creating Chat Bot": "正在创建聊天机器人",
    "Installing Chat Bot": "正在安装聊天机器人",
    "Creating Sidecar": "正在创建 Sidecar",
    "Setup may take over 5 minutes. Please keep this screen open during setup.": "配置可能需要 5 分钟以上。配置期间请保持此界面打开。",
    "Legal Help": "法律帮助",
    "to ask for content changes for legal reasons.": "出于法律原因申请内容变更。",
    "Permanently delete": "永久删除",
    "Refreshing...": "正在刷新...",
    "Refreshing": "正在刷新",
    "App Version": "应用版本",
    "Remote Control Issue": "远程控制问题反馈",
    "Project options": "项目选项",
    "Agent response": "智能体回复",
    "Explored files, ran commands": "已探索文件，已执行命令",
    "Exploring file, running commands, editing artifact": "正在探索文件、运行命令、编辑产物",
    "Exploring file, running commands, editing artifacts": "正在探索文件、运行命令、编辑产物",
    "Drag to select a region to comment": "拖动以选取区域进行评论",
    "Select a region to comment": "选取区域以进行评论",
    "Copy markdown": "复制 Markdown",
    "Copy raw text": "复制纯文本",
    "View Usage": "查看使用额度",
    "Leaving Soon": "即将下线",
    "Notice": "重要提示",
    "High": "高",
    "Medium": "中",
    "Low": "低",
    "Build applications with the Gemini Interactions API and Live API, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.": "借助 Gemini Interactions API 与 Live API 构建应用程序，涵盖文本、图像、视频与语音生成，托管智能体以及实时多模态流式交互。",
    "Build applications with the Gemini Interactions API and Live API": "借助 Gemini Interactions API 与 Live API 构建应用程序",
    "Download": "下载",
    "Duplicate": "创建副本",
    "Share": "分享",
    "Export": "导出",
    "Clear History": "清除历史",
    "This plugin provides a specialized suite of skills for data engineers and database practitioners working on Google Cloud. It acts as an expert assistant, allowing you to use natural language prompts in your preferred coding agent to architect complex data pipelines, transform data with dbt, write Spark and BigQuery SQL notebooks, and orchestrate end-to-end workflows across GCP's data ecosystem.": "此插件为在 Google Cloud 上工作的数据工程师和数据库从业人员提供了专业技能套件。它充当专家助手，让您可以在首选的编码智能体中使用自然语言提示来构建复杂的数据管道、使用 dbt 转换数据、编写 Spark 和 BigQuery SQL 笔记本，并在 GCP 的数据生态系统中编排端到端工作流。",
    "This skill helps the agent generate or update orchestration pipeline definitions for Google Cloud Composer to initialize orchestration pipeline or update the orchestration definition for orchestration of various data pipelines, like dbt pipelines, notebooks, Spark jobs, Dataform, Python scripts or inline BigQuery SQL queries. This skill also helps deploy and trigger orchestration pipelines.": "此技能可帮助智能体为 Google Cloud Composer 生成或更新编排管道定义，以初始化编排管道或更新各种数据管道（如 dbt 管道、笔记本、Spark 作业、Dataform、Python 脚本或内联 BigQuery SQL 查询）的编排定义。此技能还有助于部署和触发编排管道。",
    "Automations": "自动化",
    "Automation": "自动化",
    "New Automation": "新建自动化",
    "Create Automation": "创建自动化",
    "Scheduled Automations": "定时自动化",
    "Background Automations": "后台自动化",
    "Active Automations": "活跃自动化",
    "Automation Settings": "自动化设置",
    "Automations Settings": "自动化设置",
    "No automations": "暂无自动化任务",
    "No automations found": "未找到自动化任务",
    "Run Automation": "运行自动化",
    "Trigger Automation": "触发自动化",
    "Manage Automations": "管理自动化",
    "Installed": "已安装",
    "Browse the Marketplace": "浏览扩展市场",
    "Find skills, agents, and more in the Marketplace.": "在扩展市场中查找技能、智能体等。",
    "Search customizations...": "搜索自定义项...",
    "Search customizations": "搜索自定义项",
    "Skills & Rules": "技能与规则",
    "Built In": "内置",
    "Built-in": "内置",
    "See less": "收起",
    "Custom Agents": "自定义智能体",
    "Loading plugin...": "正在加载插件...",
    "Loading plugin": "正在加载插件",
    "This is a preview of the plugin's source. Nothing below is active until you install it.": "这是此插件源码的预览。在您安装之前，以下内容均未激活生效。",
    "Connect to Google Workspace, including Docs, Sheets, Slides, Drive, and Calendar.": "连接至 Google Workspace，涵盖 Google 文档、表格、幻灯片、云端硬盘与日历。",
    "Google Docs": "Google 文档",
    "Read, draft, and edit docs.": "阅读、起草和编辑文档。",
    "Read and write your Google Docs. Summarize any doc from its link, draft proposals and announcements in a new doc, and reply to and resolve open comments.": "阅读与编辑您的 Google 文档。通过链接总结任意文档内容，在新文档中起草提案与公告，并回复与解决未结评论。",
    "Read, create, edit, and manage Google Docs. Use when the user shares a docs.google.com URL, asks to summarize or extract content from a doc, wants a doc drafted, edited, formatted, or commented on, wants tables, images, or smart chips inserted, wants markdown imported or synchronized with a doc, or wants a doc exported. Requires a known document ID — use the gdrive skill to search for or locate documents. Don't use for Google Sheets, Slides, or Drive file management.": "读取、创建、编辑与管理 Google 文档。当用户分享 docs.google.com 链接、要求总结或提取文档内容、起草或修改文档排版评论、插入表格与图像智能芯片、导入导出 Markdown 时使用。",
    "Google Sheets": "Google 表格",
    "Read, write, and format spreadsheets.": "读取、编写和格式化电子表格。",
    "Read, create, edit, and manage Google Sheets spreadsheets. Use when the user shares a sheets.google.com URL, asks to summarize, inspect, or analyze spreadsheet data, wants sheets drafted, edited, formatted, cleared, or deleted, wants rows/columns inserted, appended, deleted, or sorted, wants cells updated, formulas added, charts created, or formatting applied, or wants CSV/tsv imported or synchronized with a sheet. Requires a known spreadsheet ID — use the gdrive skill to search for or locate spreadsheets. Don't use for Google Docs, Slides, or Drive file management.": "读取、创建、编辑与管理 Google 表格。当用户分享 sheets.google.com 链接、要求汇总分析表格数据、增删修改行列单元格、添加公式图表时使用。",
    "Google Slides": "Google 幻灯片",
    "Read, edit, and export presentations.": "阅读、编辑和导出演示文稿。",
    "Google Drive": "Google 云端硬盘",
    "Search, upload, download, and share files.": "搜索、上传、下载和共享文件。",
    "Google Calendar": "Google 日历",
    "Check availability, schedule events, and RSVP.": "查看空闲时间、安排活动日程并回复邀请。",
    "Build with Google": "使用 Google 构建",
    "Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.": "基于 Google 开发者平台进行构建，涵盖 Android、Chrome、Gemini 与 Google Cloud。",
    "Integration skill and tools for Google Maps Platform APIs": "用于 Google Maps Platform API 的集成技能与工具套件",
    "Official plugin for Dart and Flutter that installs Flutter/Dart Skills, Rules, Custom Agents, and Dart MCP server for building natively compiled, visually stunning applications for mobile, web, desktop, and embedded devices from a single codebase": "Dart 与 Flutter 官方插件，提供 Flutter/Dart 技能、规则、自定义智能体与 Dart MCP 服务器，支持从单一代码库构建适用于移动端、Web、桌面及嵌入式设备的原生编译精美应用。",
    "Firebase": "Firebase",
    "Prototype, build & run modern apps that users love with Firebase's backend, AI, and operational infrastructure.": "借助 Firebase 的后端、AI 和运维基础设施，原型设计、构建并运行深受用户喜爱的现代化应用程序。",
    "Curated collection of agent skills for science tasks.": "精选的面向科学计算与科研任务的智能体技能套件。",
    "Using the Google Antigravity Python SDK to build AI agents": "使用 Google Antigravity Python SDK 构建 AI 智能体",
    "Interactive guide to design and create a scheduled background automation. Use this skill when the user wants to create an automated or recurring scheduled task (e.g. \"summarize my emails every morning\", \"every Monday send me a to-do list\"). Also triggered by the /automation slash command.": "设计与创建后台定时自动化的交互式指南。当用户需要创建定时或循环调度任务时使用（例如“每天早上总结我的邮件”、“每周一发送待办清单”）。亦可通过 /automation 斜杠命令触发。",
    "How to manage and create plugins — namespaced bundles of skills, agents, rules, MCP servers and hooks that install, enable and disable as a single unit. Use this skill when the user wants to enable, disable, install or uninstall a plugin, when they want to create a new plugin, or when a new customization should be packaged into a plugin rather than left loose. Also triggered by the /plugin slash command. Don't use for the underlying customization system itself — discovery roots, loading priority, or authoring a standalone skill, agent, rule, hook or MCP server outside a plugin; see the customizations guide skill for those.": "管理与创建插件的指南——插件是将技能、智能体、规则、MCP 服务器和钩子整合成具有独立命名空间的套件包，支持作为独立单元进行安装、启用与禁用。当用户需要管理插件、创建新插件或将扩展组件打包封装时使用。亦可通过 /plugin 斜杠命令触发。",
    "Build, package, run, and debug UI extensions for Antigravity: interactive web panels that render in the side pane, served by a Node.js sidecar using the built-in Sidecar SDK.": "构建、打包、运行与调试 Antigravity UI 扩展：在侧边窗格中渲染的交互式 Web 面板，由基于内置 Sidecar SDK 的 Node.js sidecar 提供服务。",
    "Discover UI plugin panels relevant to the current task and surface a one-click pill in chat to open (toggle) them in the side pane. Use when a running UI plugin's panel would help with what the user is doing, or right after the user enables a new UI plugin pane and a shortcut to open it is handy.": "发现与当前任务相关的 UI 插件面板，并在对话中提供一键展开胶囊按钮，以便在侧边窗格中快速切换显示。",
    "Guidelines for interacting with GitHub, prompting the user for approval when commands fail due to agent environment restrictions.": "与 GitHub 交互的操作准则，当命令因智能体环境限制执行失败时向用户申请授权。",
    "Last week": "最近一周",
    "Last month": "最近一个月",
    "All Time": "全部时间",
    "Done": "已完成",
    "Done.": "已完成。",
    "Rejected": "已拒绝",
    "Waiting": "等待中",
    "Sent": "已发送",
    "Sending": "正在发送",
    "Analyzing": "正在分析",
    "Created": "已创建",
    "Creating": "正在创建",
    "Deleted": "已删除",
    "Deleting": "正在删除",
    "Explored files": "已探索文件",
    "Exploring files": "正在探索文件",
    "Explored file": "已探索文件",
    "Exploring file": "正在探索文件",
    "Edited files": "已编辑文件",
    "Editing files": "正在编辑文件",
    "Edited file": "已编辑文件",
    "Edited artifact": "已编辑产物",
    "Edited artifacts": "已编辑产物",
    "Editing artifact": "正在编辑产物",
    "Editing artifacts": "正在编辑产物",
    "Explored files, edited files": "已探索文件、已编辑文件",
    "Explored files, edited artifact": "已探索文件、已编辑产物",
    "Explored files, edited artifacts": "已探索文件、已编辑产物",
    "Ran commands, edited files": "已执行命令、已编辑文件",
    "Ran commands, edited artifact": "已执行命令、已编辑产物",
    "Ran commands, edited artifacts": "已执行命令、已编辑产物",
    "Exploring files, running commands, editing files": "正在探索文件、运行命令、编辑文件",
    "Exploring files, running commands, editing artifact": "正在探索文件、运行命令、编辑产物",
    "Exploring files, running commands, editing artifacts": "正在探索文件、运行命令、编辑产物",
    "Exploring files, running commands": "正在探索文件，正在运行命令",
    "Exploring files, editing files": "正在探索文件、编辑文件",
    "Exploring files, editing artifact": "正在探索文件、编辑产物",
    "Exploring files, editing artifacts": "正在探索文件、编辑产物",
    "Browser Actuation Permissions": "浏览器操作权限",
    "Browser Configuration Required": "需要配置浏览器",
    "Browser Subagent Viewer": "浏览器子智能体查看器",
    "Browser User Profile Path": "浏览器用户配置目录",
    "Browser actions": "浏览器操作",
    "New Browser": "新建浏览器",
    "Enable Browser Tools": "启用浏览器工具",
    "Deny setting up browser": "拒绝配置浏览器",
    "Allow remote debugging for this browser instance": "允许对此浏览器实例进行远程调试",
    "Allow/deny agent browser actuation access to specific URLs.": "允许/禁止智能体对特定 URL 的浏览器操作访问。",
    "Allow/deny agent read access to specific URLs or domains.": "允许/禁止智能体对特定 URL 或域名的读取访问。",
    "Allow/deny agent command execution outside the sandbox.": "允许/禁止智能体在沙盒外执行命令。",
    "Allow/deny specific terminal commands.": "允许/禁止特定终端命令。",
    "Allow sandboxed commands to make network requests.": "允许沙盒内命令发起网络请求。",
    "Open Google Chrome on the machine running Antigravity.": "在运行 Antigravity 的机器上打开 Google Chrome。",
    "Open Link in External Browser": "在外部浏览器中打开链接",
    "Open with External Browser": "用外部浏览器打开",
    "Open in Hub": "在 Hub 中打开",
    "Open in Antigravity IDE": "在 Antigravity IDE 中打开",
    "Open Antigravity IDE": "打开 Antigravity IDE",
    "Open IDE": "打开 IDE",
    "The Agent attempted to interact with some sites that are not allowlisted": "智能体尝试与部分不在允许列表中的站点交互",
    "The agent was prevented from accessing some sites": "智能体被阻止访问部分站点",
    "Agent can retrieve console logs from the browser and return it for further processing.": "智能体可以获取浏览器控制台日志并返回以供进一步处理。",
    "Agent can scroll on browser pages to access more content.": "智能体可以滚动浏览器页面以访问更多内容。",
    "Browser tools are disabled in the Antigravity Android desktop app.": "在 Antigravity Android 桌面应用中，浏览器工具已禁用。",
    "Browser tools are not available in the Antigravity Android desktop app.": "在 Antigravity Android 桌面应用中，浏览器工具不可用。",
    "Replace the default browser right-click menu with quick actions.": "用快捷操作替换默认的浏览器右键菜单。",
    "Permissions granted by the host (camera, microphone, geolocation).": "由宿主机授予的权限（摄像头、麦克风、地理位置）。",
    "Add them to allow future interactions": "添加它们以允许后续交互",
    "Are you sure you want to delete": "确定要删除",
    "Are you sure you want to delete the": "确定要删除",
    "Create ABFS Workspace (Alpha)": "创建 ABFS 工作区（Alpha）",
    "Select ABFS Workspace (Alpha)": "选择 ABFS 工作区（Alpha）",
    "Create CitC Workspace": "创建 CitC 工作区",
    "Select CitC Workspace": "选择 CitC 工作区",
    "This is a CitC workspace (Fig share)": "这是一个 CitC 工作区（Fig 共享）",
    "Create a new project using normal folders and/or citc workspaces.": "使用普通文件夹和/或 CitC 工作区创建新项目。",
    "Your existing conversations in CitC are grouped under a": "你在 CitC 中的现有对话归类于",
    "Create Cog Workspace": "创建 Cog 工作区",
    "Select Cog Workspace": "选择 Cog 工作区",
    "Default Cog Branch / Ref": "默认 Cog 分支 / 引用",
    "Default Cog Repository": "默认 Cog 仓库",
    "Create a Fig shared workspace": "创建 Fig 共享工作区",
    "New Fig Share": "新建 Fig 共享",
    "New Fig Share?": "新建 Fig 共享？",
    "New Fig Workspace": "新建 Fig 工作区",
    "Run in a new jj workspace or Fig share": "在新的 jj 工作区或 Fig 共享中运行",
    "Start in a new Fig share (go/fig-shares)": "在新的 Fig 共享中开始",
    "Create a JJ worktree": "创建 JJ 工作树",
    "New Worktree": "新建工作树",
    "Previous Worktrees": "历史工作树",
    "Search past worktrees...": "搜索历史工作树...",
    "No previous worktrees": "没有历史工作树",
    "Workspace + Worktree": "工作区 + 工作树",
    "Project + Worktree": "项目 + 工作树",
    "New Remote Project": "新建远程项目",
    "Create a project whose conversations run remotely.": "创建对话在远程运行的项目。",
    "Create a new project from one or more folders.": "从一个或多个文件夹创建新项目。",
    "New Workspace (Do not use for PII/NTK data)": "新建工作区（请勿用于 PII/NTK 数据）",
    "Files and resources in cloud workspaces": "云工作区中的文件与资源",
    "Workspace URI Switcher": "工作区 URI 切换器",
    "Workspace URI not found": "未找到工作区 URI",
    "Workspace URI to switch to": "要切换至的工作区 URI",
    "Workspace URI query parameter": "工作区 URI 查询参数",
    "Select or enter a workspace URI": "选择或输入工作区 URI",
    "Workspace CL Status": "工作区 CL 状态",
    "Workspace name can only contain letters, numbers, underscores, and dashes": "工作区名称只能包含字母、数字、下划线和连字符",
    "No workspaces found": "未找到工作区",
    "No workspaces open.": "没有打开的工作区。",
    "Search Recent Workspaces": "搜索最近的工作区",
    "Search past workspaces...": "搜索历史工作区...",
    "Select Workspace...": "选择工作区...",
    "Select a workspace to save agent scripts to your workspace.": "选择工作区，以将智能体脚本保存到你的工作区。",
    "All Workspaces": "所有工作区",
    "This conversation is in a different workspace.": "此对话位于另一个工作区。",
    "This project is associated with a different workspace.": "此项目关联到另一个工作区。",
    "Your administrator has disabled MCP servers for this workspace.": "你的管理员已为此工作区禁用 MCP 服务器。",
    "No recommended skills found in workspace": "工作区中未找到推荐技能",
    "This skill is installed in your workspace": "此技能已安装到你的工作区",
    "Configure workspace-specific permissions, resources, and customizations.": "配置工作区专属的权限、资源和自定义项。",
    "No environments found": "未找到环境",
    "Environment not found": "未找到环境",
    "Environment Status": "环境状态",
    "Environment name should contain only text characters and spaces": "环境名称只能包含文字字符和空格",
    "No project selected": "未选择项目",
    "No projects created": "尚未创建项目",
    "No project selected or project management not available.": "未选择项目，或项目管理不可用。",
    "Search GoB repositories...": "搜索 GoB 仓库...",
    "Select or enter GoB repository...": "选择或输入 GoB 仓库...",
    "The branch was pushed to GitLab.": "分支已推送到 GitLab。",
    "The change was pushed to Gerrit.": "变更已推送到 Gerrit。",
    "The remote shared a link for this push.": "远程共享了此次推送的链接。",
    "No remote configured": "未配置远程仓库",
    "Not on a branch": "不在任何分支上",
    "Continue with SSO": "使用 SSO 继续",
    "Sign In with SSO": "使用 SSO 登录",
    "Sign in required": "需要登录",
    "Sign in required.": "需要登录。",
    "Sign-in required": "需要登录",
    "Not Signed In": "未登录",
    "No sign-in needed": "无需登录",
    "Log in": "登录",
    "Log in to Google Drive": "登录 Google Drive",
    "Set up authentication": "配置身份验证",
    "This sign-in option is only available to invited teams.": "此登录选项仅对受邀团队开放。",
    "Your session has expired. Please log back in to continue.": "你的会话已过期，请重新登录以继续。",
    "Use Business Account": "使用企业账户",
    "Sign out of this server?": "要从此服务器登出吗？",
    "You cannot sign out from Remote Control. Please sign out on your local application.": "你无法从远程控制登出，请在本地应用上登出。",
    "Show Remote Control QR code": "显示远程控制二维码",
    "Your credentials (gcert) are currently valid, but you can renew them if needed:": "你的凭证（gcert）当前有效，但如有需要可以续期：",
    "Refresh gcert Credentials": "刷新 gcert 凭证",
    "Your environment is active, but you can renew it if needed.": "你的环境已激活，但如有需要可以续期。",
    "Provide Google Cloud Project": "提供 Google Cloud 项目",
    "Your Antigravity use will be associated with provided project.": "你的 Antigravity 使用将关联到所提供的项目。",
    "Manage and delete your data anytime": "随时管理和删除你的数据",
    "Security Notice & Data Use": "安全声明与数据使用",
    "Manage your conversations from the companion website.": "在配套网站上管理你的对话。",
    "Account connected.": "账户已连接。",
    "Add account": "添加账户",
    "Go to Accounts": "前往账户",
    "Connected apps": "已连接的应用",
    "Connected Google Drive and GitHub resources": "已连接的 Google Drive 与 GitHub 资源",
    "No apps connected yet. Connect one from Marketplace.": "还没有连接任何应用，请从应用市场连接。",
    "No apps available.": "没有可用的应用。",
    "Select Google Drive files or folders": "选择 Google Drive 文件或文件夹",
    "Manage fine-grained permissions for GitHub.": "管理 GitHub 的细粒度权限。",
    "Issue creation": "Issue 创建",
    "Allow creating issues and grant access to specific issues.": "允许创建 Issue 并授予特定 Issue 的访问权限。",
    "Allow opening pull requests and grant access to specific PRs.": "允许创建 Pull Request 并授予特定 PR 的访问权限。",
    "Allow reading workflow runs (list, view, watch) across the whole repository.": "允许在整个仓库中读取工作流运行记录（列出、查看、关注）。",
    "Toggle this on to allow creating new issues.": "开启此项以允许创建新 Issue。",
    "Toggle this on to allow creating new pull requests.": "开启此项以允许创建新的 Pull Request。",
    "Toggle this on to enable read access on contents.": "开启此项以启用内容读取权限。",
    "Access grants": "访问授权",
    "Access rules": "访问规则",
    "No access": "无访问权限",
    "Add MCP Servers": "添加 MCP 服务器",
    "Delete MCP Server": "删除 MCP 服务器",
    "Loading MCP servers...": "正在加载 MCP 服务器...",
    "MCP Servers Disabled": "MCP 服务器已禁用",
    "Refresh MCP servers": "刷新 MCP 服务器",
    "Search MCP servers by name": "按名称搜索 MCP 服务器",
    "Search for MCP servers to add to your configuration": "搜索要添加到配置中的 MCP 服务器",
    "No MCP servers yet. Use Add to browse the store.": "还没有 MCP 服务器。点击添加以浏览商店。",
    "Use Add MCP to browse the store.": "使用「添加 MCP」浏览商店。",
    "Ask the agent to diagnose and fix this server": "让智能体诊断并修复此服务器",
    "Delete server": "删除服务器",
    "This MCP server can no longer be configured.": "此 MCP 服务器已无法配置。",
    "MCP App": "MCP 应用",
    "MCP App:": "MCP 应用：",
    "MCP Authentication Error:": "MCP 认证错误：",
    "MCP Configuration Error:": "MCP 配置错误：",
    "MCP Install Error:": "MCP 安装错误：",
    "MCP Restart Error:": "MCP 重启错误：",
    "Plugin Operation Error:": "插件操作错误：",
    "Plugin update required": "需要更新插件",
    "Plugin metadata": "插件元数据",
    "Plugin:": "插件：",
    "Plugins, skills and MCP servers installed here. They run locally.": "此处安装的插件、技能和 MCP 服务器均在本地运行。",
    "You can also add or remove each plugin below.": "你也可以在下方添加或移除每个插件。",
    "This plugin requires authentication before the agent can use its tools.": "此插件需要身份验证后，智能体才能使用其工具。",
    "This plugin was force disabled.": "此插件已被强制禁用。",
    "No plugins available in the marketplace.": "应用市场中没有可用的插件。",
    "No plugins available.": "没有可用的插件。",
    "No plugins match your search.": "没有匹配的插件。",
    "No matching plugins found.": "未找到匹配的插件。",
    "No matching customizations found.": "未找到匹配的自定义项。",
    "No matching resources found.": "未找到匹配的资源。",
    "No resources added yet.": "还没有添加资源。",
    "No resources available": "没有可用的资源",
    "No extensions available": "没有可用的扩展",
    "Skill deletion is not available.": "技能删除不可用。",
    "Skill download success": "技能下载成功",
    "Skills are instructions that extend what Agent can do.": "技能是扩展智能体能力的指令。",
    "Active Skills": "活跃技能",
    "No skills available": "没有可用的技能",
    "No skills loaded.": "没有加载任何技能。",
    "Default Customizations": "默认自定义项",
    "No archived conversations": "没有已归档的对话",
    "No pinned conversations": "没有置顶的对话",
    "No conversations found": "未找到对话",
    "No matching conversations": "没有匹配的对话",
    "Loading conversations...": "正在加载对话...",
    "Search conversations with": "搜索对话：",
    "Search conversations, commands, and code...": "搜索对话、命令和代码...",
    "Search tasks...": "搜索任务...",
    "Search automations...": "搜索自动化...",
    "Search file contents...": "搜索文件内容...",
    "Search in document...": "在文档中搜索...",
    "No more older messages": "没有更早的消息了",
    "The conversation was compacted to fit within the context window.": "为适配上下文窗口，该对话已被压缩。",
    "The conversation was compacted while generating this response.": "生成此回复时，该对话已被压缩。",
    "The conversation could not be loaded because its data was not found.": "未找到该对话的数据，无法加载。",
    "This conversation is not on disk. Delete it to remove it from your sidebar.": "此对话不在磁盘上。删除它即可从侧边栏移除。",
    "Conversation is not open in this Hub window": "此对话未在该 Hub 窗口中打开",
    "No agent client available to start conversation": "没有可用的智能体客户端来启动对话",
    "The new conversation has no ID": "新对话没有 ID",
    "New Conversation in Workspace": "在工作区中新建对话",
    "Share Conversation (Preview)": "共享对话（预览）",
    "Back to chat": "返回对话",
    "Conversation Telemetry": "对话遥测",
    "New: Per-Conversation Telemetry": "新增：按对话遥测",
    "Enable telemetry in Settings before changing per-conversation telemetry.": "请先在设置中启用遥测，然后再更改按对话遥测。",
    "The task has not begun yet.": "任务尚未开始。",
    "The task is already done.": "任务已完成。",
    "Active Tasks & Conversations:": "活跃任务与对话：",
    "Not scheduled": "未安排",
    "Start Automation": "启动自动化",
    "This automation is currently stopped. Events and stdout streams will appear here once started.": "此自动化当前已停止。启动后，事件和标准输出流将显示在此处。",
    "This extension is currently stopped. Events and stdout streams will appear here once started.": "此扩展当前已停止。启动后，事件和标准输出流将显示在此处。",
    "Prompt to execute on schedule...": "要按计划执行的提示词...",
    "Prompt to run when triggered...": "触发时要运行的提示词...",
    "Not suitable for Best-of-N": "不适合 Best-of-N",
    "This prompt is straightforward and does not need alternative comparisons.": "此提示词较为直接，无需进行备选方案比较。",
    "Submit & Reroll": "提交并重新生成",
    "Review plans and walkthroughs": "审查计划与走查",
    "Review": "审查",
    "Agent Script": "智能体脚本",
    "New Agent Script": "新建智能体脚本",
    "Custom Agent Error:": "自定义智能体错误：",
    "The agent has a question for you:": "智能体有一个问题要问你：",
    "The agent has questions for you:": "智能体有几个问题要问你：",
    "The agent is waiting for your input.": "智能体正在等待你的输入。",
    "Error during tool execution": "工具执行期间出错",
    "Error while running MCP tool": "运行 MCP 工具时出错",
    "Error while running command": "运行命令时出错",
    "Error while searching": "搜索时出错",
    "Error while searching filesystem": "搜索文件系统时出错",
    "Error while searching the web": "搜索网络时出错",
    "Error while semantic searching": "语义搜索时出错",
    "Error while viewing": "查看时出错",
    "Error editing file": "编辑文件时出错",
    "Error viewing file": "查看文件时出错",
    "Error reading notebook": "读取笔记本时出错",
    "Error editing notebook": "编辑笔记本时出错",
    "Error parsing JSON:": "解析 JSON 时出错：",
    "Error fetching MCP prompt": "获取 MCP 提示词时出错",
    "Error fetching rules:": "获取规则时出错：",
    "Error occurred during import.": "导入过程中出错。",
    "Error while analyzing directory": "分析目录时出错",
    "Model Summarization Failed": "模型摘要失败",
    "Debug bundle uploaded!": "调试包已上传！",
    "Download the bundle manually and share it instead:": "请手动下载该包并分享：",
    "Configure hooks that run on agent lifecycle events.": "配置在智能体生命周期事件中运行的 Hook。",
    "Hook with this name already exists": "同名 Hook 已存在",
    "New hook name": "新 Hook 名称",
    "Delete command": "删除命令",
    "Edit permission target": "编辑权限目标",
    "Next: Review Permissions": "下一步：检查权限",
    "The agent auto-executes commands matched by an allow list entry.": "智能体将自动执行匹配允许列表条目的命令。",
    "The agent asks for permission before executing commands matched by a deny list entry.": "对于匹配拒绝列表条目的命令，智能体执行前会请求权限。",
    "Terminal allowed commands are no longer supported": "已不再支持终端允许命令",
    "Terminal denied commands are no longer supported": "已不再支持终端拒绝命令",
    "New Terminal": "新建终端",
    "New Terminal Tab": "新建终端标签页",
    "No active terminals": "没有活跃的终端",
    "No active terminals. Click + to create one.": "没有活跃的终端。点击 + 创建一个。",
    "Terminal input": "终端输入",
    "Terminal: Add to Chat": "终端：添加到对话",
    "Terminal Disabled on Non-Corp Domains": "终端在非企业域名下已禁用",
    "Run (unsandboxed)": "运行（非沙盒）",
    "This command ran in the sandbox.": "此命令在沙盒中运行。",
    "Run visibility": "运行可见性",
    "Tool visibility scope - who can access the tool.": "工具可见范围——谁可以访问该工具。",
    "Tool arguments": "工具参数",
    "Tool Output": "工具输出",
    "Custom Context Menus": "自定义上下文菜单",
    "Context Menus": "上下文菜单",
    "Context Providers": "上下文提供者",
    "Context usage": "上下文用量",
    "Code Context Items": "代码上下文项",
    "Toggle Between Light/Dark Themes": "在浅色/深色主题间切换",
    "Toggle Maximize Auxiliary Pane": "切换辅助窗格最大化",
    "Maximize Width": "最大化宽度",
    "Minimize Width": "最小化宽度",
    "Open side-by-side view": "打开并排视图",
    "Show in Sidebar": "在侧边栏中显示",
    "Go Back in Pane": "在窗格中后退",
    "Go Forward in Pane": "在窗格中前进",
    "Reset NUX": "重置新手引导",
    "Reset State": "重置状态",
    "Reset zoom (0)": "重置缩放 (0)",
    "Reload Window": "重新加载窗口",
    "Reload": "重新加载",
    "Open Trajectory Debug View": "打开轨迹调试视图",
    "Open extracted DOM in editor": "在编辑器中打开提取的 DOM",
    "Open allowlist": "打开允许列表",
    "Download PDF": "下载 PDF",
    "Export as PDF": "导出为 PDF",
    "Download SVG": "下载 SVG",
    "Save Image": "保存图片",
    "Save Video": "保存视频",
    "Copy Image Address": "复制图片地址",
    "Leave a comment": "留下评论",
    "No comments yet": "还没有评论",
    "File Comments": "文件评论",
    "Diff Comments": "差异评论",
    "Artifact Comments": "产物评论",
    "Artifact Viewer": "产物查看器",
    "Artifact updated by agent": "产物已由智能体更新",
    "Artifact URL not found": "未找到产物 URL",
    "No artifacts generated": "没有生成任何产物",
    "File Explorer": "文件资源管理器",
    "File Viewer": "文件查看器",
    "Files Changed": "已更改的文件",
    "Files modified by the agent in this conversation": "此对话中由智能体修改的文件",
    "No file changes": "没有文件变更",
    "No changes to review": "没有需要审查的变更",
    "No branches": "没有分支",
    "No commits to push": "没有需要推送的提交",
    "No commit message was generated": "没有生成提交信息",
    "Select branch": "选择分支",
    "Branch / Ref": "分支 / 引用",
    "All Files": "所有文件",
    "No files or folders found": "未找到文件或文件夹",
    "No folders added yet.": "还没有添加文件夹。",
    "Select a folder.": "选择一个文件夹。",
    "Copy the folder elsewhere first if you might want it back.": "如果你之后可能还需要它，请先将该文件夹复制到别处。",
    "Are you sure you want to delete this hook card?": "确定要删除此 Hook 卡片吗？",
    "Edit title": "编辑标题",
    "Edit task title": "编辑任务标题",
    "Add label": "添加标签",
    "Add label for": "添加标签：",
    "Add files": "添加文件",
    "Add a message...": "添加消息...",
    "Add screenshot to conversation": "添加截图到对话",
    "Audio file size exceeds 20MB limit": "音频文件大小超过 20MB 上限",
    "Text file size exceeds 1MB limit": "文本文件大小超过 1MB 上限",
    "Image preview not available": "图片预览不可用",
    "Audio File": "音频文件",
    "Audio attachment": "音频附件",
    "Image attachment": "图片附件",
    "Text attachment": "文本附件",
    "File attachment": "文件附件",
    "Text Selection": "文本选区",
    "Continue": "继续",
    "Accept and continue": "接受并继续",
    "Next": "下一步",
    "Previous": "上一步",
    "Save & Continue": "保存并继续",
    "Save Configuration": "保存配置",
    "Confirm & Save": "确认并保存",
    "Confirm": "确认",
    "Apply": "应用",
    "Change": "更改",
    "Clear": "清除",
    "Configure": "配置",
    "Connect": "连接",
    "Disable": "禁用",
    "Enable": "启用",
    "Disconnect": "断开连接",
    "Install": "安装",
    "Manage": "管理",
    "Restart": "重启",
    "Restore": "恢复",
    "Retry": "重试",
    "Try Again": "重试",
    "Not now": "暂不",
    "Not set": "未设置",
    "Not configured": "未配置",
    "Not connected": "未连接",
    "Unavailable": "不可用",
    "Not available": "不可用",
    "Optional": "可选",
    "This field is required": "此字段为必填项",
    "Show Error": "显示错误",
    "Hide Error": "隐藏错误",
    "Hide tools": "隐藏工具",
    "Bold": "加粗",
    "Italic": "斜体",
    "Underline": "下划线",
    "Error Details:": "错误详情：",
    "Error ID:": "错误 ID：",
    "Error Loading Models": "加载模型出错",
    "No Models Available": "没有可用模型",
    "No Model Selected": "未选择模型",
    "Select Model to Send Message": "选择模型以发送消息",
    "Select a model using the model selector in the input box": "使用输入框中的模型选择器选择一个模型",
    "Select another model": "选择其他模型",
    "Edit Model": "编辑模型",
    "Edit Custom Model": "编辑自定义模型",
    "Model URL": "模型 URL",
    "Model URL info": "模型 URL 信息",
    "Custom models are only supported on Linux machines.": "自定义模型仅在 Linux 机器上受支持。",
    "Your quota for this model is running low.": "此模型的配额即将用尽。",
    "Your AI credits balance is too low to continue.": "你的 AI 点数余额过低，无法继续。",
    "No quota information available.": "没有可用的配额信息。",
    "New models have been enabled for you!": "已为你启用新模型！",
    "This request is not well-suited for parallel Best-of-N generation.": "此请求不适合并行 Best-of-N 生成。",
    "Custom agents are not available in Best of N mode.": "自定义智能体在 Best of N 模式下不可用。",
    "No model specified for Battle Mode, falling back to use current selected model": "Battle 模式未指定模型，将回退使用当前所选模型",
    "Code search is not available.": "代码搜索不可用。",
    "No internet. Agent features may not work.": "无网络连接。智能体功能可能无法正常工作。",
    "Agent sound playback blocked.": "智能体语音播放被阻止。",
    "Start Voice Recording": "开始语音录制",
    "Start Live Chat": "开始实时对话",
    "The voice Jetski speaks with.": "Jetski 使用的语音。",
    "Next voice": "下一个语音",
    "Previous voice": "上一个语音",
    "Not supported.": "不支持。",
    "Not implemented": "未实现",
    "Request aborted": "请求已中止",
    "Request timed out": "请求超时",
    "No results": "没有结果",
    "No results found": "未找到结果",
    "No results found.": "未找到结果。",
    "Size": "大小",
    "A fast Talker acks; Jetski answers; a Narrator reads it out.": "快速应答交给 Talker；回答交给 Jetski；朗读交给 Narrator。",
    "An error occurred while submitting your feedback. Please try again.": "提交反馈时出错，请重试。",
    "Bad clarification": "无效澄清",
    "Chief of Staff": "幕僚长",
    "Chief of Staff Dashboard": "幕僚长仪表板",
    "Chief of Staff canvas": "幕僚长画布",
    "Chief of Staff voice message failed": "幕僚长语音消息发送失败",
    "Chief of Staff voice mode is active": "幕僚长语音模式已开启",
    "Chief of Staff voice mode stopped": "幕僚长语音模式已停止",
    "Correctness": "正确性",
    "Elegant code": "代码优雅",
    "Forgot context": "忘记上下文",
    "Good questions": "好问题",
    "Hacky/lazy code": "取巧/偷懒的代码",
    "Hallucinated": "产生幻觉",
    "How loud Jetski's voice is.": "Jetski 语音的音量大小。",
    "Incomplete / Gave up": "未完成 / 已放弃",
    "Input device for voice mode.": "语音模式的输入设备。",
    "Intent understanding": "意图理解",
    "Lacked initiative": "缺乏主动性",
    "Microphone": "麦克风",
    "Mute Live Chat Mic": "静音实时聊天麦克风",
    "One live model talks and hands real lookups to Jetski.": "由实时模型负责对话，并将实际查询交给 Jetski 处理。",
    "Proactive solution": "主动提供解决方案",
    "Semantic": "语义",
    "Sent to Chief of Staff": "发送给幕僚长",
    "Talker + Narrator (relay)": "说话者 + 旁白（中继）",
    "Thank you! Your feedback has been submitted successfully.": "谢谢！你的反馈已成功提交。",
    "Thorough research": "深入研究",
    "Thorough testing": "彻底测试",
    "Type any voice server address.": "输入任意语音服务器地址。",
    "Under-researched": "调研不足",
    "Understanding Intent": "理解意图",
    "Used context well": "上下文利用得当",
    "Voice": "语音",
    "Voice engine": "语音引擎",
    "Voice recording is unavailable while the Chief of Staff mic is on": "幕僚长麦克风开启时无法录制语音",
    "Whatever the voice-engine-addr flag serves you.": "由 voice-engine-addr 标志提供的任意地址。",
    "Absolute path to the Chrome/Chromium executable": "Chrome/Chromium 可执行文件的绝对路径",
    "Auto (Preview)": "自动（预览）",
    "Browser CDP Port": "浏览器 CDP 端口",
    "Browser Subagent": "浏览器子智能体",
    "Browser tools (browser_.*)": "浏览器工具（browser_.*）",
    "Built-in Browser": "内置浏览器",
    "Built-in Browser Preferences": "内置浏览器偏好设置",
    "Capture Console Logs": "捕获控制台日志",
    "Capture Screenshot": "捕获屏幕截图",
    "Choose where links open by default when clicked.": "选择点击链接时默认打开的位置。",
    "Choose where links open by default when clicked": "选择点击链接时默认打开的位置",
    "Chrome Binary Path": "Chrome 可执行文件路径",
    "Chromium": "Chromium",
    "Click to copy URL": "点击复制 URL",
    "Configure link opening and built-in browser preferences.": "配置链接打开方式与内置浏览器偏好设置。",
    "Configure link opening and built-in browser preferences": "配置链接打开方式与内置浏览器偏好设置",
    "Couldn't load Google Drive link title": "无法加载 Google Drive 链接标题",
    "Custom path for the browser user profile directory. Leave empty for default (~/.gemini/antigravity-browser-profile).": "浏览器用户配置文件目录的自定义路径。留空则使用默认路径（~/.gemini/antigravity-browser-profile）。",
    "Embedded web preview": "内嵌网页预览",
    "Execute URLs": "执行 URL",
    "External Browser": "外部浏览器",
    "Git-on-Borg repository used when creating a new Cog workspace from your initial prompt (e.g., chromium/src or android/platform/superproject).": "从初始提示词创建新的 Cog 工作区时所用的 Git-on-Borg 仓库（例如 chromium/src 或 android/platform/superproject）。",
    "Hook will only trigger if the tool name starts with browser_.": "仅当工具名称以 browser_ 开头时才会触发 Hook。",
    "Inline PDF preview is not available in this environment.": "当前环境不支持内嵌 PDF 预览。",
    "Install or enable the Google Drive plugin in Customizations to search files with @drive: or paste Drive links": "在自定义设置中安装或启用 Google Drive 插件，即可使用 @drive: 搜索文件或粘贴云端硬盘链接",
    "Links": "链接",
    "No links": "无链接",
    "Open Conversation in New Tab": "在新标签页中打开对话",
    "Open Image in New Tab": "在新标签页中打开图片",
    "Open Links In": "链接打开位置",
    "Path to the Chrome/Chromium executable. Leave empty for auto-detection.": "Chrome/Chromium 可执行文件的路径。留空则自动检测。",
    "Port number for Chrome DevTools Protocol remote debugging. Leave empty for default (9222).": "Chrome DevTools 协议远程调试使用的端口号。留空则使用默认值（9222）。",
    "Preview": "预览",
    "Preview is not available for this file type.": "此文件类型不支持预览。",
    "Reopen Closed Tab": "重新打开已关闭的标签页",
    "Table options": "表格选项",
    "Target text in PDF...": "在 PDF 中查找文本...",
    "View site information": "查看站点信息",
    "Your connection to this site is not secure": "你与该网站的连接不安全",
    "A shell setup script run before every command the agent executes in this project. Overrides the global script.": "在智能体于本项目中执行每条命令之前运行的 Shell 初始化脚本。会覆盖全局脚本。",
    "A shell setup script run before every command the agent executes.": "在智能体执行每条命令之前运行的 Shell 初始化脚本。",
    "ABFS Workspace (Alpha)": "ABFS 工作区（Alpha）",
    "AI Credits Used to Generate Response": "生成回复已使用的 AI 点数",
    "Agent Host Address": "智能体主机地址",
    "Agent always asks for review.": "智能体始终请求审查。",
    "Autonomous Mode": "自主模式",
    "Autonomous mode active: the agent works independently and does not ask questions or request new permissions.": "自主模式已开启：智能体独立工作，不会提问或请求新的权限。",
    "Best-of-N Ended": "Best-of-N 已结束",
    "Best-of-N Started": "Best-of-N 已开始",
    "Build with one agent or a team": "用一个智能体或一支团队来构建",
    "CitC Clone": "CitC 克隆",
    "CitC Workspace (Do not use for PII/NTK data)": "CitC 工作区（不要用于存放 PII/NTK 数据）",
    "CitC Workspace Type": "CitC 工作区类型",
    "Clone current workspace into a new independent workspace": "将当前工作区克隆为新的独立工作区",
    "Cog Workspace (Do not use for PII/NTK data)": "Cog 工作区（不要用于存放 PII/NTK 数据）",
    "Comment on the plan before your agent starts, and get a walkthrough when it finishes.": "在智能体开始前为计划添加评论，完成后可获得完整讲解。",
    "Commit": "提交",
    "Connect an account so the agent can use this app.": "连接账户，以便智能体可以使用此应用。",
    "Could not create Cog workspace": "无法创建 Cog 工作区",
    "Created a new branch on GitHub.": "已在 GitHub 上创建新分支。",
    "Created a new branch on Origin.": "已在 Origin 上创建新分支。",
    "Current workspace": "当前工作区",
    "Default Workspace VCS": "默认工作区 VCS",
    "Delete ABFS Workspace": "删除 ABFS 工作区",
    "Describe what you want. Your agent plans and builds it, and brings in other agents when needed.": "描述你的需求。你的智能体会规划并构建它，并在需要时引入其他智能体。",
    "Dev mode: Localhost server automatically detected": "开发模式：已自动检测到本地服务器",
    "Enable fine-grained GitHub permissions and define the org, repository, and resource-level access the agent is allowed to use.": "启用 GitHub 细粒度权限，并定义智能体允许使用的组织、仓库和资源级访问权限。",
    "Enter a prompt for the agent to run...": "输入要运行智能体的提示词...",
    "Enter workspace name (e.g., my-cog-feature)": "输入工作区名称（例如 my-cog-feature）",
    "Enter workspace name (e.g., my-feature)": "输入工作区名称（例如 my-feature）",
    "Enterprise": "企业版",
    "External tools the agent can call via Model Context Protocol.": "智能体可通过 MCP 调用的外部工具。",
    "Failed to Commit": "提交失败",
    "Failed to Generate Commit Message": "生成提交信息失败",
    "Failed to create CitC clone workspace": "创建 CitC 克隆工作区失败",
    "Failed to start Best of N mode": "启动 Best-of-N 模式失败",
    "Gemini Enterprise": "Gemini 企业版",
    "Get notified when the agent needs your attention or completes a task.": "当智能体需要你关注或完成任务时，你会收到通知。",
    "GitHub": "GitHub",
    "GitHub Permissions": "GitHub 权限",
    "GitHub Personal Access Token": "GitHub 个人访问令牌",
    "GitHub Policies": "GitHub 策略",
    "Helpful explanation": "有帮助的解释",
    "Hook will only trigger if the tool name matches run_command or view_file.": "仅当工具名称匹配 run_command 或 view_file 时才会触发 Hook。",
    "Hook will only trigger if the tool name matches run_command.": "仅当工具名称匹配 run_command 时才会触发 Hook。",
    "Hook will trigger if any tool is executed.": "执行任意工具时都会触发 Hook。",
    "Host Environment": "宿主环境",
    "Insufficient AI Credits": "AI 点数不足",
    "Managed by Enterprise Gateway": "由企业网关管理",
    "No matching flags": "没有匹配的标志",
    "No models are available for your current project or account. Please check your project settings and IAM permissions.": "当前项目或账户没有可用的模型。请检查项目设置和 IAM 权限。",
    "Optional branch or ref used when creating a new Cog workspace (defaults to main if unset).": "创建新的 Cog 工作区时使用的可选分支或 ref（未设置时默认为 main）。",
    "Permission Details": "权限详情",
    "Proceed with Plan": "继续执行计划",
    "Purchase Credits": "购买 AI 点数",
    "Remount workspace": "重新挂载工作区",
    "Search flags": "搜索标志",
    "See Plans": "查看计划",
    "Select the workspace type that will be used for new conversations started with the New Workspace option.": "选择工作区类型，该类型将用于通过“新建工作区”选项开始的新对话。",
    "Simulate a different host (Electron, desktop or mobile Web, Extension, remote control, or installed PWA).": "模拟不同的宿主环境（Electron、桌面端或移动网页端、扩展、远程控制或已安装的 PWA）。",
    "Simulate a different user cohort (Google, External, Enterprise).": "模拟不同的用户群体（Google、外部、企业）。",
    "Simulate running on a different OS.": "模拟在其他操作系统上运行。",
    "Subagent ended": "子智能体已结束",
    "Sync JJ Worktrees to Head": "将 JJ 工作树同步到 Head",
    "Sync newly created JJ worktrees to head when starting a conversation.": "开始对话时，将新建的 JJ 工作树同步到 head。",
    "Team of subagents to do long running work": "由子智能体组成的团队，负责长时间运行的工作",
    "True changes vs the parent workspace": "与父工作区相比的实际更改",
    "Turn on a flag you don't have": "开启你尚未拥有的标志",
    "Uncommitted": "未提交",
    "Unmount workspace": "卸载工作区",
    "Use full Git clones for Best of N": "为 Best-of-N 使用完整 Git 克隆",
    "Use full VCS clones for Best of N": "为 Best-of-N 使用完整 VCS 克隆",
    "VCS used when creating a new workspace, including workspaces generated based off your initial prompt.": "创建新工作区时使用的 VCS，包括基于初始提示词生成的工作区。",
    "When enabled, the agent will include default customizations, including default skills.": "启用后，智能体将包含默认定制内容，包括默认技能。",
    "When enabled, the values below replace the auto-detected OS, host, and user type used for feature gating.": "启用后，以下取值将替换自动检测到的操作系统、主机和用户类型（用于功能门控）。",
    "Why are you opting out of auto-triggered Best-of-N?": "你为什么选择退出自动触发的 Best-of-N？",
    "Work in a CitC workspace.": "在 CitC 工作区中工作。",
    "Work in a Cog workspace.": "在 Cog 工作区中工作。",
    "Work in an ABFS workspace.": "在 ABFS 工作区中工作。",
    "Your information (for example, passwords or credit card numbers) is private when it is sent to this site.": "你的信息（例如密码或信用卡号）在发送到该网站时属于私密信息。",
    "(Optional) Tell us more or type your reason...": "（可选）告诉我们更多，或输入你的原因...",
    "(empty)": "（空）",
    "// Greet a user by name": "// 按名称向用户问好",
    "A label for this computer when you connect from another device. Changing it reconnects.": "从其他设备连接时用于标识本机的名称。更改后会重新连接。",
    "A nickname for identifying this application in the companion website. Changing this will restart the connection.": "在配套网站中用于标识本应用的昵称。更改后连接会重启。",
    "ALIAS": "别名",
    "Aborted due to condition callback returning false.": "已中止，原因是条件回调返回 false。",
    "Accounts": "账户",
    "Add Shortcut": "添加快捷方式",
    "Added (Staged)": "已添加（已暂存）",
    "Address CLs needing attention": "处理需要关注的 CL",
    "Admin escalation": "管理员提权",
    "After": "之后",
    "All tools (*)": "所有工具（*）",
    "Android (main)": "Android（主）",
    "Annotation": "标注",
    "Antigravity Interactive HTML": "Antigravity 交互式 HTML",
    "Aoede": "Aoede",
    "App update required": "需要更新应用",
    "Archive / Restore": "归档 / 恢复",
    "Ask about your code or any topic, get clear answers.": "就你的代码或任何话题提问，获得清晰的答案。",
    "Authenticate": "身份验证",
    "Authenticating...": "正在验证身份...",
    "Authentication expired": "身份验证已过期",
    "Auto (detected)": "自动（已检测）",
    "Automatically decide if commands run.": "自动判断命令是否运行。",
    "Automatically reproduce bugs, trace causes, test fixes.": "自动复现 Bug、追查根因、验证修复。",
    "Background Commands": "后台命令",
    "Background Task Output": "后台任务输出",
    "Background Tasks": "后台任务",
    "Backoff": "退避",
    "Baseline model quota reached": "已达到基线模型配额上限",
    "Before": "之前",
    "Binary file not shown": "未显示二进制文件",
    "Block": "阻止",
    "Blocked": "已阻止",
    "BoN": "BoN",
    "Buganizer": "Buganizer",
    "Build new features": "构建新功能",
    "By default, agents work in folders you choose and ask before sensitive changes. Adjust this anytime in Settings.": "默认情况下，智能体在你选择的文件夹中工作，并在进行敏感改动前征求同意。你可以随时在设置中调整。",
    "CLOSED": "已关闭",
    "CORD": "CORD",
    "Changelists": "变更列表",
    "Charon": "Charon",
    "Check CLs that require my attention and fix them in their respective conversations.": "检查需要我关注的 CL，并在各自的对话中修复它们。",
    "Check pending conversations in the last 3 days that require action from me.": "检查最近 3 天内待处理且需要我采取行动的对话。",
    "Clear & concise": "清晰简洁",
    "Click to view or edit comment": "点击查看或编辑评论",
    "Close (Esc)": "关闭 (Esc)",
    "Cloud": "云端",
    "Commands and files these agents can use.": "这些智能体可使用的命令和文件。",
    "Comments": "评论",
    "Communication": "通信",
    "Complete Onboarding Step": "完成新手引导步骤",
    "Complete verification": "完成验证",
    "Connection security information is not available for this page": "此页面无法获取连接安全信息",
    "Core AI Systems is hiring!": "Core AI Systems 正在招聘！",
    "Correct code": "代码正确",
    "Could not create project": "无法创建项目",
    "Couldn't mark conversations as read": "无法将对话标记为已读",
    "Critique": "点评",
    "Cron expression e.g. 0 */6 * * *": "Cron 表达式，例如 0 */6 * * *",
    "Currently installed": "当前已安装",
    "Custom Order": "自定义排序",
    "Customize Global Skills": "自定义全局技能",
    "Cut": "剪切",
    "Daily": "每日",
    "Declaration": "声明",
    "Default (Mendel)": "默认 (Mendel)",
    "Delete All Remote Agents Data": "删除所有远程智能体数据",
    "Delete All Remote Agents Data?": "删除所有远程智能体数据？",
    "Determines the markup language of the output.": "确定输出内容的标记语言。",
    "Device Name": "设备名称",
    "Did what I wanted": "符合我的预期",
    "Disabled. Open Details to finish setup or enable.": "已禁用。打开详情以完成设置或启用。",
    "Disabled. Open the plugin page to finish setup.": "已禁用。打开插件页面以完成设置。",
    "Discard": "丢弃",
    "Discover helpful skills & plugins": "发现实用的技能与插件",
    "Dismiss": "关闭",
    "Dismiss service announcement": "关闭服务公告",
    "Display and preserve intermediate thinking steps.": "显示并保留中间思考步骤。",
    "Documents": "文档",
    "Don't show this for 2 days": "2 天内不再显示",
    "Draft documents, emails, and notes that sound like you.": "起草符合你风格的文档、邮件和笔记。",
    "Drag to resize, double-click to reset": "拖动调整大小，双击重置",
    "Drawer": "抽屉",
    "Drive": "云端硬盘",
    "E.g. locations/global/workforcePools...": "例如 locations/global/workforcePools...",
    "Edit Shortcut": "编辑快捷键",
    "Electron (Android Desktop)": "Electron（Android 桌面端）",
    "Electron (Desktop)": "Electron（桌面端）",
    "Electron (Gemini App)": "Electron（Gemini 应用）",
    "Enable Demo Mode (Beta)": "启用演示模式 (Beta)",
    "Enable New Themes": "启用新主题",
    "Enter authorization code...": "输入授权码...",
    "Enter device name...": "输入设备名称...",
    "Enter project name...": "输入项目名称...",
    "Enter the configuration values this MCP server needs. Saving restarts the server with them.": "输入此 MCP 服务器所需的配置值。保存后将使用这些配置重启服务器。",
    "Enter tool name or server...": "输入工具名称或服务器...",
    "Error:": "错误：",
    "Errors": "错误",
    "Europe": "欧洲",
    "Excellent tool usage": "工具使用出色",
    "Exceptional work": "卓越的工作",
    "Explore the plugin marketplace": "浏览插件市场",
    "Extension": "扩展",
    "Extension (Cider)": "扩展（Cider）",
    "Extension (Eclipse)": "扩展（Eclipse）",
    "Extension (VS Code)": "扩展（VS Code）",
    "Extension (Visual Studio)": "扩展（Visual Studio）",
    "Extensions": "扩展",
    "External": "外部",
    "Failed to Push": "推送失败",
    "Failed to continue": "继续失败",
    "Failed to create cloud project": "创建云端项目失败",
    "Failed to create terminal": "创建终端失败",
    "Failed to create worktree": "创建工作树失败",
    "Failed to delete conversation": "删除对话失败",
    "Failed to proceed": "继续操作失败",
    "Failed to refresh credentials": "刷新凭据失败",
    "Failed to rename conversation": "重命名对话失败",
    "Failed to revert conversation": "回滚对话失败",
    "Failed to start conversation": "启动对话失败",
    "Failed to stop agent": "停止智能体失败",
    "Failed to stop conversation": "停止对话失败",
    "Failed to upload HTML artifact to Drive": "将 HTML 产物上传到云端硬盘失败",
    "Fenrir": "Fenrir",
    "Fit Mode": "适配模式",
    "Flash": "Flash",
    "Flash Lite": "Flash Lite",
    "Folders these agents can access.": "这些智能体可访问的文件夹。",
    "Friday": "星期五",
    "Full Error": "完整错误",
    "Gemini 2.5 Flash Image": "Gemini 2.5 Flash Image",
    "Gemini 3 Pro Image": "Gemini 3 Pro Image",
    "Gemini 3.1 Flash Image": "Gemini 3.1 Flash Image",
    "Generations": "生成记录",
    "Getting scripts...": "正在获取脚本...",
    "Getting started with Google Antigravity": "开始使用 Google Antigravity",
    "Goals": "目标",
    "Google (internal)": "Google（内部）",
    "Google Sans": "Google Sans",
    "Google3": "Google3",
    "Google3 Configuration": "Google3 配置",
    "Google3 projects are deprecated. Learn more": "Google3 项目已弃用。了解更多",
    "Got it": "知道了",
    "Grasped nuance": "抓住了细微差别",
    "Hand off a feature and come back to working code.": "交付一个功能，回来时就有可运行的代码。",
    "Highly independent": "高度独立",
    "I prefer an immediate single response to prioritize productivity right now.": "我更倾向于立即得到单次回复，以优先提升当前效率。",
    "Ignored": "已忽略",
    "Import AI Studio Project": "导入 AI Studio 项目",
    "In Progress": "进行中",
    "In a rush": "急于求成",
    "Include Jetski Default Customizations": "包含 Jetski 默认自定义项",
    "Include default customizations, such as default skills.": "包含默认自定义项，例如默认技能。",
    "Include unstaged changes": "包含未暂存的更改",
    "Inline Widget": "内联组件",
    "Installed Skills": "已安装的技能",
    "JSType": "JSType",
    "Keeps working in this folder. Nothing is copied.": "继续在此文件夹中工作，不会复制任何内容。",
    "Kill Terminal": "终止终端",
    "Kore": "Kore",
    "Label": "标签",
    "Laziness": "偷懒",
    "Learn from my conversation history to write a personalized set of rules for future agentic interactions.": "从我的对话历史中学习，为今后的智能体交互编写一套个性化规则。",
    "Leda": "Leda",
    "Linux": "Linux",
    "Local Checkout": "本地检出",
    "Local Windows environment": "本地 Windows 环境",
    "Location": "位置",
    "MCP": "MCP",
    "MacOS": "macOS",
    "Manifest Changes": "清单变更",
    "Mark All as Read": "全部标为已读",
    "Mark This Conversation as Read": "将此对话标为已读",
    "Mark This Conversation as Unread": "将此对话标为未读",
    "Misunderstood": "理解有误",
    "Modified": "已修改",
    "Modified Files": "已修改的文件",
    "Monday": "星期一",
    "More": "更多",
    "Move Conversation Down": "向下移动对话",
    "Move Conversation Up": "向上移动对话",
    "Nickname": "昵称",
    "No uploads": "无上传",
    "OK": "确定",
    "Offline": "离线",
    "Online": "在线",
    "Open Folder (Interactive)": "打开文件夹（交互式）",
    "Open in": "打开位置",
    "Open in Side Panel": "在侧边栏中打开",
    "Operating System": "操作系统",
    "Options": "选项",
    "Organization Allowed Domains (Read-Only)": "组织允许的域（只读）",
    "Orus": "Orus",
    "Other": "其他",
    "Other (write your answer)": "其他（请写出你的答案）",
    "Overfixated": "过度修复",
    "Override feature environment": "覆盖功能环境",
    "Owner": "所有者",
    "Paste": "粘贴",
    "Pay As You Go": "按量付费",
    "Print telemetry to the console": "将遥测数据打印到控制台",
    "Pro": "Pro",
    "Prompt too simple": "提示词过于简单",
    "Puck": "Puck",
    "Push": "推送",
    "Quality": "质量",
    "Quote Selection": "引用选择",
    "Ready": "就绪",
    "Recent Files": "最近的文件",
    "Refreshed credentials for all automations.": "已刷新所有自动化的凭据。",
    "Remote Agents Data": "远程智能体数据",
    "Cloud Agents Data": "云端智能体数据",
    "Remove Shortcut": "移除快捷方式",
    "Renamed": "已重命名",
    "Render display math flush left.": "将行间公式顶格左对齐显示。",
    "Render display math in leqno style (left-justified tags).": "以 leqno 风格渲染行间公式（标签左对齐）。",
    "Research & Codenav": "研究与代码导航",
    "Research anything": "研究任何内容",
    "Research, writing, and everyday tasks, without code.": "研究、写作与日常任务，无需编写代码。",
    "Reset All to Defaults": "全部重置为默认值",
    "Reset to Default": "重置为默认值",
    "Resume it to load this file.": "恢复它以加载此文件。",
    "Resume it to open a new terminal. Anything that was running in this one has stopped.": "恢复它以打开新的终端。此终端中正在运行的任何内容都已停止。",
    "Runs in the cloud": "在云端运行",
    "Runs on this computer": "在本机运行",
    "STRING": "字符串",
    "Sample GDoc": "示例 Google 文档",
    "Sandbox Allow Network": "沙盒允许网络",
    "Saturday": "星期六",
    "Screen Recording": "屏幕录制",
    "See more results": "查看更多结果",
    "Seek": "定位",
    "Set the rules, define the boundaries.": "设定规则，明确边界。",
    "Setup required": "需要完成设置",
    "Sign in to finish setting up this plugin.": "登录以完成此插件的设置。",
    "Staged Changes": "已暂存的更改",
    "Staged index changes and working tree changes": "已暂存的索引更改和工作树更改",
    "Stale info": "信息已过期",
    "Standalone": "独立",
    "Standalone Terminals": "独立终端",
    "Starting": "启动中",
    "Stop Editing": "停止编辑",
    "Stopped": "已停止",
    "Stored and mounted in your cloud environment": "存储并挂载到你的云环境中",
    "Strict Mode": "严格模式",
    "Style": "样式",
    "Sunday": "星期日",
    "System default": "系统默认",
    "Telemetry": "遥测",
    "Telemetry is disabled in Settings": "遥测已在设置中关闭",
    "Terminals": "终端",
    "The current trigger rate is too high.": "当前的触发频率过高。",
    "The full developer experience with code and tooling.": "完整的开发者体验，涵盖代码与工具。",
    "There was an error with your authentication. To log in, click": "身份验证时发生错误。要登录，请点击",
    "This Computer": "本机",
    "This conversation is also open in another app. Sending messages from both may cause conflicts.": "此对话也已在另一个应用中打开。从两处同时发送消息可能会导致冲突。",
    "Thumbnails": "缩略图",
    "Thursday": "星期四",
    "Time Zone": "时区",
    "Tip": "提示",
    "To use the agent, please login": "要使用该智能体，请先登录",
    "Toggle": "切换",
    "Too many requests, please try again in a bit!": "请求过多，请稍后再试！",
    "Too many surveys": "问卷过多",
    "Trajectory Debug View": "轨迹调试视图",
    "Tuesday": "星期二",
    "Type": "类型",
    "Type absolute path or navigate folders...": "输入绝对路径或浏览文件夹...",
    "UI Extensions": "UI 扩展",
    "Unauthenticated": "未认证",
    "Undercommunicated": "沟通不足",
    "Undo": "撤销",
    "United States": "美国",
    "Unknown": "未知",
    "Unsandboxed commands": "非沙盒命令",
    "Unstage change": "取消暂存更改",
    "Untracked (Unstaged)": "未跟踪（未暂存）",
    "Updated sidebar grouping": "侧边栏分组已更新",
    "Updater": "更新程序",
    "Updates to your sidebar": "侧边栏更新",
    "Uploaded to Google Drive": "已上传到 Google Drive",
    "Uploads": "上传",
    "Uptime": "运行时长",
    "Usage": "用量",
    "Use Google Sans instead of the default Inter typeface": "使用 Google Sans 替代默认的 Inter 字体",
    "Use my conversation history to tell me which skills and plugins would be helpful for me.": "根据我的对话历史，告诉我哪些技能和插件对我有帮助。",
    "Use the experimental visual themes instead of standard presets": "使用实验性视觉主题而非标准预设",
    "Use theme to be imported with settings": "导入设置时使用的主题",
    "User Type": "用户类型",
    "Verification required": "需要验证",
    "Waiting for your input": "等待你的输入",
    "Web (desktop)": "网页端（桌面端）",
    "Web (desktop, PWA)": "网页端（桌面端，PWA）",
    "Web (desktop, remote control)": "网页端（桌面端，远程控制）",
    "Web (desktop, remote control, PWA)": "网页端（桌面端，远程控制，PWA）",
    "Web (mobile)": "网页端（移动端）",
    "Web (mobile, PWA)": "网页端（移动端，PWA）",
    "Web (mobile, remote control)": "网页端（移动端，远程控制）",
    "Web (mobile, remote control, PWA)": "网页端（移动端，远程控制，PWA）",
    "Wednesday": "星期三",
    "Welcome to Cider with Jetski": "欢迎使用 Cider 与 Jetski",
    "Windows": "Windows",
    "Zephyr": "Zephyr",
    "Zoom": "缩放",
    "Zoom in (+)": "放大 (+)",
    "Zoom out (-)": "缩小 (-)",
    "main (or e.g., sc-dev, sc-release)": "main（例如 sc-dev、sc-release）",
    "Accessibility": "无障碍",
    "Delete all recordings?": "删除所有录音？",
    "Files, folders, and repositories you connect are accessible to your agent in this project, including during background or scheduled runs.": "你连接的文件、文件夹和仓库，在此项目中可被你的智能体访问，包括在后台或计划运行期间。",
    "Font": "字体",
    "How loud Antigravity's voice is.": "Antigravity 的语音音量大小。",
    "How loud Antigravity's voice is": "Antigravity 的语音音量大小",
    "Input device for voice mode and dictation.": "语音模式与语音输入的输入设备。",
    "Mute Voice Mic": "静音语音麦克风",
    "Mute Voice Speaker": "静音语音扬声器",
    "Optimize the interface and terminal output for screen readers.": "为屏幕阅读器优化界面与终端输出。",
    "Recordings": "录音",
    "Save audio recordings": "保存音频录音",
    "Screen Reader Mode": "屏幕阅读器模式",
    "The voice used in Voice mode. Powered by Gemini Live.": "语音模式下使用的声音。由 Gemini Live 提供支持。",
    "The voice used in Voice mode. Powered by Gemini Live": "语音模式下使用的声音。由 Gemini Live 提供支持",
    "Type a voice variant name, such as rev27.": "输入语音变体名称，例如 rev27。",
    "Voice Mode": "语音模式",
    "Voice mode": "语音模式",
    "Browse MCP resources": "浏览 MCP 资源",
    "Browse rules": "浏览规则",
    "Browser Use": "浏览器使用",
    "Connect GitHub": "连接 GitHub",
    "Connect an account so the agent can run automations.": "连接账户，以便智能体运行自动化。",
    "Context and Quota Indicator": "上下文与配额指示器",
    "Controls permissions for remote conversations.": "控制远程对话的权限。",
    "Conversation limit reached": "已达到对话数量上限",
    "Daily conversation limit reached": "已达到每日对话数量上限",
    "Daily environment time used": "已使用的每日环境时间",
    "Failed to create remote project": "创建远程项目失败",
    "Free": "免费",
    "More cloud environments": "更多云端环境",
    "Remote agents are busy": "远程智能体繁忙",
    "Runs remotely": "在远程运行",
    "Search connectors": "搜索连接器",
    "Subscription": "订阅",
    "Too many environments running": "运行中的环境过多",
    "Your connection to this site is not fully secure": "你与此站点的连接并非完全安全",
    "Attackers might be able to see the images you're looking at on this site and trick you by modifying them.": "攻击者可能会看到你在此站点上浏览的图片，并通过篡改它们来欺骗你。",
    "Browsing History": "浏览历史",
    "Cancel download": "取消下载",
    "Clear visited URLs and autocomplete suggestions from the built-in browser.": "清除内置浏览器中访问过的网址与自动补全建议。",
    "Clear visited URLs and autocomplete suggestions from the built-in browser": "清除内置浏览器中访问过的网址与自动补全建议",
    "Download Location": "下载位置",
    "Download this site as an app to get notified when the agent needs your attention or completes a task.": "将此站点下载为应用，以便在智能体需要你处理或完成任务时收到通知。",
    "Downloads": "下载",
    "Folder where files downloaded in the built-in browser are saved.": "在内置浏览器中下载的文件所保存的文件夹。",
    "Folder where files downloaded in the built-in browser are saved": "在内置浏览器中下载的文件所保存的文件夹",
    "Google Search": "Google 搜索",
    "Remove from history (Shift+Delete)": "从历史记录中移除 (Shift+Delete)",
    "Website": "网站",
    "You're viewing a blank page": "你正在查看一个空白页面",
    "You're viewing a local or shared file": "你正在查看本地或共享文件",
    "Attach terminal output": "附加终端输出",
    "Author": "作者",
    "Background tasks and terminals agents left running, across all conversations.": "所有对话中由智能体留下的后台任务和终端。",
    "Change schedule": "更改调度",
    "Chat": "聊天",
    "Chat Input": "聊天输入框",
    "Chat Width": "聊天宽度",
    "Choose how much detail is shown during a conversation.": "选择对话过程中显示的详细程度。",
    "Choose where terminal sessions appear.": "选择终端会话显示的位置。",
    "CitC Workspace": "CitC 工作区",
    "Cog Workspace": "Cog 工作区",
    "Conversation Steps": "对话步骤",
    "Conversation Unarchived": "对话已取消归档",
    "Couldn't edit queued message": "无法编辑排队消息",
    "Docs, Sheets, Slides, and folders": "文档、表格、幻灯片和文件夹",
    "Every day": "每天",
    "Every hour": "每小时",
    "Every week": "每周",
    "Every weekday": "每个工作日",
    "Explore other marketplace customizations": "浏览其他市场自定义项",
    "Failed to read file": "读取文件失败",
    "For example: every morning, summarize new bugs assigned to me and anything that changed overnight.": "例如：每天早上汇总分配给我的新缺陷，以及夜间发生的任何变化。",
    "Google Chat": "Google Chat",
    "It was already sent or couldn't be removed from the queue.": "它已被发送，或无法从队列中移除。",
    "Members": "成员",
    "More Plugins": "更多插件",
    "New Conversation Button": "新建对话按钮",
    "New Workspace": "新建工作区",
    "On a schedule": "按计划执行",
    "Repository": "仓库",
    "Search branches": "搜索分支",
    "Show in folder": "在文件夹中显示",
    "Terminal Placement": "终端布局",
    "When something happens": "当有情况发生时",
    "Which workspace the New Conversation button and keyboard shortcut start you in.": "新建对话按钮和快捷键将在哪个工作区中启动。",
    "Announcements and tips": "公告与提示",
    "Change model": "更改模型",
    "Close Tabs to the Left": "关闭左侧标签页",
    "Enter to Send": "回车发送",
    "Extension (Antigravity IDE)": "扩展 (Antigravity IDE)",
    "Failed to send side question": "发送侧边提问失败",
    "Failed to start side question": "启动侧边提问失败",
    "For example: Morning bug summary": "例如：早间缺陷汇总",
    "From": "来自",
    "Instructions and tools": "指令与工具",
    "Next Side Panel Tab": "下一个侧面板标签页",
    "Only stored on your machine.": "仅存储在你的机器上。",
    "Previous Side Panel Tab": "上一个侧面板标签页",
    "Remove from list": "从列表中移除",
    "Search Google Drive": "搜索 Google Drive",
    "Send messages with the keyboard's Enter key instead of starting a new line.": "使用键盘的 Enter 键发送消息，而不是另起一行。",
    "Toggle Maximize Side Panel": "切换最大化侧面板",
    "Toggle Side Panel": "切换侧面板",
    "Untitled": "未命名",
    "What should it do?": "它应该做什么？",
    "What should the agent do on each run?": "智能体每次运行时应该做什么？",
    "When": "时间",
    "Where": "位置",
    "Quote": "引用",
    "Quote Ctrl+L": "引用 Ctrl+L",
    "Quote Cmd+L": "引用 Cmd+L",
    "Design, Creative & Media": "设计、创意与媒体",
    "Design, creative, and media tools.": "设计、创意与媒体工具。",
    "Productivity & Project Management": "生产力与项目管理",
    "Plan work, track issues, sign documents, and manage your notes and files.": "规划工作、跟踪事务、签署文档并管理笔记与文件。",
    "Cloud Hosting & Deployment": "云托管与部署",
    "Deploy and host your apps, sites, and their backends.": "部署并托管你的应用程序、网站及其后端服务。",
    "Developer Tools": "开发者工具",
    "APIs, services, and tools to build, test, secure, and run your apps.": "用于构建、测试、保护和运行应用程序的 API、服务与工具。",
    "Business": "商业与商务",
    "Payments, CRM, accounting, data, identity, customer support, marketing, and workflow automation.": "支付、CRM、记账、数据、身份识别、客户支持、营销和工作流自动化。",
    "No automations yet": "暂无自动化",
    "Run a prompt on a schedule, like a morning summary of yesterday's changes. Runs show up here.": "按计划定时运行提示词，例如每天早晨汇总昨天的更改。运行记录将显示在此处。",
    "Runs show up here.": "运行记录将显示在此处。",
    "Google does not control the availability or functionality of third party developer tools. Your data from third party developer tools connected to your Antigravity instance may be shared with Google. Google will protect any such data in accordance with the Google Privacy Policy, found here:": "Google 不控制第三方开发者工具的可用性或功能。连接到你的 Antigravity 实例的第三方开发者工具数据可能会与 Google 共享。Google 将根据 Google 隐私权政策保护此类数据，详情请参阅：",
    "Google does not control the availability or functionality of third party developer tools. Your data from third party developer tools connected to your Antigravity instance may be shared with Google. Google will protect any such data in accordance with the Google Privacy Policy, found here": "Google 不控制第三方开发者工具的可用性或功能。连接到你的 Antigravity 实例的第三方开发者工具数据可能会与 Google 共享。Google 将根据 Google 隐私权政策保护此类数据，详情请参阅",
    "Split Conversation": "拆分对话",
    "Interface Layout": "界面布局",
    "Knowledge Work": "知识工作",
    "Simplified interface for research, writing, and everyday tasks.": "专为调研、写作和日常任务打造的精简界面。",
    "Software Engineering": "软件工程",
    "Full interface for coding, developer tools, and managing agents.": "涵盖编程、开发者工具与智能体管理的完整界面。",
    "Chat Layout": "对话布局",
    "Fill": "铺满",
    "Search shortcuts...": "搜索快捷键...",
    "Search shortcuts": "搜索快捷键",
    "Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires Google Chrome.": "配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要 Google Chrome。",
    "Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires Google Chrome": "配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要 Google Chrome",
    "Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires": "配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要",
    "Configure allowed and denied URLs for the browser subagent (invoked with /browser).": "配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。",
    "Requires Google Chrome.": "需要 Google Chrome。",
    "Requires Google Chrome": "需要 Google Chrome",
    "Auto Pin": "自动置顶",
    "Choose Antigravity's Voice": "选择 Antigravity 的声音",
    "Choose Antigravity Voice": "选择 Antigravity 的声音",
    "Clear and friendly": "清晰友好",
    "Clear and friendly.": "清晰友好。",
    "Calm and gentle": "沉稳温和",
    "Warm and expressive": "温暖生动",
    "Bright and clear": "明朗清晰",
    "Deep and resonant": "深沉浑厚",
    "Soft and soothing": "柔和舒缓",
    "Engaged and lively": "专注生动",
    "Energetic and upbeat": "元气活力",
    "Smooth and easygoing": "流畅自然",
    "Calm, mid-range": "沉稳，中频音色",
    "Calm, mid-range voice": "沉稳，中频音色",
    "Engaged, deeper voice": "专注，低沉音色",
    "Engaged, mid-range voice": "专注，中频音色",
    "Google does not control the availability or functionality of third party developer tools. Your data from third party developer tools connected to your Antigravity instance may be shared with Google. Google will protect any such data in accordance with the Google Privacy Policy, found here: https://policies.google.com/privacy": "Google 不控制第三方开发者工具的可用性或功能。连接到你的 Antigravity 实例的第三方开发者工具数据可能会与 Google 共享。Google 将根据 Google 隐私权政策保护此类数据，详情请参阅：https://policies.google.com/privacy",
    "Browse other marketplace customizations": "浏览其他市场自定义项",
    "What's Included": "包含内容",
    "Example Prompts": "示例提示词",
    "Routing Rules": "路由规则",
    "Plugin in Action": "插件实战",
    "Network, Sandbox, and Permission Requirements": "网络、沙盒与权限要求",
    "1. Required Outbound URL Allowlist": "1. 必需的出站 URL 白名单",
    "2. Required Terminal Command Permissions": "2. 必需的终端命令权限",
    "Antigravity manifest": "Antigravity 清单",
    "Plugin icon": "插件图标",
    "Notion plugin for Antigravity": "Antigravity 的 Notion 插件",
    "Connects Google Antigravity to the Notion MCP server and adds the MCP client skills.": "将 Google Antigravity 连接到 Notion MCP 服务器并添加 MCP 客户端技能。",
    "The first Notion tool call opens a browser window to authorize your workspace.": "首次调用 Notion 工具时会打开浏览器窗口以授权你的工作区。",
    "Notion MCP server at https://mcp.notion.com/mcp (OAuth)": "位于 https://mcp.notion.com/mcp 的 Notion MCP 服务器（OAuth）",
    "Generated from skills/mcp-clients/. Do not edit.": "生成自 skills/mcp-clients/。请勿直接编辑。",
    "Edit skills in skills/mcp-clients/": "在 skills/mcp-clients/ 中编辑技能",
    "Set up Notion so you can use my workspace as context": "配置 Notion，以便你可以将我的工作区作为上下文使用",
    "Turn this spec in Notion into an implementation plan with tasks": "将 Notion 中的这份规范转换为带有具体任务的实施计划",
    "Write a weekly update for my project from what changed in Notion": "根据 Notion 中的变动为我的项目撰写每周更新报告",
    "Create a PySpark notebook to train a distributed Random Forest model on the BigQuery table my_transactions": "创建一个 PySpark 笔记本，在 BigQuery 表 my_transactions 上训练分布式随机森林模型",
    "Find datasets about customer orders in Knowledge Catalog and show their lineage": "在 Knowledge Catalog 中查找有关客户订单的数据集并展示其血缘关系",
    "My last Dataflow job failed. Find the root cause in the logs and propose a fix": "我上一个 Dataflow 作业失败了。在日志中查找根本原因并提出修复建议",
    "Summarize this design doc and list the open questions": "总结这份设计文档并列出待决问题",
    "Draft a launch announcement in a new doc from my notes": "根据我的笔记在新建文档中起草一份发布公告",
    "Reply to the open comments on my doc and resolve them": "回复我文档中的待决批注并解决它们",
    "Find last quarter's budget and share it with Alex": "查找上季度的预算表并分享给 Alex",
    "Move this week's design exports into the Launch folder": "将本周导出的设计稿移动到 Launch 文件夹中",
    "Download the Q3 report as a PDF": "将第三季度报告下载为 PDF",
    "Build a stateful multi-turn chat script using the Interactions API and the latest models": "使用 Interactions API 与最新模型构建有状态多轮对话脚本",
    "Create a real-time voice agent using the Gemini Live API and non-blocking function calling": "使用 Gemini Live API 和非阻塞函数调用创建实时语音智能体",
    "Migrate my project from client.models.generate_content to the Interactions API": "将我的项目从 client.models.generate_content 迁移至 Interactions API",
    "Help me set up a new Google Cloud project, link billing, and configure local authentication.": "帮我设置一个新的 Google Cloud 项目，关联结算并配置本地身份验证。",
    "Configure Application Default Credentials (ADC) and IAM permissions for my local development environment.": "为我的本地开发环境配置应用默认凭据 (ADC) 和 IAM 权限。",
    "Search official Google Cloud documentation using Developer Knowledge and validate my gcloud CLI commands.": "使用 Developer Knowledge 检索官方 Google Cloud 文档并验证我的 gcloud CLI 命令。",
    "Search and retrieve official documentation across Google Cloud, Gemini, Android, Firebase, Flutter, and Web. Requires Google Cloud credentials (ADC) or an API key.": "检索 Google Cloud、Gemini、Android、Firebase、Flutter 与 Web 的官方文档。需要 Google Cloud 凭据 (ADC) 或 API 密钥。",
    "Google Cloud guidance for coding agents: first-project onboarding, authentication and credential selection, and safety-critical validation for gcloud CLI commands. Includes the Google Developer Knowledge MCP server for grounded, up-to-date Google Cloud documentation.": "面向编码智能体的 Google Cloud 指南：新手项目上手、身份验证与凭据选择，以及针对 gcloud CLI 命令的高安全性校验。内置 Google Developer Knowledge MCP 服务器，提供权威、最新的一手 Google Cloud 文档。",
    "Connect to your managed Looker MCP server to explore data, run saved Looks, build dashboards, and validate LookML.": "连接到你的托管 Looker MCP 服务器以探索数据、运行保存的 Look、构建仪表板并验证 LookML。",
    "Accept payments and grow your business. Stripe's official MCP server enables AI agents to manage customers, products, prices, payment links, invoices, subscriptions, and refunds, as well as search Stripe documentation.": "接受在线付款并拓展业务。Stripe 官方 MCP 服务器让 AI 智能体能够管理客户、产品、价格、支付链接、发票、订阅与退款，并能检索 Stripe 官方开发文档。",
    "Add Auth0 authentication to any app: login, MFA, SSO, Organizations, RBAC, custom domains, and branding. Debug auth errors and migrate from other providers.": "为任意应用接入 Auth0 身份验证：登录、多因素认证 (MFA)、单点登录 (SSO)、组织机构管理、基于角色的访问控制 (RBAC)、自定义域名与品牌定制。调试认证错误并支持从其他提供商平滑迁移。",
    "Build and deploy Base44 full-stack apps: CLI project management, JavaScript/TypeScript SDK development, and production troubleshooting skills.": "构建与部署 Base44 全栈应用：提供 CLI 项目管理、JavaScript/TypeScript SDK 开发以及生产环境故障排查技能。",
    "Give your agent a real browser: navigate, click, type, screenshot, and extract data from any site, locally or on Browserbase cloud browsers.": "为你的智能体配备真实浏览器：在本地或 Browserbase 云端浏览器中，对任意网站执行页面导航、点击、输入、截屏并提取数据。",
    "Create, edit, review, resize, and brand-check Canva designs with the Canva MCP server.": "通过 Canva MCP 服务器创建、编辑、审查、调整尺寸并进行品牌一致性校验。",
    "AI-powered code review and review-comment autofix, powered by CodeRabbit.": "由 CodeRabbit 驱动的 AI 智能代码审查与审查意见自动修复工具。",
    "Up-to-date documentation lookup. Pull version-specific documentation and code examples directly from source repositories into your LLM context.": "最新文档实时查询。直接从源码仓库提取特定版本的文档与代码示例并注入大模型上下文。",
    "Use the official CrowdStrike-hosted MCP server to work across Falcon: detections, cases, threat intel, SIEM, hosts, vulnerabilities, cloud, and more.": "使用官方 CrowdStrike 托管的 MCP 服务器跨 Falcon 平台协同工作：涵盖威胁检测、安全事件、威胁情报、SIEM、主机、漏洞管理与云安全等。",
    "Databricks skills for the CLI, Apps, Lakebase, Model Serving, Lakeflow Jobs, Spark Declarative Pipelines, Declarative Automation Bundles (DABs), and classic-to-serverless migration.": "Databricks 专属技能集，支持 CLI、Apps、Lakebase、模型服务、Lakeflow 作业、Spark 声明式管道、声明式自动化捆绑包 (DAB) 以及从经典架构向无服务器架构迁移。",
    "Use Datadog directly in Antigravity through a preconfigured Datadog MCP server. Query logs, metrics, traces, dashboards, and more through natural conversation. This plugin is in preview.": "通过预配置的 Datadog MCP 服务器在 Antigravity 中直接使用 Datadog。通过自然语言对话查询日志、指标、链路追踪、仪表板等。该插件目前处于预览阶段。",
    "Connect Antigravity to Dropbox to search, inspect, summarize, share, collect uploads, organize folders, and clean up files with confirmation for write actions.": "将 Antigravity 连接到 Dropbox 以搜索、检查、总结、共享文件、收集上传、整理文件夹并清理文件，写入操作需要确认以保安全。",
    "Investigate production issues with real Dynatrace data: problems and root causes, logs, metrics, traces, and vulnerabilities, via skills and the MCP server.": "利用真实的 Dynatrace 生产数据排查线上故障：通过技能与 MCP 服务器分析问题与根因、查询日志、指标、链路追踪与安全漏洞。",
    "Packaged workflows for SCA remediation, AI SAST triage, CI/CD posture, malware response, findings review, Endor Labs setup, and more.": "开箱即用的安全工作流，支持软件成分分析 (SCA) 修复、AI 静态分析 (SAST) 分流、CI/CD 安全基线态势、恶意软件响应、安全审计结果审查及 Endor Labs 配置等。",
    "Turn Figma designs into production code, map components with Code Connect, and create or edit Figma files in Antigravity.": "将 Figma 设计稿转化为生产级代码，利用 Code Connect 映射组件，并在 Antigravity 中直接创建或编辑 Figma 设计文件。",
    "Build and debug pipelines, manage deployments, investigate security findings, and operate Harness with connected tools and reusable workflow skills.": "构建与调试发布管道、管理应用部署、审查安全检测结果，并通过连接的工具与可复用工作流技能操作 Harness 平台。",
    "Search Intercom conversations, contacts, and companies, spot support trends, and install the Intercom Messenger with secure identity verification.": "搜索 Intercom 对话、联系人与公司信息，发现客户支持趋势，并安装带有安全身份验证的 Intercom Messenger。",
    "Connect your agent to invideo's AI-native video editor. It trims, grades and mixes on a real timeline while you watch every change land.": "将你的智能体连接到 invideo AI 原生视频编辑器。它在真实的时间线上进行裁剪、调色与混音，实时呈现每一次变动的视觉效果。",
    "Search the web and read any page as clean markdown with Keenable, a search engine built for AI agents. Keyless: no signup or API key needed.": "通过专为 AI 智能体打造的 Keenable 搜索引擎搜索网络并将任意网页转换为整洁的 Markdown。免密开箱即用：无需注册或填写 API 密钥。",
    "Ask a question of the live web and get a table back. Keenable SELECT runs many searches, reads the pages and extracts the fields you need in one call. Sign in with a Keenable account.": "对实时网络提问并获得结构化表格返回结果。Keenable SELECT 执行多重检索、解析页面并在单次调用中提取所需字段。需要登录 Keenable 账户。",
    "Create, run and debug Leapwork Play tests and runlists, build agents, and hand work to Play's AI workflows, right from Antigravity.": "在 Antigravity 中直接创建、运行和调试 Leapwork Play 测试与运行列表，构建自动化测试智能体并无缝交接给 Play AI 工作流。",
    "The product development system for teams and agents. Manage issues, projects, and documents across your Linear workspace from Antigravity.": "面向团队与智能体的现代产品研发系统。在 Antigravity 中跨 Linear 工作区统一管理议题、项目与文档。",
    "Give your AI agent 600,000+ real app screens, and the skills to use them. Includes the Mobbin MCP and a skill that redesigns your screen from patterns real apps ship, in your own design system, with the references behind every change.": "为你的 AI 智能体配备 600,000+ 真实应用界面资产及其使用技能。内置 Mobbin MCP，能基于成熟上线应用的设计模式，在你的设计规范下重构界面，并附带每一次改动的参考来源。",
    "Plan and track work in monday.com from Antigravity: create, update and assign items, write docs, and build forms that turn requests into items.": "在 Antigravity 中规划与追踪 monday.com 工作任务：创建、更新与分派工作项，编写文档，并构建能将需求快速转换为任务的表单。",
    "Official Antigravity plugin for MongoDB Atlas (hosted MCP Server + Skills). Connect to the MongoDB-hosted Atlas MCP server, explore data, manage collections, optimize queries, generate reliable code, implement best practices, develop advanced features, and more.": "MongoDB Atlas 官方 Antigravity 插件（托管 MCP 服务器 + 技能）。连接到 MongoDB 官方托管的 Atlas MCP 服务器，探索数据、管理集合、优化查询、生成高可靠代码、践行最佳实践并开发高级特性。",
    "Agent skills for Neo4j graph database — write Cypher queries, design graph models, use drivers, run imports, build GraphRAG pipelines, run GDS algorithms, and manage Aura instances.": "Neo4j 图数据库智能体技能——编写 Cypher 查询、设计图谱模型、调用驱动、执行数据导入、构建 GraphRAG 管道、运行图数据科学 (GDS) 算法并管理 Aura 云实例。",
    "Build and deploy on Netlify: functions, edge functions, blobs, database, identity, forms, image CDN, caching, and AI Gateway, plus the Netlify MCP server.": "在 Netlify 上构建与部署应用：涵盖函数计算、边缘函数、Blob 存储、数据库、身份认证、表单处理、图像 CDN、缓存优化及 AI Gateway，并内置 Netlify MCP 服务器。",
    "Connect Antigravity to your Notion workspace with the Notion MCP server, plus skills for research, documentation, meeting prep, specs, trackers, and project updates.": "通过 Notion MCP 服务器将 Antigravity 连接到你的 Notion 工作区，并提供用于调研、文档编写、会议准备、产品规范、跟踪器与项目更新的技能。",
    "Create and send proposals, quotes, and contracts for e-signature. Track signing progress and identify documents that need follow-up.": "创建并发送用于电子签名的方案建议书、报价单与合同。实时跟踪签署进度并识别需要跟进的文档。",
    "Search the live web and fetch page content with Parallel's hosted MCP server. Free access with no Parallel account, API key, or Parallel CLI required.": "通过 Parallel 托管的 MCP 服务器搜索实时网络并抓取页面正文内容。免费使用，无需 Parallel 账户、API 密钥或命令行工具。",
    "Agent plugin for PingOne multi-tenant. Includes skills and a remote MCP server that lets AI agents configure and monitor your PingOne environments.": "PingOne 多租户智能体插件。包含技能与远程 MCP 服务器，允许 AI 智能体配置并监控你的 PingOne 身份安全环境。",
    "Equip Antigravity with specialized Postman skills for the complete API lifecycle. Discover, design, test, document, mock, monitor, and improve APIs through agent-friendly, filesystem-first workflows.": "为 Antigravity 配备覆盖 API 全生命周期的专业 Postman 技能。通过对智能体友好且以文件系统优先的工作流发现、设计、测试、编写文档、Mock、监控与持续改进 API。",
    "Set up Qodo, explore code and repository history, review local changes, and resolve pull-request findings directly from Antigravity.": "配置 Qodo，在 Antigravity 中直接探索代码与仓库提交历史、审查本地更改并高效处理 Pull Request 审查意见。",
    "Deploy, configure, monitor, and troubleshoot apps, databases, and infrastructure on Railway from Antigravity with Railway's agent skill and hosted MCP server.": "借助 Railway 智能体技能与托管 MCP 服务器，在 Antigravity 中部署、配置、监控及排查 Railway 上的应用、数据库和基础设施故障。",
    "SEO workflows on live Semrush data: keyword research, site audits, backlinks, competitor, traffic and market analytics, PPC, and AI brand visibility.": "基于实时 Semrush 数据的专业 SEO 工作流：关键词挖掘、网站审计、反向链接分析、竞品与市场流量分析、PPC 广告洞察以及 AI 品牌曝光度分析。",
    "Query your SentinelOne Singularity Console from Antigravity through a self-hosted, read-only Purple AI MCP server. Requires an active console deployment, your console URL, and an API token.": "通过自托管的只读 Purple AI MCP 服务器在 Antigravity 中查询 SentinelOne Singularity 控制台。需要活跃的控制台实例、控制台 URL 与 API Token。",
    "Set up Sentry monitoring, investigate production errors, and configure alerts and releases with expert skills and live context from your Sentry projects.": "配置 Sentry 监控、调查线上生产环境错误，并结合 Sentry 项目的实时上下文配置报警规则与发布版本追踪。",
    "Triage Exabeam New-Scale alerts and cases end to end: gather the evidence, map MITRE, reach a verdict, and record it behind an approval step.": "端到端分流 Exabeam New-Scale 安全警报与事件：收集取证数据、映射 MITRE ATT&CK 框架、得出分析结论并在审批流程后归档记录。",
    "Official Supabase plugin for Antigravity with Supabase skills and MCP access for project management, database work, auth, storage, and Postgres best practices.": "Supabase 官方 Antigravity 插件，提供 Supabase 专业技能与 MCP 访问，涵盖项目管理、数据库操作、身份验证、对象存储与 Postgres 最佳实践。",
    "Make your coding agent a better engineer": "让你的编码智能体成为一名更卓越的工程师。",
    "Official Trello plugin with the Trello MCP server and a skill for boards, lists, cards, checklists, Inbox, and Planner.": "Trello 官方插件，提供 Trello MCP 服务器及用于管理看板、列表、卡片、清单、收件箱与规划器的技能。",
    "Unity's official plugin for Antigravity, with curated skills for game development, monetization, and performance optimization.": "Unity 官方 Antigravity 插件，精选面向游戏开发、商业化变现与性能调优的专属技能。",
    "Build and deploy web apps and AI agents on Vercel with skills for Next.js, AI SDK, and cloud services, plus the official Vercel MCP server.": "在 Vercel 上构建并部署 Web 应用与 AI 智能体，提供 Next.js、AI SDK 与云服务技能，内置官方 Vercel MCP 服务器。",
    "Investigate files, URLs, domains and IP addresses with VirusTotal threat intelligence, analysis and submission recovery.": "利用 VirusTotal 威胁情报、深度分析与样本检测追踪，全面调查可疑文件、URL、域名及 IP 地址安全威胁。",
    "Search and read your Wispr Flow meeting notes, transcripts, scratchpad notes, and calendar events. Read-only access to your own account.": "搜索并阅读你的 Wispr Flow 会议笔记、语音转写文本、速记便签与日历日程。对你的个人账户提供安全的只读访问。",
    "Build Wix apps and headless sites, and manage Wix stores, bookings, CMS and more, with Wix CLI skills and the official Wix MCP server.": "通过 Wix CLI 技能与官方 Wix MCP 服务器构建 Wix 应用与 Headless 网站，轻松管理 Wix 电商商店、预约排期、CMS 内容系统等。",
    "Build, publish, and manage WordPress.com and Jetpack-connected sites. Draft posts, edit blocks, check traffic stats, moderate comments, and manage plugins.": "构建、发布与管理 WordPress.com 及已连接 Jetpack 的站点。起草文章、编辑 Gutenberg 区块、查看访问统计、审核评论并管理插件。",
    "Connect 9,000+ apps to your AI workflow. Discover, enable, and execute Zapier actions and workflows directly from your client.": "将 9,000+ 款应用程序连接到你的 AI 工作流。直接在客户端中发现、启用并执行 Zapier 自动化动作与工作流。",
    "Manage your Bigin CRM from Antigravity: review pipelines, find contacts and deals, log calls, plan follow-ups, and email customers.": "在 Antigravity 中管理你的 Bigin CRM：查看销售管道、查找联系人与商机、记录通话、规划后续跟进并给客户发送电子邮件。",
    "Build on Zoho CRM v8: REST API, Deluge functions, ClientScript, widgets, COQL and connections, with live CRM data through your Zoho MCP server.": "基于 Zoho CRM v8 构建应用：通过 Zoho MCP 服务器访问实时 CRM 数据，操作 REST API、Deluge 函数、ClientScript、小组件、COQL 与集成连接。",
    "Zoho Desk plugin for Antigravity. Review, prioritize, and update Zoho Desk tickets directly from Antigravity through Zoho Desk MCP and includes a Ticket Prioritization Agent for triage and priority updates.": "Zoho Desk 的 Antigravity 插件。通过 Zoho Desk MCP 在 Antigravity 中直接查看、调整优先级并更新工单，并内置用于工单分流与优先级更新的工单定级智能体。",
    "Connect Zoho Projects to Antigravity to turn tasks and issues into working code. Access project context, investigate bugs, and update work items as you develop.": "将 Zoho Projects 连接到 Antigravity，将任务与缺陷直接转化为可运行的代码。在开发过程中无缝获取项目上下文、调查 Bug 并更新工作项状态。",
    "Run Zoho Books from Antigravity: invoicing, bills, banking, journals, projects, items, taxes, customization and automation.": "在 Antigravity 中高效运行 Zoho Books：发票管理、账单、银行对账、日记账、项目核算、商品、税务设置、定制化与财务自动化。",
    "Configure built-in browser, link opening, and browser subagent preferences.": "配置内置浏览器、链接打开方式以及浏览器子智能体偏好设置。",
    "Configure built-in browser, link opening, and browser subagent preferences": "配置内置浏览器、链接打开方式以及浏览器子智能体偏好设置",
    "Manage project folders and settings.": "管理项目文件夹与设置。",
    "Manage project folders and settings": "管理项目文件夹与设置",
    "Connect to Host...": "连接到主机...",
    "Connect to Host": "连接到主机",
    "Connect to SSH Host...": "连接到 SSH 主机...",
    "Connect to SSH Host": "连接到 SSH 主机",
    "Recent Hosts": "最近的主机",
    "Configure SSH Hosts...": "配置 SSH 主机...",
    "Configure SSH Hosts": "配置 SSH 主机",
    "Add New SSH Host...": "添加新的 SSH 主机...",
    "Remote - SSH": "远程 - SSH",
    "Stop SSH server": "停止 SSH 服务端",
    "Stop Server": "停止服务端",
    "Reconnecting…": "正在重新连接…",
    "Reconnect": "重新连接",
    "SSH Remote": "SSH 远程",
    "SSH Configuration": "SSH 配置",
    "SSH Config": "SSH 配置",
    "SSH Host": "SSH 主机",
    "SSH hosts": "SSH 主机",
    "Enter an SSH host": "输入 SSH 主机",
    "Choose an SSH config file": "选择 SSH 配置文件",
    "Touch your security key": "请轻触你的安全密钥",
    "Split Left": "向左分屏",
    "Split Up": "向上分屏",
    "Ask /btw": "通过 /btw 提问",
    "Connect to Google Workspace, including Docs, Sheets, Slides, Drive, Calendar, and Gmail.": "连接到 Google Workspace，包括 Google 文档、表格、幻灯片、云端硬盘、日历和 Gmail。",
    "Search, read, draft, and send emails in Gmail.": "在 Gmail 中搜索、阅读、起草和发送电子邮件。",
    "Summarize my unread emails from today": "总结我今天的未读邮件",
    "Draft a reply to the latest thread about launch readiness": "起草一份关于发布就绪状态最新会话的回复",
    "Find emails with attachments from last week": "查找上周带有附件的电子邮件",
    "Run your Gmail inbox. Search and summarize threads, draft replies, organize labels, and send messages with your approval.": "管理您的 Gmail 收件箱。搜索并总结邮件会话、起草回复、整理标签，并在经您批准后发送邮件。",
    "Read, search, send, and manage Gmail messages, drafts, labels, and emoji reactions using a Go CLI. Use when reading emails, searching inbox, sending messages, reacting to messages with emoji, managing drafts, forwarding, checking vacation responder, managing labels, downloading attachments, or decoding mail.google.com Web UI URLs. Don't use for Google Chat messages or Calendar invites.": "使用 Go CLI 阅读、搜索、发送和管理 Gmail 邮件、草稿、标签和表情反应。用于阅读邮件、搜索收件箱、发送邮件、使用表情回复、管理草稿、转发、检查自动回复设置、管理标签、下载附件或解析 mail.google.com Web UI 网址。请勿用于 Google Chat 消息或日历邀请。",
    "Build applications and shell workflows with the Gemini Interactions API, Decisions API, Live API, and Gemini API CLI, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.": "借助 Gemini Interactions API、Decisions API、Live API 以及 Gemini API CLI 构建应用程序与终端工作流，涵盖文本、图像、视频和语音生成、托管智能体以及实时多模态流式传输。",
    "Develop ideas with context and review documents with fresh eyes.": "结合上下文深入拓展构想，以全新视角审阅文档。",
    "Query Arize AX projects, traces, datasets, and experiments from Antigravity, with skills for tracing, evals, and prompt optimization.": "在 Antigravity 中查询 Arize AX 项目、链路追踪、数据集和实验，提供用于链路追踪、模型评估及提示词优化的专业技能。",
    "List my Arize projects and show recent traces with errors": "列出我的 Arize 项目并显示最近出错的追踪记录",
    "Add Arize tracing to this application": "为此应用程序添加 Arize 链路追踪",
    "Show the prompt version labeled production in my Arize Prompt Hub": "在我的 Arize Prompt Hub 中显示标记为生产环境的提示词版本",
    "Help me implement [JIRA-123]. Retrieve the requirements, acceptance criteria, and linked design decisions. Inspect this repository and propose an implementation plan before changing code.": "帮我实现 [JIRA-123]。获取需求、验收条件及关联的设计决策。检查此代码仓库，并在修改代码前提出实现计划。",
    "Investigate [JIRA-123] in this repository. Find related bugs, previous fixes, and relevant technical decisions. Recommend a fix and the tests needed to verify it.": "调查此仓库中的 [JIRA-123]。查找相关缺陷、历史修复方案与相关技术决策。提出修复建议及验证所需的测试。",
    "Review my current changes against [JIRA-123] and its linked specification. Flag missed requirements, conflicting decisions, and missing tests.": "根据 [JIRA-123] 及其关联规范审查我当前的更改。标记遗漏的需求、冲突的决策以及缺失的测试。",
    "Investigate incidents, check who's on call, and query logs, metrics, traces, errors and RUM in Better Stack. Build dashboards and manage uptime monitors.": "在 Better Stack 中调查事件、查看值班人员并查询日志、指标、追踪、错误与 RUM。构建仪表盘并管理正常运行时间监控器。",
    "Show me all monitors that are currently down.": "显示当前处于离线状态的所有监控器。",
    "Who's on call right now?": "现在谁在值班？",
    "Create a dashboard showing error rates for my API service.": "创建一个显示我 API 服务错误率的仪表盘。",
    "Build, deploy and manage apps on Cloudflare Workers, storage and AI, with platform skills and the Cloudflare API through one MCP server.": "在 Cloudflare Workers、存储与 AI 上构建、部署和管理应用程序，通过单一 MCP 服务器提供平台技能并调用 Cloudflare API。",
    "Deploy this project to Cloudflare Workers": "将此项目部署到 Cloudflare Workers",
    "Which Cloudflare storage fits this app: D1, KV, R2 or Durable Objects?": "哪种 Cloudflare 存储方案最适合此应用：D1、KV、R2 还是 Durable Objects？",
    "List my Cloudflare zones and Workers and flag anything that needs attention": "列出我的 Cloudflare 区域和 Workers，并标出需要注意的事项",
    "AI-powered code review, review-comment autofix, and repository configuration, powered by CodeRabbit.": "由 CodeRabbit 提供支持的 AI 代码审查、评审意见自动修复以及代码仓库配置。",
    "Up-to-date documentation lookup. Pull version-specific documentation and code examples directly from source repositories into your coding agent's context.": "获取最新官方文档。直接将源仓库中特定版本的文档和代码示例提取到编码智能体的上下文中。",
    "How do I set up a proxy in the latest Next.js?": "如何在最新的 Next.js 中配置代理？",
    "Show me how to define relations in Prisma": "向我展示如何在 Prisma 中定义关联关系",
    "What are the Supabase auth methods?": "Supabase 都有哪些身份验证方法？",
    "Query Grafana Cloud metrics, logs, traces and profiles, manage dashboards, alerts and incidents, and ask Grafana Assistant through the hosted MCP server.": "查询 Grafana Cloud 指标、日志、追踪与性能剖析数据，管理仪表盘、告警和突发事件，并通过托管的 MCP 服务器向 Grafana Assistant 提问。",
    "Ask Grafana Assistant why checkout latency is spiking right now": "向 Grafana Assistant 询问为何结账延迟此时出现激增",
    "Investigate errors from the latest deployment": "排查最近一次部署出现的错误",
    "Summarize active incidents and related alerts": "汇总进行中的突发事件和相关告警",
    "The AI notepad for meetings. Connect to your meeting history and use your conversation context to get things done.": "专为会议打造的 AI 记事本。连接您的会议历史，借助对话上下文高效完成各项任务。",
    "What did we decide in my meetings this week?": "我们本周的会议上都做出了哪些决定？",
    "What action items came out of my last meeting?": "我上次会议产生了哪些待办行动项？",
    "Summarize what my team discussed about this project": "总结我的团队关于该项目讨论的内容",
    "Respond to and investigate incidents, manage on-call schedules and escalations, and write runbooks and skills. Bundles the official incident.io MCP server.": "响应与调查突发事件、管理值班排班与升级策略，并编写运维手册与技能。捆绑官方 incident.io MCP 服务器。",
    "Run the extensions skill": "运行扩展技能",
    "What incidents are open right now?": "当前有哪些未关闭的突发事件？",
    "Who's on call this week?": "本周谁值班？",
    "Real salaries and company levels from Levels.fyi: check if an offer is fair, compare offers, find jobs with pay shown and add your own salary.": "来自 Levels.fyi 的真实薪资与职级体系：评估 Offer 是否公允、对比多份 Offer、寻找标明薪资的职位并提交您的薪酬数据。",
    "I'm a Google L5 in Seattle making $190k base and $120k stock a year. Am I underpaid?": "我是西雅图的 Google L5，底薪 19 万美元，股票每年 12 万美元。我的薪酬偏低吗？",
    "I have a Stripe offer: $210k base, $400k RSUs over 4 years. Is it good?": "我拿到了 Stripe 的 Offer：底薪 21 万美元，4 年 40 万美元 RSU。这个待遇好吗？",
    "Find remote product manager jobs that pay at least $200k base.": "寻找底薪至少 20 万美元的远程产品经理职位。",
    "SonarQube is the AI code quality and security verification platform used by millions of developers to catch bugs, vulnerabilities, and leaked secrets. This plugin enforces those standards in the agent coding loop: 7,500+ distinct issue types, secrets scanning, agentic analysis, and quality gates across 40+ languages.": "SonarQube 是受到数百万开发者信赖的 AI 代码质量与安全校验平台，用于捕获缺陷、漏洞与泄露的机密。该插件在智能体编码闭环中强制执行这些标准：涵盖 40 多种语言的 7,500+ 种问题类型、机密扫描、智能分析与质量门禁。",
    "Turn an idea into a website, dashboard, report, or small web tool you can share. Build it in chat or bring your own work, and publish it with Spacefast.": "将灵感转化为可分享的网站、仪表盘、报告或轻量级 Web 工具。在对话中直接构建或导入现有成果，并使用 Spacefast 一键发布。",
    "Build a website for my project and publish it on Spacefast.": "为我的项目构建一个网站并在 Spacefast 上发布。",
    "Publish this dashboard and give me a link to share.": "发布此仪表盘并提供分享链接。",
    "Update the content and design of my existing Spacefast site.": "更新我现有的 Spacefast 网站内容与设计。",
    "Web search, content extraction, website crawling, URL discovery, and deep research for Antigravity via Tavily's hosted MCP server and skills.": "通过 Tavily 托管的 MCP 服务器和技能，为 Antigravity 提供网络搜索、内容提取、网站抓取、URL 发现与深度调研能力。",
    "Find key decision-makers at [company] and summarize their professional backgrounds.": "查找 [公司] 的核心决策者并总结他们的职业背景。",
    "Research [company], including its products, competitors, and latest news.": "调研 [公司]，包括其产品、竞品及最新动态。",
    "Find the latest documentation and code examples for integrating [API or library] into my project.": "查找将 [API 或库] 集成到我项目中的最新文档与代码示例。",
    "% Left": "% 可用",
    "Unlimited": "无限制",
    "See Activity": "查看活动记录",
    "Get More AI Credits": "获取更多 AI 点数",
    "Toggle Word Wrap": "切换自动换行",
    "Connect to SSH Host…": "连接到 SSH 主机…",
    "Stop SSH Server…": "停止 SSH 服务器…",
    "Switch to This Computer": "切换到本机",
    "Back 5s (←)": "后退 5 秒（←）",
    "Forward 5s (→)": "前进 5 秒（→）",
    "Comment": "评论",
    "Environments": "环境",
    "Custom…": "自定义…",
    "Developer: Reset Onboarding": "开发者：重置新手引导",
    "Developer: Reset NUX": "开发者：重置 NUX",
    "1. Accessibility": "1. 辅助功能",
    "2. Screen Recording": "2. 屏幕录制",
    "Browser downloads": "浏览器下载",
    "No coordinators": "无协调器",
    "SSH Host…": "SSH 主机…",
    "Recent": "最近",
    "Starting the conversation…": "正在开始对话…",
    "Resolving link…": "正在解析链接…",
    "Google One Referral": "Google One 推荐",
    "Project 4K interface without developer tooling.": "不含开发者工具的 Project 4K 界面。",
    "The full developer experience.": "完整的开发者体验。",
    "Controls whether terminal commands require your approval before running.\n\nNote: A change to this setting will only apply to new messages sent to the agent. In-progress responses will use the previous setting value.": "控制终端命令在执行前是否需要你的批准。\n\n注意：该设置的改动仅对之后发送给智能体的新消息生效，正在进行的回复仍沿用原有的设置值。",
    "Show how full the context window is next to the send button. Click it for a breakdown and to see your model quota.": "在发送按钮旁显示上下文窗口的占用情况。点击可查看明细与模型配额。",
    "Permanently delete your remote conversations, projects, scheduled tasks, connected plugins and settings. Data in the desktop app and your Google account are not affected.": "永久删除你的云端对话、项目、定时任务、已连接的插件与设置。桌面应用内的数据与你的 Google 账户不受影响。",
    "Share your referral link with friends": "与好友分享你的推荐链接",
    "Allow/deny agent browser file downloads from specific sites.": "允许或拒绝智能体浏览器从指定网站下载文件。",
    "Logs each telemetry event to the browser's DevTools console as it fires, with the click or key that caused it. Stays on across reloads until you turn it off.": "每当遥测事件触发时，将其连同触发它的点击或按键一并输出到浏览器 DevTools 控制台。开关会保持开启，直到你手动关闭。",
    "Uploaded project files and in-chat attachments are stored on Google servers and mounted into your cloud sandbox so your agent can read and work with them.": "上传的项目文件与对话内附件会存储在 Google 服务器上，并挂载到你的云端沙盒，供智能体读取和处理。",
    "Remove individual uploaded files or connected resources in Project Settings, or delete a project or conversation to remove its stored files.": "可在「项目设置」中移除单个已上传文件或已连接资源，也可删除项目或对话以清除其存储的文件。",
    "No plugin loads from this folder.": "此文件夹中的插件不会被加载。",
    "Open Blame in Code Search": "在代码搜索中查看 Blame",
    "Open in full conversation": "在完整对话中打开",
    "Send reply": "发送回复",
    "Playback speed (< / >)": "播放速度（< / >）",
    "Cookies and site data": "Cookie 与网站数据",
    "Resume comment draft": "继续编辑评论草稿",
    "Discard comment draft": "丢弃评论草稿",
    "Try out early-stage features before they ship. These may be changed or removed at any time. These features are experimental, and we make no guarantees about performance or functionality.": "抢先体验尚未正式发布的功能。这些功能可能随时变更或移除，属于实验性功能，我们不保证其性能或可用性。",
    "Optimized for you": "为你优化",
    "Failed to export artifact": "导出产物失败",
    "Uploading to Google Drive…": "正在上传到 Google 云端硬盘…",
    "Added": "已添加",
    "Untracked": "未跟踪",
    "Coordinators": "协调器",
    "Built to help, not hurt": "旨在帮助，而非伤害",
    "You are in control": "掌控权在你",
    "Stay up to date.": "保持最新状态。",
    "Help us improve Antigravity.": "帮助我们改进 Antigravity。",
    "Allow Google to collect and use your Interactions data, subject to the": "允许 Google 收集并使用你的互动数据，但须遵守",
    ". You can control this from your settings at any point.": "。你随时可以在设置中更改此选项。",
    "Customize your experience across the agent, plugins, and product from the settings and marketplace. We won’t show you ads or let advertisers influence what Antigravity says.": "在设置与市场中按你的偏好定制智能体、插件与产品的体验。我们不会向你展示广告，也不会让广告主影响 Antigravity 的表述。",
    "Customize your experience across the agent, plugins, and product from the settings and marketplace. We won't show you ads or let advertisers influence what Antigravity says.": "在设置与市场中按你的偏好定制智能体、插件与产品的体验。我们不会向你展示广告，也不会让广告主影响 Antigravity 的表述。",
    "Antigravity’s agents are powerful and will help you get a lot done better and faster than before, but still make sure to verify the actions taken by the agent.": "Antigravity 的智能体能力强大，能帮你比以往更快更好地完成大量工作，但仍请务必核实智能体执行的操作。",
    "Antigravity's agents are powerful and will help you get a lot done better and faster than before, but still make sure to verify the actions taken by the agent.": "Antigravity 的智能体能力强大，能帮你比以往更快更好地完成大量工作，但仍请务必核实智能体执行的操作。",
    "Sign up for newsletters, tips and tricks, and other notifications about Antigravity.": "订阅新闻通讯、使用技巧以及其他关于 Antigravity 的通知。",
    "This service has been disabled in this account for violation of Terms of Service. Please submit an appeal to continue using this product.": "此账户因违反服务条款已被停用该服务。请提交申诉以继续使用本产品。",
    "Interrupt the agent and send immediately.": "中断智能体并立即发送。",
    "Queue until after the current turn.": "在当前轮次结束后排队。",
    "The agent never asks for confirmation before executing terminal commands (except those in the Deny list). This provides the agent with the maximum ability to operate over long periods without intervention, but also has the highest risk of the agent executing an unsafe terminal command.": "智能体在执行终端命令前不会请求确认（拒绝列表中的命令除外）。这让智能体能在长时间内以最大自主能力运行，但同时也是最高风险：智能体可能执行不安全的终端命令。",
    "Terminal commands automatically proceed inside the sandbox. A command that needs to leave the sandbox proceeds only if an agent judges it reversible, and otherwise requests review.": "终端命令会在沙盒内自动执行。需要离开沙盒的命令，只有智能体判断其可逆时才会继续，否则会请求审核。",
    "The agent always asks for confirmation before executing terminal commands (except those in the Allow list).": "智能体在执行终端命令前始终请求确认（允许列表中的命令除外）。",
    "Terminal command automatically proceeds if the command runs inside the sandbox. Otherwise, it requests review.": "终端命令如果在沙盒内运行，则自动执行；否则会请求审核。",
    "Confident and clear": "自信而清晰",
    "Warm and engaging": "温暖而有感染力",
    "Warm and approachable": "温暖而亲切",
    "Deep and velvety": "低沉而丝滑",
    "Light and precise": "轻快而精准",
    "Antigravity Starter Quota": "Antigravity 入门配额",
    "Google AI Plus users receive the minimum base limits on Antigravity. You can upgrade to Google AI Pro or above to receive higher rate limits.": "Google AI Plus 用户享有 Antigravity 的最低基础额度。升级到 Google AI Pro 或更高方案可获得更高的速率上限。",
    "Verbose": "详细",
    "Code Preview": "代码预览",
    "There are no customizations enabled.": "尚未启用任何自定义项。",
    "Developer-only tools. These settings do not affect other users.": "仅开发者可用的工具，这些设置不会影响其他用户。",
    "Submit Prompt (Alternate to Enter)": "提交提示词（Enter 的备用键）",
    "Enter always submits. This adds a second shortcut.": "Enter 始终用于提交，此项用于添加第二个快捷键。",
    "Jump to Previous Prompt": "跳转到上一条提示词",
    "Jump to Next Prompt": "跳转到下一条提示词",
    "Pin / Unpin Conversation": "置顶 / 取消置顶对话",
    "Introducing Gemini 4 Hydrogen": "全新推出 Gemini 4 Hydrogen",
    "Our daily driver for rapid coding and dependable agentic execution!": "我们的日常主力模型，兼顾快速编码与可靠的智能体执行！",
    "Our daily driver for rapid coding and dependable agentic execution": "我们的日常主力模型，兼顾快速编码与可靠的智能体执行",
    "Customize Sections": "自定义分区",
    "Side Questions": "侧边提问",
    "Skills Used": "已使用的技能",
    "Active Goal": "当前目标",
    "Search or enter a URL": "搜索或输入 URL",
    "Search tabs, files and more": "搜索标签页、文件及更多内容",
    "Keep Open": "保持打开",
    "File not found": "文件未找到",
    "Failed to read file content": "读取文件内容失败",
    "Failed to reveal file in native file manager": "无法在系统文件管理器中显示文件",
    "Configure what the agent can do in local and remote conversations.": "配置智能体在本地和远程对话中的操作权限。",
    "Configure allowed and denied URLs for the browser subagent. It runs in the built-in browser, so no separate browser install is needed.": "配置浏览器子智能体允许和拒绝访问的 URL。它在内置浏览器中运行，无需单独安装浏览器。",
    "Clear visited URLs and autocomplete suggestions from side panel preview.": "清除侧边栏预览中的已访问 URL 和自动补全建议。",
    "Modify permissions for file and terminal tools.": "修改文件与终端工具的权限。",
    "Modify permissions for file, terminal, and MCP tools.": "修改文件、终端以及 MCP 工具的权限。",
    "Legacy Light": "经典浅色",
    "Legacy Dark": "经典深色",
    "Solarized Dark": "Solarized Dark（Solarized 深色）",
    "Send a message in the main conversation first to start a side question": "请先在主对话中发送一条消息，然后再发起侧边提问",
    "Failed to delete side question": "删除侧边提问失败",
    "Are you sure you want to delete this side question? This action cannot be undone.": "确定要删除此侧边提问吗？此操作无法撤销。",
    "No background tasks": "暂无后台任务",
    "No subagents": "暂无子智能体",
    "Blocked, needs input": "已受阻，需要输入",
    "Needs attention": "需要关注",
    "Toggle checkerboard background": "切换棋盘格背景",
    "Annotate": "标注",
    "Pan": "平移",
    "Grid": "网格",
    "Invalid notebook JSON.": "无效的 Notebook JSON。",
    "No notebook cells were found.": "未找到 Notebook 单元格。",
    "This notebook has no renderable cells.": "此 Notebook 没有可渲染的单元格。",
    "Notebook cell output": "Notebook 单元格输出",
    "Resume environment": "恢复环境",
    "Cloud Permissions": "云端权限",
    "Blocked by organization policy": "已被组织策略阻止",
    "Terminal sandbox is not supported in this environment": "当前环境不支持终端沙盒",
    "Start without a workspace, for general questions.": "无工作区启动，适用于常规提问。",
    "Create a new workspace from your first message.": "根据你的第一条消息创建新工作区。",
    "Reuse your last workspace.": "复用你上次使用的工作区。",
    "Last Workspace": "上次使用的工作区",
    "Click to enable tool": "点击启用工具",
    "Click to disable tool": "点击禁用工具",
    "Could not determine MCP config file path": "无法确定 MCP 配置文件路径",
    "Failed to open MCP config file": "打开 MCP 配置文件失败",
    "No method available to open MCP config file": "没有可用于打开 MCP 配置文件的方式",
    "Plugin operations are not supported in this environment.": "当前环境不支持插件操作。",
    "No description available.": "暂无描述。",
    "Unknown Server": "未知服务器",
    "Unknown error": "未知错误",
    "Dismiss error": "忽略错误",
    "Side Panel": "侧边栏",
    "Side Panel Preview": "侧边栏预览",
    "Bottom Panel": "底部面板",
    "Middle Click": "鼠标中键点击",
    "Your Plan": "当前方案",
    "Choose a Subscription": "选择订阅方案",
    "Use Antigravity through your Gemini subscription.": "通过你的 Gemini 订阅使用 Antigravity。",
    "Pay only for the tokens you use, billed through Gemini platform.": "仅按实际使用的 Token 付费，通过 Gemini 平台计费。",
    "For Antigravity Business consumption options, see": "有关 Antigravity 商业版消费选项，请参阅",
    "Delete All Data": "删除所有数据",
    "Delete all": "全部删除",
    "Console Telemetry": "控制台遥测",
    "Custom Flags": "自定义标志",
    "Custom flag to turn on": "要开启的自定义标志",
    "No custom flag matches your search.": "没有匹配搜索条件的自定义标志。",
    "This client was started with no custom flags.": "此客户端启动时未带有任何自定义标志。",
    "Reset overrides": "重置覆盖项",
    "Reset all shortcuts to defaults": "将所有快捷键重置为默认值",
    "No keyboard shortcuts found matching your filter.": "未找到匹配筛选条件的键盘快捷键。",
    "Press keys...": "请按下按键...",
    "This shortcut is reserved by browser tabs and may not trigger in Web mode. It works in the Desktop Hub or installed PWA.": "此快捷键已被浏览器标签页保留，在网页模式下可能无法触发。它在桌面客户端或已安装的 PWA 中可正常工作。",
    "Running (Dev only)": "运行中（仅开发者）",
    "Nothing is running right now": "当前没有正在运行的任务",
    "Running processes are killed. This cannot be undone.": "正在运行的进程将被终止。此操作无法撤销。",
    "Still running": "仍在运行",
    "Invite a Friend": "邀请好友",
    "Privacy Settings": "隐私设置",
    "System Settings": "系统设置",
    "Chime volume": "提示音音量",
    "Voice volume": "语音音量",
    "Voice engine address": "语音引擎地址",
    "Allow microphone access to start Voice": "允许麦克风访问权限以启动语音模式",
    "Microphone blocked": "麦克风已被阻止",
    "Microphone blocked in browser site settings.": "麦克风在浏览器站点设置中已被阻止。",
    "Microphone blocked in system settings.": "麦克风在系统设置中已被阻止。",
    "Microphone is in use or unavailable.": "麦克风正在使用中或不可用。",
    "No microphone found. Connect one.": "未检测到麦克风，请连接麦克风。",
    "No recordings": "暂无录音",
    "Your sign-in needs an update. Sign in again to use Voice.": "你的登录状态需要更新。请重新登录以使用语音功能。",
    "Customization token budget exceeded. Large customizations are excluded from context.": "自定义项 Token 额度已超限。大型自定义项已被排除在上下文之外。",
    "Rules token budget exceeded. Large rules are demoted to path pointers.": "规则 Token 额度已超限。大型规则已降级为路径指针。",
    "Rules and customization token budgets exceeded. Large rules are demoted to path pointers and large customizations are excluded from context.": "规则与自定义项 Token 额度均已超限。大型规则已降级为路径指针，大型自定义项已被排除在上下文之外。",
    "No token data available.": "暂无 Token 数据。",
    "No matching project folders. Apply to use the custom URI.": "没有匹配的项目文件夹。点击应用以使用自定义 URI。",
    "These settings can only be changed on the computer running the app, not from a remote session.": "这些设置只能在运行该应用的本机上更改，无法在远程会话中修改。",
    "The app is currently connected to a WSL distro. Reopening locally relaunches it directly on Windows.": "应用当前已连接到 WSL 发行版。在本地重新打开将直接在 Windows 上重启应用。",
    "The browser subagent has been disabled by your administrator. Contact your administrator to enable browser use.": "浏览器子智能体已被管理员禁用。请联系管理员以启用浏览器功能。",
    "Setup script ran successfully.": "初始化脚本运行成功。",
    "Setup script failed.": "初始化脚本运行失败。",
    "Validation timed out.": "验证超时。",
    "Signing Out...": "正在退出登录...",
    "Something went wrong": "出错了",
    "Path copied!": "路径已复制！",
    "Download files": "下载文件",
    "Enter target...": "输入目标...",
    "Enter your feedback here...": "在此输入你的反馈...",
    "Unnamed rule": "未命名规则",
    "Untitled project": "未命名项目",
    "Robotics": "Robotics（机器人开发）",
    "Robotics skills for any robot: 3D perception, collision-free motion planning, visual servoing, robot bring-up, sim2real, agent iteration, MuJoCo simulation, SimReady 3D asset authoring and physics auditing, and a live MuJoCo Studio 3D web sidecar.": "适用于各类机器人的专业技能套件：涵盖 3D 感知、无碰撞运动规划、视觉伺服、机器人底层启动调试、Sim2Real 虚实迁移、智能体迭代、MuJoCo 物理仿真、SimReady 3D 资产构建与物理审计，以及实时 MuJoCo Studio 3D Web 侧边栏。",
    "Localize the target object in 3D from RGB-only cameras": "仅通过 RGB 相机在 3D 空间中定位目标物体",
    "Plan a collision-free joint trajectory in MuJoCo": "在 MuJoCo 中规划无碰撞关节运动轨迹",
    "Run closed-loop eye-in-hand visual servoing": "运行闭环眼在手上（Eye-in-Hand）视觉伺服控制",
    "Run the Sim-to-Real Gauntlet and compare paired CRN controller candidates": "运行 Sim-to-Real 严苛测试并对比配对的 CRN 控制器候选方案",
    "Use mujoco-playground with motion-planning, rgb-object-localization, and visual-servoing to pick a block on YAM or SO-101 in sim and zero-shot to real": "结合 mujoco-playground 与运动规划、RGB 物体定位及视觉伺服，在仿真环境中控制 YAM 或 SO-101 抓取物块并零样本迁移至真机",
    "Use mujoco-playground-rl to create and train a quadruped joystick locomotion RL task on a new MuJoCo Menagerie robot": "使用 mujoco-playground-rl 在新的 MuJoCo Menagerie 机器人上创建并训练四足摇杆运动强化学习任务",
    "Launch a live MuJoCo Studio simulation in this workspace": "在当前工作区中启动实时 MuJoCo Studio 物理仿真",
    "Create a SimReady MuJoCo asset in Blender from a product URL or reference photo": "根据产品链接或参考照片在 Blender 中创建 SimReady MuJoCo 3D 资产",
    "Audit an existing MuJoCo model.xml with the 10-scenario physics suite and fix any defects": "使用 10 场景物理测试套件审计现有的 MuJoCo model.xml 并修复所有物理缺陷",
    "Organizations": "组织",
    "+ Add Organization policy": "+ 添加组织策略",
    "A comma-separated list like org-a, org-b, or * for all.": "以逗号分隔的列表（如 org-a, org-b），或输入 * 代表全部。",
    "e.g. google or *": "例如：google 或 *",
    "Repositories": "代码仓库",
    "+ Add Repository policy": "+ 添加仓库策略",
    "A comma-separated list like repo-a, repo-b, or * for all.": "以逗号分隔的列表（如 repo-a, repo-b），或输入 * 代表全部。",
    "e.g. jetski or *": "例如：jetski 或 *",
    "Contents": "仓库内容",
    "Read access to code, refs, commits, and other repository contents.": "读取代码、引用 (refs)、提交记录及其他仓库内容的权限。",
    "Issues": "议题 (Issues)",
    "Grant the selected actions on the listed issue numbers — a comma-separated list like 1, 2, 3, or * for all.": "对列出的议题编号授予所选操作权限——输入以逗号分隔的列表（如 1, 2, 3），或输入 * 代表全部。",
    "Issue numbers": "议题编号",
    "Issue actions": "议题操作",
    "+ Add issue policy": "+ 添加议题策略",
    "Grant the selected actions on the listed pull request numbers — a comma-separated list like 1, 2, 3, or * for all.": "对列出的拉取请求编号授予所选操作权限——输入以逗号分隔的列表（如 1, 2, 3），或输入 * 代表全部。",
    "Pull request numbers": "拉取请求编号",
    "Pull request actions": "拉取请求操作",
    "+ Add pull request policy": "+ 添加拉取请求策略",
    "Remote branches": "远程分支",
    "Grant create, update, or delete access to specific branches.": "授予对特定分支的创建、更新或删除权限。",
    "Grant the selected actions on the listed branch names — a comma-separated list like main, dev, prod (glob patterns like fix-* allowed), or * for all.": "对列出的分支名称授予所选操作权限——输入以逗号分隔的列表（如 main, dev, prod，支持 fix-* 等通配模式），或输入 * 代表全部。",
    "Branch names": "分支名称",
    "Branch actions": "分支操作",
    "+ Add branch policy": "+ 添加分支策略",
    "Workflow runs": "工作流运行",
    "Grant read access to workflow runs and allow dispatching workflows on specific files and refs.": "授予工作流运行记录的读取权限，并允许在特定工作流文件和分支引用上触发工作流。",
    "Each rule lets the agent run the listed workflow files on the listed refs — each a comma-separated list like ci.yml, deploy.yml and main, dev (glob patterns like fix-* allowed), or * for all. Both fields must be set for a rule to grant anything.": "每条规则允许智能体在指定的分支引用上运行列出的工作流文件——两者均支持以逗号分隔的列表（如 ci.yml, deploy.yml 与 main, dev，支持 fix-* 等通配符）或用 * 代表全部。两个字段必须同时填写才会生效。",
    "+ Add workflow run policy": "+ 添加工作流运行策略",
    "Agent can": "允许智能体",
    "Agent can run": "允许智能体运行",
    "Workflow files": "工作流文件",
    "e.g. ci.yml,deploy.yml or *": "例如：ci.yml,deploy.yml 或 *",
    "at ref": "目标分支/引用",
    "Workflow refs": "工作流引用",
    "e.g. main,dev or *": "例如：main,dev 或 *",
    "GitHub: not signed in": "GitHub：未登录",
    "Account connection was not completed.": "账户连接未完成。",
    "New Coordinator": "新建协调器",
    "Create Coordinator": "创建协调器",
    "Coordinator settings": "协调器设置",
    "Coordinator name": "协调器名称",
    "Coordinator goal": "协调器目标",
    "What should this coordinator accomplish?": "此协调器需要完成什么目标？",
    "e.g. Release helper": "例如：发版助手",
    "Couldn't create the coordinator. Try again.": "无法创建协调器，请重试。",
    "Choose icon and color": "选择图标与颜色",
    "Resources": "资源",
    "Open on phone": "在手机上打开",
    "Open on another device": "在其他设备上打开",
    "Pick up this remote conversation on your phone or in any browser. Scan the QR code or open the link below.": "在手机或任意浏览器中继续此远程对话。请扫描二维码或打开下方链接。",
    "Conversation link": "对话链接",
    "Remote Control link": "远程控制链接",
    "Remote Control isn't active on this instance. Enable it in": "当前实例未启用远程控制。请前往",
    ", then reopen this dialog.": "启用后再重新打开此对话框。",
    "New Side Question": "新建侧边提问",
    "Side Question:": "侧边提问：",
    "Paste authorization code": "粘贴授权码",
    "Pinned Actions": "置顶项操作",
    "Custom View": "自定义视图",
    "Where it runs": "运行位置",
    "Where should it run?": "它应该在哪里运行？",
    "When should it run?": "它应该在何时运行？",
    "What should the agent do on each run? For example: summarize new bugs assigned to me and anything that changed overnight.": "智能体在每次运行时需要做什么？例如：总结分配给我的新 Bug 以及夜间发生的所有变更。",
    "Uses your local files and tools. Schedules only.": "使用您的本地文件与工具。仅支持定时计划。",
    "Runs even when your computer is off. Schedules and events.": "即使您的电脑关机也能自动运行。支持定时计划与事件触发。",
    "Runs even when your computer is off. Schedules only.": "即使您的电脑关机也能自动运行。仅支持定时计划。",
    "Create a project first.": "请先创建一个项目。",
    "Trigger": "触发器",
    "Remove trigger": "移除触发器",
    "Add schedule": "添加定时计划",
    "Add trigger": "添加触发器",
    "Search triggers…": "搜索触发器…",
    "Machine": "机器实例",
    "Runs as": "运行身份",
    "Steps": "步骤",
    "Creating…": "正在创建…",
    "No instructions.": "暂无指令。",
    "All runs": "全部运行记录",
    "No runs yet": "暂无运行记录",
    "Loading runs…": "正在加载运行记录…",
    "No upcoming run.": "暂无后续运行计划。",
    "Paused. Resume it to schedule the next run.": "已暂停。恢复后将安排下一次运行。",
    "Pick a model to change it.": "请选择一个模型进行更换。",
    "on this computer.": "（在此电脑上运行）。",
    "How often": "执行频率",
    "Day of the week": "星期几",
    "Number of hours": "间隔小时数",
    "Repeat unit": "重复周期单位",
    "Day of the month": "每月几号",
    "Repeat every": "重复间隔：每",
    "Custom schedule": "自定义计划",
    "Automation saved": "自动化已保存",
    "Failed to save changes.": "保存更改失败。",
    "Match when the principal belongs to the specified MDB group.": "当主体属于指定的 MDB 组时匹配。",
    "Match when the principal equals any listed username or belongs to any listed mdb/ group.": "当主体等于列出的任意用户名或属于列出的任意 mdb/ 组时匹配。",
    "Ignore events triggered by the automation owner to avoid self-trigger loops.": "忽略由自动化所有者触发的事件，以避免自触发死循环。",
    "Match when any modified file path starts with the given depot prefix.": "当任意修改的文件路径以给定的仓库路径前缀开头时匹配。",
    "Match when the issue component equals or is under the given Buganizer component ID.": "当问题组件等于或隶属于给定的 Buganizer 组件 ID 时匹配。",
    "Configure the agent's visual theme and display preferences": "配置智能体的视觉主题与显示偏好设置",
    "Plan upgrade required": "需要升级订阅方案",
    "Failed to unarchive local project": "取消归档本地项目失败",
    "Failed to clone project locally": "在本地克隆项目失败",
    "Resume this agent where it paused": "从暂停处恢复此智能体",
    "Stop this agent": "停止此智能体",
    "You should not enter any sensitive information on this site (for example, passwords or credit cards), because it could be stolen by attackers.": "请勿在此网站上输入任何敏感信息（例如密码或信用卡信息），因为这些信息可能会被攻击者窃取。",
    "Enter a URL (e.g. http://localhost:8080)": "输入 URL（例如 http://localhost:8080）",
    "Filter rows...": "筛选行...",
    "Filter files...": "筛选文件...",
    "Find References": "查找引用",
    "Invalid Media": "无效的媒体文件",
    "Remove from Recent": "从最近记录中移除",
    "View MCP servers": "查看 MCP 服务器",
    "MCP server error": "MCP 服务器错误",
    "Send all": "全部发送",
    "Sends after agent finishes working": "智能体完成当前工作后发送",
    "Queued message deleted": "已删除排队消息",
    "Empty message": "空消息",
    "Accept all": "全部接受",
    "Reject all": "全部拒绝",
    "Extra": "极高",
    "Max": "最高",
    "Workspaces are not available for this project": "此项目暂不支持工作区",
    "Worktrees are available for Git repositories": "Git 仓库支持工作树",
    "Worktrees are not available for this project": "此项目暂不支持工作树",
    "This conversation grew too large, so the history before this point may be missing or incomplete.": "此对话已过长，因此该节点之前的历史记录可能已缺失或不完整。",
    "You said": "你说",
    "Agent working": "智能体正在工作",
    "Agent said": "智能体说",
    "Waiting for your answer": "等待您的回答",
    "Waiting for your approval": "等待您的批准",
    "Expand message": "展开消息",
    "Commented on:": "已评论：",
    "Copied to clipboard": "已复制到剪贴板",
    "Auto-proceeded with": "已自动继续",
    "Proceeded with": "已继续处理",
    "Open Diff": "打开差异对比",
    "Cannot revert this message": "无法撤回此消息",
    "Cannot revert to a message that was cleared to save space": "无法撤回到为节省空间而已清理的消息",
    "Cannot revert a message sent while the agent was running": "无法撤回在智能体运行期间发送的消息",
    "Cannot revert messages before or at the point where Best of N mode was triggered": "无法撤回 Best of N 模式触发节点及之前的消息",
    "Cannot revert messages with artifact comments": "无法撤回包含产物评论的消息",
    "Cannot revert messages with file diff comments": "无法撤回包含文件差异评论的消息",
    "Cannot revert messages with file comments": "无法撤回包含文件评论的消息",
    "Only the conversation will be rewound; your files will be left as-is.": "仅会回退对话内容；您的文件将保持原样不变。",
    "Undo restores your entire workspace to its state at this point.": "撤销会将您的整个工作区恢复到此时间点的状态。",
    "The files below were changed by the agent and will be reverted, but other files may also be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.": "下方列出的文件曾被智能体修改，将会一并还原；但如果在此期间您的工作区因其他原因（如同步）发生过变化，其他文件也可能受到影响。",
    "The agent made no code changes, but other files may still be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.": "智能体未进行任何代码更改；但如果在此期间您的工作区因其他原因（如同步）发生过变化，其他文件仍可能受到影响。",
    "Confirming this undo action will make the following changes:": "确认此撤销操作将执行以下更改：",
    "This undo action will not make any code changes.": "此撤销操作不会产生任何代码更改。",
    "Why did you choose this response?": "你为什么选择此回复？",
    "Something else (optional)": "其他原因（可选）",
    "Better instruction following": "更准确地遵循指令",
    "Better solution & code": "更好的解决方案与代码",
    "More thorough research": "更深入全面的调研",
    "The other model hallucinated": "另一个模型出现了幻觉",
    "Clearer writing & artifacts": "更清晰的表达与产物",
    "Faster response": "响应速度更快",
    "Also includes Global Permissions when working in this project.": "在当前项目中工作时，亦继承全局权限配置。",
    "Also includes Global Permissions when working in this project": "在当前项目中工作时，亦继承全局权限配置",
    "Makes \\color behave like LaTeX's 2-argument \\textcolor, instead of LaTeX's one-argument \\color mode change.": "使 \\color 的行为与 LaTeX 的双参数 \\textcolor 一致，而不是 LaTeX 单参数 \\color 的模式切换。",
    "Search customizations…": "搜索自定义项…",
    "Toggle Terminal Panel": "切换终端面板",
    "Insert in Terminal": "插入到终端",
    "Starting terminal…": "正在启动终端…",
    "Starting terminal...": "正在启动终端...",
    "Markdown view mode": "Markdown 视图模式",
    "Stop side question": "停止侧边提问",
    "Filter files": "筛选文件",
    "Clear file filter": "清除文件筛选",
    "No matching files": "无匹配文件",
    "Clear row filter": "清除行筛选",
    "Toggle file diff": "切换文件差异",
    "File path breadcrumbs": "文件路径面包屑",
    "Close references": "关闭引用面板",
    "Close downloads": "关闭下载列表",
    "Remove from history": "从历史记录中移除",
    "View Branches": "查看分支",
    "Switch branch": "切换分支",
    "Working copy": "工作副本",
    "Open SSH Host": "打开 SSH 主机",
    "Project location": "项目位置",
    "Use Existing": "使用现有项",
    "Use Default": "使用默认设置",
    "Use Global Settings": "使用全局设置",
    "Remote Control Instances": "远程控制实例",
    "Filter agents": "筛选智能体",
    "All agents": "全部智能体",
    "Stop all agents": "停止全部智能体",
    "Always on": "常驻运行",
    "Next run": "下次运行",
    "Last run": "上次运行",
    "Runs a command": "运行命令",
    "Schedule type": "调度类型",
    "Execution Identity": "执行身份",
    "Add filter": "添加筛选条件",
    "Search filters…": "搜索筛选条件…",
    "Search filters...": "搜索筛选条件...",
    "Automation credentials expired": "自动化凭据已过期",
    "Automation credentials expiring soon": "自动化凭据即将过期",
    "Remote only": "仅限远程",
    "Local only": "仅限本地",
    "Fix with Agent": "交给智能体修复",
    "Open Appearance": "打开外观设置",
    "Command is required": "命令不能为空",
    "Expand Questionnaire": "展开问卷",
    "Collapse Questionnaire": "折叠问卷",
    "Files to edit:": "待编辑文件：",
    "Files to edit": "待编辑文件",
    "Working directory:": "工作目录：",
    "Working directory": "工作目录",
    "Failed to execute": "执行失败",
    "Failed to edit": "编辑失败",
    "Failed to read": "读取失败",
    "Hide earlier steps": "隐藏早期步骤",
    "Show full command": "显示完整命令",
    "Password Prompt Blocked": "密码输入提示已拦截",
    "Parent Conversation": "父对话",
    "Other Projects": "其他项目",
    "Unknown Project": "未知项目",
    "Copy version details": "复制版本详情",
    "Create a token": "创建令牌",
    "Full View": "完整视图",
    "New Preview": "新建预览",
    "Quick Start": "快速开始",
    "View All": "查看全部",
    "Close All": "全部关闭",
    "UI view does not exist.": "UI 视图不存在。",
    "UI view does not exist": "UI 视图不存在",
    "View could not be opened": "无法打开视图",
    "View could not be opened.": "无法打开视图。",
    "See all (": "查看全部 (",
    "Generation Steps (": "生成步骤 (",
    "Show submitted (": "显示已提交 (",
    "Show more (": "显示更多 (",
    "Send all (": "全部发送 (",
    "Show all (": "显示全部 (",
    "Queue Message": "排队发送消息",
    "Drop to attach": "拖放以添加附件",
    "Message this chat": "向此对话发送消息",
    "Write a message": "输入消息",
    "Ask a side question without interrupting the main conversation": "在不打断主对话的情况下提出侧边问题",
    "Ask a side question without interrupting the main conversation.": "在不打断主对话的情况下提出侧边问题。",
    "Promote to conversation": "升级为主对话",
    "Waiting for response... (Esc to minimize)": "正在等待回复...（按 Esc 最小化）",
    "Waiting for response… (Esc to minimize)": "正在等待回复…（按 Esc 最小化）",
    "Thought Process": "思考过程",
    "Confirmation required to execute this step": "执行此步骤需要确认",
    "Confirmation required to execute this step.": "执行此步骤需要确认。",
    "Added to allowlist": "已添加到允许列表",
    "Decline": "拒绝",
    "Proceed Anyway": "仍然继续",
    "Enable Best-of-2": "启用 Best-of-2",
    "Tip: Complex tasks get better results with multiple responses.": "提示：复杂任务在生成多个候选回复时效果更佳。",
    "Best of N mode is not available": "Best of N 模式不可用",
    "Best of N mode is not available.": "Best of N 模式不可用。",
    "Record Audio": "录制音频",
    "Voice speed": "语速",
    "Voice transcript": "语音转写记录",
    "Live transcript": "实时转写记录",
    "Live chat": "实时对话",
    "End Live chat": "结束实时对话",
    "End Voice mode": "结束语音模式",
    "Nothing said yet": "尚未检测到语音",
    "Finalizing transcription...": "正在完成转写...",
    "Finalizing transcription…": "正在完成转写…",
    "Sending transcribed message...": "正在发送转写消息...",
    "Sending transcribed message…": "正在发送转写消息…",
    "Switch mic": "切换麦克风",
    "Using browser": "正在使用浏览器",
    "Opening URL in Browser": "正在浏览器中打开 URL",
    "Opened URL in Browser": "已在浏览器中打开 URL",
    "Reading page": "正在读取页面",
    "Created outline": "已生成大纲",
    "Extracting DOM elements": "正在提取 DOM 元素",
    "Extracted DOM elements": "已提取 DOM 元素",
    "Fetching network requests": "正在获取网络请求",
    "Fetched network requests": "已获取网络请求",
    "Retrieving Browser Pages": "正在获取浏览器页面",
    "Retrieved Browser Pages": "已获取浏览器页面",
    "Retrieving Console Logs from Browser": "正在获取浏览器控制台日志",
    "Retrieved Console Logs from Browser": "已获取浏览器控制台日志",
    "Refreshing Browser page": "正在刷新浏览器页面",
    "Refreshed Browser page": "已刷新浏览器页面",
    "No browser pages open": "暂无打开的浏览器页面",
    "Inspected commit": "已检查提交",
    "Found references to": "已找到引用：",
    "Cumulative Total": "累计总计",
    "Grand Total": "总计",
    "Click to view more": "点击查看更多",
    "Pricing is based on public API pricing": "价格基于公开 API 定价估算",
    "Pricing is based on public API pricing.": "价格基于公开 API 定价估算。",
    "Untitled Conversation": "未命名对话",
    "Only Unread": "仅看未读",
    "Only Archived": "仅看已归档",
    "Only Scheduled": "仅看定时任务",
    "Drop to add to group": "拖放到此处以加入分组",
    "Marked 1 conversation as read": "已将 1 个对话标为已读",
    "Couldn't start the coordinator:": "无法启动协调器：",
    "Couldn't start the coordinator": "无法启动协调器",
    "No agent is working right now.": "当前没有正在工作的智能体。",
    "No agent is working right now": "当前没有正在工作的智能体",
    "Layout": "布局",
    "Worktree Branches": "工作树分支",
    "Work in a New Worktree": "在新建工作树中工作",
    "Keeps your checkout untouched": "保持当前检出分支不受影响",
    "Couldn't load your SSH hosts": "无法加载您的 SSH 主机列表",
    "Couldn't load your SSH hosts. You can still type one.": "无法加载您的 SSH 主机列表，您仍可手动输入主机地址。",
    "Enter [user@]host[:port], or pick a host from your SSH config.": "输入 [user@]host[:port]，或从 SSH 配置中选择主机。",
    "Hide from this list": "从此列表中隐藏",
    "Show in the list again": "重新在列表中显示",
    "Hidden hosts": "已隐藏的主机",
    "Waiting for the SSH connection to finish": "正在等待 SSH 连接完成",
    "Waiting for the SSH connection to finish…": "正在等待 SSH 连接完成…",
    "Relaunches the app": "将重启应用",
    "Switch To": "切换到",
    "Show or Hide Extensions": "显示或隐藏扩展",
    "Sign in needed": "需要登录",
    "Needs reconnect": "需要重新连接",
    "Needs re-auth": "需要重新授权",
    "Accounts tab": "账户标签页",
    "Paste a code instead": "改为粘贴授权码",
    "Restart sign-in": "重新开始登录",
    "Make default": "设为默认",
    "Get API key": "获取 API 密钥",
    "Apps": "应用",
    "Apps connected to your account": "已连接到您账户的应用",
    "Connections": "连接",
    "What's in this bundle": "此套件包含的内容",
    "Each plugin can be managed on its own.": "每个插件均可独立管理。",
    "This bundle has no plugins yet.": "此套件暂无插件。",
    "Replacing removes the currently installed plugin and installs the new one in its place.": "替换操作将移除当前已安装的插件，并在原位置安装新插件。",
    "Side Pane UI Available": "提供侧边栏面板界面",
    "Managed by plugin": "由插件托管",
    "Configured servers": "已配置的服务器",
    "Encountered an error while running the plugin.": "运行插件时遇到错误。",
    "Pre Invocation": "调用前 (Pre Invocation)",
    "Post Invocation": "调用后 (Post Invocation)",
    "Must be positive": "必须为正数",
    "No handlers configured for": "尚未配置处理程序：",
    "Add New Handler to": "添加新处理程序至",
    "Creates a local automation that runs on this computer": "创建在此计算机上运行的本地自动化任务",
    "Creates a local automation that runs on this computer.": "创建在此计算机上运行的本地自动化任务。",
    "Refreshing credentials...": "正在刷新凭据...",
    "Refreshing credentials…": "正在刷新凭据…",
    "Set at least one scope filter": "请至少设置一个范围筛选条件",
    "Optional boolean filter": "可选布尔筛选表达式",
    "Valid CEL": "有效的 CEL 表达式",
    "CEL Reference": "CEL 参考文档",
    "CEL Expression Reference": "CEL 表达式参考",
    "One or more, comma-separated": "可填一项或多项，用逗号分隔",
    "Scope": "范围",
    "Target": "目标",
    "Fields": "字段",
    "Helpers": "辅助函数",
    "Conditions": "条件",
    "Events": "事件",
    "Recent Events": "最近事件",
    "No events recorded": "暂无事件记录",
    "Web Preview": "网页预览",
    "Embedding Limitations": "内嵌限制说明",
    "Taking longer than usual to load": "加载耗时比平时更长",
    "This site can’t be reached": "无法访问此网站",
    "This site can't be reached": "无法访问此网站",
    "This site cannot provide a secure connection.": "此网站无法提供安全连接。",
    "This page isn’t working": "此页面无法正常运作",
    "This page isn't working": "此页面无法正常运作",
    "Your connection is not private": "您的连接不是私密连接",
    "Back to safety": "返回安全页面",
    "Certificate details": "证书详情",
    "Certificate is valid": "证书有效",
    "Certificate is not valid": "证书无效",
    "Issued to": "颁发给",
    "Issued by": "颁发者",
    "Valid until": "有效期至",
    "Valid from": "生效日期",
    "Clear cookies and site data": "清除 Cookie 和网站数据",
    "No recent downloads": "暂无最近下载记录",
    "Inspect element to comment": "审查元素以添加批注",
    "Exit inspect element mode (Esc)": "退出元素审查模式 (Esc)",
    "Browser is currently being operated by this conversation in another Hub window": "当前对话正在另一个主窗口中操作内置浏览器",
    "Browser is currently being operated by this conversation in another Hub window.": "当前对话正在另一个主窗口中操作内置浏览器。",
    "Match Case (Aa)": "区分大小写 (Aa)",
    "Match Whole Word (ab)": "全字匹配 (ab)",
    "Use Regular Expression (.*)": "使用正则表达式 (.*)",
    "Previous Match (Shift+Enter)": "上一个匹配项 (Shift+Enter)",
    "Next Match (Enter)": "下一个匹配项 (Enter)",
    "Viewing Diff": "正在查看差异",
    "Failed to load some diffs": "部分差异加载失败",
    "Failed to fetch diffs": "获取差异失败",
    "Type to search file contents": "输入内容以搜索文件全文",
    "Preview unavailable": "预览不可用",
    "Directory not found": "目录未找到",
    "Fit to Page": "适应页面",
    "Enter Fullscreen": "进入全屏",
    "Exit Fullscreen": "退出全屏",
    "Light Mode": "浅色模式",
    "Dark Mode": "深色模式",
    "More toolbar actions": "更多工具栏操作",
    "Environment Setup Script": "环境初始化脚本",
    "Validate": "验证",
    "Validating setup script…": "正在验证初始化脚本…",
    "Validating setup script...": "正在验证初始化脚本...",
    "Saving…": "正在保存…",
    "Saving...": "正在保存...",
    "Saved": "已保存",
    "Couldn't delete your data. Try again.": "无法删除您的数据，请重试。",
    "Validated with GitHub and stored in": "已通过 GitHub 验证并存储于",
    "Authenticated as": "已认证身份：",
    "Stage": "台前",
    "Desktop": "桌面",
    "Waiting for the agents’ windows…": "正在等待智能体窗口…",
    "Pause": "暂停",
    "Paused": "已暂停",
    "Resume": "恢复",
    "Pause this agent; it keeps its place and streams. Resume to continue.": "暂停此智能体；其当前位置与画面流将保持不变。点击“恢复”即可继续。",
    "Focus this tile": "聚焦此视图",
    "Back to all agents": "返回全部智能体",
    "typing…": "正在输入…",
    "Agent: unnamed": "智能体：未命名",
    "Minimized": "已最小化",
    "Hidden by policy": "已按策略隐藏",
    "Starting preview…": "正在启动预览…",
    "Loading preview…": "正在加载预览…",
    "Stream ended": "画面流已结束",
    "Waiting for video…": "正在等待视频流…",
    "A password or secure field is on screen.": "屏幕上包含密码或安全输入字段。",
    "This app is not allowed in previews.": "此应用不允许在预览中显示。",
    "This page is not allowed in previews.": "此页面不允许在预览中显示。",
    "The window title matches a privacy rule.": "窗口标题命中了隐私保护规则。",
    "Hidden by the preview policy.": "已根据预览策略隐藏。",
    "Granted ✓": "已授权 ✓",
    "Needs relaunch": "需重启应用",
    "Open ↗": "打开 ↗",
    "Settings ↗": "设置 ↗",
    "Open Screen Recording settings": "打开屏幕录制设置",
    "Screen Recording settings": "屏幕录制设置",
    "Relaunch the app once to activate Screen Recording.": "请重启一次应用以激活屏幕录制权限。",
    "✓ macOS permissions granted": "✓ 已授予 macOS 权限",
    "Click": "点击",
    "to open macOS Privacy & Security.": "以打开 macOS“隐私与安全性”。",
    "Click Open ↗ to open macOS Privacy & Security.": "点击打开 ↗ 以打开 macOS“隐私与安全性”。",
    "Relaunch ↻": "重启应用 ↻",
    "Toggle Virtual Machine": "切换虚拟机面板",
    "Browser: you took over": "浏览器：你已接管控制",
    "Voices": "音色列表",
    "Powered by Gemini Live ·": "由 Gemini Live 提供支持 ·",
    "You can change this in": "你稍后可在",
    "You can change this in Settings later.": "你稍后可在设置中更改。",
    "Powered by Gemini Live · You can change this in Settings later.": "由 Gemini Live 提供支持 · 你稍后可在设置中更改。",
    "Voice dictation unavailable": "语音听写不可用",
    "Transcribing audio…": "正在转写音频…",
    "Stop transcription": "停止转写",
    "Microphone silent": "麦克风无声音",
    "Microphone problem": "麦克风异常",
    "Check that the microphone is unmuted and the right input device is selected.": "请检查麦克风是否已取消静音，并确认已选择正确的输入设备。",
    "Microphone access is blocked by your operating system. Grant microphone permission in System Settings and try again.": "麦克风访问已被操作系统拦截。请在系统设置中授予麦克风权限后重试。",
    "No microphone was found on this machine. Connect or enable an input device and try again.": "未在此设备上检测到麦克风。请连接或启用音频输入设备后重试。",
    "Microphone is already in use by another recording session.": "麦克风正被另一个录音会话占用。",
    "Microphone capture is not supported in this environment.": "当前环境不支持麦克风音频采集。",
    "Microphone capture failed.": "麦克风音频采集失败。",
    "Microphone capture ended unexpectedly.": "麦克风音频采集意外中断。",
    "Speech recognition service is failing, and the current model doesn't support direct audio file input.": "语音识别服务当前异常，且所选模型不支持直接输入音频文件。",
    "Audio transcription session timed out waiting for ready": "音频转写会话等待就绪超时",
    "Host microphone server is unavailable": "宿主机麦克风服务不可用",
    "Failed to connect to host microphone server": "无法连接到宿主机麦克风服务",
    "Timed out waiting for host microphone server ready": "等待宿主机麦克风服务就绪超时",
    "Let the agent open URLs, read web pages, and interact with browser content. This gives the agent access to important (and often critical) knowledge and methods of validation, but any browser integration does increase exposure to external malicious parties for security exploits.": "允许智能体打开 URL、读取网页并与浏览器内容交互。这能让智能体获取重要的知识与验证手段，但任何浏览器集成都会增加遭受外部恶意安全攻击的风险暴露面。",
    "Browsing Data": "浏览数据",
    "Clear history, cookies and site data from the built-in browser, or manage cookies for each site.": "清除内置浏览器的历史记录、Cookie 与站点数据，或按站点管理 Cookie。",
    "Cookies by Site": "按站点管理 Cookie",
    "Clear Browsing Data?": "清除浏览数据？",
    "Choose what to clear from the built-in browser. It can't be undone.": "选择要从内置浏览器中清除的数据。此操作无法撤销。",
    "Visited URLs and autocomplete suggestions.": "已访问的 URL 与自动补全建议。",
    "Cookies and other site data": "Cookie 及其他站点数据",
    "Cookies, site storage and cache. Signs you out of all sites in the built-in browser and reloads its open tabs.": "包括 Cookie、站点存储与缓存。这会使你退出内置浏览器中的所有站点，并重新加载已打开的标签页。",
    "An agent is using the built-in browser. Clearing its data signs the agent out of sites and may interrupt its task.": "当前有智能体正在使用内置浏览器。清除数据会使智能体退出站点登录状态，并可能中断其任务。",
    "Couldn't clear browsing data. Try again.": "无法清除浏览数据，请重试。",
    "Cleared built-in browser data": "已清除内置浏览器数据",
    "Cleared built-in browser history": "已清除内置浏览器历史记录",
    "Loading cookies…": "正在加载 Cookie…",
    "Couldn't load cookies.": "无法加载 Cookie。",
    "No sites have cookies in the built-in browser.": "内置浏览器中暂无保存了 Cookie 的站点。",
    "Couldn't delete cookies for": "无法删除以下站点的 Cookie：",
    ". Try again.": "。请重试。",
    "No sites match “": "没有匹配的站点：“",
    "Sites with cookies": "存有 Cookie 的站点",
    "Cookies the built-in browser stores for each site. Deleting a site's cookies usually signs you out of it. Other site data (local storage, IndexedDB, cache) is cleared only by Browsing Data → Clear.": "内置浏览器为各站点存储的 Cookie。删除某站点的 Cookie 通常会使你退出该站点。其他站点数据（本地存储、IndexedDB、缓存）仅可通过“浏览数据 → 清除”清理。",
    "Search sites...": "搜索站点...",
    "Search sites": "搜索站点",
    "Loading browser steps…": "正在加载浏览器步骤…",
    "Browser task still running…": "浏览器任务仍在运行…",
    "No browser steps recorded": "暂无记录到的浏览器步骤",
    "Open browser screenshot": "打开浏览器截图",
    "Browser screenshot": "浏览器截图",
    "Manage your keybinding scheme and customize shortcuts in VS Code.": "管理你的快捷键方案，并在 VS Code 中自定义快捷键。",
    "Keybinding Scheme": "快捷键方案",
    "Choose between non-colliding VS Code defaults or standalone Antigravity chords.": "在无冲突的 VS Code 默认快捷键与独立版 Antigravity 组合键之间选择。",
    "VS Code Default": "VS Code 默认方案",
    "Antigravity (AGY) Style": "Antigravity (AGY) 风格",
    "Honors standard VS Code shortcuts without collisions (e.g. ⌘L Focus Input, ⌘⇧L New Conversation, ⌘⇧A Picker, ⌘⇧, Settings).": "保留标准 VS Code 快捷键且不产生冲突（例如 ⌘L 聚焦输入框、⌘⇧L 新建对话、⌘⇧A 选择器、⌘⇧, 设置）。",
    "Honors standard VS Code shortcuts without collisions (e.g. Ctrl+L Focus Input, Ctrl+Shift+L New Conversation, Ctrl+Shift+A Picker, Ctrl+Shift+, Settings).": "保留标准 VS Code 快捷键且不产生冲突（例如 Ctrl+L 聚焦输入框、Ctrl+Shift+L 新建对话、Ctrl+Shift+A 选择器、Ctrl+Shift+, 设置）。",
    "Uses standalone Antigravity chords (e.g. ⌘I Focus Input, ⌘⇧O New Conversation, ⌘K Picker in chat, ⌘, Settings, ⌘[/] History). Replaces Go to Symbol (⌘⇧O) and Trigger Suggest (⌘I), and rebinds VS Code Settings to ⌘⌥,.": "使用独立版 Antigravity 快捷键（例如 ⌘I 聚焦输入框、⌘⇧O 新建对话、聊天中 ⌘K 唤起选择器、⌘, 设置、⌘[/] 历史记录）。将替换“转到符号”(⌘⇧O) 与“触发建议”(⌘I)，并将 VS Code 设置重新绑定为 ⌘⌥,。",
    "Uses standalone Antigravity chords (e.g. Ctrl+I Focus Input, Ctrl+Shift+O New Conversation, Ctrl+K Picker in chat, Ctrl+, Settings, Ctrl+[/] History). Replaces Go to Symbol (Ctrl+Shift+O) and Trigger Suggest (Ctrl+I), and rebinds VS Code Settings to Ctrl+Alt+,.": "使用独立版 Antigravity 快捷键（例如 Ctrl+I 聚焦输入框、Ctrl+Shift+O 新建对话、聊天中 Ctrl+K 唤起选择器、Ctrl+, 设置、Ctrl+[/] 历史记录）。将替换“转到符号”(Ctrl+Shift+O) 与“触发建议”(Ctrl+I)，并将 VS Code 设置重新绑定为 Ctrl+Alt+,。",
    "All active Antigravity shortcuts and user keybinding overrides are managed directly by VS Code.": "所有生效中的 Antigravity 快捷键及用户键位覆盖均由 VS Code 直接管理。",
    "VS Code Keyboard Shortcuts": "VS Code 键盘快捷方式",
    "Inspect live bindings or record custom key chords filtered to": "查看实时按键绑定或录制自定义快捷键，筛选范围：",
    "Managed by application menu": "由应用程序菜单管理",
    "Terminal: Select All": "终端：全选",
    "Bundles": "插件组合包",
    "Curated sets of plugins for common workflows and roles.": "面向常见工作流与角色精选的插件集合。",
    "Add bundle": "添加组合包",
    "Remove bundle": "移除组合包",
    "Review bundle before adding": "添加前审查组合包",
    "Review plugin before installing": "安装前审查插件",
    "Review skill before installing": "安装前审查技能",
    "No bundles available.": "暂无可用的插件组合包。",
    "Loading bundles...": "正在加载插件组合包...",
    "Loading bundle...": "正在加载插件组合包...",
    "No bundle found for": "未找到对应的插件组合包：",
    "Installed separately": "已单独安装",
    "Disabling or removing this bundle doesn't affect it.": "禁用或移除此组合包不会影响该插件。",
    "Removed from the marketplace. Stays installed until you uninstall it.": "已从扩展市场下架。在你手动卸载前仍会保持已安装状态。",
    "Failed to load marketplace bundles. Please try again.": "加载扩展市场组合包失败，请重试。",
    "Failed to add bundle.": "添加组合包失败。",
    "Failed to add bundle. Please try again.": "添加组合包失败，请重试。",
    "Failed to update the bundle.": "更新组合包失败。",
    "Failed to update the bundle. Please try again.": "更新组合包失败，请重试。",
    "Prototype": "原型",
    "Experimental": "实验性",
    "Third-party": "第三方",
    "Add anyway": "仍然添加",
    "Then create the project in its window.": "随后在其窗口中创建项目。",
    "A host can't contain spaces.": "主机名不能包含空格。",
    "~/.ssh/config (default)": "~/.ssh/config（默认）",
    "Choose File…": "选择文件…",
    "Couldn't connect to": "无法连接到",
    "1 hidden host": "1 个已隐藏的主机",
    "Loading hosts…": "正在加载主机…",
    "Loading Hosts…": "正在加载主机…",
    "No hosts in": "在",
    "yet. Type one above.": "中暂无主机。请在上方输入主机地址。",
    "The Hub sent an unexpected response.": "Hub 返回了意外响应。",
    "the SSH host": "该 SSH 主机",
    "Browser tools run on the SSH host this window is connected to, and Chrome there isn't accepting remote debugging. Complete these steps on the SSH host, not on this computer:": "浏览器工具运行在当前窗口所连接的 SSH 主机上，而该主机上的 Chrome 尚未开启远程调试。请在该 SSH 主机（而非本机）上完成以下步骤：",
    "Not started": "未开始",
    "Setup Script": "初始化脚本",
    "Saving setup routine": "正在保存配置例程",
    "Saved setup routine": "已保存配置例程",
    "Canceled saving setup routine": "已取消保存配置例程",
    "Deleting setup routine": "正在删除配置例程",
    "Deleted setup routine": "已删除配置例程",
    "Canceled deletion of setup routine": "已取消删除配置例程",
    "Open in settings": "在设置中打开",
    "Waiting for subagent": "正在等待子智能体",
    "Side Question Selection": "针对所选内容发起侧边提问",
    "Insert into main conversation": "插入到主对话",
    "Unarchive the main conversation to insert": "请先取消归档主对话后再插入",
    "The main conversation's input isn't available right now.": "主对话输入框当前不可用。",
    "This side question isn't available in this conversation.": "此侧边提问在当前对话中不可用。",
    "links without asking": "链接且不再询问",
    "Access restricted": "访问受限",
    "Checking access...": "正在检查访问权限...",
    "Response actions": "回复操作",
    "File exceeds the 200MB display limit, so it can't be opened or downloaded here.": "文件超出 200MB 显示上限，无法在此处打开或下载。",
    "Checks": "检查",
    "Commits": "提交",
    "Initialized with": "初始化于",
    "Declared by": "声明于",
    "Command prompt": "命令提示符",
    "Robot": "机器人",
    "Hub": "中枢",
    "Sliders": "滑块",
    "Code": "代码",
    "Sparkles": "星光",
    "Wrench": "扳手",
    "Shield": "盾牌",
    "Speedometer": "速度计",
    "Gauge": "仪表盘",
    "Eye": "眼睛",
    "Flask": "烧瓶",
    "Radar": "雷达",
    "Web (desktop, remote agents)": "Web（桌面端，远程智能体）",
    "Web (desktop, remote agents, PWA)": "Web（桌面端，远程智能体，PWA）",
    "Web (mobile, remote agents)": "Web（移动端，远程智能体）",
    "Web (mobile, remote agents, PWA)": "Web（移动端，远程智能体，PWA）",
    "Waiting for the agents' windows…": "正在等待智能体窗口…",
    "Waiting for the agents' windows...": "正在等待智能体窗口...",
    "Starting preview...": "正在启动预览...",
    "Loading preview...": "正在加载预览...",
    "Waiting for video...": "正在等待视频流...",
    "Transcribing audio...": "正在转写音频...",
    "Loading cookies...": "正在加载 Cookie...",
    "Loading browser steps...": "正在加载浏览器步骤...",
    "Browser task still running...": "浏览器任务仍在运行...",
    "Choose File...": "选择文件...",
    "Loading hosts...": "正在加载主机...",
    "You are subscribed to the best Google AI plan.": "您已订阅最高等级的 Google AI 计划。",
    "You are subscribed to the best Google AI plan": "您已订阅最高等级的 Google AI 计划",
    "You're subscribed to the best Google AI plan.": "您已订阅最高等级的 Google AI 计划。",
    "You're subscribed to the best Google AI plan": "您已订阅最高等级的 Google AI 计划",
    "Your Plan: Google AI Ultra": "您的计划：Google AI Ultra",
    "Your Plan: Google AI Plus": "您的计划：Google AI Plus",
    "Carbon that may offload routine steps to Hydrogen. Same Carbon-level quality, fewer tokens used.": "由 Carbon 主导，可将常规步骤分流至 Hydrogen 执行。保持 Carbon 级输出质量，消耗更少 Token。",
    "Argon that may offload routine steps to Hydrogen. Same Argon-level quality, fewer tokens used.": "由 Argon 主导，可将常规步骤分流至 Hydrogen 执行。保持 Argon 级输出质量，消耗更少 Token。",
    "Not PII/NTK": "勿含敏感数据",
    "Do not use for PII/NTK data.": "请勿用于 PII/NTK 敏感数据。",
    "Start Voice mode": "开启语音模式",
    "Listening. Ask anything.": "正在聆听，随时提问。",
    "Connecting…": "正在连接…",
    "Still connecting…": "仍在连接…",
    "Are you sure you want to delete this conversation? This action cannot be undone.": "确定要删除该对话吗？此操作无法撤销。",
    "? This will remove it from your MCP configuration.": "吗？这将从你的 MCP 配置中移除。",
    "View archived in the sidebar (![filter](icon://filter_list) menu).": "已归档内容可在侧边栏（显示选项菜单）中查看。",
    "View archived in the sidebar (Display options menu).": "已归档内容可在侧边栏（显示选项菜单）中查看。",
    "Your This Computer setting": "沿用你在「本机」的设置",
    "Your Remote setting": "沿用你在「远程」的设置",
    "Compacting": "正在压缩上下文",
    "Compacting...": "正在压缩上下文...",
    "Compacting…": "正在压缩上下文…",
    "Shares this repository, with a working copy of its own. Uncommitted changes stay behind.": "共享此仓库并拥有独立工作副本，未提交的更改将留在原处。",
    "A copy of the workspace snapshot recorded at this step.": "此步骤记录的工作区快照副本。",
    "A full copy of this workspace, uncommitted changes included.": "此工作区的完整副本（包含未提交的更改）。",
    "Rewinds the conversation only. Files in this workspace stay as they are now.": "仅回退对话历史，此工作区中的文件保持当前状态不变。",
    "Keeps working in this workspace. Nothing is copied.": "继续在此工作区中工作，不会复制任何内容。",
    "Creating worktree for the forked conversation...": "正在为派生的对话创建工作树...",
    "Creating workspace for the forked conversation...": "正在为派生的对话创建工作区...",
    "Creating the forked conversation...": "正在创建派生的对话...",
    "For most deep reasoning and complex problems": "适用于大多数深度推理与复杂问题",
    "For most deep reasoning and complex problems.": "适用于大多数深度推理与复杂问题。",
    "For your hardest, long-horizon tasks": "适用于最具挑战性的长周期复杂任务",
    "For your hardest, long-horizon tasks.": "适用于最具挑战性的长周期复杂任务。",
    "The original Gemini 4 model for advanced workflows": "初代 Gemini 4 模型，适用于进阶工作流",
    "The original Gemini 4 model for advanced workflows.": "初代 Gemini 4 模型，适用于进阶工作流。",
    "For speed and efficiency in execution tasks": "适用于追求速度与效率的执行类任务",
    "For speed and efficiency in execution tasks.": "适用于追求速度与效率的执行类任务。",
    "Neon that may offload routine steps to Hydrogen. Same Neon-level quality, fewer tokens used.": "由 Neon 主导，可将常规步骤分流至 Hydrogen 执行。保持 Neon 级输出质量，消耗更少 Token。",
    "Input Box": "输入框",
    "Choose which key sends a message in the chat composer.": "选择在聊天输入框中按哪个键发送消息。",
    "Press Cmd+Enter to send, Enter for a new line.": "按 Cmd+Enter 发送，按 Enter 换行。",
    "Press Ctrl+Enter to send, Enter for a new line.": "按 Ctrl+Enter 发送，按 Enter 换行。",
    "Press Enter to send, Shift+Enter for a new line.": "按 Enter 发送，按 Shift+Enter 换行。",
    "Messages now send immediately. Configure in": "消息现在将立即发送。前往",
    "Instead of queueing, try asking the agent to do something after the current task.": "若想稍后处理，可以告诉智能体等当前任务完成后再做。",
    "Cmd+click to open": "Cmd+单击打开",
    "Ctrl+click to open": "Ctrl+单击打开",
    "Describe your changes": "描述您的更改",
    "Describe your changes, or leave empty to auto-generate": "描述您的更改，或留空以自动生成",
    "Sync JJ worktrees to head": "将 JJ 工作树同步到 Head",
    "Orchestrator Settings": "Orchestrator 设置",
    "Choose the models Orchestrator uses. A larger, smarter orchestrator model with a faster, cheaper executor gives high quality for fewer tokens.": "选择 Orchestrator 使用的模型。以更强、更聪明的 Orchestrator 模型搭配更快、更实惠的执行器模型，可在消耗更少 Token 的同时获得高质量输出。",
    "Orchestrator Model": "编排器模型",
    "Plans the work, makes design decisions, and reviews the result. Pick a top-tier model. You can also pick one per conversation from the Orchestrator row in the model menu.": "负责规划任务、做出设计决策并审查最终结果，建议选择顶尖模型。您也可以在模型菜单的 Orchestrator 行中为单次对话单独指定。",
    "Executor Model": "执行器模型",
    "Carries out the plan: searches, edits, builds, and tests. Pick a faster, cheaper model.": "负责执行计划：检索、编辑、构建与测试，建议选择速度更快、成本更低的模型。",
    "Offloads routine steps to a faster executor. Same quality, fewer tokens used.": "将常规步骤分流至更快的执行器模型，质量不减，Token 消耗更低。",
    "The Orchestrator's own planner": "Orchestrator 自带规划器",
    "Thinking effort": "思考深度",
    "Controls how much time and quota the model spends reasoning before responding. Higher effort improves accuracy on hard problems, at the cost of slower responses and higher quota use.": "控制模型在回复前用于深度推理的时间与配额。提高思考深度有助于攻克难题，但也会相应增加响应耗时与配额消耗。",
    "ELMO Composite": "ELMO 复合语音",
    "Run Jetski Live on the ELMO composite voice actor.": "在 ELMO 复合语音角色上运行 Jetski Live。",
    "Coordinator": "协调器",
    "Skip": "跳过",
    "Skipped": "已跳过",
    "Add note": "添加备注",
    "Add a note or condition...": "添加备注或条件...",
    "In chat": "在对话中查看",
    "Answered": "已回答",
    "Answered:": "已回答：",
    "Resolved in chat": "已在对话中处理",
    "Replaced by newer request": "已被新请求替代",
    "Expired · Action not taken": "已过期 · 未执行操作",
    "Ask to retry": "请求重试",
    "Select one or more options": "选择一个或多个选项",
    "Other answer": "其他回答",
    "Retry requested": "已请求重试",
    "Yes, allow for this conversation": "是，在当前对话中允许",
    "Allow for conversation": "在当前对话中允许",
    "Allow in project": "在当前项目中允许",
    "Allow in workspace": "在当前工作区中允许",
    "Runtime permission": "运行时权限",
    "Permission approval scope": "权限审批作用域",
    "Confirm the command is safe to run outside of the sandbox with full network and disk access.": "请确认该命令在拥有完整网络和磁盘访问权限的沙盒外环境运行是否安全。",
    "Tell the agent what to do instead...": "告诉智能体改为执行什么操作...",
    "Deny with note": "附带备注拒绝",
    "Reply": "回复",
    "Customize Sidebar": "自定义侧边栏",
    "View archived in the sidebar (Customize Sidebar).": "已归档内容可在侧边栏（自定义侧边栏）中查看。",
    "View archived in the sidebar (![tune](icon://tune) Customize Sidebar).": "已归档内容可在侧边栏（自定义侧边栏）中查看。",
    "Idle Conversations": "空闲对话",
    "Only applies when grouped by status": "仅在按状态分组时生效",
    "Decorations": "装饰元素",
    "Filters": "筛选器",
    "Show Automation Conversations": "显示自动化对话",
    "Show Plugin Conversations": "显示插件对话",
    "Filter and Sort": "筛选与排序",
    "Last Activity": "最近活动",
    "Any time": "不限时间",
    "7 days": "7 天",
    "14 days": "14 天",
    "21 days": "21 天",
    "Manual Order": "手动排序",
    "Needs Input": "等待输入",
    "Edits the conversation title": "编辑对话标题",
    "Unsent draft": "未发送的草稿",
    "Category": "分类",
    "Clear category": "清除分类",
    "Most popular matches first": "优先显示最热门匹配",
    "Most popular first": "优先显示最热门",
    "Set up my environment": "配置我的环境",
    "Screen locked: agents can't use this Mac until you unlock it": "屏幕已锁定：在您解锁之前，智能体无法使用此 Mac",
    "Connecting to the live preview…": "正在连接实时预览…",
    "Connecting to the live preview...": "正在连接实时预览...",
    "Live preview unavailable": "实时预览不可用",
    "Open System Settings ↗": "打开系统设置 ↗",
    "Reopen ↗": "重新打开 ↗",
    "Allowed ✓": "已允许 ✓",
    "Waiting…": "等待中…",
    "Granted": "已授予",
    "Continue Task →": "继续任务 →",
    "Continue Task": "继续任务",
    "In System Settings, turn on": "在“系统设置”中开启",
    ". If it isn't in the list, drag it in from the small window next to System Settings.": "。如果列表中没有，请从“系统设置”旁的小窗口将其拖入。",
    "In System Settings, click": "在“系统设置”中点击",
    ", choose": "，选择",
    ", then turn it on.": "，然后开启它。",
    "Already on? Select": "已经开启？请选中",
    ", then": "，然后",
    "drag it back in from the small window.": "从旁边的小窗口重新拖入。",
    "and add it again.": "并重新添加。",
    "not installed": "未安装",
    "Telemetry is turned off for your account.": "您的账户已关闭遥测功能。",
    "This setting is turned off for your account.": "您的账户已关闭此设置。",
    "Searching older messages…": "正在搜索更早的消息…",
    "Searching older messages...": "正在搜索更早的消息...",
    "Loading older messages…": "正在加载更早的消息…",
    "Loading older messages...": "正在加载更早的消息...",
    "Couldn't load older messages — retry": "无法加载更早的消息 — 点击重试",
    "Couldn't load older messages, retry": "无法加载更早的消息，点击重试",
    "Couldn't load older messages · Retry": "无法加载更早的消息 · 重试",
    "Loaded older messages": "已加载更早的消息",
    "Couldn't load older messages. Try again.": "无法加载更早的消息，请重试。",
    "UI Plugin (SidePanel)": "UI 插件（侧边栏面板）",
    "UI Plugins": "UI 插件",
    "UI plugins": "UI 插件",
    "This plugin is currently stopped. Events and stdout streams will appear here once started.": "此插件当前已停止。启动后，事件和标准输出流将在此处显示。",
    "Events and stdout streams will appear here as they occur.": "事件和标准输出流将在发生时实时显示在此处。",
    "Start Plugin": "启动插件",
    "No sign-in required. This app is ready to use.": "无需登录，此应用已就绪可用。",
    "Signing out…": "正在退出登录…",
    "Signing out...": "正在退出登录...",
    "Weekdays": "每个工作日",
    "Weekly": "每周",
    "(opens in external browser)": "（在外部浏览器中打开）",
    "(opens in a new tab)": "（在新标签页中打开）",
    "Failed to create automation.": "创建自动化失败。",
    "Build, package, and debug MCP Apps for Antigravity: MCP server tools whose results render as interactive UI in the conversation, in the side pane, or full-page from the sidebar. Use when adding a UI to an MCP tool, building or theming the app itself, packaging it as a plugin, or debugging an app that doesn't render or behave as expected.": "为 Antigravity 构建、打包并调试 MCP 应用：这类 MCP 服务器工具的返回结果会以交互式 UI 呈现——可显示在对话中、侧边面板内，或从侧边栏打开为整页。适用于为 MCP 工具添加界面、构建或定制应用主题、将其打包为插件，以及调试渲染或行为不符合预期的应用。",
    "Migrates the user's MCP servers, skills, slash commands, subagents, and instruction files from other coding agents (Claude Code, Codex, Cursor, Gemini CLI) into one new Antigravity plugin. Use when the user wants to bring over, import, or migrate their setup or config from another agent or tool. Don't use for installing Marketplace plugins or authoring a new plugin from scratch (use the plugin skill).": "把用户在其他编码智能体（Claude Code、Codex、Cursor、Gemini CLI）中的 MCP 服务器、技能、斜杠命令、子智能体与指令文件迁移到一个新的 Antigravity 插件中。适用于用户希望导入或迁移其他智能体或工具的配置。不适用于安装市场插件或从零编写新插件（请使用 plugin 技能）。",
    "(Preview & Quota Heavy) Run a swarm: several agents working in parallel on one task, each in its own conversation, collaborating through a shared message board. Use when the work splits into pieces that can be done at the same time, or when a second pair of eyes should check the first pair's work.": "（预览版，消耗配额较多）运行一个 Swarm：多个智能体并行处理同一任务，各自在独立对话中工作，并通过共享看板协作。适用于任务可拆分为可同时推进的多块，或需要第二组人复核第一组工作的情况。",
    "How to write and run a dynamic workflow script with the `run_workflow` tool: a Python script that orchestrates many agents with `agent`, `parallel`, `pipeline`, and `phase`. Use when a task splits into many independent or staged pieces of agent work (fan out over files, modules, bugs, or review angles, then aggregate), or when the user asks for a workflow. Don't use for a single delegated task (use a subagent) or for legacy workflow files (see migrate-workflows).": "介绍如何用 `run_workflow` 工具编写并运行动态工作流脚本：这是一段 Python 脚本，通过 `agent`、`parallel`、`pipeline` 与 `phase` 来编排多个智能体。适用于任务可拆成多个独立或分阶段的智能体工作（按文件、模块、缺陷或评审角度分发后再汇总），或用户明确要求工作流时。不适用于单次委派任务（请用子智能体）或旧版工作流文件（见 migrate-workflows）。",
    "ONLY for the native-swarm worker whose brief says it is the monitor. On a timer, it checks whether the whole swarm has stalled and calls on the one member who can unstick it. Coordinators and other workers: do not load this.": "仅用于简介中声明自己是 monitor 的 native-swarm 工作者。它按定时器检查整个 Swarm 是否停滞，并召集唯一能让其恢复推进的成员。协调器与其他工作者请勿加载本技能。",
    "ONLY for the native-swarm worker whose brief says it is the narrator. It watches the board and keeps the facts behind the user's Overview (view.json) current. Coordinators and other workers: do not load this.": "仅用于简介中声明自己是旁白的 native-swarm 工作者。它监视看板，维护用户「概览」（view.json）背后的事实数据。协调器与其他工作者请勿加载本技能。",
    "What the coordinator writes so the Swarm UI's Overview can show the swarm's goal, its groups of work and a screenshot timeline. Load it before you brief and add the first workers to a swarm.": "协调器写入的内容，用于让 Swarm 界面的「概览」展示 Swarm 目标、工作分组与截图时间线。在为 Swarm 撰写简介并加入首批工作者之前加载本技能。",
    "e.g. work": "例如：work",
    "e.g., curl": "例如：curl",
    "Open in Cider": "在 Cider 中打开",
    "e.g., npm test": "例如：npm test",
    "Couldn't connect": "无法连接",
    "Method not found": "方法不存在",
    "e.g., example.com": "例如：example.com",
    "e.g., chromium/src": "例如：chromium/src",
    "e.g., /path/to/file": "例如：/path/to/file",
    "Skipping...": "正在跳过...",
    "e.g., main or refs/heads/main": "例如：main 或 refs/heads/main",
    "script source must not be empty": "脚本源码不能为空",
    "Unlock the power of agent swarms.": "解锁智能体 Swarm 的全部能力。",
    "Extra High": "极高",
    "Extra high": "极高",
    "Allow read access to this path?": "是否允许读取此路径？",
    "Allow write access to this path?": "是否允许写入此路径？",
    "Yes, allow this time": "是，仅本次允许",
    "Yes, allow this download": "是，允许本次下载",
    "Yes, save rule in this conversation": "是，在当前对话中保存规则",
    "Yes, and always allow in this conversation": "是，并在当前对话中始终允许",
    "Yes, save rule globally": "是，全局保存规则",
    "Yes, and always allow": "是，并始终允许",
    "No (tell the agent what to do instead)": "否（告诉智能体改为执行什么操作）",
    "(tell the agent what to do instead)": "（告诉智能体改为执行什么操作）",
    "Allow the browser agent to download a file?": "是否允许浏览器智能体下载文件？",
    "Requires manual confirmation.": "需要人工确认。",
    "No swarm in this conversation": "当前对话中暂无 Swarm",
    "Watching for a swarm": "正在等待 Swarm 启动",
    "Looking for this conversation's swarm…": "正在查找当前对话的 Swarm…",
    "Looking for this conversation's swarm...": "正在查找当前对话的 Swarm...",
    "Swarms started in this conversation appear here automatically, with their board, members and @mention graph. Start one with /swarm.": "当前对话中启动的 Swarm 会自动显示在此处，包含其看板、成员与 @mention 关系图。输入 /swarm 即可启动。",
    "Open this pane from a conversation to see its swarm. Swarms started there appear here automatically; start one with /swarm.": "请从对话中打开此面板以查看其 Swarm。在对话中启动的 Swarm 会自动显示在此处；输入 /swarm 即可启动。",
    "Untitled swarm": "未命名 Swarm",
    "Live": "实时",
    "Reconnecting": "正在重连",
    "Updates automatically": "自动更新",
    "Lost contact with the swarm sidecar; retrying": "与 Swarm 伴生服务断开连接，正在重试",
    "Swarm views": "Swarm 视图",
    "Board": "看板",
    "Graph": "关系图",
    "Raw": "原始数据",
    "Goal": "目标",
    "The team": "团队成员",
    "Coordinator · Working": "协调器 · 工作中",
    "Planned next": "后续计划",
    "Threads": "线程",
    "Now": "现在",
    "Compare with now": "与当前对比",
    "Hide compare": "隐藏对比",
    "Open full timeline": "打开完整时间线",
    "Nothing blocked": "暂无阻塞项",
    "Needs you": "需要你处理",
    "Waiting on @coordinator": "等待 @coordinator",
    "Stuck": "卡住",
    "Nothing waiting": "暂无等待项",
    "Nothing stuck": "暂无卡住项",
    "Nothing needs you": "暂无需要你处理的事项",
    "Nothing running": "暂无运行中任务",
    "Nothing planned": "暂无后续计划",
    "Moving": "推进中",
    "Resting": "休眠中",
    "Retired": "已停用",
    "In review": "审核中",
    "No tasks completed yet.": "暂未完成任何任务。",
    "System alerts": "系统提醒",
    "overview · from the narrator’s notes": "概览 · 来自旁白笔记",
    "overview · from the narrator's notes": "概览 · 来自旁白笔记",
    "narrator's page · AI-generated": "旁白视图 · AI 生成",
    "Narrator’s page": "旁白视图",
    "Narrator's page": "旁白视图",
    "Retry narrator's page": "重试加载旁白视图",
    "Want this view different? Tell the coordinator.": "想调整此视图的展示方式？直接告诉协调器即可。",
    "Open coordinator chat": "打开协调器对话",
    "Your swarm is starting": "Swarm 正在启动",
    "One goal": "一个目标",
    "The coordinator splits it into tasks.": "协调器会将其拆分为多个任务。",
    "Many workers": "多位成员",
    "Each takes a task, and they run in parallel.": "每位成员认领各自任务并并行执行。",
    "One board": "一块看板",
    "Updates land here. You step in only when asked.": "所有进展都会汇总于此，仅在需要时请你介入。",
    "Waiting for the first update": "正在等待首条进展更新",
    "Swarm stalled — no agents working": "Swarm 已停滞 — 当前无智能体运行",
    "stale": "待更新",
    "Search posts": "搜索动态",
    "Channels": "频道",
    "Filter by poster": "按发布者筛选",
    "Show posts by one member": "仅显示指定成员的动态",
    "From anyone": "所有发布者",
    "Filter by recipient": "按提及对象筛选",
    "Show posts that call on one member": "仅显示提及指定成员的动态",
    "To anyone": "所有接收者",
    "Filter by channel": "按频道筛选",
    "Show posts in one channel": "仅显示指定频道的动态",
    "All channels": "全部频道",
    "all channels": "全部频道",
    "Keep the newest post in view": "始终保持最新动态在视野内",
    "Follow": "跟随最新",
    "Show or hide each member's posts": "显示或隐藏各成员的动态",
    "Latest": "跳至最新",
    "No posts match": "没有匹配的动态",
    "No posts yet": "暂无动态",
    "Not on the roster": "不在成员花名册中",
    "Search members": "搜索成员",
    "Killed": "已终止",
    "Active: mid-turn (thinking, running a tool, or waiting on the model)": "活跃：正在执行本轮任务（思考、调用工具或等待模型响应）",
    "Waiting: turn ended, asleep on the board until a post wakes it": "等待中：本轮已结束，正在看板休眠等待新消息唤醒",
    "Killed: removed from the swarm": "已终止：已从当前 Swarm 中移除",
    "All workers": "全部成员",
    "Filter by worker": "按成员筛选",
    "seen just now": "刚刚活跃",
    "Replay": "回放",
    "Jump to start": "跳至开头",
    "Previous post (←)": "上一条动态 (←)",
    "Previous post": "上一条动态",
    "Play / pause replay (space)": "播放 / 暂停回放（空格）",
    "Play replay": "播放回放",
    "Pause replay": "暂停回放",
    "Next post (→)": "下一条动态 (→)",
    "Next post": "下一条动态",
    "Replay position": "回放进度",
    "Scrub through board posts": "拖动查看看板历史动态",
    "Show everything and follow live": "显示全部并实时跟随",
    "Graph view": "图谱视图",
    "Hive": "蜂巢",
    "Threads as cells, with each worker where it works": "以蜂巢格展示线程及各成员工作位置",
    "Who @mentions whom": "展示成员间的 @mention 协作关系",
    "Hide killed and inactive members from the graph": "在图中隐藏已终止和非活跃成员",
    "Hide inactive": "隐藏非活跃",
    "Draw @all as an edge to every member": "将 @all 绘制为指向所有成员的连线",
    "Expand @all": "展开 @all",
    "Replay pacing": "回放节奏",
    "Even pacing": "均匀节奏",
    "Real-time gaps": "真实时间间隔",
    "Replay speed": "回放倍速",
    "Export graph replay as an animated GIF": "将关系图回放导出为动态 GIF",
    "Export GIF": "导出 GIF",
    "Exporting…": "正在导出…",
    "Nothing to export yet.": "暂无可导出的内容。",
    "Could not download GIF from embedded pane.": "无法在嵌入面板中直接下载 GIF。",
    "Could not export GIF.": "导出 GIF 失败。",
    "@mention, width = count": "@mention 连线，粗细表示次数",
    "via @all": "通过 @all 广播",
    "posted with no mention": "未提及他人的动态",
    "@all posts, drawn by Expand @all": "@all 广播动态，开启“展开 @all”时绘制",
    "Tasks done": "已完成任务",
    "Message just sent": "刚发送的消息",
    "Waiting on": "等待中",
    "No one is on this thread yet.": "此线程暂时还没有成员。",
    "Copy failed": "复制失败",
    "Close preview": "关闭预览",
    "Exported swarm graph replay": "已导出的 Swarm 关系图回放",
    "Right-click image to save, or open in a new tab.": "右键图片即可保存，或在新标签页中打开。",
    "Frames": "帧列表",
    "That link isn't allowed here.": "此处不允许打开该链接。",
    "Opening files needs the app.": "打开文件需要在客户端内操作。",
    "Click a link in the view to open it.": "请点击视图中的链接来打开。",
    "Waiting for posts": "等待看板新动态",
    "Load earlier posts": "加载更早动态",
    "Retry loading earlier posts": "重试加载更早动态",
    "Could not load earlier posts": "无法加载更早动态",
    "Searching earlier posts…": "正在搜索更早动态…",
    "Searching earlier posts...": "正在搜索更早动态...",
    "No loaded posts match": "已加载的动态中没有匹配项",
    "Try a different search or member filter.": "请尝试其他搜索词或成员筛选条件。",
    "Posts to the swarm board will appear here as members talk.": "成员发言后，Swarm 看板动态将显示在此处。",
    "New posts": "新消息",
    "To no one": "未提及任何人",
    "To @all": "提及 @all",
    "Filters (active)": "筛选器（已启用）",
    "Clear filters": "清除筛选",
    "not on roster": "不在成员花名册中",
    "Posts in every channel": "全部频道的动态",
    "main: the whole swarm reads it": "main：整个 Swarm 成员均可阅读",
    "Hidden from the board; click to show": "已在看板中隐藏；点击显示",
    "Click to hide from the board": "点击在看板中隐藏",
    "watching": "监听中",
    "system:": "系统：",
    "Last change:": "最近变更：",
    "paused: quota": "已暂停：配额不足",
    "paused: error": "已暂停：发生错误",
    "No narrator in this swarm. Ask the coordinator to add one.": "当前 Swarm 中暂无旁白。请让协调器添加一个。",
    "The narrator's view.json is over 64 KB, so it isn't shown.": "旁白的 view.json 超过 64 KB，因此未显示。",
    "The narrator's view.json isn't valid JSON yet.": "旁白的 view.json 尚不是有效的 JSON。",
    "The narrator hasn't published an overview yet.": "旁白尚未发布概览。",
    "The narrator is updating the overview": "旁白正在更新概览",
    "The narrator is waiting for new board posts": "旁白正在等待新的看板动态",
    "The narrator was killed; the overview no longer updates": "旁白已终止；概览不再更新",
    "Showing the last good view.json; the current file is over 64 KB.": "当前显示最近一次有效的 view.json；当前文件已超过 64 KB。",
    "Showing the last good view.json; the current file is not valid JSON.": "当前显示最近一次有效的 view.json；当前文件不是有效的 JSON。",
    "view.html is over 64 KB": "view.html 超过 64 KB",
    "no view.html yet": "尚无 view.html",
    "loading the narrator view": "正在加载旁白视图",
    "Narrator view (AI-generated)": "旁白视图（AI 生成）",
    "See more": "展开更多",
    "Loading...": "加载中...",
    "Loading…": "加载中…",
    "Loading logs...": "正在加载日志...",
    "Loading Browser recording...": "正在加载浏览器录制...",
    "Error loading Browser recording": "加载浏览器录制出错",
    "Launching the browser...": "正在启动浏览器...",
    "Resolving permissions...": "正在解析权限...",
    "This may take a few minutes": "这可能需要几分钟",
    "Your sign-in needs an update.": "你的登录状态需要更新。",
    "to use Voice.": "以使用语音功能。",
    "Microphone blocked. Allow in": "麦克风已被阻止，请前往",
    "Microphone blocked. Allow in Privacy Settings.": "麦克风已被阻止。请在隐私设置中允许访问。",
    "Microphone blocked. Allow in System Settings.": "麦克风已被阻止。请在系统设置中允许访问。",
    "Authentication Required": "需要身份验证",
    "Other sign-in options": "其他登录选项",
    "Finish signing in in your browser.": "请在浏览器中完成登录。",
    "Enable the plugin to sign in.": "请先启用此插件再登录。",
    "Business Account Sign In": "企业账户登录",
    "Use Advanced SSO Config": "使用高级 SSO 配置",
    "Credentials stay on this machine and are only sent to the domains listed.": "凭据仅保存在本机，且只会发送到下方列出的域名。",
    "Other credentials stay on this machine.": "其他凭据仅保存在本机。",
    "Credentials are only sent to the domains listed.": "凭据只会发送到下方列出的域名。",
    "Services this plugin connects to on your behalf.": "此插件将代表你连接以下服务。",
    "If you add multiple accounts, MCP servers use the one marked Default.": "如果你添加了多个账户，MCP 服务器将使用标有“默认”的账户。",
    "Enable this plugin to manage its accounts.": "启用此插件以管理其账户。",
    "API key": "API 密钥",
    "Basic auth": "基本认证",
    "A bash script run in your cloud environment after cloning repositories (or configure interactively in chat with /env-setup).": "在云端环境克隆代码仓库后自动运行的 Bash 脚本（也可在对话中使用 /env-setup 进行交互式配置）。",
    "A new version is available.": "有新版本可用。",
    "To update:": "更新步骤：",
    "Go to the machine you are controlling and quit Antigravity. It installs pending updates the next time it starts.": "前往你正在控制的设备并退出 Antigravity。下次启动时它会自动安装待处理的更新。",
    "Snooze for 24 Hours": "24 小时后提醒",
    "Code Change Summary": "代码变更摘要",
    "File Diff Comments": "文件差异评论",
    "Switch IDE Workspace": "切换 IDE 工作区",
    "This chat's environment is paused": "此对话的环境已暂停",
    "Start it again.": "重新启动。",
    "A project with this name already exists.": "已存在同名项目。",
    "Missing a repository? Configure on GitHub": "找不到代码仓库？前往 GitHub 配置",
    "Only Automations": "仅自动化任务",
    "Empty directory": "空目录",
    "Empty log": "空日志",
    "Failed to load image": "图片加载失败",
    "Failed to load shared conversation": "加载共享对话失败",
    "No content available for this resource": "此资源暂无可用内容",
    "No instances yet.": "暂无实例。",
    "Rendering playback": "正在渲染回放",
    "Playback available": "回放可用",
    "Error rendering playback": "渲染回放出错",
    "Read URL rejected": "读取 URL 被拒绝",
    "Page contents": "页面内容",
    "Open URL": "打开链接",
    "Multi-select": "多选",
    "Full output written to": "完整输出已写入",
    "Whether it never connects or is intermittent/flaky": "是一直无法连接，还是间歇性断开/不稳定",
    "Did restarting the desktop app help?": "重启桌面应用是否解决了问题？",
    "Allow again": "重新允许",
    "You took over — agent stopped": "你已接管 — 智能体已停止",
    "Site data cleared for": "已清除以下站点数据：",
    "Could not clear site data for": "无法清除以下站点数据：",
    "Here's how uploaded files, attachments, and connected resources work in your cloud environment": "以下介绍上传的文件、附件以及已连接的资源在你的云环境中的工作方式",
    "Uploaded files and connected resources are mounted in your cloud environment.": "上传的文件和已连接的资源将挂载到你的云环境中。",
    "Manage project resources and settings": "管理项目资源和设置",
    "Manage workspace resources and settings": "管理工作区资源和设置",
    "necessary rights": "必要权利",
    "Prohibited Use Policy": "禁止使用政策",
    "Google Antigravity Terms of Service": "Google Antigravity 服务条款",
    "Google Privacy Policy": "Google 隐私权政策",
    "Avoid uploading highly sensitive data and verify actions taken by your agent. Make sure you have the necessary rights to any content or files that you upload, including content of minors. Don't generate content that infringes on others' rights, including content that deceives, harasses, or harms. When using Antigravity, you must comply with Google's Prohibited Use Policy. Your use is subject to the Google Antigravity Terms of Service and Google Privacy Policy.": "请勿上传高度敏感的数据，并核实你的智能体所执行的操作。请确保你对你上传的任何内容或文件（包括涉及未成年人的内容）拥有必要权利。请勿生成侵犯他人权利的内容，包括具有欺骗性、骚扰性或危害性的内容。使用 Antigravity 时，你必须遵守 Google 的禁止使用政策。你的使用行为须遵守 Google Antigravity 服务条款和 Google 隐私权政策。",
    "Inbox": "收件箱",
    "Inbox Mode": "收件箱模式",
    "Working Section": "“正在工作”分组",
    "Keep running conversations in a separate Working section instead of in the Inbox.": "将正在运行的对话放在独立的“正在工作”分组中，而不是留在收件箱里。",
    "Auto-Resolve": "自动解决",
    "Move idle Inbox conversations to Resolved automatically after the selected time.": "在所选时间后自动将空闲的收件箱对话移至“已解决”。",
    "Resolve": "标为已解决",
    "Resolved": "已解决",
    "Return to Inbox": "移回收件箱",
    "All caught up": "已全部处理完毕",
    "Moved to Resolved.": "已移至“已解决”。",
    "Conversation resolved": "对话已标为已解决",
    "Returned conversation to Inbox": "已将对话移回收件箱",
    "Subtitle": "副标题",
    "Locked while grouped by Status": "按状态分组时已锁定",
    "Automatically pin conversations when you send a message. Unpin as needed to keep your Pinned list focused.": "发送消息时自动置顶对话。按需取消置顶以保持置顶列表精简聚焦。",
    "Changes plugins can make without asking.": "插件无需询问即可执行的更改。",
    "Allowed by you": "你已允许",
    "Nothing is always allowed. You'll be asked before this plugin makes changes.": "当前没有任何始终允许的权限。此插件在作出更改前会向你询问。",
    "Included with plugin": "插件自带",
    "These come with the plugin and can't be revoked.": "这些权限随插件附带，无法撤销。",
    "Any resource": "任意资源",
    "Name unavailable": "名称不可用",
    "Always allowed": "始终允许",
    "Revoke all": "全部撤销",
    "From a plugin": "来自插件",
    "Applied": "已应用",
    "Install this plugin to see the commands it adds, along with its skills, agents and MCP servers.": "安装此插件即可查看其添加的命令，以及包含的技能、智能体和 MCP 服务器。",
    "Failed to load bundle. Please try again.": "加载组合包失败，请重试。",
    "No MCP servers available.": "暂无可用的 MCP 服务器。",
    "Error starting sign-in: this host can't start it": "启动登录失败：当前主机无法发起登录",
    "Dictation languages": "听写语言",
    "Constrain voice dictation to selected languages in priority order. Leave empty to auto-detect.": "按优先级顺序将语音听写限制为所选语言。留空则自动检测。",
    "Reset to auto": "重置为自动",
    "Auto-detect (browser defaults)": "自动检测（浏览器默认）",
    "Search languages to add (e.g. English, Spanish, 中文, yue)...": "搜索要添加的语言（如 English、Spanish、中文、yue）...",
    "Click items to multi-select · Drag or ‹/› pills to reorder": "点击条目可多选 · 拖动或点击 ‹/› 按钮调整顺序",
    "Selected dictation languages": "已选听写语言",
    "Available dictation languages": "可选听写语言",
    "Dictation language options": "听写语言选项",
    "Toggle language list": "展开/收起语言列表",
    "#1 Primary": "#1 首选",
    "Chinese (Mandarin)": "汉语（普通话）",
    "Cantonese": "粤语",
    "English": "英语",
    "Spanish": "西班牙语",
    "French": "法语",
    "German": "德语",
    "Japanese": "日语",
    "Korean": "韩语",
    "Portuguese": "葡萄牙语",
    "Italian": "意大利语",
    "Hindi": "印地语",
    "Arabic": "阿拉伯语",
    "Dutch": "荷兰语",
    "Polish": "波兰语",
    "Russian": "俄语",
    "Vietnamese": "越南语",
    "Thai": "泰语",
    "Indonesian": "印度尼西亚语",
    "Turkish": "土耳其语",
    "Ukrainian": "乌克兰语",
    "Swedish": "瑞典语",
    "Hebrew": "希伯来语",
    "Czech": "捷克语",
    "Greek": "希腊语",
    "Romanian": "罗马尼亚语",
    "Danish": "丹麦语",
    "Finnish": "芬兰语",
    "Norwegian": "挪威语",
    "Continue as a New Conversation": "作为新对话继续",
    "Continue in Current Workspace": "在当前工作区继续",
    "Continue in Shared Workspace": "在共享工作区继续",
    "Continue in New Workspace": "在新工作区继续",
    "Cannot continue a subagent's side question as a new conversation": "无法将子智能体的侧边提问作为新对话继续",
    "Cannot continue as a new conversation while side question is running": "侧边提问运行期间无法作为新对话继续",
    "Cannot continue as a new conversation during Battle Mode — end the battle first": "对决模式期间无法作为新对话继续 — 请先结束对决",
    "Move Conversation": "移动对话",
    "Move": "移动",
    "Move to Project": "移动到项目",
    "Move to Workspace": "移动到工作区",
    "New Project...": "新建项目...",
    "New Workspace...": "新建工作区...",
    "Remove from Project": "从项目中移除",
    "Clone from Remote": "从远端克隆",
    "Clone from This Computer": "从本机克隆",
    "Clone locally": "克隆到本地",
    "Search Remote…": "搜索远端…",
    "Open with": "打开方式",
    "Text viewer": "文本查看器",
    "Image viewer": "图片查看器",
    "Video player": "视频播放器",
    "Audio player": "音频播放器",
    "HTML viewer": "HTML 查看器",
    "Notebook viewer": "Notebook 查看器",
    "PDF viewer": "PDF 查看器",
    "System default app": "系统默认应用",
    "Sidecar disabled": "Sidecar 已禁用",
    "Not running": "未运行",
    "Application Menu": "应用菜单",
    "For Me": "仅自己使用",
    "Personal agent running as you": "以你的身份运行的个人智能体",
    "For My Team": "团队共享",
    "Shared agent for your team": "面向团队的共享智能体",
    "No agents": "暂无智能体",
    "What should this agent accomplish?": "希望此智能体完成什么目标？",
    "Couldn't create the agent. Try again.": "无法创建智能体，请重试。",
    "Provisioning": "正在配置环境",
    "Updating": "正在更新",
    "Stalled": "已停滞",
    "No longer active": "已不再活跃",
    "Search by name or username": "按名称或用户名搜索",
    "Search identities": "搜索身份",
    "No matching identities": "没有匹配的身份",
    "Default (Gemini Pro)": "默认（Gemini Pro）",
    "Default uses server-managed routing and Orchestrator quota. Custom pins specific models for orchestration and execution.": "“默认”使用服务端托管路由与 Orchestrator 配额；“自定义”可为编排与执行固定指定具体模型。",
    "Orchestrator model selection": "Orchestrator 模型选择",
    "Get Anything Done with": "轻松搞定一切，尽在",
    "Let's tailor the experience for you. What best describes your work?": "让我们为你量身定制体验。以下哪项最符合你的工作？",
    "Plugins are packaged collections of skills and MCPs to help the Agent": "插件是技能与 MCP 的打包集合，可帮助智能体",
    "plugins available.": "插件。",
    "Enter Google Cloud Project Details": "输入 Google Cloud 项目详情",
    "Google Cloud Project ID": "Google Cloud 项目 ID",
    "This Google Cloud project is not supported. Input a different project, or sign in with another account.": "不支持此 Google Cloud 项目。请输入其他项目，或使用其他账户登录。",
    "Use Google Cloud project instead": "改用 Google Cloud 项目",
    "Having trouble signing in?": "登录遇到问题？",
    "Trouble signing in? Enter authorization code": "登录遇到问题？输入授权码",
    "Authorization code": "授权码",
    "Submit code": "提交授权码",
    "Sign in in your browser, then paste the authorization code shown on the callback page.": "请在浏览器中登录，然后粘贴回调页面上显示的授权码。",
    "Authorization code sign-in is unavailable in this version.": "当前版本不支持授权码登录。",
    "Authorization code was rejected. Paste a fresh code and try again.": "授权码已被拒绝。请粘贴新的授权码后重试。",
    "Switched to authorization code sign-in": "已切换至授权码登录",
    "Copied sign-in link to clipboard": "已将登录链接复制到剪贴板",
    "WIF Config": "WIF 配置",
    "Use this if your admin gave you a WIF config. Paste it below to sign in.": "如果管理员向你提供了 WIF 配置，请将其粘贴到下方以登录。",
    "Last Used": "上次使用",
    "Sorry, this account is ineligible to use": "抱歉，此账户无权使用",
    "Please verify your account, then sign in again to continue. Learn more by visiting our": "请验证你的账户，然后重新登录以继续。如需了解更多，请访问我们的",
    "Learn more by visiting our": "如需了解更多，请访问我们的",
    "Verify": "前往验证",
    "There was an unexpected issue setting up your account.": "设置账户时遇到意外问题。",
    "We apologize for the inconvenience. Please try again later.": "很抱歉带来不便，请稍后再试。",
    "Permission decision": "权限决策",
    "Yes, allow in this conversation": "是，在当前对话中允许",
    "Yes, always allow in this project": "是，在此项目中始终允许",
    "Yes, always allow": "是，始终允许",
    "Yes, allow for this task": "是，本次任务允许",
    "Waiting for approval to grant administrator access": "正在等待批准授予管理员权限",
    "Needs your approval": "需要你的批准",
    "Type your own answer": "输入你自己的回答",
    "Answered in chat": "已在对话中回答",
    "Dismissed": "已关闭",
    "Chosen": "已选择",
    "Required": "必填",
    "Loading messages": "正在加载消息",
    "Loading messages…": "正在加载消息…",
    "Loading newer messages": "正在加载更新的消息",
    "Loading newer messages…": "正在加载更新的消息…",
    "Searching older messages": "正在搜索更早的消息",
    "Failed to send queued message": "发送排队消息失败",
    "Queued message sent": "排队消息已发送",
    "Queued message loaded into editor": "排队消息已载入编辑器",
    "Agent finished. Queued messages send after background work finishes.": "智能体已完成。排队消息将在后台任务结束后发送。",
    "You don't have access to this Google Drive file, so its title couldn't be added. The link was kept as-is.": "你没有此 Google Drive 文件的访问权限，因此无法获取标题，已保留原链接。",
    "Timed out fetching the Google Drive file's title. The link was kept as-is.": "获取 Google Drive 文件标题超时，已保留原链接。",
    "Couldn't fetch the Google Drive file's title. The link was kept as-is.": "无法获取 Google Drive 文件标题，已保留原链接。",
    "Scrollable table": "可滚动表格",
    "Password prompt blocked to prevent a Chrome Password Alert reset.": "已拦截密码提示框，以防止触发 Chrome 密码警报重置。",
    "Self": "自身",
    "Self-watch target presets": "自身监听目标预设",
    "Matches this automation's active identity.": "匹配此自动化任务的当前活动身份。",
    "Invalid CEL": "无效的 CEL 表达式",
    "Needs Target": "缺少目标条件",
    "Incompatible event type": "不兼容的事件类型",
    "Missing required field": "缺少必填字段",
    "Include at least one positive": "至少包含一个正向条件",
    "Indexed CEL helper functions": "已建索引的 CEL 辅助函数",
    "Git-on-Borg repository used when creating a new Cog workspace from your initial prompt (e.g., chromium/chromium/src or android/platform/superproject).": "从初始提示词创建新的 Cog 工作区时使用的 Git-on-Borg 仓库（例如 chromium/chromium/src 或 android/platform/superproject）。",
    "e.g., chromium/chromium/src": "例如：chromium/chromium/src",
    "Please describe your auth or billing issue. More details will help our support team resolve your issue quicker. Some helpful information includes:": "请描述您的认证或计费问题。更多详细信息将有助于我们的支持团队更快为您解决。有帮助的信息包括：",
    "What quota or feature is being incorrectly limited": "哪些配额或功能被错误限制",
    "What functionality you expect your account tier to have available that is missing": "您的账户等级应具备但缺失的功能",
    "Any error messages seen when trying to log in": "尝试登录时看到的任何错误提示",
    "Join the Google Chat space": "加入 Google Chat 交流群组",
    "Ask questions, report issues, and discuss features": "提问交流、反馈问题并讨论功能特性",
    "Screenshot must be under 10 MB": "截图文件大小必须小于 10 MB",
    "Attaching logs requires an email address": "附加日志需要提供电子邮箱地址",
    "Submitting...": "正在提交...",
    "Organization MCP Allowlist (Read-Only)": "组织 MCP 白名单（只读）",
    "These MCP allowlist rules are enforced by your organization's administrator.": "这些 MCP 白名单规则由您的组织管理员强制执行。",
    "Pre Tool Use": "工具使用前 (Pre Tool Use)",
    "Post Tool Use": "工具使用后 (Post Tool Use)",
    "Fires before a tool step executes.": "在工具步骤执行前触发。",
    "Fires after a tool step completes.": "在工具步骤完成后触发。",
    "Fires before the model is called.": "在调用模型前触发。",
    "Fires after tool calls finish.": "在工具调用结束后触发。",
    "Fires when the execution loop terminates.": "在执行循环终止时触发。",
    "Timeout:": "超时：",
    "Handler #": "处理程序 #",
    "Matcher:": "匹配器：",
    "Terms of Service & Data Use": "服务条款与数据使用",
    "AI coding agents are known to have certain security risks, including autonomous code execution, data exfiltration, prompt injection and supply chain risks. Ensure that you monitor and verify all actions taken by the agent.": "AI 编程智能体存在一定安全风险，包括自主代码执行、数据外泄、提示词注入与供应链风险。请务必监控并核实智能体执行的所有操作。",
    "Terms and Privacy:": "条款与隐私：",
    "(excluding product analytics data)": "（不包含产品分析数据）",
    "One last thing before getting started…": "开始前的最后几项说明…",
    "A few things to know, and a couple settings to review.": "几件需要了解的事项，以及几项供您确认的设置。",
    "Please sign in using the Antigravity sidebar panel to view this page.": "请通过 Antigravity 侧边栏面板登录后再查看此页面。",
    "Please verify your account to continue using": "请验证您的账户以继续使用",
    "You can prompt the model to try again or start a new conversation if the error persists.": "您可以提示模型重试，若错误持续出现，请发起新对话。",
    "This error is likely temporary. You can prompt the model to try again after some time.": "此错误可能是暂时的，您可以稍后提示模型重试。",
    "troubleshooting guide": "故障排除指南",
    "See our": "请参阅我们的",
    "Models Tab": "“模型”标签页",
    "AI Credits are used when you've exceeded your model quota. Keep track of your current AI Credits in the": "超出模型配额后将使用 AI 点数。您可以在以下位置查看当前 AI 点数：",
    "AI Credits are used when you've exceeded your model quota. Keep track of your current AI Credits in the Models Tab.": "超出模型配额后将使用 AI 点数。您可以在“模型”标签页中查看当前 AI 点数。",
    "Workflows are changing on October 19th—stay tuned for updates. You can use the agent to migrate your workflows.": "工作流功能将于 10 月 19 日迎来调整，敬请关注更新。您可以使用智能体来迁移现有工作流。",
    "Migrate with Agent": "使用智能体迁移",
    "Waiting for tool permission approval — click Open in full conversation (↗) to approve": "正在等待工具权限批准 — 点击“在完整对话中打开 (↗)”进行批准",
    "Message subagent, @ to mention": "向子智能体发送消息，输入 @ 提及",
    "Message subagent, @ to mention, / for actions": "向子智能体发送消息，输入 @ 提及，/ 触发操作",
    "Ask anything, @ to mention": "输入任何问题，输入 @ 提及",
    "Message queued.": "消息已加入队列。",
    "Sends after background work finishes.": "将在后台工作完成后发送。",
    "Best of N Models": "Best of N 模型",
    "Proceed with implementation plan": "按实施计划继续",
    "Show 1 earlier step": "显示更早的 1 个步骤",
    "Denied Sites": "已拒绝的站点",
    "The agent will wait for you to install the browser extension.": "智能体将等待您安装浏览器扩展程序。",
    "Antigravity would like to use the browser.": "Antigravity 请求使用浏览器。",
    "When Turbo mode is on, the agent will automatically capture screenshots in the Browser without explicit user input. You can toggle this setting in Antigravity's settings.": "开启无限制模式后，智能体无需显式确认即可在浏览器中自动截取屏幕截图。您可以在 Antigravity 设置中切换此选项。",
    "Find plugins - bundles of skills, agents, MCP servers, UI extensions and more, and install them in one click.": "探索插件 — 包含技能、智能体、MCP 服务器、UI 扩展等的打包集合，支持一键安装。",
    "This extension has no declared permissions requiring user input.": "此扩展程序没有需要用户输入配置的已声明权限。",
    "Disk is full. Search will no longer match in conversation bodies until you clear up space and restart.": "磁盘空间已满。在清理空间并重启之前，搜索将不再匹配对话正文内容。",
    "Successfully imported project:": "已成功导入项目：",
    "from AI Studio": "（来自 AI Studio）",
    "This project uses Firebase. Do you want to download the Firebase skill?": "此项目使用了 Firebase。是否要下载 Firebase 技能？",
    "Image rendering blocked (strict mode enabled)": "图片渲染已被拦截（已启用严格模式）",
    "Alt text:": "替代文本：",
    "Image URL:": "图片 URL：",
    "Trajectory Stats": "轨迹统计",
    "(Specific to this client's truncation and pagination)": "（仅针对当前客户端的截断与分页统计）",
    "Step Type": "步骤类型",
    "Count": "数量",
    "Bytes": "字节数",
    "Cleared Count": "已清理数量",
    "• Aggregate cost across all subagents": "• 汇总所有子智能体的开销",
    "• Includes nested subagent costs": "• 包含嵌套子智能体的开销",
    "cumulative total for the conversation up to this point": "截至当前时刻此对话的累计总计",
    "Text selection is paused for smoother viewing. Search, comments, and annotations still work. Use the toolbar text button when selection is needed.": "为保证流畅浏览已暂停文本选择，搜索、评论和批注功能仍可正常使用。如需选择文本，请点击工具栏上的文本按钮。",
    "Dismiss text selection notice": "关闭文本选择提示",
    "Select text in the PDF and click + Add to start commenting.": "在 PDF 中选中文本并点击“+ 添加”即可开始评论。",
    "Comments unavailable at this screen size": "当前屏幕尺寸下无法显示评论",
    "Open Mermaid diagram preview": "打开 Mermaid 图表预览",
    "Failed to render math": "数学公式渲染失败",
    "Failed to render diagram": "图表渲染失败",
    "✓ Target set": "✓ 已设置目标",
    "Available CEL field tokens and helpers": "可用的 CEL 字段令牌与辅助函数",
    "Available CEL helper functions": "可用的 CEL 辅助函数",
    "Match Condition (CEL)": "匹配条件 (CEL)",
    "When it runs": "运行时机",
    "Schedules and events.": "定时计划与事件触发。",
    "Schedules only.": "仅定时计划。",
    "Generating commit message...": "正在生成提交信息...",
    "Committing...": "正在提交...",
    "All changes since the branch point": "自当前分支起点以来的所有更改",
    "Applies to /btw and messages sent after this turn": "适用于 /btw 及本轮次之后发送的消息",
    "Applies to messages sent after this turn": "适用于本轮次之后发送的消息",
    "Model cannot be changed while the agent is running": "智能体运行期间无法切换模型",
    "Create a project on a machine you reach over SSH. It opens in that host's own window.": "在通过 SSH 连接的远程主机上创建项目，并将在该主机的独立窗口中打开。",
    "Create a project on this computer or remotely.": "在本机或远程创建项目。",
    "Create a new Piper (g4) workspace from your initial prompt. Customize in General Settings, under Advanced.": "根据初始提示词创建新的 Piper (g4) 工作区。可在通用设置的“高级”中自定义。",
    "Create a new JJ workspace from your initial prompt. Customize in General Settings, under Advanced.": "根据初始提示词创建新的 JJ 工作区。可在通用设置的“高级”中自定义。",
    "Create a new Cog (GoB) workspace from your initial prompt. Customize in General Settings, under Advanced.": "根据初始提示词创建新的 Cog (GoB) 工作区。可在通用设置的“高级”中自定义。",
    "Create a new Fig workspace from your initial prompt. Customize in General Settings, under Advanced.": "根据初始提示词创建新的 Fig 工作区。可在通用设置的“高级”中自定义。",
    "Runs on this machine": "在本机运行",
    "Runs in a cloud environment": "在云端环境中运行",
    "Search Hosts…": "搜索主机…",
    "Search Hosts...": "搜索主机...",
    "Search Remote...": "搜索远端...",
    "Search Projects…": "搜索项目…",
    "Search Workspaces…": "搜索工作区…",
    "No matching hosts": "没有匹配的主机",
    "No hosts in ~/.ssh/config yet": "~/.ssh/config 中尚无主机",
    "Loading Repositories…": "正在加载代码仓库…",
    "Loading Repositories...": "正在加载代码仓库...",
    "Open in Remote": "在远程打开",
    "Cloning locally…": "正在克隆到本地…",
    "Cloning locally...": "正在克隆到本地...",
    "Google3 projects are being deprecated. Select a CitC workspace instead.": "Google3 项目即将弃用，请改选 CitC 工作区。",
    "No matching projects": "没有匹配的项目",
    "No matching workspaces": "没有匹配的工作区",
    "No remote projects": "暂无远程项目",
    "No remote workspaces": "暂无远程工作区",
    "No projects found": "未找到项目",
    "Fork in Current Folder": "在当前文件夹中派生",
    "Rewinds the conversation only. Files in this folder stay as they are now.": "仅回退对话，此文件夹中的文件将保持当前状态。",
    "Fork in New Git Worktree": "在新的 Git 工作树中派生",
    "Creates a git worktree of this repository, with a working copy of its own.": "创建此仓库的 Git 工作树，并拥有独立的工作副本。",
    "Creating git worktree for the forked conversation...": "正在为派生的对话创建 Git 工作树...",
    "Paste a single KEY=VALUE line or fill fields below": "粘贴单行 KEY=VALUE 或填写下方字段",
    "Paste .env": "粘贴 .env",
    "Paste .env entries": "粘贴 .env 条目",
    "Parse .env": "解析 .env",
    "Code in the environment can read this value directly. Use Network Secrets for API keys instead.": "环境中的代码可直接读取此值。API 密钥请改用网络密钥。",
    "Enter value (hidden after saving; multiline supported)": "输入值（保存后隐藏；支持多行）",
    "New value": "新值",
    "Value": "值",
    "New secret value": "新密钥值",
    "Secret value": "密钥值",
    "Paste secret key (hidden after saving)": "粘贴密钥（保存后隐藏）",
    "Header name": "请求头名称",
    "Header prefix (optional)": "请求头前缀（可选）",
    "Username (optional)": "用户名（可选）",
    "Env var (optional)": "环境变量（可选）",
    "Custom Header": "自定义请求头",
    "Cookie name": "Cookie 名称",
    "Query param": "查询参数",
    "Global (all projects)": "全局（所有项目）",
    "Add Environment Variable": "添加环境变量",
    "Add Network Secret": "添加网络密钥",
    "Replace Variable": "替换变量",
    "Replace Secret": "替换密钥",
    "Save Variable": "保存变量",
    "Save Secret": "保存密钥",
    "Environment variables": "环境变量",
    "Network secrets": "网络密钥",
    "Available directly inside your environment. Code running in the environment can read these values.": "直接在你的环境中可用，环境内运行的代码可以读取这些值。",
    "Kept outside your environment and sent only on requests to allowed hosts.": "保存在环境外部，仅在向允许的主机发起请求时发送。",
    "No global environment variables saved yet.": "尚未保存全局环境变量。",
    "No network secrets saved for this project yet.": "尚未为此项目保存网络密钥。",
    "No global network secrets saved yet.": "尚未保存全局网络密钥。",
    "+ Add variable": "+ 添加变量",
    "+ Add secret": "+ 添加密钥",
    "Saved securely. Secret values are hidden after saving.": "已安全保存。密钥值在保存后将隐藏显示。",
    "Delete Environment Variable": "删除环境变量",
    "Delete Network Secret": "删除网络密钥",
    "Deleted environment variables cannot be recovered.": "已删除的环境变量无法恢复。",
    "Deleted secrets cannot be recovered.": "已删除的密钥无法恢复。",
    "Configure global network secrets and environment variables for your remote environments.": "为你的远程环境配置全局网络密钥和环境变量。",
    "Configure global network secrets for your remote environments.": "为你的远程环境配置全局网络密钥。",
    "Secret value is required.": "密钥值不能为空。",
    "At least one allowed host is required.": "至少需要填写一个允许的主机。",
    "Name is required.": "名称不能为空。",
    "Failed to save credential.": "保存凭证失败。",
    "Failed to delete credential.": "删除凭证失败。",
    "e.g. App Environment": "例如：应用环境",
    "e.g. Service API Key": "例如：服务 API 密钥",
    "e.g., https://example.com": "例如：https://example.com",
    "Arize API Key": "Arize API 密钥",
    "API key for Arize AX": "Arize AX 的 API 密钥",
    "Environment URL": "环境 URL",
    "Your Dynatrace environment URL": "你的 Dynatrace 环境 URL",
    "Platform Token": "平台令牌",
    "Dynatrace API token": "Dynatrace API 令牌",
    "Meshy API Key": "Meshy API 密钥",
    "API key for Meshy 3D generation": "用于 Meshy 3D 生成的 API 密钥",
    "Latest screenshot": "最新截图",
    "Filter feed": "筛选动态",
    "Nothing in this view": "此视图中暂无内容",
    "You're all caught up": "已全部处理完毕",
    "Nothing needs your attention right now. New deliverables, docs, and agent updates will appear here.": "当前没有需要你处理的事项。新的交付物、文档和智能体更新将显示在此处。",
    "Everything here is handled. Switch back to All to see the rest of your stream.": "此处事项已全部处理完毕。切换回“全部”即可查看其余动态。",
    "Doc reviewed": "文档已审阅",
    "Marked done": "已标记完成",
    "Run cleared": "运行记录已清除",
    "Subagent cleared": "子智能体记录已清除",
    "Pick →": "选择 →",
    "Comment on plan": "评论计划",
    "Open doc": "打开文档",
    "Inspect": "检查",
    "Mark done": "标记完成",
    "Parent thread": "父线程",
    "Respond": "回复",
    "Looks good": "看起来不错",
    "Open linked conversation": "打开关联对话",
    "Reply, or approve with changes…": "回复，或附带修改意见批准…",
    "Steer while it works…": "在运行时进行引导…",
    "Ask for a follow-up…": "要求后续跟进…",
    "Pick this back up…": "继续处理此项…",
    "Earlier": "更早",
    "Accumulated State": "累积状态",
    "Add reaction": "添加回应",
    "Reply in Thread": "在线程中回复",
    "Reply in thread": "在线程中回复",
    "Sent as a quiet FYI (delivered on next turn without waking agent)": "作为静默提示发送（将在下一轮次送达，不会唤醒智能体）",
    "FYI": "仅供参考",
    "Open thread": "打开线程",
    "Group chat · Thread": "群聊 · 线程",
    "DM · Thread": "私信 · 线程",
    "Topic": "主题",
    "Link copied to clipboard": "链接已复制到剪贴板",
    "Show link previews": "显示链接预览",
    "Hide link previews": "隐藏链接预览",
    "Hide matching messages list": "隐藏匹配消息列表",
    "Show matching messages list": "显示匹配消息列表",
    "Previous (older) match (Shift+Enter)": "上一个（更早）匹配项 (Shift+Enter)",
    "Next (newer) match (Enter)": "下一个（更新）匹配项 (Enter)",
    "Close search (Esc)": "关闭搜索 (Esc)",
    "Load older": "加载更早内容",
    "No matches on this page.": "当前页无匹配项。",
    "Thread reply": "线程回复",
    "In thread": "线程内",
    "Loading more results…": "正在加载更多结果…",
    "Load more results": "加载更多结果",
    "0+ matches": "0+ 个匹配项",
    "Organization prepaid wallet is empty": "组织预付钱包余额已耗尽",
    "Your organization has run out of Antigravity funds. Prompt generation is paused until your administrator adds funds.": "你的组织已用完 Antigravity 预付资金。在管理员充值之前，提示词生成已暂停。",
    "Billing model": "计费模式",
    "Available licenses": "可用许可证",
    "Auto-assignment not configured": "未配置自动分配",
    "Toggle Google Cloud projects": "切换 Google Cloud 项目",
    "No license available for this project and location": "此项目和位置没有可用的许可证",
    "Failed to inspect license for this project": "检查此项目的许可证失败",
    "Your Antigravity use will be associated with provided project. Make sure you trust the project ID before proceeding. Account activity and data may be logged by your organization.": "你对 Antigravity 的使用将与所提供的项目关联。继续前请确认你信任该项目 ID。你的组织可能会记录账户活动与数据。",
    "Get started with Remote Control": "开始使用远程控制",
    "Loading Remote Control QR code…": "正在加载远程控制二维码…",
    "Are you sure you want to delete this handler?": "确定要删除此处理程序吗？",
    "Untrusted sidecar": "不受信任的 Sidecar",
    "Sidecar error": "Sidecar 错误",
    "This sidecar failed to start.": "此 Sidecar 启动失败。",
    "Don't enter corp passwords": "请勿输入企业密码",
    "Typing your corp password here may trigger a Password Alert reset.": "在此处输入企业密码可能会触发密码警报重置。",
    "2x playback speed": "2 倍播放速度",
    "Copy gh auth login command": "复制 gh auth login 命令",
    "Mention suggestions": "提及建议",
    "Address bar": "地址栏",
    "Address bar suggestions": "地址栏建议",
    "About embedding": "关于嵌入",
    "Org required": "组织必填",
    "Org recommended": "组织推荐",
    "Signed-in accounts": "已登录账户",
    "Failed to load resources": "加载资源失败",
    "Settings search results": "设置搜索结果",
    "Filter rows": "筛选行",
    "Resume it to see its git changes.": "恢复运行以查看其 Git 更改。",
    "Match case": "区分大小写",
    "Match whole word": "全字匹配",
    "Use regular expression": "使用正则表达式",
    "Notebook execution not implemented": "暂未实现 Notebook 执行",
    "Resize side question panel": "调整侧边提问面板大小",
    "Dismiss microphone warning": "关闭麦克风警告",
    "Resize details panel": "调整详情面板大小",
    "Previous card": "上一张卡片",
    "Next card": "下一张卡片",
    "Click to open docs": "点击打开文档",
    "Dismiss artifact update notice": "关闭产物更新通知",
    "Failed to validate the saved GitHub token.": "验证已保存的 GitHub 令牌失败。",
    "Failed to save token to ~/.env": "保存令牌到 ~/.env 失败",
    "drawing line preview": "绘制线条预览",
    "drawing rectangle preview": "绘制矩形预览",
    "square bounding box": "方形边界框",
    "line bounding box": "线条边界框",
    "Scroll position": "滚动位置",
    "1 Draft": "1 条草稿",
    "Resume 1 comment draft": "继续编辑 1 条评论草稿",
    "Add your API key or configuration to use this plugin.": "添加你的 API 密钥或配置以使用此插件。",
    "Agents Options": "智能体选项",
    "Approve & proceed": "批准并继续",
    "Approve & run": "批准并运行",
    "Auth format": "认证格式",
    "Back to split view": "返回分屏视图",
    "Collapse panel": "折叠面板",
    "Configuration saved.": "配置已保存。",
    "Conversation input": "对话输入框",
    "Environment Variable": "环境变量",
    "Environment error": "环境错误",
    "Environment paused": "环境已暂停",
    "Expand full view": "展开完整视图",
    "Expand panel": "展开面板",
    "Feeds": "信息流",
    "Full screen": "全屏",
    "Hide from Sidebar": "从侧边栏隐藏",
    "Network Secret": "网络密钥",
    "New Personal Agent": "新建个人智能体",
    "New Team Agent": "新建团队智能体",
    "Non-admin": "非管理员",
    "Open parent": "打开父级",
    "Open parent conversation": "打开父级对话",
    "Review details": "查看详情",
    "Run error": "运行错误",
    "Search settings": "搜索设置",
    "Subagent worker": "子智能体工作进程",
    "Unread message": "未读消息",
    "View plan": "查看计划",
    "Filter agents…": "筛选智能体…",
    "Search by name or identity…": "按名称或身份搜索…",
    "Searching messages…": "正在搜索消息…",
    "Resuming environment…": "正在恢复环境…",
    "Summarizing call…": "正在总结通话内容…",
    "Uploading to Drive…": "正在上传到云端硬盘…",
    "Waiting for you to finish signing in…": "正在等待你完成登录…",
    "Value is required.": "值不能为空。",
    "Key is required.": "键名不能为空。",
    "Key can only use letters, numbers, and underscores, and cannot start with a number or $.": "键名只能包含字母、数字和下划线，且不能以数字或 $ 开头。",
    "Environment variable name can only use letters, numbers, and underscores, and cannot start with a number or $.": "环境变量名只能包含字母、数字和下划线，且不能以数字或 $ 开头。",
    "Cookie name is required.": "Cookie 名称不能为空。",
    "Query param is required.": "查询参数不能为空。",
    "No matches": "无匹配项",
    "Grant permission": "授予权限",
    "Duplicate project name": "项目名称重复",
    "Duplicate workspace name": "工作区名称重复",
    "Failed to delete project": "删除项目失败",
    "Failed to delete workspace": "删除工作区失败",
    "A chunk is a section of the page. Long pages are chunked so that only the sections that are relevant to your query are read.": "分块是指页面的某个片段。较长的页面会被切分，以便仅读取与你问题相关的部分。",
    "Allow Next Non-Corp Prompt": "允许下一个非企业提示",
    "An error was thrown.": "发生了一个错误。",
    "Artifacts like Google Docs, PDFs, Office documents (Word, Excel, PowerPoint), etc. Everything else the agent creates is under Artifacts.": "例如 Google Docs、PDF、Office 文档（Word、Excel、PowerPoint）等产物；智能体生成的其他内容均位于“产物”下。",
    "Automated safeguards help to protect your conversations from insecure or unsafe content. That being said, users should be aware of potential agentic risks, including data exfiltration.": "自动化防护机制有助于防止对话出现不安全内容，但用户仍需留意智能体操作可能带来的数据泄露等潜在风险。",
    "Boolean AND, OR, and negation": "布尔与 (AND)、或 (OR) 及非运算",
    "Cancel Render Page Failed": "取消渲染页面失败",
    "Cancel Render Thumbnail Failed": "取消渲染缩略图失败",
    "Cannot parse folder URI.": "无法解析文件夹 URI。",
    "Chat anyways": "仍要对话",
    "Check again": "重新检查",
    "Click to learn more about sources": "点击了解有关来源的更多信息",
    "Contact your administrator to set up Gemini Enterprise for this project": "请联系你的管理员为此项目配置 Gemini Enterprise",
    "Copied transcript": "已复制对话记录",
    "Copy transcript": "复制对话记录",
    "Couldn't load message": "无法加载消息",
    "Couldn't search files": "无法搜索文件",
    "Creating projects for your conversations": "为你的对话创建项目",
    "Credentials for one or more automations expire in less than a week.": "一个或多个自动化任务的凭证将在一周内过期。",
    "Credentials for one or more automations have expired.": "一个或多个自动化任务的凭证已过期。",
    "Current Page": "当前页",
    "Document Answers": "文档解答",
    "Drag to move": "按住拖动位置",
    "Dragged in Browser": "已在浏览器中拖拽",
    "Dragging in Browser": "正在浏览器中拖拽",
    "Empty table": "空表格",
    "Entering your corp password in the web terminal triggers a Chrome Password Alert (Watchword) forced password reset, so this prompt was automatically cancelled.": "在网页终端中输入企业密码会触发 Chrome Password Alert 强制密码重置，因此已自动取消本次输入提示。",
    "Error while editing": "编辑时出错",
    "Error while editing notebook": "编辑 Notebook 时出错",
    "Error while reading notebook": "读取 Notebook 时出错",
    "Exit fullscreen (f)": "退出全屏 (f)",
    "Failed to download Firebase skill.": "下载 Firebase 技能失败。",
    "Failed to get all annotations": "获取全部批注失败",
    "Failed to get annotations": "获取批注失败",
    "Failed to load comments": "加载评论失败",
    "Fallback Summary Used": "已使用回退摘要",
    "Feature Environment Override": "特性环境覆盖",
    "Fetched network request": "已获取网络请求",
    "Fetched network request for page.": "已获取页面的网络请求。",
    "Fetched network requests for page.": "已获取页面的网络请求列表。",
    "Fetching network request": "正在获取网络请求",
    "File Tree Component is not loaded.": "文件树组件尚未加载。",
    "Folder doesn't exist": "文件夹不存在",
    "Full Logs": "完整日志",
    "Fullscreen (f)": "全屏 (f)",
    "Go to Home": "返回首页",
    "Here's how you and your agents work together": "了解你如何与智能体协同工作",
    "Host Endpoint": "主机端点",
    "Image Answers": "图片问答",
    "Importing shared conversation...": "正在导入共享对话...",
    "JJ worktree": "JJ 工作树",
    "Knowledge Generation": "知识生成",
    "Live chat in progress": "正在进行实时对话",
    "Lost connection to the language server. Agent features may not work.": "与语言服务器的连接已断开，智能体功能可能无法正常工作。",
    "Lost connection to the remote instance. Please wait a minute or refresh the page.": "与远程实例的连接已断开，请稍候片刻或刷新页面。",
    "Manager Error": "管理器错误",
    "Mouse button pressed": "鼠标按键按下",
    "Mouse button released": "鼠标按键松开",
    "Moved Mouse in Browser": "已在浏览器中移动鼠标",
    "Moving Mouse in Browser": "正在浏览器中移动鼠标",
    "Mute (m)": "静音 (m)",
    "No matching repositories": "未找到匹配的仓库",
    "No message text": "无消息文本",
    "No repositories found": "未找到仓库",
    "Open Source Code": "打开源代码",
    "Other License": "其他许可证",
    "Paste the code shown after you sign in.": "请粘贴登录后页面显示的授权码。",
    "Pause (k)": "暂停 (k)",
    "Play (k)": "播放 (k)",
    "Please fill out all required values to continue.": "请填写所有必填项后再继续。",
    "Preview disabled (experiment off)": "预览已禁用（实验开关未开启）",
    "Privacy Notice": "隐私声明",
    "Process Error": "进程错误",
    "Reading Browser Page in Browser": "正在浏览器中读取网页",
    "Render failed": "渲染失败",
    "Resized Browser window": "已调整浏览器窗口大小",
    "Resizing Browser window": "正在调整浏览器窗口大小",
    "Scroll turns down": "向下滚动对话轮次",
    "Scroll turns up": "向上滚动对话轮次",
    "Scrolled down in Browser": "已在浏览器中向下滚动",
    "Scrolled in Browser": "已在浏览器中滚动页面",
    "Scrolled up in Browser": "已在浏览器中向上滚动",
    "Scrolling down in Browser": "正在浏览器中向下滚动",
    "Scrolling in Browser": "正在浏览器中滚动页面",
    "Scrolling up in Browser": "正在浏览器中向上滚动",
    "Select License": "选择许可证",
    "Select text in the artifact to add a comment": "请在产物中选择文本以添加评论",
    "Selected Option in Browser": "已在浏览器中选择选项",
    "Selecting Option in Browser": "正在浏览器中选择选项",
    "Session Summary": "会话摘要",
    "Set up": "开始设置",
    "Sidecar feature is not available.": "Sidecar 功能不可用。",
    "Sign in to an app once and your agent can use it on any device. Open an app to see the account it uses or to disconnect it.": "只需登录一次应用，你的智能体即可在任意设备上使用它。打开应用可查看当前所用账户或断开连接。",
    "Some non-image binary content was truncated.": "部分非图像二进制内容已被截断。",
    "Stream and control": "流式输出与控制",
    "Thanks for helping make Gemini better! This is a critical part of evaluating and improving our models.": "感谢你协助改进 Gemini！这对于评估和优化我们的模型至关重要。",
    "Thanks for your feedback!": "感谢你的反馈！",
    "These allowed domain rules are set by your organization's administrator and cannot be removed.": "这些允许的域名规则由你的组织管理员设定，无法删除。",
    "These servers need you to sign in before the agent can use their tools.": "这些服务器需要你先登录，智能体才能使用其中的工具。",
    "This chat is archived.": "此对话已归档。",
    "This link wants to open an app on your device.": "此链接请求在你的设备上打开一个应用程序。",
    "This page is blocked in the built-in browser by your organization's Context-Aware Access policy.": "由于你的组织上下文感知访问策略，此页面在内置浏览器中已被屏蔽。",
    "This page is taking longer than expected to load, or it may be blocking embedded views (via X-Frame-Options or CSP).": "此页面加载耗时超出预期，或者对方站点禁止了嵌入式视图（通过 X-Frame-Options 或 CSP）。",
    "This permanently deletes all of your Remote Agents conversations, projects, scheduled tasks, connected plugins and settings, and stops any running remote agents. It can't be undone. Data in the desktop app and your Google account are not affected, and you can keep using Remote Agents afterwards.": "此操作将永久删除你所有的远程智能体对话、项目、定时任务、已连接插件和设置，并停止所有运行中的远程智能体。该操作不可撤销，但不会影响桌面应用与 Google 账户中的数据，之后你仍可继续使用远程智能体。",
    "This server needs you to sign in before the agent can use its tools.": "此服务器需要你先登录，智能体才能使用其中的工具。",
    "This skill came from the marketplace, so you can add it again whenever you need it.": "此技能来自扩展市场，随时可以重新添加。",
    "Typed into Browser": "已在浏览器中输入文本",
    "Typing into Browser": "正在浏览器中输入文本",
    "Unable to resolve audio source URL": "无法解析音频源 URL",
    "Unknown Notebook": "未知 Notebook",
    "Unmute (m)": "取消静音 (m)",
    "User Intent": "用户意图",
    "Verify that these licenses were provided by your administrator and that you trust the project ID before proceeding. Account activity and data may be logged by your organization.": "继续前请确认这些许可证由你的管理员提供，且你信任该项目 ID。你的账户活动与数据可能会被所在组织记录。",
    "Voice mode in progress": "语音模式进行中",
    "Worktrees are a git feature. This folder is shared as is.": "工作树是 Git 的特性，此文件夹将按原样共享。",
    "Error: Artifacts from remote conversations are not available here.": "错误：来自远程对话的产物在此处不可用。",
    "Error: No artifact URI provided in URL parameters.": "错误：URL 参数中未提供产物 URI。",
    "[Dev Mode] View full search results": "[开发者模式] 查看完整搜索结果",
    "Close (Escape)": "关闭 (Escape)",
    "Ask anything": "随便问点什么",
    "Virtual File Viewer": "虚拟文件查看器",
    "Image exceeds the 20 MB maximum size": "图片超过 20 MB 上限",
    "Maximum number of attachments reached": "已达附件数量上限",
    "Not secure": "不安全",
    "Media upload failed after 3 attempts.": "媒体上传重试 3 次后失败。",
    "PDF file size exceeds 10MB limit": "PDF 文件大小超过 10MB 限制",
    "Document file size exceeds 10MB limit": "文档文件大小超过 10MB 限制",
    "Zip file size exceeds 20MB limit": "Zip 文件大小超过 20MB 限制",
    "File size exceeds 20MB limit": "文件大小超过 20MB 限制",
    "File exceeds 512 KB table preview limit.": "文件超过 512 KB 表格预览上限。",
    "Sidecar View": "Sidecar 视图",
    "Attachments are currently disabled": "附件当前已禁用",
    "Audio streaming transcription not available": "音频流式转录不可用",
    "An unexpected bug occurred.": "发生了意外错误。",
    "Selected element preview": "选中元素预览",
    "Plugins are unavailable until your organization's policy loads.": "组织策略加载完成前，插件暂不可用。",
    "Could not read MCP config file": "无法读取 MCP 配置文件",
    "Failed to load plugins. Please try again.": "插件加载失败。请重试。",
    "Failed to add plugin.": "添加插件失败。",
    "Failed to delete skill.": "删除技能失败。",
    "Failed to toggle plugin. Please try again.": "切换插件失败。请重试。",
    "Timed out waiting for commit message generation": "等待提交信息生成超时",
    "Failed to load diff.": "加载差异失败。",
    "File system provider not available": "文件系统提供程序不可用",
    "Your quota for this model has been reached.": "已达到此模型的配额上限。",
    "Video attachment": "视频附件",
    "Credential storage is not available.": "凭据存储不可用。",
    "Process exited with an error": "进程因错误退出",
    "Diff contents are no longer available.": "差异内容已不可用。",
    "Failed to load diff contents.": "加载差异内容失败。",
    "Directory Viewer": "目录查看器",
    "Virtual File": "虚拟文件",
    "No answer provided": "未提供答案",
    "This Conversation": "此对话",
    "Google Doc": "Google 文档",
    "Downloading Update": "正在下载更新",
    "Installing Update": "正在安装更新",
    "Network error. Check your connection and try again.": "网络错误。请检查连接后重试。",
    "Reveal in Finder": "在 Finder 中显示",
    "Appears larger on mobile": "在移动端显示更大",
    "Paid Pro": "付费版 Pro",
    "Paid Ultra": "付费版 Ultra",
    "Upgrade for access": "升级以获取访问权限",
    "Not available on your plan": "当前套餐暂不支持",
    ", not available, opens in your browser": "，暂不可用，将在浏览器中打开",
    "(opens in your browser)": "（将在浏览器中打开）",
    "Available on paid Google AI Pro and Ultra plans. Not included with your current plan.": "仅适用于付费版 Google AI Pro 和 Ultra 套餐，当前套餐未包含。",
    "Starter Quota": "入门配额",
    "Higher limits on AI Pro": "升级 AI Pro 获取更高额度",
    "Start paid Pro for Argon & Neon": "开通付费版 Pro 以使用 Argon & Neon",
    "Higher limits on AI Ultra": "升级 AI Ultra 获取更高额度",
    "Upgrade to AI Pro": "升级至 AI Pro",
    "Upgrade to AI Ultra": "升级至 AI Ultra",
    "Upgrade to Google AI Pro": "升级至 Google AI Pro",
    "Upgrade to Google AI Ultra": "升级至 Google AI Ultra",
    "Upgrade for highest rate limits": "升级以获取最高速率限额",
    "View plans": "查看套餐",
    "Edit in chat": "在对话中编辑",
    "Set up remote automation in chat": "在对话中设置远程自动化",
    "Set up or change a remote automation in chat": "在对话中设置或修改远程自动化",
    "Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.": "描述要运行的任务及时间，智能体会补充询问细节并为你配置计划调度。",
    "Set up in chat": "在对话中设置",
    "People": "成员",
    "1 person": "1 人",
    "1 other": "其他 1 人",
    "Remove your reaction": "移除你的回应",
    "Thumbs up": "赞",
    "Thumbs down": "踩",
    "Thread link copied": "已复制线程链接",
    "Copy thread link": "复制线程链接",
    "Copied thread link": "已复制线程链接",
    "Quoted message": "引用的消息",
    "Sign-in is currently unavailable.": "当前无法使用登录功能。",
    "Add & apply": "添加并应用",
    "Enable & apply": "启用并应用",
    "Adding...": "正在添加...",
    "Enabling...": "正在启用...",
    "Unnamed Theme": "未命名主题",
    "Couldn't load link title": "无法加载链接标题",
    "You don't have access to this link, so its title couldn't be added.": "你没有此链接的访问权限，因此无法添加其标题。",
    "Timed out fetching the link's title.": "获取链接标题超时。",
    "Couldn't fetch the link's title.": "无法获取链接标题。",
    "Too many queued sandbox preview requests": "沙盒预览请求排队过多",
    "Server-Sent Events are not supported in sandbox preview": "沙盒预览暂不支持 Server-Sent Events",
    "Sandbox is not running": "沙盒未在运行",
    "waiting for the pointer": "等待光标",
    "No rate card for this model; showing comparable rates.": "此模型暂无费率表，当前显示同级别参考费率。",
    "· estimated": "· 估算值",
    "You have a conversation in progress. Updating will interrupt it, and it will automatically resume once the update completes.": "您当前有 1 个对话正在进行中。更新将会暂时中断该对话，并在更新完成后自动恢复。",
    "You have a conversation in progress. Updating will cancel it and you'll need to manually restart it.": "您当前有 1 个对话正在进行中。更新将会取消该对话，您需要手动重新启动。",
    "Updating will restart the server and apply the latest changes.": "更新将重启服务端并应用最新更改。",
    "Permissions cannot be changed while the agent is running": "智能体运行期间无法更改权限",
    "Only this conversation uses this preset.": "仅当前对话使用此预设。",
    "Telemetry is off for this conversation.": "当前对话的遥测已关闭。",
    "Telemetry is turned off in settings": "遥测已在设置中关闭",
    "Telemetry will be enabled for this conversation; click to disable.": "将为当前对话启用遥测，点击即可禁用。",
    "Telemetry will be disabled for this conversation; click to enable.": "将为当前对话禁用遥测，点击即可启用。",
    "Configuration parameters are required before this server can be started": "启动此服务器前需先填写配置参数",
    "Couldn't load plugin configuration.": "无法加载插件配置。",
    "Couldn't load the suggested plugin.": "无法加载推荐的插件。",
    "The suggested plugin isn't in the marketplace.": "推荐的插件不在市场中。",
    "A customization failed to load": "有 1 项自定义配置加载失败",
    "Failed to load your customizations. Please try again.": "无法加载您的自定义配置，请重试。",
    "Loading skills…": "正在加载技能…",
    "Loading branches…": "正在加载分支…",
    "No branches found": "未找到分支",
    "Waiting for attachments to finish uploading…": "正在等待附件上传完成…",
    "Remove or retry failed attachments before sending": "发送前请移除或重试上传失败的附件",
    "This subagent was killed and can no longer be messaged.": "此子智能体已终止，无法再向其发送消息。",
    "Messaging subagents isn't supported in remote conversations yet.": "远程对话暂不支持向子智能体发送消息。",
    "You are logged in using Application Default Credentials (ADC). To log out, undo any changes to ~/.gemini/config/config.json (or unset AGY_ADC_AUTH if launched from terminal) and restart the application.": "您当前使用应用程序默认凭据（ADC）登录。如需退出登录，请还原 ~/.gemini/config/config.json 的更改（若从终端启动请取消设置 AGY_ADC_AUTH）并重启应用。",
    "You are logged in using environment credentials and cannot sign out from the application.": "您当前使用环境凭据登录，无法从应用中退出登录。",
    "Taking Screenshot": "正在截取屏幕",
    "Took Screenshot": "已截取屏幕",
    "Clicking in Browser": "正在浏览器中点击",
    "Clicked in Browser": "已在浏览器中点击",
    "Simulated Key Press in Browser": "已在浏览器中模拟按键",
    "Blocked: file type not allowed": "已阻止：不允许的文件类型",
    "Downloads, in progress": "下载进行中",
    "Describe your auth or billing issue...": "描述您的身份验证或账单问题...",
    "Describe your Remote Control issue...": "描述您的远程控制问题...",
    "Please provide a more detailed description (at least 10 characters).": "请提供更详细的描述（至少 10 个字符）。",
    "Please provide a more detailed steps to reproduce (at least 5 characters).": "请提供更详细的复现步骤（至少 5 个字符）。",
    "For any feedback that does not fit into the above categories.": "适用于不属于上述分类的任何反馈。",
    "Import from Chrome": "从 Chrome 导入",
    "Import selected": "导入所选项",
    "Chrome profile": "Chrome 配置文件",
    "Select Chrome profile": "选择 Chrome 配置文件",
    "Sites in Chrome": "Chrome 中的站点",
    "Search Chrome sites": "搜索 Chrome 站点",
    "Checking Chrome profiles...": "正在检查 Chrome 配置文件...",
    "Loading Chrome profiles…": "正在加载 Chrome 配置文件…",
    "Loading Chrome sites…": "正在加载 Chrome 站点…",
    "Signed in in Chrome": "已在 Chrome 登录",
    "Signed in here · Available in Chrome": "已在此处登录 · Chrome 中可用",
    "No local Chrome profile available. Managed and work profiles are excluded.": "未找到可用的本地 Chrome 配置文件（托管与工作配置文件已排除）。",
    "No sites have cookies in this Chrome profile.": "此 Chrome 配置文件中暂无包含 Cookie 的站点。",
    "No cookies found for the selected sites in Chrome.": "在 Chrome 中未找到所选站点的 Cookie。",
    "Could not check Chrome profiles.": "无法检查 Chrome 配置文件。",
    "Couldn't load Chrome profiles.": "无法加载 Chrome 配置文件。",
    "Couldn't load Chrome sites.": "无法加载 Chrome 站点。",
    "Chrome blocked cookie access while running. Open chrome://inspect/#remote-debugging in Chrome, turn on remote debugging, then try again.": "Chrome 运行时阻止了 Cookie 访问。请在 Chrome 中打开 chrome://inspect/#remote-debugging，开启远程调试后再试。",
    "Chrome blocked cookie access while running. Open": "Chrome 运行时阻止了 Cookie 访问。请在 Chrome 中打开",
    "in Chrome, turn on remote debugging, then try again.": "，开启远程调试后再试。",
    "Copy Chrome remote debugging link": "复制 Chrome 远程调试链接",
    "Copied Chrome remote debugging link": "已复制 Chrome 远程调试链接",
    "Site Access": "站点访问权限",
    "Approved Sites": "已批准的站点",
    "Add site": "添加站点",
    "Back to Browser": "返回浏览器设置",
    "Back to Cookies by Site": "返回按站点管理 Cookie",
    "Back to General": "返回常规设置",
    "Settings → Browser → Browser Subagent": "设置 → 浏览器 → 浏览器子智能体",
    "Settings → General → Permissions": "设置 → 常规 → 权限",
    "Configure the websites the agent can visit or read.": "配置智能体可以访问或读取的网站。",
    "One list for all websites the agent can visit or read. Accessible from both General → Permissions and Browser.": "统一管理智能体可访问或读取的所有网站，可在“常规 → 权限”与“浏览器”设置中同步访问。",
    "Websites allowed, asked, or blocked for the agent. Clicking \"Always allow\" on a prompt adds the site here.": "为智能体设置允许、询问或阻止访问的网站。在弹窗中点击“始终允许”会将站点添加至此列表。",
    "Allow or block sites from saving files to your computer through the built-in browser.": "允许或阻止网站通过内置浏览器向您的电脑保存文件。",
    "Allow, ask, or block websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent runs in the built-in browser, so no separate browser install is needed.": "允许、询问或阻止智能体在浏览器中访问或直接读取的网站（与“常规 → 权限”共享同一列表）。浏览器子智能体运行在内置浏览器中，无需单独安装浏览器。",
    "Allow, ask, or block websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent requires": "允许、询问或阻止智能体在浏览器中访问或直接读取的网站（与“常规 → 权限”共享同一列表）。浏览器子智能体需要启用",
    "Allow, ask, or block websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent requires Google Chrome.": "允许、询问或阻止智能体在浏览器中访问或直接读取的网站（与“常规 → 权限”共享同一列表）。浏览器子智能体需要启用 Google Chrome。",
    "Opened from Settings → General → Permissions — edits here update the single shared list.": "来自设置 → 常规 → 权限——此处的修改将同步更新唯一的共享列表。",
    "Opened from Settings → Browser → Browser Subagent — edits here update the single shared list.": "来自设置 → 浏览器 → 浏览器子智能体——此处的修改将同步更新唯一的共享列表。",
    "Wildcard (*) sites are not supported. Enter a specific site like example.com.": "不支持通配符（*）站点，请输入具体域名（例如 example.com）。",
    "Requesting your permission to download from:": "请求您授权从以下站点下载：",
    "Requesting your permission to open site:": "请求您授权打开以下站点：",
    "— edits here update the single shared list.": "——此处的修改将同步更新唯一的共享列表。",
    "API Keys": "API 密钥",
    "Gemini API Key": "Gemini API 密钥",
    "Gemini API key": "Gemini API 密钥",
    "Manage API Key": "管理 API 密钥",
    "Enter API key": "输入 API 密钥",
    "Show API key": "显示 API 密钥",
    "Hide API key": "隐藏 API 密钥",
    "Delete key": "删除密钥",
    "Saved Gemini API key": "已保存 Gemini API 密钥",
    "Using your Gemini API key": "正在使用您的 Gemini API 密钥",
    "API key deleted.": "API 密钥已删除。",
    "API key saved.": "API 密钥已保存。",
    "API key reset.": "API 密钥已重置。",
    "your Google AI Studio key": "您的 Google AI Studio 密钥",
    "Add your Google AI Studio key to use Gemini models at API pricing for chats on this computer.": "添加您的 Google AI Studio 密钥，即可在本机对话中按 API 价格使用 Gemini 模型。",
    "to use Gemini models at API pricing for chats on this computer.": "，以在本机对话中按 API 价格使用 Gemini 模型。",
    "Gemini API key status is unavailable.": "Gemini API 密钥状态不可用。",
    "Failed to save API key. Please try again.": "保存 API 密钥失败，请重试。",
    "Failed to delete API key. Please try again.": "删除 API 密钥失败，请重试。",
    "Failed to reset API key. Please try again.": "重置 API 密钥失败，请重试。",
    "Banked Resets": "备用配额重置",
    "banked reset": "备用重置",
    "1 banked reset": "1 次备用重置",
    "1 banked reset available": "1 次备用重置可用",
    "no banked resets": "无备用重置",
    "soonest-expiring banked reset": "最早过期的备用重置",
    "Use 1 banked reset?": "使用 1 次备用重置？",
    "Use reset": "使用重置",
    "Resetting...": "正在重置...",
    "Reset Gemini usage": "重置 Gemini 用量",
    "Resetting Gemini usage": "正在重置 Gemini 用量",
    "Gemini limits": "Gemini 限额",
    "Gemini 5h + 7d": "Gemini 5 小时 + 7 天",
    "Gemini 5-hour and 7-day limits": "Gemini 5 小时与 7 天限额",
    "Gemini quota reset": "Gemini 配额重置",
    "Gemini quota restored to 100%!": "Gemini 配额已恢复至 100%！",
    "Gemini quota restored to 100%! Your banked reset was applied.": "Gemini 配额已恢复至 100%！已应用您的备用重置。",
    "Your banked reset was applied. You can continue your conversation immediately.": "已应用您的备用配额重置，您可以立即继续对话。",
    "Refill your Gemini limits to 100%. The soonest-expiring reset is used first.": "将您的 Gemini 限额重置回 100%，将优先消耗最早过期的重置次数。",
    "Covered by Banked Resets": "支持备用配额重置",
    "Only your Google One family plan manager can redeem banked resets.": "仅 Google One 家庭方案管理员可兑换备用配额重置。",
    "You still have at least 20% quota remaining. Unused quota won't carry over.": "您目前仍有至少 20% 的剩余配额，未使用的配额不会结转。",
    "Your Gemini usage does not need a reset right now (all covered limits are already at 100%).": "您的 Gemini 用量目前无需重置（所有涵盖的限额均已为 100%）。",
    "Banked resets cannot be used right now.": "当前无法使用备用配额重置。",
    "Could not reset quota right now. Please try again in a moment.": "暂时无法重置配额，请稍后再试。",
    "AI Credits are used when you've exceeded your model quota.": "当超出模型配额时，系统将消耗 AI 点数。",
    "— use it now to restore 100%.": "——立即使用以恢复至 100%。",
    "back to 100% using your": "恢复至 100%，本次将使用您的",
    "remaining afterwards.": "剩余。",
    "Computer app access": "电脑应用访问权限",
    "Computer use: app permissions": "桌面控制：应用权限",
    "Device Control and Data Access": "设备控制与数据访问",
    "Apps set to Always can be used in the background without asking; the agent still asks before deleting or sending. Terminals, code editors, password managers and system settings are always blocked.": "设为“始终允许”的应用可在后台无需询问直接使用；但在删除或发送内容前智能体仍会请求确认。终端、代码编辑器、密码管理器与系统设置始终处于阻止状态。",
    "No apps are set to Always or Never. Choose one when the agent asks to control an app.": "尚无应用设为“始终允许”或“永不允许”。当智能体请求控制某个应用时可进行选择。",
    "Revoke all Always": "撤销全部“始终允许”",
    "App permissions are unavailable right now.": "当前无法获取应用权限设置。",
    "App permissions were reset: every app asks again.": "应用权限已重置：所有应用将重新询问授权。",
    "Always isn't available for this app.": "此应用不支持“始终允许”。",
    "Always isn't available for this app. Allow it for this task or conversation instead.": "此应用不支持“始终允许”，请改为仅在当前任务或当前对话中允许。",
    "Always isn't offered for": "不支持设置“始终允许”：",
    ": it can reach your messages, files or the web.": "——它可访问您的消息、文件或网络。",
    "This app is blocked for computer use.": "此应用已被禁止用于桌面控制。",
    "Too many apps are set. Remove one first.": "已配置的应用数量达到上限，请先移除一个。",
    "Checking app identity…": "正在校验应用身份…",
    "App identity check is taking longer than expected": "应用身份校验耗时超出预期",
    "Could not verify app identity": "无法校验应用身份",
    "Waiting for app identity verification": "正在等待应用身份校验",
    "Waiting for computer app access approval": "正在等待电脑应用访问授权",
    "Waiting for you to approve computer app access": "正在等待您批准电脑应用访问权限",
    "Waiting for you to confirm a sensitive action": "正在等待您确认敏感操作",
    "Waiting to confirm a sensitive action": "正在等待确认敏感操作",
    "Sensitive action": "敏感操作",
    "Sensitive action confirmation": "敏感操作确认",
    "Confirm sensitive action": "确认敏感操作",
    "A sensitive action is waiting.": "有一项敏感操作正在等待确认。",
    "Confirm before the agent continues": "请先确认，智能体才会继续",
    "Open to review and confirm": "打开以审查并确认",
    "Open to review and confirm before the agent continues.": "打开以审查并确认，智能体才会继续执行。",
    "Loading what the agent wants to do…": "正在加载智能体请求执行的操作…",
    "Agent's description (not verified)": "智能体提供的说明（未经校验）",
    "Approve isn’t available for this action.": "此操作不支持直接批准。",
    "Approve isn’t available: there is no screenshot of the target.": "无法直接批准：缺少目标界面的截图。",
    "Approve isn’t available: type this yourself.": "无法直接批准：请由您亲自输入。",
    "This action can't be approved here. Take over or deny.": "此处无法直接批准该操作，请亲自接管或拒绝。",
    "Already answered — nothing was performed.": "已处理该请求——未执行任何操作。",
    "Choice already saved": "选择已保存",
    "Saving your choice": "正在保存您的选择",
    "This request is no longer available.": "此请求已失效。",
    "Take control": "接管控制",
    "Take over myself": "由我亲自接管",
    "You’re in control": "由您接管中",
    "You're in control — the agent has stopped. Finish in": "由您接管中——智能体已停止。请在以下应用中完成操作：",
    ", then message the agent if you want it to continue.": "，如需智能体继续执行请再发消息。",
    "Control went back to the agent: no input for two minutes.": "控制权已交还智能体：超过两分钟无输入。",
    "Control went back to the agent: the time limit was reached.": "控制权已交还智能体：已达到时间上限。",
    "Controlled elsewhere": "正在他处控制",
    "Someone else is controlling this tab.": "有其他会话正在控制此标签页。",
    "Agent paused — interact directly with the browser tab, then click Resume when done.": "智能体已暂停——您可直接操作浏览器标签页，完成后点击“恢复”。",
    "Click again in the app.": "请在应用内再次点击。",
    "Click in this window, then choose again.": "请先点击此窗口，再重新选择。",
    "Click the button in this window to choose.": "请点击此窗口中的按钮进行选择。",
    "Take a moment to read the request, then choose again.": "请稍作阅读确认请求内容后再重新选择。",
    "Take a moment to review, then try again.": "请稍作审查后再重试。",
    "Choose again.": "请重新选择。",
    "Text to send": "待发送文本",
    "Text to type": "待输入文本",
    "· verified": "· 已验证",
    "· identity not verified": "· 身份未验证",
    "Trust": "信任",
    "Trusted": "已信任",
    "Trusted (inherited)": "已信任（继承）",
    "Not trusted": "未信任",
    "Untrust": "取消信任",
    "Untrusted folders": "未受信任的文件夹",
    "Stay restricted": "保持受限模式",
    "This project is in Restricted Mode": "此项目正处于受限模式",
    "This project is in Restricted Mode because it contains an untrusted folder. Customizations from this project (MCP servers, hooks, agents, plugins, environment variables) are blocked until all of its folders are trusted.": "由于包含未受信任的文件夹，此项目当前处于受限模式。在信任所有相关文件夹前，项目内的自定义配置（MCP 服务器、钩子、智能体、插件、环境变量）将被阻止加载。",
    "Trusting a folder also allows customizations in its parent folders, up to the root of its repository.": "信任某文件夹也会一并允许其父目录（直至仓库根目录）中的自定义配置。",
    "Trusting applies from your next message.": "信任设置将在您发送下一条消息时生效。",
    "Workspace Trust is off": "工作区信任已关闭",
    "Workspace Trust is not available": "工作区信任不可用",
    "Couldn't trust these folders. Try again.": "无法信任这些文件夹，请重试。",
    "Couldn't trust this folder.": "无法信任此文件夹。",
    "Couldn't trust this project. Try again.": "无法信任此项目，请重试。",
    "Couldn't untrust this folder.": "无法取消信任此文件夹。",
    "Personal Agents": "个人智能体",
    "Personal Agents Data": "个人智能体数据",
    "Personal Agents Options": "个人智能体选项",
    "Team Agents": "团队智能体",
    "Team Agents Data": "团队智能体数据",
    "Team Agents Options": "团队智能体选项",
    "Available Locally": "本地可用",
    "Available in Remote": "远程可用",
    "Available in a moment": "稍后可用",
    "Available in new conversations": "将在新对话中生效",
    "Added customizations are available in new conversations": "已添加的自定义项将在新对话中生效",
    "Import": "导入",
    "Upload": "上传",
    "Uploading...": "正在上传...",
    "Upload to Remote": "上传至远程",
    "Replace Skill": "替换技能",
    "A personal skill named": "已存在名为",
    "already exists. Replace it with the selected folder?": "的个人技能。是否用所选文件夹将其替换？",
    "Compressed skill archive exceeds the 2 MiB upload limit.": "压缩后的技能包超过 2 MiB 上传上限。",
    "Selected folder is empty.": "所选文件夹为空。",
    "Local skill upload is not available.": "本地技能上传不可用。",
    "Skill upload is not available.": "技能上传不可用。",
    "Remote skill deletion is not available.": "远程技能删除不可用。",
    "Failed to check existing skills.": "检查现有技能失败。",
    "Failed to delete remote skill.": "删除远程技能失败。",
    "Failed to open folder picker.": "无法打开文件夹选择器。",
    "Failed to read skill folder.": "读取技能文件夹失败。",
    "Failed to upload skill.": "上传技能失败。",
    "Failed to upload skills.": "批量上传技能失败。",
    "This removes it from your config directory.": "此操作会将其从配置目录中移除。",
    "New conversation each run": "每次运行新建对话",
    "Same conversation each run": "每次运行沿用同一对话",
    "· Same conversation": "· 沿用同一对话",
    "Each run continues this automation’s latest unarchived conversation, or starts one if there is none.": "每次运行将续接该自动化任务最近一条未归档对话；若无则会新建一条对话。",
    "Connect an account so the agent can run automations while you're offline.": "连接账户，以便智能体在您离线时也能运行自动化任务。",
    "Runs in": "运行于",
    "on this computer": "在本机",
    "in the same conversation": "在同一对话中",
    "Branch switching is not supported for Remote Control projects": "远程控制项目暂不支持切换分支",
    "Its conversations appear when it reconnects.": "重新连接后将显示其对话记录。",
    "You can open its conversations when it reconnects.": "重新连接后即可打开其对话记录。",
    "The models of this machine are still loading.": "此设备的可用模型仍在加载中。",
    "Compacted since the last response; counts update after the next one.": "自上次回复后已压缩；计数将在下次回复后更新。",
    "Good voice call": "通话体验良好",
    "Bad voice call": "通话体验不佳",
    "Rate call": "评价本次通话",
    "Additional voice call feedback": "补充语音通话反馈",
    "What did you like about this call? (optional)": "您对本次通话最满意哪些方面？（可选）",
    "What did you like? Select any that apply (optional).": "哪些方面令您满意？可多选（可选）。",
    "What was off? Select any that apply (optional).": "遇到了哪些问题？可多选（可选）。",
    "Tell us anything else here (optional)": "欢迎在此补充其他建议（可选）",
    "Thanks for the feedback": "感谢您的反馈",
    "Fast replies": "回复迅速",
    "Natural voice": "语音自然",
    "Understood me": "准确理解意图",
    "Got it done": "顺利完成任务",
    "Accurate": "回答准确",
    "Clear answers": "回答清晰",
    "Cut me off": "打断我说话",
    "Misheard me": "语音识别有误",
    "Didn't do it": "未完成预期操作",
    "Made things up": "存在编造内容",
    "Call dropped": "通话意外中断",
    "Too slow": "响应偏慢",
    "Too wordy": "回复过于冗长",
    "Voice dictation error": "语音听写出错",
    "Dismiss voice dictation error": "关闭语音听写错误提示",
    "Voice dictation failed. Please try again.": "语音听写失败，请重试。",
    "Voice dictation is temporarily busy or another session is active. Close other dictation sessions or try again in a moment.": "语音听写暂时繁忙或已有其他会话运行中，请关闭其他听写会话或稍后重试。",
    "Voice dictation is unavailable right now. Check your permissions or try again later.": "当前无法使用语音听写，请检查权限或稍后再试。",
    "Voice dictation lost connection. Check your network and try again.": "语音听写连接已断开，请检查网络后重试。",
    "Voice dictation timed out. Please try again.": "语音听写超时，请重试。",
    "Could not access your microphone. Make sure no other app is using it and try again.": "无法访问您的麦克风，请确保没有其他应用占用后重试。",
    "No microphone was found. Connect or enable an audio input device and try again.": "未检测到麦克风，请连接或启用音频输入设备后重试。",
    "Permission was denied. Allow microphone access in your browser or system settings and try again.": "麦克风权限被拒绝，请在浏览器或系统设置中允许访问后重试。",
    "Your sign-in session expired. Sign in again to use voice dictation.": "您的登录会话已过期，请重新登录以使用语音听写。",
    "Use /feedback on its own to open the feedback form": "请单独输入 /feedback 以打开反馈表单",
    "Send feedback or report a problem.": "发送反馈或报告问题。",
    "Send feedback with your account": "使用您的账户提交反馈",
    "Feedback is not available here": "此处暂不支持提交反馈",
    "Hide name and email": "隐藏姓名与邮箱",
    "Hide your name, email, and profile photo from the greeting, settings, and feedback screens.": "在欢迎页、设置与反馈界面中隐藏您的姓名、邮箱及头像。",
    "Seasonal touches": "节日氛围特效",
    "Hide Seasonal Touches": "隐藏节日氛围特效",
    "Hide snow": "隐藏飘雪",
    "Small holiday details through Jan 1": "持续至 1 月 1 日的节日小彩蛋",
    "Already turned on": "已开启",
    "Quick switch": "快速切换",
    "Never used": "从未使用",
    "Action": "操作",
    "Site": "站点",
    "Purchase": "购买",
    "Queued": "已排队",
    "Hidden": "已隐藏",
    "Skip (Esc), Skip All (Ctrl+Esc)": "跳过（Esc），全部跳过（Ctrl+Esc）",
    "Couldn't save this change. Try again.": "无法保存此更改，请重试。",
    "Couldn't save this choice. Choose an option below instead.": "无法保存此选择，请改选下方选项。",
    "Send after the current tool call.": "在当前工具调用结束后发送。",
    "Delivered to agent": "已送达智能体",
    "Queued for delivery to the agent": "已排队等待送达智能体",
    "Message delivery failed": "消息发送失败",
    "Browsing…": "正在浏览…",
    "Finalizing…": "正在收尾…",
    "Retrying…": "正在重试…",
    "Starting the browser…": "正在启动浏览器…",
    "The page shows here once the agent opens one.": "智能体打开网页后将在此处显示。",
    "The tab was closed.": "该标签页已关闭。",
    "The browser session restarted; earlier tabs were closed.": "浏览器会话已重启，先前的标签页均已关闭。",
    "The browser was restarted. Pages that were open, text typed into them and sign-ins from before are gone.": "浏览器已重启，先前打开的页面、输入的内容及登录状态均已清除。",
    "Browser tools are disabled in the Gemini app.": "Gemini 应用中已禁用浏览器工具。",
    "Browser tools are not available in the Gemini app.": "Gemini 应用暂不支持浏览器工具。",
    "Live browser WebSocket closed before opening": "实时浏览器 WebSocket 在建立前已关闭",
    "Live browser WebSocket connection error": "实时浏览器 WebSocket 连接出错",
    "Live browser WebSocket connection timed out": "实时浏览器 WebSocket 连接超时",
    "Live browser request timed out": "实时浏览器请求超时",
    "The MCP App view crashed": "MCP 应用视图已崩溃",
    "The MCP App view did not load in time": "MCP 应用视图加载超时",
    "The MCP App view failed to load": "MCP 应用视图加载失败",
    "Could not load plugin panels": "无法加载插件面板",
    "Could not load plugin panels.": "无法加载插件面板。",
    "Could not load the plugin panel.": "无法加载该插件面板。",
    "Could not start the plugin panel.": "无法启动该插件面板。",
    "Plugin panel is stopped.": "插件面板已停止。",
    "Plugin panel is unavailable.": "插件面板不可用。",
    "Plugin configuration is missing a server URL variable.": "插件配置缺少服务器 URL 变量。",
    "Server URL must be an HTTPS URL": "服务器 URL 必须为 HTTPS 地址",
    "If your server requires an OAuth redirect URI, register:": "如果您的服务器需要配置 OAuth 重定向 URI，请注册：",
    "Copy OAuth redirect URI": "复制 OAuth 重定向 URI",
    "Continue to Sign In": "继续登录",
    "Open sign-in page": "打开登录页面",
    "Sign in directly on Google.": "直接通过 Google 登录。",
    "Failed to start sign-in": "无法启动登录流程",
    "Your sign-in page was opened in a new browser tab. If your browser blocked the popup, open it directly below.": "登录页面已在新浏览器标签页中打开；若浏览器拦截了弹窗，请点击下方直接打开。",
    "Failed to save configuration": "保存配置失败",
    "At least one host is required (comma-separated). Leaving this empty does not allow all hosts.": "至少需要填写一个主机名（英文逗号分隔）；留空不代表允许所有主机。",
    "Placeholder env var": "占位环境变量",
    "Placeholder env var is required.": "请填写占位环境变量。",
    "Never exposed inside your environment. Injected by the proxy only on requests to allowed hosts.": "绝不会暴露在运行环境内，仅在向允许的主机发起请求时由代理自动注入。",
    "Never exposed inside your environment. The proxy injects this secret only on requests to allowed hosts.": "绝不会暴露在运行环境内，代理仅在向允许的主机发起请求时注入此密钥。",
    "Your environment gets a fake placeholder value under this name. The proxy swaps in the real secret only on requests to allowed hosts.": "运行环境中仅可见该名称对应的虚拟占位值，代理只会在向允许的主机发起请求时替换为真实密钥。",
    "This conversation isn't available here right now.": "此对话目前无法在此处打开。",
    "The conversation is read-only": "此对话为只读状态",
    "The conversation takes no message": "此对话不接受新消息",
    "Most relevant first": "按相关性优先",
    "Fewer than 1,000 users": "少于 1,000 名用户",
    "Navigation stack": "导航栈",
    "No active view session": "当前没有活动视图会话",
    "View session closed": "视图会话已关闭",
    "Sandbox bridge token expired": "沙盒桥接令牌已过期",
    "Choose sites to sign into using your Chrome sessions. Nothing is selected until you choose it.": "选择要使用 Chrome 会话登录的站点。在您勾选之前不会选中任何站点。",
    "Browser File Downloads": "浏览器文件下载",
    "Allowed Domains": "允许的域名",
    "Approve isn't available: type this yourself.": "无法直接批准：请由您亲自输入。",
    "Approve isn't available for this action.": "无法直接批准此操作。",
    "Approve isn't available: there is no screenshot of the target.": "无法直接批准：缺少目标界面的截图。",
    "Deny & Stop": "拒绝并停止",
    "Verified": "已验证",
    "Stopping…": "正在停止…",
    "You have a banked reset": "您有可用的备用重置",
    "Copied version details": "已复制版本详情",
    "Replace": "替换",
    "Skill folder name cannot be empty.": "技能文件夹名称不能为空。",
    "This removes it from your remote personal skills.": "这会将其从您的远程个人技能中移除。",
    "Re-upload the folder if you want it back.": "如需恢复，请重新上传该文件夹。",
    "Each run continues this automation's latest unarchived conversation, or starts one if there is none.": "每次运行都会继续此自动化最近一次未归档的对话；若无可用对话则新建一个。",
    "Change conversation": "更改对话模式",
    "Could not load the app view:": "无法加载应用视图：",
    "Sign in to an app once and your agent can use it on any device. Newly connected apps are available in new conversations. Open an app to see the account it uses or to disconnect it.": "只需登录应用一次，您的智能体即可在任意设备上使用。新连接的应用将在新对话中生效。打开应用即可查看其关联账户或断开连接。",
    "Pick one of these themes under Preset in Settings > Appearance.": "可在“设置 > 外观”的“预设”下选择以上任意主题。",
    "Not responding": "未响应",
    "Choose whether to be notified when the agent needs your attention or completes a task.": "选择是否在智能体需要你处理事项或完成任务时接收通知。",
    "Ready to review": "待审阅",
    "Finalizing...": "正在收尾...",
    "Failed to resolve permissions. Please try again.": "无法确定所需权限，请重试。",
    "Approximate; may start a few minutes later": "这是预计开始时间，实际可能晚几分钟",
    "No compatible devices found.": "未找到兼容设备。",
    "Failed to save configuration.": "保存配置失败。",
    "Your agent’s ability to execute commands is also controlled by enterprise security policies.": "智能体执行命令的权限还受企业安全策略控制。",
    "Audio clip": "音频片段",
    "Upload failed": "上传失败",
    "Waiting on you": "等待你处理",
    "No conversation": "无关联对话",
    "No mic audio detected": "未检测到麦克风声音",
    "Using system default microphone": "正在使用系统默认麦克风",
    "Microphone didn't respond.": "麦克风无响应。",
    "Switch to default text direction": "切换为默认文字方向",
    "Switch to RTL text direction": "切换为从右到左文字方向",
    "PDF attachment": "PDF 附件",
    "CSV spreadsheet attachment": "CSV 表格附件",
    "JSON attachment": "JSON 附件",
    "Markdown attachment": "Markdown 附件",
    "Request failed": "请求失败",
    "Rate limited": "请求频率受限",
    "Configuration saved successfully!": "配置已保存！",
    "No folder selected": "未选择文件夹",
    "Failed to add plugin. Please try again.": "添加插件失败，请重试。",
    "Failed to delete plugin. Please try again.": "删除插件失败，请重试。",
    "Failed to delete skill. Please try again.": "删除技能失败，请重试。",
    "No shared path provided": "未提供共享路径",
    "Cannot start best-of-N mode while the agent is running": "智能体运行期间无法启动 Best-of-N 模式",
    "Cannot start best-of-N mode: some subagents are still running.": "部分子智能体仍在运行，暂时无法启动 Best-of-N 模式。",
    "Cannot start best-of-N mode: background tasks are still running.": "后台任务仍在运行，暂时无法启动 Best-of-N 模式。",
    "Loading connectors…": "正在加载连接器…",
    "No connectors available in this project": "此项目暂无可用连接器",
    "Electron (Gemini App, Browser Enabled)": "Electron（Gemini 应用，已启用浏览器）",
    "Browser tools are not available in this session.": "当前会话无法使用浏览器工具。",
    "No command.": "未设置命令。",
    "The browser view is not available for this conversation": "此对话无法使用浏览器视图",
    "The environment is not running": "环境未运行",
    "The browser has not started yet": "浏览器尚未启动",
    "Update required": "需要更新",
    "Failed to start plugin panel.": "插件面板启动失败。",
    "Falcon MCP server URL": "Falcon MCP 服务器地址（URL）",
    "Your CrowdStrike Falcon MCP server URL": "填写你的 CrowdStrike Falcon MCP 服务器地址",
    "Appearance › Chat Layout": "外观 › 对话布局",
    "General › Input Box": "通用 › 输入框",
    "General › Best of N": "通用 › Best of N 策略配置",
    "Browser › Built-in Browser": "浏览器 › 内置浏览器",
    "Browser › Browser Subagent": "浏览器 › 浏览器子智能体",
    "Models › Model Credits": "模型 › AI 点数",
    "Customizations › Default Customizations": "自定义 › 默认自定义项",
    "Customizations › Customize Global Skills": "自定义 › 自定义全局技能",
    "Customizations › Custom Agents": "自定义 › 自定义智能体",
    "Customizations › MCP Servers": "自定义 › MCP 服务器",
    "Models › API Keys": "模型 › API 密钥",
    "Forked conversation ready": "派生的对话已就绪",
    "Original conversation was deleted": "原对话已被删除",
    "The conversation this was forked from is no longer available.": "派生此对话的原对话已不可用。",
    "Moved conversation up": "已将对话上移",
    "Moved conversation down": "已将对话下移",
    "For Turn": "对应轮次",
    "· Offline": "· 离线",
    "Run commands in sandbox; ask before sensitive operations.": "在沙盒中运行命令；执行敏感操作前询问。",
    "This workspace overrides your global permission settings.": "此工作区将覆盖您的全局权限设置。",
    "This project overrides your global permission settings.": "此项目将覆盖您的全局权限设置。",
    "Inherits your Global Permissions when working in these conversations.": "在这些对话中工作时继承您的全局权限。",
    "The selected workspace can't be found. Pick another workspace from the workspace selector to send.": "找不到所选工作区。请从工作区选择器中另选一个工作区后再发送。",
    "The selected project can't be found. Pick another project from the project selector to send.": "找不到所选项目。请从项目选择器中另选一个项目后再发送。",
    "The selected workspace can't be found. Switch locations to send.": "找不到所选工作区。请切换位置后再发送。",
    "The selected project can't be found. Switch locations to send.": "找不到所选项目。请切换位置后再发送。",
    "Google3 projects are deprecated": "Google3 项目已弃用",
    "Previous chats live under a deprecated Google3 Project": "此前的对话位于已弃用的 Google3 项目下",
    "A workspace with this name already exists.": "已存在同名工作区。",
    "Manage workspace resources, agent settings, and permissions.": "管理工作区资源、智能体设置和权限。",
    "This workspace isn't available here right now.": "此工作区当前在此处不可用。",
    "This project isn't available here right now.": "此项目当前在此处不可用。",
    "No workspaces found. Switch locations to continue.": "未找到工作区。请切换位置以继续。",
    "No projects found. Switch locations to continue.": "未找到项目。请切换位置以继续。",
    "Cancel (⌃C)": "取消 (⌃C)",
    "Type to search settings": "输入关键词搜索设置",
    "Your plan (ADC)": "您的方案（ADC）",
    "Dictation": "语音听写",
    "Agent emotes": "智能体动态表情",
    "Play hover and status emotes on agent avatars": "在智能体头像上播放悬停与状态动态表情",
    "Guided model selection": "引导式模型选择",
    "Use each model's recommended thinking level. Turn off to choose thinking levels manually.": "使用各模型推荐的思考级别。关闭后可手动选择思考级别。",
    "Give each Best of N fork its own clone of your Git repository instead of a copy-on-write overlay. Each fork is then a real repository, so commits it makes are kept when you choose it as the winner. Forks take longer to create, and the wait grows with the size of your repository.": "为每个 Best of N 派生方案创建独立的 Git 仓库克隆，而非写时复制覆盖层。这样每个派生都是真实仓库，选定胜出方案时将保留其提交记录。创建派生会耗时更长，且等待时间会随仓库体积增加。",
    "Agent Access": "智能体访问",
    "Reset": "重置",
    "Relaunch": "重新启动",
    "Relaunching...": "正在重新启动...",
    "5-hour usage limit reached": "已达到 5 小时用量上限",
    "Organization prepaid AI credits are empty": "组织预付 AI 点数已用尽",
    "Your organization is out of prepaid credits. Add credits or ask your admin to continue.": "您的组织预付 AI 点数已用尽。请补充点数或联系管理员以继续。",
    "Your organization is out of prepaid credits. Add credits or ask your admin to continue. Learn more": "您的组织预付 AI 点数已用尽。请补充点数或联系管理员以继续。了解更多",
    "Pay-as-you-go usage is not enabled": "未启用按量付费",
    "Pay-as-you-go usage is not enabled for your organization. Turn on pay-as-you-go billing or ask your admin to continue.": "您的组织未启用按量付费。请开启按量计费或联系管理员以继续。",
    "Pay-as-you-go usage is not enabled for your organization. Turn on pay-as-you-go billing or ask your admin to continue. Learn more": "您的组织未启用按量付费。请开启按量计费或联系管理员以继续。了解更多",
    "Get more access": "获取更多额度",
    "Limited usage at no cost": "免费有限额度",
    "Limited usage, billed through Google One": "有限额度，通过 Google One 计费",
    "Higher usage limits, billed through Google One": "更高用量上限，通过 Google One 计费",
    "Higher usage limits": "更高用量上限",
    "Your plans": "您的方案",
    "I have a Gemini Enterprise plan or a Google Cloud project": "我拥有 Gemini Enterprise 方案或 Google Cloud 项目",
    "Use a Gemini Enterprise license purchased on your own Google Cloud project.": "使用在您自己的 Google Cloud 项目中购买的 Gemini Enterprise 许可。",
    "Gemini platform API": "Gemini 平台 API",
    "Pay only for the tokens you use, billed through Gemini platform API.": "仅按实际使用的 Token 付费，通过 Gemini 平台 API 计费。",
    "No plan found": "未找到方案",
    "No plan found for this account. Antigravity may not be set up or available for your organization yet.": "未找到此账户的可用方案。您的组织可能尚未配置或开通 Antigravity。",
    "Request access": "申请访问权限",
    "Get access through my organization": "通过我的组织获取访问权限",
    "Free tier conversations may be used to improve Google products and AI models, and may be reviewed by people. Avoid sharing confidential information.": "免费版对话可能会用于改进 Google 产品和 AI 模型，并可能由人工审阅。请避免分享机密信息。",
    "Free tier conversations may be used to improve Google products and AI models, and may be reviewed by people. Avoid sharing confidential information. Learn more": "免费版对话可能会用于改进 Google 产品和 AI 模型，并可能由人工审阅。请避免分享机密信息。了解更多",
    "Loading plans...": "正在加载方案...",
    "Pay-as-you-go selection is not configured.": "尚未配置按量付费选项。",
    "Plan selection is not configured.": "尚未配置方案选择功能。",
    "Enterprise Gateway": "企业网关",
    "Open Desktop Hub window required": "需要打开桌面中心窗口",
    "Open a Desktop Hub window on your host machine to stream and control built-in browser tabs.": "请在主机上打开一个桌面中心窗口，以串流并控制内置浏览器标签页。",
    "Streamed browser viewport": "串流浏览器视口",
    "This page is taking longer than expected to load, or it may be blocking embedded views (via X-Frame-Options or CSP). We'll keep waiting, or you can open it directly in a new tab.": "此页面加载时间超出预期，或者可能禁止了嵌入视图（通过 X-Frame-Options 或 CSP）。我们会继续等待，您也可以直接在新标签页中打开。",
    "\"Allow remote debugging for this browser instance\"": "“允许对此浏览器实例进行远程调试”",
    "This chat's environment is paused. Open a new terminal to resume it.": "此对话的环境已暂停。请打开一个新终端以恢复。",
    "Connection lost. Reload to reconnect.": "连接已断开。请重新加载以重连。",
    "Connection lost. Reconnecting...": "连接已断开。正在重新连接...",
    "Best of N is not supported on Remote Control conversations.": "远程控制对话不支持 Best of N。",
    "Starting conversations is not supported for this conversation": "此对话不支持发起新对话",
    "Enter [user@]host[:port], or pick a host from your SSH config. Then create the project in its window.": "输入 [user@]host[:port]，或从 SSH 配置中选择主机，然后在该窗口中创建项目。",
    "Microphone access for this SSH host was denied. Quit and reopen the app to be asked again.": "此 SSH 主机的麦克风访问权限已被拒绝。请退出并重新打开应用以再次请求授权。",
    "Microphone access for this SSH host wasn't allowed.": "未允许此 SSH 主机的麦克风访问权限。",
    "Use this form if you cannot connect to Remote Control. If your instance is already connected and you are experiencing issues in the browser, report directly from the Remote Control web page so that relevant logs are included. Some helpful information includes:": "如果您无法连接到远程控制，请使用此表单。如果您的实例已连接但在浏览器中遇到问题，请直接从远程控制网页提交反馈，以便附带相关日志。有助于排查的信息包括：",
    "Add an optional message, ⏎ to submit comments": "添加可选说明，按 ⏎ 提交评论",
    "image for comment": "评论附图",
    "image for artifact level comment": "产物级评论附图",
    "Canvas · written by your Chief of Staff · display only": "画布 · 由您的总管智能体撰写 · 仅展示",
    "Canvas page · display only": "画布页面 · 仅展示",
    "Disable Word Wrap": "关闭自动换行",
    "Enable Word Wrap": "开启自动换行",
    "Could not start.": "无法启动。",
    "Runs": "运行记录",
    ", always on.": "，始终开启。",
    "Automation backlog": "自动化待办队列",
    "Enter automation name...": "输入自动化名称...",
    "An automation with this name already exists on this computer. Run it remotely, or go back and rename it.": "此计算机上已存在同名自动化。请改为远程运行，或返回并重命名。",
    "· This computer · Same conversation": "· 本机 · 同一对话",
    "· This computer": "· 本机",
    "narrow matched events by status, priority, or event details": "按状态、优先级或事件详情筛选匹配的事件",
    "Suggested plugin:": "推荐插件：",
    "Plugins are packaged collections of skills and MCPs to help the Agent work with Google developer products. You can always change your choices in Settings.": "插件是打包好的技能与 MCP 集合，可帮助智能体与 Google 开发者产品协同工作。您随时可以在设置中更改选择。",
    "Make default: this account": "设为默认：此账户",
    "Failed to write MCP config": "写入 MCP 配置失败",
    "by Google": "由 Google 提供",
    "Installing": "正在安装",
    "Loading app...": "正在加载应用...",
    ", from a plugin": "，来自插件",
    "Your MCP servers": "您的 MCP 服务器",
    "Server URL": "服务器 URL",
    "Authentication": "身份验证",
    "Sign in with OAuth": "使用 OAuth 登录",
    "Add a remote MCP server by URL to use its tools in your agents.": "通过 URL 添加远程 MCP 服务器，以便在智能体中使用其工具。",
    "This deletes the server from your plugins and signs you out of it.": "这会从您的插件中删除此服务器并退出其登录状态。",
    "This will remove it from your MCP configuration.": "这会将其从您的 MCP 配置中移除。",
    "· Not signed in": "· 未登录",
    "Aurora": "极光",
    "Ember": "余烬",
    "Ice": "冰霜",
    "Choose which agents to show in your sidebar.": "选择要在侧边栏中显示的智能体。",
    "Close new agents popover": "关闭新智能体浮窗",
    "Member": "成员",
    "1 new agent available": "有 1 个新智能体可用",
    "1 new team agent available": "有 1 个新团队智能体可用",
    "Added 1 team agent to sidebar": "已将 1 个团队智能体添加到侧边栏",
    "Hidden 1 team agent from sidebar": "已从侧边栏隐藏 1 个团队智能体",
    "Mentioned": "被提及",
    "Unread mention": "未读提及",
    "Copy text": "复制文本",
    "Quote in reply": "在回复中引用",
    "Not delivered": "未送达",
    "Waiting for agent": "正在等待智能体",
    "Loading models…": "正在加载模型…",
    "Attachment removed": "已移除附件",
    "Download failed · Retry": "下载失败 · 重试",
    "File is empty": "文件为空",
    "Exceeds 2 MiB text file limit": "超出 2 MiB 文本文件限制",
    "Exceeds 5 MiB limit": "超出 5 MiB 限制",
    "Description cannot contain control characters.": "描述不能包含控制字符。",
    "Description must be at most 48 characters.": "描述最多 48 个字符。",
    "Show 1 more linked artifact": "再显示 1 个关联产物",
    "1 more linked artifact": "另有 1 个关联产物",
    "Fold linked items": "收起关联项",
    "Show fewer linked artifacts": "收起关联产物",
    "Blocking you": "阻塞中",
    "Approval": "审批",
    "Questions for you": "待您回答的问题",
    "Question": "问题",
    "Mention": "提及",
    "Reviews": "审阅",
    "About": "关于",
    "Started": "已开始",
    "Possible matches in open threads · click to jump directly": "进行中的话题有疑似匹配 · 点击直接跳转",
    "Dismiss matching open threads": "关闭匹配话题提示",
    "Untitled thread": "未命名话题",
    "Loading open threads and recent activity...": "正在加载进行中的话题和近期动态...",
    "Reading candidate thread messages...": "正在读取候选话题消息...",
    "Ranking candidate threads...": "正在排序候选话题...",
    "Checking active workstreams and references...": "正在检查活跃工作流和引用...",
    "Checking open threads...": "正在检查进行中的话题...",
    "Dismiss routing error": "关闭路由错误",
    "Cancel routing check": "取消路由检查",
    "Could not send to selected thread": "无法发送到所选话题",
    "Retry send": "重试发送",
    "Could not create thread": "无法创建话题",
    "Could not check open threads": "无法检查进行中的话题",
    "Retry check": "重试检查",
    "Create & open thread": "创建并打开话题",
    "Existing thread match": "匹配到已有话题",
    "Existing thread found": "找到已有话题",
    "Cancel routing": "取消路由",
    "Route to this thread": "路由到此话题",
    "Create new instead": "改为新建话题",
    "Choose matching thread": "选择匹配的话题",
    "Multiple matching threads": "匹配到多个话题",
    "Route here": "路由至此",
    "Create new thread instead": "改为创建新话题",
    "Failed to start thread.": "发起话题失败。",
    "Failed to check open threads.": "检查进行中的话题失败。",
    "Failed to route message to thread.": "将消息路由到话题失败。",
    "Opening message must be at most 16 KiB.": "首条消息不能超过 16 KiB。",
    "Thread creation is currently unavailable.": "当前无法创建话题。",
    "Remove bookmark": "移除书签",
    "Bookmark thread": "收藏话题",
    "Shared": "共享",
    "Private": "私密",
    "Everyone in this project sees this": "此项目中的所有人均可见",
    "Only you see this": "仅您自己可见",
    "Start a new thread": "发起新话题",
    "Start thread": "发起话题",
    "Start a new thread…": "发起新话题…",
    "Expand 1 earlier update": "展开 1 条更早更新",
    "1 linked item": "1 个关联项",
    "Computer Use": "桌面控制",
    "Control which apps the agent can use without asking. Terminals, code editors, password managers, and System Settings are always blocked.": "控制智能体无需询问即可使用的应用。终端、代码编辑器、密码管理器和系统设置始终被禁止。",
    "App permissions were reset. Every app asks again.": "应用权限已重置，所有应用都将重新询问。",
    "No saved app permissions.": "暂无已保存的应用权限。",
    "Computer access ready": "桌面控制权限已就绪",
    "Computer access required": "需要桌面控制权限",
    "Computer access granted.": "已授予桌面控制权限。",
    "The app needs both permissions to use your computer.": "应用需要以上两项权限才能控制您的电脑。",
    "Enable the app in System Settings, or drag it in.": "请在系统设置中启用此应用，或将其拖入列表中。",
    "Add the app in System Settings and enable it.": "请在系统设置中添加此应用并启用。",
    "Relaunch the app to apply Screen Recording.": "请重新启动应用以使屏幕录制权限生效。",
    "Window hidden for privacy": "为保护隐私已隐藏窗口",
    "A password or secure field is on screen": "屏幕上检测到密码或安全输入框",
    "This app is excluded from computer view": "此应用已被排除在桌面视图之外",
    "This page is excluded from computer view": "此页面已被排除在桌面视图之外",
    "Window title matches a privacy rule": "窗口标题匹配隐私保护规则",
    "No active computer session": "当前无活跃的桌面控制会话",
    "Starting computer view…": "正在启动桌面视图…",
    "Could not connect to computer view": "无法连接到桌面视图",
    "Computer view is unavailable": "桌面视图不可用",
    "Screen is locked": "屏幕已锁定",
    "Computer is working": "桌面控制运行中",
    "Computer windows": "桌面窗口",
    "Dragging": "正在拖拽",
    "Selecting": "正在选择",
    "Scrolling": "正在滚动",
    "Use computer": "控制桌面",
    "Using computer": "正在控制桌面",
    "1 computer step": "1 个桌面操作步骤",
    "Computer steps": "桌面操作步骤",
    "Loading computer steps…": "正在加载桌面操作步骤…",
    "Starting computer…": "正在启动桌面控制…",
    "No computer steps recorded": "暂无桌面操作步骤记录",
    "Computer screenshot": "桌面截图",
    "Open computer screenshot": "打开桌面截图",
    "Focus app": "聚焦应用",
    "Capture window": "截取窗口",
    "Capture screen": "截取屏幕",
    "Double-click": "双击",
    "Right-click": "右键点击",
    "Move pointer": "移动光标",
    "Drag": "拖拽",
    "Type text": "输入文本",
    "Select option": "选择选项",
    "Press key": "按键",
    "Scroll up": "向上滚动",
    "Scroll down": "向下滚动",
    "Scroll left": "向左滚动",
    "Scroll right": "向右滚动",
    "Scroll": "滚动",
    "Wait": "等待",
    "Access app": "访问应用",
    "Confirmation": "操作确认",
    "Confirmation required": "需要确认",
    "Verifying action…": "正在验证操作…",
    "I’ll enter it": "由我来输入",
    "I'll enter it": "由我来输入",
    "Unverified": "未验证",
    "Target preview in app": "应用内目标预览",
    "Enter credentials directly in the app, then reply in chat.": "请直接在应用中输入凭据，然后回到对话回复。",
    "This action can’t be allowed.": "无法批准此操作。",
    "This action can't be allowed.": "无法批准此操作。",
    "Target preview unavailable. This action can’t be allowed.": "无法预览操作目标，因此无法批准此操作。",
    "Target preview unavailable. This action can't be allowed.": "无法预览操作目标，因此无法批准此操作。",
    "Snooze": "稍后提醒",
    "Snoozed": "已设稍后提醒",
    "Snooze conversation": "稍后提醒此对话",
    "Wake now": "立即唤醒",
    "In 1 hour": "1 小时后",
    "In 3 hours": "3 小时后",
    "Tomorrow": "明天",
    "Next week": "下周",
    "Mon 9:00 AM": "周一上午 9:00",
    "Waking in 1 hour.": "1 小时后唤醒。",
    "Waking in 3 hours.": "3 小时后唤醒。",
    "Conversation snoozed": "已为此对话设置稍后提醒",
    "Unmute Antigravity": "取消静音 Antigravity",
    "Mute Antigravity": "静音 Antigravity",
    "Unmute Jetski": "取消静音 Jetski",
    "Mute Jetski": "静音 Jetski",
    "Choose Jetski's Voice": "选择 Jetski 语音",
    "No mic audio detected. Switch mic": "未检测到麦克风音频。切换麦克风",
    "No mic audio detected. Switch microphone.": "未检测到麦克风音频。请切换麦克风。",
    "Failed to execute notebook": "执行 Notebook 失败",
    "Executing notebook": "正在执行 Notebook",
    "Executed notebook": "已执行 Notebook",
    "Failed to execute notebook cells": "执行 Notebook 单元格失败",
    "Executing notebook cells": "正在执行 Notebook 单元格",
    "Executed notebook cells": "已执行 Notebook 单元格",
    "Workspace > Restore to Snapshot": "工作区 > 恢复到快照",
    "Captured DOM tree for": "已捕获 DOM 树：",
    "Read resource:": "读取资源：",
    "List resources:": "列出资源：",
    "Reading terminal:": "正在读取终端：",
    "Read terminal:": "已读取终端：",
    "Clicking element in Browser": "正在浏览器中点击元素",
    "Clicked element in Browser": "已在浏览器中点击元素",
    "Checkpoint (Intent Only)": "检查点（仅意图）",
    "Messaging": "正在发送消息",
    "Messaged": "已发送消息",
    "From workflow": "来自工作流",
    "This site’s server IP address could not be found.": "找不到此网站的服务器 IP 地址。",
    "This site's server IP address could not be found.": "找不到此网站的服务器 IP 地址。",
    "This site refused to connect.": "此网站拒绝了连接请求。",
    "This site took too long to respond.": "此网站响应时间过长。",
    "Check if there is a typo in the address, or open the page in your external browser.": "请检查网址是否输入有误，或在外部浏览器中打开此页面。",
    "The server could not find the requested page.": "服务器找不到请求的页面。",
    "The server is currently unable to handle this request.": "服务器当前无法处理此请求。",
    "Proceed to this site (unsafe)": "继续访问此网站（不安全）",
    "This page wants to connect to a HID device": "此页面请求连接 HID 设备",
    "This page wants to connect to a USB device": "此页面请求连接 USB 设备",
    "This page wants to connect to a serial port": "此页面请求连接串口设备",
    "An embedded page on this page wants to connect to a HID device": "此页面上的嵌入页面请求连接 HID 设备",
    "An embedded page on this page wants to connect to a USB device": "此页面上的嵌入页面请求连接 USB 设备",
    "An embedded page on this page wants to connect to a serial port": "此页面上的嵌入页面请求连接串口设备",
    "Type a message or attach a file to send": "输入消息或附加文件后发送",
    "Dismiss attachment error": "关闭附件错误",
    "Total media size exceeds 20MB limit": "媒体总大小超出 20MB 限制",
    "Folder is larger than 20MB": "文件夹大小超过 20MB",
    "Before image": "变更前图片",
    "After image": "变更后图片",
    "Couldn't pin conversation": "无法置顶对话",
    "Couldn't unpin conversation": "无法取消置顶对话",
    "Couldn't archive conversation": "无法归档对话",
    "Couldn't restore conversation": "无法恢复对话",
    "Couldn't mark as unread conversation": "无法将对话标为未读",
    "Couldn't move conversation": "无法移动对话",
    "Couldn't set permissions for conversation": "无法设置对话权限",
    "Couldn't rename conversation": "无法重命名对话",
    "Couldn't delete conversation": "无法删除对话",
    "Couldn't stop conversation": "无法停止对话",
    "Couldn't respond to conversation": "无法回复对话",
    "Couldn't revert conversation": "无法回退对话",
    "Failed to pin conversation": "置顶对话失败",
    "Failed to unpin conversation": "取消置顶对话失败",
    "Failed to archive conversation": "归档对话失败",
    "Failed to restore conversation": "恢复对话失败",
    "Failed to mark as unread conversation": "将对话标为未读失败",
    "Failed to move conversation": "移动对话失败",
    "Failed to set permissions for conversation": "设置对话权限失败",
    "Having trouble? Let us know": "遇到问题了吗？告诉我们",
    "A few things to know.": "使用前需要了解的几点说明。",
    "Google Doc · PRD": "Google 文档 · PRD",
    "Google Doc · Design Doc": "Google 文档 · 设计文档",
    "Google Sheet": "Google 表格",
    "Manage project resources, agent settings, and permissions.": "管理项目资源、智能体设置和权限。",
    "Manage workspace folders, agent settings, and permissions.": "管理工作区文件夹、智能体设置和权限。",
    "Manage workspace agent settings and permissions.": "管理工作区智能体设置和权限。",
    "Manage project agent settings and permissions.": "管理项目智能体设置和权限。",
    "A folder in this project could not be loaded because its location is invalid.": "此项目中有一个文件夹的位置无效，无法加载。",
    "Search workspace files": "搜索工作区文件",
    "Search workspace folders": "搜索工作区文件夹",
    "Conversation details unavailable": "无法显示对话详情",
    "Parent conversation ID is required to fork.": "派生对话需要原对话 ID。",
    "Add the app in System Settings and enable it. Already enabled? Remove and re-add the app.": "请在系统设置中添加此应用并启用。若已启用，请移除后重新添加。",
    "Enable the app in System Settings, or drag it in. Already enabled? Remove and re-add the app.": "请在系统设置中启用此应用，或将其拖入列表。若已启用，请移除后重新添加。",
    "Allow Gemini to notify you when the agent needs your attention or completes a task.": "智能体需要您处理事项或已完成任务时，允许 Gemini 通知您。",
    "No environment variables saved for this project yet.": "此项目尚未保存环境变量。",
    "Could not determine MCP config file path. Please check your home directory settings.": "无法确定 MCP 配置文件路径。请检查主目录设置。",
    "MCP server requires configuration parameters before it can be started.": "MCP 服务器需要先完成配置才能启动。",
    "Enter the required configuration values to install this MCP server.": "请输入安装此 MCP 服务器所需的配置值。",
    "Server did not return a valid authorization URL.": "服务器未返回有效的授权 URL。",
    "Failed to update permissions. Please try again.": "更新权限失败，请重试。",
    "Plugin permissions": "插件权限",
    "Remote Debugging Required": "需要启用远程调试",
    "To use browser tools, you need to enable remote debugging:": "要使用浏览器工具，请先启用远程调试：",
    "Enable browser agent": "启用浏览器智能体",
    "You have exhausted your capacity on this model.": "此模型当前的可用容量已用尽。",
    "You have exhausted your quota on this model.": "此模型的配额已用尽。",
    "Our servers are experiencing high traffic right now, please try again in a minute.": "服务器当前繁忙，请在一分钟后重试。",
    "Inspecting documentation, config, or issues...": "正在检查文档、配置或议题...",
    "Sign-in didn't finish. Try again.": "登录未完成，请重试。",
    "Please verify your account to continue using Antigravity.": "请验证账户以继续使用 Antigravity。",
    "Customize Shortcuts": "自定义快捷键",
    "Unknown Environment": "未知环境",
    "Mode": "模式",
    "Choose model": "选择模型",
    "Out of quota": "配额已用尽",
    "About thinking effort": "关于思考深度",
    "not available, opens in your browser": "暂不可用，将在浏览器中打开",
    "No models are enabled by your organization policy. Contact your administrator to allow models.": "您的组织策略未启用任何模型。请联系管理员允许使用模型。",
    "Banked resets vault": "备用配额重置库",
    "Open in Workspace": "在工作区中打开",
    "Watch live": "实时观看",
    "Browser is working": "浏览器正在运行",
    "No active browser session": "当前无活动浏览器会话",
    "Blocked or slow to embed. Open it in Workspace instead.": "嵌入受阻或加载缓慢。请改为在工作区中打开。",
    "Some sites block embedding (via X-Frame-Options or CSP) and will show a fallback message. Blocked-page detection is best-effort (based on a load timeout), so it may occasionally be wrong. Use \"Open in new tab\" if a page doesn't load.": "部分网站会阻止嵌入（通过 X-Frame-Options 或 CSP）并显示回退提示。受阻页面检测基于加载超时尽力判断，偶尔可能误报。若页面未加载，请使用“在新标签页中打开”。",
    "Local Chrome": "本地 Chrome",
    "Open any web app or dev server in an isolated browser tab shared with the agent.": "在与智能体共享的隔离浏览器标签页中打开任意 Web 应用或开发服务器。",
    "Open and control tabs from your own Chrome with your sign-ins, security key, and Split View.": "使用您自己的 Chrome 打开并控制标签页，保留您的登录态、安全密钥与分屏视图。",
    "Your Chrome tabs": "您的 Chrome 标签页",
    "Enter a URL above to open a tab here, attach an open tab from this window, or place it side-by-side with Split View.": "在上方输入 URL 以在此打开标签页、关联此窗口中已打开的标签页，或通过分屏视图并排显示。",
    "Browser is disabled by administrator": "管理员已禁用浏览器功能",
    "Pressing Space": "正在按下空格键",
    "Scrolling up": "正在向上滚动",
    "Scrolling left": "正在向左滚动",
    "Scrolling right": "正在向右滚动",
    "Web (desktop, remote agents, enterprise)": "网页版（桌面端、远程智能体、企业版）",
    "Web (desktop, remote agents, enterprise, PWA)": "网页版（桌面端、远程智能体、企业版、PWA）",
    "Web (mobile, remote agents, enterprise)": "网页版（移动端、远程智能体、企业版）",
    "Web (mobile, remote agents, enterprise, PWA)": "网页版（移动端、远程智能体、企业版、PWA）",
    "Extension (remote agents)": "扩展版（远程智能体）",
    "Extension (remote agents, enterprise)": "扩展版（远程智能体、企业版）",
    "Extension (Cider, remote agents)": "扩展版（Cider、远程智能体）",
    "Accept an invitation to add the project to your sidebar.": "接受邀请即可将该项目添加到您的侧边栏。",
    "Close project invitations popover": "关闭项目邀请弹窗",
    "Admin": "管理员",
    "Accept": "接受",
    "Declining…": "正在拒绝…",
    "Failed to accept invitation.": "接受邀请失败。",
    "Failed to decline invitation.": "拒绝邀请失败。",
    "Disabled by your organization": "已被您的组织禁用",
    "Hosted remote agents are disabled by your organization administrator.": "您的组织管理员已禁用托管远程智能体。",
    "This service is disabled by your organization administrator.": "您的组织管理员已禁用此服务。",
    "Unable to verify organization policy": "无法验证组织策略",
    "Hosted remote agents are temporarily unavailable because your organization policy could not be verified. Please try again.": "由于无法验证您的组织策略，托管远程智能体暂时不可用。请重试。",
    "Open the Swarm UI": "打开 Swarm 界面",
    "Shared team agent": "共享团队智能体",
    "Installed plugins sync across your desktop and remote sessions.": "已安装的插件将在桌面端与远程会话间自动同步。",
    "Added plugins are available on your next message and sync across your desktop and remote sessions.": "已添加的插件将在您的下一条消息中生效，并在桌面端与远程会话间同步。",
    "Added plugins are available in new conversations and sync across your desktop and remote sessions.": "已添加的插件将在新对话中生效，并在桌面端与远程会话间同步。",
    "Added customizations are available on your next message": "已添加的自定义配置将在您的下一条消息中生效",
    "Available on your next message": "将在您的下一条消息中生效",
    "Plugins are disabled by your organization. Built-in plugins remain active.": "您的组织已禁用插件。内置插件仍保持启用。",
    "The plugin marketplace is disabled by your organization.": "您的组织已禁用插件市场。",
    "Checking availability…": "正在检查可用性…",
    "Sign in to an app once and your agent can use it on any device. Newly connected apps are available on your next message. Open an app to see the account it uses or to disconnect it.": "只需登录一次应用，您的智能体即可在任意设备上使用。新连接的应用将在您的下一条消息中生效。打开应用即可查看所用账户或断开连接。",
    "Failed to load more plugins. Please try again.": "加载更多插件失败，请重试。",
    "Signed in to Gemini Enterprise": "已登录 Gemini 企业版",
    "Signed in with Google": "已使用 Google 账户登录",
    "You can close this tab and return to your IDE.": "您可以关闭此标签页并返回 IDE。",
    "Sending is currently disabled": "当前无法发送消息",
    "Remove attachments before sending": "发送前请先移除附件",
    "Type a message to send": "输入消息以发送",
    "Host microphone capture failed": "主机麦克风采集失败",
    "Daily voice dictation limit reached. Try again later.": "已达每日语音听写上限，请稍后再试。",
    "Audio transcription session timed out during rollover": "音频转录会话在切换期间超时",
    "Audio transcription stream backpressured": "音频转录数据流出现背压拥堵",
    "Audio transcription connection timed out before session was ready": "音频转录连接在会话就绪前超时",
    "Audio transcription timed out before session was ready": "音频转录在会话就绪前超时",
    "Insert emoji": "插入表情符号",
    "Pick an emoji": "选择表情符号",
    "Unable to load preview media.": "无法加载预览媒体。",
    "Folders cannot be attached": "无法附加文件夹",
    "Folder has more than 1000 files": "文件夹包含超过 1000 个文件",
    "Failed to send": "发送失败",
    "Failed to reorder queued messages": "重新排序排队消息失败",
    "Pending message cancelled": "已取消待发送消息",
    "Rewind to before": "回退至此前",
    "Rewind": "回退",
    "Side question message": "侧边提问消息",
    "Ask a side question": "发起侧边提问",
    "in a terminal": "于终端中",
    "to exit": "退出",
    "Resolve / Return to Inbox": "解决 / 返回收件箱",
    "Conversations (Archived)": "对话（已归档）",
    "Workspaces (Archived)": "工作区（已归档）",
    "Projects (Archived)": "项目（已归档）",
    "Workspace archived": "工作区已归档",
    "Project archived": "项目已归档",
    "Failed to archive workspace": "归档工作区失败",
    "Failed to archive project": "归档项目失败",
    "Select ABFS Workspace (Beta)": "选择 ABFS 工作区（测试版）",
    "Create ABFS Workspace (Beta)": "创建 ABFS 工作区（测试版）",
    "ABFS Workspace (Beta)": "ABFS 工作区（测试版）",
    "Code search is only available for local workspaces.": "代码搜索仅适用于本地工作区。",
    "Too many environments created recently": "近期创建的环境数量过多",
    "Remote skill storage limit reached.": "远程技能存储已达上限。",
    "Grant repository access": "授予仓库访问权限",
    "Group Chat": "群聊",
    "In review · waiting on reviewers": "审核中 · 等待审阅者",
    "Source:": "来源：",
    "Title:": "标题：",
    "License:": "许可证：",
    "Failed to load trajectory": "加载执行轨迹失败",
    "Run command step not found": "未找到运行命令步骤",
    "Image and media attachments are not supported with /btw in remote conversations": "在远程对话中使用 /btw 时，无法添加图片或其他媒体附件。",
    "Enter a side question after /btw": "请在 /btw 后输入您的问题。",
    "Queued messages updated before reorder completed": "调整顺序时，待发送消息已更新。",
    "Messages now send immediately. Configure in settings. Instead of queueing, try asking the agent to do something after the current task.": "消息现在会立即发送，可在设置中调整。若想稍后处理，可以告诉智能体等当前任务完成后再做。",
    "Cannot revert a message that is still being sent": "消息正在发送，暂时无法回退。",
    "Send command input?": "要向正在运行的命令发送输入吗？",
    "Failed to submit comment. Please try again.": "提交评论失败，请重试。",
    "Please fill out all required argument values before continuing.": "请填写所有必填参数后再继续。",
    "Failed to load plugin. Please try again.": "加载插件失败，请重试。",
    "Unnamed MCP Server": "未命名的 MCP 服务器",
    "Paste new key": "粘贴新密钥",
    "Allowed hosts": "允许使用此凭据的主机",
    "Required by your organization": "组织要求启用",
    "Turned off by your admin": "管理员已停用",
    "Needs sign-in": "需要登录",
    "Browse Connectors": "浏览连接器",
    "Use enterprise SSO": "使用企业单点登录（SSO）",
    "Workforce Identity Federation URL": "员工身份联合（WIF）网址",
    "Available plans": "可选套餐",
    "Please provide more detailed steps to reproduce (at least 5 characters).": "请详细说明复现步骤（至少 5 个字符）。",
    "Validation failed. Please verify requirements and try again.": "验证失败，请确认已满足各项要求后重试。",
    "An error occurred while checking the port. Please try again.": "检查端口时出错，请重试。",
    "Chrome on the machine you are controlling is not accepting remote debugging. Complete these steps on that machine, not in this tab:": "受控设备上的 Chrome 无法接受远程调试连接。请在受控设备上完成以下步骤，当前标签页无需操作。",
    "Credentials expiring soon. Refresh credentials to keep this automation running": "凭据即将过期。请刷新凭据，以便此自动化任务继续运行。",
    "Credentials expired. This automation will not run until credentials are refreshed": "凭据已过期。刷新凭据后，此自动化任务才能继续运行。",
    "Scheduled run is waiting for your input.": "定时任务正在等待您提供信息。",
    "Subagent is blocked and needs your decision.": "子智能体需要您做出决定才能继续。",
    "Needs permission to continue.": "需要获得授权才能继续。",
    "Ready for your review.": "请您审阅。",
    "Ready for your review and sign-off.": "请您审阅并确认。",
    "Goal Verification": "目标验证",
    "Idle Guard Warning": "空闲保护警告",
    "Couldn't load branches": "无法加载分支列表",
    "Base branch for new worktree": "新工作树的基准分支",
    "No commits yet": "暂无提交",
    "Failed to create workspace": "创建工作区失败",
    "Failed to create new workspace": "创建新工作区失败",
    "No workspaces": "暂无工作区",
    "No projects": "暂无项目",
    "This site uses an unsupported TLS protocol or cipher suite.": "此网站使用的 TLS 协议或加密套件不受支持。",
    "This page says": "此网页提示",
    "An embedded page on this page says": "此网页中的嵌入页面提示",
    "Document created and ready to review.": "文档已创建，请您审阅。",
    "Published site ready to view.": "网站已发布，可以查看了。",
    "Deliverable ready to review.": "交付物已准备好，请您审阅。",
    "Refresh plan and quota": "刷新方案与配额",
    "We couldn't load your available plans. Please try again.": "无法加载您的可用方案，请重试。",
    "Your models and quota now reflect your new plan.": "已根据新方案更新可用模型和配额。",
    "This plan could not be selected.": "无法选择此方案。",
    "Usage past limits draws from prepaid AI credits.": "超出限额的部分将从预付 AI 点数中扣除。",
    "Pay-as-you-go enabled.": "已启用按量付费。",
    "Too many files to upload": "待上传文件过多",
    "Upload exceeds size limit": "上传内容超出大小上限",
    "Folder is nested too deeply": "文件夹嵌套过深",
    "Try attaching fewer files at once or splitting large folders into smaller uploads.": "请减少单次添加的附件数量，或将大文件夹拆分后分批上传。",
    "Use Google Drive for large uploads": "使用 Google Drive 上传大文件",
    "Use @drive": "使用 @drive",
    "Sign in to Google Drive": "登录 Google Drive",
    "Set up Google Drive": "设置 Google Drive",
    "Upload large folders or batches of files to Google Drive, then reference them directly in your prompt with @drive.": "将大型文件夹或批量文件上传至 Google Drive，随后在提示词中通过 @drive 直接引用。",
    "Put large folders or batches of files in Google Drive, then sign in to your Google Drive account to reference them directly with @drive.": "将大型文件夹或批量文件放入 Google Drive，然后登录您的 Google Drive 账户即可通过 @drive 直接引用。",
    "Put large folders or batches of files in Google Drive, then set up the Google Drive plugin to reference them directly with @drive.": "将大型文件夹或批量文件放入 Google Drive，然后设置 Google Drive 插件即可通过 @drive 直接引用。",
    "Install or enable the Google Drive plugin in Plugins to search files with @drive: or paste Drive links": "在“插件”中安装或启用 Google Drive 插件，即可通过 @drive: 搜索文件或粘贴 Drive 链接",
    "Zip attachment": "ZIP 附件",
    "Document attachment": "文档附件",
    "User uploaded image": "用户上传的图片",
    "Failed to attach file": "附加文件失败",
    "Failed to process image": "处理图片失败",
    "Failed to encode image as PNG": "将图片编码为 PNG 失败",
    "Failed to acquire a 2D canvas context": "获取 2D 画布上下文失败",
    "Image dimensions exceed the maximum transcode limit": "图片尺寸超出最大转码限制",
    "Videos must be at least 1 second long": "视频时长必须至少为 1 秒",
    "Malformed data:image URL": "data:image URL 格式错误",
    "by Organization": "由组织提供",
    "No organization-approved MCP servers are available": "暂无经组织批准的 MCP 服务器",
    "MCP servers are unavailable until your organization's policy loads.": "组织策略加载完成前，MCP 服务器暂不可用。",
    "No MCP servers are currently allowed by your organization.": "您的组织目前未允许任何 MCP 服务器。",
    "Your organization's allowlist controls which MCP servers can be installed.": "您的组织白名单控制可安装的 MCP 服务器。",
    "MCP servers are disabled by your organization's administrator.": "您的组织管理员已禁用 MCP 服务器。",
    "Authenticated via Enterprise Gateway": "已通过 Enterprise Gateway 完成身份验证",
    "Telemetry is disabled for enterprise and Google Cloud plans.": "企业版与 Google Cloud 方案已禁用遥测。",
    "Telemetry is off for all conversations.": "所有对话的遥测均已关闭。",
    "Click an element to add it to the chat. Press Esc to cancel.": "点击元素即可添加到对话。按 Esc 取消。",
    "Pick a page element. Arrow keys move the pointer, Enter adds the element under it to the chat, and Escape cancels.": "选取页面元素。方向键移动指针，Enter 将指针下的元素添加到对话，Esc 取消。",
    "Add a page element to chat": "将页面元素添加到对话",
    "Couldn’t read that element. Try again.": "无法读取该元素，请重试。",
    "Couldn't read that element. Try again.": "无法读取该元素，请重试。",
    "Unable to load sandboxed HTML preview.": "无法加载沙盒 HTML 预览。",
    "Could not load the app view. Try again.": "无法加载应用视图，请重试。",
    "Enlarged media": "放大查看的媒体",
    "Secondary action": "次要操作",
    "Expand table": "展开表格",
    "Expanded table": "已展开表格",
    "Table exceeds 100 columns.": "表格超过 100 列。",
    "Final result": "最终结果",
    "Final result screenshot": "最终结果截图",
    "Expand final result screenshot": "展开最终结果截图",
    "Zoom final result": "缩放最终结果",
    "Close expanded screenshot": "关闭展开的截图",
    "Completed applications": "已完成的应用",
    "This file type is not currently supported in remote mode": "远程模式下暂不支持此文件类型",
    "File name is required": "必须填写文件名",
    "File name cannot contain control characters": "文件名不能包含控制字符",
    "File name must be valid UTF-8": "文件名必须是有效的 UTF-8 编码",
    "Folder is empty": "文件夹为空",
    "Directory not shown": "目录未显示",
    "Failed to create folder. Please try again.": "创建文件夹失败，请重试。",
    "Clone did not return a valid folder path.": "克隆操作未返回有效的文件夹路径。",
    "Cloud automation credentials expire soon — renew to keep runs going.": "云端自动化凭据即将过期。请及时续期，以免影响任务运行。",
    "Cloud automation credentials expired — re-authorize to resume scheduled runs.": "云端自动化凭据已过期。请重新授权以恢复定时运行。",
    "Scheduled run finished.": "定时运行已完成。",
    "Scheduled automation is running now.": "定时自动化正在运行。",
    "This project was created for an automation.": "此项目是为自动化任务创建的。",
    "Agents created by this automation run in a dedicated project with its own permissions. You can change the permissions in the project settings page.": "此自动化创建的智能体会在具有独立权限的专用项目中运行。您可以在项目设置页面中更改权限。",
    "Agents created by this automation run in a dedicated workspace with its own permissions. You can change the permissions in the workspace settings page.": "此自动化创建的智能体会在具有独立权限的专用工作区中运行。您可以在工作区设置页面中更改权限。",
    "A bash script run in your cloud environment after cloning repositories.": "克隆仓库后在云端环境中运行的 Bash 脚本。",
    "Kept in the cloud with your account": "随您的账户保存在云端",
    "Signed in on this computer": "已在本机登录",
    "Signed in": "已登录",
    "+ Add Hook": "+ 添加 Hook",
    "Hooks run local commands automatically during agent lifecycle events with access to conversation context.": "Hook 会在智能体生命周期事件期间自动运行本地命令，并可访问对话上下文。",
    "Hooks run local commands automatically during agent lifecycle events with access to conversation context. Review commands before installing.": "Hook 会在智能体生命周期事件期间自动运行本地命令，并可访问对话上下文。安装前请先检查命令。",
    "Hook commands could not be loaded for preview.": "无法加载 Hook 命令进行预览。",
    "Review hooks before installing": "安装前检查 Hook",
    "Runs before tool calls": "在工具调用前运行",
    "Runs after tool calls": "在工具调用后运行",
    "Runs before every agent turn": "在每轮智能体执行前运行",
    "Runs after every agent turn": "在每轮智能体执行后运行",
    "Runs when a session starts": "在会话开始时运行",
    "Runs when a session ends": "在会话结束时运行",
    "Runs on every user prompt": "每次用户输入提示词时运行",
    "Runs a command, always on.": "运行命令，始终启用。",
    "Import to Antigravity": "导入到 Antigravity",
    "Migrate your stuff?": "迁移您的配置？",
    "What to import": "选择要导入的内容",
    "Bring rules, skills, MCP servers, and recent local chats from other coding apps into Antigravity.": "将其他编码应用中的规则、技能、MCP 服务器和近期本地对话导入到 Antigravity。",
    "Scanning for other coding apps…": "正在扫描其他编码应用…",
    "No local Claude Code, OpenAI Codex, or Cursor configurations were found on this machine.": "未在本机找到本地 Claude Code、OpenAI Codex 或 Cursor 配置。",
    "Could not scan local configurations. Try again.": "无法扫描本地配置，请重试。",
    "Scan again": "重新扫描",
    "Importing…": "正在导入…",
    "Import complete": "导入完成",
    "Import could not be completed. Review your selection and try again.": "无法完成导入。请检查您的选择后重试。",
    "Local chats": "本地对话",
    "Start fresh or import settings from another IDE": "全新开始或从其他 IDE 导入设置",
    "High-stakes browser action": "高风险浏览器操作",
    "Failed to approve browser interaction": "批准浏览器交互失败",
    "Failed to reject browser interaction": "拒绝浏览器交互失败",
    "Simulating Key Press in Browser": "正在浏览器中模拟按键",
    "Browser allowlist begins with localhost and can be updated through the settings page.": "浏览器白名单初始包含 localhost，您可在设置页面中更新。",
    "JavaScript execution policy": "JavaScript 执行策略",
    "List Network Requests": "列出网络请求",
    "Opening page": "正在打开网页",
    "Reloading page": "正在重新加载网页",
    "Switching tabs": "正在切换标签页",
    "Scrolling down": "正在向下滚动",
    "Going forward": "正在前进",
    "Going back": "正在后退",
    "Double-clicking": "正在双击",
    "Selecting option": "正在选择选项",
    "Redirected from": "重定向自",
    "Page was short enough to be read as a single document.": "该网页较短，已作为单个文档读取。",
    "The certificate has been revoked.": "此证书已被吊销。",
    "The certificate is not valid for this site.": "此证书对此网站无效。",
    "The certificate has expired or is not yet valid.": "此证书已过期或尚未生效。",
    "The certificate is not issued by a trusted authority.": "此证书并非由受信任的颁发机构签发。",
    "DevTools port is still closed. Please make sure Chrome is running with remote debugging enabled.": "DevTools 端口仍处于关闭状态。请确保 Chrome 正在运行且已启用远程调试。",
    "Add a plugin": "添加插件",
    "Add a skill": "添加技能",
    "Loading workspace plugins...": "正在加载工作区插件...",
    "Failed to load your plugins. Please try again.": "加载插件失败，请重试。",
    "Failed to delete plugin.": "删除插件失败。",
    "Plugin removal is not available.": "暂不支持移除插件。",
    "Plugin configuration is missing an allowed host.": "插件配置缺少允许的主机。",
    "Plugins views": "插件视图",
    "Choose plugins environment": "选择插件环境",
    "Explore other marketplace plugins": "探索其他市场插件",
    "Include Jetski default plugins": "包含 Jetski 默认插件",
    "Include default plugins, such as default skills.": "包含默认插件（如默认技能）。",
    "When enabled, the agent will include default plugins, including default skills.": "启用后，智能体将包含默认插件（含默认技能）。",
    "Installed plugins sync with Antigravity app.": "已安装的插件将与 Antigravity 应用同步。",
    "Installed plugins sync with Antigravity remote.": "已安装的插件将与 Antigravity 远程同步。",
    "Added plugins are available in new conversations": "已添加的插件将在新对话中生效",
    "Added plugins are available on your next message": "已添加的插件将在您的下一条消息中生效",
    "Added plugins are available in new conversations and sync with Antigravity app.": "已添加的插件将在新对话中生效，并与 Antigravity 应用同步。",
    "Added plugins are available on your next message and sync with Antigravity app.": "已添加的插件将在您的下一条消息中生效，并与 Antigravity 应用同步。",
    "Reconnect this machine to view or manage its plugins, skills, and servers.": "重新连接此设备以查看或管理其插件、技能和服务器。",
    "You can view or manage plugins, skills, and servers once this machine is connected and available.": "此设备连接并可用后，您即可查看或管理插件、技能和服务器。",
    "Configure workspace-specific permissions, resources, and plugins.": "配置特定工作区的权限、资源和插件。",
    "Enter a valid public https:// server URL without credentials, backslashes, or \"..\" path segments (for example, https://server.example.com/mcp).": "请输入有效的公开 https:// 服务器 URL，不得包含凭据、反斜杠或“..”路径段（例如 https://server.example.com/mcp）。",
    "Enter a valid public domain name without wildcards (for example, company.example.com).": "请输入不含通配符的有效公开域名（例如 company.example.com）。",
    "Enter a public domain name. IP addresses, localhost, and internal hostnames are not supported.": "请输入公开域名。不支持 IP 地址、localhost 和内部主机名。",
    "Enter only the domain name without https://, a port, a path, or query parameters (for example, company.example.com).": "请仅输入域名，不要包含 https://、端口、路径或查询参数（例如 company.example.com）。",
    "Server URL is too long. Enter a shorter https:// URL.": "服务器 URL 过长，请输入更短的 https:// URL。",
    "Server URL must not include query parameters or fragments.": "服务器 URL 不得包含查询参数或锚点片段。",
    "Server URL must start with https:// (for example, https://server.example.com/mcp).": "服务器 URL 必须以 https:// 开头（例如 https://server.example.com/mcp）。",
    "Server URL must use the default HTTPS port (443).": "服务器 URL 必须使用默认 HTTPS 端口（443）。",
    "Floating chat input": "悬浮对话输入框",
    "Show a floating input bar at the bottom when the side panel is maximized.": "侧边面板最大化时，在底部显示悬浮输入栏。",
    "Context window indicator": "上下文窗口指示器",
    "Show how full the context window is next to the send button. Click it for a breakdown.": "在发送按钮旁显示上下文窗口占用率，点击可查看明细。",
    "Exit side-by-side mode and restore layout": "退出并排模式并恢复布局",
    "Couldn't return conversation to Inbox": "无法将对话移回收件箱",
    "Failed to return conversation to Inbox": "将对话移回收件箱失败",
    "Couldn't snooze conversation": "无法延后提醒对话",
    "Failed to snooze conversation": "延后提醒对话失败",
    "Couldn't resolve conversation": "无法解决对话",
    "Failed to resolve conversation": "解决对话失败",
    "Close invitations popover": "关闭邀请弹窗",
    "Accept an invitation to add the shared agent to your sidebar.": "接受邀请即可将共享智能体添加到您的侧边栏。",
    "Choose whether to show it in your sidebar.": "选择是否在侧边栏中显示。",
    "Choose which ones to show in your sidebar.": "选择要在侧边栏中显示的项目。",
    "No open threads": "暂无进行中的话题",
    "Failed to load threads": "加载话题失败",
    "Back to Customizations": "返回自定义",
    "Try Knowledge Work": "体验知识工作模式",
    "Search conversations, commands, and settings...": "搜索对话、命令和设置...",
    "Search conversations, commands, settings, and code...": "搜索对话、命令、设置和代码...",
    "Search conversations and commands...": "搜索对话和命令...",
    "Connection lost. Showing the last loaded version while reconnecting…": "连接已断开，正在重连，当前显示上次加载的版本…",
    "Service temporarily unavailable. Please try again.": "服务暂时不可用，请重试。",
    "This environment is unavailable.": "此环境不可用。",
    "Session ended": "会话已结束",
    "This request requires approval in the desktop app.": "此请求需要在桌面应用中批准。",
    "Preparing tool calls": "正在准备工具调用",
    "No arguments.": "无参数。",
    "Joining…": "正在加入…",
    "Requesting your permission:": "请求您授权：",
    "Requesting your permission to open URL:": "请求您授权打开 URL：",
    "Requesting your permission in Terminal:": "请求您在终端中授权：",
    "Always allowed in this project": "在此项目中始终允许",
    "Allowed in this conversation": "在此对话中允许",
    "Could not apply the selected permissions.": "无法应用所选权限。",
    "Approved — continuing": "已批准——正在继续",
    "Action requires your attention": "操作需要您处理",
    "Subagent needs approval": "子智能体需要批准",
    "Subagent stopped with an error before finishing.": "子智能体在完成前因错误而停止。",
    "Click to respond to the question.": "点击即可回答此问题。",
    "Click to respond to the questions.": "点击即可回答这些问题。",
    "Dismiss conversation open elsewhere warning": "关闭对话已在其他位置打开的警告",
    "Started from the main conversation": "从主对话发起",
    "Started during the main conversation": "在主对话期间发起",
    "Started from the main conversation. Show in main conversation": "从主对话发起。在主对话中查看",
    "Started during the main conversation. Show in main conversation": "在主对话期间发起。在主对话中查看",
    "Started from the subagent conversation": "从子智能体对话发起",
    "Started during the subagent conversation": "在子智能体对话期间发起",
    "Started from the subagent conversation. Show in subagent conversation": "从子智能体对话发起。在子智能体对话中查看",
    "Started during the subagent conversation. Show in subagent conversation": "在子智能体对话期间发起。在子智能体对话中查看",
    "Side Question Conversation Log": "侧边提问对话记录",
    "Removing the message from the queue…": "正在从队列中移除该消息…",
    "Couldn’t send. Try again.": "发送失败，请重试。",
    "Couldn't send. Try again.": "发送失败，请重试。",
    "Message pending. Waiting for agent to stop.": "消息待发送。正在等待智能体停止。",
    "Message pending. Sends after the current step.": "消息待发送。将在当前步骤完成后发送。",
    "Message pending. Agent is idle.": "消息待发送。智能体处于空闲状态。",
    "Message pending. Agent is idle. Use Send all or cancel.": "消息待发送。智能体处于空闲状态。请使用“全部发送”或取消。",
    "1 pending message not sent.": "有 1 条待发送消息尚未发送。",
    "1 pending message not sent. Use Send all or cancel.": "有 1 条待发送消息尚未发送。请使用“全部发送”或取消。",
    "Bookmarking": "正在添加书签",
    "Bookmarked": "已添加书签",
    "Removing bookmark": "正在移除书签",
    "Removed bookmark": "已移除书签",
    "Manually Captured": "手动捕获",
    "Auto-Captured": "自动捕获",
    "Manually Rejected": "手动拒绝",
    "Requested changes": "已请求更改",
    "Agent will always be able to run terminal commands locally and will never request for a review when making changes.": "智能体始终可以在本地运行终端命令，且在进行更改时绝不会请求审查。",
    "Agent will always ask for your permission before running terminal commands locally and will always request for a review when making changes.": "智能体在本地运行终端命令前始终会征求您的许可，并在进行更改时始终请求审查。",
    "The agent will never request for review.": "智能体绝不会请求审查。",
    "The agent will frequently ask for review.": "智能体会频繁请求审查。",
    "Choose your preferred terminal and review policies.": "选择您偏好的终端和审查策略。",
    "Choose setup flow": "选择设置流程",
    "Configure Your Editor": "配置编辑器",
    "Configure your editor settings below.": "请在下方配置编辑器设置。",
    "Configure your keybindings.": "配置按键绑定。",
    "Select one of the options below.": "请从下方选择一个选项。",
    "Agent-driven development": "智能体驱动开发",
    "Review-driven development": "审查驱动开发",
    "Install popular language extensions. Language extensions are required for some Agent features. Other extensions can be found on the marketplace in the editor.": "安装热门语言扩展程序。部分智能体功能需要使用语言扩展程序。您可在编辑器的扩展市场中查找其他扩展程序。",
    "Connect GitHub: Run gh auth login in a terminal": "连接 GitHub：请在终端中运行 gh auth login",
    "Invalid GitHub token. Please check the token and try again.": "GitHub 令牌无效，请检查令牌后重试。",
    "Could not reach GitHub to validate the token. Check your connection.": "无法连接到 GitHub 以验证令牌，请检查您的网络连接。",
    "Could not determine the GitHub username for this token.": "无法确定此令牌对应的 GitHub 用户名。",
    "Token rejected": "令牌已被拒绝",
    "Failed to load token from ~/.env": "从 ~/.env 加载令牌失败",
    "No KEY=VALUE entries found in .env text.": "在 .env 文本中未找到任何 KEY=VALUE 条目。",
    "Repository access required": "需要仓库访问权限",
    "PR details unavailable": "PR 详情不可用",
    "VCS state is not available": "版本控制状态不可用",
    "Generating workspace name took > 7 seconds": "生成工作区名称耗时超过 7 秒",
    "Generating worktree name took > 7 seconds": "生成工作树名称耗时超过 7 秒",
    "Using default workspace name": "使用默认工作区名称",
    "Using default worktree name": "使用默认工作树名称",
    "This project could not be used.": "无法使用此项目。",
    "Outside of Project": "不在项目中",
    "Manage workspace folders and settings.": "管理工作区文件夹和设置。",
    "A snapshot was saved before running. To restore your previous output:": "运行前已保存快照。如需恢复之前的输出，请执行以下操作：",
    "Failed to send command input": "发送命令输入失败",
    "No trajectory found in response": "响应中未找到执行轨迹",
    "No logs available.": "暂无可用日志。",
    "Checking...": "正在检查...",
    "Checking…": "正在检查…",
    "Pushing...": "正在推送...",
    "Uninstalling...": "正在卸载...",
    "Processing...": "正在处理...",
    "Replacing...": "正在替换...",
    "Connecting...": "正在连接...",
    "Recording...": "正在录音...",
    "Removing...": "正在移除...",
    "Resolving...": "正在解析...",
    "Stopping...": "正在停止...",
    "Out of range": "超出范围",
    "Unimplemented": "未实现",
    "Already exists": "已存在",
    "Invalid argument": "参数无效",
    "Deadline exceeded": "已超时",
    "Failed precondition": "未满足前提条件",
    "Data loss": "数据丢失",
    "Resource exhausted": "资源已耗尽",
    "Error occurred": "出现错误",
    "(skipped)": "（已跳过）",
    "(no title)": "（无标题）",
    "Generic Tool": "通用工具",
    "System UI": "系统 UI",
    "Command Line": "命令行",
    "Env var": "环境变量",
    "Add env secret": "添加环境变量密钥",
    "Add secret": "添加密钥",
    "Enter value": "输入值",
    "Save to": "保存到",
    "Included in:": "包含于：",
    "Definition:": "定义：",
    "Scopes:": "权限范围：",
    "Event:": "事件：",
    "Unnamed resource": "未命名资源",
    "Custom configuration": "自定义配置",
    "Scroll to Top": "滚动到顶部",
    "Click to load": "点击加载",
    "Unfold code block": "展开代码块",
    "Selected region": "所选区域",
    "Invite now": "立即邀请",
    "How to reconnect.": "如何重新连接。",
    "Table of contents": "目录",
    "Design Doc": "设计文档",
    "Cancel (Ctrl+D)": "取消（Ctrl+D）",
    "Microphone off in System Settings > Privacy & Security > Microphone.": "“系统设置 > 隐私与安全性 > 麦克风”中的麦克风权限已关闭。",
    "Microphone off in Settings > Privacy & security > Microphone.": "“设置 > 隐私和安全性 > 麦克风”中的麦克风权限已关闭。",
    "Canceled creation of": "已取消创建",
    "Canceled edit to": "已取消编辑",
    "Canceled deletion of": "已取消删除",
    "Canceled removal of bookmark": "已取消移除书签",
    "Canceled bookmark of": "已取消添加书签",
    "Managed by an automation": "由自动化管理",
    "Managed by a plugin": "由插件管理",
    "Reply to /help... (Esc to minimize)": "回复 /help...（按 Esc 最小化）",
    "Trust folders in this project?": "信任此项目中的文件夹？",
    "Skipped command": "已跳过命令",
    "Connecting to terminal...": "正在连接到终端...",
    "Pressing key": "正在按下按键",
    "Starting browser…": "正在启动浏览器…",
    "Disconnect account": "断开账户连接",
    "Download from": "下载自",
    "Scheduled run": "定时运行",
    "Scheduled automation": "定时自动化",
    "Scheduled Task": "定时任务",
    "Close split view": "关闭分屏视图",
    "Resolve conversation": "解决对话",
    "Semantic searched": "已语义搜索",
    "Hide advanced": "隐藏高级设置",
    "Message subagent": "向子智能体发消息",
    "Select plan": "选择方案",
    "Other plan options": "其他可选方案",
    "Skills & MCP": "技能与 MCP",
    "browser · paused": "浏览器 · 已暂停",
    "from CLI": "来自命令行",
    "from IDE": "来自 IDE",
    "forced on": "强制开启",
    "forced off": "强制关闭",
    "reserved for sidebar switching": "保留用于切换侧边栏",
    "Hey there!": "你好！",
    "example:\nnpm ci && npm run build": "示例：\nnpm ci && npm run build",
    "example:\nsource ~/.jetski_shell_setup": "示例：\nsource ~/.jetski_shell_setup",
    "Work in Google3. Create conversations in new and existing workspaces.": "在 Google3 中工作。在新建和现有工作区中创建对话。",
    "e.g. Api-Token": "例如：Api-Token"
};

  const coreWords = {
    "create": "创建",
    "delete": "删除",
    "new": "新建",
    "edit": "编辑",
    "save": "保存",
    "cancel": "取消",
    "confirm": "确认",
    "copy": "复制",
    "close": "关闭",
    "open": "打开",
    "stop": "停止",
    "start": "启动",
    "add": "添加",
    "remove": "移除",
    "update": "更新",
    "select": "选择",
    "clear": "清除",
    "search": "搜索",
    "find": "查找",
    "view": "查看",
    "show": "显示",
    "hide": "隐藏",
    "agent": "智能体",
    "agents": "智能体",
    "subagent": "子智能体",
    "subagents": "子智能体",
    "task": "任务",
    "tasks": "任务",
    "automation": "自动化",
    "automations": "自动化",
    "workspace": "工作区",
    "workspaces": "工作区",
    "project": "项目",
    "projects": "项目",
    "directory": "目录",
    "folder": "文件夹",
    "file": "文件",
    "files": "文件",
    "command": "命令",
    "commands": "命令",
    "palette": "面板",
    "terminal": "终端",
    "console": "控制台",
    "output": "输出",
    "input": "输入",
    "remote": "远程",
    "control": "控制",
    "device": "设备",
    "devices": "设备",
    "link": "链接",
    "log": "日志",
    "logs": "日志",
    "setting": "设置",
    "settings": "设置",
    "permission": "权限",
    "permissions": "权限",
    "theme": "主题",
    "themes": "主题",
    "model": "模型",
    "models": "模型",
    "capability": "能力",
    "capabilities": "能力",
    "run": "运行",
    "ran": "已运行",
    "running": "运行中",
    "completed": "已完成",
    "failed": "已失败",
    "pending": "等待中",
    "success": "成功",
    "error": "错误",
    "system": "系统",
    "prompt": "提示词",
    "instructions": "指令",
    "description": "描述",
    "version": "版本",
    "active": "活跃",
    "background": "后台",
    "parent": "父级",
    "child": "子级",
    "branch": "分支",
    "share": "共享",
    "inherit": "继承",
    "original": "原始",
    "backup": "备份",
    "duration": "持续时间",
    "seconds": "秒",
    "timers": "定时器",
    "schedule": "调度",
    "cron": "定时任务",
    "tools": "工具",
    "tool": "工具",
    "execute": "执行",
    "execution": "执行",
    "plan": "计划",
    "policy": "策略",
    "policies": "策略",
    "never": "从不",
    "always": "总是",
    "changed": "已更改",
    "review": "审核",
    "reviewing": "审核中",
    "reviewed": "已审核",
    "canceled": "已取消",
    "explore": "探索",
    "change": "更改",
    "changes": "更改",
    "turn": "轮次",
    "turns": "轮次",
    "analyzed": "分析",
    "analyzing": "分析",
    "advanced": "高级",
    "collapse": "折叠",
    "expand": "展开",
    "global": "全局",
    "inherits": "继承",
    "wsl": "WSL",
    "distro": "发行版",
    "distros": "发行版"
};

  // 预先构建全小写词典索引 Map，将大小写不敏感匹配降为 O(1)
  const lowerDictionary = new Map();
  for (const k in dictionary) {
    if (Object.prototype.hasOwnProperty.call(dictionary, k)) {
      const lk = k.toLowerCase();
      if (!lowerDictionary.has(lk)) {
        lowerDictionary.set(lk, dictionary[k]);
      }
    }
  }

  // FIFO 有界字符串翻译缓存（彻底防止长期运行会话缓存锁死）
  const stringCache = new Map();
  const MAX_STRING_CACHE = 8000;
  const MAX_INLINE_MISS_LEN = 512;
  const MAX_LONG_MISS_CACHE = 256;
  const MAX_LONG_MISS_LEN = 4096;
  const longMissCache = new Set();

  function cacheSet(key, val) {
    if (stringCache.has(key)) {
      stringCache.delete(key);
    } else if (stringCache.size >= MAX_STRING_CACHE) {
      const oldestKey = stringCache.keys().next().value;
      if (oldestKey !== undefined) {
        stringCache.delete(oldestKey);
      }
    }
    stringCache.set(key, val);
  }

  function longMissKey(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return str.length + ':' + (h >>> 0).toString(36) + ':' + str.slice(0, 24) + ':' + str.slice(-24);
  }

  function cacheMiss(trimmed) {
    if (trimmed.length <= MAX_INLINE_MISS_LEN) {
      cacheSet(trimmed, trimmed);
      return;
    }
    if (trimmed.length <= MAX_LONG_MISS_LEN) {
      const k = longMissKey(trimmed);
      if (longMissCache.has(k)) {
        longMissCache.delete(k);
      } else if (longMissCache.size >= MAX_LONG_MISS_CACHE) {
        const oldest = longMissCache.keys().next().value;
        if (oldest !== undefined) longMissCache.delete(oldest);
      }
      longMissCache.add(k);
    }
  }

  function applyAnchoredMatch(m, replacer) {
    if (typeof replacer === 'function') {
      return replacer.apply(null, m);
    }
    return String(replacer).replace(/\$([1-9])/g, (_, idx) => {
      const val = m[Number(idx)];
      return val !== undefined ? val : '';
    });
  }

  const TRAIL_PUNC_REGEX = /(\.\.\.|…|\.|\?|!|:|：|？|！|。)$/;
  const SHORTCUT_OP_LABELS = { 'Add shortcut': '添加快捷键', 'Remove shortcut': '移除快捷键', Shortcut: '快捷键' };
  const GREETING_RULES = [
    [/^Hey there,\s*what should we build today\?$/i, () => '嘿，今天想构建点什么？'],
    [/^Hey\s+(.+?),\s*what should we build today\?$/i, (n) => '嘿，' + n + '，今天想构建点什么？'],
    [/^Welcome back,\s*(.+?)\.\s*Where should we pick up\?$/i, (n) => '欢迎回来，' + n + '。我们从哪里继续？'],
    [/^Welcome back\.\s*Where should we pick up\?$/i, () => '欢迎回来。我们从哪里继续？'],
    [/^Good to see you,\s*(.+?)\.\s*What's next\?$/i, (n) => '很高兴见到你，' + n + '。接下来做什么？'],
    [/^Good to see you\.\s*What's next\?$/i, () => '很高兴见到你。接下来做什么？']
  ];
  const PLAN_MAP = { 'antigravity starter quota': 'Antigravity 入门配额' };
  const TIER_MAP = { low: '低', medium: '中', high: '高', xhigh: '极高', 'extra high': '极高', extra: '极高', max: '最高' };
  const SURFACE_MAP = { remote: '远程', 'personal agents': '个人智能体', 'team agents': '团队智能体', cloud: '云端' };
  const ENV_MAP = { remote: '远程', local: '本地', cloud: '云端', sandbox: '沙盒' };
  const FIELD_MAP = { 'server hostname': '服务器主机名', 'server url': '服务器 URL' };
  const padCjk = (leftCn, val, rightCn) => {
    const s = String(val || '');
    const l = leftCn ? (leftCn + (/^[\u4e00-\u9fff（《“【）》”】：；，。！？、—]/.test(s) || /[（《“【）》”】：；，。！？、—]$/.test(leftCn) ? '' : ' ')) : '';
    const r = rightCn ? ((/[\u4e00-\u9fff（《“【）》”】：；，。！？、—]$/.test(s) || /^[（《“【）》”】：；，。！？、—]/.test(rightCn) ? '' : ' ') + rightCn) : '';
    return l + s + r;
  };


  // 安全首尾空白保留替换：使用 indexOf + slice 彻底根除 String.prototype.replace 的 $$ / $& 模板注入漏洞
  function replaceTrimmed(text, trimmed, fixed) {
    if (text === trimmed) return fixed;
    const idx = text.indexOf(trimmed);
    if (idx === -1) return fixed;
    return text.slice(0, idx) + fixed + text.slice(idx + trimmed.length);
  }

  // 统一配额重置时长格式化（严格附带单词边界 \b，修复 "3 天ays" 并支持秒级单位）
  function formatDurationCn(str) {
    return String(str).trim()
      .replace(/^<\s*1\s*m(?:in(?:ute)?s?)?$/i, '不到 1 分钟')
      .replace(/(\d+)\s*d(?:ays?)?\b/gi, '$1 天 ')
      .replace(/(\d+)\s*h(?:(?:ou)?rs?)?\b/gi, '$1 小时 ')
      .replace(/(\d+)\s*m(?:in(?:ute)?s?)?\b(?!\s*o)/gi, '$1 分钟 ')
      .replace(/(\d+)\s*s(?:ec(?:ond)?s?)?\b/gi, '$1 秒 ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 自动化摘要由客户端按英文星期和 12 小时制拼接。只转换显示格式，不换算时区。
  const SCHEDULE_DAYS = new Map([
    ['sun', '周日'], ['mon', '周一'], ['tue', '周二'], ['wed', '周三'],
    ['thu', '周四'], ['fri', '周五'], ['sat', '周六'],
    ['sundays', '周日'], ['mondays', '周一'], ['tuesdays', '周二'], ['wednesdays', '周三'],
    ['thursdays', '周四'], ['fridays', '周五'], ['saturdays', '周六']
  ]);

  const SCHEDULE_SURFACE_MAP = {
    'this computer': '本机',
    remote: '远程',
    cloud: '云端',
    'personal agents': '个人智能体',
    'team agents': '团队智能体'
  };

  const EFFORT_SUFFIX_MAP = {
    Low: '低',
    Medium: '中',
    High: '高',
    Extra: '超高',
    Max: '最高'
  };

  function formatModelEffortLabel(label) {
    const m = /^([^\r\n·]{2,80}) · (Low|Medium|High|Extra|Max)$/.exec(label);
    return m ? m[1] + ' · ' + EFFORT_SUFFIX_MAP[m[2]] : label;
  }

  // 自动化表单把缺项用逗号拼成一段。仅翻译内置项，保留自定义触发器的字段名。
  const AUTOMATION_FIELDS = new Map([
    ['title', '标题'], ['unique title', '未被占用的标题'], ['name', '名称'], ['unique name', '未被占用的名称'],
    ['available run location', '可用的运行位置'], ['project', '项目'], ['account connection', '账户连接'],
    ['trigger', '触发器'], ['instructions', '指令'], ['prompt', '提示词'], ['valid schedule', '有效的运行计划']
  ]);

  function formatAutomationFields(items) {
    // 该选项自身含有两个逗号，必须在拆分字段前识别完整短语。
    const expanded = items.replace(/(^|, )hourly, daily, or weekly schedule(?=, |$)/g, '$1运行计划（每小时、每天或每周）');
    const fields = expanded.split(', ');
    if (expanded === items && !fields.some(field => AUTOMATION_FIELDS.has(field))) return null;
    return fields.map(field => AUTOMATION_FIELDS.get(field) || field).join('、');
  }

  // 消息队列的等待原因可能包含自定义任务标题。只翻译数量，保留标题和其中的标点。
  function formatQueueBlockers(value) {
    if (value === 'background work') return '后台任务完成';
    const agents = /^(\d+) subagents?$/.exec(value);
    if (agents) return agents[1] + ' 个子智能体';
    const tasks = /^(?:(\d+) subagents? and )?(\d+) background tasks?: (.+)$/.exec(value);
    if (!tasks) return null;
    const [, count, total, titles] = tasks;
    // 客户端最多展示两个标题，只有与总数相符的 +N more 才是界面后缀。
    const detail = titles.replace(/, \+(\d+) more$/, (part, more) =>
      Number(total) > 2 && Number(total) === Number(more) + 2 ? '，另有 ' + more + ' 个' : part);
    return (count ? count + ' 个子智能体和 ' : '') + total + ' 个后台任务完成（' + detail + '）';
  }

  function formatScheduleDays(value) {
    const days = value.toLowerCase();
    if (days === 'daily') return '每天';
    if (days === 'weekdays') return '周一至周五';
    if (days === 'weekends') return '周末';
    const parts = days.split(/, | and /);
    const hasRange = parts.some(part => part.includes('–'));
    const formatted = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.includes('–')) {
        const rangeParts = part.split('–');
        if (rangeParts.length !== 2) return null;
        const start = SCHEDULE_DAYS.get(rangeParts[0]);
        const end = SCHEDULE_DAYS.get(rangeParts[1]);
        if (!start || !end) return null;
        formatted.push(start + '至' + end);
      } else {
        const label = SCHEDULE_DAYS.get(part);
        if (!label) return null;
        formatted.push(label);
      }
    }
    if (!formatted.length) return null;
    return hasRange ? formatted.join('、') : '每' + formatted.join('、');
  }

  function formatScheduleTime(value) {
    const match = /^(1[0-2]|[1-9])(?::([0-5]\d))? (AM|PM)$/.exec(value);
    if (!match) return null;
    const hour = Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0);
    return String(hour).padStart(2, '0') + ':' + (match[2] || '00');
  }

  function formatHourlySchedule(minute) {
    return minute ? '每小时 ' + minute + ' 分执行一次' : '每小时一次';
  }

  function formatAutomationSchedule(value) {
    if (value.length > 360) return null;
    let body = value;
    let tailSuffix = '';
    const dotTail = /\s+·\s+([^\r\n·]{1,60})$/.exec(body);
    if (dotTail) {
      const rawTail = dotTail[1].trim();
      const mappedTail = SCHEDULE_SURFACE_MAP[rawTail.toLowerCase()];
      const isZoneTail = /^(?:[A-Z]{2,5}(?:[+-]\d{1,2}(?::\d{2})?)?|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(rawTail);
      if (mappedTail || isZoneTail) {
        tailSuffix = ' · ' + (mappedTail || rawTail);
        body = body.slice(0, dotTail.index);
      }
    }
    const zone = body.match(/ (?:[A-Z]{2,5}(?:[+-]\d{1,2}(?::\d{2})?)?|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/);
    const zoneSuffix = zone && zone[0] !== ' AM' && zone[0] !== ' PM' ? zone[0] : '';
    const suffix = zoneSuffix + tailSuffix;
    const source = body.slice(0, body.length - zoneSuffix.length);

    const range = /^Every hour, (.{4,8}) to (.{4,8})(?:, on (.+))?$/i.exec(source);
    if (range) {
      const start = formatScheduleTime(range[1]);
      const end = formatScheduleTime(range[2]);
      const days = formatScheduleDays(range[3] || 'daily');
      if (!start || !end || !days) return null;
      return days + ' ' + start + ' 至 ' + end + '，每小时一次' + suffix;
    }

    const hourly = /^Every hour(?: at :([0-5]\d))?(?: on (.+))?$/i.exec(source);
    if (hourly) {
      if (hourly[2]) {
        const days = formatScheduleDays(hourly[2]);
        if (!days) return null;
        return days + '，' + formatHourlySchedule(hourly[1]) + suffix;
      }
      if (hourly[1] || suffix) {
        return (hourly[1] ? formatHourlySchedule(hourly[1]) : '每小时') + suffix;
      }
      return '每小时';
    }
    const interval = /^Every (\d+) (hours?|minutes?)(?: on (.+))?$/i.exec(source);
    if (interval) {
      const unit = interval[2].toLowerCase().startsWith('hour') ? '小时' : '分钟';
      if (interval[3]) {
        const days = formatScheduleDays(interval[3]);
        if (!days) return null;
        return days + '，每 ' + interval[1] + ' ' + unit + '一次' + suffix;
      }
      if (suffix) {
        return '每 ' + interval[1] + ' ' + unit + '一次' + suffix;
      }
      return null;
    }

    const at = /^(.{3,60}) at (.+)$/.exec(source);
    if (!at) return null;
    const monthly = /^Monthly on the ([1-9]|[12]\d|3[01])(?:st|nd|rd|th)$/i.exec(at[1]);
    const days = monthly ? '每月 ' + monthly[1] + ' 日' : formatScheduleDays(at[1]);
    if (!days) return null;
    const times = at[2].split(/, | and /).map(formatScheduleTime);
    if (times.some(time => !time)) return null;
    return days + ' ' + times.join('、') + suffix;
  }

  const ENGLISH_MONTHS = {
    january: 1, jan: 1,
    february: 2, feb: 2,
    march: 3, mar: 3,
    april: 4, apr: 4,
    may: 5,
    june: 6, jun: 6,
    july: 7, jul: 7,
    august: 8, aug: 8,
    september: 9, sep: 9, sept: 9,
    october: 10, oct: 10,
    november: 11, nov: 11,
    december: 12, dec: 12,
  };

  function parseEnglishDateCn(rawDate) {
    const m = String(rawDate || '').trim().match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?$/i);
    if (!m) return null;
    const month = ENGLISH_MONTHS[m[1].toLowerCase()];
    const day = Number(m[2]);
    if (!month || day < 1 || day > 31) return null;
    const year = m[3];
    return (year ? year + ' 年 ' : '') + month + ' 月 ' + day + ' 日';
  }

  const MODEL_LEAVING_SUBJECT_RE = /^(?:this model|(?:Gemini|Claude|GPT|Gemma|Veo|Imagen|Hydrogen|Helium|Lithium|Sonnet|Opus|Haiku|DeepSeek|Qwen|Llama|Mistral|o[134])(?:[\s._/-]|$))/i;

  function formatLeavingSubjectCn(model) {
    const m = String(model || '').trim();
    if (!m || /^this model$/i.test(m)) return '此模型';
    return m + ' ';
  }
  // 历史半中半英残片自愈映射表（保持 dictionary 100% 纯净英文键的同时兼容旧版残片自愈）
  const SELF_HEAL_MAP = {
    'Replace With 新建': '替换为新建',
    '移除 From Split': '从分屏中移除',
    'Split 终端': '拆分终端',
    '新建 Group': '新建分组',
    '创建 Group': '创建分组',
    '移动到 Group': '移动到分组',
    '重命名 Group': '重命名分组',
    '删除 Group': '删除分组',
    '从 Group 中移除': '从分组中移除',
    '向右 Split': '向右分屏',
    '向下 Split': '向下分屏',
    'Advanced 设置': '高级设置',
    'advanced 设置': '高级设置',
    'Developer 工具': '开发者工具',
    'Custom 智能体': '自定义智能体',
    'Ran 命令': '已运行命令',
    'Running 命令': '正在运行命令',
    'No 自动化 yet': '暂无自动化',
    '搜索 shortcuts...': '搜索快捷键...',
    '搜索 shortcuts': '搜索快捷键',
    '清除 and friendly': '清晰友好',
    '清除 and friendly.': '清晰友好。',
    '工具 Permissions': '工具权限',
    '命令 Palette': '命令面板',
    '命令 palette': '命令面板',
    '命令palette': '命令面板'
  };

  // Gemini Live 已知语音音色白名单（防止 Use Default / Use Existing / Use Sandbox 被误译）
  const VOICE_NAMES = new Set([
    'arlo', 'cleo', 'finn', 'fola', 'gero', 'lora', 'neno', 'olin', 'tari',
    'aoede', 'charon', 'fenrir', 'kore', 'leda', 'orus', 'puck', 'zephyr',
    'orbit', 'vale', 'pegasus', 'nova', 'dipper', 'ursa', 'vega', 'capella', 'sirius'
  ]);

  function formatShortcut(sc) {
    if (!sc) return '';
    return sc
      .split('+')
      .map(part => {
        const lp = part.toLowerCase();
        if (lp === 'ctrl') return 'Ctrl';
        if (lp === 'cmd') return 'Cmd';
        if (lp === 'shift') return 'Shift';
        if (lp === 'alt' || lp === 'opt') return part.charAt(0).toUpperCase() + lp.slice(1);
        return part.toUpperCase();
      })
      .join('+');
  }

  const SHORTCUT_SINGLE_KEY_RE = /^(?:Enter|Return|Esc|Escape|Tab|Space|Backspace|Delete|Del|Insert|Ins|Home|End|PageUp|PageDown|Up|Down|Left|Right|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Forward|Back|F(?:[1-9]|1\d|2[0-4])|[^\s])$/;
  const SHORTCUT_MOD_CHORD_RE = /^(?:(?:Ctrl|Cmd|Command|Control|Alt|Opt|Option|Shift|Meta|Super|Win|Fn)\+)+[^\s+]+$/i;
  const SHORTCUT_GLYPH_RE = /[⌘⌥⌃⇧⏎⌫⌦⇥⎋↑↓←→]/;

  function isLikelyShortcutKeys(rawKeys) {
    if (!rawKeys) return false;
    const normalized = rawKeys.trim().replace(/\s*\+\s*/g, '+');
    if (!normalized) return false;
    const tokens = normalized.split(/\s+/);
    if (tokens.length > 4) return false;
    return tokens.every(tok =>
      SHORTCUT_GLYPH_RE.test(tok) ||
      SHORTCUT_MOD_CHORD_RE.test(tok) ||
      SHORTCUT_SINGLE_KEY_RE.test(tok)
    );
  }

  const settingsKeywords = new Map(Object.entries({
    '主题': 'theme', '外观': 'appearance', '深色': 'dark', '浅色': 'light',
    '字体': 'font', '字号': 'font', '缩放': 'zoom', '排版': 'font',
    '模型': 'models', '配额': 'quota', '用量': 'usage', '点数': 'credits', 'AI 点数': 'credits',
    '限额': 'limit', '超额': 'overage', '按量付费': 'overage', '引导模型': 'guided',
    '权限': 'permissions', '预设': 'preset', '审批': 'review', '沙盒': 'sandbox', '沙箱': 'sandbox',
    '网络': 'network', '代理': 'proxy', '终端': 'terminal', '快捷键': 'shortcuts', '键位': 'keybinding',
    '通知': 'notifications', '声音': 'sound', '提示音': 'sound', '语音': 'voice', '麦克风': 'microphone',
    '听写': 'dictation', '音量': 'volume', '语速': 'speed', '更新': 'updates', '自动更新': 'updates',
    '浏览器': 'browser', '下载': 'downloads', '侧栏': 'sidebar', '侧边栏': 'sidebar', '置顶': 'pin',
    '自动置顶': 'auto pin', '排序': 'order', '分组': 'group', '工作区': 'workspace', '工作树': 'worktree',
    '分支': 'fork', '自动换行': 'word wrap', '后台运行': 'background', '托盘': 'tray',
    '隐私': 'hide name', '隐藏姓名与邮箱': 'hide name', '隐藏姓名和邮箱': 'hide name',
    '姓名': 'hide name', '邮箱': 'hide name', '头像': 'hide name', '遥测': 'telemetry',
    '上下文': 'context', '上下文用量': 'context', '压缩': 'compact', 'API 密钥': 'api key', '密钥': 'api key',
    '备用配额重置': 'banked', '受限模式': 'trust', '信任': 'trust', 'Cookie': 'cookie',
    '插件': 'plugins', '扩展': 'plugins', '扩展市场': 'marketplace', '钩子': 'hooks', '技能': 'skills',
    '规则': 'rules', '工作流': 'workflow', '自定义': 'customizations', '自动化': 'automations',
    '远程': 'remote', '远程控制': 'remote', '电脑': 'computer', '计算机': 'computer', '桌面': 'computer',
    '智能体': 'agent', '表情': 'emotes', '像素': 'emotes', '编排器': 'orchestrator',
    '账户': 'account', '账号': 'account', '方案': 'plan', '订阅': 'plan', '企业': 'enterprise',
    '语言': 'language', '实验': 'labs', '排队': 'queued', '自动运行': 'auto',
    '对比度': 'contrast', '高对比度': 'high contrast', '配色': 'color', '界面布局': 'layout',
    '设备名称': 'device name', '二维码': 'qr code', '休眠': 'sleep', '版本': 'version',
    '环境变量': 'environment variables', '网络密钥': 'network secrets', '凭据': 'credentials',
    '文件访问': 'file access', '沙盒外': 'unsandboxed', '云端权限': 'cloud preset',
    '营销邮件': 'marketing emails', '清除数据': 'clear data', '余额': 'balance', '预算': 'budget'
  }));

  function lookupSettingsKeywords(query) {
    const q = String(query || '').trim();
    if (!q) return [];
    const exact = settingsKeywords.get(q);
    if (exact) return [exact];
    if (!/[\u3400-\u9fff]/.test(q)) return [];
    const found = [];
    const seen = new Set();
    for (const [cn, en] of settingsKeywords.entries()) {
      if (cn.length >= 2 && (q.includes(cn) || cn.includes(q))) {
        if (!seen.has(en)) {
          seen.add(en);
          found.push(en);
          if (found.length >= 4) break;
        }
      }
    }
    return found;
  }

  function settingsSearchHint(query) {
    const exact = settingsKeywords.get(String(query || '').trim());
    if (exact) return '可试试英文关键词 ' + exact + '。';
    const fuzzy = lookupSettingsKeywords(query);
    if (fuzzy.length > 0) return '可试试英文关键词 ' + fuzzy.join(' / ') + '。';
    return /[\u3400-\u9fff]/.test(query) ? '可试试英文关键词。' : '';
  }

  // 同一页面可能同时挂载多个设置面板，关键词按钮只属于生成它的搜索框。
  const settingsSearchChips = new WeakMap();

  function removeSettingsSearchChips(parent) {
    const chips = settingsSearchChips.get(parent);
    if (!chips) return;
    settingsSearchChips.delete(parent);
    const bar = chips.bar;
    if (!bar) return;
    if (typeof bar.remove === 'function') {
      bar.remove();
    } else if (bar.parentNode && typeof bar.parentNode.removeChild === 'function') {
      bar.parentNode.removeChild(bar);
    } else if (bar.parentElement && typeof bar.parentElement.removeChild === 'function') {
      bar.parentElement.removeChild(bar);
    }
  }

  function syncSettingsSearchQuickChips(emptyEl, query) {
    try {
      if (!emptyEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
      const parent = emptyEl.parentElement;
      if (!parent || typeof parent.querySelector !== 'function') return;
      const keywords = lookupSettingsKeywords(query);
      const current = settingsSearchChips.get(parent);
      const keySig = keywords.join('|');
      if (current && current.emptyEl === emptyEl && current.bar.parentElement === parent && current.keySig === keySig) return;
      removeSettingsSearchChips(parent);
      if (!keywords.length) return;
      const bar = document.createElement('div');
      bar.setAttribute('data-agy-cn-search-chips', 'true');
      bar.setAttribute('data-agy-cn-chip-sig', keySig);
      bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;font-size:12px;';
      const label = document.createElement('span');
      label.textContent = '一键改搜：';
      label.style.opacity = '0.75';
      bar.appendChild(label);
      for (const kw of keywords) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = kw;
        // 保留实际发送给英文搜索的关键词，防止观察器又把 theme 等按钮译成中文。
        if (btn.firstChild) translatedNodes.set(btn.firstChild, kw);
        btn.style.cssText = 'padding:2px 8px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;font-size:11px;opacity:0.85;';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const input = parent.querySelector('input[data-testid="settings-search-input"], input[data-settings-search="true"]');
          if (input && typeof HTMLInputElement !== 'undefined') {
            removeSettingsSearchChips(parent);
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
            if (setter) setter.call(input, kw);
            else input.value = kw;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
          }
        });
        bar.appendChild(btn);
      }
      if (emptyEl.nextSibling) parent.insertBefore(bar, emptyEl.nextSibling);
      else parent.appendChild(bar);
      settingsSearchChips.set(parent, { emptyEl, bar, keySig });
    } catch (_) {}
  }

  const SETTINGS_BREADCRUMB_SCREENS = new Set([
    'general', 'appearance', 'models', 'account', 'application', 'browser',
    'customizations', 'shortcuts', 'keyboard shortcuts', 'notifications',
    'privacy', 'billing', 'workspace', 'project', 'projects', 'workspaces',
    'automations', 'agent access', 'labs', 'computer use', 'remote control',
    'mcp', 'plugins', 'permissions', 'rules', 'skills', 'workflows', 'hooks'
  ]);


  // 4. 动态正则规则按首词/特征索引分桶（保留严格声明顺序优先级，未命中英文文本 O(1) 跳过无关规则）
  const DYNAMIC_RULES = [
    [["no"], (trimmed, text) => {
      if (trimmed.startsWith('No settings match ')) {
            const raw = trimmed.slice('No settings match '.length);
            const wrapped = (raw.startsWith('“') && raw.endsWith('”')) || (raw.length > 1 && raw.startsWith('"') && raw.endsWith('"'));
            const unclosedQuote = !wrapped && (raw.startsWith('“') || raw.startsWith('"'));
            if (raw && !unclosedQuote && !/[\r\n]/.test(raw)) {
              const query = wrapped ? raw.slice(1, -1) : raw;
              const fixed = '未找到与“' + query + '”匹配的设置。' + settingsSearchHint(query);
              if (trimmed.length <= MAX_INLINE_MISS_LEN) cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["general", "appearance", "models", "account", "application", "browser", "customizations", "shortcuts", "keyboard", "notifications", "privacy", "billing", "workspace", "project", "projects", "workspaces", "automations", "agent", "labs", "computer", "remote", "mcp", "plugins", "permissions", "rules", "skills", "workflows", "hooks"], (trimmed, text) => {
      const settingsBreadcrumbMatch = trimmed.match(/^([^›\r\n]{2,40})\s+›\s+([^›\r\n]{2,80})$/);
      if (settingsBreadcrumbMatch) {
        const leftRaw = settingsBreadcrumbMatch[1].trim();
        const rightRaw = settingsBreadcrumbMatch[2].trim();
        if (SETTINGS_BREADCRUMB_SCREENS.has(leftRaw.toLowerCase())) {
          const leftCn = translateString(leftRaw);
          const rightCn = translateString(rightRaw);
          if (leftCn !== leftRaw || rightCn !== rightRaw) {
            const fixed = leftCn + ' › ' + rightCn;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
        }
      }
    }],
    [["add","remove","shortcut"], (trimmed, text) => {
      const shortcutMatch = trimmed.match(/^(Add shortcut|Remove shortcut|Shortcut)(?:\s+(?!for(?:\s|$))(.{1,45}?))?\s+for\s+(.{1,140})$/);
          if (shortcutMatch) {
            const [, operation, keys, action] = shortcutMatch;
            const actionTrimmed = action.trim();
            const validKeys = !keys || isLikelyShortcutKeys(keys);
            if (validKeys && actionTrimmed && !/(?:^|[^.])\.$|[?!]$/.test(actionTrimmed)) {
              const keyPart = keys ? ' ' + keys.trim() : '';
              const fixed = `${SHORTCUT_OP_LABELS[operation]}${keyPart}（${translateString(actionTrimmed)}）`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["hey","welcome","good"], (trimmed, text) => {
      // ===== 首页问候语（3 组模板 × 有/无用户名） =====
          if (/^(?:Hey|Welcome back|Good to see you)/i.test(trimmed)) {
            for (let gi = 0; gi < GREETING_RULES.length; gi++) {
              const gm = GREETING_RULES[gi][0].exec(trimmed);
              if (gm) {
                const fixed = GREETING_RULES[gi][1](gm[1]);
                cacheSet(trimmed, fixed);
                return replaceTrimmed(text, trimmed, fixed);
              }
            }
          }
    }],
    [["your"], (trimmed, text) => {
      // ===== 账号方案提示（Your Plan: xxx） =====
          const mYourPlan = /^Your Plan:\s*(.+)$/i.exec(trimmed);
          if (mYourPlan) {
            const fixed = '当前方案：' + (PLAN_MAP[mYourPlan[1].trim().toLowerCase()] || mYourPlan[1]);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["changes"], (trimmed, text) => {
      // ===== 第三方模型访问与下线公告 =====
          if (/^Changes to third-party model access$/i.test(trimmed)) {
            const fixed = '第三方模型访问方式调整';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+(?:now\s+)?available on paid Pro and Ultra plans\.\s*Third-party model access will no longer be available on your current plan starting on\s*(.+?)\.$/i.exec(trimmed))) {
            const fixed = ((_m, models, d) => {
              const cn = (d || '').replace(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/, (_mm, mon, day, year) => {
                const idx = ENGLISH_MONTHS[mon.toLowerCase()];
                return idx ? (year + ' 年 ' + idx + ' 月 ' + day + ' 日') : d;
              });
              const parts = models.split(/\s+and\s+/i);
              const modelsCn = parts.length === 2 ? parts.join(' 与 ') : parts.join('、');
              return modelsCn + ' 现已在付费 Pro 与 Ultra 方案中提供。自 ' + cn + '起，你当前方案将不再提供第三方模型访问。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/will be removed/i.test(trimmed) && /^(?:((?:(?![.!?]\s).)*(?![.!?]\s)\S)\s+)?will be removed(?:\s+from Antigravity)?\s+on\s+(.+?)\.?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(?:((?:(?![.!?]\s).)*(?![.!?]\s)\S)\s+)?will be removed(\s+from Antigravity)?\s+on\s+(.+?)\.?$/i, (_m, model, fromAgy, d) => {
              const cn = (d || '').replace(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/, (_mm, mon, day, year) => {
                const idx = ENGLISH_MONTHS[mon.toLowerCase()];
                return idx ? (year + ' 年 ' + idx + ' 月 ' + day + ' 日 ') : (d + ' ');
              }).trim();
              const subj = !model ? '' : (/^this model$/i.test(model.trim()) ? '此模型' : (model.trim() + ' '));
              const suffix = fromAgy ? '从 Antigravity 移除。' : '移除。';
              return subj + '将于 ' + cn + suffix;
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([A-Za-z0-9._ -]*[A-Za-z0-9._-])\s+that\s+may\s+offload\s+routine\s+steps\s+to\s+([A-Za-z0-9._ -]*[A-Za-z0-9._-])\.\s*Same\s+([A-Za-z0-9._ -]*[A-Za-z0-9._-])-level\s+quality,\s*fewer\s+tokens\s+used\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '由 $1 主导，可将常规步骤分流至 $2 执行。保持 $3 级输出质量，消耗更少 Token。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["effort"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Effort isn't adjustable for\s+(.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '无法为 $1 调整思考档位。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["introducing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Introducing\s+((?:Gemini|Claude|GPT|Gemma|Veo|Imagen)(?:\s+[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*){1,5})([!.]?)$/i.exec(trimmed))) {
            const fixed = ((_m, model, punc) => {
              return '全新推出 ' + model + (punc === '!' ? '！' : '');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+currently available to\s+(.+?)\s+subscribers?\.$/i.exec(trimmed))) {
            const fixed = ((_m, models, audience) => {
              const a = String(audience)
                .replace(/\bUltra and paid Pro plans?\b/gi, 'Ultra 与付费 Pro 方案')
                .replace(/\bpaid Pro and Ultra plans?\b/gi, '付费 Pro 与 Ultra 方案')
                .replace(/\band\b/gi, '与')
                .replace(/\bpaid\b/gi, '付费')
                .replace(/\bplans?\b/gi, '方案');
              const lead = /^[A-Za-z0-9]/.test(a) ? ' ' : '';
              const tail = /[A-Za-z0-9]$/.test(a) ? ' ' : '';
              return models + ' 目前仅向' + lead + a + tail + '订阅用户提供。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+not available (?:on|in) your (?:current )?plan\.$/i.exec(trimmed))) {
            const fixed = ((_m, model) => model + ' 在你当前方案中不可用。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const shortWindowLimitMatch = /^(\d+)\s*([smhd])\s+limit$/i.exec(trimmed);
      if (shortWindowLimitMatch) {
        const unitMap = { s: ' 秒限额', m: ' 分钟限额', h: ' 小时限额', d: ' 天限额' };
        const fixed = shortWindowLimitMatch[1] + unitMap[shortWindowLimitMatch[2].toLowerCase()];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== 用量窗口与配额重置时间 =====
          if ((_rx = /^(.+?),\s*resets?\s+in\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, label, t) => {
              const labelMap = {
                'weekly limit': '每周限额',
                'daily limit': '每日限额',
                'hourly limit': '每小时限额',
                'monthly limit': '每月限额',
                '5-hour limit': '5 小时限额',
                'five-hour limit': '5 小时限额',
                'five hour limit': '5 小时限额'
              };
              const labelCn = labelMap[label.trim().toLowerCase()] || translateString(label.trim());
              return labelCn + '，' + formatDurationCn(t) + '后重置';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^Resets?\s+in\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => formatDurationCn(t) + '后重置').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+(?:\.\d+)?)%\s*left$/i.exec(trimmed))) {
            const fixed = ((_m, pct) => pct + '% 可用').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+(?:\.\d+)?)%\s+remaining$/i.exec(trimmed))) {
            const fixed = ((_m, pct) => pct + '% 剩余').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const m = /^(\d+(?:\.\d+)?)%\s+used$/i.exec(trimmed);
      if (m) {
        const fixed = m[1] + '% 已使用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["your"], (trimmed, text) => {
      // ===== 配额用尽 / 重置切换模型提示（覆盖官方全部变体，兼容 this model 与动态时间戳，避免 \s+(.+?)\s+ 回溯） =====
          const modelQuotaExhaustedMatch = trimmed.match(/^Your quota for[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(will reset on[ \t]+(\S[^\r\n]*?)|has been reached)\.\s*Switch to another available model to continue\.?$/i);
          if (modelQuotaExhaustedMatch) {
            const [, rawModel, , resetAt] = modelQuotaExhaustedMatch;
            const modelText = rawModel.trim();
            const subj = /^this model$/i.test(modelText) ? '此模型' : (modelText + ' ');
            const fixed = resetAt
              ? `${subj}的配额将于 ${resetAt.trim()} 重置。请切换至其他可用模型以继续。`
              : `${subj}的配额已用尽。请切换至其他可用模型以继续。`;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["your"], (trimmed, text) => {
      const modelQuotaStandaloneMatch = trimmed.match(/^Your quota for[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:resets[ \t]+(?:at|on)[ \t]+(\S[^\r\n]*?)|(has been reached))\.?$/i);
          if (modelQuotaStandaloneMatch) {
            const [, rawModel, resetWhen] = modelQuotaStandaloneMatch;
            const modelText = rawModel.trim();
            const subj = /^this model$/i.test(modelText) ? '此模型' : (modelText + ' ');
            const fixed = resetWhen
              ? `${subj}的配额将于 ${resetWhen.trim()} 重置。`
              : `${subj}的配额已用尽。`;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","your","to"], (trimmed, text) => {
      // ===== AI 点数不足 / 基础配额刷新 / 超额启用提示（覆盖官方全部 3 段动态组合，兼容 at least N / more / this model） =====
          if (/^(?:You need (?:at least \d+(?:,\d+)*|more) AI Credits to send messages\.|Your plan['’]s baseline quota will refresh on |Your 5-hour usage limit has been reached\.|To continue using this model now,\s*enable AI Credit overages\.?)/i.test(trimmed)) {
            let rest = trimmed;
            let needPart = '';
            let refreshPart = '';
            let overagePart = '';
      
            const needMatch = rest.match(/^You need (?:at least\s+(\d+(?:,\d+)*)|more)\s+AI Credits to send messages\.\s*To continue using\s+(.+?)\s+now,\s*purchase more AI Credits\.?(?:\s+|$)/i);
            if (needMatch) {
              const [, credits, rawModel] = needMatch;
              const modelText = rawModel.trim();
              const continueClause = /^this model$/i.test(modelText)
                ? '若要立即继续使用此模型，请购买更多 AI 点数。'
                : `若要立即继续使用 ${modelText}，请购买更多 AI 点数。`;
              const needPrefix = credits ? `发送消息至少需要 ${credits} 个 AI 点数。` : '发送消息需要更多 AI 点数。';
              needPart = needPrefix + continueClause;
              rest = rest.slice(needMatch[0].length).trim();
            }
      
            const overageMatch = rest.match(/(?:^|\s+)To continue using this model now,\s*enable AI Credit overages\.?$/i);
            if (overageMatch) {
              overagePart = '若要立即继续使用此模型，请开启 AI 点数超限使用。';
              rest = rest.slice(0, rest.length - overageMatch[0].length).trim();
            }
      
            if (rest) {
              const refreshMatch = rest.match(/^Your plan['’]s baseline quota will refresh on\s+(.+?)\.?$/i);
              const fiveHourMatch = rest.match(/^Your 5-hour usage limit has been reached\.(?:\s+It will refresh on\s+(.+?)\.?)?$/i);
              if (refreshMatch) {
                refreshPart = `您当前方案的基础配额将于 ${refreshMatch[1].trim()} 刷新。`;
                rest = '';
              } else if (fiveHourMatch) {
                refreshPart = fiveHourMatch[1]
                  ? `您的 5 小时用量上限已达，将于 ${fiveHourMatch[1].trim()} 刷新。`
                  : '您的 5 小时用量上限已达。';
                rest = '';
              }
            }
      
            const combined = needPart + refreshPart + overagePart;
            if (combined && !rest) {
              cacheSet(trimmed, combined);
              return replaceTrimmed(text, trimmed, combined);
            }
          }
    }],
    [["use"], (trimmed, text) => {
      // ===== Hydrogen 模型推荐提示（兼容动态下线日期与合法英文日期强校验） =====
          const hydrogenTooltipMatch = trimmed.match(/^Use Hydrogen for better quality with lower quota usage\.(?:\s+(.+))?$/i);
          if (hydrogenTooltipMatch) {
            const [, trailingText = ''] = hydrogenTooltipMatch;
            const leavingMatch = /leaving on\s+/i.test(trailingText)
              ? trailingText.match(/^(?:(.*?\S)\s+)?(?:is\s+)?leaving on\s+(.+?)\.?$/i)
              : null;
            let fixed = '使用 Hydrogen 可获得更好的质量，同时消耗更少配额。';
            const leavingDateCn = leavingMatch ? parseEnglishDateCn(leavingMatch[2]) : null;
            if (leavingMatch && leavingDateCn) {
              fixed += formatLeavingSubjectCn(leavingMatch[1]) + '将于 ' + leavingDateCn + '下线。';
            } else if (trailingText) {
              fixed += translateString(trailingText);
            }
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 模型下线日期提示（严格要求合法英文月日日期 + 已知模型/this model 约束，杜绝误伤自然英文句子） =====
          const modelLeavingMatch = /leaving on\s+/i.test(trimmed)
            ? trimmed.match(/^(?:(.*?\S)\s+)?(?:is\s+)?leaving on\s+(.+?)\.?$/i)
            : null;
          if (modelLeavingMatch) {
            const [, rawModel, rawDate] = modelLeavingMatch;
            const dateCn = parseEnglishDateCn(rawDate);
            const modelTrimmed = (rawModel || '').trim();
            const subjectOk = !modelTrimmed || (modelTrimmed.length <= 64 && MODEL_LEAVING_SUBJECT_RE.test(modelTrimmed));
            if (dateCn && subjectOk) {
              const fixed = formatLeavingSubjectCn(modelTrimmed) + '将于 ' + dateCn + '下线。';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["available"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Available AI Credits:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '可用 AI 点数：' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["use"], (trimmed, text) => {
      // ===== 声音选择弹窗按钮（严格限定已知语音音色白名单，防止误伤 Use Default / Use Sandbox） =====
          if (/^Use\s+([A-Za-z0-9_-]+)$/i.test(trimmed)) {
            const voiceCandidate = trimmed.replace(/^Use\s+/i, '');
            if (VOICE_NAMES.has(voiceCandidate.toLowerCase())) {
              const fixed = '使用 ' + voiceCandidate;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["use"], (trimmed, text) => {
      if (/^Use$/.test(trimmed)) {
            const fixed = '使用';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 键盘快捷键排队提示 =====
          if (trimmed.endsWith('Queues after the turn') && /^(.*?\S)\s+Queues after the turn$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+Queues after the turn$/, (_m, key) => key + ' 在当前轮次结束后排队');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith('Sends immediately') && /^(.*?\S)\s+Sends immediately$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+Sends immediately$/, (_m, key) => key + ' 立即发送');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith('On empty prompt, sends next in queue') && /^(.*?\S)\s+On empty prompt, sends next in queue$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+On empty prompt, sends next in queue$/, (_m, key) => key + ' 输入框为空时，发送队列中的下一条');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sets"], (trimmed, text) => {
      // ===== 开发者设置 workspaceUri 说明 =====
          if (/^Sets the .workspaceUri. URL parameter and reloads, repointing the active workspace\./.test(trimmed)) {
            const fixed = '设置 workspaceUri URL 参数并重新加载，从而把当前工作区指向新的位置。可从已有项目中选择文件夹，或输入自定义 URI（例如 file:///path/to/workspace）。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["quote"], (trimmed, text) => {
      let _rx;
      // ===== 对话区选中文本浮动引用按钮与 /btw 提问按钮（支持多修饰键如 Ctrl+Shift+L） =====
          if ((_rx = /^Quote(?:\s+((?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+))?$/i.exec(trimmed))) {
            const fixed = ((_m, shortcut) => {
              return shortcut ? ('引用 ' + formatShortcut(shortcut)) : '引用';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ask"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ask(?:\s+|\s*\/\s*)btw(?:\s+((?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+))?$/i.exec(trimmed))) {
            const fixed = ((_m, shortcut) => {
              return shortcut ? ('通过 /btw 提问 ' + formatShortcut(shortcut)) : '通过 /btw 提问';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send","queue"], (trimmed, text) => {
      // ===== 输入框发送按钮快捷键悬浮提示（Send Message / Queue Message / Send Immediately + Enter/Ctrl+Enter/⌘⏎/⌥⏎） =====
          const sendTooltipMatch = trimmed.match(/^(Send Message|Queue Message|Send Immediately)\s+(\(?(?:(?:Ctrl|Cmd|Alt|Shift|Option|Meta)\+)*Enter\)?|\(?[⌘⌥⌃⇧]*[⏎↵]\)?)$/i);
          if (sendTooltipMatch) {
            const sendActionMap = {
              'send message': '发送消息',
              'queue message': '排队发送消息',
              'send immediately': '立即发送',
            };
            const fixed = sendActionMap[sendTooltipMatch[1].toLowerCase()] + ' ' + sendTooltipMatch[2];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sort"], (trimmed, text) => {
      // ===== 置顶对话排序菜单动态双重保障 =====
          if (/^Sort By$/i.test(trimmed)) {
            const fixed = '排序方式';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^Last Updated$/i.test(trimmed)) {
            const fixed = '最近更新';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["custom"], (trimmed, text) => {
      if (/^Custom Order$/i.test(trimmed)) {
            const fixed = '自定义排序';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["developer"], (trimmed, text) => {
      // ===== 扩展市场分类货架与自动化面板动态保障 =====
          if (/^Developer\s+(?:Tools|工具)$/i.test(trimmed)) {
            const fixed = '开发者工具';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No\s+(?:automations?|自动化)\s+yet$/i.test(trimmed)) {
            const fixed = '暂无自动化';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["google"], (trimmed, text) => {
      if (/^Google does not control the availability or functionality of third party developer tools\..*found here:\s*$/i.test(trimmed)) {
            const fixed = 'Google 不控制第三方开发者工具的可用性或功能。连接到你的 Antigravity 实例的第三方开发者工具数据可能会与 Google 共享。Google 将根据 Google 隐私权政策保护此类数据，详情请参阅：';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search customizations\.{1,3}$/i.test(trimmed)) {
            const fixed = '搜索自定义项...';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["search","__other__"], (trimmed, text) => {
      if (/^(?:Search|搜索)\s+shortcuts\.{1,3}$/i.test(trimmed)) {
            const fixed = '搜索快捷键...';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure\s+allowed\s+and\s+denied\s+URLs\s+for\s+the\s+browser\s+subagent\s*\(invoked\s+with\s+\/browser\)\.\s*Requires\s+Google\s+Chrome\.?$/i.test(trimmed)) {
            const fixed = '配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要 Google Chrome。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["choose"], (trimmed, text) => {
      if (/^Choose\s+Antigravity(?:'s)?\s+Voice$/i.test(trimmed)) {
            const fixed = '选择 Antigravity 的声音';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["clear","__other__"], (trimmed, text) => {
      if (/^(?:Clear|清除)\s+and\s+friendly$/i.test(trimmed)) {
            const fixed = '清晰友好';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["modified"], (trimmed, text) => {
      // ===== 设置面板与删除项目对话统计动态规则（严格锚定，杜绝劫持命令行/日志文本与空白回溯） =====
          if (/^Modified\s+in\s+([a-zA-Z0-9_\-/.]+)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Modified\s+in\s+([a-zA-Z0-9_\-/.]+)$/i, '已在 $1 中修改');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+active[ \t]+conversations?[ \t]+and[ \t]+(\d+)[ \t]+archived[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个活跃对话与 $3 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+active[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个活跃对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+archived[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:(?:including|包括|包含)\s+)?(\d+)\s+active\s+conversations?\s+and\s+(\d+)\s+archived\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '包含 $1 个活跃对话与 $2 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+active\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个活跃对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+archived\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reconnecting"], (trimmed, text) => {
      let _rx;
      // ===== 远程 SSH 交互与连接状态动态保障（长句在前，防止被短句遮蔽） =====
          if ((_rx = /^Reconnecting to (.+?)(?:\.{1,3}|[…⋯])?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在重新连接到 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["disconnected"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Disconnected from (.+?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已断开与 $1 的连接');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agents"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agents keep running on (.+?) unless its server stopped\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '智能体将在 $1 上继续运行（除非其服务端已停止）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agents"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agents keep running on (.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '智能体将在 $1 上继续运行。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connect"], (trimmed, text) => {
      if (/^Connect to Google Workspace, including Docs, Sheets, Slides, Drive, Calendar(?:, and Gmail)?[.…⋯]?$/i.test(trimmed)) {
            const fixed = '连接到 Google Workspace，包括 Google 文档、表格、幻灯片、云端硬盘、日历' + (trimmed.includes('Gmail') ? '和 Gmail。' : '。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["stop"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stop the Antigravity server on (.+?)\?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '停止 $1 上的 Antigravity 服务端？');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      // ===== 对话排队发送、模型档位、侧边提问、Worktree 与工具动态匹配 =====
          if ((_rx = /^Send\s+all\s*\((\d+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '全部发送 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      if (/^Send\s+all$/i.test(trimmed)) {
            const fixed = '全部发送';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 项目选择器克隆子菜单副标题（gad(): `${repoLabel} · Clone locally` / `Open in Remote` / `Cloning locally…`）
          // 必须前置高于下方档位/状态 `·` 规则，并短路已译中文确保二次幂等且绝不误伤如 Max/Low/High/Compacting 等仓库名
          if (trimmed.includes('·') && /^([^\r\n]*\S)\s*·\s*(Clone locally|Open in Remote|Cloning locally…|Cloning locally\.\.\.|克隆到本地|在远程打开|正在克隆到本地…|正在克隆到本地\.\.\.)$/.test(trimmed)) {
            const cloneActMap = {
              'Clone locally': '克隆到本地',
              'Open in Remote': '在远程打开',
              'Cloning locally…': '正在克隆到本地…',
              'Cloning locally...': '正在克隆到本地...',
            };
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s*·\s*(Clone locally|Open in Remote|Cloning locally…|Cloning locally\.\.\.|克隆到本地|在远程打开|正在克隆到本地…|正在克隆到本地\.\.\.)$/,
              (_m, repoLabel, act) => repoLabel + ' · ' + (cloneActMap[act] || act)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["purchase","send","sign","delete","share","sensitive"], (trimmed, text) => {
      if (/^(Purchase|Send|Sign in|Delete|Share|Sensitive action)\s*·\s*(click|type|press|scroll|key|submit)$/i.test(trimmed)) {
            const actMap = { purchase: '购买', send: '发送', 'sign in': '登录', delete: '删除', share: '共享', 'sensitive action': '敏感操作' };
            const opMap = { click: '点击', type: '输入', press: '按键', scroll: '滚动', key: '按键', submit: '提交' };
            const fixed = trimmed.replace(
              /^(Purchase|Send|Sign in|Delete|Share|Sensitive action)\s*·\s*(click|type|press|scroll|key|submit)$/i,
              (_m, a, o) => (actMap[a.toLowerCase()] || a) + ' · ' + (opMap[o.toLowerCase()] || o)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 浏览器指针状态（前置高于档位 `·` 规则，排除 Agent: 专属前缀并短路已译中文状态确保二次幂等，避免 "Max · 输入中" 把智能体名 Max 误译为“最高”）
          if (trimmed.includes('·') && !/^Agent:\s*/i.test(trimmed)) {
            const mPtr = trimmed.match(/^([^\r\n·]{1,60})(?:\s+·\s+(press|select|typing|scroll ↕|pointer|looking|点击|选择|输入中|滚动 ↕|指针|查看中))?(?:\s+·\s+(waiting for the pointer|等待光标))?$/);
            if (mPtr && (mPtr[2] || mPtr[3])) {
              const intentMap237 = {
                press: '点击',
                select: '选择',
                typing: '输入中',
                'scroll ↕': '滚动 ↕',
                pointer: '指针',
                looking: '查看中'
              };
              const fixed = mPtr[1].trimEnd() +
                (mPtr[2] ? ' · ' + (intentMap237[mPtr[2]] || mPtr[2]) : '') +
                (mPtr[3] ? ' · 等待光标' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["low","medium","high","xhigh","extra","max"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Low|Medium|High|XHigh|Extra\s+High|Extra|Max)\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, tier, ctx) => {
                      const ctxTrim = ctx.trim();
              const mAgentTile = ctxTrim.match(/^(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i);
              if (mAgentTile) {
                const actCn = /focus/i.test(mAgentTile[2]) ? '聚焦此视图' : '返回全部智能体';
                return (TIER_MAP[tier.trim().toLowerCase()] || tier) + ' · ' + translateString(mAgentTile[1]) + '（' + actCn + '）';
              }
              return (TIER_MAP[tier.trim().toLowerCase()] || tier) + ' · ' + ctx;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+models\s+selected$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已选择 $1 个模型');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^\+(\d+)\s+attachments?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '+$1 个附件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Send\s+now:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '立即发送：' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["view"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^View\s+Diff\s+for\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '查看 ' + v + ' 的差异').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["there"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^There was an error determining the code changes that this undo action will make:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '确定此撤销操作将产生的代码更改时出错：' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["step"], (trimmed, text) => {
      let _rx;
      // ===== 自动化调度、分步向导与侧边提问动态保障（已修复全部单反斜杠漏转义） =====
          if ((_rx = /^Step\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '第 $1 步，共 $2 步');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit side question title:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '编辑侧边提问标题：' + t.trim()).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reply"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reply to\s+(.+?)(?:\s+\(Esc to minimize\))?$/i.exec(trimmed))) {
            const fixed = '回复 ' + _rx[1] + (/\(Esc to minimize\)$/i.test(trimmed) ? '（按 Esc 最小化）' : '');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["new","create"], (trimmed, text) => {
      if (/^(?:New|Create)\s+(automation|scheduled task)$/i.test(trimmed)) {
            const isCreate = /^Create/i.test(trimmed);
            const isAuto = /automation$/i.test(trimmed);
            const fixed = (isCreate ? '创建' : '新建') + (isAuto ? '自动化' : '定时任务');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["next"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Next run (today|tomorrow) around (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d, t) => '下次运行：' + (/today/i.test(d) ? '今天 ' : '明天 ') + t + ' 左右').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["next"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Next run on (.+?) around (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '下次运行：$1 $2 左右');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [['every', 'monthly', 'daily', 'weekdays', 'weekends', ...SCHEDULE_DAYS.keys()], (trimmed, text) => {
      const fixed = formatAutomationSchedule(trimmed);
      if (!fixed) return;
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }],
    [["every"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Every\s+(\d+)\s+(hours?|minutes?)(?:\s+on\s+(.+))?$/i.exec(trimmed))) {
            const fixed = ((_m, n, u, d) => '每 ' + n + (/hour/i.test(u) ? ' 小时' : ' 分钟') + (d ? '（' + d + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["daily","weekdays","weekends"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Daily|Weekdays|Weekends) at (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, p, t) => {
              const map = { daily: '每天 ', weekdays: '每个工作日 ', weekends: '每个周末 ' };
              return (map[p.toLowerCase()] || p + ' ') + t;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["monthly"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Monthly on the\s+(\d+)(?:st|nd|rd|th)\s+at\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '每月 $1 日 $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["not"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Not connected to (.+?)$/i.exec(trimmed))) {
            const fixed = ((_m, h) => '未连接到 ' + h).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["compacting"], (trimmed, text) => {
      let _rx;
      // ===== 侧边栏、分支、浏览器与 Hooks 动态短语 =====
          if ((_rx = /^Compacting\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, dur) => '正在压缩上下文 · ' + dur).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["model"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Model unavailable,\s*retrying(?:\s+in\s+(\d+s))?(?:\s*\(attempt\s+(\d+)\/(\d+)\))?$/i.exec(trimmed))) {
            const fixed = ((_m, waitSec, cur, max) => {
                const base = waitSec ? ('模型暂不可用，将在 ' + waitSec + ' 后重试') : '模型暂不可用，正在重试';
                return (cur && max) ? (base + '（第 ' + cur + '/' + max + ' 次尝试）') : base;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["using"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Using browser\s*\((\d+s)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在使用浏览器 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["using"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Using browser\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, target) => {
              const t = target
                .replace(/^Thinking\s*\((\d+s)\)[.…]*$/i, '思考中 ($1)…')
                .replace(/^Thinking[.…]*$/i, '思考中…');
              return '正在使用浏览器 · ' + t;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["marked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Marked\s+(\d+)\s+conversations?\s+as\s+read$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已将 $1 个对话标为已读');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+pinned\s+conversations?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个置顶对话');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["detached"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Detached at\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, rev) => '游离于 ' + rev).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["branch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Branch,\s*current:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, br) => '分支，当前：' + br).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No handlers configured for\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, ev) => '尚未为 ' + ev + ' 配置处理程序').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Add New Handler to\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, ev) => '向 ' + ev + ' 添加新处理程序').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["managed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Managed by the[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(automation|plugin)$/i.exec(trimmed))) {
            const fixed = ((_m, name, kind) => {
              return /automation/i.test(kind) ? ('由自动化任务 ' + name + ' 托管') : ('由插件 ' + name + ' 托管');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== 扩展市场通用模式匹配 =====
          if ((_rx = /^(.*\S)\s+plugin for Antigravity$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'Antigravity 的 $1 插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The first (.+) tool call opens a browser window to authorize your workspace[.。]?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '首次调用 $1 工具时会打开浏览器窗口以授权你的工作区。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["teamwork"], (trimmed, text) => {
      if (trimmed.startsWith("Teamwork Graph CLI is Atlassian's agent-first interface")) {
            const fixed = "Teamwork Graph CLI 是 Atlassian 专为智能体打造的工作上下文接口：汇集 Jira 议题、Confluence 页面、Bitbucket PR 以及连接的第三方数据源。专为 Antigravity 等编码智能体量身定制，由 Atlassian 上下文图谱驱动。试试说：“根据此 PR 起草一个 Jira issue 并关联到史诗”。安装后运行 /twg-setup 将 Atlassian Teamwork Graph CLI 连接到 Antigravity。";
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See\s+(\d+)\s+more$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '查看其余 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+less$/i.test(trimmed)) {
            const fixed = '收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+more\s+in\s+(.+)$/i.test(trimmed)) {
            const rawGroup = trimmed.replace(/^See\s+more\s+in\s+/i, '').trim();
            const groupCn = /^See\s+(?:more|less)\s+in\s+/i.test(rawGroup) ? rawGroup : translateString(rawGroup);
            const fixed = '在“' + groupCn + '”中查看更多';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+less\s+in\s+(.+)$/i.test(trimmed)) {
            const rawGroup = trimmed.replace(/^See\s+less\s+in\s+/i, '').trim();
            const groupCn = /^See\s+(?:more|less)\s+in\s+/i.test(rawGroup) ? rawGroup : translateString(rawGroup);
            const fixed = '在“' + groupCn + '”中收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["install"], (trimmed, text) => {
      // 收紧后的 Install / Uninstall 动态规则：仅允许宾语 <= 3 词且不含连词介词与句末标点
          if (/^Install\s+(.+)$/i.test(trimmed)) {
            const target = trimmed.replace(/^Install\s+/i, '').trim();
            const tWords = target.split(/\s+/);
            if (tWords.length <= 3 && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(target) && !/[.!?]$/.test(target)) {
              const fixed = '安装 ' + translateString(target);
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["uninstall"], (trimmed, text) => {
      if (/^Uninstall\s+(.+)$/i.test(trimmed)) {
            const target = trimmed.replace(/^Uninstall\s+/i, '').trim();
            const tWords = target.split(/\s+/);
            if (tWords.length <= 3 && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(target) && !/[.!?]$/.test(target)) {
              const fixed = '卸载 ' + translateString(target);
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+(?:tools?|工具)\s+enabled$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已启用 $1 个工具');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      if (/^Loading (?:plugin|skill|bundle)[.…]*$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '正在加载插件组合包...' : (/skill/i.test(trimmed) ? '正在加载技能...' : '正在加载插件...');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^(?:Last 提示词|Last Prompt)$/i.test(trimmed)) {
            const fixed = '最新提示词';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+(\d+)\s+days?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 天');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+(\d+)\s+hours?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 小时');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+breakdowns?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示 $1 项明细');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide\s+breakdowns?$/i.test(trimmed)) {
            const fixed = '隐藏明细';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      // ===== 智能体执行标签、工具组与步骤状态动态匹配 =====
          if ((_rx = /^Ran\s+命令:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '已运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+命令:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '正在运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ran\s+(\d+)\s*(?:commands|命令)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+(\d+)\s*(?:commands|命令)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?,\s*edited\s+(\d+)\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const isArt = /artifacts?$/i.test(trimmed);
            const fixed = trimmed.replace(/^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?,\s*edited\s+(\d+)\s+(?:files?|artifacts?)$/i,
              isArt ? '已探索 $1 个文件，已执行 $2 条命令，已编辑 $3 个产物' : '已探索 $1 个文件，已执行 $2 条命令，已编辑 $3 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?,\s*editing\s+(\d+)\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const isArt = /artifacts?$/i.test(trimmed);
            const fixed = trimmed.replace(/^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?,\s*editing\s+(\d+)\s+(?:files?|artifacts?)$/i,
              isArt ? '正在探索 $1 个文件，正在运行 $2 条命令，正在编辑 $3 个产物' : '正在探索 $1 个文件，正在运行 $2 条命令，正在编辑 $3 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*ran\s+commands?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已探索文件、已执行命令、已编辑产物' : '已探索文件、已执行命令、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*running\s+commands?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在探索文件、运行命令、编辑产物' : '正在探索文件、运行命令、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已探索 $1 个文件，已执行 $2 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在探索 $1 个文件，正在运行 $2 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*ran\s+commands?$/i.test(trimmed)) {
            const fixed = '已探索文件，已执行命令';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*running\s+commands?$/i.test(trimmed)) {
            const fixed = '正在探索文件，正在运行命令';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      if (/^Running\s+commands?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在运行命令、编辑产物' : '正在运行命令、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      if (/^Ran\s+commands?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已执行命令、已编辑产物' : '已执行命令、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已探索文件、已编辑产物' : '已探索文件、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在探索文件、编辑产物' : '正在探索文件、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ran\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Explored\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已探索 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exploring\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在探索 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已编辑 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["editing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Editing\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在编辑 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited\s+(\d+)\s+artifacts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已编辑 $1 个产物');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["editing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Editing\s+(\d+)\s+artifacts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在编辑 $1 个产物');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      // ===== 具体工具步骤行模式 =====
          if ((_rx = /^Ran\s+command:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '已运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+command:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '正在运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting for command completion \(up to (\d+) seconds\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待命令执行完成（最多 $1 秒）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rejected"], (trimmed, text) => {
      if (/^Rejected sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '已拒绝向命令发送终止请求' : '已拒绝向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sent"], (trimmed, text) => {
      if (/^Sent (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '已向命令发送终止请求' : '已向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["suggested"], (trimmed, text) => {
      if (/^Suggested sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '建议向命令发送终止请求' : '建议向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sending"], (trimmed, text) => {
      if (/^Sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '正在向命令发送终止请求' : '正在向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '向命令发送终止请求时出错' : '向命令发送输入时出错';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled edit to (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消对 ' + f + ' 的编辑').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled creation of (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消创建 ' + f).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled deletion of (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消删除 ' + f).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled\s+(.+)$/.exec(trimmed)) && !/^(?:creation|edit|deletion|removal|bookmark)\b/i.test(_rx[1])) {
            const fixed = '已取消 ' + _rx[1];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["used"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Used MCP tool:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用 MCP 工具: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["used"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Used tool:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用工具: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["generated"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Generated image:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '生成图像: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["browser"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Browser task:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '浏览器任务: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opened"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opened browser:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '已打开浏览器: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Read URL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '读取 URL: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched web:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '网页搜索: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invoked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invoked subagent:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用子智能体: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched for files:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '搜索文件: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched for\s+"([^"]+)"$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '搜索: "' + q + '"').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["code"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Code search:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '代码搜索: ' + q).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["internal"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Internal search:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '内部搜索: ' + q).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["listed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Listed directory\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '列出目录: ' + d).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No more older messages(?:,\s*showing\s+(\d+)\s+of\s+(\d+))?$/i.exec(trimmed))) {
            const fixed = ((_m, a, b) => {
              return a && b ? ('已无更早的历史消息（共显示 ' + a + ' / ' + b + ' 条）') : '已无更早的历史消息';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select model,\s*current:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, m) => '选择模型，当前为: ' + m).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opens"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opens external link:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, u) => '打开外部链接: ' + u).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const cloudSignInsMatch = trimmed.match(
            /^Sign-ins to (.+?) are kept in the cloud with your account\.?(?:\s+(Other credentials stay on this machine\.?))?(?:\s+(Credentials are only sent to the domains listed\.?))?$/i
          );
          if (cloudSignInsMatch) {
            let fixed = '登录到 ' + cloudSignInsMatch[1] + ' 的凭据将随你的账户保存在云端。';
            if (cloudSignInsMatch[2]) fixed += '其他凭据仅保存在本机。';
            if (cloudSignInsMatch[3]) fixed += '凭据只会发送到下方列出的域名。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["site"], (trimmed, text) => {
      const siteDataClearedMatch = trimmed.match(/^Site data cleared for (.+?)\.?$/i);
          if (siteDataClearedMatch) {
            const fixed = '已清除 ' + siteDataClearedMatch[1] + ' 的站点数据。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      const clearSiteDataFailedMatch = trimmed.match(/^Could not clear site data for (.+?)\.?$/i);
          if (clearSiteDataFailedMatch) {
            const fixed = '无法清除 ' + clearSiteDataFailedMatch[1] + ' 的站点数据。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Send feedback as\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, u) => '以 ' + u + ' 身份发送反馈').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See all\s*\(([^)]+)\)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '查看全部 (' + n + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see","generation","show","send"], (trimmed, text) => {
      if (/^(See all|Generation Steps|Show submitted|Show more|Send all|Show all)\s*\($/i.test(trimmed)) {
            const prefixMap = {
              'see all': '查看全部 (',
              'generation steps': '生成步骤 (',
              'show submitted': '显示已提交 (',
              'show more': '显示更多 (',
              'send all': '全部发送 (',
              'show all': '显示全部 ('
            };
            const keyLower = trimmed.replace(/\s*\($/, '').toLowerCase();
            if (prefixMap[keyLower]) {
              const fixed = prefixMap[keyLower];
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["load"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Load older messages,\s*showing\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '加载历史消息，正在显示 $1 / $2 条');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["fold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Fold lines\s+([0-9-]+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '折叠第 $1 行');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["continue"], (trimmed, text) => {
      // ===== 远程控制二维码与 WSL 动态提示（严格首尾锚定） =====
          if (/^Continue your work from another device with Remote Control\.\s*Scan the QR code or open the link below\.?$/i.test(trimmed)) {
            const fixed = '借助远程控制从另一台设备继续工作。请扫描下方二维码或打开下方链接。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["scan"], (trimmed, text) => {
      if (/^Scan the QR code or open the link below\.?$/i.test(trimmed)) {
            const fixed = '扫描下方二维码或打开下方链接。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["also"], (trimmed, text) => {
      if (/^Also\s+includes\s+(?:Global\s+Permissions|全局权限)\s+when\s+working\s+in\s+this\s+project\.?$/i.test(trimmed)) {
            const fixed = '在当前项目中工作时，亦继承全局权限配置。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["setting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Setting up WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => {
              const dCn = d
                .replace(/\s+\(Not running\)$/, '（未运行）')
                .replace(/\s+\(Sidecar disabled\)$/, '（Sidecar 已禁用）');
              return '正在配置 WSL: ' + dCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["installing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Installing into\s*(.+?)[….]*$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '正在安装到 ' + d + '…').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This folder belongs to the WSL distro "([^"]+)", but this window is connected to "([^"]+)"\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '此文件夹属于 WSL 发行版“$1”，但当前窗口连接到“$2”。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This location cannot be opened in WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, loc) => '无法在 WSL 中打开此位置: ' + loc).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The WSL distro "([^"]+)" is no longer installed\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'WSL 发行版“$1”已不再安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["antigravity"], (trimmed, text) => {
      if (/^Antigravity opened on Windows instead\.?$/i.test(trimmed)) {
            const fixed = 'Antigravity 已改为在 Windows 本地打开。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connected"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connected to WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '已连接到 WSL: ' + d).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^(?:\d+(?:\.\d+)?)?%\s*of the (?:customization )?budget is (?:available|used)[.。]?$/i.test(trimmed)) {
            let fixed = trimmed;
            if (/^%\s*of the (?:customization )?budget is available[.。]?$/i.test(trimmed)) {
              fixed = '% 的自定义额度可用。';
            } else if (/^%\s*of the (?:customization )?budget is used[.。]?$/i.test(trimmed)) {
              fixed = '% 的自定义额度已使用。';
            } else if (/available/i.test(trimmed)) {
              fixed = trimmed.replace(/^(\d+(?:\.\d+)?)%\s*of the (?:customization )?budget is available[.。]?$/i, '自定义额度尚有 $1% 可用。');
            } else if (/used/i.test(trimmed)) {
              fixed = trimmed.replace(/^(\d+(?:\.\d+)?)%\s*of the (?:customization )?budget is used[.。]?$/i, '已使用 $1% 的自定义额度。');
            }
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thought"], (trimmed, text) => {
      let _rx;
      // ===== 思考耗时、文件统计与限额动态匹配 =====
          if ((_rx = /^Thought (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '思考了 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '正在思考 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking\s*\((\d+(?:[smhd]|\s+\d+[smhd])*)\)(?:…|\.\.\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, t) => {
              const hasEllipsis = /(?:…|\.\.\.)$/.test(trimmed);
              return '正在思考 (' + t + ')' + (hasEllipsis ? '…' : '');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["working"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Working\s*·\s*(\d+(?:[smhd]|\s+\d+[smhd])*)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '正在处理 · ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["worked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Worked (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '总耗时 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^\d+ files? changed(.*)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(\d+) files? changed(.*)$/i, (_m, n, rest) => n + ' 个文件已更改' + rest);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+searches?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 次搜索');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited (.*) \+(\d+) -(\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, f, a, d) => '编辑 ' + f + ' (+' + a + ' -' + d + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 限额剩余标题动态匹配（补齐 Monthly Limit Remaining）
          if (/^(Weekly|Monthly|Five[- ]Hour|5[- ]Hour|Hourly|Daily)\s+Limit\s+Remaining$/i.test(trimmed)) {
            const lower = trimmed.toLowerCase();
            let fixed = '每周限额剩余';
            if (lower.includes('monthly')) fixed = '每月限额剩余';
            else if (lower.includes('five') || lower.includes('5')) fixed = '5 小时限额剩余';
            else if (lower.includes('hourly')) fixed = '每小时限额剩余';
            else if (lower.includes('daily')) fixed = '每日限额剩余';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","__other__"], (trimmed, text) => {
      // 配额用量与完全刷新提示（置于通用 Limit 规则之前，防止被 <prefix> <period> Limit 截胡为半中半英）
          if (/^(?:You have used some of your|您已使用了部分)\s*(?:weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily|每周|每月|5\s*小时|五小时|每小时|每日)\s*(?:limit|限额)/i.test(trimmed)) {
            let fixed = trimmed
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:weekly|每周)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每周限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:monthly|每月)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每月限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:5[- ]hour|five[- ]hour|5\s*小时|五小时)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分 5 小时限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:hourly|每小时)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每小时限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:daily|每日)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每日限额。');
            fixed = fixed.replace(/\s*(?:It will fully refresh in|它将在以下时间后完全刷新)[：:\s]*(.+?)[.。]?$/i, (_m, rest) => {
              return '它将在以下时间后完全刷新：' + formatDurationCn(rest).replace(/\s*,\s*/g, ' ').trim();
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","your"], (trimmed, text) => {
      // v2.36.0 模型页额度耗尽新句式（You have hit your ... limit / refreshes in / does not currently apply）
          if (/^(?:You have hit your|Your)\s+(?:weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit\b/i.test(trimmed)) {
            const limitCn = (rawType) => {
              const key = String(rawType || '').trim().toLowerCase().replace(/\s+/g, '-');
              if (key === 'weekly') return '每周';
              if (key === 'monthly') return '每月';
              if (key === '5-hour' || key === 'five-hour') return '5 小时';
              if (key === 'hourly') return '每小时';
              if (key === 'daily') return '每日';
              return rawType;
            };
            const formatLimitPhrase = (rawType) => {
              const cn = limitCn(rawType);
              return /^\d/.test(cn) ? ` ${cn}限额` : `${cn}限额`;
            };
            const cleanDuration = (dur) => formatDurationCn(dur).replace(/\s*,\s*/g, ' ').trim();
            const formatAfterDuration = (dur) => {
              const d = cleanDuration(dur);
              return (/^\d/.test(d) ? ' ' : '') + d;
            };
      
            // 句式 0: 独立句 You have hit your <type> limit[.]
            const hitStandaloneMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit\.?$/i
            );
            if (hitStandaloneMatch) {
              const fixed = `您已达到${formatLimitPhrase(hitStandaloneMatch[1])}。`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 A: You have hit your <type> limit, it refreshes in <dur>[.] [If on a supported paid plan, ...]
            const hitRefreshMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit,\s*it refreshes in\s+([^.]+?)(?:\.(?:\s+(If on a supported paid plan,\s*you can use AI credits in the interim or upgrade to a higher tier\.?))?)?$/i
            );
            if (hitRefreshMatch) {
              const [, type, dur, paidPlanTail] = hitRefreshMatch;
              let fixed = `您已达到${formatLimitPhrase(type)}，将在${formatAfterDuration(dur)}后刷新。`;
              if (paidPlanTail) {
                fixed += '若您使用受支持的付费方案，在此期间可使用 AI 点数或升级至更高套餐。';
              }
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 B: You have hit your <typeA> limit, the <typeB> limit does not currently apply. [Your <typeC> limit will fully refresh in <dur>.]
            const hitNoApplyMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit,\s*the\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit does not currently apply\.?(?:\s+Your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit will fully refresh in\s+(.+?)\.?)?$/i
            );
            if (hitNoApplyMatch) {
              const [, typeA, typeB, typeC, dur] = hitNoApplyMatch;
              let fixed = `您已达到${formatLimitPhrase(typeA)}，当前不适用${formatLimitPhrase(typeB)}。`;
              if (typeC && dur) {
                fixed += `您的${formatLimitPhrase(typeC)}将在${formatAfterDuration(dur)}后完全刷新。`;
              }
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 C: 独立拆分的 Your <type> limit will fully refresh in <dur>.
            const fullRefreshMatch = trimmed.match(
              /^Your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit will fully refresh in\s+(.+?)\.?$/i
            );
            if (fullRefreshMatch) {
              const [, type, dur] = fullRefreshMatch;
              const fixed = `您的${formatLimitPhrase(type)}将在${formatAfterDuration(dur)}后完全刷新。`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["gemini"], (trimmed, text) => {
      if (trimmed === 'Gemini limits' || trimmed === 'Gemini limit') {
        const fixed = 'Gemini 限额';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      const mWin = /^Gemini ([0-9a-z,+\s-]{1,80}) limits?$/i.exec(trimmed);
      if (mWin) {
        const rawParts = mWin[1].trim().split(/(?:,\s*|\s+and\s+|\s*\+\s*)/i).filter(Boolean);
        const unitMap = { s: '秒', second: '秒', m: '分钟', minute: '分钟', h: '小时', hour: '小时', d: '天', day: '天' };
        let allValid = rawParts.length > 0;
        const cnParts = [];
        for (let wi = 0; wi < rawParts.length; wi++) {
          const low = rawParts[wi].trim().toLowerCase();
          if (low === 'daily') cnParts.push('每日');
          else if (low === 'weekly') cnParts.push('每周');
          else {
            const um = low.match(/^(\d+)(?:-(second|minute|hour|day)|(s|m|h|d))$/);
            if (!um) { allValid = false; break; }
            cnParts.push(um[1] + ' ' + unitMap[um[2] || um[3]]);
          }
        }
        if (allValid) {
          let joined = cnParts[0];
          for (let wi = 1; wi < cnParts.length; wi++) {
            joined += (/^\d/.test(cnParts[wi]) ? '与 ' : '与') + cnParts[wi];
          }
          const fixed = 'Gemini ' + joined + '限额';
          cacheSet(trimmed, fixed);
          return replaceTrimmed(text, trimmed, fixed);
        }
      }
    }],
    [null, (trimmed, text) => {
      if (!/^(?:You\s+have|Your)\b/i.test(trimmed) && /^(.*?\S)\s+(Weekly|Five[- ]Hour|5[- ]Hour|\d+[- ]?Hour|\d+h|Hourly|Daily|Monthly)\s+Limit(\s+Remaining)?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+(Weekly|Five[- ]Hour|5[- ]Hour|(\d+)[- ]?Hour|(\d+)h|Hourly|Daily|Monthly)\s+Limit(\s+Remaining)?$/i, (_m, prefix, period, h1, h2, rem) => {
              const pLower = period.toLowerCase();
              let periodCn = '每周限额';
              if (pLower.includes('five') || pLower === '5-hour' || pLower === '5 hour' || pLower === '5h') periodCn = '5 小时限额';
              else if (h1 || h2) periodCn = (h1 || h2) + ' 小时限额';
              else if (pLower.includes('hourly')) periodCn = '每小时限额';
              else if (pLower.includes('daily')) periodCn = '每日限额';
              else if (pLower.includes('monthly')) periodCn = '每月限额';
              const prefixTrim = prefix.trim();
              const prefixCn = dictionary[prefixTrim] || lowerDictionary.get(prefixTrim.toLowerCase()) || prefixTrim;
              return prefixCn + ' ' + periodCn + (rem ? '剩余' : '');
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+more\s+subagents?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示其余 $1 个子智能体');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      if (/^Show\s+less$/i.test(trimmed)) {
            const fixed = '收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["within"], (trimmed, text) => {
      if (/^Within each group, models share/.test(trimmed)) {
            const fixed = '在每个分组中，模型共享每周限额和 5 小时限额。配额按 token 成本比例消耗。因此，较短的任务或使用更具性价比的模型时，限额可持续更长时间。5 小时限额用于平滑总需求，以便在所有用户间公平分配全球容量，而每周限额则与您的个人等级直接挂钩。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hours?\s+(\d+)\s+minutes?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 小时 $2 分钟');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+minutes?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 分钟');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hours?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 小时');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+days?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 天');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 收紧主语词数上限（<= 4 词且不含从句连词），避免误伤英文长提示句
          if (/^(.*\S)\s+does not exist\.?$/i.test(trimmed)) {
            const subj = trimmed.replace(/\s+does not exist\.?$/i, '').trim();
            if (subj.split(/\s+/).length <= 4 && !/\b(?:because|that|which|when|while)\b/i.test(subj)) {
              const fixed = subj + ' 不存在';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      if (/^(.*\S)\s+was not found\.?$/i.test(trimmed)) {
            const subj = trimmed.replace(/\s+was not found\.?$/i, '').trim();
            if (subj.split(/\s+/).length <= 4 && !/\b(?:because|that|which|when|while)\b/i.test(subj)) {
              const fixed = subj + ' 未找到';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      if (/^([A-Za-z]+)\s+not\s+found\.?$/i.test(trimmed)) {
            const noun = trimmed.replace(/\s+not\s+found\.?$/i, '');
            const nounLower = noun.toLowerCase();
            const nounCn = Object.prototype.hasOwnProperty.call(coreWords, nounLower)
              ? coreWords[nounLower]
              : (Object.prototype.hasOwnProperty.call(dictionary, noun) ? dictionary[noun] : lowerDictionary.get(nounLower));
            if (nounCn && /[\u4e00-\u9fa5]/.test(nounCn)) {
              const fixed = nounCn + '未找到' + (/\.$/.test(trimmed) ? '。' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["step"], (trimmed, text) => {
      if (/^Step \d+ \([^)]+\):?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Step (\d+) \(([^)]+)\):?$/i, '步骤 $1 ($2)：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const tools = /^(\d+) tools?$/.exec(trimmed);
      if (tools) {
        const fixed = tools[1] + ' 个工具';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (/^\d+ turns?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(\d+) turns?$/i, '$1 轮次');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["turn"], (trimmed, text) => {
      if (/^Turn \d+$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Turn (\d+)$/i, '第 $1 轮次');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["task"], (trimmed, text) => {
      if (/^Task id "[^"]+" finished with result:$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Task id "([^"]+)" finished with result:$/i, (_m, id) => '任务 "' + id + '" 执行完成：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["tool"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Tool is running as a background task with task id: (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, id) => '工具正在后台运行 (任务ID: ' + id + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["version"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Version\s+(v?\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?(?:\s*\([0-9A-Za-z._+-]+\))?)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '版本 ' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["updated"], (trimmed, text) => {
      // 收紧 Updated 时间戳正则：仅后接明确时间词或月份数字才译为 "更新于"
          if (/^Updated\s+(?:just now|today|yesterday|\d|a\s+(?:moment|few|minute|hour|day|week|month|year)|an\s+hour|last\s+|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Updated\s+(.+)$/i, (_m, rest) => '更新于 ' + rest)
              .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\b/gi, (_m, mon, day) => {
                const monMap = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
                return monMap[mon.toLowerCase()] + '月' + day + '日';
              });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["type","__other__"], (trimmed, text) => {
      // 计划审核策略提示兼容形态
          if (/^(?:Type|输入)\s*\/\s*(?:and|并|和)?\s*(?:select|选择)?\s*['"]?plan['"]?\s*to\s+have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? '输入 / 并选择 plan 来让智能体生成计划。' : '输入 / 并选择 plan 来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^(?:to\s+)?have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? '来让智能体生成计划。' : '来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["plan"], (trimmed, text) => {
      if (/^plan\s+to\s+have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? 'plan 来让智能体生成计划。' : 'plan 来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["type","__other__"], (trimmed, text) => {
      if (/^(?:Type|输入)\s*\/\s*(?:and|并|和)(?:\s*(?:select|选择))?\s*$/i.test(trimmed)) {
            const fixed = /(?:select|选择)\s*$/i.test(trimmed) ? '输入 / 并选择' : '输入 / 并';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["models"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Models within this group:\s*(.*)$/i.exec(trimmed))) {
            const fixed = ((_m, list) => '本组内的模型：' + list.trim()).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select project, current: (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) =>
              '选择项目，当前：' + (v === 'No Project' ? '无项目' : v)).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["where"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Where the agent runs, current: (.+)$/.exec(trimmed))) {
            const fixed = ((_m, current) => {
              const locMap = { 'This Computer': '本机', Remote: '远程', Cloud: '云端' };
              const statusMap = {
                cloning: '正在克隆',
                starting: '正在启动',
                ready: '已就绪',
                connecting: '正在连接',
                offline: '离线',
                provisioning: '正在配置环境',
                disconnected: '已断开连接'
              };
              const mLoc = current.match(/^(This Computer|Remote|Cloud)(?=$| \()/);
              let locCn = mLoc
                ? locMap[mLoc[1]] + current.slice(mLoc[1].length)
                : current;
              const mTail = locCn.match(/^(.*?) \(([a-z]+)\)$/);
              if (mTail && Object.prototype.hasOwnProperty.call(statusMap, mTail[2])) {
                locCn = mTail[1] + '（' + statusMap[mTail[2]] + '）';
              }
              return '智能体运行位置，当前：' + locCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      const presetSelector = trimmed.match(/^Agent permissions preset selector,\s*current:\s*(.+)$/i);
          if (presetSelector) {
            const name = presetSelector[1].trim();
            const builtin = /^(auto|auto \(preview\)|default|turbo(?: mode)?|request review|custom|strict)$/i.test(name);
            const label = builtin ? (lowerDictionary.get(name.toLowerCase()) || name) : name;
            const fixed = '智能体权限预设选择器，当前：' + label;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== v2.33.0 新增动态规则：Voices / Dictation / Computer Use / Browser Data / Shortcuts / Bundles / Step Plan / SSH =====
          if ((_rx = /^([^,]+),\s*voice\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1，第 $2 / $3 个音色');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retrying"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retrying transcription \(attempt (\d+)\)[.…]*$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在重试转写（第 $1 次尝试）…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // Computer Use / Agents Live 暂停接管横幅、窗口标题提示、游标胶囊与智能体状态芯片（长句在前，防 ^Agent: 短前缀截胡）
          if ((_rx = /^(.*?\S)\s+is paused in\s+(.+?);\s*its view keeps playing here\.\s*Resume to let it continue\.?$/i.exec(trimmed))) {
            const fixed = ((_m, who, app) => {
              const isGeneric = /^the agent$/i.test(who.trim());
              const whoCn = isGeneric ? '智能体' : translateString(who.trim());
              return whoCn + (isGeneric ? '已在 ' : ' 已在 ') + app + ' 中暂停；其画面仍在此处实时播放。点击“恢复”即可让其继续操作。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('·') && /^(.*?\S)\s*·\s*(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s*·\s*(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i, (_m, title, ag, act) => {
              const actCn = /focus/i.test(act) ? '聚焦此视图' : '返回全部智能体';
              return title + ' · ' + translateString(ag) + '（' + actCn + '）';
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      const mAgentMenu = /^Agent:\s*([^.\r\n]{1,60})\.\s*Change it in the model menu\.?$/i.exec(trimmed);
      if (mAgentMenu) {
            const fixed = '智能体：' + mAgentMenu[1].trim() + '。请在模型菜单中更改。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if (/^Agent:\s*([^;\n]{1,60})$/i.test(trimmed) && !/\.\s+[A-Z]/.test(trimmed)) {
            const rest = trimmed.replace(/^Agent:\s*/i, '');
            const parts = rest.split(/\s*·\s*/);
            const nameCn = parts[0].toLowerCase() === 'unnamed' ? '未命名' : parts[0];
            const intentMap = {
              'press': '点击',
              'select': '选择',
              'typing': '正在输入',
              'scroll ↕': '滚动 ↕',
              'scroll': '滚动',
              'pointer': '移动指针',
              'looking': '正在查看',
              'waiting for the pointer': '等待指针控制权'
            };
            const mapped = [
              '智能体：' + nameCn,
              ...parts.slice(1).map(p => intentMap[p.toLowerCase()] || p)
            ];
            const fixed = mapped.join(' · ');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      if (trimmed.startsWith('·') && /^·\s*(?:(.*?\S)\s*·\s*)?(foreground|background|paused|stopped)$/i.test(trimmed)) {
            const stateMap = { foreground: '前台', background: '后台', paused: '已暂停', stopped: '已停止' };
            const fixed = trimmed.replace(/^·\s*(?:(.*?\S)\s*·\s*)?(foreground|background|paused|stopped)$/i, (_m, app, st) => {
              const stCn = stateMap[st.toLowerCase()] || st;
              return app ? ('· ' + app + ' · ' + stCn) : ('· ' + stCn);
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hidden"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hidden by policy \((.+)\)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已按策略隐藏（$1）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // 内置浏览器按站点 Cookie 管理、预览端口与文件体积限制
          if ((_rx = /^(\d+)\s+cookies?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["delete"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Delete cookies for\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '删除 $1 的 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Deleted cookies for\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已删除 $1 的 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing latest\s+(\d+)\s+browser steps$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在显示最近 $1 个浏览器步骤');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The preview did not respond on port\s+(\d+)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '端口 $1 上的预览未响应。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["nothing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Nothing is running on port\s+(\d+)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '端口 $1 上没有正在运行的服务');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File exceeds the\s+(\d+(?:\.\d+)?)MB display limit(?:\s*\((\d+(?:\.\d+)?)MB\))?,\s*so it can't be opened or downloaded here\.?$/i.exec(trimmed))) {
            const fixed = ((_m, lim, sz) => {
              return sz ? ('文件（' + sz + 'MB）超出 ' + lim + 'MB 显示上限，无法在此处打开或下载。') : ('文件超出 ' + lim + 'MB 显示上限，无法在此处打开或下载。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["conflicts"], (trimmed, text) => {
      // 快捷键录制冲突提示（支持多条冲突通过 "; " 连接）
          if (/^Conflicts with "/i.test(trimmed)) {
            const parts = trimmed.split(/;\s*/);
            const translatedParts = parts.map(part => {
              if (/^Conflicts with "(.+)" \(press Enter to replace\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(press Enter to replace\)$/i, '与“$1”冲突（按 Enter 替换）');
              }
              if (/^Conflicts with "(.+)" \(managed by application menu\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(managed by application menu\)$/i, '与“$1”冲突（由应用程序菜单管理）');
              }
              if (/^Conflicts with "(.+)" \(reserved for sidebar switching\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(reserved for sidebar switching\)$/i, '与“$1”冲突（保留用于侧栏切换）');
              }
              if (/^Conflicts with "(.+)" \((.+)\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \((.+)\)$/i, '与“$1”冲突（$2）');
              }
              if (/^Conflicts with "(.+)"$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)"$/i, '与“$1”冲突');
              }
              return part;
            });
            const fixed = translatedParts.join('；');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      // Marketplace Bundles 与插件/技能源码安全审查提示
          
      
          if (/^No (plugin|skill|bundle) found for$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '未找到对应的插件组合包：' : (/skill/i.test(trimmed) ? '未找到对应的技能：' : '未找到对应的插件：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Add bundle\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '添加组合包 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["adding"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Adding plugins from\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在从 $1 添加插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+and installed[ \t]+(\d+)[ \t]+plugins?\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已添加 $1 并安装 $2 个插件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?,\s*all already installed\.\s*Adding the bundle installs plugins it gains later\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件，均已安装。添加此组合包后，未来新增的插件将自动安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Adding the bundle installs plugins it gains later\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。添加此组合包后，未来新增的插件将自动安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Add bundle installs (?:it|all of them)\.?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => {
              return Number(n) === 1 ? '共 1 个插件。点击“添加组合包”即可安装。' : ('共 ' + n + ' 个插件。点击“添加组合包”将全部安装。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Add bundle installs\s+(\d+);\s*the ones you already have stay as they are\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。点击“添加组合包”将安装其余 $2 个；已安装的插件保持不变。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Disabling or removing the bundle applies only to the ones it installed\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。禁用或移除组合包仅影响由该组合包安装的插件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["review"], (trimmed, text) => {
      if (/^Review\s+(plugin|skill|bundle)\s+before\s+(?:installing|adding)$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '添加前审查组合包' : (/skill/i.test(trimmed) ? '安装前审查技能' : '安装前审查插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This\s+(plugin|skill)'s source is in\s+(.+?),\s*which can have looser review standards than standard Google code\.\s*Review its contents before installing\.?$/i.exec(trimmed))) {
            const fixed = ((_m, kind, src) => {
              const kindCn = /skill/i.test(kind) ? '技能' : '插件';
              return '此' + kindCn + '的源码位于 ' + src + '，其代码审查标准可能比标准 Google 代码更宽松。请在安装前审查其内容。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this","these"], (trimmed, text) => {
      if (/^(?:This plugin|These plugins) in\s+(.+?)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i.test(trimmed)) {
            const isPlural = /^These/i.test(trimmed);
            const fixed = trimmed.replace(/^(?:This plugin|These plugins) in\s+(.+?)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i,
              isPlural ? '$1 中的以下插件代码审查可能较宽松，请在添加组合包前审查其内容。' : '$1 中的此插件代码审查可能较宽松，请在添加组合包前审查其内容。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i.exec(trimmed))) {
            const fixed = ((_m, items) => {
              const itemsCn = items
                .replace(/\bPrototype\b/g, '原型')
                .replace(/\bExperimental\b/g, '实验性')
                .replace(/\bThird-party\b/g, '第三方');
              return itemsCn + ' 的代码审查可能较宽松，请在添加组合包前审查其内容。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["plan"], (trimmed, text) => {
      let _rx;
      // Step Plan 步骤计划进度条与折叠胶囊
          if ((_rx = /^Plan,\s*(\d+)\s+of\s+(\d+)\s+steps done$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '计划：已完成 $1 / $2 步');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\/(\d+)\s+steps(?:\s*·\s*(\d+)\s+failed)?(?:\s*·\s*(\d+)\s+skipped)?(?:\.\s*(Show|Hide)\s+plan)?$/i.exec(trimmed))) {
            const fixed = ((_m, d, t, fail, skip, toggle) => {
              let res = d + '/' + t + ' 步';
              if (fail) res += ' · ' + fail + ' 失败';
              if (skip) res += ' · ' + skip + ' 已跳过';
              if (toggle) res += '。' + (/hide/i.test(toggle) ? '隐藏计划' : '显示计划');
              return res;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["side"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Side question \(conversation ([^)]+)\):\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '侧边提问（对话 $1）：$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      // Remote SSH 新增登录归属、连接通知与远程 Chrome 调试引导
          if ((_rx = /^You're signing in on\s+(.+?)\.\s*Your sign-in stays on that machine\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '你正在 $1 上登录。登录状态将保存在该机器上。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connected"], (trimmed, text) => {
      if (/^Connected to\s+(?!WSL:)(.+)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Connected to\s+(.+)$/i, '已连接到 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connecting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connecting to\s+(?!the\s+live\s+preview\b|language\s+server\b)(.+?)[.…]*$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在连接到 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This window's agents, files, and terminals are on\s+(.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '此窗口的智能体、文件与终端均运行在 $1 上。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hidden\s+hosts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个已隐藏的主机');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ssh"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^SSH Config \((.+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'SSH 配置 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["browser"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Browser tools run on\s+(.+?),\s*the SSH host this window is connected to,\s*and Chrome there isn't accepting remote debugging\.\s*Complete these steps on\s+(.+?),\s*not on this computer:$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '浏览器工具运行在当前窗口连接的 SSH 主机 $1 上，而该主机上的 Chrome 尚未开启远程调试。请在 $2（而非本机）上完成以下步骤：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open Google Chrome on\s+(.+?)\.$/i.exec(trimmed))) {
            const fixed = ((_m, h) => {
              const isGeneric = /^the ssh host$/i.test(h.trim());
              return isGeneric ? '在该 SSH 主机上打开 Google Chrome。' : ('在 ' + h + ' 上打开 Google Chrome。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["if"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^If[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+is a Cloudtop,\s*open it in$/i.exec(trimmed))) {
            const fixed = ((_m, h) => {
              const isGeneric = /^the ssh host$/i.test(h.trim());
              return isGeneric ? '如果该 SSH 主机是 Cloudtop，请通过以下入口打开：' : ('如果 ' + h + ' 是 Cloudtop，请通过以下入口打开：');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You(?:'re|\s+are)\s+subscribed\s+to\s+the\s+(?:best|highest|top(?:-tier)?)\s+(.+?)\s+plan([.!]?)$/i.exec(trimmed))) {
            const fixed = ((_m, tier, punct) => '您已订阅最高等级的 ' + tier + ' 计划' + (punct ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 智能体权限作用域提示：<项目名> setting / Your Remote setting / Your This Computer setting =====
          if (/^(.{1,60}) setting$/.test(trimmed)) {
            const scopeKey = trimmed.slice(0, -8).trim();
            // 停用常见英文设置词，并为英文长句设置首词/大小写守卫，同时兼容 my-app 等小写项目文件夹名
            const scopeCommon = /^(?:proxy|system|display|environment|network|keyboard|editor|terminal|audio|video|browser|privacy|appearance|notification|account|billing|search|default|project|security|session|cookie|user|local|global|custom|theme|font|language|timezone|timeout|color|tab|spacing|indent|scale|cursor|permissions?|this|that|your|my|our|their|his|her|its|the|an?|some|any|each|every|one|same|other|new|old|current|previous|next|first|last)s?$/i;
            const scopeProseStarter = /^(?:configure|enable|disable|change|update|reset|set|use|keep|edit|select|choose|check|override|follow|apply|increase|decrease|adjust|modify|save|clear|delete|remove|find|see|try|need|want|make|too|no|not|all|any|some|each|every|your|this|that|the|an?|our|their|his|her|its)\b/i;
            let scopeCn = '';
            if (scopeKey === 'Your This Computer') {
              scopeCn = '沿用你在「本机」的设置';
            } else if (scopeKey === 'Your Remote') {
              scopeCn = '沿用你在「远程」的设置';
            } else if (scopeKey && !scopeCommon.test(scopeKey)) {
              const hasCjk = /[\u4e00-\u9fa5]/.test(scopeKey);
              const isSingleToken = !/\s/.test(scopeKey);
              const isSlugOrScoped = isSingleToken && (/^[A-Z]/.test(scopeKey) || /[-_.\d]/.test(scopeKey));
              const isTitlePhrase = /\s/.test(scopeKey)
                && !scopeProseStarter.test(scopeKey)
                && scopeKey.split(/\s+/).every(tok => /^[A-Z0-9]/.test(tok) || /^(?:of|for|and|in|on|to|v\d+)$/i.test(tok));
              if (hasCjk || isSlugOrScoped || isTitlePhrase) {
                scopeCn = '沿用「' + scopeKey + '」的设置';
              }
            }
            if (scopeCn) {
              cacheSet(trimmed, scopeCn);
              return replaceTrimmed(text, trimmed, scopeCn);
            }
          }
    }],
    [["voice"], (trimmed, text) => {
      // ===== 语音通话浮层：语速提示 / 静音 tooltip / 结束按钮 =====
          const mVoiceSpeed = /^Voice [Ss]peed,\s*(.+)$/.exec(trimmed);
          if (mVoiceSpeed) {
            const speedCn = '语速，' + mVoiceSpeed[1];
            cacheSet(trimmed, speedCn);
            return replaceTrimmed(text, trimmed, speedCn);
          }
    }],
    [["unmute","mute"], (trimmed, text) => {
      const muteMatch = /^(Unmute|Mute) (mic|Antigravity|Jetski) \(([^)]+)\)$/.exec(trimmed);
          if (muteMatch) {
            const muteTarget = muteMatch[2] === 'mic' ? '麦克风' : muteMatch[2];
            const muteCn = (muteMatch[1] === 'Mute' ? '静音' : '取消静音')
              + (muteTarget === '麦克风' ? '' : ' ')
              + muteTarget + ' (' + muteMatch[3] + ')';
            cacheSet(trimmed, muteCn);
            return replaceTrimmed(text, trimmed, muteCn);
          }
    }],
    [null, (trimmed, text) => {
      // 通话栏结束按钮：只匹配首字母大写的独立 "End"，避免 lowerDictionary 误伤正文里的 end
          if (trimmed === 'End') {
            cacheSet(trimmed, '结束');
            return replaceTrimmed(text, trimmed, '结束');
          }
    }],
    [null, (trimmed, text) => {
      // ===== 删除确认弹窗：资源名以 <strong> 插值，句子被拆成「前缀 + 名称 + 后缀」 =====
          // 前缀（Are you sure you want to delete / ... the）词典已收录，这里只补后缀片段
          if (/^\? This action cannot be undone\.$/.test(trimmed)) {
            cacheSet(trimmed, '吗？此操作无法撤销。');
            return replaceTrimmed(text, trimmed, '吗？此操作无法撤销。');
          }
    }],
    [["view"], (trimmed, text) => {
      // ===== 归档提示：markdown 里的行内图标把句子切成「前缀 + 图标 + 后缀」 =====
          if (/^View archived in the sidebar \($/.test(trimmed)) {
            cacheSet(trimmed, '已归档内容可在侧边栏（');
            return replaceTrimmed(text, trimmed, '已归档内容可在侧边栏（');
          }
    }],
    [null, (trimmed, text) => {
      if (/^menu\)\.$/.test(trimmed)) {
            cacheSet(trimmed, '菜单）中查看。');
            return replaceTrimmed(text, trimmed, '菜单）中查看。');
          }
    }],
    [["customize"], (trimmed, text) => {
      if (/^Customize Sidebar\)\.$/.test(trimmed)) {
            cacheSet(trimmed, '自定义侧边栏）中查看。');
            return replaceTrimmed(text, trimmed, '自定义侧边栏）中查看。');
          }
    }],
    [["telemetry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Telemetry is disabled for enterprise and Google Cloud plans\. ([^\r\n]{1,80}) does not collect any of your prompts, content, or model responses, but still collects general usage patterns \(e\.g\., feature adoption, active user counts\)\.$/.exec(trimmed))) {
        const fixed = '企业版和 Google Cloud 方案已停用遥测。' + _rx[1] + ' 不会收集您的提示词、内容或模型回复，但仍会收集功能使用情况、活跃用户数等总体使用数据。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      // ===== Antigravity v2.34.0 动态规则：遥测说明 / Computer Use 权限与预览 / 内联卡片 / 分页 / 侧栏与倒计时 =====
          if ((_rx = /^Telemetry is turned off for your account\.\s+This means\s+(.+?)\s+does not collect any of your prompts,\s*content,\s*or model responses,\s*but will still collect general usage patterns\s*\(e\.g\.,\s*feature adoption,\s*active user counts\)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '您的账户已关闭遥测功能。这意味着 $1 不会收集您的任何提示词、内容或模型回复，但仍会收集常规使用模式（例如功能采用率、活跃用户数）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Open |Reopen )?(Accessibility|Screen Recording) settings$/i.exec(trimmed))) {
            const fixed = ((_m, act, perm) => {
                const actCn = act ? (/^Reopen/i.test(act) ? '重新打开' : '打开') : '';
                const permCn = /^Accessibility$/i.test(perm) ? '辅助功能' : '屏幕录制';
                return actCn + permCn + '设置';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) needs (Accessibility|Screen Recording|both) to use your computer\.$/i.exec(trimmed))) {
            const fixed = ((_m, app, perm) => {
                const permCn = /^both$/i.test(perm) ? '辅助功能和屏幕录制权限' : (/^Accessibility$/i.test(perm) ? '辅助功能权限' : '屏幕录制权限');
                return app + ' 需要' + permCn + '才能控制您的电脑。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["relaunch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Relaunch (.+?) to finish Screen Recording\.$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '重启 $1 以完成屏幕录制权限配置。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+agents?\s+working,\s*live preview unavailable$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个智能体正在工作，实时预览不可用');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live preview unavailable\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, detail) => {
              const detailCn = detail === 'not installed' ? '未安装' : detail;
              return '实时预览不可用 · ' + detailCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["please"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Please retry:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '请重试：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sent"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sent response:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已发送回复：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["skipped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Skipped:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已跳过：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["skipped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Skipped\s+(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已跳过：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open Subagent:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开子智能体：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pin","unpin"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Pin Entire|Unpin) (Workspace|Project|Repo)$/i.exec(trimmed))) {
            const fixed = ((_m, act, target) => {
              const actCn = /^Unpin/i.test(act) ? '取消置顶' : '置顶整个';
              const targetCn = /^Workspace$/i.test(target) ? '工作区' : (/^Project$/i.test(target) ? '项目' : '代码库');
              return actCn + targetCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opens"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opens the New Conversation screen for this (workspace|project)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '为此' + (/^workspace$/i.test(t) ? '工作区' : '项目') + '打开新建对话界面').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No messages in last (\d+) steps\s*(?:—|,|·)\s*(load older|Load more)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^No messages in last (\d+) steps\s*(—|,|·)\s*(load older|Load more)$/i, (_m, n, _sep, tail) => {
              if (/Load more/i.test(tail)) return '最近 ' + n + ' 步中无消息 · 加载更多';
              if (trimmed.includes(',')) return '最近 ' + n + ' 步中无消息，加载更早内容';
              return '最近 ' + n + ' 步中无消息 — 加载更早内容';
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No visible messages in last (\d+) steps\. Activate Load older messages to continue\.$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 步中没有可见消息，激活“加载更早的消息”以继续。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No messages in last (\d+) steps, load older, showing (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = '最近 ' + _rx[1] + ' 步中没有消息，可加载更早消息（当前显示 ' + _rx[2] + ' / ' + _rx[3] + ' 条）';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+),\s*showing (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, prefix, shown, total) => {
              const prefixCn = lowerDictionary.get(prefix.toLowerCase()) || prefix;
              return prefixCn + '，已显示 ' + shown + ' / ' + total + ' 条';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select Sidebar Item (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '选择侧边栏第 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ui","automation"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(UI Plugin|Automation) (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, kind, n) => {
              return (/^UI Plugin$/i.test(kind) ? 'UI 插件 ' : '自动化 ') + n;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["more"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^More options for (.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 的更多选项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open image (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开第 $1 张图片（共 $2 张）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["image"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Image (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '图片 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) More$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示其余 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+) \(experimental\)$/i.exec(trimmed))) {
            const fixed = ((_m, inner) => {
              const innerCn = /\(experimental\)$/i.test(inner) ? inner : translateString(inner);
              return innerCn + '（实验性）';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["line"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Line (\d+) → (\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '第 $1 → $2 行');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mLeft = /^(?:(\d+)s left|(?:(\d+)d\s+)?(?:(\d+)h\s+)?(\d+)m left|(\d+)h left)$/.exec(trimmed);
          if (mLeft) {
            let leftCn = trimmed;
            if (mLeft[1] !== undefined) {
              leftCn = '剩余 ' + mLeft[1] + ' 秒';
            } else if (mLeft[5] !== undefined) {
              leftCn = '剩余 ' + mLeft[5] + ' 小时';
            } else {
              const parts = [];
              if (mLeft[2] !== undefined) parts.push(mLeft[2] + ' 天');
              if (mLeft[3] !== undefined) parts.push(mLeft[3] + ' 小时');
              if (mLeft[4] !== undefined) parts.push(mLeft[4] + ' 分钟');
              leftCn = '剩余 ' + parts.join(' ');
            }
            cacheSet(trimmed, leftCn);
            return replaceTrimmed(text, trimmed, leftCn);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \(opens in (external browser|a new tab)\)$/i.exec(trimmed))) {
            const fixed = ((_m, prefix, kind) => {
              return prefix + (/external/i.test(kind) ? '（在外部浏览器中打开）' : '（在新标签页中打开）');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["recording"], (trimmed, text) => {
      // ===== 快捷键录制区无障碍标签：Recording shortcut for <action>... =====
          if (/^Recording shortcut for (.+)\. Press keys to bind, Enter to save, Escape to cancel\.$/.test(trimmed)) {
            const recCn = trimmed.replace(/^Recording shortcut for (.+)\. Press keys to bind, Enter to save, Escape to cancel\.$/, (_m, act) => '正在为 ' + act + ' 录制快捷键。按下按键绑定，Enter 保存，Escape 取消。');
            cacheSet(trimmed, recCn);
            return replaceTrimmed(text, trimmed, recCn);
          }
    }],
    [["settings"], (trimmed, text) => {
      // ===== 项目外对话设置的描述：Settings for conversations outside of <projects> =====
          if (/^Settings for conversations outside of (.+)\.$/.test(trimmed)) {
            const nounMap = { projects: '项目', workspaces: '工作区', folders: '文件夹', conversations: '对话' };
            const outsideCn = trimmed.replace(/^Settings for conversations outside of (.+)\.$/, (_m, noun) => {
              const cn = nounMap[String(noun).trim().toLowerCase()] || noun;
              return cn + '之外对话的设置。';
            });
            cacheSet(trimmed, outsideCn);
            return replaceTrimmed(text, trimmed, outsideCn);
          }
    }],
    [["agent"], (trimmed, text) => {
      if (/^Agent settings and permissions for conversations outside of (.+)\.$/.test(trimmed)) {
            const nounMap2 = { projects: '项目', workspaces: '工作区', folders: '文件夹', conversations: '对话' };
            const permCn = trimmed.replace(/^Agent settings and permissions for conversations outside of (.+)\.$/, (_m, noun) => {
              const cn = nounMap2[String(noun).trim().toLowerCase()] || noun;
              return cn + '之外对话的智能体设置与权限。';
            });
            cacheSet(trimmed, permCn);
            return replaceTrimmed(text, trimmed, permCn);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      // ===== Issue #68：终端高危命令/跨区删除/运行时权限审批选项与标题模板 =====
          if ((_rx = /^Yes,\s+allow downloads from (.+?) for this run$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，本次运行允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+save rule for (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中为 $1 保存规则');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+allow downloads from (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+and always allow (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，并在当前对话中始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+allow (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+save rule for (.+?) globally$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，全局保存 $1 的规则');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+always allow downloads from (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，始终允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+always allow (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+and always allow (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，并始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["conflicts"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Conflicts with your configured Ask permission:\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '与您配置的询问权限冲突：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["requires"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Requires manual confirmation:\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '需要人工确认：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["allow"], (trimmed, text) => {
      const m = /^Allow the ([^\r\n?]{1,80}?) plugin to ([^\r\n?]{1,160})\?$/.exec(trimmed);
      if (m) {
        const p = m[1].trim();
        const fixed = (/[A-Za-z0-9]$/.test(p) ? '允许 ' + p + ' 插件' : '允许' + p + '插件') + '执行“' + m[2].trim() + '”吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["allow"], (trimmed, text) => {
      const m = /^Allow this plugin to ([^\r\n?]{1,160})\?$/.exec(trimmed);
      if (m) {
        const fixed = '允许此插件执行“' + m[1].trim() + '”吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["save","allow"], (trimmed, text) => {
      if (/^(?:Save rule to always allow|Allow)\s+([^?\r\n]{2,140})\?$/i.test(trimmed)) {
            const permActionMap = {
              'read access to this path': '读取此路径',
              'write access to this path': '写入此路径',
              'reading this url': '读取此 URL',
              'executing actions on this url': '在此 URL 上执行操作',
              'browser downloads from this site': '浏览器从此站点下载文件',
              'running this command': '运行此命令',
              'running this command outside the sandbox': '在沙盒外运行此命令',
              'using this mcp tool': '使用此 MCP 工具',
              'a one-time administrator (uac) elevation': '一次性管理员 (UAC) 提权',
              'access to this resource': '访问此资源',
              'the browser agent to download a file': '浏览器智能体下载文件',
            };
            const fixed = trimmed.replace(
              /^(Save rule to always allow|Allow)\s+([^?\r\n]{2,140})\?$/i,
              (_m, prefix, act) => {
                const actCn = permActionMap[act.trim().toLowerCase()];
                if (/^Save rule/i.test(prefix)) {
                  return actCn ? '保存规则以始终允许' + actCn + '？' : '保存规则以始终允许 ' + act + '？';
                }
                if (actCn) return '是否允许' + actCn + '？';
                const theTo = /^the\s+([^?\r\n]{1,80}?)\s+to\s+([^?\r\n]{1,120})$/i.exec(act.trim());
                if (theTo) {
                  return padCjk('允许', theTo[1].trim(), '执行“' + theTo[2].trim() + '”吗？');
                }
                return '是否允许 ' + act + '？';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["recursively"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Recursively\s+deleting\s+the\s+pre-existing\s+directory\s+(.+?)\s+permanently\s+destroys\s+files\s+outside\s+the\s+workspace\s+that\s+cannot\s+be\s+locally\s+recovered\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '递归删除已有目录 $1 将永久销毁工作区外且无法在本地恢复的文件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["requesting"], (trimmed, text) => {
      const mAdmin = /^Requesting permission to grant administrator access for\s+(.+)$/i.exec(trimmed);
      if (mAdmin) {
            const fixed = padCjk('正在请求为', mAdmin[1].trim(), '授予管理员访问权限');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      const mDlFrom = /^Requesting permission to download from\s+(.+)$/i.exec(trimmed);
      if (mDlFrom) {
            const fixed = padCjk('正在请求从', mDlFrom[1].trim(), '下载的权限');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      const mRunUnsand = /^Requesting permission to run \(unsandboxed\)\s+(.+)$/i.exec(trimmed);
      if (mRunUnsand) {
            const fixed = '正在请求在沙盒外运行权限：' + mRunUnsand[1].trim();
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if (/^Requesting permission to (access|execute|run|read|write|edit|modify|delete|use|download)\s+(.+)$/i.test(trimmed)) {
            const verbMap = {
              access: '访问', execute: '执行', run: '运行', read: '读取',
              write: '写入', edit: '编辑', modify: '修改', delete: '删除',
              use: '使用', download: '下载',
            };
            const fixed = trimmed.replace(
              /^Requesting permission to (access|execute|run|read|write|edit|modify|delete|use|download)\s+(.+)$/i,
              (_m, verb, target) => '正在请求' + (verbMap[verb.toLowerCase()] || verb) + '权限：' + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // ===== Swarm 多智能体协作面板动态模板 (plugin:// sidecar UI) =====
          if ((_rx = /^(\d+)\s+of\s+(\d+)\s*·\s*#(\d+)\s+at\s+(.+?)(?:\s+\(\+([^)]+)\))?$/.exec(trimmed))) {
            const fixed = ((_m, cur, tot, seq, clock, dur) =>
                cur + ' / ' + tot + ' · #' + seq + ' 于 ' + clock + (dur ? '（+' + formatDurationCn(dur) + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*#(\d+)\s+at\s+(.+?)(?:\s+\(\+([^)]+)\))?$/.exec(trimmed))) {
            const fixed = ((_m, seq, clock, dur) =>
                '· #' + seq + ' 于 ' + clock + (dur ? '（+' + formatDurationCn(dur) + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)\s+tasks?\s+done$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 / $2 项任务已完成');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+earlier\s+posts?\s*\((\d+)\s+older\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示 $1 条更早动态（共 $2 条更早）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+earlier\s+posts?(…|\.\.\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, ell) => '显示 ' + n + ' 条更早动态' + (ell || '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Loading\s+earlier\s+posts?(?:…|\.\.\.)\s*\((\d+)\s+older\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在加载更早动态…（共 $1 条更早）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry\s+loading\s+(\d+)\s+earlier\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '重试加载 $1 条更早动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Loading\s+(\d+)\s+earlier\s+posts?(\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, dot) => '正在加载 ' + n + ' 条更早动态' + (dot ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+earlier\s+posts?\s+could\s+not\s+be\s+loaded(\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, dot) => '无法加载 ' + n + ' 条更早动态' + (dot ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing\s+latest\s+(\d+)\s+of\s+(\d+)\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '当前显示最新 $1 / $2 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^read\s+#(\d+)\s*·\s*updated\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, seq, when) => {
              const w = when.trim();
              if (/^just\s+now$/i.test(w)) return '已读至 #' + seq + ' · 刚刚更新';
              const agoMatch = w.match(/^(.+?)\s+ago$/i);
              if (agoMatch) return '已读至 #' + seq + ' · ' + formatDurationCn(agoMatch[1]) + '前更新';
              return '已读至 #' + seq + ' · 更新于 ' + w;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^read\s+#(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已读至 #$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+change:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近变更：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The\s+narrator\s+\(([^)]+)\)\s+was\s+stopped\.\s+Ask\s+the\s+coordinator\s+to\s+add\s+a\s+new\s+one\s+\(([^)]+)\)\.?$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白（$1）已停止。请让协调器添加新的旁白（$2）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The\s+narrator['’]s\s+last\s+step\s+failed:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白上一步执行失败：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^the\s+narrator['’]s\s+view\s+failed\s+\((.+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白视图加载失败（$1）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^#([A-Za-z0-9_.-]+)\s+is\s+archived:\s+this\s+addresses\s+nobody$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '#$1 已归档：此提及不会通知任何人');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["everyone"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Everyone\s+in\s+#([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '#$1 中的所有人');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+threads?\s+open$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个线程进行中');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+waiting\s+on\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 项正在等待 @$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+(stuck|needs?\s+you|in\s+review|active)$/i.exec(trimmed))) {
            const fixed = ((_m, n, kind) => {
              const lk = kind.toLowerCase();
              if (lk === 'stuck') return n + ' 项卡住';
              if (lk.startsWith('need')) return n + ' 项需要你处理';
              if (lk === 'in review') return n + ' 项审核中';
              return n + ' 项活跃';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["up"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Up\s+next\s+·\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '接下来 · $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^\+(\d+)\s+more$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '还有 +$1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting\s+on\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待 @$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting\s+on\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待 $1 位成员');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["working"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Working\s+for\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在为 @$1 处理');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?\s+over\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, n, dur) => n + ' 条动态 · 历时 ' + formatDurationCn(dur)).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?\s+since\s+the\s+view\s+was\s+updated$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '自视图上次更新以来新增了 $1 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^last\s+seen\s+(\d+)([mhd])\s+ago$/i.test(trimmed)) {
            const unitMap = { m: '分钟', h: '小时', d: '天' };
            const fixed = trimmed.replace(/^last\s+seen\s+(\d+)([mhd])\s+ago$/i, (_m, n, u) => '最近活跃于 ' + n + ' ' + unitMap[u.toLowerCase()] + '前');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["runs"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Runs\s+on\s+(.+)$/.exec(trimmed)) && !/^(?:every|each)\b/i.test(_rx[1])) {
            const fixed = '运行于 ' + _rx[1];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开 @$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["go"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Go\s+to\s+#(\d+)\s+on\s+the\s+Board$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '跳转到看板 #$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["posted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Posted\s+in\s+#([A-Za-z0-9_.-]+);\s+click\s+to\s+show\s+only\s+#([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '发布于 #$1；点击仅查看 #$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exporting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exporting\s+(\d+)%$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在导出 $1%');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exported[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+\((.+)\)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已导出 $1（$2）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["gif"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^GIF\s+ready\s+\((.+)\)\s+—\s+right-click\s+image\s+to\s+save\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'GIF 已就绪（$1）— 右键图片即可保存。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rendering"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Rendering\s+(.+?)…$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在渲染 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["download"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Download\s+(.+\.gif)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '下载 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+frames?\s+·\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 帧 · $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["narrator"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Narrator\s+read\s+up\s+to\s+#(\d+)\s+of\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白已阅读至 #$1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["overview"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^overview\s+·\s+from\s+the\s+narrator['’]s\s+notes\s+·\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, reason) => {
              const r = reason.trim();
              if (/^view\.html\s+is\s+over\s+64\s+KB$/i.test(r)) return '概览 · 来自旁白笔记 · view.html 超过 64 KB';
              if (/^no\s+view\.html\s+yet$/i.test(r)) return '概览 · 来自旁白笔记 · 尚无 view.html';
              if (/^loading\s+the\s+narrator\s+view$/i.test(r)) return '概览 · 来自旁白笔记 · 正在加载旁白视图';
              const failM = r.match(/^the\s+narrator['’]s\s+view\s+failed\s+\((.+)\)$/i);
              if (failM) return '概览 · 来自旁白笔记 · 旁白视图加载失败（' + failM[1] + '）';
              return '概览 · 来自旁白笔记 · ' + reason;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opening"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opening\s+(.+?)'s\s+conversation\s+needs\s+the\s+app\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开 $1 的对话需要在客户端内操作。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+runs\s+on\s+(.+?);\s+open\s+it\s+there\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 运行在 $2 上，请在对应设备打开。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["now"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Now\s+·\s+(\d+)\s+\/\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '现在 · $1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["coordinator"], (trimmed, text) => {
      if (/^Coordinator\s+·\s+(\d+)\s+of\s+(\d+)\s+done(?:\s+·\s+Needs you)?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^Coordinator\s+·\s+(\d+)\s+of\s+(\d+)\s+done(\s+·\s+Needs you)?$/,
              (_m, d, t, needs) => '协调器 · 已完成 ' + d + ' / ' + t + (needs ? ' · 需要你处理' : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["resolved"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.0 动态规则：收件箱/插件权限/听写语言/移动对话/打开方式/引导与审批/MCP 表单校验 =====
          if ((_rx = /^Resolved "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, title) => '已解决“' + title + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["allowed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Allowed in (.+)$/.exec(trimmed))) {
            const scopeRaw = _rx[1].trim();
            const scopeLower = scopeRaw.toLowerCase();
            const fixed = scopeLower === 'this conversation'
              ? '在此对话中允许'
              : scopeLower === 'this project'
                ? '在此项目中允许'
                : scopeLower === 'this workspace'
                  ? '在此工作区中允许'
                  : '已在 ' + _rx[1] + ' 中允许';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["revoke"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Revoke all:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '全部撤销：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["revoke"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Revoke:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '撤销：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All (\d+) will be revoked\. The plugin will ask before doing this again\.$/.exec(trimmed))) {
            const fixed = ((_m, n) => '全部 ' + n + ' 项将被撤销。下次执行此操作前插件将重新询问。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added MCP server "(.+)", but it failed to start:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name, detail) => '已添加 MCP 服务器“' + name + '”，但启动失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added ([^.\r\n]{1,80})\.$/.exec(trimmed)) && !/\b(?:are|is|will|can|have|has|were|was)\b/i.test(_rx[1])) {
            const fixed = '已添加 ' + _rx[1] + '。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (!/ from Recent\.?$/.test(trimmed) && /^Removed ([^.\r\n]{1,80})\.$/.test(trimmed)) {
            const fixed = trimmed.replace(/^Removed ([^.\r\n]{1,80})\.$/, (_m, name) => '已移除 ' + name + '。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error signing in to MCP server:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '登录 MCP 服务器出错：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error starting sign-in:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '启动登录失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No matching languages for "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, q) => '未找到匹配“' + q + '”的语言').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["move"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Move this conversation to "(.+)"\?$/.exec(trimmed))) {
            const fixed = ((_m, target) => '确定将此对话移动到“' + target + '”吗？').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove this conversation from its (workspace|project)\?$/i.exec(trimmed))) {
            const fixed = ((_m, kind) => '确定将此对话从所属' + (/^workspace$/i.test(kind) ? '工作区' : '项目') + '中移除吗？').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \((Not running|Sidecar disabled)\)$/.exec(trimmed))) {
            const fixed = ((_m, prefix, reason) => {
              const prefixCn = /\((?:Not running|Sidecar disabled)\)$/.test(prefix)
                ? prefix
                : (Object.prototype.hasOwnProperty.call(dictionary, prefix)
                  ? dictionary[prefix]
                  : (lowerDictionary.get(prefix.toLowerCase()) || translateString(prefix)));
              const reasonCn = reason === 'Sidecar disabled' ? 'Sidecar 已禁用' : '未运行';
              return prefixCn + '（' + reasonCn + '）';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) waiting on you$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项正在等待你处理').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sorry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sorry, this account is ineligible to use (.+)$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '抱歉，此账户无权使用 ' + prod).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["further"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Further action is required to use (.+)$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '需要完成进一步操作才能使用 ' + prod).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      if (/^Waiting for approval to (access|execute|run \(unsandboxed\)|run|read|write|edit|modify|delete|use|download from|download|grant administrator access for|grant administrator access|open|send|purchase|share|install|connect)(?::\s*(.+))?$/i.test(trimmed)) {
            const verbMap235 = {
              access: '访问',
              execute: '执行',
              'run (unsandboxed)': '运行（非沙盒）',
              run: '运行',
              read: '读取',
              write: '写入',
              edit: '编辑',
              modify: '修改',
              delete: '删除',
              use: '使用',
              'download from': '下载来源',
              download: '下载',
              'grant administrator access for': '授予管理员权限',
              'grant administrator access': '授予管理员权限',
              open: '打开',
              send: '发送',
              purchase: '购买',
              share: '共享',
              install: '安装',
              connect: '连接',
            };
            const fixed = trimmed.replace(
              /^Waiting for approval to (access|execute|run \(unsandboxed\)|run|read|write|edit|modify|delete|use|download from|download|grant administrator access for|grant administrator access|open|send|purchase|share|install|connect)(?::\s*(.+))?$/i,
              (_m, verb, target) => '正在等待批准' + (verbMap235[verb.toLowerCase()] || verb) + (target ? '：' + target : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["wants"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Wants to run:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '请求运行：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["minimum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Minimum length is (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最少需要 ' + n + ' 个字符').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum length is (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最多允许 ' + n + ' 个字符').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["minimum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Minimum value is (-?\d+(?:\.\d+)?)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最小值为 ' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum value is (-?\d+(?:\.\d+)?)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最大值为 ' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select at least (\d+) items?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '请至少选择 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select at most (\d+) items?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最多选择 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["input"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Input must match (.+)$/.exec(trimmed))) {
            const fixed = ((_m, pat) => '输入内容必须匹配 ' + pat).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["dismissed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Dismissed:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '已关闭：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["dismiss"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Dismiss:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '关闭：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["forked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Forked from (.+)$/.exec(trimmed))) {
            const fixed = ((_m, src) => '分叉自 ' + src).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open URL in system browser:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, url) => '在系统浏览器中打开链接：' + url).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["required"], (trimmed, text) => {
      if (/^Required to ([^:\r\n]{1,40}):\s*(.+)$/.test(trimmed)) {
            const reqActMap = {
              save: '保存', create: '创建', enable: '启用', run: '运行',
              continue: '继续', submit: '提交', activate: '激活', start: '启动',
            };
            const fixed = trimmed.replace(/^Required to ([^:\r\n]{1,40}):\s*(.+)$/, (_m, act, items) => {
              const action = act.trim().toLowerCase();
              const actCn = Object.prototype.hasOwnProperty.call(reqActMap, action) ? reqActMap[action] : act;
              if (action === 'save' || action === 'continue' || action === 'create') {
                const fields = formatAutomationFields(items);
                if (fields) return actCn + '前请补全：' + fields;
              }
              return '执行“' + actCn + '”所需的条件：' + items;
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["self"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Self \(([^)\r\n]{1,40})\)$/.exec(trimmed))) {
            const fixed = ((_m, field) => '自身（' + field + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["message"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.1 动态规则：队列无障碍通知/计划评论/Git 提交流/Hook 匹配/查看器/调度时间 =====
          if ((_rx = /^Message queued\.(?:\s+(\d+)\s+messages?\s+in\s+queue\.)?\s+(Sends after background work finishes\.|Sends after agent finishes working\.)\s+Actions available:\s*Send Now,\s*Edit,\s*Delete\.$/i.exec(trimmed))) {
            const fixed = ((_m, n, when) => {
                const whenCn = /background work/i.test(when) ? '将在后台工作完成后发送。' : '将在智能体完成当前工作后发送。';
                return '消息已加入队列。' + (n ? '队列中共有 ' + n + ' 条消息。' : '') + whenCn + '可用操作：立即发送、编辑、删除。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["proceed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Proceed with implementation plan and (\d+) comments?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '按实施计划继续并附带 ' + n + ' 条评论').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) earlier steps?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '显示更早的 ' + n + ' 个步骤').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["turn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Turn (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, cur, total) => '第 ' + cur + ' / ' + total + ' 轮次').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["go"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Go to turn (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, cur, total) => '跳转到第 ' + cur + ' / ' + total + ' 轮次').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) Files? With Changes$/i.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个已更改文件').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All changes since (.+)$/.exec(trimmed))) {
            const fixed = ((_m, ref) => '自 ' + ref + ' 以来的所有更改').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["push"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Push (\d+) commits? to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, n, remote) => '推送 ' + n + ' 个提交到 ' + remote).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pushed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pushed (\d+) commits? to (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, n, remote) => '已推送 ' + n + ' 个提交到 ' + remote + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pushed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pushed to (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, remote) => '已推送到 ' + remote + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["publish"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Publish (.+) to origin$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '将 ' + branch + ' 发布到 origin').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["published"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Published (.+) to origin\.$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '已将 ' + branch + ' 发布到 origin。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hook"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hook will only trigger if the tool name (matches|starts with) (.+)\.$/.exec(trimmed))) {
            const op = _rx[1];
            const patCn = _rx[2].replace(/\s+or\s+/g, ' 或 ');
            const fixed = op === 'matches'
              ? ('仅当工具名称匹配 ' + patCn + ' 时才会触发 Hook。')
              : ('仅当工具名称以 ' + patCn + ' 开头时才会触发 Hook。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^⚠️\s*Failed to render (LaTeX|Mermaid diagram):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, kind, msg) => '⚠️ 渲染 ' + (kind === 'LaTeX' ? 'LaTeX ' : 'Mermaid 图表') + '失败：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["every"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Every hour(?: at :([0-5]\d))?(?:\s*·\s*(.+))?$/i.exec(trimmed))) {
            const tail = _rx[2] ? (SCHEDULE_SURFACE_MAP[_rx[2].trim().toLowerCase()] || _rx[2]) : '';
            const fixed = (_rx[1] ? formatHourlySchedule(_rx[1]) : '每小时') + (tail ? ' · ' + tail : '');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["today","tomorrow","yesterday"], (trimmed, text) => {
      if (/^(Today|Tomorrow|Yesterday)\s+(\d{1,2}:\d{2}(?:\s*[AP]M)?)$/i.test(trimmed)) {
            const dayWordMap = { today: '今天', tomorrow: '明天', yesterday: '昨天' };
            const fixed = trimmed.replace(
              /^(Today|Tomorrow|Yesterday)\s+(\d{1,2}:\d{2}(?:\s*[AP]M)?)$/i,
              (_m, d, t) => (dayWordMap[d.toLowerCase()] || d) + ' ' + t
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["blocked"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.2 动态规则：导航拦截、登录面板与操作失败错误前缀 =====
          if ((_rx = /^Blocked navigation to "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, url) => '已拦截前往“' + url + '”的导航').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in from the ([^.!?\r\n]{1,40}) panel\.$/.exec(trimmed))) {
            const fixed = ((_m, panel) => '请从 ' + panel + ' 面板登录。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in to use ([^.!?\r\n]{1,40})!$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '请登录以使用 ' + prod + '！').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (create|save|unarchive|delete) (project|workspace|settings|project settings|project permissions|cloud permission settings|project Google3 configuration|configuration):\s*(.+)$/i.test(trimmed)) {
            const actMap2352 = { create: '创建', save: '保存', unarchive: '取消归档', delete: '删除' };
            const targetMap2352 = {
              project: '项目',
              workspace: '工作区',
              settings: '设置',
              'project settings': '项目设置',
              'project permissions': '项目权限',
              'cloud permission settings': '云端权限设置',
              'project google3 configuration': '项目 Google3 配置',
              configuration: '配置',
            };
            const fixed = trimmed.replace(
              /^Failed to (create|save|unarchive|delete) (project|workspace|settings|project settings|project permissions|cloud permission settings|project Google3 configuration|configuration):\s*(.+)$/i,
              (_m, act, target, detail) =>
                (actMap2352[act.toLowerCase()] || act) + (targetMap2352[target.toLowerCase()] || target) + '失败：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not attach folder "(.+)":\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, folder, detail) => '无法附加文件夹“' + folder + '”：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not (attach image|open folder):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, detail) => '无法' + (act === 'attach image' ? '附加图片' : '打开文件夹') + '：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error (installing MCP server|refreshing MCP servers|restarting MCP server|updating agent):\s*(.+)$/.test(trimmed)) {
            const errActMap2352 = {
              'installing MCP server': '安装 MCP 服务器',
              'refreshing MCP servers': '刷新 MCP 服务器',
              'restarting MCP server': '重启 MCP 服务器',
              'updating agent': '更新智能体',
            };
            const fixed = trimmed.replace(
              /^Error (installing MCP server|refreshing MCP servers|restarting MCP server|updating agent):\s*(.+)$/,
              (_m, act, detail) => (errActMap2352[act] || act) + '出错：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error restarting ([^:\r\n]{1,60}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name, detail) => '重启 ' + name + ' 出错：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to send interaction:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '发送交互失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.36.0 动态规则：远程控制实例/环境变量密钥/Feed 信息流/线程回应/预览端口/工作区与操作报错 =====
          if ((_rx = /^Failed to load instances:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '加载实例失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["project"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Project:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name) => '项目：' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["replace","add"], (trimmed, text) => {
      if (/^(Replace|Add) (environment variable|network secret|secret):\s*(.+)$/.test(trimmed)) {
            const kindMap236 = {
              'environment variable': '环境变量',
              'network secret': '网络密钥',
              secret: '密钥',
            };
            const fixed = trimmed.replace(
              /^(Replace|Add) (environment variable|network secret|secret):\s*(.+)$/,
              (_m, act, kind, label) => (act === 'Replace' ? '替换' : '添加') + (kindMap236[kind] || kind) + '：' + label
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["please"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Please fill in all required fields:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, fields) => '请填写所有必填字段：' + fields).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Environment variable "([^"]+)" is reserved by the system and cannot be used\. Choose a different (key|name)\.$/.exec(trimmed))) {
            const fixed = ((_m, name, unit) => '环境变量“' + name + '”为系统保留名称，无法使用，请换一个' + (unit === 'key' ? '键名' : '名称') + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      if (/^Environment variable "([^"]+)" is already used by (.+) in this scope\. Choose a different (key|name|an Environment Variable|a Network Secret) or (delete|replace|update) the existing credential\.$/.test(trimmed)) {
            const targetKindMap236 = {
              'an Environment Variable': '环境变量',
              'a Network Secret': '网络密钥',
              'another credential': '其他凭证',
            };
            const unitMap236 = {
              key: '键名',
              name: '名称',
              'an Environment Variable': '环境变量',
              'a Network Secret': '网络密钥',
            };
            const actMap236 = { delete: '删除', replace: '替换', update: '更新' };
            const fixed = trimmed.replace(
              /^Environment variable "([^"]+)" is already used by (.+) in this scope\. Choose a different (key|name|an Environment Variable|a Network Secret) or (delete|replace|update) the existing credential\.$/,
              (_m, name, owner, unit, act) => {
                let ownerCn = owner;
                if (ownerCn.startsWith('an Environment Variable')) {
                  ownerCn = '环境变量' + ownerCn.slice('an Environment Variable'.length);
                } else if (ownerCn.startsWith('a Network Secret')) {
                  ownerCn = '网络密钥' + ownerCn.slice('a Network Secret'.length);
                } else if (targetKindMap236[ownerCn]) {
                  ownerCn = targetKindMap236[ownerCn];
                }
                return '环境变量“' + name + '”在当前作用域内已被 ' + ownerCn + ' 占用，请换一个' + (unitMap236[unit] || unit) + '，或' + (actMap236[act] || act) + '现有凭证。';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+agents?\s+(?:is|are)\s+working quietly in the background\. Anything that needs your input will show up here\.$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个智能体正在后台静默运行。任何需要你确认的内容都会显示在这里。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["looks"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Looks good on (.+?) — go ahead and proceed\.$/.exec(trimmed))) {
            const fixed = ((_m, artifact) => '关于“' + artifact + '”的内容没有问题 — 请继续执行。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running [“"](.+?)[”"] now$/.exec(trimmed))) {
            const fixed = ((_m, name) => '正在立即运行“' + name + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)\s+steps done$/.exec(trimmed))) {
            const fixed = ((_m, done, total) => '已完成 ' + done + ' / ' + total + ' 步').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["restore"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Restore (\d+) cleared$/.exec(trimmed))) {
            const fixed = ((_m, n) => '恢复已清除的 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reply"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reply in thread to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, user) => '在线程中回复 ' + user).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      if (/^You reacted with (.+)$/.test(trimmed)) {
            const reactNameMap = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const fixed = trimmed.replace(
              /^You reacted with (.+)$/,
              (_m, emoji) => '你添加了回应 ' + (reactNameMap[emoji] || emoji)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^([^:\r\n]{1,160}) reacted with (thumbs up|thumbs down|eyes|heart|[^\x00-\x7F\s]{1,12})$/.test(trimmed)) {
            const reactNameMap = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const mReact = trimmed.match(/^([^:\r\n]{1,160}) reacted with (thumbs up|thumbs down|eyes|heart|[^\x00-\x7F\s]{1,12})$/);
            const rawActors = mReact[1];
            const reactEmoji = reactNameMap[mReact[2]] || mReact[2];
            const isGroupActor = rawActors === '1 person' ||
              /^\d+ people$/.test(rawActors) ||
              /(?:,\s+|\s+)and\s+/.test(rawActors);
            if (isGroupActor || rawActors.length <= 40) {
              let actorsCn = rawActors;
              if (actorsCn === '1 person') {
                actorsCn = '1 人';
              } else if (/^(\d+) people$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(\d+) people$/, (_pm, n) => n + ' 人');
              } else if (/^(.+),\s+and (\d+) others?$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+),\s+and (\d+) others?$/, (_pm, names, n) =>
                  names.replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 以及其他 ' + n + ' 人'
                );
              } else if (/^(.+) and (\d+) others?$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+) and (\d+) others?$/, (_pm, name, n) =>
                  name.replace(/^You\b/, '你') + ' 以及其他 ' + n + ' 人'
                );
              } else if (/^(.+),\s+and (.+)$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+),\s+and (.+)$/, (_pm, names, last) =>
                  names.replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 和 ' + last
                );
              } else if (/^(.+) and (.+)$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+) and (.+)$/, (_pm, first, second) =>
                  first.replace(/^You\b/, '你') + ' 和 ' + second
                );
              }
              const fixed = actorsCn + (/[\u4e00-\u9fa5]$/.test(actorsCn) ? '' : ' ') + '添加了回应 ' + reactEmoji;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \((\d+)\), click to remove your reaction$/.exec(trimmed))) {
            const fixed = ((_m, emoji, count) => emoji + ' (' + count + ')，点击移除你的回应').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove (.+?) reaction$/.exec(trimmed))) {
            const fixed = ((_m, emoji) => '移除 ' + emoji + ' 回应').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["copied","copy"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Copied|Copy) link to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, target) => (act === 'Copied' ? '已复制 ' : '复制 ') + target + ' 的链接').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thread"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thread:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '线程：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thread","topic"], (trimmed, text) => {
      if (/^(Thread|Topic)\s+(?=[A-Za-z0-9_#-]{1,64}$)(?=[A-Za-z0-9_#-]*[\d_#-])([A-Za-z0-9_#-]+)$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^(Thread|Topic)\s+([A-Za-z0-9_#-]{1,64})$/,
              (_m, kind, id) => (kind === 'Thread' ? '线程 ' : '主题 ') + id
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) (?:replies|reply)$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 条回复').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No messages matching [“"](.+)[”"]( in loaded messages)?\.$/.exec(trimmed))) {
            const fixed = ((_m, q, inLoaded) =>
                inLoaded
                  ? '在已加载的消息中没有匹配“' + q + '”的结果。'
                  : '没有匹配“' + q + '”的消息。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["resume"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Resume the conversation to start its workspace again, then start the server on port (\d+) and retry\.$/.exec(trimmed))) {
            const fixed = ((_m, port) => '请恢复对话以重新启动其工作区，然后在端口 ' + port + ' 上启动服务器后重试。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No server is listening on port (\d+) inside the remote workspace\. Start it, or ask the agent to, then retry\.$/.exec(trimmed))) {
            const fixed = ((_m, port) => '远程工作区内的端口 ' + port + ' 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["work"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Work locally on (.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '在本地处理 ' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["work"], (trimmed, text) => {
      if (
            /^Work in (.+)$/.test(trimmed) &&
            !/^Work in (?:progress|a|an|the|this|your|my|our)\b/i.test(trimmed) &&
            !/[.!?]$/.test(trimmed) &&
            /(?:[\/\\:~]|\.[A-Za-z0-9_-])/.test(trimmed.slice(8))
          ) {
            const fixed = trimmed.replace(
              /^Work in (.+)$/,
              (_m, dir) => '工作目录：' + dir
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["checked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Checked out in (.+)$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '已检出至 ' + branch).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["automatically"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Automatically create a new (.+?) workspace when the conversation starts$/.exec(trimmed))) {
            const fixed = ((_m, vcs) => '对话开始时自动创建新的 ' + vcs + ' 工作区').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      if (/^Environment paused\. Click to resume it and load the ([^.!?\r\n]{1,40})\.$/.test(trimmed)) {
            const envTargetMap = {
              terminal: '终端', preview: '预览', diff: '差异', file: '文件', editor: '编辑器',
              image: '图片', video: '视频', audio: '音频', media: '媒体',
            };
            const fixed = trimmed.replace(
              /^Environment paused\. Click to resume it and load the ([^.!?\r\n]{1,40})\.$/,
              (_m, target) => '环境已暂停，点击恢复以加载' + (envTargetMap[target.toLowerCase()] || target) + '。'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to load (terminal|preview|diff|file|editor|document|notebook|video|audio|logs|data|page|frame|view|content)$/i.test(trimmed)) {
            const loadTargetMap = {
              terminal: '终端', preview: '预览', diff: '差异', file: '文件', editor: '编辑器',
              document: '文档', notebook: 'Notebook', video: '视频', audio: '音频',
              logs: '日志', data: '数据', page: '页面', frame: '框架', view: '视图', content: '内容',
            };
            const fixed = trimmed.replace(
              /^Failed to load ([a-z]+)$/i,
              (_m, target) => '加载' + (loadTargetMap[target.toLowerCase()] || target) + '失败'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (update|remove|toggle) (agent|plugin):\s*(.+)$/i.test(trimmed)) {
            const actMap236 = { update: '更新', remove: '移除', toggle: '切换' };
            const objMap236 = { agent: '智能体', plugin: '插件' };
            const fixed = trimmed.replace(
              /^Failed to (update|remove|toggle) (agent|plugin):\s*(.+)$/i,
              (_m, act, obj, detail) => (actMap236[act.toLowerCase()] || act) + (objMap236[obj.toLowerCase()] || obj) + '失败：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to (delete recordings|write MCP config):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, detail) => (act === 'delete recordings' ? '删除录音失败：' : '写入 MCP 配置失败：') + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error (submitting auth code|disconnecting MCP server|toggling MCP server|deleting MCP server|toggling tool):\s*(.+)$/.test(trimmed)) {
            const errMap236 = {
              'submitting auth code': '提交授权码',
              'disconnecting MCP server': '断开 MCP 服务器',
              'toggling MCP server': '切换 MCP 服务器',
              'deleting MCP server': '删除 MCP 服务器',
              'toggling tool': '切换工具',
            };
            const fixed = trimmed.replace(
              /^Error (submitting auth code|disconnecting MCP server|toggling MCP server|deleting MCP server|toggling tool):\s*(.+)$/,
              (_m, act, detail) => (errMap236[act] || act) + '出错：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This deletes (\d+) call recordings? \(([^)]+)\)(?: from your machine\. You can['’]t undo this\.| and cannot be undone\.)$/.exec(trimmed))) {
            const fixed = ((_m, n, size) =>
                trimmed.includes('from your machine.')
                  ? '此操作将从你的设备中删除 ' + n + ' 条通话录音（' + size + '），且无法撤销。'
                  : '此操作将删除 ' + n + ' 条通话录音（' + size + '），且无法撤销。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["secret"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Secret for a new ([^.!?\r\n]{1,60}) account$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '新 ' + provider + ' 账户的密钥').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["new"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^New secret for ([^\r\n]{1,100})$/.exec(trimmed))) {
            const fixed = ((_m, target) => '新建密钥：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["secret","label","authorization","more"], (trimmed, text) => {
      if (
            /^(Secret|Label|Authorization code|More) for ([^!?\r\n]{1,80})$/.test(trimmed) &&
            !/^More for (?:you|your|me|my|us|our|them|their|everyone|everybody|all|details|info|information|now)(?:\s|$)/i.test(trimmed)
          ) {
            const prefixMap236 = {
              Secret: '密钥：',
              Label: '标签：',
              'Authorization code': '授权码：',
              More: '更多操作：',
            };
            const fixed = trimmed.replace(
              /^(Secret|Label|Authorization code|More) for ([^!?\r\n]{1,80})$/,
              (_m, kind, target) => (prefixMap236[kind] || kind + '：') + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in to ([^.!?\r\n]{1,40}) remotely$/.exec(trimmed))) {
            const fixed = ((_m, target) => '远程登录到 ' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["scroll"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Scroll to Bottom \((\d+) unread\)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '滚动到底部（' + n + ' 条未读）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["still"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Still thinking, (\d+) seconds?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '仍在思考中，已用时 ' + n + ' 秒').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["unfold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unfold lines (\d+)-(\d+)$/.exec(trimmed))) {
            const fixed = ((_m, start, end) => '展开第 ' + start + '-' + end + ' 行').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit comment:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, comment) => '编辑评论：' + comment).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["app"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^App view for ([^.!?\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, tool) => (tool === 'tool' ? '工具的应用视图' : tool + ' 的应用视图')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry uploading (.+)$/.exec(trimmed))) {
            const fixed = ((_m, file) => '重试上传 ' + file).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["upload"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Upload failed for (.+)$/.exec(trimmed))) {
            const fixed = ((_m, file) => file + ' 上传失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open conversation ([^.!?\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, name) => '打开对话 ' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open the ([^.!?\r\n]{1,60}) plugin$/.exec(trimmed))) {
            const fixed = ((_m, name) => '打开 ' + name + ' 插件').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rejected","suggested","error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Rejected|Suggested|Error) sending (.+?) to command$/.exec(trimmed))) {
            const fixed = ((_m, status, input) => {
                if (status === 'Rejected') return '已拒绝向命令发送 ' + input;
                if (status === 'Suggested') return '已建议向命令发送 ' + input;
                return '向命令发送 ' + input + ' 出错';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error while running:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, cmd) => '运行出错：' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error while running ([^:\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, target) => '运行 ' + target + ' 时出错').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error while (saving|loading|deleting|creating|updating|connecting|disconnecting|syncing|uploading|downloading)$/i.test(trimmed)) {
            const actGerundMap = {
              saving: '保存', loading: '加载', deleting: '删除', creating: '创建',
              updating: '更新', connecting: '连接', disconnecting: '断开连接',
              syncing: '同步', uploading: '上传', downloading: '下载',
            };
            const fixed = trimmed.replace(
              /^Error while ([a-z]+)$/i,
              (_m, act) => (actGerundMap[act.toLowerCase()] || act) + '时出错'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["generating","generated","generate"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Generating|Generated|Generate) with (.+?) 🍌$/.exec(trimmed))) {
            const fixed = ((_m, state, model) => {
                if (state === 'Generating') return '正在使用 ' + model + ' 生成 🍌';
                if (state === 'Generated') return '已使用 ' + model + ' 生成 🍌';
                return '使用 ' + model + ' 生成 🍌';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["web","language","release"], (trimmed, text) => {
      if (/^(?:Web app|Language server|Release channel):[ \t]*\S[^\r\n]*(?:\r?\n(?:Web app|Language server|Release channel):[ \t]*\S[^\r\n]*)*$/.test(trimmed)) {
            const keyMap236 = {
              'Web app': 'Web 应用',
              'Language server': '语言服务器',
              'Release channel': '发布通道',
            };
            const fixed = trimmed.replace(
              /^(Web app|Language server|Release channel):[ \t]*(\S[^\r\n]*)$/gm,
              (_m, key, val) => (keyMap236[key] || key) + '：' + val
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+\+?)\s+match(?:es)?$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个匹配项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+needing your input$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项需要你处理').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+tasks?\s+running$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个任务正在运行').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (
            /^Configure\s+([^.!?\r\n]{1,60})$/.test(trimmed) &&
            !/^Configure\s+(?:your|the|a|an|this|these|those|all|how|to|global|custom|default|local|remote|environment|network|project|workspace|settings?|permissions?|access|tools?)\b/i.test(trimmed) &&
            !/\b(?:for|to|with|in|on|of|from|the|your)\b/i.test(trimmed.slice(10)) &&
            !/^[a-z]+ [a-z]+/.test(trimmed.slice(10))
          ) {
            const fixed = trimmed.replace(
              /^Configure\s+([^.!?\r\n]{1,60})$/,
              (_m, target) => '配置 ' + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove","removed","couldn"], (trimmed, text) => {
      if (/^(Remove|Removed|Couldn['’]t remove) ([^\r\n]{1,100}) from Recent\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^(Remove|Removed|Couldn['’]t remove) ([^\r\n]{1,100}) from Recent(\.?)$/,
              (_m, act, host, dot) => {
                const end = dot ? '。' : '';
                if (act === 'Removed') return '已从最近记录中移除 ' + host + end;
                if (act === 'Remove') return '从最近记录中移除 ' + host + end;
                return '无法从最近记录中移除 ' + host + end;
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["cannot"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Cannot add folder:\s*"([^"]+)" is not a valid folder location\.$/.exec(trimmed))) {
            const fixed = ((_m, loc) => '无法添加文件夹：“' + loc + '”不是有效的文件夹路径。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to resolve folder:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '解析文件夹失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["a"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^A file already exists at (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, targetPath) => '路径 ' + targetPath + ' 处已存在同名文件。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["can"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Can[’']t create this path — [“"](.+?)[”"] is a file, not a folder\.$/.exec(trimmed))) {
            const fixed = ((_m, name) => '无法创建此路径——“' + name + '”是一个文件，而非文件夹。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn[’']t disconnect ([^:\r\n]{1,80}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target, detail) => '无法断开 ' + target + ' 的连接：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["restarted","deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Restarted|Deleted) "([^"]+)"\.$/.exec(trimmed))) {
            const fixed = ((_m, act, name) => (act === 'Restarted' ? '已重启' : '已删除') + '“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["created"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Created automation "([^"]+)"\.$/.exec(trimmed))) {
            const fixed = ((_m, name) => '已创建自动化任务“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (update|save|delete) "([^"]+)"$/.test(trimmed)) {
            const failActMap236 = { update: '更新', save: '保存', delete: '删除' };
            const fixed = trimmed.replace(
              /^Failed to (update|save|delete) "([^"]+)"$/,
              (_m, act, name) => (failActMap236[act] || act) + '“' + name + '”失败'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to load page (\d+):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, page, detail) => '加载第 ' + page + ' 页失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["available"], (trimmed, text) => {
      // v2.37.0 与 Issue #110 动态规则（全部采用函数式替换以确保 $ 字符安全）
          const mAvailPlan = trimmed.match(/^Available on (paid )?([^.\r\n]{2,80}) plans?(?:(\.\s+Not included with your current plan\.?)|(\.))$/);
          if (mAvailPlan && (mAvailPlan[3] || mAvailPlan[1] || /\b(?:Google\s+AI|Pro|Ultra|Enterprise|Business|Team)\b/.test(mAvailPlan[2]))) {
            const paidPrefix = mAvailPlan[1] ? '付费版 ' : ' ';
            const plansCn = mAvailPlan[2]
              .replace(/,\s+and\b/g, ' 和')
              .replace(/\band\b/g, '和')
              .replace(/,\s+or\b/g, ' 或')
              .replace(/\bor\b/g, '或');
            const fixed = mAvailPlan[3]
              ? '仅适用于' + paidPrefix + plansCn + ' 套餐，当前套餐未包含。'
              : '仅适用于' + paidPrefix + plansCn + ' 套餐。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t load ([^\r\n]{1,60}) link title$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '无法加载 ' + provider + ' 链接标题').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You don['’]t have access to this ([^\r\n]{1,60}) link, so its title couldn['’]t be added\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '你没有此 ' + provider + ' 链接的访问权限，因此无法添加其标题。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["timed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Timed out fetching the ([^\r\n]{1,60}) link['’]s title\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '获取 ' + provider + ' 链接标题超时。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t fetch the ([^\r\n]{1,60}) link['’]s title\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '无法获取 ' + provider + ' 链接标题。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["react"], (trimmed, text) => {
      if (/^React with (thumbs up|thumbs down|eyes|heart|(?=\S*[^\x00-\x7F])\S{1,16})$/.test(trimmed)) {
            const reactNameMap237 = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const fixed = trimmed.replace(
              /^React with (thumbs up|thumbs down|eyes|heart|(?=\S*[^\x00-\x7F])\S{1,16})$/,
              (_m, emoji) => {
                const cn = reactNameMap237[emoji];
                return cn ? ('使用' + cn + '回应') : ('使用 ' + emoji + ' 回应');
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) people$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) others?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '其他 ' + n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["and"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^and (\d+) others?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '以及其他 ' + n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mOthersMulti = trimmed.match(/^([^\r\n]{1,160}),\s+and (\d+) others?$/);
          if (mOthersMulti && !/[:/\\]|\.[a-z0-9]{1,6}\b/i.test(mOthersMulti[1])) {
            const fixed = mOthersMulti[1].replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 以及其他 ' + mOthersMulti[2] + ' 人';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mOthersSingle = trimmed.match(/^([^\r\n,]{1,80}) and (\d+) others?$/);
          if (mOthersSingle && !/[:/\\]|\.[a-z0-9]{1,6}\b/i.test(mOthersSingle[1])) {
            const fixed = mOthersSingle[1].replace(/^You\b/, '你') + ' 以及其他 ' + mOthersSingle[2] + ' 人';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry loading sign-in for ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, name) => '重试加载 ' + name + ' 的登录页面').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add","enable"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Add|Enable) & apply ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, act, name) => (act === 'Add' ? '添加并应用 ' : '启用并应用 ') + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit ([^\r\n]{1,80}) in chat$/.exec(trimmed))) {
            const fixed = ((_m, name) => '在对话中编辑 ' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== v2.37.0 高频可见动态 UI 补全（模型弃用、更新中断、权限预设、MCP/自定义预算、Git 分支/提交、浏览器步骤、下载与主题对比度） =====
          if ((_rx = /^([^\r\n]{1,80}) is no longer available\. Runs use ([^\r\n]{1,80}) instead\.?$/.exec(trimmed))) {
            const fixed = ((_m, oldM, newM) => oldM + ' 已不可用，运行将改用 ' + newM + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([^\r\n]{1,80}) is no longer available\. Runs will fail until you pick another model\.?$/.exec(trimmed))) {
            const fixed = ((_m, oldM) => oldM + ' 已不可用，在您选择其他模型之前运行将会失败。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (\d+) conversations in progress\. Updating will interrupt them, and they will automatically resume once the update completes\.?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '您当前有 ' + n + ' 个对话正在进行中。更新将会暂时中断这些对话，并在更新完成后自动恢复。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (\d+) conversations in progress\. Updating will cancel them and you['’]ll need to manually restart them\.?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '您当前有 ' + n + ' 个对话正在进行中。更新将会取消这些对话，您需要手动重新启动。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agent permissions preset:\s*([^,\r\n]+),\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, preset, scope) => {
                const pCn = dictionary[preset.trim()] || preset.trim();
                const sCn = dictionary[scope.trim()] || lowerDictionary.get(scope.trim().toLowerCase()) || scope.trim();
                return '智能体权限预设：' + pCn + '，' + sCn;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The ([^\r\n]{1,80}) MCP server requires configuration parameters before it can be started\.?$/.exec(trimmed))) {
            const fixed = ((_m, srv) => 'MCP 服务器 ' + srv + ' 需要先配置参数才能启动。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["mcp"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^MCP server ([^\r\n]{1,80}) requires authentication$/.exec(trimmed))) {
            const fixed = ((_m, srv) => 'MCP 服务器 ' + srv + ' 需要身份验证').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) MCP servers? failed to start$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个 MCP 服务器启动失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t load plugin configuration:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, msg) => '无法加载插件配置：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) customizations failed to load$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项自定义配置加载失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exceeded"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exceeded the rules token budget\. Full rule content \(([\d,]+) tokens\) was replaced with a lightweight file-path pointer in context\.?$/.exec(trimmed))) {
            const fixed = ((_m, tok) => '已超出规则 Token 预算。完整规则内容（' + tok + ' tokens）在上下文中已替换为轻量级文件路径指针。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All tools in this MCP server \(([\d,]+) tokens\) exceeded the customization budget and were excluded from context\.?$/.exec(trimmed))) {
            const fixed = ((_m, tok) => '此 MCP 服务器中的全部工具（' + tok + ' tokens）均超出自定义预算，已从上下文中排除。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) tools? excluded$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已排除 ' + n + ' 个工具').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) (demoted|excluded)$/.exec(trimmed))) {
            const fixed = ((_m, n, st) => n + (st === 'demoted' ? ' 项已降级' : ' 项已排除')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["branch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Branch ([^\r\n]{1,120}) no longer exists$/.exec(trimmed))) {
            const fixed = ((_m, br) => '分支 ' + br + ' 已不存在').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t switch to ([^\r\n:]{1,120}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, br, err) => '无法切换到 ' + br + '：' + err).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t save base branch:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, err) => '无法保存基准分支：' + err).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["committed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Committed to ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, br) => '已提交到 ' + br + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["amended"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Amended commit on ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, br) => '已修正 ' + br + ' 上的提交。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([^\r\n]+?)\. This commit is already pushed; amending will require a force push\.?$/.exec(trimmed))) {
            const fixed = ((_m, summary) => {
                const sumCn = Object.prototype.hasOwnProperty.call(dictionary, summary)
                  ? dictionary[summary]
                  : (lowerDictionary.get(summary.toLowerCase()) || summary);
                return sumCn + '。此提交已推送到远端，修正后需要强制推送。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) browser steps?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个浏览器步骤').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["typing","typed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Typing|Typed) '([^\r\n]{1,200})' in Browser$/.exec(trimmed))) {
            const fixed = ((_m, verb, val) => (verb === 'Typing' ? '正在浏览器中输入“' : '已在浏览器中输入“') + val + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["downloads"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Downloads,\s*(\d+)% complete$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '下载，已完成 ' + pct + '%').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["low"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Low contrast ratio \(([\d.]+:1)\)\. Text may be hard to read\.?$/.exec(trimmed))) {
            const fixed = ((_m, ratio) => '对比度偏低（' + ratio + '），文字可能较难辨认。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["there"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^There are currently no Build with ([^\r\n]{1,60}) plugins available\.?$/.exec(trimmed))) {
            const fixed = ((_m, vendor) => '当前暂无可用的使用 ' + vendor + ' 构建插件。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // ===== Ticket-70: Antigravity v2.38.0 高频动态规则（Chrome Cookie 导入、Banked Resets、Computer Use 应用授权/敏感确认、工作区信任、上下文窗口、远程技能上传与环境配置） =====
      
          if ((_rx = /^(\d+) banked resets?( available)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, avail) => n + ' 次备用重置' + (avail ? '可用' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["use"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Use banked reset \((\d+) left\)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '使用备用重置（剩余 ' + n + ' 次）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (a banked reset|[^\r\n—]{1,80})\s*[—-]\s*use it now to restore 100%\.?$/.exec(trimmed))) {
            const fixed = ((_m, item) => {
                const itemTrim = item.trim();
                const itemCn = itemTrim === 'a banked reset'
                  ? '1 次备用重置'
                  : (Object.prototype.hasOwnProperty.call(dictionary, itemTrim) ? dictionary[itemTrim] : (lowerDictionary.get(itemTrim.toLowerCase()) || itemTrim));
                return padCjk('您拥有', itemCn, '') + '——立即使用以恢复至 100%。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      if (trimmed.startsWith('This will restore your ') && /^This will restore your ([^\r\n]{1,120}) back to 100% using your (soonest-expiring banked reset|banked reset) \(([^\r\n,)]{1,80})(?:,\s*expires ([^\r\n)]{1,40}))?\)\.\s*You will have (\d+ banked resets?|no banked resets) remaining afterwards\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^This will restore your ([^\r\n]{1,120}) back to 100% using your (soonest-expiring banked reset|banked reset) \(([^\r\n,)]{1,80})(?:,\s*expires ([^\r\n)]{1,40}))?\)\.\s*You will have (\d+ banked resets?|no banked resets) remaining afterwards\.?$/,
              (_m, limits, kind, label, exp, rem) => {
                const limCn = Object.prototype.hasOwnProperty.call(dictionary, limits) ? dictionary[limits] : (lowerDictionary.get(limits.toLowerCase()) || translateString(limits));
                const kindCn = kind === 'soonest-expiring banked reset' ? '最早过期的备用重置' : '备用重置';
                const lblCn = Object.prototype.hasOwnProperty.call(dictionary, label) ? dictionary[label] : (lowerDictionary.get(label.toLowerCase()) || label);
                const remCn = rem === 'no banked resets' ? '无备用重置' : rem.replace(/^(\d+) banked resets?$/, '$1 次备用重置');
                const expPart = exp ? '，' + exp.trim() + ' 过期' : '';
                return padCjk('这会将您的', limCn, '恢复至 100%') + '（使用' + kindCn + '：' + lblCn + expPart + '）。使用后还将剩余' + (/^\d/.test(remCn) ? ' ' : '') + remCn + '。';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["redeemed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Redeemed ([^\r\n!]{1,80})!\s*([^\r\n]{1,120}) (?:is|are) back to 100%\.?$/.exec(trimmed))) {
            const fixed = ((_m, label, limits) => {
                const labelCn = Object.prototype.hasOwnProperty.call(dictionary, label) ? dictionary[label] : (lowerDictionary.get(label.toLowerCase()) || label);
                const limitsCn = Object.prototype.hasOwnProperty.call(dictionary, limits) ? dictionary[limits] : (lowerDictionary.get(limits.toLowerCase()) || translateString(limits));
                return padCjk('已兑换', labelCn, '！') + padCjk('', limitsCn, '已恢复至 100%。');
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*Expires ([^\r\n(]{1,40}) \((\d+)d left\)$/.exec(trimmed))) {
            const fixed = ((_m, dt, days) => '· ' + dt.trim() + ' 过期（剩余 ' + days + ' 天）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^,\s*expires ([^\r\n]{1,40})$/.exec(trimmed))) {
            const fixed = ((_m, dt) => '，' + dt.trim() + ' 过期').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["chrome"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Chrome:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, prof) => 'Chrome：' + prof).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["import"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Import cookies from Chrome \(([^\r\n)]{1,120})\)$/.exec(trimmed))) {
            const fixed = ((_m, site) => '从 Chrome 导入 Cookie（' + site + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? from (Chrome(?: [^\r\n]{1,80})?) and reloaded ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, n, src, site) => '已从 ' + src + ' 导入 ' + n + ' 个 Cookie 并重新加载 ' + site + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? for ([^\r\n]{1,120}) from (Chrome(?: [^\r\n]{1,80})?)\.(?:\s*No cookies found for ([^\r\n]{1,200}) in Chrome\.)?$/.exec(trimmed))) {
            const fixed = ((_m, n, target, src, missing) => {
                const targetCn = target.replace(/^(\d+) sites?$/, '$1 个站点');
                const base = '已从 ' + src + ' ' + padCjk('为', targetCn, '导入 ' + n + ' 个 Cookie。');
                return missing ? base + '在 Chrome 中未找到 ' + missing + ' 的 Cookie。' : base;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? for (\d+) sites?; couldn['’]t import ([^\r\n]{1,200})\.$/.exec(trimmed))) {
            const fixed = ((_m, n, sites, failed) => '已为 ' + sites + ' 个站点导入 ' + n + ' 个 Cookie；无法导入 ' + failed + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No cookies found for ([^\r\n]{1,200}) in Chrome\.$/.exec(trimmed))) {
            const fixed = ((_m, site) => '在 Chrome 中未找到 ' + site + ' 的 Cookie。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could", "couldn"], (trimmed, text) => {
      if (/^Could(?:n['’]t| not) import cookies for ([^\r\n]{1,160}?)\.(?:\s*Try again\.)?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^Could(?:n['’]t| not) import cookies for ([^\r\n]{1,160}?)\.(\s*Try again\.)?$/,
              (_m, target, retry) => {
                const targetCn = target.replace(/^(\d+) sites?$/, '$1 个站点');
                return padCjk('无法导入', targetCn, '的 Cookie') + (retry ? '，请重试。' : '。');
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No sites match [“"]([^\r\n”"]{1,120})[”"]\.?$/.exec(trimmed))) {
            const fixed = ((_m, q) => '没有匹配“' + q + '”的站点。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["saved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Saved Gemini API key ending in ([^\r\n]{2,20})$/.exec(trimmed))) {
            const fixed = ((_m, tail) => '已保存尾号为 ' + tail + ' 的 Gemini API 密钥').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["changes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Changes take effect after (?:restarting|relaunching) ([^\r\n]{1,80}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, app) => padCjk('重启', app, '后更改生效。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      const m = /^Failed to relaunch ([^\r\n]{1,80}[^.\r\n\s])\. Please relaunch manually\.?$/.exec(trimmed);
      if (m) {
        const fixed = padCjk('重启', m[1], '失败，请手动重新启动。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      const m = /^Always isn['’]t offered for ([^\r\n:]{1,80}): it can reach your messages, files,? or the web\.?$/.exec(trimmed);
      if (m) {
        const fixed = '不支持设置“始终允许”：' + m[1].trim() + '——它可访问您的消息、文件或网络。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      const m = /^Open ([^\r\n]{1,80}) to review and allow this action\.?$/.exec(trimmed);
      if (m) {
        const fixed = m[1].trim().toLowerCase() === 'the desktop app'
          ? '请打开桌面应用以审查并允许此操作。'
          : padCjk('请打开', m[1].trim(), '以审查并允许此操作。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Always allow ([^\r\n(]{1,80}) \(still asks before deleting or sending\)$/.exec(trimmed))) {
            const fixed = ((_m, app) => padCjk('始终允许', app.trim(), '（删除或发送前仍会询问）')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["never"], (trimmed, text) => {
      if (/^Never allow ([^\r\n]{1,80})$/.test(trimmed)) {
            const targetApp = trimmed.slice('Never allow '.length);
            if (!/\b(?:null|undefined|false|true|empty|zero)\b/i.test(targetApp)) {
              const fixed = padCjk('永不允许', targetApp, '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["allow"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Allow stays disabled until ([^\r\n]{1,80}) verifies this app\. You can wait, retry, or deny\.?$/.exec(trimmed))) {
            const fixed = ((_m, host) => padCjk('在', host === 'the host' ? '主机' : host, '完成此应用身份校验前，“允许”将保持禁用。您可以等待、重试或拒绝。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t verify this app with ([^\r\n]{1,80}?)\. Allow stays disabled\s*[—-]\s*(retry or deny|deny this request)\.?$/.exec(trimmed))) {
            const fixed = ((_m, host, act) => padCjk('无法通过', host === 'the host' ? '主机' : host, '校验此应用。“允许”保持禁用——') + (act === 'retry or deny' ? '请重试或拒绝。' : '请拒绝此请求。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*verified by ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => '· ' + padCjk('已由', who, '验证')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["verified"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Verified by ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('已由', who, '验证')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('save this change') && /^([^\r\n]*\S)\s+couldn['’]t save this change\. Try again\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+couldn['’]t save this change\. Try again\.?$/,
              (_m, app) => padCjk('', app, '无法保存此更改，请重试。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('save this choice') && /^([^\r\n]*\S)\s+couldn['’]t save this choice\. Choose an option below instead\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+couldn['’]t save this choice\. Choose an option below instead\.?$/,
              (_m, app) => padCjk('', app, '无法保存此选择，请改选下方选项。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["stopped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stopped (\d+) agents?\s*·\s*Always-allowed apps unchanged$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已停止 ' + n + ' 个智能体 · 始终允许的应用设置不变').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('waits while you use its tab') && /^([^\r\n]*\S)\s+waits while you use its tab; other agents keep working\. Select Done to hand the tab back\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+waits while you use its tab; other agents keep working\. Select Done to hand the tab back\.?$/,
              (_m, who) => padCjk('您使用该标签页期间', who, '将暂停等待，其他智能体继续工作。选择“完成”即可交回标签页。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('has stopped; other agents keep working') && /^([^\r\n]*\S)\s+has stopped; other agents keep working\. The tab is yours until you select Done\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+has stopped; other agents keep working\. The tab is yours until you select Done\.?$/,
              (_m, who) => padCjk('', who, '已停止，其他智能体继续工作。选择“完成”前该标签页由您控制。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) agents are busy$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个智能体正忙').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["context"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Context window about (\d+)% full, compacted since the last response$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '上下文窗口已使用约 ' + pct + '%（自上次回复后已压缩）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["context"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Context window (\d+)% full$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '上下文窗口已使用 ' + pct + '%').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)% of the context window used$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '已使用 ' + pct + '% 上下文窗口').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["trust"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Trust folders in ([^\r\n?]{1,120})\?$/.exec(trimmed))) {
            const projRaw = _rx[1].trim();
            const projCn = projRaw.toLowerCase() === 'this project'
              ? '此项目'
              : projRaw.toLowerCase() === 'this workspace'
                ? '此工作区'
                : projRaw;
            const fixed = padCjk('信任', projCn, '中的文件夹？');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["trusted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Trusted through ([^\r\n]{1,200})$/.exec(trimmed))) {
            const fixed = ((_m, dirs) => padCjk('已通过', dirs, '继承信任')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["a"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^A personal skill named ([^\r\n]{1,120}) already exists\. Replace it with the selected folder\?$/.exec(trimmed))) {
            const fixed = ((_m, name) => padCjk('已存在名为', name, '的个人技能。是否用所选文件夹将其替换？')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["upload"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Upload all local \((\d+)\)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '上传全部本地项（' + n + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) skills uploaded to Remote$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已将 ' + n + ' 项技能上传至远程').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith(' uploaded to Remote') && /^([^\r\n]*\S)\s+uploaded to Remote$/.test(trimmed)) {
            const fixed = trimmed.replace(/^([^\r\n]*\S)\s+uploaded to Remote$/, (_m, name) => padCjk('已将', name, '上传至远程'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to upload ([^\r\n]{1,120}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, item) => padCjk('上传', item, '失败。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["folder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Folder "([^\r\n"]{1,160})" (exceeds the 100-file limit|exceeds the 2 MiB uncompressed size limit|exceeds the maximum depth of 16|is empty|must contain a SKILL\.md file at its root)\.?$/.exec(trimmed))) {
            const fixed = ((_m, name, reason) => {
                const map = {
                  'exceeds the 100-file limit': '超过 100 个文件上限。',
                  'exceeds the 2 MiB uncompressed size limit': '超过 2 MiB 未压缩体积上限。',
                  'exceeds the maximum depth of 16': '超过最大目录深度 16 层。',
                  'is empty': '为空。',
                  'must contain a SKILL.md file at its root': '根目录必须包含 SKILL.md 文件。',
                };
                return '文件夹“' + name + '”' + (map[reason] || reason);
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File "([^\r\n"]{1,160})" exceeds the 256 KiB per-file limit\.?$/.exec(trimmed))) {
            const fixed = ((_m, name) => '文件“' + name + '”超过单文件 256 KiB 上限。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File path "([^\r\n"]{1,200})" is too long for tar archive\.?$/.exec(trimmed))) {
            const fixed = ((_m, p) => '文件路径“' + p + '”过长，无法写入 tar 归档。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid skill folder name "([^\r\n"]{1,160})"\.?$/.exec(trimmed))) {
            const fixed = ((_m, name) => '无效的技能文件夹名称“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid file path "([^\r\n"]{1,160})" in "([^\r\n"]{1,160})"\.?$/.exec(trimmed))) {
            const fixed = ((_m, p, f) => '“' + f + '”中存在无效文件路径“' + p + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["delete"], (trimmed, text) => {
      if (/^Delete [Aa]ll (Remote Agents|Personal Agents|Team Agents|Cloud Agents|Local Agents|Antigravity) [Dd]ata(\?)?$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.toLowerCase());
            if (lowerExact !== undefined) {
              cacheSet(trimmed, lowerExact);
              return replaceTrimmed(text, trimmed, lowerExact);
            }
            const scopeMap = {
              'remote agents': '远程智能体',
              'personal agents': '个人智能体',
              'team agents': '团队智能体',
              'cloud agents': '云端智能体',
              'local agents': '本地智能体',
              antigravity: 'Antigravity',
            };
            const fixed = trimmed.replace(
              /^Delete [Aa]ll (Remote Agents|Personal Agents|Team Agents|Cloud Agents|Local Agents|Antigravity) [Dd]ata(\?)?$/,
              (_m, scope, q) => padCjk('删除全部', scopeMap[scope.toLowerCase()] || scope, '数据') + (q ? '？' : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently"], (trimmed, text) => {
      if (/^Permanently delete your ([^\r\n]{1,60}) conversations, projects, scheduled tasks, connected plugins and settings\. Data in the desktop app and your Google account are not affected\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Permanently delete your ([^\r\n]{1,60}) conversations, projects, scheduled tasks, connected plugins and settings\. Data in the desktop app and your Google account are not affected\.?$/,
              (_m, scope) => padCjk('永久删除您的', SURFACE_MAP[scope.toLowerCase()] || scope, '对话、项目、定时任务、已连接插件及设置。桌面应用和您的 Google 账户中的数据不会受到影响。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure global network secrets( and environment variables)? for your ([^\r\n.]{1,60}) environments\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Configure global network secrets( and environment variables)? for your ([^\r\n.]{1,60}) environments\.?$/,
              (_m, withEnv, scope) => padCjk('为您的', SURFACE_MAP[scope.toLowerCase()] || scope, '环境配置全局网络密钥' + (withEnv ? '与环境变量' : '') + '。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure what the agent can do in local and ([^\r\n.]{1,60}) conversations\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Configure what the agent can do in local and ([^\r\n.]{1,60}) conversations\.?$/,
              (_m, scope) => padCjk('配置智能体在本地及', SURFACE_MAP[scope.toLowerCase()] || scope, '对话中可执行的操作。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["controls"], (trimmed, text) => {
      if (/^Controls permissions for ([^\r\n.]{1,60}) conversations\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Controls permissions for ([^\r\n.]{1,60}) conversations\.?$/,
              (_m, scope) => padCjk('控制', SURFACE_MAP[scope.toLowerCase()] || scope, '对话的权限策略。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connect"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connect an account for ([^\r\n]{1,120}) so the agent can run automations while you['’]re offline\.?$/.exec(trimmed))) {
            const fixed = ((_m, target) => padCjk('连接', target, '账户，以便智能体在您离线时也能运行自动化任务。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No server is listening on port (\d+) inside the ([^\r\n]{1,60}) workspace\. Start it, or ask the agent to, then retry\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^No server is listening on port (\d+) inside the ([^\r\n]{1,60}) workspace\. Start it, or ask the agent to, then retry\.?$/,
              (_m, port, env) => padCjk('', ENV_MAP[env.toLowerCase()] || env, '工作区内的端口 ' + port + ' 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      if (/^The ([^\r\n]{1,60}) workspace is not running$/.test(trimmed)) {
                  const fixed = trimmed.replace(/^The ([^\r\n]{1,60}) workspace is not running$/, (_m, env) => padCjk('', ENV_MAP[env.toLowerCase()] || env, '工作区未运行'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["its"], (trimmed, text) => {
      if (/^Its (projects|workspaces|conversations) appear when it reconnects\.?$/.test(trimmed)) {
            const nounMap = { projects: '项目', workspaces: '工作区', conversations: '对话记录' };
            const fixed = trimmed.replace(
              /^Its (projects|workspaces|conversations) appear when it reconnects\.?$/,
              (_m, noun) => '重新连接后将显示其' + (nounMap[noun] || noun) + '。'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith(' is offline') && trimmed.length <= 64 && /^([^\r\n]*\S)\s+is offline$/.test(trimmed)) {
            const fixed = trimmed.replace(/^([^\r\n]*\S)\s+is offline$/, (_m, host) => padCjk('', host, '已离线'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) more \((\d+) remaining\)$/.exec(trimmed))) {
            const fixed = ((_m, n, rem) => '显示其余 ' + n + ' 项（剩余 ' + rem + ' 项）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live tab of ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('', who, '的实时标签页')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["keyboard"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Keyboard input for ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('', who, '的键盘输入')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["screenshot"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Screenshot of ([^\r\n]{1,80}) in ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who, app) => {
              const whoCn = who === 'the target' ? '目标界面' : who;
              const appCn = app === 'the app' ? '应用' : app;
              return padCjk('', whoCn, '在') + padCjk('', appCn, '中的截图');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["managed"], (trimmed, text) => {
      if (/^Managed by ([^\r\n]{1,80}[^.\r\n\s])(\.)?$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.replace(/\.$/, '').toLowerCase());
            if (lowerExact !== undefined) {
              const out = trimmed.endsWith('.') && !/[。.!?！？]$/.test(lowerExact) ? lowerExact + '。' : lowerExact;
              cacheSet(trimmed, out);
              return replaceTrimmed(text, trimmed, out);
            }
            const m = trimmed.match(/^Managed by ([^\r\n]{1,80}[^.\r\n\s])(\.)?$/);
            const who = m[1];
            if (!/^(?:Terraform|Kubernetes|systemd|Docker|Helm|Ansible|Chef|Puppet|npm|yarn|pnpm|pip|cargo|brew)$/i.test(who)) {
              const whoLow = who.toLowerCase();
              const mByPlugin = /^plugin\s+(.+)$/i.exec(who);
              const whoCn = whoLow === 'your organization'
                ? '您的组织'
                : (whoLow === 'plugin' || whoLow === 'a plugin')
                  ? '插件'
                  : whoLow === 'an automation'
                    ? '自动化'
                    : mByPlugin
                      ? '插件 ' + mByPlugin[1]
                      : who;
              const fixed = padCjk('由', whoCn, '管理') + (m[2] ? '。' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^Last used ([^\r\n]{1,60})$/.test(trimmed) && /\d/.test(trimmed)) {
            const fixed = trimmed.replace(/^Last used ([^\r\n]{1,60})$/, (_m, when) => '上次使用：' + when);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      const m = /^Sign in to ([^\r\n(]{1,60}) \(([^\r\n)]{1,80})\)$/.exec(trimmed);
          if (m) {
            if (m[2].toLowerCase() !== 'optional') {
              const fixed = padCjk('登录', m[1].trim(), '（' + m[2] + '）');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter your ([^\r\n]{1,60}[^.\r\n\s]) to (connect an account|continue to OAuth sign-in)\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Enter your ([^\r\n]{1,60}[^.\r\n\s]) to (connect an account|continue to OAuth sign-in)\.?$/,
              (_m, field, act) => padCjk('请输入您的', FIELD_MAP[field.toLowerCase()] || field, act === 'connect an account' ? '以连接账户。' : '以继续 OAuth 登录。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["your"], (trimmed, text) => {
      if (/^Your connection expired\. Enter your ([^\r\n]{1,60}[^.\r\n\s]) to reconnect\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Your connection expired\. Enter your ([^\r\n]{1,60}[^.\r\n\s]) to reconnect\.?$/,
              (_m, field) => padCjk('您的连接已过期，请输入您的', FIELD_MAP[field.toLowerCase()] || field, '以重新连接。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter a value for ([^\r\n]{1,60}[^.\r\n\s])\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(/^Enter a value for ([^\r\n]{1,60}[^.\r\n\s])\.?$/, (_m, field) => padCjk('请为', FIELD_MAP[field.toLowerCase()] || field, '输入值。'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["already"], (trimmed, text) => {
      if (/^Already saved in ([^\r\n]{1,80})$/.test(trimmed) && !/^(?:cache|memory|disk|db|database|redis|localStorage)$/i.test(trimmed.slice('Already saved in '.length))) {
            const fixed = trimmed.replace(/^Already saved in ([^\r\n]{1,80})$/, (_m, loc) => padCjk('已保存于', loc, ''));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["messaging"], (trimmed, text) => {
      if (/^Messaging subagents isn['’]t supported in ([^\r\n]{1,60}) conversations yet\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Messaging subagents isn['’]t supported in ([^\r\n]{1,60}) conversations yet\.?$/,
              (_m, scope) => padCjk('', SURFACE_MAP[scope.toLowerCase()] || scope, '对话暂不支持向子智能体发送消息。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["click"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Click again in ([^\r\n]{1,60}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, app) => (app === 'the app' ? '请在应用内再次点击。' : padCjk('请在', app, '中再次点击。'))).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["clone"], (trimmed, text) => {
      if (/^Clone from ([^\r\n/]{1,80})$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.toLowerCase());
            if (lowerExact !== undefined) {
              cacheSet(trimmed, lowerExact);
              return replaceTrimmed(text, trimmed, lowerExact);
            }
            const hostMap = { remote: '远程', 'this computer': '本机' };
            const fixed = trimmed.replace(/^Clone from ([^\r\n/]{1,80})$/, (_m, host) => padCjk('从', hostMap[host.toLowerCase()] || host, '克隆'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["organization","project","location"], (trimmed, text) => {
      if (/^(Organization|Project ID|Location):\s*([^\r\n]{1,120})$/.test(trimmed)) {
            const kMap = { Organization: '组织', 'Project ID': '项目 ID', Location: '位置' };
            const fixed = trimmed.replace(/^(Organization|Project ID|Location):\s*([^\r\n]{1,120})$/, (_m, k, v) => kMap[k] + '：' + v);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([<>~]?\d[\d.,]*[KkMm]?)\s+users$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 名用户').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["answered"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Answered:\s*[“"]([^\r\n]{1,120})[”"]$/.exec(trimmed))) {
            const fixed = ((_m, ans) => '已回答：“' + ans + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live browser view unavailable:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, reason) => '实时浏览器视图不可用：' + reason).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live browser (prepare|ui_state) failed with HTTP (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, kind, code) => '实时浏览器 ' + kind + ' 请求失败（HTTP ' + code + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t delete cookies for ([^\r\n]{1,160}[^.\r\n\s])\. Try again\.?$/.exec(trimmed))) {
            const fixed = ((_m, site) => padCjk('无法删除', site, '的 Cookie，请重试。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.includes(' · Expires ') && (_rx = /^([^·\r\n]{1,80}) · Expires ([^\r\n(]{1,40}) \((\d+)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?) left\)$/.exec(trimmed))) {
            const fixed = ((_m, cov, dt, num, unit) => {
                const covTrim = cov.trim();
                const covCn = Object.prototype.hasOwnProperty.call(dictionary, covTrim)
                  ? dictionary[covTrim]
                  : (lowerDictionary.get(covTrim.toLowerCase()) || covTrim);
                const uLow = unit.toLowerCase();
                const unitCn = uLow.startsWith('d') ? '天' : (uLow.startsWith('h') ? '小时' : '分钟');
                return covCn + ' · ' + dt.trim() + ' 过期（剩余 ' + num + ' ' + unitCn + '）';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not load the app view:\s*([^\r\n]{1,240})$/.exec(trimmed))) {
            const fixed = ((_m, msg) => '无法加载应用视图：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mUp = /^([A-Za-z0-9._-]{1,100}) uploaded$/.exec(trimmed);
          if (mUp) {
            if (/[._-]/.test(mUp[1])) {
              const fixed = '已上传 ' + mUp[1];
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) results?$/i.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) results?$/i, (_m, n) => n + ' 条结果');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Gemini Enterprise|Antigravity (?:Business|Enterprise|Pro|Ultra|Team)|Google AI (?:Pro|Ultra)) for ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Gemini Enterprise|Antigravity (?:Business|Enterprise|Pro|Ultra|Team)|Google AI (?:Pro|Ultra)) for ([^\r\n]{1,100})$/,
          (_m, tier, org) => tier + '（' + org.trim() + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["available"], (trimmed, text) => {
      if (/^Available for ([^\r\n]{1,100}) project$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Available for ([^\r\n]{1,100}) project$/, (_m, proj) => padCjk('适用于', proj.trim(), '项目'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      if (/^Open Google Chrome on ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Open Google Chrome on ([^\r\n]{1,100})$/, (_m, host) => padCjk('在', host.trim(), '上打开 Google Chrome'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}[^.\r\n\s]) is (not responding|read-only|offline)\.$/.test(trimmed)) {
        const stMap = { 'not responding': '无响应。', 'read-only': '为只读状态。', offline: '已离线。' };
        const fixed = trimmed.replace(
          /^([^\r\n]{1,100}[^.\r\n\s]) is (not responding|read-only|offline)\.$/,
          (_m, loc, st) => padCjk('', loc.trim(), stMap[st])
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}[^.\r\n\s]) runs an older version of Antigravity\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^([^\r\n]{1,100}[^.\r\n\s]) runs an older version of Antigravity\.?$/,
          (_m, loc) => padCjk('', loc.trim(), '运行的是旧版 Antigravity。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["update"], (trimmed, text) => {
      if (/^Update Antigravity on ([^\r\n]{1,100}[^.\r\n\s]) to continue here\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Update Antigravity on ([^\r\n]{1,100}[^.\r\n\s]) to continue here\.?$/,
          (_m, loc) => padCjk('请更新', loc.trim(), '上的 Antigravity 以在此继续。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,60}) agents are busy$/.test(trimmed)) {
        const sMap = { cloud: '云端', remote: '远程', local: '本地', desktop: '桌面', browser: '浏览器' };
        const fixed = trimmed.replace(
          /^([^\r\n]{1,60}) agents are busy$/,
          (_m, surf) => padCjk('', sMap[surf.trim().toLowerCase()] || surf.trim(), '智能体正忙')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([.A-Za-z0-9_-]{1,24}) file uploads are not currently supported in remote mode$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^([.A-Za-z0-9_-]{1,24}) file uploads are not currently supported in remote mode$/,
          (_m, ext) => '远程模式暂不支持 ' + ext + ' 文件上传'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["switch"], (trimmed, text) => {
      if (/^Switch environment \(([^\r\n)]{1,80})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Switch environment \(([^\r\n)]{1,80})\)$/, (_m, env) => '切换环境（' + env + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["ssh"], (trimmed, text) => {
      if (/^SSH:\s*([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^SSH:\s*([^\r\n]{1,100})$/, (_m, host) => 'SSH：' + host);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide ([^\r\n]{1,100}) from this list$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide ([^\r\n]{1,100}) from this list$/, (_m, host) => padCjk('从此列表中隐藏', host.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["show"], (trimmed, text) => {
      if (/^Show ([^\r\n]{1,100}) in the list again$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Show ([^\r\n]{1,100}) in the list again$/, (_m, host) => padCjk('在列表中重新显示', host.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["microphone"], (trimmed, text) => {
      if (/^Microphone access for ([^\r\n]{1,100}) was denied\. Quit and reopen the app to be asked again\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Microphone access for ([^\r\n]{1,100}) was denied\. Quit and reopen the app to be asked again\.?$/,
          (_m, host) => padCjk('', host.trim(), '的麦克风访问权限已被拒绝。请退出并重新打开应用以再次请求授权。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["microphone"], (trimmed, text) => {
      if (/^Microphone access for ([^\r\n]{1,100}) wasn['’]t allowed\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Microphone access for ([^\r\n]{1,100}) wasn['’]t allowed\.?$/,
          (_m, host) => padCjk('未允许', host.trim(), '的麦克风访问权限。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Disable|Enable|Toggle) Word Wrap \(([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const actMap = { Disable: '关闭', Enable: '开启', Toggle: '切换' };
        const fixed = trimmed.replace(
          /^(Disable|Enable|Toggle) Word Wrap \(([^\r\n)]{1,40})\)$/,
          (_m, act, key) => actMap[act] + '自动换行（' + key + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["agents"], (trimmed, text) => {
      if (/^Agents created by ([^\r\n]{1,80}) run in a dedicated (workspace|project) with its own permissions, which you can change anytime in the (workspace|project) settings page\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Agents created by ([^\r\n]{1,80}) run in a dedicated (workspace|project) with its own permissions, which you can change anytime in the (workspace|project) settings page\.?$/,
          (_m, name, noun) => {
            const nCn = noun === 'workspace' ? '工作区' : '项目';
            return padCjk('由', name.trim(), '创建的智能体将在拥有独立权限的专用' + nCn + '中运行，您随时可以在' + nCn + '设置页面中修改这些权限。');
          }
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["running"], (trimmed, text) => {
      if (/^Running for (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Running for (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/, (_m, dur) => '已运行 ' + formatDurationCn(dur));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["up"], (trimmed, text) => {
      if (/^Up (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Up (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/, (_m, dur) => '已在线 ' + formatDurationCn(dur));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Failed:\s*([^\r\n]{1,200})$/, (_m, reason) => '失败：' + reason);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["waiting"], (trimmed, text) => {
      if (/^Waiting for your input:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Waiting for your input:\s*([^\r\n]{1,200})$/, (_m, detail) => '等待您的输入：' + detail);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["automation"], (trimmed, text) => {
      if (/^Automation backlog \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Automation backlog \((\d+)\)$/, (_m, n) => '自动化待办队列（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Started|Failed to start|Enabled) [“"]([^\r\n”"]{1,120})[”"]\.?$/.test(trimmed)) {
        const vMap = { Started: '已启动', 'Failed to start': '启动失败：', Enabled: '已启用' };
        const fixed = trimmed.replace(
          /^(Started|Failed to start|Enabled) [“"]([^\r\n”"]{1,120})[”"]\.?$/,
          (_m, verb, name) => vMap[verb] + '“' + name + '”。'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["credentials"], (trimmed, text) => {
      if (/^Credentials expire in ([^\r\n.]{1,60})\. Refresh credentials to keep this automation running\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Credentials expire in ([^\r\n.]{1,60})\. Refresh credentials to keep this automation running\.?$/,
          (_m, t) => '凭据将在 ' + formatDurationCn(t) + '后过期。请刷新凭据以保持此自动化运行'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      if (/^An automation with the ID [“"]([^\r\n”"]{1,100})[”"] already exists$/.test(trimmed)) {
        const fixed = trimmed.replace(/^An automation with the ID [“"]([^\r\n”"]{1,100})[”"] already exists$/, (_m, id) => 'ID 为“' + id + '”的自动化已存在');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["keep"], (trimmed, text) => {
      if (/^Keep:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Keep:\s*([^\r\n]{1,120})$/, (_m, sched) => '保留：' + sched);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["handler"], (trimmed, text) => {
      if (/^Handler #(\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Handler #(\d+)$/, (_m, idx) => '处理程序 #' + idx);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["are"], (trimmed, text) => {
      if (/^Are you sure you want to delete the hook [“"]([^\r\n”"]{1,100})[”"]\?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Are you sure you want to delete the hook [“"]([^\r\n”"]{1,100})[”"]\?$/, (_m, name) => '确定要删除钩子“' + name + '”吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (load|save) hooks\.json:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Failed to (load|save) hooks\.json:\s*([^\r\n]{1,200})$/,
          (_m, op, err) => (op === 'load' ? '加载' : '保存') + ' hooks.json 失败：' + err
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["account"], (trimmed, text) => {
      if (/^Account this MCP server uses:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Account this MCP server uses:\s*([^\r\n]{1,120})$/, (_m, acc) => '此 MCP 服务器使用的账户：' + acc);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["make"], (trimmed, text) => {
      if (/^Make default:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Make default:\s*([^\r\n]{1,120})$/, (_m, acc) => '设为默认：' + acc);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["make"], (trimmed, text) => {
      if (/^Make ([^\r\n]{1,100}) the default ([^\r\n]{1,60}) account$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Make ([^\r\n]{1,100}) the default ([^\r\n]{1,60}) account$/, (_m, acc, prov) => '将 ' + acc + ' 设为默认 ' + prov + ' 账户');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}) is now the default account$/.test(trimmed)) {
        const fixed = trimmed.replace(/^([^\r\n]{1,100}) is now the default account$/, (_m, acc) => padCjk('', acc.trim(), '已成为默认账户'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Couldn['’]t make ([^\r\n]{1,100}) the default:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Couldn['’]t make ([^\r\n]{1,100}) the default:\s*([^\r\n]{1,200})$/, (_m, acc, err) => '无法将 ' + acc + ' 设为默认：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Couldn['’]t switch accounts:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Couldn['’]t switch accounts:\s*([^\r\n]{1,200})$/, (_m, err) => '无法切换账户：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["retry"], (trimmed, text) => {
      if (/^Retry loading ([^\r\n]{1,100}) configuration$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Retry loading ([^\r\n]{1,100}) configuration$/, (_m, name) => padCjk('重试加载', name.trim(), '配置'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["install"], (trimmed, text) => {
      if (/^Install folder [“"]([^\r\n”"]{1,120})[”"] is already in use$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Install folder [“"]([^\r\n”"]{1,120})[”"] is already in use$/, (_m, folder) => '安装文件夹“' + folder + '”已被占用');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server ([^\r\n:]{1,80}) requires authentication:\s*sign in to [“"]([^\r\n”"]{1,80})[”"] in the Accounts section of plugin [“"]([^\r\n”"]{1,80})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^MCP server ([^\r\n:]{1,80}) requires authentication:\s*sign in to [“"]([^\r\n”"]{1,80})[”"] in the Accounts section of plugin [“"]([^\r\n”"]{1,80})[”"]$/,
          (_m, srv, prov, plug) => 'MCP 服务器 ' + srv.trim() + ' 需要身份验证：请在插件“' + plug + '”的「账户」部分登录“' + prov + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have a (remote|supported) configuration\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have a (remote|supported) configuration\.?$/,
          (_m, name, kind) => 'MCP 服务器“' + name + '”没有' + (kind === 'remote' ? '远程' : '受支持的') + '配置。'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No installation command found for MCP server [“"]([^\r\n”"]{1,100})[”"]\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^No installation command found for MCP server [“"]([^\r\n”"]{1,100})[”"]\.?$/, (_m, name) => '未找到 MCP 服务器“' + name + '”的安装命令。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have any installation commands\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have any installation commands\.?$/, (_m, name) => 'MCP 服务器“' + name + '”没有任何安装命令。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] not found in the store\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^MCP server [“"]([^\r\n”"]{1,100})[”"] not found in the store\.?$/, (_m, name) => '在商店中未找到 MCP 服务器“' + name + '”。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["server"], (trimmed, text) => {
      if (/^Server [“"]([^\r\n”"]{1,100})[”"] not found in config$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Server [“"]([^\r\n”"]{1,100})[”"] not found in config$/, (_m, name) => '在配置中未找到服务器“' + name + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error restarting ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Error restarting ([^\r\n]{1,100})$/, (_m, name) => padCjk('重启', name.trim(), '出错'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Disable|Enable) ([^\r\n]{1,80}) tool for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Disable|Enable) ([^\r\n]{1,80}) tool for ([^\r\n]{1,80})$/,
          (_m, op, tool, srv) => '为 ' + srv.trim() + (op === 'Disable' ? ' 禁用 ' : ' 启用 ') + tool.trim() + ' 工具'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["auth"], (trimmed, text) => {
      if (/^Auth code for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Auth code for ([^\r\n]{1,80})$/, (_m, srv) => padCjk('', srv.trim(), '的授权码'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No (plugins|apps) found for [“"]([^\r\n”"]{1,120})[”"](\.)?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^No (plugins|apps) found for [“"]([^\r\n”"]{1,120})[”"](\.)?$/,
          (_m, kind, q, dot) => '未找到与“' + q + '”匹配的' + (kind === 'plugins' ? '插件' : '应用') + (dot ? '。' : '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search for [“"]([^\r\n”"]{1,120})[”"] in the Marketplace$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Search for [“"]([^\r\n”"]{1,120})[”"] in the Marketplace$/, (_m, q) => '在扩展市场中搜索“' + q + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["included"], (trimmed, text) => {
      if (/^Included by ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Included by ([^\r\n]{1,80})$/, (_m, plug) => padCjk('包含于', plug.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["installed"], (trimmed, text) => {
      if (/^Installed in ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Installed in ([^\r\n]{1,80})$/, (_m, scope) => padCjk('已安装于', scope.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (load MCP servers|add server):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Failed to (load MCP servers|add server):\s*([^\r\n]{1,200})$/,
          (_m, op, msg) => (op === 'load MCP servers' ? '加载 MCP 服务器失败：' : '添加服务器失败：') + msg
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed", "server", "__other__"], (trimmed, text) => {
      // MCP 登录弹窗把错误前缀和校验提示拼成一个节点。官方中文也可能仅翻译了前缀。
      const prefix = /^(?:Failed to start sign-in: |未能启动登录：)([^\r\n]{1,1024})$/.exec(trimmed);
      const reason = prefix ? prefix[1] : trimmed;
      const domains = /^Server domain is not allowed for this plugin\. Allowed domains: ([^\r\n]{1,900})\.$/.exec(reason);
      if (!prefix && !domains) return;
      let detail = reason;
      if (domains) {
        detail = '此插件不允许使用该服务器域名。允许的域名为 ' + domains[1] + '。';
      } else if (/^(?:Server URL |Enter )/.test(reason) && Object.prototype.hasOwnProperty.call(dictionary, reason)) {
        detail = dictionary[reason];
      }
      const fixed = (prefix ? '无法启动登录流程：' : '') + detail;
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (start sign-in to|remove|turn on|turn off) ([^\r\n:]{1,100}):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const opMap = { 'start sign-in to': '启动登录', remove: '移除', 'turn on': '开启', 'turn off': '关闭' };
        const fixed = trimmed.replace(
          /^Failed to (start sign-in to|remove|turn on|turn off) ([^\r\n:]{1,100}):\s*([^\r\n]{1,200})$/,
          (_m, op, name, msg) => padCjk(opMap[op], name.trim(), '失败：' + msg)
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) new (team )?agents? available$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) new (team )?agents? available$/, (_m, n, team) => '有 ' + n + ' 个新' + (team ? '团队' : '') + '智能体可用');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Added|Hidden) (\d+) team agents? (?:to|from) sidebar$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Added|Hidden) (\d+) team agents? (?:to|from) sidebar$/,
          (_m, op, n) => op === 'Added' ? '已将 ' + n + ' 个团队智能体添加到侧边栏' : '已从侧边栏隐藏 ' + n + ' 个团队智能体'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Show|Hide|Added|Hidden) ([^\r\n]{1,80}) (in|from|to) sidebar$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Show|Hide|Added|Hidden) ([^\r\n]{1,80}) (in|from|to) sidebar$/,
          (_m, op, name) => {
            const n = name.trim();
            if (op === 'Show') return padCjk('在侧边栏中显示', n, '');
            if (op === 'Hide') return padCjk('从侧边栏隐藏', n, '');
            if (op === 'Added') return padCjk('已将', n, '添加到侧边栏');
            return padCjk('已从侧边栏隐藏', n, '');
          }
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Show in Sidebar \((\d+)\/(\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Show in Sidebar \((\d+)\/(\d+)\)$/, (_m, a, b) => '在侧边栏中显示（' + a + '/' + b + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide non-admin \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide non-admin \((\d+)\)$/, (_m, n) => '隐藏非管理员（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["session"], (trimmed, text) => {
      if (/^Session model:\s*([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Session model:\s*([^\r\n]{1,80})$/, (_m, m) => '会话模型：' + m);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not load models:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not load models:\s*([^\r\n]{1,200})$/, (_m, err) => '无法加载模型：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) earlier updates?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) earlier updates?$/, (_m, n) => n + ' 条更早更新');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["collapse"], (trimmed, text) => {
      if (/^Collapse (\d+) status updates?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Collapse (\d+) status updates?$/, (_m, n) => '收起 ' + n + ' 条状态更新');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Show )?(\d+) more linked artifacts?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(Show )?(\d+) more linked artifacts?$/, (_m, show, n) => (show ? '再显示 ' : '另有 ') + n + ' 个关联产物');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) linked items?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) linked items?$/, (_m, n) => n + ' 个关联项');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["participants"], (trimmed, text) => {
      if (/^Participants:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Participants:\s*([^\r\n]{1,200})$/, (_m, names) => '参与者：' + names);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["reading"], (trimmed, text) => {
      if (/^Reading recent messages in (\d+) candidate threads?\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Reading recent messages in (\d+) candidate threads?\.\.\.$/, (_m, n) => '正在读取 ' + n + ' 个候选话题的近期消息...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["ranking"], (trimmed, text) => {
      if (/^Ranking (\d+) candidate threads?\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Ranking (\d+) candidate threads?\.\.\.$/, (_m, n) => '正在排序 ' + n + ' 个候选话题...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not (send to selected thread|create thread|check open threads):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const cMap = {
          'send to selected thread': '无法发送到所选话题：',
          'create thread': '无法创建话题：',
          'check open threads': '无法检查进行中的话题：'
        };
        const fixed = trimmed.replace(/^Could not (send to selected thread|create thread|check open threads):\s*([^\r\n]{1,200})$/, (_m, k, msg) => cMap[k] + msg);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not send to ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not send to ([^\r\n]{1,100})$/, (_m, t) => padCjk('无法发送到', t.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["route"], (trimmed, text) => {
      if (/^Route here:\s*([^\r\n]{1,140})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Route here:\s*([^\r\n]{1,140})$/, (_m, t) => '路由至此：' + t);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide details for ([^\r\n]{1,140})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide details for ([^\r\n]{1,140})$/, (_m, t) => padCjk('隐藏', t.trim(), '的详情'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["message"], (trimmed, text) => {
      if (/^Message ([^\r\n]{1,80}) to start a new thread…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Message ([^\r\n]{1,80}) to start a new thread…$/, (_m, agent) => padCjk('向', agent.trim(), '发消息以发起新话题…'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["everyone"], (trimmed, text) => {
      if (/^Everyone in ([^\r\n]{1,100}) sees this$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Everyone in ([^\r\n]{1,100}) sees this$/, (_m, proj) => padCjk('', proj.trim(), '中的所有人均可见'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["start"], (trimmed, text) => {
      if (/^Start a thread, or ask @([^\r\n]{1,80})…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Start a thread, or ask @([^\r\n]{1,80})…$/, (_m, agent) => '发起话题，或向 @' + agent.trim() + ' 提问…');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["retry"], (trimmed, text) => {
      if (/^Retry loading ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Retry loading ([^\r\n]{1,100})$/, (_m, item) => padCjk('重试加载', item.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["relaunch"], (trimmed, text) => {
      if (/^Relaunch ([^\r\n]{1,80}[^.\r\n\s]) to apply Screen Recording\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Relaunch ([^\r\n]{1,80}[^.\r\n\s]) to apply Screen Recording\.?$/, (_m, app) => padCjk('请重新启动', app.trim(), '以使屏幕录制权限生效。'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      if (/^Open Settings( again)? for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Open Settings( again)? for ([^\r\n]{1,80})$/,
          (_m, again, perm) => padCjk(again ? '再次打开系统设置以配置' : '打开系统设置以配置', translateString(perm.trim()), '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}) is minimized$/.test(trimmed)) {
        const fixed = trimmed.replace(/^([^\r\n]{1,100}) is minimized$/, (_m, win) => padCjk('', win.trim(), '已最小化'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) computer steps?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) computer steps?$/, (_m, n) => n + ' 个桌面操作步骤');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["showing"], (trimmed, text) => {
      if (/^Showing latest (\d+) computer steps?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Showing latest (\d+) computer steps?$/, (_m, n) => '显示最近 ' + n + ' 个桌面操作步骤');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["confirmation"], (trimmed, text) => {
      if (/^Confirmation required:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Confirmation required:\s*([^\r\n]{1,200})$/, (_m, sum) => '需要确认：' + sum);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["confirm"], (trimmed, text) => {
      if (/^Confirm action in ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Confirm action in ([^\r\n]{1,100})$/, (_m, app) => padCjk('在', app.trim(), '中确认操作'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["target"], (trimmed, text) => {
      if (/^Target preview in ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Target preview in ([^\r\n]{1,100})$/, (_m, app) => padCjk('', app.trim(), '内的目标预览'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter credentials directly in ([^\r\n,]{1,100}), then reply in chat\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Enter credentials directly in ([^\r\n,]{1,100}), then reply in chat\.?$/,
          (_m, app) => padCjk('请直接在', app.trim(), '中输入凭据，然后回到对话回复。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["agent"], (trimmed, text) => {
      if (/^Agent note:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Agent note:\s*([^\r\n]{1,200})$/, (_m, note) => '智能体备注：' + note);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["snoozed"], (trimmed, text) => {
      if (/^Snoozed [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Snoozed [“"]([^\r\n”"]{1,160})[”"]$/, (_m, title) => '已为“' + title + '”设置稍后提醒');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["until"], (trimmed, text) => {
      if (/^Until Tomorrow,\s*([^\r\n.]{1,40})\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Until Tomorrow,\s*([^\r\n.]{1,40})\.?$/, (_m, t) => '直至明天 ' + t.trim() + '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["until"], (trimmed, text) => {
      if (/^Until ([^\r\n.]{1,60})\.?$/.test(trimmed) && /(?:\d|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Tomorrow|Next)\b)/i.test(trimmed)) {
        const fixed = trimmed.replace(/^Until ([^\r\n.]{1,60})\.?$/, (_m, w) => '直至 ' + w.trim() + '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["voice"], (trimmed, text) => {
      if (/^Voice Speed,\s*(\d+(?:\.\d+)?)x$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Voice Speed,\s*(\d+(?:\.\d+)?)x$/, (_m, sp) => '语速，' + sp + ' 倍');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Live chat|Voice mode),\s*([^\r\n]{1,60})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Live chat|Voice mode),\s*([^\r\n]{1,60})$/,
          (_m, mode, st) => (mode === 'Live chat' ? '实时语音' : '语音模式') + '，' + translateString(st.trim())
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Started|Stopped) voice chat · ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Started|Stopped) voice chat · ([^\r\n]{1,100})$/,
          (_m, act, det) => (act === 'Started' ? '已开启语音对话 · ' : '已结束语音对话 · ') + det
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      const mTranscript = /^Open (Live|Voice) transcript,\s*([^\r\n]{1,100}?)(?:\.\s*Summarizing call)?$/.exec(trimmed);
      if (mTranscript) {
        const hasSum = /\.\s*Summarizing call$/.test(trimmed);
        const fixed = '打开' + (mTranscript[1] === 'Live' ? '实时' : '语音') + '文字记录，' + mTranscript[2] + (hasSum ? '。正在总结通话' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No audio from ([^\r\n.]{1,100})(?:\.\s*Switch (mic|microphone)\.?)?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^No audio from ([^\r\n.]{1,100})(?:\.\s*Switch (mic|microphone)\.?)?$/,
          (_m, mic, sw) => padCjk('未检测到来自', mic.trim(), '的音频') + (sw ? (sw === 'microphone' ? '。请切换麦克风。' : '。切换麦克风') : '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invalid"], (trimmed, text) => {
      if (/^Invalid notebook JSON:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Invalid notebook JSON:\s*([^\r\n]{1,200})$/, (_m, msg) => '无效的 Notebook JSON：' + msg);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Clicking|Clicked) element [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Clicking|Clicked) element [“"]([^\r\n”"]{1,160})[”"]$/,
          (_m, act, desc) => (act === 'Clicking' ? '正在点击元素“' : '已点击元素“') + desc + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Pressing|Pressed) ([^\r\n]{1,60}) in Browser$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Pressing|Pressed) ([^\r\n]{1,60}) in Browser$/,
          (_m, act, key) => (act === 'Pressing' ? '正在浏览器中按下 ' : '已在浏览器中按下 ') + key
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Page title|Section header):\s*([^\r\n]{1,160})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Page title|Section header):\s*([^\r\n]{1,160})$/,
          (_m, k, v) => (k === 'Page title' ? '页面标题：' : '章节标题：') + v
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Chunk (\d+(?:\s*\/\s*\d+)?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Chunk (\d+(?:\s*\/\s*\d+)?)$/, (_m, pos) => '分块 ' + pos);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["checkpoint"], (trimmed, text) => {
      if (/^Checkpoint #(\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Checkpoint #(\d+)$/, (_m, n) => '检查点 #' + n);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["checkpoint"], (trimmed, text) => {
      if (/^Checkpoint \(Steps ([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Checkpoint \(Steps ([^\r\n)]{1,40})\)$/, (_m, rng) => '检查点（步骤 ' + rng + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["model"], (trimmed, text) => {
      if (/^Model unavailable, retrying(?: in (\d+)s)? \(attempt (\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Model unavailable, retrying(?: in (\d+)s)? \(attempt (\d+)\)$/,
          (_m, sec, att) => '模型暂不可用，' + (sec ? sec + ' 秒后重试' : '正在重试') + '（第 ' + att + ' 次尝试）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Searching|Searched) (web|images) for [“"]([^\r\n”"]{1,180})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Searching|Searched) (web|images) for [“"]([^\r\n”"]{1,180})[”"]$/,
          (_m, act, kind, q) => (act === 'Searching' ? '正在' : '已') + (kind === 'web' ? '搜索网页：“' : '搜索图片：“') + q + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["using"], (trimmed, text) => {
      if (/^Using browser \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Using browser \((\d+)\)$/, (_m, n) => '正在使用浏览器（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["cancel"], (trimmed, text) => {
      if (/^Cancel Questionnaire and Stop the Agent \(([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Cancel Questionnaire and Stop the Agent \(([^\r\n)]{1,40})\)$/, (_m, sc) => '取消问卷并停止智能体（' + sc + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["from"], (trimmed, text) => {
      if (/^From workflow:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^From workflow:\s*([^\r\n]{1,120})$/, (_m, name) => '来自工作流：' + name);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["from"], (trimmed, text) => {
      if (/^From workflow \(([^\r\n)]{1,120})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^From workflow \(([^\r\n)]{1,120})\)$/, (_m, name) => '来自工作流（' + name + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["workflow"], (trimmed, text) => {
      if (/^Workflow (confirmation|app access|permission) \(([^\r\n)]{1,80})\)$/.test(trimmed)) {
        const wMap = { confirmation: '确认', 'app access': '应用访问', permission: '权限' };
        const fixed = trimmed.replace(
          /^Workflow (confirmation|app access|permission) \(([^\r\n)]{1,80})\)$/,
          (_m, kind, det) => '工作流' + wMap[kind] + '（' + det + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      if (/^The certificate was rejected \(([^\r\n)]{1,120})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^The certificate was rejected \(([^\r\n)]{1,120})\)$/, (_m, err) => '证书已被拒绝（' + err + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      if (/^An embedded page at ([^\r\n]{1,140}) wants to connect to a (HID device|USB device|serial port)$/.test(trimmed)) {
        const dMap = { 'HID device': 'HID 设备', 'USB device': 'USB 设备', 'serial port': '串口设备' };
        const fixed = trimmed.replace(
          /^An embedded page at ([^\r\n]{1,140}) wants to connect to a (HID device|USB device|serial port)$/,
          (_m, origin, dev) => padCjk('位于', origin.trim(), '的嵌入页面请求连接 ' + dMap[dev])
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search Google for [“"]([^\r\n”"]{1,180})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Search Google for [“"]([^\r\n”"]{1,180})[”"]$/, (_m, q) => '在 Google 中搜索“' + q + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not import cookies for ([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not import cookies for ([^\r\n]{1,120})$/, (_m, dom) => padCjk('无法导入', dom.trim(), '的 Cookie'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["imported"], (trimmed, text) => {
      if (/^Imported (\d+) cookies? from ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Imported (\d+) cookies? from ([^\r\n]{1,100})$/, (_m, n, src) => padCjk('已从', src.trim(), '导入 ' + n + ' 条 Cookie'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      if (/^Always open ([^\r\n]{1,40}) links without asking$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Always open ([^\r\n]{1,40}) links without asking$/, (_m, sc) => '始终直接打开 ' + sc + ' 链接，不再询问');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to select workspace:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Failed to select workspace:\s*([^\r\n]{1,200})$/, (_m, err) => '选择工作区失败：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["project"], (trimmed, text) => {
      if (/^Project ([^\r\n]{1,120}) already exists for this (combination of folders|folder)\. Would you like to continue using it or make a new one\?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Project ([^\r\n]{1,120}) already exists for this (combination of folders|folder)\. Would you like to continue using it or make a new one\?$/,
          (_m, name, scope) => padCjk('此' + (scope === 'folder' ? '文件夹' : '文件夹组合') + '已存在项目', name.trim(), '。您想继续使用该项目还是新建一个？')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["a"], (trimmed, text) => {
      if (/^A file already exists at ([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^A file already exists at ([^\r\n]{1,200})$/, (_m, p) => '该路径已存在文件：' + p);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      if (/^The folder [“"]([^\r\n”"]{1,160})[”"] does not exist\. Would you like to create it\?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^The folder [“"]([^\r\n”"]{1,160})[”"] does not exist\. Would you like to create it\?$/, (_m, name) => '文件夹“' + name + '”不存在，是否创建？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^[“"]([^\r\n”"]{1,160})[”"] isn['’]t a valid folder name\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^[“"]([^\r\n”"]{1,160})[”"] isn['’]t a valid folder name\.?$/, (_m, name) => '“' + name + '”不是有效的文件夹名称。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["attachment"], (trimmed, text) => {
      if (/^Attachment error:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Attachment error:\s*([^\r\n]{1,200})$/, (_m, err) => '附件错误：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not attach folder [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not attach folder [“"]([^\r\n”"]{1,160})[”"]$/, (_m, name) => '无法附加文件夹“' + name + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["uploading"], (trimmed, text) => {
      if (/^Uploading ([^\r\n]{1,120})…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Uploading ([^\r\n]{1,120})…$/, (_m, name) => padCjk('正在上传', name.trim(), '…'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["recording"], (trimmed, text) => {
      if (/^Recording shortcut for ([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Recording shortcut for ([^\r\n]{1,120})$/, (_m, act) => '正在为「' + translateString(act.trim()) + '」录制快捷键');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["go"], (trimmed, text) => {
      if (/^Go to (slide|turn) (\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Go to (slide|turn) (\d+)$/, (_m, kind, n) => kind === 'slide' ? '跳转到第 ' + n + ' 页幻灯片' : '跳转到第 ' + n + ' 轮次');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Committed to|Pushed to|Amended commit on) ([^\r\n]{1,120})$/.test(trimmed)) {
        const gMap = { 'Committed to': '已提交到分支 ', 'Pushed to': '已推送到分支 ', 'Amended commit on': '已修正分支提交：' };
        const fixed = trimmed.replace(/^(Committed to|Pushed to|Amended commit on) ([^\r\n]{1,120})$/, (_m, op, br) => gMap[op] + br);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["loading"], (trimmed, text) => {
      if (/^Loading page (\d+)\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Loading page (\d+)\.\.\.$/, (_m, n) => '正在加载第 ' + n + ' 页...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["delete"], (trimmed, text) => {
      if (/^Delete all (Antigravity|Personal Agents?|Team Agents?|Remote Agents?|Agents?|Coordinators?|Swarm|Browser|Cloud|Plugin|MCP|Workspace|Project|Automations?) data$/i.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Delete all (Antigravity|Personal Agents?|Team Agents?|Remote Agents?|Agents?|Coordinators?|Swarm|Browser|Cloud|Plugin|MCP|Workspace|Project|Automations?) data$/i,
          (_m, target) => padCjk('删除全部', translateString(target.trim()), '数据')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    // ===== v2.40.0 新增动态规则：模式化模型选择器、备用配额、实时浏览器、项目邀请、排队/回退与自动化 =====
    [["model"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Model:\s*([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '模型：' + formatModelEffortLabel(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mode"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Mode:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '模式：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["choose"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Choose model for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '为 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["models"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Models for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的可用模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["back"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Back to modes, choose model for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '返回模式列表，为 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Back to reference (\d+)$/.exec(trimmed))) {
        const fixed = '返回引用 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["change"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Change ([^\r\n]{1,80}?) model, currently ([^\r\n]{1,120}?)(?:\.\s+([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const quotaTail = _rx[3] ? '。' + translateString(_rx[3]) : '';
        const fixed = '更改 ' + _rx[1] + ' 模型，当前为 ' + formatModelEffortLabel(_rx[2]) + quotaTail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking effort for ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的思考深度';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["out"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Out of quota · resets in ([^\r\n]{1,40})$/.exec(trimmed))) {
        const dur = _rx[1].trim();
        let durCn = dur;
        let dm;
        if (dur === '<1m') {
          durCn = '不到 1 分钟';
        } else if ((dm = /^(\d+)d\s+(\d+)h$/.exec(dur))) {
          durCn = dm[1] + ' 天 ' + dm[2] + ' 小时';
        } else if ((dm = /^(\d+)h\s+(\d+)m$/.exec(dur))) {
          durCn = dm[1] + ' 小时 ' + dm[2] + ' 分钟';
        } else if ((dm = /^(\d+)d$/.exec(dur))) {
          durCn = dm[1] + ' 天';
        } else if ((dm = /^(\d+)h$/.exec(dur))) {
          durCn = dm[1] + ' 小时';
        } else if ((dm = /^(\d+)m$/.exec(dur))) {
          durCn = dm[1] + ' 分钟';
        }
        const fixed = '配额已用尽 · ' + durCn + ' 后重置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["low", "medium", "high", "extra", "max"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Low|Medium|High|Extra|Max)[–-](Low|Medium|High|Extra|Max)$/.exec(trimmed))) {
        const eMap = { Low: '低', Medium: '中', High: '高', Extra: '超高', Max: '最高' };
        const fixed = eMap[_rx[1]] + '–' + eMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) left$/.exec(trimmed))) {
        const fixed = '剩余 ' + _rx[1] + ' 次';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) invites?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) invites?, review project invitations$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条邀请，查看项目邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) project invitations?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条项目邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["blocked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Blocked or slow to embed\. Open it in ([^\r\n.]{1,60}) instead\.$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Workspace' ? '工作区' : _rx[1];
        const fixed = '嵌入受阻或加载缓慢。请改为在 ' + lbl + ' 中打开。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["pages"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pages load without iframe restrictions\. Take control at any time to pause the agent, or open a ([^\r\n]{1,60}) tab when a site needs your personal sign-in or security key\.$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Local Chrome' ? '本地 Chrome' : _rx[1];
        const fixed = '页面加载不受 iframe 限制。您可随时接管以暂停智能体；若网站需要您的个人登录态或安全密钥，请打开“' + lbl + '”标签页。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["starting", "started"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Starting|Started) ([^\r\n,]{1,80}), Watch live$/.exec(trimmed))) {
        const opCn = _rx[1] === 'Starting' ? '正在启动' : '已启动';
        const t = _rx[2];
        const tCn = t === 'Computer Use' ? '桌面控制' : (t === 'Browser Use' ? '浏览器控制' : ' ' + t);
        const fixed = opCn + tCn + '，实时观看';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Starting|Started) (Computer Use|Browser Use)$/.exec(trimmed))) {
        const opCn = _rx[1] === 'Starting' ? '正在启动' : '已启动';
        const fixed = opCn + (_rx[2] === 'Computer Use' ? '桌面控制' : '浏览器控制');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["opening"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opening ((?:https?:\/\/)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s\r\n]{0,100})?|localhost(?::\d+)?(?:\/[^\s\r\n]{0,100})?)$/.exec(trimmed))) {
        const fixed = '正在打开 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["pressing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pressing ([A-Za-z0-9_+\- ]{1,24})$/.exec(trimmed))) {
        const fixed = '正在按下 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["accept", "decline"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Accept|Decline) invitation to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Accept' ? '接受' : '拒绝') + '加入 ' + _rx[2] + ' 的邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["joined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Joined ([^\r\n.!?]{1,120})$/.exec(trimmed))) {
        const fixed = '已加入 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["declined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Declined invite to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '已拒绝加入 ' + _rx[1] + ' 的邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hold ([A-Za-z0-9⌘⌥⌃⇧+ ]{1,24}) to upload$/.exec(trimmed))) {
        const fixed = '按住 ' + _rx[1] + ' 以上传';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["question"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Question (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '第 ' + _rx[1] + ' / ' + _rx[2] + ' 个问题';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum (\d+) attachments reached$/.exec(trimmed))) {
        const fixed = '已达最大附件数量上限（' + _rx[1] + ' 个）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["recording"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Recording exceeds 15MB limit \(([\d.]+MB)\)$/.exec(trimmed))) {
        const fixed = '录音超过 15MB 限制（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["cancel"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Cancel sending message: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '取消发送消息：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["moved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Moved queued message to position (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '已将排队消息移至第 ' + _rx[1] + ' / ' + _rx[2] + ' 位';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Moved ([^\r\n]{1,120}) (up|down)$/.exec(trimmed))) {
        const fixed = '已将 ' + _rx[1] + (_rx[2] === 'up' ? ' 上移' : ' 下移');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["reorder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reorder: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '调整顺序：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove context from ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '移除来自 ' + _rx[1] + ' 的上下文';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["rewind"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Rewind to before ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '回退至 ' + _rx[1] + ' 之前';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["topic"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Topic: ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '话题：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No connectors match “([^\r\n]{1,160})”$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的连接器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No automations match [“"]([^\r\n]{1,160})[”"]\.?$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的自动化任务。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^An automation with (?:the )?ID [“"]?([^\r\n“”"]{1,120})[”"]? already exists\.$/.exec(trimmed))) {
        const fixed = 'ID 为“' + _rx[1] + '”的自动化任务已存在。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["connected", "added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Connected|Added) "([^\r\n]{1,120})"\. Please continue\.$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Connected' ? '已连接' : '已添加') + '“' + _rx[2] + '”。请继续。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["exceeded"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exceeded the customization token budget \(([\d,]+) tokens\) and was excluded from context\.$/.exec(trimmed))) {
        const fixed = '超出自定义配置 Token 预算（' + _rx[1] + ' Token），已从上下文中排除。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["move"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Move this conversation to "([^\r\n]{1,160})"$/.exec(trimmed))) {
        const fixed = '将此对话移动到“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["in"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^In review · Code-Review ([^\r\n]{1,20})$/.exec(trimmed))) {
        const fixed = '审核中 · Code-Review ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["approved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Approved · Code-Review \+(\d+)$/.exec(trimmed))) {
        const fixed = '已批准 · Code-Review +' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["source"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Source (\d+)$/.exec(trimmed))) {
        const fixed = '来源 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to load trajectory: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '加载执行轨迹失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Deleted (\d+) recordings? \(([\d.]+ MB)\)$/.exec(trimmed))) {
        const fixed = '已删除 ' + _rx[1] + ' 条录音（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    // ===== PR #169 (@Justin-Mai) 动态规则合并 + Antigravity v2.41.1 动态规则与 1-Node 折叠模板 =====
    [["enlarged"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Enlarged media:\s*([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '放大查看的媒体：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["finish"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Finish signing in to ([^\r\n]{1,120}) in your browser\.$/.exec(trimmed))) {
        const fixed = padCjk('请在浏览器中完成', _rx[1].trim(), '的登录。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if (
        (_rx = /^Sign in to ([^\r\n.!?]{1,100})$/.exec(trimmed)) &&
        !/\s*\(optional\)$/i.test(trimmed) &&
        !/\s+remotely$/i.test(trimmed) &&
        !/^Sign in to (?:use|continue|access|view|get|start|try|enable|connect|browse|an? |your |this |the )/i.test(trimmed)
      ) {
        const fixed = '登录 ' + _rx[1].trim();
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Sign-in failed:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '登录失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["compare"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Compare responses from (\d+) models side-by-side to find the best result\.$/.exec(trimmed))) {
        const fixed = '并排比较 ' + _rx[1] + ' 个模型的回复以找到最佳结果。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to enable plugin ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = padCjk('启用插件', _rx[1].trim(), '失败');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to open workspace:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '打开工作区失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to (save|load) ([^\r\n:]{1,160}):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'save' ? '保存 ' : '加载 ') + _rx[2] + ' 失败：' + _rx[3];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to create worktree:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '创建工作树失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to send response:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '发送回复失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to create ([^\r\n]{1,60}) project$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('创建', surfCn, '项目失败');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See (\d+) more ([a-z]+)$/.exec(trimmed))) {
        const kindMap = {
          item: '项', items: '项', file: '个文件', files: '个文件',
          result: '条结果', results: '条结果', conversation: '条对话', conversations: '条对话',
          message: '条消息', messages: '条消息', plugin: '个插件', plugins: '个插件',
          skill: '项技能', skills: '项技能', rule: '条规则', rules: '条规则',
          agent: '个智能体', agents: '个智能体', step: '个步骤', steps: '个步骤',
          comment: '条评论', comments: '条评论', match: '条匹配', matches: '条匹配',
          change: '项更改', changes: '项更改', task: '个任务', tasks: '个任务',
          line: '行', lines: '行', entry: '条记录', entries: '条记录'
        };
        const unit = kindMap[_rx[2]];
        const fixed = unit ? '查看其余 ' + _rx[1] + ' ' + unit : '查看其余 ' + _rx[1] + ' 个 ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing first (\d+) references$/.exec(trimmed))) {
        const fixed = '显示前 ' + _rx[1] + ' 条引用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing all (\d+) instances$/.exec(trimmed))) {
        const fixed = '已显示全部 ' + _rx[1] + ' 个实例';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing (\d+) of (\d+) instances$/.exec(trimmed))) {
        const fixed = '已显示 ' + _rx[1] + ' / ' + _rx[2] + ' 个实例';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing ([^\s\r\n]{1,120}) again$/.exec(trimmed))) {
        const fixed = padCjk('已重新显示', _rx[1], '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["stop"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stop (\d+) selected$/.exec(trimmed))) {
        const fixed = '停止已选的 ' + _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Stop (\d+) items?\?$/.exec(trimmed))) {
        const fixed = '确定停止 ' + _rx[1] + ' 项吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["stopping"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stopping (\d+) tasks?$/.exec(trimmed))) {
        const fixed = '正在停止 ' + _rx[1] + ' 个任务';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The browser blocked the download of ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '浏览器已阻止下载 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" exceeds the (\d{1,3}(?:,\d{3})+|\d+) file upload limit\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”超出 ' + _rx[2] + ' 个文件的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" exceeds the ([^\r\n]{1,30}) upload limit\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”超出 ' + _rx[2] + ' 的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" is nested deeper than (\d+) levels?\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”的嵌套层级超过 ' + _rx[2] + ' 层。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The certificate was rejected \(([^)\r\n]{1,120})\)\.$/.exec(trimmed))) {
        const fixed = '此证书已被拒绝（' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The app needs ([^\r\n]{1,80}) to use your computer\.$/.exec(trimmed))) {
        const paneCn = translateString(_rx[1].trim());
        const fixed = '该应用需要“' + paneCn + '”权限才能使用您的电脑。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This deletes (\d+) call recordings? \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '此操作将删除 ' + _rx[1] + ' 条通话录音（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^This file exceeds the ([^\r\n]{1,30}) upload limit\.$/.exec(trimmed))) {
        const fixed = '此文件超出 ' + _rx[1] + ' 的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^This project was created for the ([^\r\n]{1,100}) automation\.$/.exec(trimmed))) {
        const fixed = padCjk('此项目是为', _rx[1].trim(), '自动化创建的。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^this site normally uses encryption to protect your information\. When the browser tried to connect to this site this time, the website sent back unusual and incorrect credentials\. (.+)$/.exec(trimmed))) {
        const fixed = '此网站通常会使用加密技术保护您的信息。浏览器此次尝试连接到此网站时，网站返回了异常的错误凭据。' + translateString(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["unnamed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unnamed Agent (\d+)$/.exec(trimmed))) {
        const fixed = '未命名智能体 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unnamed skill (\d+)$/.exec(trimmed))) {
        const fixed = '未命名技能 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["waiting", "__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting for (\d+) timers?$/.exec(trimmed))) {
        const fixed = '正在等待 ' + _rx[1] + ' 个定时器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Waiting on|正在等待) ([^\r\n]{1,512})$/.exec(trimmed))) {
        const blockers = formatQueueBlockers(_rx[2]);
        if (!blockers && (_rx[1] !== 'Waiting on' || _rx[2].length > 120)) return;
        const fixed = blockers ? padCjk('正在等待', blockers, '') : '正在等待 ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could", "couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could(?:n['’]t| not) import cookies for (\d+) sites?$/.exec(trimmed))) {
        const fixed = '无法导入 ' + _rx[1] + ' 个站点的 Cookie';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (!trimmed.endsWith('.') && (_rx = /^Couldn['’]t import cookies for ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = padCjk('无法导入', _rx[1].trim(), '的 Cookie');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t load saved credentials:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载已保存的凭据：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t load apps:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载应用：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t start the coordinator:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法启动协调器：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t connect to ([^\s\r\n]{1,119}[^\s\r\n.]|[^\s\r\n.])(?:\.\s+(.+))?$/.exec(trimmed))) {
        const fixed = '无法连接到 ' + _rx[1] + (_rx[2] ? '。' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t open ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '无法打开 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not load ([^\r\n:]{1,120}):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载“' + _rx[1] + '”：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not apply the selected permissions:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法应用所选权限：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not read ([^\r\n]{1,160})\.$/.exec(trimmed)) && !_rx[1].includes('. ')) {
        const fixed = '无法读取 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invited by (@?[^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '邀请人：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You['’]re in control — the agent has stopped\. Finish in ([^\r\n,]{1,80}), then message the agent if you want it to continue\.$/.exec(trimmed))) {
        const fixed = '由您接管中——智能体已停止。请在 ' + _rx[1].trim() + ' 中完成操作，如需智能体继续执行请再发消息。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You can attach up to (\d+) files? per message\.$/.exec(trimmed))) {
        const fixed = '每条消息最多可附加 ' + _rx[1] + ' 个文件。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You are now on ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '您当前已切换至 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["already"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Already turned on ([^?\r\n]{1,100})\?$/.exec(trimmed))) {
        const fixed = '已开启 ' + _rx[1].trim() + '？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["review"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Review (\d+) comments?$/.exec(trimmed))) {
        const fixed = '审查 ' + _rx[1] + ' 条评论';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["command"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Command:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '命令：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["opened"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opened from ([^\r\n]{1,200}) — edits here update the single shared list\.$/.exec(trimmed))) {
        const fixed = padCjk('已从', _rx[1].trim(), '打开——此处的编辑会更新同一份共享列表。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["are"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Are you sure you want to delete the (workspace|project) ([^?\r\n]{1,120})\?$/.exec(trimmed))) {
        const fixed = padCjk('确定要删除' + (_rx[1] === 'workspace' ? '工作区' : '项目'), _rx[2].trim(), '吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Are you sure you want to delete ([^?\r\n]{1,120})\? This action cannot be undone\.$/.exec(trimmed))) {
        const fixed = padCjk('确定要删除', _rx[1].trim(), '吗？此操作无法撤销。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (
        (_rx = /^Are you sure you want to delete ([^?\r\n]{1,120})\?$/.exec(trimmed)) &&
        !/^(?:this|that|these|those|the|a|an|my|your|our|their|his|her|its|all|any|some|every)\b/i.test(_rx[1].trim())
      ) {
        const fixed = padCjk('确定要删除', _rx[1].trim(), '吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["uploading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Uploading ([^\r\n]{1,160}?)(\.\.\.|…)?$/.exec(trimmed))) {
        const fixed = '正在上传 ' + _rx[1] + (_rx[2] || '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["combined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Combined attachments can['’]t exceed ([^\r\n]{1,30}) per message\.$/.exec(trimmed))) {
        const fixed = '每条消息的附件总大小不得超过 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["direct"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Direct upload limits: up to (\d{1,3}(?:,\d{3})+|\d+) files? and ([^\r\n]{1,30}) per message, or (\d{1,3}(?:,\d{3})+|\d+) files? per folder\.$/.exec(trimmed))) {
        const fixed = '直接上传限额：每条消息最多 ' + _rx[1] + ' 个文件且总计 ' + _rx[2] + '，或每个文件夹最多 ' + _rx[3] + ' 个文件。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["file", "text", "audio", "document", "pdf", "zip", "total"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Text|Audio|Document|PDF|Zip|File|Total media) (?:file )?size exceeds (\d+(?:\.\d+)?)MB limit$/.exec(trimmed))) {
        const kindMap = { Text: '文本文件', Audio: '音频文件', Document: '文档文件', PDF: 'PDF 文件', Zip: 'ZIP 文件', File: '文件', 'Total media': '媒体总' };
        const fixed = kindMap[_rx[1]] + '大小超出 ' + _rx[2] + ' MB 上限';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name "([^"\r\n]{1,160})" is not allowed$/.exec(trimmed))) {
        const fixed = '不允许使用文件名“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name "([^"\r\n]{1,160})" cannot contain path separators$/.exec(trimmed))) {
        const fixed = '文件名“' + _rx[1] + '”不能包含路径分隔符';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name must be at most (\d+) characters$/.exec(trimmed))) {
        const fixed = '文件名最多可包含 ' + _rx[1] + ' 个字符';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["folder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Folder has more than (\d+) files$/.exec(trimmed))) {
        const fixed = '文件夹中的文件超过 ' + _rx[1] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Folder is larger than (\d+(?:\.\d+)?)MB$/.exec(trimmed))) {
        const fixed = '文件夹大小超过 ' + _rx[1] + ' MB';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Folder is nested deeper than (\d+)$/.exec(trimmed))) {
        const fixed = '文件夹嵌套深度超过 ' + _rx[1] + ' 层';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["unable"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unable to read "([^"\r\n]{1,160})"$/.exec(trimmed))) {
        const fixed = '无法读取“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unable to search @([^\s\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '无法搜索 @' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unable to load PDF:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载 PDF：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["message"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Message pending\.(?: (\d+) messages pending\.)? (Waiting for agent to stop\.|Sends after the current step\.|Agent is idle\.(?: Use Send all or cancel\.)?)$/.exec(trimmed))) {
        const countPart = _rx[1] ? '共有 ' + _rx[1] + ' 条待发送消息。' : '';
        const tailMap = {
          'Waiting for agent to stop.': '正在等待智能体停止。',
          'Sends after the current step.': '将在当前步骤完成后发送。',
          'Agent is idle.': '智能体处于空闲状态。',
          'Agent is idle. Use Send all or cancel.': '智能体处于空闲状态。请使用“全部发送”或取消。'
        };
        const fixed = '消息待发送。' + countPart + tailMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Message pending\. (\d+) messages pending\.$/.exec(trimmed))) {
        const fixed = '消息待发送。共有 ' + _rx[1] + ' 条待发送消息。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Message from ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = padCjk('来自', _rx[1], '的消息');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["started"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Started (from|during) “([^\r\n]{1,160})”(?:\. Show in (main|subagent) conversation)?$/.exec(trimmed))) {
        const head = _rx[1] === 'from' ? '从“' + _rx[2] + '”发起' : '在“' + _rx[2] + '”期间发起';
        const tail = _rx[3] ? ('。在' + (_rx[3] === 'main' ? '主对话' : '子智能体对话') + '中查看') : '';
        const fixed = head + tail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid embed:\s*([^\r\n]{1,200}?)(?: \(([^)\r\n]{1,120})\))?$/.exec(trimmed))) {
        const fixed = '无效的嵌入内容：' + _rx[1] + (_rx[2] ? '（' + _rx[2] + '）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No MCP servers found for "([^\r\n]{1,120})"$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的 MCP 服务器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No hosts in ([^\r\n]{1,120}) yet\. Type one above\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 中尚无主机，请在上方输入。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No (plugin|app|bundle) found for ([^\r\n.]{1,120})\.$/.exec(trimmed))) {
        const kMap = { plugin: '插件', app: '应用', bundle: '套件包' };
        const fixed = '未找到对应 ' + _rx[2] + ' 的' + kMap[_rx[1]] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No ([^\r\n]{1,40}) (projects|workspaces)$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('暂无', surfCn, _rx[2] === 'projects' ? '项目' : '工作区');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["new"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^New ([^\r\n]{1,40}) Project$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('新建', surfCn, '项目');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["commit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Commit (\d+) file changes?(?: to ([^\r\n]{1,100}))?$/.exec(trimmed))) {
        const fixed = _rx[2]
          ? '将 ' + _rx[1] + ' 项文件更改提交到 ' + _rx[2]
          : '提交 ' + _rx[1] + ' 项文件更改';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["preparing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Preparing tool calls \((\d+)\)$/.exec(trimmed))) {
        const fixed = '正在准备工具调用（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) items? into Antigravity\.$/.exec(trimmed))) {
        const fixed = '已将 ' + _rx[1] + ' 项导入到 Antigravity。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hid ([^\r\n]{1,100}) from sidebar$/.exec(trimmed))) {
        const fixed = '已从侧边栏隐藏“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^([\d,.]+[KMB]?)\s+of\s+([\d,.]+[KMB]?)\s+tokens$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' Token';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([\d,.]+[KMB]?)\s*\/\s*([\d,.]+[KMB]?)\s+tokens\s+\((\d+(?:\.\d+)?)%\)$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' Token（' + _rx[3] + '%）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) available$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 次可用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) pending messages? not sent\.( Use Send all or cancel\.)?$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 条待发送消息尚未发送。' + (_rx[2] ? '请使用“全部发送”或取消。' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) tools? in this MCP server \(([\d,]+) tokens\) exceeded the customization budget and were excluded from context\.?$/.exec(trimmed))) {
        const fixed = '此 MCP 服务器中有 ' + _rx[1] + ' 个工具（' + _rx[2] + ' Token）超出自定义预算，已从上下文中排除。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) rule items? from selected apps$/.exec(trimmed))) {
        const fixed = '来自所选应用的 ' + _rx[1] + ' 条规则';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) skills?, MCP servers?, (?:and|or) tools? from selected apps$/.exec(trimmed))) {
        const fixed = '来自所选应用的 ' + _rx[1] + ' 项技能、MCP 服务器与工具';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) recent local sessions? from the last 30 days$/.exec(trimmed))) {
        const fixed = '最近 30 天内的 ' + _rx[1] + ' 个近期本地会话';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) chats? (?:was|were) already imported and (?:was|were) skipped\.$/.exec(trimmed))) {
        const fixed = '已跳过 ' + _rx[1] + ' 条先前已导入的对话。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) new team agents?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个新的团队智能体';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) agent invitations?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条智能体邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) calls? · ([^\r\n]{1,30})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 次通话 · ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) items? could not be stopped:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 项无法停止：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) \/ (\d+) rows$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) (lines added|lines removed|insertions? \(\+\)|deletions? \(-\)|lines? above hidden|items? selected|selected|attachments?|references?|images?|text resources?|rows|Conflicts|questions|on for this conversation)$/.exec(trimmed))) {
        const s = _rx[2];
        let fixed;
        if (s === 'lines added') fixed = '新增 ' + _rx[1] + ' 行';
        else if (s === 'lines removed') fixed = '移除 ' + _rx[1] + ' 行';
        else if (s.startsWith('insertion')) fixed = _rx[1] + ' 处新增 (+)';
        else if (s.startsWith('deletion')) fixed = _rx[1] + ' 处删除 (-)';
        else if (s.endsWith('above hidden')) fixed = '上方已隐藏 ' + _rx[1] + ' 行';
        else if (s.endsWith('selected')) fixed = '已选择 ' + _rx[1] + ' 项';
        else if (s.startsWith('attachment')) fixed = _rx[1] + ' 个附件';
        else if (s.startsWith('reference')) fixed = _rx[1] + ' 条引用';
        else if (s.startsWith('image')) fixed = _rx[1] + ' 张图片';
        else if (s.startsWith('text resource')) fixed = _rx[1] + ' 项文本资源';
        else if (s === 'rows') fixed = _rx[1] + ' 行';
        else if (s === 'Conflicts') fixed = _rx[1] + ' 处冲突';
        else if (s === 'questions') fixed = _rx[1] + ' 个问题';
        else fixed = '此对话已开启 ' + _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^"([^"\r\n]{1,160})" exceeds the (\d+(?:\.\d+)?) MB file size limit$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”超出 ' + _rx[2] + ' MB 文件大小上限';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^"([^"\r\n]{1,160})" is corrupted or not a valid file$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”已损坏或不是有效文件';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^"([^"\r\n]{1,160})" must be a valid UTF-8 text file$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”必须是有效的 UTF-8 文本文件';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^@([^\s\r\n]{1,60}) is currently unavailable$/.exec(trimmed))) {
        const fixed = '@' + _rx[1] + ' 当前不可用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^… \((\d+) lines? above hidden\)$/.exec(trimmed))) {
        const fixed = '…（上方已隐藏 ' + _rx[1] + ' 行）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\+(\d+) more \(Show all\)$/.exec(trimmed))) {
        const fixed = '+' + _rx[1] + ' 项更多（显示全部）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\+(\d+) more lines?$/.exec(trimmed))) {
        const fixed = '还有 ' + _rx[1] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\.\.\. (\d+) lines$/.exec(trimmed))) {
        const fixed = '... ' + _rx[1] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\(([\d,]+) tokens\) (\d+(?:\.\d+)?)%$/.exec(trimmed))) {
        const fixed = '（' + _rx[1] + ' Token）' + _rx[2] + '%';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\(([\d,]+) (subagents?|steps?|tokens)\)$/.exec(trimmed))) {
        const u = _rx[2].startsWith('sub') ? ' 个子智能体' : _rx[2].startsWith('step') ? ' 步' : ' Token';
        const fixed = '（' + _rx[1] + u + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["error", "upload", "mcp", "automation", "run", "side", "working", "domains", "tool", "plugin", "plugins", "skill", "environment", "ssh", "fix", "connect", "blocked", "used", "preview", "workflow", "suggested", "conflict", "intended", "target", "settings"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error: Artifacts from ([^\r\n]{1,60}) conversations are not available here\.$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('错误：来自', surfCn, '对话的产物在此处不可用。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Error ID:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '错误 ID：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Upload error|MCP error|Automation error|Run failed|Side question failed|Working [Dd]irectory|Domains|Tool|Plugin|Environment|SSH config|Fix with Agent|Connect GitHub|Side Question|Blocked|Used for|Suggested plugin|Plugin installed|Skill installed):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const pMap = {
          'Upload error': '上传错误',
          'MCP error': 'MCP 错误',
          'Automation error': '自动化错误',
          'Run failed': '运行失败',
          'Side question failed': '侧边提问失败',
          'Working Directory': '工作目录',
          'Working directory': '工作目录',
          Domains: '域名',
          Tool: '工具',
          Plugin: '插件',
          Environment: '环境',
          'SSH config': 'SSH 配置',
          'Fix with Agent': '使用智能体修复',
          'Connect GitHub': '连接 GitHub',
          'Side Question': '侧边提问',
          Blocked: '已阻止',
          'Used for': '用于',
          'Suggested plugin': '推荐插件',
          'Plugin installed': '已安装插件',
          'Skill installed': '已安装技能'
        };
        const fixed = pMap[_rx[1]] + '：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Plugins environment:\s*([^\r\n(]{1,80}?)( \(Offline\))?$/.exec(trimmed))) {
        const locCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || translateString(_rx[1].trim());
        const fixed = '插件环境：' + locCn + (_rx[2] ? '（离线）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Plugins · ([^\r\n]{1,80})$/.exec(trimmed))) {
        const locCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || translateString(_rx[1].trim());
        const fixed = '插件 · ' + locCn;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Preview unavailable — ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法预览——' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automation backlog \(([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '自动化积压（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Workflow permission \(([^)\r\n]{1,120})\):$/.exec(trimmed))) {
        const fixed = '工作流权限（' + _rx[1] + '）：';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Conflict: also assigned to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '冲突：也已分配给“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Intended primarily for previewing local development servers \(e\.g\., ([^)\r\n]{1,120})\)\.$/.exec(trimmed))) {
        const fixed = '主要用于预览本地开发服务器（例如 ' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Connect your account to browse ([^\r\n.]{1,80})\.$/.exec(trimmed))) {
        const fixed = padCjk('连接您的账户以浏览', _rx[1], '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Target preview:\s*([^\r\n]{1,100}) in ([^\r\n]{1,80})$/.exec(trimmed))) {
        const appCn = _rx[2].trim() === 'app' ? '应用' : _rx[2].trim();
        const fixed = '目标预览：' + appCn + '中的 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Settings - ([^\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '设置 - ' + translateString(_rx[1].trim());
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["chrome", "clearing", "check", "many", "can", "github", "image", "unsupported", "proceed", "an"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Chrome blocked cookie access while running\. Open ([^\s\r\n]{1,120}) in Chrome, turn on remote debugging, then try again\.$/.exec(trimmed))) {
        const fixed = 'Chrome 在运行期间阻止了 Cookie 访问。请在 Chrome 中打开 ' + _rx[1] + '，开启远程调试后重试。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Clearing cookies and site data for ([^\s\r\n]{1,120}) may sign you out of this site\.$/.exec(trimmed))) {
        const fixed = '清除 ' + _rx[1] + ' 的 Cookie 和网站数据可能会使您退出此网站登录。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Check if there is a typo in ([^\s\r\n,]{1,120}), or open the page in your external browser\.$/.exec(trimmed))) {
        const fixed = '请检查 ' + _rx[1] + ' 是否有拼写错误，或在外部浏览器中打开此页面。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Many external websites \(such as Google Search, GitHub, or Wikipedia\) restrict iframe embedding via ([^\r\n]{1,60}) or ([^\r\n.]{1,60})\. If a page fails to load, use the ([^\r\n]{1,60}) icon in the URL bar\.$/.exec(trimmed))) {
        const fixed = '许多外部网站（例如 Google 搜索、GitHub 或维基百科）会通过 ' + _rx[1] + ' 或 ' + _rx[2] + ' 限制 iframe 嵌入。如果页面加载失败，请点击 URL 栏中的 ' + _rx[3] + ' 图标。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Can['’]t access "([^"\r\n]{1,200})"\. macOS privacy settings are blocking Antigravity from this location\. Allow Antigravity in System Settings > Privacy & Security > Files and Folders \(or Full Disk Access\)\.$/.exec(trimmed))) {
        const fixed = '无法访问“' + _rx[1] + '”。macOS 隐私设置正在阻止 Antigravity 访问此位置。请在“系统设置 > 隐私与安全性 > 文件和文件夹”（或“完全磁盘访问权限”）中允许 Antigravity。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^GitHub token validation failed \(status ([^)\r\n]{1,20})\)\.$/.exec(trimmed))) {
        const fixed = 'GitHub 令牌验证失败（状态码：' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Image fetch failed \(status ([^)\r\n]{1,20})\)$/.exec(trimmed))) {
        const fixed = '获取图片失败（状态码：' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unsupported image content type:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '不支持的图片内容类型：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Proceed to ([^\s\r\n]{1,120}) \(unsafe\)$/.exec(trimmed))) {
        const fixed = '继续前往 ' + _rx[1] + '（不安全）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^An embedded page at ([^\s\r\n]{1,120}) says$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 上的嵌入页面提示';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["forward", "back", "zoom", "start", "checkpoint", "worktree", "automatically", "add", "enable", "agents", "enter", "a", "web", "browser", "system", "key", "step", "task", "exited", "use", "final", "expand", "take", "open", "select", "send", "remove", "comment", "skip", "not", "show", "generation", "running", "searching", "triggered", "zipping", "download"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Forward|Back) (\d+)s(?: \((→|←)\))?$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Forward' ? '前进 ' : '后退 ') + _rx[2] + ' 秒' + (_rx[3] ? ' (' + _rx[3] + ')' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Zoom (\d+)%, reset to fit$/.exec(trimmed))) {
        const fixed = '缩放 ' + _rx[1] + '%，重置为自适应大小';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Start Best-of-(\d+)$/.exec(trimmed))) {
        const fixed = '启动 Best-of-' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Checkpoint (?:#(\d+) )?\(Steps ([^–\r\n]{1,20})–([^)\r\n]{1,20})\)( \(Intent Only\))?$/.exec(trimmed))) {
        const fixed = '检查点' + (_rx[1] ? ' #' + _rx[1] : '') + '（步骤 ' + _rx[2] + '–' + _rx[3] + '）' + (_rx[4] ? '（仅意图）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Checkpoint #(\d+) \(Intent Only\)$/.exec(trimmed))) {
        const fixed = '检查点 #' + _rx[1] + '（仅意图）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Worktree from ([^\r\n,]{1,160})(?:, and reuse ([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const fixed = '基于 ' + _rx[1] + ' 创建工作树' + (_rx[2] ? '，并复用 ' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automatically create a new ([^\r\n]{1,40}) workspace when the conversation starts,(?: Worktree from ([^\r\n,]{1,120}),)? and reuse ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '在对话开始时自动创建新的 ' + _rx[1] + ' 工作区' + (_rx[2] ? '，基于 ' + _rx[2] + ' 创建工作树' : '') + '，并复用 ' + _rx[3];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automatically create a new ([^\r\n]{1,40}) workspace when the conversation starts, Worktree from ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '在对话开始时自动创建新的 ' + _rx[1] + ' 工作区，并基于 ' + _rx[2] + ' 创建工作树';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Add|Enable) ([^\r\n]{1,80}) in System Settings(, or drag it in| and enable it)\.( Already enabled\? Remove and re-add [^\r\n.]+\.)?$/.exec(trimmed))) {
        const op = _rx[1] === 'Add' ? '添加并启用 ' + _rx[2] : '启用 ' + _rx[2] + '，或将其拖入列表中';
        const tail = _rx[4] ? '已启用？请移除并重新添加 ' + _rx[2] + '。' : '';
        const fixed = '在“系统设置”中' + op + '。' + tail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Agents created by ([^\r\n]{1,100}) run in a dedicated (project|workspace) with its own permissions, which you can change anytime in the (?:project|workspace) settings page\. On top of those defaults, [^\r\n]{1,100} requests the access below\.$/.exec(trimmed))) {
        const unit = _rx[2] === 'project' ? '项目' : '工作区';
        const fixed = '由 ' + _rx[1] + ' 创建的智能体会在具有独立权限的专用' + unit + '中运行，您随时可在' + unit + '设置页面中更改权限。除这些默认权限外，' + _rx[1] + ' 还请求以下访问权限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Enter a valid public https:\/\/ URL for ([^\r\n]{1,80}) with only a hostname \(no path, port, query, or IP address\)\.$/.exec(trimmed))) {
        const fixed = '请为 ' + _rx[1] + ' 输入仅包含主机名的有效公开 https:// URL（不含路径、端口、查询参数或 IP 地址）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Enter a URL \(e\.g\. ([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '输入 URL（例如 ' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^A project's private resources must all belong to one owner \(([^)\r\n]{1,100})\)\.$/.exec(trimmed))) {
        const fixed = '项目的私有资源必须全部属于同一所有者（' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Web search prioritized results from ([^\s\r\n.]{1,120})\. The LLM decided that this would yield the best results\. If this is not desired, you can simply tell the agent to search without a domain filter\.$/.exec(trimmed))) {
        const fixed = '网页搜索优先返回了来自 ' + _rx[1] + ' 的结果。模型判定这样可获得最佳结果；若不需要，只需告知智能体取消域名筛选即可。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Browser tools \(([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '浏览器工具（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^System default \(([^)\r\n]{1,100})\)$/.exec(trimmed))) {
        const fixed = '系统默认（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Environment variable name|Key) can only use letters, numbers, and underscores, and cannot start with a number or ([^\r\n.]{1,10})\.$/.exec(trimmed))) {
        const subj = _rx[1] === 'Key' ? '键名' : '环境变量名称';
        const fixed = subj + '只能包含字母、数字和下划线，且不能以数字或 ' + _rx[2] + ' 开头。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Step at index (\d+) not found$/.exec(trimmed))) {
        const fixed = '未找到索引为 ' + _rx[1] + ' 的步骤';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Task "([^"\r\n]{1,100})" not found\.$/.exec(trimmed))) {
        const fixed = '未找到任务“' + _rx[1] + '”。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Task completed in ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '已在 ' + _rx[1] + ' 中完成任务';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Exited with code (-?\d+)\.$/.exec(trimmed))) {
        const fixed = '已退出，退出码：' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Use ([^\s\r\n]{1,40}) on its own to open the feedback form$/.exec(trimmed))) {
        const fixed = '请单独使用 ' + _rx[1] + ' 打开反馈表单';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Final result screenshot of ([^\r\n—]{1,100}?)(?: — ([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的最终结果截图' + (_rx[2] ? ' — ' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Expand|Zoom) final result(?: screenshot)? of ([^\r\n]{1,100})$/.exec(trimmed))) {
        const verb = _rx[1] === 'Expand' ? '展开 ' : '缩放 ';
        const fixed = verb + _rx[2] + (trimmed.includes('screenshot') ? ' 的最终结果截图' : ' 的最终结果');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Take control of ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '接管 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open ([^\r\n]{1,60}) link\?$/.exec(trimmed))) {
        const fixed = '要打开 ' + _rx[1] + ' 链接吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Select (Environment|Worktree) \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Environment' ? '选择环境' : '选择工作树') + '（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Select model with ([^\r\n]{1,30})$/.exec(trimmed))) {
        const fixed = '按 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Send Message ([^\r\n]{1,30})$/.exec(trimmed)) && isLikelyShortcutKeys(_rx[1])) {
        const fixed = '发送消息 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Remove from history \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '从历史记录中移除（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Comment \(([^)\r\n]{1,30})\)$/.exec(trimmed)) && isLikelyShortcutKeys(_rx[1])) {
        const fixed = '评论（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Skip \(([^)\r\n]{1,30})\), Skip All \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '跳过（' + _rx[1] + '），全部跳过（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Not referenced by any feature \((\d+)\)$/.exec(trimmed))) {
        const fixed = '未被任何功能引用（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Show submitted \((\d+)\)$/.exec(trimmed))) {
        const fixed = '显示已提交（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Generation Steps \((\d+)\)$/.exec(trimmed))) {
        const fixed = '生成步骤（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Running for ([^\r\n]{1,40})$/.exec(trimmed))) {
        const fixed = '已运行 ' + formatDurationCn(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Searching as ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '正以 ' + _rx[1] + ' 身份搜索';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Triggered ([^\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '触发时间：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Zipping ([^\r\n…]{1,120})…$/.exec(trimmed))) {
        const fixed = '正在压缩 ' + _rx[1] + '…';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Download ([^\r\n/\\]{1,140}\.[a-zA-Z0-9]{1,8})$/.exec(trimmed))) {
        const fixed = '下载 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.endsWith(' blocked by organization policy') && (_rx = /^([^\r\n]{1,120}) blocked by organization policy$/.exec(trimmed))) {
        const fixed = padCjk('', _rx[1], '已被组织策略阻止');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' (disabled by admin)') && (_rx = /^([^\r\n]{1,120}) \(disabled by admin\)$/.exec(trimmed))) {
        const fixed = _rx[1] + '（已被管理员停用）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n·]{1,60}) · (\d+) items? ready to import$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · ' + _rx[2] + ' 项待导入';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' invitations') && (_rx = /^([^\r\n,]{1,60}), review (agent|project) invitations$/.exec(trimmed))) {
        const fixed = _rx[1] + '，查看' + (_rx[2] === 'agent' ? '智能体' : '项目') + '邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n]{1,120}) · (Expired|Connected|Not signed in)$/.exec(trimmed))) {
        const stMap = { Expired: '已过期', Connected: '已连接', 'Not signed in': '未登录' };
        const fixed = _rx[1] + ' · ' + stMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' · paused') && (_rx = /^([^\r\n]{1,80}) · paused$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · 已暂停';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' · This computer · Same conversation') && (_rx = /^([^\r\n]{1,80}) · This computer · Same conversation$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · 本机 · 同一对话';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' — restore split view') && (_rx = /^([^\r\n]{1,120}) — restore split view$/.exec(trimmed))) {
        const fixed = translateString(_rx[1]) + '——恢复分屏视图';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' is no longer open') && (_rx = /^([^\r\n]{1,100}) is no longer open$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 已不再打开';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' to use your computer.') && (_rx = /^([^\r\n]{1,80}) needs (both permissions|[^\r\n]{1,80}) to use your computer\.$/.exec(trimmed))) {
        const needCn = _rx[2] === 'both permissions' ? '这两项权限' : '“' + translateString(_rx[2].trim()) + '”权限';
        const fixed = _rx[1] + ' 需要' + needCn + '才能使用您的电脑。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' before it can run.') && (_rx = /^([^\r\n]{1,100}) needs a few details from you before it can run\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 需要您先提供一些详细信息才能运行。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' before it can be used.') && (_rx = /^([^\r\n]{1,100}) needs you to sign in before it can be used\.$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”需要您登录后才能使用。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' wants to connect to a ') && (_rx = /^([^\s\r\n]{1,120}) wants to connect to a (HID device|USB device|serial port)$/.exec(trimmed))) {
        const devMap = { 'HID device': 'HID 设备', 'USB device': 'USB 设备', 'serial port': '串口' };
        const fixed = _rx[1] + ' 请求连接到' + devMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' normally uses encryption to protect your information.') && (_rx = /^([^\s\r\n]{1,120}) normally uses encryption to protect your information\. When the browser tried to connect to [^\s\r\n]{1,120} this time, the website sent back unusual and incorrect credentials\. (.+)$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 通常会使用加密技术保护您的信息。浏览器此次尝试连接到 ' + _rx[1] + ' 时，网站返回了异常的错误凭据。' + translateString(_rx[2]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith('server IP address could not be found.') &&
          (_rx = /^(\S{1,253}) ?['’]s server IP address could not be found\.$/.exec(trimmed))) {
        const fixed = '找不到 ' + _rx[1] + ' 的服务器 IP 地址。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\s\r\n]{1,120}) (could not find the requested page|refused to connect|took too long to respond|is currently unable to handle this request)\.$/.exec(trimmed))) {
        const errMap = {
          'could not find the requested page': ' 无法找到请求的网页。',
          'refused to connect': ' 拒绝了连接请求。',
          'took too long to respond': ' 响应时间过长。',
          'is currently unable to handle this request': ' 目前无法处理此请求。'
        };
        const fixed = _rx[1] + errMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,160})\. (Click to retry\.|Starting in local workspace\.|View site information|Show plan|Hide plan)$/.exec(trimmed))) {
        const tMap = {
          'Click to retry.': '。点击即可重试。',
          'Starting in local workspace.': '。正在本地工作区中启动。',
          'View site information': '。查看网站信息',
          'Show plan': '。显示计划',
          'Hide plan': '。隐藏计划'
        };
        const fixed = translateString(_rx[1]) + tMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,120}), (Installed|Disabled|Blocked|Installing|Offline|setup required|error)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const stMap = {
          Installed: '已安装', Disabled: '已禁用', Blocked: '已阻止',
          Installing: '正在安装', Offline: '离线', 'setup required': '需要设置', error: '出错'
        };
        const fixed = _rx[1] + '，' + stMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^((?:~|\/|[A-Za-z]:[\\/])[^\r\n]{1,160}) \(default\)$/.exec(trimmed))) {
        const fixed = _rx[1] + '（默认）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,100}) \((latest|unavailable|write-in)\)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const tagMap = { latest: '最新', unavailable: '不可用', 'write-in': '手填' };
        const fixed = _rx[1] + '（' + tagMap[_rx[2]] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n·]{2,80}) · (Low|Medium|High|Extra|Max)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + ' · ' + EFFORT_SUFFIX_MAP[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith('This computer') && (_rx = /^([^\r\n]*\S)\s*·\s*This computer$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + ' · 本机';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' (Disabled)') && (_rx = /^([^\r\n]{1,120}) \(Disabled\)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + '（已禁用）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' not uploaded.') && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^\r\n]{1,180})\s+(\d+) skills? (?:was|were) not uploaded\.$/.exec(trimmed))) {
        const reasonCn = translateString(_rx[1].trim());
        const fixed = reasonCn + ' 有 ' + _rx[2] + ' 个技能未能上传。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) items?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }]
  ];

  const DYNAMIC_PREFIX_BUCKETS = new Map();
  const DYNAMIC_WILDCARD_RULES = [];
  for (let ri = 0; ri < DYNAMIC_RULES.length; ri++) {
    const [keys, run] = DYNAMIC_RULES[ri];
    if (!keys) {
      DYNAMIC_WILDCARD_RULES.push({ order: ri, run });
    } else {
      for (let ki = 0; ki < keys.length; ki++) {
        const k = keys[ki];
        let list = DYNAMIC_PREFIX_BUCKETS.get(k);
        if (!list) {
          list = [];
          DYNAMIC_PREFIX_BUCKETS.set(k, list);
        }
        list.push({ order: ri, run });
      }
    }
  }

  function translateDynamicRules(trimmed, text) {
    const tokM = /^[A-Za-z]+|^\d/.exec(trimmed);
    const bucketKey = tokM ? (tokM[0].charCodeAt(0) <= 57 ? '__digit__' : tokM[0].toLowerCase()) : '__other__';
    const bucket = DYNAMIC_PREFIX_BUCKETS.get(bucketKey);
    let bi = 0;
    let wi = 0;
    const bLen = bucket ? bucket.length : 0;
    const wLen = DYNAMIC_WILDCARD_RULES.length;
    while (bi < bLen || wi < wLen) {
      const rule = (wi >= wLen || (bi < bLen && bucket[bi].order < DYNAMIC_WILDCARD_RULES[wi].order))
        ? bucket[bi++]
        : DYNAMIC_WILDCARD_RULES[wi++];
      const matched = rule.run(trimmed, text);
      if (matched !== undefined) return matched;
    }
    return null;
  }

  function translateString(text) {
    if (!text || typeof text !== 'string') return text;
    const trimmed = text.trim();
    if (!trimmed) return text;

    // 极速短路：完全不含英文字母的字符串直接返回
    if (!/[a-zA-Z]/.test(trimmed)) {
      return text;
    }

    // 1. O(1) FIFO 缓存命中
    if (stringCache.has(trimmed)) {
      return replaceTrimmed(text, trimmed, stringCache.get(trimmed));
    }
    if (trimmed.length > MAX_INLINE_MISS_LEN && trimmed.length <= MAX_LONG_MISS_LEN && longMissCache.has(longMissKey(trimmed))) {
      return text;
    }

    // 2. 精确区分全大写角标 "NEW"（译为 "新"）与常规按钮 "New"（译为 "新建"）
    if (trimmed === 'NEW') {
      const fixed = '新';
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    // 3. 前置精确词典查找（O(1)，彻底杜绝宽泛动态正则截胡已收录词典条目）
    if (Object.prototype.hasOwnProperty.call(dictionary, trimmed)) {
      const fixed = dictionary[trimmed];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    const normalizedSpace = trimmed.replace(/\s+/g, ' ');
    if (normalizedSpace !== trimmed && Object.prototype.hasOwnProperty.call(dictionary, normalizedSpace)) {
      const fixed = dictionary[normalizedSpace];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    if (Object.prototype.hasOwnProperty.call(SELF_HEAL_MAP, trimmed)) {
      const fixed = SELF_HEAL_MAP[trimmed];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    // 4. 动态正则匹配管线（首词/特征分桶 + 严格顺序归并执行，命中统一写入 stringCache）
    const dynamicHit = translateDynamicRules(trimmed, text);
    if (dynamicHit !== null) return dynamicHit;
    // 5. 大小写不敏感词典查找与末尾标点剥离重拼（O(1)，命中写入 stringCache）
    const caseInsensitiveHit = lowerDictionary.get(trimmed.toLowerCase());
    if (caseInsensitiveHit !== undefined) {
      cacheSet(trimmed, caseInsensitiveHit);
      return replaceTrimmed(text, trimmed, caseInsensitiveHit);
    }

    let core = trimmed;
    let trailPunc = '';
    let matchPunc = '';

    const match = core.match(TRAIL_PUNC_REGEX);
    if (match) {
      matchPunc = match[0];
      core = core.slice(0, -matchPunc.length).trim();
      if (matchPunc === '.') trailPunc = '。';
      else if (matchPunc === '?') trailPunc = '？';
      else if (matchPunc === '!') trailPunc = '！';
      else if (matchPunc === ':') trailPunc = '：';
      else trailPunc = matchPunc;
    }

    if (core) {
      const coreTranslated = Object.prototype.hasOwnProperty.call(dictionary, core)
        ? dictionary[core]
        : lowerDictionary.get(core.toLowerCase());
      if (coreTranslated !== undefined && coreTranslated !== '') {
        const fixed = coreTranslated + trailPunc;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }

    // 6. coreWords 短词组合回退（严格 <= 3 词且 100% 英文单词命中守卫，彻底消灭半中半英夹生词）
    if (!core || /[\u4e00-\u9fa5]/.test(core) || /[-_\\/.]/.test(core)) {
      cacheMiss(trimmed);
      return text;
    }

    const words = core.split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 3) {
      cacheMiss(trimmed);
      return text;
    }

    let replacedAny = false;
    const translatedTokens = [];
    for (let i = 0; i < words.length; i++) {
      const tok = words[i];
      if (!/[a-zA-Z]/.test(tok)) {
        translatedTokens.push(tok);
        continue;
      }
      if (!/^[a-zA-Z]+$/.test(tok)) {
        // 含数字或特殊符号的混合词（如 24m, 11h, 1mo）若未精确收录，立即放弃拼凑保持英文原样
        const exactTok = Object.prototype.hasOwnProperty.call(dictionary, tok)
          ? dictionary[tok]
          : lowerDictionary.get(tok.toLowerCase());
        if (exactTok === undefined) {
          cacheMiss(trimmed);
          return text;
        }
        if (exactTok !== tok) replacedAny = true;
        translatedTokens.push(exactTok);
        continue;
      }
      const lw = tok.toLowerCase();
      // 独立纯小写 "log" 避免在未识别正文容器中误译为“日志”，多词组合（如 Error Log）仍正常生效
      if (words.length === 1 && tok === 'log') {
        cacheMiss(trimmed);
        return text;
      }
      let wordCn;
      if (Object.prototype.hasOwnProperty.call(coreWords, lw)) {
        wordCn = coreWords[lw];
      } else if (Object.prototype.hasOwnProperty.call(dictionary, tok)) {
        wordCn = dictionary[tok];
      } else {
        wordCn = lowerDictionary.get(lw);
      }
      if (wordCn === undefined) {
        // 存在任何一个未知英文单词，立即放弃分词拼凑并返回干净原文
        cacheMiss(trimmed);
        return text;
      }
      if (wordCn !== tok) replacedAny = true;
      translatedTokens.push(wordCn);
    }

    if (!replacedAny) {
      cacheMiss(trimmed);
      return text;
    }

    let finalTranslated = translatedTokens.join(' ')
      .replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1')
      .replace(/^Ran\s*命令$/i, '已运行命令')
      .replace(/^Running\s*命令$/i, '正在运行命令')
      .replace(/^Run\s*命令$/i, '运行命令')
      .replace(/Advanced\s*设置/gi, '高级设置')
      .replace(/继承\s*Global/gi, '继承全局');

    if (matchPunc) {
      finalTranslated += trailPunc;
    }
    cacheSet(trimmed, finalTranslated);
    return replaceTrimmed(text, trimmed, finalTranslated);
  }

  // 精确匹配代码编辑器、语法高亮及内置终端（xterm）容器类名
  const codeClassPattern = /(?:^|[\s_-])(monaco-editor|editor-instance|hljs|shiki|prism|codemirror|line-content|gutter|codeblock|code-block|code-line|view-line|xterm|xterm-rows|xterm-screen|xterm-accessibility)(?:$|[\s_-])/i;

  // 提及菜单 (@ Mentions) 分类白名单：放行汉化，同时保持斜杠命令 (/boost 等) 与代码文件名严格跳过
  const MENTION_CATEGORIES = new Set([
    'Rules', '规则',
    'Conversation', '对话',
    'PDF Document', 'PDF 文档',
    'MCP Resource', 'MCP 资源',
    'Browser Page', '浏览器页面',
    'Browser Text', '浏览器文本',
    'Directory', '目录',
    'Git Commit', 'Git 提交',
    'Git Diff', 'Git 差异'
  ]);

  const SWARM_PROTECTED_CLASSES = [
    'msg-body', 'mention', 'msg-author', 'o2-mauth', 'chip-name', 'o2-wchip',
    'hv-nm', 'ov-who', 'o2-runt', 'o2-runsum', 'o2-runnote', 'o2-donem',
    'o2-mnow', 'o2-mrole', 'o2-rcap', 'o2-tvcap', 'o2-thg', 'o2-sttxt',
    'swarm-title', 'sys-text'
  ];

  function findSwarmTitleElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.classList && cur.classList.contains('swarm-title')) {
        return cur;
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  function isUntitledSwarmTitle(el) {
    const txt = readShortTextNoReflow(el, 32).trim();
    return txt === 'Untitled swarm' || txt === '未命名 Swarm';
  }

  function isSwarmProtectedElement(el) {
    if (!el) return false;
    if (el.classList) {
      if (el.classList.contains('swarm-title')) {
        return !isUntitledSwarmTitle(el);
      }
      for (let i = 0; i < SWARM_PROTECTED_CLASSES.length; i++) {
        if (el.classList.contains(SWARM_PROTECTED_CLASSES[i])) return true;
      }
    }
    const tag = (el.tagName || '').toUpperCase();
    if ((tag === 'B' || tag === 'P') && el.parentElement && el.parentElement.classList && el.parentElement.classList.contains('o2-goal')) {
      return true;
    }
    return false;
  }

  const CODE_OR_LITERAL_TAGS = new Set([
    'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'MJX-CONTAINER'
  ]);
  const UI_MARKDOWN_CHROME_TESTIDS = new Set([
    'toast-notification', 'nux-card'
  ]);
  const PROTECTED_MARKDOWN_TESTIDS = new Set([
    'markdown-code-block-preview', 'automation-instructions-markdown'
  ]);

  function hasAncestorTestId(el, allowedSet) {
    let cur = el;
    while (cur && cur !== document.body) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid && allowedSet.has(tid)) return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function hasAttr(el, name) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (typeof el.hasAttribute === 'function') return el.hasAttribute(name);
    const val = el.getAttribute ? el.getAttribute(name) : null;
    return val !== null && val !== undefined;
  }

  function isProtectedMarkdownElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = el.getAttribute ? el.getAttribute('data-testid') : null;
    if (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) {
      return true;
    }
    if (hasAttr(el, 'data-markdown-root')) {
      return !hasAncestorTestId(el, UI_MARKDOWN_CHROME_TESTIDS);
    }
    return false;
  }

  // 受保护区强校验缓存（记录 { anchor, terminal }，命中时 O(1) 校验锚点依然受保护且包含当前节点，彻底杜绝 React 复用节点导致的永久缓存毒化）
  const skipTrueCache = new WeakMap();
  // 仅在单次同步扫描/批处理周期内有效的跳过结果与祖先上下文记忆化（扫描结束即销毁，杜绝跨 tick React 复用 DOM 导致的缓存毒化）
  let syncPassDepth = 0;
  let syncPassFalseCache = null;
  let syncPassSkipCache = null;
  let syncPassAncCache = null;
  let syncPassNonComposerSelfCache = null;
  let syncPassNonComposerTreeCache = null;

  function beginSyncPass() {
    if (syncPassDepth === 0) {
      syncPassFalseCache = new WeakMap();
      syncPassSkipCache = new WeakMap();
      syncPassAncCache = new WeakMap();
      syncPassNonComposerSelfCache = new WeakMap();
      syncPassNonComposerTreeCache = new WeakMap();
    }
    syncPassDepth++;
  }

  function endSyncPass() {
    if (syncPassDepth > 0) {
      syncPassDepth--;
      if (syncPassDepth === 0) {
        syncPassFalseCache = null;
        syncPassSkipCache = null;
        syncPassAncCache = null;
        syncPassNonComposerSelfCache = null;
        syncPassNonComposerTreeCache = null;
      }
    }
  }

  // 左侧项目栏系统内置分组白名单：官方 B3c 组件（project-header / button[data-project-card="true"]）
  // 除渲染真实用户项目外，还会复用于按状态（status-*）、按环境（location-*）、独立对话（standalone）及 Unknown Project；
  // 放行这些系统分组标题正常汉化，真实用户项目卡片与用户自定义分组（convgroup:*）则严格跳过。
  const SYSTEM_SIDEBAR_DROP_IDS = new Set([
    'all',
    'main-section-header',
    'pinned',
    'section-coordinator',
    'section-team-agents',
    'standalone'
  ]);
  const SYSTEM_PROJECT_HEADER_LABELS = new Set([
    'this computer', '本机', '此计算机', '这台电脑',
    'remote', '远程',
    'blocked', '已阻止',
    'needs input', '需要输入',
    'in progress', '进行中',
    'running', '运行中',
    'unread', '未读',
    'idle', '空闲',
    'standalone', '独立',
    'unknown project', '未知项目'
  ]);

  function isProjectHeaderElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    return (
      el.getAttribute('data-testid') === 'project-header' ||
      ((el.tagName || '').toUpperCase() === 'BUTTON' && el.getAttribute('data-project-card') === 'true')
    );
  }

  function findProjectHeaderElement(node) {
    let cur = node;
    while (cur && cur !== document.body) {
      if (isProjectHeaderElement(cur)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function isSystemGroupProjectHeader(headerEl) {
    if (!headerEl || headerEl.nodeType !== Node.ELEMENT_NODE || !headerEl.getAttribute) return false;
    let hasExplicitDropId = false;
    let cur = headerEl;
    while (cur && cur !== document.body) {
      const dropId = cur.getAttribute && cur.getAttribute('data-sidebar-section-drop-id');
      if (dropId) {
        if (
          SYSTEM_SIDEBAR_DROP_IDS.has(dropId) ||
          dropId.startsWith('status-') ||
          dropId.startsWith('location-')
        ) {
          return true;
        }
        hasExplicitDropId = true;
        break;
      }
      cur = cur.parentElement;
    }
    // 仅读取剥离图标后的纯文本（真实浏览器中零回流，避免 .google-symbols ligature 污染系统标题识别）
    const rawLabel = (
      headerEl.getAttribute('data-project-label') ||
      readElementLabelWithoutIcons(headerEl)
    ).trim().toLowerCase();
    if (rawLabel === 'unknown project' || rawLabel === '未知项目') {
      return true;
    }
    if (
      !hasExplicitDropId &&
      headerEl.getAttribute('data-project-icon') === 'custom' &&
      SYSTEM_PROJECT_HEADER_LABELS.has(rawLabel)
    ) {
      return true;
    }
    return false;
  }

  function isUserProjectHeader(el) {
    return isProjectHeaderElement(el) && !isSystemGroupProjectHeader(el);
  }

  const PROJECT_HEADER_MACHINE_WHITELIST = new Set([
    'this computer', 'this machine', 'local', 'cloud', 'remote',
    '本机', '本地', '云端', '远程', '此计算机', '这台电脑'
  ]);

  function isSystemProjectHeaderMachine(machineEl) {
    if (!machineEl || machineEl.nodeType !== Node.ELEMENT_NODE) return false;
    const raw = readElementTextNoReflow(machineEl).replace(/^[\s·•]+/, '').trim().toLowerCase();
    return Boolean(raw) && PROJECT_HEADER_MACHINE_WHITELIST.has(raw);
  }

  const SETTINGS_PROJECT_SECTION_HEADERS = new Set([
    'projects', '项目',
    'workspaces', '工作区'
  ]);
  const PROJECT_PLACEHOLDER_LABELS = new Set([
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const BREADCRUMB_PLACEHOLDER_LABELS = new Set([
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区',
    'new project', '新建项目',
    'new workspace', '新建工作区'
  ]);
  const PROJECT_SELECTOR_TRIGGER_FALLBACK_PLACEHOLDERS = new Set([
    'select project', '选择项目',
    'select workspace', '选择工作区',
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const PROJECT_SELECTOR_TRIGGER_ALL_PLACEHOLDERS = new Set([
    'select project', '选择项目',
    'select workspace', '选择工作区',
    'no project', '无项目',
    'new workspace', '新建工作区',
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const PROJECT_SELECTOR_ITEM_TESTIDS = new Set([
    'project-selector-item',
    'project-selector-clone-remote-item',
    'project-selector-clone-local-item',
    'project-selector-github-repo-item',
    'ssh-host-project-item'
  ]);
  const EDIT_PROJECT_NAME_ARIA_RE = /^(?:Edit\s+(?:project|workspace)\s+name|(?:编辑|修改)\s*(?:项目|工作区)\s*名称?)$/i;
  const PROJECT_BREADCRUMB_ARIA_RE = /^(?:(?:Project|Workspace)\s*:\s*|(?:项目|工作区)\s*[:：]\s*)/i;

  function getPreviousElementSibling(el) {
    if (!el) return null;
    if (el.previousElementSibling !== undefined) return el.previousElementSibling;
    const parent = el.parentElement;
    if (!parent || !parent.childNodes) return null;
    const idx = Array.prototype.indexOf.call(parent.childNodes, el);
    for (let i = idx - 1; i >= 0; i--) {
      if (parent.childNodes[i] && parent.childNodes[i].nodeType === Node.ELEMENT_NODE) {
        return parent.childNodes[i];
      }
    }
    return null;
  }

  function getNextElementSibling(el) {
    if (!el) return null;
    if (el.nextElementSibling !== undefined) return el.nextElementSibling;
    const parent = el.parentElement;
    if (!parent || !parent.childNodes) return null;
    const idx = Array.prototype.indexOf.call(parent.childNodes, el);
    if (idx < 0) return null;
    for (let i = idx + 1; i < parent.childNodes.length; i++) {
      if (parent.childNodes[i] && parent.childNodes[i].nodeType === Node.ELEMENT_NODE) {
        return parent.childNodes[i];
      }
    }
    return null;
  }

  function isProjectGlyphIconNode(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (hasAttr(el, 'data-project-glyph')) {
      return true;
    }
    // 对话悬浮卡片（b6 组件）：<span class="shrink-0 flex items-center"><svg|span.google-symbols data-project-glyph="folder|cloud"/></span>
    // 不依赖 textContent 为空，兼容 Ew 图标回退为 google-symbols 字体 ligature（如 "folder"/"cloud"）
    if ((el.tagName || '').toUpperCase() === 'SPAN' && el.childNodes && el.childNodes.length > 0) {
      let hasGlyphChild = false;
      for (let i = 0; i < el.childNodes.length; i++) {
        const ch = el.childNodes[i];
        if (!ch) continue;
        if (ch.nodeType === Node.TEXT_NODE) {
          if ((ch.nodeValue || '').trim()) return false;
        } else if (ch.nodeType === Node.ELEMENT_NODE) {
          if (hasAttr(ch, 'data-project-glyph')) {
            hasGlyphChild = true;
          } else {
            return false;
          }
        }
      }
      if (hasGlyphChild) return true;
    }
    return false;
  }

  function readElementTextNoReflow(el) {
    if (!el) return '';
    if (typeof el.textContent === 'string') return el.textContent;
    return el.innerText || '';
  }

  const SHORT_TEXT_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'MATH']);

  // 有界短文本读取：最多访问 24 个元素或收集 48 个字符即早退，跳过 SVG/STYLE/SCRIPT 子树并在跨元素拼接时保留空白分隔
  function readShortTextNoReflow(el, maxLen = 48) {
    if (!el) return '';
    if (!el.childNodes || el.childNodes.length === 0) {
      return readElementTextNoReflow(el);
    }
    let acc = '';
    let prevTextParent = null;
    const stack = [el];
    let visited = 0;
    while (stack.length > 0) {
      const cur = stack.pop();
      if (!cur) continue;
      if (cur.nodeType === Node.TEXT_NODE) {
        const raw = cur.nodeValue;
        if (raw) {
          const normalized = acc.length === 0 ? raw.replace(/^\s+/, '') : raw;
          if (normalized) {
            if (
              acc.length > 0 &&
              cur.parentElement !== prevTextParent &&
              !/\s$/.test(acc) &&
              !/^\s/.test(normalized)
            ) {
              acc += ' ';
            }
            acc += normalized;
            prevTextParent = cur.parentElement || null;
            if (acc.length > maxLen) return acc;
          }
        }
      } else if (cur.nodeType === Node.ELEMENT_NODE && cur.childNodes) {
        const tag = (cur.tagName || '').toUpperCase();
        if (cur !== el && SHORT_TEXT_SKIP_TAGS.has(tag)) continue;
        if (++visited > 24) return acc + '\uFFFF';
        for (let i = cur.childNodes.length - 1; i >= 0; i--) {
          stack.push(cur.childNodes[i]);
        }
      }
    }
    return acc;
  }

  function isProjectGlyphLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    // 保护回退为 google-symbols 字体图标的 [data-project-glyph] 与图标 [data-project-icon] 节点自身（避免 ligature 如 "folder"/"cloud" 被译为汉字破坏图标）
    if (hasAttr(cur, 'data-project-glyph')) {
      return true;
    }
    if (
      !isProjectHeaderElement(cur) &&
      hasAttr(cur, 'data-project-icon') &&
      cur.classList &&
      (cur.classList.contains('google-symbols') || cur.classList.contains('material-symbols-outlined'))
    ) {
      return true;
    }
    if ((cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    if (!isProjectGlyphIconNode(prev)) return false;
    const rawLabel = readElementTextNoReflow(cur).trim().toLowerCase();
    return !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 对话悬浮卡片 / 侧边栏对话副标题 / 搜索结果中紧随 [data-project-glyph] 的项目名 <span>
  function isProjectGlyphLabelElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isProjectGlyphLabelSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isSettingsSectionHeading(el, allowedTitles) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    let headingEl = null;
    if ((el.tagName || '').toUpperCase() === 'H2') {
      headingEl = el;
    } else if (el.childNodes) {
      // 仅检查直接子节点 <h2>，避免 querySelector 误穿透任意无关大容器内部
      for (let i = 0; i < el.childNodes.length; i++) {
        const ch = el.childNodes[i];
        if (ch && ch.nodeType === Node.ELEMENT_NODE && (ch.tagName || '').toUpperCase() === 'H2') {
          headingEl = ch;
          break;
        }
      }
    }
    if (!headingEl) return false;
    const text = readElementTextNoReflow(headingEl).trim().toLowerCase();
    return allowedTitles.has(text);
  }

  function isSettingsNavButton(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    if ((el.tagName || '').toUpperCase() !== 'BUTTON') return false;
    return (el.getAttribute('data-testid') || '').startsWith('settings-nav-item-');
  }

  // 判定单个 settings-nav-item-* 按钮是否属于 Projects / Workspaces 分组：
  // 1) 兼容窄屏设置列表（sXb）：无 settings-sidebar 容器，<h2>Workspaces</h2> 与多个 settings-nav-item-* 同级平铺
  // 2) 兼容桌面设置侧栏（settings-sidebar）：保留顶部 Settings 下官方 Developer、Show All、Not in Project 及底部 Provide Feedback 正常汉化
  function isSettingsProjectNavButton(navBtn) {
    if (!isSettingsNavButton(navBtn)) return false;
    const rawLabel = readElementLabelWithoutIcons(navBtn).trim().toLowerCase();
    if (PROJECT_PLACEHOLDER_LABELS.has(rawLabel)) return false;

    // 窄屏平铺模式：向前仅跨越同类 settings-nav-item-* 按钮，遇到 <h2> 容器即判定，遇其他隔断元素立即停止
    let flatPrev = getPreviousElementSibling(navBtn);
    while (flatPrev && isSettingsNavButton(flatPrev)) {
      flatPrev = getPreviousElementSibling(flatPrev);
    }
    if (isSettingsSectionHeading(flatPrev, SETTINGS_PROJECT_SECTION_HEADERS)) {
      return true;
    }

    // 桌面端侧边栏模式：先定位外层 settings-sidebar（优先原生 closest），再最多上溯 4 层检查紧邻前兄弟是否为 Projects/Workspaces 标题
    const sidebar = navBtn.closest
      ? navBtn.closest('[data-testid="settings-sidebar"]')
      : (function findSettingsSidebar(node) {
          let c = node;
          while (c && c !== document.body) {
            if (c.nodeType === Node.ELEMENT_NODE && c.getAttribute && c.getAttribute('data-testid') === 'settings-sidebar') {
              return c;
            }
            c = c.parentElement;
          }
          return null;
        })(navBtn);
    if (!sidebar) return false;

    let listNode = navBtn.parentElement;
    let depth = 0;
    while (listNode && listNode !== sidebar && depth < 4) {
      const prev = getPreviousElementSibling(listNode);
      if (isSettingsSectionHeading(prev, SETTINGS_PROJECT_SECTION_HEADERS)) {
        return true;
      }
      listNode = listNode.parentElement;
      depth++;
    }
    return false;
  }

  // O(1) 常数深度查找最近 settings-nav-item-* 按钮（最多 4 层），彻底避免全页面节点爬树到 document.body
  function isSettingsProjectNavItem(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (isSettingsNavButton(cur)) {
        return isSettingsProjectNavButton(cur);
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isSettingsProjectTitleSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const next = getNextElementSibling(cur);
    if (!next || (next.tagName || '').toUpperCase() !== 'BUTTON' || !next.getAttribute) {
      return false;
    }
    const aria = (next.getAttribute('aria-label') || '').trim();
    if (!EDIT_PROJECT_NAME_ARIA_RE.test(aria)) return false;
    const rawLabel = readElementTextNoReflow(cur).trim().toLowerCase();
    return !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 设置页右侧项目详情大标题（紧邻 aria-label="Edit project name" / "Edit workspace name" 编辑按钮）
  function isSettingsProjectTitleElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isSettingsProjectTitleSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isProjectBreadcrumbSegmentSelf(seg) {
    if (!seg || seg.nodeType !== Node.ELEMENT_NODE || !seg.getAttribute) return false;
    if (seg.getAttribute('data-testid') !== 'breadcrumb-segment') return false;
    const aria = (seg.getAttribute('aria-label') || '').trim();
    if (!PROJECT_BREADCRUMB_ARIA_RE.test(aria)) return false;
    const rawLabel = readElementLabelWithoutIcons(seg).trim().toLowerCase();
    return !BREADCRUMB_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 对话顶部面包屑中的项目名段（优先原生 closest 快速剪枝，兼容无 closest 环境最多上溯 5 层）
  function isProjectBreadcrumbSegment(el) {
    if (!el) return false;
    if (el.closest) {
      const seg = el.closest('[data-testid="breadcrumb-segment"]');
      return seg ? isProjectBreadcrumbSegmentSelf(seg) : false;
    }
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 5) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute && cur.getAttribute('data-testid') === 'breadcrumb-segment') {
        return isProjectBreadcrumbSegmentSelf(cur);
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isFontIconElement(el) {
    return Boolean(
      el &&
      el.nodeType === Node.ELEMENT_NODE &&
      el.classList &&
      (el.classList.contains('google-symbols') || el.classList.contains('material-symbols-outlined'))
    );
  }

  function isIconOrBadgeElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'MATH') {
      return true;
    }
    if (
      hasAttr(el, 'data-project-icon') ||
      hasAttr(el, 'data-project-glyph') ||
      hasAttr(el, 'data-icon')
    ) {
      return true;
    }
    if (el.getAttribute) {
      const tid = el.getAttribute('data-testid');
      if (tid === 'menu-item-check' || tid === 'project-selector-trigger-badge' || tid === 'project-selector-item-badge') {
        return true;
      }
    }
    if (el.classList && (el.classList.contains('google-symbols') || el.classList.contains('material-symbols-outlined'))) {
      return true;
    }
    return false;
  }

  function hasDescendantProjectIcon(rootEl) {
    if (!rootEl || !rootEl.childNodes) return false;
    const stack = [rootEl];
    let visited = 0;
    while (stack.length > 0 && visited < 16) {
      const cur = stack.pop();
      if (!cur || cur.nodeType !== Node.ELEMENT_NODE) continue;
      visited++;
      if (cur !== rootEl && hasAttr(cur, 'data-project-icon')) return true;
      if (cur.childNodes) {
        for (let i = cur.childNodes.length - 1; i >= 0; i--) {
          if (cur.childNodes[i] && cur.childNodes[i].nodeType === Node.ELEMENT_NODE) {
            stack.push(cur.childNodes[i]);
          }
        }
      }
    }
    return false;
  }

  function readElementLabelWithoutIcons(rootEl) {
    if (!rootEl) return '';
    if (!rootEl.childNodes || rootEl.childNodes.length === 0) {
      return readElementTextNoReflow(rootEl);
    }
    let acc = '';
    const stack = [rootEl];
    let visited = 0;
    while (stack.length > 0 && visited < 24) {
      const cur = stack.pop();
      if (!cur) continue;
      if (cur.nodeType === Node.TEXT_NODE) {
        if (cur.nodeValue) acc += cur.nodeValue;
      } else if (cur.nodeType === Node.ELEMENT_NODE) {
        if (cur !== rootEl && isIconOrBadgeElement(cur)) continue;
        visited++;
        if (cur.childNodes) {
          for (let i = cur.childNodes.length - 1; i >= 0; i--) {
            stack.push(cur.childNodes[i]);
          }
        }
      }
    }
    return acc;
  }

  function isProjectSelectorTriggerSelf(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    if (el.getAttribute('data-testid') !== 'project-selector-trigger') return false;
    const rawLabel = readElementLabelWithoutIcons(el).trim().toLowerCase();
    if (!rawLabel) return false;
    if (hasDescendantProjectIcon(el)) {
      return !PROJECT_SELECTOR_TRIGGER_FALLBACK_PLACEHOLDERS.has(rawLabel);
    }
    return !PROJECT_SELECTOR_TRIGGER_ALL_PLACEHOLDERS.has(rawLabel);
  }

  function findProjectSelectorItemAncestor(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid && PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
          return { item: cur, testId: tid, depth };
        }
        // 绝不误伤下拉项右侧悬停设置按钮（如 Project Settings）
        if ((cur.tagName || '').toUpperCase() === 'BUTTON' && tid === 'project-selector-item-settings') {
          return null;
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  function hasDirectButtonOrCheckChild(el) {
    if (!el || !el.childNodes) return false;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (!ch || ch.nodeType !== Node.ELEMENT_NODE) continue;
      if ((ch.tagName || '').toUpperCase() === 'BUTTON') return true;
      if (ch.getAttribute && ch.getAttribute('data-testid') === 'menu-item-check') return true;
    }
    return false;
  }

  function isMultiRowFlexColContainer(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.classList && el.classList.contains('flex-col')) return true;
    if (!el.childNodes) return false;
    let spanChildren = 0;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (ch && ch.nodeType === Node.ELEMENT_NODE && (ch.tagName || '').toUpperCase() === 'SPAN') {
        spanChildren++;
        if (spanChildren >= 2) return true;
      }
    }
    return false;
  }

  // 项目选择器下拉列表项与克隆子菜单项中的项目名 <span>：
  // 精准保护项目名与 title，同时保留右侧设置按钮（Project Settings）与克隆副标题（Clone locally / Open in Remote / Cloning locally…）正常汉化
  function isProjectSelectorItemLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    if (isIconOrBadgeElement(cur)) return false;
    if (cur.classList && cur.classList.contains('ml-auto')) return false;
    const info = findProjectSelectorItemAncestor(cur.parentElement);
    if (!info) return false;

    if (info.testId === 'project-selector-item') {
      if (info.depth !== 0 || hasDirectButtonOrCheckChild(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }

    // project-selector-clone-remote-item / project-selector-clone-local-item
    if (info.depth === 0) {
      if (hasDirectButtonOrCheckChild(cur) || isMultiRowFlexColContainer(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    if (info.depth === 1) {
      const parent = cur.parentElement;
      if (!parent || (parent.classList && parent.classList.contains('ml-auto'))) return false;
      if (getPreviousElementSibling(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    if (info.depth === 2) {
      const slot = cur.parentElement;
      const container = slot && slot.parentElement;
      if (!slot || !container || (container.classList && container.classList.contains('ml-auto'))) return false;
      if (getPreviousElementSibling(slot)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    return false;
  }

  function isProjectSelectorItemLabelElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isProjectSelectorItemLabelSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isConversationProjectMenuItemSelf(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    const tid = el.getAttribute('data-testid') || '';
    if (!tid.startsWith('conversation-project-')) return false;
    const rawLabel = readElementLabelWithoutIcons(el).trim().toLowerCase();
    return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 单次有界上溯（最多 6 层）合并判定项目选择器触发器、下拉列表项与移动对话项目菜单，避免在普通长对话节点上重复三次爬树
  function isProtectedSelectorOrMenuProjectElement(el) {
    let cur = el;
    let depth = 0;
    let hitSettingsBtn = false;
    while (cur && cur !== document.body && depth < 6) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid) {
          if (depth < 4 && tid === 'project-selector-trigger') {
            return isProjectSelectorTriggerSelf(cur);
          }
          if (depth < 4 && tid.startsWith('conversation-project-')) {
            return isConversationProjectMenuItemSelf(cur);
          }
          if ((cur.tagName || '').toUpperCase() === 'BUTTON' && tid === 'project-selector-item-settings') {
            hitSettingsBtn = true;
          }
          if (!hitSettingsBtn && PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
            return isProjectSelectorItemLabelElement(el);
          }
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  const FILE_PATH_BREADCRUMB_NAV_LABELS = new Set([
    'file path breadcrumbs',
    '文件路径面包屑',
    '文件路径面包屑导航'
  ]);
  const FOLDER_SVG_PATH_PREFIXES = [
    'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H391.92l80,80H787.69',
    'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H362q14.46,0 27.81,5.62'
  ];
  const DESCRIPTION_SVG_PATH_PREFIX = 'M330-250H630v-60H330v60Zm0-160H630v-60H330v60ZM252.31-100';
  const REMOTE_OR_FILE_URI_RE = /^(?:file|vscode-remote):\/\//i;
  const ABS_FS_PATH_RE = /^(?:\/|[a-zA-Z]:[\\/]|\\\\)/;
  const BRAIN_ARTIFACT_URI_RE = /\/(?:jetski|antigravity)(?:-[^/]+)?\/brain\/(?!.*\/(?:scratch|\.system_generated|\.tempmediaStorage|browser_sandbox|\.git|\.jj)(?:\/|$))/i;

  function getFirstElementChild(el) {
    if (!el) return null;
    if (el.firstElementChild !== undefined) return el.firstElementChild;
    if (!el.childNodes) return null;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (ch && ch.nodeType === Node.ELEMENT_NODE) return ch;
    }
    return null;
  }

  function getOnlyElementChild(el) {
    if (!el || !el.childNodes) return null;
    let found = null;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (!ch) continue;
      if (ch.nodeType === Node.TEXT_NODE) {
        if ((ch.nodeValue || '').trim()) return null;
      } else if (ch.nodeType === Node.ELEMENT_NODE) {
        if (found) return null;
        found = ch;
      }
    }
    return found;
  }

  function getMaterialFileOrFolderSvgKind(el, requireStroke1, requireSize16) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'SVG') {
      return null;
    }
    if (requireStroke1 && (!el.classList || !el.classList.contains('stroke-1'))) {
      return null;
    }
    if (requireSize16 && (!el.getAttribute || el.getAttribute('width') !== '16' || el.getAttribute('height') !== '16')) {
      return null;
    }
    const pathEl = getOnlyElementChild(el);
    if (!pathEl || (pathEl.tagName || '').toUpperCase() !== 'PATH' || !pathEl.getAttribute) {
      return null;
    }
    const d = pathEl.getAttribute('d') || '';
    for (let i = 0; i < FOLDER_SVG_PATH_PREFIXES.length; i++) {
      if (d.startsWith(FOLDER_SVG_PATH_PREFIXES[i])) return 'folder';
    }
    if (d.startsWith(DESCRIPTION_SVG_PATH_PREFIX)) return 'description';
    return null;
  }

  function isJJThemedImgDiv(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!el.classList || !el.classList.contains('flex') || !el.classList.contains('shrink-0')) {
      return false;
    }
    const img = getOnlyElementChild(el);
    if (!img || (img.tagName || '').toUpperCase() !== 'IMG' || !img.getAttribute) {
      return false;
    }
    const src = img.getAttribute('src') || '';
    if (!src) return false;
    const isKnownGoogleIpynb = src.includes('googlesymbols/ipy_notebook/');
    const isDefaultSymbols = src.includes('/symbols-icons/');
    const hasDraggableFalse = (el.getAttribute && el.getAttribute('draggable') === 'false') || img.getAttribute('draggable') === 'false';
    if (!hasDraggableFalse && !isDefaultSymbols && !isKnownGoogleIpynb) {
      return false;
    }
    const has16x16 = img.getAttribute('width') === '16' && img.getAttribute('height') === '16';
    return has16x16 || isDefaultSymbols || isKnownGoogleIpynb;
  }

  function isJJFileIconElement(el) {
    return isJJThemedImgDiv(el) || getMaterialFileOrFolderSvgKind(el, true, true) !== null;
  }

  function isAzBareFileImg(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'IMG' || !el.getAttribute) {
      return false;
    }
    return el.getAttribute('draggable') === 'false' && el.getAttribute('alt') === '';
  }

  function isNtbTruncatedPathDiv(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    return Boolean(
      (el.classList && el.classList.contains('overflow-hidden') && el.classList.contains('whitespace-nowrap')) ||
      (el.style && el.style.direction === 'rtl')
    );
  }

  // 1) 文件树节点名称（Vbd：侧栏文件树、吸顶目录行、面包屑选择器弹窗）：仅跳过紧邻 file-tree-node-icon 后的 .whitespace-nowrap.truncate <div>
  function isFileTreeNodeLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('whitespace-nowrap') || !cur.classList.contains('truncate')) {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    return Boolean(prev && prev.getAttribute && prev.getAttribute('data-testid') === 'file-tree-node-icon');
  }

  // 2) 目录视图（npd directoryView）条目名称：紧随 <div class="shrink-0 h-4 w-4 ..."><JJ/></div> 后的 .whitespace-nowrap.truncate <div>
  function isDirectoryViewItemLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('whitespace-nowrap') || !cur.classList.contains('truncate')) {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    if (!prev || !prev.classList || !prev.classList.contains('shrink-0') || !prev.classList.contains('h-4') || !prev.classList.contains('w-4')) {
      return false;
    }
    return isJJFileIconElement(getOnlyElementChild(prev));
  }

  function isFilePathBreadcrumbNav(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'NAV' || !el.getAttribute) {
      return false;
    }
    const aria = (el.getAttribute('aria-label') || '').trim().toLowerCase();
    return FILE_PATH_BREADCRUMB_NAV_LABELS.has(aria);
  }

  // 3) 文件路径面包屑段（dcd/ccd：<nav aria-label="File path breadcrumbs"> 内带 data-uri 的段容器）
  function isFilePathBreadcrumbSegmentSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || !hasAttr(cur, 'data-uri')) {
      return false;
    }
    let anc = cur.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < 4) {
      if (isFilePathBreadcrumbNav(anc)) return true;
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  // 4) FileTitle（E2）中的真实文件名与相对目录路径（<Ntb>）：严格区分 <JJ> 与 <AZ>/dA(stroke-[1.5])，放行 Fcd 产物 overrideLabel；无 data-file-uri 的裸 file-title-name 同样保护
  function isFileTitlePathOrNameSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }
    const tag = (cur.tagName || '').toUpperCase();
    if (!cur.parentElement || !hasAttr(cur.parentElement, 'data-file-uri')) {
      return tag === 'SPAN' && Boolean(cur.getAttribute && cur.getAttribute('data-testid') === 'file-title-name');
    }
    if (tag === 'DIV') {
      if (!isNtbTruncatedPathDiv(cur)) return false;
      const prev = getPreviousElementSibling(cur);
      return Boolean(prev && prev.getAttribute && prev.getAttribute('data-testid') === 'file-title-name');
    }
    if (tag === 'SPAN' && cur.getAttribute && cur.getAttribute('data-testid') === 'file-title-name') {
      return isJJFileIconElement(getPreviousElementSibling(cur));
    }
    return false;
  }

  // 5) 侧栏顶部标签页（wtd/Gsd）：仅保护 file__ / directory__ 前缀标签按钮，放行 overview/fileExplorer/review/terminal/artifact__
  function isFileOrDirectoryTabButtonSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'BUTTON' || !cur.getAttribute) {
      return false;
    }
    const tabId = cur.getAttribute('data-tab-id') || '';
    return tabId.startsWith('file__') || tabId.startsWith('directory__');
  }

  // 6) 回滚确认弹窗文件列表（xhd .group/file-summary）：仅跳过 <JJ> 旁第一个文件名 <span>，保留 Create/Delete/Modified 与 View Diff 汉化
  function isRevertFileSummaryNameSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const parent = cur.parentElement;
    if (
      !parent ||
      (parent.tagName || '').toUpperCase() !== 'SPAN' ||
      !parent.classList ||
      !parent.classList.contains('flex') ||
      !parent.classList.contains('items-baseline')
    ) {
      return false;
    }
    if (getFirstElementChild(parent) !== cur) return false;
    if (!isJJFileIconElement(getPreviousElementSibling(parent))) return false;
    const row = parent.parentElement && parent.parentElement.parentElement;
    return Boolean(row && row.classList && row.classList.contains('group/file-summary'));
  }

  // 7) FastPick（GNc）中的文件搜索（cNc/$Lc）与文件夹选择器（TNc）：严格区分 XLc 产物（<MB><svg>）与 $Mc 命令
  function isFastPickFileOrFolderContentSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('flex-col')) return false;
    const itemEl = cur.parentElement && cur.parentElement.parentElement;
    if (!itemEl || !itemEl.getAttribute) return false;
    const tid = itemEl.getAttribute('data-testid') || '';
    if (!tid.startsWith('fastpick-item-')) return false;
    const itemId = itemEl.getAttribute('data-item-id') || '';
    const prevIcon = getPreviousElementSibling(cur);
    if (!prevIcon) return false;
    if (REMOTE_OR_FILE_URI_RE.test(itemId) && isAzBareFileImg(prevIcon)) {
      return true;
    }
    if (ABS_FS_PATH_RE.test(itemId) && getMaterialFileOrFolderSvgKind(prevIcon, false, true) !== null) {
      return true;
    }
    return false;
  }

  function extractInlinePillIconElement(pillEl) {
    const first = getFirstElementChild(pillEl);
    if (!first || (first.tagName || '').toUpperCase() !== 'SPAN') return null;
    const direct = getOnlyElementChild(first);
    if (direct) {
      if (isJJThemedImgDiv(direct) || getMaterialFileOrFolderSvgKind(direct, true, true) !== null) {
        return direct;
      }
      if ((direct.tagName || '').toUpperCase() === 'SPAN') {
        const nested = getOnlyElementChild(direct);
        if (nested) return nested;
      }
    }
    const innerIconSpan = getFirstElementChild(first);
    if (
      innerIconSpan &&
      (innerIconSpan.tagName || '').toUpperCase() === 'SPAN' &&
      innerIconSpan.classList &&
      innerIconSpan.classList.contains('inline-block')
    ) {
      return getOnlyElementChild(innerIconSpan);
    }
    return null;
  }

  // 8) 行内文件/目录胶囊（UK/ixb）：保护本地文件与目录胶囊，放行 brain 产物（Implementation Plan）与 Task Log/外链
  function isLocalFileOrDirectoryInlinePillSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || !hasAttr(cur, 'data-uri') || !cur.getAttribute) {
      return false;
    }
    if (cur.getAttribute('data-quotable-inline') !== 'true') return false;
    const uri = (cur.getAttribute('data-uri') || '').trim();
    if (!uri || /^https?:\/\//i.test(uri)) return false;
    const iconEl = extractInlinePillIconElement(cur);
    if (!iconEl) return false;
    if (isJJThemedImgDiv(iconEl)) return true;
    const svgKind = getMaterialFileOrFolderSvgKind(iconEl, true, true);
    if (svgKind === 'folder') return true;
    if (svgKind === 'description') return !BRAIN_ARTIFACT_URI_RE.test(uri);
    return false;
  }

  // 9) 工作区信任弹窗目录列表（VKc）
  function isWorkspaceTrustFolderSelf(cur) {
    return Boolean(cur && cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute && cur.getAttribute('data-testid') === 'workspace-trust-folder');
  }

  // 10) 终端当前工作目录与动态程序标题（v2.38 terminal-cwd-*、running-row <Ntb>、v2.39 bottom-terminal-panel-* / aux-terminal-row-* / .agy-aux-tab-title）
  const TERMINAL_FALLBACK_TITLE_RE = /^(?:Terminal(?:\s*\(\d+\))?|终端(?:\s*[（(]\d+[）)])?)$/;
  const WORKTREE_LABEL_WHITELIST = new Set([
    'local', '本地',
    'new worktree', '新建工作树', '新工作树',
    'unknown worktree', '未知工作树'
  ]);
  const FORK_PARENT_PREFIXES = new Set(['Forked from', '派生自', '分叉自', '分支来源']);
  const FORK_PARENT_WHITELIST = new Set([
    'original conversation', '原对话', '原始对话',
    'deleted conversation', '已删除的对话'
  ]);
  const V239_PROTECTED_USER_TESTIDS = new Set([
    'comment-card-text',
    'pill-comment-anchor-text',
    'conversation-group-header',
    'branch-option',
    'branch-pill-label',
    'branch-repo-label',
    'jj-previous-worktree-option',
    'diff-view-mode-detail',
    'agent-remote-session-search-result',
    'mobile-deployment-name'
  ]);
  const MODEL_SELECTOR_LABEL_WHITELIST = new Set([
    'default (gemini pro)', '默认（gemini pro）'
  ]);
  const COORDINATOR_LABEL_WHITELIST = new Set([
    'coordinator', '协调器'
  ]);
  const QUEUED_PLACEHOLDER_RE = /^(?:Empty message|空消息|\d+\s+(?:comments?|条?评论)|Rewind(?:\s+to\s+before\b.*)?|回退.*)$/i;

  function readDirectSingleText(el) {
    if (!el || !el.childNodes || el.childNodes.length !== 1) return '';
    const first = el.childNodes[0];
    return first && first.nodeType === Node.TEXT_NODE ? (first.nodeValue || '') : '';
  }

  const BUILTIN_AUX_TAB_NAMES = new Set([
    'files', '文件', 'review', '审核', 'overview', '概览', 'changes', '变更',
    'browser', '浏览器', 'preview', '预览', 'computer', '桌面控制', 'swarm',
    'artifacts', '产物', 'console', '控制台', 'output', '输出', 'problems', '问题',
    'new tab', '新标签页', 'side question', '侧边提问', 'virtual file viewer', '虚拟文件查看器'
  ]);

  function isTerminalCwdSelf(cur, preTid, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid) {
      if (tid.startsWith('terminal-cwd-')) {
        return true;
      }
      if (
        tid.startsWith('bottom-terminal-panel-row-') ||
        tid === 'bottom-terminal-panel-active-shell' ||
        tid.startsWith('aux-terminal-row-')
      ) {
        const txt = readElementLabelWithoutIcons(cur).trim();
        return Boolean(txt) && !TERMINAL_FALLBACK_TITLE_RE.test(txt);
      }
    }
    if (cur.classList && cur.classList.contains('agy-aux-tab-title')) {
      const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
      if (!txt || TERMINAL_FALLBACK_TITLE_RE.test(txt)) return false;
      return !BUILTIN_AUX_TAB_NAMES.has(txt.toLowerCase());
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_RUNNING_ROW) !== 0) && isNtbTruncatedPathDiv(cur)) {
      const row = cur.parentElement && cur.parentElement.parentElement;
      return Boolean(row && row.getAttribute && row.getAttribute('data-testid') === 'running-row');
    }
    return false;
  }

  // 11) v2.39.0 新增用户内容防误译（HTML 产物评论卡片与划词锚点、自定义会话分组、分支/工作树、Fork 原对话标题、Diff 对应轮次原始提问、远程搜索高亮片段）
  function isProtectedV239UserContentSelf(cur, preTid, preTag) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid) {
      if (V239_PROTECTED_USER_TESTIDS.has(tid)) {
        return true;
      }
      if (tid === 'jj-worktree-selector-label') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !WORKTREE_LABEL_WHITELIST.has(txt);
      }
    }
    // 仅对直接紧邻单文本标题节点（DIV / BUTTON）零开销直读 firstChild.nodeValue，严禁在热路径调用 textContent
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    if (tag === 'DIV' || tag === 'BUTTON') {
      const prev = getPreviousElementSibling(cur);
      if (prev && prev.nodeType === Node.ELEMENT_NODE) {
        const prevTxt = readDirectSingleText(prev).trim();
        if (prevTxt) {
          if (tag === 'DIV' && (prevTxt === 'For Turn' || prevTxt === '对应轮次' || prevTxt === '按轮次')) {
            return true;
          }
          // Fork 横幅 "Forked from" 紧邻的父对话标题按钮（放行通用占位文案）
          if (tag === 'BUTTON' && FORK_PARENT_PREFIXES.has(prevTxt)) {
            const btnTxt = readElementLabelWithoutIcons(cur).trim().toLowerCase();
            return Boolean(btnTxt) && !FORK_PARENT_WHITELIST.has(btnTxt);
          }
        }
      }
    }
    return false;
  }

  // 12) v2.40.0 新增用户内容与动态名称防误译（模型基名/自定义模型名、更新确认弹窗活跃对话标题、项目邀请名/身份、回退步骤摘要、拖拽/排队消息正文、协调器/侧栏智能体名称）
  function hasAncestorTestIdWithin(el, matcher, maxHops) {
    let anc = el && el.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < maxHops) {
      if (anc.getAttribute) {
        const atid = anc.getAttribute('data-testid') || '';
        if (atid && matcher(atid, anc)) return true;
      }
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  function hasAncestorAttrWithin(el, attrName, maxHops) {
    let anc = el && el.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < maxHops) {
      if (hasAttr(anc, attrName)) return true;
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  // 单周期祖先特征位图（用于 O(1) 剪枝所有嵌套 hasAncestorTestIdWithin / closest 爬树，零行为变化）
  const ANC_BIT_UPDATE_MODAL = 1 << 0;
  const ANC_BIT_MODEL_CUSTOM = 1 << 1;
  const ANC_BIT_QUEUED_MSG = 1 << 2;
  const ANC_BIT_REWIND_STEP = 1 << 3;
  const ANC_BIT_PROJECT_INVITE = 1 << 4;
  const ANC_BIT_AGENTS_SHOW = 1 << 5;
  const ANC_BIT_AGENT_ROW = 1 << 6;
  const ANC_BIT_CONVO_ROW = 1 << 7;
  const ANC_BIT_CONNECTOR_ROW = 1 << 8;
  const ANC_BIT_AGENT_THREAD = 1 << 9;
  const ANC_BIT_PERM_CMD = 1 << 10;
  const ANC_BIT_MCP_STORE = 1 << 11;
  const ANC_BIT_MCP_SERVER = 1 << 12;
  const ANC_BIT_BREADCRUMB = 1 << 13;
  const ANC_BIT_PROJ_SELECTOR = 1 << 14;
  const ANC_BIT_FILE_URI = 1 << 15;
  const ANC_BIT_FILE_BREADCRUMB_NAV = 1 << 16;
  const ANC_BIT_RUNNING_ROW = 1 << 17;
  const ANC_BIT_FASTPICK = 1 << 18;
  const ANC_BIT_REVERT_SUMMARY = 1 << 19;
  const ANC_BIT_NO_PREVIEW = 1 << 20;

  function isProtectedV240UserContentSelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');

    if (tid) {
      // 1) 模型选择器模型基名（放行 "Default (Gemini Pro)" 等官方带括号说明项）与自定义模型名
      if (tid === 'model-selector-row-label-text') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !MODEL_SELECTOR_LABEL_WHITELIST.has(txt);
      }
      if (
        tid === 'model-selector-row-label' &&
        (ancMask === undefined || (ancMask & ANC_BIT_MODEL_CUSTOM) !== 0) &&
        hasAncestorTestIdWithin(cur, t => t === 'model-selector-custom-item', 2)
      ) {
        return true;
      }
      // 3) 协调器菜单显示项（放行兜底文案 "Coordinator"）
      if (tid === 'coordinators-show-item') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !COORDINATOR_LABEL_WHITELIST.has(txt);
      }
    }

    // 2) 更新确认弹窗中正在进行的对话标题列表 <ul><li>{g.title}</li></ul>（含 dH Modal 多层容器，实际深度 7 层）
    if (
      tag === 'LI' &&
      (ancMask === undefined || (ancMask & ANC_BIT_UPDATE_MODAL) !== 0) &&
      cur.parentElement &&
      (cur.parentElement.tagName || '').toUpperCase() === 'UL'
    ) {
      if (hasAncestorTestIdWithin(cur, t => t === 'update-confirm-modal', 10)) {
        return true;
      }
    }

    // 4) 排队消息剪裁容器与拖拽浮层正文（仅放行 Empty message / N comments / Rewind 与操作栏）
    if (hasAttr(cur, 'data-queued-text-clip')) {
      return true;
    }
    if (ancMask === undefined || (ancMask & ANC_BIT_QUEUED_MSG) !== 0) {
      if (tag === 'DIV' && cur.parentElement && cur.parentElement.getAttribute && cur.parentElement.getAttribute('data-testid') === 'queued-message-drag-overlay') {
        return !hasAttr(cur, 'data-no-drag') && tid !== 'queued-decorators';
      }
      if (
        tag === 'DIV' &&
        ((cur.classList && cur.classList.contains('line-clamp-2')) || (cur.getAttribute && cur.getAttribute('data-quotable') === 'true'))
      ) {
        if (hasAncestorAttrWithin(cur, 'data-queued-msg-id', 4) || hasAncestorTestIdWithin(cur, t => t === 'queued-message-drag-overlay', 3)) {
          return true;
        }
      }
      if (tag === 'SPAN' && cur.classList && cur.classList.contains('line-clamp-2')) {
        if (cur.parentElement && cur.parentElement.getAttribute && cur.parentElement.getAttribute('data-testid') === 'queued-message-drag-overlay') {
          const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
          return Boolean(txt) && !QUEUED_PLACEHOLDER_RE.test(txt);
        }
      }
    }

    if (
      tag === 'SPAN' &&
      cur.classList &&
      cur.classList.contains('truncate') &&
      (ancMask === undefined || (ancMask & (ANC_BIT_REWIND_STEP | ANC_BIT_PROJECT_INVITE | ANC_BIT_AGENTS_SHOW | ANC_BIT_AGENT_ROW)) !== 0)
    ) {
      // 5) 回退步骤中的用户消息摘要 <span class="truncate" title={a}>{a}</span>（同时保护其 title 属性）
      if ((ancMask === undefined || (ancMask & ANC_BIT_REWIND_STEP) !== 0) && hasAncestorTestIdWithin(cur, t => t === 'rewind-request-step', 4)) {
        const prev = getPreviousElementSibling(cur);
        const prevTxt = prev ? readDirectSingleText(prev).trim() : '';
        if (prevTxt === 'Rewind to before' || prevTxt === '回退至此前' || prevTxt === '回溯到以下消息之前：' || hasAttr(cur, 'title')) {
          return true;
        }
      }
      // 6) 项目邀请列表中的项目名（font-medium）与执行身份（font-mono），放行 Admin/Member 与 Invited by @
      if (
        (ancMask === undefined || (ancMask & ANC_BIT_PROJECT_INVITE) !== 0) &&
        (cur.classList.contains('font-medium') || cur.classList.contains('font-mono')) &&
        hasAncestorTestIdWithin(cur, t => t === 'project-invites-list' || t.startsWith('project-invite-row-'), 6)
      ) {
        return true;
      }
      // 7) 侧栏智能体菜单中的智能体名称与身份（放行同级 Non-admin 徽章）
      if ((ancMask === undefined || (ancMask & ANC_BIT_AGENTS_SHOW) !== 0) && hasAncestorTestIdWithin(cur, t => t === 'sidebar-agents-show-item', 4)) {
        return true;
      }
      // 8) 侧栏智能体行中的智能体名称（放行 provisioning-status / shared-icon / trailing / status-dot）
      if (
        (ancMask === undefined || (ancMask & ANC_BIT_AGENT_ROW) !== 0) &&
        tid !== 'sidebar-agent-row-provisioning-status' &&
        hasAncestorTestIdWithin(cur, t => t.startsWith('sidebar-agent-row-'), 5)
      ) {
        return true;
      }
    }

    return false;
  }

  // 13) v2.41.1 新增用户内容与动态名称防误译（侧栏智能体悬浮卡片/话题、协调器卡片、选中智能体芯片、侧边提问/子智能体/运行组标题、二进制无预览文件名、MCP 商店/自定义服务器、插件作者与视图标题、命令/URL/Webview/LSP/Frontmatter 等）
  const V241_PROTECTED_USER_TESTIDS = new Set([
    'sidebar-agent-hover-card-title',
    'sidebar-agent-hover-card-description',
    'coordinator-card-title',
    'coordinator-card-latest-line',
    'coordinator-hover-card-description',
    'side-question-tab-header-name',
    'side-question-followup-user',
    'running-group-title',
    'plugin-detail-footer-author',
    'plugins-nav-show-item',
    'automation-name',
    'doc-row-title',
    'webview-download-filename',
    'webview-prompt-message',
    'webview-prompt-origin',
    'external-link-confirm-uri',
    'builtin-browser-download-dir-value',
    'browser-url-display',
    'live-browser-tab-address',
    'live-browser-ime-preedit',
    'live-user-turn',
    'conversation-hover-card-machine-name',
    'credential-host-chips',
    'chat-credential-card-hosts',
    'lsp-hover-body',
    'lsp-hover-signature',
    'markdown-frontmatter',
    'chat-mention-chip',
    'feed-card-latest-reply'
  ]);
  const SUBAGENT_LABEL_WHITELIST = new Set(['subagent', '子智能体']);
  const PLUGIN_VIEW_TITLE_WHITELIST = new Set(['apps', '应用']);
  const UNNAMED_MCP_SERVER_WHITELIST = new Set(['unnamed mcp server', '未命名的 mcp 服务器']);
  const NO_PREVIEW_FALLBACK_TESTIDS = new Set([
    'binary-file-no-preview',
    'artifact-no-preview',
    'artifact-pdf-fallback'
  ]);
  const MARKDOWN_CARVED_OUT_TESTIDS = new Set([
    'html-selection-add-to-chat',
    'html-selection-comment',
    'agent-embed-open-button',
    'code-block-preview-toggle',
    'markdown-table-menu',
    'markdown-table-expand',
    'markdown-table-modal-copy',
    'markdown-table-modal-close',
    'plugin-card-fallback',
    'chat-credential-card-action',
    'chat-credential-card-scope'
  ]);
  const MARKDOWN_CARVED_OUT_SELECTOR = Array.from(MARKDOWN_CARVED_OUT_TESTIDS)
    .map(id => '[data-testid="' + id + '"]')
    .join(', ');

  function isMcpStoreTrustBadgeSpan(el) {
    return Boolean(
      el &&
      el.nodeType === Node.ELEMENT_NODE &&
      (el.tagName || '').toUpperCase() === 'SPAN' &&
      el.classList &&
      el.classList.contains('text-muted-foreground') &&
      !el.classList.contains('font-medium')
    );
  }

  function isMcpStoreRowTitleSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (cur.tagName || '').toUpperCase();
    return Boolean(
      (tag === 'A' || tag === 'SPAN') &&
      cur.classList &&
      cur.classList.contains('font-medium') &&
      hasAncestorTestIdWithin(cur, t => t === 'mcp-store-row', 4)
    );
  }

  function isProtectedV241UserContentSelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');

    if (tid) {
      if (V241_PROTECTED_USER_TESTIDS.has(tid)) {
        return true;
      }
      if (tid === 'coordinator-hover-card-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !COORDINATOR_LABEL_WHITELIST.has(txt);
      }
      if (tid === 'subagent-tab-header-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !SUBAGENT_LABEL_WHITELIST.has(txt);
      }
      if (tid === 'plugin-view-title-bar-title' || tid === 'mobile-plugin-view-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !PLUGIN_VIEW_TITLE_WHITELIST.has(txt);
      }
      if (tid === 'ssh-config-file-name') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
        return Boolean(txt) && !/(?:\(default\)|（默认）)$/i.test(txt);
      }
    }

    // 输入框连接器的名称来自配置，只保护标题，让相邻状态和工具数正常翻译。
    if (
      tag === 'DIV' &&
      (ancMask === undefined || (ancMask & ANC_BIT_CONNECTOR_ROW) !== 0) &&
      cur.classList &&
      cur.classList.contains('truncate') &&
      cur.classList.contains('text-foreground') &&
      hasAncestorTestIdWithin(cur, t => t === 'composer-connector-row', 4)
    ) {
      return true;
    }

    // MCP 商店行：保护服务器标题 a.font-medium / span.font-medium（其内嵌 by Google / by Organization 徽章在 shouldSkipNode 与 translateNode 放行）
    if ((ancMask === undefined || (ancMask & ANC_BIT_MCP_STORE) !== 0) && isMcpStoreRowTitleSelf(cur)) {
      return true;
    }

    if (tag !== 'SPAN') return false;

    const cls = cur.classList;
    // 对话行复用可编辑标题。只放行客户端为无标题对话生成的占位文字。
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_CONVO_ROW) !== 0) &&
      cls &&
      cls.contains('inline-block') &&
      cls.contains('truncate') &&
      cls.contains('text-left') &&
      hasAncestorTestIdWithin(cur, t => t === 'conversation-row-sidebar', 8)
    ) {
      return readDirectSingleText(cur).trim() !== 'Untitled Conversation';
    }
    // 选中智能体芯片：保护 aria-hidden="true" 显示名，放行 sr-only 无障碍标签
    if (
      hasAttr(cur, 'aria-hidden') &&
      cur.getAttribute &&
      cur.getAttribute('aria-hidden') === 'true' &&
      cur.parentElement &&
      cur.parentElement.getAttribute &&
      cur.parentElement.getAttribute('data-testid') === 'selected-agent-chip'
    ) {
      return true;
    }
    // 侧栏智能体话题行：保护 span.truncate 话题标题，放行尾部徽章与图标
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_AGENT_THREAD) !== 0) &&
      cls &&
      cls.contains('truncate') &&
      (
        hasAncestorTestIdWithin(cur, t => t.startsWith('sidebar-agent-thread-'), 5) ||
        hasAncestorAttrWithin(cur, 'data-sidebar-agent-thread-id', 5)
      )
    ) {
      return true;
    }
    // 权限触发命令：保护内嵌 span.font-mono 原始命令文本（父容器 Command: 前缀仍正常汉化）
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_PERM_CMD) !== 0) &&
      cls &&
      cls.contains('font-mono') &&
      hasAncestorTestIdWithin(cur, t => t === 'permission-trigger-command', 3)
    ) {
      return true;
    }
    // 无预览二进制/Office/PDF 回退卡片（cyd）：仅保护内层 div > span 裸文件名，放行顶层提示消息、Download 与 -reveal 按钮
    if (
      !tid &&
      (ancMask === undefined || (ancMask & ANC_BIT_NO_PREVIEW) !== 0) &&
      cur.parentElement &&
      (cur.parentElement.tagName || '').toUpperCase() === 'DIV' &&
      cur.parentElement.parentElement &&
      cur.parentElement.parentElement.getAttribute &&
      NO_PREVIEW_FALLBACK_TESTIDS.has(cur.parentElement.parentElement.getAttribute('data-testid') || '')
    ) {
      return true;
    }
    // 自定义 MCP 服务器行：先检查类名再上溯祖先，杜绝对全页普通 <span> 的无效爬树
    if (
      cls &&
      (ancMask === undefined || (ancMask & ANC_BIT_MCP_SERVER) !== 0)
    ) {
      const isNameCandidate = cls.contains('font-medium');
      const isCmdCandidate = !isNameCandidate && cls.contains('text-muted-foreground') && cls.contains('truncate');
      if (
        (isNameCandidate || isCmdCandidate) &&
        hasAncestorTestIdWithin(cur, t => t === 'mcp-server-row' || t.startsWith('user-mcp-server-'), 5)
      ) {
        if (isNameCandidate) {
          const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
          return Boolean(txt) && !UNNAMED_MCP_SERVER_WHITELIST.has(txt);
        }
        return true;
      }
    }
    return false;
  }

  const MARKDOWN_CARVED_OUT_BLOCKERS = new Set([
    'markdown-code-block-preview',
    'automation-instructions-markdown',
    'chat-credential-card-hosts',
    'user-message-content'
  ]);

  function isMarkdownCarveOutBlockerEl(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (
      CODE_OR_LITERAL_TAGS.has(tag) ||
      tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
      tag === 'INPUT' || tag === 'TEXTAREA' ||
      isFontIconElement(el)
    ) {
      return true;
    }
    const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
    return Boolean(tid && MARKDOWN_CARVED_OUT_BLOCKERS.has(tid));
  }

  function findMarkdownCarvedOutAncestor(el) {
    let cur = el;
    let hop = 0;
    let hit = null;
    while (cur && cur !== document.body && hop < 6) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        if (isMarkdownCarveOutBlockerEl(cur)) {
          return null;
        }
        const tid = cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '';
        if (tid && MARKDOWN_CARVED_OUT_TESTIDS.has(tid)) {
          hit = cur;
          break;
        }
        if (hasAttr(cur, 'data-markdown-root')) {
          return null;
        }
      }
      cur = cur.parentElement;
      hop++;
    }
    if (!hit) return null;
    // 二次向上校验至 [data-markdown-root]（最多 14 层），阻断嵌套在 markdown-code-block-preview / <pre> / <code> 等受保护区内的伪造或嵌套放行控件
    let anc = hit.parentElement;
    let ancHop = 0;
    while (anc && anc !== document.body && ancHop < 14) {
      if (anc.nodeType === Node.ELEMENT_NODE) {
        if (isMarkdownCarveOutBlockerEl(anc)) {
          return null;
        }
        if (hasAttr(anc, 'data-markdown-root')) {
          break;
        }
      }
      anc = anc.parentElement;
      ancHop++;
    }
    return hit;
  }

  function hasAncestorMarkdownRoot(el) {
    let cur = el;
    let hop = 0;
    while (cur && cur !== document.body && hop < 14) {
      if (isProtectedMarkdownElement(cur)) return true;
      cur = cur.parentElement;
      hop++;
    }
    return false;
  }

  function isProtectedFileOrDirectorySelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid === 'workspace-trust-folder') return true;
    if (tag === 'DIV' && cur.classList && cur.classList.contains('whitespace-nowrap') && cur.classList.contains('truncate')) {
      if (isFileTreeNodeLabelSelf(cur) || isDirectoryViewItemLabelSelf(cur)) return true;
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_FILE_BREADCRUMB_NAV) !== 0) && isFilePathBreadcrumbSegmentSelf(cur)) {
      return true;
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_FILE_URI) !== 0 || tid === 'file-title-name') && isFileTitlePathOrNameSelf(cur)) {
      return true;
    }
    if (tag === 'BUTTON' && isFileOrDirectoryTabButtonSelf(cur)) return true;
    if (tag === 'SPAN' && (ancMask === undefined || (ancMask & ANC_BIT_REVERT_SUMMARY) !== 0) && isRevertFileSummaryNameSelf(cur)) {
      return true;
    }
    if (tag === 'DIV' && (ancMask === undefined || (ancMask & ANC_BIT_FASTPICK) !== 0) && isFastPickFileOrFolderContentSelf(cur)) {
      return true;
    }
    if (hasAttr(cur, 'data-quotable-inline') && isLocalFileOrDirectoryInlinePillSelf(cur)) {
      return true;
    }
    return (
      isTerminalCwdSelf(cur, tid, ancMask) ||
      isProtectedV239UserContentSelf(cur, tid, tag) ||
      isProtectedV240UserContentSelf(cur, tid, tag, ancMask) ||
      isProtectedV241UserContentSelf(cur, tid, tag, ancMask)
    );
  }

  function isProtectedFileOrDirectoryElement(el) {
    // MCP 商店标题内嵌的信任来源徽章（by Google / by Organization）放行，不因外层 a/span.font-medium 被连带跳过
    if (isMcpStoreTrustBadgeSpan(el) && el.parentElement && isMcpStoreRowTitleSelf(el.parentElement)) {
      return false;
    }
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 7) {
      if (isProtectedFileOrDirectorySelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  // 仅判断当前元素自身（供 isNonComposerProtectedSelf 在外层祖先遍历中 O(1) 调用，避免 O(D^2) 嵌套爬树）
  function isProtectedProjectNameSelf(el, preTid, preTag, ancMask) {
    const tag = preTag !== undefined ? preTag : (el && el.tagName ? el.tagName.toUpperCase() : '');
    const tid = preTid !== undefined ? preTid : (el && el.getAttribute ? (el.getAttribute('data-testid') || '') : '');
    if (isProjectGlyphLabelSelf(el)) return true;
    if (tag === 'BUTTON' && tid.startsWith('settings-nav-item-') && isSettingsProjectNavButton(el)) return true;
    if (tag === 'SPAN' && isSettingsProjectTitleSelf(el)) return true;
    if ((ancMask === undefined || (ancMask & ANC_BIT_BREADCRUMB) !== 0) && isProjectBreadcrumbSegmentSelf(el)) return true;
    if (ancMask === undefined || (ancMask & ANC_BIT_PROJ_SELECTOR) !== 0) {
      if (
        isProjectSelectorTriggerSelf(el) ||
        isProjectSelectorItemLabelSelf(el) ||
        isConversationProjectMenuItemSelf(el)
      ) {
        return true;
      }
    }
    return false;
  }

  function isProtectedProjectNameElement(el) {
    return (
      isProjectGlyphLabelElement(el) ||
      isSettingsProjectNavItem(el) ||
      isSettingsProjectTitleElement(el) ||
      isProjectBreadcrumbSegment(el) ||
      isProtectedSelectorOrMenuProjectElement(el)
    );
  }

  // 零 CSS 引擎开销查找直接子级思考过程触发按钮（替代每次 querySelector(':scope > ...')）
  function findDirectThinkingTriggerChild(parent) {
    if (!parent || parent === document.body || parent === document.documentElement || !parent.childNodes || parent.childNodes.length < 2) return null;
    const pTid = parent.getAttribute ? (parent.getAttribute('data-testid') || '') : '';
    if (pTid === 'agent-response' || pTid === 'conversation-view') return null;
    const kids = parent.childNodes;
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (
        ch &&
        ch.nodeType === Node.ELEMENT_NODE &&
        (ch.tagName || '').toUpperCase() === 'BUTTON' &&
        ch.getAttribute &&
        ch.getAttribute('data-testid') === 'thinking-collapsible-trigger'
      ) {
        return ch;
      }
    }
    return null;
  }

  // 统一受保护元素自身判定（供 shouldSkipNode 主循环、isActionPill/isQuoteOrBtwBubble 与缓存强校验共享，彻底消除保护列表漂移）
  function isProtectedElementSelf(cur, parentDirectTrigger, preTid, preTag, preIsMarkdown) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const curTag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const isMd = preIsMarkdown !== undefined ? preIsMarkdown : isProtectedMarkdownElement(cur);
    if (CODE_OR_LITERAL_TAGS.has(curTag) || curTag === 'SCRIPT' || curTag === 'STYLE' || curTag === 'NOSCRIPT' || curTag === 'INPUT' || curTag === 'TEXTAREA' || isFontIconElement(cur) || isMd || isSwarmProtectedElement(cur)) {
      return true;
    }
    if (cur.isContentEditable) return true;
    if (cur.classList && (
      cur.classList.contains('cursor-edit') ||
      cur.classList.contains('thought-content') ||
      cur.classList.contains('thinking-content') ||
      cur.classList.contains('thought-box') ||
      cur.classList.contains('katex') ||
      cur.classList.contains('katex-display') ||
      cur.classList.contains('katex-html') ||
      cur.classList.contains('mjx-container') ||
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('cursor-text') ||
      cur.classList.contains('monaco-editor') ||
      cur.classList.contains('editor-instance') ||
      cur.classList.contains('input-area') ||
      cur.classList.contains('chat-input')
    )) {
      return true;
    }
    if (cur.getAttribute) {
      const tid = preTid !== undefined ? preTid : (cur.getAttribute('data-testid') || '');
      if (tid === 'user-message-content') return true;
      const role = cur.getAttribute('role');
      if (role === 'textbox' || role === 'code') return true;
      if (
        cur.getAttribute('contenteditable') === 'true' ||
        cur.getAttribute('data-lexical-editor') === 'true' ||
        cur.getAttribute('data-language') ||
        cur.getAttribute('data-code') ||
        cur.getAttribute('data-line') ||
        cur.getAttribute('data-line-number')
      ) {
        return true;
      }
    }
    if (cur.className && typeof cur.className === 'string') {
      const lowerClass = cur.className.toLowerCase();
      if (
        lowerClass.includes('code-line') ||
        lowerClass.includes('view-line') ||
        codeClassPattern.test(cur.className)
      ) {
        return true;
      }
    }
    const trigger = parentDirectTrigger !== undefined
      ? parentDirectTrigger
      : findDirectThinkingTriggerChild(cur.parentElement);
    if (trigger && cur !== trigger && (!trigger.contains || !trigger.contains(cur))) {
      return true;
    }
    return false;
  }

  // 终结型受保护容器（绝不包含 queued-decorators / user-message-actions / thinking-collapsible-trigger，可在 shouldSkipNode 顶部直接 O(1) 放行短路）
  function isTerminalProtectedSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    if (cur.classList && (
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('input-area') ||
      cur.classList.contains('chat-input')
    )) {
      return false;
    }
    return true;
  }

  function isSameOrDescendantOf(el, anc) {
    if (!el || !anc) return false;
    if (el === anc) return true;
    if (typeof anc.contains === 'function') {
      return anc.contains(el);
    }
    let cur = el.parentElement;
    let steps = 0;
    while (cur && steps < 32) {
      if (cur === anc) return true;
      cur = cur.parentElement;
      steps++;
    }
    return false;
  }

  const SKIP_TAGS_SET = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'CODE', 'PRE', 'INPUT', 'TEXTAREA'
  ]);

  const EMPTY_ANC_CTX = Object.freeze({
    projectHeader: null,
    projectHeaderOffline: false,
    projectHeaderMachine: null,
    menuOptionLabel: null,
    thinkingTrigger: null,
    userActionDecorator: null,
    inUserMsgContent: false,
    inUiMarkdownChrome: false,
    inMarkdown: false,
    swarmTitleEl: null,
    swarmTitleDepth: 0,
    protectedAnchor: null,
    directThinkingTrigger: undefined,
    ancMask: 0,
    projGlyphDepth: -1,
    settingsNavProjDepth: -1,
    settingsTitleDepth: -1,
    fileDirDepth: -1
  });

  function computeOwnAncBits(el, tid, tag) {
    let bits = 0;
    if (tid) {
      if (tid === 'update-confirm-modal') bits |= ANC_BIT_UPDATE_MODAL;
      else if (tid === 'model-selector-custom-item') bits |= ANC_BIT_MODEL_CUSTOM;
      else if (tid === 'queued-message-drag-overlay') bits |= ANC_BIT_QUEUED_MSG;
      else if (tid === 'rewind-request-step') bits |= ANC_BIT_REWIND_STEP;
      else if (tid === 'project-invites-list' || tid.startsWith('project-invite-row-')) bits |= ANC_BIT_PROJECT_INVITE;
      else if (tid === 'sidebar-agents-show-item') bits |= ANC_BIT_AGENTS_SHOW;
      else if (tid.startsWith('sidebar-agent-row-')) bits |= ANC_BIT_AGENT_ROW;
      else if (tid === 'conversation-row-sidebar') bits |= ANC_BIT_CONVO_ROW;
      else if (tid === 'composer-connector-row') bits |= ANC_BIT_CONNECTOR_ROW;
      else if (tid.startsWith('sidebar-agent-thread-')) bits |= ANC_BIT_AGENT_THREAD;
      else if (tid === 'permission-trigger-command') bits |= ANC_BIT_PERM_CMD;
      else if (tid === 'mcp-store-row') bits |= ANC_BIT_MCP_STORE;
      else if (tid === 'mcp-server-row' || tid.startsWith('user-mcp-server-')) bits |= ANC_BIT_MCP_SERVER;
      else if (tid === 'breadcrumb-segment') bits |= ANC_BIT_BREADCRUMB;
      else if (tid === 'running-row') bits |= ANC_BIT_RUNNING_ROW;
      else if (tid.startsWith('fastpick-item-')) bits |= ANC_BIT_FASTPICK;
      else if (NO_PREVIEW_FALLBACK_TESTIDS.has(tid)) bits |= ANC_BIT_NO_PREVIEW;
      if (tid === 'project-selector-trigger' || tid.startsWith('conversation-project-') || PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
        bits |= ANC_BIT_PROJ_SELECTOR;
      }
    }
    if (tag === 'NAV' && isFilePathBreadcrumbNav(el)) bits |= ANC_BIT_FILE_BREADCRUMB_NAV;
    if (el.classList && el.classList.contains('group/file-summary')) bits |= ANC_BIT_REVERT_SUMMARY;
    if (hasAttr(el, 'data-file-uri')) bits |= ANC_BIT_FILE_URI;
    if (hasAttr(el, 'data-queued-msg-id')) bits |= ANC_BIT_QUEUED_MSG;
    if (hasAttr(el, 'data-sidebar-agent-thread-id')) bits |= ANC_BIT_AGENT_THREAD;
    return bits;
  }

  function getPassAncContext(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || el === document.body || el === document.documentElement) {
      return EMPTY_ANC_CTX;
    }
    const existing = syncPassAncCache.get(el);
    if (existing) return existing;

    const p = el.parentElement;
    const pCtx = (p && p !== document.body && p !== document.documentElement)
      ? getPassAncContext(p)
      : EMPTY_ANC_CTX;

    const tag = (el.tagName || '').toUpperCase();
    const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
    const pAncMask = pCtx.ancMask;
    const ancMask = pAncMask | computeOwnAncBits(el, tid, tag);

    const projectHeader = (tid === 'project-header' || (tag === 'BUTTON' && el.getAttribute && el.getAttribute('data-project-card') === 'true'))
      ? el
      : pCtx.projectHeader;
    const projectHeaderOffline = tid === 'project-header-offline' || pCtx.projectHeaderOffline;
    const projectHeaderMachine = tid === 'project-header-machine' ? el : pCtx.projectHeaderMachine;
    const menuOptionLabel = tid === 'menu-option-label' ? el : pCtx.menuOptionLabel;
    const thinkingTrigger = (tag === 'BUTTON' && tid === 'thinking-collapsible-trigger') ? el : pCtx.thinkingTrigger;
    const userActionDecorator = (tid === 'queued-decorators' || tid === 'user-message-actions') ? el : pCtx.userActionDecorator;
    const inUserMsgContent = tid === 'user-message-content' || pCtx.inUserMsgContent;

    const inUiMarkdownChrome = Boolean(pCtx.inUiMarkdownChrome || (tid && UI_MARKDOWN_CHROME_TESTIDS.has(tid)));
    const isSelfMarkdown = Boolean(
      (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) ||
      (hasAttr(el, 'data-markdown-root') && !inUiMarkdownChrome)
    );
    const inMarkdown = pCtx.inMarkdown || isSelfMarkdown;

    let swarmTitleEl = null;
    let swarmTitleDepth = 0;
    if (el.classList && el.classList.contains('swarm-title')) {
      swarmTitleEl = el;
      swarmTitleDepth = 1;
    } else if (pCtx.swarmTitleDepth > 0 && pCtx.swarmTitleDepth < 4) {
      swarmTitleEl = pCtx.swarmTitleEl;
      swarmTitleDepth = pCtx.swarmTitleDepth + 1;
    }

    let parentTrigger = null;
    if (p && p !== document.body && p !== document.documentElement) {
      if (pCtx.directThinkingTrigger === undefined) {
        pCtx.directThinkingTrigger = findDirectThinkingTriggerChild(p);
      }
      parentTrigger = pCtx.directThinkingTrigger;
    } else if (p) {
      parentTrigger = findDirectThinkingTriggerChild(p);
    }

    const selfProtected = isProtectedElementSelf(el, parentTrigger, tid, tag, isSelfMarkdown);
    const protectedAnchor = selfProtected ? el : pCtx.protectedAnchor;

    const projGlyphDepth = isProjectGlyphLabelSelf(el)
      ? 0
      : (pCtx.projGlyphDepth >= 0 && pCtx.projGlyphDepth < 2 ? pCtx.projGlyphDepth + 1 : -1);
    const settingsNavProjDepth = (tag === 'BUTTON' && tid.startsWith('settings-nav-item-') && isSettingsProjectNavButton(el))
      ? 0
      : (pCtx.settingsNavProjDepth >= 0 && pCtx.settingsNavProjDepth < 3 ? pCtx.settingsNavProjDepth + 1 : -1);
    const settingsTitleDepth = (tag === 'SPAN' && isSettingsProjectTitleSelf(el))
      ? 0
      : (pCtx.settingsTitleDepth >= 0 && pCtx.settingsTitleDepth < 2 ? pCtx.settingsTitleDepth + 1 : -1);
    const fileDirDepth = isProtectedFileOrDirectorySelf(el, tid, tag, ancMask)
      ? 0
      : (pCtx.fileDirDepth >= 0 && pCtx.fileDirDepth < 6 ? pCtx.fileDirDepth + 1 : -1);

    const ctx = {
      projectHeader,
      projectHeaderOffline,
      projectHeaderMachine,
      menuOptionLabel,
      thinkingTrigger,
      userActionDecorator,
      inUserMsgContent,
      inUiMarkdownChrome,
      inMarkdown,
      swarmTitleEl,
      swarmTitleDepth,
      protectedAnchor,
      directThinkingTrigger: undefined,
      ancMask,
      projGlyphDepth,
      settingsNavProjDepth,
      settingsTitleDepth,
      fileDirDepth
    };
    syncPassAncCache.set(el, ctx);
    return ctx;
  }

  function shouldSkipElementInSyncPass(element) {
    if (element === document.body || element === document.documentElement) {
      return false;
    }
    if (element.isContentEditable || (element.getAttribute && (
      element.getAttribute('contenteditable') === 'true' ||
      element.getAttribute('role') === 'textbox' ||
      element.getAttribute('data-lexical-editor') === 'true'
    ))) {
      return true;
    }

    const upperTag = (element.tagName || '').toUpperCase();
    if (SKIP_TAGS_SET.has(upperTag) || isFontIconElement(element)) {
      skipTrueCache.set(element, { anchor: element, terminal: true });
      return true;
    }

    const cachedSkip = skipTrueCache.get(element);
    if (cachedSkip && cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    const ctx = getPassAncContext(element);

    if (ctx.projectHeader && !isSystemGroupProjectHeader(ctx.projectHeader)) {
      if (!ctx.projectHeaderOffline && !(ctx.projectHeaderMachine && isSystemProjectHeaderMachine(ctx.projectHeaderMachine))) {
        return true;
      }
    }

    if (
      ctx.projGlyphDepth >= 0 ||
      ctx.settingsNavProjDepth >= 0 ||
      ctx.settingsTitleDepth >= 0 ||
      ((ctx.ancMask & ANC_BIT_BREADCRUMB) !== 0 && isProjectBreadcrumbSegment(element)) ||
      ((ctx.ancMask & ANC_BIT_PROJ_SELECTOR) !== 0 && isProtectedSelectorOrMenuProjectElement(element))
    ) {
      return true;
    }

    if (ctx.fileDirDepth >= 0) {
      const isTrustBadgeInStoreTitle =
        (ctx.ancMask & ANC_BIT_MCP_STORE) !== 0 &&
        isMcpStoreTrustBadgeSpan(element) &&
        element.parentElement &&
        isMcpStoreRowTitleSelf(element.parentElement);
      if (!isTrustBadgeInStoreTitle) {
        return true;
      }
    }

    if (ctx.swarmTitleEl) {
      return !isUntitledSwarmTitle(ctx.swarmTitleEl);
    }

    if (ctx.menuOptionLabel) {
      const labelText = readElementTextNoReflow(ctx.menuOptionLabel).trim();
      return !MENTION_CATEGORIES.has(labelText);
    }

    if (ctx.thinkingTrigger) {
      return false;
    }

    if (ctx.userActionDecorator && !ctx.inUserMsgContent) {
      let innerProtected = false;
      let dCur = element;
      while (dCur && dCur !== ctx.userActionDecorator && dCur !== document.body) {
        if (isProtectedElementSelf(dCur) && isTerminalProtectedSelf(dCur)) {
          innerProtected = true;
          break;
        }
        dCur = dCur.parentElement;
      }
      if (!innerProtected) {
        return false;
      }
    }

    if (ctx.inMarkdown || ctx.protectedAnchor) {
      const mdCarvedOut = findMarkdownCarvedOutAncestor(element);
      if (mdCarvedOut) {
        let innerMdProtected = false;
        let mCur = element;
        while (mCur && mCur !== mdCarvedOut && mCur !== document.body) {
          if (isProtectedElementSelf(mCur) && isTerminalProtectedSelf(mCur)) {
            innerMdProtected = true;
            break;
          }
          mCur = mCur.parentElement;
        }
        if (!innerMdProtected && !ctx.inUserMsgContent) {
          return false;
        }
      }
    }

    if (cachedSkip && !cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    if (ctx.protectedAnchor) {
      skipTrueCache.set(element, { anchor: ctx.protectedAnchor, terminal: isTerminalProtectedSelf(ctx.protectedAnchor) });
      return true;
    }
    return false;
  }

  function shouldSkipNode(node) {
    if (!node) return true;

    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!element) return false;

    // 单周期同步扫描内 O(1) 缓存短路（消除同元素及其子文本节点、合句检测的 3~4 倍重复判定）
    if (syncPassSkipCache) {
      const passHit = syncPassSkipCache.get(element);
      if (passHit !== undefined) {
        return passHit;
      }
      const res = shouldSkipElementInSyncPass(element);
      syncPassSkipCache.set(element, res);
      return res;
    }

    // 动态编辑态瞬时拦截（防止动态挂载 contenteditable 后命中旧缓存）
    if (element.isContentEditable || (element.getAttribute && (
      element.getAttribute('contenteditable') === 'true' ||
      element.getAttribute('role') === 'textbox' ||
      element.getAttribute('data-lexical-editor') === 'true'
    ))) {
      return true;
    }

    const upperTag = (element.tagName || '').toUpperCase();

    // 绝对禁止翻译的脚本/样式/矢量图/公式/行内代码/预格式化代码块标签
    if (SKIP_TAGS_SET.has(upperTag) || isFontIconElement(element)) {
      skipTrueCache.set(element, { anchor: element, terminal: true });
      return true;
    }

    // 终结型受保护区 O(1) 热路径短路（置于 5 次 .closest() 之前，彻底消除流式 Markdown/代码吐字反复爬树开销，且每次实时校验锚点属性杜绝 React 复用毒化）
    const cachedSkip = skipTrueCache.get(element);
    if (cachedSkip && cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    // 左侧项目栏真实用户项目标题卡片：保护项目名及 title/aria-label 原样展示，防止撞词或命中 isActionPill 被误翻译；
    // 复用同一 project-header 组件的系统内置分组标题（按状态/按环境/独立/Unknown Project）与离线状态后缀（project-header-offline）放行汉化
    const projectHeader = element.closest
      ? element.closest('[data-testid="project-header"], button[data-project-card="true"]')
      : findProjectHeaderElement(element);
    if (projectHeader && !isSystemGroupProjectHeader(projectHeader)) {
      const isOfflineBadge = element.closest
        ? Boolean(element.closest('[data-testid="project-header-offline"]'))
        : (element.getAttribute && element.getAttribute('data-testid') === 'project-header-offline');
      const machineEl = element.closest
        ? element.closest('[data-testid="project-header-machine"]')
        : (element.getAttribute && element.getAttribute('data-testid') === 'project-header-machine' ? element : null);
      const isSystemMachine = Boolean(machineEl && isSystemProjectHeaderMachine(machineEl));
      if (!isOfflineBadge && !isSystemMachine) {
        return true;
      }
    }

    // 其他项目名展示位（对话悬浮卡片/副标题/搜索结果的 data-project-glyph 紧邻标签、设置页侧栏项目列表与详情大标题、顶部项目面包屑）：
    // 同样在 isActionPill 与 skipCache 之前瞬时拦截，防止 Developer/Run/Done 等项目名被误译
    if (isProtectedProjectNameElement(element) || isProtectedFileOrDirectoryElement(element)) {
      return true;
    }

    // Swarm 标题容器 (.swarm-title) 为动态复用节点：仅放行精确占位符 "Untitled swarm"，用户自定义标题一律保护且不写入 skipCache 防止缓存毒化
    const swarmTitleEl = findSwarmTitleElement(element);
    if (swarmTitleEl) {
      return !isUntitledSwarmTitle(swarmTitleEl);
    }

    // 斜杠命令与提及建议菜单触发词标签（动态复用节点，绝不写入 skipCache 防止缓存毒化）
    const isMenuOptionLabel = element.closest && element.closest('[data-testid="menu-option-label"]');
    if (isMenuOptionLabel) {
      const labelText = readElementTextNoReflow(isMenuOptionLabel).trim();
      return !MENTION_CATEGORIES.has(labelText);
    }

    // 思考过程触发药丸按钮（如 "Thought for 4s"）：放行汉化
    const isThinkingTrigger = element.closest && element.closest('button[data-testid="thinking-collapsible-trigger"]');
    if (isThinkingTrigger) {
      return false;
    }

    // 排队发送控制栏与用户消息操作栏（且自身及内部未嵌套编辑器/正文/代码块）：放行汉化
    const isUserActionDecorator = element.closest && element.closest('[data-testid="queued-decorators"], [data-testid="user-message-actions"]');
    if (isUserActionDecorator && !(element.closest && element.closest('[data-testid="user-message-content"]'))) {
      let innerProtected = false;
      let dCur = element;
      while (dCur && dCur !== isUserActionDecorator && dCur !== document.body) {
        if (isProtectedElementSelf(dCur) && isTerminalProtectedSelf(dCur)) {
          innerProtected = true;
          break;
        }
        dCur = dCur.parentElement;
      }
      if (!innerProtected) {
        return false;
      }
    }

    // Markdown 内嵌官方交互控件放行（内联组件选中浮窗 Add to Chat/Comment、Open in tab、代码块预览切换、表格菜单、插件回退卡、凭据卡片操作与作用域）
    const mdCarvedOut = findMarkdownCarvedOutAncestor(element);
    if (mdCarvedOut) {
      let innerMdProtected = false;
      let mCur = element;
      while (mCur && mCur !== mdCarvedOut && mCur !== document.body) {
        if (isProtectedElementSelf(mCur) && isTerminalProtectedSelf(mCur)) {
          innerMdProtected = true;
          break;
        }
        mCur = mCur.parentElement;
      }
      if (!innerMdProtected && !(element.closest && element.closest('[data-testid="user-message-content"]'))) {
        return false;
      }
    }

    // 非终结型受保护区缓存强校验命中返回
    if (cachedSkip && !cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    // 选中文本快捷引用气泡（Quote / Ask /btw）与执行步骤状态药丸（复用统一 isProtectedElementSelf，绝不遗漏 role="code"/data-language/chat-input/katex-html 等）
    const canBeShortPill =
      element !== document.body &&
      element !== document.documentElement &&
      !(element.childElementCount > 4) &&
      !(element.childNodes && element.childNodes.length > 8);
    const textContent = canBeShortPill ? readShortTextNoReflow(element, 48).trim() : '';
    const isQuoteOrBtwBubble = textContent.length <= 40 && /^(?:Quote|Add\s+to\s+Chat|Ask(?:\s+|\s*\/\s*)btw)(?:\s+(?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+)?$/i.test(textContent);
    const isActionPill = textContent.length <= 40 && /^(Explored|Exploring|Ran|Run|Running|Viewed|Viewing|Edited|Editing|Thought|Thinking|Working|Done|Analyzed|Analyzing|Created|Creating|Deleted|Deleting|Waiting|Rejected|Errored|Completed|Used)(\s+(command|commands|files?|tools?|artifacts?))?$/i.test(textContent);
    if (isQuoteOrBtwBubble || isActionPill) {
      let inProtectedAncestor = false;
      let checkCur = element;
      while (checkCur && checkCur !== document.body) {
        if (isProtectedElementSelf(checkCur)) {
          inProtectedAncestor = true;
          break;
        }
        checkCur = checkCur.parentElement;
      }
      if (!inProtectedAncestor) {
        return false;
      }
    }

    // 同步扫描周期内非跳过缓存快速返回
    if (syncPassFalseCache && syncPassFalseCache.get(element) === false) {
      return false;
    }

    // 向上递归检查祖先容器（用户消息正文、思考链、代码区、终端 xterm、公式 katex/mjx）
    let cur = element;
    let shouldSkip = false;
    let matchedAnchor = null;
    while (cur && cur !== document.body) {
      if (isProtectedElementSelf(cur)) {
        shouldSkip = true;
        matchedAnchor = cur;
        break;
      }
      if (syncPassFalseCache && syncPassFalseCache.get(cur) === false) {
        shouldSkip = false;
        break;
      }
      cur = cur.parentElement;
    }

    if (shouldSkip && matchedAnchor) {
      skipTrueCache.set(element, { anchor: matchedAnchor, terminal: isTerminalProtectedSelf(matchedAnchor) });
    } else if (!shouldSkip && syncPassFalseCache) {
      syncPassFalseCache.set(element, false);
    }
    return shouldSkip;
  }

  // 已处理文本节点记忆化 WeakMap（记录 node -> 上次处理后的 nodeValue，消除窗口 focus 时未变化英文段落重复扫描）
  const translatedNodes = new WeakMap();

  // 仅在值发生实际变化时才写入 TextNode.nodeValue，严格遵循 WHATWG DOM §4.10 规范避免同值写入触发无意义 characterData 死循环
  function setTextNodeValueIfChanged(node, val) {
    if (node.nodeValue !== val) {
      node.nodeValue = val;
    }
    translatedNodes.set(node, val);
  }

  // 首次启动引导页与「帮助改进 Antigravity」复选框（PR #132）：React 把整句切成多段文本与内联标签，
  // 整句词典条目命中不到，此处按结构逐段改写固定文案；品牌名与链接节点原样保留。
  // 仅在浅层（自身 + 直接子元素）取文本节点，避免在大 DOM 上做整树 textContent 拼接。
  function collectOnboardingTextNodes(element) {
    const nodes = [];
    const children = element.childNodes || [];
    for (let i = 0; i < children.length; i++) {
      const c = children[i];
      if (c.nodeType === Node.TEXT_NODE) {
        nodes.push(c);
      } else if (c.nodeType === Node.ELEMENT_NODE && !shouldSkipNode(c)) {
        const inner = c.childNodes || [];
        for (let j = 0; j < inner.length; j++) {
          if (inner[j].nodeType === Node.TEXT_NODE) nodes.push(inner[j]);
        }
      }
    }
    return nodes;
  }

  function tryOnboardingCopyTranslation(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE || shouldSkipNode(element)) return false;
    const kids = element.childNodes || [];
    if (kids.length < 2 || kids.length > 14) return false;
    const texts = collectOnboardingTextNodes(element);
    if (!texts.length) return false;
    const joined = texts.map(n => n.nodeValue || '').join('');
    if (!joined) return false;

    // 1) 「帮助我们改进 Antigravity」复选框：只把独立成段的连接词 and 译为「和」
    const hasInteractions = joined.indexOf('Interactions data') >= 0 || joined.indexOf('互动数据') >= 0;
    const hasImprove = joined.indexOf('Help us improve Antigravity') >= 0 || joined.indexOf('帮助我们改进 Antigravity') >= 0;
    if (hasInteractions && hasImprove) {
      let changed = false;
      for (let i = 0; i < texts.length; i++) {
        if ((texts[i].nodeValue || '').trim() === 'and') {
          setTextNodeValueIfChanged(texts[i], ' 和 ');
          changed = true;
        }
      }
      return changed;
    }

    // 2) 「为你优化」正文：… influence what {Antigravity} says.
    if (kids.length === 3 &&
        kids[0].nodeType === Node.TEXT_NODE && kids[1].nodeType === Node.TEXT_NODE && kids[2].nodeType === Node.TEXT_NODE &&
        /^Customize your experience across the agent/.test(kids[0].nodeValue || '') &&
        (kids[1].nodeValue || '').trim() === 'Antigravity') {
      setTextNodeValueIfChanged(kids[0], '在设置与市场中按你的偏好定制智能体、插件与产品的体验。我们不会向你展示广告，也不会让广告主影响 ');
      translatedNodes.set(kids[1], kids[1].nodeValue);
      setTextNodeValueIfChanged(kids[2], ' 的表述。');
      return true;
    }

    // 3) 「掌控权在你」正文：{Antigravity}’s agents are powerful…
    if (kids.length === 2 && kids[0].nodeType === Node.TEXT_NODE && kids[1].nodeType === Node.TEXT_NODE &&
        (kids[0].nodeValue || '').trim() === 'Antigravity' &&
        /^[\u2019']s agents are powerful/.test((kids[1].nodeValue || '').trim())) {
      translatedNodes.set(kids[0], kids[0].nodeValue);
      setTextNodeValueIfChanged(kids[1], ' 的智能体能力强大，能帮你比以往更快更好地完成大量工作，但仍请务必核实智能体执行的操作。');
      return true;
    }

    // 4) 「保持最新状态」订阅说明：… about {Antigravity}.（仅当分段为前缀 + Antigravity + 句点时按段改写，整句单节点交由词典精确翻译）
    if (joined.indexOf('Sign up for newsletters, tips and tricks, and other notifications about') >= 0) {
      for (let i = 0; i < texts.length; i++) {
        if ((texts[i].nodeValue || '').trim() === 'Sign up for newsletters, tips and tricks, and other notifications about') {
          let j = i + 1;
          while (j < texts.length && !(texts[j].nodeValue || '').trim()) j++;
          if (j < texts.length && (texts[j].nodeValue || '').trim() === 'Antigravity') {
            let k = j + 1;
            while (k < texts.length && !(texts[k].nodeValue || '').trim()) k++;
            if (k < texts.length && (texts[k].nodeValue || '').trim() === '.') {
              setTextNodeValueIfChanged(texts[i], '订阅新闻通讯、使用技巧以及其他关于 ');
              translatedNodes.set(texts[j], texts[j].nodeValue);
              setTextNodeValueIfChanged(texts[k], ' 的通知。');
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  // 添加 MCP 服务器的设置页和弹窗分别渲染为三个文本节点和一个文本节点。
  function tryMcpSearchEmptyTranslation(element) {
    if (element?.tagName !== 'DIV' || !element.classList?.contains('py-8') ||
        !element.classList.contains('text-center')) return false;
    const children = element.childNodes;
    const englishPrefix = 'No MCP servers found for "';
    const prefix = '未找到与“';
    const suffix = '”匹配的 MCP 服务器。';
    if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
      const node = children[0];
      const value = node.nodeValue || '';
      if (value.length <= englishPrefix.length || !value.startsWith(englishPrefix) || !value.endsWith('"') ||
          !element.closest?.('[data-testid="add-mcp-screen"]')) return false;
      setTextNodeValueIfChanged(node, prefix + value.slice(englishPrefix.length, -1) + suffix);
      return true;
    }
    if (children.length !== 3 || Array.prototype.some.call(children, child => child.nodeType !== Node.TEXT_NODE)) {
      return false;
    }
    const [before, query, after] = children;
    if ((before.nodeValue !== englishPrefix && before.nodeValue !== prefix) ||
        (after.nodeValue !== '"' && after.nodeValue !== suffix) ||
        !element.closest?.('[data-testid="add-mcp-screen"]')) return false;

    setTextNodeValueIfChanged(before, prefix);
    translatedNodes.set(query, query.nodeValue);
    setTextNodeValueIfChanged(after, suffix);
    return true;
  }

  function trySettingsSearchEmptyTranslation(element) {
    if (!element || element.tagName !== 'P' || element.getAttribute?.('data-testid') !== 'settings-search-empty') return false;
    const children = element.childNodes;
    if (!children || children.length === 0) return false;
    // v2.39.0 单节点形态："No settings match “<query>”"
    if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
      const val = children[0].nodeValue || '';
      const trimmed = val.trim();
      // 用户输入本身可能含有右引号或“匹配的设置。”，只剥离最外层提示（兼容官方 zh-CN 无句号版本）。
      const m = trimmed.match(/^No settings match [“"](.+)[”"]$/) ||
        trimmed.match(/^未找到与“(.+)”匹配的设置[。]?/);
      if (!m) return false;
      const query = m[1];
      const nextVal = '未找到与“' + query + '”匹配的设置。' + settingsSearchHint(query);
      setTextNodeValueIfChanged(children[0], replaceTrimmed(val, trimmed, nextVal));
      syncSettingsSearchQuickChips(element, query);
      return true;
    }
    // v2.38.0 三节点形态
    if (children.length !== 3 || Array.prototype.some.call(children, child => child.nodeType !== Node.TEXT_NODE)) {
      return false;
    }
    const [prefix, query, suffix] = children;
    const prefixVal = prefix.nodeValue || '';
    const suffixVal = suffix.nodeValue || '';
    if ((prefixVal === 'No settings match “' || prefixVal === '未找到与“') && suffixVal.startsWith('”')) {
      const qVal = query.nodeValue || '';
      setTextNodeValueIfChanged(prefix, '未找到与“');
      // 搜索词是用户输入，即使恰好命中 UI 词典也须保留原文。
      translatedNodes.set(query, qVal);
      setTextNodeValueIfChanged(suffix, '”匹配的设置。' + settingsSearchHint(qVal));
      syncSettingsSearchQuickChips(element, qVal);
      return true;
    }
    return false;
  }

  const COMBINED_SENTENCE_CONTAINER_BLOCK_ROLES = new Set([
    'menu', 'menubar', 'group', 'listbox', 'tablist', 'radiogroup', 'toolbar', 'tree', 'grid', 'list'
  ]);
  const COMBINED_SENTENCE_NON_INLINE_TAGS = new Set([
    'DIV', 'P', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'ASIDE', 'MAIN',
    'TR', 'TD', 'TH', 'DT', 'DD', 'BLOCKQUOTE', 'FORM', 'FIELDSET', 'HR'
  ]);
  const COMBINED_SENTENCE_NON_INLINE_ROLES = new Set([
    'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab',
    'treeitem', 'listitem', 'separator', 'presentation', 'group', 'menu', 'row', 'cell', 'gridcell'
  ]);

  // 组合句翻译兜底（支持原英文锚点与已翻译内联锚点双向定位，不增删任何 Element 节点）
  function tryCombinedSentenceTranslation(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
    if (!element.childNodes || element.childNodes.length < 2) return false;
    if (shouldSkipNode(element)) return false;
    const children = Array.prototype.slice.call(element.childNodes);
    if (tryMcpSearchEmptyTranslation(element)) return true;
    if (trySettingsSearchEmptyTranslation(element)) return true;

    const slots = [];
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (!child.nodeValue.trim()) {
          slots.push({ type: 'space', node: child });
          continue;
        }
        slots.push({ type: 'text', node: child });
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        let leafTextNode = null;
        if (child.childNodes && child.childNodes.length === 1 && child.firstChild) {
          if (child.firstChild.nodeType === Node.TEXT_NODE) {
            leafTextNode = child.firstChild;
          } else if (
            child.firstChild.nodeType === Node.ELEMENT_NODE &&
            child.firstChild.childNodes &&
            child.firstChild.childNodes.length === 1 &&
            child.firstChild.firstChild &&
            child.firstChild.firstChild.nodeType === Node.TEXT_NODE
          ) {
            // 兼容一层嵌套包装元素（如 <span><a>your Google AI Studio key</a></span> / <span><a>Google Chrome</a></span>）
            leafTextNode = child.firstChild.firstChild;
          }
        }
        if (!leafTextNode) {
          return false;
        }
        const anchorTag = (child.tagName || '').toUpperCase();
        const innerTag = leafTextNode.parentElement ? (leafTextNode.parentElement.tagName || '').toUpperCase() : anchorTag;
        const isProtectedAnchor =
          CODE_OR_LITERAL_TAGS.has(anchorTag) ||
          CODE_OR_LITERAL_TAGS.has(innerTag) ||
          shouldSkipNode(child);
        slots.push({
          type: 'anchor',
          node: child,
          leafTextNode,
          anchorText: leafTextNode.nodeValue.trim(),
          isProtectedAnchor
        });
      } else {
        return false;
      }
    }

    const anchors = slots.filter(s => s.type === 'anchor');
    if (!anchors.length) {
      // 兼容 React 连续三段文本节点（如 {"Site data cleared for "}{host}{"."} / {"Could not clear site data for "}{host}{"."}）
      // 严格保留中间动态 host 文本节点引用不动，仅改写前后固定文本节点，兼容 React 后续局部更新（含已汉化前缀幂等重入）
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const pre = (children[0].nodeValue || '').trim();
        const mid = (children[1].nodeValue || '').trim();
        const post = (children[2].nodeValue || '').trim();
        if (mid) {
          const isEnPost = post === '.' || post === '。' || post === '' || post === '的站点数据。';
          const isZhPost = post === '的站点数据。';
          if ((/^Site data cleared for$/i.test(pre) && isEnPost) || (pre === '已清除' && isZhPost)) {
            setTextNodeValueIfChanged(children[0], '已清除 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 的站点数据。');
            return true;
          }
          if ((/^Could not clear site data for$/i.test(pre) && isEnPost) || (pre === '无法清除' && isZhPost)) {
            setTextNodeValueIfChanged(children[0], '无法清除 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 的站点数据。');
            return true;
          }
        }
        // 兼容 React 市场空态三段文本节点：{"There are currently no Build with "}{vendor}{" plugins available."}
        if (
          mid &&
          (pre === 'There are currently no Build with' || pre === '当前暂无可用的使用') &&
          (post === 'plugins available.' || post === '构建插件。')
        ) {
          setTextNodeValueIfChanged(children[0], '当前暂无可用的使用 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 构建插件。');
          return true;
        }
      }
      // 兼容 React 连续两段/三段文本节点（如 gad() 克隆子菜单空态：{"No matching "}{projectNoun}）
      // 严格按 React 静态前缀/动态名词槽位原位写入，避免后续动态切换 projects -> workspaces 时发生串味拼接
      if (children.length === 2 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const rawPre = children[0].nodeValue || '';
        const rawNoun = children[1].nodeValue || '';
        const pre = rawPre.trim();
        const noun = rawNoun.trim().toLowerCase();
        const isEnPre = /^No matching$/i.test(pre) && (/\s$/.test(rawPre) || /^\s/.test(rawNoun));
        const isZhPre = pre === '没有匹配的';
        if (isEnPre || isZhPre) {
          if (noun === 'projects' || noun === '项目') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '项目');
            return true;
          }
          if (noun === 'workspaces' || noun === '工作区') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '工作区');
            return true;
          }
        }
      }
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const pre = (children[0].nodeValue || '').trim();
        const mid = children[1].nodeValue || '';
        const noun = (children[2].nodeValue || '').trim().toLowerCase();
        const isEnPre = /^No matching$/i.test(pre) && /^\s+$/.test(mid);
        const isZhPre = pre === '没有匹配的' && mid.trim() === '';
        if (isEnPre || isZhPre) {
          if (noun === 'projects' || noun === '项目') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '');
            setTextNodeValueIfChanged(children[2], '项目');
            return true;
          }
          if (noun === 'workspaces' || noun === '工作区') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '');
            setTextNodeValueIfChanged(children[2], '工作区');
            return true;
          }
        }
      }
      // 兼容 Feed 空态/侧栏按钮 React 三段文本节点：
      // {"Show all ("}{count}{")"}、{"Show all ("}{count}{" hidden)"}、
      // {"Reset ("}{count}{" cleared)"} 与 {"Restore "}{count}{" cleared"}
      // 严格保留中间动态计数文本节点引用不动，仅改写前后固定文本节点
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const preRaw = children[0].nodeValue || '';
        const midRaw = (children[1].nodeValue || '').trim();
        const postRaw = children[2].nodeValue || '';
        if (/^\d+$/.test(midRaw)) {
          if ((preRaw === 'Show all (' || preRaw === '显示全部 (') && postRaw === ')') {
            setTextNodeValueIfChanged(children[0], '显示全部 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            translatedNodes.set(children[2], ')');
            return true;
          }
          if (
            (preRaw === 'Show all (' || preRaw === '显示全部 (') &&
            (postRaw === ' hidden)' || postRaw === ' 个已隐藏)')
          ) {
            setTextNodeValueIfChanged(children[0], '显示全部 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 个已隐藏)');
            return true;
          }
          if (
            (preRaw === 'Reset (' || preRaw === '重置 (') &&
            (postRaw === ' cleared)' || postRaw === ' 项已清除)')
          ) {
            setTextNodeValueIfChanged(children[0], '重置 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 项已清除)');
            return true;
          }
          if (
            (preRaw === 'Restore ' || preRaw === '恢复已清除的 ') &&
            (postRaw === ' cleared' || postRaw === ' 项')
          ) {
            setTextNodeValueIfChanged(children[0], '恢复已清除的 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 项');
            return true;
          }
        }
      }
      // 兼容远程会话搜索空态 React 四段文本节点：
      // {"No messages matching “"}{query}{"”"}{" in loaded messages." | "."}
      // 保留 children[1]（搜索关键词）引用不动，支持尾段在 " in loaded messages." 与 "." 之间原位切换
      if (children.length === 4 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const q0 = children[0].nodeValue || '';
        const q2 = children[2].nodeValue || '';
        const q3 = children[3].nodeValue || '';
        const isHead =
          q0 === 'No messages matching “' ||
          q0 === 'No messages matching "' ||
          q0 === '在已加载的消息中没有匹配“' ||
          q0 === '没有匹配“';
        const isClose = q2 === '”' || q2 === '"';
        if (isHead && isClose) {
          if (q3 === ' in loaded messages.' || q3 === '的结果。') {
            setTextNodeValueIfChanged(children[0], '在已加载的消息中没有匹配“');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], '”');
            setTextNodeValueIfChanged(children[3], '的结果。');
            return true;
          }
          if (q3 === '.' || q3 === '的消息。') {
            setTextNodeValueIfChanged(children[0], '没有匹配“');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], '”');
            setTextNodeValueIfChanged(children[3], '的消息。');
            return true;
          }
        }
      }
      // 兼容远程会话搜索 React 六段文本节点：
      // {"Searching "}{count}{" loaded"}{" "}{"message"|"messages"}{" — older history available"}
      // 将 " 条" 写入 children[2]、"消息" 写入 children[4]，与 React 单复数节点语义一一对齐，杜绝独立文本更新触发“消息消息”叠词
      if (children.length === 6 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const s0 = children[0].nodeValue || '';
        const s1 = (children[1].nodeValue || '').trim();
        const s2 = children[2].nodeValue || '';
        const s3 = children[3].nodeValue || '';
        const s4 = children[4].nodeValue || '';
        const s5 = children[5].nodeValue || '';
        const isEnOrZhSearch =
          (s0 === 'Searching ' && s2 === ' loaded' && s3 === ' ') ||
          (s0 === '正在搜索已加载的 ' && s2 === ' 条' && (s3 === '' || s3 === ' '));
        const isValidUnit = s4 === 'message' || s4 === 'messages' || s4 === '消息';
        const isValidTail = s5 === ' — older history available' || s5 === ' — 可加载更早历史';
        if (/^\d+$/.test(s1) && isEnOrZhSearch && isValidUnit && isValidTail) {
          setTextNodeValueIfChanged(children[0], '正在搜索已加载的 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 条');
          setTextNodeValueIfChanged(children[3], '');
          setTextNodeValueIfChanged(children[4], '消息');
          setTextNodeValueIfChanged(children[5], ' — 可加载更早历史');
          return true;
        }
      }
      // 兼容 v2.38.0 多 TextNode React 组合句（不改节点结构、保护动态插值节点）：
      // 1) 上下文窗口百分比 / 敏感操作确认回执键值行 / 备用重置可用计数 / MCP App 视图报错
      if (children.length === 2 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const raw0 = children[0].nodeValue || '';
        const c0 = raw0.trim();
        const c1 = children[1].nodeValue || '';
        if (/^\d+$/.test(c0) && (c1 === '% used' || c1 === '% 已使用')) {
          translatedNodes.set(children[0], raw0);
          setTextNodeValueIfChanged(children[1], '% 已使用');
          return true;
        }
        if (/^\d+$/.test(c0) && (c1 === ' available' || c1 === ' 次可用')) {
          translatedNodes.set(children[0], raw0);
          setTextNodeValueIfChanged(children[1], ' 次可用');
          return true;
        }
        if (c1 === ':' || c1 === '') {
          const receiptLabelMap = {
            Action: '操作：',
            App: '应用：',
            Window: '窗口：',
            Element: '元素：',
            'Text to type': '输入文本：',
            'Text to send': '发送文本：',
            To: '收件方：',
            Site: '站点：',
          };
          if (c1 === ':' && Object.prototype.hasOwnProperty.call(receiptLabelMap, raw0)) {
            setTextNodeValueIfChanged(children[0], receiptLabelMap[raw0]);
            setTextNodeValueIfChanged(children[1], '');
            return true;
          }
          if (c1 === '' && /^(操作|应用|窗口|元素|输入文本|发送文本|收件方|站点)：$/.test(raw0)) {
            translatedNodes.set(children[0], raw0);
            translatedNodes.set(children[1], '');
            return true;
          }
        }
        if (raw0 === 'Could not load the app view: ' || raw0 === '无法加载应用视图：') {
          setTextNodeValueIfChanged(children[0], '无法加载应用视图：');
          translatedNodes.set(children[1], c1);
          return true;
        }
        // v2.40.0 artifact-review-popup 两段 TextNode：{"Submit comment"}{"" | "s"}
        if ((raw0 === 'Submit comment' || raw0 === '提交评论') && (c1 === '' || c1 === 's')) {
          setTextNodeValueIfChanged(children[0], '提交评论');
          setTextNodeValueIfChanged(children[1], '');
          return true;
        }
        // v2.40.0 project-invites-list 两段 TextNode：{"Invited by @"}{username}（严格锁定用户名节点）
        if (raw0 === 'Invited by @' || raw0 === '邀请人：@') {
          setTextNodeValueIfChanged(children[0], '邀请人：@');
          translatedNodes.set(children[1], c1);
          return true;
        }
      }
      // v2.40.0 artifact-review-popup 三段/四段 TextNode：{"Review "}{N}{" comment"}{"" | "s"}
      if ((children.length === 3 || children.length === 4) && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const r0 = children[0].nodeValue || '';
        const r1 = (children[1].nodeValue || '').trim();
        const r2 = children[2].nodeValue || '';
        const r3 = children.length === 4 ? (children[3].nodeValue || '') : '';
        if (
          /^\d+$/.test(r1) &&
          (r0 === 'Review ' || r0 === '审查 ') &&
          (r2 === ' comment' || r2 === ' 评论' || r2 === ' 条评论') &&
          (r3 === '' || r3 === 's')
        ) {
          setTextNodeValueIfChanged(children[0], '审查 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 条评论');
          if (children.length === 4) {
            setTextNodeValueIfChanged(children[3], '');
          }
          return true;
        }
      }
      // 2) v2.38.0 三段 TextNode：Import cookies from Chrome / Always isn't offered / Finish in / Already turned on / Error: Artifacts from
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const t0 = children[0].nodeValue || '';
        const t1 = children[1].nodeValue || '';
        const t2 = children[2].nodeValue || '';
        if ((t0 === 'Import cookies from Chrome (' || t0 === '从 Chrome 导入 Cookie（') && (t2 === ')' || t2 === '）')) {
          setTextNodeValueIfChanged(children[0], '从 Chrome 导入 Cookie（');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '）');
          return true;
        }
        if (
          (t0 === "Always isn't offered for " || t0 === '不支持设置“始终允许”：') &&
          (
            t2 === ': it can reach your messages, files or the web.' ||
            t2 === ': it can reach your messages, files, or the web.' ||
            t2 === '——它可访问您的消息、文件或网络。'
          )
        ) {
          setTextNodeValueIfChanged(children[0], '不支持设置“始终允许”：');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '——它可访问您的消息、文件或网络。');
          return true;
        }
        if (
          (t0 === "You're in control — the agent has stopped. Finish in " || t0 === '由您接管中——智能体已停止。请在以下应用中完成操作：') &&
          (t2 === ', then message the agent if you want it to continue.' || t2 === '，如需智能体继续执行请再发消息。')
        ) {
          setTextNodeValueIfChanged(children[0], '由您接管中——智能体已停止。请在以下应用中完成操作：');
          if (t1.trim() === 'the app') {
            setTextNodeValueIfChanged(children[1], '该应用');
          } else {
            translatedNodes.set(children[1], t1);
          }
          setTextNodeValueIfChanged(children[2], '，如需智能体继续执行请再发消息。');
          return true;
        }
        if ((t0 === 'Already turned on ' || t0 === '已开启 ') && (t2 === '?' || t2 === '？')) {
          setTextNodeValueIfChanged(children[0], '已开启 ');
          const midCn = translateString(t1);
          if (midCn && midCn !== t1) {
            setTextNodeValueIfChanged(children[1], midCn);
          } else {
            translatedNodes.set(children[1], t1);
          }
          setTextNodeValueIfChanged(children[2], '？');
          return true;
        }
        if (
          (t0 === 'Error: Artifacts from ' || t0 === '错误：来自') &&
          (t2 === ' conversations are not available here.' || t2 === '对话的产物在此处不可用。')
        ) {
          const sMap = { remote: '远程', 'personal agents': '个人智能体', 'team agents': '团队智能体', cloud: '云端' };
          const midCn = sMap[t1.trim().toLowerCase()] || t1;
          setTextNodeValueIfChanged(children[0], '错误：来自');
          setTextNodeValueIfChanged(children[1], midCn);
          setTextNodeValueIfChanged(children[2], '对话的产物在此处不可用。');
          return true;
        }
        if (
          (t0 === 'You have ' || t0 === '您拥有 ' || t0 === '您拥有') &&
          (t2.trim() === '— use it now to restore 100%.' || t2 === '——立即使用以恢复至 100%。')
        ) {
          const itemTrim = t1.trim();
          const itemCn = itemTrim === 'a banked reset' ? '1 次备用重置' : translateString(itemTrim);
          setTextNodeValueIfChanged(children[0], /^[\u4e00-\u9fff]/.test(itemCn) ? '您拥有' : '您拥有 ');
          setTextNodeValueIfChanged(children[1], itemCn);
          setTextNodeValueIfChanged(children[2], '——立即使用以恢复至 100%。');
          return true;
        }
        if (
          t1.trim() &&
          (t0 === "Couldn't delete cookies for " || t0 === 'Couldn’t delete cookies for ' || t0 === '无法删除 ') &&
          (t2 === '. Try again.' || t2 === ' 的 Cookie，请重试。')
        ) {
          setTextNodeValueIfChanged(children[0], '无法删除 ');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], ' 的 Cookie，请重试。');
          return true;
        }
        if (
          (t0 === 'No sites match “' || t0 === 'No sites match "' || t0 === '没有匹配“') &&
          (t2 === '”.' || t2 === '".' || t2 === '”的站点。')
        ) {
          setTextNodeValueIfChanged(children[0], '没有匹配“');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '”的站点。');
          return true;
        }
      }
      // 2b) v2.38.0 四段 TextNode：Banked Reset 横幅 / Finish in {app} / Could not load {name}: {msg}
      if (children.length === 4 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const b0 = children[0].nodeValue || '';
        const b1 = children[1].nodeValue || '';
        const b2 = children[2].nodeValue || '';
        const b3 = children[3].nodeValue || '';
        if (
          (b0 === 'You have ' || b0 === '您拥有 ' || b0 === '您拥有') &&
          (b3 === '— use it now to restore 100%.' || b3 === '——立即使用以恢复至 100%。')
        ) {
          const itemTrim = b1.trim();
          const itemCn = itemTrim === 'a banked reset' ? '1 次备用重置' : translateString(itemTrim);
          setTextNodeValueIfChanged(children[0], /^[\u4e00-\u9fff]/.test(itemCn) ? '您拥有' : '您拥有 ');
          setTextNodeValueIfChanged(children[1], itemCn);
          setTextNodeValueIfChanged(children[2], '');
          setTextNodeValueIfChanged(children[3], '——立即使用以恢复至 100%。');
          return true;
        }
        if (
          (b0 === "You're in control — the agent has stopped. Finish in" || b0 === 'You’re in control — the agent has stopped. Finish in' || b0 === '由您接管中——智能体已停止。请在' || b0 === '由您接管中——智能体已停止。请在 ') &&
          (b1 === ' ' || b1 === '') &&
          b2.trim() &&
          (b3 === ', then message the agent if you want it to continue.' || b3 === '中完成操作，如需智能体继续执行请再发消息。' || b3 === ' 中完成操作，如需智能体继续执行请再发消息。')
        ) {
          const appTrim = b2.trim();
          const isGenericApp = appTrim === 'the app' || appTrim === '该应用';
          setTextNodeValueIfChanged(children[0], isGenericApp ? '由您接管中——智能体已停止。请在' : '由您接管中——智能体已停止。请在 ');
          setTextNodeValueIfChanged(children[1], '');
          if (isGenericApp) {
            setTextNodeValueIfChanged(children[2], '该应用');
          } else {
            translatedNodes.set(children[2], b2);
          }
          setTextNodeValueIfChanged(children[3], isGenericApp ? '中完成操作，如需智能体继续执行请再发消息。' : ' 中完成操作，如需智能体继续执行请再发消息。');
          return true;
        }
        if (
          (b0 === 'Could not load ' || b0 === '无法加载 ') &&
          b1.trim() &&
          (b2 === ': ' || b2 === '：')
        ) {
          setTextNodeValueIfChanged(children[0], '无法加载 ');
          translatedNodes.set(children[1], b1);
          setTextNodeValueIfChanged(children[2], '：');
          translatedNodes.set(children[3], b3);
          return true;
        }
      }
      // 3) v2.38.0 五段 TextNode：上下文 Token 用量 & 敏感操作确认提示
      if (children.length === 5 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const p0 = children[0].nodeValue || '';
        const p1 = children[1].nodeValue || '';
        const p2 = children[2].nodeValue || '';
        const p3 = children[3].nodeValue || '';
        const p4 = children[4].nodeValue || '';
        if (
          (p1 === ' of' || p1 === ' / ') &&
          (p2 === ' ' || p2 === '') &&
          (p4 === ' tokens' || p4 === ' Token')
        ) {
          translatedNodes.set(children[0], p0);
          setTextNodeValueIfChanged(children[1], ' / ');
          setTextNodeValueIfChanged(children[2], '');
          translatedNodes.set(children[3], p3);
          setTextNodeValueIfChanged(children[4], ' Token');
          return true;
        }
        if (
          (p2 === 'Open ' || p2 === '请打开 ' || p2 === '请打开') &&
          (
            p4 === ' to approve or take over.' ||
            p4 === ' to review and allow this action.' ||
            p4 === ' 以批准或接管。' ||
            p4 === '以批准或接管。' ||
            p4 === ' 以审查并允许此操作。' ||
            p4 === '以审查并允许此操作。'
          )
        ) {
          const headCn = translateString(p0);
          setTextNodeValueIfChanged(children[0], headCn);
          setTextNodeValueIfChanged(children[1], '');
          const isReviewAllow = p4.includes('review and allow') || p4.includes('审查并允许');
          const tailGeneric = isReviewAllow ? '以审查并允许此操作。' : '以批准或接管。';
          const tailSpaced = isReviewAllow ? ' 以审查并允许此操作。' : ' 以批准或接管。';
          const trimmedApp = p3.trim();
          const isGenericApp = trimmedApp === 'the app' || trimmedApp === '应用' || trimmedApp === 'the desktop app' || trimmedApp === '桌面应用';
          if (isGenericApp) {
            const genericName = (trimmedApp === 'the desktop app' || trimmedApp === '桌面应用') ? '桌面应用' : '应用';
            setTextNodeValueIfChanged(children[2], '请打开');
            setTextNodeValueIfChanged(children[3], genericName);
            setTextNodeValueIfChanged(children[4], tailGeneric);
          } else {
            setTextNodeValueIfChanged(children[2], '请打开 ');
            translatedNodes.set(children[3], p3);
            setTextNodeValueIfChanged(children[4], tailSpaced);
          }
          return true;
        }
      }
      // 4) v2.38.0 七段 TextNode：Delete All {agents} Data? 确认弹窗正文
      if (children.length === 7 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const d0 = children[0].nodeValue || '';
        const d2 = children[2].nodeValue || '';
        const d4 = children[4].nodeValue || '';
        const d6 = children[6].nodeValue || '';
        if (
          (d0 === 'This permanently deletes all of your ' || d0 === '此操作将永久删除您的所有') &&
          (d2.startsWith(' conversations, projects, scheduled tasks') || d2.startsWith('对话、项目、定时任务')) &&
          (d4.includes('Data in the desktop app and your Google account') || d4.includes('桌面应用和您的 Google 账户中的数据'))
        ) {
          const aMap = {
            'remote agents': '远程智能体',
            'personal agents': '个人智能体',
            'team agents': '团队智能体',
            'cloud agents': '云端智能体',
          };
          const mapAgent = (raw) => aMap[raw.trim().toLowerCase()] || translateString(raw.trim());
          setTextNodeValueIfChanged(children[0], '此操作将永久删除您的所有');
          setTextNodeValueIfChanged(children[1], mapAgent(children[1].nodeValue || ''));
          setTextNodeValueIfChanged(children[2], '对话、项目、定时任务、已连接插件和设置，并停止所有正在运行的');
          setTextNodeValueIfChanged(children[3], mapAgent(children[3].nodeValue || ''));
          setTextNodeValueIfChanged(children[4], '。此操作无法撤销。桌面应用和您的 Google 账户中的数据不受影响，之后您仍可继续使用');
          setTextNodeValueIfChanged(children[5], mapAgent(children[5].nodeValue || ''));
          setTextNodeValueIfChanged(children[6], d6.includes('afterwards') || d6 === '。' ? '。' : d6);
          return true;
        }
      }
      return false;
    }

    // 锚点拼句仅用于“非空文本节点 + 内联锚点元素”混排句；纯元素兄弟列表（如菜单分组 <div>Version 2.39.0</div><div role="menuitem">Check for Updates</div>
    // 或并排 <span> 堆栈）与块级/列表项容器绝不应无缝拼接走整句/前缀正则，避免将未命中的兄弟项写入 translatedNodes 导致永久漏翻
    if (!slots.some(s => s.type === 'text')) return false;
    const containerRole = element.getAttribute ? (element.getAttribute('role') || '').trim().toLowerCase() : '';
    if (containerRole && COMBINED_SENTENCE_CONTAINER_BLOCK_ROLES.has(containerRole)) return false;
    for (let i = 0; i < anchors.length; i++) {
      const anchorEl = anchors[i].node;
      const anchorTag = (anchorEl.tagName || '').toUpperCase();
      if (COMBINED_SENTENCE_NON_INLINE_TAGS.has(anchorTag)) return false;
      const anchorRole = anchorEl.getAttribute ? (anchorEl.getAttribute('role') || '').trim().toLowerCase() : '';
      if (anchorRole && COMBINED_SENTENCE_NON_INLINE_ROLES.has(anchorRole)) return false;
    }

    let fullText = '';
    for (const child of children) {
      fullText += child.nodeType === Node.TEXT_NODE ? child.nodeValue : (child.textContent || '');
    }
    const key = fullText.trim();
    if (!key || !/[A-Za-z]/.test(key)) return false;

    let translated = Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : lowerDictionary.get(key.toLowerCase());
    if (!translated) translated = translateString(key);
    if (!translated || translated === key) return false;

    let probe = 0;
    for (const a of anchors) {
      const isReplayLeadingNum =
        probe === 0 &&
        /^\d+$/.test(a.anchorText) &&
        /^\d+\s+of\s+\d+(?:\s*·|$)/i.test(key) &&
        translated.indexOf(a.anchorText, 0) === 0;
      if (!a.anchorText || (a.anchorText.length < 2 && !isReplayLeadingNum)) return false;
      let idx = translated.indexOf(a.anchorText, probe);
      let matchedText = a.anchorText;
      let shouldTranslateAnchor = false;
      if (idx < 0 && !a.isProtectedAnchor) {
        const anchorCn = translateString(a.anchorText);
        if (anchorCn && anchorCn !== a.anchorText && anchorCn.length >= 2) {
          idx = translated.indexOf(anchorCn, probe);
          if (idx >= 0) {
            matchedText = anchorCn;
            shouldTranslateAnchor = true;
          }
        }
      }
      if (idx < 0) return false;
      a.start = idx;
      a.end = idx + matchedText.length;
      a.newAnchorText = shouldTranslateAnchor ? matchedText : null;
      probe = a.end;
    }

    // 按锚点区间校验每个非空译文片段是否都有对应文本槽位可承载（含 space 文本节点），杜绝中英文语序倒装导致的静默丢字或双锚点粘连
    const gapSlots = Array.from({ length: anchors.length + 1 }, () => []);
    let curGap = 0;
    for (const s of slots) {
      if (s.type === 'anchor') {
        curGap++;
      } else {
        gapSlots[curGap].push(s);
      }
    }

    const gapTexts = [];
    for (let g = 0; g <= anchors.length; g++) {
      const segStart = g === 0 ? 0 : anchors[g - 1].end;
      const segEnd = g < anchors.length ? anchors[g].start : translated.length;
      const segVal = translated.slice(segStart, segEnd);
      if (segVal.length > 0 && gapSlots[g].length === 0) {
        return false;
      }
      gapTexts.push(segVal);
    }

    for (let g = 0; g <= anchors.length; g++) {
      const list = gapSlots[g];
      if (list.length > 0) {
        // 优先回填至本区间首个非空 text 槽并清空周围 space 槽（兼容官方 6 节点空白夹层结构），仅当本区间全为 space 槽时才写回首个 space 槽（如双锚点间距）
        const targetSlot = list.find(item => item.type === 'text') || list[0];
        for (let j = 0; j < list.length; j++) {
          setTextNodeValueIfChanged(list[j].node, list[j] === targetSlot ? gapTexts[g] : '');
        }
      }
      if (g < anchors.length) {
        const anc = anchors[g];
        const targetLeaf = anc.leafTextNode || anc.node.firstChild;
        if (anc.newAnchorText && targetLeaf && targetLeaf.nodeType === Node.TEXT_NODE) {
          setTextNodeValueIfChanged(targetLeaf, anc.newAnchorText);
        } else if (targetLeaf && targetLeaf.nodeType === Node.TEXT_NODE) {
          // 显式记录原样保留的英文锚点，防止后续 translateNode 递归误译其内部名称（如对话/项目名 "Settings" / "Plan"）
          translatedNodes.set(targetLeaf, targetLeaf.nodeValue);
        }
      }
    }
    return true;
  }

  // 收集元素下安全的叶子文本节点（排除 SVG / STYLE / SCRIPT / MATH，绝不触碰 Element 结构；双上限早退防止 O(N*depth) 与空壳子树遍历）
  function collectSafeLeafTextNodes(rootEl, out, maxCount = 9, budget = { visited: 0, maxVisited: 32 }) {
    if (!rootEl || !rootEl.childNodes || out.length >= maxCount || budget.visited >= budget.maxVisited) return;
    for (let i = 0; i < rootEl.childNodes.length; i++) {
      if (out.length >= maxCount || budget.visited >= budget.maxVisited) return;
      const ch = rootEl.childNodes[i];
      if (ch.nodeType === Node.TEXT_NODE) {
        if (ch.nodeValue && ch.nodeValue.trim()) {
          out.push(ch);
          if (out.length >= maxCount) return;
        }
      } else if (ch.nodeType === Node.ELEMENT_NODE) {
        if (++budget.visited > budget.maxVisited) return;
        if (isNonComposerProtectedSelf(ch)) {
          continue;
        }
        collectSafeLeafTextNodes(ch, out, maxCount, budget);
      }
    }
  }

  // 判定文本节点是否位于 Swarm 未读分割线内（<div class="divider" data-testid="swarm-unread-divider">New</div>）
  function isSwarmUnreadDividerTextNode(node) {
    let cur = node && node.parentElement;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const tid = cur.getAttribute ? cur.getAttribute('data-testid') : null;
        if (tid === 'swarm-unread-divider') return true;
        if (cur.classList && cur.classList.contains('divider')) {
          const tag = (cur.tagName || '').toUpperCase();
          const role = cur.getAttribute ? cur.getAttribute('role') : null;
          if (tag !== 'BUTTON' && role !== 'button') return true;
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  // 判定文本节点是否位于非按钮类角标胶囊内（如模型选择器 tagTitle 或步骤前缀 "New"）
  function isNewBadgeTextNode(node) {
    const parent = node && node.parentElement;
    if (!parent || typeof parent.closest !== 'function') return false;
    if (parent.closest('[data-testid="sidecar-new-button"]')) return false;
    const badgeEl = parent.closest('.rounded-full, .bg-secondary.rounded');
    if (!badgeEl) return false;
    const role = badgeEl.getAttribute ? badgeEl.getAttribute('role') : null;
    if ((badgeEl.tagName || '').toUpperCase() === 'BUTTON' || role === 'button') return false;
    return true;
  }

  // 判定文本节点是否位于上下文窗口用量明细面板内（此时 "Free" 指剩余 Token，而非计费档位“免费”）
  function isContextUsagePanelTextNode(node) {
    const parent = node && node.parentElement;
    if (!parent || typeof parent.closest !== 'function') return false;
    return Boolean(parent.closest('[data-testid="context-usage-panel"]'));
  }

  function isMcpStoreApprovedBadgeTextNode(node) {
    const el = node && node.parentElement;
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if ((el.tagName || '').toUpperCase() !== 'SPAN') return false;
    if (isMcpStoreRowTitleSelf(el)) return false;
    return hasAncestorTestIdWithin(el, t => t === 'mcp-store-row', 5);
  }

  const RELATIVE_TIME_UNITS = { m: '分钟', h: '小时', d: '天', w: '周', mo: '个月', y: '年' };

  function formatRelativeTime(value, compact) {
    if (value === (compact ? 'now' : 'just now')) return '刚刚';
    const pattern = compact ? /^(\d{1,4})(mo|[mhdwy])$/ : /^(\d{1,4})(mo|[mhdwy]) ago$/;
    const age = pattern.exec(value);
    return age ? age[1] + ' ' + RELATIVE_TIME_UNITS[age[2]] + '前' : null;
  }

  function isFinalAppButton(el) {
    if (el?.tagName !== 'BUTTON') return false;
    const id = el.getAttribute?.('data-testid');
    return id === 'computer-live-final-open-app' || id === 'computer-live-final-lightbox-open-app';
  }

  // 仅处理有明确界面标识的短词和名称插值，避免将用户的应用名、工具名等再次查词。
  function translateScopedText(el, value) {
    if (!el) return null;
    // 侧栏时间省略 ago，消息时间带日期提示。两者均限定到各自的时间标签。
    if (el.tagName === 'SPAN' && el.hasAttribute?.('data-screenshot-volatile')) {
      if (el.classList?.contains('tabular-nums') && el.classList.contains('text-right') &&
          hasAncestorTestIdWithin(el, t => t === 'conversation-row-sidebar', 8)) {
        return formatRelativeTime(value, true);
      }
      if (el.hasAttribute('data-tooltip-id') && el.classList?.contains('text-muted-foreground') &&
          el.classList.contains('whitespace-nowrap') && el.classList.contains('px-1')) {
        return formatRelativeTime(value, false);
      }
    }
    if (el.tagName === 'SPAN' && el.parentElement?.getAttribute?.('data-testid') === 'worked-for-collapsible') {
      const elapsed = /^(?:Worked for|已工作|处理用时) (\d+[dhms](?: \d+[hms]){0,2})$/.exec(value);
      if (elapsed) return '总耗时 ' + formatDurationCn(elapsed[1]);
    }
    if (value === 'Yes' && (el.getAttribute?.('data-testid') === 'home-migrate-card-yes' ||
        hasAncestorTestIdWithin(el, t => t === 'home-migrate-card-yes', 2))) return '前往导入';
    if (value.startsWith('Found ') && hasAncestorTestIdWithin(el, t => t === 'home-migrate-card', 4)) {
      const apps = /^Found (.+) on this computer\.$/.exec(value);
      if (apps) return '在本机检测到 ' + apps[1] + '。';
    }
    if (value.startsWith('Tools: ') && hasAncestorTestIdWithin(el, t => t === 'plugin-hooks-caution-list', 4)) {
      return '工具：' + value.slice(7);
    }
    if (value === 'Arguments' && el.tagName === 'H2' && hasAncestorTestIdWithin(el, t => t === 'automation-raw-args', 3)) {
      return '参数';
    }
    if (el.tagName === 'TIME' && (el.getAttribute?.('data-testid') === 'computer-live-final-timestamp' ||
        hasAncestorTestIdWithin(el, t => t === 'computer-live-final-lightbox', 8))) {
      if (value === 'Just now') return '刚刚';
      const minutes = /^([1-9]|[1-5]\d)m ago$/.exec(value);
      if (minutes) return minutes[1] + ' 分钟前';
    }
    if (value.startsWith('Open ') && value !== 'Open app' && (isFinalAppButton(el) || isFinalAppButton(el.parentElement))) {
      return '打开 ' + value.slice(5);
    }
    if (value.includes('\n\n') && hasAncestorTestIdWithin(el, t => t === 'telemetry-setting-row', 6)) {
      return value.split('\n\n').map(translateString).join('\n\n');
    }
    return null;
  }

  function translateTextNode(node) {
    const original = node.nodeValue;
    if (node.parentElement && node.parentElement.tagName === 'P' && trySettingsSearchEmptyTranslation(node.parentElement)) return;
    if (!original || !original.trim()) return;
    if (translatedNodes.get(node) === original) return;
    if (tryMcpSearchEmptyTranslation(node.parentElement)) return;
    const trimmed = original.trim();
    const scoped = translateScopedText(node.parentElement, trimmed);
    const translated = scoped !== null ? replaceTrimmed(original, trimmed, scoped)
      : (trimmed === 'New' && isSwarmUnreadDividerTextNode(node))
      ? replaceTrimmed(original, trimmed, '新消息')
      : (trimmed === 'New' && isNewBadgeTextNode(node))
        ? replaceTrimmed(original, trimmed, '新')
        : (trimmed === 'Free' && isContextUsagePanelTextNode(node))
          ? replaceTrimmed(original, trimmed, '剩余')
          : (trimmed === 'Approved' && isMcpStoreApprovedBadgeTextNode(node))
            ? replaceTrimmed(original, trimmed, '已批准')
            : translateString(original);
    if (original !== translated) {
      node.nodeValue = translated;
      translatedNodes.set(node, translated);
    } else {
      translatedNodes.set(node, original);
    }
  }

  const COMPOSER_ARIA_ALLOWED = new Set(['Message input']);
  const VOICE_BUTTON_ARIA_ALLOWED = new Set(['Start Voice mode', 'End Voice mode']);

  function isNonComposerProtectedSelf(cur, ignoreCursorText = false) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    if (!ignoreCursorText && syncPassNonComposerSelfCache) {
      const hit = syncPassNonComposerSelfCache.get(cur);
      if (hit !== undefined) return hit;
    }
    const res = computeNonComposerProtectedSelf(cur, ignoreCursorText);
    if (!ignoreCursorText && syncPassNonComposerSelfCache) {
      syncPassNonComposerSelfCache.set(cur, res);
    }
    return res;
  }

  function computeNonComposerProtectedSelf(cur, ignoreCursorText) {
    const curTag = (cur.tagName || '').toUpperCase();
    const tid = cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '';
    let ancMask;
    let isSelfMd;
    let parentTrigger;
    if (syncPassAncCache && cur !== document.body && cur !== document.documentElement) {
      const ctx = getPassAncContext(cur);
      ancMask = ctx.ancMask;
      const p = cur.parentElement;
      const pCtx = (p && p !== document.body && p !== document.documentElement)
        ? getPassAncContext(p)
        : EMPTY_ANC_CTX;
      isSelfMd = Boolean(
        (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) ||
        (hasAttr(cur, 'data-markdown-root') && !ctx.inUiMarkdownChrome)
      );
      if (p && p !== document.body && p !== document.documentElement) {
        if (pCtx.directThinkingTrigger === undefined) {
          pCtx.directThinkingTrigger = findDirectThinkingTriggerChild(p);
        }
        parentTrigger = pCtx.directThinkingTrigger;
      } else {
        parentTrigger = null;
      }
    } else {
      isSelfMd = isProtectedMarkdownElement(cur);
    }
    if (CODE_OR_LITERAL_TAGS.has(curTag) || curTag === 'SCRIPT' || curTag === 'STYLE' || curTag === 'NOSCRIPT' || isFontIconElement(cur) || isSwarmProtectedElement(cur) || isSelfMd) {
      return true;
    }
    if (
      ((tid === 'project-header' || (curTag === 'BUTTON' && cur.getAttribute && cur.getAttribute('data-project-card') === 'true')) && !isSystemGroupProjectHeader(cur)) ||
      isProtectedProjectNameSelf(cur, tid, curTag, ancMask) ||
      isProtectedFileOrDirectorySelf(cur, tid, curTag, ancMask)
    ) {
      return true;
    }
    if (tid === 'user-message-content') return true;
    if (cur.getAttribute && (
      cur.getAttribute('role') === 'code' ||
      cur.getAttribute('data-language') ||
      cur.getAttribute('data-code') ||
      cur.getAttribute('data-line') ||
      cur.getAttribute('data-line-number')
    )) {
      return true;
    }
    if (cur.classList && (
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('thought-content') ||
      cur.classList.contains('thinking-content') ||
      cur.classList.contains('thought-box') ||
      cur.classList.contains('cursor-edit') ||
      (!ignoreCursorText && cur.classList.contains('cursor-text')) ||
      cur.classList.contains('monaco-editor') ||
      cur.classList.contains('editor-instance') ||
      cur.classList.contains('katex') ||
      cur.classList.contains('katex-display') ||
      cur.classList.contains('katex-html') ||
      cur.classList.contains('mjx-container')
    )) {
      return true;
    }
    if (cur.className && typeof cur.className === 'string') {
      const lowerClass = cur.className.toLowerCase();
      if (lowerClass.includes('code-line') || lowerClass.includes('view-line') || codeClassPattern.test(cur.className)) {
        return true;
      }
    }
    const trigger = parentTrigger !== undefined ? parentTrigger : findDirectThinkingTriggerChild(cur.parentElement);
    if (trigger && cur !== trigger && (!trigger.contains || !trigger.contains(cur))) {
      return true;
    }
    return false;
  }

  function isProtectedFromComposerLabel(node) {
    let cur = node && node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (syncPassNonComposerTreeCache) {
      if (!cur || cur === document.body || cur === document.documentElement) return false;
      const hit = syncPassNonComposerTreeCache.get(cur);
      if (hit !== undefined) return hit;
      const res = isNonComposerProtectedSelf(cur) || isProtectedFromComposerLabel(cur.parentElement);
      syncPassNonComposerTreeCache.set(cur, res);
      return res;
    }
    while (cur && cur !== document.body) {
      if (isNonComposerProtectedSelf(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function hasEditableAncestor(node) {
    let cur = node ? node.parentElement : null;
    while (cur && cur !== document.body) {
      if (isEditableSurface(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function translateComposerLabel(node, skipAncestorCheck = false) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE || !node.getAttribute) return;
    const label = node.getAttribute('aria-label');
    if (!label) return;
    const trimmed = label.trim();
    const upperTag = (node.tagName || '').toUpperCase();
    const role = node.getAttribute('role');
    const testId = node.getAttribute('data-testid');
    let eligible = false;
    let isComposerSurface = false;
    let isSelfSkippedControl = false;
    if (COMPOSER_ARIA_ALLOWED.has(trimmed)) {
      eligible = role === 'textbox' || role === 'combobox' || upperTag === 'TEXTAREA';
      isComposerSurface = eligible && isEditableSurface(node);
    } else if (VOICE_BUTTON_ARIA_ALLOWED.has(trimmed)) {
      eligible = upperTag === 'BUTTON';
    } else if (upperTag === 'BUTTON' && testId === 'project-selector-trigger' && trimmed.startsWith('Select project, current: ')) {
      eligible = true;
      isSelfSkippedControl = true;
    } else if (upperTag === 'SVG' && role === 'img' && trimmed === 'Remote Control link') {
      eligible = true;
      isSelfSkippedControl = true;
    }
    if (!eligible) return;
    if (isComposerSurface) {
      // 官方 Lexical 编辑器本体带有 cursor-text 交互样式：仅豁免其自身 cursor-text，严格复用全部祖先保护链并拒绝嵌套编辑区
      if (isNonComposerProtectedSelf(node, true) || hasEditableAncestor(node)) return;
      if (!skipAncestorCheck && isProtectedFromComposerLabel(node.parentElement)) return;
    } else if (isSelfSkippedControl) {
      // project-selector-trigger 与二维码 SVG 自身命中保护剪枝，仅校验其父级祖先不在代码/消息隔离区内
      if (!skipAncestorCheck && isProtectedFromComposerLabel(node.parentElement)) return;
    } else if (!skipAncestorCheck && isProtectedFromComposerLabel(node)) {
      return;
    }
    const translated = translateString(label);
    if (translated && translated !== label) {
      node.setAttribute('aria-label', translated);
    }
  }

  function isEditableSurface(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return Boolean(node.isContentEditable || (node.getAttribute && (
      node.getAttribute('contenteditable') === 'true' ||
      node.getAttribute('data-lexical-editor') === 'true'
    )));
  }

  function isComposerSubtreeRoot(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    if (node.classList && (node.classList.contains('chat-input') || node.classList.contains('input-area'))) {
      return true;
    }
    return isEditableSurface(node) || Boolean(node.getAttribute && (
      node.getAttribute('role') === 'textbox' ||
      node.getAttribute('role') === 'combobox'
    ));
  }

  function translateComposerLabelsInSubtree(rootNode) {
    if (!rootNode || rootNode.nodeType !== Node.ELEMENT_NODE) return;
    if (isEditableSurface(rootNode)) {
      translateComposerLabel(rootNode, false);
      return;
    }
    if (isProtectedFromComposerLabel(rootNode)) return;
    const walk = (el) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (isEditableSurface(el)) {
        // 抵达真实编辑区本体（contenteditable / Lexical）后仅尝试翻译其自身无障碍标签并立即剪枝，绝不遍历用户草稿子节点
        translateComposerLabel(el, true);
        return;
      }
      const elTag = (el.tagName || '').toUpperCase();
      if ((elTag === 'BUTTON' && el.getAttribute && el.getAttribute('data-testid') === 'project-selector-trigger') || elTag === 'SVG') {
        translateComposerLabel(el, true);
        return;
      }
      if (isNonComposerProtectedSelf(el)) return;
      translateComposerLabel(el, true);
      if (el.shadowRoot) {
        observeRoot(el.shadowRoot);
        const srChildren = el.shadowRoot.childNodes;
        for (let i = 0; srChildren && i < srChildren.length; i++) {
          walk(srChildren[i]);
        }
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i]);
      }
    };
    walk(rootNode);
  }

  // 仅限 aria-label 属性的插件/主题/市场动作标签（避免正文标题如 "Adding React Router" / "Details for my workflow" 被误译）
  function translateAriaActionLabel(text) {
    if (!text || typeof text !== 'string') return text;
    const trimmed = text.trim();
    const mAria = trimmed.match(/^(Adding|Enabling|Apply|Applied)\s+([^\r\n]{1,80})$/);
    if (mAria) {
      const prefixMap = {
        Adding: '正在添加 ',
        Enabling: '正在启用 ',
        Apply: '应用 ',
        Applied: '已应用 '
      };
      const fixed = prefixMap[mAria[1]] + mAria[2];
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mPluginsIn = trimmed.match(/^Plugins in ([^\r\n]{1,80})$/);
    if (mPluginsIn) {
      const cat = mPluginsIn[1];
      const catCn = translateString(cat);
      const fixed = cat === 'Featured'
        ? '精选插件'
        : (/[A-Za-z0-9]$/.test(catCn) ? catCn + ' 插件' : catCn + '插件');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mDetailsFor = trimmed.match(/^Details for ([^\r\n]{1,80})$/);
    if (mDetailsFor) {
      const targetCn = translateString(mDetailsFor[1]);
      const fixed = '查看 ' + targetCn + ' 的详情';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mInstall = trimmed.match(/^Install ([^\r\n.!?]{1,80})$/);
    if (mInstall && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(mInstall[1])) {
      const targetCn = translateString(mInstall[1]);
      const fixed = '安装 ' + targetCn;
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mPermFor = trimmed.match(/^Permission for ([^\r\n]{1,80})$/);
    if (mPermFor) {
      const app = mPermFor[1];
      const fixed = app + (/[\u4e00-\u9fff]$/.test(app) ? '的权限' : ' 的权限');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mUploadRemote = trimmed.match(/^Upload ([^\r\n]{1,80}) to Remote$/);
    if (mUploadRemote) {
      const name = mUploadRemote[1];
      const fixed = '将 ' + name + ' 上传至远程';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mRelaunch = trimmed.match(/^Relaunch ([^\r\n]{1,80}) for ([^\r\n]{1,80})$/);
    if (mRelaunch) {
      const paneCn = translateString(mRelaunch[2]);
      const fixed = mRelaunch[1].toLowerCase() === 'the app'
        ? padCjk('为', paneCn, '重新启动应用')
        : padCjk('为', paneCn, '重新启动 ' + mRelaunch[1]);
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mCookiesFor = trimmed.match(/^(Import|Update) cookies for ([^\r\n]{1,120})$/);
    if (mCookiesFor) {
      const fixed = (mCookiesFor[1] === 'Import' ? '导入 ' : '更新 ') + mCookiesFor[2] + ' 的 Cookie';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTrust = trimmed.match(/^Trust ([^\r\n]{1,160})$/);
    if (mTrust) {
      const fixed = '信任 ' + mTrust[1];
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mMoreActions = trimmed.match(/^More actions for ([^\r\n]{1,120})$/);
    if (mMoreActions) {
      const target = mMoreActions[1];
      const fixed = target + (/[\u4e00-\u9fff]$/.test(target) ? '的更多操作' : ' 的更多操作');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mFilterSkills = trimmed.match(/^Filter skills and rules:\s*([^\r\n]{1,60})$/);
    if (mFilterSkills) {
      const catRaw = mFilterSkills[1].trim();
      const catMap = { All: '全部', Personal: '个人', Workspace: '工作区', Global: '全局', 'Built-in': '内置', Plugin: '插件', Remote: '远程', Local: '本地' };
      const fixed = '筛选技能与规则：' + (catMap[catRaw] || translateString(catRaw));
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTabAction = trimmed.match(/^(Mute|Unmute|Unpin) ([^\r\n]{1,120})$/);
    if (mTabAction) {
      const opMap = { Mute: '静音', Unmute: '取消静音', Unpin: '取消固定' };
      const targetMap = { Browser: '浏览器', Tab: '标签页', Preview: '预览', Terminal: '终端', Project: '项目', Workspace: '工作区' };
      const rawTarget = mTabAction[2];
      const mapped = targetMap[rawTarget];
      const fixed = mapped ? opMap[mTabAction[1]] + mapped : opMap[mTabAction[1]] + ' ' + rawTarget;
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTabRole = trimmed.match(/^(Browser|Preview|Files|Review|Changes|Overview|Terminal|Artifacts|Console|Output|Problems|Side Question) tab(?:,\s*([^\r\n]{1,60}))?$/);
    if (mTabRole) {
      const tabMap = {
        Browser: '浏览器', Preview: '预览', Files: '文件', Review: '审核', Changes: '变更',
        Overview: '概览', Terminal: '终端', Artifacts: '产物', Console: '控制台',
        Output: '输出', Problems: '问题', 'Side Question': '侧边提问'
      };
      const suffix = mTabRole[2] ? '，' + translateString(mTabRole[2]) : '';
      const fixed = tabMap[mTabRole[1]] + '标签页' + suffix;
      return replaceTrimmed(text, trimmed, fixed);
    }
    // v2.41.1 仅限 aria-label 的操作动词标签（严禁放入全局 translateString，避免正文误译）
    const mAriaOpenMedia = trimmed.match(/^Open (image|video) (\d+) of (\d+)(?:,\s*([^\r\n]{1,160}?))?(?:,\s*(\d+) more)?$/);
    if (mAriaOpenMedia) {
      const head = (mAriaOpenMedia[1] === 'image' ? '打开图片 ' : '打开视频 ') + mAriaOpenMedia[2] + ' / ' + mAriaOpenMedia[3];
      const mid = mAriaOpenMedia[4] ? '：' + mAriaOpenMedia[4] : '';
      const extra = mAriaOpenMedia[5] ? '，还有 ' + mAriaOpenMedia[5] + ' 项' : '';
      return replaceTrimmed(text, trimmed, head + mid + extra);
    }
    const mAriaViewAttach = trimmed.match(/^View (image|video) attachment (\d+)$/);
    if (mAriaViewAttach) {
      return replaceTrimmed(text, trimmed, (mAriaViewAttach[1] === 'image' ? '查看图片附件 ' : '查看视频附件 ') + mAriaViewAttach[2]);
    }
    const mAriaRunNow = trimmed.match(/^Run ([^\r\n]{1,120}) now$/);
    if (mAriaRunNow) {
      return replaceTrimmed(text, trimmed, '立即运行“' + mAriaRunNow[1] + '”');
    }
    const mAriaThreads = trimmed.match(/^(Expand|Collapse) threads for ([^\r\n]{1,120})$/);
    if (mAriaThreads) {
      return replaceTrimmed(text, trimmed, (mAriaThreads[1] === 'Expand' ? '展开 ' : '折叠 ') + mAriaThreads[2] + ' 的话题');
    }
    const mAriaRevPerm = trimmed.match(/^Review permissions for ([^\r\n]{1,120})$/);
    if (mAriaRevPerm) {
      return replaceTrimmed(text, trimmed, '审查 ' + mAriaRevPerm[1] + ' 的权限');
    }
    const mAriaResetDef = trimmed.match(/^Reset ([^\r\n]{1,120}) to default$/);
    if (mAriaResetDef) {
      return replaceTrimmed(text, trimmed, '将“' + mAriaResetDef[1] + '”重置为默认');
    }
    const mAriaRemList = trimmed.match(/^Remove ([^\r\n]{1,120}) from list$/);
    if (mAriaRemList) {
      return replaceTrimmed(text, trimmed, '从列表中移除“' + mAriaRemList[1] + '”');
    }
    const mAriaMoveLang = trimmed.match(/^Move ([^\r\n]{1,80}) (earlier|later)$/);
    if (mAriaMoveLang) {
      return replaceTrimmed(text, trimmed, '将 ' + mAriaMoveLang[1] + (mAriaMoveLang[2] === 'earlier' ? ' 向前移动' : ' 向后移动'));
    }
    const mAriaShowFolder = trimmed.match(/^Show ([^\r\n]{1,160}) in folder$/);
    if (mAriaShowFolder) {
      return replaceTrimmed(text, trimmed, '在文件夹中显示“' + mAriaShowFolder[1] + '”');
    }
    const mAriaAddLabel = trimmed.match(/^Add label for ([^\r\n]{1,120})$/);
    if (mAriaAddLabel) {
      return replaceTrimmed(text, trimmed, '为 ' + mAriaAddLabel[1] + ' 添加标签');
    }
    const mAriaSelectAll = trimmed.match(/^Select all in ([^\r\n]{1,120})$/);
    if (mAriaSelectAll) {
      return replaceTrimmed(text, trimmed, '全选“' + mAriaSelectAll[1] + '”中的所有项');
    }
    const mAriaDelSideQ = trimmed.match(/^Delete side question:\s*([^\r\n]{1,160})$/);
    if (mAriaDelSideQ) {
      return replaceTrimmed(text, trimmed, '删除侧边提问：' + mAriaDelSideQ[1]);
    }
    const mAriaOpenSub = trimmed.match(/^Open ([^\r\n]{1,80}) (skill|panel)$/);
    if (mAriaOpenSub) {
      return replaceTrimmed(text, trimmed, '打开 ' + mAriaOpenSub[1] + (mAriaOpenSub[2] === 'skill' ? ' 技能' : ' 面板'));
    }
    const mAriaFullScr = trimmed.match(/^View ([^\r\n]{1,120}) full screen$/);
    if (mAriaFullScr) {
      return replaceTrimmed(text, trimmed, '全屏查看 ' + mAriaFullScr[1]);
    }
    const mAriaVerb = trimmed.match(/^(Pause|Resume|Restart|Delete|Toggle|Reconnect|Disconnect|Enable|Connect|Close|Inspect|Focus|Capture|Untrust|Download) ([^\r\n]{1,120})$/);
    if (mAriaVerb) {
      const vMap = {
        Pause: '暂停', Resume: '恢复', Restart: '重启', Delete: '删除', Toggle: '切换',
        Reconnect: '重新连接', Disconnect: '断开连接：', Enable: '启用', Connect: '连接',
        Close: '关闭', Inspect: '检查', Focus: '切换到', Capture: '截取', Untrust: '取消信任',
        Download: '下载'
      };
      const pfx = vMap[mAriaVerb[1]];
      const fixed = pfx.endsWith('：') ? pfx + mAriaVerb[2] : pfx + ' ' + mAriaVerb[2];
      return replaceTrimmed(text, trimmed, fixed);
    }
    return text;
  }

  // 只翻译官方媒体控件的默认说明；图片描述、聊天正文和编辑区仍走原有保护逻辑。
  const MEDIA_PREVIEW = '[class~="group/media"] > div > div';
  const MEDIA_PREVIEW_TRIGGER = MEDIA_PREVIEW + '[role="button"][aria-label]';
  const ARTIFACT_IMAGE = MEDIA_PREVIEW + ' > img.object-contain[alt]';
  const GENERATED_IMAGE = 'button[class~="max-w-[250px]"] > img.object-contain[alt]';
  const UPLOADED_IMAGE = '[data-testid="user-message-media-scroll"] button[data-no-scroll-jump][data-tooltip-id] > img[alt]';
  const MEDIA_SELECTOR = [MEDIA_PREVIEW_TRIGGER, ARTIFACT_IMAGE, GENERATED_IMAGE, UPLOADED_IMAGE].join(', ');
  const MEDIA_CONTENT = '[data-markdown-root], [data-testid="user-input-step"]';
  const MEDIA_PROTECTED = 'pre, code, [role="code"], [data-language], [data-testid="user-message-content"], .chat-input, .input-area';

  function translateMediaAccessibility(el, attrName, original) {
    if (!el || !el.matches) return original;
    let translated;
    if (attrName === 'aria-label') {
      if ((original === 'Open image preview' || original === 'Open video preview') && el.matches(MEDIA_PREVIEW_TRIGGER)) {
        translated = original === 'Open image preview' ? '打开图片预览' : '打开视频预览';
      } else if (el.matches(MEDIA_PREVIEW_TRIGGER)) {
        const mediaIndexedExtra = /^(Open image preview|Open video preview)\s+(\d+)\s+of\s+(\d+)(?:,\s*([^\r\n]{1,160}?))?,\s*(\d+)\s+more$/.exec(original);
        if (mediaIndexedExtra) {
          const head = (mediaIndexedExtra[1] === 'Open image preview' ? '打开图片预览 ' : '打开视频预览 ') + mediaIndexedExtra[2] + ' / ' + mediaIndexedExtra[3];
          const mid = mediaIndexedExtra[4] ? '：' + mediaIndexedExtra[4] : '';
          translated = head + mid + '，还有 ' + mediaIndexedExtra[5] + ' 项';
        } else {
          const mediaIndexed = /^(Open image preview|Open video preview)\s+(\d+)\s+of\s+(\d+)(?:,\s*([^\r\n]{1,160}))?$/.exec(original);
          if (mediaIndexed) {
            const head = (mediaIndexed[1] === 'Open image preview' ? '打开图片预览 ' : '打开视频预览 ') + mediaIndexed[2] + ' / ' + mediaIndexed[3];
            translated = mediaIndexed[4] ? head + '：' + mediaIndexed[4] : head;
          } else {
            const mediaNamed = /^(Open image preview|Open video preview)\s+([^\r\n]{1,160})$/.exec(original);
            if (mediaNamed) {
              translated = (mediaNamed[1] === 'Open image preview' ? '打开图片预览：' : '打开视频预览：') + mediaNamed[2];
            }
          }
        }
      }
    }
    if (attrName === 'alt') {
      if (original.startsWith('Final result screenshot') && el.tagName === 'IMG' &&
          /^computer-live-final-(?:lightbox-)?image$/.test(el.getAttribute('data-testid') || '')) {
        translated = translateString(original);
      } else if (original === 'Artifact image' && el.matches(ARTIFACT_IMAGE)) {
        translated = '产物图片';
      } else if ((original === 'Generated media' || original === 'Generated image preview') && el.matches(GENERATED_IMAGE)) {
        translated = original === 'Generated media' ? '生成的媒体' : '生成的图片预览';
      } else {
        const match = /^User uploaded media ([1-9]\d*)$/.exec(original);
        if (match && el.matches(UPLOADED_IMAGE)) translated = '用户上传的媒体 ' + match[1];
      }
    }
    return translated && !el.isContentEditable && !(el.closest && el.closest(MEDIA_PROTECTED)) ? translated : original;
  }

  function translateProtectedMediaAttr(el, attrName) {
    const original = el && el.getAttribute ? el.getAttribute(attrName) : null;
    if (!original) return;
    const translated = translateMediaAccessibility(el, attrName, original);
    if (translated !== original) el.setAttribute(attrName, translated);
  }

  // 媒体控件可出现在受保护的 Markdown 和用户消息外框内，只处理匹配的属性。
  function translateProtectedMediaInSubtree(root) {
    if (!root || !root.querySelectorAll || !root.matches || !root.closest || root.isContentEditable || !root.closest(MEDIA_CONTENT) || root.closest(MEDIA_PROTECTED)) return;
    const translate = el => translateProtectedMediaAttr(el, el.tagName === 'IMG' ? 'alt' : 'aria-label');
    if (root.matches(MEDIA_SELECTOR)) translate(root);
    root.querySelectorAll(MEDIA_SELECTOR).forEach(translate);
  }

  const translatedAttrs = new WeakMap();

  function rememberAttrState(el, attrName, value) {
    let snap = translatedAttrs.get(el);
    if (!snap) {
      snap = Object.create(null);
      translatedAttrs.set(el, snap);
    }
    snap[attrName] = value;
  }

  function translateElementAttr(el, attrName) {
    if (!el || !el.getAttribute) return;
    if (attrName === 'value') return;
    if (el.hasAttribute && !el.hasAttribute(attrName)) return;
    const original = el.getAttribute(attrName);
    if (!original) return;
    const cachedSnap = translatedAttrs.get(el);
    if (cachedSnap && cachedSnap[attrName] === original) return;
    if (attrName === 'title') {
      const testId = el.getAttribute('data-testid') || '';
      // 侧栏智能体菜单外层 span[title] 为智能体名称/身份，禁止误翻
      if (el.parentElement && el.parentElement.getAttribute && el.parentElement.getAttribute('data-testid') === 'sidebar-agents-show-item') {
        rememberAttrState(el, attrName, original);
        return;
      }
      // 权限触发命令父容器 title、自定义 MCP 服务器行 title 与侧栏智能体话题行 title 为原始命令/URL/用户话题标题，禁止误翻
      if (
        testId === 'permission-trigger-command' ||
        testId === 'mcp-server-row' ||
        testId.startsWith('sidebar-agent-thread-') ||
        hasAttr(el, 'data-sidebar-agent-thread-id')
      ) {
        rememberAttrState(el, attrName, original);
        return;
      }
      // 侧栏智能体行 title 仅汉化末尾 (Disabled) 后缀，严格保留前置智能体名/身份
      if (testId.startsWith('sidebar-agent-row-')) {
        if (original.endsWith(' (Disabled)')) {
          const fixedTitle = original.slice(0, -11) + '（已禁用）';
          el.setAttribute(attrName, fixedTitle);
          rememberAttrState(el, attrName, fixedTitle);
        } else {
          rememberAttrState(el, attrName, original);
        }
        return;
      }
    }
    if (attrName === 'aria-label') {
      const testId = el.getAttribute('data-testid');
      if (el.tagName === 'INPUT' && testId === 'agent-remote-session-search-input' &&
          el.getAttribute('role') === 'searchbox') {
        // 只翻译控件的默认名称，调用方传入的搜索名称保留原文。
        if (original === 'Search messages in this chat') {
          el.setAttribute(attrName, '搜索此对话中的消息');
          rememberAttrState(el, attrName, '搜索此对话中的消息');
        } else {
          rememberAttrState(el, attrName, original);
        }
        return;
      }
      if (el.tagName === 'BUTTON' && testId === 'conversations-palette-filter-trigger') {
        const active = /^Sort and filter conversations \(([1-9]\d*) active\)$/.exec(original);
        if (active) {
          const fixedFilter = '排序并筛选对话（已启用 ' + active[1] + ' 项）';
          el.setAttribute(attrName, fixedFilter);
          rememberAttrState(el, attrName, fixedFilter);
          return;
        }
      }
    }
    if (attrName === 'alt' || attrName === 'aria-label') {
      const media = translateMediaAccessibility(el, attrName, original);
      if (media !== original) {
        el.setAttribute(attrName, media);
        rememberAttrState(el, attrName, media);
        return;
      }
      if (attrName === 'alt') {
        rememberAttrState(el, attrName, original);
        return;
      }
    }
    // 官方权限规则内联编辑器 (main.js) 通过 onBlur relatedTarget.getAttribute("aria-label") === "Cancel" 区分取消与失焦保存
    // 兼容按钮直接位于行内或嵌套在紧凑按钮组容器内的两种 DOM 层级
    if (
      attrName === 'aria-label' &&
      original === 'Cancel' &&
      (el.tagName || '').toUpperCase() === 'BUTTON'
    ) {
      let rowCur = el.parentElement;
      for (let hop = 0; hop < 2 && rowCur && rowCur !== document.body; hop++) {
        if (
          !(rowCur.childElementCount > 8) &&
          typeof rowCur.querySelector === 'function' &&
          rowCur.querySelector('input')
        ) {
          return;
        }
        rowCur = rowCur.parentElement;
      }
    }
    const scoped = attrName === 'title' && isFinalAppButton(el) ? translateScopedText(el, original) : null;
    let translated = scoped ?? translateString(original);
    if (translated === original && attrName === 'aria-label') {
      translated = translateAriaActionLabel(original);
    }
    if (original !== translated) {
      el.setAttribute(attrName, translated);
      rememberAttrState(el, attrName, translated);
    } else if (!(attrName === 'aria-label' && original === 'Cancel')) {
      rememberAttrState(el, attrName, original);
    }
  }

  function translateElementBasicAttrs(el) {
    translateElementAttr(el, 'placeholder');
    translateElementAttr(el, 'title');
    translateElementAttr(el, 'aria-label');
  }

  function translateUserStepCarvedOutSubtrees(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    if (isProtectedFromComposerLabel(rootEl.parentElement)) return;
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 12) return;
      const tid = el.getAttribute ? el.getAttribute('data-testid') : null;
      if (tid === 'user-message-content') return;
      if (tid === 'queued-decorators' || tid === 'user-message-actions') {
        translateNode(el);
        return;
      }
      if (el !== rootEl && isProtectedElementSelf(el) && isTerminalProtectedSelf(el)) {
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateMarkdownCarvedOutSubtrees(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    if (isProtectedFromComposerLabel(rootEl.parentElement)) return;
    const rootTid = rootEl.getAttribute ? (rootEl.getAttribute('data-testid') || '') : '';
    // 限定表格弹窗自身及标题。绝不把整个弹窗加入放行列表，否则表格正文也会被改写。
    if (rootTid === 'markdown-table-modal') {
      if (rootEl.getAttribute('aria-label') === 'Expanded table') translateElementAttr(rootEl, 'aria-label');
      const header = rootEl.firstElementChild || rootEl.firstChild;
      const title = header?.firstElementChild || header?.firstChild;
      if (title?.tagName === 'SPAN' && title.classList?.contains('select-none') &&
          title.firstChild?.nodeType === Node.TEXT_NODE && title.firstChild.nodeValue === 'Table') {
        setTextNodeValueIfChanged(title.firstChild, '表格');
      }
    }
    if (rootTid && MARKDOWN_CARVED_OUT_TESTIDS.has(rootTid)) {
      if (findMarkdownCarvedOutAncestor(rootEl) === rootEl) {
        translateNode(rootEl);
      }
      return;
    }
    if (typeof rootEl.querySelectorAll === 'function') {
      const hits = rootEl.querySelectorAll(MARKDOWN_CARVED_OUT_SELECTOR);
      for (let i = 0; i < hits.length; i++) {
        if (findMarkdownCarvedOutAncestor(hits[i]) === hits[i]) {
          translateNode(hits[i]);
        }
      }
      return;
    }
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 16) return;
      if (isMarkdownCarveOutBlockerEl(el)) return;
      const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
      if (tid && MARKDOWN_CARVED_OUT_TESTIDS.has(tid)) {
        if (findMarkdownCarvedOutAncestor(el) === el) {
          translateNode(el);
        }
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateMcpStoreTitleBadges(titleEl) {
    if (!titleEl || !titleEl.childNodes) return;
    for (let i = 0; i < titleEl.childNodes.length; i++) {
      const ch = titleEl.childNodes[i];
      if (isMcpStoreTrustBadgeSpan(ch)) {
        translateNode(ch);
      }
    }
  }

  function translateProjectHeaderOfflineBadges(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 8) return;
      const tid = el.getAttribute ? el.getAttribute('data-testid') : '';
      if (tid === 'project-header-offline' || (tid === 'project-header-machine' && isSystemProjectHeaderMachine(el))) {
        translateNode(el);
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateNode(node) {
    if (!node) return;
    if (syncPassDepth === 0) {
      beginSyncPass();
      try {
        translateNode(node);
      } finally {
        endSyncPass();
      }
      return;
    }

    // 针对 INPUT / TEXTAREA：在确认其父容器不处于受保护代码区/用户消息区后，仅翻译其静态提示属性并立即返回
    if (node.nodeType === Node.ELEMENT_NODE) {
      const upperTag = (node.tagName || '').toUpperCase();
      if (upperTag === 'INPUT' || upperTag === 'TEXTAREA') {
        if (!node.parentElement || !shouldSkipNode(node.parentElement)) {
          ['placeholder', 'title', 'aria-label'].forEach(attr => translateElementAttr(node, attr));
        } else {
          translateComposerLabel(node);
        }
        return;
      }
    }

    if (shouldSkipNode(node)) {
      // 输入区仍跳过正文，只处理已知控件的辅助功能名称（穿透 .chat-input / .input-area 容器但不触碰任何文本节点）。
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (isComposerSubtreeRoot(node)) {
          translateComposerLabelsInSubtree(node);
        } else {
          translateComposerLabel(node);
        }
        translateProtectedMediaInSubtree(node);
        if (node.classList && (node.classList.contains('group/user-input-step') || node.classList.contains('user-message'))) {
          translateUserStepCarvedOutSubtrees(node);
        } else if (isProtectedMarkdownElement(node) || hasAncestorMarkdownRoot(node)) {
          translateMarkdownCarvedOutSubtrees(node);
        } else if (isMcpStoreRowTitleSelf(node)) {
          translateMcpStoreTitleBadges(node);
        } else if (isUserProjectHeader(node)) {
          translateProjectHeaderOfflineBadges(node);
        }
      }
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      translateTextNode(node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // 普通元素通过 shouldSkipNode 后仅执行一次属性汉化（绝不翻译 value 属性，防止破坏 <option value="..."> 枚举值）
      translateElementBasicAttrs(node);
      if (node.tagName === 'IMG') translateElementAttr(node, 'alt');

      const childNodes = node.childNodes;
      const childLen = childNodes ? childNodes.length : 0;

      // 空状态提示收敛（仅多子节点拆分形态才收集叶子文本，单文本节点直接由下方 translateTextNode O(1) 命中词典）
      if (childLen >= 2 && node !== document.body && node !== document.documentElement && !(node.childElementCount > 12)) {
        const leafTexts = [];
        collectSafeLeafTextNodes(node, leafTexts, 9);
        if (leafTexts.length >= 1 && leafTexts.length <= 8) {
          const joinedLeafText = leafTexts.map(t => t.nodeValue).join('').trim();
          const emptyStateMatch = joinedLeafText.match(/^No\s+(automations?|automation|自动化|conversations?|conversation|对话|groups?|group|分组)\s+yet[.。]?$/i);
          if (emptyStateMatch) {
            const emptyStateMap = {
              automations: '暂无自动化',
              automation: '暂无自动化',
              '自动化': '暂无自动化',
              conversations: '暂无对话',
              conversation: '暂无对话',
              '对话': '暂无对话',
              groups: '暂无分组',
              group: '暂无分组',
              '分组': '暂无分组'
            };
            const targetText = emptyStateMap[emptyStateMatch[1].toLowerCase()] || '暂无自动化';
            leafTexts[0].nodeValue = targetText;
            translatedNodes.set(leafTexts[0], targetText);
            for (let i = 1; i < leafTexts.length; i++) {
              leafTexts[i].nodeValue = '';
              translatedNodes.set(leafTexts[i], '');
            }
            return;
          }
        }
      }

      // 引导页分段文案优先，命中后不再走组合句兜底（仅 2~16 个子节点时才存在多段合句场景）
      if (childLen >= 2 && childLen <= 16) {
        if (!tryOnboardingCopyTranslation(node)) {
          tryCombinedSentenceTranslation(node);
        }
      }

      if (node.shadowRoot) {
        observeRoot(node.shadowRoot);
        translateNode(node.shadowRoot);
      }
      if (childNodes) {
        for (let i = 0; i < childNodes.length; i++) {
          translateNode(childNodes[i]);
        }
      }
    } else if (node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      if (node.childNodes) {
        for (let i = 0; i < node.childNodes.length; i++) {
          translateNode(node.childNodes[i]);
        }
      }
    }
  }

  const observerConfig = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'title', 'aria-label', 'alt']
  };

  const observedRoots = new WeakSet();
  let isTranslating = false;
  let batchRafHandle = null;
  const pendingAddedNodes = new Set();
  const pendingTextNodes = new Set();
  const pendingAttrNodes = new Map();

  const scheduleBatchFrame = (fn) => {
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(fn);
    } else if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(fn);
    } else {
      setTimeout(fn, 0);
    }
  };

  function scheduleBatchTranslation() {
    if (batchRafHandle !== null) return;
    batchRafHandle = true;
    scheduleBatchFrame(processBatchTranslation);
  }

  function processBatchTranslation() {
    batchRafHandle = null;
    if (isTranslating) return;
    isTranslating = true;
    beginSyncPass();

    try {
      // 1. 批量处理属性变更（先快照再清空队列，防止单节点异常卡死后续批处理）
      if (pendingAttrNodes.size > 0) {
        const attrBatch = Array.from(pendingAttrNodes.entries());
        pendingAttrNodes.clear();
        for (let i = 0; i < attrBatch.length; i++) {
          const [target, attrs] = attrBatch[i];
          const upperTag = (target.tagName || '').toUpperCase();
          const isInputLike = upperTag === 'INPUT' || upperTag === 'TEXTAREA';
          const canTranslateAttrs = isInputLike
            ? (!target.parentElement || !shouldSkipNode(target.parentElement))
            : !shouldSkipNode(target);
          if (!canTranslateAttrs) {
            if (attrs.has('aria-label')) {
              translateComposerLabel(target);
              translateProtectedMediaAttr(target, 'aria-label');
            }
            if (attrs.has('alt')) translateProtectedMediaAttr(target, 'alt');
            continue;
          }

          for (const attrName of attrs) {
            if (attrName === 'value' && isInputLike) continue;
            translateElementAttr(target, attrName);
          }
        }
      }

      // 2. 批量处理文本变更 (characterData)
      // 先快照再清空队列；记忆化受保护父节点（skippedParents），消除流式吐字时对同一父节点重复调用 shouldSkipNode
      if (pendingTextNodes.size > 0) {
        const textBatch = Array.from(pendingTextNodes);
        pendingTextNodes.clear();
        const handledParents = new Set();
        const checkedParents = new Set();
        const skippedParents = new Set();
        for (let i = 0; i < textBatch.length; i++) {
          const node = textBatch[i];
          const parent = node && node.parentElement;
          if (parent && !checkedParents.has(parent)) {
            checkedParents.add(parent);
            if (shouldSkipNode(parent)) {
              skippedParents.add(parent);
            } else if (
              parent.childNodes &&
              parent.childNodes.length >= 2 &&
              parent.childNodes.length <= 16
            ) {
              if (!tryOnboardingCopyTranslation(parent) && tryCombinedSentenceTranslation(parent)) {
                handledParents.add(parent);
              }
            }
          }
        }
        for (let i = 0; i < textBatch.length; i++) {
          const node = textBatch[i];
          const parent = node && node.parentElement;
          if (parent && (handledParents.has(parent) || skippedParents.has(parent))) {
            continue;
          }
          if (!shouldSkipNode(node)) {
            translateTextNode(node);
          }
        }
      }

      // 3. 批量处理新增节点（祖先包含剪枝，消除嵌套重复递归）
      if (pendingAddedNodes.size > 0) {
        const rootNodes = [];
        for (const node of pendingAddedNodes) {
          let hasAncestor = false;
          let p = node.parentElement;
          while (p) {
            if (pendingAddedNodes.has(p)) {
              hasAncestor = true;
              break;
            }
            p = p.parentElement;
          }
          if (!hasAncestor) {
            rootNodes.push(node);
          }
        }
        pendingAddedNodes.clear();

        for (let i = 0; i < rootNodes.length; i++) {
          const node = rootNodes[i];
          if (node.shadowRoot) {
            observeRoot(node.shadowRoot);
          }
          translateNode(node);
        }
      }
    } catch (e) {
      console.error('Batch translation error:', e);
    } finally {
      endSyncPass();
      isTranslating = false;
    }
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);

    const observer = new MutationObserver((mutations) => {
      let needsSchedule = false;
      for (let i = 0; i < mutations.length; i++) {
        const mutation = mutations[i];
        if (mutation.type === 'childList') {
          // 清空按钮与 Esc 可直接移除空状态，不一定派发 input 事件。
          if (mutation.removedNodes?.length) {
            const chips = settingsSearchChips.get(mutation.target);
            if (chips && chips.emptyEl.parentElement !== mutation.target) removeSettingsSearchChips(mutation.target);
          }
          const added = mutation.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.shadowRoot) {
              observeRoot(node.shadowRoot);
            }
            pendingAddedNodes.add(node);
            needsSchedule = true;
          }
        } else if (mutation.type === 'characterData') {
          // 跳过自身写入译文触发的异步 characterData 回声，彻底消除每次翻译后的无效二次扫描
          if (translatedNodes.get(mutation.target) === mutation.target.nodeValue) {
            continue;
          }
          translatedNodes.delete(mutation.target);
          pendingTextNodes.add(mutation.target);
          needsSchedule = true;
        } else if (mutation.type === 'attributes') {
          const target = mutation.target;
          let attrSet = pendingAttrNodes.get(target);
          if (!attrSet) {
            attrSet = new Set();
            pendingAttrNodes.set(target, attrSet);
          }
          attrSet.add(mutation.attributeName);
          needsSchedule = true;
        }
      }

      if (needsSchedule) {
        scheduleBatchTranslation();
      }
    });

    observer.observe(root, observerConfig);
  }

  function getElectronWebFrame() {
    try {
      if (typeof require === 'function') {
        const electronMod = require('electron');
        if (electronMod && electronMod.webFrame && typeof electronMod.webFrame.executeJavaScript === 'function') {
          return electronMod.webFrame;
        }
      }
    } catch (_) {}
    return null;
  }

  function installMainWorldLifecycleHooks() {
    if (typeof window === 'undefined' || window.__agyMainWorldLifecycleInstalled) return;
    window.__agyMainWorldLifecycleInstalled = true;
    try {
      if (typeof Element !== 'undefined' && Element.prototype && typeof Element.prototype.attachShadow === 'function') {
        const origAttachShadow = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function() {
          const sr = origAttachShadow.apply(this, arguments);
          try {
            if (typeof this.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
              this.dispatchEvent(new CustomEvent('__agy_shadow_attached__', { bubbles: true, composed: true }));
            }
          } catch (_) {}
          return sr;
        };
      }
    } catch (_) {}
    try {
      if (typeof history !== 'undefined' && history) {
        const notifyRoute = () => {
          try {
            if (typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
              window.dispatchEvent(new Event('__agy_route_change__'));
            }
          } catch (_) {}
        };
        if (typeof history.pushState === 'function') {
          const origPush = history.pushState;
          history.pushState = function() {
            const ret = origPush.apply(this, arguments);
            notifyRoute();
            return ret;
          };
        }
        if (typeof history.replaceState === 'function') {
          const origReplace = history.replaceState;
          history.replaceState = function() {
            const ret = origReplace.apply(this, arguments);
            notifyRoute();
            return ret;
          };
        }
      }
    } catch (_) {}
  }

  if (typeof Element !== 'undefined' && Element.prototype && Element.prototype.attachShadow) {
    const originalAttachShadow = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function() {
      const shadowRoot = originalAttachShadow.apply(this, arguments);
      observeRoot(shadowRoot);
      return shadowRoot;
    };
  }

  function safeScan() {
    if (document.body) {
      beginSyncPass();
      try {
        translateNode(document.body);
      } catch (e) {
        console.error('Translation scan error:', e);
      } finally {
        endSyncPass();
      }
      observeRoot(document.body);
    }
  }

  let deferredSafeScanTimer = null;
  function scheduleDeferredSafeScan(delayMs = 120) {
    if (deferredSafeScanTimer !== null) {
      clearTimeout(deferredSafeScanTimer);
    }
    deferredSafeScanTimer = setTimeout(() => {
      deferredSafeScanTimer = null;
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => safeScan(), { timeout: 250 });
      } else {
        safeScan();
      }
    }, delayMs);
  }

  function startObserver() {
    safeScan();

    [50, 150, 400, 1000, 2500].forEach(delay => {
      setTimeout(safeScan, delay);
    });

    window.addEventListener('focus', () => scheduleDeferredSafeScan(80));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        scheduleDeferredSafeScan(80);
      }
    });

    window.addEventListener('__agy_route_change__', () => scheduleDeferredSafeScan(120));
    document.addEventListener('__agy_shadow_attached__', (e) => {
      const host = e && e.target;
      if (host && host.shadowRoot) {
        observeRoot(host.shadowRoot);
        translateNode(host.shadowRoot);
      }
    }, true);

    try {
      const origPushState = history.pushState;
      history.pushState = function() {
        const ret = origPushState.apply(this, arguments);
        scheduleDeferredSafeScan(120);
        return ret;
      };
      const origReplaceState = history.replaceState;
      history.replaceState = function() {
        const ret = origReplaceState.apply(this, arguments);
        scheduleDeferredSafeScan(120);
        return ret;
      };
      window.addEventListener('popstate', () => scheduleDeferredSafeScan(120));
    } catch (_) {}

    const wf = getElectronWebFrame();
    if (wf) {
      try {
        void Promise.resolve(wf.executeJavaScript('(' + installMainWorldLifecycleHooks.toString() + ')();')).catch(() => {});
      } catch (_) {}
    }

    setupSidebarProjectDragFix();
  }

  // v2.39.0 起官方 N4d/L4d 已原生重写侧栏变高 slotOffsets 测量并引入 Pinned 工作区分区；
  // 旧版 getBoundingClientRect 坐标覆写会把置顶与未置顶项目混算导致拖放错位，故保留钩子签名但不再覆写原生测量。
  function installSidebarProjectDragFixInWorld() {
    if (typeof window === 'undefined' || window.__agySidebarDragFixInstalled) return;
    window.__agySidebarDragFixInstalled = true;
  }

  function setupSidebarProjectDragFix() {
    installSidebarProjectDragFixInWorld();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
})();
// Antigravity 2.0 Chinese Localization Engine End
