"use strict";
/**
 * The on-screen agent cursor (helper: desktop-helper/AgentCursor.swift) is
 * drawn by the helper during foreground pointer ops. Its colour is the
 * agent's per-lease slot (AgentColors), the same as the Agents pane tile and
 * the app lock pill: the host sends the map to the helper whenever it changes
 * and to a restarted helper. Without it the helper falls back to the hash
 * slot (overlay.ts overlayColorIndex).
 *
 * Node-only, no Electron.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentColorSync = exports.MAX_AGENT_COLORS = void 0;
exports.agentColorMap = agentColorMap;
const overlay_1 = require("../computer/overlay");
/** At most this many agents' colours are sent (the helper caps it too). */
exports.MAX_AGENT_COLORS = 64;
/** Actor id -> "#rrggbb", sorted by id (a stable key for change detection). */
function agentColorMap(agents) {
    const out = {};
    const ids = [...new Set(agents.map((a) => a.actor.id).filter(Boolean))]
        .sort()
        .slice(0, exports.MAX_AGENT_COLORS);
    for (const id of ids) {
        const a = agents.find((x) => x.actor.id === id);
        out[id] = (0, overlay_1.overlayColorHex)((0, overlay_1.overlayColorIndex)(id, a.actor.colorIndex));
    }
    return out;
}
/** Sends `agent_colors` when the map changes (DesktopHelper.notify). */
class AgentColorSync {
    constructor(helper) {
        this.helper = helper;
        this.lastKey = '';
        this.last = {};
    }
    /** The lease's agents now (recolored). */
    update(agents) {
        const colors = agentColorMap(agents);
        const key = JSON.stringify(colors);
        if (key === this.lastKey) {
            return;
        }
        this.lastKey = key;
        this.last = colors;
        this.helper.notify('agent_colors', { colors });
    }
    /** A (re)started helper knows no colours: send the map again. */
    resend() {
        if (this.lastKey) {
            this.helper.notify('agent_colors', { colors: this.last });
        }
    }
}
exports.AgentColorSync = AgentColorSync;
