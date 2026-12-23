'use strict';

const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

const { translateString, translateNode } = loadTranslatorSandbox();

function mockText(val) {
  return { nodeType: 3, nodeValue: val, parentElement: null };
}

function mockEl(tagName, children = [], attrs = {}, classes = []) {
  const classSet = new Set(classes);
  const el = {
    nodeType: 1,
    tagName: String(tagName || 'DIV').toUpperCase(),
    childNodes: [],
    parentElement: null,
    attributes: new Map(Object.entries(attrs)),
    className: classes.join(' '),
    classList: {
      contains: (c) => classSet.has(c),
    },
    isContentEditable: false,
    setAttribute(k, v) { this.attributes.set(k, String(v)); },
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; },
    hasAttribute(k) { return this.attributes.has(k); },
    get textContent() {
      return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
    },
  };
  for (const ch of children) {
    ch.parentElement = el;
    el.childNodes.push(ch);
  }
  return el;
}

const staticCases = [
  ['Generated image preview', '生成的图片预览'],
  ['Generated media', '生成的媒体'],
  ['Artifact image', '产物图片'],
  ["Let's review and manage my saved memories...", '我们来查看并管理我已保存的记忆...'],
  ['hourly, daily, or weekly schedule', '每小时、每天或每周时间表'],
  ['account connection', '账户连接'],
];

for (const [input, expected] of staticCases) {
  assert.strictEqual(translateString(input), expected, `Static mismatch for: ${input}`);
  assert.strictEqual(translateString(expected), expected, `Static idempotency mismatch for: ${input}`);
}

const dynamicCases = [
  ['Open image preview 1 of 4, screenshot.png, 2 more', '打开第 1 个图片预览（共 4 个），“screenshot.png”，还有 2 个'],
  ['Open image preview 2 of 5, 3 more', '打开第 2 个图片预览（共 5 个），还有 3 个'],
  ['Open image preview 1 of 3, hero.png', '打开第 1 个图片预览（共 3 个），“hero.png”'],
  ['Open image preview 1 of 3', '打开第 1 个图片预览（共 3 个）'],
  ['Open video preview 1 of 2, demo.mp4, 3 more', '打开第 1 个视频预览（共 2 个），“demo.mp4”，还有 3 个'],
  ['Open video preview 2 of 5, 3 more', '打开第 2 个视频预览（共 5 个），还有 3 个'],
  ['Open video preview 1 of 2, demo.mp4', '打开第 1 个视频预览（共 2 个），“demo.mp4”'],
  ['Open video preview 1 of 2', '打开第 1 个视频预览（共 2 个）'],
  ['View video attachment 3', '查看视频附件 3'],
  ['Delete side question: How does caching work?', '删除分支问题：How does caching work?'],
  ['Primary color picker', 'Primary颜色选择器'],
  ['Authenticated as alice@example.com', '已以 alice@example.com 身份通过身份验证'],
];

for (const [input, expected] of dynamicCases) {
  assert.strictEqual(translateString(input), expected, `Dynamic mismatch for: ${input}`);
  assert.strictEqual(translateString(expected), expected, `Dynamic idempotency mismatch for: ${input}`);
}

// Guard: bare Open image/video preview remain untouched globally (anti-false-positive)
assert.strictEqual(translateString('Open image preview'), 'Open image preview');
assert.strictEqual(translateString('Open video preview'), 'Open video preview');

// DOM-scoped marketplace-unsynced check (no global wildcard hijacking outside [data-testid="marketplace-unsynced"])
const unsyncedEn = 'Community Hub has not synced yet. Its plugins show up here once it has.';
assert.strictEqual(
  translateString(unsyncedEn),
  unsyncedEn,
  'marketplace-unsynced copy must stay DOM-scoped and not trigger a global wildcard'
);

const unsyncedP = mockEl('p', [mockText(unsyncedEn)]);
const unsyncedBox = mockEl('div', [unsyncedP], { 'data-testid': 'marketplace-unsynced' });
translateNode(unsyncedBox);
assert.strictEqual(
  unsyncedP.textContent,
  'Community Hub 尚未同步。同步后，其中的插件会显示在此处。',
  'Scoped marketplace-unsynced translation failed'
);
translateNode(unsyncedBox);
assert.strictEqual(
  unsyncedP.textContent,
  'Community Hub 尚未同步。同步后，其中的插件会显示在此处。',
  'Scoped marketplace-unsynced idempotency failed'
);

const cjkUnsyncedP = mockEl('p', [mockText('团队市场 has not synced yet. Its plugins show up here once it has.')]);
const cjkUnsyncedBox = mockEl('div', [cjkUnsyncedP], { 'data-testid': 'marketplace-unsynced' });
translateNode(cjkUnsyncedBox);
assert.strictEqual(
  cjkUnsyncedP.textContent,
  '团队市场尚未同步。同步后，其中的插件会显示在此处。',
  'Scoped CJK marketplace-unsynced translation failed'
);

const plainUnsyncedP = mockEl('p', [mockText(unsyncedEn)]);
translateNode(mockEl('div', [plainUnsyncedP]));
assert.strictEqual(
  plainUnsyncedP.textContent,
  unsyncedEn,
  'Ordinary <p> outside marketplace-unsynced must stay untouched'
);

// Guard: already-Chinese strings must remain untouched
const passthroughCases = [
  '已以 alice@example.com 身份通过身份验证',
  '背景颜色选择器',
  '团队市场 尚未同步。同步后，其中的插件会显示在此处。',
  'Community Hub 尚未同步。同步后，其中的插件会显示在此处。',
];

for (const input of passthroughCases) {
  assert.strictEqual(translateString(input), input, `Chinese passthrough altered: ${input}`);
}

const totalChecks = staticCases.length * 2 + dynamicCases.length * 2 + 7 + passthroughCases.length;
console.log(`v243-preview-retry-copy: ${totalChecks} checks passed`);
