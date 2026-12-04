'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== Ticket-49 Antigravity 2.34.0 增量补齐（技能卡与插件描述、遗漏词条、设置描述模板规则） ===\n');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
let total = 0;

function check(desc, actual, expected) {
  total++;
  try {
    assert.deepStrictEqual(actual, expected);
    console.log(`PASS [${total}]: ${desc}`);
    passed++;
  } catch (err) {
    console.error(`FAIL [${total}]: ${desc}`);
    console.error('   期望:', expected);
    console.error('   实际:', actual);
  }
}

const { translateString, translateNode } = loadTranslatorSandbox();

// -----------------------------------------------------------------------------
// 1. 内置技能卡片描述（2.34.0 新增技能，上游 055ca22 未收录）
// -----------------------------------------------------------------------------
console.log('--- 1. 技能卡描述 ---');
check(
  '技能卡 mcp-app-development',
  translateString("Build, package, and debug MCP Apps for Antigravity: MCP server tools whose results render as interactive UI in the conversation, in the side pane, or full-page from the sidebar. Use when adding a UI to an MCP tool, building or theming the app itself, packaging it as a plugin, or debugging an app that doesn't render or behave as expected."),
  '为 Antigravity 构建、打包并调试 MCP 应用：这类 MCP 服务器工具的返回结果会以交互式 UI 呈现——可显示在对话中、侧边面板内，或从侧边栏打开为整页。适用于为 MCP 工具添加界面、构建或定制应用主题、将其打包为插件，以及调试渲染或行为不符合预期的应用。'
);
check(
  '技能卡 migrate-agent-settings',
  translateString("Migrates the user's MCP servers, skills, slash commands, subagents, and instruction files from other coding agents (Claude Code, Codex, Cursor, Gemini CLI) into one new Antigravity plugin. Use when the user wants to bring over, import, or migrate their setup or config from another agent or tool. Don't use for installing Marketplace plugins or authoring a new plugin from scratch (use the plugin skill)."),
  '把用户在其他编码智能体（Claude Code、Codex、Cursor、Gemini CLI）中的 MCP 服务器、技能、斜杠命令、子智能体与指令文件迁移到一个新的 Antigravity 插件中。适用于用户希望导入或迁移其他智能体或工具的配置。不适用于安装市场插件或从零编写新插件（请使用 plugin 技能）。'
);
check(
  '技能卡 native_swarm',
  translateString("(Preview & Quota Heavy) Run a swarm: several agents working in parallel on one task, each in its own conversation, collaborating through a shared message board. Use when the work splits into pieces that can be done at the same time, or when a second pair of eyes should check the first pair's work."),
  '（预览版，消耗配额较多）运行一个 Swarm：多个智能体并行处理同一任务，各自在独立对话中工作，并通过共享看板协作。适用于任务可拆分为可同时推进的多块，或需要第二组人复核第一组工作的情况。'
);
check(
  '技能卡 run-workflow',
  translateString("How to write and run a dynamic workflow script with the `run_workflow` tool: a Python script that orchestrates many agents with `agent`, `parallel`, `pipeline`, and `phase`. Use when a task splits into many independent or staged pieces of agent work (fan out over files, modules, bugs, or review angles, then aggregate), or when the user asks for a workflow. Don't use for a single delegated task (use a subagent) or for legacy workflow files (see migrate-workflows)."),
  '介绍如何用 `run_workflow` 工具编写并运行动态工作流脚本：这是一段 Python 脚本，通过 `agent`、`parallel`、`pipeline` 与 `phase` 来编排多个智能体。适用于任务可拆成多个独立或分阶段的智能体工作（按文件、模块、缺陷或评审角度分发后再汇总），或用户明确要求工作流时。不适用于单次委派任务（请用子智能体）或旧版工作流文件（见 migrate-workflows）。'
);
check(
  '技能卡 swarm_monitor',
  translateString('ONLY for the native-swarm worker whose brief says it is the monitor. On a timer, it checks whether the whole swarm has stalled and calls on the one member who can unstick it. Coordinators and other workers: do not load this.'),
  '仅用于简介中声明自己是 monitor 的 native-swarm 工作者。它按定时器检查整个 Swarm 是否停滞，并召集唯一能让其恢复推进的成员。协调器与其他工作者请勿加载本技能。'
);
check(
  '技能卡 swarm_narrator',
  translateString("ONLY for the native-swarm worker whose brief says it is the narrator. It watches the board and keeps the facts behind the user's Overview (view.json) current. Coordinators and other workers: do not load this."),
  '仅用于简介中声明自己是旁白的 native-swarm 工作者。它监视看板，维护用户「概览」（view.json）背后的事实数据。协调器与其他工作者请勿加载本技能。'
);
check(
  '技能卡 swarm_pane',
  translateString("What the coordinator writes so the Swarm UI's Overview can show the swarm's goal, its groups of work and a screenshot timeline. Load it before you brief and add the first workers to a swarm."),
  '协调器写入的内容，用于让 Swarm 界面的「概览」展示 Swarm 目标、工作分组与截图时间线。在为 Swarm 撰写简介并加入首批工作者之前加载本技能。'
);

