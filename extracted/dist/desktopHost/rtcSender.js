"use strict";
/**
 * The desktop host's WebRTC sender: one session per viewer over an
 * {@link RtcTransport} (the agy-desktop-rtc sidecar, pion), carrying
 *
 * - up to `slots` H.264 video slots (the `computer.maxPreviewSlots`
 *   setting, {@link DEFAULT_VIDEO_SLOTS} by default) fed with the helper's
 *   already-encoded, already-redacted access units (no re-encode, no
 *   browser), each slot waiting for its stream's IDR, and
 * - the DataChannel `agy-computer` (protocol.ts): agents, activity, streams
 *   and frame_meta out; only stopAgent / stopAll in.
 *
 * Two kinds of session:
 * - local (the Hub's own aux pane, P3-1): the transport offers, every agent
 *   and stream is shown. Exposure per rt-security #1048: the sidecar's local
 *   profile binds and gathers loopback only with no STUN/TURN; offers and
 *   answers are non-trickle and additionally stripped here to loopback
 *   candidates (an answer without one is refused); sessions close with the
 *   pane or after {@link SESSION_TTL_MS} without renew.
 * - remote (a paired device through the LS, P3-2): the transport answers the
 *   viewer's offer; the session sees only its root conversation's agents,
 *   their activity and their windows (never display mode), and closes at its
 *   deadline (+2 s), when its root has no running agent left, or on close.
 *
 * SDP is never logged. Node-only, no Electron.
 */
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
exports.RtcSender = exports.E3_KEYFRAME_RETRY_MS = exports.E3_TRANSPORT_STALL_MS = exports.MAX_VIEWER_KEYFRAMES_PER_S = exports.COMPLIANCE_KEYFRAME_COOLDOWN_MS = exports.REMOTE_VIEWER_CAP = exports.H264_FALLBACK_VIEWER_CAP = exports.MAX_SDP_BYTES = exports.REMOTE_GRACE_MS = exports.SESSION_TTL_MS = exports.MAX_SESSIONS = exports.MIN_SUPPORTED_H264_LEVEL = exports.isSupportedH264ReceiveLevel = void 0;
exports.isLoopbackAddress = isLoopbackAddress;
exports.loopbackOnlySdp = loopbackOnlySdp;
exports.noRawHostSdp = noRawHostSdp;
exports.parseAnnexBH264SpsLevel = parseAnnexBH264SpsLevel;
exports.parseH264ProfileLevelId = parseH264ProfileLevelId;
exports.h264LevelPreviewCap = h264LevelPreviewCap;
exports.intersectViewerCaps = intersectViewerCaps;
exports.negotiatedH264ReceiveLevel = negotiatedH264ReceiveLevel;
const crypto = __importStar(require("crypto"));
const protocol_1 = require("./protocol");
const previewManager_1 = require("./previewManager");
Object.defineProperty(exports, "isSupportedH264ReceiveLevel", { enumerable: true, get: function () { return previewManager_1.isSupportedH264ReceiveLevel; } });
Object.defineProperty(exports, "MIN_SUPPORTED_H264_LEVEL", { enumerable: true, get: function () { return previewManager_1.MIN_SUPPORTED_H264_LEVEL; } });
exports.MAX_SESSIONS = 4;
/** A local session nobody renews closes after this. */
exports.SESSION_TTL_MS = 60000;
/** A remote session closes this long after its deadline (ls-impl #1101). */
exports.REMOTE_GRACE_MS = 2000;
exports.MAX_SDP_BYTES = 64 * 1024;
// ---- SDP candidate filtering ----
/** True for 127.0.0.0/8 and ::1. */
function isLoopbackAddress(addr) {
    const a = addr.trim().toLowerCase();
    if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(a)) {
        return true;
    }
    return a === '::1' || a === '0:0:0:0:0:0:0:1';
}
function filterCandidates(sdp, keep) {
    let kept = 0;
    let dropped = 0;
    const eol = sdp.includes('\r\n') ? '\r\n' : '\n';
    const lines = sdp.split(/\r?\n/).filter((line) => {
        if (!line.startsWith('a=candidate:')) {
            return true;
        }
        // a=candidate:<foundation> <component> <transport> <priority> <address> <port> typ <type> ...
        const parts = line.split(' ');
        if (parts.length >= 8 && keep(parts)) {
            kept++;
            return true;
        }
        dropped++;
        return false;
    });
    return { sdp: lines.join(eol), kept, dropped };
}
/**
 * The SDP with every `a=candidate` line whose address is not loopback
 * removed (LAN, IPv6, mDNS `.local`, relay, ...).
 */
function loopbackOnlySdp(sdp) {
    return filterCandidates(sdp, (p) => isLoopbackAddress(p[4]));
}
/**
 * A remote answer without raw host addresses (rt-security R6): host
 * candidates must be mDNS (`.local`); srflx and relay candidates stay.
 */
function noRawHostSdp(sdp) {
    return filterCandidates(sdp, (p) => p[7] !== 'host' || p[4].toLowerCase().endsWith('.local'));
}
// ---- RFC 6184 §8.1 / §8.2.2 H.264 receive-level negotiation ----
/** Fail-safe Level 3.1 (1280@30 / 4 Mbps) cap for missing/unknown/pending SDP. */
exports.H264_FALLBACK_VIEWER_CAP = Object.freeze({
    longEdgePx: previewManager_1.REMOTE_PREVIEW_MAX_LONG_EDGE_PX,
    fps: previewManager_1.REMOTE_PREVIEW_MAX_FPS,
    maxBitrateBps: previewManager_1.REMOTE_PREVIEW_MAX_BITRATE_BPS,
    maxH264Level: 31,
});
/** Remote-session WAN cap applied even when remote SDP declares Level 4.x/5.x. */
exports.REMOTE_VIEWER_CAP = Object.freeze({
    longEdgePx: previewManager_1.REMOTE_PREVIEW_MAX_LONG_EDGE_PX,
    fps: previewManager_1.REMOTE_PREVIEW_MAX_FPS,
    maxBitrateBps: previewManager_1.REMOTE_PREVIEW_MAX_BITRATE_BPS,
});
/** Minimum cooldown between compliance-recovery IDR asks per stream (ms). */
exports.COMPLIANCE_KEYFRAME_COOLDOWN_MS = 1000;
const H264_FALLBACK_LEVEL = 31;
function minH264Level(a, b) {
    return (0, previewManager_1.h264LevelRank)(a) <= (0, previewManager_1.h264LevelRank)(b) ? a : b;
}
function resolveAnnexAH264Level(profileIdc, constraintFlags, levelIdc) {
    if (levelIdc === previewManager_1.H264_LEVEL_1B) {
        // 0x09 encodes Level 1b only for High+ profiles, never Baseline/Main/Extended.
        if (profileIdc === 0x42 || profileIdc === 0x4d || profileIdc === 0x58) {
            return undefined;
        }
        return previewManager_1.H264_LEVEL_1B;
    }
    const isLevel1b = levelIdc === 11 &&
        (constraintFlags & 0x10) !== 0 &&
        (profileIdc === 0x42 || profileIdc === 0x4d || profileIdc === 0x58);
    const level = isLevel1b ? previewManager_1.H264_LEVEL_1B : levelIdc;
    return (0, previewManager_1.isValidH264Level)(level) ? level : undefined;
}
/**
 * Unescapes `needed` RBSP bytes from an H.264 NAL payload `[start, end)` per
 * ISO/IEC 14496-10 §7.3.1 / §7.4.1, stripping `00 00 03` emulation-prevention
 * bytes and returning `undefined` on truncated or malformed byte sequences.
 */
