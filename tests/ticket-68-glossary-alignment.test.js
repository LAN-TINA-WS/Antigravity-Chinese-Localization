'use strict';

/**
 * Ticket-68：对照 GLOSSARY.md 标准术语表与标点排版规范的全库对齐回归守卫测试
 *
 * 验证内容：
 * 1. Coordinator 统一为“协调器”且 Swarm 保留英文品牌名（不译作“集群”）；
 * 2. AI Credits 相关词条统一为“AI 点数”；
 * 3. 中文语境全角冒号与全角中文括号收口，且全角中文标点旁不加多余空格；
 * 4. 词典级防回退守卫断言，避免后续合入再次偏离 GLOSSARY.md 既定规范。
 */

const assert = require('assert');
const { dictionary } = require('../src/dictionary');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-68 GLOSSARY 术语与排版规范对齐回归测试 ===\n');

const { translateString } = loadTranslatorSandbox();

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

// 1. Coordinator -> 协调器 & Swarm 保留英文品牌名
check('No coordinators', translateString('No coordinators'), '无协调器');
check('Coordinators', translateString('Coordinators'), '协调器');
check('Unlock the power of agent swarms.', translateString('Unlock the power of agent swarms.'), '解锁智能体 Swarm 的全部能力。');
check(
  'Swarm 技能卡 swarm_pane 统一协调器与 Swarm',
  translateString("What the coordinator writes so the Swarm UI's Overview can show the swarm's goal, its groups of work and a screenshot timeline. Load it before you brief and add the first workers to a swarm."),
  '协调器写入的内容，用于让 Swarm 界面的「概览」展示 Swarm 目标、工作分组与截图时间线。在为 Swarm 撰写简介并加入首批工作者之前加载本技能。'
);

// 2. AI Credits -> AI 点数
check('Enable AI Credit Overages', translateString('Enable AI Credit Overages'), '允许 AI 点数超限使用');
check('AI Credits Used to Generate Response', translateString('AI Credits Used to Generate Response'), '生成回复已使用的 AI 点数');
check('Insufficient AI Credits', translateString('Insufficient AI Credits'), 'AI 点数不足');
check(
  '模型配额与 AI 点数说明',
  translateString('View your available model quota and AI credits. Model quota refreshes periodically based on your plan. Enable AI Credit Overages to continue using models when your quota is exhausted.'),
  '查看您的可用模型配额与 AI 点数。模型配额会根据您的订阅计划定期刷新。配额耗尽后，可开启 AI 点数超限使用以继续体验。'
);

// 3. 全角中文标点与无多余空格规范
check('Author: Google 全角冒号', translateString('Author: Google'), '作者：Google');
check('Main Agent (Default) 全角括号', translateString('Main Agent (Default)'), '主智能体（默认）');
check('Enable Sandbox Mode (Preview) 全角括号', translateString('Enable Sandbox Mode (Preview)'), '启用沙盒模式（预览）');
check('Claude Opus 4.6 (Thinking) 保留模型原名', translateString('Claude Opus 4.6 (Thinking)'), 'Claude Opus 4.6 (Thinking)');
check('Play / pause replay (space) 全角括号', translateString('Play / pause replay (space)'), '播放 / 暂停回放（空格）');

// 4. 词典级防回退守卫断言
const entries = Object.entries(dictionary);
check(
  '词典不再残留“协调者”',
  entries.filter(([, v]) => v.includes('协调者')).length,
  0
);
check(
  'Swarm 相关词条不再译作“集群”或“蜂群”',
  entries.filter(([k, v]) => /swarm/i.test(k) && /集群|蜂群/.test(v)).length,
  0
);
check(
  'AI Credits 相关词条统一使用“AI 点数”',
  entries.filter(([k, v]) => /ai credits?/i.test(k) && !v.includes('AI 点数')).length,
  0
);
check(
  '词典译文不再出现中文后紧跟半角冒号',
  entries.filter(([, v]) => /[\u4e00-\u9fff]:(?!\/\/)/.test(v)).length,
  0
);
check(
  '词典译文不再出现半角括号包裹中文内容',
  entries.filter(([, v]) => /\([^()]*[\u4e00-\u9fff][^()]*\)/.test(v)).length,
  0
);
check(
  '全角中文标点旁无多余空格',
  entries.filter(([, v]) => / [，。：；？！（）、“”]|[，。：；？！（）、“”] /.test(v)).length,
  0
);

// 5. Issue #116 既定口径防回退守卫：Worktree -> 工作树、Turn -> 轮次、Script Jail -> 脚本安全沙箱、Monokai、省略号对齐
check('Script Jail 保持脚本安全沙箱', translateString('Script Jail'), '脚本安全沙箱');
check('Monokai 纠偏为暗黑高彩', translateString('Monokai'), 'Monokai（暗黑高彩）');
check('Worktree Name 统一为工作树名称', translateString('Worktree Name'), '工作树名称');
check('Work in a New Worktree 统一为工作树', translateString('Work in a New Worktree'), '在新建工作树中工作');
check('Turn 3 of 8 统一为轮次', translateString('Turn 3 of 8'), '第 3 / 8 轮次');
check('3 turns 统一为轮次', translateString('3 turns'), '3 轮次');
check('Turn 2 统一为轮次', translateString('Turn 2'), '第 2 轮次');
check(
  '词典 Worktree 译文不再残留英文 Worktree',
  entries.filter(([k, v]) => /worktree/i.test(k) && /worktree/i.test(v)).length,
  0
);
check(
  '词典与 coreWords 不再残留“回合”旧译法',
  entries.filter(([, v]) => v.includes('回合')).length,
  0
);
check(
  '词典省略号写法与英文原词 100% 对齐且无双中文省略号 ……',
  entries.filter(([k, v]) => {
    if (v.includes('……')) return true;
    if (k.includes('...') && v.includes('…')) return true;
    if (k.includes('…') && v.includes('...')) return true;
    return false;
  }).length,
  0
);

console.log(`\n=== Ticket-68 结果: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  console.error('❌ Ticket-68 存在失败用例');
  process.exit(1);
}
console.log('✅ Ticket-68 全部通过');
