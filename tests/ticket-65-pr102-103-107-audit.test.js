'use strict';

/**
 * Ticket-65：PR #102 / #103 / #107 与 Issue #104 / #106 审计合入回归守卫测试
 *
 * 验证内容：
 * 1. PR #102 精选吸收的 41 条实机验收 UI 词条及幂等性；
 * 2. Connecting to language server... / … 不再被通用正则截胡为夹生词；
 * 3. PR #103 Turbo 权限档位全链路统一为“无限制 / 无限制模式”（含词典与动态选择器）；
 * 4. PR #107 与 Issue #104 额度句式排版无多余空格、无逗号残留；
 * 5. 产物 preload.js / wizardPreload.js 起止引擎标记严格唯一且保持纯 LF；
 * 6. 词典零重复键及防回退守卫。
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { dictionary } = require('../src/dictionary');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

console.log('=== 开始 Ticket-65 社区 PR 精选合入与质量门禁回归测试 ===\n');

const ROOT = path.resolve(__dirname, '..');
const { translateString } = loadTranslatorSandbox();

let passed = 0;
let total = 0;

function check(desc, actual, expected) {
  total++;
  try {
    assert.deepStrictEqual(actual, expected);
    console.log(`PASS [${total}]: ${desc}`);
    passed++;
  } catch (err) {
    console.error(`FAIL [${total}]: ${desc}`);
    console.error('   期望:', expected);
    console.error('   实际:', actual);
  }
}

// 1. PR #102 精选 41 条实机 UI 词条 + 幂等校验
const curatedEntries = [
  ['Ask anything', '随便问点什么'],
  ['Virtual File Viewer', '虚拟文件查看器'],
  ['Image exceeds the 20 MB maximum size', '图片超过 20 MB 上限'],
  ['Maximum number of attachments reached', '已达附件数量上限'],
  ['Not secure', '不安全'],
  ['Media upload failed after 3 attempts.', '媒体上传重试 3 次后失败。'],
  ['PDF file size exceeds 10MB limit', 'PDF 文件大小超过 10MB 限制'],
  ['Document file size exceeds 10MB limit', '文档文件大小超过 10MB 限制'],
  ['Zip file size exceeds 20MB limit', 'Zip 文件大小超过 20MB 限制'],
  ['File size exceeds 20MB limit', '文件大小超过 20MB 限制'],
  ['File exceeds 512 KB table preview limit.', '文件超过 512 KB 表格预览上限。'],
  ['Sidecar View', 'Sidecar 视图'],
  ['Attachments are currently disabled', '附件当前已禁用'],
  ['Audio streaming transcription not available', '音频流式转录不可用'],
  ['An unexpected bug occurred.', '发生了意外错误。'],
  ['Selected element preview', '选中元素预览'],
  ["Plugins are unavailable until your organization's policy loads.", '组织策略加载完成前，插件暂不可用。'],
  ['Could not read MCP config file', '无法读取 MCP 配置文件'],
  ['Failed to load plugins. Please try again.', '插件加载失败。请重试。'],
  ['Failed to add plugin.', '添加插件失败。'],
  ['Failed to delete skill.', '删除技能失败。'],
  ['Failed to toggle plugin. Please try again.', '切换插件失败。请重试。'],
  ['Timed out waiting for commit message generation', '等待提交信息生成超时'],
  ['Failed to load diff.', '加载差异失败。'],
  ['File system provider not available', '文件系统提供程序不可用'],
  ['Your quota for this model has been reached.', '已达到此模型的配额上限。'],
  ['Video attachment', '视频附件'],
  ['Credential storage is not available.', '凭据存储不可用。'],
  ['Process exited with an error', '进程因错误退出'],
  ['Diff contents are no longer available.', '差异内容已不可用。'],
  ['Failed to load diff contents.', '加载差异内容失败。'],
  ['Directory Viewer', '目录查看器'],
  ['Virtual File', '虚拟文件'],
  ['No answer provided', '未提供答案'],
  ['This Conversation', '此对话'],
  ['Google Doc', 'Google 文档'],
  ['Downloading Update', '正在下载更新'],
  ['Installing Update', '正在安装更新'],
  ['Network error. Check your connection and try again.', '网络错误。请检查连接后重试。'],
  ['Reveal in Finder', '在 Finder 中显示'],
  ['Appears larger on mobile', '在移动端显示更大'],
];

for (const [src, expected] of curatedEntries) {
  const actual = translateString(src);
  check(`PR #102 精选词条 "${src}"`, actual, expected);
  check(`PR #102 词条幂等 "${src}"`, translateString(actual), expected);
}

// 2. Connecting to language server 夹生修复 + 常规远端主机仍可匹配
check('Connecting to language server... 不再夹生', translateString('Connecting to language server...'), '正在连接语言服务器...');
check('Connecting to language server… 不再夹生', translateString('Connecting to language server…'), '正在连接语言服务器…');
check('Connecting to Language Server... 大小写一致', translateString('Connecting to Language Server...'), '正在连接语言服务器...');
check('Connecting to dev-box... 常规主机规则不受影响', translateString('Connecting to dev-box...'), '正在连接到 dev-box…');

// 3. PR #103 Turbo 权限档位统一为“无限制 / 无限制模式”
check('Turbo 权限短名', translateString('Turbo'), '无限制');
check('Turbo mode 权限全称', translateString('Turbo mode'), '无限制模式');
check('Learn more about Turbo mode', translateString('Learn more about Turbo mode'), '了解关于无限制模式的更多信息');
check(
  'When Turbo mode is on 浏览器截图提示统一',
  translateString("When Turbo mode is on, the agent will automatically capture screenshots in the Browser without explicit user input. You can toggle this setting in Antigravity's settings."),
  '开启无限制模式后，智能体无需显式确认即可在浏览器中自动截取屏幕截图。您可以在 Antigravity 设置中切换此选项。'
);
check(
  '权限选择器动态正则 current: Turbo',
  translateString('Agent permissions preset selector, current: Turbo'),
  '智能体权限预设选择器，当前：无限制'
);
check(
  '权限选择器动态正则 current: Turbo mode',
  translateString('Agent permissions preset selector, current: Turbo mode'),
  '智能体权限预设选择器，当前：无限制模式'
);
check(
  '词典中不再残留“极速模式”旧译法',
  Object.entries(dictionary).filter(([, v]) => v.includes('极速模式')).length,
  0
);

// 4. PR #107 与 Issue #104 额度排版细节
check(
  'You have hit < 1 minute 无多余空格',
  translateString('You have hit your 5-hour limit, it refreshes in < 1 minute.'),
  '您已达到 5 小时限额，将在不到 1 分钟后刷新。'
);
check(
  'You have used 逗号连接与多单位时长无逗号残留',
  translateString('You have used some of your weekly limit, it will fully refresh in 4 days, 12 hours.'),
  '您已使用了部分每周限额。它将在以下时间后完全刷新：4 天 12 小时'
);

// 5. 注入产物起止标记唯一性与纯 LF 校验
for (const rel of ['extracted/dist/preload.js', 'extracted/dist/ideInstall/wizardPreload.js']) {
  const raw = fs.readFileSync(path.join(ROOT, rel), 'utf-8');
  const startMatches = raw.match(/\/\/ Antigravity 2\.0 Chinese Localization Engine Enhanced/g) || [];
  const endMatches = raw.match(/\/\/ Antigravity 2\.0 Chinese Localization Engine End/g) || [];
  check(`${rel} 起始标记严格唯一`, startMatches.length, 1);
  check(`${rel} 结束标记严格唯一`, endMatches.length, 1);
  check(`${rel} 保持纯 LF 换行`, raw.includes('\r\n'), false);
  check(`${rel} 已包含 Ticket-65 新词条与无限制译法`, raw.includes('图片超过 20 MB 上限') && raw.includes('"Turbo": "无限制"'), true);
}

console.log(`\n=== Ticket-65 结果: ${passed}/${total} 通过 ===`);
if (passed !== total) {
  console.error('Ticket-65 存在失败用例');
  process.exit(1);
}
console.log('Ticket-65 全部通过');
