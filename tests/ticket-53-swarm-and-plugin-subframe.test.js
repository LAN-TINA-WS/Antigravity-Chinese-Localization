'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-53 Swarm 侧栏面板与 plugin:// 子框架注入专项测试 ===\n');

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

function makeEl(tagName, { className = '', attrs = {}, children = [] } = {}) {
  const classes = className ? className.split(/\s+/).filter(Boolean) : [];
  const attributes = { ...attrs };
  const node = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    className,
    classList: { contains: (c) => classes.includes(c) },
    childNodes: children,
    firstChild: children[0] || null,
    get textContent() {
      return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
    },
    hasAttribute: (name) => Object.prototype.hasOwnProperty.call(attributes, name),
    getAttribute: (name) => (Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null),
    setAttribute: (name, value) => { attributes[name] = value; },
  };
  for (const ch of children) ch.parentElement = node;
  return node;
}

function makeText(val) {
  return { nodeType: 3, nodeValue: val };
}

const { translateString, translateNode, shouldSkipNode } = loadTranslatorSandbox();

console.log('--- 1. Swarm 静态词条与品牌名保留 ---');
const staticCases = [
  ['Swarm', 'Swarm'],
  ['No swarm in this conversation', '当前对话中暂无 Swarm'],
  ['Watching for a swarm', '正在等待 Swarm 启动'],
  ["Looking for this conversation's swarm…", '正在查找当前对话的 Swarm…'],
  ['Untitled swarm', '未命名 Swarm'],
  ['Live', '实时'],
  ['Reconnecting', '正在重连'],
  ['Updates automatically', '自动更新'],
  ['Overview', '概览'],
  ['Board', '看板'],
  ['Members', '成员'],
  ['Graph', '关系图'],
  ['Raw', '原始数据'],
  ['Goal', '目标'],
  ['GOAL', '目标'],
  ['Running', '正在运行'],
  ['Coordinator', '协调器'],
  ['Coordinator · Working', '协调器 · 工作中'],
  ['Planned next', '后续计划'],
  ['Needs you', '需要你处理'],
  ['Waiting on @coordinator', '等待 @coordinator'],
  ['Stuck', '卡住'],
  ['Resting', '休眠中'],
  ['Retired', '已停用'],
  ['In review', '审核中'],
  ['No tasks completed yet.', '暂未完成任何任务。'],
  ['overview · from the narrator’s notes', '概览 · 来自旁白笔记'],
  ['Narrator’s page', '旁白视图'],
  ['Want this view different? Tell the coordinator.', '想调整此视图的展示方式？直接告诉协调器即可。'],
  ['Open coordinator chat', '打开协调器对话'],
  ['Your swarm is starting', 'Swarm 正在启动'],
  ['Waiting for the first update', '正在等待首条进展更新'],
  ['Swarm stalled — no agents working', 'Swarm 已停滞 — 当前无智能体运行'],
  ['From anyone', '所有发布者'],
  ['To anyone', '所有接收者'],
  ['All channels', '全部频道'],
  ['Follow', '跟随最新'],
  ['Latest', '跳至最新'],
  ['No posts match', '没有匹配的动态'],
  ['No posts yet', '暂无动态'],
  ['Search members', '搜索成员'],
  ['Killed', '已终止'],
  ['Hive', '蜂巢'],
  ['Mentions', '提及'],
  ['Hide inactive', '隐藏非活跃'],
  ['Expand @all', '展开 @all'],
  ['Even pacing', '均匀节奏'],
  ['Real-time gaps', '真实时间间隔'],
  ['Export GIF', '导出 GIF'],
  ['Exporting…', '正在导出…'],
  ['Open in new tab', '在新标签页中打开'],
  ['Right-click image to save, or open in a new tab.', '右键图片即可保存，或在新标签页中打开。'],
  ['Waiting for posts', '等待看板新动态'],
  // Pagination & empty states
  ['Load earlier posts', '加载更早动态'],
  ['Retry loading earlier posts', '重试加载更早动态'],
  ['Could not load earlier posts', '无法加载更早动态'],
  ['Searching earlier posts…', '正在搜索更早动态…'],
  ['Searching earlier posts...', '正在搜索更早动态...'],
  ['No loaded posts match', '已加载的动态中没有匹配项'],
  ['Try a different search or member filter.', '请尝试其他搜索词或成员筛选条件。'],
  ['Posts to the swarm board will appear here as members talk.', '成员发言后，Swarm 看板动态将显示在此处。'],
  ['New posts', '新消息'],
  // Filter & board labels
  ['To no one', '未提及任何人'],
  ['To @all', '提及 @all'],
  ['Filters (active)', '筛选器（已启用）'],
  ['Clear filters', '清除筛选'],
  ['not on roster', '不在成员花名册中'],
  ['Posts in every channel', '全部频道的动态'],
  ['main: the whole swarm reads it', 'main：整个 Swarm 成员均可阅读'],
  ['Hidden from the board; click to show', '已在看板中隐藏；点击显示'],
  ['Click to hide from the board', '点击在看板中隐藏'],
  // Overview chrome & narrator notices
  ['watching', '监听中'],
  ['system:', '系统：'],
  ['Last change:', '最近变更：'],
  ['paused: quota', '已暂停：配额不足'],
  ['paused: error', '已暂停：发生错误'],
  ['No narrator in this swarm. Ask the coordinator to add one.', '当前 Swarm 中暂无旁白。请让协调器添加一个。'],
  ["The narrator's view.json is over 64 KB, so it isn't shown.", '旁白的 view.json 超过 64 KB，因此未显示。'],
  ["The narrator's view.json isn't valid JSON yet.", '旁白的 view.json 尚不是有效的 JSON。'],
  ["The narrator hasn't published an overview yet.", '旁白尚未发布概览。'],
  ['The narrator is updating the overview', '旁白正在更新概览'],
  ['The narrator is waiting for new board posts', '旁白正在等待新的看板动态'],
  ['The narrator was killed; the overview no longer updates', '旁白已终止；概览不再更新'],
  ['Showing the last good view.json; the current file is over 64 KB.', '当前显示最近一次有效的 view.json；当前文件已超过 64 KB。'],
  ['Showing the last good view.json; the current file is not valid JSON.', '当前显示最近一次有效的 view.json；当前文件不是有效的 JSON。'],
  ['view.html is over 64 KB', 'view.html 超过 64 KB'],
  ['no view.html yet', '尚无 view.html'],
  ['loading the narrator view', '正在加载旁白视图'],
  ['Narrator view (AI-generated)', '旁白视图（AI 生成）'],
];
for (const [en, zh] of staticCases) {
  check(`静态词条: ${en}`, translateString(en), zh);
  check(`静态词条幂等: ${en}`, translateString(zh), zh);
}