// -----------------------------------------------------------------------------
// 2. 插件描述与遗漏界面文案
// -----------------------------------------------------------------------------
console.log('--- 2. 插件描述与遗漏词条 ---');
check('插件卡 Swarm 描述', translateString('Unlock the power of agent swarms.'), '解锁智能体 Swarm 的全部能力。');
// 实机确认的 v2.37.0 扩展市场词条与 aria-label 通用规则（吸收自 PR #112 并泛化升级）
const marketplaceCopy = [
  ['Featured', '精选'],
  ['Agent skills, databases, and interactive viewers for scientific research.', '用于科学研究的智能体技能、数据库和交互式查看器。'],
  ['Antigravity for science highlights, and an overview of the main science plugins.', 'Antigravity 科研亮点与核心科研插件概览。'],
  ['Scientific Literature', '科学文献'],
  ['Search, synthesize, and review scientific literature, clinical trials, and preprints.', '检索、综合和审阅科学文献、临床试验和预印本。'],
  ['Structural Biology', '结构生物学'],
  ['Tools to analyze protein sequence, structure, function, interactions, and pathways.', '用于分析蛋白质序列、结构、功能、相互作用及通路的工具。'],
  ['Genomics', '基因组学'],
  ['AlphaGenome and major genetics databases to analyze DNA variants, gene regulation, and links between genes and disease.', '使用 AlphaGenome 和主要遗传数据库分析 DNA 变异、基因调控及基因与疾病的关联。'],
  ['Chemistry', '化学'],
  ['Tools to work with molecules, their properties, and the data associated with them.', '处理分子、分子性质和相关数据的工具。'],
  ['Mass Spectrometry', '质谱分析'],
  ['Collection of tools for tandem mass spectrometry (MS/MS) analysis, including spectrum preprocessing, GNPS and MoNA spectral library search, SIRIUS formula prediction, and MetFrag and MAGMa fragment annotation.', '用于串联质谱（MS/MS）分析的工具集，包括谱图预处理、GNPS 和 MoNA 谱库检索、SIRIUS 分子式预测，以及 MetFrag 和 MAGMa 碎片注释。'],
  ['Build applications and shell workflows with the Gemini Interactions API, Decisions API, Live API, Genie 4 interactive worlds, and Gemini API CLI, including text, image, video, speech, and music generation, managed agents, and real-time multimodal streaming.', '使用 Gemini Interactions API、Decisions API、Live API、Genie 4 交互世界和 Gemini API CLI 构建应用与终端工作流。支持生成文本、图像、视频、语音和音乐，以及托管智能体与实时多模态流传输。'],
  ['Connect Antigravity to your ClickUp workspace — manage tasks, track time, and collaborate with your team without switching context.', '将 Antigravity 连接到 ClickUp 工作区，直接管理任务、记录工时并与团队协作。'],
  ['Build, test, and debug Docusign integrations with developer skills for authentication, template-based signing, envelope status, and troubleshooting.', '构建、测试和调试 Docusign 集成。开发技能涵盖身份验证、模板签署、签署文件包状态和故障排查。'],
  ['Add authentication and user management with Clerk. Skills for setup, frameworks, organizations, billing, webhooks, and testing, plus the Clerk MCP server.', '使用 Clerk 添加身份验证和用户管理。包含用于配置、框架集成、组织、计费、Webhook 与测试的技能，以及 Clerk MCP 服务器。'],
  ['Build, test, and manage n8n workflows and Agents through your instance MCP server. Use official skills for node setup, credentials, and debugging.', '通过 n8n 实例的 MCP 服务器构建、测试和管理工作流及智能体。使用官方技能进行节点配置、凭据管理和调试。'],
  ["Salaries, jobs & career advice. Levels.fyi is your career companion to ensure you get paid fairly and find jobs you'll love.", '通过 Levels.fyi 查看薪酬和职位信息、获取职业建议，了解合理薪资并寻找心仪工作。'],
  ['Read-only marketing analytics: report spend, conversions, CPA and ROAS across ad platforms, GA4 and Search Console. It never changes your accounts.', '只读营销分析：跨广告平台、GA4 和 Search Console 汇总支出、转化、单次转化费用（CPA）和广告支出回报率（ROAS），不会更改你的账户数据。'],
  ['Manage Any.do personal tasks, workspace boards and sections, subtasks, reminders, and connected calendar events from your agent.', '通过智能体管理 Any.do 的个人任务、工作区看板和分区、子任务、提醒及已连接的日历活动。'],
  ['Search European procurement data and manage your tender pipeline.', '检索欧洲采购数据并管理投标流程。'],
  ['Research U.S. case law, statutes, regulations, and court rules. Find authorities, check quotations against opinions, and see how later courts cite a case.', '检索美国判例、成文法、法规和法院规则。查找权威依据，对照判决意见核验引文，查看后续判决如何引用案件。'],
];
for (const [original, expected] of marketplaceCopy) {
  check('市场词条：' + original.slice(0, 52), translateString(original), expected);
}
for (const [original, expected] of [
  ['Plugins in Featured', '精选插件'],
  ['Plugins in Science', '科学研究插件'],
  ['Plugins in Google Workspace', 'Google Workspace 插件'],
  ['Details for Firebase', '查看 Firebase 的详情'],
  ['Details for Canva', '查看 Canva 的详情'],
  ['Details for ClickUp $&', '查看 ClickUp $& 的详情'],
  ['Install Atlassian Teamwork Graph CLI', '安装 Atlassian Teamwork Graph CLI'],
  ['Install Google Workspace CLI', '安装 Google Workspace CLI'],
]) {
  const attrs = { 'aria-label': original };
  translateNode({
    nodeType: 1,
    tagName: 'BUTTON',
    childNodes: [],
    hasAttribute: (name) => Object.hasOwn(attrs, name),
    getAttribute: (name) => attrs[name] ?? null,
    setAttribute: (name, value) => { attrs[name] = value; },
  });
  check('市场通用 aria-label：' + original, attrs['aria-label'], expected);
}
for (const [source, expected] of [
  ['Install Scientific Literature', '安装 科学文献'],
  ['Install Structural Biology', '安装 结构生物学'],
  ['Install Genomics', '安装 基因组学'],
  ['Install Chemistry', '安装 化学'],
  ['Install Mass Spectrometry', '安装 质谱分析'],
]) {
  check('市场安装按钮：' + source, translateString(source), expected);
}
for (const brand of ['Firebase', 'Docusign', 'Clerk', 'Levels.fyi', 'Any.do', 'n8n', 'ClickUp']) {
  check('市场插件品牌名：' + brand, translateString(brand), brand);
}
check('普通文本节点的 Details for 不误译', translateString('Details for my workflow'), 'Details for my workflow');
check('普通文本节点的 Plugins in 不误译', translateString('Plugins in this workspace'), 'Plugins in this workspace');
const misc = [
  ['e.g. work', '例如：work'],
  ['e.g., curl', '例如：curl'],
  ['e.g., npm test', '例如：npm test'],
  ['e.g., example.com', '例如：example.com'],
  ['e.g., chromium/src', '例如：chromium/src'],
  ['e.g., /path/to/file', '例如：/path/to/file'],
  ['e.g., main or refs/heads/main', '例如：main 或 refs/heads/main'],
  ['Open in Cider', '在 Cider 中打开'],
  ["Couldn't connect", '无法连接'],
  ['Method not found', '方法不存在'],
  ['Skipping...', '正在跳过...'],
  ['script source must not be empty', '脚本源码不能为空'],
];
for (const [en, zh] of misc) check(en, translateString(en), zh);

