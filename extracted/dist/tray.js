"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.shouldShowTray = shouldShowTray;
exports.createTray = createTray;
exports.destroyTray = destroyTray;
exports.insertTrayMenuItem = insertTrayMenuItem;
exports.updateTrayAgentCount = updateTrayAgentCount;
exports.setTrayComputerSection = setTrayComputerSection;
exports.setTrayTitle = setTrayTitle;
const electron_1 = require("electron");
const path = __importStar(require("path"));
const utils_1 = require("./utils");
// Keep tray as a global variable to prevent it from being garbage collected.
let tray = null;
let contextMenu = null;
/** Items of the computer-use section at the top of the menu (P0-2). */
let computerSection = [];
/** The title set before the tray existed (applied by createTray). */
let pendingTitle = '';
let lastAgentCount = null;
function formatRunningAgentsLabel(count) {
    return count > 0 ? `${count} 个智能体运行中` : '没有智能体在运行';
}
function formatTrayToolTip(title) {
    const base = electron_1.app.getName();
    return title ? `${base} (${title})` : base;
}
/**
 * Whether the Hub system tray icon should be shown. On Windows,
 * `RUN_IN_BACKGROUND` defaults to `false`, so an active computer-use tray
 * keeps the icon mounted without altering `window-all-closed` quit behavior.
 */
function shouldShowTray(runInBackground, computerTrayActive, platform = process.platform) {
    return runInBackground || (platform === 'win32' && computerTrayActive);
}
/**
 * Creates a system tray icon with a context menu to focus a window or quit the app.
 *
 * For macOS it uses a template image to automatically handle light/dark mode.
 * Windows uses the multi-DPI `.ico` mark and Linux uses the PNG app icon.
 */
function createTray(actions, onClick) {
    destroyTray();
    // On macOS use a template image (auto-inverts for dark/light menu bar).
    // Otherwise use a full-color icon since template images are unsupported
    // and a solid-black glyph can be invisible on dark panels.
    const iconPath = (0, utils_1.isMacOS)()
        ? path.join(__dirname, '..', 'trayTemplate.png')
        : (0, utils_1.getAppIconPath)();
    const icon = electron_1.nativeImage.createFromPath(iconPath);
    if ((0, utils_1.isMacOS)()) {
        icon.setTemplateImage(true);
    }
    tray = new electron_1.Tray(icon);
    tray.setToolTip(!(0, utils_1.isMacOS)() && pendingTitle ? formatTrayToolTip(pendingTitle) : electron_1.app.getName());
    const translatedActions = actions.map(action => {
        if (action.label === 'No agents running') action.label = '没有智能体在运行';
        if (action.label && action.label.startsWith('Open ')) action.label = '打开 Antigravity';
        if (action.label === 'Quit') action.label = '退出';
        return action;
    });
    contextMenu = electron_1.Menu.buildFromTemplate(translatedActions);
    if (computerSection.length > 0) {
        contextMenu = withSection(contextMenu, computerSection, 0);
    }
    if (lastAgentCount !== null) {
        const countItem = contextMenu.items?.find((item) => item.id === 'running-agents');
        if (countItem) {
            countItem.label = formatRunningAgentsLabel(lastAgentCount);
        }
    }
    tray.setContextMenu(contextMenu);
    if (pendingTitle && (0, utils_1.isMacOS)()) {
        tray.setTitle(pendingTitle);
    }
    if (onClick && !(0, utils_1.isMacOS)()) {
        tray.on('click', onClick);
    }
}
/**
 * Destroys the system tray icon if one is currently active.
 */
function destroyTray() {
    if (tray) {
        tray.destroy();
        tray = null;
    }
    contextMenu = null;
}
/**
 * Inserts an item into the existing tray context menu at `position`.
 * Used for items only known asynchronously (e.g. the WSL distro list).
 */
function insertTrayMenuItem(position, options) {
    if (!tray || !contextMenu) {
        return;
    }
    const offset = computerSection.length > 0 ? computerSection.length + 1 : 0;
    if (options && typeof options === 'object') {
        if (options.label === 'Connect to WSL') options = { ...options, label: '连接到 WSL' };
        else if (options.label === 'Reopen Locally') options = { ...options, label: '在本地重新打开' };
    }
    contextMenu.insert(Math.min(offset + position, contextMenu.items.length), new electron_1.MenuItem(options));
    // Re-set the menu so the tray picks up the change.
    tray.setContextMenu(contextMenu);
}
/**
 * Updates the active agents count in the tray menu.
 */
function updateTrayAgentCount(count) {
    lastAgentCount = count;
    if (tray && contextMenu) {
        const countItem = contextMenu.items.find((item) => item.id === 'running-agents');
        if (countItem) {
            countItem.label = formatRunningAgentsLabel(count);
            tray.setContextMenu(contextMenu);
        }
    }
}
/**
 * `menu` with its first `oldCount` items (the previous computer-use section
 * and its separator) replaced by `section` and a separator.
 */
function withSection(menu, section, oldCount) {
    const rest = menu.items.slice(oldCount);
    const head = section.length > 0 ? [...section, { type: 'separator' }] : [];
    return electron_1.Menu.buildFromTemplate([...head, ...rest]);
}
/**
 * Sets the computer-use section at the top of the tray menu (P0-2), or
 * removes it with an empty list. Kept for a tray created later.
 */
function setTrayComputerSection(section) {
    const oldCount = computerSection.length > 0 ? computerSection.length + 1 : 0;
    if (!tray || !contextMenu) {
        computerSection = section;
        return;
    }
    const nextMenu = withSection(contextMenu, section, oldCount);
    tray.setContextMenu(nextMenu);
    contextMenu = nextMenu;
    computerSection = section;
}
/**
 * The status item's indicator text (P0-2's agent count / attention badge):
 * shown next to the icon on macOS and in the tray tooltip on Windows/Linux.
 * '' removes it. Kept for a tray created later.
 */
function setTrayTitle(title) {
    pendingTitle = title;
    if (!tray) {
        return;
    }
    if ((0, utils_1.isMacOS)()) {
        tray.setTitle(title);
    }
    else {
        tray.setToolTip(formatTrayToolTip(title));
    }
}