console.log('\n--- 2. Swarm 动态模板（进度、线程、等待、回放、导出） ---');
const dynamicCases = [
  ['0 of 1 tasks done', '0 / 1 项任务已完成'],
  ['3 of 5 tasks done', '3 / 5 项任务已完成'],
  ['0 of 1', '0 / 1'],
  ['1 thread open', '1 个线程进行中'],
  ['4 threads open', '4 个线程进行中'],
  ['2 waiting on @coordinator', '2 项正在等待 @coordinator'],
  ['1 stuck', '1 项卡住'],
  ['1 needs you', '1 项需要你处理'],
  ['2 need you', '2 项需要你处理'],
  ['3 in review', '3 项审核中'],
  ['2 active', '2 项活跃'],
  ['Up next · 4', '接下来 · 4'],
  ['+3 more', '还有 +3 项'],
  ['Waiting on @card-architect', '等待 @card-architect'],
  ['Waiting on 3', '等待 3 位成员'],
  ['Working for @coordinator', '正在为 @coordinator 处理'],
  ['12 posts', '12 条动态'],
  ['1 post', '1 条动态'],
  ['5 posts over 3m 20s', '5 条动态 · 历时 3 分钟 20 秒'],
  ['2 posts since the view was updated', '自视图上次更新以来新增了 2 条动态'],
  ['last seen 5m ago', '最近活跃于 5 分钟前'],
  ['last seen 2h ago', '最近活跃于 2 小时前'],
  ['last seen 3d ago', '最近活跃于 3 天前'],
  ['Runs on devbox', '运行于 devbox'],
  ['Open @worker-1', '打开 @worker-1'],
  ['Go to #14 on the Board', '跳转到看板 #14'],
  ['Posted in #backend; click to show only #backend', '发布于 #backend；点击仅查看 #backend'],
  ['Exporting 65%', '正在导出 65%'],
  ['Exported swarm.gif (24 frames · 1.2 MB)', '已导出 swarm.gif（24 frames · 1.2 MB）'],
  ['GIF ready (10 frames · 420 KB) — right-click image to save.', 'GIF 已就绪（10 frames · 420 KB）— 右键图片即可保存。'],
  ['Rendering swarm.gif…', '正在渲染 swarm.gif…'],
  ['Download swarm-graph.gif', '下载 swarm-graph.gif'],
  ['24 frames · 1.2 MB', '24 帧 · 1.2 MB'],
  ['Narrator read up to #12 of 20', '旁白已阅读至 #12 / 20'],
  ['overview · from the narrator\'s notes · stale', '概览 · 来自旁白笔记 · stale'],
  ['Opening worker-1\'s conversation needs the app.', '打开 worker-1 的对话需要在客户端内操作。'],
  ['worker-1 runs on remote-box; open it there.', 'worker-1 运行在 remote-box 上，请在对应设备打开。'],
  ['Now · 4 / 4', '现在 · 4 / 4'],
  ['Coordinator · 2 of 5 done', '协调器 · 已完成 2 / 5'],
  ['Coordinator · 2 of 5 done · Needs you', '协调器 · 已完成 2 / 5 · 需要你处理'],
  // Pagination banner & earlier history
  ['Show 50 earlier posts (120 older)', '显示 50 条更早动态（共 120 条更早）'],
  ['Show 1 earlier post (1 older)', '显示 1 条更早动态（共 1 条更早）'],
  ['Show 20 earlier posts...', '显示 20 条更早动态...'],
  ['Show 20 earlier posts…', '显示 20 条更早动态…'],
  ['Showing latest 50 of 120 posts', '当前显示最新 50 / 120 条动态'],
  ['Loading earlier posts… (120 older)', '正在加载更早动态…（共 120 条更早）'],
  ['Retry loading 40 earlier posts', '重试加载 40 条更早动态'],
  ['Loading 40 earlier posts.', '正在加载 40 条更早动态。'],
  ['40 earlier posts could not be loaded.', '无法加载 40 条更早动态。'],
  // Freshness & Last change
  ['read #12 · updated 3m 20s ago', '已读至 #12 · 3 分钟 20 秒前更新'],
  ['read #8 · updated 45s ago', '已读至 #8 · 45 秒前更新'],
  ['read #4 · updated just now', '已读至 #4 · 刚刚更新'],
  ['read #12', '已读至 #12'],
  ['Last change: “Updated layout”', '最近变更：“Updated layout”'],
  // Replay counter (non-split & standalone suffix)
  ['3 of 12 · #3 at 4:32 PM (+1m 15s)', '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）'],
  ['12 of 25 · #14 at 14:05 (+0s)', '12 / 25 · #14 于 14:05（+0 秒）'],
  ['· #3 at 4:32 PM (+1m 15s)', '· #3 于 4:32 PM（+1 分钟 15 秒）'],
  // Narrator notices & failure reasons
  ['The narrator (narrator) was stopped. Ask the coordinator to add a new one (narrator-2).', '旁白（narrator）已停止。请让协调器添加新的旁白（narrator-2）。'],
  ["The narrator's last step failed: rate limit exceeded", '旁白上一步执行失败：rate limit exceeded'],
  ["the narrator's view failed (timeout)", '旁白视图加载失败（timeout）'],
  ["overview · from the narrator's notes · view.html is over 64 KB", '概览 · 来自旁白笔记 · view.html 超过 64 KB'],
  ["overview · from the narrator's notes · no view.html yet", '概览 · 来自旁白笔记 · 尚无 view.html'],
  ["overview · from the narrator's notes · loading the narrator view", '概览 · 来自旁白笔记 · 正在加载旁白视图'],
  ["overview · from the narrator's notes · the narrator's view failed (render error)", '概览 · 来自旁白笔记 · 旁白视图加载失败（render error）'],
  // Channel mention tooltips
  ['#backend is archived: this addresses nobody', '#backend 已归档：此提及不会通知任何人'],
  ['Everyone in #backend', '#backend 中的所有人'],
];
for (const [en, zh] of dynamicCases) {
  check(`动态模板: ${en}`, translateString(en), zh);
  check(`幂等校验: ${en}`, translateString(zh), zh);
}

