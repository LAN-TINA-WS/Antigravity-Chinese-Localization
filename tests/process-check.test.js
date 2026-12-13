'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isAppRunningStrict, stopAntigravityProcesses } = require('../process-check');

test('Windows process detection matches image names and propagates tasklist failures', () => {
  assert.equal(isAppRunningStrict({ platform: 'win32', run: () => '"Antigravity.exe","12"\r\n' }), true);
  assert.equal(isAppRunningStrict({ platform: 'win32', run: () => '"LANGUAGE_SERVER.EXE","13"\r\n' }), true);
  assert.equal(isAppRunningStrict({ platform: 'win32', run: () => '"node.exe","12","Antigravity.exe"\r\n' }), false);
  assert.throws(() => isAppRunningStrict({ platform: 'win32', run: () => 'unavailable' }), /进程列表/);
  const denied = new Error('tasklist failed');
  assert.throws(() => isAppRunningStrict({ platform: 'win32', run: () => { throw denied; } }), error => error === denied);
});

test('pgrep no-match is idle but other errors cannot permit installation', () => {
  assert.equal(isAppRunningStrict({ platform: 'linux', run: () => '' }), true);
  assert.equal(isAppRunningStrict({ platform: 'linux', run: () => { throw Object.assign(new Error('no match'), { status: 1 }); } }), false);
  const denied = Object.assign(new Error('permission denied'), { status: 2 });
  assert.throws(() => isAppRunningStrict({ platform: 'darwin', run: () => { throw denied; } }), error => error === denied);
});

test('BusyBox pgrep/pkill status 1 invalid option -i falls back to -x instead of failing open', () => {
  const pgrepSeen = [];
  const running = isAppRunningStrict({
    platform: 'linux',
    run: (cmd, args) => {
      pgrepSeen.push([cmd, ...args]);
      if (args[0] === '-xi') {
        throw Object.assign(new Error('pgrep failed'), {
          status: 1,
          stderr: Buffer.from("pgrep: invalid option -- 'i'\nBusyBox v1.36.1\n")
        });
      }
      if (args[1] === 'Antigravity') return '';
      throw Object.assign(new Error('no match'), { status: 1 });
    }
  });
  assert.equal(running, true);
  assert.deepEqual(pgrepSeen, [
    ['pgrep', '-xi', 'antigravity|language_server'],
    ['pgrep', '-x', 'antigravity'],
    ['pgrep', '-x', 'Antigravity']
  ]);

  const pkillSeen = [];
  stopAntigravityProcesses({
    platform: 'linux',
    run: (cmd, args) => {
      pkillSeen.push([cmd, ...args]);
      if (args[0] === '-xi') {
        throw Object.assign(new Error('pkill: unrecognized option: i'), {
          status: 1,
          stderr: Buffer.from("pkill: unrecognized option: i\nUsage: pkill\n")
        });
      }
      return '';
    }
  });
  assert.deepEqual(pkillSeen, [
    ['pkill', '-xi', 'antigravity|language_server'],
    ['pkill', '-x', 'antigravity'],
    ['pkill', '-x', 'Antigravity'],
    ['pkill', '-x', 'language_server']
  ]);

  const fatal = Object.assign(new Error('fatal pkill error'), { status: 3 });
  assert.throws(
    () => stopAntigravityProcesses({ platform: 'linux', run: () => { throw fatal; } }),
    error => error === fatal
  );
});
