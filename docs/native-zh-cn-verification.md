# 如何复测 Antigravity 内置简体中文

升级后，先确认**当前 Hub 窗口用了哪种语言**，再检查**社区翻译是否改动已有中文**。安装包里有 `zh-CN.json`、界面显示中文或出现过中文词典请求，单独看都不足以确认内置简中生效。

## 1. 核对同一窗口的语言和词典

记录客户端版本、系统与架构、窗口类型，以及是否启用了社区翻译。优先用未加载翻译工具的原版作对照。等主界面渲染完成，分别核对以下信号，切换窗口或刷新后重新取样。

1. 在可用的开发者工具里查看 Network，筛选 `/i18n/`。记录同源 `zh-CN.json`、`en.json` 的请求顺序和结果，包括缓存命中、失败及回退。不要只看文件名。
2. 对照 `chrome.i18n.getUILanguage()` 和页面 `<html lang>`，再用 `getMessage` 抽查固定文案。浏览器语言偏好、系统语言和翻译后的页面文字都不能替代这一步。

在允许使用开发者工具的测试环境中，可在 Hub 顶层页面的 Console 运行以下只读检查。它不发请求，不修改页面或开关。没有相应工具或接口时，记录「未确认」即可。

```js
(() => {
  const api = window.chrome?.i18n;
  if (window !== window.top || typeof api?.getUILanguage !== 'function' ||
      typeof api?.getMessage !== 'function') return '未确认';
  const samples = [
    ['2096247590136943930', '设置'],
    ['238067182687836859', '新建对话'],
    ['2164994203841288531', '自动化'],
    ['4704628596011741903', '外观'],
  ];
  const catalogs = [];
  for (const entry of performance.getEntriesByType('resource')) {
    if (!entry.name.startsWith(location.origin + '/i18n/')) continue;
    const url = new URL(entry.name);
    if (url.pathname === '/i18n/zh-CN.json' || url.pathname === '/i18n/en.json') {
      catalogs.push(url.pathname);
    }
  }
  return {
    catalogs,
    ui: api.getUILanguage(),
    html: document.documentElement.lang,
    matched: samples.filter(([id, text]) => api.getMessage(id) === text).length,
  };
})();
```

`catalogs` 只是当前页面保留的资源记录，不能证明响应成功。记录可能因缓冲区限制而缺失。下表是 v2.41.2 的复测样例。换版本时，先用同一版本的英文和中文词典核对样本 ID 对应的 `message`。若 ID 或译文已变，先更新样本再判断。ID 按字符串处理，转成 JavaScript 数字会丢失精度。

| 词典观测 | ui / html | matched | 如何判断 |
| --- | --- | --- | --- |
| 中文词典加载成功 | zh-CN / zh-CN | 4 | 该窗口的语言和样本文案与内置简中一致 |
| 仅英文词典 | en / en | 0 | 当前使用英文。若界面有中文，检查是否另有翻译层 |
| 仅英文词典 | en / en | 4 | 文案是中文，但语言仍为英文，不能判为原生简中 |
| 中文请求失败，随后加载英文 | en / en | 0 | 已回退到英文 |
| 缺少记录、接口报错或各项不一致 | 任意 | 任意 | 未确认，先排查取样时机、窗口和版本差异 |

第三、四行来自离线对照实验，分别模拟英文请求返回中文内容、中文请求失败后回退。即便四项都命中，也不能推断菜单、托盘或 Remote 窗口的覆盖率，更不能据此判断官方已向所有账号开放语言设置。

## 2. 离线检查词典与社区翻译的兼容性

没有客户端资源时，可在仓库根目录运行 `node tests/ticket-75-v2411-features.test.js`，复查已有的中文样例和 8 项保护规则。此测试不加载实际客户端词典。

如已有同一版本的内置 `en.json` 和 `zh-CN.json`，可在仓库根目录启动 `node`，将下面两处路径换成本地文件后执行。请勿使用 `npm run export:i18n` 生成的同名社区词典。以下检查复用仓库测试环境，仅输出计数。

```js
(() => {
  const read = file => JSON.parse(require('node:fs').readFileSync(file, 'utf8'));
  const en = read('/path/to/en.json');
  const zh = read('/path/to/zh-CN.json');
  for (const dict of [en, zh]) {
    if (!dict || Array.isArray(dict) || !Object.keys(dict).length ||
        !Object.entries(dict).every(([id, row]) => /^\d+$/.test(id) && typeof row?.message === 'string')) {
      throw new Error('请核对客户端版本及词典结构');
    }
  }
  const { translateString } = require('./tests/helpers/translator-loader').loadTranslatorSandbox();
  const ids = Object.keys(zh);
  const messages = ids.map(id => zh[id].message);
  const han = messages.filter(text => /\p{Script=Han}/u.test(text));
  return {
    zhKeys: ids.length,
    missingInZh: Object.keys(en).filter(id => !Object.hasOwn(zh, id)).length,
    missingInEn: ids.filter(id => !Object.hasOwn(en, id)).length,
    sameAsEn: ids.filter(id => zh[id].message === en[id]?.message).length,
    withHan: han.length,
    withoutHan: messages.length - han.length,
    changedByTranslator: han.filter(text => translateString(text) !== text).length,
  };
})();
```

在 macOS arm64 v2.41.2 上，两份词典的键集合相同，共 6,957 项。其中 6,299 项含汉字，658 项不含汉字，605 项与同 ID 英文相同。品牌名、符号和占位符也可能不含汉字。`sameAsEn` 和汉字统计有重叠，不能相加或当作界面翻译率。

`changedByTranslator` 只统计含汉字的消息中被 `translateString` 改写的条数。主线 `ba11231` 上结果为 0。若非零，请复核变化并用最小脱敏样例补充回归测试。

## 3. 反馈模板

```text
客户端版本 / 系统 / 架构 / 窗口类型 / 是否启用社区翻译
词典请求顺序与结果 / ui / html / matched
结论（原生简中、英文、回退或未确认）及与上一版的差异
仓库提交号、离线统计和最小复现（可选）
```

请勿上传完整词典、HAR、请求头、账号信息、对话或工作区路径。

本文整理自 [#182 的讨论](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/issues/182)和 [Antigravity Native ZH 的 macOS 验证记录](https://github.com/jchen0102/Antigravity-Native-ZH/blob/v0.1.1/docs/design.md#验证记录)。复测无需安装该启动器或改变官方语言开关。