// 兼容 hive.js L742 的滑块数字前置替换
check(
  'hive.js 滑块前置数字替换兼容',
  translateString('0 of 5 tasks done').replace(/^\d+/, '3'),
  '3 / 5 项任务已完成'
);

console.log('\n--- 3. DOM 组合句（<code>/swarm</code> 与 <b>0 of 1</b>）及动态内容隔离保护 ---');
const emptyCode = makeEl('code', { children: [makeText('/swarm')] });
const emptyP = makeEl('p', {
  className: 'empty-body',
  children: [
    makeText('Swarms started in this conversation appear here automatically, with their board, members and @mention graph. Start one with '),
    emptyCode,
    makeText('.'),
  ],
});
translateNode(emptyP);
check('空状态组合句完整译出且保留 <code>/swarm</code>', emptyP.textContent, '当前对话中启动的 Swarm 会自动显示在此处，包含其看板、成员与 @mention 关系图。输入 /swarm 即可启动。');
check('<code>/swarm</code> 节点本身完好未破坏', emptyCode.firstChild.nodeValue, '/swarm');

const progB = makeEl('b', { children: [makeText('0 of 1')] });
const progSpan = makeEl('span', {
  className: 'o2-progt',
  children: [progB, makeText(' tasks done')],
});
translateNode(progSpan);
check('进度卡 <b>0 of 1</b> tasks done 保留加粗节点并译出', progSpan.textContent, '0 / 1 项任务已完成');
check('进度卡 <b> 内部译为 0 / 1', progB.firstChild.nodeValue, '0 / 1');

