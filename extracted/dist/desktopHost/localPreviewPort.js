"use strict";
/**
 * Bounded local frame + control channel for the Hub's own live preview pane
 * (backed by Electron's `MessagePortMain` in `previewIpc.ts`).
 *
 * `MessagePortMain.postMessage` has no synchronous backpressure signal, so
 * this adapter tracks exact in-flight `{seq -> byteLength}` credits and drops
 * frames once either {@link MAX_PORT_IN_FLIGHT_FRAMES} or
 * {@link MAX_PORT_IN_FLIGHT_BYTES} would be exceeded. Returning `false` from
 * `sendFrame` triggers `RtcSender`'s existing `awaitingKey = true` +
 * `onNeedKeyframe()` path, and `onDrained` asks for a fresh IDR once the
 * renderer acknowledges back below the half-water mark so static windows never
 * stay paused after a transient stall.
 *
 * Node-only, no Electron.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PORT_DRAIN_COOLDOWN_MS = exports.MAX_PORT_IN_FLIGHT_BYTES = exports.PORT_RESERVED_KEYFRAME_CREDITS = exports.MAX_PORT_IN_FLIGHT_FRAMES = void 0;
exports.createLocalPreviewPort = createLocalPreviewPort;
const frames_1 = require("./frames");
const protocol_1 = require("./protocol");
/** Maximum unacknowledged encoded frames queued on one local preview port. */
exports.MAX_PORT_IN_FLIGHT_FRAMES = 8;
/** Frame credits reserved for keyframes so delta bursts cannot starve IDRs. */
exports.PORT_RESERVED_KEYFRAME_CREDITS = 2;
const MAX_PORT_IN_FLIGHT_DELTA_FRAMES = exports.MAX_PORT_IN_FLIGHT_FRAMES - exports.PORT_RESERVED_KEYFRAME_CREDITS;
/** Maximum unacknowledged encoded payload bytes queued on one local port. */
exports.MAX_PORT_IN_FLIGHT_BYTES = 12 * 1024 * 1024;
/** Half-water mark at which a previously congested port emits `onDrained`. */
const PORT_DRAIN_FRAMES = Math.floor(exports.MAX_PORT_IN_FLIGHT_FRAMES / 2);
const PORT_DRAIN_BYTES = Math.floor(exports.MAX_PORT_IN_FLIGHT_BYTES / 2);
/** Minimum interval between `onDrained` keyframe recovery callbacks (ms). */
exports.PORT_DRAIN_COOLDOWN_MS = 250;
/**
 * Copies `payload` into a dedicated exact-length `ArrayBuffer` so structured
 * cloning never exposes unrelated bytes from Node's shared `Buffer` pool slab.
 */
