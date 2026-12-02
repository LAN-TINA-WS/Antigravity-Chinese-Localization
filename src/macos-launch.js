'use strict';

const { execFileSync, spawn } = require('child_process');
const path = require('path');
const { createInterface } = require('readline');
const { setTimeout: sleep } = require('timers/promises');
const { DOM_TRANSLATOR_INJECTION } = require('./build-injection');

const GOOGLE_SIGNATURE = 'identifier "com.google.antigravity" and anchor apple generic and certificate leaf[subject.OU] = "EQHXZ8M8AV"';
const LAUNCH_GUIDANCE = 'macOS 请保存工作、正常退出客户端，再双击「一键更新汉化.command」启动中文界面。';

function verifyOfficialApp(app, run = execFileSync) {
  const options = { stdio: 'ignore', timeout: 30000 };
  try {
    run('/usr/bin/codesign', ['--verify', '--deep', '--strict', '-R=' + GOOGLE_SIGNATURE, app], options);
    run('/usr/sbin/spctl', ['--assess', '--type', 'execute', app], options);
  } catch (_) {
    throw new Error('无法通过 Google 原版签名与 macOS 安全检查。若已装旧版汉化或应用已损坏，请从官网下载完整客户端并确认能正常打开后重试。');
  }
}

function connectPipe(input, output) {
  const pending = new Map();
  let id = 0;
  let disconnected;
  let buffer = '';
  const close = () => {
    disconnected = new Error('Antigravity 已退出或本地调试连接已关闭。');
    for (const callback of pending.values()) callback(disconnected);
  };
  input.on('error', close);
  output.on('error', close);
  output.once('end', close);
  output.setEncoding('utf8').on('data', data => {
    buffer += data;
    let boundary;
    while ((boundary = buffer.indexOf('\0')) !== -1) {
      let reply;
      try { reply = JSON.parse(buffer.slice(0, boundary)); } catch (_) { close(); return; }
      buffer = buffer.slice(boundary + 1);
      if (reply.id) pending.get(reply.id)?.(reply.error && new Error(reply.error.message), reply.result);
    }
    if (buffer.length > 8 * 1024 * 1024) { buffer = ''; close(); }
  });
  return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (disconnected) return reject(disconnected);
    const request = ++id;
    const finish = (error, result) => {
      clearTimeout(timer);
      pending.delete(request);
      if (error) reject(error);
      else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error('连接 Antigravity 超时。' + LAUNCH_GUIDANCE)), 6000);
    pending.set(request, finish);
    input.write(JSON.stringify({ id: request, method, params, sessionId }) + '\0');
  });
}

async function launchMacLocalization(app, { args = [], isRunning, onReady = console.log } = {}) {
  verifyOfficialApp(app);
  if (isRunning?.()) throw new Error(LAUNCH_GUIDANCE);

  // Inherit a private pipe instead of exposing the signed app's debugging service on a TCP port.
  const child = spawn(path.join(app, 'Contents/MacOS/Antigravity'), ['--remote-debugging-pipe', ...args], {
    detached: true,
    stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
  });
  let ended = false;
  const exit = new Promise(resolve => {
    child.once('error', error => { ended = true; resolve({ error }); });
    child.once('exit', (code, signal) => { ended = true; resolve({ code, signal }); });
  });
  const send = connectPipe(child.stdio[3], child.stdio[4]);
  const attached = new Set();
  let origin;
  let ready = false;
  const deadline = Date.now() + 30000;
  try {
    while (!ended) {
      const { targetInfos } = await send('Target.getTargets');
      const ids = new Set(targetInfos.map(target => target.targetId));
      for (const id of attached) if (!ids.has(id)) attached.delete(id);
      for (const target of targetInfos) {
        if (target.type !== 'page' || attached.has(target.targetId)) continue;
        const url = new URL(target.url || 'about:blank');
        if (url.protocol !== 'https:' || url.hostname !== '127.0.0.1' || !url.port) continue;
        if (origin ? url.origin !== origin : target.title !== 'Antigravity' || !['/', '/onboarding'].includes(url.pathname)) continue;
        let sessionId;
        try {
          ({ sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true }));
          const source = `if (window.top === window && location.origin === ${JSON.stringify(url.origin)}) {\n${DOM_TRANSLATOR_INJECTION}\n}`;
          await send('Page.addScriptToEvaluateOnNewDocument', { source }, sessionId);
          const evaluated = await send('Runtime.evaluate', {
            expression: source + '\nwindow.__agyDomTranslatorInitialized === true',
            returnByValue: true,
          }, sessionId);
          if (evaluated.exceptionDetails) throw new Error('无法在 Antigravity 窗口加载中文词典。');
          if (!evaluated.result?.value) {
            await send('Target.detachFromTarget', { sessionId });
            continue;
          }
          origin = url.origin;
          attached.add(target.targetId);
          if (!ready) {
            ready = true;
            onReady('Antigravity 中文窗口已启动。退出应用后可关闭此启动窗口。');
          }
        } catch (error) {
          // A window can close between discovery and attach. Retry only if it disappeared.
          if ((await send('Target.getTargets')).targetInfos.some(item => item.targetId === target.targetId)) throw error;
        }
      }
      if (!ready && Date.now() >= deadline) throw new Error('没有找到可汉化的 Antigravity 窗口。' + LAUNCH_GUIDANCE);
      await Promise.race([exit, sleep(750)]);
    }
  } catch (error) {
    await Promise.race([exit, sleep(300)]);
    if (!ended) throw error;
  } finally {
    child.stdio[3].destroy();
    child.stdio[4].destroy();
    child.unref();
  }
  const { error, code, signal } = await exit;
  if (error || !ready || code !== 0 || signal) {
    throw error || new Error('Antigravity 未能正常启动或已异常退出。' + LAUNCH_GUIDANCE);
  }
}

module.exports = { launchMacLocalization, verifyOfficialApp, LAUNCH_GUIDANCE };