// Antigravity 2.38.0 市场卡片和精选按钮（PR #127）。
for (const [english, chinese] of [
  ["Search and retrieve official Google Health API documentation on developers.google.com/health through the Google Health Developer MCP server.", "通过 Google Health Developer MCP 服务器，从 developers.google.com/health 搜索并获取 Google Health API 官方文档。"],
  ["Search official Google Home, Matter, and OpenThread documentation and query Cloud-to-cloud user feedback integration diagnostics through the Google Home Developer MCP server.", "通过 Google Home Developer MCP 服务器，搜索 Google Home、Matter 和 OpenThread 的官方文档，并查询云到云集成的用户反馈诊断信息。"],
  ["Connect Harvey's legal AI to Antigravity for general legal Q&A, Vault project document analysis, and specialized knowledge source research.", "将 Harvey 的法律 AI 接入 Antigravity，用于通用法律问答、Vault 项目文档分析和专业知识来源检索。"],
  ["CodeRabbit is the governance and control layer for agentic software development helping developers trust AI written code.", "CodeRabbit 为智能体软件开发提供治理与控制，帮助开发者提高对 AI 编写代码的信任。"],
  ["Search U.S. case law, federal dockets and filings, judges and oral arguments from CourtListener, and verify legal citations. Includes skills for legal research, citation checking, docket research and judge research.", "在 CourtListener 检索美国判例、联邦法院案件记录与提交文件、法官和口头辩论，并核验法律引文。包含法律研究、引文核查、案件记录与法官检索技能。"],
  ["Civil legal guidance for people handling a U.S. court case without a lawyer: assess a case, find procedural deadlines, and get next steps.", "为自行处理美国法院案件的人提供民事法律指引，协助评估案件、查找程序期限和了解后续步骤。"],
  ["Databricks skills for the CLI, Apps, Lakebase, Model Serving, Lakeflow Jobs, Spark Declarative Pipelines, Declarative Automation Bundles (DABs), and classic-to-serverless migration. On CLI v1.27.0+, the skills tag CLI requests with loaded skill names in the User-Agent, sent to your Databricks workspace or account and, for some auth types, the token provider. Opt out with DATABRICKS_CLI_DISABLE_TELEMETRY=1.", "Databricks 技能涵盖 CLI、Apps、Lakebase、模型服务、Lakeflow 作业、Spark 声明式管道、声明式自动化捆绑包（DAB）和从经典计算迁移到无服务器计算。在 CLI v1.27.0 及以上版本中，技能会将已加载的技能名称写入 CLI 请求的 User-Agent，并发送到您的 Databricks 工作区或账户。部分身份验证方式也会将其发送给令牌提供方。设置 DATABRICKS_CLI_DISABLE_TELEMETRY=1 可关闭此功能。"],
  ["Use Datadog directly in Antigravity through a preconfigured Datadog MCP server. Query logs, metrics, traces, dashboards, and more through natural conversation.", "通过预配置的 Datadog MCP 服务器直接在 Antigravity 中使用 Datadog，以自然语言查询日志、指标、调用链、仪表板等。"],
  ["Export Google Antigravity agent, model, tool, and sub-agent spans through the CoreWeave Forge SDK.", "通过 CoreWeave Forge SDK 导出 Google Antigravity 智能体、模型、工具及子智能体的追踪跨度。"],
  ["Create and edit images with Kling Image 4.0, generate Kling 4.0 and Flash videos with supported HDR settings, reuse Elements, and track tasks.", "用 Kling Image 4.0 创建和编辑图像，用 Kling 4.0 和 Flash 生成视频并使用受支持的 HDR 设置，还可复用 Elements 并跟踪任务进度。"],
  ["Use legal methods and guidance shared by practitioners directly in Antigravity. Discover legal agent skills and apply their authors' methodologies.", "在 Antigravity 中使用法律从业者分享的方法和指引，查找法律智能体技能并采用作者的方法。"],
  ["Search and resolve primary legal sources across 230+ jurisdictions: legislation, case law, and citations, via the Legal Data Hunter MCP.", "通过 Legal Data Hunter MCP 查找 230 多个司法管辖区的一手法律资料，定位立法、判例及引文对应的原始来源。"],
  ["Search what LegalQuants members know about legal AI: community discussions, curated notes and your member profile. Sign in with your LegalQuants account.", "登录 LegalQuants 账户，检索成员分享的法律 AI 知识，包括社区讨论、精选笔记和您的会员资料。"],
  ["Generate 3D models from text or images with Meshy, then texture them and download game-ready GLB, FBX, OBJ and USDZ files, using your Meshy credits.", "使用 Meshy 点数从文本或图像生成 3D 模型、添加纹理，并下载可用于游戏的 GLB、FBX、OBJ 和 USDZ 文件。"],
  ["Research US case law, statutes, and regulations, plus live dockets from federal and state courts. A Midpage account is required.", "检索美国判例、成文法、法规，以及联邦和州法院实时案件记录。需要 Midpage 账户。"],
  ["Bring Claude, GPT, Muse, Kimi & more into Antigravity. Run a multi-model panel with cross-model reactions, or ask one model for a second opinion.", "将 Claude、GPT、Muse、Kimi 等模型接入 Antigravity，组织多模型讨论并让模型相互回应，也可向单个模型征求第二意见。"],
  ["Investigate cloud risk from your IDE: query Orca alerts, assets, attack paths, CVEs and compliance posture, and triage findings with Orca's MCP server.", "在 IDE 中通过 Orca 的 MCP 服务器调查云风险，查询告警、资产、攻击路径、CVE 和合规状态，并对发现的问题分类处理。"],
  ["U.S. immigration law research: published and unpublished BIA/AAO and federal cases, INA/CFR, USCIS policy, citator validity checks, and visa bulletins.", "研究美国移民法，包括移民上诉委员会（BIA）、行政上诉办公室（AAO）和联邦法院已公开或未公开的案件，以及 INA、CFR、USCIS 政策、引证有效性核查和签证公告。"],
  ["Search legislation, regulation, hearings and transcripts, and read your PolicyMate feed, daily briefings and upcoming events.", "检索立法、法规、听证会和逐字记录，查看您的 PolicyMate 动态、每日简报和即将举行的活动。"],
  ["Skills for integrating the Scandit Data Capture SDK: product selection, docs and implementation guides for barcode scanning, ID capture and smart label capture.", "为集成 Scandit Data Capture SDK 提供技能，涵盖产品选型，以及条码扫描、证件采集和智能标签采集的文档与实施指南。"],
  ["Transcribe meetings, interviews, podcasts and videos in 119 languages, then write minutes, show notes and subtitles from the transcripts.", "以 119 种语言转录会议、采访、播客和视频，根据转录稿生成会议纪要、节目笔记和字幕。"],
  ["Run, debug and triage tests on the TestMu AI cloud, plus Kane CLI for browser and mobile test automation and Rook CLI for testing AI agents.", "在 TestMu AI 云端运行、调试测试并分流故障，使用 Kane CLI 自动化浏览器和移动端测试，使用 Rook CLI 测试 AI 智能体。"],
  ["Direct access to the US state trial court system, enabling legal research and insights on cases, verdicts, judges, attorneys, motions, litigation trends, and more - all grounded and sourced from trial court data and documents.", "直接检索美国州初审法院的案件、裁决、法官、律师、动议和诉讼趋势。研究结果均基于初审法院数据和文件。"],
  ["See what GPTBot, ClaudeBot, PerplexityBot and other AI crawlers get from a website. Skills and a remote MCP server for robots.txt checks, AI visibility scans and agent directory listings.", "查看 GPTBot、ClaudeBot、PerplexityBot 等 AI 爬虫访问网站时获得的内容。提供技能和远程 MCP 服务器，用于检查 robots.txt、扫描 AI 可见性并查看智能体目录收录情况。"],
  ["Automate workflows across 10,000+ apps. Run one-off actions or build automations for YouTube, Instagram, Gmail, Facebook Pages, LinkedIn, Slack, Pinterest.", "跨 10,000 多款应用实现工作流自动化。可运行一次性操作，也可为 YouTube、Instagram、Gmail、Facebook 主页、LinkedIn、Slack 和 Pinterest 构建自动化流程。"],
  ["Add Notion", "添加 Notion"],
  ["Add Context7", "添加 Context7"],
  ["Add Linear", "添加 Linear"],
  ["Add Dynatrace", "添加 Dynatrace"],
  ["Add Stripe", "添加 Stripe"],
  ["Access and clone GitHub repositories in remote projects", "在远程项目中访问和克隆 GitHub 仓库"],
]) {
  check('市场文案：' + english.slice(0, 48), translateString(english), chinese);
  check('市场文案幂等：' + english.slice(0, 48), translateString(chinese), chinese);
}
for (const name of ['Kling AI', 'Databricks', 'Harvey', 'Notion', 'Context7', 'Linear', 'Dynatrace', 'Stripe']) {
  check('市场品牌名：' + name, translateString(name), name);
}
check('其他 Add 文本保留', translateString('Add My Private Connector'), 'Add My Private Connector');

