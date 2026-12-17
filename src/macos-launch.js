'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { EventEmitter } = require('events');
const { setTimeout: sleep } = require('timers/promises');
const { DOM_TRANSLATOR_INJECTION } = require('./build-injection');

// Official Google stable channel identity, verified against macOS 2.37.0.
// Review the requirement against a verified official build if the channel identity changes.
const GOOGLE_SIGNATURE = 'identifier "com.google.antigravity" and anchor apple generic and certificate leaf[subject.OU] = "EQHXZ8M8AV"';
const WORLD = 'Antigravity Chinese Localization';
const HUB_BRIDGE = "typeof window.electronNative?.minimize === 'function' && typeof window.extensions?.sendAuthorities === 'function'";
const LAUNCH_GUIDANCE = '请保存工作并正常退出 Antigravity，再运行 node localize.js --launch-signed。';
const PRESERVED_APP_GUIDANCE = '官方 Antigravity 可能仍在以英文运行（未强制结束进程）。如需重新启用中文，' + LAUNCH_GUIDANCE + ' 排障可设置 ANTIGRAVITY_LAUNCH_DEBUG=1。';

function formatPreservedAppError(error) {
  const message = String(error?.message || '汉化未能完成。').trim();
  if (message.includes('以英文运行')) return new Error(message);
  const base = message.endsWith(LAUNCH_GUIDANCE)
    ? message.slice(0, -LAUNCH_GUIDANCE.length).trim()
    : message;
  const separator = !base || /[。！？.!?]$/.test(base) ? '' : '。';
  return new Error((base ? base + separator + ' ' : '') + PRESERVED_APP_GUIDANCE);
}

function resolveMacApp(appPath, home = os.homedir()) {
  if (appPath) return path.resolve(appPath);
  const userApp = path.join(home, 'Applications', 'Antigravity.app');
  return fs.existsSync(userApp) ? userApp : '/Applications/Antigravity.app';
}

function verifyOfficialApp(app, run = execFileSync) {
  const options = { stdio: 'ignore', timeout: 30000 };
  try {
    run('/usr/bin/codesign', ['--verify', '--deep', '--strict', '-R=' + GOOGLE_SIGNATURE, app], options);
    run('/usr/sbin/spctl', ['--assess', '--type', 'execute', app], options);
  } catch (_) {
    throw new Error('应用无法通过 Google 原版签名与 macOS 安全检查。请确认应用路径，或从 Google 官网安装完整原版后重试。');
  }
}

function connectPipe(input, output) {
  const pending = new Map();
  const events = new EventEmitter();
  let id = 0;
  let failure;
  let buffer = '';
  const onData = data => {
    if (failure) return;
    buffer += data;
    let boundary;
    while ((boundary = buffer.indexOf('\0')) !== -1) {
      const message = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 1);
      let reply;
      try { reply = JSON.parse(message); } catch (_) { close(); return; }
      if (!reply || typeof reply !== 'object') { close(); return; }
      if (reply.id !== undefined) {
        pending.get(reply.id)?.(reply.error && new Error(reply.error.message), reply.result);
      } else if (reply.method) {
        events.emit('message', reply);
      }
    }
    if (buffer.length > 8 * 1024 * 1024) close();
  };
  const close = () => {
    if (failure) return;
    failure = new Error('Antigravity 的本地调试连接已关闭。');
    buffer = '';
    input.off?.('error', close);
    output.off?.('error', close);
    output.off?.('end', close);
    output.off?.('data', onData);
    for (const finish of Array.from(pending.values())) finish(failure);
    events.emit('disconnect', failure);
  };
  input.on('error', close);
  output.on('error', close);
  output.once('end', close);
  output.setEncoding('utf8').on('data', onData);
  const send = (method, params = {}, sessionId, timeoutMs = 6000) => new Promise((resolve, reject) => {
    if (failure) return reject(failure);
    const request = ++id;
    const finish = (error, result) => {
      clearTimeout(timer);
      pending.delete(request);
      if (error) reject(error);
      else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error('连接 Antigravity 超时。')), timeoutMs);
    pending.set(request, finish);
    try {
      input.write(JSON.stringify({ id: request, method, params, sessionId }) + '\0');
    } catch (err) {
      finish(err);
    }
  });
  return { send, events, close };
}

