'use strict';

const assert = require('node:assert/strict');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

const previewSelector = '[class~="group/media"] > div > div[role="button"][aria-label]';
const artifactSelector = '[class~="group/media"] > div > div > img.object-contain[alt]';
const generatedSelector = 'button[class~="max-w-[250px]"] > img.object-contain[alt]';
const uploadSelector = '[data-testid="user-message-media-scroll"] button[data-no-scroll-jump][data-tooltip-id] > img[alt]';

function element(tagName, attributes = {}, children = [], mediaSelector = null) {
  const selectors = [
    mediaSelector,
    tagName.toLowerCase(),
    ...String(attributes.class || '').split(/\s+/).filter(Boolean).map(name => '.' + name),
  ];
  if (attributes['data-testid']) selectors.push(`[data-testid="${attributes['data-testid']}"]`);
  if (Object.hasOwn(attributes, 'data-markdown-root')) selectors.push('[data-markdown-root]');
  const node = {
    nodeType: 1,
    tagName,
    className: attributes.class || '',
    classList: { contains: name => selectors.includes('.' + name) },
    childNodes: children,
    firstChild: children[0] ?? null,
    get textContent() { return children.map(child => child.nodeValue ?? child.textContent).join(''); },
    hasAttribute: name => Object.hasOwn(attributes, name),
    getAttribute: name => attributes[name] ?? null,
    setAttribute(name, value) { attributes[name] = value; },
    matches: selector => selector.split(', ').some(part => selectors.includes(part)),
    closest(selector) {
      for (let current = this; current; current = current.parentElement) {
        if (current.matches(selector)) return current;
      }
      return null;
    },
    querySelectorAll(selector) {
      return children.flatMap(child => child.nodeType === 1
        ? [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]
        : []);
    },
  };
  for (const child of children) child.parentElement = node;
  return node;
}

const headingText = { nodeType: 3, nodeValue: 'Cloud Agents Data' };
const heading = element('H2', {}, [headingText]);
const artifact = element('IMG', { alt: 'Artifact image', src: 'blob:fixture' }, [], artifactSelector);
const imagePreview = element('DIV', { 'aria-label': 'Open image preview', role: 'button' }, [artifact], previewSelector);
const videoPreview = element('DIV', { 'aria-label': 'Open video preview', role: 'button' }, [], previewSelector);
const custom = element('IMG', { alt: 'Architecture diagram — Settings' }, [], artifactSelector);
const unrelated = element('IMG', { alt: 'Artifact image' });
const generated = element('IMG', { alt: 'Generated media' }, [], generatedSelector);
const markdown = element('DIV', { 'data-markdown-root': '' }, [imagePreview, videoPreview, custom, unrelated]);
const uploaded = element('IMG', { alt: 'User uploaded media 12' }, [], uploadSelector);
const userMessage = element('DIV', { class: 'group/user-input-step', 'data-testid': 'user-input-step' }, [uploaded]);
const draftImage = element('IMG', { alt: 'User uploaded media 3' }, [], uploadSelector);
const draft = element('DIV', { class: 'chat-input' }, [draftImage]);
const codePreview = element('DIV', { 'aria-label': 'Open image preview', role: 'button' }, [], previewSelector);
const code = element('PRE', {}, [codePreview]);
const body = element('BODY', {}, [heading, markdown, generated, userMessage, draft, code]);

let notifyObserver;
const { translateString } = loadTranslatorSandbox({
  document: { body, readyState: 'complete', addEventListener() {} },
  MutationObserver: class {
    constructor(callback) { notifyObserver = callback; }
    observe(root, config) { assert.ok(config.attributeFilter.includes('alt')); }
  },
});

assert.equal(headingText.nodeValue, '云端智能体数据');
assert.equal(imagePreview.getAttribute('aria-label'), '打开图片预览');
assert.equal(videoPreview.getAttribute('aria-label'), '打开视频预览');
assert.equal(artifact.getAttribute('alt'), '产物图片');
assert.equal(artifact.getAttribute('src'), 'blob:fixture');
assert.equal(generated.getAttribute('alt'), '生成的媒体');
assert.equal(uploaded.getAttribute('alt'), '用户上传的媒体 12');
assert.equal(custom.getAttribute('alt'), 'Architecture diagram — Settings');
assert.equal(unrelated.getAttribute('alt'), 'Artifact image');
assert.equal(draftImage.getAttribute('alt'), 'User uploaded media 3');
assert.equal(codePreview.getAttribute('aria-label'), 'Open image preview');
assert.equal(translateString('Open image preview'), 'Open image preview');
assert.equal(translateString('Orchestrator'), 'Orchestrator');
assert.equal(translateString('Orchestrator Settings'), 'Orchestrator 设置');
assert.equal(translateString('Orchestrator Model'), '编排器模型');
assert.equal(translateString('Gemini 4 Neon Extra High'), 'Gemini 4 Neon Extra High');

imagePreview.setAttribute('aria-label', 'Open image preview');
artifact.setAttribute('alt', 'User-provided diagram caption');
generated.setAttribute('alt', 'Generated image preview');
uploaded.setAttribute('alt', 'User uploaded media 13');
notifyObserver([
  { type: 'attributes', target: imagePreview, attributeName: 'aria-label' },
  ...[artifact, generated, uploaded, draftImage].map(target => ({ type: 'attributes', target, attributeName: 'alt' })),
]);
assert.equal(imagePreview.getAttribute('aria-label'), '打开图片预览');
assert.equal(artifact.getAttribute('alt'), 'User-provided diagram caption');
assert.equal(generated.getAttribute('alt'), '生成的图片预览');
assert.equal(uploaded.getAttribute('alt'), '用户上传的媒体 13');
assert.equal(draftImage.getAttribute('alt'), 'User uploaded media 3');

console.log('PASS: 账户数据标题、媒体预览标签、属性变更及用户内容边界');
