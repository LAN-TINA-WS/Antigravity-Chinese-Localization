const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { spawnSync } = require('child_process');

console.log('=== 开始 Ticket-27 命令行参数白名单与文档一致性专项测试 (issue #40) ===\n');

const root = path.join(__dirname, '..');
const localizeSource = fs.readFileSync(path.join(root, 'localize.js'), 'utf-8');
const readmeSource = fs.readFileSync(path.join(root, 'README.md'), 'utf-8');
const readmeEnSource = fs.readFileSync(path.join(root, 'README.en.md'), 'utf-8');
const changelogSource = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf-8');

let passed = 0;
let total = 0;

function check(desc, actual, expected) {
  total++;
  try {
    assert.strictEqual(actual, expected);
    console.log(`PASS [${total}]: ${desc} => "${actual}"`);
    passed++;
  } catch (err) {
    console.error(`FAIL [${total}]: ${desc}`);
    console.error(`   期望: "${expected}"`);
    console.error(`   实际: "${actual}"`);
  }
}

// ---------------------------------------------------------------------------
// 1. 参数白名单：localize.js 必须显式声明可接受的 CLI 参数
// ---------------------------------------------------------------------------
const flagsMatch = localizeSource.match(/const KNOWN_CLI_FLAGS = \[([^\]]+)\];/);
check('localize.js 声明了 KNOWN_CLI_FLAGS 白名单', Boolean(flagsMatch), true);

const declaredFlags = flagsMatch
  ? flagsMatch[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean).sort()
  : [];
const expectedFlags = ['--apply-only', '--auto-restore', '--check-status', '--fetch-remote', '--now', '--launch-signed'].sort();
check('白名单恰好是真实存在的六个参数', declaredFlags.join(' '), expectedFlags.join(' '));

// 白名单里的每个参数都必须真的被 process.argv.includes 分支处理
const unhandled = declaredFlags.filter(
  (flag) => !localizeSource.includes(`process.argv.includes('${flag}')`)
);
check('白名单参数全部有对应的 argv 分支', unhandled.join(',') || 'none', 'none');