// -----------------------------------------------------------------------------
// 3. 设置描述模板规则（上游 055ca22 未覆盖）
// -----------------------------------------------------------------------------
console.log('--- 3. 设置描述模板规则 ---');
check('项目外对话设置（projects）', translateString('Settings for conversations outside of projects.'), '项目之外对话的设置。');
check('项目外对话设置（workspaces 变体）', translateString('Settings for conversations outside of workspaces.'), '工作区之外对话的设置。');
check('项目外对话设置（folders 变体）', translateString('Settings for conversations outside of folders.'), '文件夹之外对话的设置。');
check('项目外对话设置（conversations 变体）', translateString('Settings for conversations outside of conversations.'), '对话之外对话的设置。');
check('项目外智能体设置与权限', translateString('Agent settings and permissions for conversations outside of projects.'), '项目之外对话的智能体设置与权限。');
check(
  '旧措辞（外部…配置）不再出现',
  translateString('Agent settings and permissions for conversations outside of projects.') === '项目外部对话的智能体设置和权限配置。',
  false
);

// -----------------------------------------------------------------------------
// 4. 快捷键录制规则（上游 055ca22 未覆盖）
// -----------------------------------------------------------------------------
console.log('--- 4. 快捷键录制规则 ---');
check(
  '录制提示（动作名透传）',
  translateString('Recording shortcut for Open Chat. Press keys to bind, Enter to save, Escape to cancel.'),
  '正在为 Open Chat 录制快捷键。按下按键绑定，Enter 保存，Escape 取消。'
);
check('Press keys 占位', translateString('Press keys...'), '请按下按键...');