// 目标卡片内 .o2-glbl ("Goal") 需翻译，AI 生成的 B/P 必须跳过
const goalLabel = makeEl('div', { className: 'o2-glbl', children: [makeText('Goal')] });
const goalTitle = makeEl('b', { children: [makeText('Overview')] });
const goalSub = makeEl('p', { children: [makeText('Build me a web app')] });
const goalCard = makeEl('section', { className: 'o2-goal', children: [goalLabel, goalTitle, goalSub] });
translateNode(goalCard);
check('Goal 卡片标签译为“目标”', goalLabel.firstChild.nodeValue, '目标');
check('Goal 卡片 AI 标题受保护不误翻', goalTitle.firstChild.nodeValue, 'Overview');
check('Goal 卡片 AI 副标题受保护不误翻', goalSub.firstChild.nodeValue, 'Build me a web app');

// Board 正文、@mention、成员徽章、Raw JSON 必须跳过
const msgBodyText = makeText('Board');
const msgBody = makeEl('div', { className: 'msg-body md open', children: [msgBodyText] });
const mentionText = makeText('@coordinator');
const mentionEl = makeEl('span', { className: 'mention', children: [mentionText] });
const workerChipText = makeText('card-architect');
const workerChip = makeEl('span', { className: 'o2-wchip bee', children: [workerChipText] });
const runTaskTitle = makeEl('b', { className: 'o2-runt', children: [makeText('Running')] });
check('Swarm 帖子正文 (.msg-body) 跳过', shouldSkipNode(msgBodyText), true);
check('Swarm @mention (.mention) 跳过', shouldSkipNode(mentionText), true);
check('Swarm 成员徽章 (.o2-wchip) 跳过', shouldSkipNode(workerChipText), true);
check('Swarm 任务标题 (.o2-runt) 跳过', shouldSkipNode(runTaskTitle.firstChild), true);