function readSpsRbspPrefix(au, start, end, needed) {
    const out = [];
    let zeros = 0;
    for (let i = start; i < end && out.length < needed; i++) {
        const b = au[i];
        if (zeros === 2) {
            if (b === 0x03) {
                // An EPB must be followed by 0x00..0x03 within the same NAL unit.
                if (i + 1 >= end || au[i + 1] > 0x03) {
                    return undefined;
                }
                zeros = 0;
                continue;
            }
            if (b <= 0x02) {
                return undefined;
            }
        }
        out.push(b);
        zeros = b === 0 ? zeros + 1 : 0;
    }
    return out.length === needed ? out : undefined;
}
function inspectAnnexBH264Sps(au) {
    let hasSps = false;
    let maxLevel;
    const n = au.length;
    const nextStart = (from) => {
        for (let i = from; i + 2 < n; i++) {
            if (au[i] === 0 && au[i + 1] === 0 && au[i + 2] === 1) {
                const sc = i > from && au[i - 1] === 0 ? i - 1 : i;
                return { sc, nal: i + 3 };
            }
        }
        return undefined;
    };
    let cur = nextStart(0);
    while (cur) {
        const nxt = nextStart(cur.nal);
        let nalEnd = nxt ? nxt.sc : n;
        while (nalEnd > cur.nal && au[nalEnd - 1] === 0) {
            nalEnd--;
        }
        if (cur.nal < nalEnd) {
            const hdr = au[cur.nal];
            if ((hdr & 0x1f) === 7) {
                hasSps = true;
                // SPS requires forbidden_zero_bit == 0, nal_ref_idc != 0, and >= 4 RBSP
                // bytes (profile_idc, constraint_set_flags, level_idc, sps_id+rbsp).
                if ((hdr & 0x80) !== 0 || (hdr & 0x60) === 0) {
                    return { hasSps: true, level: undefined };
                }
                const rbsp = readSpsRbspPrefix(au, cur.nal + 1, nalEnd, 4);
                if (!rbsp) {
                    return { hasSps: true, level: undefined };
                }
                const level = resolveAnnexAH264Level(rbsp[0], rbsp[1], rbsp[2]);
                if (level === undefined) {
                    return { hasSps: true, level: undefined };
                }
                if (maxLevel === undefined ||
                    (0, previewManager_1.h264LevelRank)(level) > (0, previewManager_1.h264LevelRank)(maxLevel)) {
                    maxLevel = level;
                }
            }
        }
        cur = nxt;
    }
    return { hasSps, level: maxLevel };
}
/**
 * Parses the highest validated ITU-T H.264 Annex A SPS level (`level_idc`, or
 * `H264_LEVEL_1B` = 9) from an Annex-B access unit with emulation-prevention
 * byte removal. Returns `undefined` if no SPS is present or any SPS is corrupt.
 */
function parseAnnexBH264SpsLevel(au) {
    return inspectAnnexBH264Sps(au).level;
}
/**
 * Parses a 6-hex-digit RFC 6184 §8.1 `profile-level-id` into
 * `(profileIdc, profileIop, level)` where `level` is a validated ITU-T H.264
 * Annex A Table A-1 identifier (`level_idc`, or `H264_LEVEL_1B` = 9 when
 * Baseline/Constrained Baseline/Main sets `level_idc=11` + `constraint_set3`).
 * Returns `undefined` for malformed or unknown levels.
 */
function parseH264ProfileLevelId(raw) {
    if (typeof raw !== 'string' || !/^[0-9a-fA-F]{6}$/.test(raw)) {
        return undefined;
    }
    const profileIdc = parseInt(raw.slice(0, 2), 16);
    const profileIop = parseInt(raw.slice(2, 4), 16);
    const levelIdc = parseInt(raw.slice(4, 6), 16);
    const level = resolveAnnexAH264Level(profileIdc, profileIop, levelIdc);
    if (level === undefined) {
        return undefined;
    }
    return { profileIdc, profileIop, level };
}
/**
 * Maps a negotiated ITU-T H.264 Annex A Table A-1 receive level (`level_idc`)
 * to the preview stream ceiling (`longEdgePx`, `fps`, `maxBitrateBps`,
 * `maxH264Level`). Sub-L2.0 levels (`< 20`, incl. Level 1.0/1b/1.1/1.2/1.3)
 * return `undefined` (rejected fail-closed); missing or unknown levels fail
 * safe to Level 3.1 (`1280@30 / 4 Mbps`).
 */
function h264LevelPreviewCap(level) {
    if (!(0, previewManager_1.isValidH264Level)(level)) {
        return exports.H264_FALLBACK_VIEWER_CAP;
    }
    if (!(0, previewManager_1.isSupportedH264ReceiveLevel)(level)) {
        return undefined;
    }
    const r = (0, previewManager_1.h264LevelRank)(level);
    if (r >= (0, previewManager_1.h264LevelRank)(50)) {
        return {
            longEdgePx: previewManager_1.PREVIEW_MAX_LONG_EDGE_PX,
            fps: previewManager_1.PREVIEW_MAX_FPS,
            maxBitrateBps: previewManager_1.PREVIEW_MAX_BITRATE_BPS,
            maxH264Level: level,
        };
    }
    if (r >= (0, previewManager_1.h264LevelRank)(40)) {
        // Annex A Level 4.0-4.2: MaxFS 8,192-8,704 MBs (1920x1080@30), MaxBR >= 20 Mbps.
        return {
            longEdgePx: 1920,
            fps: previewManager_1.PREVIEW_MAX_FPS,
            maxBitrateBps: 8000000,
            maxH264Level: level,
        };
    }
    if (r >= (0, previewManager_1.h264LevelRank)(31)) {
        // Annex A Level 3.1-3.2: MaxFS 3,600-5,120 MBs (1280x720@30), MaxBR >= 14 Mbps.
        return {
            longEdgePx: previewManager_1.REMOTE_PREVIEW_MAX_LONG_EDGE_PX,
            fps: previewManager_1.REMOTE_PREVIEW_MAX_FPS,
            maxBitrateBps: previewManager_1.REMOTE_PREVIEW_MAX_BITRATE_BPS,
            maxH264Level: level,
        };
    }
    if (level === 30) {
        // Annex A Level 3.0: MaxFS 1,620 MBs, MaxMBPS 40,500 (720x576@25), MaxBR 10 Mbps.
        return {
            longEdgePx: 720,
            fps: 25,
            maxBitrateBps: 2000000,
            maxH264Level: 30,
        };
    }
    if (level === 22) {
        // Annex A Level 2.2: MaxFS 1,620 MBs, MaxMBPS 20,250 (720x576@12), MaxBR 4 Mbps.
        return {
            longEdgePx: 720,
            fps: 12,
            maxBitrateBps: 1500000,
            maxH264Level: 22,
        };
    }
    if (level === 21) {
        // Annex A Level 2.1: MaxFS 792 MBs, MaxMBPS 19,800, MaxBR 4 Mbps.
        return {
            longEdgePx: 576,
            fps: 25,
            maxBitrateBps: 1500000,
            maxH264Level: 21,
        };
    }
    // Annex A Level 2.0: MaxFS 396 MBs (352x288@15), MaxBR 2 Mbps >= 1 Mbps floor.
    return {
        longEdgePx: 352,
        fps: 15,
        maxBitrateBps: previewManager_1.PREVIEW_MIN_BITRATE_BPS,
        maxH264Level: 20,
    };
}
/** Component-wise minimum across two viewer capability ceilings. */
function intersectViewerCaps(a, b) {
    const maxH264Level = a.maxH264Level !== undefined && b.maxH264Level !== undefined
        ? minH264Level(a.maxH264Level, b.maxH264Level)
        : (a.maxH264Level ?? b.maxH264Level);
    return {
        longEdgePx: Math.min(a.longEdgePx, b.longEdgePx),
        fps: Math.min(a.fps, b.fps),
        maxBitrateBps: Math.min(a.maxBitrateBps, b.maxBitrateBps),
        ...(maxH264Level !== undefined ? { maxH264Level } : {}),
    };
}
function viewerCapsEqual(a, b) {
    return (a.longEdgePx === b.longEdgePx &&
        a.fps === b.fps &&
        a.maxBitrateBps === b.maxBitrateBps &&
        a.maxH264Level === b.maxH264Level);
}
function viewerCapStepsDown(prev, next) {
    const prevLvl = prev.maxH264Level ?? H264_FALLBACK_LEVEL;
    const nextLvl = next.maxH264Level ?? H264_FALLBACK_LEVEL;
    return (next.longEdgePx < prev.longEdgePx ||
        next.fps < prev.fps ||
        next.maxBitrateBps < prev.maxBitrateBps ||
        (0, previewManager_1.h264LevelRank)(nextLvl) < (0, previewManager_1.h264LevelRank)(prevLvl));
}
/**
 * True when an encoded frame's long edge fits within `cap` (gates stale
 * pre-step-down in-flight frames while `preview_configure` applies, without
 * starving older helpers that only enforce `max_long_edge_px`).
 */
