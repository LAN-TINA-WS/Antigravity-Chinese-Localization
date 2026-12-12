'use strict';

const assert = require('node:assert/strict');
const { loadTranslatorSandbox } = require('./helpers/translator-loader');

// 来自 Antigravity v2.38.0 ui_main.js 的真实 Material SVG path d 常量
const FOLDER_SVG_PATH_D =
  'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H391.92l80,80H787.69Q818-700 839-679t21,51.31v375.38Q860-222 839-201t-51.31,21H172.31Z';
const FOLDER_ROUNDED_SVG_PATH_D =
  'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H362q14.46,0 27.81,5.62T413-758.92L471.92-700H787.69Z';
const DESCRIPTION_SVG_PATH_D =
  'M330-250H630v-60H330v60Zm0-160H630v-60H330v60ZM252.31-100Q222-100 201-121t-21-51.31V-787.69Q180-818 201-839t51.31-21H570L780-650v477.69Z';
const CHAT_BUBBLE_SVG_PATH_D =
  'M160-240v-520q0-30 21-51t51-21h496q30 0 51 21t21 51v360q0 30-21 51t-51 21H280L160-240Z';

function matchesSimpleSelector(el, singleSel) {
  const s = singleSel.trim();
  if (!s) return false;
  const attrMatch = s.match(/^([a-zA-Z0-9_-]+)?\[([^=\]]+)(?:="([^"]*)")?\]$/);
  if (attrMatch) {
    const [, tag, attr, val] = attrMatch;
    if (tag && el.tagName.toUpperCase() !== tag.toUpperCase()) return false;
    if (!el.hasAttribute(attr)) return false;
    return val === undefined ? true : el.getAttribute(attr) === val;
  }
  if (s.startsWith('.')) {
    const rawCls = s.slice(1).replace(/\\\//g, '/');
    return el.classList.contains(rawCls);
  }
  return el.tagName.toUpperCase() === s.toUpperCase();
}

function createElement(tagName, attributes = {}, children = [], {
  withClosest = true,
  lowercaseTag = false,
  svgAnimatedClass = false,
  style = null,
} = {}) {
  const attrs = { ...attributes };
  const classes = String(attrs.class || '').split(/\s+/).filter(Boolean);
  const resolvedTag = lowercaseTag ? tagName.toLowerCase() : tagName.toUpperCase();
  const node = {
    nodeType: 1,
    tagName: resolvedTag,
    className: svgAnimatedClass ? { baseVal: attrs.class || '', animVal: attrs.class || '' } : (attrs.class || ''),
    classList: { contains: (name) => classes.includes(name) },
    style: style || {},
    childNodes: children,
    get firstChild() {
      return this.childNodes[0] ?? null;
    },
    parentElement: null,
    hasAttribute: (name) => Object.hasOwn(attrs, name) && attrs[name] !== undefined,
    getAttribute: (name) => (Object.hasOwn(attrs, name) && attrs[name] !== undefined ? attrs[name] : null),
    setAttribute: (name, value) => { attrs[name] = value; },
    get textContent() {
      return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
    },
  };
  if (withClosest) {
    node.matches = (selectorList) => String(selectorList)
      .split(',')
      .some((sel) => matchesSimpleSelector(node, sel));
    node.closest = (selectorList) => {
      let cur = node;
      while (cur && cur.nodeType === 1) {
        if (cur.matches(selectorList)) return cur;
        cur = cur.parentElement;
      }
      return null;
    };
  }
  for (const child of children) {
    child.parentElement = node;
  }
  return node;
}

function createText(value) {
  return { nodeType: 3, nodeValue: value, parentElement: null };
}

function makeMaterialSvg(pathD, {
  size = 16,
  stroke1 = true,
  extraClass = '',
  lowercaseTag = true,
  svgAnimatedClass = true,
} = {}) {
  const cls = [stroke1 ? 'stroke-1' : '', extraClass].filter(Boolean).join(' ');
  const pathEl = createElement('path', { d: pathD }, [], { lowercaseTag });
  return createElement('svg', {
    viewBox: '0 -960 960 960',
    width: String(size),
    height: String(size),
    'aria-hidden': 'true',
    class: cls || undefined,
  }, [createText('\n  '), pathEl, createText('\n')], { lowercaseTag, svgAnimatedClass });
}

function makeJJIcon({
  mode = 'themed',
  src = '/symbols-icons/folder-blue.svg',
  isDirectory = true,
  rounded = false,
  withClosest = true,
} = {}) {
  if (mode === 'svg-fallback') {
    const d = isDirectory ? (rounded ? FOLDER_ROUNDED_SVG_PATH_D : FOLDER_SVG_PATH_D) : DESCRIPTION_SVG_PATH_D;
    return makeMaterialSvg(d, { size: 16, stroke1: true });
  }
  return createElement('div', { class: 'flex shrink-0', draggable: 'false' }, [
    createElement('img', { src, width: '16', height: '16', draggable: 'false' }, [], { withClosest }),
  ], { withClosest });
}

function makeAZIcon({ src = null, size = 16 } = {}) {
  const attrs = { alt: '', width: String(size), height: String(size), draggable: 'false' };
  if (src) attrs.src = src;
  return createElement('img', attrs);
}

// 1. FileTreeNode (Vbd): 面包屑弹窗 + 侧栏文件树 + 吸顶目录行 + 全部 5 种 VCS dot 状态
function makeFileTreeNode(label, {
  isDirectory = true,
  iconMode = 'themed',
  iconSrc = '/symbols-icons/folder-blue.svg',
  vcs = null,
  withClosest = true,
} = {}) {
  const txt = createText(label);
  const iconContent = makeJJIcon({ mode: iconMode, src: iconSrc, isDirectory, withClosest });
  const iconEl = createElement('div', {
    'data-testid': 'file-tree-node-icon',
    class: 'shrink-0 h-4 w-4 flex items-center justify-center',
  }, [iconContent], { withClosest });

  const labelEl = createElement('div', {
    class: 'whitespace-nowrap truncate flex-grow min-w-0',
  }, [txt], { withClosest });

  const rowChildren = [iconEl, labelEl];
  let vcsDot = null;
  if (vcs) {
    vcsDot = createElement('span', {
      'data-testid': 'file-tree-vcs-dot',
      'data-vcs-status': vcs.code,
      title: vcs.title,
      'aria-label': vcs.title,
    }, [], { withClosest });
    rowChildren.push(vcsDot);
  }

  const innerRow = createElement('div', {
    class: 'flex items-center gap-1.5 py-1 pl-2 pr-2 flex-grow min-w-0',
  }, rowChildren, { withClosest });

  const treeItem = createElement('div', {
    role: 'treeitem',
    'aria-expanded': isDirectory ? 'false' : undefined,
    'aria-selected': 'false',
  }, [
    createElement('div', { class: 'w-2.5 shrink-0' }, [], { withClosest }),
    innerRow,
  ], { withClosest });

  return { treeItem, labelEl, txt, iconEl, vcsDot };
}

const pickerEntries = [
  '.claude', '.git', 'apk', 'docs', 'Shanling_Drivers',
  'tools', 'Run', 'Done', 'Working', 'Settings', 'Output', 'Docs', 'Tools',
].map((name) => ({ name, ...makeFileTreeNode(name, { isDirectory: true }) }));

const pickerPopover = createElement('div', { class: '!p-0 min-w-[250px] overflow-hidden' }, [
  createElement('div', { role: 'tree' }, pickerEntries.map((e) => e.treeItem)),
]);

const sidebarHeaderTitle = createText('Workspace');
const sidebarFilterInput = createElement('input', {
  placeholder: 'Filter files...',
  'aria-label': 'Filter files',
  'data-testid': 'file-tree-filter-input',
});
const sidebarFilterEmptyText = createText('No matching files');
const sidebarFilterEmpty = createElement('div', { role: 'status', 'data-testid': 'file-tree-filter-empty' }, [sidebarFilterEmptyText]);
const sidebarEmptyDirText = createText('Empty directory');
const sidebarEmptyDir = createElement('div', { class: 'text-secondary-foreground text-sm p-4 text-center' }, [sidebarEmptyDirText]);

const stickyDocsNode = makeFileTreeNode('docs', { isDirectory: true });
const stickyRowContainer = createElement('div', { class: 'w-full z-20 bg-background border-b border-border shrink-0 flex flex-col pb-px' }, [
  createElement('div', {}, [stickyDocsNode.treeItem]),
]);

const vcsStatuses = [
  { code: 'M', title: 'Modified' },
  { code: 'A', title: 'Added' },
  { code: 'A', title: 'Added (Staged)' },
  { code: 'U', title: 'Untracked' },
  { code: 'D', title: 'Deleted' },
];
const sidebarVcsNodes = [
  makeFileTreeNode('docs', { isDirectory: true, vcs: vcsStatuses[0] }),
  makeFileTreeNode('tools', { isDirectory: true, iconMode: 'svg-fallback', vcs: vcsStatuses[1] }),
  makeFileTreeNode('Run', { isDirectory: true, iconSrc: 'vscode-file://vscode-app/ext/material-icon-theme/icons/folder-run.svg', vcs: vcsStatuses[2] }),
  makeFileTreeNode('Settings', { isDirectory: false, iconMode: 'svg-fallback', vcs: vcsStatuses[3] }),
  makeFileTreeNode('Output', { isDirectory: true, vcs: vcsStatuses[4] }),
];
const sidebarTreeNoClosest = makeFileTreeNode('docs', { isDirectory: true, withClosest: false });

const tabFileTreeSidebar = createElement('div', { 'data-testid': 'tab-file-tree-sidebar' }, [
  createElement('div', {}, [sidebarHeaderTitle]),
  sidebarFilterInput,
  sidebarFilterEmpty,
  stickyRowContainer,
  createElement('div', { role: 'tree' }, [
    ...sidebarVcsNodes.map((n) => n.treeItem),
    sidebarTreeNoClosest.treeItem,
  ]),
  sidebarEmptyDir,
]);

// 2. DirectoryView (npd): 含默认图标、自定义主题图标、真实 SVG 回退图标 (FolderIcon / FolderRoundedIcon / DescriptionIcon)
function makeDirViewItem(label, jjOpts = {}) {
  const txt = createText(label);
  const iconWrap = createElement('div', {
    class: 'shrink-0 h-4 w-4 flex items-center justify-center',
  }, [createText('\n  '), makeJJIcon(jjOpts), createText('\n')]);
  const labelDiv = createElement('div', { class: 'whitespace-nowrap truncate' }, [txt]);
  const row = createElement('div', { class: 'flex items-center gap-1.5 text-secondary-foreground py-1 px-2 cursor-pointer' }, [
    iconWrap,
    labelDiv,
  ]);
  return { row, txt, iconWrap };
}

const dirViewDocs = makeDirViewItem('docs', { mode: 'themed', src: '/symbols-icons/folder-docs.svg' });
const dirViewCustomTheme = makeDirViewItem('tools', { mode: 'themed', src: '/ext/material-icon-theme/icons/folder-tools.svg' });
const dirViewSvgFolder = makeDirViewItem('Run', { mode: 'svg-fallback', isDirectory: true, rounded: false });
const dirViewSvgFolderRounded = makeDirViewItem('Settings', { mode: 'svg-fallback', isDirectory: true, rounded: true });
const dirViewSvgFile = makeDirViewItem('Output', { mode: 'svg-fallback', isDirectory: false });
const dirViewEmptyText = createText('No files or folders found');
const dirViewContainer = createElement('div', {}, [
  dirViewDocs.row,
  dirViewCustomTheme.row,
  dirViewSvgFolder.row,
  dirViewSvgFolderRounded.row,
  dirViewSvgFile.row,
  createElement('div', { class: 'flex items-center justify-center h-full w-full text-secondary-foreground' }, [dirViewEmptyText]),
]);

// 3. 文件路径面包屑 (dcd / ccd / IJ)
const bcSegmentDocsText = createText('docs');
const bcSegmentToolsText = createText('tools');
const bcSegmentRunText = createText('Run');
const bcSegmentReadmeText = createText('README.md');

const filePathBreadcrumbNav = createElement('nav', { 'aria-label': 'File path breadcrumbs' }, [
  createElement('div', { class: 'flex items-center overflow-x-auto select-none' }, [
    createElement('div', { 'data-uri': 'file:///C:/repo/docs' }, [createElement('button', { type: 'button' }, [bcSegmentDocsText])]),
    createElement('div', { 'data-uri': 'file:///C:/repo/docs/tools' }, [createElement('button', { type: 'button' }, [bcSegmentToolsText])]),
    createElement('div', { 'data-uri': 'file:///C:/repo/docs/tools/Run' }, [createElement('button', { type: 'button' }, [bcSegmentRunText])]),
    createElement('div', { 'data-uri': 'file:///C:/repo/docs/tools/Run/README.md' }, [
      createElement('button', { type: 'button' }, [
        createElement('div', { class: 'shrink-0 h-4 w-4 flex items-center justify-center' }, [makeJJIcon({ mode: 'svg-fallback', isDirectory: false })]),
        bcSegmentReadmeText,
      ]),
    ]),
  ]),
]);
const siblingAfterBreadcrumbText = createText('Empty directory');
const breadcrumbHeaderRow = createElement('div', { class: 'flex items-center gap-1 min-w-0 w-full' }, [
  filePathBreadcrumbNav,
  createElement('span', {}, [siblingAfterBreadcrumbText]),
]);

// 4. FileTitle (E2)：Scd / jrd / Fcd
const ftToolsText = createText('tools');
const ftDocsPathText = createText('docs');
const ftBadgeConflictText = createText('Conflict');
const ftTrailingMergeConflictText = createText('Merge Conflict');
const fileTitleCustomThemeRow = createElement('div', { 'data-file-uri': 'file:///C:/repo/docs/tools', 'data-testid': 'changed-file-row' }, [
  makeJJIcon({ mode: 'themed', src: '/ext/vscode-icons/file_type_ts.svg', isDirectory: false }),
  createElement('span', { 'data-testid': 'file-title-name' }, [ftToolsText]),
  createElement('div', { class: 'overflow-hidden whitespace-nowrap max-w-full min-w-0', style: { direction: 'rtl' } }, [
    createElement('span', {}, [ftDocsPathText]),
  ]),
  createElement('span', { 'data-testid': 'file-title-badge' }, [ftBadgeConflictText]),
  createElement('div', { class: 'flex items-center gap-0.5 shrink-0 z-10' }, [ftTrailingMergeConflictText]),
]);

const ftSvgFallbackText = createText('Run');
const ftSvgPathText = createText('Settings');
const ftBadgeStagedText = createText('Staged');
const ftTrailingModifiedText = createText('Modified');
const fileTitleSvgFallbackRow = createElement('div', { 'data-file-uri': 'file:///C:/repo/Settings/Run' }, [
  makeJJIcon({ mode: 'svg-fallback', isDirectory: false }),
  createElement('span', { 'data-testid': 'file-title-name' }, [ftSvgFallbackText]),
  createElement('div', { class: 'overflow-hidden whitespace-nowrap max-w-full min-w-0', style: { direction: 'rtl' } }, [
    createElement('span', {}, [ftSvgPathText]),
  ]),
  createElement('span', { 'data-testid': 'file-title-badge' }, [ftBadgeStagedText]),
  createElement('div', { class: 'flex items-center gap-0.5 shrink-0 z-10' }, [ftTrailingModifiedText]),
]);

// 验证当 <Ntb> 被省略时，trailingActions 紧跟 file-title-name 不会被误判为 <Ntb>
const ftNoNtbNameText = createText('Done');
const ftNoNtbTrailingText = createText('Added (Staged)');
const fileTitleNoNtbRow = createElement('div', { 'data-file-uri': 'file:///C:/repo/Done' }, [
  makeJJIcon({ mode: 'svg-fallback', isDirectory: false }),
  createElement('span', { 'data-testid': 'file-title-name' }, [ftNoNtbNameText]),
  createElement('div', { class: 'flex items-center gap-0.5 shrink-0 z-10' }, [ftNoNtbTrailingText]),
]);

// Fcd 复用 E2 + <AZ> 裸 <img> 与 <dA class="... stroke-[1.5]"> 的 overrideLabel 必须正常汉化
const fcdAzLabelText = createText('Implementation Plan');
const fcdAzPathText = createText('tools');
const fcdAzRow = createElement('div', { 'data-file-uri': 'file:///C:/repo/tools/plan.md' }, [
  makeAZIcon({ src: '/symbols-icons/document.svg', size: 16 }),
  createElement('span', { 'data-testid': 'file-title-name' }, [fcdAzLabelText]),
  createElement('div', { class: 'overflow-hidden whitespace-nowrap max-w-full min-w-0', style: { direction: 'rtl' } }, [
    createElement('span', {}, [fcdAzPathText]),
  ]),
]);

const fcdStroke15LabelText = createText('Settings');
const fcdStroke15Row = createElement('div', { 'data-file-uri': 'file:///C:/repo/tools/settings.json' }, [
  makeMaterialSvg(DESCRIPTION_SVG_PATH_D, { size: 16, stroke1: false, extraClass: 'w-4 h-4 shrink-0 opacity-50 stroke-[1.5]' }),
  createElement('span', { 'data-testid': 'file-title-name' }, [fcdStroke15LabelText]),
]);

// 5. 侧栏顶部标签页 (wtd / Gsd)
const tabDirText = createText('docs');
const tabDirCloseBtn = createElement('button', { type: 'button', 'aria-label': 'Close docs' }, [createText('x')]);
const tabDirBtn = createElement('button', { type: 'button', 'data-tab-id': 'directory__file:///C:/repo/docs', title: 'docs' }, [
  createElement('div', { title: 'docs' }, [tabDirText]),
  tabDirCloseBtn,
]);
const tabFileText = createText('tools');
const tabFileBtn = createElement('button', { type: 'button', 'data-tab-id': 'file__file:///C:/repo/tools', title: 'tools' }, [
  createElement('div', { title: 'tools' }, [tabFileText]),
]);
const tabOverviewText = createText('Overview');
const tabOverviewBtn = createElement('button', { type: 'button', 'data-tab-id': 'overview', title: 'Overview' }, [
  createElement('div', { title: 'Overview' }, [tabOverviewText]),
]);
const tabFilesText = createText('Files');
const tabFilesBtn = createElement('button', { type: 'button', 'data-tab-id': 'fileExplorer', title: 'Files' }, [
  createElement('div', { title: 'Files' }, [tabFilesText]),
]);
const tabReviewText = createText('Review');
const tabReviewBtn = createElement('button', { type: 'button', 'data-tab-id': 'review', title: 'Review' }, [
  createElement('div', { title: 'Review' }, [tabReviewText]),
]);
const tabTerminalText = createText('Terminal');
const tabTerminalBtn = createElement('button', { type: 'button', 'data-tab-id': 'terminal', title: 'Terminal' }, [
  createElement('div', { title: 'Terminal' }, [tabTerminalText]),
]);
const tabArtifactText = createText('Implementation Plan');
const tabArtifactBtn = createElement('button', { type: 'button', 'data-tab-id': 'artifact__file:///brain/plan.md', title: 'Implementation Plan' }, [
  createElement('div', { title: 'Implementation Plan' }, [tabArtifactText]),
]);

// 6. 回滚确认弹窗文件列表 (xhd)
const revertFileToolsText = createText('tools');
const revertStatusCreateText = createText('Create');
const revertViewDiffText = createText('View Diff');
const revertRowCreate = createElement('div', { class: 'flex shrink-0 items-center justify-between gap-2 group/file-summary' }, [
  createElement('div', { class: 'flex items-center gap-1' }, [
    makeJJIcon({ mode: 'themed', src: '/ext/vscode-icons/file.svg', isDirectory: false }),
    createElement('span', { class: 'flex items-baseline gap-1.5' }, [
      createElement('span', {}, [revertFileToolsText]),
      createElement('span', { class: 'text-green-500' }, [revertStatusCreateText]),
    ]),
  ]),
  createElement('button', { type: 'button' }, [revertViewDiffText]),
]);

const revertFileRunText = createText('Run');
const revertStatusModifiedText = createText('Modified');
const revertRowModified = createElement('div', { class: 'flex shrink-0 items-center justify-between gap-2 group/file-summary' }, [
  createElement('div', { class: 'flex items-center gap-1' }, [
    makeJJIcon({ mode: 'svg-fallback', isDirectory: false }),
    createElement('span', { class: 'flex items-baseline gap-1.5' }, [
      createElement('span', {}, [revertFileRunText]),
      createElement('span', { class: 'text-yellow-600' }, [revertStatusModifiedText]),
    ]),
  ]),
]);

// 7. FastPick (GNc + cNc/$Lc + TNc + XLc + $Mc)
const fpSectionRecentText = createText('Recent Files');
const fpSectionCommandsText = createText('Commands');
const fpFileMatchText = createText('tools');
const fpFileSubText = createText('docs/tools');
const fpFileItem = createElement('div', {
  'data-item-id': 'file:///C:/repo/docs/tools',
  'data-testid': 'fastpick-item-file:///C:/repo/docs/tools',
}, [
  createElement('div', { class: 'flex items-center gap-2 min-w-0 flex-1' }, [
    makeAZIcon({ src: '/symbols-icons/document.svg', size: 20 }),
    createElement('div', { class: 'flex flex-col gap-1 min-w-0 flex-1' }, [
      createElement('div', { class: 'flex flex-row gap-2 items-center min-w-0' }, [
        createElement('span', {}, [createElement('span', {}, [createElement('span', {}, [
          createElement('span', { 'data-testid': 'fuzzy-match-highlight' }, [fpFileMatchText]),
        ])])]),
        createElement('span', { style: { direction: 'rtl' } }, [createElement('bdi', { dir: 'ltr' }, [createElement('span', {}, [fpFileSubText])])]),
      ]),
    ]),
  ]),
]);

const fpFolderPickerItemText = createText('docs');
const fpFolderPickerItem = createElement('div', {
  'data-item-id': 'C:\\repo\\docs',
  'data-testid': 'fastpick-item-C:\\repo\\docs',
}, [
  createElement('div', { class: 'flex items-center gap-2 min-w-0 flex-1' }, [
    makeMaterialSvg(FOLDER_SVG_PATH_D, { size: 16, stroke1: false }),
    createElement('div', { class: 'flex flex-col gap-1 min-w-0 flex-1' }, [
      createElement('div', { class: 'flex flex-row gap-2 items-center min-w-0' }, [
        createElement('span', {}, [createElement('span', {}, [createElement('span', {}, [fpFolderPickerItemText])])]),
      ]),
    ]),
  ]),
]);

const fpArtifactLabelText = createText('Implementation Plan');
const fpArtifactItem = createElement('div', {
  'data-item-id': 'file:///C:/Users/u/.gemini/antigravity/brain/11111111-1111-1111-1111-111111111111/implementation_plan.md',
  'data-testid': 'fastpick-item-file:///C:/Users/u/.gemini/antigravity/brain/11111111-1111-1111-1111-111111111111/implementation_plan.md',
}, [
  createElement('div', { class: 'flex items-center gap-2 min-w-0 flex-1' }, [
    makeMaterialSvg(DESCRIPTION_SVG_PATH_D, { size: 16, stroke1: true }),
    createElement('div', { class: 'flex flex-col gap-1 min-w-0 flex-1' }, [
      createElement('div', { class: 'flex flex-row gap-2 items-center min-w-0' }, [
        createElement('span', {}, [createElement('span', {}, [createElement('span', {}, [fpArtifactLabelText])])]),
      ]),
    ]),
  ]),
]);

const fpCommandLabelText = createText('Open Project Picker');
const fpCommandItem = createElement('div', {
  'data-item-id': 'openWorkspaceSelector',
  'data-testid': 'fastpick-item-openWorkspaceSelector',
}, [
  createElement('div', { class: 'flex items-center gap-2 min-w-0 flex-1' }, [
    makeMaterialSvg(FOLDER_SVG_PATH_D, { size: 16, stroke1: true }),
    createElement('div', { class: 'flex flex-col gap-1 min-w-0 flex-1' }, [
      createElement('div', { class: 'flex flex-row gap-2 items-center min-w-0' }, [
        createElement('span', {}, [createElement('span', {}, [createElement('span', {}, [fpCommandLabelText])])]),
      ]),
    ]),
  ]),
]);

const fpShowMoreText = createText('Show 3 more...');

// 8. 行内文件/目录胶囊 (UK / ixb)：含 C=false、C=true 折行模式、brain/scratch、brain 产物、Task Log、外链
const pillDirText = createText('docs');
const pillDirDefault = createElement('button', {
  type: 'button',
  'data-uri': 'file:///C:/repo/docs',
  'data-quotable-inline': 'true',
}, [
  createElement('span', { class: 'inline-flex self-center shrink-0 items-center justify-center' }, [
    makeJJIcon({ mode: 'svg-fallback', isDirectory: true }),
  ]),
  createElement('span', { class: 'inline-flex' }, [createElement('span', {}, [pillDirText])]),
]);

const pillWrapFileText = createText('tools');
const pillWrapFile = createElement('span', {
  role: 'button',
  'data-uri': 'file:///C:/repo/tools',
  'data-quotable-inline': 'true',
}, [
  createElement('span', { class: 'whitespace-nowrap' }, [
    createElement('span', { class: 'inline-block align-middle' }, [
      makeJJIcon({ mode: 'themed', src: '/ext/vscode-icons/tools.svg', isDirectory: false }),
    ]),
    createElement('span', {}, [pillWrapFileText]),
  ]),
  createElement('span', {}, [createText('')]),
]);

const pillBrainScratchText = createText('Run');
const pillBrainScratch = createElement('button', {
  type: 'button',
  'data-uri': 'file:///C:/Users/u/.gemini/antigravity/brain/11111111-1111-1111-1111-111111111111/scratch/Run',
  'data-quotable-inline': 'true',
}, [
  createElement('span', { class: 'inline-flex' }, [
    makeJJIcon({ mode: 'svg-fallback', isDirectory: false }),
  ]),
  createElement('span', {}, [createElement('span', {}, [pillBrainScratchText])]),
]);

const pillArtifactText = createText('Implementation Plan');
const pillArtifact = createElement('button', {
  type: 'button',
  'data-uri': 'file:///C:/Users/u/.gemini/antigravity/brain/11111111-1111-1111-1111-111111111111/implementation_plan.md',
  'data-quotable-inline': 'true',
}, [
  createElement('span', { class: 'inline-flex' }, [
    makeMaterialSvg(DESCRIPTION_SVG_PATH_D, { size: 16, stroke1: true }),
  ]),
  createElement('span', {}, [createElement('span', {}, [pillArtifactText])]),
]);

const pillTaskLogText = createText('Task Log');
const pillTaskLog = createElement('button', {
  type: 'button',
  'data-uri': 'file:///C:/Users/u/.gemini/antigravity/brain/11111111-1111-1111-1111-111111111111/.system_generated/tasks/t1',
  'data-quotable-inline': 'true',
}, [
  createElement('span', { class: 'inline-flex' }, [
    makeMaterialSvg(CHAT_BUBBLE_SVG_PATH_D, { size: 14, stroke1: true }),
  ]),
  createElement('span', {}, [pillTaskLogText]),
]);

// 9. 工作区信任弹窗 (VKc)
const trustFolderText = createText('C:\\Users\\demo\\docs\\tools');
const trustFolderLi = createElement('li', { 'data-testid': 'workspace-trust-folder', title: 'C:\\Users\\demo\\docs\\tools' }, [trustFolderText]);
const trustStayBtnText = createText('Stay restricted');
const trustConfirmBtnText = createText('Trust');

// 10. 终端 CWD (xrd / kmc)
const termCwdText = createText('~/docs/tools');
const termCwdSpan = createElement('span', { 'data-testid': 'terminal-cwd-t1', dir: 'rtl' }, [
  createElement('bdi', {}, [termCwdText]),
]);
const termSplitTooltipText = createText('Split Terminal');
const runningRowCwdText = createText('C:\\repo\\tools');
const runningRow = createElement('div', { 'data-testid': 'running-row' }, [
  createElement('div', { class: 'flex flex-col min-w-0 flex-1' }, [
    createElement('div', { class: 'flex items-center gap-2 min-w-0' }, [createElement('span', {}, [createText('bash')])]),
    createElement('div', { class: 'overflow-hidden whitespace-nowrap max-w-full min-w-0', style: { direction: 'rtl' } }, [
      createElement('span', {}, [runningRowCwdText]),
    ]),
  ]),
  createElement('button', { type: 'button' }, [createText('Stop')]),
]);

const body = createElement('body', {}, [
  pickerPopover,
  tabFileTreeSidebar,
  dirViewContainer,
  breadcrumbHeaderRow,
  fileTitleCustomThemeRow,
  fileTitleSvgFallbackRow,
  fileTitleNoNtbRow,
  fcdAzRow,
  fcdStroke15Row,
  tabDirBtn,
  tabFileBtn,
  tabOverviewBtn,
  tabFilesBtn,
  tabReviewBtn,
  tabTerminalBtn,
  tabArtifactBtn,
  revertRowCreate,
  revertRowModified,
  fpSectionRecentText,
  fpSectionCommandsText,
  fpFileItem,
  fpFolderPickerItem,
  fpArtifactItem,
  fpCommandItem,
  fpShowMoreText,
  pillDirDefault,
  pillWrapFile,
  pillBrainScratch,
  pillArtifact,
  pillTaskLog,
  trustFolderLi,
  trustStayBtnText,
  trustConfirmBtnText,
  termCwdSpan,
  termSplitTooltipText,
  runningRow,
]);

let notifyObserver;
const { shouldSkipNode, translateNode, translateString } = loadTranslatorSandbox({
  document: { body, readyState: 'complete', addEventListener() {} },
  MutationObserver: class {
    constructor(callback) { notifyObserver = callback; }
    observe() {}
  },
});

// --- 断言 ---
for (const entry of pickerEntries) {
  assert.equal(shouldSkipNode(entry.txt), true, `文件选择器目录 "${entry.name}" 必须跳过`);
  assert.equal(entry.txt.nodeValue, entry.name, `文件选择器目录 "${entry.name}" 不得被翻译`);
}

assert.equal(stickyDocsNode.txt.nodeValue, 'docs');
assert.equal(sidebarTreeNoClosest.txt.nodeValue, 'docs');
for (const [idx, node] of sidebarVcsNodes.entries()) {
  assert.notEqual(node.txt.nodeValue, '', '文件树节点不应为空');
  assert.equal(node.txt.nodeValue, ['docs', 'tools', 'Run', 'Settings', 'Output'][idx]);
  assert.notEqual(node.vcsDot.getAttribute('title'), vcsStatuses[idx].title, `VCS 状态 "${vcsStatuses[idx].title}" 必须被汉化`);
  assert.equal(node.vcsDot.getAttribute('aria-label'), node.vcsDot.getAttribute('title'));
}
assert.equal(sidebarHeaderTitle.nodeValue, '工作区');
assert.equal(sidebarFilterInput.getAttribute('placeholder'), '筛选文件...');
assert.equal(sidebarFilterEmptyText.nodeValue, '无匹配文件');
assert.equal(sidebarEmptyDirText.nodeValue, '空目录');

assert.equal(dirViewDocs.txt.nodeValue, 'docs');
assert.equal(dirViewCustomTheme.txt.nodeValue, 'tools');
assert.equal(dirViewSvgFolder.txt.nodeValue, 'Run');
assert.equal(dirViewSvgFolderRounded.txt.nodeValue, 'Settings');
assert.equal(dirViewSvgFile.txt.nodeValue, 'Output');
assert.equal(dirViewEmptyText.nodeValue, '未找到文件或文件夹');

assert.equal(filePathBreadcrumbNav.getAttribute('aria-label'), '文件路径面包屑');
assert.equal(bcSegmentDocsText.nodeValue, 'docs');
assert.equal(bcSegmentToolsText.nodeValue, 'tools');
assert.equal(bcSegmentRunText.nodeValue, 'Run');
assert.equal(bcSegmentReadmeText.nodeValue, 'README.md');
assert.equal(siblingAfterBreadcrumbText.nodeValue, '空目录');

assert.equal(ftToolsText.nodeValue, 'tools');
assert.equal(ftDocsPathText.nodeValue, 'docs');
assert.equal(ftBadgeConflictText.nodeValue, '冲突');
assert.equal(ftTrailingMergeConflictText.nodeValue, '合并冲突');
assert.equal(ftSvgFallbackText.nodeValue, 'Run');
assert.equal(ftSvgPathText.nodeValue, 'Settings');
assert.equal(shouldSkipNode(ftBadgeStagedText), false, 'file-title-badge 不得被跳过');
assert.equal(ftBadgeStagedText.nodeValue, translateString('Staged'));
assert.equal(ftTrailingModifiedText.nodeValue, '已修改');
assert.equal(ftNoNtbNameText.nodeValue, 'Done');
assert.equal(ftNoNtbTrailingText.nodeValue, '已添加（已暂存）');
assert.equal(fcdAzLabelText.nodeValue, '实施计划', 'Fcd 使用 <AZ> 裸 <img> 时的 overrideLabel 必须正常汉化');
assert.equal(fcdAzPathText.nodeValue, 'tools', 'Fcd 相对目录路径必须保持原样');
assert.equal(fcdStroke15LabelText.nodeValue, '设置', 'Fcd 使用 stroke-[1.5] 图标时的 overrideLabel 必须正常汉化');

assert.equal(tabDirText.nodeValue, 'docs');
assert.equal(tabDirBtn.getAttribute('title'), 'docs');
assert.equal(tabFileText.nodeValue, 'tools');
assert.equal(tabFileBtn.getAttribute('title'), 'tools');
assert.equal(tabOverviewText.nodeValue, '概览');
assert.equal(tabFilesText.nodeValue, '文件');
assert.equal(tabReviewText.nodeValue, '审查');
assert.equal(tabTerminalText.nodeValue, '终端');
assert.equal(tabArtifactText.nodeValue, '实施计划');

assert.equal(revertFileToolsText.nodeValue, 'tools');
assert.equal(revertStatusCreateText.nodeValue, '创建');
assert.equal(revertViewDiffText.nodeValue, '查看差异');
assert.equal(revertFileRunText.nodeValue, 'Run');
assert.equal(revertStatusModifiedText.nodeValue, '已修改');

assert.equal(fpSectionRecentText.nodeValue, '最近的文件');
assert.equal(fpSectionCommandsText.nodeValue, '命令');
assert.equal(fpFileMatchText.nodeValue, 'tools');
assert.equal(fpFileSubText.nodeValue, 'docs/tools');
assert.equal(fpFolderPickerItemText.nodeValue, 'docs');
assert.equal(fpArtifactLabelText.nodeValue, '实施计划');
assert.equal(fpCommandLabelText.nodeValue, '打开项目选择器');
assert.equal(fpShowMoreText.nodeValue, '显示 3 更多...');

assert.equal(pillDirText.nodeValue, 'docs');
assert.equal(pillWrapFileText.nodeValue, 'tools');
assert.equal(pillBrainScratchText.nodeValue, 'Run');
assert.equal(pillArtifactText.nodeValue, '实施计划');
assert.equal(pillTaskLogText.nodeValue, '任务日志');

assert.equal(trustFolderText.nodeValue, 'C:\\Users\\demo\\docs\\tools');
assert.equal(trustStayBtnText.nodeValue, '保持受限模式');
assert.equal(trustConfirmBtnText.nodeValue, '信任');

assert.equal(termCwdText.nodeValue, '~/docs/tools');
assert.equal(termSplitTooltipText.nodeValue, '拆分终端');
assert.equal(runningRowCwdText.nodeValue, 'C:\\repo\\tools');

// MutationObserver 增量更新（characterData 与 childList）
const apkEntry = pickerEntries.find((e) => e.name === 'apk');
for (const nextName of ['docs', 'tools', 'Run', 'Settings']) {
  apkEntry.txt.nodeValue = nextName;
  notifyObserver([{ type: 'characterData', target: apkEntry.txt }]);
  assert.equal(apkEntry.txt.nodeValue, nextName);
}

bcSegmentDocsText.nodeValue = 'Tools';
notifyObserver([{ type: 'characterData', target: bcSegmentDocsText }]);
assert.equal(bcSegmentDocsText.nodeValue, 'Tools');

const dynTools = makeFileTreeNode('tools', { isDirectory: true, iconMode: 'svg-fallback' });
const dynDocs = makeFileTreeNode('docs', { isDirectory: true });
const dynPicker = createElement('div', { role: 'tree' }, [dynTools.treeItem, dynDocs.treeItem]);
body.childNodes.push(dynPicker);
dynPicker.parentElement = body;
notifyObserver([{ type: 'childList', addedNodes: [dynPicker] }]);
assert.equal(dynTools.txt.nodeValue, 'tools');
assert.equal(dynDocs.txt.nodeValue, 'docs');

translateNode(dynPicker);
assert.equal(dynTools.txt.nodeValue, 'tools');
assert.equal(dynDocs.txt.nodeValue, 'docs');

// 补充回归（PR #156）：无 data-file-uri 包裹时的裸 file-title-name 文件名保护，以及中文化 Fork 横幅前缀后父对话标题继续受保护
const bareFileTitleText = createText('Settings');
const bareFileTitleRow = createElement('div', { class: 'flex items-center gap-1' }, [
  createElement('span', { 'data-testid': 'file-title-name' }, [bareFileTitleText]),
]);
translateNode(bareFileTitleRow);
assert.equal(bareFileTitleText.nodeValue, 'Settings', '无 data-file-uri 的裸 file-title-name 文件名必须保持原样');

for (const cnPrefix of ['派生自', '分叉自', '分支来源']) {
  const cnForkTitleText = createText('New Project');
  const cnForkBanner = createElement('div', {}, [
    createElement('span', {}, [createText(cnPrefix)]),
    createElement('button', { type: 'button' }, [cnForkTitleText]),
  ]);
  translateNode(cnForkBanner);
  assert.equal(cnForkTitleText.nodeValue, 'New Project', `${cnPrefix} 紧邻的父对话标题按钮必须保持原样`);
}

console.log('PASS: 全量 10 类真实 DOM 文件/目录名隔离与反向 UI 汉化回归测试全部通过');