// ---------------------------------------------------------------------------
// 2. 未知参数必须报错退出，而不是静默启动 Web 面板
// ---------------------------------------------------------------------------
check(
  'localize.js 含未识别参数报错文案',
  localizeSource.includes('未识别的命令行参数'),
  true
);
check(
  'localize.js 对未知参数执行 process.exit(1)',
  /if \(unknownCliFlags\.length > 0\) \{[\s\S]{0,400}?process\.exit\(1\)/.test(localizeSource),
  true
);

// 运行时行为验证：三个历史假参数都必须以退出码 1 结束且不回落到 Web 面板
for (const fakeFlag of ['--restore', '--extract-only', '--pack-only']) {
  const r = spawnSync(process.execPath, ['localize.js', fakeFlag], {
    cwd: root,
    encoding: 'utf-8',
    timeout: 30000
  });
  const stderr = (r.stderr || '') + (r.stdout || '');
  const rejected = r.status === 1 && stderr.includes('未识别的命令行参数') && !stderr.includes('汉化服务已在后台运行');
  check(`运行 ${fakeFlag} 被拒绝（退出码 1，不启动面板）`, rejected, true);
}

// 运行时行为验证：单横杠、裸 --、漏写 -- 拼写错误、多余未知参数与互斥模式组合均须拒绝
for (const badArgs of [
  ['-h'],
  ['--'],
  ['auto-restore'],
  ['--check-status', '-invalid'],
  ['--launch-signed', '-h'],
  ['--launch-signed', '/Applications/Antigravity.app', 'extra']
]) {
  const r = spawnSync(process.execPath, ['localize.js', ...badArgs], {
    cwd: root,
    encoding: 'utf-8',
    env: { ...process.env, PORT: '39482' },
    timeout: 10000
  });
  const out = (r.stderr || '') + (r.stdout || '');
  const rejected = r.status === 1 && out.includes('未识别的命令行参数') && !out.includes('汉化服务已在后台运行');
  check(`非法参数组合 [${badArgs.join(' ')}] 被拒绝（不启动面板）`, rejected, true);
}

for (const conflictArgs of [
  ['--apply-only', '--now'],
  ['--check-status', '--auto-restore'],
  ['--check-status', '--auto-restore', '--fetch-remote'],
  ['--auto-restore', '--fetch-remote', '--fetch-remote']
]) {
  const r = spawnSync(process.execPath, ['localize.js', ...conflictArgs], {
    cwd: root,
    encoding: 'utf-8',
    env: { ...process.env, PORT: '39483' },
    timeout: 10000
  });
  const out = (r.stderr || '') + (r.stdout || '');
  const rejected = r.status === 1 && out.includes('不能同时组合多个运行模式参数') && !out.includes('汉化服务已在后台运行');
  check(`互斥模式组合 [${conflictArgs.join(' ')}] 被拒绝`, rejected, true);
}

// 单独运行 --fetch-remote 或与其他非 --auto-restore 模式组合必须报错退出码 1，不得启动 Web 面板
for (const invalidFetchArgs of [['--fetch-remote'], ['--apply-only', '--fetch-remote']]) {
  const r = spawnSync(process.execPath, ['localize.js', ...invalidFetchArgs], {
    cwd: root,
    encoding: 'utf-8',
    env: { ...process.env, PORT: '39484' },
    timeout: 30000
  });
  const output = (r.stderr || '') + (r.stdout || '');
  const rejected = r.status === 1 && output.includes('--fetch-remote') && output.includes('--auto-restore') && !output.includes('汉化服务已在后台运行');
  check(`非法 --fetch-remote 组合 [${invalidFetchArgs.join(' ')}] 被拒绝（退出码 1，不启动面板）`, rejected, true);
}

// ---------------------------------------------------------------------------
// 2b. 核心引擎、路径安全、版本比较、发版工具与启动器回归校验
// ---------------------------------------------------------------------------
const os = require('os');
const vm = require('vm');
const http = require('http');
const localizer = require('../localize');
const { buildReleaseZip, generateReleaseAssets } = require('../release-assets/generate-release-assets');
const { parseCliArgs } = require('../release-assets/update-release-body');

// compareVersions 多连字符预发布与数字段排序
check('compareVersions 多连字符 2.40.0-rc-2 > 2.40.0-rc-1', localizer.compareVersions('2.40.0-rc-2', '2.40.0-rc-1'), 1);
check('compareVersions 多连字符 2.40.0-hotfix-2 > 2.40.0-hotfix-1', localizer.compareVersions('2.40.0-hotfix-2', '2.40.0-hotfix-1'), 1);
check('compareVersions 数字预发布段 2.40.0-rc.10 > 2.40.0-rc.2', localizer.compareVersions('2.40.0-rc.10', '2.40.0-rc.2'), 1);
check('compareVersions 数字预发布段 2.40.0-beta.2 < 2.40.0-beta.10', localizer.compareVersions('2.40.0-beta.2', '2.40.0-beta.10'), -1);

// getAppDir 混合斜杠 UNC 拦截
for (const mixedUnc of ['\\/127.0.0.1/c$', '/\\127.0.0.1/c$']) {
  let blocked = false;
  try { localizer.getAppDir('', false, mixedUnc); } catch (e) { blocked = e.statusCode === 400; }
  check(`getAppDir 拦截混合斜杠 UNC 路径 (${mixedUnc})`, blocked, true);
}

// dist/utils.js 旧版钩子二次升级不会重复声明 const getPluginDomI18nSource
{
  const tmpUpgrade = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-t27-utils-'));
  try {
    fs.cpSync(path.join(root, 'extracted'), tmpUpgrade, { recursive: true });
    const utilsPath = path.join(tmpUpgrade, 'dist', 'utils.js');
    const simulatedOld = fs.readFileSync(utilsPath, 'utf-8').replace(
      '// Antigravity 2.0 Plugin Subframe DOM Localization Hook (Swarm & plugin:// sidecars)',
      '// Antigravity 2.0 Plugin Subframe DOM Localization Hook (legacy)'
    );
    fs.writeFileSync(utilsPath, simulatedOld, 'utf-8');
    localizer.applyTranslations(tmpUpgrade);
    const afterFirst = fs.readFileSync(utilsPath, 'utf-8');
    let syntaxOk = true;
    try { new vm.Script(afterFirst, { filename: 'utils.js' }); } catch (_) { syntaxOk = false; }
    check('applyTranslations 升级旧版 dist/utils.js 钩子后语法有效不重复声明', syntaxOk, true);
    localizer.applyTranslations(tmpUpgrade);
    const afterSecond = fs.readFileSync(utilsPath, 'utf-8');
    check('applyTranslations 升级 dist/utils.js 后二次运行完全幂等', afterSecond === afterFirst, true);
  } finally {
    fs.rmSync(tmpUpgrade, { recursive: true, force: true });
  }
}

// /api/launch 遇到目录或无效可执行文件返回 404（macOS 非 .app 返回 400）且不崩溃主进程
{
  const tmpLaunch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'agy-t27-launch-')));
  try {
    const launchCases = [];
    if (process.platform === 'darwin') {
      // macOS /api/launch 要求路径指向 .app 应用包；传入同名普通文件应返回 404 (#173)
      const fakeBundleFile = path.join(tmpLaunch, 'Antigravity.app');
      fs.writeFileSync(fakeBundleFile, 'not-a-bundle-dir');
      launchCases.push({
        desc: '/api/launch 拒绝非普通文件可执行路径返回 404 且服务不崩溃',
        target: fakeBundleFile,
        expectedStatus: 404,
      });

      // macOS /api/launch 传入非 .app 路径应返回 400
      const nonAppDir = path.join(tmpLaunch, 'NotAnApp');
      fs.mkdirSync(nonAppDir);
      launchCases.push({
        desc: '/api/launch (macOS) 拒绝非 .app 路径返回 400 且服务不崩溃',
        target: nonAppDir,
        expectedStatus: 400,
      });

      // macOS /api/launch 传入缺失 app.asar 的 .app 目录应返回 404
      const missingAsarApp = path.join(tmpLaunch, 'MissingAsar.app');
      fs.mkdirSync(path.join(missingAsarApp, 'Contents', 'Resources'), { recursive: true });
      launchCases.push({
        desc: '/api/launch (macOS) 拒绝缺失 app.asar 的 .app 应用包返回 404 且服务不崩溃',
        target: missingAsarApp,
        expectedStatus: 404,
      });
    } else {
      const exeName = process.platform === 'win32' ? 'Antigravity.exe' : 'antigravity';
      fs.mkdirSync(path.join(tmpLaunch, exeName));
      fs.mkdirSync(path.join(tmpLaunch, 'resources'));
      fs.writeFileSync(path.join(tmpLaunch, 'resources', 'app.asar'), 'stub');
      launchCases.push({
        desc: '/api/launch 拒绝非普通文件可执行路径返回 404 且服务不崩溃',
        target: tmpLaunch,
        expectedStatus: 404,
      });
    }
    const launchHelper = `
      const http = require('http');
      const loc = require('./localize');
      const cases = ${JSON.stringify(launchCases)};
      function postLaunch(port, customPath) {
        return new Promise((resolve, reject) => {
          const body = JSON.stringify({ useDefault: false, customPath });
          const req = http.request({
            hostname: '127.0.0.1', port, path: '/api/launch', method: 'POST',
            headers: {
              Host: '127.0.0.1:' + port,
              Origin: 'http://127.0.0.1:' + port,
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(body),
              'x-localizer-token': loc.CSRF_TOKEN,
            }
          }, (res) => {
            let out = '';
            res.on('data', c => out += c);
            res.on('end', () => {
              resolve({ status: res.statusCode, ok: JSON.parse(out).success });
            });
          });
          req.on('error', reject);
          req.end(body);
        });
      }
      loc.server.listen(0, '127.0.0.1', async () => {
        try {
          const port = loc.server.address().port;
          const results = [];
          for (const c of cases) {
            results.push(await postLaunch(port, c.target));
          }
          console.log(JSON.stringify(results));
        } finally {
          loc.server.close(() => process.exit(0));
        }
      });
    `;
    const rLaunch = spawnSync(process.execPath, ['-e', launchHelper], { cwd: root, encoding: 'utf-8', timeout: 10000 });
    const parsedLaunchList = rLaunch.status === 0 ? JSON.parse(rLaunch.stdout.trim().split(/\r?\n/).pop()) : null;
    for (let i = 0; i < launchCases.length; i++) {
      const c = launchCases[i];
      const res = Array.isArray(parsedLaunchList) ? parsedLaunchList[i] : null;
      check(c.desc, Boolean(res && res.status === c.expectedStatus && res.ok === false), true);
    }
  } finally {
    fs.rmSync(tmpLaunch, { recursive: true, force: true });
  }
}

