'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { readAsarPackageVersion } = require('../asar-version');
const { CURRENT_VERSION, applyTranslations, packAsar } = require('../localize');

const root = path.resolve(__dirname, '..');
const extracted = path.join(root, 'extracted');

try {
  const metadata = JSON.parse(fs.readFileSync(path.join(extracted, 'package.json'), 'utf8'));
  if (metadata.version !== CURRENT_VERSION) {
    throw new Error(`extracted/ 版本为 ${metadata.version}，预期 ${CURRENT_VERSION}`);
  }

  const staging = fs.mkdtempSync(path.join(root, '.build-ready-'));
  try {
    const archive = path.join(staging, 'app.asar');
    applyTranslations(extracted);
    packAsar(extracted, archive);
    if (readAsarPackageVersion(archive) !== CURRENT_VERSION) {
      throw new Error('新打包的 app.asar 版本校验失败');
    }
    fs.renameSync(archive, path.join(root, 'app.asar.ready'));
    console.log(`已生成 app.asar.ready（Antigravity ${CURRENT_VERSION}）`);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
} catch (error) {
  console.error(`重建 app.asar.ready 失败：${error.message}`);
  process.exitCode = 1;
}