function copyToArrayBuffer(payload) {
    const ab = new ArrayBuffer(payload.byteLength);
    new Uint8Array(ab).set(new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength));
    return ab;
}
/** Wraps a `MessagePortMain` with exact-seq credit backpressure and validation. */
function createLocalPreviewPort(port, now = () => Date.now()) {
    const inFlight = new Map();
    let inFlightBytes = 0;
    let nextSeq = 0;
    let closed = false;
    let started = false;
    let droppedSinceDrain = false;
    let lastDrainAt;
    let drainTimer;
    let events;
    const clearDrainTimer = () => {
        if (drainTimer !== undefined) {
            clearTimeout(drainTimer);
            drainTimer = undefined;
        }
    };
    const resetState = () => {
        clearDrainTimer();
        inFlight.clear();
        inFlightBytes = 0;
        droppedSinceDrain = false;
    };
    const failClose = () => {
        if (closed) {
            return;
        }
        closed = true;
        resetState();
        try {
            port.close();
        }
        catch {
            // port may already be closed
        }
        events?.onClose();
    };
    const maybeNotifyDrained = () => {
        if (closed ||
            !droppedSinceDrain ||
            inFlight.size > PORT_DRAIN_FRAMES ||
            inFlightBytes > PORT_DRAIN_BYTES) {
            return;
        }
        const t = now();
        const elapsed = lastDrainAt === undefined || t < lastDrainAt
            ? exports.PORT_DRAIN_COOLDOWN_MS
            : t - lastDrainAt;
        if (elapsed >= exports.PORT_DRAIN_COOLDOWN_MS) {
            clearDrainTimer();
            droppedSinceDrain = false;
            lastDrainAt = t;
            events?.onDrained();
            return;
        }
        if (drainTimer !== undefined) {
            return;
        }
        const delay = Math.min(exports.PORT_DRAIN_COOLDOWN_MS, Math.max(0, exports.PORT_DRAIN_COOLDOWN_MS - elapsed));
        drainTimer = setTimeout(() => {
            drainTimer = undefined;
            if (closed ||
                !droppedSinceDrain ||
                inFlight.size > PORT_DRAIN_FRAMES ||
                inFlightBytes > PORT_DRAIN_BYTES) {
                return;
            }
            droppedSinceDrain = false;
            lastDrainAt = now();
            events?.onDrained();
        }, delay);
        drainTimer.unref?.();
    };
    const onMessage = (event) => {
        if (closed) {
            return;
        }
        const raw = event?.data;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
            return;
        }
        const msg = raw;
        if (msg['t'] === 'ack') {
            const seq = msg['seq'];
            if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq <= 0) {
                return;
            }
            const bytes = inFlight.get(seq);
            if (bytes === undefined) {
                return;
            }
            inFlight.delete(seq);
            inFlightBytes = Math.max(0, inFlightBytes - bytes);
            maybeNotifyDrained();
            return;
        }
        if (msg['t'] === 'ctrl') {
            const data = msg['data'];
            if (typeof data !== 'string' ||
                Buffer.byteLength(data, 'utf8') > protocol_1.MAX_DC_MESSAGE_BYTES) {
                return;
            }
            events?.onMessage(data);
        }
    };
    return {
        setEvents(next) {
            events = next;
            if (closed || started) {
                return;
            }
            started = true;
            port.on('message', onMessage);
            port.once('close', () => {
                if (closed) {
                    return;
                }
                closed = true;
                resetState();
                events?.onClose();
            });
            port.start();
        },
        sendControl(json) {
            if (closed) {
                return;
            }
            try {
                port.postMessage({ t: 'ctrl', data: json });
            }
            catch {
                failClose();
            }
        },
        sendFrame(frame) {
            if (closed) {
                return false;
            }
            const len = frame.payload.byteLength;
            if (len <= 0 || len > frames_1.MAX_FRAME_PAYLOAD_BYTES) {
                return false;
            }
            const frameLimit = frame.key
                ? exports.MAX_PORT_IN_FLIGHT_FRAMES
                : MAX_PORT_IN_FLIGHT_DELTA_FRAMES;
            const overFrames = inFlight.size >= frameLimit;
            const overBytes = inFlight.size > 0 && inFlightBytes + len > exports.MAX_PORT_IN_FLIGHT_BYTES;
            if (overFrames || overBytes) {
                droppedSinceDrain = true;
                return false;
            }
            if (nextSeq >= Number.MAX_SAFE_INTEGER) {
                failClose();
                return false;
            }
            const seq = ++nextSeq;
            const data = copyToArrayBuffer(frame.payload);
            try {
                // Electron's MessagePortMain only accepts MessagePortMain[] in its
                // transfer list, so `data` is passed for structured cloning.
                port.postMessage({
                    t: 'frame',
                    seq,
                    mid: frame.mid,
                    streamId: frame.streamId,
                    tsMs: frame.tsMs,
                    key: frame.key,
                    widthPx: frame.widthPx,
                    heightPx: frame.heightPx,
                    data,
                });
            }
            catch {
                failClose();
                return false;
            }
            inFlight.set(seq, len);
            inFlightBytes += len;
            return true;
        },
        close() {
            if (closed) {
                return;
            }
            closed = true;
            resetState();
            try {
                port.postMessage({ t: 'closed' });
            }
            catch {
                // port may already be detached or closed
            }
            try {
                port.close();
            }
            catch {
                // port may already be closed
            }
        },
    };
}
