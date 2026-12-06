'use strict';

/**
 * Ticket-71：首次启动引导页与「帮助改进 Antigravity」复选框漏译回归守卫（PR #132）
 *
 * 背景：v2.38.0 的引导弹窗（「开始前的最后几项说明…」）里，两段正文与两行复选框文案
 * 在真实 DOM 中被 React 拆成多个文本节点（品牌名 Antigravity 单独成节点），
 * 复选框的 <a> 内部还有 3 个文本子节点，整句词典条目无法命中，
 * tryCombinedSentenceTranslation 也会在 leafTextNode 判断处提前退出。
 */

const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-71 引导页漏译回归测试 ===\n');

const { translateString, tryOnboardingCopyTranslation } = loadTranslatorSandbox();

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

const mkText = (v) => ({ nodeType: 3, nodeValue: v, parentElement: null });
const mkEl = (tag, kids) => {
  const el = { nodeType: 1, tagName: tag, childNodes: kids, parentElement: null };
  for (const c of kids) c.parentElement = el;
  return el;
};
const textOf = (node) => {
  const kids = node.childNodes || [];
  let out = '';
  for (const c of kids) {
    if (c.nodeType === 3) out += c.nodeValue || '';
    else out += textOf(c);
  }
  return out;
};

// 1. 「为你优化」正文：3 个纯文本节点，品牌名单独成节点
const paraOptimize = mkEl('SPAN', [
  mkText('Customize your experience across the agent, plugins, and product from the settings and marketplace. We won’t show you ads or let advertisers influence what '),
  mkText('Antigravity'),
  mkText(' says.'),
]);
check('「为你优化」正文命中并改写', tryOnboardingCopyTranslation(paraOptimize), true);
check(
  '「为你优化」正文译文（品牌名保留）',
  textOf(paraOptimize),
  '在设置与市场中按你的偏好定制智能体、插件与产品的体验。我们不会向你展示广告，也不会让广告主影响 Antigravity 的表述。'
);
check('「为你优化」正文幂等（二次调用不再改写）', tryOnboardingCopyTranslation(paraOptimize), false);

// 2. 「掌控权在你」正文：品牌名 + 撇号开头的整句
const paraControl = mkEl('SPAN', [
  mkText('Antigravity'),
  mkText('’s agents are powerful and will help you get a lot done better and faster than before, but still make sure to verify the actions taken by the agent.'),
]);
check('「掌控权在你」正文命中并改写', tryOnboardingCopyTranslation(paraControl), true);
check(
  '「掌控权在你」正文译文',
  textOf(paraControl),
  'Antigravity 的智能体能力强大，能帮你比以往更快更好地完成大量工作，但仍请务必核实智能体执行的操作。'
);

// 3. 复选框：两个 <a>（各含 3 段文本）夹一个独立的 and 文本节点
const anchorTerms = mkEl('A', [mkText('Google '), mkText('Antigravity'), mkText(' 服务条款')]);
const anchorPrivacy = mkEl('A', [mkText('Google 隐私权政策')]);
const checkbox = mkEl('SPAN', [
  mkEl('SPAN', [mkText('Help us improve Antigravity.')]),
  mkText(' '),
  mkText('Allow Google to collect and use your Interactions data, subject to the'),
  mkText(' '),
  anchorTerms,
  mkText(' '),
  mkText('and'),
  mkText(' '),
  anchorPrivacy,
  mkText('. You can control this from your settings at any point.'),
]);
check('复选框命中并改写 and', tryOnboardingCopyTranslation(checkbox), true);
check('复选框连接词译为「和」', textOf(checkbox).includes(' 和 '), true);
check('复选框已无独立成段的英文 and', checkbox.childNodes[6].nodeValue, ' 和 ');
check(
  '复选框两个 <a> 节点结构未被破坏',
  [anchorTerms.childNodes.length, anchorPrivacy.childNodes.length],
  [3, 1]
);
check(
  '复选框 <a> 内文本原样保留',
  [textOf(anchorTerms), textOf(anchorPrivacy)],
  ['Google Antigravity 服务条款', 'Google 隐私权政策']
);
check('复选框幂等', tryOnboardingCopyTranslation(checkbox), false);

// 4. 「保持最新状态」订阅说明：前置已译标签 + 英文整句 + 品牌名 + 句点
const newsletter = mkEl('SPAN', [
  mkEl('SPAN', [mkText('保持最新状态。')]),
  mkText(' '),
  mkText('Sign up for newsletters, tips and tricks, and other notifications about '),
  mkText('Antigravity'),
  mkText('.'),
]);
check('订阅说明命中并改写', tryOnboardingCopyTranslation(newsletter), true);
check(
  '订阅说明译文',
  textOf(newsletter),
  '保持最新状态。 订阅新闻通讯、使用技巧以及其他关于 Antigravity 的通知。'
);