console.log('\n--- 3b. 未读分割线 New、受保护标题/系统行与回放/旁白组合 DOM 回归 ---');
// 1) 未读分割线 "New" -> "新消息"（绝不误译为 "新建"）
const unreadDividerText = makeText('New');
const unreadDivider = makeEl('div', {
  className: 'divider',
  attrs: { role: 'separator', 'data-testid': 'swarm-unread-divider' },
  children: [unreadDividerText],
});
translateNode(unreadDivider);
check('未读分割线 [data-testid="swarm-unread-divider"] 的 New 译为“新消息”', unreadDividerText.nodeValue, '新消息');
translateNode(unreadDivider);
check('未读分割线二次翻译保持幂等', unreadDividerText.nodeValue, '新消息');

const plainDividerText = makeText('New');
const plainDivider = makeEl('div', { className: 'divider', children: [plainDividerText] });
translateNode(plainDivider);
check('普通 .divider 内的 New 译为“新消息”', plainDividerText.nodeValue, '新消息');

const dividerBtnText = makeText('New');
const dividerBtn = makeEl('button', { className: 'divider', children: [dividerBtnText] });
translateNode(dividerBtn);
check('按钮 <button class="divider">New</button> 仍保持“新建”不误伤', dividerBtnText.nodeValue, '新建');
check('独立字符串 New 仍保持“新建”', translateString('New'), '新建');

// 2) .swarm-title 保护用户自定义标题，同时放行精确占位符 "Untitled swarm"，且动态切换不发生 skipCache 缓存毒化
const titleTextNode = makeText('Untitled swarm');
const swarmTitleEl = makeEl('h1', {
  className: 'swarm-title',
  attrs: { id: 'swarm-title', 'data-testid': 'swarm-title' },
  children: [titleTextNode],
});
check('.swarm-title 为 Untitled swarm 时不跳过', shouldSkipNode(swarmTitleEl), false);
translateNode(swarmTitleEl);
check('.swarm-title 占位符 Untitled swarm 译为“未命名 Swarm”', titleTextNode.nodeValue, '未命名 Swarm');

// 在同一 DOM 节点上动态切换为用户自定义标题（含撞词词条与 ActionPill 词）
for (const customTitle of ['Review', 'Build', 'Settings', 'Running']) {
  titleTextNode.nodeValue = customTitle;
  check(`.swarm-title 动态切换为用户标题 "${customTitle}" 时跳过`, shouldSkipNode(swarmTitleEl), true);
  translateNode(swarmTitleEl);
  check(`.swarm-title 用户标题 "${customTitle}" 原样保留不被误译`, titleTextNode.nodeValue, customTitle);
}

// 再次切回 Untitled swarm 验证 skipCache 未毒化
titleTextNode.nodeValue = 'Untitled swarm';
check('.swarm-title 切回 Untitled swarm 时重新放行', shouldSkipNode(swarmTitleEl), false);
translateNode(swarmTitleEl);
check('.swarm-title 切回 Untitled swarm 后正确译为“未命名 Swarm”', titleTextNode.nodeValue, '未命名 Swarm');

// 3) .sys-text 跳过保护 & .ov-sys-text 中的 <b>system:</b> 正确译为 “系统：”
const sysControlText = makeText('Settings');
const sysControlEl = makeEl('span', { className: 'sys-text', children: [sysControlText] });
check('Swarm 频道控制行 (.sys-text) 跳过', shouldSkipNode(sysControlText), true);
translateNode(sysControlEl);
check('Swarm 频道控制行 (.sys-text) 文本原样保留', sysControlText.nodeValue, 'Settings');