// update-release-body.js --title 校验拒绝空串/空白与连字符前缀
for (const badTitleArgs of [
  ['--tag', 'v2.40.0', '--title', '--make-latest'],
  ['--tag', 'v2.40.0', '--title', '   '],
  ['--tag', 'v2.40.0', '--title=-leading-dash']
]) {
  let threw = false;
  try { parseCliArgs(badTitleArgs); } catch (_) { threw = true; }
  check(`update-release-body 拒绝非法 --title 参数 [${badTitleArgs.join(' ')}]`, threw, true);
}

// generate-release-assets.js: UTF-8 skipped 编码与旧版 app.asar.ready 版本校验
{
  const tmpZip = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-t27-zip-'));
  try {
    fs.writeFileSync(path.join(tmpZip, 'a.txt'), 'ok');
    const rZip = spawnSync(process.execPath, ['-e', `
      const { buildReleaseZip } = require('./release-assets/generate-release-assets');
      const res = buildReleaseZip({
        rootDir: ${JSON.stringify(tmpZip)},
        zipDest: ${JSON.stringify(path.join(tmpZip, 'out.zip'))},
        items: ['a.txt', '缺失中文文件.md'],
        optionalItems: ['缺失中文文件.md'],
      });
      console.log(JSON.stringify(res));
    `], { cwd: root, encoding: 'utf-8', env: { ...process.env, PYTHONUTF8: '0', PYTHONIOENCODING: '' }, timeout: 20000 });
    const zipJson = rZip.status === 0 ? JSON.parse(rZip.stdout.trim().split(/\r?\n/).pop()) : null;
    check('buildReleaseZip 在 PYTHONUTF8=0 下正确保留中文 skipped 文件名', Boolean(zipJson && zipJson.skipped && zipJson.skipped[0] === '缺失中文文件.md'), true);

    const staleDir = path.join(tmpZip, 'stale-root');
    fs.mkdirSync(staleDir);
    fs.writeFileSync(path.join(staleDir, 'localize.js'), "const CURRENT_VERSION = '2.40.0';\nconst RELEASE_VERSION = '2.40.0';\n");
    fs.writeFileSync(path.join(staleDir, 'app.asar.ready'), Buffer.from('not-an-asar'));
    let versionMismatchThrew = false;
    try {
      generateReleaseAssets({ rootDir: staleDir, releaseDir: path.join(staleDir, 'out') });
    } catch (e) {
      versionMismatchThrew = /不一致/.test(e.message);
    }
    check('generateReleaseAssets 拦截损坏或版本不匹配的 app.asar.ready', versionMismatchThrew, true);
  } finally {
    fs.rmSync(tmpZip, { recursive: true, force: true });
  }
}

