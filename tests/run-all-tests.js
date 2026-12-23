'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const tests = [
  'ticket-01-translation.test.js',
  'ticket-02-dom-skip.test.js',
  'ticket-03-workflow-safety.test.js',
  'ticket-04-slash-commands.test.js',
  'ticket-05-at-mentions.test.js',
  'ticket-06-project-and-copy.test.js',
  'ticket-07-v213-features.test.js',
  'ticket-08-split-and-menus.test.js',
  'ticket-09-v214-features.test.js',
  'ticket-10-v215-features.test.js',
  'ticket-11-v2151-features.test.js',
  'ticket-12-v2170-features.test.js',
  'ticket-13-v2181-features.test.js',
  'ticket-14-v2191-features.test.js',
  'ticket-15-v2210-features.test.js',
  'ticket-16-v2210-refinements.test.js',
  'ticket-17-v2211-features.test.js',
  'ticket-18-agent-execution-labels.test.js',
  'ticket-19-v2220-features.test.js',
  'ticket-20-v2230-features.test.js',
  'ticket-21-v2231-features.test.js',
  'ticket-22-auto-restore-on-update.test.js',
  'auto-restore-fetch-remote.test.js',
  'macos-auto-restore-launcher.test.js',
  'macos-signed-launch.test.js',
  'macos-native-launcher.test.js',
  'ticket-23-v2240-features.test.js',
  'ticket-24-v2250-features.test.js',
  'ticket-25-v2260-features.test.js',
  'ticket-26-v2280-features.test.js',
  'ticket-27-cli-flags.test.js',
  'ticket-28-v2280-coverage.test.js',
  'ticket-29-v2281-features.test.js',
  'ticket-30-v2282-features.test.js',
  'ticket-31-v2290-features.test.js',
  'ticket-32-v2291-features.test.js',
  'ticket-33-v2300-features.test.js',
  'ticket-34-v2310-features.test.js',
  'ticket-35-v2312-features.test.js',
  'ticket-36-v2321-features.test.js',
  'ticket-37-home-greeting-and-notice.test.js',
  'ticket-38-settings-ui-copy.test.js',
  'ticket-39-v2322-features.test.js',
  'ticket-40-conversation-queue-and-tiers.test.js',
  'ticket-41-new-badge-fix.test.js',
  'ticket-42-group-by-repo.test.js',
  'ticket-43-comprehensive-audit-fixes.test.js',
  'ticket-44-v2330-features.test.js',
  'ticket-45-scope-and-voice.test.js',
  'ticket-46-delete-confirm.test.js',
  'ticket-47-archive-toast.test.js',
  'ticket-48-v2340-features.test.js',
  'ticket-49-v2340-remaining-gaps.test.js',
  'ticket-50-issue68-and-tier-fixes.test.js',
  'ticket-51-home-and-accessibility.test.js',
  'ticket-52-sidebar-project-name-skip.test.js',
  'ticket-53-swarm-and-plugin-subframe.test.js',
  'ticket-54-v2340-ui-gaps.test.js',
  'ticket-55-preview-context-menu.test.js',
  'ticket-56-v2350-features.test.js',
  'ticket-57-v2351-features.test.js',
  'ticket-58-chat-markdown-skip.test.js',
  'ticket-59-agent-error-card.test.js',
  'ticket-60-v2352-features.test.js',
  'ticket-61-long-conversation-perf.test.js',
  'ticket-62-project-ssh-selector-copy.test.js',
  'ticket-63-v2360-features.test.js',
  'ticket-64-terminology-and-copy-fixes.test.js',
  'ticket-65-pr102-103-107-audit.test.js',
  'ticket-66-i18n-corpus-export.test.js',
  'ticket-67-v2370-features.test.js',
  'ticket-68-glossary-alignment.test.js',
  'ticket-69-comprehensive-bug-hunt-fixes.test.js',
  'ticket-70-v2380-features.test.js',
  'v238-account-media-accessibility.test.js',
  'v238-conversation-navigation-accessibility.test.js',
  'ticket-71-onboarding-copy-i18n.test.js',
  'settings-search-and-preset.test.js',
  'v238-mcp-search-empty.test.js',
  'ticket-72-file-picker-directory-name-skip.test.js',
  'ticket-73-v2390-features.test.js',
  'ticket-74-v2400-features.test.js',
  'ticket-75-v2411-features.test.js',
  'ticket-76-v2430-features.test.js',
  'v243-preview-retry-copy.test.js',
  'check-injection-syntax.js',
  'verify-ready-asar.js',
  'lf-line-endings.test.js',
  'asar-version.test.js',
  'process-check.test.js',
  'package-installer.test.js',
  'proxy-https.test.js',
  'release-manager.test.js',
  'control-center-ui.test.js',
];

