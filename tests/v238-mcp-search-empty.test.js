'use strict';

const assert = require('node:assert/strict');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

function text(nodeValue) {
  return { nodeType: 3, nodeValue };
}

function element(tagName, attributes, children) {
  const classes = (attributes.class || '').split(/\s+/);
  const node = {
    nodeType: 1,
    tagName,
    className: attributes.class || '',
    classList: { contains: name => classes.includes(name) },
    childNodes: children,
    get firstChild() { return children[0] ?? null; },
    get textContent() { return children.map(child => child.nodeValue ?? child.textContent).join(''); },
    getAttribute: name => attributes[name] ?? null,
    hasAttribute: name => Object.hasOwn(attributes, name),
    closest(selector) {
      if (selector !== '[data-testid="add-mcp-screen"]') return null;
      for (let current = this; current; current = current.parentElement) {
        if (current.getAttribute('data-testid') === 'add-mcp-screen') return current;
      }
      return null;
    },
  };
  for (const child of children) child.parentElement = node;
  return node;
}

const prefix = 'No MCP servers found for "';
const prefixNode = text(prefix);
const queryNode = text('Settings');
const suffixNode = text('"');
const singleText = text(prefix + 'Settings"');
const emptyClasses = { class: 'py-8 text-muted-foreground text-center' };
const split = element('DIV', emptyClasses, [prefixNode, queryNode, suffixNode]);
const single = element('DIV', emptyClasses, [singleText]);
const unrelated = element('DIV', emptyClasses, [text(prefix), text('qzx-unmatched'), text('"')]);
const block = element('DIV', emptyClasses, [text(prefix), text('Settings'), text('"')]);
const protectedCode = element('PRE', {}, [block]);
const screen = element('DIV', { 'data-testid': 'add-mcp-screen' }, [split, single, protectedCode]);
const body = element('BODY', {}, [screen, unrelated]);
let notify;
const { translateNode } = loadTranslatorSandbox({
  document: { body, readyState: 'complete', addEventListener() {} },
  MutationObserver: class {
    constructor(callback) { notify = callback; }
    observe() {}
  },
});

const message = query => '未找到与“' + query + '”匹配的 MCP 服务器。';
assert.equal(split.textContent, message('Settings'));
assert.equal(single.textContent, message('Settings'));
assert.equal(split.childNodes[1], queryNode);
assert.equal(queryNode.nodeValue, 'Settings');
assert.equal(single.firstChild, singleText);
assert.equal(unrelated.textContent, prefix + 'qzx-unmatched"');
assert.equal(block.textContent, prefix + 'Settings"');

for (const query of ['  "GitHub" $& <file>  ', 'Orchestrator · Gemini 4 Neon High', '“项目”']) {
  queryNode.nodeValue = query;
  singleText.nodeValue = prefix + query + '"';
  notify([queryNode, singleText].map(target => ({ type: 'characterData', target })));
  assert.equal(split.textContent, message(query));
  assert.equal(single.textContent, message(query));
  assert.equal(queryNode.nodeValue, query);
  assert.equal(split.childNodes[1], queryNode);
}

prefixNode.nodeValue = prefix;
notify([{ type: 'characterData', target: prefixNode }]);
assert.equal(split.textContent, message('“项目”'));

const replacement = text('Planning');
replacement.parentElement = split;
split.childNodes[1] = replacement;
queryNode.parentElement = null;
notify([{ type: 'childList', target: split, addedNodes: [replacement], removedNodes: [queryNode] }]);
assert.equal(split.textContent, message('Planning'));
assert.equal(split.childNodes[1], replacement);
assert.equal(replacement.nodeValue, 'Planning');
translateNode(screen);
assert.equal(split.textContent, message('Planning'));

const unclosedText = text(prefix);
const unclosed = element('DIV', emptyClasses, [unclosedText]);
unclosed.parentElement = screen;
translateNode(unclosed);
assert.equal(unclosedText.nodeValue, prefix);

console.log('PASS: MCP 搜索空状态的两种 DOM 结构、动态查询与用户输入保护');
