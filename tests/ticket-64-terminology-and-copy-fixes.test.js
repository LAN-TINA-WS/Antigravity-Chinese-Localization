'use strict';

/**
 * Ticket-64：译文纠错、标点规范与术语口径全库统一回归守卫测试
 *
 * 验证内容：
 * 1. v2.36.0 语音通话摘要误译修正及零星品牌名、标点修正；
 * 2. Artifacts 统一为“产物”（含静态词典与动态执行摘要规则）；
 * 3. Account 统一为“账户”（含静态词典、动态遥测规则与主进程弹窗文案）；
 * 4. Sandbox 统一为“沙盒”（保留非 sandbox 词条 Script Jail 原译）；
 * 5. 词典级防回退守卫断言，避免后续合入再次引入同类术语分裂或标点瑕疵。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { dictionary } = require('../src/dictionary');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-64 译文纠错与术语口径统一回归测试 ===\n');

const ROOT = path.resolve(__dirname, '..');
const localizeSource = fs.readFileSync(path.join(ROOT, 'localize.js'), 'utf-8');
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

// 1. 明确误译、品牌名与中文弯引号修正
check('语音通话摘要 Summarizing call… 修正', translateString('Summarizing call…'), '正在总结通话内容…');
check('孤立“制品”修正为“产物”', translateString('Failed to upload HTML artifact to Drive'), '将 HTML 产物上传到云端硬盘失败');
check('Google DeepMind 保持品牌原名', translateString('Google DeepMind'), 'Google DeepMind');
check(
  '斜杠命令推荐示例改用中文弯引号',
  translateString('To recommend a slash command, suggest it clearly in your response (e.g., "You can use the `/goal` command to...").'),
  '如需推荐斜杠命令，请在回复中明确建议（例如：“您可以使用 `/goal` 命令来...”）。'
);

// 2. Artifacts 统一为“产物”
check('Artifacts 主词条', translateString('Artifacts'), '产物');
check('Artifact Review Policy', translateString('Artifact Review Policy'), '产物审核策略');
check('Clearer writing & artifacts 自然润色', translateString('Clearer writing & artifacts'), '更清晰的表达与产物');
check(
  '动态执行摘要数字模板（产物）',
  translateString('Explored 1 file, ran 1 command, edited 2 artifacts'),
  '已探索 1 个文件，已执行 1 条命令，已编辑 2 个产物'
);
check(
  '动态单动词模板（产物）',
  translateString('Edited 3 artifacts'),
  '已编辑 3 个产物'
);

// 3. Account 统一为“账户”
check('Account 主词条', translateString('Account'), '账户');
check('Switch Account', translateString('Switch Account'), '切换账户');
check('Sign in with Google', translateString('Sign in with Google'), '使用 Google 账户登录');
check(
  '动态遥测说明（账户）',
  translateString('Telemetry is turned off for your account. This means Antigravity does not collect any of your prompts, content, or model responses, but will still collect general usage patterns (e.g., feature adoption, active user counts).'),
  '您的账户已关闭遥测功能。这意味着 Antigravity 不会收集您的任何提示词、内容或模型回复，但仍会收集常规使用模式（例如功能采用率、活跃用户数）。'
);
check(
  'localize.js 组织登录弹窗前后统一为“账户”',
  localizeSource.includes('仅当您刚刚在此窗口中选择使用组织账户登录时才继续。') &&
    !localizeSource.includes('选择使用组织账号登录'),
  true
);

// 4. Sandbox 统一为“沙盒”（保留 Script Jail 原译）
check('Standard sandbox', translateString('Standard sandbox'), '标准沙盒');
check('Run (unsandboxed)', translateString('Run (unsandboxed)'), '运行（非沙盒）');
check('Sandbox Allow Network', translateString('Sandbox Allow Network'), '沙盒允许网络');
check('Script Jail 保持原译', translateString('Script Jail'), '脚本安全沙箱');

// 5. 全库防回退守卫断言
const entries = Object.entries(dictionary);
check(
  '词典不再残留“工件”或“制品”',
  entries.filter(([, v]) => /工件|制品/.test(v)).length,
  0
);
check(
  '词典不再残留“账号”',
  entries.filter(([, v]) => v.includes('账号')).length,
  0
);
check(
  '含 sandbox 的词条译文不再残留“沙箱”',
  entries.filter(([k, v]) => /sandbox/i.test(k) && v.includes('沙箱')).length,
  0
);
check(
  '含 Google 的词条译文不再出现“谷歌”',
  entries.filter(([k, v]) => /\bGoogle\b/.test(k) && v.includes('谷歌')).length,
  0
);
check(
  '词典译文不再出现中文语境直双引号',
  entries.filter(([, v]) => /[\u4e00-\u9fff]"|"[\u4e00-\u9fff]/.test(v)).length,
  0
);

console.log(`\n=== Ticket-64 结果: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  console.error('❌ Ticket-64 存在失败用例');
  process.exit(1);
}
console.log('✅ Ticket-64 全部通过');
