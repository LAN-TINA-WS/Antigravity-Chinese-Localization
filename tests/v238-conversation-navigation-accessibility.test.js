'use strict';

const assert = require('node:assert/strict');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

function element(tagName, attributes = {}, children = []) {
  const node = {
    nodeType: 1,
    tagName,
    childNodes: children,
    firstChild: children[0] ?? null,
    getAttribute: name => attributes[name] ?? null,
    hasAttribute: name => Object.hasOwn(attributes, name),
    setAttribute(name, value) { attributes[name] = value; },
  };
  for (const child of children) child.parentElement = node;
  return node;
}

const filterTestId = 'conversations-palette-filter-trigger';
const searchTestId = 'agent-remote-session-search-input';
const filterLabel = 'Sort and filter conversations';
const searchLabel = 'Search messages in this chat';
const label = node => node.getAttribute('aria-label');
const active = count => filterLabel + ' (' + count + ' active)';

const filter = element('BUTTON', {
  'data-testid': filterTestId,
  'aria-label': active(2),
  'aria-expanded': 'false',
});
const search = element('INPUT', {
  'data-testid': searchTestId,
  'role': 'searchbox',
  'aria-label': searchLabel,
  'placeholder': 'Search messages…',
  'value': 'Settings',
});
const unrelated = element('BUTTON', { 'aria-label': active(2) });
const unrelatedSearch = element('INPUT', { 'role': 'searchbox', 'aria-label': searchLabel });
const protectedFilter = element('BUTTON', { 'data-testid': filterTestId, 'aria-label': active(2) });
const code = element('PRE', {}, [protectedFilter]);
const body = element('BODY', {}, [filter, search, unrelated, unrelatedSearch, code]);
let notify;
const { translateNode, translateString } = loadTranslatorSandbox({
  document: { body, readyState: 'complete', addEventListener() {} },
  MutationObserver: class {
    constructor(callback) { notify = callback; }
    observe() {}
  },
});

assert.equal(label(filter), '排序并筛选对话（已启用 2 项）');
assert.equal(filter.getAttribute('aria-expanded'), 'false');
assert.equal(label(search), '搜索此对话中的消息');
assert.equal(search.getAttribute('placeholder'), '搜索消息…');
assert.equal(search.getAttribute('value'), 'Settings');
assert.equal(label(unrelated), active(2));
assert.equal(label(unrelatedSearch), searchLabel);
assert.equal(label(protectedFilter), active(2));

function updateLabel(node, value) {
  node.setAttribute('aria-label', value);
  notify([{ type: 'attributes', target: node, attributeName: 'aria-label' }]);
}

for (const count of [1, 12]) {
  updateLabel(filter, active(count));
  assert.equal(label(filter), '排序并筛选对话（已启用 ' + count + ' 项）');
}
updateLabel(filter, filterLabel);
assert.equal(label(filter), '排序并筛选对话');
updateLabel(search, 'Settings');
assert.equal(label(search), 'Settings');
updateLabel(search, searchLabel);
translateNode(body);
assert.equal(label(search), '搜索此对话中的消息');
assert.equal(search.getAttribute('value'), 'Settings');

for (const name of ['Orchestrator', 'Orchestrator · Gemini 4 Neon High', 'Gemini 4 Neon Extra High']) {
  assert.equal(translateString(name), name);
}

console.log('PASS: 对话筛选数量、搜索辅助名称与自定义内容保护');
