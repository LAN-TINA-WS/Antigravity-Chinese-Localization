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
exports.ACTUATOR_STREAM_EVENT_CHANNEL = exports.ACTUATOR_STREAM_CANCEL_CHANNEL = exports.ACTUATOR_STREAM_START_CHANNEL = exports.ACTUATOR_UNARY_CHANNEL = void 0;
exports.createActuatorRendererProxy = createActuatorRendererProxy;
exports.registerActuatorProxyIpcHandlers = registerActuatorProxyIpcHandlers;
/**
 * Main-process IPC proxy for local renderer `ActuatorService` RPCs.
 *
 * Multiplexes all local Hub windows onto the single HTTP/2 session owned by
 * `mainClient.ts`, forwarding raw Connect binary protobuf bytes without
 * decoding so large `Fulfill` payloads avoid extra serialization.
 */
const http2 = __importStar(require("node:http2"));
const electron_1 = require("electron");
const utils_1 = require("../utils");
const mainClient_1 = require("./mainClient");
const nodeTransport_1 = require("./nodeTransport");
exports.ACTUATOR_UNARY_CHANNEL = 'actuator:unary';
exports.ACTUATOR_STREAM_START_CHANNEL = 'actuator:stream-start';
exports.ACTUATOR_STREAM_CANCEL_CHANNEL = 'actuator:stream-cancel';
exports.ACTUATOR_STREAM_EVENT_CHANNEL = 'actuator:stream-event';
const UNARY_PATHS = new Set([
    '/exa.actuator_pb.ActuatorService/Update',
    '/exa.actuator_pb.ActuatorService/Fulfill',
    '/exa.actuator_pb.ActuatorService/ReportStatus',
]);
const STREAM_PATHS = new Set(['/exa.actuator_pb.ActuatorService/Subscribe']);
const SAFE_HEADERS = new Set([
    'content-type',
    'connect-protocol-version',
    'connect-timeout-ms',
    'connect-accept-encoding',
    'accept',
]);
const MAX_STREAM_ID_LEN = 128;
const MAX_STREAMS_PER_WINDOW = 16;
const errMsg = (err) => err instanceof Error && err.message ? err.message : String(err);
// Copy pooled or sliced Buffers into a tight ArrayBuffer so Electron IPC
// structured clone does not serialize adjacent bytes from the backing slab.
const toBytes = (chunk) => {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    if (buf.byteLength === 0) {
        return new Uint8Array(0);
    }
    if (buf.byteOffset !== 0 || buf.byteLength !== buf.buffer.byteLength) {
        return new Uint8Array(buf);
    }
    return Buffer.isBuffer(buf) ? new Uint8Array(buf.buffer) : buf;
};
function flattenHeaders(headers) {
    const out = {};
    for (const [k, v] of Object.entries(headers)) {
        if (!k.startsWith(':') && v !== undefined) {
            out[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
        }
    }
    return out;
}
function closeH2Stream(stream) {
    if (!stream.closed && !stream.destroyed) {
        try {
            stream.close(http2.constants.NGHTTP2_CANCEL);
        }
        catch {
            stream.destroy();
        }
    }
}
function prepareRequest(allowedPaths, defaultContentType, getSession, path, body, rawHeaders) {
    if (typeof path !== 'string' || !allowedPaths.has(path)) {
        return {
            ok: false,
            code: 'invalid_argument',
            message: 'disallowed ActuatorService path',
        };
    }
    if (!(body instanceof Uint8Array)) {
        return {
            ok: false,
            code: 'invalid_argument',
            message: 'request body must be a Uint8Array',
        };
    }
    if (rawHeaders !== undefined &&
        rawHeaders !== null &&
        (typeof rawHeaders !== 'object' || Array.isArray(rawHeaders))) {
        return {
            ok: false,
            code: 'invalid_argument',
            message: 'request headers must be an object',
        };
    }
    const session = getSession();
    if (!session) {
        return {
            ok: false,
            code: 'unavailable',
            message: 'language server is not running',
        };
    }
    const headers = {
        'content-type': defaultContentType,
        'connect-protocol-version': '1',
    };
    if (rawHeaders) {
        for (const [k, v] of Object.entries(rawHeaders)) {
            const key = k.toLowerCase();
            if (SAFE_HEADERS.has(key) && typeof v === 'string') {
                headers[key] = v;
            }
        }
    }
    headers[nodeTransport_1.CSRF_HEADER] = session.csrf;
    return {
        ok: true,
        path,
        body: Buffer.from(body.buffer, body.byteOffset, body.byteLength),
        headers,
        session,
    };
}
function createActuatorRendererProxy(opts) {
    const getSession = opts?.getSession ?? mainClient_1.getMainActuatorSession;
    const senders = new Map();
    const sendEvent = (sender, event) => {
        if (!sender.isDestroyed()) {
            sender.send(exports.ACTUATOR_STREAM_EVENT_CHANNEL, event);
        }
    };
    const pruneSender = (senderId) => {
        const entry = senders.get(senderId);
        if (entry && entry.streams.size === 0) {
            entry.cleanup();
            senders.delete(senderId);
        }
    };
    const abortSender = (senderId) => {
        const entry = senders.get(senderId);
        if (!entry) {
            return;
        }
        entry.cleanup();
        senders.delete(senderId);
        for (const active of entry.streams.values()) {
            active.canceled = true;
            if (active.stream) {
                closeH2Stream(active.stream);
            }
        }
    };
    const getOrCreateSender = (sender) => {
        const existing = senders.get(sender.id);
        if (existing) {
            return existing;
        }
        const onTeardown = () => abortSender(sender.id);
        const onNavigate = (details) => {
            if (details?.isMainFrame && !details.isSameDocument) {
                abortSender(sender.id);
            }
        };
        sender.once('destroyed', onTeardown);
        sender.on('render-process-gone', onTeardown);
        sender.on('did-start-navigation', onNavigate);
        const entry = {
            streams: new Map(),
            cleanup: () => {
                sender.removeListener('destroyed', onTeardown);
                sender.removeListener('render-process-gone', onTeardown);
                sender.removeListener('did-start-navigation', onNavigate);
            },
        };
        senders.set(sender.id, entry);
        return entry;
    };
    const cancelStream = (senderId, streamId) => {
        if (typeof streamId !== 'string') {
            return;
        }
        const entry = senders.get(senderId);
        const active = entry?.streams.get(streamId);
        if (!entry || !active) {
            return;
        }
        active.canceled = true;
        entry.streams.delete(streamId);
        if (active.stream) {
            closeH2Stream(active.stream);
        }
        pruneSender(senderId);
    };
    const handleUnary = async (path, body, rawHeaders) => {
        const prep = prepareRequest(UNARY_PATHS, 'application/proto', getSession, path, body, rawHeaders);
        if (!prep.ok) {
            return prep;
        }
        const { sessionManager } = prep.session;
        let h2;
        try {
            h2 = await sessionManager.request('POST', prep.path, prep.headers, {});
        }
        catch (err) {
            return { ok: false, code: 'unavailable', message: errMsg(err) };
        }
        return new Promise((resolve) => {
            let settled = false;
            let status = 0;
            let respHeaders = {};
            const chunks = [];
            const finish = (res) => {
                if (!settled) {
                    settled = true;
                    resolve(res);
                }
            };
            h2.on('response', (hdrs) => {
                status = Number(hdrs[':status'] ?? 0);
                respHeaders = flattenHeaders(hdrs);
            });
            h2.on('data', (chunk) => {
                sessionManager.notifyResponseByteRead(h2);
                chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            });
            h2.on('end', () => finish({
                ok: true,
                status,
                headers: respHeaders,
                body: toBytes(Buffer.concat(chunks)),
            }));
            h2.on('error', (err) => finish({ ok: false, code: 'unavailable', message: errMsg(err) }));
            h2.on('close', () => finish({
                ok: false,
                code: 'unavailable',
                message: 'HTTP/2 stream closed before response completed',
            }));
            h2.end(prep.body);
        });
    };
    const startStream = (sender, streamId, path, body, rawHeaders) => {
        if (typeof streamId !== 'string' ||
            !streamId ||
            streamId.length > MAX_STREAM_ID_LEN ||
            sender.isDestroyed()) {
            return;
        }
        const prep = prepareRequest(STREAM_PATHS, 'application/connect+proto', getSession, path, body, rawHeaders);
        if (!prep.ok) {
            sendEvent(sender, {
                type: 'error',
                streamId,
                code: prep.code,
                message: prep.message,
            });
            return;
        }
        cancelStream(sender.id, streamId);
        const entry = getOrCreateSender(sender);
        if (entry.streams.size >= MAX_STREAMS_PER_WINDOW) {
            pruneSender(sender.id);
            sendEvent(sender, {
                type: 'error',
                streamId,
                code: 'resource_exhausted',
                message: 'too many concurrent ActuatorService streams for window',
            });
            return;
        }
        const active = { canceled: false };
        entry.streams.set(streamId, active);
        const remove = () => {
            const cur = senders.get(sender.id);
            if (cur?.streams.get(streamId) === active) {
                cur.streams.delete(streamId);
                pruneSender(sender.id);
            }
        };
        const { sessionManager } = prep.session;
        void sessionManager
            .request('POST', prep.path, prep.headers, {})
            .then((h2) => {
            if (active.canceled || sender.isDestroyed()) {
                h2.on('error', () => { });
                closeH2Stream(h2);
                remove();
                return;
            }
            active.stream = h2;
            let finished = false;
            let trailers;
            const done = (ev) => {
                if (!finished && !active.canceled) {
                    finished = true;
                    remove();
                    sendEvent(sender, ev);
                }
            };
            h2.on('response', (hdrs) => {
                if (!finished && !active.canceled) {
                    sendEvent(sender, {
                        type: 'headers',
                        streamId,
                        status: Number(hdrs[':status'] ?? 0),
                        headers: flattenHeaders(hdrs),
                    });
                }
            });
            h2.on('data', (chunk) => {
                sessionManager.notifyResponseByteRead(h2);
                if (!finished && !active.canceled) {
                    sendEvent(sender, { type: 'data', streamId, chunk: toBytes(chunk) });
                }
            });
            h2.on('trailers', (hdrs) => {
                trailers = flattenHeaders(hdrs);
            });
            h2.on('end', () => done({ type: 'end', streamId, ...(trailers ? { trailers } : {}) }));
            h2.on('error', (err) => done({
                type: 'error',
                streamId,
                code: 'unavailable',
                message: errMsg(err),
            }));
            h2.on('close', () => done({
                type: 'error',
                streamId,
                code: 'unavailable',
                message: 'HTTP/2 stream closed unexpectedly',
            }));
            h2.end(prep.body);
        })
            .catch((err) => {
            if (!active.canceled) {
                remove();
                sendEvent(sender, {
                    type: 'error',
                    streamId,
                    code: 'unavailable',
                    message: errMsg(err),
                });
            }
        });
    };
    const abortAll = () => {
        for (const id of [...senders.keys()]) {
            abortSender(id);
        }
    };
    return { handleUnary, startStream, cancelStream, abortSender, abortAll };
}
/** Registers local-only IPC channels for proxying renderer `ActuatorService`. */
function registerActuatorProxyIpcHandlers(registerHandle = (ch, fn) => electron_1.ipcMain.handle(ch, fn), proxy = createActuatorRendererProxy()) {
    registerHandle(exports.ACTUATOR_UNARY_CHANNEL, (event, path, body, headers) => (0, utils_1.isLocalHubTopFrame)(event)
        ? proxy.handleUnary(path, body, headers)
        : Promise.resolve({
            ok: false,
            code: 'permission_denied',
            message: 'actuator proxy is only available in local Hub windows',
        }));
    electron_1.ipcMain.on(exports.ACTUATOR_STREAM_START_CHANNEL, (event, streamId, path, body, headers) => {
        if ((0, utils_1.isLocalHubTopFrame)(event)) {
            proxy.startStream(event.sender, streamId, path, body, headers);
        }
    });
    electron_1.ipcMain.on(exports.ACTUATOR_STREAM_CANCEL_CHANNEL, (event, streamId) => {
        if ((0, utils_1.isLocalHubTopFrame)(event)) {
            proxy.cancelStream(event.sender.id, streamId);
        }
    });
    return proxy;
}