function frameFitsViewerCap(widthPx, heightPx, cap) {
    if (widthPx <= 0 || heightPx <= 0) {
        return true;
    }
    return Math.max(widthPx, heightPx) <= cap.longEdgePx;
}
function parseFmtpParams(raw) {
    const out = new Map();
    for (const part of raw.split(';')) {
        const eq = part.indexOf('=');
        if (eq <= 0) {
            continue;
        }
        const k = part.slice(0, eq).trim().toLowerCase();
        const v = part.slice(eq + 1).trim();
        if (k) {
            out.set(k, v);
        }
    }
    return out;
}
function parseVideoSections(sdp) {
    const out = [];
    let cur;
    for (const rawLine of sdp.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (line.startsWith('m=')) {
            cur = undefined;
            if (!line.startsWith('m=video ')) {
                continue;
            }
            const parts = line.split(/\s+/);
            const port = parts.length >= 2 ? Number(parts[1]) : NaN;
            cur = {
                port: Number.isInteger(port) && port >= 0 ? port : 0,
                mid: '',
                direction: 'sendrecv',
                pts: parts.slice(3),
                rtpmap: new Map(),
                fmtp: new Map(),
            };
            out.push(cur);
            continue;
        }
        if (!cur) {
            continue;
        }
        if (line.startsWith('a=mid:')) {
            cur.mid = line.slice('a=mid:'.length).trim();
        }
        else if (line === 'a=sendrecv' ||
            line === 'a=sendonly' ||
            line === 'a=recvonly' ||
            line === 'a=inactive') {
            cur.direction = line.slice(2);
        }
        else if (line.startsWith('a=rtpmap:')) {
            const rest = line.slice('a=rtpmap:'.length);
            const sp = rest.search(/\s/);
            if (sp > 0) {
                cur.rtpmap.set(rest.slice(0, sp), rest.slice(sp + 1).trim());
            }
        }
        else if (line.startsWith('a=fmtp:')) {
            const rest = line.slice('a=fmtp:'.length);
            const sp = rest.search(/\s/);
            if (sp > 0) {
                cur.fmtp.set(rest.slice(0, sp), parseFmtpParams(rest.slice(sp + 1).trim()));
            }
        }
    }
    return out;
}
function baselineH264CodecAt(sec, pt) {
    const codec = sec.rtpmap.get(pt);
    if (!codec || !/^h264\/90000(?:\s|$)/i.test(codec)) {
        return undefined;
    }
    const params = sec.fmtp.get(pt);
    if (!params || params.get('packetization-mode') !== '1') {
        return undefined;
    }
    const plid = parseH264ProfileLevelId(params.get('profile-level-id'));
    if (!plid || plid.profileIdc !== 0x42 || (plid.profileIop & 0x0f) !== 0) {
        return undefined;
    }
    const profileConstraints = plid.profileIop & 0xe0;
    // Match desktoprtc's Baseline / Constrained Baseline variants (42e0/42c0/4200).
    if (profileConstraints !== 0xe0 &&
        profileConstraints !== 0xc0 &&
        profileConstraints !== 0x00) {
        return undefined;
    }
    return {
        pt,
        profileConstraints,
        level: plid.level,
        levelAsymmetryAllowed: params.get('level-asymmetry-allowed') === '1',
    };
}
function anyH264CodecAt(sec, pt) {
    const codec = sec.rtpmap.get(pt);
    if (!codec || !/^h264\/90000(?:\s|$)/i.test(codec)) {
        return undefined;
    }
    const params = sec.fmtp.get(pt);
    const plid = parseH264ProfileLevelId(params?.get('profile-level-id'));
    if (!plid) {
        return undefined;
    }
    return {
        level: plid.level,
        levelAsymmetryAllowed: params?.get('level-asymmetry-allowed') === '1',
    };
}
/**
 * Computes the negotiated RFC 6184 §8.2.2 H.264 receive level across the
 * active video m-sections of `(offerSdp, answerSdp)`:
 * - `receiver === 'answer'`: host offered `sendonly`, viewer answered `recvonly`
 *   (local session).
 * - `receiver === 'offer'`: viewer offered `recvonly`, host answered `sendonly`
 *   (remote session).
 * When both sides set `level-asymmetry-allowed=1` on the negotiated codec, the
 * sender is bounded by the receiver's advertised level; otherwise symmetric
 * level `min(offerLevel, answerLevel)` applies. Returns the minimum across
 * active sections, or `undefined` if no valid level can be determined (callers
 * fail safe to {@link H264_FALLBACK_VIEWER_CAP}).
 */
