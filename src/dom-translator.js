// Antigravity 2.0 Chinese Localization Engine Enhanced
(function() {
  if (typeof window !== 'undefined') {
    if (window.__agyDomTranslatorInitialized) return;
    window.__agyDomTranslatorInitialized = true;
  }
  // 2.29.1 扩展市场全量插件、提示词与生态卡片汉化
  const dictionary = /* __AGY_DICTIONARY__ */ {};

  const coreWords = /* __AGY_CORE_WORDS__ */ {};

  // 预先构建全小写词典索引 Map，将大小写不敏感匹配降为 O(1)
  const lowerDictionary = new Map();
  for (const k in dictionary) {
    if (Object.prototype.hasOwnProperty.call(dictionary, k)) {
      const lk = k.toLowerCase();
      if (!lowerDictionary.has(lk)) {
        lowerDictionary.set(lk, dictionary[k]);
      }
    }
  }

  // FIFO 有界字符串翻译缓存（彻底防止长期运行会话缓存锁死）
  const stringCache = new Map();
  const MAX_STRING_CACHE = 8000;
  const MAX_INLINE_MISS_LEN = 512;
  const MAX_LONG_MISS_CACHE = 256;
  const MAX_LONG_MISS_LEN = 4096;
  const longMissCache = new Set();

  function cacheSet(key, val) {
    if (stringCache.has(key)) {
      stringCache.delete(key);
    } else if (stringCache.size >= MAX_STRING_CACHE) {
      const oldestKey = stringCache.keys().next().value;
      if (oldestKey !== undefined) {
        stringCache.delete(oldestKey);
      }
    }
    stringCache.set(key, val);
  }

  function longMissKey(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return str.length + ':' + (h >>> 0).toString(36) + ':' + str.slice(0, 24) + ':' + str.slice(-24);
  }

  function cacheMiss(trimmed) {
    if (trimmed.length <= MAX_INLINE_MISS_LEN) {
      cacheSet(trimmed, trimmed);
      return;
    }
    if (trimmed.length <= MAX_LONG_MISS_LEN) {
      const k = longMissKey(trimmed);
      if (longMissCache.has(k)) {
        longMissCache.delete(k);
      } else if (longMissCache.size >= MAX_LONG_MISS_CACHE) {
        const oldest = longMissCache.keys().next().value;
        if (oldest !== undefined) longMissCache.delete(oldest);
      }
      longMissCache.add(k);
    }
  }

  function applyAnchoredMatch(m, replacer) {
    if (typeof replacer === 'function') {
      return replacer.apply(null, m);
    }
    return String(replacer).replace(/\$([1-9])/g, (_, idx) => {
      const val = m[Number(idx)];
      return val !== undefined ? val : '';
    });
  }

  const TRAIL_PUNC_REGEX = /(\.\.\.|…|\.|\?|!|:|：|？|！|。)$/;
  const SHORTCUT_OP_LABELS = { 'Add shortcut': '添加快捷键', 'Remove shortcut': '移除快捷键', Shortcut: '快捷键' };
  const GREETING_RULES = [
    [/^Hey there,\s*what should we build today\?$/i, () => '嘿，今天想构建点什么？'],
    [/^Hey\s+(.+?),\s*what should we build today\?$/i, (n) => '嘿，' + n + '，今天想构建点什么？'],
    [/^Welcome back,\s*(.+?)\.\s*Where should we pick up\?$/i, (n) => '欢迎回来，' + n + '。我们从哪里继续？'],
    [/^Welcome back\.\s*Where should we pick up\?$/i, () => '欢迎回来。我们从哪里继续？'],
    [/^Good to see you,\s*(.+?)\.\s*What's next\?$/i, (n) => '很高兴见到你，' + n + '。接下来做什么？'],
    [/^Good to see you\.\s*What's next\?$/i, () => '很高兴见到你。接下来做什么？']
  ];
  const PLAN_MAP = { 'antigravity starter quota': 'Antigravity 入门配额' };
  const TIER_MAP = { low: '低', medium: '中', high: '高', xhigh: '极高', 'extra high': '极高', extra: '极高', max: '最高' };
  const SURFACE_MAP = { remote: '远程', 'personal agents': '个人智能体', 'team agents': '团队智能体', cloud: '云端' };
  const ENV_MAP = { remote: '远程', local: '本地', cloud: '云端', sandbox: '沙盒' };
  const FIELD_MAP = { 'server hostname': '服务器主机名', 'server url': '服务器 URL' };
  const padCjk = (leftCn, val, rightCn) => {
    const s = String(val || '');
    const l = leftCn ? (leftCn + (/^[\u4e00-\u9fff（《“【）》”】：；，。！？、—]/.test(s) || /[（《“【）》”】：；，。！？、—]$/.test(leftCn) ? '' : ' ')) : '';
    const r = rightCn ? ((/[\u4e00-\u9fff（《“【）》”】：；，。！？、—]$/.test(s) || /^[（《“【）》”】：；，。！？、—]/.test(rightCn) ? '' : ' ') + rightCn) : '';
    return l + s + r;
  };


  // 安全首尾空白保留替换：使用 indexOf + slice 彻底根除 String.prototype.replace 的 $$ / $& 模板注入漏洞
  function replaceTrimmed(text, trimmed, fixed) {
    if (text === trimmed) return fixed;
    const idx = text.indexOf(trimmed);
    if (idx === -1) return fixed;
    return text.slice(0, idx) + fixed + text.slice(idx + trimmed.length);
  }

  // 统一配额重置时长格式化（严格附带单词边界 \b，修复 "3 天ays" 并支持秒级单位）
  function formatDurationCn(str) {
    return String(str).trim()
      .replace(/^<\s*1\s*m(?:in(?:ute)?s?)?$/i, '不到 1 分钟')
      .replace(/(\d+)\s*d(?:ays?)?\b/gi, '$1 天 ')
      .replace(/(\d+)\s*h(?:(?:ou)?rs?)?\b/gi, '$1 小时 ')
      .replace(/(\d+)\s*m(?:in(?:ute)?s?)?\b(?!\s*o)/gi, '$1 分钟 ')
      .replace(/(\d+)\s*s(?:ec(?:ond)?s?)?\b/gi, '$1 秒 ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatLimitDurationCn(str) {
    const raw = String(str || '').trim();
    if (/^less than a minute$/i.test(raw)) return '不到 1 分钟';
    return formatDurationCn(raw.replace(/,\s*/g, ' '));
  }

  // 自动化摘要由客户端按英文星期和 12 小时制拼接。只转换显示格式，不换算时区。
  const SCHEDULE_DAYS = new Map([
    ['sun', '周日'], ['mon', '周一'], ['tue', '周二'], ['wed', '周三'],
    ['thu', '周四'], ['fri', '周五'], ['sat', '周六'],
    ['sundays', '周日'], ['mondays', '周一'], ['tuesdays', '周二'], ['wednesdays', '周三'],
    ['thursdays', '周四'], ['fridays', '周五'], ['saturdays', '周六']
  ]);

  const SCHEDULE_SURFACE_MAP = {
    'this computer': '本机',
    remote: '远程',
    cloud: '云端',
    'personal agents': '个人智能体',
    'team agents': '团队智能体'
  };

  const EFFORT_SUFFIX_MAP = {
    Low: '低',
    Medium: '中',
    High: '高',
    Extra: '超高',
    Max: '最高'
  };

  function formatModelEffortLabel(label) {
    const m = /^([^\r\n·]{2,80}) · (Low|Medium|High|Extra|Max)$/.exec(label);
    return m ? m[1] + ' · ' + EFFORT_SUFFIX_MAP[m[2]] : label;
  }

  // 自动化表单把缺项用逗号拼成一段。仅翻译内置项，保留自定义触发器的字段名。
  const AUTOMATION_FIELDS = new Map([
    ['title', '标题'], ['unique title', '未被占用的标题'], ['name', '名称'], ['unique name', '未被占用的名称'],
    ['available run location', '可用的运行位置'], ['project', '项目'], ['account connection', '账户连接'],
    ['trigger', '触发器'], ['instructions', '指令'], ['prompt', '提示词'], ['valid schedule', '有效的运行计划']
  ]);

  function formatAutomationFields(items) {
    // 该选项自身含有两个逗号，必须在拆分字段前识别完整短语。
    const expanded = items.replace(/(^|, )hourly, daily, or weekly schedule(?=, |$)/g, '$1运行计划（每小时、每天或每周）');
    const fields = expanded.split(', ');
    if (expanded === items && !fields.some(field => AUTOMATION_FIELDS.has(field))) return null;
    return fields.map(field => AUTOMATION_FIELDS.get(field) || field).join('、');
  }

  // 消息队列的等待原因可能包含自定义任务标题。只翻译数量，保留标题和其中的标点。
  function formatQueueBlockers(value) {
    if (value === 'background work') return '后台任务完成';
    const agents = /^(\d+) subagents?$/.exec(value);
    if (agents) return agents[1] + ' 个子智能体';
    const tasks = /^(?:(\d+) subagents? and )?(\d+) background tasks?: (.+)$/.exec(value);
    if (!tasks) return null;
    const [, count, total, titles] = tasks;
    // 客户端最多展示两个标题，只有与总数相符的 +N more 才是界面后缀。
    const detail = titles.replace(/, \+(\d+) more$/, (part, more) =>
      Number(total) > 2 && Number(total) === Number(more) + 2 ? '，另有 ' + more + ' 个' : part);
    return (count ? count + ' 个子智能体和 ' : '') + total + ' 个后台任务完成（' + detail + '）';
  }

  function formatScheduleDays(value) {
    const days = value.toLowerCase();
    if (days === 'daily') return '每天';
    if (days === 'weekdays') return '周一至周五';
    if (days === 'weekends') return '周末';
    const parts = days.split(/, | and /);
    const hasRange = parts.some(part => part.includes('–'));
    const formatted = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.includes('–')) {
        const rangeParts = part.split('–');
        if (rangeParts.length !== 2) return null;
        const start = SCHEDULE_DAYS.get(rangeParts[0]);
        const end = SCHEDULE_DAYS.get(rangeParts[1]);
        if (!start || !end) return null;
        formatted.push(start + '至' + end);
      } else {
        const label = SCHEDULE_DAYS.get(part);
        if (!label) return null;
        formatted.push(label);
      }
    }
    if (!formatted.length) return null;
    return hasRange ? formatted.join('、') : '每' + formatted.join('、');
  }

  function formatScheduleTime(value) {
    const match = /^(1[0-2]|[1-9])(?::([0-5]\d))?[ \u202f](AM|PM)$/.exec(value);
    if (!match) return null;
    const hour = Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0);
    return String(hour).padStart(2, '0') + ':' + (match[2] || '00');
  }

  // 自动化列表、预告和历史记录共用同一组日期。只转换显示格式，保留客户端选定的时区。
  const RUN_MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const RUN_RELATIVE_DAYS = new Map([['today', '今天'], ['tomorrow', '明天'], ['yesterday', '昨天']]);

  function formatRunDate(value) {
    const day = value.toLowerCase();
    const label = RUN_RELATIVE_DAYS.get(day) || SCHEDULE_DAYS.get(day.length === 3 ? day : day + 's');
    if (label) return label;
    const date = /^([A-Z][a-z]{2,8}) ([1-9]|[12]\d|3[01])(?:, (\d{4}))?$/.exec(value);
    if (!date) return null;
    const month = RUN_MONTHS.findIndex(name => name === date[1] || name.slice(0, 3) === date[1]) + 1;
    // 缺少年份时允许闰日。不能让 Date 自动把无效日期滚到下个月。
    if (!month || Number(date[2]) > new Date(Date.UTC(Number(date[3] || 2000), month, 0)).getUTCDate()) return null;
    return (date[3] ? date[3] + '年' : '') + month + '月' + date[2] + '日';
  }

  function formatRunTimestamp(value) {
    const match = /^(.{3,24}?),? (\d{1,2}:\d{2}[ \u202f][AP]M)$/.exec(value);
    if (!match) return formatRunDate(value);
    const date = formatRunDate(match[1]);
    const time = formatScheduleTime(match[2]);
    return date && time ? date + ' ' + time : null;
  }

  function formatNextRun(day, clock) {
    const date = formatRunDate(day);
    const parts = /^(\d{1,2}:\d{2}[ \u202f][AP]M)(?: ([^\r\n]{1,80}))?$/.exec(clock);
    const time = parts && formatScheduleTime(parts[1]);
    if (!date || !time) return null;
    return '下次运行：' + date + ' ' + time + ' 左右' + (parts[2] ? '（' + parts[2] + '）' : '');
  }

  function formatHourlySchedule(minute) {
    return minute ? '每小时 ' + minute + ' 分执行一次' : '每小时一次';
  }

  function formatAutomationSchedule(value) {
    if (value.length > 360) return null;
    let body = value;
    let tailSuffix = '';
    const dotTail = /\s+·\s+([^\r\n·]{1,60})$/.exec(body);
    if (dotTail) {
      const rawTail = dotTail[1].trim();
      const mappedTail = SCHEDULE_SURFACE_MAP[rawTail.toLowerCase()];
      const isZoneTail = /^(?:[A-Z]{2,5}(?:[+-]\d{1,2}(?::\d{2})?)?|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(rawTail);
      if (mappedTail || isZoneTail) {
        tailSuffix = ' · ' + (mappedTail || rawTail);
        body = body.slice(0, dotTail.index);
      }
    }
    const zone = body.match(/ (?:[A-Z]{2,5}(?:[+-]\d{1,2}(?::\d{2})?)?|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/);
    const zoneSuffix = zone && zone[0] !== ' AM' && zone[0] !== ' PM' ? zone[0] : '';
    const suffix = zoneSuffix + tailSuffix;
    const source = body.slice(0, body.length - zoneSuffix.length);

    const range = /^Every hour, (.{4,8}) to (.{4,8})(?:, on (.+))?$/i.exec(source);
    if (range) {
      const start = formatScheduleTime(range[1]);
      const end = formatScheduleTime(range[2]);
      const days = formatScheduleDays(range[3] || 'daily');
      if (!start || !end || !days) return null;
      return days + ' ' + start + ' 至 ' + end + '，每小时一次' + suffix;
    }

    const hourly = /^Every hour(?: at :([0-5]\d))?(?: on (.+))?$/i.exec(source);
    if (hourly) {
      if (hourly[2]) {
        const days = formatScheduleDays(hourly[2]);
        if (!days) return null;
        return days + '，' + formatHourlySchedule(hourly[1]) + suffix;
      }
      if (hourly[1] || suffix) {
        return (hourly[1] ? formatHourlySchedule(hourly[1]) : '每小时') + suffix;
      }
      return '每小时';
    }
    const interval = /^Every (\d+) (hours?|minutes?)(?: on (.+))?$/i.exec(source);
    if (interval) {
      const unit = interval[2].toLowerCase().startsWith('hour') ? '小时' : '分钟';
      if (interval[3]) {
        const days = formatScheduleDays(interval[3]);
        if (!days) return null;
        return days + '，每 ' + interval[1] + ' ' + unit + '一次' + suffix;
      }
      if (suffix) {
        return '每 ' + interval[1] + ' ' + unit + '一次' + suffix;
      }
      return null;
    }

    const at = /^(.{3,60}) at (.+)$/.exec(source);
    if (!at) return null;
    const monthly = /^Monthly on the ([1-9]|[12]\d|3[01])(?:st|nd|rd|th)$/i.exec(at[1]);
    const days = monthly ? '每月 ' + monthly[1] + ' 日' : formatScheduleDays(at[1]);
    if (!days) return null;
    const times = at[2].split(/, | and /).map(formatScheduleTime);
    if (times.some(time => !time)) return null;
    return days + ' ' + times.join('、') + suffix;
  }

  const ENGLISH_MONTHS = {
    january: 1, jan: 1,
    february: 2, feb: 2,
    march: 3, mar: 3,
    april: 4, apr: 4,
    may: 5,
    june: 6, jun: 6,
    july: 7, jul: 7,
    august: 8, aug: 8,
    september: 9, sep: 9, sept: 9,
    october: 10, oct: 10,
    november: 11, nov: 11,
    december: 12, dec: 12,
  };

  function parseEnglishDateCn(rawDate) {
    const m = String(rawDate || '').trim().match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?$/i);
    if (!m) return null;
    const month = ENGLISH_MONTHS[m[1].toLowerCase()];
    const day = Number(m[2]);
    if (!month || day < 1 || day > 31) return null;
    const year = m[3];
    return (year ? year + ' 年 ' : '') + month + ' 月 ' + day + ' 日';
  }

  const MODEL_LEAVING_SUBJECT_RE = /^(?:this model|(?:Gemini|Claude|GPT|Gemma|Veo|Imagen|Hydrogen|Helium|Lithium|Sonnet|Opus|Haiku|DeepSeek|Qwen|Llama|Mistral|o[134])(?:[\s._/-]|$))/i;

  function formatLeavingSubjectCn(model) {
    const m = String(model || '').trim();
    if (!m || /^this model$/i.test(m)) return '此模型';
    return m + ' ';
  }
  // 历史半中半英残片自愈映射表（保持 dictionary 100% 纯净英文键的同时兼容旧版残片自愈）
  const SELF_HEAL_MAP = {
    'Replace With 新建': '替换为新建',
    '移除 From Split': '从分屏中移除',
    'Split 终端': '拆分终端',
    '新建 Group': '新建分组',
    '创建 Group': '创建分组',
    '移动到 Group': '移动到分组',
    '重命名 Group': '重命名分组',
    '删除 Group': '删除分组',
    '从 Group 中移除': '从分组中移除',
    '向右 Split': '向右分屏',
    '向下 Split': '向下分屏',
    'Advanced 设置': '高级设置',
    'advanced 设置': '高级设置',
    'Developer 工具': '开发者工具',
    'Custom 智能体': '自定义智能体',
    'Ran 命令': '已运行命令',
    'Running 命令': '正在运行命令',
    'No 自动化 yet': '暂无自动化',
    '搜索 shortcuts...': '搜索快捷键...',
    '搜索 shortcuts': '搜索快捷键',
    '清除 and friendly': '清晰友好',
    '清除 and friendly.': '清晰友好。',
    '工具 Permissions': '工具权限',
    '命令 Palette': '命令面板',
    '命令 palette': '命令面板',
    '命令palette': '命令面板'
  };

  // Gemini Live 已知语音音色白名单（防止 Use Default / Use Existing / Use Sandbox 被误译）
  const VOICE_NAMES = new Set([
    'arlo', 'cleo', 'finn', 'fola', 'gero', 'lora', 'neno', 'olin', 'tari',
    'aoede', 'charon', 'fenrir', 'kore', 'leda', 'orus', 'puck', 'zephyr',
    'orbit', 'vale', 'pegasus', 'nova', 'dipper', 'ursa', 'vega', 'capella', 'sirius'
  ]);

  function formatShortcut(sc) {
    if (!sc) return '';
    return sc
      .split('+')
      .map(part => {
        const lp = part.toLowerCase();
        if (lp === 'ctrl') return 'Ctrl';
        if (lp === 'cmd') return 'Cmd';
        if (lp === 'shift') return 'Shift';
        if (lp === 'alt' || lp === 'opt') return part.charAt(0).toUpperCase() + lp.slice(1);
        return part.toUpperCase();
      })
      .join('+');
  }

  const SHORTCUT_SINGLE_KEY_RE = /^(?:Enter|Return|Esc|Escape|Tab|Space|Backspace|Delete|Del|Insert|Ins|Home|End|PageUp|PageDown|Up|Down|Left|Right|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Forward|Back|F(?:[1-9]|1\d|2[0-4])|[^\s])$/;
  const SHORTCUT_MOD_CHORD_RE = /^(?:(?:Ctrl|Cmd|Command|Control|Alt|Opt|Option|Shift|Meta|Super|Win|Fn)\+)+[^\s+]+$/i;
  const SHORTCUT_GLYPH_RE = /[⌘⌥⌃⇧⏎⌫⌦⇥⎋↑↓←→]/;

  function isLikelyShortcutKeys(rawKeys) {
    if (!rawKeys) return false;
    const normalized = rawKeys.trim().replace(/\s*\+\s*/g, '+');
    if (!normalized) return false;
    const tokens = normalized.split(/\s+/);
    if (tokens.length > 4) return false;
    return tokens.every(tok =>
      SHORTCUT_GLYPH_RE.test(tok) ||
      SHORTCUT_MOD_CHORD_RE.test(tok) ||
      SHORTCUT_SINGLE_KEY_RE.test(tok)
    );
  }

  const settingsKeywords = new Map(Object.entries({
    '主题': 'theme', '外观': 'appearance', '深色': 'dark', '浅色': 'light',
    '字体': 'font', '字号': 'font', '缩放': 'zoom', '排版': 'font',
    '模型': 'models', '配额': 'quota', '用量': 'usage', '点数': 'credits', 'AI 点数': 'credits',
    '限额': 'limit', '超额': 'overage', '按量付费': 'overage', '引导模型': 'guided',
    '权限': 'permissions', '预设': 'preset', '审批': 'review', '沙盒': 'sandbox', '沙箱': 'sandbox',
    '网络': 'network', '代理': 'proxy', '终端': 'terminal', '快捷键': 'shortcuts', '键位': 'keybinding',
    '通知': 'notifications', '声音': 'sound', '提示音': 'sound', '语音': 'voice', '麦克风': 'microphone',
    '听写': 'dictation', '音量': 'volume', '语速': 'speed', '更新': 'updates', '自动更新': 'updates',
    '浏览器': 'browser', '下载': 'downloads', '侧栏': 'sidebar', '侧边栏': 'sidebar', '置顶': 'pin',
    '自动置顶': 'auto pin', '排序': 'order', '分组': 'group', '工作区': 'workspace', '工作树': 'worktree',
    '分支': 'fork', '自动换行': 'word wrap', '后台运行': 'background', '托盘': 'tray',
    '隐私': 'hide name', '隐藏姓名与邮箱': 'hide name', '隐藏姓名和邮箱': 'hide name',
    '姓名': 'hide name', '邮箱': 'hide name', '头像': 'hide name', '遥测': 'telemetry',
    '上下文': 'context', '上下文用量': 'context', '压缩': 'compact', 'API 密钥': 'api key', '密钥': 'api key',
    '备用配额重置': 'banked', '受限模式': 'trust', '信任': 'trust', 'Cookie': 'cookie',
    '插件': 'plugins', '扩展': 'plugins', '扩展市场': 'marketplace', '钩子': 'hooks', '技能': 'skills',
    '规则': 'rules', '工作流': 'workflow', '自定义': 'customizations', '自动化': 'automations',
    '远程': 'remote', '远程控制': 'remote', '电脑': 'computer', '计算机': 'computer', '桌面': 'computer',
    '智能体': 'agent', '表情': 'emotes', '像素': 'emotes', '编排器': 'orchestrator',
    '账户': 'account', '账号': 'account', '方案': 'plan', '订阅': 'plan', '企业': 'enterprise',
    '语言': 'language', '显示语言': 'display language', '界面语言': 'display language',
    '回复语言': 'response language', '回答语言': 'response language',
    '记忆': 'memory', '已保存的记忆': 'saved memories', '管理记忆': 'memory',
    '通知角标': 'notification badge', '未读角标': 'notification badge',
    '通知徽章': 'notification badge', '未读徽章': 'notification badge', '云端对话': 'cloud conversations',
    '实验': 'labs', '排队': 'queued', '自动运行': 'auto',
    '对比度': 'contrast', '高对比度': 'high contrast', '配色': 'color', '界面布局': 'layout',
    '设备名称': 'device name', '二维码': 'qr code', '休眠': 'sleep', '版本': 'version',
    '环境变量': 'environment variables', '网络密钥': 'network secrets', '凭据': 'credentials',
    '文件访问': 'file access', '沙盒外': 'unsandboxed', '云端权限': 'cloud preset',
    '营销邮件': 'marketing emails', '清除数据': 'clear data', '余额': 'balance', '预算': 'budget'
  }));

  function lookupSettingsKeywords(query) {
    const q = String(query || '').trim();
    if (!q) return [];
    const exact = settingsKeywords.get(q);
    if (exact) return [exact];
    if (!/[\u3400-\u9fff]/.test(q)) return [];
    const found = [];
    const seen = new Set();
    for (const [cn, en] of settingsKeywords.entries()) {
      if (cn.length >= 2 && (q.includes(cn) || cn.includes(q))) {
        if (!seen.has(en)) {
          seen.add(en);
          found.push(en);
          if (found.length >= 4) break;
        }
      }
    }
    return found;
  }

  function settingsSearchHint(query) {
    const exact = settingsKeywords.get(String(query || '').trim());
    if (exact) return '可试试英文关键词 ' + exact + '。';
    const fuzzy = lookupSettingsKeywords(query);
    if (fuzzy.length > 0) return '可试试英文关键词 ' + fuzzy.join(' / ') + '。';
    return /[\u3400-\u9fff]/.test(query) ? '可试试英文关键词。' : '';
  }

  // 同一页面可能同时挂载多个设置面板，关键词按钮只属于生成它的搜索框。
  const settingsSearchChips = new WeakMap();

  function removeSettingsSearchChips(parent) {
    const chips = settingsSearchChips.get(parent);
    if (!chips) return;
    settingsSearchChips.delete(parent);
    const bar = chips.bar;
    if (!bar) return;
    if (typeof bar.remove === 'function') {
      bar.remove();
    } else if (bar.parentNode && typeof bar.parentNode.removeChild === 'function') {
      bar.parentNode.removeChild(bar);
    } else if (bar.parentElement && typeof bar.parentElement.removeChild === 'function') {
      bar.parentElement.removeChild(bar);
    }
  }

  function syncSettingsSearchQuickChips(emptyEl, query) {
    try {
      if (!emptyEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
      const parent = emptyEl.parentElement;
      if (!parent || typeof parent.querySelector !== 'function') return;
      const keywords = lookupSettingsKeywords(query);
      const current = settingsSearchChips.get(parent);
      const keySig = keywords.join('|');
      if (current && current.emptyEl === emptyEl && current.bar.parentElement === parent && current.keySig === keySig) return;
      removeSettingsSearchChips(parent);
      if (!keywords.length) return;
      const bar = document.createElement('div');
      bar.setAttribute('data-agy-cn-search-chips', 'true');
      bar.setAttribute('data-agy-cn-chip-sig', keySig);
      bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;font-size:12px;';
      const label = document.createElement('span');
      label.textContent = '一键改搜：';
      label.style.opacity = '0.75';
      bar.appendChild(label);
      for (const kw of keywords) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = kw;
        // 保留实际发送给英文搜索的关键词，防止观察器又把 theme 等按钮译成中文。
        if (btn.firstChild) translatedNodes.set(btn.firstChild, kw);
        btn.style.cssText = 'padding:2px 8px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;font-size:11px;opacity:0.85;';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const input = parent.querySelector('input[data-testid="settings-search-input"], input[data-settings-search="true"]');
          if (input && typeof HTMLInputElement !== 'undefined') {
            removeSettingsSearchChips(parent);
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
            if (setter) setter.call(input, kw);
            else input.value = kw;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
          }
        });
        bar.appendChild(btn);
      }
      if (emptyEl.nextSibling) parent.insertBefore(bar, emptyEl.nextSibling);
      else parent.appendChild(bar);
      settingsSearchChips.set(parent, { emptyEl, bar, keySig });
    } catch (_) {}
  }

  const SETTINGS_BREADCRUMB_SCREENS = new Set([
    'general', 'appearance', 'models', 'account', 'application', 'browser',
    'customizations', 'shortcuts', 'keyboard shortcuts', 'notifications',
    'privacy', 'billing', 'workspace', 'project', 'projects', 'workspaces',
    'automations', 'agent access', 'labs', 'computer use', 'remote control',
    'mcp', 'plugins', 'permissions', 'rules', 'skills', 'workflows', 'hooks'
  ]);


  // 4. 动态正则规则按首词/特征索引分桶（保留严格声明顺序优先级，未命中英文文本 O(1) 跳过无关规则）
  const DYNAMIC_RULES = [
    [["no"], (trimmed, text) => {
      if (trimmed.startsWith('No settings match ')) {
            const raw = trimmed.slice('No settings match '.length);
            const wrapped = (raw.startsWith('“') && raw.endsWith('”')) || (raw.length > 1 && raw.startsWith('"') && raw.endsWith('"'));
            const unclosedQuote = !wrapped && (raw.startsWith('“') || raw.startsWith('"'));
            if (raw && !unclosedQuote && !/[\r\n]/.test(raw)) {
              const query = wrapped ? raw.slice(1, -1) : raw;
              const fixed = '未找到与“' + query + '”匹配的设置。' + settingsSearchHint(query);
              if (trimmed.length <= MAX_INLINE_MISS_LEN) cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["general", "appearance", "models", "account", "application", "browser", "customizations", "shortcuts", "keyboard", "notifications", "privacy", "billing", "workspace", "project", "projects", "workspaces", "automations", "agent", "labs", "computer", "remote", "mcp", "plugins", "permissions", "rules", "skills", "workflows", "hooks"], (trimmed, text) => {
      const settingsBreadcrumbMatch = trimmed.match(/^([^›\r\n]{2,40})\s+›\s+([^›\r\n]{2,80})$/);
      if (settingsBreadcrumbMatch) {
        const leftRaw = settingsBreadcrumbMatch[1].trim();
        const rightRaw = settingsBreadcrumbMatch[2].trim();
        if (SETTINGS_BREADCRUMB_SCREENS.has(leftRaw.toLowerCase())) {
          const leftCn = translateString(leftRaw);
          const rightCn = translateString(rightRaw);
          if (leftCn !== leftRaw || rightCn !== rightRaw) {
            const fixed = leftCn + ' › ' + rightCn;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
        }
      }
    }],
    [["add","remove","shortcut"], (trimmed, text) => {
      const shortcutMatch = trimmed.match(/^(Add shortcut|Remove shortcut|Shortcut)(?:\s+(?!for(?:\s|$))(.{1,45}?))?\s+for\s+(.{1,140})$/);
          if (shortcutMatch) {
            const [, operation, keys, action] = shortcutMatch;
            const actionTrimmed = action.trim();
            const validKeys = !keys || isLikelyShortcutKeys(keys);
            if (validKeys && actionTrimmed && !/(?:^|[^.])\.$|[?!]$/.test(actionTrimmed)) {
              const keyPart = keys ? ' ' + keys.trim() : '';
              const fixed = `${SHORTCUT_OP_LABELS[operation]}${keyPart}（${translateString(actionTrimmed)}）`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["hey","welcome","good"], (trimmed, text) => {
      // ===== 首页问候语（3 组模板 × 有/无用户名） =====
          if (/^(?:Hey|Welcome back|Good to see you)/i.test(trimmed)) {
            for (let gi = 0; gi < GREETING_RULES.length; gi++) {
              const gm = GREETING_RULES[gi][0].exec(trimmed);
              if (gm) {
                const fixed = GREETING_RULES[gi][1](gm[1]);
                cacheSet(trimmed, fixed);
                return replaceTrimmed(text, trimmed, fixed);
              }
            }
          }
    }],
    [["your"], (trimmed, text) => {
      // ===== 账号方案提示（Your Plan: xxx） =====
          const mYourPlan = /^Your Plan:\s*(.+)$/i.exec(trimmed);
          if (mYourPlan) {
            const fixed = '当前方案：' + (PLAN_MAP[mYourPlan[1].trim().toLowerCase()] || mYourPlan[1]);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["changes"], (trimmed, text) => {
      // ===== 第三方模型访问与下线公告 =====
          if (/^Changes to third-party model access$/i.test(trimmed)) {
            const fixed = '第三方模型访问方式调整';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+(?:now\s+)?available on paid Pro and Ultra plans\.\s*Third-party model access will no longer be available on your current plan starting on\s*(.+?)\.$/i.exec(trimmed))) {
            const fixed = ((_m, models, d) => {
              const cn = (d || '').replace(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/, (_mm, mon, day, year) => {
                const idx = ENGLISH_MONTHS[mon.toLowerCase()];
                return idx ? (year + ' 年 ' + idx + ' 月 ' + day + ' 日') : d;
              });
              const parts = models.split(/\s+and\s+/i);
              const modelsCn = parts.length === 2 ? parts.join(' 与 ') : parts.join('、');
              return modelsCn + ' 现已在付费 Pro 与 Ultra 方案中提供。自 ' + cn + '起，你当前方案将不再提供第三方模型访问。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/will be removed/i.test(trimmed) && /^(?:((?:(?![.!?]\s).)*(?![.!?]\s)\S)\s+)?will be removed(?:\s+from Antigravity)?\s+on\s+(.+?)\.?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(?:((?:(?![.!?]\s).)*(?![.!?]\s)\S)\s+)?will be removed(\s+from Antigravity)?\s+on\s+(.+?)\.?$/i, (_m, model, fromAgy, d) => {
              const cn = (d || '').replace(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/, (_mm, mon, day, year) => {
                const idx = ENGLISH_MONTHS[mon.toLowerCase()];
                return idx ? (year + ' 年 ' + idx + ' 月 ' + day + ' 日 ') : (d + ' ');
              }).trim();
              const subj = !model ? '' : (/^this model$/i.test(model.trim()) ? '此模型' : (model.trim() + ' '));
              const suffix = fromAgy ? '从 Antigravity 移除。' : '移除。';
              return subj + '将于 ' + cn + suffix;
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([A-Za-z0-9._ -]*[A-Za-z0-9._-])\s+that\s+may\s+offload\s+routine\s+steps\s+to\s+([A-Za-z0-9._ -]*[A-Za-z0-9._-])\.\s*Same\s+([A-Za-z0-9._ -]*[A-Za-z0-9._-])-level\s+quality,\s*fewer\s+tokens\s+used\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '由 $1 主导，可将常规步骤分流至 $2 执行。保持 $3 级输出质量，消耗更少 Token。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["effort"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Effort isn't adjustable for\s+(.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '无法为 $1 调整思考档位。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["introducing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Introducing\s+((?:Gemini|Claude|GPT|Gemma|Veo|Imagen)(?:\s+[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*){1,5})([!.]?)$/i.exec(trimmed))) {
            const fixed = ((_m, model, punc) => {
              return '全新推出 ' + model + (punc === '!' ? '！' : '');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+currently available to\s+(.+?)\s+subscribers?\.$/i.exec(trimmed))) {
            const fixed = ((_m, models, audience) => {
              const a = String(audience)
                .replace(/\bUltra and paid Pro plans?\b/gi, 'Ultra 与付费 Pro 方案')
                .replace(/\bpaid Pro and Ultra plans?\b/gi, '付费 Pro 与 Ultra 方案')
                .replace(/\band\b/gi, '与')
                .replace(/\bpaid\b/gi, '付费')
                .replace(/\bplans?\b/gi, '方案');
              const lead = /^[A-Za-z0-9]/.test(a) ? ' ' : '';
              const tail = /[A-Za-z0-9]$/.test(a) ? ' ' : '';
              return models + ' 目前仅向' + lead + a + tail + '订阅用户提供。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+(?:is|are)\s+not available (?:on|in) your (?:current )?plan\.$/i.exec(trimmed))) {
            const fixed = ((_m, model) => model + ' 在你当前方案中不可用。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const shortWindowLimitMatch = /^(\d+)\s*([smhd])\s+limit$/i.exec(trimmed);
      if (shortWindowLimitMatch) {
        const unitMap = { s: ' 秒限额', m: ' 分钟限额', h: ' 小时限额', d: ' 天限额' };
        const fixed = shortWindowLimitMatch[1] + unitMap[shortWindowLimitMatch[2].toLowerCase()];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== 用量窗口与配额重置时间 =====
          if ((_rx = /^(.+?),\s*resets?\s+in\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, label, t) => {
              const labelMap = {
                'weekly limit': '每周限额',
                'daily limit': '每日限额',
                'hourly limit': '每小时限额',
                'monthly limit': '每月限额',
                '5-hour limit': '5 小时限额',
                'five-hour limit': '5 小时限额',
                'five hour limit': '5 小时限额'
              };
              const labelCn = labelMap[label.trim().toLowerCase()] || translateString(label.trim());
              return labelCn + '，' + formatDurationCn(t) + '后重置';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^Resets?\s+in\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => formatDurationCn(t) + '后重置').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+(?:\.\d+)?)%\s*left$/i.exec(trimmed))) {
            const fixed = ((_m, pct) => pct + '% 可用').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+(?:\.\d+)?)%\s+remaining$/i.exec(trimmed))) {
            const fixed = ((_m, pct) => pct + '% 剩余').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const m = /^(\d+(?:\.\d+)?)%\s+used$/i.exec(trimmed);
      if (m) {
        const fixed = m[1] + '% 已使用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["your"], (trimmed, text) => {
      // ===== 配额用尽 / 重置切换模型提示（覆盖官方全部变体，兼容 this model 与动态时间戳，避免 \s+(.+?)\s+ 回溯） =====
          const modelQuotaExhaustedMatch = trimmed.match(/^Your quota for[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(will reset on[ \t]+(\S[^\r\n]*?)|has been reached)\.\s*Switch to another available model to continue\.?$/i);
          if (modelQuotaExhaustedMatch) {
            const [, rawModel, , resetAt] = modelQuotaExhaustedMatch;
            const modelText = rawModel.trim();
            const subj = /^this model$/i.test(modelText) ? '此模型' : (modelText + ' ');
            const fixed = resetAt
              ? `${subj}的配额将于 ${resetAt.trim()} 重置。请切换至其他可用模型以继续。`
              : `${subj}的配额已用尽。请切换至其他可用模型以继续。`;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["your"], (trimmed, text) => {
      const modelQuotaStandaloneMatch = trimmed.match(/^Your quota for[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:resets[ \t]+(?:at|on)[ \t]+(\S[^\r\n]*?)|(has been reached))\.?$/i);
          if (modelQuotaStandaloneMatch) {
            const [, rawModel, resetWhen] = modelQuotaStandaloneMatch;
            const modelText = rawModel.trim();
            const subj = /^this model$/i.test(modelText) ? '此模型' : (modelText + ' ');
            const fixed = resetWhen
              ? `${subj}的配额将于 ${resetWhen.trim()} 重置。`
              : `${subj}的配额已用尽。`;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","your","to"], (trimmed, text) => {
      // ===== AI 点数不足 / 基础配额刷新 / 超额启用提示（覆盖官方全部 3 段动态组合，兼容 at least N / more / this model） =====
          if (/^(?:You need (?:at least \d+(?:,\d+)*|more) AI Credits to send messages\.|Your plan['’]s baseline quota will refresh on |Your 5-hour usage limit has been reached\.|To continue using this model now,\s*enable AI Credit overages\.?)/i.test(trimmed)) {
            let rest = trimmed;
            let needPart = '';
            let refreshPart = '';
            let overagePart = '';
      
            const needMatch = rest.match(/^You need (?:at least\s+(\d+(?:,\d+)*)|more)\s+AI Credits to send messages\.\s*To continue using\s+(.+?)\s+now,\s*purchase more AI Credits\.?(?:\s+|$)/i);
            if (needMatch) {
              const [, credits, rawModel] = needMatch;
              const modelText = rawModel.trim();
              const continueClause = /^this model$/i.test(modelText)
                ? '若要立即继续使用此模型，请购买更多 AI 点数。'
                : `若要立即继续使用 ${modelText}，请购买更多 AI 点数。`;
              const needPrefix = credits ? `发送消息至少需要 ${credits} 个 AI 点数。` : '发送消息需要更多 AI 点数。';
              needPart = needPrefix + continueClause;
              rest = rest.slice(needMatch[0].length).trim();
            }
      
            const overageMatch = rest.match(/(?:^|\s+)To continue using this model now,\s*enable AI Credit overages\.?$/i);
            if (overageMatch) {
              overagePart = '若要立即继续使用此模型，请开启 AI 点数超限使用。';
              rest = rest.slice(0, rest.length - overageMatch[0].length).trim();
            }
      
            if (rest) {
              const refreshMatch = rest.match(/^Your plan['’]s baseline quota will refresh on\s+(.+?)\.?$/i);
              const fiveHourMatch = rest.match(/^Your 5-hour usage limit has been reached\.(?:\s+It will refresh on\s+(.+?)\.?)?$/i);
              if (refreshMatch) {
                refreshPart = `您当前方案的基础配额将于 ${refreshMatch[1].trim()} 刷新。`;
                rest = '';
              } else if (fiveHourMatch) {
                refreshPart = fiveHourMatch[1]
                  ? `您的 5 小时用量上限已达，将于 ${fiveHourMatch[1].trim()} 刷新。`
                  : '您的 5 小时用量上限已达。';
                rest = '';
              }
            }
      
            const combined = needPart + refreshPart + overagePart;
            if (combined && !rest) {
              cacheSet(trimmed, combined);
              return replaceTrimmed(text, trimmed, combined);
            }
          }
    }],
    [["use"], (trimmed, text) => {
      // ===== Hydrogen 模型推荐提示（兼容动态下线日期与合法英文日期强校验） =====
          const hydrogenTooltipMatch = trimmed.match(/^Use Hydrogen for better quality with lower quota usage\.(?:\s+(.+))?$/i);
          if (hydrogenTooltipMatch) {
            const [, trailingText = ''] = hydrogenTooltipMatch;
            const leavingMatch = /leaving on\s+/i.test(trailingText)
              ? trailingText.match(/^(?:(.*?\S)\s+)?(?:is\s+)?leaving on\s+(.+?)\.?$/i)
              : null;
            let fixed = '使用 Hydrogen 可获得更好的质量，同时消耗更少配额。';
            const leavingDateCn = leavingMatch ? parseEnglishDateCn(leavingMatch[2]) : null;
            if (leavingMatch && leavingDateCn) {
              fixed += formatLeavingSubjectCn(leavingMatch[1]) + '将于 ' + leavingDateCn + '下线。';
            } else if (trailingText) {
              fixed += translateString(trailingText);
            }
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 模型下线日期提示（严格要求合法英文月日日期 + 已知模型/this model 约束，杜绝误伤自然英文句子） =====
          const modelLeavingMatch = /leaving on\s+/i.test(trimmed)
            ? trimmed.match(/^(?:(.*?\S)\s+)?(?:is\s+)?leaving on\s+(.+?)\.?$/i)
            : null;
          if (modelLeavingMatch) {
            const [, rawModel, rawDate] = modelLeavingMatch;
            const dateCn = parseEnglishDateCn(rawDate);
            const modelTrimmed = (rawModel || '').trim();
            const subjectOk = !modelTrimmed || (modelTrimmed.length <= 64 && MODEL_LEAVING_SUBJECT_RE.test(modelTrimmed));
            if (dateCn && subjectOk) {
              const fixed = formatLeavingSubjectCn(modelTrimmed) + '将于 ' + dateCn + '下线。';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["available"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Available AI Credits:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '可用 AI 点数：' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["use"], (trimmed, text) => {
      // ===== 声音选择弹窗按钮（严格限定已知语音音色白名单，防止误伤 Use Default / Use Sandbox） =====
          if (/^Use\s+([A-Za-z0-9_-]+)$/i.test(trimmed)) {
            const voiceCandidate = trimmed.replace(/^Use\s+/i, '');
            if (VOICE_NAMES.has(voiceCandidate.toLowerCase())) {
              const fixed = '使用 ' + voiceCandidate;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["use"], (trimmed, text) => {
      if (/^Use$/.test(trimmed)) {
            const fixed = '使用';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 键盘快捷键排队提示 =====
          if (trimmed.endsWith('Queues after the turn') && /^(.*?\S)\s+Queues after the turn$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+Queues after the turn$/, (_m, key) => key + ' 在当前轮次结束后排队');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith('Sends immediately') && /^(.*?\S)\s+Sends immediately$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+Sends immediately$/, (_m, key) => key + ' 立即发送');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith('On empty prompt, sends next in queue') && /^(.*?\S)\s+On empty prompt, sends next in queue$/.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+On empty prompt, sends next in queue$/, (_m, key) => key + ' 输入框为空时，发送队列中的下一条');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sets"], (trimmed, text) => {
      // ===== 开发者设置 workspaceUri 说明 =====
          if (/^Sets the .workspaceUri. URL parameter and reloads, repointing the active workspace\./.test(trimmed)) {
            const fixed = '设置 workspaceUri URL 参数并重新加载，从而把当前工作区指向新的位置。可从已有项目中选择文件夹，或输入自定义 URI（例如 file:///path/to/workspace）。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["quote"], (trimmed, text) => {
      let _rx;
      // ===== 对话区选中文本浮动引用按钮与 /btw 提问按钮（支持多修饰键如 Ctrl+Shift+L） =====
          if ((_rx = /^Quote(?:\s+((?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+))?$/i.exec(trimmed))) {
            const fixed = ((_m, shortcut) => {
              return shortcut ? ('引用 ' + formatShortcut(shortcut)) : '引用';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ask"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ask(?:\s+|\s*\/\s*)btw(?:\s+((?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+))?$/i.exec(trimmed))) {
            const fixed = ((_m, shortcut) => {
              return shortcut ? ('通过 /btw 提问 ' + formatShortcut(shortcut)) : '通过 /btw 提问';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send","queue"], (trimmed, text) => {
      // ===== 输入框发送按钮快捷键悬浮提示（Send Message / Queue Message / Send Immediately + Enter/Ctrl+Enter/⌘⏎/⌥⏎） =====
          const sendTooltipMatch = trimmed.match(/^(Send Message|Queue Message|Send Immediately)\s+(\(?(?:(?:Ctrl|Cmd|Alt|Shift|Option|Meta)\+)*Enter\)?|\(?[⌘⌥⌃⇧]*[⏎↵]\)?)$/i);
          if (sendTooltipMatch) {
            const sendActionMap = {
              'send message': '发送消息',
              'queue message': '排队发送消息',
              'send immediately': '立即发送',
            };
            const fixed = sendActionMap[sendTooltipMatch[1].toLowerCase()] + ' ' + sendTooltipMatch[2];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sort"], (trimmed, text) => {
      // ===== 置顶对话排序菜单动态双重保障 =====
          if (/^Sort By$/i.test(trimmed)) {
            const fixed = '排序方式';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^Last Updated$/i.test(trimmed)) {
            const fixed = '最近更新';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["custom"], (trimmed, text) => {
      if (/^Custom Order$/i.test(trimmed)) {
            const fixed = '自定义排序';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["developer"], (trimmed, text) => {
      // ===== 扩展市场分类货架与自动化面板动态保障 =====
          if (/^Developer\s+(?:Tools|工具)$/i.test(trimmed)) {
            const fixed = '开发者工具';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No\s+(?:automations?|自动化)\s+yet$/i.test(trimmed)) {
            const fixed = '暂无自动化';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["google"], (trimmed, text) => {
      if (/^Google does not control the availability or functionality of third party developer tools\..*found here:\s*$/i.test(trimmed)) {
            const fixed = 'Google 不控制第三方开发者工具的可用性或功能。连接到你的 Antigravity 实例的第三方开发者工具数据可能会与 Google 共享。Google 将根据 Google 隐私权政策保护此类数据，详情请参阅：';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search customizations\.{1,3}$/i.test(trimmed)) {
            const fixed = '搜索自定义项...';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["search","__other__"], (trimmed, text) => {
      if (/^(?:Search|搜索)\s+shortcuts\.{1,3}$/i.test(trimmed)) {
            const fixed = '搜索快捷键...';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure\s+allowed\s+and\s+denied\s+URLs\s+for\s+the\s+browser\s+subagent\s*\(invoked\s+with\s+\/browser\)\.\s*Requires\s+Google\s+Chrome\.?$/i.test(trimmed)) {
            const fixed = '配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要 Google Chrome。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["choose"], (trimmed, text) => {
      if (/^Choose\s+Antigravity(?:'s)?\s+Voice$/i.test(trimmed)) {
            const fixed = '选择 Antigravity 的声音';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["clear","__other__"], (trimmed, text) => {
      if (/^(?:Clear|清除)\s+and\s+friendly$/i.test(trimmed)) {
            const fixed = '清晰友好';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["modified"], (trimmed, text) => {
      // ===== 设置面板与删除项目对话统计动态规则（严格锚定，杜绝劫持命令行/日志文本与空白回溯） =====
          if (/^Modified\s+in\s+([a-zA-Z0-9_\-/.]+)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Modified\s+in\s+([a-zA-Z0-9_\-/.]+)$/i, '已在 $1 中修改');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+active[ \t]+conversations?[ \t]+and[ \t]+(\d+)[ \t]+archived[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个活跃对话与 $3 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+active[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个活跃对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently","__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:Permanently delete|永久删除)[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(?:including|包括|包含)[ \t]+(\d+)[ \t]+archived[ \t]+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '永久删除 $1，包含 $2 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(?:(?:including|包括|包含)\s+)?(\d+)\s+active\s+conversations?\s+and\s+(\d+)\s+archived\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '包含 $1 个活跃对话与 $2 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+active\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个活跃对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+archived\s+conversations?([.。]?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个已归档对话。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reconnecting"], (trimmed, text) => {
      let _rx;
      // ===== 远程 SSH 交互与连接状态动态保障（长句在前，防止被短句遮蔽） =====
          if ((_rx = /^Reconnecting to (.+?)(?:\.{1,3}|[…⋯])?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在重新连接到 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["disconnected"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Disconnected from (.+?)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已断开与 $1 的连接');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agents"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agents keep running on (.+?) unless its server stopped\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '智能体将在 $1 上继续运行（除非其服务端已停止）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agents"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agents keep running on (.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '智能体将在 $1 上继续运行。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connect"], (trimmed, text) => {
      if (/^Connect to Google Workspace, including Docs, Sheets, Slides, Drive, Calendar(?:, and Gmail)?[.…⋯]?$/i.test(trimmed)) {
            const fixed = '连接到 Google Workspace，包括 Google 文档、表格、幻灯片、云端硬盘、日历' + (trimmed.includes('Gmail') ? '和 Gmail。' : '。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["stop"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stop the Antigravity server on (.+?)\?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '停止 $1 上的 Antigravity 服务端？');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      // ===== 对话排队发送、模型档位、侧边提问、Worktree 与工具动态匹配 =====
          if ((_rx = /^Send\s+all\s*\((\d+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '全部发送 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      if (/^Send\s+all$/i.test(trimmed)) {
            const fixed = '全部发送';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 项目选择器克隆子菜单副标题（gad(): `${repoLabel} · Clone locally` / `Open in Remote` / `Cloning locally…`）
          // 必须前置高于下方档位/状态 `·` 规则，并短路已译中文确保二次幂等且绝不误伤如 Max/Low/High/Compacting 等仓库名
          if (trimmed.includes('·') && /^([^\r\n]*\S)\s*·\s*(Clone locally|Open in Remote|Cloning locally…|Cloning locally\.\.\.|克隆到本地|在远程打开|正在克隆到本地…|正在克隆到本地\.\.\.)$/.test(trimmed)) {
            const cloneActMap = {
              'Clone locally': '克隆到本地',
              'Open in Remote': '在远程打开',
              'Cloning locally…': '正在克隆到本地…',
              'Cloning locally...': '正在克隆到本地...',
            };
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s*·\s*(Clone locally|Open in Remote|Cloning locally…|Cloning locally\.\.\.|克隆到本地|在远程打开|正在克隆到本地…|正在克隆到本地\.\.\.)$/,
              (_m, repoLabel, act) => repoLabel + ' · ' + (cloneActMap[act] || act)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["purchase","send","sign","delete","share","sensitive"], (trimmed, text) => {
      if (/^(Purchase|Send|Sign in|Delete|Share|Sensitive action)\s*·\s*(click|type|press|scroll|key|submit)$/i.test(trimmed)) {
            const actMap = { purchase: '购买', send: '发送', 'sign in': '登录', delete: '删除', share: '共享', 'sensitive action': '敏感操作' };
            const opMap = { click: '点击', type: '输入', press: '按键', scroll: '滚动', key: '按键', submit: '提交' };
            const fixed = trimmed.replace(
              /^(Purchase|Send|Sign in|Delete|Share|Sensitive action)\s*·\s*(click|type|press|scroll|key|submit)$/i,
              (_m, a, o) => (actMap[a.toLowerCase()] || a) + ' · ' + (opMap[o.toLowerCase()] || o)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 浏览器指针状态（前置高于档位 `·` 规则，排除 Agent: 专属前缀并短路已译中文状态确保二次幂等，避免 "Max · 输入中" 把智能体名 Max 误译为“最高”）
          if (trimmed.includes('·') && !/^Agent:\s*/i.test(trimmed)) {
            const mPtr = trimmed.match(/^([^\r\n·]{1,60})(?:\s+·\s+(press|select|typing|scroll ↕|pointer|looking|点击|选择|输入中|滚动 ↕|指针|查看中))?(?:\s+·\s+(waiting for the pointer|等待光标))?$/);
            if (mPtr && (mPtr[2] || mPtr[3])) {
              const intentMap237 = {
                press: '点击',
                select: '选择',
                typing: '输入中',
                'scroll ↕': '滚动 ↕',
                pointer: '指针',
                looking: '查看中'
              };
              const fixed = mPtr[1].trimEnd() +
                (mPtr[2] ? ' · ' + (intentMap237[mPtr[2]] || mPtr[2]) : '') +
                (mPtr[3] ? ' · 等待光标' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["low","medium","high","xhigh","extra","max"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Low|Medium|High|XHigh|Extra\s+High|Extra|Max)\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, tier, ctx) => {
                      const ctxTrim = ctx.trim();
              const mAgentTile = ctxTrim.match(/^(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i);
              if (mAgentTile) {
                const actCn = /focus/i.test(mAgentTile[2]) ? '聚焦此视图' : '返回全部智能体';
                return (TIER_MAP[tier.trim().toLowerCase()] || tier) + ' · ' + translateString(mAgentTile[1]) + '（' + actCn + '）';
              }
              return (TIER_MAP[tier.trim().toLowerCase()] || tier) + ' · ' + ctx;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+models\s+selected$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已选择 $1 个模型');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^\+(\d+)\s+attachments?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '+$1 个附件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Send\s+now:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '立即发送：' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["view"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^View\s+Diff\s+for\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '查看 ' + v + ' 的差异').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["there"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^There was an error determining the code changes that this undo action will make:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '确定此撤销操作将产生的代码更改时出错：' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["step"], (trimmed, text) => {
      let _rx;
      // ===== 自动化调度、分步向导与侧边提问动态保障（已修复全部单反斜杠漏转义） =====
          if ((_rx = /^Step\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '第 $1 步，共 $2 步');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit side question title:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '编辑侧边提问标题：' + t.trim()).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reply"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reply to\s+(.+?)(?:\s+\(Esc to minimize\))?$/i.exec(trimmed))) {
            const fixed = '回复 ' + _rx[1] + (/\(Esc to minimize\)$/i.test(trimmed) ? '（按 Esc 最小化）' : '');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["new","create"], (trimmed, text) => {
      if (/^(?:New|Create)\s+(automation|scheduled task)$/i.test(trimmed)) {
            const isCreate = /^Create/i.test(trimmed);
            const isAuto = /automation$/i.test(trimmed);
            const fixed = (isCreate ? '创建' : '新建') + (isAuto ? '自动化' : '定时任务');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["next"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Next run (today|tomorrow) around (.+)$/i.exec(trimmed))) {
            const fixed = formatNextRun(_rx[1], _rx[2]) ||
              '下次运行：' + (/today/i.test(_rx[1]) ? '今天 ' : '明天 ') + _rx[2] + ' 左右';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["next"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Next run on (.+?) around (.+)$/i.exec(trimmed))) {
            const fixed = formatNextRun(_rx[1], _rx[2]) || applyAnchoredMatch(_rx, '下次运行：$1 $2 左右');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [['every', 'monthly', 'daily', 'weekdays', 'weekends', ...SCHEDULE_DAYS.keys()], (trimmed, text) => {
      const fixed = formatAutomationSchedule(trimmed);
      if (!fixed) return;
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }],
    [["every"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Every\s+(\d+)\s+(hours?|minutes?)(?:\s+on\s+(.+))?$/i.exec(trimmed))) {
            const fixed = ((_m, n, u, d) => '每 ' + n + (/hour/i.test(u) ? ' 小时' : ' 分钟') + (d ? '（' + d + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["daily","weekdays","weekends"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Daily|Weekdays|Weekends) at (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, p, t) => {
              const map = { daily: '每天 ', weekdays: '每个工作日 ', weekends: '每个周末 ' };
              return (map[p.toLowerCase()] || p + ' ') + t;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["monthly"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Monthly on the\s+(\d+)(?:st|nd|rd|th)\s+at\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '每月 $1 日 $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["not"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Not connected to (.+?)$/i.exec(trimmed))) {
            const fixed = ((_m, h) => '未连接到 ' + h).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["compacting"], (trimmed, text) => {
      let _rx;
      // ===== 侧边栏、分支、浏览器与 Hooks 动态短语 =====
          if ((_rx = /^Compacting\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, dur) => '正在压缩上下文 · ' + dur).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["model"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Model unavailable,\s*retrying(?:\s+in\s+(\d+s))?(?:\s*\(attempt\s+(\d+)\/(\d+)\))?$/i.exec(trimmed))) {
            const fixed = ((_m, waitSec, cur, max) => {
                const base = waitSec ? ('模型暂不可用，将在 ' + waitSec + ' 后重试') : '模型暂不可用，正在重试';
                return (cur && max) ? (base + '（第 ' + cur + '/' + max + ' 次尝试）') : base;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["using"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Using browser\s*\((\d+s)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在使用浏览器 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["using"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Using browser\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, target) => {
              const t = target
                .replace(/^Thinking\s*\((\d+s)\)[.…]*$/i, '思考中 ($1)…')
                .replace(/^Thinking[.…]*$/i, '思考中…');
              return '正在使用浏览器 · ' + t;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["marked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Marked\s+(\d+)\s+conversations?\s+as\s+read$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已将 $1 个对话标为已读');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+pinned\s+conversations?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个置顶对话');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["detached"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Detached at\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, rev) => '游离于 ' + rev).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["branch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Branch,\s*current:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, br) => '分支，当前：' + br).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No handlers configured for\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, ev) => '尚未为 ' + ev + ' 配置处理程序').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Add New Handler to\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, ev) => '向 ' + ev + ' 添加新处理程序').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["managed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Managed by the[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+(automation|plugin)$/i.exec(trimmed))) {
            const fixed = ((_m, name, kind) => {
              return /automation/i.test(kind) ? ('由自动化任务 ' + name + ' 托管') : ('由插件 ' + name + ' 托管');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== 扩展市场通用模式匹配 =====
          if ((_rx = /^(.*\S)\s+plugin for Antigravity$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'Antigravity 的 $1 插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The first (.+) tool call opens a browser window to authorize your workspace[.。]?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '首次调用 $1 工具时会打开浏览器窗口以授权你的工作区。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["teamwork"], (trimmed, text) => {
      if (trimmed.startsWith("Teamwork Graph CLI is Atlassian's agent-first interface")) {
            const fixed = "Teamwork Graph CLI 是 Atlassian 专为智能体打造的工作上下文接口：汇集 Jira 议题、Confluence 页面、Bitbucket PR 以及连接的第三方数据源。专为 Antigravity 等编码智能体量身定制，由 Atlassian 上下文图谱驱动。试试说：“根据此 PR 起草一个 Jira issue 并关联到史诗”。安装后运行 /twg-setup 将 Atlassian Teamwork Graph CLI 连接到 Antigravity。";
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See\s+(\d+)\s+more$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '查看其余 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+less$/i.test(trimmed)) {
            const fixed = '收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+more\s+in\s+(.+)$/i.test(trimmed)) {
            const rawGroup = trimmed.replace(/^See\s+more\s+in\s+/i, '').trim();
            const groupCn = /^See\s+(?:more|less)\s+in\s+/i.test(rawGroup) ? rawGroup : translateString(rawGroup);
            const fixed = '在“' + groupCn + '”中查看更多';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      if (/^See\s+less\s+in\s+(.+)$/i.test(trimmed)) {
            const rawGroup = trimmed.replace(/^See\s+less\s+in\s+/i, '').trim();
            const groupCn = /^See\s+(?:more|less)\s+in\s+/i.test(rawGroup) ? rawGroup : translateString(rawGroup);
            const fixed = '在“' + groupCn + '”中收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["install"], (trimmed, text) => {
      // 收紧后的 Install / Uninstall 动态规则：仅允许宾语 <= 3 词且不含连词介词与句末标点
          if (/^Install\s+(.+)$/i.test(trimmed)) {
            const target = trimmed.replace(/^Install\s+/i, '').trim();
            const tWords = target.split(/\s+/);
            if (tWords.length <= 3 && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(target) && !/[.!?]$/.test(target)) {
              const fixed = '安装 ' + translateString(target);
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["uninstall"], (trimmed, text) => {
      if (/^Uninstall\s+(.+)$/i.test(trimmed)) {
            const target = trimmed.replace(/^Uninstall\s+/i, '').trim();
            const tWords = target.split(/\s+/);
            if (tWords.length <= 3 && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(target) && !/[.!?]$/.test(target)) {
              const fixed = '卸载 ' + translateString(target);
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+(?:tools?|工具)\s+enabled$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已启用 $1 个工具');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      if (/^Loading (?:plugin|skill|bundle)[.…]*$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '正在加载插件组合包...' : (/skill/i.test(trimmed) ? '正在加载技能...' : '正在加载插件...');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^(?:Last 提示词|Last Prompt)$/i.test(trimmed)) {
            const fixed = '最新提示词';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+(\d+)\s+days?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 天');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+(\d+)\s+hours?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 小时');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+breakdowns?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示 $1 项明细');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide\s+breakdowns?$/i.test(trimmed)) {
            const fixed = '隐藏明细';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      // ===== 智能体执行标签、工具组与步骤状态动态匹配 =====
          if ((_rx = /^Ran\s+命令:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '已运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+命令:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '正在运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ran\s+(\d+)\s*(?:commands|命令)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+(\d+)\s*(?:commands|命令)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?,\s*edited\s+(\d+)\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const isArt = /artifacts?$/i.test(trimmed);
            const fixed = trimmed.replace(/^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?,\s*edited\s+(\d+)\s+(?:files?|artifacts?)$/i,
              isArt ? '已探索 $1 个文件，已执行 $2 条命令，已编辑 $3 个产物' : '已探索 $1 个文件，已执行 $2 条命令，已编辑 $3 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?,\s*editing\s+(\d+)\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const isArt = /artifacts?$/i.test(trimmed);
            const fixed = trimmed.replace(/^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?,\s*editing\s+(\d+)\s+(?:files?|artifacts?)$/i,
              isArt ? '正在探索 $1 个文件，正在运行 $2 条命令，正在编辑 $3 个产物' : '正在探索 $1 个文件，正在运行 $2 条命令，正在编辑 $3 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*ran\s+commands?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已探索文件、已执行命令、已编辑产物' : '已探索文件、已执行命令、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*running\s+commands?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在探索文件、运行命令、编辑产物' : '正在探索文件、运行命令、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Explored\s+(\d+)\s+files?,\s*ran\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已探索 $1 个文件，已执行 $2 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exploring\s+(\d+)\s+files?,\s*running\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在探索 $1 个文件，正在运行 $2 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*ran\s+commands?$/i.test(trimmed)) {
            const fixed = '已探索文件，已执行命令';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*running\s+commands?$/i.test(trimmed)) {
            const fixed = '正在探索文件，正在运行命令';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      if (/^Running\s+commands?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在运行命令、编辑产物' : '正在运行命令、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      if (/^Ran\s+commands?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已执行命令、已编辑产物' : '已执行命令、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      if (/^Explored\s+files?,\s*edited\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '已探索文件、已编辑产物' : '已探索文件、已编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      if (/^Exploring\s+files?,\s*editing\s+(?:files?|artifacts?)$/i.test(trimmed)) {
            const fixed = /artifacts?$/i.test(trimmed) ? '正在探索文件、编辑产物' : '正在探索文件、编辑文件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Ran\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+(\d+)\s+commands?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在运行 $1 条命令');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["explored"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Explored\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已探索 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exploring"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exploring\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在探索 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已编辑 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["editing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Editing\s+(\d+)\s+files?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在编辑 $1 个文件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited\s+(\d+)\s+artifacts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已编辑 $1 个产物');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["editing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Editing\s+(\d+)\s+artifacts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在编辑 $1 个产物');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ran"], (trimmed, text) => {
      let _rx;
      // ===== 具体工具步骤行模式 =====
          if ((_rx = /^Ran\s+command:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '已运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running\s+command:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, cmd) => '正在运行命令: ' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting for command completion \(up to (\d+) seconds\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待命令执行完成（最多 $1 秒）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rejected"], (trimmed, text) => {
      if (/^Rejected sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '已拒绝向命令发送终止请求' : '已拒绝向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sent"], (trimmed, text) => {
      if (/^Sent (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '已向命令发送终止请求' : '已向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["suggested"], (trimmed, text) => {
      if (/^Suggested sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '建议向命令发送终止请求' : '建议向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sending"], (trimmed, text) => {
      if (/^Sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '正在向命令发送终止请求' : '正在向命令发送输入';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error sending (?:termination request|input) to command$/i.test(trimmed)) {
            const fixed = /termination/i.test(trimmed) ? '向命令发送终止请求时出错' : '向命令发送输入时出错';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled edit to (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消对 ' + f + ' 的编辑').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled creation of (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消创建 ' + f).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled deletion of (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, f) => '已取消删除 ' + f).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["canceled"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Canceled\s+(.+)$/.exec(trimmed)) && !/^(?:creation|edit|deletion|removal|bookmark)\b/i.test(_rx[1])) {
            const fixed = '已取消 ' + _rx[1];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["used"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Used MCP tool:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用 MCP 工具: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["used"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Used tool:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用工具: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["generated"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Generated image:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '生成图像: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["browser"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Browser task:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '浏览器任务: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opened"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opened browser:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '已打开浏览器: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Read URL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '读取 URL: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched web:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '网页搜索: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invoked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invoked subagent:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '调用子智能体: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched for files:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '搜索文件: ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["searched"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Searched for\s+"([^"]+)"$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '搜索: "' + q + '"').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["code"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Code search:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '代码搜索: ' + q).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["internal"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Internal search:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, q) => '内部搜索: ' + q).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["listed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Listed directory\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '列出目录: ' + d).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No more older messages(?:,\s*showing\s+(\d+)\s+of\s+(\d+))?$/i.exec(trimmed))) {
            const fixed = ((_m, a, b) => {
              return a && b ? ('已无更早的历史消息（共显示 ' + a + ' / ' + b + ' 条）') : '已无更早的历史消息';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select model,\s*current:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, m) => '选择模型，当前为: ' + m).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opens"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opens external link:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, u) => '打开外部链接: ' + u).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const cloudSignInsMatch = trimmed.match(
            /^Sign-ins to (.+?) are kept in the cloud with your account\.?(?:\s+(Other credentials stay on this machine\.?))?(?:\s+(Credentials are only sent to the domains listed\.?))?$/i
          );
          if (cloudSignInsMatch) {
            let fixed = '登录到 ' + cloudSignInsMatch[1] + ' 的凭据将随你的账户保存在云端。';
            if (cloudSignInsMatch[2]) fixed += '其他凭据仅保存在本机。';
            if (cloudSignInsMatch[3]) fixed += '凭据只会发送到下方列出的域名。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["site"], (trimmed, text) => {
      const siteDataClearedMatch = trimmed.match(/^Site data cleared for (.+?)\.?$/i);
          if (siteDataClearedMatch) {
            const fixed = '已清除 ' + siteDataClearedMatch[1] + ' 的站点数据。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      const clearSiteDataFailedMatch = trimmed.match(/^Could not clear site data for (.+?)\.?$/i);
          if (clearSiteDataFailedMatch) {
            const fixed = '无法清除 ' + clearSiteDataFailedMatch[1] + ' 的站点数据。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["send"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Send feedback as\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, u) => '以 ' + u + ' 身份发送反馈').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See all\s*\(([^)]+)\)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '查看全部 (' + n + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["see","generation","show","send"], (trimmed, text) => {
      if (/^(See all|Generation Steps|Show submitted|Show more|Send all|Show all)\s*\($/i.test(trimmed)) {
            const prefixMap = {
              'see all': '查看全部 (',
              'generation steps': '生成步骤 (',
              'show submitted': '显示已提交 (',
              'show more': '显示更多 (',
              'send all': '全部发送 (',
              'show all': '显示全部 ('
            };
            const keyLower = trimmed.replace(/\s*\($/, '').toLowerCase();
            if (prefixMap[keyLower]) {
              const fixed = prefixMap[keyLower];
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["load"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Load older messages,\s*showing\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '加载历史消息，正在显示 $1 / $2 条');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["fold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Fold lines\s+([0-9-]+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '折叠第 $1 行');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["continue"], (trimmed, text) => {
      // ===== 远程控制二维码与 WSL 动态提示（严格首尾锚定） =====
          if (/^Continue your work from another device with Remote Control\.\s*Scan the QR code or open the link below\.?$/i.test(trimmed)) {
            const fixed = '借助远程控制从另一台设备继续工作。请扫描下方二维码或打开下方链接。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["scan"], (trimmed, text) => {
      if (/^Scan the QR code or open the link below\.?$/i.test(trimmed)) {
            const fixed = '扫描下方二维码或打开下方链接。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["also"], (trimmed, text) => {
      if (/^Also\s+includes\s+(?:Global\s+Permissions|全局权限)\s+when\s+working\s+in\s+this\s+project\.?$/i.test(trimmed)) {
            const fixed = '在当前项目中工作时，亦继承全局权限配置。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["setting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Setting up WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => {
              const dCn = d
                .replace(/\s+\(Not running\)$/, '（未运行）')
                .replace(/\s+\(Sidecar disabled\)$/, '（Sidecar 已禁用）');
              return '正在配置 WSL: ' + dCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["installing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Installing into\s*(.+?)[….]*$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '正在安装到 ' + d + '…').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This folder belongs to the WSL distro "([^"]+)", but this window is connected to "([^"]+)"\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '此文件夹属于 WSL 发行版“$1”，但当前窗口连接到“$2”。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This location cannot be opened in WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, loc) => '无法在 WSL 中打开此位置: ' + loc).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The WSL distro "([^"]+)" is no longer installed\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'WSL 发行版“$1”已不再安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["antigravity"], (trimmed, text) => {
      if (/^Antigravity opened on Windows instead\.?$/i.test(trimmed)) {
            const fixed = 'Antigravity 已改为在 Windows 本地打开。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connected"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connected to WSL:\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, d) => '已连接到 WSL: ' + d).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^(?:\d+(?:\.\d+)?)?%\s*of the (?:customization )?budget is (?:available|used)[.。]?$/i.test(trimmed)) {
            let fixed = trimmed;
            if (/^%\s*of the (?:customization )?budget is available[.。]?$/i.test(trimmed)) {
              fixed = '% 的自定义额度可用。';
            } else if (/^%\s*of the (?:customization )?budget is used[.。]?$/i.test(trimmed)) {
              fixed = '% 的自定义额度已使用。';
            } else if (/available/i.test(trimmed)) {
              fixed = trimmed.replace(/^(\d+(?:\.\d+)?)%\s*of the (?:customization )?budget is available[.。]?$/i, '自定义额度尚有 $1% 可用。');
            } else if (/used/i.test(trimmed)) {
              fixed = trimmed.replace(/^(\d+(?:\.\d+)?)%\s*of the (?:customization )?budget is used[.。]?$/i, '已使用 $1% 的自定义额度。');
            }
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thought"], (trimmed, text) => {
      let _rx;
      // ===== 思考耗时、文件统计与限额动态匹配 =====
          if ((_rx = /^Thought (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '思考了 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '正在思考 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking\s*\((\d+(?:[smhd]|\s+\d+[smhd])*)\)(?:…|\.\.\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, t) => {
              const hasEllipsis = /(?:…|\.\.\.)$/.test(trimmed);
              return '正在思考 (' + t + ')' + (hasEllipsis ? '…' : '');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["working"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Working\s*·\s*(\d+(?:[smhd]|\s+\d+[smhd])*)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '正在处理 · ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["worked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Worked (?:for|持续) (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '总耗时 ' + t).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^\d+ files? changed(.*)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(\d+) files? changed(.*)$/i, (_m, n, rest) => n + ' 个文件已更改' + rest);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+searches?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 次搜索');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edited (.*) \+(\d+) -(\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, f, a, d) => '编辑 ' + f + ' (+' + a + ' -' + d + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 限额剩余标题动态匹配（补齐 Monthly Limit Remaining）
          if (/^(Weekly|Monthly|Five[- ]Hour|5[- ]Hour|Hourly|Daily)\s+Limit\s+Remaining$/i.test(trimmed)) {
            const lower = trimmed.toLowerCase();
            let fixed = '每周限额剩余';
            if (lower.includes('monthly')) fixed = '每月限额剩余';
            else if (lower.includes('five') || lower.includes('5')) fixed = '5 小时限额剩余';
            else if (lower.includes('hourly')) fixed = '每小时限额剩余';
            else if (lower.includes('daily')) fixed = '每日限额剩余';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","__other__"], (trimmed, text) => {
      // 配额用量与完全刷新提示（置于通用 Limit 规则之前，防止被 <prefix> <period> Limit 截胡为半中半英）
          if (/^(?:You have used some of your|您已使用了部分)\s*(?:weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily|每周|每月|5\s*小时|五小时|每小时|每日)\s*(?:limit|限额)/i.test(trimmed)) {
            let fixed = trimmed
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:weekly|每周)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每周限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:monthly|每月)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每月限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:5[- ]hour|five[- ]hour|5\s*小时|五小时)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分 5 小时限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:hourly|每小时)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每小时限额。')
              .replace(/^(?:You have used some of your|您已使用了部分)\s*(?:daily|每日)\s*(?:limit|限额)[,，.。]?/i, '您已使用了部分每日限额。');
            fixed = fixed.replace(/\s*(?:It will fully refresh in|它将在以下时间后完全刷新)[：:\s]*(.+?)[.。]?$/i, (_m, rest) => {
              return '它将在以下时间后完全刷新：' + formatDurationCn(rest).replace(/\s*,\s*/g, ' ').trim();
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you","your"], (trimmed, text) => {
      // v2.36.0 模型页额度耗尽新句式（You have hit your ... limit / refreshes in / does not currently apply）
          if (/^(?:You have hit your|Your)\s+(?:weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit\b/i.test(trimmed)) {
            const limitCn = (rawType) => {
              const key = String(rawType || '').trim().toLowerCase().replace(/\s+/g, '-');
              if (key === 'weekly') return '每周';
              if (key === 'monthly') return '每月';
              if (key === '5-hour' || key === 'five-hour') return '5 小时';
              if (key === 'hourly') return '每小时';
              if (key === 'daily') return '每日';
              return rawType;
            };
            const formatLimitPhrase = (rawType) => {
              const cn = limitCn(rawType);
              return /^\d/.test(cn) ? ` ${cn}限额` : `${cn}限额`;
            };
            const cleanDuration = (dur) => formatDurationCn(dur).replace(/\s*,\s*/g, ' ').trim();
            const formatAfterDuration = (dur) => {
              const d = cleanDuration(dur);
              return (/^\d/.test(d) ? ' ' : '') + d;
            };
      
            // 句式 0: 独立句 You have hit your <type> limit[.]
            const hitStandaloneMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit\.?$/i
            );
            if (hitStandaloneMatch) {
              const fixed = `您已达到${formatLimitPhrase(hitStandaloneMatch[1])}。`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 A: You have hit your <type> limit, it refreshes in <dur>[.] [If on a supported paid plan, ...]
            const hitRefreshMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit,\s*it refreshes in\s+([^.]+?)(?:\.(?:\s+(If on a supported paid plan,\s*you can use AI credits in the interim or upgrade to a higher tier\.?))?)?$/i
            );
            if (hitRefreshMatch) {
              const [, type, dur, paidPlanTail] = hitRefreshMatch;
              let fixed = `您已达到${formatLimitPhrase(type)}，将在${formatAfterDuration(dur)}后刷新。`;
              if (paidPlanTail) {
                fixed += '若您使用受支持的付费方案，在此期间可使用 AI 点数或升级至更高套餐。';
              }
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 B: You have hit your <typeA> limit, the <typeB> limit does not currently apply. [Your <typeC> limit will fully refresh in <dur>.]
            const hitNoApplyMatch = trimmed.match(
              /^You have hit your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit,\s*the\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit does not currently apply\.?(?:\s+Your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit will fully refresh in\s+(.+?)\.?)?$/i
            );
            if (hitNoApplyMatch) {
              const [, typeA, typeB, typeC, dur] = hitNoApplyMatch;
              let fixed = `您已达到${formatLimitPhrase(typeA)}，当前不适用${formatLimitPhrase(typeB)}。`;
              if (typeC && dur) {
                fixed += `您的${formatLimitPhrase(typeC)}将在${formatAfterDuration(dur)}后完全刷新。`;
              }
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
      
            // 句式 C: 独立拆分的 Your <type> limit will fully refresh in <dur>.
            const fullRefreshMatch = trimmed.match(
              /^Your\s+(weekly|monthly|5[- ]hour|five[- ]hour|hourly|daily)\s+limit will fully refresh in\s+(.+?)\.?$/i
            );
            if (fullRefreshMatch) {
              const [, type, dur] = fullRefreshMatch;
              const fixed = `您的${formatLimitPhrase(type)}将在${formatAfterDuration(dur)}后完全刷新。`;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["gemini"], (trimmed, text) => {
      if (trimmed === 'Gemini limits' || trimmed === 'Gemini limit') {
        const fixed = 'Gemini 限额';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      const mWin = /^Gemini ([0-9a-z,+\s-]{1,80}) limits?$/i.exec(trimmed);
      if (mWin) {
        const rawParts = mWin[1].trim().split(/(?:,\s*|\s+and\s+|\s*\+\s*)/i).filter(Boolean);
        const unitMap = { s: '秒', second: '秒', m: '分钟', minute: '分钟', h: '小时', hour: '小时', d: '天', day: '天' };
        let allValid = rawParts.length > 0;
        const cnParts = [];
        for (let wi = 0; wi < rawParts.length; wi++) {
          const low = rawParts[wi].trim().toLowerCase();
          if (low === 'daily') cnParts.push('每日');
          else if (low === 'weekly') cnParts.push('每周');
          else {
            const um = low.match(/^(\d+)(?:-(second|minute|hour|day)|(s|m|h|d))$/);
            if (!um) { allValid = false; break; }
            cnParts.push(um[1] + ' ' + unitMap[um[2] || um[3]]);
          }
        }
        if (allValid) {
          let joined = cnParts[0];
          for (let wi = 1; wi < cnParts.length; wi++) {
            joined += (/^\d/.test(cnParts[wi]) ? '与 ' : '与') + cnParts[wi];
          }
          const fixed = 'Gemini ' + joined + '限额';
          cacheSet(trimmed, fixed);
          return replaceTrimmed(text, trimmed, fixed);
        }
      }
    }],
    [null, (trimmed, text) => {
      if (!/^(?:You\s+have|Your)\b/i.test(trimmed) && /^(.*?\S)\s+(Weekly|Five[- ]Hour|5[- ]Hour|\d+[- ]?Hour|\d+h|Hourly|Daily|Monthly)\s+Limit(\s+Remaining)?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s+(Weekly|Five[- ]Hour|5[- ]Hour|(\d+)[- ]?Hour|(\d+)h|Hourly|Daily|Monthly)\s+Limit(\s+Remaining)?$/i, (_m, prefix, period, h1, h2, rem) => {
              const pLower = period.toLowerCase();
              let periodCn = '每周限额';
              if (pLower.includes('five') || pLower === '5-hour' || pLower === '5 hour' || pLower === '5h') periodCn = '5 小时限额';
              else if (h1 || h2) periodCn = (h1 || h2) + ' 小时限额';
              else if (pLower.includes('hourly')) periodCn = '每小时限额';
              else if (pLower.includes('daily')) periodCn = '每日限额';
              else if (pLower.includes('monthly')) periodCn = '每月限额';
              const prefixTrim = prefix.trim();
              const prefixCn = dictionary[prefixTrim] || lowerDictionary.get(prefixTrim.toLowerCase()) || prefixTrim;
              return prefixCn + ' ' + periodCn + (rem ? '剩余' : '');
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+more\s+subagents?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示其余 $1 个子智能体');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      if (/^Show\s+less$/i.test(trimmed)) {
            const fixed = '收起';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["within"], (trimmed, text) => {
      if (/^Within each group, models share/.test(trimmed)) {
            const fixed = '在每个分组中，模型共享每周限额和 5 小时限额。配额按 token 成本比例消耗。因此，较短的任务或使用更具性价比的模型时，限额可持续更长时间。5 小时限额用于平滑总需求，以便在所有用户间公平分配全球容量，而每周限额则与您的个人等级直接挂钩。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hours?\s+(\d+)\s+minutes?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 小时 $2 分钟');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+minutes?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 分钟');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hours?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 小时');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+days?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 天');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // 收紧主语词数上限（<= 4 词且不含从句连词），避免误伤英文长提示句
          if (/^(.*\S)\s+does not exist\.?$/i.test(trimmed)) {
            const subj = trimmed.replace(/\s+does not exist\.?$/i, '').trim();
            if (subj.split(/\s+/).length <= 4 && !/\b(?:because|that|which|when|while)\b/i.test(subj)) {
              const fixed = subj + ' 不存在';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      if (/^(.*\S)\s+was not found\.?$/i.test(trimmed)) {
            const subj = trimmed.replace(/\s+was not found\.?$/i, '').trim();
            if (subj.split(/\s+/).length <= 4 && !/\b(?:because|that|which|when|while)\b/i.test(subj)) {
              const fixed = subj + ' 未找到';
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      if (/^([A-Za-z]+)\s+not\s+found\.?$/i.test(trimmed)) {
            const noun = trimmed.replace(/\s+not\s+found\.?$/i, '');
            const nounLower = noun.toLowerCase();
            const nounCn = Object.prototype.hasOwnProperty.call(coreWords, nounLower)
              ? coreWords[nounLower]
              : (Object.prototype.hasOwnProperty.call(dictionary, noun) ? dictionary[noun] : lowerDictionary.get(nounLower));
            if (nounCn && /[\u4e00-\u9fa5]/.test(nounCn)) {
              const fixed = nounCn + '未找到' + (/\.$/.test(trimmed) ? '。' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["step"], (trimmed, text) => {
      if (/^Step \d+ \([^)]+\):?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Step (\d+) \(([^)]+)\):?$/i, '步骤 $1 ($2)：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      const tools = /^(\d+) tools?$/.exec(trimmed);
      if (tools) {
        const fixed = tools[1] + ' 个工具';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (/^\d+ turns?$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(\d+) turns?$/i, '$1 轮次');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["turn"], (trimmed, text) => {
      if (/^Turn \d+$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Turn (\d+)$/i, '第 $1 轮次');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["task"], (trimmed, text) => {
      if (/^Task id "[^"]+" finished with result:$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Task id "([^"]+)" finished with result:$/i, (_m, id) => '任务 "' + id + '" 执行完成：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["tool"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Tool is running as a background task with task id: (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, id) => '工具正在后台运行 (任务ID: ' + id + ')').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["version"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Version\s+(v?\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?(?:\s*\([0-9A-Za-z._+-]+\))?)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => '版本 ' + v).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["updated"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Updated (\d+) plugins?; (\d+) paused to review changes$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个插件；' + _rx[2] + ' 个已暂停以供审查更改';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated (\d+) plugins?$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个插件';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated (\d+) of (\d+), (\d+) failed:\s*(.+)$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个（共 ' + _rx[2] + ' 个），' + _rx[3] + ' 个失败：' + _rx[4];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated (\d+) sites?; couldn['’]t import ([^\r\n]{1,200})\.$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个站点；无法导入 ' + _rx[2] + '。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated (\d+) sites?\.\s*No cookies found for ([^\r\n]{1,200}) in Chrome\.$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个站点。在 Chrome 中未找到 ' + _rx[2] + ' 的 Cookie。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated (\d+) sites?\.$/.exec(trimmed))) {
            const fixed = '已更新 ' + _rx[1] + ' 个站点。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated ([^\r\n]{1,100}); paused to review changes$/.exec(trimmed))) {
            const fixed = '已更新“' + _rx[1] + '”；已暂停以供审查更改';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated ([^\r\n]{1,100}) to (v?\d[\w.-]{0,30})$/.exec(trimmed))) {
            const fixed = '已将“' + _rx[1] + '”更新至 ' + _rx[2];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated in ([^\r\n]{1,120})$/.exec(trimmed))) {
            const fixed = '已在 ' + _rx[1] + ' 中更新';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Updated with ([^\r\n]{1,120})$/.exec(trimmed))) {
            const fixed = '已随 ' + _rx[1] + ' 一同更新';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      // 收紧 Updated 时间戳正则：仅后接明确时间词、日期或月份才译为 "更新于"
          if (/^Updated\s+(?:just now|today|yesterday|\d+\s*(?:sec|min|hr|hour|day|wk|week|mo|month|yr|year|s\b|m\b|h\b|d\b|[秒分时天周月年])|\d{1,4}[-/:]\d{1,2}|a\s+(?:moment|few|minute|hour|day|week|month|year)|an\s+hour|last\s+|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Updated\s+(.+)$/i, (_m, rest) => '更新于 ' + rest)
              .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\b/gi, (_m, mon, day) => {
                const monMap = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
                return monMap[mon.toLowerCase()] + '月' + day + '日';
              });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["type","__other__"], (trimmed, text) => {
      // 计划审核策略提示兼容形态
          if (/^(?:Type|输入)\s*\/\s*(?:and|并|和)?\s*(?:select|选择)?\s*['"]?plan['"]?\s*to\s+have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? '输入 / 并选择 plan 来让智能体生成计划。' : '输入 / 并选择 plan 来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^(?:to\s+)?have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? '来让智能体生成计划。' : '来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["plan"], (trimmed, text) => {
      if (/^plan\s+to\s+have\s+the\s+agent\s+generate\s+a\s+plan[。.]?$/i.test(trimmed)) {
            const fixed = /[。.]\s*$/.test(trimmed) ? 'plan 来让智能体生成计划。' : 'plan 来让智能体生成计划';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["type","__other__"], (trimmed, text) => {
      if (/^(?:Type|输入)\s*\/\s*(?:and|并|和)(?:\s*(?:select|选择))?\s*$/i.test(trimmed)) {
            const fixed = /(?:select|选择)\s*$/i.test(trimmed) ? '输入 / 并选择' : '输入 / 并';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["models"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Models within this group:\s*(.*)$/i.exec(trimmed))) {
            const fixed = ((_m, list) => '本组内的模型：' + list.trim()).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select project, current: (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) =>
              '选择项目，当前：' + (v === 'No Project' ? '无项目' : v)).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Select workspace, current: (.+)$/i.exec(trimmed))) {
            const fixed = ((_m, v) => {
              if (v === 'No Workspace') return '选择工作区，当前：无工作区';
              if (v === 'New Workspace') return '选择工作区，当前：新建工作区';
              return '选择工作区，当前：' + v;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["where"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Where the agent runs, current: (.+)$/.exec(trimmed))) {
            const fixed = ((_m, current) => {
              const locMap = { 'This Computer': '本机', Remote: '远程', Cloud: '云端' };
              const statusMap = {
                cloning: '正在克隆',
                starting: '正在启动',
                ready: '已就绪',
                connecting: '正在连接',
                offline: '离线',
                provisioning: '正在配置环境',
                disconnected: '已断开连接'
              };
              const mLoc = current.match(/^(This Computer|Remote|Cloud)(?=$| \()/);
              let locCn = mLoc
                ? locMap[mLoc[1]] + current.slice(mLoc[1].length)
                : current;
              const mTail = locCn.match(/^(.*?) \(([a-z]+)\)$/);
              if (mTail && Object.prototype.hasOwnProperty.call(statusMap, mTail[2])) {
                locCn = mTail[1] + '（' + statusMap[mTail[2]] + '）';
              }
              return '智能体运行位置，当前：' + locCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      const presetSelector = trimmed.match(/^Agent permissions preset selector,\s*current:\s*(.+)$/i);
          if (presetSelector) {
            const name = presetSelector[1].trim();
            const builtin = /^(auto|auto \(preview\)|default|turbo(?: mode)?|request review|custom|strict)$/i.test(name);
            const label = builtin ? (lowerDictionary.get(name.toLowerCase()) || name) : name;
            const fixed = '智能体权限预设选择器，当前：' + label;
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== v2.33.0 新增动态规则：Voices / Dictation / Computer Use / Browser Data / Shortcuts / Bundles / Step Plan / SSH =====
          if ((_rx = /^([^,]+),\s*voice\s+(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1，第 $2 / $3 个音色');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retrying"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retrying transcription \(attempt (\d+)\)[.…]*$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在重试转写（第 $1 次尝试）…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // Computer Use / Agents Live 暂停接管横幅、窗口标题提示、游标胶囊与智能体状态芯片（长句在前，防 ^Agent: 短前缀截胡）
          if ((_rx = /^(.*?\S)\s+is paused in\s+(.+?);\s*its view keeps playing here\.\s*Resume to let it continue\.?$/i.exec(trimmed))) {
            const fixed = ((_m, who, app) => {
              const isGeneric = /^the agent$/i.test(who.trim());
              const whoCn = isGeneric ? '智能体' : translateString(who.trim());
              return whoCn + (isGeneric ? '已在 ' : ' 已在 ') + app + ' 中暂停；其画面仍在此处实时播放。点击“恢复”即可让其继续操作。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('·') && /^(.*?\S)\s*·\s*(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^(.*?\S)\s*·\s*(Agent:\s*.+?)\s*\((Focus this tile|Back to all agents)\)$/i, (_m, title, ag, act) => {
              const actCn = /focus/i.test(act) ? '聚焦此视图' : '返回全部智能体';
              return title + ' · ' + translateString(ag) + '（' + actCn + '）';
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      const mAgentMenu = /^Agent:\s*([^.\r\n]{1,60})\.\s*Change it in the model menu\.?$/i.exec(trimmed);
      if (mAgentMenu) {
            const fixed = '智能体：' + mAgentMenu[1].trim() + '。请在模型菜单中更改。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if (/^Agent:\s*([^;\n]{1,60})$/i.test(trimmed) && !/\.\s+[A-Z]/.test(trimmed)) {
            const rest = trimmed.replace(/^Agent:\s*/i, '');
            const parts = rest.split(/\s*·\s*/);
            const nameCn = parts[0].toLowerCase() === 'unnamed' ? '未命名' : parts[0];
            const intentMap = {
              'press': '点击',
              'select': '选择',
              'typing': '正在输入',
              'scroll ↕': '滚动 ↕',
              'scroll': '滚动',
              'pointer': '移动指针',
              'looking': '正在查看',
              'waiting for the pointer': '等待指针控制权'
            };
            const mapped = [
              '智能体：' + nameCn,
              ...parts.slice(1).map(p => intentMap[p.toLowerCase()] || p)
            ];
            const fixed = mapped.join(' · ');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      if (trimmed.startsWith('·') && /^·\s*(?:(.*?\S)\s*·\s*)?(foreground|background|paused|stopped)$/i.test(trimmed)) {
            const stateMap = { foreground: '前台', background: '后台', paused: '已暂停', stopped: '已停止' };
            const fixed = trimmed.replace(/^·\s*(?:(.*?\S)\s*·\s*)?(foreground|background|paused|stopped)$/i, (_m, app, st) => {
              const stCn = stateMap[st.toLowerCase()] || st;
              return app ? ('· ' + app + ' · ' + stCn) : ('· ' + stCn);
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hidden"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hidden by policy \((.+)\)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已按策略隐藏（$1）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // 内置浏览器按站点 Cookie 管理、预览端口与文件体积限制
          if ((_rx = /^(\d+)\s+cookies?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["delete"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Delete cookies for\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '删除 $1 的 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Deleted cookies for\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已删除 $1 的 Cookie');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing latest\s+(\d+)\s+browser steps$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在显示最近 $1 个浏览器步骤');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The preview did not respond on port\s+(\d+)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '端口 $1 上的预览未响应。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["nothing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Nothing is running on port\s+(\d+)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '端口 $1 上没有正在运行的服务');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File exceeds the\s+(\d+(?:\.\d+)?)MB display limit(?:\s*\((\d+(?:\.\d+)?)MB\))?,\s*so it can't be opened or downloaded here\.?$/i.exec(trimmed))) {
            const fixed = ((_m, lim, sz) => {
              return sz ? ('文件（' + sz + 'MB）超出 ' + lim + 'MB 显示上限，无法在此处打开或下载。') : ('文件超出 ' + lim + 'MB 显示上限，无法在此处打开或下载。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["conflicts"], (trimmed, text) => {
      // 快捷键录制冲突提示（支持多条冲突通过 "; " 连接）
          if (/^Conflicts with "/i.test(trimmed)) {
            const parts = trimmed.split(/;\s*/);
            const translatedParts = parts.map(part => {
              if (/^Conflicts with "(.+)" \(press Enter to replace\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(press Enter to replace\)$/i, '与“$1”冲突（按 Enter 替换）');
              }
              if (/^Conflicts with "(.+)" \(managed by application menu\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(managed by application menu\)$/i, '与“$1”冲突（由应用程序菜单管理）');
              }
              if (/^Conflicts with "(.+)" \(reserved for sidebar switching\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \(reserved for sidebar switching\)$/i, '与“$1”冲突（保留用于侧栏切换）');
              }
              if (/^Conflicts with "(.+)" \((.+)\)$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)" \((.+)\)$/i, '与“$1”冲突（$2）');
              }
              if (/^Conflicts with "(.+)"$/i.test(part)) {
                return part.replace(/^Conflicts with "(.+)"$/i, '与“$1”冲突');
              }
              return part;
            });
            const fixed = translatedParts.join('；');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      // Marketplace Bundles 与插件/技能源码安全审查提示
          
      
          if (/^No (plugin|skill|bundle) found for$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '未找到对应的插件组合包：' : (/skill/i.test(trimmed) ? '未找到对应的技能：' : '未找到对应的插件：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Add bundle installs (\d+) plugins?;\s*the ones you already have stay as they are\.?$/i.exec(trimmed))) {
            const fixed = '点击“添加组合包”将安装 ' + _rx[1] + ' 个插件；已安装的插件将保持不变。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Add bundle installs (\d+) plugins?\.?$/i.exec(trimmed))) {
            const fixed = '点击“添加组合包”将安装 ' + _rx[1] + ' 个插件。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Add bundle\s+(?!installs\b)(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '添加组合包 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["adding"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Adding plugins from\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在从 $1 添加插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+and installed[ \t]+(\d+)[ \t]+plugins?\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已添加 $1 并安装 $2 个插件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?,\s*all already installed\.\s*Adding the bundle installs plugins it gains later\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件，均已安装。添加此组合包后，未来新增的插件将自动安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Adding the bundle installs plugins it gains later\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。添加此组合包后，未来新增的插件将自动安装。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Add bundle installs (?:it|all of them)\.?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => {
              return Number(n) === 1 ? '共 1 个插件。点击“添加组合包”即可安装。' : ('共 ' + n + ' 个插件。点击“添加组合包”将全部安装。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Add bundle installs\s+(\d+);\s*the ones you already have stay as they are\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。点击“添加组合包”将安装其余 $2 个；已安装的插件保持不变。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+plugins?\.\s*Disabling or removing the bundle applies only to the ones it installed\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '共 $1 个插件。禁用或移除组合包仅影响由该组合包安装的插件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["review"], (trimmed, text) => {
      if (/^Review\s+(plugin|skill|bundle)\s+before\s+(?:installing|adding)$/i.test(trimmed)) {
            const fixed = /bundle/i.test(trimmed) ? '添加前审查组合包' : (/skill/i.test(trimmed) ? '安装前审查技能' : '安装前审查插件');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This\s+(plugin|skill)'s source is in\s+(.+?),\s*which can have looser review standards than standard Google code\.\s*Review its contents before installing\.?$/i.exec(trimmed))) {
            const fixed = ((_m, kind, src) => {
              const kindCn = /skill/i.test(kind) ? '技能' : '插件';
              return '此' + kindCn + '的源码位于 ' + src + '，其代码审查标准可能比标准 Google 代码更宽松。请在安装前审查其内容。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this","these"], (trimmed, text) => {
      if (/^(?:This plugin|These plugins) in\s+(.+?)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i.test(trimmed)) {
            const isPlural = /^These/i.test(trimmed);
            const fixed = trimmed.replace(/^(?:This plugin|These plugins) in\s+(.+?)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i,
              isPlural ? '$1 中的以下插件代码审查可能较宽松，请在添加组合包前审查其内容。' : '$1 中的此插件代码审查可能较宽松，请在添加组合包前审查其内容。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+may have looser code review\.\s*Review (?:its|their) contents before adding the bundle\.?$/i.exec(trimmed))) {
            const fixed = ((_m, items) => {
              const itemsCn = items
                .replace(/\bPrototype\b/g, '原型')
                .replace(/\bExperimental\b/g, '实验性')
                .replace(/\bThird-party\b/g, '第三方');
              return itemsCn + ' 的代码审查可能较宽松，请在添加组合包前审查其内容。';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["plan"], (trimmed, text) => {
      let _rx;
      // Step Plan 步骤计划进度条与折叠胶囊
          if ((_rx = /^Plan,\s*(\d+)\s+of\s+(\d+)\s+steps done$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '计划：已完成 $1 / $2 步');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\/(\d+)\s+steps(?:\s*·\s*(\d+)\s+failed)?(?:\s*·\s*(\d+)\s+skipped)?(?:\.\s*(Show|Hide)\s+plan)?$/i.exec(trimmed))) {
            const fixed = ((_m, d, t, fail, skip, toggle) => {
              let res = d + '/' + t + ' 步';
              if (fail) res += ' · ' + fail + ' 失败';
              if (skip) res += ' · ' + skip + ' 已跳过';
              if (toggle) res += '。' + (/hide/i.test(toggle) ? '隐藏计划' : '显示计划');
              return res;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["side"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Side question \(conversation ([^)]+)\):\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '侧边提问（对话 $1）：$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      // Remote SSH 新增登录归属、连接通知与远程 Chrome 调试引导
          if ((_rx = /^You're signing in on\s+(.+?)\.\s*Your sign-in stays on that machine\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '你正在 $1 上登录。登录状态将保存在该机器上。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connected"], (trimmed, text) => {
      if (/^Connected to\s+(?!WSL:)(.+)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^Connected to\s+(.+)$/i, '已连接到 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connecting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connecting to your cloud conversations(\.{3}|…)?$/i.exec(trimmed))) {
            const fixed = '正在连接到您的云端对话' + (_rx[1] === '...' ? '...' : '…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if ((_rx = /^Connecting to\s+(?!the\s+live\s+preview\b|language\s+server\b|your\s+cloud\s+conversations\b|terminal\b)(.+?)[.…]*$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在连接到 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This window's agents, files, and terminals are on\s+(.+?)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '此窗口的智能体、文件与终端均运行在 $1 上。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+hidden\s+hosts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个已隐藏的主机');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ssh"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^SSH Config \((.+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'SSH 配置 ($1)');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["browser"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Browser tools run on\s+(.+?),\s*the SSH host this window is connected to,\s*and Chrome there isn't accepting remote debugging\.\s*Complete these steps on\s+(.+?),\s*not on this computer:$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '浏览器工具运行在当前窗口连接的 SSH 主机 $1 上，而该主机上的 Chrome 尚未开启远程调试。请在 $2（而非本机）上完成以下步骤：');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open Google Chrome on\s+(.+?)\.$/i.exec(trimmed))) {
            const fixed = ((_m, h) => {
              const isGeneric = /^the ssh host$/i.test(h.trim());
              return isGeneric ? '在该 SSH 主机上打开 Google Chrome。' : ('在 ' + h + ' 上打开 Google Chrome。');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["if"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^If[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+is a Cloudtop,\s*open it in$/i.exec(trimmed))) {
            const fixed = ((_m, h) => {
              const isGeneric = /^the ssh host$/i.test(h.trim());
              return isGeneric ? '如果该 SSH 主机是 Cloudtop，请通过以下入口打开：' : ('如果 ' + h + ' 是 Cloudtop，请通过以下入口打开：');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You(?:'re|\s+are)\s+subscribed\s+to\s+the\s+(?:best|highest|top(?:-tier)?)\s+(.+?)\s+plan([.!]?)$/i.exec(trimmed))) {
            const fixed = ((_m, tier, punct) => '您已订阅最高等级的 ' + tier + ' 计划' + (punct ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      // ===== 智能体权限作用域提示：<项目名> setting / Your Remote setting / Your This Computer setting =====
          if (/^(.{1,60}) setting$/.test(trimmed)) {
            const scopeKey = trimmed.slice(0, -8).trim();
            // 停用常见英文设置词，并为英文长句设置首词/大小写守卫，同时兼容 my-app 等小写项目文件夹名
            const scopeCommon = /^(?:proxy|system|display|environment|network|keyboard|editor|terminal|audio|video|browser|privacy|appearance|notification|account|billing|search|default|project|security|session|cookie|user|local|global|custom|theme|font|language|timezone|timeout|color|tab|spacing|indent|scale|cursor|permissions?|this|that|your|my|our|their|his|her|its|the|an?|some|any|each|every|one|same|other|new|old|current|previous|next|first|last)s?$/i;
            const scopeProseStarter = /^(?:configure|enable|disable|change|update|reset|set|use|keep|edit|select|choose|check|override|follow|apply|increase|decrease|adjust|modify|save|clear|delete|remove|find|see|try|need|want|make|too|no|not|all|any|some|each|every|your|this|that|the|an?|our|their|his|her|its)\b/i;
            let scopeCn = '';
            if (scopeKey === 'Your This Computer') {
              scopeCn = '沿用你在「本机」的设置';
            } else if (scopeKey === 'Your Remote') {
              scopeCn = '沿用你在「远程」的设置';
            } else if (scopeKey && !scopeCommon.test(scopeKey)) {
              const hasCjk = /[\u4e00-\u9fa5]/.test(scopeKey);
              const isSingleToken = !/\s/.test(scopeKey);
              const isSlugOrScoped = isSingleToken && (/^[A-Z]/.test(scopeKey) || /[-_.\d]/.test(scopeKey));
              const isTitlePhrase = /\s/.test(scopeKey)
                && !scopeProseStarter.test(scopeKey)
                && scopeKey.split(/\s+/).every(tok => /^[A-Z0-9]/.test(tok) || /^(?:of|for|and|in|on|to|v\d+)$/i.test(tok));
              if (hasCjk || isSlugOrScoped || isTitlePhrase) {
                scopeCn = '沿用「' + scopeKey + '」的设置';
              }
            }
            if (scopeCn) {
              cacheSet(trimmed, scopeCn);
              return replaceTrimmed(text, trimmed, scopeCn);
            }
          }
    }],
    [["voice"], (trimmed, text) => {
      // ===== 语音通话浮层：语速提示 / 静音 tooltip / 结束按钮 =====
          const mVoiceSpeed = /^Voice [Ss]peed,\s*(.+)$/.exec(trimmed);
          if (mVoiceSpeed) {
            const speedCn = '语速，' + mVoiceSpeed[1];
            cacheSet(trimmed, speedCn);
            return replaceTrimmed(text, trimmed, speedCn);
          }
    }],
    [["unmute","mute"], (trimmed, text) => {
      const muteMatch = /^(Unmute|Mute) (mic|Antigravity|Jetski) \(([^)]+)\)$/.exec(trimmed);
          if (muteMatch) {
            const muteTarget = muteMatch[2] === 'mic' ? '麦克风' : muteMatch[2];
            const muteCn = (muteMatch[1] === 'Mute' ? '静音' : '取消静音')
              + (muteTarget === '麦克风' ? '' : ' ')
              + muteTarget + ' (' + muteMatch[3] + ')';
            cacheSet(trimmed, muteCn);
            return replaceTrimmed(text, trimmed, muteCn);
          }
    }],
    [null, (trimmed, text) => {
      // 通话栏结束按钮：只匹配首字母大写的独立 "End"，避免 lowerDictionary 误伤正文里的 end
          if (trimmed === 'End') {
            cacheSet(trimmed, '结束');
            return replaceTrimmed(text, trimmed, '结束');
          }
    }],
    [null, (trimmed, text) => {
      // ===== 删除确认弹窗：资源名以 <strong> 插值，句子被拆成「前缀 + 名称 + 后缀」 =====
          // 前缀（Are you sure you want to delete / ... the）词典已收录，这里只补后缀片段
          if (/^\? This action cannot be undone\.$/.test(trimmed)) {
            cacheSet(trimmed, '吗？此操作无法撤销。');
            return replaceTrimmed(text, trimmed, '吗？此操作无法撤销。');
          }
    }],
    [["view"], (trimmed, text) => {
      // ===== 归档提示：markdown 里的行内图标把句子切成「前缀 + 图标 + 后缀」 =====
          if (/^View archived in the sidebar \($/.test(trimmed)) {
            cacheSet(trimmed, '已归档内容可在侧边栏（');
            return replaceTrimmed(text, trimmed, '已归档内容可在侧边栏（');
          }
    }],
    [null, (trimmed, text) => {
      if (/^menu\)\.$/.test(trimmed)) {
            cacheSet(trimmed, '菜单）中查看。');
            return replaceTrimmed(text, trimmed, '菜单）中查看。');
          }
    }],
    [["customize"], (trimmed, text) => {
      if (/^Customize Sidebar\)\.$/.test(trimmed)) {
            cacheSet(trimmed, '自定义侧边栏）中查看。');
            return replaceTrimmed(text, trimmed, '自定义侧边栏）中查看。');
          }
    }],
    [["telemetry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Telemetry is disabled for enterprise and Google Cloud plans\. ([^\r\n]{1,80}) does not collect any of your prompts, content, or model responses, but still collects general usage patterns \(e\.g\., feature adoption, active user counts\)\.$/.exec(trimmed))) {
        const fixed = '企业版和 Google Cloud 方案已停用遥测。' + _rx[1] + ' 不会收集您的提示词、内容或模型回复，但仍会收集功能使用情况、活跃用户数等总体使用数据。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      // ===== Antigravity v2.34.0 动态规则：遥测说明 / Computer Use 权限与预览 / 内联卡片 / 分页 / 侧栏与倒计时 =====
          if ((_rx = /^Telemetry is turned off for your account\.\s+This means\s+(.+?)\s+does not collect any of your prompts,\s*content,\s*or model responses,\s*but will still collect general usage patterns\s*\(e\.g\.,\s*feature adoption,\s*active user counts\)\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '您的账户已关闭遥测功能。这意味着 $1 不会收集您的任何提示词、内容或模型回复，但仍会收集常规使用模式（例如功能采用率、活跃用户数）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Open |Reopen )?(Accessibility|Screen Recording) settings$/i.exec(trimmed))) {
            const fixed = ((_m, act, perm) => {
                const actCn = act ? (/^Reopen/i.test(act) ? '重新打开' : '打开') : '';
                const permCn = /^Accessibility$/i.test(perm) ? '辅助功能' : '屏幕录制';
                return actCn + permCn + '设置';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) needs (Accessibility|Screen Recording|both) to use your computer\.$/i.exec(trimmed))) {
            const fixed = ((_m, app, perm) => {
                const permCn = /^both$/i.test(perm) ? '辅助功能和屏幕录制权限' : (/^Accessibility$/i.test(perm) ? '辅助功能权限' : '屏幕录制权限');
                return app + ' 需要' + permCn + '才能控制您的电脑。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["relaunch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Relaunch (.+?) to finish Screen Recording\.$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '重启 $1 以完成屏幕录制权限配置。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+agents?\s+working,\s*live preview unavailable$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个智能体正在工作，实时预览不可用');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live preview unavailable\s*·\s*(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, detail) => {
              const detailCn = detail === 'not installed' ? '未安装' : detail;
              return '实时预览不可用 · ' + detailCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["please"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Please retry:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '请重试：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sent"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sent response:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已发送回复：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["skipped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Skipped:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已跳过：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["skipped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Skipped\s+(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已跳过：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open Subagent:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开子智能体：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pin","unpin"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Pin Entire|Unpin) (Workspace|Project|Repo)$/i.exec(trimmed))) {
            const fixed = ((_m, act, target) => {
              const actCn = /^Unpin/i.test(act) ? '取消置顶' : '置顶整个';
              const targetCn = /^Workspace$/i.test(target) ? '工作区' : (/^Project$/i.test(target) ? '项目' : '代码库');
              return actCn + targetCn;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opens"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opens the New Conversation screen for this (workspace|project)$/i.exec(trimmed))) {
            const fixed = ((_m, t) => '为此' + (/^workspace$/i.test(t) ? '工作区' : '项目') + '打开新建对话界面').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No messages in last (\d+) steps\s*(?:—|,|·)\s*(load older|Load more)$/i.test(trimmed)) {
            const fixed = trimmed.replace(/^No messages in last (\d+) steps\s*(—|,|·)\s*(load older|Load more)$/i, (_m, n, _sep, tail) => {
              if (/Load more/i.test(tail)) return '最近 ' + n + ' 步中无消息 · 加载更多';
              if (trimmed.includes(',')) return '最近 ' + n + ' 步中无消息，加载更早内容';
              return '最近 ' + n + ' 步中无消息 — 加载更早内容';
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No visible messages in last (\d+) steps\. Activate Load older messages to continue\.$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近 $1 步中没有可见消息，激活“加载更早的消息”以继续。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No messages in last (\d+) steps, load older, showing (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = '最近 ' + _rx[1] + ' 步中没有消息，可加载更早消息（当前显示 ' + _rx[2] + ' / ' + _rx[3] + ' 条）';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+),\s*showing (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, prefix, shown, total) => {
              const prefixCn = lowerDictionary.get(prefix.toLowerCase()) || prefix;
              return prefixCn + '，已显示 ' + shown + ' / ' + total + ' 条';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select Sidebar Item (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '选择侧边栏第 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["ui","automation"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(UI Plugin|Automation) (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, kind, n) => {
              return (/^UI Plugin$/i.test(kind) ? 'UI 插件 ' : '自动化 ') + n;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["more"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^More options for (.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 的更多选项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open image (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开第 $1 张图片（共 $2 张）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["image"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Image (\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '图片 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) More$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示其余 $1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+) \(experimental\)$/i.exec(trimmed))) {
            const fixed = ((_m, inner) => {
              const innerCn = /\(experimental\)$/i.test(inner) ? inner : translateString(inner);
              return innerCn + '（实验性）';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["line"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Line (\d+) → (\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '第 $1 → $2 行');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mLeft = /^(?:(\d+)s left|(?:(\d+)d\s+)?(?:(\d+)h\s+)?(\d+)m left|(\d+)h left)$/.exec(trimmed);
          if (mLeft) {
            let leftCn = trimmed;
            if (mLeft[1] !== undefined) {
              leftCn = '剩余 ' + mLeft[1] + ' 秒';
            } else if (mLeft[5] !== undefined) {
              leftCn = '剩余 ' + mLeft[5] + ' 小时';
            } else {
              const parts = [];
              if (mLeft[2] !== undefined) parts.push(mLeft[2] + ' 天');
              if (mLeft[3] !== undefined) parts.push(mLeft[3] + ' 小时');
              if (mLeft[4] !== undefined) parts.push(mLeft[4] + ' 分钟');
              leftCn = '剩余 ' + parts.join(' ');
            }
            cacheSet(trimmed, leftCn);
            return replaceTrimmed(text, trimmed, leftCn);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \(opens in (external browser|a new tab)\)$/i.exec(trimmed))) {
            const fixed = ((_m, prefix, kind) => {
              return prefix + (/external/i.test(kind) ? '（在外部浏览器中打开）' : '（在新标签页中打开）');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["recording"], (trimmed, text) => {
      // ===== 快捷键录制区无障碍标签：Recording shortcut for <action>... =====
          if (/^Recording shortcut for (.+)\. Press keys to bind, Enter to save, Escape to cancel\.$/.test(trimmed)) {
            const recCn = trimmed.replace(/^Recording shortcut for (.+)\. Press keys to bind, Enter to save, Escape to cancel\.$/, (_m, act) => '正在为 ' + act + ' 录制快捷键。按下按键绑定，Enter 保存，Escape 取消。');
            cacheSet(trimmed, recCn);
            return replaceTrimmed(text, trimmed, recCn);
          }
    }],
    [["settings"], (trimmed, text) => {
      // ===== 项目外对话设置的描述：Settings for conversations outside of <projects> =====
          if (/^Settings for conversations outside of (.+)\.$/.test(trimmed)) {
            const nounMap = { projects: '项目', workspaces: '工作区', folders: '文件夹', conversations: '对话' };
            const outsideCn = trimmed.replace(/^Settings for conversations outside of (.+)\.$/, (_m, noun) => {
              const cn = nounMap[String(noun).trim().toLowerCase()] || noun;
              return cn + '之外对话的设置。';
            });
            cacheSet(trimmed, outsideCn);
            return replaceTrimmed(text, trimmed, outsideCn);
          }
    }],
    [["agent"], (trimmed, text) => {
      if (/^Agent settings and permissions for conversations outside of (.+)\.$/.test(trimmed)) {
            const nounMap2 = { projects: '项目', workspaces: '工作区', folders: '文件夹', conversations: '对话' };
            const permCn = trimmed.replace(/^Agent settings and permissions for conversations outside of (.+)\.$/, (_m, noun) => {
              const cn = nounMap2[String(noun).trim().toLowerCase()] || noun;
              return cn + '之外对话的智能体设置与权限。';
            });
            cacheSet(trimmed, permCn);
            return replaceTrimmed(text, trimmed, permCn);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      // ===== Issue #68：终端高危命令/跨区删除/运行时权限审批选项与标题模板 =====
          if ((_rx = /^Yes,\s+allow downloads from (.+?) for this run$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，本次运行允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+save rule for (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中为 $1 保存规则');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+allow downloads from (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+and always allow (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，并在当前对话中始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+allow (.+?) in this conversation$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，在当前对话中允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+save rule for (.+?) globally$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，全局保存 $1 的规则');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+always allow downloads from (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，始终允许从 $1 下载');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+always allow (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["yes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Yes,\s+and always allow (.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '是，并始终允许 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["conflicts"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Conflicts with your configured Ask permission:\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '与您配置的询问权限冲突：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["requires"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Requires manual confirmation:\s*(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '需要人工确认：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["allow"], (trimmed, text) => {
      const m = /^Allow the ([^\r\n?]{1,80}?) plugin to ([^\r\n?]{1,160})\?$/.exec(trimmed);
      if (m) {
        const p = m[1].trim();
        const fixed = (/[A-Za-z0-9]$/.test(p) ? '允许 ' + p + ' 插件' : '允许' + p + '插件') + '执行“' + m[2].trim() + '”吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["allow"], (trimmed, text) => {
      const m = /^Allow this plugin to ([^\r\n?]{1,160})\?$/.exec(trimmed);
      if (m) {
        const fixed = '允许此插件执行“' + m[1].trim() + '”吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["save","allow"], (trimmed, text) => {
      if (/^(?:Save rule to always allow|Allow)\s+([^?\r\n]{2,140})\?$/i.test(trimmed)) {
            const permActionMap = {
              'read access to this path': '读取此路径',
              'write access to this path': '写入此路径',
              'reading this url': '读取此 URL',
              'executing actions on this url': '在此 URL 上执行操作',
              'browser downloads from this site': '浏览器从此站点下载文件',
              'running this command': '运行此命令',
              'running this command outside the sandbox': '在沙盒外运行此命令',
              'using this mcp tool': '使用此 MCP 工具',
              'a one-time administrator (uac) elevation': '一次性管理员 (UAC) 提权',
              'access to this resource': '访问此资源',
              'the browser agent to download a file': '浏览器智能体下载文件',
            };
            const fixed = trimmed.replace(
              /^(Save rule to always allow|Allow)\s+([^?\r\n]{2,140})\?$/i,
              (_m, prefix, act) => {
                const actCn = permActionMap[act.trim().toLowerCase()];
                if (/^Save rule/i.test(prefix)) {
                  return actCn ? '保存规则以始终允许' + actCn + '？' : '保存规则以始终允许 ' + act + '？';
                }
                if (actCn) return '是否允许' + actCn + '？';
                const theTo = /^the\s+([^?\r\n]{1,80}?)\s+to\s+([^?\r\n]{1,120})$/i.exec(act.trim());
                if (theTo) {
                  return padCjk('允许', theTo[1].trim(), '执行“' + theTo[2].trim() + '”吗？');
                }
                return '是否允许 ' + act + '？';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["recursively"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Recursively\s+deleting\s+the\s+pre-existing\s+directory\s+(.+?)\s+permanently\s+destroys\s+files\s+outside\s+the\s+workspace\s+that\s+cannot\s+be\s+locally\s+recovered\.?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '递归删除已有目录 $1 将永久销毁工作区外且无法在本地恢复的文件。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["requesting"], (trimmed, text) => {
      const mAdmin = /^Requesting permission to grant administrator access for\s+(.+)$/i.exec(trimmed);
      if (mAdmin) {
            const fixed = padCjk('正在请求为', mAdmin[1].trim(), '授予管理员访问权限');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      const mDlFrom = /^Requesting permission to download from\s+(.+)$/i.exec(trimmed);
      if (mDlFrom) {
            const fixed = padCjk('正在请求从', mDlFrom[1].trim(), '下载的权限');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      const mRunUnsand = /^Requesting permission to run \(unsandboxed\)\s+(.+)$/i.exec(trimmed);
      if (mRunUnsand) {
            const fixed = '正在请求在沙盒外运行权限：' + mRunUnsand[1].trim();
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if (/^Requesting permission to (access|execute|run|read|write|edit|modify|delete|use|download)\s+(.+)$/i.test(trimmed)) {
            const verbMap = {
              access: '访问', execute: '执行', run: '运行', read: '读取',
              write: '写入', edit: '编辑', modify: '修改', delete: '删除',
              use: '使用', download: '下载',
            };
            const fixed = trimmed.replace(
              /^Requesting permission to (access|execute|run|read|write|edit|modify|delete|use|download)\s+(.+)$/i,
              (_m, verb, target) => '正在请求' + (verbMap[verb.toLowerCase()] || verb) + '权限：' + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // ===== Swarm 多智能体协作面板动态模板 (plugin:// sidecar UI) =====
          if ((_rx = /^(\d+)\s+of\s+(\d+)\s*·\s*#(\d+)\s+at\s+(.+?)(?:\s+\(\+([^)]+)\))?$/.exec(trimmed))) {
            const fixed = ((_m, cur, tot, seq, clock, dur) =>
                cur + ' / ' + tot + ' · #' + seq + ' 于 ' + clock + (dur ? '（+' + formatDurationCn(dur) + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*#(\d+)\s+at\s+(.+?)(?:\s+\(\+([^)]+)\))?$/.exec(trimmed))) {
            const fixed = ((_m, seq, clock, dur) =>
                '· #' + seq + ' 于 ' + clock + (dur ? '（+' + formatDurationCn(dur) + '）' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)\s+tasks?\s+done$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 / $2 项任务已完成');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+earlier\s+posts?\s*\((\d+)\s+older\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '显示 $1 条更早动态（共 $2 条更早）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show\s+(\d+)\s+earlier\s+posts?(…|\.\.\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, ell) => '显示 ' + n + ' 条更早动态' + (ell || '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Loading\s+earlier\s+posts?(?:…|\.\.\.)\s*\((\d+)\s+older\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在加载更早动态…（共 $1 条更早）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry\s+loading\s+(\d+)\s+earlier\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '重试加载 $1 条更早动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["loading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Loading\s+(\d+)\s+earlier\s+posts?(\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, dot) => '正在加载 ' + n + ' 条更早动态' + (dot ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+earlier\s+posts?\s+could\s+not\s+be\s+loaded(\.)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, dot) => '无法加载 ' + n + ' 条更早动态' + (dot ? '。' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing\s+latest\s+(\d+)\s+of\s+(\d+)\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '当前显示最新 $1 / $2 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^read\s+#(\d+)\s*·\s*updated\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, seq, when) => {
              const w = when.trim();
              if (/^just\s+now$/i.test(w)) return '已读至 #' + seq + ' · 刚刚更新';
              const agoMatch = w.match(/^(.+?)\s+ago$/i);
              if (agoMatch) return '已读至 #' + seq + ' · ' + formatDurationCn(agoMatch[1]) + '前更新';
              return '已读至 #' + seq + ' · 更新于 ' + w;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["read"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^read\s+#(\d+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已读至 #$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Last\s+change:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '最近变更：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The\s+narrator\s+\(([^)]+)\)\s+was\s+stopped\.\s+Ask\s+the\s+coordinator\s+to\s+add\s+a\s+new\s+one\s+\(([^)]+)\)\.?$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白（$1）已停止。请让协调器添加新的旁白（$2）。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The\s+narrator['’]s\s+last\s+step\s+failed:\s*(.+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白上一步执行失败：$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^the\s+narrator['’]s\s+view\s+failed\s+\((.+)\)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白视图加载失败（$1）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^#([A-Za-z0-9_.-]+)\s+is\s+archived:\s+this\s+addresses\s+nobody$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '#$1 已归档：此提及不会通知任何人');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["everyone"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Everyone\s+in\s+#([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '#$1 中的所有人');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+threads?\s+open$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 个线程进行中');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+waiting\s+on\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 项正在等待 @$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+(stuck|needs?\s+you|in\s+review|active)$/i.exec(trimmed))) {
            const fixed = ((_m, n, kind) => {
              const lk = kind.toLowerCase();
              if (lk === 'stuck') return n + ' 项卡住';
              if (lk.startsWith('need')) return n + ' 项需要你处理';
              if (lk === 'in review') return n + ' 项审核中';
              return n + ' 项活跃';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["up"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Up\s+next\s+·\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '接下来 · $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^\+(\d+)\s+more$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '还有 +$1 项');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting\s+on\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待 @$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting\s+on\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '等待 $1 位成员');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["working"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Working\s+for\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在为 @$1 处理');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?\s+over\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, n, dur) => n + ' 条动态 · 历时 ' + formatDurationCn(dur)).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?\s+since\s+the\s+view\s+was\s+updated$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '自视图上次更新以来新增了 $1 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+posts?$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 条动态');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^last\s+seen\s+(\d+)([mhd])\s+ago$/i.test(trimmed)) {
            const unitMap = { m: '分钟', h: '小时', d: '天' };
            const fixed = trimmed.replace(/^last\s+seen\s+(\d+)([mhd])\s+ago$/i, (_m, n, u) => '最近活跃于 ' + n + ' ' + unitMap[u.toLowerCase()] + '前');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["runs"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Runs\s+on\s+(.+)$/.exec(trimmed)) && !/^(?:every|each)\b/i.test(_rx[1])) {
            const fixed = '运行于 ' + _rx[1];
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open\s+@([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开 @$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["go"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Go\s+to\s+#(\d+)\s+on\s+the\s+Board$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '跳转到看板 #$1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["posted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Posted\s+in\s+#([A-Za-z0-9_.-]+);\s+click\s+to\s+show\s+only\s+#([A-Za-z0-9_.-]+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '发布于 #$1；点击仅查看 #$2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exporting"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exporting\s+(\d+)%$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在导出 $1%');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exported[ \t]+(\S(?:[^\r\n]*?\S)?)[ \t]+\((.+)\)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '已导出 $1（$2）');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["gif"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^GIF\s+ready\s+\((.+)\)\s+—\s+right-click\s+image\s+to\s+save\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, 'GIF 已就绪（$1）— 右键图片即可保存。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rendering"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Rendering\s+(.+?)…$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '正在渲染 $1…');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["download"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Download\s+(.+\.gif)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '下载 $1');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+frames?\s+·\s+(.+)$/i.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 帧 · $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["narrator"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Narrator\s+read\s+up\s+to\s+#(\d+)\s+of\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '旁白已阅读至 #$1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["overview"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^overview\s+·\s+from\s+the\s+narrator['’]s\s+notes\s+·\s+(.+)$/i.exec(trimmed))) {
            const fixed = ((_m, reason) => {
              const r = reason.trim();
              if (/^view\.html\s+is\s+over\s+64\s+KB$/i.test(r)) return '概览 · 来自旁白笔记 · view.html 超过 64 KB';
              if (/^no\s+view\.html\s+yet$/i.test(r)) return '概览 · 来自旁白笔记 · 尚无 view.html';
              if (/^loading\s+the\s+narrator\s+view$/i.test(r)) return '概览 · 来自旁白笔记 · 正在加载旁白视图';
              const failM = r.match(/^the\s+narrator['’]s\s+view\s+failed\s+\((.+)\)$/i);
              if (failM) return '概览 · 来自旁白笔记 · 旁白视图加载失败（' + failM[1] + '）';
              return '概览 · 来自旁白笔记 · ' + reason;
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["opening"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opening\s+(.+?)'s\s+conversation\s+needs\s+the\s+app\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '打开 $1 的对话需要在客户端内操作。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.*?\S)\s+runs\s+on\s+(.+?);\s+open\s+it\s+there\.$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '$1 运行在 $2 上，请在对应设备打开。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["now"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Now\s+·\s+(\d+)\s+\/\s+(\d+)$/.exec(trimmed))) {
            const fixed = applyAnchoredMatch(_rx, '现在 · $1 / $2');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["coordinator"], (trimmed, text) => {
      if (/^Coordinator\s+·\s+(\d+)\s+of\s+(\d+)\s+done(?:\s+·\s+Needs you)?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^Coordinator\s+·\s+(\d+)\s+of\s+(\d+)\s+done(\s+·\s+Needs you)?$/,
              (_m, d, t, needs) => '协调器 · 已完成 ' + d + ' / ' + t + (needs ? ' · 需要你处理' : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["resolved"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.0 动态规则：收件箱/插件权限/听写语言/移动对话/打开方式/引导与审批/MCP 表单校验 =====
          if ((_rx = /^Resolved "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, title) => '已解决“' + title + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["allowed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Allowed in (.+)$/.exec(trimmed))) {
            const scopeRaw = _rx[1].trim();
            const scopeLower = scopeRaw.toLowerCase();
            const fixed = scopeLower === 'this conversation'
              ? '在此对话中允许'
              : scopeLower === 'this project'
                ? '在此项目中允许'
                : scopeLower === 'this workspace'
                  ? '在此工作区中允许'
                  : '已在 ' + _rx[1] + ' 中允许';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["revoke"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Revoke all:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '全部撤销：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["revoke"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Revoke:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '撤销：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All (\d+) will be revoked\. The plugin will ask before doing this again\.$/.exec(trimmed))) {
            const fixed = ((_m, n) => '全部 ' + n + ' 项将被撤销。下次执行此操作前插件将重新询问。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added MCP server "(.+)", but it failed to start:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name, detail) => '已添加 MCP 服务器“' + name + '”，但启动失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added ([^.\r\n]{1,80})\.$/.exec(trimmed)) && !/\b(?:are|is|will|can|have|has|were|was|sync|syncs)\b/i.test(_rx[1])) {
            const fixed = '已添加 ' + _rx[1] + '。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (!/ from Recent\.?$/.test(trimmed) && /^Removed ([^.\r\n]{1,80})\.$/.test(trimmed)) {
            const fixed = trimmed.replace(/^Removed ([^.\r\n]{1,80})\.$/, (_m, name) => '已移除 ' + name + '。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error signing in to MCP server:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '登录 MCP 服务器出错：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error starting sign-in:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '启动登录失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No matching languages for "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, q) => '未找到匹配“' + q + '”的语言').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["move"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Move this conversation to "(.+)"\?$/.exec(trimmed))) {
            const fixed = ((_m, target) => '确定将此对话移动到“' + target + '”吗？').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove this conversation from its (workspace|project)\?$/i.exec(trimmed))) {
            const fixed = ((_m, kind) => '确定将此对话从所属' + (/^workspace$/i.test(kind) ? '工作区' : '项目') + '中移除吗？').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \((Not running|Sidecar disabled)\)$/.exec(trimmed))) {
            const fixed = ((_m, prefix, reason) => {
              const prefixCn = /\((?:Not running|Sidecar disabled)\)$/.test(prefix)
                ? prefix
                : (Object.prototype.hasOwnProperty.call(dictionary, prefix)
                  ? dictionary[prefix]
                  : (lowerDictionary.get(prefix.toLowerCase()) || translateString(prefix)));
              const reasonCn = reason === 'Sidecar disabled' ? 'Sidecar 已禁用' : '未运行';
              return prefixCn + '（' + reasonCn + '）';
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) waiting on you$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项正在等待你处理').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sorry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sorry, this account is ineligible to use (.+)$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '抱歉，此账户无权使用 ' + prod).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["further"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Further action is required to use (.+)$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '需要完成进一步操作才能使用 ' + prod).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["waiting"], (trimmed, text) => {
      if (/^Waiting for approval to (access|execute|run \(unsandboxed\)|run|read|write|edit|modify|delete|use|download from|download|grant administrator access for|grant administrator access|open|send|purchase|share|install|connect)(?::\s*(.+))?$/i.test(trimmed)) {
            const verbMap235 = {
              access: '访问',
              execute: '执行',
              'run (unsandboxed)': '运行（非沙盒）',
              run: '运行',
              read: '读取',
              write: '写入',
              edit: '编辑',
              modify: '修改',
              delete: '删除',
              use: '使用',
              'download from': '下载来源',
              download: '下载',
              'grant administrator access for': '授予管理员权限',
              'grant administrator access': '授予管理员权限',
              open: '打开',
              send: '发送',
              purchase: '购买',
              share: '共享',
              install: '安装',
              connect: '连接',
            };
            const fixed = trimmed.replace(
              /^Waiting for approval to (access|execute|run \(unsandboxed\)|run|read|write|edit|modify|delete|use|download from|download|grant administrator access for|grant administrator access|open|send|purchase|share|install|connect)(?::\s*(.+))?$/i,
              (_m, verb, target) => '正在等待批准' + (verbMap235[verb.toLowerCase()] || verb) + (target ? '：' + target : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["wants"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Wants to run:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '请求运行：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["minimum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Minimum length is (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最少需要 ' + n + ' 个字符').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum length is (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最多允许 ' + n + ' 个字符').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["minimum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Minimum value is (-?\d+(?:\.\d+)?)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最小值为 ' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum value is (-?\d+(?:\.\d+)?)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最大值为 ' + n).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select at least (\d+) items?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '请至少选择 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["select"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Select at most (\d+) items?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '最多选择 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["input"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Input must match (.+)$/.exec(trimmed))) {
            const fixed = ((_m, pat) => '输入内容必须匹配 ' + pat).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["dismissed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Dismissed:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '已关闭：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["dismiss"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Dismiss:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '关闭：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["forked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Forked from (.+)$/.exec(trimmed))) {
            const fixed = ((_m, src) => '分叉自 ' + src).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open URL in system browser:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, url) => '在系统浏览器中打开链接：' + url).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["required"], (trimmed, text) => {
      if (/^Required to ([^:\r\n]{1,40}):\s*(.+)$/.test(trimmed)) {
            const reqActMap = {
              save: '保存', create: '创建', enable: '启用', run: '运行',
              continue: '继续', submit: '提交', activate: '激活', start: '启动',
            };
            const fixed = trimmed.replace(/^Required to ([^:\r\n]{1,40}):\s*(.+)$/, (_m, act, items) => {
              const action = act.trim().toLowerCase();
              const actCn = Object.prototype.hasOwnProperty.call(reqActMap, action) ? reqActMap[action] : act;
              if (action === 'save' || action === 'continue' || action === 'create') {
                const fields = formatAutomationFields(items);
                if (fields) return actCn + '前请补全：' + fields;
              }
              return '执行“' + actCn + '”所需的条件：' + items;
            });
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["self"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Self \(([^)\r\n]{1,40})\)$/.exec(trimmed))) {
            const fixed = ((_m, field) => '自身（' + field + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["message"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.1 动态规则：队列无障碍通知/计划评论/Git 提交流/Hook 匹配/查看器/调度时间 =====
          if ((_rx = /^Message queued\.(?:\s+(\d+)\s+messages?\s+in\s+queue\.)?\s+(Sends after background work finishes\.|Sends after agent finishes working\.)\s+Actions available:\s*Send Now,\s*Edit,\s*Delete\.$/i.exec(trimmed))) {
            const fixed = ((_m, n, when) => {
                const whenCn = /background work/i.test(when) ? '将在后台工作完成后发送。' : '将在智能体完成当前工作后发送。';
                return '消息已加入队列。' + (n ? '队列中共有 ' + n + ' 条消息。' : '') + whenCn + '可用操作：立即发送、编辑、删除。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["proceed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Proceed with implementation plan and (\d+) comments?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '按实施计划继续并附带 ' + n + ' 条评论').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) earlier steps?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '显示更早的 ' + n + ' 个步骤').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["turn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Turn (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, cur, total) => '第 ' + cur + ' / ' + total + ' 轮次').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["go"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Go to turn (\d+) of (\d+)$/i.exec(trimmed))) {
            const fixed = ((_m, cur, total) => '跳转到第 ' + cur + ' / ' + total + ' 轮次').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) Files? With Changes$/i.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个已更改文件').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All changes since (.+)$/.exec(trimmed))) {
            const fixed = ((_m, ref) => '自 ' + ref + ' 以来的所有更改').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["push"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Push (\d+) commits? to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, n, remote) => '推送 ' + n + ' 个提交到 ' + remote).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pushed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pushed (\d+) commits? to (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, n, remote) => '已推送 ' + n + ' 个提交到 ' + remote + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["pushed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pushed to (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, remote) => '已推送到 ' + remote + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["publish"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Publish (.+) to origin$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '将 ' + branch + ' 发布到 origin').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["published"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Published (.+) to origin\.$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '已将 ' + branch + ' 发布到 origin。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["hook"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hook will only trigger if the tool name (matches|starts with) (.+)\.$/.exec(trimmed))) {
            const op = _rx[1];
            const patCn = _rx[2].replace(/\s+or\s+/g, ' 或 ');
            const fixed = op === 'matches'
              ? ('仅当工具名称匹配 ' + patCn + ' 时才会触发 Hook。')
              : ('仅当工具名称以 ' + patCn + ' 开头时才会触发 Hook。');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^⚠️\s*Failed to render (LaTeX|Mermaid diagram):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, kind, msg) => '⚠️ 渲染 ' + (kind === 'LaTeX' ? 'LaTeX ' : 'Mermaid 图表') + '失败：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["every"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Every hour(?: at :([0-5]\d))?(?:\s*·\s*(.+))?$/i.exec(trimmed))) {
            const tail = _rx[2] ? (SCHEDULE_SURFACE_MAP[_rx[2].trim().toLowerCase()] || _rx[2]) : '';
            const fixed = (_rx[1] ? formatHourlySchedule(_rx[1]) : '每小时') + (tail ? ' · ' + tail : '');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["today","tomorrow","yesterday"], (trimmed, text) => {
      if (/^(Today|Tomorrow|Yesterday)\s+(\d{1,2}:\d{2}(?:\s*[AP]M)?)$/i.test(trimmed)) {
            const dayWordMap = { today: '今天', tomorrow: '明天', yesterday: '昨天' };
            const fixed = trimmed.replace(
              /^(Today|Tomorrow|Yesterday)\s+(\d{1,2}:\d{2}(?:\s*[AP]M)?)$/i,
              (_m, d, t) => (dayWordMap[d.toLowerCase()] || d) + ' ' + t
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["blocked"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.35.2 动态规则：导航拦截、登录面板与操作失败错误前缀 =====
          if ((_rx = /^Blocked navigation to "(.+)"$/.exec(trimmed))) {
            const fixed = ((_m, url) => '已拦截前往“' + url + '”的导航').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in from the ([^.!?\r\n]{1,40}) panel\.$/.exec(trimmed))) {
            const fixed = ((_m, panel) => '请从 ' + panel + ' 面板登录。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in to use ([^.!?\r\n]{1,40})!$/.exec(trimmed))) {
            const fixed = ((_m, prod) => '请登录以使用 ' + prod + '！').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (create|save|unarchive|delete) (project|workspace|settings|project settings|project permissions|cloud permission settings|project Google3 configuration|configuration):\s*(.+)$/i.test(trimmed)) {
            const actMap2352 = { create: '创建', save: '保存', unarchive: '取消归档', delete: '删除' };
            const targetMap2352 = {
              project: '项目',
              workspace: '工作区',
              settings: '设置',
              'project settings': '项目设置',
              'project permissions': '项目权限',
              'cloud permission settings': '云端权限设置',
              'project google3 configuration': '项目 Google3 配置',
              configuration: '配置',
            };
            const fixed = trimmed.replace(
              /^Failed to (create|save|unarchive|delete) (project|workspace|settings|project settings|project permissions|cloud permission settings|project Google3 configuration|configuration):\s*(.+)$/i,
              (_m, act, target, detail) =>
                (actMap2352[act.toLowerCase()] || act) + (targetMap2352[target.toLowerCase()] || target) + '失败：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not attach folder "(.+)":\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, folder, detail) => '无法附加文件夹“' + folder + '”：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not (attach image|open folder):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, detail) => '无法' + (act === 'attach image' ? '附加图片' : '打开文件夹') + '：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error (installing MCP server|refreshing MCP servers|restarting MCP server|updating agent):\s*(.+)$/.test(trimmed)) {
            const errActMap2352 = {
              'installing MCP server': '安装 MCP 服务器',
              'refreshing MCP servers': '刷新 MCP 服务器',
              'restarting MCP server': '重启 MCP 服务器',
              'updating agent': '更新智能体',
            };
            const fixed = trimmed.replace(
              /^Error (installing MCP server|refreshing MCP servers|restarting MCP server|updating agent):\s*(.+)$/,
              (_m, act, detail) => (errActMap2352[act] || act) + '出错：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error restarting ([^:\r\n]{1,60}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name, detail) => '重启 ' + name + ' 出错：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to send interaction:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '发送交互失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      // ===== Antigravity v2.36.0 动态规则：远程控制实例/环境变量密钥/Feed 信息流/线程回应/预览端口/工作区与操作报错 =====
          if ((_rx = /^Failed to load instances:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '加载实例失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["project"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Project:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, name) => '项目：' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["replace","add"], (trimmed, text) => {
      if (/^(Replace|Add) (environment variable|network secret|secret):\s*(.+)$/.test(trimmed)) {
            const kindMap236 = {
              'environment variable': '环境变量',
              'network secret': '网络密钥',
              secret: '密钥',
            };
            const fixed = trimmed.replace(
              /^(Replace|Add) (environment variable|network secret|secret):\s*(.+)$/,
              (_m, act, kind, label) => (act === 'Replace' ? '替换' : '添加') + (kindMap236[kind] || kind) + '：' + label
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["please"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Please fill in all required fields:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, fields) => '请填写所有必填字段：' + fields).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Environment variable "([^"]+)" is reserved by the system and cannot be used\. Choose a different (key|name)\.$/.exec(trimmed))) {
            const fixed = ((_m, name, unit) => '环境变量“' + name + '”为系统保留名称，无法使用，请换一个' + (unit === 'key' ? '键名' : '名称') + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      if (/^Environment variable "([^"]+)" is already used by (.+) in this scope\. Choose a different (key|name|an Environment Variable|a Network Secret) or (delete|replace|update) the existing credential\.$/.test(trimmed)) {
            const targetKindMap236 = {
              'an Environment Variable': '环境变量',
              'a Network Secret': '网络密钥',
              'another credential': '其他凭证',
            };
            const unitMap236 = {
              key: '键名',
              name: '名称',
              'an Environment Variable': '环境变量',
              'a Network Secret': '网络密钥',
            };
            const actMap236 = { delete: '删除', replace: '替换', update: '更新' };
            const fixed = trimmed.replace(
              /^Environment variable "([^"]+)" is already used by (.+) in this scope\. Choose a different (key|name|an Environment Variable|a Network Secret) or (delete|replace|update) the existing credential\.$/,
              (_m, name, owner, unit, act) => {
                let ownerCn = owner;
                if (ownerCn.startsWith('an Environment Variable')) {
                  ownerCn = '环境变量' + ownerCn.slice('an Environment Variable'.length);
                } else if (ownerCn.startsWith('a Network Secret')) {
                  ownerCn = '网络密钥' + ownerCn.slice('a Network Secret'.length);
                } else if (targetKindMap236[ownerCn]) {
                  ownerCn = targetKindMap236[ownerCn];
                }
                return '环境变量“' + name + '”在当前作用域内已被 ' + ownerCn + ' 占用，请换一个' + (unitMap236[unit] || unit) + '，或' + (actMap236[act] || act) + '现有凭证。';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+agents?\s+(?:is|are)\s+working quietly in the background\. Anything that needs your input will show up here\.$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个智能体正在后台静默运行。任何需要你确认的内容都会显示在这里。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["looks"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Looks good on (.+?) — go ahead and proceed\.$/.exec(trimmed))) {
            const fixed = ((_m, artifact) => '关于“' + artifact + '”的内容没有问题 — 请继续执行。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["running"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Running [“"](.+?)[”"] now$/.exec(trimmed))) {
            const fixed = ((_m, name) => '正在立即运行“' + name + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+of\s+(\d+)\s+steps done$/.exec(trimmed))) {
            const fixed = ((_m, done, total) => '已完成 ' + done + ' / ' + total + ' 步').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["restore"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Restore (\d+) cleared$/.exec(trimmed))) {
            const fixed = ((_m, n) => '恢复已清除的 ' + n + ' 项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["reply"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reply in thread to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, user) => '在线程中回复 ' + user).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      if (/^You reacted with (.+)$/.test(trimmed)) {
            const reactNameMap = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const fixed = trimmed.replace(
              /^You reacted with (.+)$/,
              (_m, emoji) => '你添加了回应 ' + (reactNameMap[emoji] || emoji)
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (/^([^:\r\n]{1,160}) reacted with (thumbs up|thumbs down|eyes|heart|[^\x00-\x7F\s]{1,12})$/.test(trimmed)) {
            const reactNameMap = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const mReact = trimmed.match(/^([^:\r\n]{1,160}) reacted with (thumbs up|thumbs down|eyes|heart|[^\x00-\x7F\s]{1,12})$/);
            const rawActors = mReact[1];
            const reactEmoji = reactNameMap[mReact[2]] || mReact[2];
            const isGroupActor = rawActors === '1 person' ||
              /^\d+ people$/.test(rawActors) ||
              /(?:,\s+|\s+)and\s+/.test(rawActors);
            if (isGroupActor || rawActors.length <= 40) {
              let actorsCn = rawActors;
              if (actorsCn === '1 person') {
                actorsCn = '1 人';
              } else if (/^(\d+) people$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(\d+) people$/, (_pm, n) => n + ' 人');
              } else if (/^(.+),\s+and (\d+) others?$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+),\s+and (\d+) others?$/, (_pm, names, n) =>
                  names.replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 以及其他 ' + n + ' 人'
                );
              } else if (/^(.+) and (\d+) others?$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+) and (\d+) others?$/, (_pm, name, n) =>
                  name.replace(/^You\b/, '你') + ' 以及其他 ' + n + ' 人'
                );
              } else if (/^(.+),\s+and (.+)$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+),\s+and (.+)$/, (_pm, names, last) =>
                  names.replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 和 ' + last
                );
              } else if (/^(.+) and (.+)$/.test(actorsCn)) {
                actorsCn = actorsCn.replace(/^(.+) and (.+)$/, (_pm, first, second) =>
                  first.replace(/^You\b/, '你') + ' 和 ' + second
                );
              }
              const fixed = actorsCn + (/[\u4e00-\u9fa5]$/.test(actorsCn) ? '' : ' ') + '添加了回应 ' + reactEmoji;
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^(.+?) \((\d+)\), click to remove your reaction$/.exec(trimmed))) {
            const fixed = ((_m, emoji, count) => emoji + ' (' + count + ')，点击移除你的回应').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove (.+?) reaction$/.exec(trimmed))) {
            const fixed = ((_m, emoji) => '移除 ' + emoji + ' 回应').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["copied","copy"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Copied|Copy) link to (.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, target) => (act === 'Copied' ? '已复制 ' : '复制 ') + target + ' 的链接').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thread"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thread:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, title) => '线程：' + title).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["thread","topic"], (trimmed, text) => {
      if (/^(Thread|Topic)\s+(?=[A-Za-z0-9_#-]{1,64}$)(?=[A-Za-z0-9_#-]*[\d_#-])([A-Za-z0-9_#-]+)$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^(Thread|Topic)\s+([A-Za-z0-9_#-]{1,64})$/,
              (_m, kind, id) => (kind === 'Thread' ? '线程 ' : '主题 ') + id
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) (?:replies|reply)$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 条回复').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No messages matching [“"](.+)[”"]( in loaded messages)?\.$/.exec(trimmed))) {
            const fixed = ((_m, q, inLoaded) =>
                inLoaded
                  ? '在已加载的消息中没有匹配“' + q + '”的结果。'
                  : '没有匹配“' + q + '”的消息。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["resume"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Resume the conversation to start its workspace again, then start the server on port (\d+) and retry\.$/.exec(trimmed))) {
            const fixed = ((_m, port) => '请恢复对话以重新启动其工作区，然后在端口 ' + port + ' 上启动服务器后重试。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No server is listening on port (\d+) inside the remote workspace\. Start it, or ask the agent to, then retry\.$/.exec(trimmed))) {
            const fixed = ((_m, port) => '远程工作区内的端口 ' + port + ' 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["work"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Work locally on (.+)$/.exec(trimmed))) {
            const fixed = ((_m, target) => '在本地处理 ' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["work"], (trimmed, text) => {
      if (
            /^Work in (.+)$/.test(trimmed) &&
            !/^Work in (?:progress|a|an|the|this|your|my|our)\b/i.test(trimmed) &&
            !/[.!?]$/.test(trimmed) &&
            /(?:[\/\\:~]|\.[A-Za-z0-9_-])/.test(trimmed.slice(8))
          ) {
            const fixed = trimmed.replace(
              /^Work in (.+)$/,
              (_m, dir) => '工作目录：' + dir
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["checked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Checked out in (.+)$/.exec(trimmed))) {
            const fixed = ((_m, branch) => '已检出至 ' + branch).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["automatically"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Automatically create a new (.+?) workspace when the conversation starts$/.exec(trimmed))) {
            const fixed = ((_m, vcs) => '对话开始时自动创建新的 ' + vcs + ' 工作区').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["environment"], (trimmed, text) => {
      if (/^Environment paused\. Click to resume it and load the ([^.!?\r\n]{1,40})\.$/.test(trimmed)) {
            const envTargetMap = {
              terminal: '终端', preview: '预览', diff: '差异', file: '文件', editor: '编辑器',
              image: '图片', video: '视频', audio: '音频', media: '媒体',
            };
            const fixed = trimmed.replace(
              /^Environment paused\. Click to resume it and load the ([^.!?\r\n]{1,40})\.$/,
              (_m, target) => '环境已暂停，点击恢复以加载' + (envTargetMap[target.toLowerCase()] || target) + '。'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to load (terminal|preview|diff|file|editor|document|notebook|video|audio|logs|data|page|frame|view|content)$/i.test(trimmed)) {
            const loadTargetMap = {
              terminal: '终端', preview: '预览', diff: '差异', file: '文件', editor: '编辑器',
              document: '文档', notebook: 'Notebook', video: '视频', audio: '音频',
              logs: '日志', data: '数据', page: '页面', frame: '框架', view: '视图', content: '内容',
            };
            const fixed = trimmed.replace(
              /^Failed to load ([a-z]+)$/i,
              (_m, target) => '加载' + (loadTargetMap[target.toLowerCase()] || target) + '失败'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (update|remove|toggle) (agent|plugin):\s*(.+)$/i.test(trimmed)) {
            const actMap236 = { update: '更新', remove: '移除', toggle: '切换' };
            const objMap236 = { agent: '智能体', plugin: '插件' };
            const fixed = trimmed.replace(
              /^Failed to (update|remove|toggle) (agent|plugin):\s*(.+)$/i,
              (_m, act, obj, detail) => (actMap236[act.toLowerCase()] || act) + (objMap236[obj.toLowerCase()] || obj) + '失败：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to (delete recordings|write MCP config):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, act, detail) => (act === 'delete recordings' ? '删除录音失败：' : '写入 MCP 配置失败：') + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error (submitting auth code|disconnecting MCP server|toggling MCP server|deleting MCP server|toggling tool):\s*(.+)$/.test(trimmed)) {
            const errMap236 = {
              'submitting auth code': '提交授权码',
              'disconnecting MCP server': '断开 MCP 服务器',
              'toggling MCP server': '切换 MCP 服务器',
              'deleting MCP server': '删除 MCP 服务器',
              'toggling tool': '切换工具',
            };
            const fixed = trimmed.replace(
              /^Error (submitting auth code|disconnecting MCP server|toggling MCP server|deleting MCP server|toggling tool):\s*(.+)$/,
              (_m, act, detail) => (errMap236[act] || act) + '出错：' + detail
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This deletes (\d+) call recordings? \(([^)]+)\)(?: from your machine\. You can['’]t undo this\.| and cannot be undone\.)$/.exec(trimmed))) {
            const fixed = ((_m, n, size) =>
                trimmed.includes('from your machine.')
                  ? '此操作将从你的设备中删除 ' + n + ' 条通话录音（' + size + '），且无法撤销。'
                  : '此操作将删除 ' + n + ' 条通话录音（' + size + '），且无法撤销。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["secret"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Secret for a new ([^.!?\r\n]{1,60}) account$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '新 ' + provider + ' 账户的密钥').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["new"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^New secret for ([^\r\n]{1,100})$/.exec(trimmed))) {
            const fixed = ((_m, target) => '新建密钥：' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["secret","label","authorization","more"], (trimmed, text) => {
      if (
            /^(Secret|Label|Authorization code|More) for ([^!?\r\n]{1,80})$/.test(trimmed) &&
            !/^More for (?:you|your|me|my|us|our|them|their|everyone|everybody|all|details|info|information|now)(?:\s|$)/i.test(trimmed)
          ) {
            const prefixMap236 = {
              Secret: '密钥：',
              Label: '标签：',
              'Authorization code': '授权码：',
              More: '更多操作：',
            };
            const fixed = trimmed.replace(
              /^(Secret|Label|Authorization code|More) for ([^!?\r\n]{1,80})$/,
              (_m, kind, target) => (prefixMap236[kind] || kind + '：') + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Sign in to ([^.!?\r\n]{1,40}) remotely$/.exec(trimmed))) {
            const fixed = ((_m, target) => '远程登录到 ' + target).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["scroll"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Scroll to Bottom \((\d+) unread\)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '滚动到底部（' + n + ' 条未读）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["still"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Still thinking, (\d+) seconds?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '仍在思考中，已用时 ' + n + ' 秒').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["unfold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unfold lines (\d+)-(\d+)$/.exec(trimmed))) {
            const fixed = ((_m, start, end) => '展开第 ' + start + '-' + end + ' 行').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit comment:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, comment) => '编辑评论：' + comment).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["app"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^App view for ([^.!?\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, tool) => (tool === 'tool' ? '工具的应用视图' : tool + ' 的应用视图')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry uploading (.+)$/.exec(trimmed))) {
            const fixed = ((_m, file) => '重试上传 ' + file).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["upload"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Upload failed for (.+)$/.exec(trimmed))) {
            const fixed = ((_m, file) => file + ' 上传失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open conversation ([^.!?\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, name) => '打开对话 ' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open the ([^.!?\r\n]{1,60}) plugin$/.exec(trimmed))) {
            const fixed = ((_m, name) => '打开 ' + name + ' 插件').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["rejected","suggested","error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Rejected|Suggested|Error) sending (.+?) to command$/.exec(trimmed))) {
            const fixed = ((_m, status, input) => {
                if (status === 'Rejected') return '已拒绝向命令发送 ' + input;
                if (status === 'Suggested') return '已建议向命令发送 ' + input;
                return '向命令发送 ' + input + ' 出错';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error while running:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, cmd) => '运行出错：' + cmd).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error while running ([^:\r\n]{1,60})$/.exec(trimmed))) {
            const fixed = ((_m, target) => '运行 ' + target + ' 时出错').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error while (saving|loading|deleting|creating|updating|connecting|disconnecting|syncing|uploading|downloading)$/i.test(trimmed)) {
            const actGerundMap = {
              saving: '保存', loading: '加载', deleting: '删除', creating: '创建',
              updating: '更新', connecting: '连接', disconnecting: '断开连接',
              syncing: '同步', uploading: '上传', downloading: '下载',
            };
            const fixed = trimmed.replace(
              /^Error while ([a-z]+)$/i,
              (_m, act) => (actGerundMap[act.toLowerCase()] || act) + '时出错'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["generating","generated","generate"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Generating|Generated|Generate) with (.+?) 🍌$/.exec(trimmed))) {
            const fixed = ((_m, state, model) => {
                if (state === 'Generating') return '正在使用 ' + model + ' 生成 🍌';
                if (state === 'Generated') return '已使用 ' + model + ' 生成 🍌';
                return '使用 ' + model + ' 生成 🍌';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["web","language","release"], (trimmed, text) => {
      if (/^(?:Web app|Language server|Release channel):[ \t]*\S[^\r\n]*(?:\r?\n(?:Web app|Language server|Release channel):[ \t]*\S[^\r\n]*)*$/.test(trimmed)) {
            const keyMap236 = {
              'Web app': 'Web 应用',
              'Language server': '语言服务器',
              'Release channel': '发布通道',
            };
            const fixed = trimmed.replace(
              /^(Web app|Language server|Release channel):[ \t]*(\S[^\r\n]*)$/gm,
              (_m, key, val) => (keyMap236[key] || key) + '：' + val
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+\+?)\s+match(?:es)?$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个匹配项').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+needing your input$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项需要你处理').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)\s+tasks?\s+running$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个任务正在运行').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (
            /^Configure\s+([^.!?\r\n]{1,60})$/.test(trimmed) &&
            !/^Configure\s+(?:your|the|a|an|this|these|those|all|how|to|global|custom|default|local|remote|environment|network|project|workspace|settings?|permissions?|access|tools?)\b/i.test(trimmed) &&
            !/\b(?:for|to|with|in|on|of|from|the|your)\b/i.test(trimmed.slice(10)) &&
            !/^[a-z]+ [a-z]+/.test(trimmed.slice(10))
          ) {
            const fixed = trimmed.replace(
              /^Configure\s+([^.!?\r\n]{1,60})$/,
              (_m, target) => '配置 ' + target
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["remove","removed","couldn"], (trimmed, text) => {
      if (/^(Remove|Removed|Couldn['’]t remove) ([^\r\n]{1,100}) from Recent\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^(Remove|Removed|Couldn['’]t remove) ([^\r\n]{1,100}) from Recent(\.?)$/,
              (_m, act, host, dot) => {
                const end = dot ? '。' : '';
                if (act === 'Removed') return '已从最近记录中移除 ' + host + end;
                if (act === 'Remove') return '从最近记录中移除 ' + host + end;
                return '无法从最近记录中移除 ' + host + end;
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["cannot"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Cannot add folder:\s*"([^"]+)" is not a valid folder location\.$/.exec(trimmed))) {
            const fixed = ((_m, loc) => '无法添加文件夹：“' + loc + '”不是有效的文件夹路径。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to resolve folder:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, detail) => '解析文件夹失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["a"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^A file already exists at (.+)\.$/.exec(trimmed))) {
            const fixed = ((_m, targetPath) => '路径 ' + targetPath + ' 处已存在同名文件。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["can"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Can[’']t create this path — [“"](.+?)[”"] is a file, not a folder\.$/.exec(trimmed))) {
            const fixed = ((_m, name) => '无法创建此路径——“' + name + '”是一个文件，而非文件夹。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn[’']t disconnect ([^:\r\n]{1,80}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, target, detail) => '无法断开 ' + target + ' 的连接：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["restarted","deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Restarted|Deleted) "([^"]+)"\.$/.exec(trimmed))) {
            const fixed = ((_m, act, name) => (act === 'Restarted' ? '已重启' : '已删除') + '“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["created"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Created automation "([^"]+)"\.$/.exec(trimmed))) {
            const fixed = ((_m, name) => '已创建自动化任务“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (update|save|delete) "([^"]+)"$/.test(trimmed)) {
            const failActMap236 = { update: '更新', save: '保存', delete: '删除' };
            const fixed = trimmed.replace(
              /^Failed to (update|save|delete) "([^"]+)"$/,
              (_m, act, name) => (failActMap236[act] || act) + '“' + name + '”失败'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to load page (\d+):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, page, detail) => '加载第 ' + page + ' 页失败：' + detail).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["available"], (trimmed, text) => {
      // v2.37.0 与 Issue #110 动态规则（全部采用函数式替换以确保 $ 字符安全）
          const mAvailPlan = trimmed.match(/^Available on (paid )?([^.\r\n]{2,80}) plans?(?:(\.\s+Not included with your current plan\.?)|(\.))$/);
          if (mAvailPlan && (mAvailPlan[3] || mAvailPlan[1] || /\b(?:Google\s+AI|Pro|Ultra|Enterprise|Business|Team)\b/.test(mAvailPlan[2]))) {
            const paidPrefix = mAvailPlan[1] ? '付费版 ' : ' ';
            const plansCn = mAvailPlan[2]
              .replace(/,\s+and\b/g, ' 和')
              .replace(/\band\b/g, '和')
              .replace(/,\s+or\b/g, ' 或')
              .replace(/\bor\b/g, '或');
            const fixed = mAvailPlan[3]
              ? '仅适用于' + paidPrefix + plansCn + ' 套餐，当前套餐未包含。'
              : '仅适用于' + paidPrefix + plansCn + ' 套餐。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t load ([^\r\n]{1,60}) link title$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '无法加载 ' + provider + ' 链接标题').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You don['’]t have access to this ([^\r\n]{1,60}) link, so its title couldn['’]t be added\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '你没有此 ' + provider + ' 链接的访问权限，因此无法添加其标题。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["timed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Timed out fetching the ([^\r\n]{1,60}) link['’]s title\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '获取 ' + provider + ' 链接标题超时。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t fetch the ([^\r\n]{1,60}) link['’]s title\.$/.exec(trimmed))) {
            const fixed = ((_m, provider) => '无法获取 ' + provider + ' 链接标题。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["react"], (trimmed, text) => {
      if (/^React with (thumbs up|thumbs down|eyes|heart|(?=\S*[^\x00-\x7F])\S{1,16})$/.test(trimmed)) {
            const reactNameMap237 = {
              'thumbs up': '赞',
              'thumbs down': '踩',
              eyes: '关注',
              heart: '爱心'
            };
            const fixed = trimmed.replace(
              /^React with (thumbs up|thumbs down|eyes|heart|(?=\S*[^\x00-\x7F])\S{1,16})$/,
              (_m, emoji) => {
                const cn = reactNameMap237[emoji];
                return cn ? ('使用' + cn + '回应') : ('使用 ' + emoji + ' 回应');
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) people$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) others?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '其他 ' + n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["and"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^and (\d+) others?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '以及其他 ' + n + ' 人').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mOthersMulti = trimmed.match(/^([^\r\n]{1,160}),\s+and (\d+) others?$/);
          if (mOthersMulti && !/[:/\\]|\.[a-z0-9]{1,6}\b/i.test(mOthersMulti[1])) {
            const fixed = mOthersMulti[1].replace(/^You\b/, '你').replace(/,\s+/g, '、') + ' 以及其他 ' + mOthersMulti[2] + ' 人';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mOthersSingle = trimmed.match(/^([^\r\n,]{1,80}) and (\d+) others?$/);
          if (mOthersSingle && !/[:/\\]|\.[a-z0-9]{1,6}\b/i.test(mOthersSingle[1])) {
            const fixed = mOthersSingle[1].replace(/^You\b/, '你') + ' 以及其他 ' + mOthersSingle[2] + ' 人';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["retry"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Retry loading sign-in for ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, name) => '重试加载 ' + name + ' 的登录页面').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["add","enable"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Add|Enable) & apply ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, act, name) => (act === 'Add' ? '添加并应用 ' : '启用并应用 ') + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["edit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Edit ([^\r\n]{1,80}) in chat$/.exec(trimmed))) {
            const fixed = ((_m, name) => '在对话中编辑 ' + name).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      // ===== v2.37.0 高频可见动态 UI 补全（模型弃用、更新中断、权限预设、MCP/自定义预算、Git 分支/提交、浏览器步骤、下载与主题对比度） =====
          if ((_rx = /^([^\r\n]{1,80}) is no longer available\. Runs use ([^\r\n]{1,80}) instead\.?$/.exec(trimmed))) {
            const fixed = ((_m, oldM, newM) => oldM + ' 已不可用，运行将改用 ' + newM + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([^\r\n]{1,80}) is no longer available\. Runs will fail until you pick another model\.?$/.exec(trimmed))) {
            const fixed = ((_m, oldM) => oldM + ' 已不可用，在您选择其他模型之前运行将会失败。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (\d+) conversations in progress\. Updating will interrupt them, and they will automatically resume once the update completes\.?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '您当前有 ' + n + ' 个对话正在进行中。更新将会暂时中断这些对话，并在更新完成后自动恢复。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (\d+) conversations in progress\. Updating will cancel them and you['’]ll need to manually restart them\.?$/.exec(trimmed))) {
            const fixed = ((_m, n) => '您当前有 ' + n + ' 个对话正在进行中。更新将会取消这些对话，您需要手动重新启动。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["agent"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Agent permissions preset:\s*([^,\r\n]+),\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, preset, scope) => {
                const pCn = dictionary[preset.trim()] || preset.trim();
                const sCn = dictionary[scope.trim()] || lowerDictionary.get(scope.trim().toLowerCase()) || scope.trim();
                return '智能体权限预设：' + pCn + '，' + sCn;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The ([^\r\n]{1,80}) MCP server requires configuration parameters before it can be started\.?$/.exec(trimmed))) {
            const fixed = ((_m, srv) => 'MCP 服务器 ' + srv + ' 需要先配置参数才能启动。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["mcp"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^MCP server ([^\r\n]{1,80}) requires authentication$/.exec(trimmed))) {
            const fixed = ((_m, srv) => 'MCP 服务器 ' + srv + ' 需要身份验证').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) MCP servers? failed to start$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个 MCP 服务器启动失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t load plugin configuration:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, msg) => '无法加载插件配置：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) customizations failed to load$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 项自定义配置加载失败').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["exceeded"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exceeded the rules token budget\. Full rule content \(([\d,]+) tokens\) was replaced with a lightweight file-path pointer in context\.?$/.exec(trimmed))) {
            const fixed = ((_m, tok) => '已超出规则 Token 预算。完整规则内容（' + tok + ' tokens）在上下文中已替换为轻量级文件路径指针。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["all"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^All tools in this MCP server \(([\d,]+) tokens\) exceeded the customization budget and were excluded from context\.?$/.exec(trimmed))) {
            const fixed = ((_m, tok) => '此 MCP 服务器中的全部工具（' + tok + ' tokens）均超出自定义预算，已从上下文中排除。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) tools? excluded$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已排除 ' + n + ' 个工具').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) (demoted|excluded)$/.exec(trimmed))) {
            const fixed = ((_m, n, st) => n + (st === 'demoted' ? ' 项已降级' : ' 项已排除')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["branch"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Branch ([^\r\n]{1,120}) no longer exists$/.exec(trimmed))) {
            const fixed = ((_m, br) => '分支 ' + br + ' 已不存在').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t switch to ([^\r\n:]{1,120}):\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, br, err) => '无法切换到 ' + br + '：' + err).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t save base branch:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, err) => '无法保存基准分支：' + err).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["committed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Committed to ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, br) => '已提交到 ' + br + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["amended"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Amended commit on ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, br) => '已修正 ' + br + ' 上的提交。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([^\r\n]+?)\. This commit is already pushed; amending will require a force push\.?$/.exec(trimmed))) {
            const fixed = ((_m, summary) => {
                const sumCn = Object.prototype.hasOwnProperty.call(dictionary, summary)
                  ? dictionary[summary]
                  : (lowerDictionary.get(summary.toLowerCase()) || summary);
                return sumCn + '。此提交已推送到远端，修正后需要强制推送。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) browser steps?$/i.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个浏览器步骤').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["typing","typed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Typing|Typed) '([^\r\n]{1,200})' in Browser$/.exec(trimmed))) {
            const fixed = ((_m, verb, val) => (verb === 'Typing' ? '正在浏览器中输入“' : '已在浏览器中输入“') + val + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["downloads"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Downloads,\s*(\d+)% complete$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '下载，已完成 ' + pct + '%').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["low"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Low contrast ratio \(([\d.]+:1)\)\. Text may be hard to read\.?$/.exec(trimmed))) {
            const fixed = ((_m, ratio) => '对比度偏低（' + ratio + '），文字可能较难辨认。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["there"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^There are currently no Build with ([^\r\n]{1,60}) plugins available\.?$/.exec(trimmed))) {
            const fixed = ((_m, vendor) => '当前暂无可用的使用 ' + vendor + ' 构建插件。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      // ===== Ticket-70: Antigravity v2.38.0 高频动态规则（Chrome Cookie 导入、Banked Resets、Computer Use 应用授权/敏感确认、工作区信任、上下文窗口、远程技能上传与环境配置） =====
      
          if ((_rx = /^(\d+) banked resets?( available)?$/i.exec(trimmed))) {
            const fixed = ((_m, n, avail) => n + ' 次备用重置' + (avail ? '可用' : '')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["use"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Use banked reset \((\d+) left\)$/i.exec(trimmed))) {
            const fixed = ((_m, n) => '使用备用重置（剩余 ' + n + ' 次）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You have (a banked reset|[^\r\n—]{1,80})\s*[—-]\s*use it now to restore 100%\.?$/.exec(trimmed))) {
            const fixed = ((_m, item) => {
                const itemTrim = item.trim();
                const itemCn = itemTrim === 'a banked reset'
                  ? '1 次备用重置'
                  : (Object.prototype.hasOwnProperty.call(dictionary, itemTrim) ? dictionary[itemTrim] : (lowerDictionary.get(itemTrim.toLowerCase()) || itemTrim));
                return padCjk('您拥有', itemCn, '') + '——立即使用以恢复至 100%。';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["this"], (trimmed, text) => {
      if (trimmed.startsWith('This will restore your ') && /^This will restore your ([^\r\n]{1,120}) back to 100% using your (soonest-expiring banked reset|banked reset) \(([^\r\n,)]{1,80})(?:,\s*expires ([^\r\n)]{1,40}))?\)\.\s*You will have (\d+ banked resets?|no banked resets) remaining afterwards\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^This will restore your ([^\r\n]{1,120}) back to 100% using your (soonest-expiring banked reset|banked reset) \(([^\r\n,)]{1,80})(?:,\s*expires ([^\r\n)]{1,40}))?\)\.\s*You will have (\d+ banked resets?|no banked resets) remaining afterwards\.?$/,
              (_m, limits, kind, label, exp, rem) => {
                const limCn = Object.prototype.hasOwnProperty.call(dictionary, limits) ? dictionary[limits] : (lowerDictionary.get(limits.toLowerCase()) || translateString(limits));
                const kindCn = kind === 'soonest-expiring banked reset' ? '最早过期的备用重置' : '备用重置';
                const lblCn = Object.prototype.hasOwnProperty.call(dictionary, label) ? dictionary[label] : (lowerDictionary.get(label.toLowerCase()) || label);
                const remCn = rem === 'no banked resets' ? '无备用重置' : rem.replace(/^(\d+) banked resets?$/, '$1 次备用重置');
                const expPart = exp ? '，' + exp.trim() + ' 过期' : '';
                return padCjk('这会将您的', limCn, '恢复至 100%') + '（使用' + kindCn + '：' + lblCn + expPart + '）。使用后还将剩余' + (/^\d/.test(remCn) ? ' ' : '') + remCn + '。';
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["redeemed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Redeemed ([^\r\n!]{1,80})!\s*([^\r\n]{1,120}) (?:is|are) back to 100%\.?$/.exec(trimmed))) {
            const fixed = ((_m, label, limits) => {
                const labelCn = Object.prototype.hasOwnProperty.call(dictionary, label) ? dictionary[label] : (lowerDictionary.get(label.toLowerCase()) || label);
                const limitsCn = Object.prototype.hasOwnProperty.call(dictionary, limits) ? dictionary[limits] : (lowerDictionary.get(limits.toLowerCase()) || translateString(limits));
                return padCjk('已兑换', labelCn, '！') + padCjk('', limitsCn, '已恢复至 100%。');
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*Expires ([^\r\n(]{1,40}) \((\d+)d left\)$/.exec(trimmed))) {
            const fixed = ((_m, dt, days) => '· ' + dt.trim() + ' 过期（剩余 ' + days + ' 天）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^,\s*expires ([^\r\n]{1,40})$/.exec(trimmed))) {
            const fixed = ((_m, dt) => '，' + dt.trim() + ' 过期').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["chrome"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Chrome:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, prof) => 'Chrome：' + prof).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["import"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Import cookies from Chrome \(([^\r\n)]{1,120})\)$/.exec(trimmed))) {
            const fixed = ((_m, site) => '从 Chrome 导入 Cookie（' + site + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? from (Chrome(?: [^\r\n]{1,80})?) and reloaded ([^\r\n]{1,120})\.$/.exec(trimmed))) {
            const fixed = ((_m, n, src, site) => '已从 ' + src + ' 导入 ' + n + ' 个 Cookie 并重新加载 ' + site + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? for ([^\r\n]{1,120}) from (Chrome(?: [^\r\n]{1,80})?)\.(?:\s*No cookies found for ([^\r\n]{1,200}) in Chrome\.)?$/.exec(trimmed))) {
            const fixed = ((_m, n, target, src, missing) => {
                const targetCn = target.replace(/^(\d+) sites?$/, '$1 个站点');
                const base = '已从 ' + src + ' ' + padCjk('为', targetCn, '导入 ' + n + ' 个 Cookie。');
                return missing ? base + '在 Chrome 中未找到 ' + missing + ' 的 Cookie。' : base;
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies? for (\d+) sites?; couldn['’]t import ([^\r\n]{1,200})\.$/.exec(trimmed))) {
            const fixed = ((_m, n, sites, failed) => '已为 ' + sites + ' 个站点导入 ' + n + ' 个 Cookie；无法导入 ' + failed + '。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No cookies found for ([^\r\n]{1,200}) in Chrome\.$/.exec(trimmed))) {
            const fixed = ((_m, site) => '在 Chrome 中未找到 ' + site + ' 的 Cookie。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could", "couldn"], (trimmed, text) => {
      if (/^Could(?:n['’]t| not) import cookies for ([^\r\n]{1,160}?)\.(?:\s*Try again\.)?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^Could(?:n['’]t| not) import cookies for ([^\r\n]{1,160}?)\.(\s*Try again\.)?$/,
              (_m, target, retry) => {
                const targetCn = target.replace(/^(\d+) sites?$/, '$1 个站点');
                return padCjk('无法导入', targetCn, '的 Cookie') + (retry ? '，请重试。' : '。');
              }
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No sites match [“"]([^\r\n”"]{1,120})[”"]\.?$/.exec(trimmed))) {
            const fixed = ((_m, q) => '没有匹配“' + q + '”的站点。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["saved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Saved Gemini API key ending in ([^\r\n]{2,20})$/.exec(trimmed))) {
            const fixed = ((_m, tail) => '已保存尾号为 ' + tail + ' 的 Gemini API 密钥').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["changes"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Changes take effect after (?:restarting|relaunching) ([^\r\n]{1,80}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, app) => padCjk('重启', app, '后更改生效。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      const m = /^Failed to relaunch ([^\r\n]{1,80}[^.\r\n\s])\. Please relaunch manually\.?$/.exec(trimmed);
      if (m) {
        const fixed = padCjk('重启', m[1], '失败，请手动重新启动。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      const m = /^Always isn['’]t offered for ([^\r\n:]{1,80}): it can reach your messages, files,? or the web\.?$/.exec(trimmed);
      if (m) {
        const fixed = '不支持设置“始终允许”：' + m[1].trim() + '——它可访问您的消息、文件或网络。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      const m = /^Open ([^\r\n]{1,80}) to review and allow this action\.?$/.exec(trimmed);
      if (m) {
        const fixed = m[1].trim().toLowerCase() === 'the desktop app'
          ? '请打开桌面应用以审查并允许此操作。'
          : padCjk('请打开', m[1].trim(), '以审查并允许此操作。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Always allow ([^\r\n(]{1,80}) \(still asks before deleting or sending\)$/.exec(trimmed))) {
            const fixed = ((_m, app) => padCjk('始终允许', app.trim(), '（删除或发送前仍会询问）')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["never"], (trimmed, text) => {
      if (/^Never allow ([^\r\n]{1,80})$/.test(trimmed)) {
            const targetApp = trimmed.slice('Never allow '.length);
            if (!/\b(?:null|undefined|false|true|empty|zero)\b/i.test(targetApp)) {
              const fixed = padCjk('永不允许', targetApp, '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["allow"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Allow stays disabled until ([^\r\n]{1,80}) verifies this app\. You can wait, retry, or deny\.?$/.exec(trimmed))) {
            const fixed = ((_m, host) => padCjk('在', host === 'the host' ? '主机' : host, '完成此应用身份校验前，“允许”将保持禁用。您可以等待、重试或拒绝。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t verify this app with ([^\r\n]{1,80}?)\. Allow stays disabled\s*[—-]\s*(retry or deny|deny this request)\.?$/.exec(trimmed))) {
            const fixed = ((_m, host, act) => padCjk('无法通过', host === 'the host' ? '主机' : host, '校验此应用。“允许”保持禁用——') + (act === 'retry or deny' ? '请重试或拒绝。' : '请拒绝此请求。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^·\s*verified by ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => '· ' + padCjk('已由', who, '验证')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["verified"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Verified by ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('已由', who, '验证')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('save this change') && /^([^\r\n]*\S)\s+couldn['’]t save this change\. Try again\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+couldn['’]t save this change\. Try again\.?$/,
              (_m, app) => padCjk('', app, '无法保存此更改，请重试。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('save this choice') && /^([^\r\n]*\S)\s+couldn['’]t save this choice\. Choose an option below instead\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+couldn['’]t save this choice\. Choose an option below instead\.?$/,
              (_m, app) => padCjk('', app, '无法保存此选择，请改选下方选项。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["stopped"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stopped (\d+) agents?\s*·\s*Always-allowed apps unchanged$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已停止 ' + n + ' 个智能体 · 始终允许的应用设置不变').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('waits while you use its tab') && /^([^\r\n]*\S)\s+waits while you use its tab; other agents keep working\. Select Done to hand the tab back\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+waits while you use its tab; other agents keep working\. Select Done to hand the tab back\.?$/,
              (_m, who) => padCjk('您使用该标签页期间', who, '将暂停等待，其他智能体继续工作。选择“完成”即可交回标签页。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.includes('has stopped; other agents keep working') && /^([^\r\n]*\S)\s+has stopped; other agents keep working\. The tab is yours until you select Done\.?$/.test(trimmed)) {
            const fixed = trimmed.replace(
              /^([^\r\n]*\S)\s+has stopped; other agents keep working\. The tab is yours until you select Done\.?$/,
              (_m, who) => padCjk('', who, '已停止，其他智能体继续工作。选择“完成”前该标签页由您控制。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) agents are busy$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 个智能体正忙').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["context"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Context window about (\d+)% full, compacted since the last response$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '上下文窗口已使用约 ' + pct + '%（自上次回复后已压缩）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["context"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Context window (\d+)% full$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '上下文窗口已使用 ' + pct + '%').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+)% of the context window used$/.exec(trimmed))) {
            const fixed = ((_m, pct) => '已使用 ' + pct + '% 上下文窗口').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["trust"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Trust folders in ([^\r\n?]{1,120})\?$/.exec(trimmed))) {
            const projRaw = _rx[1].trim();
            const projCn = projRaw.toLowerCase() === 'this project'
              ? '此项目'
              : projRaw.toLowerCase() === 'this workspace'
                ? '此工作区'
                : projRaw;
            const fixed = padCjk('信任', projCn, '中的文件夹？');
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["trusted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Trusted through ([^\r\n]{1,200})$/.exec(trimmed))) {
            const fixed = ((_m, dirs) => padCjk('已通过', dirs, '继承信任')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["a"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^A personal skill named ([^\r\n]{1,120}) already exists\. Replace it with the selected folder\?$/.exec(trimmed))) {
            const fixed = ((_m, name) => padCjk('已存在名为', name, '的个人技能。是否用所选文件夹将其替换？')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["upload"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Upload all local \((\d+)\)$/.exec(trimmed))) {
            const fixed = ((_m, n) => '上传全部本地项（' + n + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) skills uploaded to Remote$/.exec(trimmed))) {
            const fixed = ((_m, n) => '已将 ' + n + ' 项技能上传至远程').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith(' uploaded to Remote') && /^([^\r\n]*\S)\s+uploaded to Remote$/.test(trimmed)) {
            const fixed = trimmed.replace(/^([^\r\n]*\S)\s+uploaded to Remote$/, (_m, name) => padCjk('已将', name, '上传至远程'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to upload ([^\r\n]{1,120}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, item) => padCjk('上传', item, '失败。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["folder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Folder "([^\r\n"]{1,160})" (exceeds the 100-file limit|exceeds the 2 MiB uncompressed size limit|exceeds the maximum depth of 16|is empty|must contain a SKILL\.md file at its root)\.?$/.exec(trimmed))) {
            const fixed = ((_m, name, reason) => {
                const map = {
                  'exceeds the 100-file limit': '超过 100 个文件上限。',
                  'exceeds the 2 MiB uncompressed size limit': '超过 2 MiB 未压缩体积上限。',
                  'exceeds the maximum depth of 16': '超过最大目录深度 16 层。',
                  'is empty': '为空。',
                  'must contain a SKILL.md file at its root': '根目录必须包含 SKILL.md 文件。',
                };
                return '文件夹“' + name + '”' + (map[reason] || reason);
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File "([^\r\n"]{1,160})" exceeds the 256 KiB per-file limit\.?$/.exec(trimmed))) {
            const fixed = ((_m, name) => '文件“' + name + '”超过单文件 256 KiB 上限。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["file"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^File path "([^\r\n"]{1,200})" is too long for tar archive\.?$/.exec(trimmed))) {
            const fixed = ((_m, p) => '文件路径“' + p + '”过长，无法写入 tar 归档。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid skill folder name "([^\r\n"]{1,160})"\.?$/.exec(trimmed))) {
            const fixed = ((_m, name) => '无效的技能文件夹名称“' + name + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid file path "([^\r\n"]{1,160})" in "([^\r\n"]{1,160})"\.?$/.exec(trimmed))) {
            const fixed = ((_m, p, f) => '“' + f + '”中存在无效文件路径“' + p + '”。').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["delete"], (trimmed, text) => {
      if (/^Delete [Aa]ll (Remote Agents|Personal Agents|Team Agents|Cloud Agents|Local Agents|Antigravity) [Dd]ata(\?)?$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.toLowerCase());
            if (lowerExact !== undefined) {
              cacheSet(trimmed, lowerExact);
              return replaceTrimmed(text, trimmed, lowerExact);
            }
            const scopeMap = {
              'remote agents': '远程智能体',
              'personal agents': '个人智能体',
              'team agents': '团队智能体',
              'cloud agents': '云端智能体',
              'local agents': '本地智能体',
              antigravity: 'Antigravity',
            };
            const fixed = trimmed.replace(
              /^Delete [Aa]ll (Remote Agents|Personal Agents|Team Agents|Cloud Agents|Local Agents|Antigravity) [Dd]ata(\?)?$/,
              (_m, scope, q) => padCjk('删除全部', scopeMap[scope.toLowerCase()] || scope, '数据') + (q ? '？' : '')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["permanently"], (trimmed, text) => {
      if (/^Permanently delete your ([^\r\n]{1,60}) conversations, projects, scheduled tasks, connected plugins and settings\. Data in the desktop app and your Google account are not affected\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Permanently delete your ([^\r\n]{1,60}) conversations, projects, scheduled tasks, connected plugins and settings\. Data in the desktop app and your Google account are not affected\.?$/,
              (_m, scope) => padCjk('永久删除您的', SURFACE_MAP[scope.toLowerCase()] || scope, '对话、项目、定时任务、已连接插件及设置。桌面应用和您的 Google 账户中的数据不会受到影响。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure global network secrets( and environment variables)? for your ([^\r\n.]{1,60}) environments\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Configure global network secrets( and environment variables)? for your ([^\r\n.]{1,60}) environments\.?$/,
              (_m, withEnv, scope) => padCjk('为您的', SURFACE_MAP[scope.toLowerCase()] || scope, '环境配置全局网络密钥' + (withEnv ? '与环境变量' : '') + '。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["configure"], (trimmed, text) => {
      if (/^Configure what the agent can do in local and ([^\r\n.]{1,60}) conversations\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Configure what the agent can do in local and ([^\r\n.]{1,60}) conversations\.?$/,
              (_m, scope) => padCjk('配置智能体在本地及', SURFACE_MAP[scope.toLowerCase()] || scope, '对话中可执行的操作。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["controls"], (trimmed, text) => {
      if (/^Controls permissions for ([^\r\n.]{1,60}) conversations\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Controls permissions for ([^\r\n.]{1,60}) conversations\.?$/,
              (_m, scope) => padCjk('控制', SURFACE_MAP[scope.toLowerCase()] || scope, '对话的权限策略。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["connect"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Connect an account for ([^\r\n]{1,120}) so the agent can run automations while you['’]re offline\.?$/.exec(trimmed))) {
            const fixed = ((_m, target) => padCjk('连接', target, '账户，以便智能体在您离线时也能运行自动化任务。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["no"], (trimmed, text) => {
      if (/^No server is listening on port (\d+) inside the ([^\r\n]{1,60}) workspace\. Start it, or ask the agent to, then retry\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^No server is listening on port (\d+) inside the ([^\r\n]{1,60}) workspace\. Start it, or ask the agent to, then retry\.?$/,
              (_m, port, env) => padCjk('', ENV_MAP[env.toLowerCase()] || env, '工作区内的端口 ' + port + ' 上没有正在监听的服务。请启动服务（或让智能体启动）后重试。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["the"], (trimmed, text) => {
      if (/^The ([^\r\n]{1,60}) workspace is not running$/.test(trimmed)) {
                  const fixed = trimmed.replace(/^The ([^\r\n]{1,60}) workspace is not running$/, (_m, env) => padCjk('', ENV_MAP[env.toLowerCase()] || env, '工作区未运行'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["its"], (trimmed, text) => {
      if (/^Its (projects|workspaces|conversations) appear when it reconnects\.?$/.test(trimmed)) {
            const nounMap = { projects: '项目', workspaces: '工作区', conversations: '对话记录' };
            const fixed = trimmed.replace(
              /^Its (projects|workspaces|conversations) appear when it reconnects\.?$/,
              (_m, noun) => '重新连接后将显示其' + (nounMap[noun] || noun) + '。'
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      if (trimmed.endsWith(' is offline') && trimmed.length <= 64 && /^([^\r\n]*\S)\s+is offline$/.test(trimmed)) {
            const fixed = trimmed.replace(/^([^\r\n]*\S)\s+is offline$/, (_m, host) => padCjk('', host, '已离线'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["show"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Show (\d+) more \((\d+) remaining\)$/.exec(trimmed))) {
            const fixed = ((_m, n, rem) => '显示其余 ' + n + ' 项（剩余 ' + rem + ' 项）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live tab of ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('', who, '的实时标签页')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["keyboard"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Keyboard input for ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who) => padCjk('', who, '的键盘输入')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["screenshot"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Screenshot of ([^\r\n]{1,80}) in ([^\r\n]{1,80})$/.exec(trimmed))) {
            const fixed = ((_m, who, app) => {
              const whoCn = who === 'the target' ? '目标界面' : who;
              const appCn = app === 'the app' ? '应用' : app;
              return padCjk('', whoCn, '在') + padCjk('', appCn, '中的截图');
            }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["managed"], (trimmed, text) => {
      if (/^Managed by the Memory plugin\. Disable the plugin to turn off or switch to built-in Memory\.?$/.test(trimmed)) {
            const fixed = '由“记忆”插件管理。请停用该插件以关闭此功能或切换到内置记忆。';
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
      if (/^Managed by ([^\r\n]{1,80}[^.\r\n\s])(\.)?$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.replace(/\.$/, '').toLowerCase());
            if (lowerExact !== undefined) {
              const out = trimmed.endsWith('.') && !/[。.!?！？]$/.test(lowerExact) ? lowerExact + '。' : lowerExact;
              cacheSet(trimmed, out);
              return replaceTrimmed(text, trimmed, out);
            }
            const m = trimmed.match(/^Managed by ([^\r\n]{1,80}[^.\r\n\s])(\.)?$/);
            const who = m[1];
            if (!/[.!?]\s/.test(who) && !/^(?:Terraform|Kubernetes|systemd|Docker|Helm|Ansible|Chef|Puppet|npm|yarn|pnpm|pip|cargo|brew)$/i.test(who)) {
              const whoLow = who.toLowerCase();
              const mByPlugin = /^plugin\s+(.+)$/i.exec(who);
              const mByTheKind = /^the\s+(.+?)\s+(plugin|automation)$/i.exec(who);
              const whoCn = whoLow === 'your organization'
                ? '您的组织'
                : (whoLow === 'plugin' || whoLow === 'a plugin')
                  ? '插件'
                  : whoLow === 'an automation'
                    ? '自动化'
                    : mByPlugin
                      ? '插件 ' + mByPlugin[1]
                      : mByTheKind
                        ? (/automation/i.test(mByTheKind[2]) ? '自动化任务“' + mByTheKind[1] + '”' : '“' + mByTheKind[1] + '”插件')
                        : who;
              const fixed = padCjk('由', whoCn, '管理') + (m[2] ? '。' : '');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["last"], (trimmed, text) => {
      if (/^Last used ([^\r\n]{1,60})$/.test(trimmed) && /\d/.test(trimmed)) {
            const fixed = trimmed.replace(/^Last used ([^\r\n]{1,60})$/, (_m, when) => '上次使用：' + when);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["sign"], (trimmed, text) => {
      const m = /^Sign in to ([^\r\n(]{1,60}) \(([^\r\n)]{1,80})\)$/.exec(trimmed);
          if (m) {
            if (m[2].toLowerCase() !== 'optional') {
              const fixed = padCjk('登录', m[1].trim(), '（' + m[2] + '）');
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter your ([^\r\n]{1,60}[^.\r\n\s]) to (connect an account|continue to OAuth sign-in)\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Enter your ([^\r\n]{1,60}[^.\r\n\s]) to (connect an account|continue to OAuth sign-in)\.?$/,
              (_m, field, act) => padCjk('请输入您的', FIELD_MAP[field.toLowerCase()] || field, act === 'connect an account' ? '以连接账户。' : '以继续 OAuth 登录。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["your"], (trimmed, text) => {
      if (/^Your connection expired\. Enter your ([^\r\n]{1,60}[^.\r\n\s]) to reconnect\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Your connection expired\. Enter your ([^\r\n]{1,60}[^.\r\n\s]) to reconnect\.?$/,
              (_m, field) => padCjk('您的连接已过期，请输入您的', FIELD_MAP[field.toLowerCase()] || field, '以重新连接。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter a value for ([^\r\n]{1,60}[^.\r\n\s])\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(/^Enter a value for ([^\r\n]{1,60}[^.\r\n\s])\.?$/, (_m, field) => padCjk('请为', FIELD_MAP[field.toLowerCase()] || field, '输入值。'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["already"], (trimmed, text) => {
      if (/^Already saved in ([^\r\n]{1,80})$/.test(trimmed) && !/^(?:cache|memory|disk|db|database|redis|localStorage)$/i.test(trimmed.slice('Already saved in '.length))) {
            const fixed = trimmed.replace(/^Already saved in ([^\r\n]{1,80})$/, (_m, loc) => padCjk('已保存于', loc, ''));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["messaging"], (trimmed, text) => {
      if (/^Messaging subagents isn['’]t supported in ([^\r\n]{1,60}) conversations yet\.?$/.test(trimmed)) {
                  const fixed = trimmed.replace(
              /^Messaging subagents isn['’]t supported in ([^\r\n]{1,60}) conversations yet\.?$/,
              (_m, scope) => padCjk('', SURFACE_MAP[scope.toLowerCase()] || scope, '对话暂不支持向子智能体发送消息。')
            );
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["click"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Click again in ([^\r\n]{1,60}[^.\r\n\s])\.?$/.exec(trimmed))) {
            const fixed = ((_m, app) => (app === 'the app' ? '请在应用内再次点击。' : padCjk('请在', app, '中再次点击。'))).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["clone"], (trimmed, text) => {
      if (/^Clone from ([^\r\n/]{1,80})$/.test(trimmed)) {
            const lowerExact = lowerDictionary.get(trimmed.toLowerCase());
            if (lowerExact !== undefined) {
              cacheSet(trimmed, lowerExact);
              return replaceTrimmed(text, trimmed, lowerExact);
            }
            const hostMap = { remote: '远程', 'this computer': '本机' };
            const fixed = trimmed.replace(/^Clone from ([^\r\n/]{1,80})$/, (_m, host) => padCjk('从', hostMap[host.toLowerCase()] || host, '克隆'));
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["organization","project","location"], (trimmed, text) => {
      if (/^(Organization|Project ID|Location):\s*([^\r\n]{1,120})$/.test(trimmed)) {
            const kMap = { Organization: '组织', 'Project ID': '项目 ID', Location: '位置' };
            const fixed = trimmed.replace(/^(Organization|Project ID|Location):\s*([^\r\n]{1,120})$/, (_m, k, v) => kMap[k] + '：' + v);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if ((_rx = /^([<>~]?\d[\d.,]*[KkMm]?)\s+users$/.exec(trimmed))) {
            const fixed = ((_m, n) => n + ' 名用户').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["answered"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Answered:\s*[“"]([^\r\n]{1,120})[”"]$/.exec(trimmed))) {
            const fixed = ((_m, ans) => '已回答：“' + ans + '”').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live browser view unavailable:\s*(.+)$/.exec(trimmed))) {
            const fixed = ((_m, reason) => '实时浏览器视图不可用：' + reason).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["live"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Live browser (prepare|ui_state) failed with HTTP (\d+)$/.exec(trimmed))) {
            const fixed = ((_m, kind, code) => '实时浏览器 ' + kind + ' 请求失败（HTTP ' + code + '）').apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Couldn['’]t delete cookies for ([^\r\n]{1,160}[^.\r\n\s])\. Try again\.?$/.exec(trimmed))) {
            const fixed = ((_m, site) => padCjk('无法删除', site, '的 Cookie，请重试。')).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.includes(' · Expires ') && (_rx = /^([^·\r\n]{1,80}) · Expires ([^\r\n(]{1,40}) \((\d+)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?) left\)$/.exec(trimmed))) {
            const fixed = ((_m, cov, dt, num, unit) => {
                const covTrim = cov.trim();
                const covCn = Object.prototype.hasOwnProperty.call(dictionary, covTrim)
                  ? dictionary[covTrim]
                  : (lowerDictionary.get(covTrim.toLowerCase()) || covTrim);
                const uLow = unit.toLowerCase();
                const unitCn = uLow.startsWith('d') ? '天' : (uLow.startsWith('h') ? '小时' : '分钟');
                return covCn + ' · ' + dt.trim() + ' 过期（剩余 ' + num + ' ' + unitCn + '）';
              }).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [["could"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could not load the app view:\s*([^\r\n]{1,240})$/.exec(trimmed))) {
            const fixed = ((_m, msg) => '无法加载应用视图：' + msg).apply(null, _rx);
            cacheSet(trimmed, fixed);
            return replaceTrimmed(text, trimmed, fixed);
          }
    }],
    [null, (trimmed, text) => {
      const mUp = /^([A-Za-z0-9._-]{1,100}) uploaded$/.exec(trimmed);
          if (mUp) {
            if (/[._-]/.test(mUp[1])) {
              const fixed = '已上传 ' + mUp[1];
              cacheSet(trimmed, fixed);
              return replaceTrimmed(text, trimmed, fixed);
            }
          }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) results?$/i.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) results?$/i, (_m, n) => n + ' 条结果');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Gemini Enterprise|Antigravity (?:Business|Enterprise|Pro|Ultra|Team)|Google AI (?:Pro|Ultra)) for ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Gemini Enterprise|Antigravity (?:Business|Enterprise|Pro|Ultra|Team)|Google AI (?:Pro|Ultra)) for ([^\r\n]{1,100})$/,
          (_m, tier, org) => tier + '（' + org.trim() + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["available"], (trimmed, text) => {
      if (/^Available for ([^\r\n]{1,100}) project$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Available for ([^\r\n]{1,100}) project$/, (_m, proj) => padCjk('适用于', proj.trim(), '项目'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      if (/^Open Google Chrome on ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Open Google Chrome on ([^\r\n]{1,100})$/, (_m, host) => padCjk('在', host.trim(), '上打开 Google Chrome'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}[^.\r\n\s]) is (not responding|read-only|offline)\.$/.test(trimmed)) {
        const stMap = { 'not responding': '无响应。', 'read-only': '为只读状态。', offline: '已离线。' };
        const fixed = trimmed.replace(
          /^([^\r\n]{1,100}[^.\r\n\s]) is (not responding|read-only|offline)\.$/,
          (_m, loc, st) => padCjk('', loc.trim(), stMap[st])
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}[^.\r\n\s]) runs an older version of Antigravity\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^([^\r\n]{1,100}[^.\r\n\s]) runs an older version of Antigravity\.?$/,
          (_m, loc) => padCjk('', loc.trim(), '运行的是旧版 Antigravity。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["update"], (trimmed, text) => {
      if (/^Update Antigravity on ([^\r\n]{1,100}[^.\r\n\s]) to continue here\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Update Antigravity on ([^\r\n]{1,100}[^.\r\n\s]) to continue here\.?$/,
          (_m, loc) => padCjk('请更新', loc.trim(), '上的 Antigravity 以在此继续。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,60}) agents are busy$/.test(trimmed)) {
        const sMap = { cloud: '云端', remote: '远程', local: '本地', desktop: '桌面', browser: '浏览器' };
        const fixed = trimmed.replace(
          /^([^\r\n]{1,60}) agents are busy$/,
          (_m, surf) => padCjk('', sMap[surf.trim().toLowerCase()] || surf.trim(), '智能体正忙')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([.A-Za-z0-9_-]{1,24}) file uploads are not currently supported in remote mode$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^([.A-Za-z0-9_-]{1,24}) file uploads are not currently supported in remote mode$/,
          (_m, ext) => '远程模式暂不支持 ' + ext + ' 文件上传'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["switch"], (trimmed, text) => {
      if (/^Switch environment \(([^\r\n)]{1,80})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Switch environment \(([^\r\n)]{1,80})\)$/, (_m, env) => '切换环境（' + env + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["ssh"], (trimmed, text) => {
      if (/^SSH:\s*([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^SSH:\s*([^\r\n]{1,100})$/, (_m, host) => 'SSH：' + host);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide ([^\r\n]{1,100}) from this list$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide ([^\r\n]{1,100}) from this list$/, (_m, host) => padCjk('从此列表中隐藏', host.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["show"], (trimmed, text) => {
      if (/^Show ([^\r\n]{1,100}) in the list again$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Show ([^\r\n]{1,100}) in the list again$/, (_m, host) => padCjk('在列表中重新显示', host.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["microphone"], (trimmed, text) => {
      if (/^Microphone access for ([^\r\n]{1,100}) was denied\. Quit and reopen the app to be asked again\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Microphone access for ([^\r\n]{1,100}) was denied\. Quit and reopen the app to be asked again\.?$/,
          (_m, host) => padCjk('', host.trim(), '的麦克风访问权限已被拒绝。请退出并重新打开应用以再次请求授权。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["microphone"], (trimmed, text) => {
      if (/^Microphone access for ([^\r\n]{1,100}) wasn['’]t allowed\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Microphone access for ([^\r\n]{1,100}) wasn['’]t allowed\.?$/,
          (_m, host) => padCjk('未允许', host.trim(), '的麦克风访问权限。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Disable|Enable|Toggle) Word Wrap \(([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const actMap = { Disable: '关闭', Enable: '开启', Toggle: '切换' };
        const fixed = trimmed.replace(
          /^(Disable|Enable|Toggle) Word Wrap \(([^\r\n)]{1,40})\)$/,
          (_m, act, key) => actMap[act] + '自动换行（' + key + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["agents"], (trimmed, text) => {
      if (/^Agents created by ([^\r\n]{1,80}) run in a dedicated (workspace|project) with its own permissions, which you can change anytime in the (workspace|project) settings page\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Agents created by ([^\r\n]{1,80}) run in a dedicated (workspace|project) with its own permissions, which you can change anytime in the (workspace|project) settings page\.?$/,
          (_m, name, noun) => {
            const nCn = noun === 'workspace' ? '工作区' : '项目';
            return padCjk('由', name.trim(), '创建的智能体将在拥有独立权限的专用' + nCn + '中运行，您随时可以在' + nCn + '设置页面中修改这些权限。');
          }
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["running"], (trimmed, text) => {
      if (/^Running for (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Running for (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/, (_m, dur) => '已运行 ' + formatDurationCn(dur));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["up"], (trimmed, text) => {
      if (/^Up (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Up (\d+(?:\.\d+)?\s*[smhd](?:\s+\d+\s*[smhd])?)$/, (_m, dur) => '已在线 ' + formatDurationCn(dur));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Failed:\s*([^\r\n]{1,200})$/, (_m, reason) => '失败：' + reason);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["waiting"], (trimmed, text) => {
      if (/^Waiting for your input:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Waiting for your input:\s*([^\r\n]{1,200})$/, (_m, detail) => '等待您的输入：' + detail);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["automation"], (trimmed, text) => {
      if (/^Automation backlog \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Automation backlog \((\d+)\)$/, (_m, n) => '自动化待办队列（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Started|Failed to start|Enabled) [“"]([^\r\n”"]{1,120})[”"]\.?$/.test(trimmed)) {
        const vMap = { Started: '已启动', 'Failed to start': '启动失败：', Enabled: '已启用' };
        const fixed = trimmed.replace(
          /^(Started|Failed to start|Enabled) [“"]([^\r\n”"]{1,120})[”"]\.?$/,
          (_m, verb, name) => vMap[verb] + '“' + name + '”。'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["credentials"], (trimmed, text) => {
      if (/^Credentials expire in ([^\r\n.]{1,60})\. Refresh credentials to keep this automation running\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Credentials expire in ([^\r\n.]{1,60})\. Refresh credentials to keep this automation running\.?$/,
          (_m, t) => '凭据将在 ' + formatDurationCn(t) + '后过期。请刷新凭据以保持此自动化运行'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      if (/^An automation with the ID [“"]([^\r\n”"]{1,100})[”"] already exists$/.test(trimmed)) {
        const fixed = trimmed.replace(/^An automation with the ID [“"]([^\r\n”"]{1,100})[”"] already exists$/, (_m, id) => 'ID 为“' + id + '”的自动化已存在');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["keep"], (trimmed, text) => {
      if (/^Keep:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Keep:\s*([^\r\n]{1,120})$/, (_m, sched) => '保留：' + sched);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["handler"], (trimmed, text) => {
      if (/^Handler #(\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Handler #(\d+)$/, (_m, idx) => '处理程序 #' + idx);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["are"], (trimmed, text) => {
      if (/^Are you sure you want to delete the hook [“"]([^\r\n”"]{1,100})[”"]\?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Are you sure you want to delete the hook [“"]([^\r\n”"]{1,100})[”"]\?$/, (_m, name) => '确定要删除钩子“' + name + '”吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (load|save) hooks\.json:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Failed to (load|save) hooks\.json:\s*([^\r\n]{1,200})$/,
          (_m, op, err) => (op === 'load' ? '加载' : '保存') + ' hooks.json 失败：' + err
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["account"], (trimmed, text) => {
      if (/^Account this MCP server uses:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Account this MCP server uses:\s*([^\r\n]{1,120})$/, (_m, acc) => '此 MCP 服务器使用的账户：' + acc);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["make"], (trimmed, text) => {
      if (/^Make default:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Make default:\s*([^\r\n]{1,120})$/, (_m, acc) => '设为默认：' + acc);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["make"], (trimmed, text) => {
      if (/^Make ([^\r\n]{1,100}) the default ([^\r\n]{1,60}) account$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Make ([^\r\n]{1,100}) the default ([^\r\n]{1,60}) account$/, (_m, acc, prov) => '将 ' + acc + ' 设为默认 ' + prov + ' 账户');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}) is now the default account$/.test(trimmed)) {
        const fixed = trimmed.replace(/^([^\r\n]{1,100}) is now the default account$/, (_m, acc) => padCjk('', acc.trim(), '已成为默认账户'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Couldn['’]t make ([^\r\n]{1,100}) the default:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Couldn['’]t make ([^\r\n]{1,100}) the default:\s*([^\r\n]{1,200})$/, (_m, acc, err) => '无法将 ' + acc + ' 设为默认：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Couldn['’]t switch accounts:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Couldn['’]t switch accounts:\s*([^\r\n]{1,200})$/, (_m, err) => '无法切换账户：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["retry"], (trimmed, text) => {
      if (/^Retry loading ([^\r\n]{1,100}) configuration$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Retry loading ([^\r\n]{1,100}) configuration$/, (_m, name) => padCjk('重试加载', name.trim(), '配置'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["install"], (trimmed, text) => {
      if (/^Install folder [“"]([^\r\n”"]{1,120})[”"] is already in use$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Install folder [“"]([^\r\n”"]{1,120})[”"] is already in use$/, (_m, folder) => '安装文件夹“' + folder + '”已被占用');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server ([^\r\n:]{1,80}) requires authentication:\s*sign in to [“"]([^\r\n”"]{1,80})[”"] in the Accounts section of plugin [“"]([^\r\n”"]{1,80})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^MCP server ([^\r\n:]{1,80}) requires authentication:\s*sign in to [“"]([^\r\n”"]{1,80})[”"] in the Accounts section of plugin [“"]([^\r\n”"]{1,80})[”"]$/,
          (_m, srv, prov, plug) => 'MCP 服务器 ' + srv.trim() + ' 需要身份验证：请在插件“' + plug + '”的「账户」部分登录“' + prov + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have a (remote|supported) configuration\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have a (remote|supported) configuration\.?$/,
          (_m, name, kind) => 'MCP 服务器“' + name + '”没有' + (kind === 'remote' ? '远程' : '受支持的') + '配置。'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No installation command found for MCP server [“"]([^\r\n”"]{1,100})[”"]\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^No installation command found for MCP server [“"]([^\r\n”"]{1,100})[”"]\.?$/, (_m, name) => '未找到 MCP 服务器“' + name + '”的安装命令。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have any installation commands\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^MCP server [“"]([^\r\n”"]{1,100})[”"] does not have any installation commands\.?$/, (_m, name) => 'MCP 服务器“' + name + '”没有任何安装命令。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mcp"], (trimmed, text) => {
      if (/^MCP server [“"]([^\r\n”"]{1,100})[”"] not found in the store\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^MCP server [“"]([^\r\n”"]{1,100})[”"] not found in the store\.?$/, (_m, name) => '在商店中未找到 MCP 服务器“' + name + '”。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["server"], (trimmed, text) => {
      if (/^Server [“"]([^\r\n”"]{1,100})[”"] not found in config$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Server [“"]([^\r\n”"]{1,100})[”"] not found in config$/, (_m, name) => '在配置中未找到服务器“' + name + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["error"], (trimmed, text) => {
      if (/^Error restarting ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Error restarting ([^\r\n]{1,100})$/, (_m, name) => padCjk('重启', name.trim(), '出错'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Disable|Enable) ([^\r\n]{1,80}) tool for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Disable|Enable) ([^\r\n]{1,80}) tool for ([^\r\n]{1,80})$/,
          (_m, op, tool, srv) => '为 ' + srv.trim() + (op === 'Disable' ? ' 禁用 ' : ' 启用 ') + tool.trim() + ' 工具'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["auth"], (trimmed, text) => {
      if (/^Auth code for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Auth code for ([^\r\n]{1,80})$/, (_m, srv) => padCjk('', srv.trim(), '的授权码'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No (plugins|apps) found for [“"]([^\r\n”"]{1,120})[”"](\.)?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^No (plugins|apps) found for [“"]([^\r\n”"]{1,120})[”"](\.)?$/,
          (_m, kind, q, dot) => '未找到与“' + q + '”匹配的' + (kind === 'plugins' ? '插件' : '应用') + (dot ? '。' : '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search for [“"]([^\r\n”"]{1,120})[”"] in the Marketplace$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Search for [“"]([^\r\n”"]{1,120})[”"] in the Marketplace$/, (_m, q) => '在扩展市场中搜索“' + q + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["included"], (trimmed, text) => {
      if (/^Included by ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Included by ([^\r\n]{1,80})$/, (_m, plug) => padCjk('包含于', plug.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["installed"], (trimmed, text) => {
      if (/^Installed in ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Installed in ([^\r\n]{1,80})$/, (_m, scope) => padCjk('已安装于', scope.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (load MCP servers|add server):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Failed to (load MCP servers|add server):\s*([^\r\n]{1,200})$/,
          (_m, op, msg) => (op === 'load MCP servers' ? '加载 MCP 服务器失败：' : '添加服务器失败：') + msg
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed", "server", "__other__"], (trimmed, text) => {
      // MCP 登录弹窗把错误前缀和校验提示拼成一个节点。官方中文也可能仅翻译了前缀。
      const prefix = /^(?:Failed to start sign-in: |未能启动登录：)([^\r\n]{1,1024})$/.exec(trimmed);
      const reason = prefix ? prefix[1] : trimmed;
      const domains = /^Server domain is not allowed for this plugin\. Allowed domains: ([^\r\n]{1,900})\.$/.exec(reason);
      if (!prefix && !domains) return;
      let detail = reason;
      if (domains) {
        detail = '此插件不允许使用该服务器域名。允许的域名为 ' + domains[1] + '。';
      } else if (/^(?:Server URL |Enter )/.test(reason) && Object.prototype.hasOwnProperty.call(dictionary, reason)) {
        detail = dictionary[reason];
      }
      const fixed = (prefix ? '无法启动登录流程：' : '') + detail;
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to (start sign-in to|remove|turn on|turn off) ([^\r\n:]{1,100}):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const opMap = { 'start sign-in to': '启动登录', remove: '移除', 'turn on': '开启', 'turn off': '关闭' };
        const fixed = trimmed.replace(
          /^Failed to (start sign-in to|remove|turn on|turn off) ([^\r\n:]{1,100}):\s*([^\r\n]{1,200})$/,
          (_m, op, name, msg) => padCjk(opMap[op], name.trim(), '失败：' + msg)
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) new (team )?agents? available$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) new (team )?agents? available$/, (_m, n, team) => '有 ' + n + ' 个新' + (team ? '团队' : '') + '智能体可用');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Added|Hidden) (\d+) team agents? (?:to|from) sidebar$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Added|Hidden) (\d+) team agents? (?:to|from) sidebar$/,
          (_m, op, n) => op === 'Added' ? '已将 ' + n + ' 个团队智能体添加到侧边栏' : '已从侧边栏隐藏 ' + n + ' 个团队智能体'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Show|Hide|Added|Hidden) ([^\r\n]{1,80}) (in|from|to) sidebar$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Show|Hide|Added|Hidden) ([^\r\n]{1,80}) (in|from|to) sidebar$/,
          (_m, op, name) => {
            const n = name.trim();
            if (op === 'Show') return padCjk('在侧边栏中显示', n, '');
            if (op === 'Hide') return padCjk('从侧边栏隐藏', n, '');
            if (op === 'Added') return padCjk('已将', n, '添加到侧边栏');
            return padCjk('已从侧边栏隐藏', n, '');
          }
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Show in Sidebar \((\d+)\/(\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Show in Sidebar \((\d+)\/(\d+)\)$/, (_m, a, b) => '在侧边栏中显示（' + a + '/' + b + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide non-admin \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide non-admin \((\d+)\)$/, (_m, n) => '隐藏非管理员（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["session"], (trimmed, text) => {
      if (/^Session model:\s*([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Session model:\s*([^\r\n]{1,80})$/, (_m, m) => '会话模型：' + m);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not load models:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not load models:\s*([^\r\n]{1,200})$/, (_m, err) => '无法加载模型：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) earlier updates?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) earlier updates?$/, (_m, n) => n + ' 条更早更新');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["collapse"], (trimmed, text) => {
      if (/^Collapse (\d+) status updates?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Collapse (\d+) status updates?$/, (_m, n) => '收起 ' + n + ' 条状态更新');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Show )?(\d+) more linked artifacts?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(Show )?(\d+) more linked artifacts?$/, (_m, show, n) => (show ? '再显示 ' : '另有 ') + n + ' 个关联产物');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) linked items?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) linked items?$/, (_m, n) => n + ' 个关联项');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["participants"], (trimmed, text) => {
      if (/^Participants:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Participants:\s*([^\r\n]{1,200})$/, (_m, names) => '参与者：' + names);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["reading"], (trimmed, text) => {
      if (/^Reading recent messages in (\d+) candidate threads?\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Reading recent messages in (\d+) candidate threads?\.\.\.$/, (_m, n) => '正在读取 ' + n + ' 个候选话题的近期消息...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["ranking"], (trimmed, text) => {
      if (/^Ranking (\d+) candidate threads?\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Ranking (\d+) candidate threads?\.\.\.$/, (_m, n) => '正在排序 ' + n + ' 个候选话题...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not (send to selected thread|create thread|check open threads):\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const cMap = {
          'send to selected thread': '无法发送到所选话题：',
          'create thread': '无法创建话题：',
          'check open threads': '无法检查进行中的话题：'
        };
        const fixed = trimmed.replace(/^Could not (send to selected thread|create thread|check open threads):\s*([^\r\n]{1,200})$/, (_m, k, msg) => cMap[k] + msg);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not send to ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not send to ([^\r\n]{1,100})$/, (_m, t) => padCjk('无法发送到', t.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["route"], (trimmed, text) => {
      if (/^Route here:\s*([^\r\n]{1,140})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Route here:\s*([^\r\n]{1,140})$/, (_m, t) => '路由至此：' + t);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hide"], (trimmed, text) => {
      if (/^Hide details for ([^\r\n]{1,140})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Hide details for ([^\r\n]{1,140})$/, (_m, t) => padCjk('隐藏', t.trim(), '的详情'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["message"], (trimmed, text) => {
      if (/^Message ([^\r\n]{1,80}) to start a new thread…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Message ([^\r\n]{1,80}) to start a new thread…$/, (_m, agent) => padCjk('向', agent.trim(), '发消息以发起新话题…'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["everyone"], (trimmed, text) => {
      if (/^Everyone in ([^\r\n]{1,100}) sees this$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Everyone in ([^\r\n]{1,100}) sees this$/, (_m, proj) => padCjk('', proj.trim(), '中的所有人均可见'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["start"], (trimmed, text) => {
      if (/^Start a thread, or ask @([^\r\n]{1,80})…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Start a thread, or ask @([^\r\n]{1,80})…$/, (_m, agent) => '发起话题，或向 @' + agent.trim() + ' 提问…');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["retry"], (trimmed, text) => {
      if (/^Retry loading ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Retry loading ([^\r\n]{1,100})$/, (_m, item) => padCjk('重试加载', item.trim(), ''));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["relaunch"], (trimmed, text) => {
      if (/^Relaunch ([^\r\n]{1,80}[^.\r\n\s]) to apply Screen Recording\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Relaunch ([^\r\n]{1,80}[^.\r\n\s]) to apply Screen Recording\.?$/, (_m, app) => padCjk('请重新启动', app.trim(), '以使屏幕录制权限生效。'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      if (/^Open Settings( again)? for ([^\r\n]{1,80})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Open Settings( again)? for ([^\r\n]{1,80})$/,
          (_m, again, perm) => padCjk(again ? '再次打开系统设置以配置' : '打开系统设置以配置', translateString(perm.trim()), '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^([^\r\n]{1,100}) is minimized$/.test(trimmed)) {
        const fixed = trimmed.replace(/^([^\r\n]{1,100}) is minimized$/, (_m, win) => padCjk('', win.trim(), '已最小化'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      if (/^(\d+) computer steps?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^(\d+) computer steps?$/, (_m, n) => n + ' 个桌面操作步骤');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["showing"], (trimmed, text) => {
      if (/^Showing latest (\d+) computer steps?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Showing latest (\d+) computer steps?$/, (_m, n) => '显示最近 ' + n + ' 个桌面操作步骤');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["confirmation"], (trimmed, text) => {
      if (/^Confirmation required:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Confirmation required:\s*([^\r\n]{1,200})$/, (_m, sum) => '需要确认：' + sum);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["confirm"], (trimmed, text) => {
      if (/^Confirm action in ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Confirm action in ([^\r\n]{1,100})$/, (_m, app) => padCjk('在', app.trim(), '中确认操作'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["target"], (trimmed, text) => {
      if (/^Target preview in ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Target preview in ([^\r\n]{1,100})$/, (_m, app) => padCjk('', app.trim(), '内的目标预览'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["enter"], (trimmed, text) => {
      if (/^Enter credentials directly in ([^\r\n,]{1,100}), then reply in chat\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Enter credentials directly in ([^\r\n,]{1,100}), then reply in chat\.?$/,
          (_m, app) => padCjk('请直接在', app.trim(), '中输入凭据，然后回到对话回复。')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["agent"], (trimmed, text) => {
      if (/^Agent note:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Agent note:\s*([^\r\n]{1,200})$/, (_m, note) => '智能体备注：' + note);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["snoozed"], (trimmed, text) => {
      if (/^Snoozed [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Snoozed [“"]([^\r\n”"]{1,160})[”"]$/, (_m, title) => '已为“' + title + '”设置稍后提醒');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["until"], (trimmed, text) => {
      if (/^Until Tomorrow,\s*([^\r\n.]{1,40})\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Until Tomorrow,\s*([^\r\n.]{1,40})\.?$/, (_m, t) => '直至明天 ' + t.trim() + '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["until"], (trimmed, text) => {
      if (/^Until ([^\r\n.]{1,60})\.?$/.test(trimmed) && /(?:\d|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Tomorrow|Next)\b)/i.test(trimmed)) {
        const fixed = trimmed.replace(/^Until ([^\r\n.]{1,60})\.?$/, (_m, w) => '直至 ' + w.trim() + '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["voice"], (trimmed, text) => {
      if (/^Voice Speed,\s*(\d+(?:\.\d+)?)x$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Voice Speed,\s*(\d+(?:\.\d+)?)x$/, (_m, sp) => '语速，' + sp + ' 倍');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Live chat|Voice mode),\s*([^\r\n]{1,60})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Live chat|Voice mode),\s*([^\r\n]{1,60})$/,
          (_m, mode, st) => (mode === 'Live chat' ? '实时语音' : '语音模式') + '，' + translateString(st.trim())
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Started|Stopped) voice chat · ([^\r\n]{1,100})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Started|Stopped) voice chat · ([^\r\n]{1,100})$/,
          (_m, act, det) => (act === 'Started' ? '已开启语音对话 · ' : '已结束语音对话 · ') + det
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      const mTranscript = /^Open (Live|Voice) transcript,\s*([^\r\n]{1,100}?)(?:\.\s*Summarizing call)?$/.exec(trimmed);
      if (mTranscript) {
        const hasSum = /\.\s*Summarizing call$/.test(trimmed);
        const fixed = '打开' + (mTranscript[1] === 'Live' ? '实时' : '语音') + '文字记录，' + mTranscript[2] + (hasSum ? '。正在总结通话' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      if (/^No audio from ([^\r\n.]{1,100})(?:\.\s*Switch (mic|microphone)\.?)?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^No audio from ([^\r\n.]{1,100})(?:\.\s*Switch (mic|microphone)\.?)?$/,
          (_m, mic, sw) => padCjk('未检测到来自', mic.trim(), '的音频') + (sw ? (sw === 'microphone' ? '。请切换麦克风。' : '。切换麦克风') : '')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invalid"], (trimmed, text) => {
      if (/^Invalid notebook JSON:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Invalid notebook JSON:\s*([^\r\n]{1,200})$/, (_m, msg) => '无效的 Notebook JSON：' + msg);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Clicking|Clicked) element [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Clicking|Clicked) element [“"]([^\r\n”"]{1,160})[”"]$/,
          (_m, act, desc) => (act === 'Clicking' ? '正在点击元素“' : '已点击元素“') + desc + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Pressing|Pressed) ([^\r\n]{1,60}) in Browser$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Pressing|Pressed) ([^\r\n]{1,60}) in Browser$/,
          (_m, act, key) => (act === 'Pressing' ? '正在浏览器中按下 ' : '已在浏览器中按下 ') + key
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Page title|Section header):\s*([^\r\n]{1,160})$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Page title|Section header):\s*([^\r\n]{1,160})$/,
          (_m, k, v) => (k === 'Page title' ? '页面标题：' : '章节标题：') + v
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^Chunk (\d+(?:\s*\/\s*\d+)?)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Chunk (\d+(?:\s*\/\s*\d+)?)$/, (_m, pos) => '分块 ' + pos);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["checkpoint"], (trimmed, text) => {
      if (/^Checkpoint #(\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Checkpoint #(\d+)$/, (_m, n) => '检查点 #' + n);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["checkpoint"], (trimmed, text) => {
      if (/^Checkpoint \(Steps ([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Checkpoint \(Steps ([^\r\n)]{1,40})\)$/, (_m, rng) => '检查点（步骤 ' + rng + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["model"], (trimmed, text) => {
      if (/^Model unavailable, retrying(?: in (\d+)s)? \(attempt (\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Model unavailable, retrying(?: in (\d+)s)? \(attempt (\d+)\)$/,
          (_m, sec, att) => '模型暂不可用，' + (sec ? sec + ' 秒后重试' : '正在重试') + '（第 ' + att + ' 次尝试）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Searching|Searched) (web|images) for [“"]([^\r\n”"]{1,180})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^(Searching|Searched) (web|images) for [“"]([^\r\n”"]{1,180})[”"]$/,
          (_m, act, kind, q) => (act === 'Searching' ? '正在' : '已') + (kind === 'web' ? '搜索网页：“' : '搜索图片：“') + q + '”'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["using"], (trimmed, text) => {
      if (/^Using browser \((\d+)\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Using browser \((\d+)\)$/, (_m, n) => '正在使用浏览器（' + n + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["cancel"], (trimmed, text) => {
      if (/^Cancel Questionnaire and Stop the Agent \(([^\r\n)]{1,40})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Cancel Questionnaire and Stop the Agent \(([^\r\n)]{1,40})\)$/, (_m, sc) => '取消问卷并停止智能体（' + sc + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["from"], (trimmed, text) => {
      if (/^From workflow:\s*([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^From workflow:\s*([^\r\n]{1,120})$/, (_m, name) => '来自工作流：' + name);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["from"], (trimmed, text) => {
      if (/^From workflow \(([^\r\n)]{1,120})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^From workflow \(([^\r\n)]{1,120})\)$/, (_m, name) => '来自工作流（' + name + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["workflow"], (trimmed, text) => {
      if (/^Workflow (confirmation|app access|permission) \(([^\r\n)]{1,80})\)$/.test(trimmed)) {
        const wMap = { confirmation: '确认', 'app access': '应用访问', permission: '权限' };
        const fixed = trimmed.replace(
          /^Workflow (confirmation|app access|permission) \(([^\r\n)]{1,80})\)$/,
          (_m, kind, det) => '工作流' + wMap[kind] + '（' + det + '）'
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      if (/^The certificate was rejected \(([^\r\n)]{1,120})\)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^The certificate was rejected \(([^\r\n)]{1,120})\)$/, (_m, err) => '证书已被拒绝（' + err + '）');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      if (/^An embedded page at ([^\r\n]{1,140}) wants to connect to a (HID device|USB device|serial port)$/.test(trimmed)) {
        const dMap = { 'HID device': 'HID 设备', 'USB device': 'USB 设备', 'serial port': '串口设备' };
        const fixed = trimmed.replace(
          /^An embedded page at ([^\r\n]{1,140}) wants to connect to a (HID device|USB device|serial port)$/,
          (_m, origin, dev) => padCjk('位于', origin.trim(), '的嵌入页面请求连接 ' + dMap[dev])
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["search"], (trimmed, text) => {
      if (/^Search Google for [“"]([^\r\n”"]{1,180})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Search Google for [“"]([^\r\n”"]{1,180})[”"]$/, (_m, q) => '在 Google 中搜索“' + q + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not import cookies for ([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not import cookies for ([^\r\n]{1,120})$/, (_m, dom) => padCjk('无法导入', dom.trim(), '的 Cookie'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) cookies?\.?$/.exec(trimmed))) {
        const fixed = '已导入 ' + _rx[1] + ' 条 Cookie' + (trimmed.endsWith('.') ? '。' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Imported (\d+) cookies? from ([^\r\n]{1,100}?)(\.)?$/.exec(trimmed))) {
        const fixed = padCjk('已从', _rx[2].trim(), '导入 ' + _rx[1] + ' 条 Cookie') + (_rx[3] ? '。' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["always"], (trimmed, text) => {
      if (/^Always open ([^\r\n]{1,40}) links without asking$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Always open ([^\r\n]{1,40}) links without asking$/, (_m, sc) => '始终直接打开 ' + sc + ' 链接，不再询问');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      if (/^Failed to select workspace:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Failed to select workspace:\s*([^\r\n]{1,200})$/, (_m, err) => '选择工作区失败：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["project"], (trimmed, text) => {
      if (/^Project ([^\r\n]{1,120}) already exists for this (combination of folders|folder)\. Would you like to continue using it or make a new one\?$/.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Project ([^\r\n]{1,120}) already exists for this (combination of folders|folder)\. Would you like to continue using it or make a new one\?$/,
          (_m, name, scope) => padCjk('此' + (scope === 'folder' ? '文件夹' : '文件夹组合') + '已存在项目', name.trim(), '。您想继续使用该项目还是新建一个？')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["a"], (trimmed, text) => {
      if (/^A file already exists at ([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^A file already exists at ([^\r\n]{1,200})$/, (_m, p) => '该路径已存在文件：' + p);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      if (/^The folder [“"]([^\r\n”"]{1,160})[”"] does not exist\. Would you like to create it\?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^The folder [“"]([^\r\n”"]{1,160})[”"] does not exist\. Would you like to create it\?$/, (_m, name) => '文件夹“' + name + '”不存在，是否创建？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^[“"]([^\r\n”"]{1,160})[”"] isn['’]t a valid folder name\.?$/.test(trimmed)) {
        const fixed = trimmed.replace(/^[“"]([^\r\n”"]{1,160})[”"] isn['’]t a valid folder name\.?$/, (_m, name) => '“' + name + '”不是有效的文件夹名称。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["attachment"], (trimmed, text) => {
      if (/^Attachment error:\s*([^\r\n]{1,200})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Attachment error:\s*([^\r\n]{1,200})$/, (_m, err) => '附件错误：' + err);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could"], (trimmed, text) => {
      if (/^Could not attach folder [“"]([^\r\n”"]{1,160})[”"]$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Could not attach folder [“"]([^\r\n”"]{1,160})[”"]$/, (_m, name) => '无法附加文件夹“' + name + '”');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["uploading"], (trimmed, text) => {
      if (/^Uploading ([^\r\n]{1,120})…$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Uploading ([^\r\n]{1,120})…$/, (_m, name) => padCjk('正在上传', name.trim(), '…'));
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["recording"], (trimmed, text) => {
      if (/^Recording shortcut for ([^\r\n]{1,120})$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Recording shortcut for ([^\r\n]{1,120})$/, (_m, act) => '正在为「' + translateString(act.trim()) + '」录制快捷键');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["go"], (trimmed, text) => {
      if (/^Go to (slide|turn) (\d+)$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Go to (slide|turn) (\d+)$/, (_m, kind, n) => kind === 'slide' ? '跳转到第 ' + n + ' 页幻灯片' : '跳转到第 ' + n + ' 轮次');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      if (/^(Committed to|Pushed to|Amended commit on) ([^\r\n]{1,120})$/.test(trimmed)) {
        const gMap = { 'Committed to': '已提交到分支 ', 'Pushed to': '已推送到分支 ', 'Amended commit on': '已修正分支提交：' };
        const fixed = trimmed.replace(/^(Committed to|Pushed to|Amended commit on) ([^\r\n]{1,120})$/, (_m, op, br) => gMap[op] + br);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["loading"], (trimmed, text) => {
      if (/^Loading page (\d+)\.\.\.$/.test(trimmed)) {
        const fixed = trimmed.replace(/^Loading page (\d+)\.\.\.$/, (_m, n) => '正在加载第 ' + n + ' 页...');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["delete"], (trimmed, text) => {
      if (/^Delete all (Antigravity|Personal Agents?|Team Agents?|Remote Agents?|Agents?|Coordinators?|Swarm|Browser|Cloud|Plugin|MCP|Workspace|Project|Automations?) data$/i.test(trimmed)) {
        const fixed = trimmed.replace(
          /^Delete all (Antigravity|Personal Agents?|Team Agents?|Remote Agents?|Agents?|Coordinators?|Swarm|Browser|Cloud|Plugin|MCP|Workspace|Project|Automations?) data$/i,
          (_m, target) => padCjk('删除全部', translateString(target.trim()), '数据')
        );
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    // ===== v2.40.0 新增动态规则：模式化模型选择器、备用配额、实时浏览器、项目邀请、排队/回退与自动化 =====
    [["model"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Model:\s*([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '模型：' + formatModelEffortLabel(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["mode"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Mode:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '模式：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["choose"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Choose model for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '为 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["models"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Models for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的可用模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["back"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Back to modes, choose model for ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '返回模式列表，为 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Back to reference (\d+)$/.exec(trimmed))) {
        const fixed = '返回引用 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["change"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Change ([^\r\n]{1,80}?) model, currently ([^\r\n]{1,120}?)(?:\.\s+([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const quotaTail = _rx[3] ? '。' + translateString(_rx[3]) : '';
        const fixed = '更改 ' + _rx[1] + ' 模型，当前为 ' + formatModelEffortLabel(_rx[2]) + quotaTail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["thinking"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Thinking effort for ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的思考深度';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["out"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Out of quota · resets in ([^\r\n]{1,40})$/.exec(trimmed))) {
        const dur = _rx[1].trim();
        let durCn = dur;
        let dm;
        if (dur === '<1m') {
          durCn = '不到 1 分钟';
        } else if ((dm = /^(\d+)d\s+(\d+)h$/.exec(dur))) {
          durCn = dm[1] + ' 天 ' + dm[2] + ' 小时';
        } else if ((dm = /^(\d+)h\s+(\d+)m$/.exec(dur))) {
          durCn = dm[1] + ' 小时 ' + dm[2] + ' 分钟';
        } else if ((dm = /^(\d+)d$/.exec(dur))) {
          durCn = dm[1] + ' 天';
        } else if ((dm = /^(\d+)h$/.exec(dur))) {
          durCn = dm[1] + ' 小时';
        } else if ((dm = /^(\d+)m$/.exec(dur))) {
          durCn = dm[1] + ' 分钟';
        }
        const fixed = '配额已用尽 · ' + durCn + ' 后重置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["low", "medium", "high", "extra", "max"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Low|Medium|High|Extra|Max)[–-](Low|Medium|High|Extra|Max)$/.exec(trimmed))) {
        const eMap = { Low: '低', Medium: '中', High: '高', Extra: '超高', Max: '最高' };
        const fixed = eMap[_rx[1]] + '–' + eMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) left$/.exec(trimmed))) {
        const fixed = '剩余 ' + _rx[1] + ' 次';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) invites?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) invites?, review project invitations$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条邀请，查看项目邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) project invitations?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条项目邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["blocked"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Blocked or slow to embed\. Open it in ([^\r\n.]{1,60}) instead\.$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Workspace' ? '工作区' : _rx[1];
        const fixed = '嵌入受阻或加载缓慢。请改为在 ' + lbl + ' 中打开。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["pages"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pages load without iframe restrictions\. Take control at any time to pause the agent, or open a ([^\r\n]{1,60}) tab when a site needs your personal sign-in or security key\.$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Local Chrome' ? '本地 Chrome' : _rx[1];
        const fixed = '页面加载不受 iframe 限制。您可随时接管以暂停智能体；若网站需要您的个人登录态或安全密钥，请打开“' + lbl + '”标签页。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["starting", "started"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Starting|Started) ([^\r\n,]{1,80}), Watch live$/.exec(trimmed))) {
        const opCn = _rx[1] === 'Starting' ? '正在启动' : '已启动';
        const t = _rx[2];
        const tCn = t === 'Computer Use' ? '桌面控制' : (t === 'Browser Use' ? '浏览器控制' : ' ' + t);
        const fixed = opCn + tCn + '，实时观看';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Starting|Started) (Computer Use|Browser Use)$/.exec(trimmed))) {
        const opCn = _rx[1] === 'Starting' ? '正在启动' : '已启动';
        const fixed = opCn + (_rx[2] === 'Computer Use' ? '桌面控制' : '浏览器控制');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["opening"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opening ((?:https?:\/\/)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s\r\n]{0,100})?|localhost(?::\d+)?(?:\/[^\s\r\n]{0,100})?)$/.exec(trimmed))) {
        const fixed = '正在打开 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["pressing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Pressing ([A-Za-z0-9_+\- ]{1,24})$/.exec(trimmed))) {
        const fixed = '正在按下 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["accept", "decline"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Accept|Decline) invitation to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Accept' ? '接受' : '拒绝') + '加入 ' + _rx[2] + ' 的邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["joined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Joined ([^\r\n.!?]{1,120})$/.exec(trimmed))) {
        const fixed = '已加入 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["declined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Declined invite to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '已拒绝加入 ' + _rx[1] + ' 的邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hold"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hold ([A-Za-z0-9⌘⌥⌃⇧+ ]{1,24}) to upload$/.exec(trimmed))) {
        const fixed = '按住 ' + _rx[1] + ' 以上传';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["question"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Question (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '第 ' + _rx[1] + ' / ' + _rx[2] + ' 个问题';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["maximum"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Maximum (\d+) attachments reached$/.exec(trimmed))) {
        const fixed = '已达最大附件数量上限（' + _rx[1] + ' 个）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["recording"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Recording exceeds 15MB limit \(([\d.]+MB)\)$/.exec(trimmed))) {
        const fixed = '录音超过 15MB 限制（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["cancel"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Cancel sending message: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '取消发送消息：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["moved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Moved queued message to position (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '已将排队消息移至第 ' + _rx[1] + ' / ' + _rx[2] + ' 位';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Moved ([^\r\n]{1,120}) (up|down)$/.exec(trimmed))) {
        const fixed = '已将 ' + _rx[1] + (_rx[2] === 'up' ? ' 上移' : ' 下移');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["reorder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Reorder: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '调整顺序：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["remove"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Remove context from ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '移除来自 ' + _rx[1] + ' 的上下文';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["rewind"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Rewind to before ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '回退至 ' + _rx[1] + ' 之前';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["topic"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Topic: ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '话题：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No connectors match “([^\r\n]{1,160})”$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的连接器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No automations match [“"]([^\r\n]{1,160})[”"]\.?$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的自动化任务。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["an"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^An automation with (?:the )?ID [“"]?([^\r\n“”"]{1,120})[”"]? already exists\.$/.exec(trimmed))) {
        const fixed = 'ID 为“' + _rx[1] + '”的自动化任务已存在。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["connected", "added"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Connected|Added) "([^\r\n]{1,120})"\. Please continue\.$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Connected' ? '已连接' : '已添加') + '“' + _rx[2] + '”。请继续。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["exceeded"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Exceeded the customization token budget \(([\d,]+) tokens\) and was excluded from context\.$/.exec(trimmed))) {
        const fixed = '超出自定义配置 Token 预算（' + _rx[1] + ' Token），已从上下文中排除。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["move"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Move this conversation to "([^\r\n]{1,160})"$/.exec(trimmed))) {
        const fixed = '将此对话移动到“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["in"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^In review · Code-Review ([^\r\n]{1,20})$/.exec(trimmed))) {
        const fixed = '审核中 · Code-Review ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["approved"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Approved · Code-Review \+(\d+)$/.exec(trimmed))) {
        const fixed = '已批准 · Code-Review +' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["source"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Source (\d+)$/.exec(trimmed))) {
        const fixed = '来源 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to load trajectory: ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '加载执行轨迹失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["deleted"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Deleted (\d+) recordings? \(([\d.]+ MB)\)$/.exec(trimmed))) {
        const fixed = '已删除 ' + _rx[1] + ' 条录音（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    // ===== PR #169 (@Justin-Mai) 动态规则合并 + Antigravity v2.41.1 动态规则与 1-Node 折叠模板 =====
    [["enlarged"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Enlarged media:\s*([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '放大查看的媒体：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["finish"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Finish signing in to ([^\r\n]{1,120}) in your browser\.$/.exec(trimmed))) {
        const fixed = padCjk('请在浏览器中完成', _rx[1].trim(), '的登录。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["sign"], (trimmed, text) => {
      let _rx;
      if (
        (_rx = /^Sign in to ([^\r\n.!?]{1,100})$/.exec(trimmed)) &&
        !/\s*\(optional\)$/i.test(trimmed) &&
        !/\s+remotely$/i.test(trimmed) &&
        !/^Sign in to (?:use|continue|access|view|get|start|try|enable|connect|browse|an? |your |this |the )/i.test(trimmed)
      ) {
        const fixed = '登录 ' + _rx[1].trim();
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Sign-in failed:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '登录失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["compare"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Compare responses from (\d+) models side-by-side to find the best result\.$/.exec(trimmed))) {
        const fixed = '并排比较 ' + _rx[1] + ' 个模型的回复以找到最佳结果。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["failed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Failed to enable plugin ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = padCjk('启用插件', _rx[1].trim(), '失败');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to open workspace:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '打开工作区失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to (save|load) ([^\r\n:]{1,160}):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'save' ? '保存 ' : '加载 ') + _rx[2] + ' 失败：' + _rx[3];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to create worktree:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '创建工作树失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to send response:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '发送回复失败：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Failed to create ([^\r\n]{1,60}) project$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('创建', surfCn, '项目失败');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["see"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^See (\d+) more ([a-z]+)$/.exec(trimmed))) {
        const kindMap = {
          item: '项', items: '项', file: '个文件', files: '个文件',
          result: '条结果', results: '条结果', conversation: '条对话', conversations: '条对话',
          message: '条消息', messages: '条消息', plugin: '个插件', plugins: '个插件',
          skill: '项技能', skills: '项技能', rule: '条规则', rules: '条规则',
          agent: '个智能体', agents: '个智能体', step: '个步骤', steps: '个步骤',
          comment: '条评论', comments: '条评论', match: '条匹配', matches: '条匹配',
          change: '项更改', changes: '项更改', task: '个任务', tasks: '个任务',
          line: '行', lines: '行', entry: '条记录', entries: '条记录'
        };
        const unit = kindMap[_rx[2]];
        const fixed = unit ? '查看其余 ' + _rx[1] + ' ' + unit : '查看其余 ' + _rx[1] + ' 个 ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["showing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Showing first (\d+) references$/.exec(trimmed))) {
        const fixed = '显示前 ' + _rx[1] + ' 条引用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing all (\d+) instances$/.exec(trimmed))) {
        const fixed = '已显示全部 ' + _rx[1] + ' 个实例';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing (\d+) of (\d+) instances$/.exec(trimmed))) {
        const fixed = '已显示 ' + _rx[1] + ' / ' + _rx[2] + ' 个实例';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Showing ([^\s\r\n]{1,120}) again$/.exec(trimmed))) {
        const fixed = padCjk('已重新显示', _rx[1], '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["stop"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stop (\d+) selected$/.exec(trimmed))) {
        const fixed = '停止已选的 ' + _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Stop (\d+) items?\?$/.exec(trimmed))) {
        const fixed = '确定停止 ' + _rx[1] + ' 项吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["stopping"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Stopping (\d+) tasks?$/.exec(trimmed))) {
        const fixed = '正在停止 ' + _rx[1] + ' 个任务';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["the"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^The browser blocked the download of ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '浏览器已阻止下载 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" exceeds the (\d{1,3}(?:,\d{3})+|\d+) file upload limit\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”超出 ' + _rx[2] + ' 个文件的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" exceeds the ([^\r\n]{1,30}) upload limit\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”超出 ' + _rx[2] + ' 的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The folder "([^"\r\n]{1,160})" is nested deeper than (\d+) levels?\.$/.exec(trimmed))) {
        const fixed = '文件夹“' + _rx[1] + '”的嵌套层级超过 ' + _rx[2] + ' 层。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The certificate was rejected \(([^)\r\n]{1,120})\)\.$/.exec(trimmed))) {
        const fixed = '此证书已被拒绝（' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^The app needs ([^\r\n]{1,80}) to use your computer\.$/.exec(trimmed))) {
        const paneCn = translateString(_rx[1].trim());
        const fixed = '该应用需要“' + paneCn + '”权限才能使用您的电脑。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["this"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^This deletes (\d+) call recordings? \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '此操作将删除 ' + _rx[1] + ' 条通话录音（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^This file exceeds the ([^\r\n]{1,30}) upload limit\.$/.exec(trimmed))) {
        const fixed = '此文件超出 ' + _rx[1] + ' 的上传上限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^This project was created for the ([^\r\n]{1,100}) automation\.$/.exec(trimmed))) {
        const fixed = padCjk('此项目是为', _rx[1].trim(), '自动化创建的。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^this site normally uses encryption to protect your information\. When the browser tried to connect to this site this time, the website sent back unusual and incorrect credentials\. (.+)$/.exec(trimmed))) {
        const fixed = '此网站通常会使用加密技术保护您的信息。浏览器此次尝试连接到此网站时，网站返回了异常的错误凭据。' + translateString(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["unnamed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unnamed Agent (\d+)$/.exec(trimmed))) {
        const fixed = '未命名智能体 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unnamed skill (\d+)$/.exec(trimmed))) {
        const fixed = '未命名技能 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["waiting", "__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Waiting for (\d+) timers?$/.exec(trimmed))) {
        const fixed = '正在等待 ' + _rx[1] + ' 个定时器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Waiting on|正在等待) ([^\r\n]{1,512})$/.exec(trimmed))) {
        const blockers = formatQueueBlockers(_rx[2]);
        if (!blockers && (_rx[1] !== 'Waiting on' || _rx[2].length > 120)) return;
        const fixed = blockers ? padCjk('正在等待', blockers, '') : '正在等待 ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["could", "couldn"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Could(?:n['’]t| not) import cookies for (\d+) sites?$/.exec(trimmed))) {
        const fixed = '无法导入 ' + _rx[1] + ' 个站点的 Cookie';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (!trimmed.endsWith('.') && (_rx = /^Couldn['’]t import cookies for ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = padCjk('无法导入', _rx[1].trim(), '的 Cookie');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t load saved credentials:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载已保存的凭据：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t load apps:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载应用：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t start the coordinator:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法启动协调器：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t connect to ([^\s\r\n]{1,119}[^\s\r\n.]|[^\s\r\n.])(?:\.\s+(.+))?$/.exec(trimmed))) {
        const fixed = '无法连接到 ' + _rx[1] + (_rx[2] ? '。' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Couldn['’]t open ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '无法打开 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not load ([^\r\n:]{1,120}):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载“' + _rx[1] + '”：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not apply the selected permissions:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const rawReason = _rx[1].trim();
        const reasonLow = rawReason.toLowerCase();
        const knownReasonMap = {
          'remote computer permissions are unavailable': '远程电脑权限不可用',
          'organization permission policy is unavailable': '组织权限策略不可用'
        };
        const reasonCn = knownReasonMap[reasonLow] ||
          (Object.prototype.hasOwnProperty.call(dictionary, rawReason) ? dictionary[rawReason] : null) ||
          lowerDictionary.get(reasonLow) ||
          remotePermissionReason(rawReason) ||
          rawReason;
        const fixed = '无法应用所选权限：' + reasonCn;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not add marketplace:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法添加' + (dictionary['Marketplace'] || '扩展市场') + '：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Could not read ([^\r\n]{1,160})\.$/.exec(trimmed)) && !_rx[1].includes('. ')) {
        const fixed = '无法读取 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invited"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invited by (@?[^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '邀请人：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["you"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^You['’]re in control — the agent has stopped\. Finish in ([^\r\n,]{1,80}), then message the agent if you want it to continue\.$/.exec(trimmed))) {
        const fixed = '由您接管中——智能体已停止。请在 ' + _rx[1].trim() + ' 中完成操作，如需智能体继续执行请再发消息。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You can attach up to (\d+) files? per message\.$/.exec(trimmed))) {
        const fixed = '每条消息最多可附加 ' + _rx[1] + ' 个文件。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You are now on ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '您当前已切换至 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["already"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Already turned on ([^?\r\n]{1,100})\?$/.exec(trimmed))) {
        const fixed = '已开启 ' + _rx[1].trim() + '？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["review"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Review (\d+) comments?$/.exec(trimmed))) {
        const fixed = '审查 ' + _rx[1] + ' 条评论';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["command"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Command:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '命令：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["opened"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Opened from ([^\r\n]{1,200}) — edits here update the single shared list\.$/.exec(trimmed))) {
        const fixed = padCjk('已从', _rx[1].trim(), '打开——此处的编辑会更新同一份共享列表。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["are"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Are you sure you want to delete the (workspace|project) ([^?\r\n]{1,120})\?$/.exec(trimmed))) {
        const fixed = padCjk('确定要删除' + (_rx[1] === 'workspace' ? '工作区' : '项目'), _rx[2].trim(), '吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Are you sure you want to delete ([^?\r\n]{1,120})\? This action cannot be undone\.$/.exec(trimmed))) {
        const fixed = padCjk('确定要删除', _rx[1].trim(), '吗？此操作无法撤销。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (
        (_rx = /^Are you sure you want to delete ([^?\r\n]{1,120})\?$/.exec(trimmed)) &&
        !/^(?:this|that|these|those|the|a|an|my|your|our|their|his|her|its|all|any|some|every)\b/i.test(_rx[1].trim())
      ) {
        const fixed = padCjk('确定要删除', _rx[1].trim(), '吗？');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["uploading"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Uploading ([^\r\n]{1,160}?)(\.\.\.|…)?$/.exec(trimmed))) {
        const fixed = '正在上传 ' + _rx[1] + (_rx[2] || '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["combined"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Combined attachments can['’]t exceed ([^\r\n]{1,30}) per message\.$/.exec(trimmed))) {
        const fixed = '每条消息的附件总大小不得超过 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["direct"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Direct upload limits: up to (\d{1,3}(?:,\d{3})+|\d+) files? and ([^\r\n]{1,30}) per message, or (\d{1,3}(?:,\d{3})+|\d+) files? per folder\.$/.exec(trimmed))) {
        const fixed = '直接上传限额：每条消息最多 ' + _rx[1] + ' 个文件且总计 ' + _rx[2] + '，或每个文件夹最多 ' + _rx[3] + ' 个文件。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["file", "text", "audio", "document", "pdf", "zip", "total"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Text|Audio|Document|PDF|Zip|File|Total media) (?:file )?size exceeds (\d+(?:\.\d+)?)MB limit$/.exec(trimmed))) {
        const kindMap = { Text: '文本文件', Audio: '音频文件', Document: '文档文件', PDF: 'PDF 文件', Zip: 'ZIP 文件', File: '文件', 'Total media': '媒体总' };
        const fixed = kindMap[_rx[1]] + '大小超出 ' + _rx[2] + ' MB 上限';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name "([^"\r\n]{1,160})" is not allowed$/.exec(trimmed))) {
        const fixed = '不允许使用文件名“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name "([^"\r\n]{1,160})" cannot contain path separators$/.exec(trimmed))) {
        const fixed = '文件名“' + _rx[1] + '”不能包含路径分隔符';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^File name must be at most (\d+) characters$/.exec(trimmed))) {
        const fixed = '文件名最多可包含 ' + _rx[1] + ' 个字符';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["folder"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Folder has more than (\d+) files$/.exec(trimmed))) {
        const fixed = '文件夹中的文件超过 ' + _rx[1] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Folder is larger than (\d+(?:\.\d+)?)MB$/.exec(trimmed))) {
        const fixed = '文件夹大小超过 ' + _rx[1] + ' MB';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Folder is nested deeper than (\d+)$/.exec(trimmed))) {
        const fixed = '文件夹嵌套深度超过 ' + _rx[1] + ' 层';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["unable"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Unable to read "([^"\r\n]{1,160})"$/.exec(trimmed))) {
        const fixed = '无法读取“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unable to search @([^\s\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '无法搜索 @' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unable to load PDF:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法加载 PDF：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["message"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Message pending\.(?: (\d+) messages pending\.)? (Waiting for agent to stop\.|Sends after the current step\.|Agent is idle\.(?: Use Send all or cancel\.)?)$/.exec(trimmed))) {
        const countPart = _rx[1] ? '共有 ' + _rx[1] + ' 条待发送消息。' : '';
        const tailMap = {
          'Waiting for agent to stop.': '正在等待智能体停止。',
          'Sends after the current step.': '将在当前步骤完成后发送。',
          'Agent is idle.': '智能体处于空闲状态。',
          'Agent is idle. Use Send all or cancel.': '智能体处于空闲状态。请使用“全部发送”或取消。'
        };
        const fixed = '消息待发送。' + countPart + tailMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Message pending\. (\d+) messages pending\.$/.exec(trimmed))) {
        const fixed = '消息待发送。共有 ' + _rx[1] + ' 条待发送消息。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Message from ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = padCjk('来自', _rx[1], '的消息');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["started"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Started (from|during) “([^\r\n]{1,160})”(?:\. Show in (main|subagent) conversation)?$/.exec(trimmed))) {
        const head = _rx[1] === 'from' ? '从“' + _rx[2] + '”发起' : '在“' + _rx[2] + '”期间发起';
        const tail = _rx[3] ? ('。在' + (_rx[3] === 'main' ? '主对话' : '子智能体对话') + '中查看') : '';
        const fixed = head + tail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["invalid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Invalid embed:\s*([^\r\n]{1,200}?)(?: \(([^)\r\n]{1,120})\))?$/.exec(trimmed))) {
        const fixed = '无效的嵌入内容：' + _rx[1] + (_rx[2] ? '（' + _rx[2] + '）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["no"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^No MCP servers found for "([^\r\n]{1,120})"$/.exec(trimmed))) {
        const fixed = '未找到与“' + _rx[1] + '”匹配的 MCP 服务器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No hosts in ([^\r\n]{1,120}) yet\. Type one above\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 中尚无主机，请在上方输入。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No (plugin|app|bundle) found for ([^\r\n.]{1,120})\.$/.exec(trimmed))) {
        const kMap = { plugin: '插件', app: '应用', bundle: '套件包' };
        const fixed = '未找到对应 ' + _rx[2] + ' 的' + kMap[_rx[1]] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^No ([^\r\n]{1,40}) (projects|workspaces)$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('暂无', surfCn, _rx[2] === 'projects' ? '项目' : '工作区');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["new"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^New ([^\r\n]{1,40}) Project$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('新建', surfCn, '项目');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["commit"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Commit (\d+) file changes?(?: to ([^\r\n]{1,100}))?$/.exec(trimmed))) {
        const fixed = _rx[2]
          ? '将 ' + _rx[1] + ' 项文件更改提交到 ' + _rx[2]
          : '提交 ' + _rx[1] + ' 项文件更改';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["preparing"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Preparing tool calls \((\d+)\)$/.exec(trimmed))) {
        const fixed = '正在准备工具调用（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["imported"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) items? into Antigravity\.$/.exec(trimmed))) {
        const fixed = '已将 ' + _rx[1] + ' 项导入到 Antigravity。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["hid"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Hid ([^\r\n]{1,100}) from sidebar$/.exec(trimmed))) {
        const fixed = '已从侧边栏隐藏“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^([\d,.]+[KMB]?)\s+of\s+([\d,.]+[KMB]?)\s+tokens$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' Token';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([\d,.]+[KMB]?)\s*\/\s*([\d,.]+[KMB]?)\s+tokens\s+\((\d+(?:\.\d+)?)%\)$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' Token（' + _rx[3] + '%）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) available$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 次可用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) pending messages? not sent\.( Use Send all or cancel\.)?$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 条待发送消息尚未发送。' + (_rx[2] ? '请使用“全部发送”或取消。' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) tools? in this MCP server \(([\d,]+) tokens\) exceeded the customization budget and were excluded from context\.?$/.exec(trimmed))) {
        const fixed = '此 MCP 服务器中有 ' + _rx[1] + ' 个工具（' + _rx[2] + ' Token）超出自定义预算，已从上下文中排除。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) rule items? from selected apps$/.exec(trimmed))) {
        const fixed = '来自所选应用的 ' + _rx[1] + ' 条规则';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) skills?, MCP servers?, (?:and|or) tools? from selected apps$/.exec(trimmed))) {
        const fixed = '来自所选应用的 ' + _rx[1] + ' 项技能、MCP 服务器与工具';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) recent local sessions? from the last 30 days$/.exec(trimmed))) {
        const fixed = '最近 30 天内的 ' + _rx[1] + ' 个近期本地会话';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) chats? (?:was|were) already imported and (?:was|were) skipped\.$/.exec(trimmed))) {
        const fixed = '已跳过 ' + _rx[1] + ' 条先前已导入的对话。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) new team agents?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个新的团队智能体';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) agent invitations?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 条智能体邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) calls? · ([^\r\n]{1,30})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 次通话 · ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) items? could not be stopped:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 项无法停止：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) \/ (\d+) rows$/.exec(trimmed))) {
        const fixed = _rx[1] + ' / ' + _rx[2] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) (lines added|lines removed|insertions? \(\+\)|deletions? \(-\)|lines? above hidden|items? selected|selected|attachments?|references?|images?|text resources?|rows|Conflicts|questions|on for this conversation)$/.exec(trimmed))) {
        const s = _rx[2];
        let fixed;
        if (s === 'lines added') fixed = '新增 ' + _rx[1] + ' 行';
        else if (s === 'lines removed') fixed = '移除 ' + _rx[1] + ' 行';
        else if (s.startsWith('insertion')) fixed = _rx[1] + ' 处新增 (+)';
        else if (s.startsWith('deletion')) fixed = _rx[1] + ' 处删除 (-)';
        else if (s.endsWith('above hidden')) fixed = '上方已隐藏 ' + _rx[1] + ' 行';
        else if (s.endsWith('selected')) fixed = '已选择 ' + _rx[1] + ' 项';
        else if (s.startsWith('attachment')) fixed = _rx[1] + ' 个附件';
        else if (s.startsWith('reference')) fixed = _rx[1] + ' 条引用';
        else if (s.startsWith('image')) fixed = _rx[1] + ' 张图片';
        else if (s.startsWith('text resource')) fixed = _rx[1] + ' 项文本资源';
        else if (s === 'rows') fixed = _rx[1] + ' 行';
        else if (s === 'Conflicts') fixed = _rx[1] + ' 处冲突';
        else if (s === 'questions') fixed = _rx[1] + ' 个问题';
        else fixed = '此对话已开启 ' + _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^"([^"\r\n]{1,160})" exceeds the (\d+(?:\.\d+)?) MB file size limit$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”超出 ' + _rx[2] + ' MB 文件大小上限';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^"([^"\r\n]{1,160})" is corrupted or not a valid file$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”已损坏或不是有效文件';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^"([^"\r\n]{1,160})" must be a valid UTF-8 text file$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”必须是有效的 UTF-8 文本文件';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^@([^\s\r\n]{1,60}) is currently unavailable$/.exec(trimmed))) {
        const fixed = '@' + _rx[1] + ' 当前不可用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^… \((\d+) lines? above hidden\)$/.exec(trimmed))) {
        const fixed = '…（上方已隐藏 ' + _rx[1] + ' 行）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\+(\d+) more \(Show all\)$/.exec(trimmed))) {
        const fixed = '+' + _rx[1] + ' 项更多（显示全部）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\+(\d+) more lines?$/.exec(trimmed))) {
        const fixed = '还有 ' + _rx[1] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\.\.\. (\d+) lines$/.exec(trimmed))) {
        const fixed = '... ' + _rx[1] + ' 行';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\(([\d,]+) tokens\) (\d+(?:\.\d+)?)%$/.exec(trimmed))) {
        const fixed = '（' + _rx[1] + ' Token）' + _rx[2] + '%';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^\(([\d,]+) (subagents?|steps?|tokens)\)$/.exec(trimmed))) {
        const u = _rx[2].startsWith('sub') ? ' 个子智能体' : _rx[2].startsWith('step') ? ' 步' : ' Token';
        const fixed = '（' + _rx[1] + u + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["error", "upload", "mcp", "automation", "run", "side", "working", "domains", "tool", "plugin", "plugins", "skill", "environment", "ssh", "fix", "connect", "blocked", "used", "preview", "workflow", "suggested", "conflict", "intended", "target", "settings"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Error: Artifacts from ([^\r\n]{1,60}) conversations are not available here\.$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = padCjk('错误：来自', surfCn, '对话的产物在此处不可用。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Error ID:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '错误 ID：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Upload error|MCP error|Automation error|Run failed|Side question failed|Working [Dd]irectory|Domains|Tool|Plugin|Environment|SSH config|Fix with Agent|Connect GitHub|Side Question|Blocked|Used for|Suggested plugin|Plugin installed|Skill installed):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const pMap = {
          'Upload error': '上传错误',
          'MCP error': 'MCP 错误',
          'Automation error': '自动化错误',
          'Run failed': '运行失败',
          'Side question failed': '侧边提问失败',
          'Working Directory': '工作目录',
          'Working directory': '工作目录',
          Domains: '域名',
          Tool: '工具',
          Plugin: '插件',
          Environment: '环境',
          'SSH config': 'SSH 配置',
          'Fix with Agent': '使用智能体修复',
          'Connect GitHub': '连接 GitHub',
          'Side Question': '侧边提问',
          Blocked: '已阻止',
          'Used for': '用于',
          'Suggested plugin': '推荐插件',
          'Plugin installed': '已安装插件',
          'Skill installed': '已安装技能'
        };
        const fixed = pMap[_rx[1]] + '：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Plugins environment:\s*([^\r\n(]{1,80}?)( \(Offline\))?$/.exec(trimmed))) {
        const locCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || translateString(_rx[1].trim());
        const fixed = '插件环境：' + locCn + (_rx[2] ? '（离线）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Plugins · ([^\r\n]{1,80})$/.exec(trimmed))) {
        const locCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || translateString(_rx[1].trim());
        const fixed = '插件 · ' + locCn;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Preview unavailable — ([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '无法预览——' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automation backlog \(([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '自动化积压（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Workflow permission \(([^)\r\n]{1,120})\):$/.exec(trimmed))) {
        const fixed = '工作流权限（' + _rx[1] + '）：';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Conflict: also assigned to ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '冲突：也已分配给“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Intended primarily for previewing local development servers \(e\.g\., ([^)\r\n]{1,120})\)\.$/.exec(trimmed))) {
        const fixed = '主要用于预览本地开发服务器（例如 ' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Connect your account to browse ([^\r\n.]{1,80})\.$/.exec(trimmed))) {
        const fixed = padCjk('连接您的账户以浏览', _rx[1], '。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Target preview:\s*([^\r\n]{1,100}) in ([^\r\n]{1,80})$/.exec(trimmed))) {
        const appCn = _rx[2].trim() === 'app' ? '应用' : _rx[2].trim();
        const fixed = '目标预览：' + appCn + '中的 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Settings - ([^\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '设置 - ' + translateString(_rx[1].trim());
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["chrome", "clearing", "check", "many", "can", "github", "image", "unsupported", "proceed", "an"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Chrome blocked cookie access while running\. Open ([^\s\r\n]{1,120}) in Chrome, turn on remote debugging, then try again\.$/.exec(trimmed))) {
        const fixed = 'Chrome 在运行期间阻止了 Cookie 访问。请在 Chrome 中打开 ' + _rx[1] + '，开启远程调试后重试。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Clearing cookies and site data for ([^\s\r\n]{1,120}) may sign you out of this site\.$/.exec(trimmed))) {
        const fixed = '清除 ' + _rx[1] + ' 的 Cookie 和网站数据可能会使您退出此网站登录。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Check if there is a typo in ([^\s\r\n,]{1,120}), or open the page in your external browser\.$/.exec(trimmed))) {
        const fixed = '请检查 ' + _rx[1] + ' 是否有拼写错误，或在外部浏览器中打开此页面。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Many external websites \(such as Google Search, GitHub, or Wikipedia\) restrict iframe embedding via ([^\r\n]{1,60}) or ([^\r\n.]{1,60})\. If a page fails to load, use the ([^\r\n]{1,60}) icon in the URL bar\.$/.exec(trimmed))) {
        const fixed = '许多外部网站（例如 Google 搜索、GitHub 或维基百科）会通过 ' + _rx[1] + ' 或 ' + _rx[2] + ' 限制 iframe 嵌入。如果页面加载失败，请点击 URL 栏中的 ' + _rx[3] + ' 图标。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Can['’]t access "([^"\r\n]{1,200})"\. macOS privacy settings are blocking Antigravity from this location\. Allow Antigravity in System Settings > Privacy & Security > Files and Folders \(or Full Disk Access\)\.$/.exec(trimmed))) {
        const fixed = '无法访问“' + _rx[1] + '”。macOS 隐私设置正在阻止 Antigravity 访问此位置。请在“系统设置 > 隐私与安全性 > 文件和文件夹”（或“完全磁盘访问权限”）中允许 Antigravity。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^GitHub token validation failed \(status ([^)\r\n]{1,20})\)\.$/.exec(trimmed))) {
        const fixed = 'GitHub 令牌验证失败（状态码：' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Image fetch failed \(status ([^)\r\n]{1,20})\)$/.exec(trimmed))) {
        const fixed = '获取图片失败（状态码：' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unsupported image content type:\s*([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '不支持的图片内容类型：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Proceed to ([^\s\r\n]{1,120}) \(unsafe\)$/.exec(trimmed))) {
        const fixed = '继续前往 ' + _rx[1] + '（不安全）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^An embedded page at ([^\s\r\n]{1,120}) says$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 上的嵌入页面提示';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["forward", "back", "zoom", "start", "checkpoint", "worktree", "automatically", "add", "enable", "agents", "enter", "a", "web", "browser", "system", "key", "step", "task", "exited", "use", "final", "expand", "take", "open", "select", "send", "remove", "comment", "skip", "not", "show", "generation", "running", "searching", "triggered", "zipping", "download"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Forward|Back) (\d+)s(?: \((→|←)\))?$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Forward' ? '前进 ' : '后退 ') + _rx[2] + ' 秒' + (_rx[3] ? ' (' + _rx[3] + ')' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Zoom (\d+)%, reset to fit$/.exec(trimmed))) {
        const fixed = '缩放 ' + _rx[1] + '%，重置为自适应大小';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Start Best-of-(\d+)$/.exec(trimmed))) {
        const fixed = '启动 Best-of-' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Checkpoint (?:#(\d+) )?\(Steps ([^–\r\n]{1,20})–([^)\r\n]{1,20})\)( \(Intent Only\))?$/.exec(trimmed))) {
        const fixed = '检查点' + (_rx[1] ? ' #' + _rx[1] : '') + '（步骤 ' + _rx[2] + '–' + _rx[3] + '）' + (_rx[4] ? '（仅意图）' : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Checkpoint #(\d+) \(Intent Only\)$/.exec(trimmed))) {
        const fixed = '检查点 #' + _rx[1] + '（仅意图）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Worktree from ([^\r\n,]{1,160})(?:, and reuse ([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const fixed = '基于 ' + _rx[1] + ' 创建工作树' + (_rx[2] ? '，并复用 ' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automatically create a new ([^\r\n]{1,40}) workspace when the conversation starts,(?: Worktree from ([^\r\n,]{1,120}),)? and reuse ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '在对话开始时自动创建新的 ' + _rx[1] + ' 工作区' + (_rx[2] ? '，基于 ' + _rx[2] + ' 创建工作树' : '') + '，并复用 ' + _rx[3];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automatically create a new ([^\r\n]{1,40}) workspace when the conversation starts, Worktree from ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '在对话开始时自动创建新的 ' + _rx[1] + ' 工作区，并基于 ' + _rx[2] + ' 创建工作树';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Add|Enable) ([^\r\n]{1,80}) in System Settings(, or drag it in| and enable it)\.( Already enabled\? Remove and re-add [^\r\n.]+\.)?$/.exec(trimmed))) {
        const op = _rx[1] === 'Add' ? '添加并启用 ' + _rx[2] : '启用 ' + _rx[2] + '，或将其拖入列表中';
        const tail = _rx[4] ? '已启用？请移除并重新添加 ' + _rx[2] + '。' : '';
        const fixed = '在“系统设置”中' + op + '。' + tail;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Agents created by ([^\r\n]{1,100}) run in a dedicated (project|workspace) with its own permissions, which you can change anytime in the (?:project|workspace) settings page\. On top of those defaults, [^\r\n]{1,100} requests the access below\.$/.exec(trimmed))) {
        const unit = _rx[2] === 'project' ? '项目' : '工作区';
        const fixed = '由 ' + _rx[1] + ' 创建的智能体会在具有独立权限的专用' + unit + '中运行，您随时可在' + unit + '设置页面中更改权限。除这些默认权限外，' + _rx[1] + ' 还请求以下访问权限。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Enter a valid public https:\/\/ URL for ([^\r\n]{1,80}) with only a hostname \(no path, port, query, or IP address\)\.$/.exec(trimmed))) {
        const fixed = '请为 ' + _rx[1] + ' 输入仅包含主机名的有效公开 https:// URL（不含路径、端口、查询参数或 IP 地址）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Enter a URL \(e\.g\. ([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '输入 URL（例如 ' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^A project's private resources must all belong to one owner \(([^)\r\n]{1,100})\)\.$/.exec(trimmed))) {
        const fixed = '项目的私有资源必须全部属于同一所有者（' + _rx[1] + '）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Web search prioritized results from (\S{1,253})\. The LLM decided that this would yield the best results\. If this is not desired, you can simply tell the agent to search without a domain filter\.$/.exec(trimmed))) {
        const fixed = '本次网页搜索优先显示了来自 ' + _rx[1] + ' 的结果。语言模型认为这样能获得最佳结果。如不需要，可直接让智能体搜索时不按域名筛选。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Browser tools \(([^)\r\n]{1,120})\)$/.exec(trimmed))) {
        const fixed = '浏览器工具（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^System default \(([^)\r\n]{1,100})\)$/.exec(trimmed))) {
        const fixed = '系统默认（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Environment variable name|Key) can only use letters, numbers, and underscores, and cannot start with a number or ([^\r\n.]{1,10})\.$/.exec(trimmed))) {
        const subj = _rx[1] === 'Key' ? '键名' : '环境变量名称';
        const fixed = subj + '只能包含字母、数字和下划线，且不能以数字或 ' + _rx[2] + ' 开头。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Step at index (\d+) not found$/.exec(trimmed))) {
        const fixed = '未找到索引为 ' + _rx[1] + ' 的步骤';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Task "([^"\r\n]{1,100})" not found\.$/.exec(trimmed))) {
        const fixed = '未找到任务“' + _rx[1] + '”。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Task completed in ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '已在 ' + _rx[1] + ' 中完成任务';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Exited with code (-?\d+)\.$/.exec(trimmed))) {
        const fixed = '已退出，退出码：' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Use ([^\s\r\n]{1,40}) on its own to open the feedback form$/.exec(trimmed))) {
        const fixed = '请单独使用 ' + _rx[1] + ' 打开反馈表单';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Final result screenshot of ([^\r\n—]{1,100}?)(?: — ([^\r\n]{1,160}))?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 的最终结果截图' + (_rx[2] ? ' — ' + _rx[2] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Expand|Zoom) final result(?: screenshot)? of ([^\r\n]{1,100})$/.exec(trimmed))) {
        const verb = _rx[1] === 'Expand' ? '展开 ' : '缩放 ';
        const fixed = verb + _rx[2] + (trimmed.includes('screenshot') ? ' 的最终结果截图' : ' 的最终结果');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Take control of ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '接管 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open ([^\r\n]{1,60}) link\?$/.exec(trimmed))) {
        const fixed = '要打开 ' + _rx[1] + ' 链接吗？';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Select (Environment|Worktree) \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Environment' ? '选择环境' : '选择工作树') + '（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Select model with ([^\r\n]{1,30})$/.exec(trimmed))) {
        const fixed = '按 ' + _rx[1] + ' 选择模型';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Send Message ([^\r\n]{1,30})$/.exec(trimmed)) && isLikelyShortcutKeys(_rx[1])) {
        const fixed = '发送消息 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Remove from history \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '从历史记录中移除（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Comment \(([^)\r\n]{1,30})\)$/.exec(trimmed)) && isLikelyShortcutKeys(_rx[1])) {
        const fixed = '评论（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Skip \(([^)\r\n]{1,30})\), Skip All \(([^)\r\n]{1,30})\)$/.exec(trimmed))) {
        const fixed = '跳过（' + _rx[1] + '），全部跳过（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Not referenced by any feature \((\d+)\)$/.exec(trimmed))) {
        const fixed = '未被任何功能引用（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Show submitted \((\d+)\)$/.exec(trimmed))) {
        const fixed = '显示已提交（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Generation Steps \((\d+)\)$/.exec(trimmed))) {
        const fixed = '生成步骤（' + _rx[1] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Running for ([^\r\n]{1,40})$/.exec(trimmed))) {
        const fixed = '已运行 ' + formatDurationCn(_rx[1]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Searching as ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '正以 ' + _rx[1] + ' 身份搜索';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Triggered ([^\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '触发时间：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Zipping ([^\r\n…]{1,120})…$/.exec(trimmed))) {
        const fixed = '正在压缩 ' + _rx[1] + '…';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Download ([^\r\n/\\]{1,140}\.[a-zA-Z0-9]{1,8})$/.exec(trimmed))) {
        const fixed = '下载 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.endsWith(' blocked by organization policy') && (_rx = /^([^\r\n]{1,120}) blocked by organization policy$/.exec(trimmed))) {
        const fixed = padCjk('', _rx[1], '已被组织策略阻止');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' (disabled by admin)') && (_rx = /^([^\r\n]{1,120}) \(disabled by admin\)$/.exec(trimmed))) {
        const fixed = _rx[1] + '（已被管理员停用）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n·]{1,60}) · (\d+) items? ready to import$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · ' + _rx[2] + ' 项待导入';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' invitations') && (_rx = /^([^\r\n,]{1,60}), review (agent|project) invitations$/.exec(trimmed))) {
        const fixed = _rx[1] + '，查看' + (_rx[2] === 'agent' ? '智能体' : '项目') + '邀请';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n]{1,120}) · (Expired|Connected|Not signed in)$/.exec(trimmed))) {
        const stMap = { Expired: '已过期', Connected: '已连接', 'Not signed in': '未登录' };
        const fixed = _rx[1] + ' · ' + stMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' · paused') && (_rx = /^([^\r\n]{1,80}) · paused$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · 已暂停';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' · This computer · Same conversation') && (_rx = /^([^\r\n]{1,80}) · This computer · Same conversation$/.exec(trimmed))) {
        const fixed = _rx[1] + ' · 本机 · 同一对话';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' — restore split view') && (_rx = /^([^\r\n]{1,120}) — restore split view$/.exec(trimmed))) {
        const fixed = translateString(_rx[1]) + '——恢复分屏视图';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' is no longer open') && (_rx = /^([^\r\n]{1,100}) is no longer open$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 已不再打开';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' to use your computer.') && (_rx = /^([^\r\n]{1,80}) needs (both permissions|[^\r\n]{1,80}) to use your computer\.$/.exec(trimmed))) {
        const needCn = _rx[2] === 'both permissions' ? '这两项权限' : '“' + translateString(_rx[2].trim()) + '”权限';
        const fixed = _rx[1] + ' 需要' + needCn + '才能使用您的电脑。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' before it can run.') && (_rx = /^([^\r\n]{1,100}) needs a few details from you before it can run\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 需要您先提供一些详细信息才能运行。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' before it can be used.') && (_rx = /^([^\r\n]{1,100}) needs you to sign in before it can be used\.$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”需要您登录后才能使用。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' wants to connect to a ') && (_rx = /^([^\s\r\n]{1,120}) wants to connect to a (HID device|USB device|serial port)$/.exec(trimmed))) {
        const devMap = { 'HID device': 'HID 设备', 'USB device': 'USB 设备', 'serial port': '串口' };
        const fixed = _rx[1] + ' 请求连接到' + devMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.includes(' normally uses encryption to protect your information.') && (_rx = /^([^\s\r\n]{1,120}) normally uses encryption to protect your information\. When the browser tried to connect to [^\s\r\n]{1,120} this time, the website sent back unusual and incorrect credentials\. (.+)$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 通常会使用加密技术保护您的信息。浏览器此次尝试连接到 ' + _rx[1] + ' 时，网站返回了异常的错误凭据。' + translateString(_rx[2]);
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith('server IP address could not be found.') &&
          (_rx = /^(\S{1,253}) ?['’]s server IP address could not be found\.$/.exec(trimmed))) {
        const fixed = '找不到 ' + _rx[1] + ' 的服务器 IP 地址。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\s\r\n]{1,120}) (could not find the requested page|refused to connect|took too long to respond|is currently unable to handle this request)\.$/.exec(trimmed))) {
        const errMap = {
          'could not find the requested page': ' 无法找到请求的网页。',
          'refused to connect': ' 拒绝了连接请求。',
          'took too long to respond': ' 响应时间过长。',
          'is currently unable to handle this request': ' 目前无法处理此请求。'
        };
        const fixed = _rx[1] + errMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,160})\. (Click to retry\.|Starting in local workspace\.|View site information|Show plan|Hide plan)$/.exec(trimmed))) {
        const tMap = {
          'Click to retry.': '。点击即可重试。',
          'Starting in local workspace.': '。正在本地工作区中启动。',
          'View site information': '。查看网站信息',
          'Show plan': '。显示计划',
          'Hide plan': '。隐藏计划'
        };
        const fixed = translateString(_rx[1]) + tMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,120}), (Installed|Disabled|Blocked|Installing|Offline|setup required|error)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const stMap = {
          Installed: '已安装', Disabled: '已禁用', Blocked: '已阻止',
          Installing: '正在安装', Offline: '离线', 'setup required': '需要设置', error: '出错'
        };
        const fixed = _rx[1] + '，' + stMap[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^((?:~|\/|[A-Za-z]:[\\/])[^\r\n]{1,160}) \(default\)$/.exec(trimmed))) {
        const fixed = _rx[1] + '（默认）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^([^\r\n]{1,100}) \((latest|unavailable|write-in)\)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const tagMap = { latest: '最新', unavailable: '不可用', 'write-in': '手填' };
        const fixed = _rx[1] + '（' + tagMap[_rx[2]] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      let _rx;
      if (trimmed.includes(' · ') && (_rx = /^([^\r\n·]{2,80}) · (Low|Medium|High|Extra|Max)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + ' · ' + EFFORT_SUFFIX_MAP[_rx[2]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith('This computer') && (_rx = /^([^\r\n]*\S)\s*·\s*This computer$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + ' · 本机';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' (Disabled)') && (_rx = /^([^\r\n]{1,120}) \(Disabled\)$/.exec(trimmed)) && !/[\u4e00-\u9fff]/.test(_rx[1])) {
        const fixed = _rx[1] + '（已禁用）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (trimmed.endsWith(' not uploaded.') && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^\r\n]{1,180})\s+(\d+) skills? (?:was|were) not uploaded\.$/.exec(trimmed))) {
        const reasonCn = translateString(_rx[1].trim());
        const fixed = reasonCn + ' 有 ' + _rx[2] + ' 个技能未能上传。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__digit__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(\d+) items?$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) auto-updated · (\d+) needs? setup$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个已自动更新 · ' + _rx[2] + ' 个需要设置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) auto-updated plugins? needs? setup$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个自动更新的插件需要设置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) plugins? auto-updated$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个插件已自动更新';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) auto-updated$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个已自动更新';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) plugin updates? available$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 项插件更新可用';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) updates? available$/.exec(trimmed))) {
        const fixed = '有 ' + _rx[1] + ' 项可用更新';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) updates? failed:\s*(.+)$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 项更新失败：' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) remote devices? connected to this computer\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 台远程设备已连接到此计算机。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) plugins?\. (All|Remaining) plugins(?: in this bundle)? are blocked by organization policy\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 个插件。' + (_rx[2] === 'All' ? '此组合包中的所有插件均已被组织策略阻止。' : '其余插件已被组织策略阻止。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) plugins? blocked by organization policy (?:is|are) skipped\.$/.exec(trimmed))) {
        const fixed = '系统将跳过 ' + _rx[1] + ' 个已被组织策略阻止的插件。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) removed$/.exec(trimmed))) {
        const fixed = '移除 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["using"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Using computer · ([^\r\n·]{1,100}) · Thinking \((\d+)s\)…$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim() + ' · 思考中（' + _rx[2] + ' 秒）…';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · ([^\r\n·]{1,100}) · Thinking…$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim() + ' · 思考中…';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · Thinking \((\d+)s\)…$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · 思考中（' + _rx[1] + ' 秒）…';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · ([^\r\n·]{1,100}) · ([^\r\n]{1,120}) \((\d+)s\)$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim() + ' · ' + _rx[2].trim() + '（' + _rx[3] + ' 秒）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · ([^\r\n·]{1,100}) · ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim() + ' · ' + _rx[2].trim();
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · ([^\r\n]{1,120}) \((\d+)s\)$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim() + '（' + _rx[2] + ' 秒）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer · ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '正在使用电脑 · ' + _rx[1].trim();
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Using computer \((\d+)s\)$/.exec(trimmed))) {
        const fixed = '正在使用电脑（' + _rx[1] + ' 秒）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["added", "adds", "removes", "removed"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Added ([^\r\n]{1,100}), but it failed to start$/.exec(trimmed))) {
        const fixed = '已添加“' + _rx[1] + '”，但未能启动';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Added with update in ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '已在更新 ' + _rx[1] + ' 时添加';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Removed with update in ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '已在更新 ' + _rx[1] + ' 时移除';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Adds ([^\r\n·]{1,120}) · Removes ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '添加 ' + _rx[1].trim() + ' · 移除 ' + _rx[2].trim();
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Adds ([^\r\n]{1,120})$/.exec(trimmed)) && !/\b(?:a|an|the|to|for|with|from|into|when|if|that|which)\b/i.test(_rx[1])) {
        const fixed = '添加 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Removes ([^\r\n]{1,120})$/.exec(trimmed)) && !/\b(?:a|an|the|to|for|with|from|into|when|if|that|which)\b/i.test(_rx[1])) {
        const fixed = '移除 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["share", "send", "delete", "purchase", "foreground"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Share|Send|Delete|Purchase) in ([^\r\n]{1,60})$/.exec(trimmed))) {
        const actMap = { Share: '分享', Send: '发送', Delete: '删除', Purchase: '购买' };
        const fixed = '在 ' + _rx[2] + ' 中' + actMap[_rx[1]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Foreground action in ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 中的前台操作';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["update", "retry", "review", "setup", "new", "include"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Update all (\d+) plugins?$/.exec(trimmed))) {
        const fixed = _rx[1] === '1' ? '更新 1 个插件' : '更新全部 ' + _rx[1] + ' 个插件';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Retry updating ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '重试更新“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Review setup for ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '检查“' + _rx[1] + '”的设置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Setup required to finish updating (\d+) plugins?$/.exec(trimmed))) {
        const fixed = '需要设置才能完成 ' + _rx[1] + ' 个插件的更新';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Setup required to finish updating ([^\r\n]{1,100})$/.exec(trimmed))) {
        const fixed = '需要设置才能完成“' + _rx[1] + '”的更新';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^New version (v?\d[\w.-]{0,30})$/.exec(trimmed))) {
        const fixed = '新版本 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Include ([^\r\n]{1,100}) in bundle$/.exec(trimmed))) {
        const fixed = '在组合包中包含“' + _rx[1] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["expires", "zoom", "connected", "conversation", "cost", "input", "output", "cache", "turn", "tot"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Expires in (\d[\w:\s-]{0,30})$/.exec(trimmed))) {
        const fixed = _rx[1].trim() + ' 后过期';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Zoom (\d+%), reset to fit$/.exec(trimmed))) {
        const fixed = '缩放 ' + _rx[1] + '，重置为适合窗口';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Connected (\d+) (mins?|hrs?) ago$/.exec(trimmed))) {
        const fixed = _rx[1] + (_rx[2].startsWith('hr') ? ' 小时前连接' : ' 分钟前连接');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Conversation:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '所属对话：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Cost summary:\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const parts = _rx[1].split(' · ').map(part =>
          /^(?:Turn|Tot): \d+(?:\.\d+)?[KM]?\/\d+(?:\.\d+)?[KM]?(?: \$\d+(?:\.\d+)?)?$/.test(part)
            ? translateString(part) : part);
        const fixed = '费用摘要：' + parts.join(' · ');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Input|Output|Cache):\s*([^\r\n]{1,40}) \/ 1M tokens$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Input' ? '输入' : _rx[1] === 'Output' ? '输出' : '缓存';
        const fixed = lbl + '：' + _rx[2] + ' / 1M Token';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Turn|Tot):\s*([^\s/]+\/[^\s]+)(?:\s+([^\r\n]{1,30}))?$/.exec(trimmed))) {
        const lbl = _rx[1] === 'Turn' ? '本轮' : '总计';
        const fixed = lbl + '：' + _rx[2] + (_rx[3] ? ' ' + _rx[3] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["resuming", "resume", "allow", "always", "signed", "unpair", "unable", "an", "all", "remaining", "your", "searched", "searching", "header", "remove", "also", "maximum", "bring", "configure", "automatically"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^(Resuming|Resume) environment to load ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Resuming' ? '正在恢复环境以加载 ' : '恢复环境以加载 ') + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Allow for (\d+) (minutes?|hours?)$/.exec(trimmed))) {
        const fixed = '允许 ' + _rx[1] + (_rx[2].startsWith('hour') ? ' 小时' : ' 分钟');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Always isn['’]t offered for ([^\r\n]{1,100}): it runs as a standalone executable without an app bundle\.$/.exec(trimmed))) {
        const fixed = '无法为 ' + _rx[1] + ' 提供“始终允许”：它以独立可执行文件运行，不含应用包。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Always allow '([^\r\n]{1,160})'$/.exec(trimmed))) {
        const fixed = "始终允许 '" + _rx[1] + "'";
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Signed by ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '签名者：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unpair ([^\r\n]{1,100}) \(([^\r\n]{1,60})\)$/.exec(trimmed))) {
        const fixed = '取消配对 ' + _rx[1] + '（' + _rx[2] + '）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Unable to load image:\s*(.+)$/.exec(trimmed))) {
        const fixed = '无法加载图片：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^An MCP server with this URL is already configured:\s*([^\r\n]{1,120})\.$/.exec(trimmed))) {
        const fixed = '已配置使用此 URL 的 MCP 服务器：' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(All|Remaining) plugins in this bundle are blocked by organization policy:\s*(.+)$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'All' ? '此组合包中的所有插件均已被组织策略阻止：' : '此组合包中的其余插件均已被组织策略阻止：') + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Your network blocked voice dictation\. Ask your admin to allow HTTP\/2 to ([^\s]+) and exempt it from TLS inspection\.$/.exec(trimmed))) {
        const fixed = '您的网络阻止了语音听写。请联系管理员放行到 ' + _rx[1] + ' 的 HTTP/2 连接并将其豁免于 TLS 检测。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Your network blocked voice dictation\. Ask your admin to allow HTTP\/2 to ([^\s]+)\.$/.exec(trimmed))) {
        const fixed = '您的网络阻止了语音听写。请联系管理员放行到 ' + _rx[1] + ' 的 HTTP/2 连接。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Your network blocked voice dictation\. Ask your admin to exempt ([^\s]+) from TLS inspection\.$/.exec(trimmed))) {
        const fixed = '您的网络阻止了语音听写。请联系管理员将 ' + _rx[1] + ' 豁免于 TLS 检测。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Your network['’]s proxy blocked voice dictation\. Ask your admin to allow connections to ([^\s]+)\.$/.exec(trimmed))) {
        const fixed = '您的网络代理阻止了语音听写。请联系管理员允许连接到 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Searched|Searching) ([^\r\n]{1,100}) for "([^\r\n]{1,200})"$/.exec(trimmed))) {
        const fixed = (_rx[1] === 'Searched' ? '已在 ' : '正在 ') + _rx[2] + ' 上搜索“' + _rx[3] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Header (\d+) (name|value)$/.exec(trimmed))) {
        const fixed = '标头 ' + _rx[1] + (_rx[2] === 'name' ? ' 名称' : ' 值');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Remove header (\d+)$/.exec(trimmed))) {
        const fixed = '移除标头 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Also saved in (\d+) projects?$/.exec(trimmed))) {
        const fixed = '也已保存在 ' + _rx[1] + ' 个项目';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Also saved in ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '也已保存在 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Maximum (\d+) attachments? reached$/.exec(trimmed))) {
        const fixed = '已达到 ' + _rx[1] + ' 个附件的上限';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Bring rules, skills, MCP servers, and recent local chats from other coding apps into ([^\r\n]{1,60})\.$/.exec(trimmed))) {
        const fixed = '将其他编程应用中的规则、技能、MCP 服务器和近期本地对话导入到 ' + _rx[1] + '。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Configure remote control, network secrets, environment variables, and runtime settings for your local and ([^\r\n]{1,60}) environments\.$/.exec(trimmed))) {
        const surfCn = SURFACE_MAP[_rx[1].trim().toLowerCase()] || _rx[1].trim();
        const fixed = '配置本地和' + surfCn + '环境的远程控制、网络机密、环境变量与运行时设置。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Automatically create new ([^\r\n]{1,40}) and ([^\r\n]{1,40}) workspaces when the conversation starts(?:, and reuse ([^\r\n]{1,120}))?$/.exec(trimmed))) {
        const fixed = '对话开始时自动创建新的 ' + _rx[1] + ' 和 ' + _rx[2] + ' 工作区' + (_rx[3] ? '，并复用 ' + _rx[3] : '');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["__other__"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^\+(\d+) added · (\d+) removed$/.exec(trimmed))) {
        const fixed = '添加 +' + _rx[1] + ' · 移除 ' + _rx[2];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [null, (trimmed, text) => {
      const len = trimmed.length;
      if (len < 8 || len > 200) return;
      const lastCh = trimmed.charCodeAt(len - 1);
      if (lastCh !== 46 && lastCh !== 41 && lastCh !== 100 && lastCh !== 101 && lastCh !== 114) return;
      let _rx;
      if (lastCh === 46 && trimmed.includes("can't be controlled by Computer Use.")) {
        if ((_rx = /^([^\r\n]{1,60}) can't be controlled by Computer Use\. Browser Use is disabled by your organization's administrator\.$/.exec(trimmed))) {
          const fixed = '计算机使用无法控制 ' + _rx[1] + '。您的组织管理员已停用浏览器使用。';
          cacheSet(trimmed, fixed);
          return replaceTrimmed(text, trimmed, fixed);
        }
        if ((_rx = /^([^\r\n]{1,60}) can't be controlled by Computer Use\. Browser Use isn't available to handle web pages right now\.$/.exec(trimmed))) {
          const fixed = '计算机使用无法控制 ' + _rx[1] + '。浏览器使用目前无法处理网页。';
          cacheSet(trimmed, fixed);
          return replaceTrimmed(text, trimmed, fixed);
        }
        if ((_rx = /^([^\r\n]{1,60}) can't be controlled by Computer Use\. Set up Browser Use in Browser Settings to handle web pages\.$/.exec(trimmed))) {
          const fixed = '计算机使用无法控制 ' + _rx[1] + '。请在“浏览器设置”中设置浏览器使用，以处理网页。';
          cacheSet(trimmed, fixed);
          return replaceTrimmed(text, trimmed, fixed);
        }
      }
      if (lastCh === 46 && trimmed.endsWith(' connected to this computer.') && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^\r\n]{1,80}) connected to this computer\.$/.exec(trimmed))) {
        const fixed = _rx[1] + ' 已连接到此计算机。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (lastCh === 41 && trimmed.endsWith(' (archived)') && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^\r\n]{1,120}) \(archived\)$/.exec(trimmed))) {
        const fixed = _rx[1] + '（已归档）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((lastCh === 100 || lastCh === 101) && (trimmed.endsWith(', completed') || trimmed.endsWith(', live')) && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^,.\r\n]{1,60}), (completed|live)$/.exec(trimmed))) {
        const fixed = _rx[1] + (_rx[2] === 'completed' ? '，已完成' : '，实时');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if (lastCh === 114 && trimmed.endsWith(' color picker') && !/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^([^\r\n]{1,60}) color picker$/.exec(trimmed))) {
        const field = _rx[1].trim();
        const translatedField = Object.prototype.hasOwnProperty.call(dictionary, field) ? dictionary[field] : field;
        const fixed = translatedField + '颜色选择器';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["open"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Open image preview (\d+) of (\d+), ([^\r\n]{1,120}), (\d+) more$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个图片预览（共 ' + _rx[2] + ' 个），“' + _rx[3] + '”，还有 ' + _rx[4] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open image preview (\d+) of (\d+), (\d+) more$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个图片预览（共 ' + _rx[2] + ' 个），还有 ' + _rx[3] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open image preview (\d+) of (\d+), ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个图片预览（共 ' + _rx[2] + ' 个），“' + _rx[3] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open image preview (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个图片预览（共 ' + _rx[2] + ' 个）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open video preview (\d+) of (\d+), ([^\r\n]{1,120}), (\d+) more$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个视频预览（共 ' + _rx[2] + ' 个），“' + _rx[3] + '”，还有 ' + _rx[4] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open video preview (\d+) of (\d+), (\d+) more$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个视频预览（共 ' + _rx[2] + ' 个），还有 ' + _rx[3] + ' 个';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open video preview (\d+) of (\d+), ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个视频预览（共 ' + _rx[2] + ' 个），“' + _rx[3] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open video preview (\d+) of (\d+)$/.exec(trimmed))) {
        const fixed = '打开第 ' + _rx[1] + ' 个视频预览（共 ' + _rx[2] + ' 个）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Open ([^\r\n]{1,300})\?\s+Terminal hyperlinks can point to a different address than the displayed text\.$/.exec(trimmed))) {
        const fixed = '要打开 ' + _rx[1] + ' 吗？\n\n终端超链接可能会指向与显示文本不同的地址。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["view"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^View video attachment (\d+)$/.exec(trimmed))) {
        const fixed = '查看视频附件 ' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^View (\d+) comments?$/.exec(trimmed))) {
        const fixed = '查看 ' + _rx[1] + ' 条评论';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^View all (\d+) comments?$/.exec(trimmed))) {
        const fixed = '查看全部 ' + _rx[1] + ' 条评论';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["delete"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Delete side question: ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '删除分支问题：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["authenticated"], (trimmed, text) => {
      let _rx;
      if (!/[\u4e00-\u9fff]/.test(trimmed) && (_rx = /^Authenticated as ([^\r\n]{1,80})$/.exec(trimmed))) {
        const fixed = '已以 ' + _rx[1] + ' 身份通过身份验证';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }],
    [["imported", "loaded", "click", "this", "agent", "available", "allowed", "wildcard", "billing", "run", "detected", "point", "new", "up", "you", "your", "import", "authorize", "stop", "playback", "subagent", "comment", "__digit__", "image", "video", "audio"], (trimmed, text) => {
      let _rx;
      if ((_rx = /^Imported (\d+) items?\.$/.exec(trimmed))) {
        const fixed = '已导入 ' + _rx[1] + ' 项内容。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Loaded (image|video|audio) from ([^\r\n]{1,120})$/.exec(trimmed))) {
        const kindMap = { image: '图片', video: '视频', audio: '音频' };
        const fixed = '已从 ' + _rx[2] + ' 加载' + kindMap[_rx[1]];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Click to load (?:(image|video|audio) )?from ([^\r\n—]{1,120})(?: — "([^\r\n]{1,160})")?$/.exec(trimmed))) {
        const kindMap = { image: '图片', video: '视频', audio: '音频' };
        const actionCn = '点击从 ' + _rx[2].trim() + ' 加载' + (_rx[1] ? kindMap[_rx[1]] : '');
        const fixed = _rx[3] ? actionCn + '：“' + _rx[3] + '”' : actionCn;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(Image|Video|Audio): "([^\r\n]{1,160})"$/.exec(trimmed))) {
        const kindMap = { Image: '图片', Video: '视频', Audio: '音频' };
        const fixed = kindMap[_rx[1]] + '：“' + _rx[2] + '”';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^This (workspace|project) is managed by the ([^\r\n]{1,120}) automation and can only be deleted by deleting that automation\.$/.exec(trimmed))) {
        const fixed = '此' + (_rx[1] === 'workspace' ? '工作区' : '项目') + '由自动化任务“' + _rx[2] + '”管理，只能通过删除该自动化任务来将其删除。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Agent note \(unverified\):\s*([^\r\n]{1,200})$/.exec(trimmed))) {
        const fixed = '智能体备注（未验证）：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Available to your cloud conversations as ([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '可供您的云端对话使用（显示为“' + _rx[1] + '”）';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Allowed host "([^\r\n"]{1,160})" must be an exact DNS hostname \(for example, api\.example\.com\)\.$/.exec(trimmed))) {
        const fixed = '允许的主机“' + _rx[1] + '”必须是确切的 DNS 主机名（例如 api.example.com）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Wildcard host "([^\r\n"]{1,160})" is not supported\. Enter exact DNS hostnames \(for example, api\.example\.com\)\.$/.exec(trimmed))) {
        const fixed = '不支持通配符主机“' + _rx[1] + '”。请输入确切的 DNS 主机名（例如 api.example.com）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Billing is not enabled for your organization\. Please ask your administrator to review billing in the Gemini Admin Console at ([^\s\r\n]{1,200})\.$/.exec(trimmed))) {
        const fixed = '您的组织尚未启用结算功能。请联系管理员前往 Gemini 管理控制台（' + _rx[1] + '）检查结算设置。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Run of "([^\r\n"]{1,120})" failed\.$/.exec(trimmed))) {
        const fixed = '“' + _rx[1] + '”运行失败。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Detected setup that can be added to ([^\r\n]{1,60})$/.exec(trimmed))) {
        const fixed = '可添加到 ' + _rx[1] + ' 的已检测配置';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Point at a ([^\r\n]{1,80}) on any HTTPS server, or at a git remote that contains one\.$/.exec(trimmed))) {
        const fixed = '指定任何 HTTPS 服务器上的 ' + _rx[1] + ' 文件，或包含该文件的 Git 远程代码库。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^New (Remote|Cloud|Local|Personal Agents|Team Agents) Workspace$/i.exec(trimmed))) {
        const low = _rx[1].toLowerCase();
        const surfCn = low === 'local' ? '本地' : (SURFACE_MAP[low] || _rx[1]);
        const fixed = '新建' + surfCn + '工作区';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Up to (\d+) characters \(for example, Dutch \(Nederlands\) or concise Formal Japanese\)\.$/.exec(trimmed))) {
        const fixed = '最多 ' + _rx[1] + ' 个字符（例如，荷兰语 (Nederlands) 或简洁的正式日语）。';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You have hit your 5-hour limit, it will refresh in ([^\r\n.]{1,80})\. If on a supported paid plan, you can use AI credits in the interim\.$/.exec(trimmed))) {
        const durCn = formatLimitDurationCn(_rx[1]);
        const fixed = '您已达到 5 小时限额，该限额' + padCjk('将在', durCn, '后刷新。如果您使用的是受支持的付费方案，在此期间可以使用 AI 点数。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You have hit your 5-hour limit, it will refresh in ([^\r\n.]{1,80})\. Contact your administrator for pay-as-you-go overages\.$/.exec(trimmed))) {
        const durCn = formatLimitDurationCn(_rx[1]);
        const fixed = '您已达到 5 小时限额，该限额' + padCjk('将在', durCn, '后刷新。如需使用随用随付超额用量，请联系您的管理员。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in ([^\r\n.]{1,80})\.$/.exec(trimmed))) {
        const durCn = formatLimitDurationCn(_rx[1]);
        const fixed = '您已达到 5 小时限额，因此每周限额目前不适用。您的 5 小时限额' + padCjk('将在', durCn, '后刷新。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^You have hit your weekly limit, it refreshes in ([^\r\n.]{1,80})\. Contact your administrator for pay-as-you-go overages\.$/.exec(trimmed))) {
        const durCn = formatLimitDurationCn(_rx[1]);
        const fixed = '您已达到每周限额，该限额' + padCjk('将在', durCn, '后刷新。如需使用随用随付超额用量，请联系您的管理员。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Your daily limit refreshes in ([^\r\n.]{1,80})\.$/.exec(trimmed))) {
        const durCn = formatLimitDurationCn(_rx[1]);
        const fixed = '您的每日限额' + padCjk('将在', durCn, '后刷新。');
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Import from ([^\r\n.!?;]{1,60})$/.exec(trimmed)) &&
          !/\b(?:another|other|your|this|that|a|an|the|file|files)\b/i.test(_rx[1])) {
        const fixed = '从 ' + _rx[1] + ' 导入';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Authorize in ([^\r\n.!?;]{1,60})$/.exec(trimmed))) {
        const fixed = '在 ' + _rx[1] + ' 中授权';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Stop all (\d+) items?$/.exec(trimmed))) {
        const fixed = '停止全部 ' + _rx[1] + ' 项';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Playback speed (\d+(?:\.\d+)?)x$/i.exec(trimmed))) {
        const fixed = '播放速度：' + _rx[1] + ' 倍';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Playback speed ([^\r\n]{1,40})$/.exec(trimmed))) {
        const fixed = '播放速度：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Subagent:\s*([^\r\n]{1,120})$/.exec(trimmed))) {
        const fixed = '子智能体：' + _rx[1];
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^Comment on ([^\r\n]{1,160})\. Open$/.exec(trimmed))) {
        const fixed = '针对“' + _rx[1] + '”的评论。打开';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) comments on ([^\r\n]{1,160})\. Open$/.exec(trimmed))) {
        const fixed = '针对“' + _rx[2] + '”的 ' + _rx[1] + ' 条评论。打开';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
      if ((_rx = /^(\d+) comments on ([^\r\n]{1,160})$/.exec(trimmed))) {
        const fixed = '针对“' + _rx[2] + '”的 ' + _rx[1] + ' 条评论';
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }]
  ];

  const DYNAMIC_PREFIX_BUCKETS = new Map();
  const DYNAMIC_WILDCARD_RULES = [];
  for (let ri = 0; ri < DYNAMIC_RULES.length; ri++) {
    const [keys, run] = DYNAMIC_RULES[ri];
    if (!keys) {
      DYNAMIC_WILDCARD_RULES.push({ order: ri, run });
    } else {
      for (let ki = 0; ki < keys.length; ki++) {
        const k = keys[ki];
        let list = DYNAMIC_PREFIX_BUCKETS.get(k);
        if (!list) {
          list = [];
          DYNAMIC_PREFIX_BUCKETS.set(k, list);
        }
        list.push({ order: ri, run });
      }
    }
  }

  function translateDynamicRules(trimmed, text) {
    const tokM = /^[A-Za-z]+|^\d/.exec(trimmed);
    const bucketKey = tokM ? (tokM[0].charCodeAt(0) <= 57 ? '__digit__' : tokM[0].toLowerCase()) : '__other__';
    const bucket = DYNAMIC_PREFIX_BUCKETS.get(bucketKey);
    let bi = 0;
    let wi = 0;
    const bLen = bucket ? bucket.length : 0;
    const wLen = DYNAMIC_WILDCARD_RULES.length;
    while (bi < bLen || wi < wLen) {
      const rule = (wi >= wLen || (bi < bLen && bucket[bi].order < DYNAMIC_WILDCARD_RULES[wi].order))
        ? bucket[bi++]
        : DYNAMIC_WILDCARD_RULES[wi++];
      const matched = rule.run(trimmed, text);
      if (matched !== undefined) return matched;
    }
    return null;
  }

  function translateString(text) {
    if (!text || typeof text !== 'string') return text;
    const trimmed = text.trim();
    if (!trimmed) return text;

    // 极速短路：完全不含英文字母的字符串直接返回
    if (!/[a-zA-Z]/.test(trimmed)) {
      return text;
    }

    // 1. O(1) FIFO 缓存命中
    if (stringCache.has(trimmed)) {
      return replaceTrimmed(text, trimmed, stringCache.get(trimmed));
    }
    if (trimmed.length > MAX_INLINE_MISS_LEN && trimmed.length <= MAX_LONG_MISS_LEN && longMissCache.has(longMissKey(trimmed))) {
      return text;
    }

    // 2. 精确区分全大写角标 "NEW"（译为 "新"）与常规按钮 "New"（译为 "新建"）
    if (trimmed === 'NEW') {
      const fixed = '新';
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    // 3. 前置精确词典查找（O(1)，彻底杜绝宽泛动态正则截胡已收录词典条目）
    if (Object.prototype.hasOwnProperty.call(dictionary, trimmed)) {
      const fixed = dictionary[trimmed];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    const normalizedSpace = trimmed.replace(/\s+/g, ' ');
    if (normalizedSpace !== trimmed && Object.prototype.hasOwnProperty.call(dictionary, normalizedSpace)) {
      const fixed = dictionary[normalizedSpace];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    if (Object.prototype.hasOwnProperty.call(SELF_HEAL_MAP, trimmed)) {
      const fixed = SELF_HEAL_MAP[trimmed];
      cacheSet(trimmed, fixed);
      return replaceTrimmed(text, trimmed, fixed);
    }

    // 4. 动态正则匹配管线（首词/特征分桶 + 严格顺序归并执行，命中统一写入 stringCache）
    const dynamicHit = translateDynamicRules(trimmed, text);
    if (dynamicHit !== null) return dynamicHit;
    // 5. 大小写不敏感词典查找与末尾标点剥离重拼（O(1)，命中写入 stringCache）
    const caseInsensitiveHit = lowerDictionary.get(trimmed.toLowerCase());
    if (caseInsensitiveHit !== undefined) {
      cacheSet(trimmed, caseInsensitiveHit);
      return replaceTrimmed(text, trimmed, caseInsensitiveHit);
    }

    let core = trimmed;
    let trailPunc = '';
    let matchPunc = '';

    const match = core.match(TRAIL_PUNC_REGEX);
    if (match) {
      matchPunc = match[0];
      core = core.slice(0, -matchPunc.length).trim();
      if (matchPunc === '.') trailPunc = '。';
      else if (matchPunc === '?') trailPunc = '？';
      else if (matchPunc === '!') trailPunc = '！';
      else if (matchPunc === ':') trailPunc = '：';
      else trailPunc = matchPunc;
    }

    if (core) {
      const coreTranslated = Object.prototype.hasOwnProperty.call(dictionary, core)
        ? dictionary[core]
        : lowerDictionary.get(core.toLowerCase());
      if (coreTranslated !== undefined && coreTranslated !== '') {
        const fixed = coreTranslated + trailPunc;
        cacheSet(trimmed, fixed);
        return replaceTrimmed(text, trimmed, fixed);
      }
    }

    // 6. coreWords 短词组合回退（严格 <= 3 词且 100% 英文单词命中守卫，彻底消灭半中半英夹生词）
    if (!core || /[\u4e00-\u9fa5]/.test(core) || /[-_\\/.]/.test(core)) {
      cacheMiss(trimmed);
      return text;
    }

    const words = core.split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 3) {
      cacheMiss(trimmed);
      return text;
    }

    let replacedAny = false;
    const translatedTokens = [];
    for (let i = 0; i < words.length; i++) {
      const tok = words[i];
      if (!/[a-zA-Z]/.test(tok)) {
        translatedTokens.push(tok);
        continue;
      }
      if (!/^[a-zA-Z]+$/.test(tok)) {
        // 含数字或特殊符号的混合词（如 24m, 11h, 1mo）若未精确收录，立即放弃拼凑保持英文原样
        const exactTok = Object.prototype.hasOwnProperty.call(dictionary, tok)
          ? dictionary[tok]
          : lowerDictionary.get(tok.toLowerCase());
        if (exactTok === undefined) {
          cacheMiss(trimmed);
          return text;
        }
        if (exactTok !== tok) replacedAny = true;
        translatedTokens.push(exactTok);
        continue;
      }
      const lw = tok.toLowerCase();
      // 独立纯小写 "log" 避免在未识别正文容器中误译为“日志”，多词组合（如 Error Log）仍正常生效
      if (words.length === 1 && tok === 'log') {
        cacheMiss(trimmed);
        return text;
      }
      let wordCn;
      if (Object.prototype.hasOwnProperty.call(coreWords, lw)) {
        wordCn = coreWords[lw];
      } else if (Object.prototype.hasOwnProperty.call(dictionary, tok)) {
        wordCn = dictionary[tok];
      } else {
        wordCn = lowerDictionary.get(lw);
      }
      if (wordCn === undefined) {
        // 存在任何一个未知英文单词，立即放弃分词拼凑并返回干净原文
        cacheMiss(trimmed);
        return text;
      }
      if (wordCn !== tok) replacedAny = true;
      translatedTokens.push(wordCn);
    }

    if (!replacedAny) {
      cacheMiss(trimmed);
      return text;
    }

    let finalTranslated = translatedTokens.join(' ')
      .replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1')
      .replace(/^Ran\s*命令$/i, '已运行命令')
      .replace(/^Running\s*命令$/i, '正在运行命令')
      .replace(/^Run\s*命令$/i, '运行命令')
      .replace(/Advanced\s*设置/gi, '高级设置')
      .replace(/继承\s*Global/gi, '继承全局');

    if (matchPunc) {
      finalTranslated += trailPunc;
    }
    cacheSet(trimmed, finalTranslated);
    return replaceTrimmed(text, trimmed, finalTranslated);
  }

  // 精确匹配代码编辑器、语法高亮及内置终端（xterm）容器类名
  const codeClassPattern = /(?:^|[\s_-])(monaco-editor|editor-instance|hljs|shiki|prism|codemirror|line-content|gutter|codeblock|code-block|code-line|view-line|xterm|xterm-rows|xterm-screen|xterm-accessibility)(?:$|[\s_-])/i;

  // 提及菜单 (@ Mentions) 分类白名单：放行汉化，同时保持斜杠命令 (/boost 等) 与代码文件名严格跳过
  const MENTION_CATEGORIES = new Set([
    'Rules', '规则',
    'Conversation', '对话',
    'PDF Document', 'PDF 文档',
    'MCP Resource', 'MCP 资源',
    'Browser Page', '浏览器页面',
    'Browser Text', '浏览器文本',
    'Directory', '目录',
    'Git Commit', 'Git 提交',
    'Git Diff', 'Git 差异'
  ]);

  const SWARM_PROTECTED_CLASSES = [
    'msg-body', 'mention', 'msg-author', 'o2-mauth', 'chip-name', 'o2-wchip',
    'hv-nm', 'ov-who', 'o2-runt', 'o2-runsum', 'o2-runnote', 'o2-donem',
    'o2-mnow', 'o2-mrole', 'o2-rcap', 'o2-tvcap', 'o2-thg', 'o2-sttxt',
    'swarm-title', 'sys-text'
  ];

  function findSwarmTitleElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.classList && cur.classList.contains('swarm-title')) {
        return cur;
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  function isUntitledSwarmTitle(el) {
    const txt = readShortTextNoReflow(el, 32).trim();
    return txt === 'Untitled swarm' || txt === '未命名 Swarm';
  }

  function isSwarmProtectedElement(el) {
    if (!el) return false;
    if (el.classList) {
      if (el.classList.contains('swarm-title')) {
        return !isUntitledSwarmTitle(el);
      }
      for (let i = 0; i < SWARM_PROTECTED_CLASSES.length; i++) {
        if (el.classList.contains(SWARM_PROTECTED_CLASSES[i])) return true;
      }
    }
    const tag = (el.tagName || '').toUpperCase();
    if ((tag === 'B' || tag === 'P') && el.parentElement && el.parentElement.classList && el.parentElement.classList.contains('o2-goal')) {
      return true;
    }
    return false;
  }

  const CODE_OR_LITERAL_TAGS = new Set([
    'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'MJX-CONTAINER'
  ]);
  const UI_MARKDOWN_CHROME_TESTIDS = new Set([
    'toast-notification', 'nux-card'
  ]);
  const PROTECTED_MARKDOWN_TESTIDS = new Set([
    'markdown-code-block-preview', 'automation-instructions-markdown'
  ]);

  function hasAncestorTestId(el, allowedSet) {
    let cur = el;
    while (cur && cur !== document.body) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid && allowedSet.has(tid)) return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function hasAttr(el, name) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (typeof el.hasAttribute === 'function') return el.hasAttribute(name);
    const val = el.getAttribute ? el.getAttribute(name) : null;
    return val !== null && val !== undefined;
  }

  // 代码块和代码行可以只带属性名，空字符串也表示标记存在。
  function hasCodeMarker(el) {
    return hasAttr(el, 'data-language') || hasAttr(el, 'data-code') ||
      hasAttr(el, 'data-line') || hasAttr(el, 'data-line-number');
  }

  function isProtectedMarkdownElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = el.getAttribute ? el.getAttribute('data-testid') : null;
    if (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) {
      return true;
    }
    if (hasAttr(el, 'data-markdown-root')) {
      return !hasAncestorTestId(el, UI_MARKDOWN_CHROME_TESTIDS);
    }
    return false;
  }

  // 受保护区强校验缓存（记录 { anchor, terminal }，命中时 O(1) 校验锚点依然受保护且包含当前节点，彻底杜绝 React 复用节点导致的永久缓存毒化）
  const skipTrueCache = new WeakMap();
  // 仅在单次同步扫描/批处理周期内有效的跳过结果与祖先上下文记忆化（扫描结束即销毁，杜绝跨 tick React 复用 DOM 导致的缓存毒化）
  let syncPassDepth = 0;
  let syncPassFalseCache = null;
  let syncPassSkipCache = null;
  let syncPassAncCache = null;
  let syncPassNonComposerSelfCache = null;
  let syncPassNonComposerTreeCache = null;

  function beginSyncPass() {
    if (syncPassDepth === 0) {
      syncPassFalseCache = new WeakMap();
      syncPassSkipCache = new WeakMap();
      syncPassAncCache = new WeakMap();
      syncPassNonComposerSelfCache = new WeakMap();
      syncPassNonComposerTreeCache = new WeakMap();
    }
    syncPassDepth++;
  }

  function endSyncPass() {
    if (syncPassDepth > 0) {
      syncPassDepth--;
      if (syncPassDepth === 0) {
        syncPassFalseCache = null;
        syncPassSkipCache = null;
        syncPassAncCache = null;
        syncPassNonComposerSelfCache = null;
        syncPassNonComposerTreeCache = null;
      }
    }
  }

  // 左侧项目栏系统内置分组白名单：官方 B3c 组件（project-header / button[data-project-card="true"]）
  // 除渲染真实用户项目外，还会复用于按状态（status-*）、按环境（location-*）、独立对话（standalone）及 Unknown Project；
  // 放行这些系统分组标题正常汉化，真实用户项目卡片与用户自定义分组（convgroup:*）则严格跳过。
  const SYSTEM_SIDEBAR_DROP_IDS = new Set([
    'all',
    'main-section-header',
    'pinned',
    'section-coordinator',
    'section-team-agents',
    'standalone'
  ]);
  const SYSTEM_PROJECT_HEADER_LABELS = new Set([
    'this computer', '本机', '此计算机', '这台电脑',
    'remote', '远程',
    'blocked', '已阻止',
    'needs input', '需要输入',
    'in progress', '进行中',
    'running', '运行中',
    'unread', '未读',
    'idle', '空闲',
    'standalone', '独立',
    'unknown project', '未知项目'
  ]);

  function isProjectHeaderElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    return (
      el.getAttribute('data-testid') === 'project-header' ||
      ((el.tagName || '').toUpperCase() === 'BUTTON' && el.getAttribute('data-project-card') === 'true')
    );
  }

  function findProjectHeaderElement(node) {
    let cur = node;
    while (cur && cur !== document.body) {
      if (isProjectHeaderElement(cur)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function isSystemGroupProjectHeader(headerEl) {
    if (!headerEl || headerEl.nodeType !== Node.ELEMENT_NODE || !headerEl.getAttribute) return false;
    let hasExplicitDropId = false;
    let cur = headerEl;
    while (cur && cur !== document.body) {
      const dropId = cur.getAttribute && cur.getAttribute('data-sidebar-section-drop-id');
      if (dropId) {
        if (
          SYSTEM_SIDEBAR_DROP_IDS.has(dropId) ||
          dropId.startsWith('status-') ||
          dropId.startsWith('location-')
        ) {
          return true;
        }
        hasExplicitDropId = true;
        break;
      }
      cur = cur.parentElement;
    }
    // 仅读取剥离图标后的纯文本（真实浏览器中零回流，避免 .google-symbols ligature 污染系统标题识别）
    const rawLabel = (
      headerEl.getAttribute('data-project-label') ||
      readElementLabelWithoutIcons(headerEl)
    ).trim().toLowerCase();
    if (rawLabel === 'unknown project' || rawLabel === '未知项目') {
      return true;
    }
    if (
      !hasExplicitDropId &&
      headerEl.getAttribute('data-project-icon') === 'custom' &&
      SYSTEM_PROJECT_HEADER_LABELS.has(rawLabel)
    ) {
      return true;
    }
    return false;
  }

  function isUserProjectHeader(el) {
    return isProjectHeaderElement(el) && !isSystemGroupProjectHeader(el);
  }

  const PROJECT_HEADER_MACHINE_WHITELIST = new Set([
    'this computer', 'this machine', 'local', 'cloud', 'remote',
    '本机', '本地', '云端', '远程', '此计算机', '这台电脑'
  ]);

  function isSystemProjectHeaderMachine(machineEl) {
    if (!machineEl || machineEl.nodeType !== Node.ELEMENT_NODE) return false;
    const raw = readElementTextNoReflow(machineEl).replace(/^[\s·•]+/, '').trim().toLowerCase();
    return Boolean(raw) && PROJECT_HEADER_MACHINE_WHITELIST.has(raw);
  }

  const SETTINGS_PROJECT_SECTION_HEADERS = new Set([
    'projects', '项目',
    'workspaces', '工作区'
  ]);
  const PROJECT_PLACEHOLDER_LABELS = new Set([
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const BREADCRUMB_PLACEHOLDER_LABELS = new Set([
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区',
    'new project', '新建项目',
    'new workspace', '新建工作区'
  ]);
  const PROJECT_SELECTOR_TRIGGER_FALLBACK_PLACEHOLDERS = new Set([
    'select project', '选择项目',
    'select workspace', '选择工作区',
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const PROJECT_SELECTOR_TRIGGER_ALL_PLACEHOLDERS = new Set([
    'select project', '选择项目',
    'select workspace', '选择工作区',
    'no project', '无项目',
    'no workspace', '无工作区',
    'new workspace', '新建工作区',
    'unknown project', '未知项目',
    'unknown workspace', '未知工作区'
  ]);
  const PROJECT_SELECTOR_ITEM_TESTIDS = new Set([
    'project-selector-item',
    'project-selector-clone-remote-item',
    'project-selector-clone-local-item',
    'project-selector-github-repo-item',
    'ssh-host-project-item'
  ]);
  const EDIT_PROJECT_NAME_ARIA_RE = /^(?:Edit\s+(?:project|workspace)\s+name|(?:编辑|修改)\s*(?:项目|工作区)\s*名称?)$/i;
  const PROJECT_BREADCRUMB_ARIA_RE = /^(?:(?:Project|Workspace)\s*:\s*|(?:项目|工作区)\s*[:：]\s*)/i;

  function getPreviousElementSibling(el) {
    if (!el) return null;
    if (el.previousElementSibling !== undefined) return el.previousElementSibling;
    const parent = el.parentElement;
    if (!parent || !parent.childNodes) return null;
    const idx = Array.prototype.indexOf.call(parent.childNodes, el);
    for (let i = idx - 1; i >= 0; i--) {
      if (parent.childNodes[i] && parent.childNodes[i].nodeType === Node.ELEMENT_NODE) {
        return parent.childNodes[i];
      }
    }
    return null;
  }

  function getNextElementSibling(el) {
    if (!el) return null;
    if (el.nextElementSibling !== undefined) return el.nextElementSibling;
    const parent = el.parentElement;
    if (!parent || !parent.childNodes) return null;
    const idx = Array.prototype.indexOf.call(parent.childNodes, el);
    if (idx < 0) return null;
    for (let i = idx + 1; i < parent.childNodes.length; i++) {
      if (parent.childNodes[i] && parent.childNodes[i].nodeType === Node.ELEMENT_NODE) {
        return parent.childNodes[i];
      }
    }
    return null;
  }

  function isProjectGlyphIconNode(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (hasAttr(el, 'data-project-glyph')) {
      return true;
    }
    // 对话悬浮卡片（b6 组件）：<span class="shrink-0 flex items-center"><svg|span.google-symbols data-project-glyph="folder|cloud"/></span>
    // 不依赖 textContent 为空，兼容 Ew 图标回退为 google-symbols 字体 ligature（如 "folder"/"cloud"）
    if ((el.tagName || '').toUpperCase() === 'SPAN' && el.childNodes && el.childNodes.length > 0) {
      let hasGlyphChild = false;
      for (let i = 0; i < el.childNodes.length; i++) {
        const ch = el.childNodes[i];
        if (!ch) continue;
        if (ch.nodeType === Node.TEXT_NODE) {
          if ((ch.nodeValue || '').trim()) return false;
        } else if (ch.nodeType === Node.ELEMENT_NODE) {
          if (hasAttr(ch, 'data-project-glyph')) {
            hasGlyphChild = true;
          } else {
            return false;
          }
        }
      }
      if (hasGlyphChild) return true;
    }
    return false;
  }

  function readElementTextNoReflow(el) {
    if (!el) return '';
    if (typeof el.textContent === 'string') return el.textContent;
    return el.innerText || '';
  }

  const SHORT_TEXT_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'MATH']);

  // 有界短文本读取：最多访问 24 个元素或收集 48 个字符即早退，跳过 SVG/STYLE/SCRIPT 子树并在跨元素拼接时保留空白分隔
  function readShortTextNoReflow(el, maxLen = 48) {
    if (!el) return '';
    if (!el.childNodes || el.childNodes.length === 0) {
      return readElementTextNoReflow(el);
    }
    let acc = '';
    let prevTextParent = null;
    const stack = [el];
    let visited = 0;
    while (stack.length > 0) {
      const cur = stack.pop();
      if (!cur) continue;
      if (cur.nodeType === Node.TEXT_NODE) {
        const raw = cur.nodeValue;
        if (raw) {
          const normalized = acc.length === 0 ? raw.replace(/^\s+/, '') : raw;
          if (normalized) {
            if (
              acc.length > 0 &&
              cur.parentElement !== prevTextParent &&
              !/\s$/.test(acc) &&
              !/^\s/.test(normalized)
            ) {
              acc += ' ';
            }
            acc += normalized;
            prevTextParent = cur.parentElement || null;
            if (acc.length > maxLen) return acc;
          }
        }
      } else if (cur.nodeType === Node.ELEMENT_NODE && cur.childNodes) {
        const tag = (cur.tagName || '').toUpperCase();
        if (cur !== el && SHORT_TEXT_SKIP_TAGS.has(tag)) continue;
        if (++visited > 24) return acc + '\uFFFF';
        for (let i = cur.childNodes.length - 1; i >= 0; i--) {
          stack.push(cur.childNodes[i]);
        }
      }
    }
    return acc;
  }

  function isProjectGlyphLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    // 保护回退为 google-symbols 字体图标的 [data-project-glyph] 与图标 [data-project-icon] 节点自身（避免 ligature 如 "folder"/"cloud" 被译为汉字破坏图标）
    if (hasAttr(cur, 'data-project-glyph')) {
      return true;
    }
    if (
      !isProjectHeaderElement(cur) &&
      hasAttr(cur, 'data-project-icon') &&
      cur.classList &&
      (cur.classList.contains('google-symbols') || cur.classList.contains('material-symbols-outlined'))
    ) {
      return true;
    }
    if ((cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    if (!isProjectGlyphIconNode(prev)) return false;
    const rawLabel = readElementTextNoReflow(cur).trim().toLowerCase();
    return !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 对话悬浮卡片 / 侧边栏对话副标题 / 搜索结果中紧随 [data-project-glyph] 的项目名 <span>
  function isProjectGlyphLabelElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isProjectGlyphLabelSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isSettingsSectionHeading(el, allowedTitles) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    let headingEl = null;
    if ((el.tagName || '').toUpperCase() === 'H2') {
      headingEl = el;
    } else if (el.childNodes) {
      // 仅检查直接子节点 <h2>，避免 querySelector 误穿透任意无关大容器内部
      for (let i = 0; i < el.childNodes.length; i++) {
        const ch = el.childNodes[i];
        if (ch && ch.nodeType === Node.ELEMENT_NODE && (ch.tagName || '').toUpperCase() === 'H2') {
          headingEl = ch;
          break;
        }
      }
    }
    if (!headingEl) return false;
    const text = readElementTextNoReflow(headingEl).trim().toLowerCase();
    return allowedTitles.has(text);
  }

  function isSettingsNavButton(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    if ((el.tagName || '').toUpperCase() !== 'BUTTON') return false;
    return (el.getAttribute('data-testid') || '').startsWith('settings-nav-item-');
  }

  // 判定单个 settings-nav-item-* 按钮是否属于 Projects / Workspaces 分组：
  // 1) 兼容窄屏设置列表（sXb）：无 settings-sidebar 容器，<h2>Workspaces</h2> 与多个 settings-nav-item-* 同级平铺
  // 2) 兼容桌面设置侧栏（settings-sidebar）：保留顶部 Settings 下官方 Developer、Show All、Not in Project 及底部 Provide Feedback 正常汉化
  function isSettingsProjectNavButton(navBtn) {
    if (!isSettingsNavButton(navBtn)) return false;
    const rawLabel = readElementLabelWithoutIcons(navBtn).trim().toLowerCase();
    if (PROJECT_PLACEHOLDER_LABELS.has(rawLabel)) return false;

    // 窄屏平铺模式：向前仅跨越同类 settings-nav-item-* 按钮，遇到 <h2> 容器即判定，遇其他隔断元素立即停止
    let flatPrev = getPreviousElementSibling(navBtn);
    while (flatPrev && isSettingsNavButton(flatPrev)) {
      flatPrev = getPreviousElementSibling(flatPrev);
    }
    if (isSettingsSectionHeading(flatPrev, SETTINGS_PROJECT_SECTION_HEADERS)) {
      return true;
    }

    // 桌面端侧边栏模式：先定位外层 settings-sidebar（优先原生 closest），再最多上溯 4 层检查紧邻前兄弟是否为 Projects/Workspaces 标题
    const sidebar = navBtn.closest
      ? navBtn.closest('[data-testid="settings-sidebar"]')
      : (function findSettingsSidebar(node) {
          let c = node;
          while (c && c !== document.body) {
            if (c.nodeType === Node.ELEMENT_NODE && c.getAttribute && c.getAttribute('data-testid') === 'settings-sidebar') {
              return c;
            }
            c = c.parentElement;
          }
          return null;
        })(navBtn);
    if (!sidebar) return false;

    let listNode = navBtn.parentElement;
    let depth = 0;
    while (listNode && listNode !== sidebar && depth < 4) {
      const prev = getPreviousElementSibling(listNode);
      if (isSettingsSectionHeading(prev, SETTINGS_PROJECT_SECTION_HEADERS)) {
        return true;
      }
      listNode = listNode.parentElement;
      depth++;
    }
    return false;
  }

  // O(1) 常数深度查找最近 settings-nav-item-* 按钮（最多 4 层），彻底避免全页面节点爬树到 document.body
  function isSettingsProjectNavItem(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (isSettingsNavButton(cur)) {
        return isSettingsProjectNavButton(cur);
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isSettingsProjectTitleSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const next = getNextElementSibling(cur);
    if (!next || (next.tagName || '').toUpperCase() !== 'BUTTON' || !next.getAttribute) {
      return false;
    }
    const aria = (next.getAttribute('aria-label') || '').trim();
    if (!EDIT_PROJECT_NAME_ARIA_RE.test(aria)) return false;
    const rawLabel = readElementTextNoReflow(cur).trim().toLowerCase();
    return !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 设置页右侧项目详情大标题（紧邻 aria-label="Edit project name" / "Edit workspace name" 编辑按钮）
  function isSettingsProjectTitleElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isSettingsProjectTitleSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isProjectBreadcrumbSegmentSelf(seg) {
    if (!seg || seg.nodeType !== Node.ELEMENT_NODE || !seg.getAttribute) return false;
    if (seg.getAttribute('data-testid') !== 'breadcrumb-segment') return false;
    const aria = (seg.getAttribute('aria-label') || '').trim();
    if (!PROJECT_BREADCRUMB_ARIA_RE.test(aria)) return false;
    const rawLabel = readElementLabelWithoutIcons(seg).trim().toLowerCase();
    return !BREADCRUMB_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 对话顶部面包屑中的项目名段（优先原生 closest 快速剪枝，兼容无 closest 环境最多上溯 5 层）
  function isProjectBreadcrumbSegment(el) {
    if (!el) return false;
    if (el.closest) {
      const seg = el.closest('[data-testid="breadcrumb-segment"]');
      return seg ? isProjectBreadcrumbSegmentSelf(seg) : false;
    }
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 5) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute && cur.getAttribute('data-testid') === 'breadcrumb-segment') {
        return isProjectBreadcrumbSegmentSelf(cur);
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isFontIconElement(el) {
    return Boolean(
      el &&
      el.nodeType === Node.ELEMENT_NODE &&
      el.classList &&
      (el.classList.contains('google-symbols') || el.classList.contains('material-symbols-outlined'))
    );
  }

  function isIconOrBadgeElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'MATH') {
      return true;
    }
    if (
      hasAttr(el, 'data-project-icon') ||
      hasAttr(el, 'data-project-glyph') ||
      hasAttr(el, 'data-icon')
    ) {
      return true;
    }
    if (el.getAttribute) {
      const tid = el.getAttribute('data-testid');
      if (tid === 'menu-item-check' || tid === 'project-selector-trigger-badge' || tid === 'project-selector-item-badge') {
        return true;
      }
    }
    if (el.classList && (el.classList.contains('google-symbols') || el.classList.contains('material-symbols-outlined'))) {
      return true;
    }
    return false;
  }

  function hasDescendantProjectIcon(rootEl) {
    if (!rootEl || !rootEl.childNodes) return false;
    const stack = [rootEl];
    let visited = 0;
    while (stack.length > 0 && visited < 16) {
      const cur = stack.pop();
      if (!cur || cur.nodeType !== Node.ELEMENT_NODE) continue;
      visited++;
      if (cur !== rootEl && hasAttr(cur, 'data-project-icon')) return true;
      if (cur.childNodes) {
        for (let i = cur.childNodes.length - 1; i >= 0; i--) {
          if (cur.childNodes[i] && cur.childNodes[i].nodeType === Node.ELEMENT_NODE) {
            stack.push(cur.childNodes[i]);
          }
        }
      }
    }
    return false;
  }

  function readElementLabelWithoutIcons(rootEl) {
    if (!rootEl) return '';
    if (!rootEl.childNodes || rootEl.childNodes.length === 0) {
      return readElementTextNoReflow(rootEl);
    }
    let acc = '';
    const stack = [rootEl];
    let visited = 0;
    while (stack.length > 0 && visited < 24) {
      const cur = stack.pop();
      if (!cur) continue;
      if (cur.nodeType === Node.TEXT_NODE) {
        if (cur.nodeValue) acc += cur.nodeValue;
      } else if (cur.nodeType === Node.ELEMENT_NODE) {
        if (cur !== rootEl && isIconOrBadgeElement(cur)) continue;
        visited++;
        if (cur.childNodes) {
          for (let i = cur.childNodes.length - 1; i >= 0; i--) {
            stack.push(cur.childNodes[i]);
          }
        }
      }
    }
    return acc;
  }

  function isProjectSelectorTriggerSelf(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    if (el.getAttribute('data-testid') !== 'project-selector-trigger') return false;
    const rawLabel = readElementLabelWithoutIcons(el).trim().toLowerCase();
    if (!rawLabel) return false;
    if (hasDescendantProjectIcon(el)) {
      return !PROJECT_SELECTOR_TRIGGER_FALLBACK_PLACEHOLDERS.has(rawLabel);
    }
    return !PROJECT_SELECTOR_TRIGGER_ALL_PLACEHOLDERS.has(rawLabel);
  }

  function findProjectSelectorItemAncestor(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid && PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
          return { item: cur, testId: tid, depth };
        }
        // 绝不误伤下拉项右侧悬停设置按钮（如 Project Settings）
        if ((cur.tagName || '').toUpperCase() === 'BUTTON' && tid === 'project-selector-item-settings') {
          return null;
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  function hasDirectButtonOrCheckChild(el) {
    if (!el || !el.childNodes) return false;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (!ch || ch.nodeType !== Node.ELEMENT_NODE) continue;
      if ((ch.tagName || '').toUpperCase() === 'BUTTON') return true;
      if (ch.getAttribute && ch.getAttribute('data-testid') === 'menu-item-check') return true;
    }
    return false;
  }

  function isMultiRowFlexColContainer(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.classList && el.classList.contains('flex-col')) return true;
    if (!el.childNodes) return false;
    let spanChildren = 0;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (ch && ch.nodeType === Node.ELEMENT_NODE && (ch.tagName || '').toUpperCase() === 'SPAN') {
        spanChildren++;
        if (spanChildren >= 2) return true;
      }
    }
    return false;
  }

  // 项目选择器下拉列表项与克隆子菜单项中的项目名 <span>：
  // 精准保护项目名与 title，同时保留右侧设置按钮（Project Settings）与克隆副标题（Clone locally / Open in Remote / Cloning locally…）正常汉化
  function isProjectSelectorItemLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    if (isIconOrBadgeElement(cur)) return false;
    if (cur.classList && cur.classList.contains('ml-auto')) return false;
    const info = findProjectSelectorItemAncestor(cur.parentElement);
    if (!info) return false;

    if (info.testId === 'project-selector-item') {
      if (info.depth !== 0 || hasDirectButtonOrCheckChild(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }

    // project-selector-clone-remote-item / project-selector-clone-local-item
    if (info.depth === 0) {
      if (hasDirectButtonOrCheckChild(cur) || isMultiRowFlexColContainer(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    if (info.depth === 1) {
      const parent = cur.parentElement;
      if (!parent || (parent.classList && parent.classList.contains('ml-auto'))) return false;
      if (getPreviousElementSibling(cur)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    if (info.depth === 2) {
      const slot = cur.parentElement;
      const container = slot && slot.parentElement;
      if (!slot || !container || (container.classList && container.classList.contains('ml-auto'))) return false;
      if (getPreviousElementSibling(slot)) return false;
      const rawLabel = readElementLabelWithoutIcons(cur).trim().toLowerCase();
      return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
    }
    return false;
  }

  function isProjectSelectorItemLabelElement(el) {
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 3) {
      if (isProjectSelectorItemLabelSelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function isConversationProjectMenuItemSelf(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.getAttribute) return false;
    const tid = el.getAttribute('data-testid') || '';
    if (!tid.startsWith('conversation-project-')) return false;
    const rawLabel = readElementLabelWithoutIcons(el).trim().toLowerCase();
    return Boolean(rawLabel) && !PROJECT_PLACEHOLDER_LABELS.has(rawLabel);
  }

  // 单次有界上溯（最多 6 层）合并判定项目选择器触发器、下拉列表项与移动对话项目菜单，避免在普通长对话节点上重复三次爬树
  function isProtectedSelectorOrMenuProjectElement(el) {
    let cur = el;
    let depth = 0;
    let hitSettingsBtn = false;
    while (cur && cur !== document.body && depth < 6) {
      if (cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute) {
        const tid = cur.getAttribute('data-testid');
        if (tid) {
          if (depth < 4 && tid === 'project-selector-trigger') {
            return isProjectSelectorTriggerSelf(cur);
          }
          if (depth < 4 && tid.startsWith('conversation-project-')) {
            return isConversationProjectMenuItemSelf(cur);
          }
          if ((cur.tagName || '').toUpperCase() === 'BUTTON' && tid === 'project-selector-item-settings') {
            hitSettingsBtn = true;
          }
          if (!hitSettingsBtn && PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
            return isProjectSelectorItemLabelElement(el);
          }
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  const FILE_PATH_BREADCRUMB_NAV_LABELS = new Set([
    'file path breadcrumbs',
    '文件路径面包屑',
    '文件路径面包屑导航'
  ]);
  const FOLDER_SVG_PATH_PREFIXES = [
    'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H391.92l80,80H787.69',
    'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H362q14.46,0 27.81,5.62'
  ];
  const DESCRIPTION_SVG_PATH_PREFIX = 'M330-250H630v-60H330v60Zm0-160H630v-60H330v60ZM252.31-100';
  const REMOTE_OR_FILE_URI_RE = /^(?:file|vscode-remote):\/\//i;
  const ABS_FS_PATH_RE = /^(?:\/|[a-zA-Z]:[\\/]|\\\\)/;
  const BRAIN_ARTIFACT_URI_RE = /\/(?:jetski|antigravity)(?:-[^/]+)?\/brain\/(?!.*\/(?:scratch|\.system_generated|\.tempmediaStorage|browser_sandbox|\.git|\.jj)(?:\/|$))/i;

  function getFirstElementChild(el) {
    if (!el) return null;
    if (el.firstElementChild !== undefined) return el.firstElementChild;
    if (!el.childNodes) return null;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (ch && ch.nodeType === Node.ELEMENT_NODE) return ch;
    }
    return null;
  }

  function getOnlyElementChild(el) {
    if (!el || !el.childNodes) return null;
    let found = null;
    for (let i = 0; i < el.childNodes.length; i++) {
      const ch = el.childNodes[i];
      if (!ch) continue;
      if (ch.nodeType === Node.TEXT_NODE) {
        if ((ch.nodeValue || '').trim()) return null;
      } else if (ch.nodeType === Node.ELEMENT_NODE) {
        if (found) return null;
        found = ch;
      }
    }
    return found;
  }

  function getMaterialFileOrFolderSvgKind(el, requireStroke1, requireSize16) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'SVG') {
      return null;
    }
    if (requireStroke1 && (!el.classList || !el.classList.contains('stroke-1'))) {
      return null;
    }
    if (requireSize16 && (!el.getAttribute || el.getAttribute('width') !== '16' || el.getAttribute('height') !== '16')) {
      return null;
    }
    const pathEl = getOnlyElementChild(el);
    if (!pathEl || (pathEl.tagName || '').toUpperCase() !== 'PATH' || !pathEl.getAttribute) {
      return null;
    }
    const d = pathEl.getAttribute('d') || '';
    for (let i = 0; i < FOLDER_SVG_PATH_PREFIXES.length; i++) {
      if (d.startsWith(FOLDER_SVG_PATH_PREFIXES[i])) return 'folder';
    }
    if (d.startsWith(DESCRIPTION_SVG_PATH_PREFIX)) return 'description';
    return null;
  }

  function isJJThemedImgDiv(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!el.classList || !el.classList.contains('flex') || !el.classList.contains('shrink-0')) {
      return false;
    }
    const img = getOnlyElementChild(el);
    if (!img || (img.tagName || '').toUpperCase() !== 'IMG' || !img.getAttribute) {
      return false;
    }
    const src = img.getAttribute('src') || '';
    if (!src) return false;
    const isKnownGoogleIpynb = src.includes('googlesymbols/ipy_notebook/');
    const isDefaultSymbols = src.includes('/symbols-icons/');
    const hasDraggableFalse = (el.getAttribute && el.getAttribute('draggable') === 'false') || img.getAttribute('draggable') === 'false';
    if (!hasDraggableFalse && !isDefaultSymbols && !isKnownGoogleIpynb) {
      return false;
    }
    const has16x16 = img.getAttribute('width') === '16' && img.getAttribute('height') === '16';
    return has16x16 || isDefaultSymbols || isKnownGoogleIpynb;
  }

  function isJJFileIconElement(el) {
    return isJJThemedImgDiv(el) || getMaterialFileOrFolderSvgKind(el, true, true) !== null;
  }

  function isAzBareFileImg(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'IMG' || !el.getAttribute) {
      return false;
    }
    return el.getAttribute('draggable') === 'false' && el.getAttribute('alt') === '';
  }

  function isNtbTruncatedPathDiv(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    return Boolean(
      (el.classList && el.classList.contains('overflow-hidden') && el.classList.contains('whitespace-nowrap')) ||
      (el.style && el.style.direction === 'rtl')
    );
  }

  // 1) 文件树节点名称（Vbd：侧栏文件树、吸顶目录行、面包屑选择器弹窗）：仅跳过紧邻 file-tree-node-icon 后的 .whitespace-nowrap.truncate <div>
  function isFileTreeNodeLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('whitespace-nowrap') || !cur.classList.contains('truncate')) {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    return Boolean(prev && prev.getAttribute && prev.getAttribute('data-testid') === 'file-tree-node-icon');
  }

  // 2) 目录视图（npd directoryView）条目名称：紧随 <div class="shrink-0 h-4 w-4 ..."><JJ/></div> 后的 .whitespace-nowrap.truncate <div>
  function isDirectoryViewItemLabelSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('whitespace-nowrap') || !cur.classList.contains('truncate')) {
      return false;
    }
    const prev = getPreviousElementSibling(cur);
    if (!prev || !prev.classList || !prev.classList.contains('shrink-0') || !prev.classList.contains('h-4') || !prev.classList.contains('w-4')) {
      return false;
    }
    return isJJFileIconElement(getOnlyElementChild(prev));
  }

  function isFilePathBreadcrumbNav(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || (el.tagName || '').toUpperCase() !== 'NAV' || !el.getAttribute) {
      return false;
    }
    const aria = (el.getAttribute('aria-label') || '').trim().toLowerCase();
    return FILE_PATH_BREADCRUMB_NAV_LABELS.has(aria);
  }

  // 3) 文件路径面包屑段（dcd/ccd：<nav aria-label="File path breadcrumbs"> 内带 data-uri 的段容器）
  function isFilePathBreadcrumbSegmentSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || !hasAttr(cur, 'data-uri')) {
      return false;
    }
    let anc = cur.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < 4) {
      if (isFilePathBreadcrumbNav(anc)) return true;
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  // 4) FileTitle（E2）中的真实文件名与相对目录路径（<Ntb>）：严格区分 <JJ> 与 <AZ>/dA(stroke-[1.5])，放行 Fcd 产物 overrideLabel；无 data-file-uri 的裸 file-title-name 同样保护
  function isFileTitlePathOrNameSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }
    const tag = (cur.tagName || '').toUpperCase();
    if (!cur.parentElement || !hasAttr(cur.parentElement, 'data-file-uri')) {
      return tag === 'SPAN' && Boolean(cur.getAttribute && cur.getAttribute('data-testid') === 'file-title-name');
    }
    if (tag === 'DIV') {
      if (!isNtbTruncatedPathDiv(cur)) return false;
      const prev = getPreviousElementSibling(cur);
      return Boolean(prev && prev.getAttribute && prev.getAttribute('data-testid') === 'file-title-name');
    }
    if (tag === 'SPAN' && cur.getAttribute && cur.getAttribute('data-testid') === 'file-title-name') {
      return isJJFileIconElement(getPreviousElementSibling(cur));
    }
    return false;
  }

  // 5) 侧栏顶部标签页（wtd/Gsd）：仅保护 file__ / directory__ 前缀标签按钮，放行 overview/fileExplorer/review/terminal/artifact__
  function isFileOrDirectoryTabButtonSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'BUTTON' || !cur.getAttribute) {
      return false;
    }
    const tabId = cur.getAttribute('data-tab-id') || '';
    return tabId.startsWith('file__') || tabId.startsWith('directory__');
  }

  // 6) 回滚确认弹窗文件列表（xhd .group/file-summary）：仅跳过 <JJ> 旁第一个文件名 <span>，保留 Create/Delete/Modified 与 View Diff 汉化
  function isRevertFileSummaryNameSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'SPAN') {
      return false;
    }
    const parent = cur.parentElement;
    if (
      !parent ||
      (parent.tagName || '').toUpperCase() !== 'SPAN' ||
      !parent.classList ||
      !parent.classList.contains('flex') ||
      !parent.classList.contains('items-baseline')
    ) {
      return false;
    }
    if (getFirstElementChild(parent) !== cur) return false;
    if (!isJJFileIconElement(getPreviousElementSibling(parent))) return false;
    const row = parent.parentElement && parent.parentElement.parentElement;
    return Boolean(row && row.classList && row.classList.contains('group/file-summary'));
  }

  // 7) FastPick（GNc）中的文件搜索（cNc/$Lc）与文件夹选择器（TNc）：严格区分 XLc 产物（<MB><svg>）与 $Mc 命令
  function isFastPickFileOrFolderContentSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || (cur.tagName || '').toUpperCase() !== 'DIV') {
      return false;
    }
    if (!cur.classList || !cur.classList.contains('flex-col')) return false;
    const itemEl = cur.parentElement && cur.parentElement.parentElement;
    if (!itemEl || !itemEl.getAttribute) return false;
    const tid = itemEl.getAttribute('data-testid') || '';
    if (!tid.startsWith('fastpick-item-')) return false;
    const itemId = itemEl.getAttribute('data-item-id') || '';
    const prevIcon = getPreviousElementSibling(cur);
    if (!prevIcon) return false;
    if (REMOTE_OR_FILE_URI_RE.test(itemId) && isAzBareFileImg(prevIcon)) {
      return true;
    }
    if (ABS_FS_PATH_RE.test(itemId) && getMaterialFileOrFolderSvgKind(prevIcon, false, true) !== null) {
      return true;
    }
    return false;
  }

  function extractInlinePillIconElement(pillEl) {
    const first = getFirstElementChild(pillEl);
    if (!first || (first.tagName || '').toUpperCase() !== 'SPAN') return null;
    const direct = getOnlyElementChild(first);
    if (direct) {
      if (isJJThemedImgDiv(direct) || getMaterialFileOrFolderSvgKind(direct, true, true) !== null) {
        return direct;
      }
      if ((direct.tagName || '').toUpperCase() === 'SPAN') {
        const nested = getOnlyElementChild(direct);
        if (nested) return nested;
      }
    }
    const innerIconSpan = getFirstElementChild(first);
    if (
      innerIconSpan &&
      (innerIconSpan.tagName || '').toUpperCase() === 'SPAN' &&
      innerIconSpan.classList &&
      innerIconSpan.classList.contains('inline-block')
    ) {
      return getOnlyElementChild(innerIconSpan);
    }
    return null;
  }

  // 8) 行内文件/目录胶囊（UK/ixb）：保护本地文件与目录胶囊，放行 brain 产物（Implementation Plan）与 Task Log/外链
  function isLocalFileOrDirectoryInlinePillSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE || !hasAttr(cur, 'data-uri') || !cur.getAttribute) {
      return false;
    }
    if (cur.getAttribute('data-quotable-inline') !== 'true') return false;
    const uri = (cur.getAttribute('data-uri') || '').trim();
    if (!uri || /^https?:\/\//i.test(uri)) return false;
    const iconEl = extractInlinePillIconElement(cur);
    if (!iconEl) return false;
    if (isJJThemedImgDiv(iconEl)) return true;
    const svgKind = getMaterialFileOrFolderSvgKind(iconEl, true, true);
    if (svgKind === 'folder') return true;
    if (svgKind === 'description') return !BRAIN_ARTIFACT_URI_RE.test(uri);
    return false;
  }

  // 9) 工作区信任弹窗目录列表（VKc）
  function isWorkspaceTrustFolderSelf(cur) {
    return Boolean(cur && cur.nodeType === Node.ELEMENT_NODE && cur.getAttribute && cur.getAttribute('data-testid') === 'workspace-trust-folder');
  }

  // 10) 终端当前工作目录与动态程序标题（v2.38 terminal-cwd-*、running-row <Ntb>、v2.39 bottom-terminal-panel-* / aux-terminal-row-* / .agy-aux-tab-title）
  const TERMINAL_FALLBACK_TITLE_RE = /^(?:Terminal(?:\s*\(\d+\))?|终端(?:\s*[（(]\d+[）)])?)$/;
  const WORKTREE_LABEL_WHITELIST = new Set([
    'local', '本地',
    'new worktree', '新建工作树', '新工作树',
    'unknown worktree', '未知工作树'
  ]);
  const FORK_PARENT_PREFIXES = new Set(['Forked from', '派生自', '分叉自', '分支来源']);
  const FORK_PARENT_WHITELIST = new Set([
    'original conversation', '原对话', '原始对话',
    'deleted conversation', '已删除的对话'
  ]);
  const V239_PROTECTED_USER_TESTIDS = new Set([
    'comment-card-text',
    'pill-comment-anchor-text',
    'conversation-group-header',
    'branch-option',
    'branch-pill-label',
    'branch-repo-label',
    'jj-previous-worktree-option',
    'diff-view-mode-detail',
    'agent-remote-session-search-result',
    'mobile-deployment-name'
  ]);
  const MODEL_SELECTOR_LABEL_WHITELIST = new Set([
    'default (gemini pro)', '默认（gemini pro）'
  ]);
  const COORDINATOR_LABEL_WHITELIST = new Set([
    'coordinator', '协调器'
  ]);
  const QUEUED_PLACEHOLDER_RE = /^(?:Empty message|空消息|\d+\s+(?:comments?|条?评论)|Rewind(?:\s+to\s+before\b.*)?|回退.*)$/i;

  function readDirectSingleText(el) {
    if (!el || !el.childNodes || el.childNodes.length !== 1) return '';
    const first = el.childNodes[0];
    return first && first.nodeType === Node.TEXT_NODE ? (first.nodeValue || '') : '';
  }

  const BUILTIN_AUX_TAB_NAMES = new Set([
    'files', '文件', 'review', '审核', 'overview', '概览', 'changes', '变更',
    'browser', '浏览器', 'preview', '预览', 'computer', '桌面控制', 'swarm',
    'artifacts', '产物', 'console', '控制台', 'output', '输出', 'problems', '问题',
    'new tab', '新标签页', 'side question', '侧边提问', 'virtual file viewer', '虚拟文件查看器'
  ]);

  function isTerminalCwdSelf(cur, preTid, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid) {
      if (tid.startsWith('terminal-cwd-')) {
        return true;
      }
      if (
        tid.startsWith('bottom-terminal-panel-row-') ||
        tid === 'bottom-terminal-panel-active-shell' ||
        tid.startsWith('aux-terminal-row-')
      ) {
        const txt = readElementLabelWithoutIcons(cur).trim();
        return Boolean(txt) && !TERMINAL_FALLBACK_TITLE_RE.test(txt);
      }
    }
    if (cur.classList && cur.classList.contains('agy-aux-tab-title')) {
      const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
      if (!txt || TERMINAL_FALLBACK_TITLE_RE.test(txt)) return false;
      return !BUILTIN_AUX_TAB_NAMES.has(txt.toLowerCase());
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_RUNNING_ROW) !== 0) && isNtbTruncatedPathDiv(cur)) {
      const row = cur.parentElement && cur.parentElement.parentElement;
      return Boolean(row && row.getAttribute && row.getAttribute('data-testid') === 'running-row');
    }
    return false;
  }

  // 11) v2.39.0 新增用户内容防误译（HTML 产物评论卡片与划词锚点、自定义会话分组、分支/工作树、Fork 原对话标题、Diff 对应轮次原始提问、远程搜索高亮片段）
  function isProtectedV239UserContentSelf(cur, preTid, preTag) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid) {
      if (V239_PROTECTED_USER_TESTIDS.has(tid)) {
        return true;
      }
      if (tid === 'jj-worktree-selector-label') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !WORKTREE_LABEL_WHITELIST.has(txt);
      }
    }
    // 仅对直接紧邻单文本标题节点（DIV / BUTTON）零开销直读 firstChild.nodeValue，严禁在热路径调用 textContent
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    if (tag === 'DIV' || tag === 'BUTTON') {
      const prev = getPreviousElementSibling(cur);
      if (prev && prev.nodeType === Node.ELEMENT_NODE) {
        const prevTxt = readDirectSingleText(prev).trim();
        if (prevTxt) {
          if (tag === 'DIV' && (prevTxt === 'For Turn' || prevTxt === '对应轮次' || prevTxt === '按轮次')) {
            return true;
          }
          // Fork 横幅 "Forked from" 紧邻的父对话标题按钮（放行通用占位文案）
          if (tag === 'BUTTON' && FORK_PARENT_PREFIXES.has(prevTxt)) {
            const btnTxt = readElementLabelWithoutIcons(cur).trim().toLowerCase();
            return Boolean(btnTxt) && !FORK_PARENT_WHITELIST.has(btnTxt);
          }
        }
      }
    }
    return false;
  }

  // 12) v2.40.0 新增用户内容与动态名称防误译（模型基名/自定义模型名、更新确认弹窗活跃对话标题、项目邀请名/身份、回退步骤摘要、拖拽/排队消息正文、协调器/侧栏智能体名称）
  function hasAncestorTestIdWithin(el, matcher, maxHops) {
    let anc = el && el.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < maxHops) {
      if (anc.getAttribute) {
        const atid = anc.getAttribute('data-testid') || '';
        if (atid && matcher(atid, anc)) return true;
      }
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  function hasAncestorAttrWithin(el, attrName, maxHops) {
    let anc = el && el.parentElement;
    let hop = 0;
    while (anc && anc !== document.body && hop < maxHops) {
      if (hasAttr(anc, attrName)) return true;
      anc = anc.parentElement;
      hop++;
    }
    return false;
  }

  // 单周期祖先特征位图（用于 O(1) 剪枝所有嵌套 hasAncestorTestIdWithin / closest 爬树，零行为变化）
  const ANC_BIT_UPDATE_MODAL = 1 << 0;
  const ANC_BIT_MODEL_CUSTOM = 1 << 1;
  const ANC_BIT_QUEUED_MSG = 1 << 2;
  const ANC_BIT_REWIND_STEP = 1 << 3;
  const ANC_BIT_PROJECT_INVITE = 1 << 4;
  const ANC_BIT_AGENTS_SHOW = 1 << 5;
  const ANC_BIT_AGENT_ROW = 1 << 6;
  const ANC_BIT_CONVO_ROW = 1 << 7;
  const ANC_BIT_CONNECTOR_ROW = 1 << 8;
  const ANC_BIT_AGENT_THREAD = 1 << 9;
  const ANC_BIT_PERM_CMD = 1 << 10;
  const ANC_BIT_MCP_STORE = 1 << 11;
  const ANC_BIT_MCP_SERVER = 1 << 12;
  const ANC_BIT_BREADCRUMB = 1 << 13;
  const ANC_BIT_PROJ_SELECTOR = 1 << 14;
  const ANC_BIT_FILE_URI = 1 << 15;
  const ANC_BIT_FILE_BREADCRUMB_NAV = 1 << 16;
  const ANC_BIT_RUNNING_ROW = 1 << 17;
  const ANC_BIT_FASTPICK = 1 << 18;
  const ANC_BIT_REVERT_SUMMARY = 1 << 19;
  const ANC_BIT_NO_PREVIEW = 1 << 20;

  function isProtectedV240UserContentSelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');

    if (tid) {
      // 1) 模型选择器模型基名（放行 "Default (Gemini Pro)" 等官方带括号说明项）与自定义模型名
      if (tid === 'model-selector-row-label-text') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !MODEL_SELECTOR_LABEL_WHITELIST.has(txt);
      }
      if (
        tid === 'model-selector-row-label' &&
        (ancMask === undefined || (ancMask & ANC_BIT_MODEL_CUSTOM) !== 0) &&
        hasAncestorTestIdWithin(cur, t => t === 'model-selector-custom-item', 2)
      ) {
        return true;
      }
      // 3) 协调器菜单显示项（放行兜底文案 "Coordinator"）
      if (tid === 'coordinators-show-item') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !COORDINATOR_LABEL_WHITELIST.has(txt);
      }
    }

    // 2) 更新确认弹窗中正在进行的对话标题列表 <ul><li>{g.title}</li></ul>（含 dH Modal 多层容器，实际深度 7 层）
    if (
      tag === 'LI' &&
      (ancMask === undefined || (ancMask & ANC_BIT_UPDATE_MODAL) !== 0) &&
      cur.parentElement &&
      (cur.parentElement.tagName || '').toUpperCase() === 'UL'
    ) {
      if (hasAncestorTestIdWithin(cur, t => t === 'update-confirm-modal', 10)) {
        return true;
      }
    }

    // 4) 排队消息剪裁容器与拖拽浮层正文（仅放行 Empty message / N comments / Rewind 与操作栏）
    if (hasAttr(cur, 'data-queued-text-clip')) {
      return true;
    }
    if (ancMask === undefined || (ancMask & ANC_BIT_QUEUED_MSG) !== 0) {
      if (tag === 'DIV' && cur.parentElement && cur.parentElement.getAttribute && cur.parentElement.getAttribute('data-testid') === 'queued-message-drag-overlay') {
        return !hasAttr(cur, 'data-no-drag') && tid !== 'queued-decorators';
      }
      if (
        tag === 'DIV' &&
        ((cur.classList && cur.classList.contains('line-clamp-2')) || (cur.getAttribute && cur.getAttribute('data-quotable') === 'true'))
      ) {
        if (hasAncestorAttrWithin(cur, 'data-queued-msg-id', 4) || hasAncestorTestIdWithin(cur, t => t === 'queued-message-drag-overlay', 3)) {
          return true;
        }
      }
      if (tag === 'SPAN' && cur.classList && cur.classList.contains('line-clamp-2')) {
        if (cur.parentElement && cur.parentElement.getAttribute && cur.parentElement.getAttribute('data-testid') === 'queued-message-drag-overlay') {
          const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
          return Boolean(txt) && !QUEUED_PLACEHOLDER_RE.test(txt);
        }
      }
    }

    if (
      tag === 'SPAN' &&
      cur.classList &&
      cur.classList.contains('truncate') &&
      (ancMask === undefined || (ancMask & (ANC_BIT_REWIND_STEP | ANC_BIT_PROJECT_INVITE | ANC_BIT_AGENTS_SHOW | ANC_BIT_AGENT_ROW)) !== 0)
    ) {
      // 5) 回退步骤中的用户消息摘要 <span class="truncate" title={a}>{a}</span>（同时保护其 title 属性）
      if ((ancMask === undefined || (ancMask & ANC_BIT_REWIND_STEP) !== 0) && hasAncestorTestIdWithin(cur, t => t === 'rewind-request-step', 4)) {
        const prev = getPreviousElementSibling(cur);
        const prevTxt = prev ? readDirectSingleText(prev).trim() : '';
        if (prevTxt === 'Rewind to before' || prevTxt === '回退至此前' || prevTxt === '回溯到以下消息之前：' || hasAttr(cur, 'title')) {
          return true;
        }
      }
      // 6) 项目邀请列表中的项目名（font-medium）与执行身份（font-mono），放行 Admin/Member 与 Invited by @
      if (
        (ancMask === undefined || (ancMask & ANC_BIT_PROJECT_INVITE) !== 0) &&
        (cur.classList.contains('font-medium') || cur.classList.contains('font-mono')) &&
        hasAncestorTestIdWithin(cur, t => t === 'project-invites-list' || t.startsWith('project-invite-row-'), 6)
      ) {
        return true;
      }
      // 7) 侧栏智能体菜单中的智能体名称与身份（放行同级 Non-admin 徽章）
      if ((ancMask === undefined || (ancMask & ANC_BIT_AGENTS_SHOW) !== 0) && hasAncestorTestIdWithin(cur, t => t === 'sidebar-agents-show-item', 4)) {
        return true;
      }
      // 8) 侧栏智能体行中的智能体名称（放行 provisioning-status / shared-icon / trailing / status-dot）
      if (
        (ancMask === undefined || (ancMask & ANC_BIT_AGENT_ROW) !== 0) &&
        tid !== 'sidebar-agent-row-provisioning-status' &&
        hasAncestorTestIdWithin(cur, t => t.startsWith('sidebar-agent-row-'), 5)
      ) {
        return true;
      }
    }

    return false;
  }

  // 13) v2.41.1 / v2.43.0 新增用户内容与动态名称防误译（侧栏智能体悬浮卡片/话题、上下文提供方悬浮卡片、协调器卡片、选中智能体芯片、侧边提问/子智能体/运行组标题、二进制无预览文件名、MCP 商店/自定义服务器/上下文胶囊、插件作者与视图标题、命令/URL/Webview/LSP/Frontmatter 等）
  const V241_PROTECTED_USER_TESTIDS = new Set([
    'sidebar-agent-hover-card-title',
    'sidebar-agent-hover-card-description',
    'context-provider-hover-card-link',
    'context-provider-hover-card-title',
    'context-provider-hover-card-description',
    'coordinator-card-title',
    'coordinator-card-latest-line',
    'coordinator-hover-card-description',
    'side-question-tab-header-name',
    'side-question-followup-user',
    'running-subagent-title',
    'running-group-title',
    'mcp-app-context-group-pill',
    'plugin-detail-footer-author',
    'plugins-nav-show-item',
    'automation-name',
    'doc-row-title',
    'webview-download-filename',
    'webview-prompt-message',
    'webview-prompt-origin',
    'external-link-confirm-uri',
    'builtin-browser-download-dir-value',
    'browser-url-display',
    'live-browser-tab-address',
    'live-browser-ime-preedit',
    'live-user-turn',
    'conversation-hover-card-machine-name',
    'credential-host-chips',
    'chat-credential-card-hosts',
    'lsp-hover-body',
    'lsp-hover-signature',
    'markdown-frontmatter',
    'chat-mention-chip',
    'feed-card-latest-reply',
    'computer-app-policy-path',
    'permission-upload-file-label',
    'permission-upload-file-path',
    'permission-upload-file-stem',
    'permission-upload-file-tail',
    'configure-branches-folder-label',
    'compact-media-caption',
    'rc-pairing-code',
    'custom-mcp-server-url-readonly'
  ]);
  // v2.43.0 深度用户内容容器（不限嵌套层级，完整保护 CSV/TSV 表格视口、PDF 可选文本层及行内产物评论引用/正文）
  const PROTECTED_CONTENT_CONTAINER_TESTIDS = new Set([
    'csv-scroll-viewport',
    'pdf-text-layer',
    'inline-artifact-comment-quote',
    'inline-artifact-comment-body'
  ]);
  const SETTINGS_FULLSCREEN_CRUMB_OWNERS = new Set([
    'project', 'projects', '项目',
    'workspace', 'workspaces', '工作区'
  ]);
  const USER_STEP_CARVED_OUT_TESTIDS = new Set([
    'queued-decorators',
    'user-message-actions',
    'inline-artifact-comment-header',
    'inline-artifact-comment-view-all'
  ]);
  function isBuiltinMarketplaceLabel(txt) {
    return txt === 'All marketplaces' ||
      txt === 'Built-in marketplace' ||
      txt === dictionary['All marketplaces'] ||
      txt === dictionary['Built-in marketplace'] ||
      txt === '所有扩展市场' ||
      txt === '内置扩展市场' ||
      txt === '所有插件市场' ||
      txt === '内置插件市场';
  }
  const SUBAGENT_LABEL_WHITELIST = new Set(['subagent', '子智能体']);
  const PLUGIN_VIEW_TITLE_WHITELIST = new Set(['apps', '应用']);
  const UNNAMED_MCP_SERVER_WHITELIST = new Set(['unnamed mcp server', '未命名的 mcp 服务器']);
  const NO_PREVIEW_FALLBACK_TESTIDS = new Set([
    'binary-file-no-preview',
    'artifact-no-preview',
    'artifact-pdf-fallback'
  ]);
  const MARKDOWN_CARVED_OUT_TESTIDS = new Set([
    'html-selection-add-to-chat',
    'html-selection-comment',
    'webview-picked-element-add-to-chat',
    'webview-picked-element-comment',
    'agent-embed-open-button',
    'code-block-preview-toggle',
    'markdown-table-menu',
    'markdown-table-expand',
    'markdown-table-modal-copy',
    'markdown-table-modal-close',
    'plugin-card-fallback',
    'chat-credential-card-action',
    'chat-credential-card-scope',
    'chat-automation-card-enable',
    'chat-automation-card-enabled',
    'chat-automation-card-open'
  ]);
  const MARKDOWN_CARVED_OUT_SELECTOR = Array.from(MARKDOWN_CARVED_OUT_TESTIDS)
    .map(id => '[data-testid="' + id + '"]')
    .join(', ');

  function isMcpStoreTrustBadgeSpan(el) {
    return Boolean(
      el &&
      el.nodeType === Node.ELEMENT_NODE &&
      (el.tagName || '').toUpperCase() === 'SPAN' &&
      el.classList &&
      el.classList.contains('text-muted-foreground') &&
      !el.classList.contains('font-medium')
    );
  }

  function isMcpStoreRowTitleSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (cur.tagName || '').toUpperCase();
    return Boolean(
      (tag === 'A' || tag === 'SPAN') &&
      cur.classList &&
      cur.classList.contains('font-medium') &&
      hasAncestorTestIdWithin(cur, t => t === 'mcp-store-row', 4)
    );
  }

  function isProtectedV241UserContentSelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');

    // 2.43：保护 MCP 上下文正文/浮层标题、自定义市场元数据与切换器、全屏设置项目/工作区面包屑、产物评论标题、命令目标环境名及行内音视频文件名。
    if (!tid && (tag === 'DIV' || tag === 'SPAN') && cur.classList) {
      const cls = cur.classList;
      if (tag === 'DIV' && cls.contains('min-w-0') && cls.contains('flex-1') &&
          cur.parentElement?.getAttribute?.('data-testid') === 'mcp-app-context-group-item') return true;
      if (tag === 'DIV' && cls.contains('border-b') &&
          cur.nextElementSibling?.firstElementChild?.getAttribute?.('data-testid') === 'mcp-app-context-group-item') return true;
      const name = cls.contains('truncate') && cls.contains('font-medium') && cls.contains('text-foreground');
      const description = tag === 'DIV' && cls.contains('text-sm') && cls.contains('text-secondary-foreground');
      if (name || description) {
        const box = cur.parentElement;
        const info = tag === 'SPAN' ? box?.parentElement : box;
        const row = info?.parentElement?.getAttribute?.('data-testid') || '';
        if (row === 'add-marketplace-preview' && tag === 'DIV') return true;
        if (row.startsWith('manage-marketplace-row-') && row !== 'manage-marketplace-row-default' &&
            (description || (tag === 'SPAN' && box.firstElementChild === cur))) return true;
      }
      if (tag === 'DIV' && cls.contains('truncate') && cls.contains('text-muted-foreground') &&
          cur.parentElement?.getAttribute?.('data-testid') === 'inline-video-player') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        if (txt && txt !== 'generated media' && txt !== '生成的媒体') return true;
      }
      if (tag === 'SPAN') {
        const parentTid = cur.parentElement?.getAttribute?.('data-testid') || '';
        const grandParentTid = cur.parentElement?.parentElement?.getAttribute?.('data-testid') || '';
        if (cls.contains('truncate')) {
          if (parentTid === 'inline-artifact-comment-header' || grandParentTid === 'inline-artifact-comment-header') return true;
          if (parentTid === 'run-command-target-badge') return true;
          if (grandParentTid === 'inline-audio-player' &&
              (cur.parentElement?.tagName || '').toUpperCase() === 'DIV') {
            const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
            if (txt && txt !== 'generated media' && txt !== '生成的媒体') return true;
          }
          if (parentTid === 'marketplace-switcher') {
            const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
            if (txt && !isBuiltinMarketplaceLabel(txt)) return true;
          }
          if (grandParentTid.startsWith('marketplace-switcher-option-') &&
              grandParentTid !== 'marketplace-switcher-option-default' &&
              grandParentTid !== 'marketplace-switcher-option-all') return true;
        }
        if (parentTid === 'settings-fullscreen-breadcrumbs' && !isFontIconElement(cur)) {
          const kids = cur.parentElement.childNodes || [];
          let firstCrumb = null;
          let crumbIndex = -1;
          for (let i = 0; i < kids.length; i++) {
            const ch = kids[i];
            if (!ch || ch.nodeType !== Node.ELEMENT_NODE) continue;
            if ((ch.tagName || '').toUpperCase() !== 'SPAN' || isFontIconElement(ch)) continue;
            crumbIndex++;
            if (crumbIndex === 0) firstCrumb = ch;
            if (ch === cur) break;
          }
          if (crumbIndex === 1 && firstCrumb) {
            const firstTxt = (readDirectSingleText(firstCrumb) || readElementLabelWithoutIcons(firstCrumb)).trim().toLowerCase();
            if (SETTINGS_FULLSCREEN_CRUMB_OWNERS.has(firstTxt)) {
              const selfTxt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
              if (selfTxt && !PROJECT_PLACEHOLDER_LABELS.has(selfTxt)) return true;
            }
          }
        }
      }
    }

    // 删除确认首段的 strong 是用户命名的服务器或技能。下方不可撤销警告也用 strong。
    if (tag === 'STRONG' && !tid) {
      const line = cur.parentElement;
      const modal = line?.parentElement;
      const id = modal?.getAttribute?.('data-testid');
      if ((id === 'delete-mcp-modal' || id === 'delete-skill-modal') &&
          modal.firstElementChild === line && line.classList?.contains('text-secondary-foreground') &&
          line.firstElementChild === cur && line.lastElementChild === cur && readDirectSingleText(cur)) return true;
    }

    // 自动化详情的可编辑标题没有列表中的 automation-name，紧邻编辑标题按钮。
    if (tag === 'SPAN' && !tid && cur.classList?.contains('inline-block') &&
        cur.classList.contains('truncate') && cur.classList.contains('text-foreground') &&
        (cur.classList.contains('text-xl') || cur.classList.contains('text-3xl'))) {
      const title = cur.parentElement;
      const bar = title?.parentElement;
      const detail = bar?.parentElement?.parentElement;
      const edit = cur.nextElementSibling;
      if (detail?.getAttribute?.('data-testid') === 'sidecar-detail' && hasAttr(detail, 'data-sidecar-id') &&
          bar.classList?.contains('justify-between') && title.classList?.contains('h-9') &&
          title.firstElementChild === cur && edit?.tagName === 'BUTTON' &&
          hasAttr(edit, 'aria-label') && readDirectSingleText(cur)) return true;
    }

    if (tid) {
      if (V241_PROTECTED_USER_TESTIDS.has(tid)) {
        return true;
      }
      if (tid === 'coordinator-hover-card-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !COORDINATOR_LABEL_WHITELIST.has(txt);
      }
      if (tid === 'subagent-tab-header-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !SUBAGENT_LABEL_WHITELIST.has(txt);
      }
      if (tid === 'plugin-view-title-bar-title' || tid === 'mobile-plugin-view-title') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
        return Boolean(txt) && !PLUGIN_VIEW_TITLE_WHITELIST.has(txt);
      }
      if (tid === 'ssh-config-file-name') {
        const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim();
        return Boolean(txt) && !/(?:\(default\)|（默认）)$/i.test(txt);
      }
    }

    // 输入框连接器的名称来自配置，只保护标题，让相邻状态和工具数正常翻译。
    if (
      tag === 'DIV' &&
      (ancMask === undefined || (ancMask & ANC_BIT_CONNECTOR_ROW) !== 0) &&
      cur.classList &&
      cur.classList.contains('truncate') &&
      cur.classList.contains('text-foreground') &&
      hasAncestorTestIdWithin(cur, t => t === 'composer-connector-row', 4)
    ) {
      return true;
    }

    // MCP 商店行：保护服务器标题 a.font-medium / span.font-medium（其内嵌 by Google / by Organization 徽章在 shouldSkipNode 与 translateNode 放行）
    if ((ancMask === undefined || (ancMask & ANC_BIT_MCP_STORE) !== 0) && isMcpStoreRowTitleSelf(cur)) {
      return true;
    }

    if (tag !== 'SPAN') return false;

    const cls = cur.classList;
    // 对话行复用可编辑标题。只放行客户端为无标题对话生成的占位文字。
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_CONVO_ROW) !== 0) &&
      cls &&
      cls.contains('inline-block') &&
      cls.contains('truncate') &&
      cls.contains('text-left') &&
      hasAncestorTestIdWithin(cur, t => t === 'conversation-row-sidebar', 8)
    ) {
      return readDirectSingleText(cur).trim() !== 'Untitled Conversation';
    }
    // 选中智能体芯片：保护 aria-hidden="true" 显示名，放行 sr-only 无障碍标签
    if (
      hasAttr(cur, 'aria-hidden') &&
      cur.getAttribute &&
      cur.getAttribute('aria-hidden') === 'true' &&
      cur.parentElement &&
      cur.parentElement.getAttribute &&
      cur.parentElement.getAttribute('data-testid') === 'selected-agent-chip'
    ) {
      return true;
    }
    // 侧栏智能体话题行：保护 span.truncate 话题标题，放行尾部徽章与图标
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_AGENT_THREAD) !== 0) &&
      cls &&
      cls.contains('truncate') &&
      (
        hasAncestorTestIdWithin(cur, t => t.startsWith('sidebar-agent-thread-'), 5) ||
        hasAncestorAttrWithin(cur, 'data-sidebar-agent-thread-id', 5)
      )
    ) {
      return true;
    }
    // 权限触发命令：保护内嵌 span.font-mono 原始命令文本（父容器 Command: 前缀仍正常汉化）
    if (
      (ancMask === undefined || (ancMask & ANC_BIT_PERM_CMD) !== 0) &&
      cls &&
      cls.contains('font-mono') &&
      hasAncestorTestIdWithin(cur, t => t === 'permission-trigger-command', 3)
    ) {
      return true;
    }
    // 无预览二进制/Office/PDF 回退卡片（cyd）：仅保护内层 div > span 裸文件名，放行顶层提示消息、Download 与 -reveal 按钮
    if (
      !tid &&
      (ancMask === undefined || (ancMask & ANC_BIT_NO_PREVIEW) !== 0) &&
      cur.parentElement &&
      (cur.parentElement.tagName || '').toUpperCase() === 'DIV' &&
      cur.parentElement.parentElement &&
      cur.parentElement.parentElement.getAttribute &&
      NO_PREVIEW_FALLBACK_TESTIDS.has(cur.parentElement.parentElement.getAttribute('data-testid') || '')
    ) {
      return true;
    }
    // 自定义 MCP 服务器行：先检查类名再上溯祖先，杜绝对全页普通 <span> 的无效爬树
    if (
      cls &&
      (ancMask === undefined || (ancMask & ANC_BIT_MCP_SERVER) !== 0)
    ) {
      const isNameCandidate = cls.contains('font-medium');
      const isCmdCandidate = !isNameCandidate && cls.contains('text-muted-foreground') && cls.contains('truncate');
      if (
        (isNameCandidate || isCmdCandidate) &&
        hasAncestorTestIdWithin(cur, t => t === 'mcp-server-row' || t.startsWith('user-mcp-server-'), 5)
      ) {
        if (isNameCandidate) {
          const txt = (readDirectSingleText(cur) || readElementLabelWithoutIcons(cur)).trim().toLowerCase();
          return Boolean(txt) && !UNNAMED_MCP_SERVER_WHITELIST.has(txt);
        }
        return true;
      }
    }
    return false;
  }

  const MARKDOWN_CARVED_OUT_BLOCKERS = new Set([
    'markdown-code-block-preview',
    'automation-instructions-markdown',
    'chat-credential-card-hosts',
    'user-message-content',
    'csv-scroll-viewport',
    'pdf-text-layer',
    'inline-artifact-comment-quote',
    'inline-artifact-comment-body'
  ]);

  function isMarkdownCarveOutBlockerEl(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (
      CODE_OR_LITERAL_TAGS.has(tag) ||
      tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
      tag === 'INPUT' || tag === 'TEXTAREA' ||
      isFontIconElement(el)
    ) {
      return true;
    }
    const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
    return Boolean(tid && MARKDOWN_CARVED_OUT_BLOCKERS.has(tid));
  }

  function findMarkdownCarvedOutAncestor(el) {
    let cur = el;
    let hop = 0;
    let hit = null;
    while (cur && cur !== document.body && hop < 6) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        if (isMarkdownCarveOutBlockerEl(cur)) {
          return null;
        }
        const tid = cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '';
        if (tid && MARKDOWN_CARVED_OUT_TESTIDS.has(tid)) {
          hit = cur;
          break;
        }
        if (hasAttr(cur, 'data-markdown-root')) {
          return null;
        }
      }
      cur = cur.parentElement;
      hop++;
    }
    if (!hit) return null;
    // 二次向上校验至 [data-markdown-root]（最多 14 层），阻断嵌套在 markdown-code-block-preview / <pre> / <code> 等受保护区内的伪造或嵌套放行控件
    let anc = hit.parentElement;
    let ancHop = 0;
    while (anc && anc !== document.body && ancHop < 14) {
      if (anc.nodeType === Node.ELEMENT_NODE) {
        if (isMarkdownCarveOutBlockerEl(anc)) {
          return null;
        }
        if (hasAttr(anc, 'data-markdown-root')) {
          break;
        }
      }
      anc = anc.parentElement;
      ancHop++;
    }
    return hit;
  }

  function hasAncestorMarkdownRoot(el) {
    let cur = el;
    let hop = 0;
    while (cur && cur !== document.body && hop < 14) {
      if (isProtectedMarkdownElement(cur)) return true;
      cur = cur.parentElement;
      hop++;
    }
    return false;
  }

  function isProtectedFileOrDirectorySelf(cur, preTid, preTag, ancMask) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const tid = preTid !== undefined ? preTid : (cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '');
    if (tid === 'workspace-trust-folder') return true;
    if (tag === 'DIV' && cur.classList && cur.classList.contains('whitespace-nowrap') && cur.classList.contains('truncate')) {
      if (isFileTreeNodeLabelSelf(cur) || isDirectoryViewItemLabelSelf(cur)) return true;
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_FILE_BREADCRUMB_NAV) !== 0) && isFilePathBreadcrumbSegmentSelf(cur)) {
      return true;
    }
    if ((ancMask === undefined || (ancMask & ANC_BIT_FILE_URI) !== 0 || tid === 'file-title-name') && isFileTitlePathOrNameSelf(cur)) {
      return true;
    }
    if (tag === 'BUTTON' && isFileOrDirectoryTabButtonSelf(cur)) return true;
    if (tag === 'SPAN' && (ancMask === undefined || (ancMask & ANC_BIT_REVERT_SUMMARY) !== 0) && isRevertFileSummaryNameSelf(cur)) {
      return true;
    }
    if (tag === 'DIV' && (ancMask === undefined || (ancMask & ANC_BIT_FASTPICK) !== 0) && isFastPickFileOrFolderContentSelf(cur)) {
      return true;
    }
    if (hasAttr(cur, 'data-quotable-inline') && isLocalFileOrDirectoryInlinePillSelf(cur)) {
      return true;
    }
    return (
      isTerminalCwdSelf(cur, tid, ancMask) ||
      isProtectedV239UserContentSelf(cur, tid, tag) ||
      isProtectedV240UserContentSelf(cur, tid, tag, ancMask) ||
      isProtectedV241UserContentSelf(cur, tid, tag, ancMask)
    );
  }

  function isProtectedFileOrDirectoryElement(el) {
    // MCP 商店标题内嵌的信任来源徽章（by Google / by Organization）放行，不因外层 a/span.font-medium 被连带跳过
    if (isMcpStoreTrustBadgeSpan(el) && el.parentElement && isMcpStoreRowTitleSelf(el.parentElement)) {
      return false;
    }
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 7) {
      if (isProtectedFileOrDirectorySelf(cur)) return true;
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  // 仅判断当前元素自身（供 isNonComposerProtectedSelf 在外层祖先遍历中 O(1) 调用，避免 O(D^2) 嵌套爬树）
  function isProtectedProjectNameSelf(el, preTid, preTag, ancMask) {
    const tag = preTag !== undefined ? preTag : (el && el.tagName ? el.tagName.toUpperCase() : '');
    const tid = preTid !== undefined ? preTid : (el && el.getAttribute ? (el.getAttribute('data-testid') || '') : '');
    if (isProjectGlyphLabelSelf(el)) return true;
    if (tag === 'BUTTON' && tid.startsWith('settings-nav-item-') && isSettingsProjectNavButton(el)) return true;
    if (tag === 'SPAN' && isSettingsProjectTitleSelf(el)) return true;
    if ((ancMask === undefined || (ancMask & ANC_BIT_BREADCRUMB) !== 0) && isProjectBreadcrumbSegmentSelf(el)) return true;
    if (ancMask === undefined || (ancMask & ANC_BIT_PROJ_SELECTOR) !== 0) {
      if (
        isProjectSelectorTriggerSelf(el) ||
        isProjectSelectorItemLabelSelf(el) ||
        isConversationProjectMenuItemSelf(el)
      ) {
        return true;
      }
    }
    return false;
  }

  function isProtectedProjectNameElement(el) {
    return (
      isProjectGlyphLabelElement(el) ||
      isSettingsProjectNavItem(el) ||
      isSettingsProjectTitleElement(el) ||
      isProjectBreadcrumbSegment(el) ||
      isProtectedSelectorOrMenuProjectElement(el)
    );
  }

  // 零 CSS 引擎开销查找直接子级思考过程触发按钮（替代每次 querySelector(':scope > ...')）
  function findDirectThinkingTriggerChild(parent) {
    if (!parent || parent === document.body || parent === document.documentElement || !parent.childNodes || parent.childNodes.length < 2) return null;
    const pTid = parent.getAttribute ? (parent.getAttribute('data-testid') || '') : '';
    if (pTid === 'agent-response' || pTid === 'conversation-view') return null;
    const kids = parent.childNodes;
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (
        ch &&
        ch.nodeType === Node.ELEMENT_NODE &&
        (ch.tagName || '').toUpperCase() === 'BUTTON' &&
        ch.getAttribute &&
        ch.getAttribute('data-testid') === 'thinking-collapsible-trigger'
      ) {
        return ch;
      }
    }
    return null;
  }

  // 统一受保护元素自身判定（供 shouldSkipNode 主循环、isActionPill/isQuoteOrBtwBubble 与缓存强校验共享，彻底消除保护列表漂移）
  function isProtectedElementSelf(cur, parentDirectTrigger, preTid, preTag, preIsMarkdown) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    const curTag = preTag !== undefined ? preTag : (cur.tagName || '').toUpperCase();
    const isMd = preIsMarkdown !== undefined ? preIsMarkdown : isProtectedMarkdownElement(cur);
    if (CODE_OR_LITERAL_TAGS.has(curTag) || curTag === 'SCRIPT' || curTag === 'STYLE' || curTag === 'NOSCRIPT' || curTag === 'INPUT' || curTag === 'TEXTAREA' || isFontIconElement(cur) || isMd || isSwarmProtectedElement(cur)) {
      return true;
    }
    if (cur.isContentEditable) return true;
    if (cur.classList && (
      cur.classList.contains('cursor-edit') ||
      cur.classList.contains('thought-content') ||
      cur.classList.contains('thinking-content') ||
      cur.classList.contains('thought-box') ||
      cur.classList.contains('katex') ||
      cur.classList.contains('katex-display') ||
      cur.classList.contains('katex-html') ||
      cur.classList.contains('mjx-container') ||
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('cursor-text') ||
      cur.classList.contains('monaco-editor') ||
      cur.classList.contains('editor-instance') ||
      cur.classList.contains('input-area') ||
      cur.classList.contains('chat-input')
    )) {
      return true;
    }
    if (cur.getAttribute) {
      const tid = preTid !== undefined ? preTid : (cur.getAttribute('data-testid') || '');
      if (tid === 'user-message-content' || (tid && PROTECTED_CONTENT_CONTAINER_TESTIDS.has(tid))) return true;
      const role = cur.getAttribute('role');
      if (role === 'textbox' || role === 'code') return true;
      if (
        cur.getAttribute('contenteditable') === 'true' ||
        cur.getAttribute('data-lexical-editor') === 'true' ||
        hasCodeMarker(cur)
      ) {
        return true;
      }
    }
    if (cur.className && typeof cur.className === 'string') {
      const lowerClass = cur.className.toLowerCase();
      if (
        lowerClass.includes('code-line') ||
        lowerClass.includes('view-line') ||
        codeClassPattern.test(cur.className)
      ) {
        return true;
      }
    }
    const trigger = parentDirectTrigger !== undefined
      ? parentDirectTrigger
      : findDirectThinkingTriggerChild(cur.parentElement);
    if (trigger && cur !== trigger && (!trigger.contains || !trigger.contains(cur))) {
      return true;
    }
    return false;
  }

  // 终结型受保护容器（绝不包含 queued-decorators / user-message-actions / thinking-collapsible-trigger，可在 shouldSkipNode 顶部直接 O(1) 放行短路）
  function isTerminalProtectedSelf(cur) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    if (cur.classList && (
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('input-area') ||
      cur.classList.contains('chat-input')
    )) {
      return false;
    }
    return true;
  }

  function isSameOrDescendantOf(el, anc) {
    if (!el || !anc) return false;
    if (el === anc) return true;
    if (typeof anc.contains === 'function') {
      return anc.contains(el);
    }
    let cur = el.parentElement;
    let steps = 0;
    while (cur && steps < 32) {
      if (cur === anc) return true;
      cur = cur.parentElement;
      steps++;
    }
    return false;
  }

  const SKIP_TAGS_SET = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'CODE', 'PRE', 'INPUT', 'TEXTAREA'
  ]);

  const EMPTY_ANC_CTX = Object.freeze({
    projectHeader: null,
    projectHeaderOffline: false,
    projectHeaderMachine: null,
    menuOptionLabel: null,
    thinkingTrigger: null,
    userActionDecorator: null,
    inUserMsgContent: false,
    inUiMarkdownChrome: false,
    inMarkdown: false,
    swarmTitleEl: null,
    swarmTitleDepth: 0,
    protectedAnchor: null,
    directThinkingTrigger: undefined,
    ancMask: 0,
    projGlyphDepth: -1,
    settingsNavProjDepth: -1,
    settingsTitleDepth: -1,
    fileDirDepth: -1
  });

  function computeOwnAncBits(el, tid, tag) {
    let bits = 0;
    if (tid) {
      if (tid === 'update-confirm-modal') bits |= ANC_BIT_UPDATE_MODAL;
      else if (tid === 'model-selector-custom-item') bits |= ANC_BIT_MODEL_CUSTOM;
      else if (tid === 'queued-message-drag-overlay') bits |= ANC_BIT_QUEUED_MSG;
      else if (tid === 'rewind-request-step') bits |= ANC_BIT_REWIND_STEP;
      else if (tid === 'project-invites-list' || tid.startsWith('project-invite-row-')) bits |= ANC_BIT_PROJECT_INVITE;
      else if (tid === 'sidebar-agents-show-item') bits |= ANC_BIT_AGENTS_SHOW;
      else if (tid.startsWith('sidebar-agent-row-')) bits |= ANC_BIT_AGENT_ROW;
      else if (tid === 'conversation-row-sidebar') bits |= ANC_BIT_CONVO_ROW;
      else if (tid === 'composer-connector-row') bits |= ANC_BIT_CONNECTOR_ROW;
      else if (tid.startsWith('sidebar-agent-thread-')) bits |= ANC_BIT_AGENT_THREAD;
      else if (tid === 'permission-trigger-command') bits |= ANC_BIT_PERM_CMD;
      else if (tid === 'mcp-store-row') bits |= ANC_BIT_MCP_STORE;
      else if (tid === 'mcp-server-row' || tid.startsWith('user-mcp-server-')) bits |= ANC_BIT_MCP_SERVER;
      else if (tid === 'breadcrumb-segment') bits |= ANC_BIT_BREADCRUMB;
      else if (tid === 'running-row') bits |= ANC_BIT_RUNNING_ROW;
      else if (tid.startsWith('fastpick-item-')) bits |= ANC_BIT_FASTPICK;
      else if (NO_PREVIEW_FALLBACK_TESTIDS.has(tid)) bits |= ANC_BIT_NO_PREVIEW;
      if (tid === 'project-selector-trigger' || tid.startsWith('conversation-project-') || PROJECT_SELECTOR_ITEM_TESTIDS.has(tid)) {
        bits |= ANC_BIT_PROJ_SELECTOR;
      }
    }
    if (tag === 'NAV' && isFilePathBreadcrumbNav(el)) bits |= ANC_BIT_FILE_BREADCRUMB_NAV;
    if (el.classList && el.classList.contains('group/file-summary')) bits |= ANC_BIT_REVERT_SUMMARY;
    if (hasAttr(el, 'data-file-uri')) bits |= ANC_BIT_FILE_URI;
    if (hasAttr(el, 'data-queued-msg-id')) bits |= ANC_BIT_QUEUED_MSG;
    if (hasAttr(el, 'data-sidebar-agent-thread-id')) bits |= ANC_BIT_AGENT_THREAD;
    return bits;
  }

  function getPassAncContext(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || el === document.body || el === document.documentElement) {
      return EMPTY_ANC_CTX;
    }
    const existing = syncPassAncCache.get(el);
    if (existing) return existing;

    const p = el.parentElement;
    const pCtx = (p && p !== document.body && p !== document.documentElement)
      ? getPassAncContext(p)
      : EMPTY_ANC_CTX;

    const tag = (el.tagName || '').toUpperCase();
    const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
    const pAncMask = pCtx.ancMask;
    const ancMask = pAncMask | computeOwnAncBits(el, tid, tag);

    const projectHeader = (tid === 'project-header' || (tag === 'BUTTON' && el.getAttribute && el.getAttribute('data-project-card') === 'true'))
      ? el
      : pCtx.projectHeader;
    const projectHeaderOffline = tid === 'project-header-offline' || pCtx.projectHeaderOffline;
    const projectHeaderMachine = tid === 'project-header-machine' ? el : pCtx.projectHeaderMachine;
    const menuOptionLabel = tid === 'menu-option-label' ? el : pCtx.menuOptionLabel;
    const thinkingTrigger = (tag === 'BUTTON' && tid === 'thinking-collapsible-trigger') ? el : pCtx.thinkingTrigger;
    const userActionDecorator = (tid && USER_STEP_CARVED_OUT_TESTIDS.has(tid)) ? el : pCtx.userActionDecorator;
    const inUserMsgContent = tid === 'user-message-content' || pCtx.inUserMsgContent;

    const inUiMarkdownChrome = Boolean(pCtx.inUiMarkdownChrome || (tid && UI_MARKDOWN_CHROME_TESTIDS.has(tid)));
    const isSelfMarkdown = Boolean(
      (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) ||
      (hasAttr(el, 'data-markdown-root') && !inUiMarkdownChrome)
    );
    const inMarkdown = pCtx.inMarkdown || isSelfMarkdown;

    let swarmTitleEl = null;
    let swarmTitleDepth = 0;
    if (el.classList && el.classList.contains('swarm-title')) {
      swarmTitleEl = el;
      swarmTitleDepth = 1;
    } else if (pCtx.swarmTitleDepth > 0 && pCtx.swarmTitleDepth < 4) {
      swarmTitleEl = pCtx.swarmTitleEl;
      swarmTitleDepth = pCtx.swarmTitleDepth + 1;
    }

    let parentTrigger = null;
    if (p && p !== document.body && p !== document.documentElement) {
      if (pCtx.directThinkingTrigger === undefined) {
        pCtx.directThinkingTrigger = findDirectThinkingTriggerChild(p);
      }
      parentTrigger = pCtx.directThinkingTrigger;
    } else if (p) {
      parentTrigger = findDirectThinkingTriggerChild(p);
    }

    const selfProtected = isProtectedElementSelf(el, parentTrigger, tid, tag, isSelfMarkdown);
    const protectedAnchor = selfProtected ? el : pCtx.protectedAnchor;

    const projGlyphDepth = isProjectGlyphLabelSelf(el)
      ? 0
      : (pCtx.projGlyphDepth >= 0 && pCtx.projGlyphDepth < 2 ? pCtx.projGlyphDepth + 1 : -1);
    const settingsNavProjDepth = (tag === 'BUTTON' && tid.startsWith('settings-nav-item-') && isSettingsProjectNavButton(el))
      ? 0
      : (pCtx.settingsNavProjDepth >= 0 && pCtx.settingsNavProjDepth < 3 ? pCtx.settingsNavProjDepth + 1 : -1);
    const settingsTitleDepth = (tag === 'SPAN' && isSettingsProjectTitleSelf(el))
      ? 0
      : (pCtx.settingsTitleDepth >= 0 && pCtx.settingsTitleDepth < 2 ? pCtx.settingsTitleDepth + 1 : -1);
    const fileDirDepth = isProtectedFileOrDirectorySelf(el, tid, tag, ancMask)
      ? 0
      : (pCtx.fileDirDepth >= 0 && pCtx.fileDirDepth < 6 ? pCtx.fileDirDepth + 1 : -1);

    const ctx = {
      projectHeader,
      projectHeaderOffline,
      projectHeaderMachine,
      menuOptionLabel,
      thinkingTrigger,
      userActionDecorator,
      inUserMsgContent,
      inUiMarkdownChrome,
      inMarkdown,
      swarmTitleEl,
      swarmTitleDepth,
      protectedAnchor,
      directThinkingTrigger: undefined,
      ancMask,
      projGlyphDepth,
      settingsNavProjDepth,
      settingsTitleDepth,
      fileDirDepth
    };
    syncPassAncCache.set(el, ctx);
    return ctx;
  }

  function shouldSkipElementInSyncPass(element) {
    if (element === document.body || element === document.documentElement) {
      return false;
    }
    if (element.isContentEditable || (element.getAttribute && (
      element.getAttribute('contenteditable') === 'true' ||
      element.getAttribute('role') === 'textbox' ||
      element.getAttribute('data-lexical-editor') === 'true'
    ))) {
      return true;
    }

    const upperTag = (element.tagName || '').toUpperCase();
    if (SKIP_TAGS_SET.has(upperTag) || isFontIconElement(element)) {
      skipTrueCache.set(element, { anchor: element, terminal: true });
      return true;
    }

    const cachedSkip = skipTrueCache.get(element);
    if (cachedSkip && cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    const ctx = getPassAncContext(element);

    if (ctx.projectHeader && !isSystemGroupProjectHeader(ctx.projectHeader)) {
      if (!ctx.projectHeaderOffline && !(ctx.projectHeaderMachine && isSystemProjectHeaderMachine(ctx.projectHeaderMachine))) {
        return true;
      }
    }

    if (
      ctx.projGlyphDepth >= 0 ||
      ctx.settingsNavProjDepth >= 0 ||
      ctx.settingsTitleDepth >= 0 ||
      ((ctx.ancMask & ANC_BIT_BREADCRUMB) !== 0 && isProjectBreadcrumbSegment(element)) ||
      ((ctx.ancMask & ANC_BIT_PROJ_SELECTOR) !== 0 && isProtectedSelectorOrMenuProjectElement(element))
    ) {
      return true;
    }

    if (ctx.fileDirDepth >= 0) {
      const isTrustBadgeInStoreTitle =
        (ctx.ancMask & ANC_BIT_MCP_STORE) !== 0 &&
        isMcpStoreTrustBadgeSpan(element) &&
        element.parentElement &&
        isMcpStoreRowTitleSelf(element.parentElement);
      if (!isTrustBadgeInStoreTitle) {
        return true;
      }
    }

    if (ctx.swarmTitleEl) {
      return !isUntitledSwarmTitle(ctx.swarmTitleEl);
    }

    if (ctx.menuOptionLabel) {
      const labelText = readElementTextNoReflow(ctx.menuOptionLabel).trim();
      return !MENTION_CATEGORIES.has(labelText);
    }

    if (ctx.thinkingTrigger) {
      return false;
    }

    if (ctx.userActionDecorator && !ctx.inUserMsgContent) {
      let innerProtected = false;
      let dCur = element;
      while (dCur && dCur !== ctx.userActionDecorator && dCur !== document.body) {
        if (isProtectedElementSelf(dCur) && isTerminalProtectedSelf(dCur)) {
          innerProtected = true;
          break;
        }
        dCur = dCur.parentElement;
      }
      if (!innerProtected) {
        return false;
      }
    }

    if (ctx.inMarkdown || ctx.protectedAnchor) {
      const mdCarvedOut = findMarkdownCarvedOutAncestor(element);
      if (mdCarvedOut) {
        let innerMdProtected = false;
        let mCur = element;
        while (mCur && mCur !== mdCarvedOut && mCur !== document.body) {
          if (isProtectedElementSelf(mCur) && isTerminalProtectedSelf(mCur)) {
            innerMdProtected = true;
            break;
          }
          mCur = mCur.parentElement;
        }
        if (!innerMdProtected && !ctx.inUserMsgContent) {
          return false;
        }
      }
    }

    if (cachedSkip && !cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    if (ctx.protectedAnchor) {
      skipTrueCache.set(element, { anchor: ctx.protectedAnchor, terminal: isTerminalProtectedSelf(ctx.protectedAnchor) });
      return true;
    }
    return false;
  }

  function shouldSkipNode(node) {
    if (!node) return true;

    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!element) return false;

    // 单周期同步扫描内 O(1) 缓存短路（消除同元素及其子文本节点、合句检测的 3~4 倍重复判定）
    if (syncPassSkipCache) {
      const passHit = syncPassSkipCache.get(element);
      if (passHit !== undefined) {
        return passHit;
      }
      const res = shouldSkipElementInSyncPass(element);
      syncPassSkipCache.set(element, res);
      return res;
    }

    // 动态编辑态瞬时拦截（防止动态挂载 contenteditable 后命中旧缓存）
    if (element.isContentEditable || (element.getAttribute && (
      element.getAttribute('contenteditable') === 'true' ||
      element.getAttribute('role') === 'textbox' ||
      element.getAttribute('data-lexical-editor') === 'true'
    ))) {
      return true;
    }

    const upperTag = (element.tagName || '').toUpperCase();

    // 绝对禁止翻译的脚本/样式/矢量图/公式/行内代码/预格式化代码块标签
    if (SKIP_TAGS_SET.has(upperTag) || isFontIconElement(element)) {
      skipTrueCache.set(element, { anchor: element, terminal: true });
      return true;
    }

    // 终结型受保护区 O(1) 热路径短路（置于 5 次 .closest() 之前，彻底消除流式 Markdown/代码吐字反复爬树开销，且每次实时校验锚点属性杜绝 React 复用毒化）
    const cachedSkip = skipTrueCache.get(element);
    if (cachedSkip && cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    // 左侧项目栏真实用户项目标题卡片：保护项目名及 title/aria-label 原样展示，防止撞词或命中 isActionPill 被误翻译；
    // 复用同一 project-header 组件的系统内置分组标题（按状态/按环境/独立/Unknown Project）与离线状态后缀（project-header-offline）放行汉化
    const projectHeader = element.closest
      ? element.closest('[data-testid="project-header"], button[data-project-card="true"]')
      : findProjectHeaderElement(element);
    if (projectHeader && !isSystemGroupProjectHeader(projectHeader)) {
      const isOfflineBadge = element.closest
        ? Boolean(element.closest('[data-testid="project-header-offline"]'))
        : (element.getAttribute && element.getAttribute('data-testid') === 'project-header-offline');
      const machineEl = element.closest
        ? element.closest('[data-testid="project-header-machine"]')
        : (element.getAttribute && element.getAttribute('data-testid') === 'project-header-machine' ? element : null);
      const isSystemMachine = Boolean(machineEl && isSystemProjectHeaderMachine(machineEl));
      if (!isOfflineBadge && !isSystemMachine) {
        return true;
      }
    }

    // 其他项目名展示位（对话悬浮卡片/副标题/搜索结果的 data-project-glyph 紧邻标签、设置页侧栏项目列表与详情大标题、顶部项目面包屑）：
    // 同样在 isActionPill 与 skipCache 之前瞬时拦截，防止 Developer/Run/Done 等项目名被误译
    if (isProtectedProjectNameElement(element) || isProtectedFileOrDirectoryElement(element)) {
      return true;
    }

    // Swarm 标题容器 (.swarm-title) 为动态复用节点：仅放行精确占位符 "Untitled swarm"，用户自定义标题一律保护且不写入 skipCache 防止缓存毒化
    const swarmTitleEl = findSwarmTitleElement(element);
    if (swarmTitleEl) {
      return !isUntitledSwarmTitle(swarmTitleEl);
    }

    // 斜杠命令与提及建议菜单触发词标签（动态复用节点，绝不写入 skipCache 防止缓存毒化）
    const isMenuOptionLabel = element.closest && element.closest('[data-testid="menu-option-label"]');
    if (isMenuOptionLabel) {
      const labelText = readElementTextNoReflow(isMenuOptionLabel).trim();
      return !MENTION_CATEGORIES.has(labelText);
    }

    // 思考过程触发药丸按钮（如 "Thought for 4s"）：放行汉化
    const isThinkingTrigger = element.closest && element.closest('button[data-testid="thinking-collapsible-trigger"]');
    if (isThinkingTrigger) {
      return false;
    }

    // 排队发送控制栏、用户消息操作栏与行内产物评论头/查看全部按钮（且自身及内部未嵌套编辑器/正文/代码块）：放行汉化
    let isUserActionDecorator = null;
    if (element.closest) {
      isUserActionDecorator = element.closest('[data-testid="queued-decorators"], [data-testid="user-message-actions"], [data-testid="inline-artifact-comment-header"], [data-testid="inline-artifact-comment-view-all"]');
    } else {
      let uCur = element;
      let uHop = 0;
      while (uCur && uCur !== document.body && uHop < 8) {
        const uTid = uCur.getAttribute ? (uCur.getAttribute('data-testid') || '') : '';
        if (uTid && USER_STEP_CARVED_OUT_TESTIDS.has(uTid)) {
          isUserActionDecorator = uCur;
          break;
        }
        uCur = uCur.parentElement;
        uHop++;
      }
    }
    if (isUserActionDecorator && !(element.closest && element.closest('[data-testid="user-message-content"]'))) {
      let innerProtected = false;
      let dCur = element;
      while (dCur && dCur !== isUserActionDecorator && dCur !== document.body) {
        if (isProtectedElementSelf(dCur) && isTerminalProtectedSelf(dCur)) {
          innerProtected = true;
          break;
        }
        dCur = dCur.parentElement;
      }
      if (!innerProtected) {
        return false;
      }
    }

    // Markdown 内嵌官方交互控件放行（内联组件选中浮窗 Add to Chat/Comment、Open in tab、代码块预览切换、表格菜单、插件回退卡、凭据卡片操作与作用域）
    const mdCarvedOut = findMarkdownCarvedOutAncestor(element);
    if (mdCarvedOut) {
      let innerMdProtected = false;
      let mCur = element;
      while (mCur && mCur !== mdCarvedOut && mCur !== document.body) {
        if (isProtectedElementSelf(mCur) && isTerminalProtectedSelf(mCur)) {
          innerMdProtected = true;
          break;
        }
        mCur = mCur.parentElement;
      }
      if (!innerMdProtected && !(element.closest && element.closest('[data-testid="user-message-content"]'))) {
        return false;
      }
    }

    // 非终结型受保护区缓存强校验命中返回
    if (cachedSkip && !cachedSkip.terminal) {
      const anc = cachedSkip.anchor;
      if (anc && isProtectedElementSelf(anc) && isSameOrDescendantOf(element, anc)) {
        return true;
      }
      skipTrueCache.delete(element);
    }

    // 选中文本快捷引用气泡（Quote / Ask /btw）与执行步骤状态药丸（复用统一 isProtectedElementSelf，绝不遗漏 role="code"/data-language/chat-input/katex-html 等）
    const canBeShortPill =
      element !== document.body &&
      element !== document.documentElement &&
      !(element.childElementCount > 4) &&
      !(element.childNodes && element.childNodes.length > 8);
    const textContent = canBeShortPill ? readShortTextNoReflow(element, 48).trim() : '';
    const isQuoteOrBtwBubble = textContent.length <= 40 && /^(?:Quote|Add\s+to\s+Chat|Ask(?:\s+|\s*\/\s*)btw)(?:\s+(?:Ctrl|Cmd)(?:\+[a-zA-Z0-9]+)+)?$/i.test(textContent);
    const isActionPill = textContent.length <= 40 && /^(Explored|Exploring|Ran|Run|Running|Viewed|Viewing|Edited|Editing|Thought|Thinking|Working|Done|Analyzed|Analyzing|Created|Creating|Deleted|Deleting|Waiting|Rejected|Errored|Completed|Used)(\s+(command|commands|files?|tools?|artifacts?))?$/i.test(textContent);
    if (isQuoteOrBtwBubble || isActionPill) {
      let inProtectedAncestor = false;
      let checkCur = element;
      while (checkCur && checkCur !== document.body) {
        if (isProtectedElementSelf(checkCur)) {
          inProtectedAncestor = true;
          break;
        }
        checkCur = checkCur.parentElement;
      }
      if (!inProtectedAncestor) {
        return false;
      }
    }

    // 同步扫描周期内非跳过缓存快速返回
    if (syncPassFalseCache && syncPassFalseCache.get(element) === false) {
      return false;
    }

    // 向上递归检查祖先容器（用户消息正文、思考链、代码区、终端 xterm、公式 katex/mjx）
    let cur = element;
    let shouldSkip = false;
    let matchedAnchor = null;
    while (cur && cur !== document.body) {
      if (isProtectedElementSelf(cur)) {
        shouldSkip = true;
        matchedAnchor = cur;
        break;
      }
      if (syncPassFalseCache && syncPassFalseCache.get(cur) === false) {
        shouldSkip = false;
        break;
      }
      cur = cur.parentElement;
    }

    if (shouldSkip && matchedAnchor) {
      skipTrueCache.set(element, { anchor: matchedAnchor, terminal: isTerminalProtectedSelf(matchedAnchor) });
    } else if (!shouldSkip && syncPassFalseCache) {
      syncPassFalseCache.set(element, false);
    }
    return shouldSkip;
  }

  // 已处理文本节点记忆化 WeakMap（记录 node -> 上次处理后的 nodeValue，消除窗口 focus 时未变化英文段落重复扫描）
  const translatedNodes = new WeakMap();

  // 仅在值发生实际变化时才写入 TextNode.nodeValue，严格遵循 WHATWG DOM §4.10 规范避免同值写入触发无意义 characterData 死循环
  function setTextNodeValueIfChanged(node, val) {
    if (node.nodeValue !== val) {
      node.nodeValue = val;
    }
    translatedNodes.set(node, val);
  }

  // 首次启动引导页与「帮助改进 Antigravity」复选框（PR #132）：React 把整句切成多段文本与内联标签，
  // 整句词典条目命中不到，此处按结构逐段改写固定文案；品牌名与链接节点原样保留。
  // 仅在浅层（自身 + 直接子元素）取文本节点，避免在大 DOM 上做整树 textContent 拼接。
  function collectOnboardingTextNodes(element) {
    const nodes = [];
    const children = element.childNodes || [];
    for (let i = 0; i < children.length; i++) {
      const c = children[i];
      if (c.nodeType === Node.TEXT_NODE) {
        nodes.push(c);
      } else if (c.nodeType === Node.ELEMENT_NODE && !shouldSkipNode(c)) {
        const inner = c.childNodes || [];
        for (let j = 0; j < inner.length; j++) {
          if (inner[j].nodeType === Node.TEXT_NODE) nodes.push(inner[j]);
        }
      }
    }
    return nodes;
  }

  function tryOnboardingCopyTranslation(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE || shouldSkipNode(element)) return false;
    const kids = element.childNodes || [];
    if (kids.length < 2 || kids.length > 14) return false;
    const texts = collectOnboardingTextNodes(element);
    if (!texts.length) return false;
    const joined = texts.map(n => n.nodeValue || '').join('');
    if (!joined) return false;

    // 1) 「帮助我们改进 Antigravity」复选框：只把独立成段的连接词 and 译为「和」
    const hasInteractions = joined.indexOf('Interactions data') >= 0 || joined.indexOf('互动数据') >= 0;
    const hasImprove = joined.indexOf('Help us improve Antigravity') >= 0 || joined.indexOf('帮助我们改进 Antigravity') >= 0;
    if (hasInteractions && hasImprove) {
      let changed = false;
      for (let i = 0; i < texts.length; i++) {
        if ((texts[i].nodeValue || '').trim() === 'and') {
          setTextNodeValueIfChanged(texts[i], ' 和 ');
          changed = true;
        }
      }
      return changed;
    }

    // 2) 「为你优化」正文：… influence what {Antigravity} says.
    if (kids.length === 3 &&
        kids[0].nodeType === Node.TEXT_NODE && kids[1].nodeType === Node.TEXT_NODE && kids[2].nodeType === Node.TEXT_NODE &&
        /^Customize your experience across the agent/.test(kids[0].nodeValue || '') &&
        (kids[1].nodeValue || '').trim() === 'Antigravity') {
      setTextNodeValueIfChanged(kids[0], '在设置与市场中按你的偏好定制智能体、插件与产品的体验。我们不会向你展示广告，也不会让广告主影响 ');
      translatedNodes.set(kids[1], kids[1].nodeValue);
      setTextNodeValueIfChanged(kids[2], ' 的表述。');
      return true;
    }

    // 3) 「掌控权在你」正文：{Antigravity}’s agents are powerful…
    if (kids.length === 2 && kids[0].nodeType === Node.TEXT_NODE && kids[1].nodeType === Node.TEXT_NODE &&
        (kids[0].nodeValue || '').trim() === 'Antigravity' &&
        /^[\u2019']s agents are powerful/.test((kids[1].nodeValue || '').trim())) {
      translatedNodes.set(kids[0], kids[0].nodeValue);
      setTextNodeValueIfChanged(kids[1], ' 的智能体能力强大，能帮你比以往更快更好地完成大量工作，但仍请务必核实智能体执行的操作。');
      return true;
    }

    // 4) 「保持最新状态」订阅说明：… about {Antigravity}.（仅当分段为前缀 + Antigravity + 句点时按段改写，整句单节点交由词典精确翻译）
    if (joined.indexOf('Sign up for newsletters, tips and tricks, and other notifications about') >= 0) {
      for (let i = 0; i < texts.length; i++) {
        if ((texts[i].nodeValue || '').trim() === 'Sign up for newsletters, tips and tricks, and other notifications about') {
          let j = i + 1;
          while (j < texts.length && !(texts[j].nodeValue || '').trim()) j++;
          if (j < texts.length && (texts[j].nodeValue || '').trim() === 'Antigravity') {
            let k = j + 1;
            while (k < texts.length && !(texts[k].nodeValue || '').trim()) k++;
            if (k < texts.length && (texts[k].nodeValue || '').trim() === '.') {
              setTextNodeValueIfChanged(texts[i], '订阅新闻通讯、使用技巧以及其他关于 ');
              translatedNodes.set(texts[j], texts[j].nodeValue);
              setTextNodeValueIfChanged(texts[k], ' 的通知。');
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  // 添加 MCP 服务器的设置页和弹窗分别渲染为三个文本节点和一个文本节点。
  function tryMcpSearchEmptyTranslation(element) {
    if (element?.tagName !== 'DIV' || !element.classList?.contains('py-8') ||
        !element.classList.contains('text-center')) return false;
    const children = element.childNodes;
    const englishPrefix = 'No MCP servers found for "';
    const prefix = '未找到与“';
    const suffix = '”匹配的 MCP 服务器。';
    if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
      const node = children[0];
      const value = node.nodeValue || '';
      if (value.length <= englishPrefix.length || !value.startsWith(englishPrefix) || !value.endsWith('"') ||
          !element.closest?.('[data-testid="add-mcp-screen"]')) return false;
      setTextNodeValueIfChanged(node, prefix + value.slice(englishPrefix.length, -1) + suffix);
      return true;
    }
    if (children.length !== 3 || Array.prototype.some.call(children, child => child.nodeType !== Node.TEXT_NODE)) {
      return false;
    }
    const [before, query, after] = children;
    if ((before.nodeValue !== englishPrefix && before.nodeValue !== prefix) ||
        (after.nodeValue !== '"' && after.nodeValue !== suffix) ||
        !element.closest?.('[data-testid="add-mcp-screen"]')) return false;

    setTextNodeValueIfChanged(before, prefix);
    translatedNodes.set(query, query.nodeValue);
    setTextNodeValueIfChanged(after, suffix);
    return true;
  }

  function trySettingsSearchEmptyTranslation(element) {
    if (!element || element.tagName !== 'P' || element.getAttribute?.('data-testid') !== 'settings-search-empty') return false;
    const children = element.childNodes;
    if (!children || children.length === 0) return false;
    // v2.39.0 单节点形态："No settings match “<query>”"
    if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
      const val = children[0].nodeValue || '';
      const trimmed = val.trim();
      // 用户输入本身可能含有右引号或“匹配的设置。”，只剥离最外层提示（兼容官方 zh-CN 无句号版本）。
      const m = trimmed.match(/^No settings match [“"](.+)[”"]$/) ||
        trimmed.match(/^未找到与“(.+)”匹配的设置[。]?/);
      if (!m) return false;
      const query = m[1];
      const nextVal = '未找到与“' + query + '”匹配的设置。' + settingsSearchHint(query);
      setTextNodeValueIfChanged(children[0], replaceTrimmed(val, trimmed, nextVal));
      syncSettingsSearchQuickChips(element, query);
      return true;
    }
    // v2.38.0 三节点形态
    if (children.length !== 3 || Array.prototype.some.call(children, child => child.nodeType !== Node.TEXT_NODE)) {
      return false;
    }
    const [prefix, query, suffix] = children;
    const prefixVal = prefix.nodeValue || '';
    const suffixVal = suffix.nodeValue || '';
    if ((prefixVal === 'No settings match “' || prefixVal === '未找到与“') && suffixVal.startsWith('”')) {
      const qVal = query.nodeValue || '';
      setTextNodeValueIfChanged(prefix, '未找到与“');
      // 搜索词是用户输入，即使恰好命中 UI 词典也须保留原文。
      translatedNodes.set(query, qVal);
      setTextNodeValueIfChanged(suffix, '”匹配的设置。' + settingsSearchHint(qVal));
      syncSettingsSearchQuickChips(element, qVal);
      return true;
    }
    return false;
  }

  const COMBINED_SENTENCE_CONTAINER_BLOCK_ROLES = new Set([
    'menu', 'menubar', 'group', 'listbox', 'tablist', 'radiogroup', 'toolbar', 'tree', 'grid', 'list'
  ]);
  const COMBINED_SENTENCE_NON_INLINE_TAGS = new Set([
    'DIV', 'P', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'ASIDE', 'MAIN',
    'TR', 'TD', 'TH', 'DT', 'DD', 'BLOCKQUOTE', 'FORM', 'FIELDSET', 'HR'
  ]);
  const COMBINED_SENTENCE_NON_INLINE_ROLES = new Set([
    'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab',
    'treeitem', 'listitem', 'separator', 'presentation', 'group', 'menu', 'row', 'cell', 'gridcell'
  ]);

  // 组合句翻译兜底（支持原英文锚点与已翻译内联锚点双向定位，不增删任何 Element 节点）
  function tryCombinedSentenceTranslation(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
    if (!element.childNodes || element.childNodes.length < 2) return false;
    if (shouldSkipNode(element)) return false;
    const children = Array.prototype.slice.call(element.childNodes);
    if (tryMcpSearchEmptyTranslation(element)) return true;
    if (trySettingsSearchEmptyTranslation(element)) return true;

    const slots = [];
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (!child.nodeValue.trim()) {
          slots.push({ type: 'space', node: child });
          continue;
        }
        slots.push({ type: 'text', node: child });
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        let leafTextNode = null;
        if (child.childNodes && child.childNodes.length === 1 && child.firstChild) {
          if (child.firstChild.nodeType === Node.TEXT_NODE) {
            leafTextNode = child.firstChild;
          } else if (
            child.firstChild.nodeType === Node.ELEMENT_NODE &&
            child.firstChild.childNodes &&
            child.firstChild.childNodes.length === 1 &&
            child.firstChild.firstChild &&
            child.firstChild.firstChild.nodeType === Node.TEXT_NODE
          ) {
            // 兼容一层嵌套包装元素（如 <span><a>your Google AI Studio key</a></span> / <span><a>Google Chrome</a></span>）
            leafTextNode = child.firstChild.firstChild;
          }
        }
        if (!leafTextNode) {
          return false;
        }
        const anchorTag = (child.tagName || '').toUpperCase();
        const innerTag = leafTextNode.parentElement ? (leafTextNode.parentElement.tagName || '').toUpperCase() : anchorTag;
        const isProtectedAnchor =
          CODE_OR_LITERAL_TAGS.has(anchorTag) ||
          CODE_OR_LITERAL_TAGS.has(innerTag) ||
          shouldSkipNode(child);
        slots.push({
          type: 'anchor',
          node: child,
          leafTextNode,
          anchorText: leafTextNode.nodeValue.trim(),
          isProtectedAnchor
        });
      } else {
        return false;
      }
    }

    const anchors = slots.filter(s => s.type === 'anchor');
    if (!anchors.length) {
      // 兼容 React 连续三段文本节点（如 {"Site data cleared for "}{host}{"."} / {"Could not clear site data for "}{host}{"."}）
      // 严格保留中间动态 host 文本节点引用不动，仅改写前后固定文本节点，兼容 React 后续局部更新（含已汉化前缀幂等重入）
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const pre = (children[0].nodeValue || '').trim();
        const mid = (children[1].nodeValue || '').trim();
        const post = (children[2].nodeValue || '').trim();
        if (mid) {
          const isEnPost = post === '.' || post === '。' || post === '' || post === '的站点数据。';
          const isZhPost = post === '的站点数据。';
          if ((/^Site data cleared for$/i.test(pre) && isEnPost) || (pre === '已清除' && isZhPost)) {
            setTextNodeValueIfChanged(children[0], '已清除 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 的站点数据。');
            return true;
          }
          if ((/^Could not clear site data for$/i.test(pre) && isEnPost) || (pre === '无法清除' && isZhPost)) {
            setTextNodeValueIfChanged(children[0], '无法清除 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 的站点数据。');
            return true;
          }
        }
        // 兼容 React 市场空态三段文本节点：{"There are currently no Build with "}{vendor}{" plugins available."}
        if (
          mid &&
          (pre === 'There are currently no Build with' || pre === '当前暂无可用的使用') &&
          (post === 'plugins available.' || post === '构建插件。')
        ) {
          setTextNodeValueIfChanged(children[0], '当前暂无可用的使用 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 构建插件。');
          return true;
        }
      }
      // 兼容 React 连续两段/三段文本节点（如 gad() 克隆子菜单空态：{"No matching "}{projectNoun}）
      // 严格按 React 静态前缀/动态名词槽位原位写入，避免后续动态切换 projects -> workspaces 时发生串味拼接
      if (children.length === 2 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const rawPre = children[0].nodeValue || '';
        const rawNoun = children[1].nodeValue || '';
        const pre = rawPre.trim();
        const noun = rawNoun.trim().toLowerCase();
        const isEnPre = /^No matching$/i.test(pre) && (/\s$/.test(rawPre) || /^\s/.test(rawNoun));
        const isZhPre = pre === '没有匹配的';
        if (isEnPre || isZhPre) {
          if (noun === 'projects' || noun === '项目') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '项目');
            return true;
          }
          if (noun === 'workspaces' || noun === '工作区') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '工作区');
            return true;
          }
        }
      }
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const pre = (children[0].nodeValue || '').trim();
        const mid = children[1].nodeValue || '';
        const noun = (children[2].nodeValue || '').trim().toLowerCase();
        const isEnPre = /^No matching$/i.test(pre) && /^\s+$/.test(mid);
        const isZhPre = pre === '没有匹配的' && mid.trim() === '';
        if (isEnPre || isZhPre) {
          if (noun === 'projects' || noun === '项目') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '');
            setTextNodeValueIfChanged(children[2], '项目');
            return true;
          }
          if (noun === 'workspaces' || noun === '工作区') {
            setTextNodeValueIfChanged(children[0], '没有匹配的');
            setTextNodeValueIfChanged(children[1], '');
            setTextNodeValueIfChanged(children[2], '工作区');
            return true;
          }
        }
      }
      // 兼容 Feed 空态/侧栏按钮 React 三段文本节点：
      // {"Show all ("}{count}{")"}、{"Show all ("}{count}{" hidden)"}、
      // {"Reset ("}{count}{" cleared)"} 与 {"Restore "}{count}{" cleared"}
      // 严格保留中间动态计数文本节点引用不动，仅改写前后固定文本节点
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const preRaw = children[0].nodeValue || '';
        const midRaw = (children[1].nodeValue || '').trim();
        const postRaw = children[2].nodeValue || '';
        if (/^\d+$/.test(midRaw)) {
          if ((preRaw === 'Show all (' || preRaw === '显示全部 (') && postRaw === ')') {
            setTextNodeValueIfChanged(children[0], '显示全部 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            translatedNodes.set(children[2], ')');
            return true;
          }
          if (
            (preRaw === 'Show all (' || preRaw === '显示全部 (') &&
            (postRaw === ' hidden)' || postRaw === ' 个已隐藏)')
          ) {
            setTextNodeValueIfChanged(children[0], '显示全部 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 个已隐藏)');
            return true;
          }
          if (
            (preRaw === 'Reset (' || preRaw === '重置 (') &&
            (postRaw === ' cleared)' || postRaw === ' 项已清除)')
          ) {
            setTextNodeValueIfChanged(children[0], '重置 (');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 项已清除)');
            return true;
          }
          if (
            (preRaw === 'Restore ' || preRaw === '恢复已清除的 ') &&
            (postRaw === ' cleared' || postRaw === ' 项')
          ) {
            setTextNodeValueIfChanged(children[0], '恢复已清除的 ');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], ' 项');
            return true;
          }
        }
      }
      // 兼容远程会话搜索空态 React 四段文本节点：
      // {"No messages matching “"}{query}{"”"}{" in loaded messages." | "."}
      // 保留 children[1]（搜索关键词）引用不动，支持尾段在 " in loaded messages." 与 "." 之间原位切换
      if (children.length === 4 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const q0 = children[0].nodeValue || '';
        const q2 = children[2].nodeValue || '';
        const q3 = children[3].nodeValue || '';
        const isHead =
          q0 === 'No messages matching “' ||
          q0 === 'No messages matching "' ||
          q0 === '在已加载的消息中没有匹配“' ||
          q0 === '没有匹配“';
        const isClose = q2 === '”' || q2 === '"';
        if (isHead && isClose) {
          if (q3 === ' in loaded messages.' || q3 === '的结果。') {
            setTextNodeValueIfChanged(children[0], '在已加载的消息中没有匹配“');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], '”');
            setTextNodeValueIfChanged(children[3], '的结果。');
            return true;
          }
          if (q3 === '.' || q3 === '的消息。') {
            setTextNodeValueIfChanged(children[0], '没有匹配“');
            translatedNodes.set(children[1], children[1].nodeValue);
            setTextNodeValueIfChanged(children[2], '”');
            setTextNodeValueIfChanged(children[3], '的消息。');
            return true;
          }
        }
      }
      // 兼容远程会话搜索 React 六段文本节点：
      // {"Searching "}{count}{" loaded"}{" "}{"message"|"messages"}{" — older history available"}
      // 将 " 条" 写入 children[2]、"消息" 写入 children[4]，与 React 单复数节点语义一一对齐，杜绝独立文本更新触发“消息消息”叠词
      if (children.length === 6 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const s0 = children[0].nodeValue || '';
        const s1 = (children[1].nodeValue || '').trim();
        const s2 = children[2].nodeValue || '';
        const s3 = children[3].nodeValue || '';
        const s4 = children[4].nodeValue || '';
        const s5 = children[5].nodeValue || '';
        const isEnOrZhSearch =
          (s0 === 'Searching ' && s2 === ' loaded' && s3 === ' ') ||
          (s0 === '正在搜索已加载的 ' && s2 === ' 条' && (s3 === '' || s3 === ' '));
        const isValidUnit = s4 === 'message' || s4 === 'messages' || s4 === '消息';
        const isValidTail = s5 === ' — older history available' || s5 === ' — 可加载更早历史';
        if (/^\d+$/.test(s1) && isEnOrZhSearch && isValidUnit && isValidTail) {
          setTextNodeValueIfChanged(children[0], '正在搜索已加载的 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 条');
          setTextNodeValueIfChanged(children[3], '');
          setTextNodeValueIfChanged(children[4], '消息');
          setTextNodeValueIfChanged(children[5], ' — 可加载更早历史');
          return true;
        }
      }
      // 兼容 v2.38.0 多 TextNode React 组合句（不改节点结构、保护动态插值节点）：
      // 1) 上下文窗口百分比 / 敏感操作确认回执键值行 / 备用重置可用计数 / MCP App 视图报错
      if (children.length === 2 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const raw0 = children[0].nodeValue || '';
        const c0 = raw0.trim();
        const c1 = children[1].nodeValue || '';
        if (/^\d+$/.test(c0) && (c1 === '% used' || c1 === '% 已使用')) {
          translatedNodes.set(children[0], raw0);
          setTextNodeValueIfChanged(children[1], '% 已使用');
          return true;
        }
        if (/^\d+$/.test(c0) && (c1 === ' available' || c1 === ' 次可用')) {
          translatedNodes.set(children[0], raw0);
          setTextNodeValueIfChanged(children[1], ' 次可用');
          return true;
        }
        if (c1 === ':' || c1 === '') {
          const receiptLabelMap = {
            Action: '操作：',
            App: '应用：',
            Window: '窗口：',
            Element: '元素：',
            'Text to type': '输入文本：',
            'Text to send': '发送文本：',
            To: '收件方：',
            Site: '站点：',
          };
          if (c1 === ':' && Object.prototype.hasOwnProperty.call(receiptLabelMap, raw0)) {
            setTextNodeValueIfChanged(children[0], receiptLabelMap[raw0]);
            setTextNodeValueIfChanged(children[1], '');
            return true;
          }
          if (c1 === '' && /^(操作|应用|窗口|元素|输入文本|发送文本|收件方|站点)：$/.test(raw0)) {
            translatedNodes.set(children[0], raw0);
            translatedNodes.set(children[1], '');
            return true;
          }
        }
        if (raw0 === 'Could not load the app view: ' || raw0 === '无法加载应用视图：') {
          setTextNodeValueIfChanged(children[0], '无法加载应用视图：');
          translatedNodes.set(children[1], c1);
          return true;
        }
        // v2.40.0 artifact-review-popup 两段 TextNode：{"Submit comment"}{"" | "s"}
        if ((raw0 === 'Submit comment' || raw0 === '提交评论') && (c1 === '' || c1 === 's')) {
          setTextNodeValueIfChanged(children[0], '提交评论');
          setTextNodeValueIfChanged(children[1], '');
          return true;
        }
        // v2.40.0 project-invites-list 两段 TextNode：{"Invited by @"}{username}（严格锁定用户名节点）
        if (raw0 === 'Invited by @' || raw0 === '邀请人：@') {
          setTextNodeValueIfChanged(children[0], '邀请人：@');
          translatedNodes.set(children[1], c1);
          return true;
        }
      }
      // v2.40.0 artifact-review-popup 三段/四段 TextNode：{"Review "}{N}{" comment"}{"" | "s"}
      if ((children.length === 3 || children.length === 4) && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const r0 = children[0].nodeValue || '';
        const r1 = (children[1].nodeValue || '').trim();
        const r2 = children[2].nodeValue || '';
        const r3 = children.length === 4 ? (children[3].nodeValue || '') : '';
        if (
          /^\d+$/.test(r1) &&
          (r0 === 'Review ' || r0 === '审查 ') &&
          (r2 === ' comment' || r2 === ' 评论' || r2 === ' 条评论') &&
          (r3 === '' || r3 === 's')
        ) {
          setTextNodeValueIfChanged(children[0], '审查 ');
          translatedNodes.set(children[1], children[1].nodeValue);
          setTextNodeValueIfChanged(children[2], ' 条评论');
          if (children.length === 4) {
            setTextNodeValueIfChanged(children[3], '');
          }
          return true;
        }
      }
      // 2) v2.38.0 三段 TextNode：Import cookies from Chrome / Always isn't offered / Finish in / Already turned on / Error: Artifacts from
      if (children.length === 3 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const t0 = children[0].nodeValue || '';
        const t1 = children[1].nodeValue || '';
        const t2 = children[2].nodeValue || '';
        if ((t0 === 'Import cookies from Chrome (' || t0 === '从 Chrome 导入 Cookie（') && (t2 === ')' || t2 === '）')) {
          setTextNodeValueIfChanged(children[0], '从 Chrome 导入 Cookie（');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '）');
          return true;
        }
        if (
          (t0 === "Always isn't offered for " || t0 === '不支持设置“始终允许”：') &&
          (
            t2 === ': it can reach your messages, files or the web.' ||
            t2 === ': it can reach your messages, files, or the web.' ||
            t2 === '——它可访问您的消息、文件或网络。'
          )
        ) {
          setTextNodeValueIfChanged(children[0], '不支持设置“始终允许”：');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '——它可访问您的消息、文件或网络。');
          return true;
        }
        if (
          (t0 === "You're in control — the agent has stopped. Finish in " || t0 === '由您接管中——智能体已停止。请在以下应用中完成操作：') &&
          (t2 === ', then message the agent if you want it to continue.' || t2 === '，如需智能体继续执行请再发消息。')
        ) {
          setTextNodeValueIfChanged(children[0], '由您接管中——智能体已停止。请在以下应用中完成操作：');
          if (t1.trim() === 'the app') {
            setTextNodeValueIfChanged(children[1], '该应用');
          } else {
            translatedNodes.set(children[1], t1);
          }
          setTextNodeValueIfChanged(children[2], '，如需智能体继续执行请再发消息。');
          return true;
        }
        if ((t0 === 'Already turned on ' || t0 === '已开启 ') && (t2 === '?' || t2 === '？')) {
          setTextNodeValueIfChanged(children[0], '已开启 ');
          const midCn = translateString(t1);
          if (midCn && midCn !== t1) {
            setTextNodeValueIfChanged(children[1], midCn);
          } else {
            translatedNodes.set(children[1], t1);
          }
          setTextNodeValueIfChanged(children[2], '？');
          return true;
        }
        if (
          (t0 === 'Error: Artifacts from ' || t0 === '错误：来自') &&
          (t2 === ' conversations are not available here.' || t2 === '对话的产物在此处不可用。')
        ) {
          const sMap = { remote: '远程', 'personal agents': '个人智能体', 'team agents': '团队智能体', cloud: '云端' };
          const midCn = sMap[t1.trim().toLowerCase()] || t1;
          setTextNodeValueIfChanged(children[0], '错误：来自');
          setTextNodeValueIfChanged(children[1], midCn);
          setTextNodeValueIfChanged(children[2], '对话的产物在此处不可用。');
          return true;
        }
        if (
          (t0 === 'You have ' || t0 === '您拥有 ' || t0 === '您拥有') &&
          (t2.trim() === '— use it now to restore 100%.' || t2 === '——立即使用以恢复至 100%。')
        ) {
          const itemTrim = t1.trim();
          const itemCn = itemTrim === 'a banked reset' ? '1 次备用重置' : translateString(itemTrim);
          setTextNodeValueIfChanged(children[0], /^[\u4e00-\u9fff]/.test(itemCn) ? '您拥有' : '您拥有 ');
          setTextNodeValueIfChanged(children[1], itemCn);
          setTextNodeValueIfChanged(children[2], '——立即使用以恢复至 100%。');
          return true;
        }
        if (
          t1.trim() &&
          (t0 === "Couldn't delete cookies for " || t0 === 'Couldn’t delete cookies for ' || t0 === '无法删除 ') &&
          (t2 === '. Try again.' || t2 === ' 的 Cookie，请重试。')
        ) {
          setTextNodeValueIfChanged(children[0], '无法删除 ');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], ' 的 Cookie，请重试。');
          return true;
        }
        if (
          (t0 === 'No sites match “' || t0 === 'No sites match "' || t0 === '没有匹配“') &&
          (t2 === '”.' || t2 === '".' || t2 === '”的站点。')
        ) {
          setTextNodeValueIfChanged(children[0], '没有匹配“');
          translatedNodes.set(children[1], t1);
          setTextNodeValueIfChanged(children[2], '”的站点。');
          return true;
        }
      }
      // 2b) v2.38.0 四段 TextNode：Banked Reset 横幅 / Finish in {app} / Could not load {name}: {msg}
      if (children.length === 4 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const b0 = children[0].nodeValue || '';
        const b1 = children[1].nodeValue || '';
        const b2 = children[2].nodeValue || '';
        const b3 = children[3].nodeValue || '';
        if (
          (b0 === 'You have ' || b0 === '您拥有 ' || b0 === '您拥有') &&
          (b3 === '— use it now to restore 100%.' || b3 === '——立即使用以恢复至 100%。')
        ) {
          const itemTrim = b1.trim();
          const itemCn = itemTrim === 'a banked reset' ? '1 次备用重置' : translateString(itemTrim);
          setTextNodeValueIfChanged(children[0], /^[\u4e00-\u9fff]/.test(itemCn) ? '您拥有' : '您拥有 ');
          setTextNodeValueIfChanged(children[1], itemCn);
          setTextNodeValueIfChanged(children[2], '');
          setTextNodeValueIfChanged(children[3], '——立即使用以恢复至 100%。');
          return true;
        }
        if (
          (b0 === "You're in control — the agent has stopped. Finish in" || b0 === 'You’re in control — the agent has stopped. Finish in' || b0 === '由您接管中——智能体已停止。请在' || b0 === '由您接管中——智能体已停止。请在 ') &&
          (b1 === ' ' || b1 === '') &&
          b2.trim() &&
          (b3 === ', then message the agent if you want it to continue.' || b3 === '中完成操作，如需智能体继续执行请再发消息。' || b3 === ' 中完成操作，如需智能体继续执行请再发消息。')
        ) {
          const appTrim = b2.trim();
          const isGenericApp = appTrim === 'the app' || appTrim === '该应用';
          setTextNodeValueIfChanged(children[0], isGenericApp ? '由您接管中——智能体已停止。请在' : '由您接管中——智能体已停止。请在 ');
          setTextNodeValueIfChanged(children[1], '');
          if (isGenericApp) {
            setTextNodeValueIfChanged(children[2], '该应用');
          } else {
            translatedNodes.set(children[2], b2);
          }
          setTextNodeValueIfChanged(children[3], isGenericApp ? '中完成操作，如需智能体继续执行请再发消息。' : ' 中完成操作，如需智能体继续执行请再发消息。');
          return true;
        }
        if (
          (b0 === 'Could not load ' || b0 === '无法加载 ') &&
          b1.trim() &&
          (b2 === ': ' || b2 === '：')
        ) {
          setTextNodeValueIfChanged(children[0], '无法加载 ');
          translatedNodes.set(children[1], b1);
          setTextNodeValueIfChanged(children[2], '：');
          translatedNodes.set(children[3], b3);
          return true;
        }
      }
      // 3) v2.38.0 五段 TextNode：上下文 Token 用量 & 敏感操作确认提示
      if (children.length === 5 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const p0 = children[0].nodeValue || '';
        const p1 = children[1].nodeValue || '';
        const p2 = children[2].nodeValue || '';
        const p3 = children[3].nodeValue || '';
        const p4 = children[4].nodeValue || '';
        if (
          (p1 === ' of' || p1 === ' / ') &&
          (p2 === ' ' || p2 === '') &&
          (p4 === ' tokens' || p4 === ' Token')
        ) {
          translatedNodes.set(children[0], p0);
          setTextNodeValueIfChanged(children[1], ' / ');
          setTextNodeValueIfChanged(children[2], '');
          translatedNodes.set(children[3], p3);
          setTextNodeValueIfChanged(children[4], ' Token');
          return true;
        }
        if (
          (p2 === 'Open ' || p2 === '请打开 ' || p2 === '请打开') &&
          (
            p4 === ' to approve or take over.' ||
            p4 === ' to review and allow this action.' ||
            p4 === ' 以批准或接管。' ||
            p4 === '以批准或接管。' ||
            p4 === ' 以审查并允许此操作。' ||
            p4 === '以审查并允许此操作。'
          )
        ) {
          const headCn = translateString(p0);
          setTextNodeValueIfChanged(children[0], headCn);
          setTextNodeValueIfChanged(children[1], '');
          const isReviewAllow = p4.includes('review and allow') || p4.includes('审查并允许');
          const tailGeneric = isReviewAllow ? '以审查并允许此操作。' : '以批准或接管。';
          const tailSpaced = isReviewAllow ? ' 以审查并允许此操作。' : ' 以批准或接管。';
          const trimmedApp = p3.trim();
          const isGenericApp = trimmedApp === 'the app' || trimmedApp === '应用' || trimmedApp === 'the desktop app' || trimmedApp === '桌面应用';
          if (isGenericApp) {
            const genericName = (trimmedApp === 'the desktop app' || trimmedApp === '桌面应用') ? '桌面应用' : '应用';
            setTextNodeValueIfChanged(children[2], '请打开');
            setTextNodeValueIfChanged(children[3], genericName);
            setTextNodeValueIfChanged(children[4], tailGeneric);
          } else {
            setTextNodeValueIfChanged(children[2], '请打开 ');
            translatedNodes.set(children[3], p3);
            setTextNodeValueIfChanged(children[4], tailSpaced);
          }
          return true;
        }
      }
      // 4) v2.38.0 七段 TextNode：Delete All {agents} Data? 确认弹窗正文
      if (children.length === 7 && children.every(c => c.nodeType === Node.TEXT_NODE)) {
        const d0 = children[0].nodeValue || '';
        const d2 = children[2].nodeValue || '';
        const d4 = children[4].nodeValue || '';
        const d6 = children[6].nodeValue || '';
        if (
          (d0 === 'This permanently deletes all of your ' || d0 === '此操作将永久删除您的所有') &&
          (d2.startsWith(' conversations, projects, scheduled tasks') || d2.startsWith('对话、项目、定时任务')) &&
          (d4.includes('Data in the desktop app and your Google account') || d4.includes('桌面应用和您的 Google 账户中的数据'))
        ) {
          const aMap = {
            'remote agents': '远程智能体',
            'personal agents': '个人智能体',
            'team agents': '团队智能体',
            'cloud agents': '云端智能体',
          };
          const mapAgent = (raw) => aMap[raw.trim().toLowerCase()] || translateString(raw.trim());
          setTextNodeValueIfChanged(children[0], '此操作将永久删除您的所有');
          setTextNodeValueIfChanged(children[1], mapAgent(children[1].nodeValue || ''));
          setTextNodeValueIfChanged(children[2], '对话、项目、定时任务、已连接插件和设置，并停止所有正在运行的');
          setTextNodeValueIfChanged(children[3], mapAgent(children[3].nodeValue || ''));
          setTextNodeValueIfChanged(children[4], '。此操作无法撤销。桌面应用和您的 Google 账户中的数据不受影响，之后您仍可继续使用');
          setTextNodeValueIfChanged(children[5], mapAgent(children[5].nodeValue || ''));
          setTextNodeValueIfChanged(children[6], d6.includes('afterwards') || d6 === '。' ? '。' : d6);
          return true;
        }
      }
      return false;
    }

    // 锚点拼句仅用于“非空文本节点 + 内联锚点元素”混排句；纯元素兄弟列表（如菜单分组 <div>Version 2.39.0</div><div role="menuitem">Check for Updates</div>
    // 或并排 <span> 堆栈）与块级/列表项容器绝不应无缝拼接走整句/前缀正则，避免将未命中的兄弟项写入 translatedNodes 导致永久漏翻
    if (!slots.some(s => s.type === 'text')) return false;
    const containerRole = element.getAttribute ? (element.getAttribute('role') || '').trim().toLowerCase() : '';
    if (containerRole && COMBINED_SENTENCE_CONTAINER_BLOCK_ROLES.has(containerRole)) return false;
    for (let i = 0; i < anchors.length; i++) {
      const anchorEl = anchors[i].node;
      const anchorTag = (anchorEl.tagName || '').toUpperCase();
      if (COMBINED_SENTENCE_NON_INLINE_TAGS.has(anchorTag)) return false;
      const anchorRole = anchorEl.getAttribute ? (anchorEl.getAttribute('role') || '').trim().toLowerCase() : '';
      if (anchorRole && COMBINED_SENTENCE_NON_INLINE_ROLES.has(anchorRole)) return false;
    }

    let fullText = '';
    for (const child of children) {
      fullText += child.nodeType === Node.TEXT_NODE ? child.nodeValue : (child.textContent || '');
    }
    const key = fullText.trim();
    if (!key || !/[A-Za-z]/.test(key)) return false;

    let translated = Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : lowerDictionary.get(key.toLowerCase());
    if (!translated) translated = translateString(key);
    if (!translated || translated === key) return false;

    let probe = 0;
    for (const a of anchors) {
      const isReplayLeadingNum =
        probe === 0 &&
        /^\d+$/.test(a.anchorText) &&
        /^\d+\s+of\s+\d+(?:\s*·|$)/i.test(key) &&
        translated.indexOf(a.anchorText, 0) === 0;
      if (!a.anchorText || (a.anchorText.length < 2 && !isReplayLeadingNum)) return false;
      let idx = translated.indexOf(a.anchorText, probe);
      let matchedText = a.anchorText;
      let shouldTranslateAnchor = false;
      if (idx < 0 && !a.isProtectedAnchor) {
        const anchorCn = translateString(a.anchorText);
        if (anchorCn && anchorCn !== a.anchorText && anchorCn.length >= 2) {
          idx = translated.indexOf(anchorCn, probe);
          if (idx >= 0) {
            matchedText = anchorCn;
            shouldTranslateAnchor = true;
          }
        }
      }
      if (idx < 0) return false;
      a.start = idx;
      a.end = idx + matchedText.length;
      a.newAnchorText = shouldTranslateAnchor ? matchedText : null;
      probe = a.end;
    }

    // 按锚点区间校验每个非空译文片段是否都有对应文本槽位可承载（含 space 文本节点），杜绝中英文语序倒装导致的静默丢字或双锚点粘连
    const gapSlots = Array.from({ length: anchors.length + 1 }, () => []);
    let curGap = 0;
    for (const s of slots) {
      if (s.type === 'anchor') {
        curGap++;
      } else {
        gapSlots[curGap].push(s);
      }
    }

    const gapTexts = [];
    for (let g = 0; g <= anchors.length; g++) {
      const segStart = g === 0 ? 0 : anchors[g - 1].end;
      const segEnd = g < anchors.length ? anchors[g].start : translated.length;
      const segVal = translated.slice(segStart, segEnd);
      if (segVal.length > 0 && gapSlots[g].length === 0) {
        return false;
      }
      gapTexts.push(segVal);
    }

    for (let g = 0; g <= anchors.length; g++) {
      const list = gapSlots[g];
      if (list.length > 0) {
        // 优先回填至本区间首个非空 text 槽并清空周围 space 槽（兼容官方 6 节点空白夹层结构），仅当本区间全为 space 槽时才写回首个 space 槽（如双锚点间距）
        const targetSlot = list.find(item => item.type === 'text') || list[0];
        for (let j = 0; j < list.length; j++) {
          setTextNodeValueIfChanged(list[j].node, list[j] === targetSlot ? gapTexts[g] : '');
        }
      }
      if (g < anchors.length) {
        const anc = anchors[g];
        const targetLeaf = anc.leafTextNode || anc.node.firstChild;
        if (anc.newAnchorText && targetLeaf && targetLeaf.nodeType === Node.TEXT_NODE) {
          setTextNodeValueIfChanged(targetLeaf, anc.newAnchorText);
        } else if (targetLeaf && targetLeaf.nodeType === Node.TEXT_NODE) {
          // 显式记录原样保留的英文锚点，防止后续 translateNode 递归误译其内部名称（如对话/项目名 "Settings" / "Plan"）
          translatedNodes.set(targetLeaf, targetLeaf.nodeValue);
        }
      }
    }
    return true;
  }

  // 收集元素下安全的叶子文本节点（排除 SVG / STYLE / SCRIPT / MATH，绝不触碰 Element 结构；双上限早退防止 O(N*depth) 与空壳子树遍历）
  function collectSafeLeafTextNodes(rootEl, out, maxCount = 9, budget = { visited: 0, maxVisited: 32 }) {
    if (!rootEl || !rootEl.childNodes || out.length >= maxCount || budget.visited >= budget.maxVisited) return;
    for (let i = 0; i < rootEl.childNodes.length; i++) {
      if (out.length >= maxCount || budget.visited >= budget.maxVisited) return;
      const ch = rootEl.childNodes[i];
      if (ch.nodeType === Node.TEXT_NODE) {
        if (ch.nodeValue && ch.nodeValue.trim()) {
          out.push(ch);
          if (out.length >= maxCount) return;
        }
      } else if (ch.nodeType === Node.ELEMENT_NODE) {
        if (++budget.visited > budget.maxVisited) return;
        if (isNonComposerProtectedSelf(ch)) {
          continue;
        }
        collectSafeLeafTextNodes(ch, out, maxCount, budget);
      }
    }
  }

  // 判定文本节点是否位于 Swarm 未读分割线内（<div class="divider" data-testid="swarm-unread-divider">New</div>）
  function isSwarmUnreadDividerTextNode(node) {
    let cur = node && node.parentElement;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const tid = cur.getAttribute ? cur.getAttribute('data-testid') : null;
        if (tid === 'swarm-unread-divider') return true;
        if (cur.classList && cur.classList.contains('divider')) {
          const tag = (cur.tagName || '').toUpperCase();
          const role = cur.getAttribute ? cur.getAttribute('role') : null;
          if (tag !== 'BUTTON' && role !== 'button') return true;
        }
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  // 判定文本节点是否位于非按钮类角标胶囊内（如模型选择器 tagTitle 或步骤前缀 "New"）
  function isNewBadgeTextNode(node) {
    const parent = node && node.parentElement;
    if (!parent || typeof parent.closest !== 'function') return false;
    if (parent.closest('[data-testid="sidecar-new-button"]')) return false;
    const badgeEl = parent.closest('.rounded-full, .bg-secondary.rounded');
    if (!badgeEl) return false;
    const role = badgeEl.getAttribute ? badgeEl.getAttribute('role') : null;
    if ((badgeEl.tagName || '').toUpperCase() === 'BUTTON' || role === 'button') return false;
    return true;
  }

  // 判定文本节点是否位于上下文窗口用量明细面板内（此时 "Free" 指剩余 Token，而非计费档位“免费”）
  function isContextUsagePanelTextNode(node) {
    const parent = node && node.parentElement;
    if (!parent || typeof parent.closest !== 'function') return false;
    return Boolean(parent.closest('[data-testid="context-usage-panel"]'));
  }

  function isMcpStoreApprovedBadgeTextNode(node) {
    const el = node && node.parentElement;
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if ((el.tagName || '').toUpperCase() !== 'SPAN') return false;
    if (isMcpStoreRowTitleSelf(el)) return false;
    return hasAncestorTestIdWithin(el, t => t === 'mcp-store-row', 5);
  }

  const RELATIVE_TIME_UNITS = { m: '分钟', h: '小时', d: '天', w: '周', mo: '个月', y: '年' };

  function formatRelativeTime(value, compact) {
    if (value === (compact ? 'now' : 'just now')) return '刚刚';
    const pattern = compact ? /^(\d{1,4})(mo|[mhdwy])$/ : /^(\d{1,4})(mo|[mhdwy]) ago$/;
    const age = pattern.exec(value);
    return age ? age[1] + ' ' + RELATIVE_TIME_UNITS[age[2]] + '前' : null;
  }

  function isFinalAppButton(el) {
    if (el?.tagName !== 'BUTTON') return false;
    const id = el.getAttribute?.('data-testid');
    return id === 'computer-live-final-open-app' || id === 'computer-live-final-lightbox-open-app';
  }

  // 2.43：同一个锁定原因会用于权限按钮和独立的悬浮提示。静态项交给原词典。
  function remotePermissionReason(value) {
    if (Object.prototype.hasOwnProperty.call(dictionary, value)) return null;
    const m = /^(?:Loading ([^\r\n]+) permissions…|([^\r\n]+) permissions are unavailable|Change permissions on ([^\r\n]+))$/.exec(value);
    if (!m) return null;
    const name = m[1] || m[2] || m[3];
    if (/^(?:the )?remote computer$/i.test(name)) return null;
    if (m[1]) return '正在加载“' + name + '”的权限…';
    return m[2] ? '“' + name + '”的权限不可用' : '在“' + name + '”上更改权限';
  }

  function computerTaskStatus(value) {
    const task = /^(Starting|Started) (.+)$/.exec(value);
    // Computer Use 和 Browser Use 继续使用旧版内置译名。
    if (!task || task[2] === 'Computer Use' || task[2] === 'Browser Use') return null;
    return (task[1] === 'Starting' ? '正在启动 ' : '已启动 ') + task[2];
  }

  function scopedButtonLabel(el, value) {
    if (el.tagName !== 'BUTTON') return null;
    const id = el.getAttribute('data-testid');
    if (id === 'marketplace-switcher' && value.startsWith('Marketplace: ')) {
      return (dictionary['Marketplace'] || '扩展市场') + '：' + marketplaceName(value.slice('Marketplace: '.length));
    }
    if (id === 'project-selector-trigger' && value.startsWith('Select workspace, current: ')) {
      const rest = value.slice('Select workspace, current: '.length);
      if (rest === 'No Workspace') return '选择工作区，当前：无工作区';
      if (rest === 'New Workspace') return '选择工作区，当前：新建工作区';
      const name = readElementLabelWithoutIcons(el).trim();
      // 用可见名称确定徽章的边界，保留工作区名称自身的括号。
      return '选择工作区，当前：' + (name && rest.startsWith(name + ' (') && rest.endsWith(')')
        ? name + '（' + rest.slice(name.length + 2, -1) + '）' : rest);
    }
    if (id === 'permissions-selector-trigger' && el.getAttribute('aria-disabled') === 'true') {
      const preset = /^Agent permissions preset: ([^,\r\n]+), (.+)$/.exec(value);
      const reason = preset && remotePermissionReason(preset[2]);
      if (reason) return '智能体权限预设：' + (lowerDictionary.get(preset[1].toLowerCase()) || preset[1]) + '，' + reason;
    }
    if (id === 'computer-subagent-open-live' && value.endsWith(', Watch live')) {
      const status = computerTaskStatus(value.slice(0, -', Watch live'.length));
      if (status) return status + '，实时观看';
    }
    if (id === 'model-selector-trigger' || el.hasAttribute?.('data-model-selected')) {
      const count = /^(Select model, current: |Model: )((?:[3-9]|\d{2,}) models selected)$/.exec(value);
      if (count && count[2] === el.getAttribute('data-model-label')) {
        return (count[1] === 'Model: ' ? '模型：' : '选择模型，当前：') + translateString(count[2]);
      }
    }
    if (id === 'inline-artifact-comment-header') {
      const single = /^Comment on ([^\r\n]{1,160})\. Open$/.exec(value);
      if (single) return '针对“' + single[1] + '”的评论。打开';
      const multi = /^(\d+) comments on ([^\r\n]{1,160})\. Open$/.exec(value);
      if (multi) return '针对“' + multi[2] + '”的 ' + multi[1] + ' 条评论。打开';
    }
    return null;
  }

  function marketplaceName(value) {
    if (value === 'All marketplaces') return dictionary[value] || '所有扩展市场';
    if (value === 'Built-in marketplace') return dictionary[value] || '内置扩展市场';
    return value;
  }

  function marketplaceStatus(value) {
    const sep = ' · Maintained by ';
    const index = value.indexOf(sep);
    const status = index < 0 ? value : value.slice(0, index);
    const owner = index < 0 ? '' : ' · 由 ' + value.slice(index + sep.length) + ' 维护';
    if (status === 'Not synced yet') return '尚未同步' + owner;
    const m = /^(?:(\d[\d,]*) (?:plugins?|个插件)(?: · Synced ([^·\r\n]+))?|Synced ([^·\r\n]+))$/.exec(status);
    if (!m) return null;
    const count = m[1] ? m[1] + ' 个插件' : '';
    const time = m[2] || m[3];
    if (!time) return count + owner;
    const age = /^(\d+) (minute|hour|day|week|month|year)s? ago$/.exec(time);
    const when = age
      ? age[1] + ' ' + ({ minute: '分钟', hour: '小时', day: '天', week: '周', month: '个月', year: '年' })[age[2]] + '前'
      : ({ __proto__: null, now: '刚刚', yesterday: '昨天', 'last week': '上周', 'last month': '上个月', 'last year': '去年' })[time];
    return when ? (count ? count + ' · ' : '') + '上次同步：' + when + owner : null;
  }

  // 仅处理有明确界面标识的短词和名称插值，避免将用户的应用名、工具名等再次查词。
  function translateScopedText(el, value) {
    if (!el) return null;
    // Memory 也可能是文件夹、项目或对话标题。仅处理设置区，保留输入框中的 /memory 草稿。
    if (value === 'Memory') {
      if (el.tagName === 'H3' && el.parentElement?.parentElement?.parentElement?.nextElementSibling?.getAttribute?.('id') === 'memory') {
        return '记忆';
      }
      if (hasAncestorTestIdWithin(el, id => id === 'settings-memory-toggle-row', 8)) return '记忆';
    }
    if (value === 'Revert' || value === 'Enabled') {
      const id = value === 'Revert' ? 'auto-locale-butter-bar-revert' : 'chat-automation-card-enabled';
      if (el.getAttribute?.('data-testid') === id || hasAncestorTestIdWithin(el, t => t === id, 3)) {
        return value === 'Revert' ? '还原' : '已启用';
      }
    }
    if (el.classList?.contains('compact-tooltip') && el.getAttribute?.('role') === 'tooltip') {
      const reason = remotePermissionReason(value);
      if (reason) {
        // CompactTooltip 通过 portal 渲染，aria-describedby 可能晚于提示正文挂载。
        const buttons = el.ownerDocument?.querySelectorAll?.('button[data-testid="permissions-selector-trigger"][aria-disabled="true"]');
        for (const button of buttons || []) {
          const ids = button.getAttribute('aria-describedby');
          const label = button.getAttribute('aria-label') || '';
          if (ids ? ids.split(/\s+/).includes(el.getAttribute('id'))
                  : button.matches?.(':hover, :focus-visible') &&
                    (label.endsWith(', ' + value) || label.endsWith('，' + reason))) return reason;
        }
      }
    }
    if (value.startsWith('Always allow ') && hasAncestorTestIdWithin(el, (id, button) =>
        id === 'computer-app-policy-always' && button.tagName === 'BUTTON' && hasAttr(button, 'data-decision-row'), 3)) {
      return '始终允许 ' + value.slice('Always allow '.length);
    }
    if (el.tagName === 'DIV' && (value.includes('Synced ') || value.includes(' · Maintained by ')) &&
        el.classList?.contains('text-muted-foreground') &&
        hasAncestorTestIdWithin(el, id => id === 'add-marketplace-preview' || id.startsWith('manage-marketplace-row-'), 2)) {
      return marketplaceStatus(value);
    }
    if (value.startsWith('Display language was automatically set to ') &&
        hasAncestorTestIdWithin(el, id => id === 'auto-locale-butter-bar', 2)) {
      const locale = /^Display language was automatically set to (.+) based on your system settings\.$/.exec(value);
      if (locale) return '已根据您的系统设置将显示语言自动设为“' + locale[1] + '”。';
    }
    if (el.tagName === 'P') {
      if (value.endsWith(' has not synced yet. Its plugins show up here once it has.') &&
          hasAncestorTestIdWithin(el, id => id === 'marketplace-unsynced', 2)) {
        const name = value.slice(0, -' has not synced yet. Its plugins show up here once it has.'.length);
        return padCjk('', name, '尚未同步。同步后，其中的插件会显示在此处。');
      }
      if (value.startsWith('Choose what to bring over from ') &&
          hasAncestorTestIdWithin(el, id => id === 'settings-import-modal', 8)) {
        const app = /^Choose what to bring over from (.+)\. Your existing setup won't be affected\.$/.exec(value);
        if (app) return '请选择要从 ' + app[1] + ' 导入的内容。您现有的配置不会受到影响。';
      }
      if (value.includes('插件. Disabling or removing the bundle') && el.classList?.contains('text-sm') &&
          hasAncestorTestIdWithin(el, id => id === 'bundle-detail', 8)) {
        return translateString(value.replace(/^(\d+) 个插件\./, '$1 plugins.'));
      }
      if (value.includes('Managed by your organization.') && el.classList?.contains('text-sm') &&
          hasAncestorTestIdWithin(el, id => id === 'bundle-detail', 8)) {
        const bundle = /^(\d[\d,]*) (?:plugins?|个插件)\. Managed by your organization\.( Disabling the bundle turns off its plugins\.)?$/.exec(value);
        if (bundle) return bundle[1] + ' 个插件。由您的组织管理。' + (bundle[2] ? '停用此组合包会同时停用其中的插件。' : '');
      }
      if (el.getAttribute?.('data-testid') === 'automation-instructions-reads' && value.startsWith('Reads ')) {
        const sources = value.slice(6).replace(/, read-only$/, '（只读）');
        return '读取 ' + sources;
      }
      if (value.endsWith(', always on.') && value !== 'Runs a command, always on.' &&
          el.classList?.contains('leading-7') && el.classList.contains('text-[15px]') &&
          hasAncestorTestIdWithin(el, t => t === 'automation-detail-page' || t === 'sidecar-detail', 12)) {
        return value.slice(0, -', always on.'.length) + '（常驻运行）';
      }
      // 同一页面上的账户停用提示与 Google Cloud 条款对收集范围的表述不同。
      if (value.includes('general usage patterns') &&
          hasAncestorTestIdWithin(el, t => t === 'post-onboarding-terms-body', 12)) {
        const disabled = /^Telemetry is turned off for your account\. ([^\r\n]{1,80}) does not collect any of your prompts, content, or model responses but will still collect general usage patterns \(e\.g\., feature adoption, active user counts\)\.$/.exec(value);
        if (disabled) return '您的账户已关闭遥测功能。' + disabled[1] + ' 不会收集您的提示词、内容或模型回复，但仍会收集功能使用情况、活跃用户数等总体使用数据。';
        const analytics = /^([^\r\n]{1,80}) does not collect any of your prompts, content, or model responses but does collect general usage patterns such as feature adoption and active user counts \([“"]product analytics[”"]\)\. Telemetry data will be handled in accordance with the Google Privacy Policy\.$/.exec(value);
        if (analytics) return analytics[1] + ' 不会收集您的提示词、内容或模型回复，但会收集功能使用情况、活跃用户数等总体使用数据（“产品分析”）。遥测数据将按照《Google 隐私权政策》处理。';
      }
    }
    if (value.startsWith('Stream and control ') && hasAncestorTestIdWithin(el, t => t === 'sidecar-side-panel-callout', 6)) {
      const panel = /^Stream and control (.+) directly in the side pane\.$/.exec(value);
      if (panel) return '可直接在侧边窗格中查看 ' + panel[1] + ' 的实时画面并进行操作。';
    }
    if (el.tagName === 'SPAN') {
      if (value.includes(' can now ') && hasAncestorTestIdWithin(el, t => t === 'plugin-grant-card', 4)) {
        const grant = /^(.+?) can now (.+)$/.exec(value);
        if (grant) return grant[1] + padCjk(' 现在可以', grant[2], '');
      }
      if (value.endsWith(', read-only') && el.classList?.contains('leading-5') &&
          hasAncestorTestIdWithin(el, t => t === 'automation-settings-edit', 6)) {
        return value.slice(0, -', read-only'.length) + '（只读）';
      }
      const tid = el.getAttribute?.('data-testid');
      if (el.classList?.contains('truncate')) {
        if (el.parentElement?.getAttribute?.('data-testid') === 'marketplace-switcher') return marketplaceName(value);
        const option = el.parentElement?.parentElement?.getAttribute?.('data-testid');
        if (option?.startsWith('marketplace-switcher-option-') &&
            option !== 'marketplace-switcher-option-default' && option !== 'marketplace-switcher-option-all') return value;
      }
      if (hasAncestorTestIdWithin(el, id => id === 'inline-artifact-comment-header', 2)) {
        if (value === 'Comment on') return '评论于';
        const mCommentPrefix = /^(\d+) comments on$/.exec(value);
        if (mCommentPrefix) return mCommentPrefix[1] + ' 条评论于';
      }
      if (tid === 'computer-subagent-label') return computerTaskStatus(value);
      if (value.endsWith(')')) {
        const category = /^(Tools & setup|Chat sessions|MCP servers|Prompts) \((\d+|\d{1,3}(?:,\d{3})+)\)$/.exec(value);
        if (category && hasAncestorTestIdWithin(el, id => id.startsWith('settings-import-category-option-'), 6)) {
          const labels = { 'Tools & setup': '工具与配置', 'Chat sessions': '聊天会话', 'MCP servers': 'MCP 服务器', Prompts: '提示词' };
          return labels[category[1]] + '（' + category[2] + '）';
        }
      }
      if (tid === 'automation-next-run' || tid === 'automation-last-run-error' ||
          el.parentElement?.getAttribute?.('data-testid') === 'automation-last-run') {
        return formatRunTimestamp(value);
      }
      // 运行历史第二列为时间，第三列可能直接展示原始会话摘要。
      const row = el.parentElement?.parentElement;
      if (row?.getAttribute?.('data-testid') === 'automation-run') {
        if (el.classList?.contains('tabular-nums')) return formatRunTimestamp(value);
        if (el.classList?.contains('truncate')) {
          const outcome = row.getAttribute('data-outcome');
          if (outcome === 'running' && value.startsWith('Running: ')) return '正在运行：' + value.slice(9);
          if ((outcome === 'ok' && value !== 'Completed') || (outcome === 'unknown' && value !== 'Ran')) return value;
        }
      }
    }
    // 侧栏时间省略 ago，消息时间带日期提示。两者均限定到各自的时间标签。
    if (el.tagName === 'SPAN' && el.hasAttribute?.('data-screenshot-volatile')) {
      if (el.classList?.contains('tabular-nums') && el.classList.contains('text-right') &&
          hasAncestorTestIdWithin(el, t => t === 'conversation-row-sidebar', 8)) {
        return formatRelativeTime(value, true);
      }
      if (el.hasAttribute('data-tooltip-id') && el.classList?.contains('text-muted-foreground') &&
          el.classList.contains('whitespace-nowrap') && el.classList.contains('px-1')) {
        return formatRelativeTime(value, false);
      }
    }
    if (el.tagName === 'SPAN' && el.parentElement?.getAttribute?.('data-testid') === 'worked-for-collapsible') {
      const elapsed = /^(?:Worked for|已工作|处理用时) (\d+[dhms](?: \d+[hms]){0,2})$/.exec(value);
      if (elapsed) return '总耗时 ' + formatDurationCn(elapsed[1]);
    }
    // Amber 也可能是人名，仅翻译通知角标颜色切换按钮。
    if (el.tagName === 'BUTTON' && el.parentElement?.getAttribute?.('data-slot') === 'toggle-group' &&
        hasAncestorTestIdWithin(el, t => t === 'sidebar-notification-badge-color-setting-row', 6)) {
      if (value === 'Red') return '红色';
      if (value === 'Amber') return '琥珀色';
      if (value === 'Subtle') return '柔和';
    }
    if (value === 'Yes' && (el.getAttribute?.('data-testid') === 'home-migrate-card-yes' ||
        hasAncestorTestIdWithin(el, t => t === 'home-migrate-card-yes', 2))) return '前往导入';
    if (value.startsWith('Found ') && hasAncestorTestIdWithin(el, t => t === 'home-migrate-card', 4)) {
      const apps = /^Found (.+) on this computer\.$/.exec(value);
      if (apps) return '在本机检测到 ' + apps[1] + '。';
    }
    if (value.startsWith('Tools: ') && hasAncestorTestIdWithin(el, t => t === 'plugin-hooks-caution-list', 4)) {
      return '工具：' + value.slice(7);
    }
    if (value === 'Arguments' && el.tagName === 'H2' && hasAncestorTestIdWithin(el, t => t === 'automation-raw-args', 3)) {
      return '参数';
    }
    if (el.tagName === 'TIME' && (el.getAttribute?.('data-testid') === 'computer-live-final-timestamp' ||
        hasAncestorTestIdWithin(el, t => t === 'computer-live-final-lightbox', 8))) {
      if (value === 'Just now') return '刚刚';
      const minutes = /^([1-9]|[1-5]\d)m ago$/.exec(value);
      if (minutes) return minutes[1] + ' 分钟前';
    }
    if (value.startsWith('Open ') && value !== 'Open app' && (isFinalAppButton(el) || isFinalAppButton(el.parentElement))) {
      return '打开 ' + value.slice(5);
    }
    if (value.includes('\n\n') && hasAncestorTestIdWithin(el, t => t === 'telemetry-setting-row', 6)) {
      return value.split('\n\n').map(translateString).join('\n\n');
    }
    return null;
  }

  function translateTextNode(node) {
    const original = node.nodeValue;
    if (node.parentElement && node.parentElement.tagName === 'P' && trySettingsSearchEmptyTranslation(node.parentElement)) return;
    if (!original || !original.trim()) return;
    if (translatedNodes.get(node) === original) return;
    if (tryMcpSearchEmptyTranslation(node.parentElement)) return;
    const trimmed = original.trim();
    const scoped = translateScopedText(node.parentElement, trimmed);
    const translated = scoped !== null ? replaceTrimmed(original, trimmed, scoped)
      : (trimmed === 'New' && isSwarmUnreadDividerTextNode(node))
      ? replaceTrimmed(original, trimmed, '新消息')
      : (trimmed === 'New' && isNewBadgeTextNode(node))
        ? replaceTrimmed(original, trimmed, '新')
        : (trimmed === 'Free' && isContextUsagePanelTextNode(node))
          ? replaceTrimmed(original, trimmed, '剩余')
          : (trimmed === 'Approved' && isMcpStoreApprovedBadgeTextNode(node))
            ? replaceTrimmed(original, trimmed, '已批准')
            : translateString(original);
    if (original !== translated) {
      node.nodeValue = translated;
      translatedNodes.set(node, translated);
    } else {
      translatedNodes.set(node, original);
    }
  }

  const COMPOSER_ARIA_ALLOWED = new Set(['Message input']);
  const VOICE_BUTTON_ARIA_ALLOWED = new Set(['Start Voice mode', 'End Voice mode']);

  function isNonComposerProtectedSelf(cur, ignoreCursorText = false) {
    if (!cur || cur.nodeType !== Node.ELEMENT_NODE) return false;
    if (!ignoreCursorText && syncPassNonComposerSelfCache) {
      const hit = syncPassNonComposerSelfCache.get(cur);
      if (hit !== undefined) return hit;
    }
    const res = computeNonComposerProtectedSelf(cur, ignoreCursorText);
    if (!ignoreCursorText && syncPassNonComposerSelfCache) {
      syncPassNonComposerSelfCache.set(cur, res);
    }
    return res;
  }

  function computeNonComposerProtectedSelf(cur, ignoreCursorText) {
    const curTag = (cur.tagName || '').toUpperCase();
    const tid = cur.getAttribute ? (cur.getAttribute('data-testid') || '') : '';
    let ancMask;
    let isSelfMd;
    let parentTrigger;
    if (syncPassAncCache && cur !== document.body && cur !== document.documentElement) {
      const ctx = getPassAncContext(cur);
      ancMask = ctx.ancMask;
      const p = cur.parentElement;
      const pCtx = (p && p !== document.body && p !== document.documentElement)
        ? getPassAncContext(p)
        : EMPTY_ANC_CTX;
      isSelfMd = Boolean(
        (tid && PROTECTED_MARKDOWN_TESTIDS.has(tid)) ||
        (hasAttr(cur, 'data-markdown-root') && !ctx.inUiMarkdownChrome)
      );
      if (p && p !== document.body && p !== document.documentElement) {
        if (pCtx.directThinkingTrigger === undefined) {
          pCtx.directThinkingTrigger = findDirectThinkingTriggerChild(p);
        }
        parentTrigger = pCtx.directThinkingTrigger;
      } else {
        parentTrigger = null;
      }
    } else {
      isSelfMd = isProtectedMarkdownElement(cur);
    }
    if (CODE_OR_LITERAL_TAGS.has(curTag) || curTag === 'SCRIPT' || curTag === 'STYLE' || curTag === 'NOSCRIPT' || isFontIconElement(cur) || isSwarmProtectedElement(cur) || isSelfMd) {
      return true;
    }
    if (
      ((tid === 'project-header' || (curTag === 'BUTTON' && cur.getAttribute && cur.getAttribute('data-project-card') === 'true')) && !isSystemGroupProjectHeader(cur)) ||
      isProtectedProjectNameSelf(cur, tid, curTag, ancMask) ||
      isProtectedFileOrDirectorySelf(cur, tid, curTag, ancMask)
    ) {
      return true;
    }
    if (tid === 'user-message-content' || (tid && PROTECTED_CONTENT_CONTAINER_TESTIDS.has(tid))) return true;
    if (cur.getAttribute && (cur.getAttribute('role') === 'code' || hasCodeMarker(cur))) {
      return true;
    }
    if (cur.classList && (
      cur.classList.contains('group/user-input-step') ||
      cur.classList.contains('user-message') ||
      cur.classList.contains('thought-content') ||
      cur.classList.contains('thinking-content') ||
      cur.classList.contains('thought-box') ||
      cur.classList.contains('cursor-edit') ||
      (!ignoreCursorText && cur.classList.contains('cursor-text')) ||
      cur.classList.contains('monaco-editor') ||
      cur.classList.contains('editor-instance') ||
      cur.classList.contains('katex') ||
      cur.classList.contains('katex-display') ||
      cur.classList.contains('katex-html') ||
      cur.classList.contains('mjx-container')
    )) {
      return true;
    }
    if (cur.className && typeof cur.className === 'string') {
      const lowerClass = cur.className.toLowerCase();
      if (lowerClass.includes('code-line') || lowerClass.includes('view-line') || codeClassPattern.test(cur.className)) {
        return true;
      }
    }
    const trigger = parentTrigger !== undefined ? parentTrigger : findDirectThinkingTriggerChild(cur.parentElement);
    if (trigger && cur !== trigger && (!trigger.contains || !trigger.contains(cur))) {
      return true;
    }
    return false;
  }

  function isProtectedFromComposerLabel(node) {
    let cur = node && node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (syncPassNonComposerTreeCache) {
      if (!cur || cur === document.body || cur === document.documentElement) return false;
      const hit = syncPassNonComposerTreeCache.get(cur);
      if (hit !== undefined) return hit;
      const res = isNonComposerProtectedSelf(cur) || isProtectedFromComposerLabel(cur.parentElement);
      syncPassNonComposerTreeCache.set(cur, res);
      return res;
    }
    while (cur && cur !== document.body) {
      if (isNonComposerProtectedSelf(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function hasEditableAncestor(node) {
    let cur = node ? node.parentElement : null;
    while (cur && cur !== document.body) {
      if (isEditableSurface(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function translateComposerLabel(node, skipAncestorCheck = false) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE || !node.getAttribute) return;
    const label = node.getAttribute('aria-label');
    if (!label) return;
    const trimmed = label.trim();
    const upperTag = (node.tagName || '').toUpperCase();
    const role = node.getAttribute('role');
    const testId = node.getAttribute('data-testid');
    const scoped = scopedButtonLabel(node, trimmed);
    let eligible = false;
    let isComposerSurface = false;
    let isSelfSkippedControl = false;
    if (COMPOSER_ARIA_ALLOWED.has(trimmed)) {
      eligible = role === 'textbox' || role === 'combobox' || upperTag === 'TEXTAREA';
      isComposerSurface = eligible && isEditableSurface(node);
    } else if (VOICE_BUTTON_ARIA_ALLOWED.has(trimmed)) {
      eligible = upperTag === 'BUTTON';
    } else if (scoped !== null ||
        (upperTag === 'BUTTON' && testId === 'project-selector-trigger' && trimmed.startsWith('Select project, current: '))) {
      eligible = true;
      isSelfSkippedControl = testId === 'project-selector-trigger';
    } else if (upperTag === 'SVG' && role === 'img' && trimmed === 'Remote Control link') {
      eligible = true;
      isSelfSkippedControl = true;
    }
    if (!eligible) return;
    if (isComposerSurface) {
      // 官方 Lexical 编辑器本体带有 cursor-text 交互样式：仅豁免其自身 cursor-text，严格复用全部祖先保护链并拒绝嵌套编辑区
      if (isNonComposerProtectedSelf(node, true) || hasEditableAncestor(node)) return;
      if (!skipAncestorCheck && isProtectedFromComposerLabel(node.parentElement)) return;
    } else if (isSelfSkippedControl) {
      // project-selector-trigger 与二维码 SVG 自身命中保护剪枝，仅校验其父级祖先不在代码/消息隔离区内
      if (!skipAncestorCheck && isProtectedFromComposerLabel(node.parentElement)) return;
    } else if (!skipAncestorCheck && isProtectedFromComposerLabel(node)) {
      return;
    }
    const translated = scoped !== null ? replaceTrimmed(label, trimmed, scoped) : translateString(label);
    if (translated && translated !== label) {
      node.setAttribute('aria-label', translated);
    }
  }

  function isEditableSurface(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return Boolean(node.isContentEditable || (node.getAttribute && (
      node.getAttribute('contenteditable') === 'true' ||
      node.getAttribute('data-lexical-editor') === 'true'
    )));
  }

  function isComposerSubtreeRoot(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    if (node.classList && (node.classList.contains('chat-input') || node.classList.contains('input-area'))) {
      return true;
    }
    return isEditableSurface(node) || Boolean(node.getAttribute && (
      node.getAttribute('role') === 'textbox' ||
      node.getAttribute('role') === 'combobox'
    ));
  }

  function translateComposerLabelsInSubtree(rootNode) {
    if (!rootNode || rootNode.nodeType !== Node.ELEMENT_NODE) return;
    if (isEditableSurface(rootNode)) {
      translateComposerLabel(rootNode, false);
      return;
    }
    if (isProtectedFromComposerLabel(rootNode)) return;
    const walk = (el) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (isEditableSurface(el)) {
        // 抵达真实编辑区本体（contenteditable / Lexical）后仅尝试翻译其自身无障碍标签并立即剪枝，绝不遍历用户草稿子节点
        translateComposerLabel(el, true);
        return;
      }
      const elTag = (el.tagName || '').toUpperCase();
      if ((elTag === 'BUTTON' && el.getAttribute && el.getAttribute('data-testid') === 'project-selector-trigger') || elTag === 'SVG') {
        translateComposerLabel(el, true);
        return;
      }
      if (isNonComposerProtectedSelf(el)) return;
      translateComposerLabel(el, true);
      if (el.shadowRoot) {
        observeRoot(el.shadowRoot);
        const srChildren = el.shadowRoot.childNodes;
        for (let i = 0; srChildren && i < srChildren.length; i++) {
          walk(srChildren[i]);
        }
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i]);
      }
    };
    walk(rootNode);
  }

  const ARIA_EXACT_MEDIA_LABELS = {
    'Pause video': '暂停视频',
    'Play video': '播放视频',
    'Mute video': '将视频静音',
    'Unmute video': '取消视频静音',
    'Pause audio': '暂停音频',
    'Play audio': '播放音频',
    'Mute audio': '将音频静音',
    'Unmute audio': '取消音频静音',
    'Toggle loop': '切换循环播放',
    'Seek video': '跳转视频',
    'Seek audio': '跳转音频',
    'Open video': '打开视频',
    'Open audio': '打开音频',
    'Save audio': '保存音频',
    'Expand video': '展开视频'
  };

  // 仅限 aria-label 属性的插件/主题/市场动作标签（避免正文标题如 "Adding React Router" / "Details for my workflow" 被误译）
  function translateAriaActionLabel(text) {
    if (!text || typeof text !== 'string') return text;
    const trimmed = text.trim();
    if (Object.prototype.hasOwnProperty.call(dictionary, trimmed)) {
      return replaceTrimmed(text, trimmed, dictionary[trimmed]);
    }
    const lowerHit = lowerDictionary.get(trimmed.toLowerCase());
    if (lowerHit !== undefined) {
      return replaceTrimmed(text, trimmed, lowerHit);
    }
    if (Object.prototype.hasOwnProperty.call(ARIA_EXACT_MEDIA_LABELS, trimmed)) {
      return replaceTrimmed(text, trimmed, ARIA_EXACT_MEDIA_LABELS[trimmed]);
    }
    const mAria = trimmed.match(/^(Adding|Enabling|Apply|Applied)\s+([^\r\n]{1,80})$/);
    if (mAria) {
      const prefixMap = {
        Adding: '正在添加 ',
        Enabling: '正在启用 ',
        Apply: '应用 ',
        Applied: '已应用 '
      };
      const fixed = prefixMap[mAria[1]] + mAria[2];
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mPluginsIn = trimmed.match(/^Plugins in ([^\r\n]{1,80})$/);
    if (mPluginsIn) {
      const cat = mPluginsIn[1];
      const catCn = translateString(cat);
      const fixed = cat === 'Featured'
        ? '精选插件'
        : (/[A-Za-z0-9]$/.test(catCn) ? catCn + ' 插件' : catCn + '插件');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mDetailsFor = trimmed.match(/^Details for ([^\r\n]{1,80})$/);
    if (mDetailsFor) {
      const targetCn = translateString(mDetailsFor[1]);
      const fixed = '查看 ' + targetCn + ' 的详情';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mInstall = trimmed.match(/^Install ([^\r\n.!?]{1,80})$/);
    if (mInstall && !/\b(?:or|and|to|in|from|with|for|into|on|by)\b/i.test(mInstall[1])) {
      const targetCn = translateString(mInstall[1]);
      const fixed = '安装 ' + targetCn;
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mPermFor = trimmed.match(/^Permission for ([^\r\n]{1,80})$/);
    if (mPermFor) {
      const app = mPermFor[1];
      const fixed = app + (/[\u4e00-\u9fff]$/.test(app) ? '的权限' : ' 的权限');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mUploadRemote = trimmed.match(/^Upload ([^\r\n]{1,80}) to Remote$/);
    if (mUploadRemote) {
      const name = mUploadRemote[1];
      const fixed = '将 ' + name + ' 上传至远程';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mRelaunch = trimmed.match(/^Relaunch ([^\r\n]{1,80}) for ([^\r\n]{1,80})$/);
    if (mRelaunch) {
      const paneCn = translateString(mRelaunch[2]);
      const fixed = mRelaunch[1].toLowerCase() === 'the app'
        ? padCjk('为', paneCn, '重新启动应用')
        : padCjk('为', paneCn, '重新启动 ' + mRelaunch[1]);
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mCookiesFor = trimmed.match(/^(Import|Update) cookies for ([^\r\n]{1,120})$/);
    if (mCookiesFor) {
      const fixed = (mCookiesFor[1] === 'Import' ? '导入 ' : '更新 ') + mCookiesFor[2] + ' 的 Cookie';
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTrust = trimmed.match(/^Trust ([^\r\n]{1,160})$/);
    if (mTrust) {
      const fixed = '信任 ' + mTrust[1];
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mMoreActions = trimmed.match(/^More actions for ([^\r\n]{1,120})$/);
    if (mMoreActions) {
      const target = mMoreActions[1];
      const fixed = target + (/[\u4e00-\u9fff]$/.test(target) ? '的更多操作' : ' 的更多操作');
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mFilterSkills = trimmed.match(/^Filter skills and rules:\s*([^\r\n]{1,60})$/);
    if (mFilterSkills) {
      const catRaw = mFilterSkills[1].trim();
      const catMap = { All: '全部', Personal: '个人', Workspace: '工作区', Global: '全局', 'Built-in': '内置', Plugin: '插件', Remote: '远程', Local: '本地' };
      const fixed = '筛选技能与规则：' + (catMap[catRaw] || translateString(catRaw));
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTabAction = trimmed.match(/^(Mute|Unmute|Unpin) ([^\r\n]{1,120})$/);
    if (mTabAction) {
      const opMap = { Mute: '静音', Unmute: '取消静音', Unpin: '取消固定' };
      const targetMap = { Browser: '浏览器', Tab: '标签页', Preview: '预览', Terminal: '终端', Project: '项目', Workspace: '工作区' };
      const rawTarget = mTabAction[2];
      const mapped = targetMap[rawTarget];
      const fixed = mapped ? opMap[mTabAction[1]] + mapped : opMap[mTabAction[1]] + ' ' + rawTarget;
      return replaceTrimmed(text, trimmed, fixed);
    }
    const mTabRole = trimmed.match(/^(Browser|Preview|Files|Review|Changes|Overview|Terminal|Artifacts|Console|Output|Problems|Side Question) tab(?:,\s*([^\r\n]{1,60}))?$/);
    if (mTabRole) {
      const tabMap = {
        Browser: '浏览器', Preview: '预览', Files: '文件', Review: '审核', Changes: '变更',
        Overview: '概览', Terminal: '终端', Artifacts: '产物', Console: '控制台',
        Output: '输出', Problems: '问题', 'Side Question': '侧边提问'
      };
      const suffix = mTabRole[2] ? '，' + translateString(mTabRole[2]) : '';
      const fixed = tabMap[mTabRole[1]] + '标签页' + suffix;
      return replaceTrimmed(text, trimmed, fixed);
    }
    // v2.41.1 仅限 aria-label 的操作动词标签（严禁放入全局 translateString，避免正文误译）
    // 先尝试无标题形式，避免把末尾单独的 “N more” 当作文件名。
    const mAriaOpenMedia = trimmed.match(/^Open (image|video) (\d+) of (\d+)(?:,\s*([^\r\n]{1,160}?))??(?:,\s*(\d+) more)?$/);
    if (mAriaOpenMedia) {
      const head = (mAriaOpenMedia[1] === 'image' ? '打开图片 ' : '打开视频 ') + mAriaOpenMedia[2] + ' / ' + mAriaOpenMedia[3];
      const mid = mAriaOpenMedia[4] ? '：' + mAriaOpenMedia[4] : '';
      const extra = mAriaOpenMedia[5] ? '，还有 ' + mAriaOpenMedia[5] + ' 项' : '';
      return replaceTrimmed(text, trimmed, head + mid + extra);
    }
    const mAriaViewAttach = trimmed.match(/^View (image|video) attachment (\d+)$/);
    if (mAriaViewAttach) {
      return replaceTrimmed(text, trimmed, (mAriaViewAttach[1] === 'image' ? '查看图片附件 ' : '查看视频附件 ') + mAriaViewAttach[2]);
    }
    const mAriaRunNow = trimmed.match(/^Run ([^\r\n]{1,120}) now$/);
    if (mAriaRunNow) {
      return replaceTrimmed(text, trimmed, '立即运行“' + mAriaRunNow[1] + '”');
    }
    const mAriaThreads = trimmed.match(/^(Expand|Collapse) threads for ([^\r\n]{1,120})$/);
    if (mAriaThreads) {
      return replaceTrimmed(text, trimmed, (mAriaThreads[1] === 'Expand' ? '展开 ' : '折叠 ') + mAriaThreads[2] + ' 的话题');
    }
    const mAriaRevPerm = trimmed.match(/^Review permissions for ([^\r\n]{1,120})$/);
    if (mAriaRevPerm) {
      return replaceTrimmed(text, trimmed, '审查 ' + mAriaRevPerm[1] + ' 的权限');
    }
    const mAriaResetDef = trimmed.match(/^Reset ([^\r\n]{1,120}) to default$/);
    if (mAriaResetDef) {
      return replaceTrimmed(text, trimmed, '将“' + mAriaResetDef[1] + '”重置为默认');
    }
    const mAriaRemList = trimmed.match(/^Remove ([^\r\n]{1,120}) from list$/);
    if (mAriaRemList) {
      return replaceTrimmed(text, trimmed, '从列表中移除“' + mAriaRemList[1] + '”');
    }
    const mAriaMoveLang = trimmed.match(/^Move ([^\r\n]{1,80}) (earlier|later)$/);
    if (mAriaMoveLang) {
      return replaceTrimmed(text, trimmed, '将 ' + mAriaMoveLang[1] + (mAriaMoveLang[2] === 'earlier' ? ' 向前移动' : ' 向后移动'));
    }
    const mAriaShowFolder = trimmed.match(/^Show ([^\r\n]{1,160}) in folder$/);
    if (mAriaShowFolder) {
      return replaceTrimmed(text, trimmed, '在文件夹中显示“' + mAriaShowFolder[1] + '”');
    }
    const mAriaAddLabel = trimmed.match(/^Add label for ([^\r\n]{1,120})$/);
    if (mAriaAddLabel) {
      return replaceTrimmed(text, trimmed, '为 ' + mAriaAddLabel[1] + ' 添加标签');
    }
    const mAriaSelectAll = trimmed.match(/^Select all in ([^\r\n]{1,120})$/);
    if (mAriaSelectAll) {
      return replaceTrimmed(text, trimmed, '全选“' + mAriaSelectAll[1] + '”中的所有项');
    }
    const mAriaDelSideQ = trimmed.match(/^Delete side question:\s*([^\r\n]{1,160})$/);
    if (mAriaDelSideQ) {
      return replaceTrimmed(text, trimmed, '删除分支问题：' + mAriaDelSideQ[1]);
    }
    const mAriaOpenSub = trimmed.match(/^Open ([^\r\n]{1,80}) (skill|panel)$/);
    if (mAriaOpenSub) {
      return replaceTrimmed(text, trimmed, '打开 ' + mAriaOpenSub[1] + (mAriaOpenSub[2] === 'skill' ? ' 技能' : ' 面板'));
    }
    const mAriaFullScr = trimmed.match(/^View ([^\r\n]{1,120}) full screen$/);
    if (mAriaFullScr) {
      return replaceTrimmed(text, trimmed, '全屏查看 ' + mAriaFullScr[1]);
    }
    const mAriaOpenAuto = trimmed.match(/^Open ([^\r\n]{1,120}) automation details$/);
    if (mAriaOpenAuto) {
      return replaceTrimmed(text, trimmed, '打开“' + mAriaOpenAuto[1] + '”自动化详情');
    }
    const mAriaVerb = trimmed.match(/^(Pause|Resume|Restart|Delete|Toggle|Reconnect|Disconnect|Enable|Connect|Close|Inspect|Focus|Capture|Untrust|Download|Update|Updating|Dismiss|Unpair) ([^\r\n]{1,120})$/);
    if (mAriaVerb) {
      const vMap = {
        Pause: '暂停', Resume: '恢复', Restart: '重启', Delete: '删除', Toggle: '切换',
        Reconnect: '重新连接', Disconnect: '断开连接：', Enable: '启用', Connect: '连接',
        Close: '关闭', Inspect: '检查', Focus: '切换到', Capture: '截取', Untrust: '取消信任',
        Download: '下载', Update: '更新', Updating: '正在更新', Dismiss: '关闭', Unpair: '取消配对'
      };
      const pfx = vMap[mAriaVerb[1]];
      const fixed = pfx.endsWith('：') ? pfx + mAriaVerb[2] : pfx + ' ' + mAriaVerb[2];
      return replaceTrimmed(text, trimmed, fixed);
    }
    return text;
  }

  // 只翻译官方媒体控件的默认说明；图片描述、聊天正文和编辑区仍走原有保护逻辑。
  const MEDIA_PREVIEW = '[class~="group/media"] > div > div';
  const MEDIA_PREVIEW_TRIGGER = MEDIA_PREVIEW + '[role="button"][aria-label]';
  const ARTIFACT_IMAGE = MEDIA_PREVIEW + ' > img.object-contain[alt]';
  const GENERATED_IMAGE = 'button[class~="max-w-[250px]"] > img.object-contain[alt]';
  const UPLOADED_IMAGE = '[data-testid="user-message-media-scroll"] button[data-no-scroll-jump][data-tooltip-id] > img[alt]';
  const MEDIA_SELECTOR = [MEDIA_PREVIEW_TRIGGER, ARTIFACT_IMAGE, GENERATED_IMAGE, UPLOADED_IMAGE].join(', ');
  const MEDIA_CONTENT = '[data-markdown-root], [data-testid="user-input-step"]';
  const MEDIA_PROTECTED = 'pre, code, [role="code"], [data-language], [data-code], [data-line], [data-line-number], [data-testid="user-message-content"], .chat-input, .input-area';

  function translateMediaAccessibility(el, attrName, original) {
    if (!el || !el.matches) return original;
    let translated;
    if (attrName === 'aria-label') {
      if ((original === 'Open image preview' || original === 'Open video preview') && el.matches(MEDIA_PREVIEW_TRIGGER)) {
        translated = original === 'Open image preview' ? '打开图片预览' : '打开视频预览';
      } else if (el.matches(MEDIA_PREVIEW_TRIGGER)) {
        const mediaIndexedExtra = /^(Open image preview|Open video preview)\s+(\d+)\s+of\s+(\d+)(?:,\s*([^\r\n]{1,160}?))?,\s*(\d+)\s+more$/.exec(original);
        if (mediaIndexedExtra) {
          const head = (mediaIndexedExtra[1] === 'Open image preview' ? '打开图片预览 ' : '打开视频预览 ') + mediaIndexedExtra[2] + ' / ' + mediaIndexedExtra[3];
          const mid = mediaIndexedExtra[4] ? '：' + mediaIndexedExtra[4] : '';
          translated = head + mid + '，还有 ' + mediaIndexedExtra[5] + ' 项';
        } else {
          const mediaIndexed = /^(Open image preview|Open video preview)\s+(\d+)\s+of\s+(\d+)(?:,\s*([^\r\n]{1,160}))?$/.exec(original);
          if (mediaIndexed) {
            const head = (mediaIndexed[1] === 'Open image preview' ? '打开图片预览 ' : '打开视频预览 ') + mediaIndexed[2] + ' / ' + mediaIndexed[3];
            translated = mediaIndexed[4] ? head + '：' + mediaIndexed[4] : head;
          } else {
            const mediaNamed = /^(Open image preview|Open video preview)\s+([^\r\n]{1,160})$/.exec(original);
            if (mediaNamed) {
              translated = (mediaNamed[1] === 'Open image preview' ? '打开图片预览：' : '打开视频预览：') + mediaNamed[2];
            }
          }
        }
      }
    }
    if (attrName === 'alt') {
      if (original.startsWith('Final result screenshot') && el.tagName === 'IMG' &&
          /^computer-live-final-(?:lightbox-)?image$/.test(el.getAttribute('data-testid') || '')) {
        translated = translateString(original);
      } else if (original === 'Artifact image' && el.matches(ARTIFACT_IMAGE)) {
        translated = '产物图片';
      } else if ((original === 'Generated media' || original === 'Generated image preview') && el.matches(GENERATED_IMAGE)) {
        translated = original === 'Generated media' ? '生成的媒体' : '生成的图片预览';
      } else {
        const match = /^User uploaded media ([1-9]\d*)$/.exec(original);
        if (match && el.matches(UPLOADED_IMAGE)) translated = '用户上传的媒体 ' + match[1];
      }
    }
    return translated && !el.isContentEditable && !(el.closest && el.closest(MEDIA_PROTECTED)) ? translated : original;
  }

  function translateProtectedMediaAttr(el, attrName) {
    const original = el && el.getAttribute ? el.getAttribute(attrName) : null;
    if (!original) return;
    const translated = translateMediaAccessibility(el, attrName, original);
    if (translated !== original) el.setAttribute(attrName, translated);
  }

  // 媒体控件可出现在受保护的 Markdown 和用户消息外框内，只处理匹配的属性。
  function translateProtectedMediaInSubtree(root) {
    if (!root || !root.querySelectorAll || !root.matches || !root.closest || root.isContentEditable || !root.closest(MEDIA_CONTENT) || root.closest(MEDIA_PROTECTED)) return;
    const translate = el => translateProtectedMediaAttr(el, el.tagName === 'IMG' ? 'alt' : 'aria-label');
    if (root.matches(MEDIA_SELECTOR)) translate(root);
    root.querySelectorAll(MEDIA_SELECTOR).forEach(translate);
  }

  const translatedAttrs = new WeakMap();

  function rememberAttrState(el, attrName, value) {
    let snap = translatedAttrs.get(el);
    if (!snap) {
      snap = Object.create(null);
      translatedAttrs.set(el, snap);
    }
    snap[attrName] = value;
  }

  function translateElementAttr(el, attrName) {
    if (!el || !el.getAttribute) return;
    if (attrName === 'value') return;
    if (el.hasAttribute && !el.hasAttribute(attrName)) return;
    const original = el.getAttribute(attrName);
    if (!original) return;
    const cachedSnap = translatedAttrs.get(el);
    if (cachedSnap && cachedSnap[attrName] === original) return;
    if (attrName === 'title') {
      const testId = el.getAttribute('data-testid') || '';
      // 上次运行的时间戳 title 是原始会话摘要。
      if (el.tagName === 'SPAN' && el.parentElement?.getAttribute?.('data-testid') === 'automation-last-run') {
        rememberAttrState(el, attrName, original);
        return;
      }
      // 侧栏智能体菜单外层 span[title] 为智能体名称/身份，禁止误翻
      if (el.parentElement && el.parentElement.getAttribute && el.parentElement.getAttribute('data-testid') === 'sidebar-agents-show-item') {
        rememberAttrState(el, attrName, original);
        return;
      }
      // 权限触发命令父容器 title、自定义 MCP 服务器行 title 与侧栏智能体话题行 title 为原始命令/URL/用户话题标题，禁止误翻
      if (
        testId === 'permission-trigger-command' ||
        testId === 'mcp-server-row' ||
        testId.startsWith('sidebar-agent-thread-') ||
        hasAttr(el, 'data-sidebar-agent-thread-id')
      ) {
        rememberAttrState(el, attrName, original);
        return;
      }
      // 行内产物评论头按钮的 title 保留原始文档/产物标题，仅翻译外层评论数框架
      if (testId === 'inline-artifact-comment-header') {
        const mSingle = /^Comment on ([^\r\n]{1,160})$/.exec(original);
        const mMulti = !mSingle && /^(\d+) comments on ([^\r\n]{1,160})$/.exec(original);
        const fixedTitle = mSingle
          ? '针对“' + mSingle[1] + '”的评论'
          : (mMulti ? '针对“' + mMulti[2] + '”的 ' + mMulti[1] + ' 条评论' : original);
        if (fixedTitle !== original) {
          el.setAttribute(attrName, fixedTitle);
          rememberAttrState(el, attrName, fixedTitle);
        } else {
          rememberAttrState(el, attrName, original);
        }
        return;
      }
      // 侧栏智能体行 title 仅汉化末尾 (Disabled) 后缀，严格保留前置智能体名/身份
      if (testId.startsWith('sidebar-agent-row-')) {
        if (original.endsWith(' (Disabled)')) {
          const fixedTitle = original.slice(0, -11) + '（已禁用）';
          el.setAttribute(attrName, fixedTitle);
          rememberAttrState(el, attrName, fixedTitle);
        } else {
          rememberAttrState(el, attrName, original);
        }
        return;
      }
    }
    if (attrName === 'aria-label') {
      const testId = el.getAttribute('data-testid');
      if (el.tagName === 'VIDEO' && hasAncestorTestIdWithin(el, t => t === 'inline-video-player', 3) &&
          original !== 'Generated media' && original !== '生成的媒体') {
        rememberAttrState(el, attrName, original);
        return;
      }
      if (el.tagName === 'BUTTON' && testId === 'mcp-app-context-group-item-remove') {
        const label = original.replace(/^Remove (?=[\s\S])/, '移除 ');
        if (label !== original) el.setAttribute(attrName, label);
        rememberAttrState(el, attrName, label);
        return;
      }
      if (el.tagName === 'INPUT' && testId === 'agent-remote-session-search-input' &&
          el.getAttribute('role') === 'searchbox') {
        // 只翻译控件的默认名称，调用方传入的搜索名称保留原文。
        if (original === 'Search messages in this chat') {
          el.setAttribute(attrName, '搜索此对话中的消息');
          rememberAttrState(el, attrName, '搜索此对话中的消息');
        } else {
          rememberAttrState(el, attrName, original);
        }
        return;
      }
      if (el.tagName === 'BUTTON' && testId === 'conversations-palette-filter-trigger') {
        const active = /^Sort and filter conversations \(([1-9]\d*) active\)$/.exec(original);
        if (active) {
          const fixedFilter = '排序并筛选对话（已启用 ' + active[1] + ' 项）';
          el.setAttribute(attrName, fixedFilter);
          rememberAttrState(el, attrName, fixedFilter);
          return;
        }
      }
    }
    if (attrName === 'alt' || attrName === 'aria-label') {
      const media = translateMediaAccessibility(el, attrName, original);
      if (media !== original) {
        el.setAttribute(attrName, media);
        rememberAttrState(el, attrName, media);
        return;
      }
      if (attrName === 'alt') {
        rememberAttrState(el, attrName, original);
        return;
      }
    }
    // 官方权限规则内联编辑器 (main.js) 通过 onBlur relatedTarget.getAttribute("aria-label") === "Cancel" 区分取消与失焦保存
    // 兼容按钮直接位于行内或嵌套在紧凑按钮组容器内的两种 DOM 层级
    if (
      attrName === 'aria-label' &&
      original === 'Cancel' &&
      (el.tagName || '').toUpperCase() === 'BUTTON'
    ) {
      let rowCur = el.parentElement;
      for (let hop = 0; hop < 2 && rowCur && rowCur !== document.body; hop++) {
        if (
          !(rowCur.childElementCount > 8) &&
          typeof rowCur.querySelector === 'function' &&
          rowCur.querySelector('input')
        ) {
          return;
        }
        rowCur = rowCur.parentElement;
      }
    }
    if (attrName === 'aria-label' && el.getAttribute('data-testid') === 'mcp-server-configure') {
      const missing = /^Configure (.+), values missing$/.exec(original);
      if (missing) {
        const label = '配置 ' + missing[1] + '（部分配置项缺失）';
        el.setAttribute(attrName, label);
        rememberAttrState(el, attrName, label);
        return;
      }
    }
    const scoped = attrName === 'aria-label' ? scopedButtonLabel(el, original)
      : attrName === 'title' && isFinalAppButton(el) ? translateScopedText(el, original) : null;
    let translated = scoped ?? translateString(original);
    if (translated === original && attrName === 'aria-label') {
      translated = translateAriaActionLabel(original);
    }
    if (original !== translated) {
      el.setAttribute(attrName, translated);
      rememberAttrState(el, attrName, translated);
    } else if (!(attrName === 'aria-label' && original === 'Cancel')) {
      rememberAttrState(el, attrName, original);
    }
  }

  function translateElementBasicAttrs(el) {
    translateElementAttr(el, 'placeholder');
    translateElementAttr(el, 'title');
    translateElementAttr(el, 'aria-label');
  }

  function translateUserStepCarvedOutSubtrees(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    if (isProtectedFromComposerLabel(rootEl.parentElement)) return;
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 12) return;
      const tid = el.getAttribute ? el.getAttribute('data-testid') : null;
      if (tid === 'user-message-content') return;
      if (tid && USER_STEP_CARVED_OUT_TESTIDS.has(tid)) {
        translateNode(el);
        return;
      }
      if (el !== rootEl && isProtectedElementSelf(el) && isTerminalProtectedSelf(el)) {
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateMarkdownCarvedOutSubtrees(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    if (isProtectedFromComposerLabel(rootEl.parentElement)) return;
    const rootTid = rootEl.getAttribute ? (rootEl.getAttribute('data-testid') || '') : '';
    // 限定表格弹窗自身及标题。绝不把整个弹窗加入放行列表，否则表格正文也会被改写。
    if (rootTid === 'markdown-table-modal') {
      if (rootEl.getAttribute('aria-label') === 'Expanded table') translateElementAttr(rootEl, 'aria-label');
      const header = rootEl.firstElementChild || rootEl.firstChild;
      const title = header?.firstElementChild || header?.firstChild;
      if (title?.tagName === 'SPAN' && title.classList?.contains('select-none') &&
          title.firstChild?.nodeType === Node.TEXT_NODE && title.firstChild.nodeValue === 'Table') {
        setTextNodeValueIfChanged(title.firstChild, '表格');
      }
    }
    if (rootTid && MARKDOWN_CARVED_OUT_TESTIDS.has(rootTid)) {
      if (findMarkdownCarvedOutAncestor(rootEl) === rootEl) {
        translateNode(rootEl);
      }
      return;
    }
    if (typeof rootEl.querySelectorAll === 'function') {
      const hits = rootEl.querySelectorAll(MARKDOWN_CARVED_OUT_SELECTOR);
      for (let i = 0; i < hits.length; i++) {
        if (findMarkdownCarvedOutAncestor(hits[i]) === hits[i]) {
          translateNode(hits[i]);
        }
      }
      return;
    }
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 16) return;
      if (isMarkdownCarveOutBlockerEl(el)) return;
      const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
      if (tid && MARKDOWN_CARVED_OUT_TESTIDS.has(tid)) {
        if (findMarkdownCarvedOutAncestor(el) === el) {
          translateNode(el);
        }
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateMcpStoreTitleBadges(titleEl) {
    if (!titleEl || !titleEl.childNodes) return;
    for (let i = 0; i < titleEl.childNodes.length; i++) {
      const ch = titleEl.childNodes[i];
      if (isMcpStoreTrustBadgeSpan(ch)) {
        translateNode(ch);
      }
    }
  }

  function translateProjectHeaderOfflineBadges(rootEl) {
    if (!rootEl || rootEl.nodeType !== Node.ELEMENT_NODE) return;
    const walk = (el, depth) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || depth > 8) return;
      const tid = el.getAttribute ? el.getAttribute('data-testid') : '';
      if (tid === 'project-header-offline' || (tid === 'project-header-machine' && isSystemProjectHeaderMachine(el))) {
        translateNode(el);
        return;
      }
      const children = el.childNodes;
      for (let i = 0; children && i < children.length; i++) {
        walk(children[i], depth + 1);
      }
    };
    walk(rootEl, 0);
  }

  function translateNode(node) {
    if (!node) return;
    if (syncPassDepth === 0) {
      beginSyncPass();
      try {
        translateNode(node);
      } finally {
        endSyncPass();
      }
      return;
    }

    // 针对 INPUT / TEXTAREA：在确认其父容器不处于受保护代码区/用户消息区后，仅翻译其静态提示属性并立即返回
    if (node.nodeType === Node.ELEMENT_NODE) {
      const upperTag = (node.tagName || '').toUpperCase();
      if (upperTag === 'INPUT' || upperTag === 'TEXTAREA') {
        if (!node.parentElement || !shouldSkipNode(node.parentElement)) {
          ['placeholder', 'title', 'aria-label'].forEach(attr => translateElementAttr(node, attr));
        } else {
          translateComposerLabel(node);
        }
        return;
      }
    }

    if (shouldSkipNode(node)) {
      // 输入区仍跳过正文，只处理已知控件的辅助功能名称（穿透 .chat-input / .input-area 容器但不触碰任何文本节点）。
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (isComposerSubtreeRoot(node)) {
          translateComposerLabelsInSubtree(node);
        } else {
          translateComposerLabel(node);
        }
        translateProtectedMediaInSubtree(node);
        if (node.classList && (node.classList.contains('group/user-input-step') || node.classList.contains('user-message'))) {
          translateUserStepCarvedOutSubtrees(node);
        } else if (isProtectedMarkdownElement(node) || hasAncestorMarkdownRoot(node)) {
          translateMarkdownCarvedOutSubtrees(node);
        } else if (isMcpStoreRowTitleSelf(node)) {
          translateMcpStoreTitleBadges(node);
        } else if (isUserProjectHeader(node)) {
          translateProjectHeaderOfflineBadges(node);
        }
      }
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      translateTextNode(node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // 普通元素通过 shouldSkipNode 后仅执行一次属性汉化（绝不翻译 value 属性，防止破坏 <option value="..."> 枚举值）
      translateElementBasicAttrs(node);
      if (node.tagName === 'IMG') translateElementAttr(node, 'alt');

      const childNodes = node.childNodes;
      const childLen = childNodes ? childNodes.length : 0;

      // 空状态提示收敛（仅多子节点拆分形态才收集叶子文本，单文本节点直接由下方 translateTextNode O(1) 命中词典）
      if (childLen >= 2 && node !== document.body && node !== document.documentElement && !(node.childElementCount > 12)) {
        const leafTexts = [];
        collectSafeLeafTextNodes(node, leafTexts, 9);
        if (leafTexts.length >= 1 && leafTexts.length <= 8) {
          const joinedLeafText = leafTexts.map(t => t.nodeValue).join('').trim();
          const emptyStateMatch = joinedLeafText.match(/^No\s+(automations?|automation|自动化|conversations?|conversation|对话|groups?|group|分组)\s+yet[.。]?$/i);
          if (emptyStateMatch) {
            const emptyStateMap = {
              automations: '暂无自动化',
              automation: '暂无自动化',
              '自动化': '暂无自动化',
              conversations: '暂无对话',
              conversation: '暂无对话',
              '对话': '暂无对话',
              groups: '暂无分组',
              group: '暂无分组',
              '分组': '暂无分组'
            };
            const targetText = emptyStateMap[emptyStateMatch[1].toLowerCase()] || '暂无自动化';
            leafTexts[0].nodeValue = targetText;
            translatedNodes.set(leafTexts[0], targetText);
            for (let i = 1; i < leafTexts.length; i++) {
              leafTexts[i].nodeValue = '';
              translatedNodes.set(leafTexts[i], '');
            }
            return;
          }
        }
      }

      // 引导页分段文案优先，命中后不再走组合句兜底（仅 2~16 个子节点时才存在多段合句场景）
      if (childLen >= 2 && childLen <= 16) {
        if (!tryOnboardingCopyTranslation(node)) {
          tryCombinedSentenceTranslation(node);
        }
      }

      if (node.shadowRoot) {
        observeRoot(node.shadowRoot);
        translateNode(node.shadowRoot);
      }
      if (childNodes) {
        for (let i = 0; i < childNodes.length; i++) {
          translateNode(childNodes[i]);
        }
      }
    } else if (node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      if (node.childNodes) {
        for (let i = 0; i < node.childNodes.length; i++) {
          translateNode(node.childNodes[i]);
        }
      }
    }
  }

  const observerConfig = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'title', 'aria-label', 'alt']
  };

  const observedRoots = new WeakSet();
  let isTranslating = false;
  let batchRafHandle = null;
  const pendingAddedNodes = new Set();
  const pendingTextNodes = new Set();
  const pendingAttrNodes = new Map();

  const scheduleBatchFrame = (fn) => {
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(fn);
    } else if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(fn);
    } else {
      setTimeout(fn, 0);
    }
  };

  function scheduleBatchTranslation() {
    if (batchRafHandle !== null) return;
    batchRafHandle = true;
    scheduleBatchFrame(processBatchTranslation);
  }

  function processBatchTranslation() {
    batchRafHandle = null;
    if (isTranslating) return;
    isTranslating = true;
    beginSyncPass();

    try {
      // 1. 批量处理属性变更（先快照再清空队列，防止单节点异常卡死后续批处理）
      if (pendingAttrNodes.size > 0) {
        const attrBatch = Array.from(pendingAttrNodes.entries());
        pendingAttrNodes.clear();
        for (let i = 0; i < attrBatch.length; i++) {
          const [target, attrs] = attrBatch[i];
          const upperTag = (target.tagName || '').toUpperCase();
          const isInputLike = upperTag === 'INPUT' || upperTag === 'TEXTAREA';
          const canTranslateAttrs = isInputLike
            ? (!target.parentElement || !shouldSkipNode(target.parentElement))
            : !shouldSkipNode(target);
          if (!canTranslateAttrs) {
            if (attrs.has('aria-label')) {
              translateComposerLabel(target);
              translateProtectedMediaAttr(target, 'aria-label');
            }
            if (attrs.has('alt')) translateProtectedMediaAttr(target, 'alt');
            continue;
          }

          for (const attrName of attrs) {
            if (attrName === 'value' && isInputLike) continue;
            translateElementAttr(target, attrName);
          }
        }
      }

      // 2. 批量处理文本变更 (characterData)
      // 先快照再清空队列；记忆化受保护父节点（skippedParents），消除流式吐字时对同一父节点重复调用 shouldSkipNode
      if (pendingTextNodes.size > 0) {
        const textBatch = Array.from(pendingTextNodes);
        pendingTextNodes.clear();
        const handledParents = new Set();
        const checkedParents = new Set();
        const skippedParents = new Set();
        for (let i = 0; i < textBatch.length; i++) {
          const node = textBatch[i];
          const parent = node && node.parentElement;
          if (parent && !checkedParents.has(parent)) {
            checkedParents.add(parent);
            if (shouldSkipNode(parent)) {
              skippedParents.add(parent);
            } else if (
              parent.childNodes &&
              parent.childNodes.length >= 2 &&
              parent.childNodes.length <= 16
            ) {
              if (!tryOnboardingCopyTranslation(parent) && tryCombinedSentenceTranslation(parent)) {
                handledParents.add(parent);
              }
            }
          }
        }
        for (let i = 0; i < textBatch.length; i++) {
          const node = textBatch[i];
          const parent = node && node.parentElement;
          if (parent && (handledParents.has(parent) || skippedParents.has(parent))) {
            continue;
          }
          if (!shouldSkipNode(node)) {
            translateTextNode(node);
          }
        }
      }

      // 3. 批量处理新增节点（祖先包含剪枝，消除嵌套重复递归）
      if (pendingAddedNodes.size > 0) {
        const rootNodes = [];
        for (const node of pendingAddedNodes) {
          let hasAncestor = false;
          let p = node.parentElement;
          while (p) {
            if (pendingAddedNodes.has(p)) {
              hasAncestor = true;
              break;
            }
            p = p.parentElement;
          }
          if (!hasAncestor) {
            rootNodes.push(node);
          }
        }
        pendingAddedNodes.clear();

        for (let i = 0; i < rootNodes.length; i++) {
          const node = rootNodes[i];
          if (node.shadowRoot) {
            observeRoot(node.shadowRoot);
          }
          translateNode(node);
        }
      }
    } catch (e) {
      console.error('Batch translation error:', e);
    } finally {
      endSyncPass();
      isTranslating = false;
    }
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);

    const observer = new MutationObserver((mutations) => {
      let needsSchedule = false;
      for (let i = 0; i < mutations.length; i++) {
        const mutation = mutations[i];
        if (mutation.type === 'childList') {
          // 清空按钮与 Esc 可直接移除空状态，不一定派发 input 事件。
          if (mutation.removedNodes?.length) {
            const chips = settingsSearchChips.get(mutation.target);
            if (chips && chips.emptyEl.parentElement !== mutation.target) removeSettingsSearchChips(mutation.target);
          }
          const added = mutation.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.shadowRoot) {
              observeRoot(node.shadowRoot);
            }
            pendingAddedNodes.add(node);
            needsSchedule = true;
          }
        } else if (mutation.type === 'characterData') {
          // 跳过自身写入译文触发的异步 characterData 回声，彻底消除每次翻译后的无效二次扫描
          if (translatedNodes.get(mutation.target) === mutation.target.nodeValue) {
            continue;
          }
          translatedNodes.delete(mutation.target);
          pendingTextNodes.add(mutation.target);
          needsSchedule = true;
        } else if (mutation.type === 'attributes') {
          const target = mutation.target;
          let attrSet = pendingAttrNodes.get(target);
          if (!attrSet) {
            attrSet = new Set();
            pendingAttrNodes.set(target, attrSet);
          }
          attrSet.add(mutation.attributeName);
          needsSchedule = true;
        }
      }

      if (needsSchedule) {
        scheduleBatchTranslation();
      }
    });

    observer.observe(root, observerConfig);
  }

  function getElectronWebFrame() {
    try {
      if (typeof require === 'function') {
        const electronMod = require('electron');
        if (electronMod && electronMod.webFrame && typeof electronMod.webFrame.executeJavaScript === 'function') {
          return electronMod.webFrame;
        }
      }
    } catch (_) {}
    return null;
  }

  function installMainWorldLifecycleHooks() {
    if (typeof window === 'undefined' || window.__agyMainWorldLifecycleInstalled) return;
    window.__agyMainWorldLifecycleInstalled = true;
    try {
      if (typeof Element !== 'undefined' && Element.prototype && typeof Element.prototype.attachShadow === 'function') {
        const origAttachShadow = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function() {
          const sr = origAttachShadow.apply(this, arguments);
          try {
            if (typeof this.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
              this.dispatchEvent(new CustomEvent('__agy_shadow_attached__', { bubbles: true, composed: true }));
            }
          } catch (_) {}
          return sr;
        };
      }
    } catch (_) {}
    try {
      if (typeof history !== 'undefined' && history) {
        const notifyRoute = () => {
          try {
            if (typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
              window.dispatchEvent(new Event('__agy_route_change__'));
            }
          } catch (_) {}
        };
        if (typeof history.pushState === 'function') {
          const origPush = history.pushState;
          history.pushState = function() {
            const ret = origPush.apply(this, arguments);
            notifyRoute();
            return ret;
          };
        }
        if (typeof history.replaceState === 'function') {
          const origReplace = history.replaceState;
          history.replaceState = function() {
            const ret = origReplace.apply(this, arguments);
            notifyRoute();
            return ret;
          };
        }
      }
    } catch (_) {}
  }

  if (typeof Element !== 'undefined' && Element.prototype && Element.prototype.attachShadow) {
    const originalAttachShadow = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function() {
      const shadowRoot = originalAttachShadow.apply(this, arguments);
      observeRoot(shadowRoot);
      return shadowRoot;
    };
  }

  function safeScan() {
    if (document.body) {
      beginSyncPass();
      try {
        translateNode(document.body);
      } catch (e) {
        console.error('Translation scan error:', e);
      } finally {
        endSyncPass();
      }
      observeRoot(document.body);
    }
  }

  let deferredSafeScanTimer = null;
  function scheduleDeferredSafeScan(delayMs = 120) {
    if (deferredSafeScanTimer !== null) {
      clearTimeout(deferredSafeScanTimer);
    }
    deferredSafeScanTimer = setTimeout(() => {
      deferredSafeScanTimer = null;
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => safeScan(), { timeout: 250 });
      } else {
        safeScan();
      }
    }, delayMs);
  }

  function startObserver() {
    safeScan();

    [50, 150, 400, 1000, 2500].forEach(delay => {
      setTimeout(safeScan, delay);
    });

    window.addEventListener('focus', () => scheduleDeferredSafeScan(80));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        scheduleDeferredSafeScan(80);
      }
    });

    window.addEventListener('__agy_route_change__', () => scheduleDeferredSafeScan(120));
    document.addEventListener('__agy_shadow_attached__', (e) => {
      const host = e && e.target;
      if (host && host.shadowRoot) {
        observeRoot(host.shadowRoot);
        translateNode(host.shadowRoot);
      }
    }, true);

    try {
      const origPushState = history.pushState;
      history.pushState = function() {
        const ret = origPushState.apply(this, arguments);
        scheduleDeferredSafeScan(120);
        return ret;
      };
      const origReplaceState = history.replaceState;
      history.replaceState = function() {
        const ret = origReplaceState.apply(this, arguments);
        scheduleDeferredSafeScan(120);
        return ret;
      };
      window.addEventListener('popstate', () => scheduleDeferredSafeScan(120));
    } catch (_) {}

    const wf = getElectronWebFrame();
    if (wf) {
      try {
        void Promise.resolve(wf.executeJavaScript('(' + installMainWorldLifecycleHooks.toString() + ')();')).catch(() => {});
      } catch (_) {}
    }

    setupSidebarProjectDragFix();
  }

  // v2.39.0 起官方 N4d/L4d 已原生重写侧栏变高 slotOffsets 测量并引入 Pinned 工作区分区；
  // 旧版 getBoundingClientRect 坐标覆写会把置顶与未置顶项目混算导致拖放错位，故保留钩子签名但不再覆写原生测量。
  function installSidebarProjectDragFixInWorld() {
    if (typeof window === 'undefined' || window.__agySidebarDragFixInstalled) return;
    window.__agySidebarDragFixInstalled = true;
  }

  function setupSidebarProjectDragFix() {
    installSidebarProjectDragFixInWorld();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
})();
// Antigravity 2.0 Chinese Localization Engine End
