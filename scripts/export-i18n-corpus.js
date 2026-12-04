#!/usr/bin/env node
'use strict';

/**
 * Pure Chinese (zh-CN) localization corpus exporter for official upstream i18n
 * review and CLA-clean donation.
 *
 * Zero runtime dependencies (Node.js built-ins only). Outputs pure UTF-8 LF data
 * files with deterministic ordering and SHA-256 verification manifests.
 *
 * Usage:
 *   node scripts/export-i18n-corpus.js [--out <dir>]
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_OUT_DIR = path.join(REPO_ROOT, 'dist', 'i18n-corpus');
const SCHEMA_VERSION = '1.0.0';
const REPOSITORY_SLUG = 'antigravity-cn-community/Antigravity-Chinese-Localization';

const FALLBACK_MIT_LICENSE = `MIT License

Copyright (c) 2026 aabbWei
Copyright (c) 2026 antigravity-cn-community contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

const ICU_TEMPLATES = [
  // ----- Home greetings -----
  {
    id: 'home.greeting.hey.named',
    category: 'greetings',
    en: 'Hey {name}, what should we build today?',
    zhCN: '嘿，{name}，今天想构建点什么？',
    example: {
      en: 'Hey Alex, what should we build today?',
      zhCN: '嘿，Alex，今天想构建点什么？',
    },
  },
  {
    id: 'home.greeting.hey.anonymous',
    category: 'greetings',
    en: 'Hey there, what should we build today?',
    zhCN: '嘿，今天想构建点什么？',
    example: {
      en: 'Hey there, what should we build today?',
      zhCN: '嘿，今天想构建点什么？',
    },
  },
  {
    id: 'home.greeting.welcome_back.named',
    category: 'greetings',
    en: 'Welcome back, {name}. Where should we pick up?',
    zhCN: '欢迎回来，{name}。我们从哪里继续？',
    example: {
      en: 'Welcome back, Alex. Where should we pick up?',
      zhCN: '欢迎回来，Alex。我们从哪里继续？',
    },
  },
  {
    id: 'home.greeting.good_to_see_you.named',
    category: 'greetings',
    en: "Good to see you, {name}. What's next?",
    zhCN: '很高兴见到你，{name}。接下来做什么？',
    example: {
      en: "Good to see you, Alex. What's next?",
      zhCN: '很高兴见到你，Alex。接下来做什么？',
    },
  },

  // ----- Quota, plans & AI Credits -----
  {
    id: 'quota.plan.label',
    category: 'quota',
    en: 'Your Plan: {plan}',
    zhCN: '当前方案：{plan}',
    example: {
      en: 'Your Plan: Pro',
      zhCN: '当前方案：Pro',
    },
  },
  {
    id: 'quota.limit.resets_in',
    category: 'quota',
    en: '{limitLabel}, resets in {duration}',
    zhCN: '{limitLabel}，{duration}后重置',
    example: {
      en: '5-hour limit, resets in 2h 30m',
      zhCN: '5 小时限额，2 小时 30 分钟后重置',
    },
  },
  {
    id: 'quota.resets_in',
    category: 'quota',
    en: 'Resets in {duration}',
    zhCN: '{duration}后重置',
    example: {
      en: 'Resets in 45m',
      zhCN: '45 分钟后重置',
    },
  },
  {
    id: 'quota.percent_left',
    category: 'quota',
    en: '{percent}% left',
    zhCN: '{percent}% 可用',
    example: {
      en: '80% left',
      zhCN: '80% 可用',
    },
  },
  {
    id: 'quota.limit_hit.refreshes_in',
    category: 'quota',
    en: 'You have hit your {limitLabel}, it refreshes in {duration}.',
    zhCN: '您已达到 {limitLabel}，将在 {duration} 后刷新。',
    example: {
      en: 'You have hit your 5-hour limit, it refreshes in < 1 minute.',
      zhCN: '您已达到 5 小时限额，将在不到 1 分钟后刷新。',
    },
  },
  {
    id: 'quota.model_reached.reset_on',
    category: 'quota',
    en: 'Your quota for {model} will reset on {resetAt}. Switch to another available model to continue.',
    zhCN: '{model} 的配额将于 {resetAt} 重置。请切换至其他可用模型以继续。',
    example: {
      en: 'Your quota for Gemini 2.5 Pro will reset on Dec 1. Switch to another available model to continue.',
      zhCN: 'Gemini 2.5 Pro 的配额将于 Dec 1 重置。请切换至其他可用模型以继续。',
    },
  },
  {
    id: 'quota.model_standalone.resets_at',
    category: 'quota',
    en: 'Your quota for {model} resets at {resetAt}.',
    zhCN: '{model} 的配额将于 {resetAt} 重置。',
    example: {
      en: 'Your quota for Gemini 3.1 Pro resets at 3:00 PM.',
      zhCN: 'Gemini 3.1 Pro 的配额将于 3:00 PM 重置。',
    },
  },
  {
    id: 'quota.model_standalone.reached',
    category: 'quota',
    en: 'Your quota for {model} has been reached.',
    zhCN: '{model} 的配额已用尽。',
    example: {
      en: 'Your quota for Gemini 3.1 Pro has been reached.',
      zhCN: 'Gemini 3.1 Pro 的配额已用尽。',
    },
  },
  {
    id: 'quota.ai_credits.available',
    category: 'quota',
    en: 'Available AI Credits: {credits}',
    zhCN: '可用 AI 点数：{credits}',
    example: {
      en: 'Available AI Credits: 1,250',
      zhCN: '可用 AI 点数：1,250',
    },
  },
  {
    id: 'quota.ai_credits.need_at_least',
    category: 'quota',
    en: 'You need at least {credits} AI Credits to send messages. To continue using {model} now, purchase more AI Credits.',
    zhCN: '发送消息至少需要 {credits} 个 AI 点数。若要立即继续使用 {model}，请购买更多 AI 点数。',
    example: {
      en: 'You need at least 10 AI Credits to send messages. To continue using Gemini 2.5 Pro now, purchase more AI Credits.',
      zhCN: '发送消息至少需要 10 个 AI 点数。若要立即继续使用 Gemini 2.5 Pro，请购买更多 AI 点数。',
    },
  },
  {
    id: 'quota.baseline.refresh_on',
    category: 'quota',
    en: "Your plan's baseline quota will refresh on {date}.",
    zhCN: '您当前方案的基础配额将于 {date} 刷新。',
    example: {
      en: "Your plan's baseline quota will refresh on Jan 1, 2027.",
      zhCN: '您当前方案的基础配额将于 Jan 1, 2027 刷新。',
    },
  },
  {
    id: 'quota.model.leaving_on',
    category: 'quota',
    en: '{model} is leaving on {date}.',
    zhCN: '{model} 将于 {date}下线。',
    example: {
      en: 'Gemini 2.0 Flash is leaving on June 1, 2026.',
      zhCN: 'Gemini 2.0 Flash 将于 2026 年 6 月 1 日下线。',
    },
  },

  // ----- Agent execution & conversation controls -----
  {
    id: 'execution.thought_for',
    category: 'execution',
    en: 'Thought for {duration}',
    zhCN: '思考了 {duration}',
    example: {
      en: 'Thought for 4s',
      zhCN: '思考了 4s',
    },
  },
  {
    id: 'execution.ran_commands',
    category: 'execution',
    en: 'Ran {count, plural, one {# command} other {# commands}}',
    zhCN: '已运行 {count} 条命令',
    example: {
      en: 'Ran 3 commands',
      zhCN: '已运行 3 条命令',
    },
  },
  {
    id: 'execution.explored_files',
    category: 'execution',
    en: 'Explored {count, plural, one {# file} other {# files}}',
    zhCN: '已探索 {count} 个文件',
    example: {
      en: 'Explored 5 files',
      zhCN: '已探索 5 个文件',
    },
  },
  {
    id: 'execution.step_progress',
    category: 'execution',
    en: 'Step {current} of {total}',
    zhCN: '第 {current} 步，共 {total} 步',
    example: {
      en: 'Step 2 of 5',
      zhCN: '第 2 步，共 5 步',
    },
  },
  {
    id: 'execution.send_all_count',
    category: 'execution',
    en: 'Send all ({count})',
    zhCN: '全部发送 ({count})',
    example: {
      en: 'Send all (3)',
      zhCN: '全部发送 (3)',
    },
  },
  {
    id: 'execution.working_duration',
    category: 'execution',
    en: 'Working · {duration}',
    zhCN: '正在处理 · {duration}',
    example: {
      en: 'Working · 12s',
      zhCN: '正在处理 · 12s',
    },
  },
  {
    id: 'execution.browser_steps',
    category: 'execution',
    en: '{count, plural, one {# browser step} other {# browser steps}}',
    zhCN: '{count} 个浏览器步骤',
    example: {
      en: '3 browser steps',
      zhCN: '3 个浏览器步骤',
    },
  },
  {
    id: 'execution.more_attachments',
    category: 'execution',
    en: '+{count, plural, one {# attachment} other {# attachments}}',
    zhCN: '+{count} 个附件',
    example: {
      en: '+2 attachments',
      zhCN: '+2 个附件',
    },
  },
  {
    id: 'execution.models_selected',
    category: 'execution',
    en: '{count} models selected',
    zhCN: '已选择 {count} 个模型',
    example: {
      en: '3 models selected',
      zhCN: '已选择 3 个模型',
    },
  },
  {
    id: 'execution.permissions_preset',
    category: 'execution',
    en: 'Agent permissions preset selector, current: {preset}',
    zhCN: '智能体权限预设选择器，当前：{preset}',
    example: {
      en: 'Agent permissions preset selector, current: Turbo mode',
      zhCN: '智能体权限预设选择器，当前：无限制模式',
    },
  },

  // ----- Swarm collaboration board & overview -----
  {
    id: 'swarm.tasks_done',
    category: 'swarm',
    en: '{done} of {total} {total, plural, one {task} other {tasks}} done',
    zhCN: '{done} / {total} 项任务已完成',
    example: {
      en: '3 of 5 tasks done',
      zhCN: '3 / 5 项任务已完成',
    },
  },
  {
    id: 'swarm.threads_open',
    category: 'swarm',
    en: '{count, plural, one {# thread} other {# threads}} open',
    zhCN: '{count} 个线程进行中',
    example: {
      en: '4 threads open',
      zhCN: '4 个线程进行中',
    },
  },
  {
    id: 'swarm.waiting_on_agent_count',
    category: 'swarm',
    en: '{count} waiting on @{agent}',
    zhCN: '{count} 项正在等待 @{agent}',
    example: {
      en: '2 waiting on @coordinator',
      zhCN: '2 项正在等待 @coordinator',
    },
  },
  {
    id: 'swarm.waiting_on_agent',
    category: 'swarm',
    en: 'Waiting on @{agent}',
    zhCN: '等待 @{agent}',
    example: {
      en: 'Waiting on @coordinator',
      zhCN: '等待 @coordinator',
    },
  },
  {
    id: 'swarm.waiting_on_members',
    category: 'swarm',
    en: 'Waiting on {count}',
    zhCN: '等待 {count} 位成员',
    example: {
      en: 'Waiting on 3',
      zhCN: '等待 3 位成员',
    },
  },
  {
    id: 'swarm.working_for_agent',
    category: 'swarm',
    en: 'Working for @{agent}',
    zhCN: '正在为 @{agent} 处理',
    example: {
      en: 'Working for @coordinator',
      zhCN: '正在为 @coordinator 处理',
    },
  },
  {
    id: 'swarm.posts_count',
    category: 'swarm',
    en: '{count, plural, one {# post} other {# posts}}',
    zhCN: '{count} 条动态',
    example: {
      en: '12 posts',
      zhCN: '12 条动态',
    },
  },
  {
    id: 'swarm.posts_over_duration',
    category: 'swarm',
    en: '{count, plural, one {# post} other {# posts}} over {duration}',
    zhCN: '{count} 条动态 · 历时 {duration}',
    example: {
      en: '5 posts over 3m 20s',
      zhCN: '5 条动态 · 历时 3 分钟 20 秒',
    },
  },
  {
    id: 'swarm.posts_since_update',
    category: 'swarm',
    en: '{count, plural, one {# post} other {# posts}} since the view was updated',
    zhCN: '自视图上次更新以来新增了 {count} 条动态',
    example: {
      en: '2 posts since the view was updated',
      zhCN: '自视图上次更新以来新增了 2 条动态',
    },
  },
  {
    id: 'swarm.pagination.show_earlier',
    category: 'swarm',
    en: 'Show {count, plural, one {# earlier post} other {# earlier posts}} ({older} older)',
    zhCN: '显示 {count} 条更早动态（共 {older} 条更早）',
    example: {
      en: 'Show 50 earlier posts (120 older)',
      zhCN: '显示 50 条更早动态（共 120 条更早）',
    },
  },
  {
    id: 'swarm.pagination.showing_latest',
    category: 'swarm',
    en: 'Showing latest {shown} of {total} posts',
    zhCN: '当前显示最新 {shown} / {total} 条动态',
    example: {
      en: 'Showing latest 50 of 120 posts',
      zhCN: '当前显示最新 50 / 120 条动态',
    },
  },
  {
    id: 'swarm.pagination.loading_earlier',
    category: 'swarm',
    en: 'Loading earlier posts… ({older} older)',
    zhCN: '正在加载更早动态…（共 {older} 条更早）',
    example: {
      en: 'Loading earlier posts… (120 older)',
      zhCN: '正在加载更早动态…（共 120 条更早）',
    },
  },
  {
    id: 'swarm.pagination.retry_loading',
    category: 'swarm',
    en: 'Retry loading {count, plural, one {# earlier post} other {# earlier posts}}',
    zhCN: '重试加载 {count} 条更早动态',
    example: {
      en: 'Retry loading 40 earlier posts',
      zhCN: '重试加载 40 条更早动态',
    },
  },
  {
    id: 'swarm.replay.counter',
    category: 'swarm',
    en: '{current} of {total} · #{seq} at {clock} (+{elapsed})',
    zhCN: '{current} / {total} · #{seq} 于 {clock}（+{elapsed}）',
    example: {
      en: '3 of 12 · #3 at 4:32 PM (+1m 15s)',
      zhCN: '3 / 12 · #3 于 4:32 PM（+1 分钟 15 秒）',
    },
  },
  {
    id: 'swarm.narrator.read_up_to',
    category: 'swarm',
    en: 'Narrator read up to #{seq} of {head}',
    zhCN: '旁白已阅读至 #{seq} / {head}',
    example: {
      en: 'Narrator read up to #12 of 20',
      zhCN: '旁白已阅读至 #12 / 20',
    },
  },
  {
    id: 'swarm.narrator.freshness',
    category: 'swarm',
    en: 'read #{seq} · updated {duration} ago',
    zhCN: '已读至 #{seq} · {duration}前更新',
    example: {
      en: 'read #12 · updated 3m 20s ago',
      zhCN: '已读至 #12 · 3 分钟 20 秒前更新',
    },
  },
  {
    id: 'swarm.narrator.stopped_notice',
    category: 'swarm',
    en: 'The narrator ({name}) was stopped. Ask the coordinator to add a new one ({nextName}).',
    zhCN: '旁白（{name}）已停止。请让协调器添加新的旁白（{nextName}）。',
    example: {
      en: 'The narrator (narrator) was stopped. Ask the coordinator to add a new one (narrator-2).',
      zhCN: '旁白（narrator）已停止。请让协调器添加新的旁白（narrator-2）。',
    },
  },
  {
    id: 'swarm.narrator.last_change',
    category: 'swarm',
    en: 'Last change: “{summary}”',
    zhCN: '最近变更：“{summary}”',
    example: {
      en: 'Last change: “Added progress bar”',
      zhCN: '最近变更：“Added progress bar”',
    },
  },
  {
    id: 'swarm.coordinator.progress',
    category: 'swarm',
    en: 'Coordinator · {done} of {total} done',
    zhCN: '协调器 · 已完成 {done} / {total}',
    example: {
      en: 'Coordinator · 2 of 5 done',
      zhCN: '协调器 · 已完成 2 / 5',
    },
  },
  {
    id: 'swarm.gif.exporting_percent',
    category: 'swarm',
    en: 'Exporting {percent}%',
    zhCN: '正在导出 {percent}%',
    example: {
      en: 'Exporting 65%',
      zhCN: '正在导出 65%',
    },
  },
  {
    id: 'swarm.gif.frames_meta',
    category: 'swarm',
    en: '{frames, plural, one {# frame} other {# frames}} · {size}',
    zhCN: '{frames} 帧 · {size}',
    example: {
      en: '24 frames · 1.2 MB',
      zhCN: '24 帧 · 1.2 MB',
    },
  },

  // ----- Automation & remote workspaces -----
  {
    id: 'automation.next_run.relative',
    category: 'automation',
    en: 'Next run {day, select, today {today} tomorrow {tomorrow} other {on {day}}} around {time}',
    zhCN: '下次运行：{day, select, today {今天} tomorrow {明天} other {{day}}} {time} 左右',
    example: {
      en: 'Next run tomorrow around 9:00 AM',
      zhCN: '下次运行：明天 9:00 AM 左右',
    },
  },
  {
    id: 'automation.every_interval',
    category: 'automation',
    en: 'Every {count} {unit, select, second {second} seconds {seconds} minute {minute} minutes {minutes} hour {hour} hours {hours} day {day} days {days} week {week} other {weeks}}',
    zhCN: '每 {count} {unit, select, second {秒} seconds {秒} minute {分钟} minutes {分钟} hour {小时} hours {小时} day {天} days {天} week {周} other {周}}',
    example: {
      en: 'Every 30 minutes',
      zhCN: '每 30 分钟',
    },
  },
  {
    id: 'workspace.delete.confirm',
    category: 'workspace',
    en: 'Permanently delete {project} including {active, plural, one {# active conversation} other {# active conversations}} and {archived, plural, one {# archived conversation} other {# archived conversations}}.',
    zhCN: '永久删除 {project}，包含 {active} 个活跃对话与 {archived} 个已归档对话。',
    example: {
      en: 'Permanently delete my-app including 2 active conversations and 3 archived conversations.',
      zhCN: '永久删除 my-app，包含 2 个活跃对话与 3 个已归档对话。',
    },
  },
  {
    id: 'remote.reconnecting',
    category: 'remote',
    en: 'Reconnecting to {host}…',
    zhCN: '正在重新连接到 {host}…',
    example: {
      en: 'Reconnecting to dev-box…',
      zhCN: '正在重新连接到 dev-box…',
    },
  },
  {
    id: 'remote.agents_keep_running',
    category: 'remote',
    en: 'Agents keep running on {host} unless its server stopped.',
    zhCN: '智能体将在 {host} 上继续运行（除非其服务端已停止）。',
    example: {
      en: 'Agents keep running on dev-box unless its server stopped.',
      zhCN: '智能体将在 dev-box 上继续运行（除非其服务端已停止）。',
    },
  },
  // ----- v2.38.0 Banked Resets, Chrome Cookie Import, Context Window, Computer Use & Trust -----
  {
    id: 'quota.banked_reset.use_left',
    category: 'quota',
    en: 'Use banked reset ({count} left)',
    zhCN: '使用备用重置（剩余 {count} 次）',
    example: {
      en: 'Use banked reset (2 left)',
      zhCN: '使用备用重置（剩余 2 次）',
    },
  },
  {
    id: 'quota.banked_reset.redeemed',
    category: 'quota',
    en: 'Redeemed {label}! {limits} {isPlural, select, true {are} other {is}} back to 100%.',
    zhCN: '已兑换 {label}！{limits} 已恢复至 100%。',
    example: {
      en: 'Redeemed Gemini quota reset! Gemini limits are back to 100%.',
      zhCN: '已兑换 Gemini 配额重置！Gemini 限额已恢复至 100%。',
    },
  },
  {
    id: 'browser.cookies.imported_reloaded',
    category: 'browser',
    en: 'Imported {count, plural, one {# cookie} other {# cookies}} from {source} and reloaded {site}.',
    zhCN: '已从 {source} 导入 {count} 个 Cookie 并重新加载 {site}。',
    example: {
      en: 'Imported 12 cookies from Chrome Default and reloaded github.com.',
      zhCN: '已从 Chrome Default 导入 12 个 Cookie 并重新加载 github.com。',
    },
  },
  {
    id: 'computer.app.always_allow',
    category: 'computer',
    en: 'Always allow {app} (still asks before deleting or sending)',
    zhCN: '始终允许 {app}（删除或发送前仍会询问）',
    example: {
      en: 'Always allow Notion (still asks before deleting or sending)',
      zhCN: '始终允许 Notion（删除或发送前仍会询问）',
    },
  },
  {
    id: 'context.window.full_percent',
    category: 'execution',
    en: 'Context window {percent}% full',
    zhCN: '上下文窗口已使用 {percent}%',
    example: {
      en: 'Context window 72% full',
      zhCN: '上下文窗口已使用 72%',
    },
  },
  {
    id: 'workspace.trust.folders_in',
    category: 'workspace',
    en: 'Trust folders in {project}?',
    zhCN: '信任 {project} 中的文件夹？',
    example: {
      en: 'Trust folders in my-repo?',
      zhCN: '信任 my-repo 中的文件夹？',
    },
  },
];

function codePointCompare(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function sha256Hex(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function normalizeLf(text) {
  return String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function loadAndValidateDictionary() {
  const dictPath = path.join(REPO_ROOT, 'src', 'dictionary.js');
  const rawSrc = fs.readFileSync(dictPath, 'utf8');
  const dictStart = rawSrc.indexOf('const dictionary = {');
  const dictEnd = rawSrc.indexOf('const coreWords = {');
  if (dictStart === -1 || dictEnd === -1 || dictEnd <= dictStart) {
    throw new Error('Unable to locate dictionary block boundaries in src/dictionary.js');
  }
  const dictBlock = rawSrc.slice(dictStart, dictEnd);
  const keyRe = /^\s*"((?:[^"\\]|\\.)*)"\s*:/gm;
  const seenKeys = new Set();
  const duplicateKeys = [];
  let match;
  while ((match = keyRe.exec(dictBlock)) !== null) {
    const decoded = JSON.parse('"' + match[1] + '"');
    if (seenKeys.has(decoded)) {
      duplicateKeys.push(decoded);
    }
    seenKeys.add(decoded);
  }
  if (duplicateKeys.length > 0) {
    throw new Error(`Duplicate dictionary keys detected: ${duplicateKeys.join(', ')}`);
  }

  delete require.cache[require.resolve(dictPath)];
  const { dictionary } = require(dictPath);
  if (!dictionary || typeof dictionary !== 'object') {
    throw new Error('src/dictionary.js did not export a valid dictionary object');
  }

  const sortedKeys = Object.keys(dictionary).sort(codePointCompare);
  const sortedDict = Object.create(null);
  const ciMap = new Map();

  for (const key of sortedKeys) {
    const val = dictionary[key];
    if (typeof key !== 'string' || !key.trim()) {
      throw new Error('Empty dictionary key detected');
    }
    if (typeof val !== 'string' || !val.trim()) {
      throw new Error(`Empty or non-string value for dictionary key: ${JSON.stringify(key)}`);
    }
    const lowerKey = key.toLowerCase();
    if (ciMap.has(lowerKey) && ciMap.get(lowerKey)[1] !== val) {
      const [prevKey, prevVal] = ciMap.get(lowerKey);
      throw new Error(
        `Case-insensitive value conflict: ${JSON.stringify(prevKey)}=>${JSON.stringify(prevVal)} vs ${JSON.stringify(key)}=>${JSON.stringify(val)}`
      );
    }
    if (!ciMap.has(lowerKey)) {
      ciMap.set(lowerKey, [key, val]);
    }
    sortedDict[key] = val;
  }

  return { sortedDict, count: sortedKeys.length };
}

function validateIcuTemplates(templates) {
  const seenIds = new Set();
  const sorted = [...templates].sort((a, b) => codePointCompare(a.id, b.id));
  for (const entry of sorted) {
    for (const field of ['id', 'en', 'zhCN', 'category']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        throw new Error(`Invalid ICU template field "${field}" in entry ${JSON.stringify(entry.id)}`);
      }
    }
    if (!entry.example || typeof entry.example.en !== 'string' || typeof entry.example.zhCN !== 'string') {
      throw new Error(`Invalid ICU template example in entry ${JSON.stringify(entry.id)}`);
    }
    if (seenIds.has(entry.id)) {
      throw new Error(`Duplicate ICU template id: ${entry.id}`);
    }
    seenIds.add(entry.id);
  }
  return sorted;
}

function buildGlossaryMarkdown() {
  return [
    '# Google Antigravity Simplified Chinese (zh-CN) Terminology & Style Guide',
    '# Google Antigravity 简体中文（zh-CN）术语表与文案规范',
    '',
    'This glossary defines canonical Simplified Chinese translations and typography conventions used across the `zh-CN` UI corpus.',
    '本术语表定义了 `zh-CN` 界面语料库中统一采用的标准译名与排版规范。',
    '',
    '## Canonical Terminology / 核心术语对照表',
    '',
    '| English Term | Simplified Chinese (`zh-CN`) | Usage Notes / 使用说明 |',
    '| --- | --- | --- |',
    '| `Artifacts` | 产物 | Generated documents, plans, walkthroughs, and visual outputs |',
    '| `Account` | 账户 | User identity, billing, and sign-in account context |',
    '| `Sandbox` | 沙盒 | Isolated execution environment (unified from legacy "沙箱") |',
    '| `Script Jail` | 脚本安全沙箱 | Restricted script execution isolation boundary (distinct from `Sandbox` / 沙盒) |',
    '| `Turbo` / `Turbo mode` | 无限制 / 无限制模式 | Permission preset allowing unrestricted autonomous actions |',
    '| `Agent` | 智能体 | Primary AI agent instance |',
    '| `Subagent` | 子智能体 | Delegated child agent spawned for scoped tasks |',
    '| `Workspace` | 工作区 | Local or remote repository/folder context |',
    '| `Worktree` | 工作树 | Git / JJ linked working tree |',
    '| `Swarm` | Swarm | Multi-agent collaboration feature name (brand preserved in English) |',
    '| `Coordinator` | 协调器 | Lead agent orchestrating a Swarm |',
    '| `Narrator` | 旁白 | Observer member summarizing Swarm board state into Overview |',
    '| `Board` | 看板 | Shared Swarm message feed |',
    '| `Overview` | 概览 | High-level summary view for a Swarm or workspace |',
    '| `AI Credits` | AI 点数 | Usage-based credit units for model overages |',
    '| `Quota` | 配额 | Plan rate-limit / usage allowance |',
    '| `Conversation` | 对话 | Interactive chat session |',
    '| `Turn` | 轮次 | Single conversational or agent execution turn |',
    '| `Skill` | 技能 | Reusable capability package (`SKILL.md`) |',
    '| `Workflow` | 工作流 | Multi-step automated orchestration |',
    '| `Rule` | 规则 | Persistent user or workspace instruction |',
    '| `Google DeepMind` | Google DeepMind | Organization brand name (never translated) |',
    '| `Antigravity` | Antigravity | Product brand name (never translated) |',
    '| `MCP` | MCP | Model Context Protocol acronym (never translated) |',
    '',
    '## Punctuation & Spacing Rules / 标点与排版规范',
    '',
    '1. **Full-width Chinese punctuation (全角中文标点)**: Use full-width Chinese punctuation (`，`, `。`, `：`, `；`, `？`, `！`, `（`, `）`, `“`, `”`) in Chinese prose and UI sentences. Keep half-width ASCII punctuation inside code identifiers, paths, URLs, slash commands (`/swarm`), and keyboard shortcuts (`Ctrl+Enter`).',
    '2. **CJK / Latin & Digit spacing (中英文与数字混排空格)**: Insert a single ASCII space between CJK characters and adjacent Latin words, acronyms, or Arabic numerals (e.g., `未命名 Swarm`, `可用 AI 点数：1,250`, `3 条动态`, `超过 64 KB`). Do not add extra spaces next to full-width Chinese punctuation (e.g., `旁白（narrator）已停止。`).',
    '3. **Proper nouns & literals (专有名词与字面量保留)**: Preserve product names (`Antigravity`, `Google DeepMind`, `Gemini`, `Claude`, `Swarm`, `Git`, `SSH`), file names (`view.json`, `members.json`), slash commands (`/swarm`, `/btw`), and `@mention` handles verbatim.',
    '4. **Placeholders & ICU MessageFormat (占位符与动态格式)**: Keep ICU parameter names (`{count}`, `{name}`, `{duration}`, `{seq}`) untouched, and adapt Chinese word order naturally rather than concatenating literal word-by-word fragments.',
    '5. **Concise UI voice (简洁自然的界面口吻)**: Prefer clear, concise imperative labels for buttons and menus (e.g., `清除筛选`, `加载更早动态`, `导出 GIF`) and polite, unambiguous phrasing for error and permission prompts.',
    '6. **Ellipsis & second-person tone (省略号与第二人称)**: Mirror the source string\'s ellipsis style (`...` -> `...`, `…` -> `…`; avoid `……`). Choose “你” or “您” naturally according to sentence tone and context rather than forcing a rigid global replacement.',
    '',
  ].join('\n');
}

function buildReadmeMarkdown(pkgVersion, dictCount, icuCount) {
  return [
    '# Google Antigravity Simplified Chinese (`zh-CN`) Pure i18n Corpus',
    '# Google Antigravity 简体中文（`zh-CN`）纯净国际化语料包',
    '',
    '## Overview / 概览',
    '',
    'This directory contains a **100% pure-data** Simplified Chinese (`zh-CN`) localization corpus for **Google Antigravity**, exported directly from community-maintained translation dictionaries for upstream i18n review and adoption.',
    '',
    '本目录包含面向 **Google Antigravity** 的 **100% 纯数据** 简体中文（`zh-CN`）本地化语料，直接导出自社区维护的翻译词库，便于官方上游审阅与原生国际化采纳。',
    '',
    `- **Target Product**: Google Antigravity (\`v${pkgVersion}\`)`,
    '- **Locale**: `zh-CN` (source: `en`)',
    `- **Static String Entries (\`zh-CN.json\`)**: ${dictCount}`,
    `- **ICU MessageFormat Templates (\`zh-CN.icu.json\`)**: ${icuCount}`,
    '- **License**: MIT',
    `- **Attribution**: \`${REPOSITORY_SLUG}\``,
    '',
    '## Contents / 文件清单',
    '',
    '| File | Description / 说明 |',
    '| --- | --- |',
    '| `zh-CN.json` | Deterministically sorted UTF-8 key-value map of all static English-to-Chinese UI strings (validated for zero duplicates, zero empty values, and zero case-insensitive value conflicts). |',
    '| `zh-CN.icu.json` | Curated catalog of dynamic UI sentence templates expressed in standard ICU MessageFormat (`{ id, category, en, zhCN, example }`). |',
    '| `GLOSSARY.md` | Bilingual canonical terminology table and Simplified Chinese typography / spacing style guide. |',
    '| `manifest.json` | Machine-readable metadata, schema version, entry counts, and SHA-256 checksums for verification. |',
    '| `README.md` | Bilingual overview for upstream i18n review. |',
    '| `LICENSE` | MIT License text. |',
    '',
    '## Reproducible Export / 可复现导出',
    '',
    'All files are generated deterministically (UTF-8, LF line endings, stable code-point key sorting) with zero external dependencies:',
    '',
    '```bash',
    'npm run export:i18n',
    '# or specify a custom output directory:',
    'node scripts/export-i18n-corpus.js --out /path/to/output',
    '```',
    '',
  ].join('\n');
}

function readLicenseText() {
  const licensePath = path.join(REPO_ROOT, 'LICENSE');
  if (fs.existsSync(licensePath)) {
    const raw = normalizeLf(fs.readFileSync(licensePath, 'utf8')).trimEnd() + '\n';
    return raw;
  }
  return FALLBACK_MIT_LICENSE;
}

function exportI18nCorpus({ outDir = DEFAULT_OUT_DIR } = {}) {
  const resolvedOut = path.resolve(outDir);
  const pkgPath = path.join(REPO_ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const targetVersion = String(pkg.version || '0.0.0');

  const { sortedDict, count: dictionaryEntries } = loadAndValidateDictionary();
  const sortedIcu = validateIcuTemplates(ICU_TEMPLATES);
  const icuTemplates = sortedIcu.length;

  const zhCnJson = normalizeLf(JSON.stringify(sortedDict, null, 2) + '\n');
  const zhCnIcuObj = {
    schemaVersion: SCHEMA_VERSION,
    locale: 'zh-CN',
    sourceLocale: 'en',
    format: 'ICU MessageFormat',
    count: icuTemplates,
    templates: sortedIcu,
  };
  const zhCnIcuJson = normalizeLf(JSON.stringify(zhCnIcuObj, null, 2) + '\n');
  const glossaryMd = normalizeLf(buildGlossaryMarkdown());
  const readmeMd = normalizeLf(buildReadmeMarkdown(targetVersion, dictionaryEntries, icuTemplates));
  const licenseTxt = normalizeLf(readLicenseText());

  const zhCnSha = sha256Hex(zhCnJson);
  const zhCnIcuSha = sha256Hex(zhCnIcuJson);
  const glossarySha = sha256Hex(glossaryMd);
  const readmeSha = sha256Hex(readmeMd);
  const licenseSha = sha256Hex(licenseTxt);

  const manifestObj = {
    schemaVersion: SCHEMA_VERSION,
    locale: 'zh-CN',
    sourceLocale: 'en',
    targetProduct: 'Google Antigravity',
    targetVersion,
    license: 'MIT',
    repository: REPOSITORY_SLUG,
    counts: {
      dictionaryEntries,
      icuTemplates,
      totalEntries: dictionaryEntries + icuTemplates,
    },
    checksums: {
      'zh-CN.json': zhCnSha,
      'zh-CN.icu.json': zhCnIcuSha,
    },
    files: {
      'GLOSSARY.md': {
        bytes: Buffer.byteLength(glossaryMd, 'utf8'),
        sha256: glossarySha,
      },
      LICENSE: {
        bytes: Buffer.byteLength(licenseTxt, 'utf8'),
        sha256: licenseSha,
      },
      'README.md': {
        bytes: Buffer.byteLength(readmeMd, 'utf8'),
        sha256: readmeSha,
      },
      'zh-CN.icu.json': {
        bytes: Buffer.byteLength(zhCnIcuJson, 'utf8'),
        entries: icuTemplates,
        sha256: zhCnIcuSha,
      },
      'zh-CN.json': {
        bytes: Buffer.byteLength(zhCnJson, 'utf8'),
        entries: dictionaryEntries,
        sha256: zhCnSha,
      },
    },
  };
  const manifestJson = normalizeLf(JSON.stringify(manifestObj, null, 2) + '\n');

  fs.mkdirSync(resolvedOut, { recursive: true });
  const outputs = [
    ['zh-CN.json', zhCnJson],
    ['zh-CN.icu.json', zhCnIcuJson],
    ['GLOSSARY.md', glossaryMd],
    ['manifest.json', manifestJson],
    ['README.md', readmeMd],
    ['LICENSE', licenseTxt],
  ];

  for (const [name, content] of outputs) {
    if (content.includes('\r')) {
      throw new Error(`Non-LF line ending detected in generated output: ${name}`);
    }
    fs.writeFileSync(path.join(resolvedOut, name), content, 'utf8');
  }

  return {
    outDir: resolvedOut,
    manifest: manifestObj,
    files: outputs.map(([name]) => name),
  };
}

function parseCliArgs(argv) {
  let outDir = DEFAULT_OUT_DIR;
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--out') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing directory argument after --out');
      }
      outDir = next;
      i++;
    } else if (arg.startsWith('--out=')) {
      const val = arg.slice('--out='.length);
      if (!val) {
        throw new Error('Empty directory argument in --out=');
      }
      outDir = val;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { outDir, help };
}

if (require.main === module) {
  try {
    const { outDir, help } = parseCliArgs(process.argv.slice(2));
    if (help) {
      console.log('Usage: node scripts/export-i18n-corpus.js [--out <dir>]');
      process.exit(0);
    }
    const result = exportI18nCorpus({ outDir });
    console.log(
      `Exported pure zh-CN i18n corpus to ${result.outDir} ` +
      `(${result.manifest.counts.dictionaryEntries} static entries, ` +
      `${result.manifest.counts.icuTemplates} ICU templates, ` +
      `6 files).`
    );
  } catch (err) {
    console.error(`[export-i18n-corpus] ${err.message}`);
    process.exit(1);
  }
}

module.exports = {
  exportI18nCorpus,
  parseCliArgs,
  ICU_TEMPLATES,
  SCHEMA_VERSION,
  REPOSITORY_SLUG,
};
