'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');

const ROOT = path.resolve(__dirname, '..');
const LAUNCHER_DIR = path.join(ROOT, 'macos-launcher');
const { runLauncherHelper } = require('../macos-launcher/helper');

function createMockChild({ pid = 4321, autoLocalize = true, emitSpawnError = false } = {}) {
  const child = new EventEmitter();
  child.pid = emitSpawnError ? undefined : pid;
  child.stdio = [null, null, null, new PassThrough(), new PassThrough()];
  child.killCalls = 0;
  child.unrefCalled = false;
  child.kill = () => { child.killCalls++; };
  child.unref = () => { child.unrefCalled = true; };
  child.reply = msg => {
    if (!child.stdio[4].destroyed) child.stdio[4].write(JSON.stringify(msg) + '\0');
  };

  if (emitSpawnError) {
    setImmediate(() => {
      const err = new Error('spawn ENOENT');
      err.code = 'ENOENT';
      child.emit('error', err);
    });
    return child;
  }

  child.stdio[3].on('data', chunk => {
    for (const part of String(chunk).split('\0').filter(Boolean)) {
      const { id, method, params } = JSON.parse(part);
      let result = {};
      if (method === 'Target.attachToTarget') result = { sessionId: params.targetId };
      else if (method === 'Page.getFrameTree') result = { frameTree: { frame: { id: 'main', url: 'http://127.0.0.1:50123/conversation/42' } } };
      else if (method === 'Page.addScriptToEvaluateOnNewDocument') result = { identifier: 'world-1' };
      else if (method === 'Page.createIsolatedWorld') result = { executionContextId: 77 };
      else if (method === 'Runtime.evaluate') result = { result: { value: true } };

      setImmediate(() => {
        if (child.stdio[4].destroyed) return;
        child.reply({ id, result });
        if (method === 'Target.setDiscoverTargets' && autoLocalize) {
          child.reply({
            method: 'Target.targetCreated',
            params: { targetInfo: { targetId: 'hub', type: 'page', url: 'http://127.0.0.1:50123/conversation/42' } },
          });
        }
      });
    }
  });
  return child;
}

function createBufferWriter(lines) {
  let buf = '';
  return {
    write(chunk) {
      buf += String(chunk);
      let idx;
      while ((idx = buf.indexOf('\n')) !== -1) {
        lines.push(buf.slice(0, idx));
        buf = buf.slice(idx + 1);
      }
    },
  };
}

function waitForLine(lines, expected) {
  return new Promise(resolve => {
    const timer = setInterval(() => {
      if (lines.includes(expected)) {
        clearInterval(timer);
        resolve();
      }
    }, 10);
  });
}

test('helper.js 正常启动并在窗口就绪与退出后正确回收资源（不杀进程）', async () => {
  const child = createMockChild({ pid: 4321, autoLocalize: true });
  const lines = [];
  const timersBefore = process.getActiveResourcesInfo().filter(x => x === 'Timeout').length;

  const run = runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => child,
    verifyOfficialApp: () => {},
    stdout: createBufferWriter(lines),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 500,
    disconnectGraceMs: 40,
    processObj: new EventEmitter(),
  });

  await waitForLine(lines, 'ready');
  child.emit('exit', 0, null);
  const outcome = await run;

  assert.equal(process.getActiveResourcesInfo().filter(x => x === 'Timeout').length, timersBefore);
  assert.deepEqual(lines, ['pid 4321', 'ready', 'exited 0']);
  assert.equal(outcome.exitCode, 0);
  assert.equal(child.killCalls, 0);
  assert.equal(child.unrefCalled, true);
  assert(child.stdio[3].destroyed && child.stdio[4].destroyed);
});

test('helper.js 超时未就绪时发送 waiting 且保留原版进程与管道，仍可延迟汉化', async () => {
  const child = createMockChild({ pid: 5555, autoLocalize: false });
  const lines = [];

  const run = runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => child,
    verifyOfficialApp: () => {},
    stdout: createBufferWriter(lines),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 25,
    disconnectGraceMs: 40,
    processObj: new EventEmitter(),
  });

  await waitForLine(lines, 'waiting');
  assert.equal(child.killCalls, 0);

  child.reply({
    method: 'Target.targetCreated',
    params: { targetInfo: { targetId: 'hub', type: 'page', url: 'http://127.0.0.1:50123/conversation/42' } },
  });
  await waitForLine(lines, 'ready');
  child.emit('exit', 0, null);
  const outcome = await run;
  assert.deepEqual(lines, ['pid 5555', 'waiting', 'ready', 'exited 0']);
  assert.equal(outcome.exitCode, 0);
  assert.equal(child.killCalls, 0);
});