function negotiatedH264ReceiveLevel(offerSdp, answerSdp, receiver, mids) {
    const offers = parseVideoSections(offerSdp);
    const answers = parseVideoSections(answerSdp);
    if (offers.length === 0 || answers.length === 0) {
        return undefined;
    }
    const offerByMid = new Map();
    for (const sec of offers) {
        if (sec.mid) {
            offerByMid.set(sec.mid, sec);
        }
    }
    const wantedMids = mids && mids.length > 0 ? new Set(mids.filter((m) => !!m)) : undefined;
    let agreed;
    let sawFallback = false;
    let matchedSections = 0;
    for (let i = 0; i < answers.length; i++) {
        const ans = answers[i];
        if (wantedMids && ans.mid && !wantedMids.has(ans.mid)) {
            continue;
        }
        if (ans.port === 0 || ans.direction === 'inactive') {
            continue;
        }
        const off = (ans.mid ? offerByMid.get(ans.mid) : undefined) ?? offers[i];
        if (!off || off.port === 0 || off.direction === 'inactive') {
            continue;
        }
        if (receiver === 'answer' && ans.direction === 'sendonly') {
            continue;
        }
        if (receiver === 'offer' &&
            (off.direction === 'sendonly' || ans.direction === 'recvonly')) {
            continue;
        }
        matchedSections++;
        // Pick the first negotiated Baseline/Constrained Baseline H.264 mode-1 PT.
        let ansCodec;
        for (const pt of ans.pts) {
            const c = baselineH264CodecAt(ans, pt);
            if (c) {
                ansCodec = c;
                break;
            }
        }
        if (!ansCodec) {
            // Fail closed if the peer negotiated a non-Baseline or mode-0 H.264 PT
            // below Level 2.0 (e.g. High 640009 Level 1b, Main 4d400c, 42800d, mode-0).
            for (const pt of ans.pts) {
                const anyAns = anyH264CodecAt(ans, pt);
                if (!anyAns) {
                    continue;
                }
                const anyOff = anyH264CodecAt(off, pt);
                const asym = !!anyOff &&
                    anyOff.levelAsymmetryAllowed &&
                    anyAns.levelAsymmetryAllowed;
                const rawLevel = anyOff
                    ? asym
                        ? receiver === 'answer'
                            ? anyAns.level
                            : anyOff.level
                        : minH264Level(anyOff.level, anyAns.level)
                    : anyAns.level;
                if (!(0, previewManager_1.isSupportedH264ReceiveLevel)(rawLevel)) {
                    return rawLevel;
                }
                break;
            }
            sawFallback = true;
            continue;
        }
        let offCodec = baselineH264CodecAt(off, ansCodec.pt);
        if (offCodec &&
            offCodec.profileConstraints !== ansCodec.profileConstraints) {
            offCodec = undefined;
        }
        if (!offCodec && !off.rtpmap.has(ansCodec.pt)) {
            for (const pt of off.pts) {
                const c = baselineH264CodecAt(off, pt);
                if (c && c.profileConstraints === ansCodec.profileConstraints) {
                    offCodec = c;
                    break;
                }
            }
        }
        if (!offCodec) {
            const anyOff = anyH264CodecAt(off, ansCodec.pt) ??
                off.pts.map((pt) => anyH264CodecAt(off, pt)).find((c) => !!c);
            const fallbackLevel = anyOff
                ? minH264Level(anyOff.level, ansCodec.level)
                : ansCodec.level;
            if (!(0, previewManager_1.isSupportedH264ReceiveLevel)(fallbackLevel)) {
                return fallbackLevel;
            }
            sawFallback = true;
            continue;
        }
        const asymmetric = offCodec.levelAsymmetryAllowed && ansCodec.levelAsymmetryAllowed;
        const sectionLevel = asymmetric
            ? receiver === 'answer'
                ? ansCodec.level
                : offCodec.level
            : minH264Level(offCodec.level, ansCodec.level);
        agreed =
            agreed === undefined ? sectionLevel : minH264Level(agreed, sectionLevel);
    }
    if (matchedSections === 0 || agreed === undefined) {
        return undefined;
    }
    return sawFallback ? minH264Level(agreed, H264_FALLBACK_LEVEL) : agreed;
}
/** Viewer keyframe requests honored per session per second. */
exports.MAX_VIEWER_KEYFRAMES_PER_S = 4;
/** How long helper frames may arrive with 0 forwarded / stuck awaitingKey before E3_TRANSPORT_STALLED. */
exports.E3_TRANSPORT_STALL_MS = 1500;
/** Minimum interval between E3 auto-keyframe requests per stream. */
exports.E3_KEYFRAME_RETRY_MS = 1500;
class RtcSender {
    constructor(transport, hooks, now = () => Date.now(), opts = {}) {
        this.transport = transport;
        this.hooks = hooks;
        this.now = now;
        this.sessions = new Map();
        this.streams = [];
        this.agents = [];
        this.paused = false;
        this.screenLocked = false;
        /** Last frame_meta per stream, and when it was sent. */
        this.lastMeta = new Map();
        /** open() calls still waiting for the transport (they count against the cap). */
        this.opening = 0;
        /** Per stream since the last stats line: access units and bytes sent. */
        this.sent = new Map();
        /** Stream id -> validated Annex A SPS level from the latest key/SPS access unit. */
        this.activeSpsLevel = new Map();
        /** Stream id -> last timestamp a post-ack compliance-recovery IDR was requested. */
        this.lastComplianceKeyAt = new Map();
        /** Per-(session, stream) E3 transport stall state (helper frames arriving but not forwarded). */
        this.transportHealth = new Map();
        /** Per-streamId last timestamp an E3 auto-keyframe was requested (deduplicated across sessions). */
        this.lastE3KeyframeAt = new Map();
        /** Latest helper `stream_health` per streamId (replayed on `onDcOpen` / slot bind / un-gate, pruned in `setStreams`). */
        this.latestHelperHealth = new Map();
        /** Latest host (E3) `stream_health` per `${sessionId}\0${streamId}` (replayed on remote un-gate, pruned on close/slot loss/setStreams). */
        this.latestHostHealth = new Map();
        /** Stream IDs that were blocked for remote sessions (`remoteGated` or `redacted`) at the end of the last `setStreams` (immutable against in-place `PreviewStream` mutation). */
        this.remoteBlockedStreams = new Set();
        /** `${sessionId}\0${source}\0${streamId}` keys where a remote session received a degraded state and still owes a `HEALTHY` replay on un-gating. */
        this.remoteDeliveredDegraded = new Set();
        /** Monotonic configure-generation counter incremented on every aggregate cap step-down. */
        this.demandConfigGen = 0;
        this.log = hooks.log ?? (() => { });
        this.slots = (0, protocol_1.clampVideoSlots)(opts.slots ?? protocol_1.DEFAULT_VIDEO_SLOTS);
        transport?.setEvents({
            onState: (id, state) => {
                if (state === 'failed' || state === 'closed') {
                    this.close(id);
                }
            },
            onDcOpen: (id) => this.onDcOpen(id),
            onDcMessage: (id, data) => this.handleViewerMessage(id, data),
            onKeyframe: (id) => {
                if (this.sessions.has(id)) {
                    this.hooks.onNeedKeyframe();
                }
            },
            onReset: () => {
                // The sidecar died with every WebRTC session in it; direct local port
                // sessions do not run through the sidecar and stay alive.
                for (const s of [...this.sessions.values()]) {
                    if (!s.localPort) {
                        this.close(s.id, false);
                    }
                }
            },
        });
    }
    handleViewerMessage(id, data) {
        const s = this.sessions.get(id);
        if (!s) {
            return;
        }
        const m = (0, protocol_1.parseViewerMessage)(data);
        if (!m) {
            this.log('[DesktopHost] dropped a viewer message (not allowed)');
            return;
        }
        if (m.t === 'keyframe') {
            this.viewerKeyframe(s, m.streamId);
            return;
        }
        if (m.t === 'takeOver' || m.t === 'handBack') {
            // Idempotent in the host; capped here like keyframes (UC-7).
            const now = this.now();
            s.controlAsks = s.controlAsks.filter((t) => now - t < 1000);
            if (s.controlAsks.length >= exports.MAX_VIEWER_KEYFRAMES_PER_S) {
                return;
            }
            s.controlAsks.push(now);
        }
        this.hooks.onControl(m, id, s.kind === 'remote' ? s.root : undefined);
    }
    get sessionCount() {
        return this.sessions.size;
    }
    hasSession(id) {
        return this.sessions.has(id);
    }
    /** A local session over a direct MessagePort (no WebRTC / sidecar spawn). */
    openLocalPort(port, opts = {}) {
        const rawLevel = opts.maxH264Level;
        const requestedLevel = typeof rawLevel === 'number' && Number.isInteger(rawLevel)
            ? rawLevel
            : undefined;
        const cap = h264LevelPreviewCap(requestedLevel);
        if (!cap) {
            port.close();
            throw new Error('INVALID_LEVEL: requested H.264 level is below Level 2.0');
        }
        try {
            this.reserve();
        }
        catch (err) {
            port.close();
            throw err;
        }
        const id = crypto.randomBytes(16).toString('hex');
        const mids = Array.from({ length: this.slots }, (_, i) => (0, protocol_1.slotMid)(i));
        try {
            port.setEvents({
                onMessage: (data) => this.handleViewerMessage(id, data),
                onClose: () => this.close(id, false),
                onDrained: () => {
                    if (this.sessions.has(id)) {
                        this.hooks.onNeedKeyframe();
                    }
                },
            });
            const s = this.add({
                id,
                kind: 'local',
                root: '',
                deviceId: '',
                mids,
                offerSdp: '',
                cap,
                expiresAt: this.now() + exports.SESSION_TTL_MS,
                localPort: port,
            });
            this.onDcOpen(id);
            if (s.closed) {
                throw new Error('preview port closed during open');
            }
            this.log(`[DesktopHost] preview port session ${id.slice(0, 8)} opened (${mids.length} slots, maxH264Level=${cap.maxH264Level ?? H264_FALLBACK_LEVEL})`);
            return { sessionId: id, type: 'port', mids };
        }
        catch (err) {
            try {
                if (this.sessions.has(id)) {
                    this.close(id, false);
                }
                else {
                    port.close();
                }
            }
            catch {
                // preserve the original openLocalPort error after evicting/closing
            }
            throw err;
        }
        finally {
            this.opening--;
        }
    }
    /** A local session: a non-trickle offer with loopback candidates only. */
    async open() {
        if (!this.transport) {
            throw new Error('the preview needs the agy-desktop-rtc sidecar');
        }
        this.reserve();
        const id = crypto.randomBytes(16).toString('hex');
        try {
            const { sdp } = await this.transport.openLocal(id, this.slots);
            const f = loopbackOnlySdp(sdp);
            // The slots the sidecar really offered (an older one offers 6).
            const offered = (0, protocol_1.videoMids)(sdp).slice(0, this.slots);
            if (f.kept === 0) {
                this.transport.close(id);
                throw new Error('no loopback ICE candidate gathered');
            }
            this.add({
                id,
                kind: 'local',
                root: '',
                deviceId: '',
                mids: offered.length
                    ? offered
                    : Array.from({ length: this.slots }, (_, i) => (0, protocol_1.slotMid)(i)),
                offerSdp: f.sdp,
                // Conservative Level 3.1 cap until the viewer's SDP answer declares its level.
                cap: exports.H264_FALLBACK_VIEWER_CAP,
                expiresAt: this.now() + exports.SESSION_TTL_MS,
            });
            this.log(`[DesktopHost] preview session ${id.slice(0, 8)} offered (${f.kept} loopback candidates, ${f.dropped} dropped)`);
            return { sessionId: id, type: 'offer', sdp: f.sdp };
        }
        finally {
            this.opening--;
        }
    }
    /** Applies the local viewer's (non-trickle) answer, loopback only. */
    async answer(sessionId, sdp) {
        const s = this.sessions.get(sessionId);
        if (!s || s.kind !== 'local' || s.localPort || !this.transport) {
            throw new Error('unknown preview session');
        }
        if (typeof sdp !== 'string' || Buffer.byteLength(sdp) > exports.MAX_SDP_BYTES) {
            throw new Error('bad answer');
        }
        const f = loopbackOnlySdp(sdp);
        if (f.kept === 0) {
            this.close(sessionId);
            throw new Error('the answer has no loopback ICE candidate');
        }
        const level = negotiatedH264ReceiveLevel(s.offerSdp, f.sdp, 'answer', s.mids);
        const nextCap = h264LevelPreviewCap(level);
        if (!nextCap) {
            this.close(sessionId);
            throw new Error('INVALID_SDP: negotiated H.264 level is below Level 2.0');
        }
        try {
            await this.transport.answer(sessionId, f.sdp);
        }
        catch (err) {
            // A failed handshake must not hold one of the MAX_SESSIONS until its TTL.
            this.close(sessionId);
            throw err;
        }
        if (!s.closed && this.sessions.get(sessionId) === s) {
            const wasUnanswered = s.offerSdp !== '';
            s.offerSdp = '';
            const capChanged = !viewerCapsEqual(s.cap, nextCap);
            if (capChanged) {
                s.cap = nextCap;
                if (s.fencedFromCap && !viewerCapStepsDown(s.fencedFromCap, nextCap)) {
                    s.fencedFromCap = undefined;
                    s.minConfigGen = 0;
                    for (const sl of s.slots) {
                        sl.minConfigGen = 0;
                    }
                }
            }
            if (capChanged ||
                (wasUnanswered &&
                    this.lastDemandCap !== undefined &&
                    !viewerCapsEqual(this.lastDemandCap, nextCap))) {
                this.emitDemand();
            }
        }
        this.log(`[DesktopHost] preview session ${sessionId.slice(0, 8)} answered (${f.kept} loopback candidates, ${f.dropped} dropped)`);
    }
    /**
     * A remote session for `root`: the transport answers the viewer's offer
     * (already validated by the caller: size, fingerprint, device proof,
     * pairing). Throws Error('VIEWER_LIMIT' | 'NO_STREAMS' | ...).
     */
    async openRemote(o) {
        if (!/^[0-9a-f]{32}$/.test(o.sessionId) || this.sessions.has(o.sessionId)) {
            throw new Error('INVALID_SESSION: bad or duplicate session id');
        }
        if (!this.rootRunning(o.root)) {
            throw new Error('NO_STREAMS: no computer agent of that conversation is running');
        }
        if (!this.transport) {
            throw new Error('NO_STREAMS: the preview needs the agy-desktop-rtc sidecar');
        }
        this.reserve();
        try {
            const r = await this.transport.openRemote(o.sessionId, o.offerSdp, o.iceServers, this.slots);
            // The world may have moved during the sidecar's gather.
            if (!this.rootRunning(o.root) || o.deadlineMs <= this.now()) {
                this.transport.close(o.sessionId);
                throw new Error(this.rootRunning(o.root)
                    ? 'UNKNOWN_SESSION: the view expired while it opened'
                    : 'NO_STREAMS: no computer agent of that conversation is running');
            }
            const mids = r.mids.slice(0, this.slots);
            const f = noRawHostSdp(r.sdp);
            if (mids.length === 0 || f.kept === 0) {
                this.transport.close(o.sessionId);
                throw new Error(mids.length === 0
                    ? 'INVALID_SDP: the offer has no H.264 receive slot'
                    : 'NO_STREAMS: no usable ICE candidate');
            }
            const level = negotiatedH264ReceiveLevel(o.offerSdp, f.sdp, 'offer', mids);
            const levelCap = h264LevelPreviewCap(level);
            if (!levelCap) {
                this.transport.close(o.sessionId);
                throw new Error('INVALID_SDP: negotiated H.264 level is below Level 2.0');
            }
            // Remote viewers are always capped at <= 1280@30 / 4 Mbps (and even lower
            // if their SDP offer/answer negotiates below Level 3.1, down to Level 2.0).
            const cap = intersectViewerCaps(levelCap, exports.REMOTE_VIEWER_CAP);
            const s = this.add({
                id: o.sessionId,
                kind: 'remote',
                root: o.root,
                deviceId: o.deviceId,
                mids,
                offerSdp: '',
                cap,
                expiresAt: o.deadlineMs + exports.REMOTE_GRACE_MS,
            });
            this.log(`[DesktopHost] remote view ${o.sessionId.slice(0, 8)} answered (${mids.length} slots, ${f.kept} candidates, ${f.dropped} raw host dropped)`);
            return { sdp: f.sdp, streams: this.remoteStreams(s) };
        }
        finally {
            this.opening--;
        }
    }
    /** Extends a local session's TTL; false if it is gone. */
    renew(sessionId) {
        const s = this.sessions.get(sessionId);
        if (!s || s.kind !== 'local') {
            return false;
        }
        s.expiresAt = this.now() + exports.SESSION_TTL_MS;
        return true;
    }
    /** Sets a remote session's latest deadline; false if it is gone. */
    renewRemote(sessionId, deadlineMs) {
        const s = this.sessions.get(sessionId);
        if (!s || s.kind !== 'remote') {
            return false;
        }
        s.expiresAt = deadlineMs + exports.REMOTE_GRACE_MS;
        return true;
    }
    close(sessionId, tellTransport = true) {
        const s = this.sessions.get(sessionId);
        if (!s || s.closed) {
            return;
        }
        s.closed = true;
        this.sessions.delete(sessionId);
        const prefix = `${sessionId}\0`;
        for (const key of [...this.transportHealth.keys()]) {
            if (key.startsWith(prefix)) {
                this.transportHealth.delete(key);
            }
        }
        for (const key of [...this.latestHostHealth.keys()]) {
            if (key.startsWith(prefix)) {
                this.latestHostHealth.delete(key);
            }
        }
        for (const key of [...this.remoteDeliveredDegraded]) {
            if (key.startsWith(prefix)) {
                this.remoteDeliveredDegraded.delete(key);
            }
        }
        if (s.localPort) {
            s.localPort.close();
        }
        else if (tellTransport) {
            this.transport?.close(sessionId);
        }
        this.log(`[DesktopHost] preview session ${sessionId.slice(0, 8)} closed`);
        this.emitDemand();
        try {
            this.hooks.onSessionClosed?.(sessionId);
        }
        catch {
            // never affects the sender
        }
        if (this.sessions.size === 0) {
            if (this.ttlTimer) {
                clearInterval(this.ttlTimer);
                this.ttlTimer = undefined;
            }
            if (this.statsTimer) {
                clearInterval(this.statsTimer);
                this.statsTimer = undefined;
            }
            this.lastEmptyStatsKey = undefined;
        }
    }
    /** Closes every remote session a device opened (it was revoked). */
    closeDevice(deviceId) {
        let n = 0;
        for (const s of [...this.sessions.values()]) {
            if (s.kind === 'remote' && s.deviceId === deviceId) {
                this.close(s.id);
                n++;
            }
        }
        return n;
    }
    closeAll() {
        for (const id of [...this.sessions.keys()]) {
            this.close(id);
        }
    }
    // ---- host -> viewers ----
    /** Layer 2's agents (on every state change). */
    setAgents(agents, paused) {
        this.agents = [...agents];
        this.paused = paused;
        for (const s of [...this.sessions.values()]) {
            if (s.kind === 'remote' && !this.rootRunning(s.root)) {
                // AGENT_STOPPED or lease end for the root's last agent.
                this.log(`[DesktopHost] remote view ${s.id.slice(0, 8)}: no running agent of its conversation left`);
                this.close(s.id);
                continue;
            }
            this.sendTo(s, this.agentsMessageFor(s));
        }
    }
    /** The Mac's screen lock (re-sends the agents message on a change). */
    setScreenLocked(locked) {
        if (locked === this.screenLocked) {
            return;
        }
        this.screenLocked = locked;
        for (const s of this.sessions.values()) {
            this.sendTo(s, this.agentsMessageFor(s));
        }
    }
    /** One agent action (C12b activity), to the sessions that may see it. */
    sendActivity(a) {
        const msg = { v: 1, t: 'activity', a };
        for (const s of this.sessions.values()) {
            if (s.kind === 'local' || a.rootConversationId === s.root) {
                this.sendTo(s, msg);
            }
        }
    }
    /** The streams changed: slots, `streams` messages, keyframes. */
    setStreams(streams) {
        const wasBlockedIds = new Set(this.remoteBlockedStreams);
        this.streams = [...streams];
        if (this.streams.length > 0) {
            this.lastEmptyStatsKey = undefined;
        }
        const liveIds = new Set(streams.map((s) => s.streamId));
        for (const id of [...this.lastMeta.keys()]) {
            if (!liveIds.has(id)) {
                this.lastMeta.delete(id);
            }
        }
        for (const id of [...this.activeSpsLevel.keys()]) {
            if (!liveIds.has(id)) {
                this.activeSpsLevel.delete(id);
            }
        }
        for (const id of [...this.lastComplianceKeyAt.keys()]) {
            if (!liveIds.has(id)) {
                this.lastComplianceKeyAt.delete(id);
            }
        }
        for (const id of [...this.lastE3KeyframeAt.keys()]) {
            if (!liveIds.has(id)) {
                this.lastE3KeyframeAt.delete(id);
            }
        }
        for (const key of [...this.transportHealth.keys()]) {
            const sid = key.slice(key.indexOf('\0') + 1);
            if (!liveIds.has(sid)) {
                this.transportHealth.delete(key);
            }
        }
        for (const key of [...this.latestHostHealth.keys()]) {
            const sid = key.slice(key.indexOf('\0') + 1);
            if (!liveIds.has(sid)) {
                this.latestHostHealth.delete(key);
            }
        }
        for (const id of [...this.latestHelperHealth.keys()]) {
            if (!liveIds.has(id)) {
                this.latestHelperHealth.delete(id);
            }
        }
        for (const key of [...this.remoteDeliveredDegraded]) {
            const sid = key.slice(key.lastIndexOf('\0') + 1);
            if (!liveIds.has(sid)) {
                this.remoteDeliveredDegraded.delete(key);
            }
        }
        const streamById = new Map(this.streams.map((st) => [st.streamId, st]));
        for (const s of this.sessions.values()) {
            const added = this.assignSlots(s);
            this.sendTo(s, this.streamsMessage(s));
            if (!s.dcOpen) {
                continue;
            }
            // Replay active degraded helper health for streams newly bound into a slot.
            const replayedAdded = new Set();
            for (const sid of added) {
                const latest = this.latestHelperHealth.get(sid);
                if (latest && latest.code !== 'HEALTHY') {
                    this.sendHealthToSession(s, latest);
                    replayedAdded.add(sid);
                }
            }
            // Replay latest helper and host health independently when a remote stream
            // transitions out of `remoteGated`/`redacted` (including in-place mutation)
            // so neither source stays stuck on a stale degraded state.
            if (s.kind === 'remote') {
                for (const sl of s.slots) {
                    if (!sl.streamId) {
                        continue;
                    }
                    const cur = streamById.get(sl.streamId);
                    const wasBlocked = wasBlockedIds.has(sl.streamId);
                    const nowBlocked = Boolean(cur?.remoteGated || cur?.state === 'redacted');
                    if (!wasBlocked || nowBlocked) {
                        continue;
                    }
                    if (!replayedAdded.has(sl.streamId)) {
                        const latestHelper = this.latestHelperHealth.get(sl.streamId);
                        const helperKey = `${s.id}\0helper\0${sl.streamId}`;
                        if (latestHelper &&
                            (latestHelper.code !== 'HEALTHY' ||
                                this.remoteDeliveredDegraded.has(helperKey))) {
                            this.sendHealthToSession(s, latestHelper);
                        }
                    }
                    const latestHost = this.latestHostHealth.get(`${s.id}\0${sl.streamId}`);
                    const hostKey = `${s.id}\0host\0${sl.streamId}`;
                    if (latestHost &&
                        (latestHost.code !== 'HEALTHY' ||
                            this.remoteDeliveredDegraded.has(hostKey))) {
                        this.sendHealthToSession(s, latestHost);
                    }
                }
            }
        }
        this.remoteBlockedStreams.clear();
        for (const st of this.streams) {
            if (st.remoteGated || st.state === 'redacted') {
                this.remoteBlockedStreams.add(st.streamId);
            }
        }
    }
    remoteSafeHealthMsg(ev) {
        return {
            v: 1,
            t: 'stream_health',
            streamId: ev.streamId,
            code: ev.code,
            state: ev.state,
            source: ev.source,
            tsMs: ev.tsMs,
            ...(ev.occPct !== undefined ? { occPct: ev.occPct } : {}),
            ...(ev.recoveredFrom ? { recoveredFrom: ev.recoveredFrom } : {}),
        };
    }
    sendHealthToSession(s, ev) {
        if (!s.dcOpen) {
            return;
        }
        const carries = s.slots.some((sl) => sl.streamId === ev.streamId);
        if (!carries) {
            return;
        }
        if (s.kind === 'remote') {
            const stream = this.streams.find((x) => x.streamId === ev.streamId);
            if (stream?.remoteGated || stream?.state === 'redacted') {
                return;
            }
            const rKey = `${s.id}\0${ev.source}\0${ev.streamId}`;
            if (ev.code === 'HEALTHY') {
                this.remoteDeliveredDegraded.delete(rKey);
            }
            else {
                this.remoteDeliveredDegraded.add(rKey);
            }
            this.sendTo(s, this.remoteSafeHealthMsg(ev));
        }
        else {
            this.sendTo(s, { v: 1, t: 'stream_health', ...ev });
        }
    }
    /** Forwards a structured `stream_health` event to sessions carrying that stream. */
    emitStreamHealth(ev, targetSessionId) {
        if (ev.streamId.length === 0 ||
            !this.streams.some((x) => x.streamId === ev.streamId)) {
            return;
        }
        if (ev.source === 'host') {
            this.log(`[DesktopHost] stream_health source=host stream=${ev.streamId} code=${ev.code} state=${ev.state}` +
                (ev.reason ? ` reason=${ev.reason}` : ''));
            if (targetSessionId) {
                const s = this.sessions.get(targetSessionId);
                if (s && s.slots.some((sl) => sl.streamId === ev.streamId)) {
                    this.latestHostHealth.set(`${s.id}\0${ev.streamId}`, ev);
                }
            }
        }
        else {
            this.latestHelperHealth.set(ev.streamId, ev);
        }
        if (targetSessionId) {
            const s = this.sessions.get(targetSessionId);
            if (s) {
                this.sendHealthToSession(s, ev);
            }
            return;
        }
        for (const s of this.sessions.values()) {
            this.sendHealthToSession(s, ev);
        }
    }
    /** One frame: the access unit to every session carrying it, plus meta. */
    sendFrame(stream, r) {
        this.sendMeta(stream, r);
        if (r.payload.length === 0) {
            return; // state-only record
        }
        const unackedStreamStepDown = (stream.configGen ?? 0) > (stream.ackedConfigGen ?? 0);
        const sps = inspectAnnexBH264Sps(r.payload);
        let auLevel;
        if (r.key) {
            // Every key/IDR AU must carry a valid in-band SPS; missing/corrupt fails closed.
            if (sps.hasSps && sps.level !== undefined) {
                this.activeSpsLevel.set(stream.streamId, sps.level);
                auLevel = sps.level;
            }
            else {
                this.activeSpsLevel.delete(stream.streamId);
            }
        }
        else if (sps.hasSps) {
            if (sps.level !== undefined) {
                this.activeSpsLevel.set(stream.streamId, sps.level);
                auLevel = sps.level;
            }
            else {
                this.activeSpsLevel.delete(stream.streamId);
            }
        }
        else {
            auLevel = this.activeSpsLevel.get(stream.streamId);
        }
        let forwarded = false;
        let dropped = false;
        let needCompliantKey = false;
        let e3RequestedKey = false;
        const now = this.now();
        for (const s of this.sessions.values()) {
            const idx = s.slots.findIndex((x) => x.streamId === stream.streamId);
            if (idx < 0) {
                continue;
            }
            const slot = s.slots[idx];
            const thKey = `${s.id}\0${stream.streamId}`;
            const clearPendingTimer = () => {
                const th = this.transportHealth.get(thKey);
                if (th) {
                    th.unforwardedSince = undefined;
                }
            };
            if (s.offerSdp !== '') {
                // An unanswered local offer cannot receive RTP yet; wait until answer()
                // negotiates its receive level.
                slot.awaitingKey = true;
                clearPendingTimer();
                continue;
            }
            if (s.kind === 'remote' && stream.remoteGated) {
                // The local user is in control (and may be typing): remote viewers
                // see nothing until it is handed back. Resume at the next IDR.
                slot.awaitingKey = true;
                clearPendingTimer();
                continue;
            }
            const requiredGen = Math.max(slot.minConfigGen, s.minConfigGen);
            const genAcked = !unackedStreamStepDown &&
                (requiredGen === 0 || (stream.ackedConfigGen ?? 0) >= requiredGen);
            if (!genAcked) {
                // Pre-step-down AU encoded before preview_configure was acknowledged:
                // drop and wait for configure ack before requesting a compliant IDR.
                slot.awaitingKey = true;
                clearPendingTimer();
                continue;
            }
            const maxLevel = s.cap.maxH264Level ?? H264_FALLBACK_LEVEL;
            if (!(0, previewManager_1.isSupportedH264ReceiveLevel)(maxLevel)) {
                slot.awaitingKey = true;
                clearPendingTimer();
                continue;
            }
            const recordSessionStall = (reason) => {
                let th = this.transportHealth.get(thKey);
                if (!th) {
                    th = { unforwardedSince: now, stalled: false, lastNotifiedAt: 0 };
                    this.transportHealth.set(thKey, th);
                }
                const unforwardedSince = th.unforwardedSince ?? now;
                th.unforwardedSince = unforwardedSince;
                if (now - unforwardedSince < exports.E3_TRANSPORT_STALL_MS) {
                    return;
                }
                if (!th.stalled || now - th.lastNotifiedAt >= exports.E3_KEYFRAME_RETRY_MS) {
                    th.stalled = true;
                    th.lastNotifiedAt = now;
                    this.emitStreamHealth({
                        streamId: stream.streamId,
                        code: 'E3_TRANSPORT_STALLED',
                        state: 'degraded',
                        source: 'host',
                        reason,
                        tsMs: now,
                    }, s.id);
                }
                const lastStreamKeyAt = this.lastE3KeyframeAt.get(stream.streamId);
                if (!e3RequestedKey &&
                    (lastStreamKeyAt === undefined ||
                        now - lastStreamKeyAt >= exports.E3_KEYFRAME_RETRY_MS)) {
                    e3RequestedKey = true;
                    this.lastE3KeyframeAt.set(stream.streamId, now);
                    this.lastComplianceKeyAt.set(stream.streamId, now);
                    if (this.hooks.onStreamKeyframe) {
                        this.hooks.onStreamKeyframe(stream.streamId);
                    }
                    else {
                        this.hooks.onNeedKeyframe();
                    }
                }
            };
            const spsCompliant = auLevel !== undefined &&
                (0, previewManager_1.h264LevelRank)(auLevel) <= (0, previewManager_1.h264LevelRank)(maxLevel);
            if (!spsCompliant || !frameFitsViewerCap(r.widthPx, r.heightPx, s.cap)) {
                slot.awaitingKey = true;
                recordSessionStall('awaiting_keyframe_stuck');
                if (r.key || !spsCompliant) {
                    needCompliantKey = true;
                }
                continue;
            }
            if (slot.awaitingKey) {
                if (!r.key) {
                    recordSessionStall('awaiting_keyframe_stuck');
                    continue; // a decoder can't start mid-GOP
                }
                slot.awaitingKey = false;
            }
            const accepted = s.localPort
                ? s.localPort.sendFrame({
                    mid: s.mids[idx],
                    streamId: stream.streamId,
                    tsMs: r.tsMs,
                    key: r.key,
                    widthPx: r.widthPx,
                    heightPx: r.heightPx,
                    payload: r.payload,
                })
                : (this.transport?.sendSample(s.id, idx, r.tsMs, r.key, r.payload) ??
                    false);
            if (accepted) {
                forwarded = true;
                const th = this.transportHealth.get(thKey);
                if (th) {
                    const wasStalled = th.stalled;
                    th.unforwardedSince = undefined;
                    th.stalled = false;
                    if (wasStalled) {
                        this.emitStreamHealth({
                            streamId: stream.streamId,
                            code: 'HEALTHY',
                            state: 'healthy',
                            source: 'host',
                            recoveredFrom: 'E3_TRANSPORT_STALLED',
                            tsMs: now,
                        }, s.id);
                    }
                }
            }
            else {
                // Dropped (transport backed up or down): resume at the next IDR.
                slot.awaitingKey = true;
                dropped = true;
                recordSessionStall('zero_forwarded');
            }
        }
        if (forwarded) {
            const c = this.sent.get(stream.streamId) ?? { aus: 0, bytes: 0 };
            c.aus++;
            c.bytes += r.payload.length;
            this.sent.set(stream.streamId, c);
            if (r.key && !needCompliantKey) {
                this.lastComplianceKeyAt.delete(stream.streamId);
            }
        }
        if (!e3RequestedKey) {
            if (dropped) {
                this.hooks.onNeedKeyframe();
            }
            else if (needCompliantKey) {
                this.requestComplianceKeyframe(stream.streamId);
            }
        }
    }
    /**
     * One line of preview stats (logged every second while a viewer is
     * connected): sessions (local/remote) with their selected pair class
     * (never an address), and per stream the slot, state, AU/s and kbit/s.
     */
    statsLine(stats) {
        const pairs = [...this.sessions.values()].map((s) => {
            if (s.localPort) {
                return `${s.kind}:port`;
            }
            const st = stats.find((x) => x.sessionId === s.id);
            return `${s.kind}:${st ? st.pair : 'none'}`;
        });
        const streams = this.streams.map((st) => {
            const c = this.sent.get(st.streamId) ?? { aus: 0, bytes: 0 };
            return `${(0, protocol_1.slotMid)(st.slot)}:${st.streamId}:${st.state}:${c.aus}au/s:${Math.round((c.bytes * 8) / 1000)}kbps`;
        });
        this.sent.clear();
        return `[DesktopHost] preview stats sessions=${this.sessions.size} pairs=[${pairs.join(',')}] streams=[${streams.join(' ')}]`;
    }
    // ---- internals ----
    reserve() {
        if (this.sessions.size + this.opening >= exports.MAX_SESSIONS) {
            throw new Error(`VIEWER_LIMIT: at most ${exports.MAX_SESSIONS} preview sessions`);
        }
        this.opening++;
    }
    add(o) {
        const s = {
            ...o,
            minConfigGen: 0,
            slots: o.mids.map(() => ({
                streamId: '',
                awaitingKey: true,
                minConfigGen: 0,
            })),
            dcOpen: false,
            keyframeAsks: [],
            controlAsks: [],
            closed: false,
        };
        this.sessions.set(s.id, s);
        this.armTimers();
        this.emitDemand();
        this.assignSlots(s);
        return s;
    }
    emitDemand() {
        const active = [...this.sessions.values()];
        const local = active.filter((s) => s.kind === 'local').length;
        const roots = [
            ...new Set(active.filter((s) => s.kind === 'remote').map((s) => s.root)),
        ];
        // Apply an unanswered local session's conservative Level 3.1 warm-up cap
        // only while no answered session is active, so opening a second local
        // viewer does not transiently step down an active Level 5.x stream before
        // answer() negotiates its level.
        const answered = active.filter((s) => s.offerSdp === '');
        const capSources = answered.length > 0 ? answered : active;
        let viewerCap;
        for (const s of capSources) {
            viewerCap = viewerCap ? intersectViewerCaps(viewerCap, s.cap) : s.cap;
        }
        const prevCap = this.lastDemandCap;
        const steppedDown = prevCap !== undefined &&
            viewerCap !== undefined &&
            viewerCapStepsDown(prevCap, viewerCap);
        if (steppedDown) {
            const gen = ++this.demandConfigGen;
            for (const s of capSources) {
                if (viewerCapStepsDown(prevCap, s.cap)) {
                    s.minConfigGen = gen;
                    s.fencedFromCap = s.fencedFromCap ?? prevCap;
                    for (const sl of s.slots) {
                        sl.minConfigGen = gen;
                        sl.awaitingKey = true;
                    }
                }
            }
        }
        this.lastDemandCap = viewerCap;
        this.hooks.onDemand(local, roots, viewerCap, this.demandConfigGen > 0 ? this.demandConfigGen : undefined);
    }
    requestComplianceKeyframe(streamId) {
        const now = this.now();
        const last = this.lastComplianceKeyAt.get(streamId);
        if (last !== undefined && now - last < exports.COMPLIANCE_KEYFRAME_COOLDOWN_MS) {
            return;
        }
        this.lastComplianceKeyAt.set(streamId, now);
        if (this.hooks.onStreamKeyframe) {
            this.hooks.onStreamKeyframe(streamId);
        }
        else {
            this.hooks.onNeedKeyframe();
        }
    }
    /** Whether some agent of `root` is in the lease and not stopped. */
    hasRunningAgent(root) {
        return this.rootRunning(root);
    }
    rootRunning(root) {
        return (!!root &&
            this.agents.some((a) => a.rootConversationId === root && !a.stopped));
    }
    /** The streams a session may carry, in slot order. */
    streamsFor(s) {
        if (s.kind === 'local') {
            return s.slots.map((_, i) => this.streams.find((x) => x.slot === i));
        }
        const mine = this.streams
            .filter((x) => x.mode === 'window' && x.root === s.root)
            .sort((a, b) => a.slot - b.slot);
        // Keep streams in the slots they already have; fill the rest in order.
        const out = s.slots.map((sl) => mine.find((x) => x.streamId === sl.streamId));
        for (const st of mine) {
            if (out.includes(st)) {
                continue;
            }
            const free = out.findIndex((x) => !x);
            if (free < 0) {
                break;
            }
            out[free] = st;
        }
        return out;
    }
    assignSlots(s) {
        let needKey = false;
        const prevCarried = new Set();
        for (const sl of s.slots) {
            if (sl.streamId) {
                prevCarried.add(sl.streamId);
            }
        }
        const want = this.streamsFor(s);
        for (let i = 0; i < s.slots.length; i++) {
            const id = want[i]?.streamId ?? '';
            if (s.slots[i].streamId !== id) {
                s.slots[i].streamId = id;
                s.slots[i].awaitingKey = true;
                s.slots[i].minConfigGen = id ? s.minConfigGen : 0;
                needKey = needKey || !!id;
            }
        }
        const nowCarried = new Set();
        const added = [];
        for (const sl of s.slots) {
            if (sl.streamId) {
                nowCarried.add(sl.streamId);
                if (!prevCarried.has(sl.streamId)) {
                    added.push(sl.streamId);
                }
            }
        }
        for (const oldId of prevCarried) {
            if (!nowCarried.has(oldId)) {
                this.transportHealth.delete(`${s.id}\0${oldId}`);
                this.latestHostHealth.delete(`${s.id}\0${oldId}`);
                this.remoteDeliveredDegraded.delete(`${s.id}\0helper\0${oldId}`);
                this.remoteDeliveredDegraded.delete(`${s.id}\0host\0${oldId}`);
            }
        }
        if (needKey) {
            this.hooks.onNeedKeyframe();
        }
        return added;
    }
    /**
     * A viewer's keyframe request: only for a stream the session carries, at
     * most {@link MAX_VIEWER_KEYFRAMES_PER_S} per session per second.
     */
    viewerKeyframe(s, streamId) {
        if (!s.slots.some((sl) => sl.streamId === streamId)) {
            return; // not one of its streams
        }
        if (s.kind === 'remote' &&
            this.streams.find((x) => x.streamId === streamId)?.remoteGated) {
            return; // gated while the local user is in control (UC-3)
        }
        const now = this.now();
        s.keyframeAsks = s.keyframeAsks.filter((t) => now - t < 1000);
        if (s.keyframeAsks.length >= exports.MAX_VIEWER_KEYFRAMES_PER_S) {
            return;
        }
        s.keyframeAsks.push(now);
        if (this.hooks.onStreamKeyframe) {
            this.hooks.onStreamKeyframe(streamId);
        }
        else {
            this.hooks.onNeedKeyframe();
        }
    }
    /** The color the host assigned to an agent (AgentColors), if known. */
    colorOf(actorId) {
        return this.agents.find((a) => a.actor.id === actorId)?.actor.colorIndex;
    }
    remoteStreams(s) {
        const out = [];
        s.slots.forEach((sl, i) => {
            const st = this.streams.find((x) => x.streamId === sl.streamId);
            if (st) {
                out.push({
                    streamId: st.streamId,
                    bundleId: st.bundleId,
                    windowId: st.window?.windowId ?? 0,
                    mid: s.mids[i],
                });
            }
        });
        return out;
    }
    agentsMessageFor(s) {
        const agents = s.kind === 'local'
            ? this.agents
            : this.agents.filter((a) => a.rootConversationId === s.root);
        return {
            v: 1,
            t: 'agents',
            agents,
            paused: this.paused,
            screenLocked: this.screenLocked,
        };
    }
    streamsMessage(s) {
        const streams = [];
        s.slots.forEach((sl, i) => {
            const st = this.streams.find((x) => x.streamId === sl.streamId);
            if (st) {
                const info = {
                    streamId: st.streamId,
                    mid: s.mids[i],
                    appId: st.appId,
                    bundleId: st.bundleId,
                    state: st.state,
                };
                const color = this.colorOf(st.actorId);
                if (color !== undefined) {
                    info.colorIndex = color;
                }
                if (st.actorId) {
                    info.actorId = st.actorId;
                }
                if (st.root) {
                    info.rootConversationId = st.root;
                }
                if (st.state === 'redacted' && st.redactReason) {
                    info.redactReason = st.redactReason;
                }
                streams.push(info);
            }
        });
        return { v: 1, t: 'streams', streams };
    }
    onDcOpen(id) {
        const s = this.sessions.get(id);
        if (!s) {
            return;
        }
        s.dcOpen = true;
        this.sendTo(s, this.agentsMessageFor(s));
        this.sendTo(s, this.streamsMessage(s));
        for (const sl of s.slots) {
            if (s.kind === 'remote' &&
                this.streams.find((x) => x.streamId === sl.streamId)?.remoteGated) {
                continue; // no geometry while the user is in control (UC-2)
            }
            const m = this.lastMeta.get(sl.streamId);
            if (m) {
                this.sendTo(s, m.msg);
            }
            const h = this.latestHelperHealth.get(sl.streamId);
            if (h && h.code !== 'HEALTHY') {
                this.sendHealthToSession(s, h);
            }
        }
        this.hooks.onNeedKeyframe();
    }
    sendMeta(stream, r) {
        const reason = r.redacted ? stream.redactReason : undefined;
        const msg = (0, protocol_1.frameMeta)(stream.appId, r, reason, this.colorOf(stream.actorId));
        // Throttle on what matters to the viewer's overlay, not on tsMs.
        const json = JSON.stringify({
            w: r.window ?? null,
            px: [r.widthPx, r.heightPx],
            red: r.redacted,
            why: reason ?? '',
            c: this.colorOf(stream.actorId) ?? -1,
            min: r.minimized,
        });
        const last = this.lastMeta.get(stream.streamId);
        const now = this.now();
        if (last &&
            last.json === json &&
            now - last.sentAt < protocol_1.FRAME_META_MIN_INTERVAL_MS) {
            last.msg = msg;
            return;
        }
        this.lastMeta.set(stream.streamId, { json, sentAt: now, msg });
        for (const s of this.sessions.values()) {
            if (s.kind === 'remote' && stream.remoteGated) {
                continue; // no geometry either while the user is in control (UC-2)
            }
            if (s.slots.some((sl) => sl.streamId === stream.streamId)) {
                this.sendTo(s, msg);
            }
        }
    }
    sendTo(s, m) {
        if (!s.dcOpen) {
            return;
        }
        const json = (0, protocol_1.encodeHostMessage)(m);
        if (!json) {
            this.log(`[DesktopHost] dropped an oversized ${m.t} message`);
            return;
        }
        if (s.localPort) {
            s.localPort.sendControl(json);
        }
        else {
            this.transport?.dcSend(s.id, json);
        }
    }
    armTimers() {
        if (!this.statsTimer) {
            this.statsTimer = setInterval(() => {
                if (this.sessions.size === 0) {
                    return;
                }
                if (this.streams.length === 0) {
                    const emptyKey = [...this.sessions.values()]
                        .map((s) => `${s.id}:${s.kind}`)
                        .join(',');
                    if (this.lastEmptyStatsKey === emptyKey) {
                        return;
                    }
                    this.lastEmptyStatsKey = emptyKey;
                }
                else {
                    this.lastEmptyStatsKey = undefined;
                }
                const hasRtc = [...this.sessions.values()].some((s) => !s.localPort);
                if (!hasRtc || !this.transport) {
                    this.log(this.statsLine([]));
                    return;
                }
                void this.transport
                    .stats()
                    .catch(() => [])
                    .then((st) => this.log(this.statsLine(st)));
            }, 1000);
            this.statsTimer.unref?.();
        }
        if (this.ttlTimer) {
            return;
        }
        this.ttlTimer = setInterval(() => this.expire(), 1000);
        this.ttlTimer.unref?.();
    }
    /** Closes sessions past their TTL or deadline (also called by tests). */
    expire() {
        const now = this.now();
        for (const s of [...this.sessions.values()]) {
            if (s.expiresAt <= now) {
                this.log(`[DesktopHost] preview session ${s.id.slice(0, 8)} expired (${s.kind === 'local' ? 'no renew' : 'deadline'})`);
                this.close(s.id);
            }
        }
    }
}
exports.RtcSender = RtcSender;
