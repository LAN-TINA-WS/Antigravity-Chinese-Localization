'use strict';

/**
 * 设置搜索英文关键词提示、用户输入保护与权限预设选择器守卫（精选吸收 PR #133）
 */

const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

let total = 0;
let passed = 0;
function check(desc, actual, expected) {
  total++;
  try {
    assert.strictEqual(actual, expected, desc);
    passed++;
    console.log(`PASS [${total}]: ${desc}`);
  } catch (err) {
    console.error(`FAIL [${total}]: ${desc}\n  expected:`, expected, '\n  actual:  ', actual);
    process.exitCode = 1;
  }
}

const text = (nodeValue) => ({ nodeType: 3, nodeValue, parentElement: null });
function search(tagName = 'P', testId = 'settings-search-empty') {
  const prefix = text('No settings match “');
  const query = text('待搜索');
  const suffix = text('”');
  const nodes = [prefix, query, suffix];
  const attrs = { 'data-testid': testId };
  const el = {
    nodeType: 1, tagName, childNodes: nodes, parentElement: null,
    classList: { contains: () => false }, className: '',
    hasAttribute: (key) => Object.prototype.hasOwnProperty.call(attrs, key),
    getAttribute: (key) => attrs[key] ?? null, closest: () => null,
  };
  for (const node of nodes) node.parentElement = el;
  return { el, prefix, query, suffix, nodes };
}

const updated = search();
const exact = search();
const wrongId = search('P', 'other');
const wrongTag = search('DIV');
updated.prefix.nodeValue = '未找到与“';
updated.query.nodeValue = '未知选项';
const body = { nodeType: 1, tagName: 'BODY', childNodes: [updated.el, exact.el, wrongId.el, wrongTag.el], parentElement: null, getAttribute: () => null };
let notifyObserver;
const { translateString, translateNode } = loadTranslatorSandbox({
  document: { body, documentElement: body, readyState: 'complete', addEventListener() {}, querySelectorAll: () => [] },
  MutationObserver: class { constructor(callback) { notifyObserver = callback; } observe() {} disconnect() {} },
});

check('英文搜索无结果', translateString('No settings match “Chat Layout”'), '未找到与“Chat Layout”匹配的设置。');
check('中文搜索无结果与关键词提示（外观）', translateString('No settings match “外观”'), '未找到与“外观”匹配的设置。可试试英文关键词 appearance。');
check('中文搜索无结果与关键词提示（隐藏姓名与邮箱）', translateString('No settings match “隐藏姓名与邮箱”'), '未找到与“隐藏姓名与邮箱”匹配的设置。可试试英文关键词 hide name。');
check('未知中文关键词仅有通用提示', translateString('No settings match “未知选项”'), '未找到与“未知选项”匹配的设置。可试试英文关键词。');
check('引号与空白原样保留', translateString('No settings match "  Chat Layout  "'), '未找到与“  Chat Layout  ”匹配的设置。');
for (const [query, keyword] of [
  ['对比度', 'contrast'], ['高对比度', 'high contrast'], ['配色', 'color'], ['界面布局', 'layout'],
  ['设备名称', 'device name'], ['二维码', 'qr code'], ['休眠', 'sleep'], ['版本', 'version'],
  ['环境变量', 'environment variables'], ['网络密钥', 'network secrets'], ['凭据', 'credentials'],
  ['文件访问', 'file access'], ['沙盒外', 'unsandboxed'], ['云端权限', 'cloud preset'],
  ['营销邮件', 'marketing emails'], ['清除数据', 'clear data'], ['余额', 'balance'], ['预算', 'budget'],
]) {
  check(`设置关键词：${query}`, translateString(`No settings match “${query}”`),
    `未找到与“${query}”匹配的设置。可试试英文关键词 ${keyword}。`);
}
check('查询中的字面 $& 不触发替换注入', translateString('No settings match “foo $& bar”'), '未找到与“foo $& bar”匹配的设置。');
check('未闭合左弯引号前缀不被误改', translateString('No settings match “'), 'No settings match “');
check('未闭合左直引号前缀不被误改', translateString('No settings match "'), 'No settings match "');
check('设置路径翻译', translateString('Appearance › Chat Layout'), '外观 › 对话布局');
for (const [source, expected] of [
  ['Browser › Built-in Browser', '浏览器 › 内置浏览器'],
  ['General › Input Box', '通用 › 输入框'],
  ['Models › Model Credits', '模型 › AI 点数'],
  ['Customizations › MCP Servers', '自定义 › MCP 服务器'],
  ['Browser tools are not available in this session.', '当前会话无法使用浏览器工具。'],
  ['Failed to start plugin panel.', '插件面板启动失败。'],
]) {
  check(source, translateString(source), expected);
}
check('内置 Auto 权限预设', translateString('Agent permissions preset selector, current: Auto'), '智能体权限预设选择器，当前：自动');
check('内置 Turbo 权限预设', translateString('Agent permissions preset selector, current: Turbo'), '智能体权限预设选择器，当前：无限制');
check('自定义 Turbo 名称原样保留', translateString('Agent permissions preset selector, current: My Turbo preset'), '智能体权限预设选择器，当前：My Turbo preset');
for (const model of ['Gemini 3 Pro', 'Claude Sonnet 4.5']) check(`模型名保留：${model}`, translateString(model), model);
check('MutationObserver 已捕获', typeof notifyObserver, 'function');