test('helper.js 在官方进程存活但管道断开时汇报 disconnected 而不强制结束进程', async () => {
  const child = createMockChild({ pid: 6789, autoLocalize: false });
  const lines = [];
  const timersBefore = process.getActiveResourcesInfo().filter(x => x === 'Timeout').length;

  const run = runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => child,
    verifyOfficialApp: () => {},
    stdout: createBufferWriter(lines),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 500,
    disconnectGraceMs: 25,
    processObj: new EventEmitter(),
  });

  setTimeout(() => child.stdio[4].end(), 15);
  const outcome = await run;

  assert.equal(process.getActiveResourcesInfo().filter(x => x === 'Timeout').length, timersBefore);
  assert.deepEqual(lines, ['pid 6789', 'disconnected']);
  assert.equal(outcome.status, 'disconnected');
  assert.equal(outcome.exitCode, 1);
  assert.equal(child.killCalls, 0);
  assert.equal(child.unrefCalled, true);
  assert(child.stdio[3].destroyed && child.stdio[4].destroyed);
});

test('helper.js 管道关闭紧接正常退出时不误报 disconnected', async () => {
  const child = createMockChild({ pid: 7001, autoLocalize: true });
  const lines = [];

  const run = runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => child,
    verifyOfficialApp: () => {},
    stdout: createBufferWriter(lines),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 500,
    disconnectGraceMs: 80,
    processObj: new EventEmitter(),
  });

  await waitForLine(lines, 'ready');
  child.stdio[4].end();
  setTimeout(() => child.emit('exit', 0, null), 15);
  const outcome = await run;
  assert.deepEqual(lines, ['pid 7001', 'ready', 'exited 0']);
  assert.equal(outcome.exitCode, 0);
  assert.equal(child.killCalls, 0);
});

test('helper.js 处理签名校验失败、spawn 失败与自身 SIGTERM 分离退出', async () => {
  const verifyLines = [];
  let spawned = false;
  const verifyRes = await runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => { spawned = true; return createMockChild(); },
    verifyOfficialApp: () => { throw new Error('bad sig'); },
    stdout: createBufferWriter(verifyLines),
    stderr: createBufferWriter([]),
  });
  assert.equal(spawned, false);
  assert.equal(verifyRes.exitCode, 1);
  assert.deepEqual(verifyLines, ['failed verify']);

  const spawnLines = [];
  const timersBefore = process.getActiveResourcesInfo().filter(x => x === 'Timeout').length;
  const spawnRes = await runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => createMockChild({ emitSpawnError: true }),
    verifyOfficialApp: () => {},
    stdout: createBufferWriter(spawnLines),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 500,
    processObj: new EventEmitter(),
  });
  assert.equal(process.getActiveResourcesInfo().filter(x => x === 'Timeout').length, timersBefore);
  assert.equal(spawnRes.exitCode, 1);
  assert.deepEqual(spawnLines, ['failed spawn']);

  const detachChild = createMockChild({ pid: 8008, autoLocalize: false });
  const detachProc = new EventEmitter();
  const detachRun = runLauncherHelper({
    appPath: '/Applications/Antigravity.app',
    spawn: () => detachChild,
    verifyOfficialApp: () => {},
    stdout: createBufferWriter([]),
    stderr: createBufferWriter([]),
    waitTimeoutMs: 500,
    processObj: detachProc,
  });
  setImmediate(() => detachProc.emit('SIGTERM'));
  const detachRes = await detachRun;
  assert.equal(process.getActiveResourcesInfo().filter(x => x === 'Timeout').length, timersBefore);
  assert.equal(detachRes.status, 'detached');
  assert.equal(detachRes.exitCode, 0);
  assert.equal(detachChild.killCalls, 0);
  assert.equal(detachChild.unrefCalled, true);
  assert(detachChild.stdio[3].destroyed && detachChild.stdio[4].destroyed);
});

