"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AxBaselineStore = exports.MAX_AX_DIFF_BYTE_RATIO = exports.MAX_AX_CHURN = exports.MAX_AX_DIFF_OPS = exports.MAX_AX_DIFF_CHAIN = exports.MAX_AX_BASELINES = void 0;
exports.parseAxSnapshot = parseAxSnapshot;
exports.computeAxDiff = computeAxDiff;
exports.axDiffProto = axDiffProto;
/**
 * @fileoverview P0-3B: AX snapshots as diffs (default off; Hub flag
 * enable-agy-hub-cua-ax-diff advertises ComputerHello.ax_diff).
 *
 * In action mode the LS sends back the ax_snapshot_id of the snapshot the
 * model last received (`ax_base_snapshot_id`). If the Hub still holds that
 * baseline for the same agent, app, window and menu-bar choice (and policy
 * generation), it asks the helper which of the baseline's refs name the same
 * elements in the new snapshot (ax_snapshot alias_refs; resolved after the
 * new snapshot entered the helper's ring, so every surviving ref resolves)
 * and answers with the changes:
 *
 * - REMOVE: a baseline ref with no element now (its ref is no longer valid);
 * - CHANGE: a surviving element whose line changed (kept under its old ref);
 * - ADD: a new element, under its new ref, with its parent's ref.
 *
 * Anything it can't express exactly falls back to a full snapshot (a fresh
 * id, no diff): no or another baseline, a truncated snapshot or one with
 * lines without a ref, duplicate refs, surviving elements reordered or moved
 * to another parent, more than 40% of the lines changed, a diff over 60% of
 * the full text's bytes, more than 4096 ops, or a chain of 3 diffs already.
 * Baselines are the post-redaction text the model received, at most 32
 * (least recently used dropped); a takeover, resume, hand back, helper
 * restart, policy change or stream loss drops them all (forcing a full one).
 */
const protobuf_1 = require("@bufbuild/protobuf"); // from //third_party/javascript/bufbuild_protobuf
const crypto_1 = require("crypto");
const computer_payload_pb_1 = require("../proto/computer_payload_pb"); // from //third_party/jetski/cortex/ext/plugins/computer/computerpb:computer_payload_ts_proto
exports.MAX_AX_BASELINES = 32;
exports.MAX_AX_DIFF_CHAIN = 3;
exports.MAX_AX_DIFF_OPS = 4096;
exports.MAX_AX_CHURN = 0.4;
exports.MAX_AX_DIFF_BYTE_RATIO = 0.6;
const REF_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const LINE_RE = /^( *)(\S+) (.*)$/;
/**
 * Pure: a snapshot's lines, or undefined if any line has no ref (the
 * "… N more not shown" lines) or a ref repeats: such a snapshot is never
 * diffed against, nor diffed.
 */
function parseAxSnapshot(text) {
    const out = [];
    const seen = new Set();
    const body = text.endsWith('\n') ? text.slice(0, -1) : text;
    if (body === '') {
        return out;
    }
    for (const raw of body.split('\n')) {
        const m = LINE_RE.exec(raw);
        if (!m || !REF_RE.test(m[2]) || !m[2].includes(':') || seen.has(m[2])) {
            return undefined;
        }
        seen.add(m[2]);
        out.push({ indent: m[1].length, ref: m[2], desc: m[3] });
    }
    return out;
}
function lineOf(l, ref) {
    return `${' '.repeat(l.indent)}${ref} ${l.desc}`;
}
/** Each line's parent: the nearest earlier line with less indentation. */
function parents(lines) {
    const out = [];
    const stack = [];
    lines.forEach((l, i) => {
        while (stack.length && lines[stack[stack.length - 1]].indent >= l.indent) {
            stack.pop();
        }
        out.push(stack.length ? stack[stack.length - 1] : -1);
        stack.push(i);
    });
    return out;
}
/**
 * Pure: the diff from `base` (the model's view) to `next` (a new snapshot),
 * given `aliases[i]`: the ref in `next` of base line i's element, or "".
 */