const initial = search();
initial.query.nodeValue = 'Chat Layout';
translateNode(initial.el);
check('首次遍历保留命中词典的搜索词', initial.query.nodeValue, 'Chat Layout');
translateNode(initial.el);
check('再次遍历仍显示原始搜索词', initial.query.nodeValue, 'Chat Layout');
check('重复遍历不增加英文关键词提示', initial.suffix.nodeValue, '”匹配的设置。');
check('中文未知关键词通用提示', updated.suffix.nodeValue, '”匹配的设置。可试试英文关键词。');
check('未知中文关键词更新后保留查询', updated.query === updated.nodes[1], true);

for (const item of [updated, exact, wrongId, wrongTag]) item.query.nodeValue = item === updated ? '外观' : 'Chat Layout';
notifyObserver([updated.query, exact.query, wrongId.query, wrongTag.query].map((target) => ({ type: 'characterData', target })));
check('中文关键词更新为英文提示', updated.suffix.nodeValue, '”匹配的设置。可试试英文关键词 appearance。');
updated.query.nodeValue = 'appearance';
notifyObserver([{ type: 'characterData', target: updated.query }]);
check('改用英文搜索后去掉旧关键词提示', updated.suffix.nodeValue, '”匹配的设置。');
check('改用英文后保留实际输入', updated.query.nodeValue, 'appearance');
check('已知中文关键词更新后保留查询', updated.query === updated.nodes[1], true);
check('准确 P 结构保留原 TextNode', exact.el.childNodes.every((node, i) => node === exact.nodes[i]), true);
check('准确 P 结构前缀已翻译', exact.prefix.nodeValue, '未找到与“');
check('准确 P 结构保留原始 query', exact.query.nodeValue, 'Chat Layout');
check('准确 P 结构后缀不含关键词提示', exact.suffix.nodeValue, '”匹配的设置。');
check('错误 testid 保留原 TextNode', wrongId.el.childNodes.every((node, i) => node === wrongId.nodes[i]), true);
check('错误 testid 未闭合引号前缀不被乱改', wrongId.prefix.nodeValue, 'No settings match “');
check('错误 testid 不保留原始 query', wrongId.query.nodeValue, '对话布局');
check('错误标签保留原 TextNode', wrongTag.el.childNodes.every((node, i) => node === wrongTag.nodes[i]), true);
check('错误标签不保留原始 query', wrongTag.query.nodeValue, '对话布局');