const sysRunningEl = makeEl('span', { className: 'sys-text', children: [makeText('Running')] });
check('Swarm 频道控制行 (.sys-text) 命中 ActionPill 词也跳过', shouldSkipNode(sysRunningEl.firstChild), true);

const ovSysB = makeEl('b', { children: [makeText('system:')] });
const ovSysSpan = makeEl('span', { className: 'ov-sys-text', children: [ovSysB, makeText(' worker-1 stuck')] });
translateNode(ovSysSpan);
check('Overview 系统告警前缀 <b>system:</b> 译为“系统：”（而非“跟随系统：”）', ovSysB.firstChild.nodeValue, '系统：');

// 4) 回放计数器：单数字拆节点 <b>3</b> of 12...、<b>0</b> of 12、两位数拆节点、以及聚合 <b>3 of 12</b> 形式
const replaySingleB = makeEl('b', { children: [makeText('3')] });
const replaySingleTail = makeText(' of 12 · #3 at 4:32 PM (+1m 15s)');
const replaySingleEl = makeEl('span', { className: 'replay-label', children: [replaySingleB, replaySingleTail] });
translateNode(replaySingleEl);
check('回放计数器单数字拆节点完整译出', replaySingleEl.textContent, '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）');
check('回放计数器单数字 <b> 节点保留数字 3', replaySingleB.firstChild.nodeValue, '3');
translateNode(replaySingleEl);
check('回放计数器单数字拆节点二次翻译幂等', replaySingleEl.textContent, '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）');

const replayZeroB = makeEl('b', { children: [makeText('0')] });
const replayZeroEl = makeEl('span', { className: 'replay-label', children: [replayZeroB, makeText(' of 12')] });
translateNode(replayZeroEl);
check('回放计数器 <b>0</b> of 12 译为 0 / 12', replayZeroEl.textContent, '0 / 12');

const replayTwoDigitB = makeEl('b', { children: [makeText('12')] });
const replayTwoDigitEl = makeEl('span', {
  className: 'replay-label',
  children: [replayTwoDigitB, makeText(' of 25 · #12 at 4:35 PM (+2m 30s)')],
});
translateNode(replayTwoDigitEl);
check('回放计数器两位数拆节点完整译出', replayTwoDigitEl.textContent, '12 / 25 · #12 于 4:35 PM（+2 分钟 30 秒）');

const replayMergedB = makeEl('b', { children: [makeText('3 of 12')] });
const replayMergedEl = makeEl('span', {
  className: 'replay-label',
  children: [replayMergedB, makeText(' · #3 at 4:32 PM (+1m 15s)')],
});
translateNode(replayMergedEl);
check('回放计数器聚合 <b>3 of 12</b> 形式完整译出', replayMergedEl.textContent, '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）');
check('回放计数器聚合 <b> 内部译为 3 / 12', replayMergedB.firstChild.nodeValue, '3 / 12');
translateNode(replayMergedEl);
check('回放计数器聚合形式二次翻译幂等', replayMergedEl.textContent, '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）');

// 5) 旁白停止通知多锚点组合句（保留 <b>narrator</b> 与 <code>narrator-2</code>）与 Last change 带引用按钮
const killedNameB = makeEl('b', { children: [makeText('narrator')] });
const nextNarratorCode = makeEl('code', { children: [makeText('narrator-2')] });
const killedNoticeEl = makeEl('div', {
  className: 'ov-notice',
  children: [
    makeText('The narrator ('),
    killedNameB,
    makeText(') was stopped. Ask the coordinator to add a new one ('),
    nextNarratorCode,
    makeText(').'),
  ],
});
translateNode(killedNoticeEl);
check('旁白停止通知多锚点组合句完整译出', killedNoticeEl.textContent, '旁白（narrator）已停止。请让协调器添加新的旁白（narrator-2）。');
check('旁白停止通知保留 <b>narrator</b>', killedNameB.firstChild.nodeValue, 'narrator');
check('旁白停止通知保留 <code>narrator-2</code>', nextNarratorCode.firstChild.nodeValue, 'narrator-2');

