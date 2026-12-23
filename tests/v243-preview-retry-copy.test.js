'use strict';

const assert = require('assert');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

const { translateString } = loadTranslatorSandbox();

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
}

const dynamicCases = [
  ['Open image preview 1 of 4, screenshot.png, 2 more', '打开第 1 个图片预览（共 4 个），“screenshot.png”，还有 2 个'],
  ['Open image preview 2 of 5, 3 more', '打开第 2 个图片预览（共 5 个），还有 3 个'],
  ['Open image preview 1 of 3, hero.png', '打开第 1 个图片预览（共 3 个），“hero.png”'],
  ['Open video preview 1 of 2, demo.mp4', '打开第 1 个视频预览（共 2 个），“demo.mp4”'],
  ['View video attachment 3', '查看视频附件 3'],
  ['Delete side question: How does caching work?', '删除分支问题：How does caching work?'],
  ['Primary color picker', 'Primary颜色选择器'],
  [
    'Community Hub has not synced yet. Its plugins show up here once it has.',
    'Community Hub 尚未同步。同步后，其中的插件会显示在此处。',
  ],
  ['Authenticated as alice@example.com', '已以 alice@example.com 身份通过身份验证'],
];

for (const [input, expected] of dynamicCases) {
  assert.strictEqual(translateString(input), expected, `Dynamic mismatch for: ${input}`);
}

// Guard: already-Chinese strings must remain untouched
const passthroughCases = [
  '已以 alice@example.com 身份通过身份验证',
  '背景颜色选择器',
  '团队市场 尚未同步。同步后，其中的插件会显示在此处。',
];

for (const input of passthroughCases) {
  assert.strictEqual(translateString(input), input, `Chinese passthrough altered: ${input}`);
}

console.log(`v243-preview-retry-copy: ${staticCases.length + dynamicCases.length + passthroughCases.length} checks passed`);