function hubOrigin(url) {
  try {
    const address = new URL(url);
    // Antigravity 2.40.0 switched WINDOW_ORIGIN from https://127.0.0.1 to http://127.0.0.1.
    if ((address.protocol === 'https:' || address.protocol === 'http:') && address.hostname === '127.0.0.1' && address.port) {
      return address.origin;
    }
  } catch (_) {}
  return null;
}

function describeUrlSafe(url) {
  if (typeof url !== 'string' || !url) {
    return { protocol: 'empty', isLoopback127: false, hasPort: false, isPlugin: false };
  }
  try {
    const address = new URL(url);
    return {
      protocol: address.protocol,
      isLoopback127: address.hostname === '127.0.0.1',
      hasPort: Boolean(address.port),
      isPlugin: address.protocol === 'plugin:',
    };
  } catch (_) {
    return { protocol: 'invalid', isLoopback127: false, hasPort: false, isPlugin: false };
  }
}

function monitorWindows(send, events, onReady, onError, onDebug = () => {}) {
  const pages = new Map();
  const sessions = new Map();

  function attachSession(sessionId, page) {
    const session = { page, enabled: false, source: null, scriptId: null, queue: Promise.resolve() };
    sessions.set(sessionId, session);
    return session;
  }

  function schedule(sessionId, work) {
    const session = sessions.get(sessionId);
    if (!session) return;
    session.queue = session.queue.then(async () => {
      if (sessions.has(sessionId)) await work(session);
    }).catch(error => {
      // Navigation or a closing window can invalidate a just-discovered frame/world.
      if (sessions.has(sessionId) &&
          !/execution context (?:was destroyed|with given id)|cannot find context|no frame|frame.*not found|session with given id|target closed/i.test(error.message)) {
        onError(error);
      }
    });
  }

  async function installWorld(sessionId, session, origin) {
    if (session.source && session.origin === origin) return;
    if (session.scriptId) {
      await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.scriptId }, sessionId);
    }
    const trustedOrigin = JSON.stringify(origin);
    const source = `if ((window === window.top && location.origin === ${trustedOrigin}) ||
      (location.protocol === 'plugin:' && location.ancestorOrigins[location.ancestorOrigins.length - 1] === ${trustedOrigin})) {
      ${DOM_TRANSLATOR_INJECTION}
    }\nwindow.__agyDomTranslatorInitialized === true`;
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', {
      source,
      worldName: WORLD,
    }, sessionId);
    session.origin = origin;
    session.source = source;
    session.scriptId = identifier;
  }

  async function injectExisting(sessionId, session, tree) {
    const { frame, childFrames = [] } = tree;
    if (hubOrigin(frame.url) === session.origin || frame.url.startsWith('plugin://')) {
      const { executionContextId } = await send('Page.createIsolatedWorld', {
        frameId: frame.id, worldName: WORLD,
      }, sessionId);
      const result = await send('Runtime.evaluate', {
        expression: session.source, contextId: executionContextId, returnByValue: true,
      }, sessionId);
      if (result?.exceptionDetails) throw new Error('无法在 Antigravity 窗口加载中文词典。');
      for (const child of childFrames) await injectExisting(sessionId, session, child);
      return result?.result?.value === true;
    }
    for (const child of childFrames) await injectExisting(sessionId, session, child);
    return false;
  }

  async function enableSession(sessionId, session) {
    if (session.enabled) return;
    await send('Page.enable', {}, sessionId);
    await send('Target.setAutoAttach', {
      autoAttach: true, waitForDebuggerOnStart: false, flatten: true,
      filter: [{ type: 'iframe', exclude: false }, { exclude: true }],
    }, sessionId);
    session.enabled = true;
  }

  async function localizePage(sessionId, session) {
    await enableSession(sessionId, session);
    const { frameTree } = await send('Page.getFrameTree', {}, sessionId);
    const origin = hubOrigin(frameTree.frame.url);
    if (origin === session.page.origin) return;
    session.page.origin = null;
    if (!origin) {
      onDebug({ step: 'localize-page', ...describeUrlSafe(frameTree.frame.url), originMatched: false });
      return;
    }
    // The official preload exposes this bridge in both local and SSH Hub windows.
    const probe = await send('Runtime.evaluate', {
      expression: HUB_BRIDGE, returnByValue: true,
    }, sessionId);
    const bridgeOk = probe?.result?.value === true;
    onDebug({
      step: 'probe',
      ...describeUrlSafe(frameTree.frame.url),
      bridgeOk,
      hasException: Boolean(probe?.exceptionDetails),
    });
    if (!bridgeOk) return;

    await installWorld(sessionId, session, origin);
    const injected = await injectExisting(sessionId, session, frameTree);
    onDebug({ step: 'inject', injected: Boolean(injected) });
    if (!injected) return;
    session.page.origin = origin;
    for (const [id, subframe] of sessions) {
      if (id !== sessionId && subframe.page === session.page) schedule(id, frame => localizeSubframe(id, frame));
    }
    onReady();
  }

  async function localizeSubframe(sessionId, session) {
    if (!session.page.origin) return;
    await enableSession(sessionId, session);
    const { frameTree } = await send('Page.getFrameTree', {}, sessionId);
    const isPlugin = frameTree.frame.url.startsWith('plugin://');
    onDebug({ step: 'localize-subframe', isPlugin });
    if (!isPlugin || !session.page.origin) return;
    await installWorld(sessionId, session, session.page.origin);
    await injectExisting(sessionId, session, frameTree);
  }

  async function discover(target, eventName = '') {
    const matchedHubOrigin = Boolean(hubOrigin(target?.url));
    const alreadyTracked = pages.has(target?.targetId);
    onDebug({
      step: 'target',
      event: eventName || 'discover',
      targetType: target?.type || 'unknown',
      ...describeUrlSafe(target?.url),
      matchedHubOrigin,
      alreadyTracked,
    });
    if (target?.type !== 'page' || !matchedHubOrigin || alreadyTracked) return;
    const page = {};
    pages.set(target.targetId, page);
    try {
      const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
      if (!pages.has(target.targetId)) return;
      page.sessionId = sessionId;
      attachSession(sessionId, page);
      onDebug({ step: 'attach', ok: true });
      schedule(sessionId, session => localizePage(sessionId, session));
    } catch (error) {
      pages.delete(target.targetId);
      onDebug({ step: 'attach', ok: false });
      if (!/no target|target.*not found/i.test(error.message)) onError(error);
    }
  }

  events.on('message', ({ method, params, sessionId }) => {
    const parent = sessions.get(sessionId);
    if (method === 'Target.targetCreated' || method === 'Target.targetInfoChanged') {
      void discover(params.targetInfo, method);
    } else if (method === 'Target.targetDestroyed') {
      const page = pages.get(params.targetId);
      if (!page) return;
      pages.delete(params.targetId);
      for (const [id, session] of sessions) if (session.page === page) sessions.delete(id);
    } else if (method === 'Target.attachedToTarget' && parent && params.targetInfo.type === 'iframe') {
      attachSession(params.sessionId, parent.page);
      schedule(params.sessionId, session => localizeSubframe(params.sessionId, session));
    } else if (method === 'Target.detachedFromTarget') {
      const session = sessions.get(params.sessionId);
      sessions.delete(params.sessionId);
      if (session?.page.sessionId === params.sessionId) {
        for (const [id, page] of pages) if (page === session.page) pages.delete(id);
      }
    } else if (parent && (method === 'Page.domContentEventFired' || method === 'Page.frameNavigated' || method === 'Page.loadEventFired')) {
      const isSubframe = parent.page.sessionId !== sessionId;
      onDebug({ step: 'page-event', event: method, isSubframe });
      const localize = isSubframe ? localizeSubframe : localizePage;
      schedule(sessionId, session => localize(sessionId, session));
    }
  });
}