const ackRefBtn = makeEl('button', { className: 'ref', children: [makeText('#12')] });
const ackEl = makeEl('div', {
  className: 'ov-ack',
  children: [makeText('Last change: “Added progress bar” '), ackRefBtn],
});
translateNode(ackEl);
check('Last change 带引用按钮完整译出', ackEl.textContent, '最近变更：“Added progress bar” #12');
check('Last change 引用按钮 #12 完好', ackRefBtn.firstChild.nodeValue, '#12');

console.log('\n--- 4. dist/utils.js、注入产物纯 LF 与词典零重复/零冲突门禁 ---');
const utilsSrc = fs.readFileSync(path.join(ROOT, 'extracted', 'dist', 'utils.js'), 'utf-8');
check('extracted/dist/utils.js 包含 plugin:// 子框架注入钩子', utilsSrc.includes('Antigravity 2.0 Plugin Subframe DOM Localization Hook'), true);
check('extracted/dist/utils.js 监听 did-frame-finish-load', utilsSrc.includes("hubContents.on('did-frame-finish-load', handlePluginSubframeLoad)"), true);
check('extracted/dist/utils.js 关闭窗口时清理 did-frame-finish-load', utilsSrc.includes("hubContents.off?.('did-frame-finish-load', handlePluginSubframeLoad)"), true);
check('extracted/dist/utils.js 仅对 plugin:// 协议放行执行', utilsSrc.includes('/^plugin:\\/\\//i.test(frameUrl)'), true);

for (const rel of ['extracted/dist/preload.js', 'extracted/dist/ideInstall/wizardPreload.js']) {
  const raw = fs.readFileSync(path.join(ROOT, rel), 'utf-8');
  const startCount = (raw.match(/\/\/ Antigravity 2\.0 Chinese Localization Engine Enhanced/g) || []).length;
  const endCount = (raw.match(/\/\/ Antigravity 2\.0 Chinese Localization Engine End/g) || []).length;
  check(`${rel} 起始标记唯一`, startCount, 1);
  check(`${rel} 结束标记唯一`, endCount, 1);
  check(`${rel} 纯 LF 无 CRLF`, raw.includes('\r\n'), false);
  check(`${rel} 已包含 Swarm 未读分割线与标题保护逻辑`, raw.includes('isSwarmUnreadDividerTextNode') && raw.includes("'swarm-title', 'sys-text'"), true);
}

// 词典源码零重复键 & 大小写不敏感零译文冲突校验
const dictSource = fs.readFileSync(path.join(ROOT, 'src', 'dictionary.js'), 'utf-8');
const dictStart = dictSource.indexOf('const dictionary = {');
const dictEnd = dictSource.indexOf('const coreWords = {');
const dictBody = dictSource.slice(dictStart, dictEnd);
const rawKeyRe = /^\s*"((?:[^"\\]|\\.)*)"\s*:/gm;
const seenRawKeys = new Set();
const dupKeys = [];
let keyMatch;
while ((keyMatch = rawKeyRe.exec(dictBody)) !== null) {
  const decoded = JSON.parse('"' + keyMatch[1] + '"');
  if (seenRawKeys.has(decoded)) dupKeys.push(decoded);
  seenRawKeys.add(decoded);
}
check('src/dictionary.js 零重复键', dupKeys, []);

const { dictionary } = require('../src/dictionary');
const ciSeen = new Map();
const ciConflicts = [];
for (const [k, v] of Object.entries(dictionary)) {
  const lk = k.toLowerCase();
  if (ciSeen.has(lk) && ciSeen.get(lk)[1] !== v) {
    ciConflicts.push({ first: ciSeen.get(lk), second: [k, v] });
  }
  if (!ciSeen.has(lk)) ciSeen.set(lk, [k, v]);
}
check('src/dictionary.js 大小写不敏感零译文冲突', ciConflicts, []);

console.log(`\n=== Ticket-53 测试总结: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  process.exit(1);
}