// childList 替换 query TextNode 时同样保护用户输入并刷新英文关键词提示
const swappedEn = text('Settings');
swappedEn.parentElement = exact.el;
const prevQuery = exact.el.childNodes[1];
exact.el.childNodes[1] = swappedEn;
prevQuery.parentElement = null;
notifyObserver([{ type: 'childList', target: exact.el, addedNodes: [swappedEn], removedNodes: [prevQuery] }]);
check('childList 替换 query 后仍保留命中词典的英文输入', swappedEn.nodeValue, 'Settings');
check('childList 替换英文 query 后无英文关键词提示', exact.suffix.nodeValue, '”匹配的设置。');

const swappedZh = text('外观');
swappedZh.parentElement = exact.el;
exact.el.childNodes[1] = swappedZh;
swappedEn.parentElement = null;
notifyObserver([{ type: 'childList', target: exact.el, addedNodes: [swappedZh], removedNodes: [swappedEn] }]);
check('childList 替换中文 query 后同步刷新英文关键词提示', exact.suffix.nodeValue, '”匹配的设置。可试试英文关键词 appearance。');

const swappedBlank = text('   ');
swappedBlank.parentElement = exact.el;
exact.el.childNodes[1] = swappedBlank;
swappedZh.parentElement = null;
notifyObserver([{ type: 'childList', target: exact.el, addedNodes: [swappedBlank], removedNodes: [swappedZh] }]);
check('childList 替换为空白 query 后清理旧关键词提示', exact.suffix.nodeValue, '”匹配的设置。');

// 2.40 的空状态是单一文本节点。模拟两个并存的设置面板及观察器的二次扫描。
class SearchInput extends EventTarget {
  focus() { this.focused = true; }
}
function chipElement(tag) {
  const el = search(tag.toUpperCase(), '').el;
  el.childNodes = [];
  el.style = {};
  el.setAttribute = (key, value) => { el[key] = value; };
  el.addEventListener = (name, fn) => { el[name] = fn; };
  el.appendChild = child => {
    child.parentElement = el;
    el.childNodes.push(child);
  };
  el.remove = () => {
    const siblings = el.parentElement.childNodes;
    siblings.splice(siblings.indexOf(el), 1);
    el.parentElement = null;
  };
  Object.defineProperty(el, 'textContent', {
    set(value) {
      el.firstChild = text(value);
      el.appendChild(el.firstChild);
    },
  });
  return el;
}
const panel = chipElement('div');
const empty = search().el;
const queryNode = text('No settings match “主题”');
queryNode.parentElement = empty;
empty.childNodes = [queryNode];
panel.appendChild(empty);
const otherInput = new SearchInput();
const localInput = new SearchInput();
panel.querySelector = selector => selector.startsWith('input') ? localInput : null;
let inputEvents = 0;
localInput.addEventListener('input', () => inputEvents++);
let onChange;
const chips = loadTranslatorSandbox({
  document: {
    body, documentElement: body, readyState: 'complete', addEventListener() {},
    createElement: chipElement, querySelector: () => otherInput, querySelectorAll: () => [],
  },
  HTMLInputElement: SearchInput,
  Event,
  MutationObserver: class { constructor(fn) { onChange = fn; } observe() {} },
});
chips.translateNode(empty);
const bar = panel.childNodes[1];
chips.translateNode(bar);
chips.translateNode(empty);
check('重复扫描只保留一组改搜按钮', panel.childNodes.length, 2);
const themeButton = bar.childNodes[1];
check('按钮保留实际英文关键词', themeButton.firstChild.nodeValue, 'theme');
themeButton.click(new Event('click'));
check('只修改当前面板的搜索框', localInput.value, 'theme');
check('其他面板的输入保持原值', otherInput.value, undefined);
check('点击触发一次输入事件', inputEvents, 1);
check('焦点回到本面板搜索框', localInput.focused, true);
check('点击后清理改搜按钮', panel.childNodes.length, 1);
queryNode.nodeValue = 'No settings match “设备名称”';
chips.translateNode(empty);
check('按实际设置项提示设备名称', panel.childNodes[1].childNodes[1].firstChild.nodeValue, 'device name');
panel.childNodes.shift();
empty.parentElement = null;
onChange([{ type: 'childList', target: panel, addedNodes: [], removedNodes: [empty] }]);
check('清空搜索移除空状态时清理旧按钮', panel.childNodes.length, 0);
queryNode.nodeValue = 'No settings match “前缀”匹配的设置。$&“原文”';
chips.translateNode(empty);
chips.translateNode(empty);
check('搜索词中的引号和提示片段完整保留', queryNode.nodeValue, '未找到与“前缀”匹配的设置。$&“原文”匹配的设置。可试试英文关键词。');