console.log(`================ 全套 TDD 回归测试套件 (${tests.length} 组) ================\n`);

// 自动对账门禁：确保 tests/ 根目录下不存在脱离注册的孤儿测试脚本
const registeredSet = new Set([...tests, 'run-all-tests.js']);
const unregistered = fs
  .readdirSync(__dirname, { withFileTypes: true })
  .filter((ent) => ent.isFile() && ent.name.endsWith('.js') && !registeredSet.has(ent.name))
  .map((ent) => ent.name);

if (unregistered.length > 0) {
  console.error(`[门禁阻断] tests/ 目录下存在未注册至 run-all-tests.js 的孤儿测试脚本: ${unregistered.join(', ')}`);
  process.exit(1);
}

// 清洗宿主环境污染的 NODE_TLS_REJECT_UNAUTHORIZED（Windows 下大小写不敏感），确保子测试在标准 TLS 校验环境下运行
const cleanEnv = { ...process.env };
for (const key of Object.keys(cleanEnv)) {
  if (key.toLowerCase() === 'node_tls_reject_unauthorized') {
    delete cleanEnv[key];
  }
}

function runSingleSuite(testFile) {
  return new Promise((resolve) => {
    const testPath = path.join(__dirname, testFile);
    if (!fs.existsSync(testPath)) {
      resolve({ testFile, ok: false, output: `测试文件不存在: ${testPath}` });
      return;
    }
    const child = spawn(process.execPath, [testPath], {
      cwd: path.resolve(__dirname, '..'),
      env: cleanEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;
    let killTimer = null;
    const suiteTimeoutMs = process.platform === 'win32' && process.env.CI ? 180000 : 120000;
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    const timer = setTimeout(() => {
      timedOut = true;
      stderr += `\n[TIMEOUT] 测试执行超过 ${suiteTimeoutMs / 1000} 秒超时中止`;
      try { child.kill('SIGTERM'); } catch (_) {}
      killTimer = setTimeout(() => {
        try { child.kill('SIGKILL'); } catch (_) {}
      }, 5000);
      if (typeof killTimer.unref === 'function') killTimer.unref();
    }, suiteTimeoutMs);
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      resolve(result);
    };
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (code, signal) => {
      finish({
        testFile,
        ok: !timedOut && code === 0,
        code: timedOut ? -2 : (code !== null ? code : signal),
        output: (stdout + (stderr ? `\n${stderr}` : '')).trim(),
      });
    });
    child.on('error', (err) => {
      finish({ testFile, ok: false, code: -1, output: err.message });
    });
  });
}

(async () => {
  const cpuCount = typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length;
  const CONCURRENCY = process.env.CI
    ? (process.platform === 'win32' ? 2 : Math.min(4, Math.max(2, cpuCount)))
    : 6;
  const results = new Array(tests.length);
  let cursor = 0;

  async function worker() {
    while (cursor < tests.length) {
      const idx = cursor++;
      results[idx] = await runSingleSuite(tests[idx]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, tests.length) }, () => worker()));

  let passedCount = 0;
  const failedSuites = [];

  for (const res of results) {
    if (res.ok) {
      passedCount++;
      console.log(`[PASS] ${res.testFile}`);
    } else {
      failedSuites.push(res.testFile);
      console.error(`\n>>> [FAILED TEST]: ${res.testFile} (exit=${res.code})`);
      console.error(res.output);
    }
  }

  console.log(`\n======================================================`);
  console.log(`测试套件汇总: ${passedCount}/${tests.length} 组通过`);
  console.log(`======================================================`);

  if (failedSuites.length > 0) {
    console.error(`\n未通过测试套件 (${failedSuites.length}): ${failedSuites.join(', ')}`);
    process.exit(1);
  } else {
    console.log('\n恭喜！全套 TDD 测试用例 100% 全部通过 (ALL GREEN)！');
    process.exit(0);
  }
})();