// 运行汉化.sh 与 Windows .bat 回归检查
{
  const shSrc = fs.readFileSync(path.join(root, '运行汉化.sh'), 'utf-8');
  check('运行汉化.sh 使用 cd --、兼容 macOS Homebrew PATH 并校验 SERVER_PORT',
    shSrc.includes('cd -- "$(dirname -- "$0")"') && shSrc.includes('/opt/homebrew/bin:/usr/local/bin') && shSrc.includes('65535'),
    true
  );

  if (process.platform === 'win32') {
    const tmpBat = fs.mkdtempSync(path.join(os.tmpdir(), 'agy^t27-'));
    try {
      fs.copyFileSync(path.join(root, '打开汉化控制中心.bat'), path.join(tmpBat, '打开汉化控制中心.bat'));
      fs.copyFileSync(path.join(root, '一键更新汉化.bat'), path.join(tmpBat, '一键更新汉化.bat'));
      fs.copyFileSync(path.join(root, 'app.asar.ready'), path.join(tmpBat, 'app.asar.ready'));
      fs.writeFileSync(path.join(tmpBat, 'localize.js'), 'console.log("stub");');
      const resDir = path.join(tmpBat, 'resources');
      fs.mkdirSync(resDir);
      fs.copyFileSync(path.join(root, 'app.asar.ready'), path.join(resDir, 'app.asar'));

      // 含 ^ 目录离线桥接 + 直接按回车退出不再 exit 255 崩溃
      const cmdExe = process.env.ComSpec || 'cmd.exe';
      const rBridge = spawnSync(cmdExe, ['/d', '/s', '/c', `""${path.join(tmpBat, '打开汉化控制中心.bat')}""`], {
        encoding: 'utf-8',
        windowsVerbatimArguments: true,
        input: '\r\n',
        env: {
          ...process.env,
          PATH: 'C:\\Windows\\System32;C:\\Windows;C:\\Windows\\System32\\WindowsPowerShell\\v1.0',
          ANTIGRAVITY_NO_BROWSER: '1',
          ANTIGRAVITY_NO_START: '1',
          ANTIGRAVITY_SKIP_TASKKILL: '1',
          ANTIGRAVITY_TARGET_DIR: resDir,
        },
        timeout: 20000,
      });
      check('打开汉化控制中心.bat 含 ^ 目录离线桥接且按回车退出返回 0 无语法崩溃', rBridge.status === 0 && !String(rBridge.stderr || '').trim(), true);

      // PORT 含非法字符与注入载荷时安全回落 3388
      const rPort = spawnSync(cmdExe, ['/d', '/s', '/c', `""${path.join(tmpBat, '打开汉化控制中心.bat')}""`], {
        encoding: 'utf-8',
        windowsVerbatimArguments: true,
        env: {
          ...process.env,
          PORT: '4567&echo INJECTED_PWN',
          ANTIGRAVITY_NO_BROWSER: '1',
          ANTIGRAVITY_BATCH_NOPAUSE: '1',
        },
        timeout: 20000,
      });
      check('打开汉化控制中心.bat 拦截非法/注入 PORT 回落 3388 且不执行注入命令',
        rPort.status === 0 && rPort.stdout.includes('http://127.0.0.1:3388') && !rPort.stdout.includes('INJECTED_PWN'),
        true
      );
    } finally {
      fs.rmSync(tmpBat, { recursive: true, force: true });
    }
  }
}