// 5. 无关节点零副作用
const unrelated = mkEl('DIV', [mkText('Hello'), mkText(' world')]);
check('无关节点不被改写', tryOnboardingCopyTranslation(unrelated), false);
check('无关节点文本不变', textOf(unrelated), 'Hello world');

// 6. 静态词典守卫
check(
  '复选框首段词条',
  translateString('Help us improve Antigravity.'),
  '帮助我们改进 Antigravity。'
);
check(
  '复选框数据段词条',
  translateString('Allow Google to collect and use your Interactions data, subject to the'),
  '允许 Google 收集并使用你的互动数据，但须遵守'
);
check(
  '复选框尾段词条（含前导句点）',
  translateString('. You can control this from your settings at any point.'),
  '。你随时可以在设置中更改此选项。'
);
check(
  '订阅说明整句词条',
  translateString('Sign up for newsletters, tips and tricks, and other notifications about Antigravity.'),
  '订阅新闻通讯、使用技巧以及其他关于 Antigravity 的通知。'
);
check(
  '账户停用页整句（沿用「账户」术语）',
  translateString(
    'This service has been disabled in this account for violation of Terms of Service. Please submit an appeal to continue using this product.'
  ),
  '此账户因违反服务条款已被停用该服务。请提交申诉以继续使用本产品。'
);

// 7. 边界回归守卫：单节点整句不截断、已译兄弟场景的 and 补译、<code> 子节点防穿透、characterData 批处理不屏蔽兄弟文本节点
let notifyObserver;
const obsBody = mkEl('BODY', []);
const { translateNode } = loadTranslatorSandbox({
  document: { body: obsBody, documentElement: obsBody, readyState: 'complete', addEventListener() {} },
  MutationObserver: class {
    constructor(cb) { notifyObserver = cb; }
    observe() {}
  },
});

const newsletterSingle = mkEl('SPAN', [
  mkEl('SPAN', [mkText('Stay up to date.')]),
  mkText(' '),
  mkText('Sign up for newsletters, tips and tricks, and other notifications about Antigravity.'),
]);
translateNode(newsletterSingle);
check(
  '单节点整句订阅说明不被 tryOnboardingCopyTranslation 截断',
  textOf(newsletterSingle),
  '保持最新状态。 订阅新闻通讯、使用技巧以及其他关于 Antigravity 的通知。'
);

const alreadyZhAnd = mkText('and');
const checkboxAlreadyZh = mkEl('SPAN', [
  mkEl('SPAN', [mkText('帮助我们改进 Antigravity。')]),
  mkText(' '),
  mkText('允许 Google 收集并使用你的互动数据，但须遵守'),
  mkText(' '),
  mkEl('A', [mkText('Google Antigravity 服务条款')]),
  mkText(' '),
  alreadyZhAnd,
  mkText(' '),
  mkEl('A', [mkText('Google 隐私权政策')]),
  mkText('。你随时可以在设置中更改此选项。'),
]);
translateNode(checkboxAlreadyZh);
check('兄弟文本已译为中文时仍可补译独立的 and', alreadyZhAnd.nodeValue, ' 和 ');

const codeInner = mkEl('CODE', [
  mkText('Sign up for newsletters, tips and tricks, and other notifications about '),
  mkText('Antigravity'),
  mkText('.'),
]);
const codeWrapper = mkEl('DIV', [mkText('Example: '), codeInner]);
translateNode(codeWrapper);
check(
  '受保护的 <code> 子元素不被 collectOnboardingTextNodes 穿透改写',
  textOf(codeInner),
  'Sign up for newsletters, tips and tricks, and other notifications about Antigravity.'
);

const batchAllow = mkText('Allow Google to collect and use your Interactions data, subject to the');
const batchAnd = mkText('and');
const batchControl = mkText('. You can control this from your settings at any point.');
const batchCheckbox = mkEl('SPAN', [
  mkEl('SPAN', [mkText('Help us improve Antigravity.')]),
  mkText(' '),
  batchAllow,
  mkText(' '),
  mkEl('A', [mkText('Google Antigravity 服务条款')]),
  mkText(' '),
  batchAnd,
  mkText(' '),
  mkEl('A', [mkText('Google 隐私权政策')]),
  batchControl,
]);
notifyObserver([
  { type: 'characterData', target: batchAllow },
  { type: 'characterData', target: batchAnd },
  { type: 'characterData', target: batchControl },
]);
check('characterData 批处理下复选框连接词 and 正常汉化', batchAnd.nodeValue, ' 和 ');
check('characterData 批处理下复选框兄弟数据段不被跳过', batchAllow.nodeValue, '允许 Google 收集并使用你的互动数据，但须遵守');
check('characterData 批处理下复选框兄弟尾段不被跳过', batchControl.nodeValue, '。你随时可以在设置中更改此选项。');

console.log(`\n=== Ticket-71 测试总结: ${passed}/${total} 通过 ===\n`);
if (passed !== total) {
  process.exit(1);
}
