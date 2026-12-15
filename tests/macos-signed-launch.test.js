'use strict';

const assert = require('node:assert/strict');
const cp = require('node:child_process');
const { EventEmitter, once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');

const worldName = 'Antigravity Chinese Localization';
const app = '/test/Custom Install/Antigravity.app';
let scenario = 'normal';
let child;
let verified;

cp.execFileSync = (file, args) => {
  assert.equal(args.at(-1), app);
  verified.push(file);
  if (scenario === 'invalid') throw new Error('invalid signature');
};
cp.spawn = (file, args, options) => {
  assert.equal(file, path.join(app, 'Contents/MacOS/Antigravity'));
  assert.deepEqual(args, ['--remote-debugging-pipe']);
  assert.equal(options.detached, undefined);
  child = new EventEmitter();
  child.pid = 123;
  child.stdio = [null, null, null, new PassThrough(), new PassThrough()];
  child.unref = () => {};
  child.kill = signal => {
    assert.equal(signal, 'SIGTERM');
    child.killed = true;
    child.emit('exit', null, signal);
  };
  child.calls = [];
  child.reply = msg => child.stdio[4].write(JSON.stringify(msg) + '\0');
  if (scenario === 'write-error') {
    child.stdio[3].write = () => { throw new Error('ERR_STREAM_DESTROYED'); };
    return child;
  }
  if (scenario === 'null-frame') {
    child.stdio[3].once('data', () => {
      setImmediate(() => {
        if (!child.stdio[4].destroyed) child.stdio[4].write('null\0');
      });
    });
    return child;
  }
  child.stdio[3].on('data', data => {
    const call = JSON.parse(String(data).slice(0, -1));
    child.calls.push(call);
    const { id, method, params, sessionId } = call;
    const ports = { work: 50101, ssh: 50102, auxiliary: 50103, delayed: 50199 };
    const schemes = { work: 'https:', ssh: 'http:', auxiliary: 'http:', delayed: 'http:' };
    let result = {};
    if (method === 'Target.attachToTarget') result = { sessionId: params.targetId };
    if (method === 'Page.getFrameTree') {
      const url = sessionId === 'sidecar'
        ? 'plugin://test/'
        : sessionId === 'delayed'
          ? 'http://127.0.0.1:50199/conversation/secret-session-42?token=SUPER_SECRET_TOKEN'
          : `${schemes[sessionId]}//127.0.0.1:${ports[sessionId]}/${sessionId === 'work' ? 'conversation/restored' : 'settings'}`;
      result = { frameTree: { frame: { id: sessionId, url } } };
    }
    if (method === 'Page.addScriptToEvaluateOnNewDocument') {
      assert.equal(params.worldName, worldName);
      assert(params.source.includes('location.ancestorOrigins'));
      const originSession = sessionId === 'sidecar' ? 'work' : sessionId;
      assert(params.source.includes(`${schemes[originSession]}//127.0.0.1:${ports[originSession]}`));
      result = { identifier: sessionId };
    }
    if (method === 'Page.createIsolatedWorld') {
      assert.equal(params.worldName, worldName);
      result = { executionContextId: 1024 };
    }
    if (method === 'Runtime.evaluate') {
      if (params.contextId === undefined) {
        assert(params.expression.includes('window.electronNative'));
        if (scenario === 'load-retry' && sessionId === 'delayed') {
          child.probeCount = (child.probeCount || 0) + 1;
          // Simulate an early navigation probe error with exceptionDetails and no result object.
          result = child.probeCount === 1
            ? { exceptionDetails: { text: 'SECRET_EXCEPTION_TOKEN_999' } }
            : { result: { value: true } };
        } else {
          result = { result: { value: sessionId !== 'auxiliary' } };
        }
      } else {
        assert.equal(params.contextId, 1024);
        result = { result: { value: sessionId !== 'auxiliary' } };
      }
    }
    setImmediate(() => {
      if (child.stdio[4].destroyed) return;
      child.reply({ id, result });
      if (scenario === 'load-retry' && method === 'Runtime.evaluate' && params.contextId === undefined && child.probeCount === 1) {
        child.reply({ method: 'Page.loadEventFired', sessionId: 'delayed', params: {} });
      }
      if (method === 'Runtime.evaluate' && params.contextId && sessionId === 'sidecar') {
        child.emit('finished-plugin');
      }
      if (method === 'Target.setDiscoverTargets' && scenario === 'load-retry') {
        child.reply({
          method: 'Target.targetCreated',
          params: {
            targetInfo: {
              targetId: 'delayed',
              type: 'page',
              url: 'http://127.0.0.1:50199/conversation/secret-session-42?token=SUPER_SECRET_TOKEN',
              title: 'Confidential Project Title',
            },
          },
        });
        return;
      }
      if (method !== 'Target.setDiscoverTargets' || scenario !== 'normal') return;
      for (const [targetId, type, url] of [
        ['work', 'page', 'https://127.0.0.1:50101/conversation/restored'],
        ['ssh', 'page', 'http://127.0.0.1:50102/settings'],
        ['auxiliary', 'page', 'http://127.0.0.1:50103/'],
        ['devtools', 'page', 'devtools://devtools/bundled/inspector.html'],
        ['nonHub', 'page', 'https://example.com/'],
        ['nonHubHttp', 'page', 'http://example.com/'],
      ]) {
        child.reply({
          method: 'Target.targetCreated',
          params: { targetInfo: { targetId, type, url, title: 'Project Name' } },
        });
      }
    });
  });
  return child;
};

const { launchMacLocalization, resolveMacApp } = require('../src/macos-launch');

async function main() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-signed-test-'));
  try {
    assert.equal(resolveMacApp(undefined, home), '/Applications/Antigravity.app');
    const userApp = path.join(home, 'Applications', 'Antigravity.app');
    fs.mkdirSync(userApp, { recursive: true });
    assert.equal(resolveMacApp(undefined, home), userApp);
    assert.equal(resolveMacApp(app, home), path.resolve(app));
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }

  verified = [];
  let readyCount = 0;
  const run = launchMacLocalization(app, {
    onReady: () => {
      readyCount++;
      child.reply({
        method: 'Target.attachedToTarget', sessionId: 'work',
        params: { sessionId: 'sidecar', targetInfo: { type: 'iframe' } },
      });
    },
  });
  const testTimeout = setTimeout(() => child.emit('error', new Error('Plugin scenario timed out')), 1500);
  try {
    await Promise.race([once(child, 'finished-plugin'), run]);
  } finally {
    clearTimeout(testTimeout);
  }
  assert.deepEqual(verified, ['/usr/bin/codesign', '/usr/sbin/spctl']);
  assert.equal(readyCount, 1);
  const attachments = child.calls.filter(call => call.method === 'Target.attachToTarget');
  assert.deepEqual(attachments.map(call => call.params.targetId), ['work', 'ssh', 'auxiliary']);
  assert(!child.calls.some(call => call.method === 'Target.getTargets'));
  const localized = child.calls.filter(call => call.method === 'Page.createIsolatedWorld');
  assert.deepEqual(localized.map(call => call.sessionId).sort(), ['work', 'ssh', 'sidecar'].sort());
  child.emit('exit', 0, null);
  await run;

  scenario = 'timeout';
  const keepAlive = setTimeout(() => {}, 1500);
  try {
    await assert.rejects(launchMacLocalization(app, { startupTimeout: 10 }), /没有找到可汉化/);
  } finally {
    clearTimeout(keepAlive);
  }
  assert.equal(child.killed, true);
  assert(child.stdio[4].destroyed);
  scenario = 'invalid';
  child = null;
  await assert.rejects(launchMacLocalization(app), /无法通过 Google/);
  assert.equal(child, null);
  await assert.rejects(launchMacLocalization(app, { isRunning: () => true }), /正常退出/);
  assert.equal(child, null);

  // Null JSON-RPC frame closes the pipe cleanly without throwing an uncaught TypeError
  scenario = 'null-frame';
  const keepAlive2 = setTimeout(() => {}, 1500);
  try {
    await assert.rejects(launchMacLocalization(app, { startupTimeout: 500 }), /本地调试连接已关闭/);
  } finally {
    clearTimeout(keepAlive2);
  }
  assert.equal(child.killed, true);

  // Sync throw on input.write rejects cleanly and does not leak an active timer
  scenario = 'write-error';
  const keepAlive3 = setTimeout(() => {}, 1500);
  try {
    const timersBefore = process.getActiveResourcesInfo().filter(x => x === 'Timeout').length;
    await assert.rejects(launchMacLocalization(app, { startupTimeout: 500 }), /ERR_STREAM_DESTROYED/);
    const timersAfter = process.getActiveResourcesInfo().filter(x => x === 'Timeout').length;
    assert.equal(timersAfter, timersBefore);
  } finally {
    clearTimeout(keepAlive3);
  }
  assert.equal(child.killed, true);

  // Issue #165: probe missing .result (exceptionDetails), Page.loadEventFired retry, and privacy-safe ANTIGRAVITY_LAUNCH_DEBUG=1 diagnostics
  scenario = 'load-retry';
  const prevDebugEnv = process.env.ANTIGRAVITY_LAUNCH_DEBUG;
  process.env.ANTIGRAVITY_LAUNCH_DEBUG = '1';
  const debugLines = [];
  let retryReadyCount = 0;
  try {
    const retryRun = launchMacLocalization(app, {
      onReady: () => {
        retryReadyCount++;
        child.emit('exit', 0, null);
      },
      onDebug: line => debugLines.push(line),
    });
    const retryTimeout = setTimeout(() => child.emit('error', new Error('loadEventFired retry timed out')), 1500);
    try {
      await retryRun;
    } finally {
      clearTimeout(retryTimeout);
    }
  } finally {
    if (prevDebugEnv === undefined) delete process.env.ANTIGRAVITY_LAUNCH_DEBUG;
    else process.env.ANTIGRAVITY_LAUNCH_DEBUG = prevDebugEnv;
  }
  assert.equal(retryReadyCount, 1);
  assert.equal(child.probeCount, 2);
  const combinedDebug = debugLines.join('\n');
  assert(combinedDebug.includes('"step":"target"'), 'debug logs should record target discovery');
  assert(combinedDebug.includes('"event":"Page.loadEventFired"'), 'debug logs should record Page.loadEventFired');
  assert(combinedDebug.includes('"bridgeOk":false') && combinedDebug.includes('"hasException":true'), 'debug logs should record early probe exception');
  assert(combinedDebug.includes('"bridgeOk":true') && combinedDebug.includes('"injected":true'), 'debug logs should record successful probe and injection');
  assert(combinedDebug.includes('"step":"ready"'), 'debug logs should record ready step');
  for (const secret of [
    'secret-session-42',
    'SUPER_SECRET_TOKEN',
    '50199',
    'Confidential Project Title',
    'SECRET_EXCEPTION_TOKEN_999',
    'delayed',
  ]) {
    assert(!combinedDebug.includes(secret), `debug logs must never leak sensitive data: ${secret}`);
  }

  // Initial Target.setDiscoverTargets respects startupTimeout instead of hardcoded 6000ms
  const macSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'macos-launch.js'), 'utf8');
  assert(
    macSrc.includes("send('Target.setDiscoverTargets', { discover: true }, undefined, startupTimeout)"),
    'Target.setDiscoverTargets must pass startupTimeout'
  );
  console.log('macOS signed launch scenarios passed.');
}

let finished = false;
process.on('beforeExit', () => assert(finished, 'Signed launcher tests did not finish'));
main().then(() => { finished = true; }).catch(error => {
  finished = true;
  console.error(error);
  process.exitCode = 1;
});