async function launchMacLocalization(app, {
  args = [],
  isRunning,
  onReady = console.log,
  startupTimeout = 30000,
  debug = process.env.ANTIGRAVITY_LAUNCH_DEBUG === '1',
  onDebug = console.error,
} = {}) {
  // 1. Pre-existing official instance: never spawn a duplicate or touch it.
  if (isRunning?.()) throw new Error('检测到 Antigravity 正在运行，未启动新实例。' + LAUNCH_GUIDANCE);
  verifyOfficialApp(app);
  const emitDebug = debug && typeof onDebug === 'function'
    ? (entry) => {
        try {
          onDebug('[macos-launch] ' + JSON.stringify(entry));
        } catch (_) {}
      }
    : () => {};
  emitDebug({ step: 'start', startupTimeout });

  // Inherited anonymous pipes keep CDP off the network.
  const child = spawn(path.join(app, 'Contents/MacOS/Antigravity'), ['--remote-debugging-pipe', ...args], {
    stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
  });
  let exited = false;
  const exit = new Promise(resolve => {
    child.once('error', error => { exited = true; resolve({ error }); });
    child.once('exit', (code, signal) => { exited = true; resolve({ code, signal }); });
  });
  const { send, events, close } = connectPipe(child.stdio[3], child.stdio[4]);
  let ready = false;
  let finishing = false;
  let timeout;
  let startupError;
  const failed = new Promise(resolve => {
    events.once('disconnect', error => resolve({ error }));
    monitorWindows(send, events, () => {
      if (ready || finishing) return;
      ready = true;
      clearTimeout(timeout);
      emitDebug({ step: 'ready' });
      onReady('Antigravity 中文窗口已启动。请保持此启动窗口打开，直到退出应用。');
    }, error => {
      if (finishing) return;
      if (!ready) startupError ??= error;
      else console.error('部分 Antigravity 窗口未能加载中文词典。' + error.message);
    }, emitDebug);
  });
  const startup = new Promise(resolve => {
    timeout = setTimeout(() => resolve({
      error: startupError || new Error('没有找到可汉化的 Antigravity 窗口。'),
    }), startupTimeout);
  });
  const discover = send('Target.setDiscoverTargets', { discover: true }, undefined, startupTimeout).then(
    () => exit, error => ({ error })
  );
  try {
    const result = await Promise.race([exit, failed, startup, discover]);
    finishing = true;
    if (result.error && !exited) {
      // The pipe can close just before the normal exit event arrives.
      const ended = await Promise.race([exit, sleep(300, null, { ref: false })]);
      if (ended && !ended.error && ready && ended.code === 0) return;
      // 3. Localization failed/timed out/disconnected while spawned app stays alive: preserve user session.
      if (!exited) {
        emitDebug({ step: 'preserve-running-app', ready });
        throw formatPreservedAppError(result.error);
      }
      throw ended?.error || result.error;
    }
    // 2. Spawn failure or early exit: no live child remains to preserve.
    if (result.error) throw result.error;
    if (!ready || result.code !== 0) throw new Error('Antigravity 未能正常启动或已异常退出。' + LAUNCH_GUIDANCE);
  } finally {
    // 4. Translator-owned resources: release timers, pipe listeners/fds, and unref child so Node exits cleanly.
    clearTimeout(timeout);
    close();
    events.removeAllListeners();
    child.stdio?.[3]?.destroy();
    child.stdio?.[4]?.destroy();
    if (typeof child.unref === 'function') child.unref();
  }
}

module.exports = {
  launchMacLocalization,
  resolveMacApp,
  verifyOfficialApp,
  connectPipe,
  monitorWindows,
};