function computeAxDiff(base, next, aliases, fullTextBytes) {
    if (aliases.length !== base.length) {
        return { ok: false, reason: 'alias count' };
    }
    const nextIdx = new Map(next.map((l, i) => [l.ref, i]));
    /** next index -> base index */
    const fromBase = new Map();
    aliases.forEach((a, bi) => {
        const ni = a ? nextIdx.get(a) : undefined;
        if (ni !== undefined && !fromBase.has(ni)) {
            fromBase.set(ni, bi);
        }
    });
    const viewRefs = next.map((l, i) => {
        const bi = fromBase.get(i);
        return bi === undefined ? l.ref : base[bi].ref;
    });
    if (new Set(viewRefs).size !== viewRefs.length) {
        return { ok: false, reason: 'ref collision' };
    }
    const baseParents = parents(base);
    const nextParents = parents(next);
    let lastBase = -1;
    const ops = [];
    const kept = new Set();
    for (let i = 0; i < next.length; i++) {
        const bi = fromBase.get(i);
        const np = nextParents[i];
        const parentRef = np < 0 ? '' : viewRefs[np];
        if (bi === undefined) {
            ops.push({
                kind: 'add',
                ref: next[i].ref,
                line: lineOf(next[i], next[i].ref),
                parentRef,
            });
            continue;
        }
        if (bi < lastBase) {
            return { ok: false, reason: 'reordered' };
        }
        lastBase = bi;
        const bp = baseParents[bi];
        if ((bp < 0 ? '' : base[bp].ref) !== parentRef) {
            return { ok: false, reason: 'moved' };
        }
        kept.add(bi);
        if (next[i].desc !== base[bi].desc || next[i].indent !== base[bi].indent) {
            ops.push({
                kind: 'change',
                ref: base[bi].ref,
                line: lineOf(next[i], base[bi].ref),
                parentRef: '',
            });
        }
    }
    const removes = base
        .map((l, bi) => (kept.has(bi) ? undefined : l.ref))
        .filter((r) => r !== undefined)
        .map((ref) => ({ kind: 'remove', ref, line: '', parentRef: '' }));
    const all = [...removes, ...ops];
    if (all.length > exports.MAX_AX_DIFF_OPS) {
        return { ok: false, reason: 'too many ops' };
    }
    const churn = all.length / Math.max(base.length, next.length, 1);
    if (churn > exports.MAX_AX_CHURN) {
        return { ok: false, reason: 'churn' };
    }
    const bytes = all.reduce((n, o) => n +
        Buffer.byteLength(o.ref) +
        Buffer.byteLength(o.line) +
        Buffer.byteLength(o.parentRef) +
        4, 0);
    if (bytes > exports.MAX_AX_DIFF_BYTE_RATIO * fullTextBytes) {
        return { ok: false, reason: 'bytes' };
    }
    return {
        ok: true,
        ops: all,
        view: next.map((l, i) => ({ ...l, ref: viewRefs[i] })),
    };
}
/** Pure: the proto of a diff. */
function axDiffProto(baseSnapshotId, ops) {
    const K = computer_payload_pb_1.ComputerAxDiffOp_Kind;
    return (0, protobuf_1.create)(computer_payload_pb_1.ComputerAxDiffSchema, {
        baseSnapshotId,
        ops: ops.map((o) => (0, protobuf_1.create)(computer_payload_pb_1.ComputerAxDiffOpSchema, {
            kind: o.kind === 'add' ? K.ADD : o.kind === 'change' ? K.CHANGE : K.REMOVE,
            ref: o.ref,
            line: o.line,
            parentRef: o.parentRef,
        })),
    });
}
/** The baselines (see the fileoverview). */
class AxBaselineStore {
    constructor() {
        this.map = new Map();
        this.gen = 0;
    }
    keyOf(k) {
        return `${k.actorId}|${k.appId.toLowerCase()}|${k.windowId}|${k.includeMenubar ? 1 : 0}|${this.gen}`;
    }
    /** Drops every baseline (the next snapshot is full). */
    clear() {
        this.gen++;
        this.map.clear();
    }
    /**
     * The baseline a request may diff against: known, of this generation,
     * of this agent, and with room left in its chain.
     */
    usable(id, actorId) {
        const b = id ? this.map.get(id) : undefined;
        if (!b ||
            b.actorId !== actorId ||
            b.gen !== this.gen ||
            b.chain >= exports.MAX_AX_DIFF_CHAIN) {
            return undefined;
        }
        return {
            id,
            appId: b.appId,
            includeMenubar: b.includeMenubar,
            refs: b.lines.map((l) => l.ref),
        };
    }
    /**
     * The result for a delivered snapshot: a fresh id, and the diff against
     * `baseId` when it can be one (else undefined: send the full text).
     */
    finish(key, text, o) {
        const snapshotId = (0, crypto_1.randomBytes)(16).toString('base64url');
        const k = this.keyOf(key);
        const next = o.truncated ? undefined : parseAxSnapshot(text);
        let fallback;
        let diff;
        let lines = next;
        let chain = 0;
        const base = o.baseId ? this.map.get(o.baseId) : undefined;
        if (o.baseId) {
            if (!base) {
                fallback = 'unknown base';
            }
            else if (base.key !== k) {
                fallback = 'another app, window or generation';
            }
            else if (base.chain >= exports.MAX_AX_DIFF_CHAIN) {
                fallback = 'chain';
            }
            else if (!next) {
                fallback = o.truncated ? 'truncated' : 'unparsable';
            }
            else if (!o.aliases) {
                fallback = 'no aliases';
            }
            else {
                const r = computeAxDiff(base.lines, next, o.aliases, Buffer.byteLength(text));
                if (r.ok) {
                    diff = axDiffProto(o.baseId, r.ops);
                    lines = r.view;
                    chain = base.chain + 1;
                }
                else {
                    fallback = r.reason;
                }
            }
            // A baseline is diffed against once: the model's view moved on.
            if (base) {
                this.map.delete(o.baseId);
            }
        }
        if (lines) {
            this.map.set(snapshotId, {
                key: k,
                actorId: key.actorId,
                gen: this.gen,
                appId: key.appId,
                includeMenubar: key.includeMenubar,
                lines,
                chain,
            });
            while (this.map.size > exports.MAX_AX_BASELINES) {
                const oldest = this.map.keys().next().value;
                if (oldest === undefined) {
                    break;
                }
                this.map.delete(oldest);
            }
        }
        return {
            snapshotId,
            ...(diff ? { diff } : {}),
            ...(fallback ? { fallback } : {}),
        };
    }
}
exports.AxBaselineStore = AxBaselineStore;
