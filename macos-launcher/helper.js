'use strict';

const fs = require('fs');
const path = require('path');
const { spawn: defaultSpawn } = require('child_process');

function loadMacLaunchModule() {
  for (const rel of ['src/macos-launch.js', '../src/macos-launch.js']) {
    const candidate = path.join(__dirname, rel);
    if (fs.existsSync(candidate)) return require(candidate);
  }
  throw new Error('Cannot locate src/macos-launch.js');
}

function runLauncherHelper({
  appPath,
  args = [],
  spawn = defaultSpawn,
  resolveMacApp,
  verifyOfficialApp,
  connectPipe,
  monitorWindows,
  stdout = process.stdout,
  stderr = process.stderr,
  waitTimeoutMs = 60000,
  disconnectGraceMs = 300,
  debug = process.env.ANTIGRAVITY_LAUNCH_DEBUG === '1',
  onDebug,
  processObj = process,
} = {}) {
  const mac = (!resolveMacApp || !verifyOfficialApp || !connectPipe || !monitorWindows) ? loadMacLaunchModule() : {};
  const resolveApp = resolveMacApp || mac.resolveMacApp;
  const verifyApp = verifyOfficialApp || mac.verifyOfficialApp;
  const pipeConnector = connectPipe || mac.connectPipe;
  const windowMonitor = monitorWindows || mac.monitorWindows;

  const writeStatus = line => { try { stdout.write(line + '\n'); } catch (_) {} };
  const emitDebug = debug
    ? entry => {
        try {
          const line = '[macos-launcher-helper] ' + JSON.stringify(entry);
          if (typeof onDebug === 'function') onDebug(line);
          else stderr.write(line + '\n');
        } catch (_) {}
      }
    : () => {};

  const resolvedApp = resolveApp(appPath);
  try { verifyApp(resolvedApp); } catch (_) {
    writeStatus('failed verify');
    return Promise.resolve({ status: 'failed verify', exitCode: 1, childPid: 0 });
  }

  let child;
  try {
    child = spawn(path.join(resolvedApp, 'Contents/MacOS/Antigravity'), ['--remote-debugging-pipe', ...args], {
      stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
      cwd: '/',
    });
  } catch (_) {
    writeStatus('failed spawn');
    return Promise.resolve({ status: 'failed spawn', exitCode: 1, childPid: 0 });
  }

  if (!child?.stdio?.[3] || !child.stdio[4]) {
    writeStatus('failed spawn');
    return Promise.resolve({ status: 'failed spawn', exitCode: 1, childPid: child?.pid || 0 });
  }

  return new Promise(resolve => {
    const { send, events, close } = pipeConnector(child.stdio[3], child.stdio[4]);
    let ready = false, exited = false, disconnected = false, settled = false;
    let waitTimer = null, graceTimer = null;

    const finish = outcome => {
      if (settled) return;
      settled = true;
      clearTimeout(waitTimer);
      clearTimeout(graceTimer);
      processObj?.off?.('SIGTERM', onSignal);
      processObj?.off?.('SIGINT', onSignal);
      close();
      events.removeAllListeners();
      child.stdio[3]?.destroy();
      child.stdio[4]?.destroy();
      child.unref?.();
      resolve(outcome);
    };

    const onSignal = () => {
      emitDebug({ step: 'signal-detach', ready });
      finish({ status: 'detached', exitCode: 0, childPid: child.pid || 0 });
    };

    const scheduleDisconnect = step => {
      if (exited || disconnected || settled || graceTimer) return;
      graceTimer = setTimeout(() => {
        graceTimer = null;
        if (exited || disconnected || settled) return;
        disconnected = true;
        emitDebug({ step, ready });
        writeStatus('disconnected');
        finish({ status: 'disconnected', exitCode: ready ? 0 : 1, childPid: child.pid || 0 });
      }, disconnectGraceMs);
    };

    processObj?.on?.('SIGTERM', onSignal);
    processObj?.on?.('SIGINT', onSignal);

    child.once('error', () => {
      exited = true;
      writeStatus('failed spawn');
      finish({ status: 'failed spawn', exitCode: 1, childPid: child.pid || 0 });
    });

    child.once('exit', code => {
      exited = true;
      const normalizedCode = typeof code === 'number' ? code : 1;
      emitDebug({ step: 'child-exit', code: normalizedCode, ready });
      writeStatus('exited ' + normalizedCode);
      finish({ status: 'exited', exitCode: ready && normalizedCode === 0 ? 0 : normalizedCode, childPid: child.pid || 0 });
    });

    if (child.pid) writeStatus('pid ' + child.pid);

    waitTimer = setTimeout(() => {
      waitTimer = null;
      if (!ready && !exited && !disconnected && !settled) {
        emitDebug({ step: 'waiting' });
        writeStatus('waiting');
      }
    }, waitTimeoutMs);

    events.once('disconnect', () => scheduleDisconnect('disconnected'));

    windowMonitor(send, events, () => {
      if (ready || exited || disconnected || settled) return;
      ready = true;
      clearTimeout(waitTimer);
      waitTimer = null;
      emitDebug({ step: 'ready' });
      writeStatus('ready');
    }, () => {
      if (!exited && !disconnected && !settled) emitDebug({ step: 'monitor-error', ready });
    }, emitDebug);

    send('Target.setDiscoverTargets', { discover: true }, undefined, waitTimeoutMs).catch(() => {
      if (!exited && !disconnected && !settled) scheduleDisconnect('discover-error');
    });
  });
}

if (require.main === module) {
  runLauncherHelper({ appPath: process.argv[2] }).then(r => { process.exitCode = r.exitCode; }).catch(() => {
    try { process.stdout.write('failed spawn\n'); } catch (_) {}
    process.exitCode = 1;
  });
}

module.exports = { loadMacLaunchModule, runLauncherHelper };
