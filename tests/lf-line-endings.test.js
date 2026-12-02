'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildDomTranslatorInjection } = require('../src/build-injection');
const { applyTranslations } = require('../localize');

const ROOT = path.resolve(__dirname, '..');
const START_MARKER = '// Antigravity 2.0 Chinese Localization Engine Enhanced';
const END_MARKER = '// Antigravity 2.0 Chinese Localization Engine End';

test('.gitattributes enforces LF for JS/JSON files while keeping batch scripts CRLF', () => {
  const content = fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8');
  assert.match(content, /^\*\.sh text eol=lf$/m);
  assert.match(content, /^\*\.command text eol=lf$/m);
  assert.match(content, /^\*\.js text eol=lf$/m);
  assert.match(content, /^\*\.mjs text eol=lf$/m);
  assert.match(content, /^\*\.cjs text eol=lf$/m);
  assert.match(content, /^\*\.json text eol=lf$/m);
  assert.match(content, /^\*\.bat text eol=crlf$/m);
  assert.match(content, /^\*\.cmd text eol=crlf$/m);
});

test('buildDomTranslatorInjection normalizes CRLF template source to pure LF', () => {
  const realReadFileSync = fs.readFileSync;
  fs.readFileSync = function patchedReadFileSync(filePath, ...rest) {
    const result = realReadFileSync.call(fs, filePath, ...rest);
    if (typeof filePath === 'string' && filePath.endsWith(path.join('src', 'dom-translator.js')) && typeof result === 'string') {
      return result.replace(/\r?\n/g, '\r\n');
    }
    return result;
  };
  try {
    const injected = buildDomTranslatorInjection({ Hello: '你好' }, { Run: '运行' });
    assert.equal(injected.includes('\r'), false);
    assert.ok(injected.includes(START_MARKER));
    assert.ok(injected.includes(END_MARKER));
  } finally {
    fs.readFileSync = realReadFileSync;
  }
});

test('applyTranslations writes pure LF preload bundles for both fresh and update CRLF inputs', t => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-lf-test-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

  const tmpDist = path.join(tmpRoot, 'dist');
  fs.cpSync(path.join(ROOT, 'extracted', 'dist'), tmpDist, { recursive: true });

  const preloadPath = path.join(tmpDist, 'preload.js');
  const wizardPreloadPath = path.join(tmpDist, 'ideInstall', 'wizardPreload.js');

  // Strip existing engine block from preload.js to simulate a fresh CRLF official file
  const rawPreload = fs.readFileSync(preloadPath, 'utf8');
  const markerIdx = rawPreload.indexOf('// Antigravity 2.0 Chinese Localization Engine');
  const cleanPreloadHead = (markerIdx !== -1 ? rawPreload.slice(0, markerIdx) : rawPreload).trimEnd();
  fs.writeFileSync(preloadPath, cleanPreloadHead.replace(/\r?\n/g, '\r\n') + '\r\n', 'utf8');

  // Keep existing engine block in wizardPreload.js with CRLF and a trailing snippet
  const trailingSnippet = '// third-party-tail-hook\nglobalThis.__tailOk = true;';
  const rawWizard = fs.readFileSync(wizardPreloadPath, 'utf8');
  const crlfWizard = (rawWizard.trimEnd() + '\n\n' + trailingSnippet + '\n').replace(/\r?\n/g, '\r\n');
  fs.writeFileSync(wizardPreloadPath, crlfWizard, 'utf8');

  applyTranslations(tmpRoot);

  const outPreload = fs.readFileSync(preloadPath, 'utf8');
  const outWizard = fs.readFileSync(wizardPreloadPath, 'utf8');

  assert.equal(outPreload.includes('\r'), false, 'fresh preload.js should be pure LF');
  assert.equal(outPreload.split(START_MARKER).length - 1, 1);
  assert.equal(outPreload.split(END_MARKER).length - 1, 1);

  assert.equal(outWizard.includes('\r'), false, 'updated wizardPreload.js should be pure LF');
  assert.equal(outWizard.split(START_MARKER).length - 1, 1);
  assert.equal(outWizard.split(END_MARKER).length - 1, 1);
  assert.ok(outWizard.includes(trailingSnippet), 'trailing snippet after endMarker should be preserved');
});