// -----------------------------------------------------------------------------
// 5. 幂等性
// -----------------------------------------------------------------------------
console.log('--- 5. 幂等性 ---');
const idemCases = [
  'Settings for conversations outside of projects.',
  'Agent settings and permissions for conversations outside of projects.',
  'Unlock the power of agent swarms.',
  'Recording shortcut for Open Chat. Press keys to bind, Enter to save, Escape to cancel.',
];
for (const s of idemCases) {
  const first = translateString(s);
  const second = translateString(s);
  check(`二次命中缓存不变：${s.slice(0, 36)}...`, second, first);
}

// -----------------------------------------------------------------------------
// 6. 红线
// -----------------------------------------------------------------------------
console.log('--- 6. 红线 ---');
check('Google Chat 保留', translateString('Google Chat'), 'Google Chat');
check('模型名保留', translateString('Gemini 3.8 Flash'), 'Gemini 3.8 Flash');
check('无关句子不误伤', translateString('Select a sidebar item from the list'), 'Select a sidebar item from the list');
check('无关句子不误伤（2）', translateString('Press the button to continue.'), 'Press the button to continue.');

console.log(`\n======================================================`);
console.log(`Ticket-49 验收结果: ${passed}/${total} 断言通过`);
console.log(`======================================================`);

if (passed !== total) {
  process.exit(1);
}