// ---------------------------------------------------------------------------
// 3. 文档一致性：README 不得再出现不存在的参数
// ---------------------------------------------------------------------------
const phantomCommands = ['localize.js --restore', 'localize.js --extract-only', 'localize.js --pack-only'];
for (const phantom of phantomCommands) {
  check(`README.md 不再出现假的命令行 ${phantom}`, readmeSource.includes(phantom), false);
  check(`README.en.md 不再出现假的命令行 ${phantom}`, readmeEnSource.includes(phantom), false);
}

for (const realFlag of expectedFlags) {
  const expectedInvocation = realFlag === '--fetch-remote'
    ? 'localize.js --auto-restore --fetch-remote'
    : `localize.js ${realFlag}`;
  check(`README.md 记录了真实参数 ${realFlag}`, readmeSource.includes(expectedInvocation), true);
  check(`README.en.md 记录了真实参数 ${realFlag}`, readmeEnSource.includes(expectedInvocation), true);
}

check('README.md 声明了参数白名单约束', readmeSource.includes('参数白名单'), true);
check('README.en.md 声明了参数白名单约束', /argument whitelist/i.test(readmeEnSource), true);

// ---------------------------------------------------------------------------
// 4. CHANGELOG 记录本次修复
// ---------------------------------------------------------------------------
check('CHANGELOG.md 记录了 issue #40 的修复', changelogSource.includes('issue #40'), true);

console.log('\n======================================================');
console.log(`Ticket-27 测试结果: ${passed}/${total} 断言全部通过！`);
console.log('======================================================\n');

if (passed !== total) {
  process.exit(1);
} else {
  process.exit(0);
}
