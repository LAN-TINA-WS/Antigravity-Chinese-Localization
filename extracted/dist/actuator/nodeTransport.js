"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LS_HOST = exports.CSRF_HEADER = void 0;
exports.csrfInterceptor = csrfInterceptor;
exports.nodeTransportFactory = nodeTransportFactory;
const connect_node_1 = require("@connectrpc/connect-node");
/** Header checked by the LS csrf_interceptor (admin token). */
exports.CSRF_HEADER = 'x-codeium-csrf-token';
exports.LS_HOST = '127.0.0.1';
/** Interceptor that adds the admin CSRF token. */
function csrfInterceptor(getToken) {
    return (next) => async (req) => {
        req.header.set(exports.CSRF_HEADER, getToken());
        return next(req);
    };
}
/**
 * Returns a transport factory for `ActuatorClientOptions.transportFactory`.
 * Each call reads the current port; a new port aborts the previous port's
 * HTTP/2 session, and `close()` aborts the current one.
 */
function nodeTransportFactory(opts) {
    let current;
    const ensureSession = () => {
        const port = opts.getPort();
        if (!Number.isInteger(port) || port <= 0 || port > 65535) {
            throw new Error(`invalid language server port: ${port}`);
        }
        // Always dial loopback so the admin CSRF token never leaves the host in cleartext.
        const baseUrl = `http://${exports.LS_HOST}:${port}`;
        if (!current || current.port !== port) {
            current?.manager.abort(new Error('language server port changed'));
            current = {
                port,
                baseUrl,
                manager: new connect_node_1.Http2SessionManager(baseUrl, {
                    pingIntervalMs: 15000,
                    pingTimeoutMs: 10000,
                }),
            };
        }
        return current;
    };
    const factory = () => {
        const { baseUrl, manager } = ensureSession();
        return (0, connect_node_1.createConnectTransport)({
            baseUrl,
            httpVersion: '2',
            useBinaryFormat: true,
            sessionManager: manager,
            interceptors: [csrfInterceptor(opts.getCsrfToken)],
        });
    };
    return Object.assign(factory, {
        getSessionManager: () => ensureSession().manager,
        close: (reason = 'actuator transport closed') => {
            current?.manager.abort(new Error(reason));
            current = undefined;
        },
    });
}