test('macos-launcher 源码安全、隐私卫生与换行符校验', () => {
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        assert(!['build', 'dist'].includes(entry.name), `不应提交构建产物目录: ${full}`);
        walk(full);
      } else {
        files.push(full);
      }
    }
  }
  walk(LAUNCHER_DIR);

  const privacyForbidden = ['jiaochen', '/Users/', 'C:\\Users\\'];
  const codeForbidden = ['forceTerminate', 'SIGKILL', 'xattr', '--remote-debugging-port'];
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(content.includes('\r'), false, `必须保持纯 LF 换行: ${filePath}`);
    for (const token of privacyForbidden) {
      assert.equal(content.includes(token), false, `禁止包含敏感/隐私路径片段 ${token}: ${filePath}`);
    }
    if (/\.(js|swift|sh)$/.test(filePath)) {
      for (const token of codeForbidden) {
        assert.equal(content.includes(token), false, `禁止包含不安全代码片段 ${token}: ${filePath}`);
      }
    }
  }

  const swiftLauncher = fs.readFileSync(path.join(LAUNCHER_DIR, 'swift', 'Launcher.swift'), 'utf8');
  assert(swiftLauncher.includes('getpgid') && swiftLauncher.includes('ESRCH'), 'Launcher.swift 必须使用 getpgid + ESRCH 二次判断存活');
  assert(swiftLauncher.includes('EQHXZ8M8AV') && swiftLauncher.includes('/usr/sbin/spctl'), 'Launcher.swift 必须校验 Google 官方签名与 spctl');
  for (const nodeHint of ['/opt/homebrew/bin/node', '/usr/local/bin/node', '.nvm', '.fnm', '.volta', '.asdf', 'mise']) {
    assert(swiftLauncher.includes(nodeHint), `Launcher.swift 应兼容常见 Node.js 路径: ${nodeHint}`);
  }

  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert(gitignore.includes('/macos-launcher/build/') && gitignore.includes('/macos-launcher/dist/'));
  const gitattributes = fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8');
  assert.match(gitattributes, /^\*\.swift text eol=lf$/m);
});

test('macOS 原生启动器端到端构建、签名校验与独立卸载', { skip: process.platform !== 'darwin' }, t => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-native-build-'));
  t.after(() => fs.rmSync(tmpOut, { recursive: true, force: true }));

  const buildRes = spawnSync('bash', [path.join(LAUNCHER_DIR, 'build.sh'), '--output', tmpOut], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 120000,
  });
  assert.equal(buildRes.status, 0, `build.sh 失败:\n${buildRes.stdout}\n${buildRes.stderr}`);

  const builtApp = path.join(tmpOut, 'Antigravity 中文版.app');
  const executable = path.join(builtApp, 'Contents', 'MacOS', 'ZhLauncher');
  const iconFile = path.join(builtApp, 'Contents', 'Resources', 'Chinese.icns');
  const plistFile = path.join(builtApp, 'Contents', 'Info.plist');

  assert(fs.existsSync(executable), '缺少可执行文件 ZhLauncher');
  assert.notEqual(fs.statSync(executable).mode & 0o111, 0, 'ZhLauncher 必须可执行');
  assert(fs.existsSync(iconFile) && fs.statSync(iconFile).size > 1000, '缺少有效图标 Chinese.icns');
  execFileSync('/usr/bin/plutil', ['-lint', plistFile], { stdio: 'pipe' });

  const bundleId = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIdentifier', plistFile], { encoding: 'utf8' }).trim();
  assert.equal(bundleId, 'io.github.antigravity-cn-community.zh-launcher');

  for (const jsFile of ['macos-launch.js', 'build-injection.js', 'dictionary.js', 'dom-translator.js']) {
    const repoBytes = fs.readFileSync(path.join(ROOT, 'src', jsFile));
    const bundledBytes = fs.readFileSync(path.join(builtApp, 'Contents', 'Resources', 'src', jsFile));
    assert(repoBytes.equals(bundledBytes), `启动器内嵌 src/${jsFile} 应与仓库源码逐字节一致`);
  }

  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', builtApp], { stdio: 'pipe' });

  const dummyOfficial = path.join(tmpOut, 'Antigravity.app');
  fs.mkdirSync(dummyOfficial, { recursive: true });
  fs.writeFileSync(path.join(dummyOfficial, 'marker'), 'official');

  const uninstallRes = spawnSync('bash', [path.join(LAUNCHER_DIR, 'build.sh'), '--uninstall', '--path', tmpOut, '--yes'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(uninstallRes.status, 0, `build.sh --uninstall 失败:\n${uninstallRes.stdout}\n${uninstallRes.stderr}`);
  assert.equal(fs.existsSync(builtApp), false, '卸载后应移除中文启动器');
  assert.equal(fs.readFileSync(path.join(dummyOfficial, 'marker'), 'utf8'), 'official', '不得触碰官方 Antigravity.app');
});