// P2-1: 无 .remove() 方法（仅 removeChild）或 btn.firstChild 为空时安全降级且不抛异常
{
  function legacyChipElement(tag, omitFirstChild = false) {
    const el = search(tag.toUpperCase(), '').el;
    el.childNodes = [];
    el.style = {};
    el.setAttribute = (key, value) => { el[key] = value; };
    el.addEventListener = (name, fn) => { el[name] = fn; };
    el.appendChild = child => {
      child.parentElement = el;
      child.parentNode = el;
      el.childNodes.push(child);
    };
    el.removeChild = child => {
      const idx = el.childNodes.indexOf(child);
      if (idx >= 0) el.childNodes.splice(idx, 1);
      child.parentElement = null;
      child.parentNode = null;
    };
    Object.defineProperty(el, 'textContent', {
      set(value) {
        if (!omitFirstChild) {
          el.firstChild = text(value);
          el.appendChild(el.firstChild);
        }
      },
    });
    return el;
  }
  const legacyPanel = legacyChipElement('div');
  const legacyEmpty = search().el;
  const legacyText = text('No settings match “主题”');
  legacyText.parentElement = legacyEmpty;
  legacyEmpty.childNodes = [legacyText];
  legacyPanel.appendChild(legacyEmpty);
  legacyPanel.querySelector = () => null;
  let legacyOnChange;
  const legacyChips = loadTranslatorSandbox({
    document: {
      body, documentElement: body, readyState: 'complete', addEventListener() {},
      createElement: (tag) => legacyChipElement(tag, false), querySelectorAll: () => [],
    },
    MutationObserver: class { constructor(fn) { legacyOnChange = fn; } observe() {} },
  });
  legacyChips.translateNode(legacyEmpty);
  check('P2-1: 兼容 DOM 成功挂载改搜按钮', legacyPanel.childNodes.length, 2);
  legacyPanel.removeChild(legacyEmpty);
  let legacyThrew = false;
  try {
    legacyOnChange([{ type: 'childList', target: legacyPanel, addedNodes: [], removedNodes: [legacyEmpty] }]);
  } catch (_) {
    legacyThrew = true;
  }
  check('P2-1: 无 .remove() 时 MutationObserver 不抛异常', legacyThrew, false);
  check('P2-1: 无 .remove() 时回退 removeChild 清理旧按钮', legacyPanel.childNodes.length, 0);

  const noFirstChildPanel = legacyChipElement('div');
  const noFirstChildEmpty = search().el;
  const noFirstChildText = text('No settings match “外观”');
  noFirstChildText.parentElement = noFirstChildEmpty;
  noFirstChildEmpty.childNodes = [noFirstChildText];
  noFirstChildPanel.appendChild(noFirstChildEmpty);
  noFirstChildPanel.querySelector = () => null;
  const noFirstChildChips = loadTranslatorSandbox({
    document: {
      body, documentElement: body, readyState: 'complete', addEventListener() {},
      createElement: (tag) => legacyChipElement(tag, true), querySelectorAll: () => [],
    },
    MutationObserver: class { observe() {} },
  });
  noFirstChildChips.translateNode(noFirstChildEmpty);
  check('P2-1: btn.firstChild 为空时不抛出 WeakMap TypeError 且正常挂载按钮栏', noFirstChildPanel.childNodes.length, 2);
}

console.log(`RESULT: ${passed}/${total} settings search and preset assertions passed`);
