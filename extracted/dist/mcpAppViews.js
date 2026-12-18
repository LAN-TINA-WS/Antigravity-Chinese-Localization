"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BRIDGE_SCRIPT = exports.UNATTACHED_VIEW_TTL_MS = exports.MAX_MCP_APP_DOCUMENT_BYTES = exports.MCP_APP_VIEW_PRELOAD_PATH = exports.MCP_APP_VIEW_CREATE_CHANNEL = exports.MCP_APP_VIEWS_ARG = exports.MCP_APP_VIEW_PARTITION_PREFIX = exports.MCP_APP_VIEW_SCHEME = void 0;
exports.isMcpAppViewSession = isMcpAppViewSession;
exports.partitionForServer = partitionForServer;
exports.serverOriginAuthorityId = serverOriginAuthorityId;
exports.handleMcpAppViewRequest = handleMcpAppViewRequest;
exports.createMcpAppView = createMcpAppView;
exports.installMcpAppViewAttachPolicy = installMcpAppViewAttachPolicy;
exports.configureMcpAppViewGuest = configureMcpAppViewGuest;
exports.isHubPageUrl = isHubPageUrl;
exports.registerMcpAppViewIpc = registerMcpAppViewIpc;
exports.resetMcpAppViewsForTesting = resetMcpAppViewsForTesting;
/**
 * MCP App views: hosts an MCP App (io.modelcontextprotocol/ui) in a
 * `<webview>` guest served from the `agy-mcp-app://` scheme instead of a
 * SafeContentFrame iframe nested in the Hub page.
 *
 * Why: a page an MCP App embeds (e.g. figma.com) checks its CSP
 * `frame-ancestors` against every ancestor up to the top-level document. In
 * an iframe, that includes the Hub page at `https://127.0.0.1:<port>`, which
 * partners won't allowlist (any local process could then frame them). A
 * `<webview>` guest is a top-level frame tree of its own, so the embedded
 * page's ancestors are only:
 *
 *     agy-mcp-app://a-<id>/   the app document (nested iframe)
 *     agy-mcp-app://h-<id>/   the bridge page (the guest's main frame)
 *
 * and partners can allowlist `frame-ancestors agy-mcp-app:`.
 *
 * For a remote HTTPS MCP server, `<id>` is the first 32 hex digits of the
 * SHA-256 of the server URL's origin (e.g. of `https://mcp.example.com`), so a
 * partner can allowlist only its own server's apps:
 *
 *     frame-ancestors agy-mcp-app://h-<id> agy-mcp-app://a-<id>
 *
 * For other servers (stdio, plain HTTP) `<id>` is random per view. Either way
 * each view lives under a random path, `/v/<view id>/`, on both authorities.
 *
 * The Hub page registers each app document over IPC
 * ({@link MCP_APP_VIEW_CREATE_CHANNEL}) and gets back the guest's `src` and
 * `partition`. The bridge page relays the MCP Apps JSON-RPC messages between
 * the app frame (checked by origin) and the Hub page through the guest
 * preload (`ipcRenderer.sendToHost` / `<webview>.send`), so the main process
 * never sees them.
 *
 * Each view's path is random, and each MCP server gets its own
 * persistent partition: a login inside an app (e.g. to Figma) survives
 * remounts, while two servers' apps never share cookies or storage.
 *
 * Only apps that ask for it get a view (the toolkit reads
 * `_meta["com.google.antigravity/ui"].appOrigin: "agy-mcp-app"` on the app's
 * UI resource); all others keep SafeContentFrame. So it needs no switch: every
 * local Hub window offers views.
 */
const node_crypto_1 = require("node:crypto");
const node_path_1 = __importDefault(require("node:path"));
const electron_1 = require("electron");
const authBootstrap_1 = require("./authBootstrap");
const constants_1 = require("./constants");
const remoteWindowSecurity_1 = require("./remote/remoteWindowSecurity");
exports.MCP_APP_VIEW_SCHEME = 'agy-mcp-app';
/** Every MCP App partition starts with this; no other guest may use one. */
exports.MCP_APP_VIEW_PARTITION_PREFIX = 'persist:agy-mcp-app-';
/**
 * Passed to the Hub renderer in `additionalArguments` so the preload exposes
 * `electronNative.mcpAppViews`. The preload repeats this constant: a
 * sandboxed preload can't import this module.
 */
exports.MCP_APP_VIEWS_ARG = '--agy-mcp-app-views=1';
exports.MCP_APP_VIEW_CREATE_CHANNEL = 'mcp-app-view:create';
exports.MCP_APP_VIEW_PRELOAD_PATH = node_path_1.default.join(__dirname, 'mcpAppViewPreload.js');
/** Largest app document accepted (MCP App bundles inline their scripts). */
exports.MAX_MCP_APP_DOCUMENT_BYTES = 16 * 1024 * 1024;
const MAX_SERVER_NAME_LENGTH = 512;
const MAX_SERVER_ORIGIN_LENGTH = 2048;
const MAX_ALLOW_LENGTH = 2048;
/** How long a view may wait for its `<webview>` before it is dropped. */
exports.UNATTACHED_VIEW_TTL_MS = 60000;
/** Permissions an app (or a page it embeds) may get without asking. */
const GRANTED_PERMISSIONS = new Set([
    'clipboard-sanitized-write',
    'fullscreen',
]);
const viewsById = new Map();
const handledPartitions = new Set();
const mcpAppSessions = new WeakSet();
let creatingMcpAppSession = false;
/**
 * Whether `targetSession` is an MCP App partition. The browser-guest setup in
 * main.ts (prompt preload, WebAuthn, device chooser, tab tracking) must skip
 * these.
 */
function isMcpAppViewSession(targetSession) {
    if (!targetSession || typeof targetSession !== 'object') {
        return false;
    }
    if (creatingMcpAppSession) {
        // 'session-created' fires inside session.fromPartition().
        mcpAppSessions.add(targetSession);
        return true;
    }
    return mcpAppSessions.has(targetSession);
}
/** The partition for an MCP server's apps. */
function partitionForServer(serverName) {
    const digest = (0, node_crypto_1.createHash)('sha256').update(serverName).digest('hex');
    return `${exports.MCP_APP_VIEW_PARTITION_PREFIX}${digest.slice(0, 32)}`;
}
/**
 * The `<id>` of the `h-<id>` / `a-<id>` authorities for a remote HTTPS MCP
 * server's apps: the first 32 hex digits of the SHA-256 of its URL's origin,
 * e.g. of `https://mcp.example.com`. Undefined unless `serverOrigin` is exactly
 * an HTTPS origin as the URL Standard serializes it (lowercase, no path, no
 * default port), so partners can compute the same value from their URL.
 */
function serverOriginAuthorityId(serverOrigin) {
    let parsed;
    try {
        parsed = new URL(serverOrigin);
    }
    catch {
        return undefined;
    }
    if (parsed.protocol !== 'https:' || parsed.origin !== serverOrigin) {
        return undefined;
    }
    return (0, node_crypto_1.createHash)('sha256').update(serverOrigin).digest('hex').slice(0, 32);
}
const VIEW_PATH = /^\/v\/([0-9a-f]{32})\/(bridge\.js)?$/;
function viewPath(view) {
    return `/v/${view.id}/`;
}
function viewHostUrl(view) {
    return `${exports.MCP_APP_VIEW_SCHEME}://${view.hostAuthority}${viewPath(view)}`;
}
function viewAppOrigin(view) {
    return `${exports.MCP_APP_VIEW_SCHEME}://${view.appAuthority}`;
}
function viewAppUrl(view) {
    return `${viewAppOrigin(view)}${viewPath(view)}`;
}
function escapeHtmlAttribute(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
/**
 * The bridge page's script. Creates the app frame and relays JSON-RPC
 * messages: from the app frame (by source and origin) to the Hub page, and
 * from the Hub page to the app frame (targeted at its origin).
 */
exports.BRIDGE_SCRIPT = `(() => {
  'use strict';
  const host = window.agyMcpAppHost;
  const appOrigin = document.body.dataset.appOrigin;
  const appUrl = document.body.dataset.appUrl;
  if (!host || !appOrigin || !appUrl || !appUrl.startsWith(appOrigin + '/')) {
    return;
  }
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.allow = document.body.dataset.allow || '';
  frame.src = appUrl;
  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || event.origin !== appOrigin) {
      return;
    }
    const data = event.data;
    if (!data || typeof data !== 'object' || data.jsonrpc !== '2.0') {
      return;
    }
    host.send(data);
  });
  host.onMessage((message) => {
    const target = frame.contentWindow;
    if (target) {
      target.postMessage(message, appOrigin);
    }
  });
  document.body.appendChild(frame);
})();
`;
function bridgeDocument(view) {
    return ('<!doctype html><html><head><meta charset="utf-8">' +
        '<style>html,body{margin:0;height:100%;overflow:hidden;' +
        'background:transparent}iframe{display:block;border:0;width:100%;' +
        'height:100%}</style></head>' +
        `<body data-app-origin="${escapeHtmlAttribute(viewAppOrigin(view))}"` +
        ` data-app-url="${escapeHtmlAttribute(viewAppUrl(view))}"` +
        ` data-allow="${escapeHtmlAttribute(view.allow)}">` +
        '<script src="bridge.js"></script></body></html>');
}
const COMMON_HEADERS = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
};
/**
 * Serves `agy-mcp-app://` for one partition: the bridge page and its script
 * under a view's path on its host authority, the app document under the same
 * path on its app authority. Only views created for `partition`; everything
 * else is 404.
 */
function handleMcpAppViewRequest(request, partition) {
    if (request.method !== 'GET') {
        return new Response(null, { status: 405 });
    }
    let url;
    try {
        url = new URL(request.url);
    }
    catch {
        return new Response(null, { status: 404 });
    }
    const match = VIEW_PATH.exec(url.pathname);
    const view = match ? viewsById.get(match[1]) : undefined;
    if (url.protocol !== `${exports.MCP_APP_VIEW_SCHEME}:` ||
        !match ||
        !view ||
        view.partition !== partition) {
        return new Response(null, { status: 404 });
    }
    const isBridgeScript = match[2] !== undefined;
    const hostOrigin = `${exports.MCP_APP_VIEW_SCHEME}://${view.hostAuthority}`;
    if (url.hostname === view.hostAuthority) {
        if (!isBridgeScript) {
            return new Response(bridgeDocument(view), {
                status: 200,
                headers: {
                    ...COMMON_HEADERS,
                    'Content-Type': 'text/html; charset=utf-8',
                    'Content-Security-Policy': [
                        "default-src 'none'",
                        `script-src ${hostOrigin}`,
                        "style-src 'unsafe-inline'",
                        `frame-src ${viewAppOrigin(view)}`,
                        "base-uri 'none'",
                        "form-action 'none'",
                        "object-src 'none'",
                        "frame-ancestors 'none'",
                    ].join('; '),
                },
            });
        }
        return new Response(exports.BRIDGE_SCRIPT, {
            status: 200,
            headers: {
                ...COMMON_HEADERS,
                'Content-Type': 'text/javascript; charset=utf-8',
            },
        });
    }
    if (url.hostname !== view.appAuthority || isBridgeScript) {
        return new Response(null, { status: 404 });
    }
    // The document carries its own CSP <meta> (connect/resource/frame
    // domains); frame-ancestors only works as a header.
    return new Response(view.document, {
        status: 200,
        headers: {
            ...COMMON_HEADERS,
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': `frame-ancestors ${hostOrigin}`,
        },
    });
}
function sessionForPartition(partition) {
    creatingMcpAppSession = true;
    let ses;
    try {
        ses = electron_1.session.fromPartition(partition);
    }
    finally {
        creatingMcpAppSession = false;
    }
    mcpAppSessions.add(ses);
    return ses;
}
function ensurePartition(partition) {
    if (handledPartitions.has(partition)) {
        return;
    }
    const ses = sessionForPartition(partition);
    ses.protocol.handle(exports.MCP_APP_VIEW_SCHEME, (request) => handleMcpAppViewRequest(request, partition));
    ses.setPermissionRequestHandler((_contents, permission, callback) => {
        callback(GRANTED_PERMISSIONS.has(permission));
    });
    ses.setPermissionCheckHandler((_contents, permission) => GRANTED_PERMISSIONS.has(permission));
    // No USB/HID/serial devices: these don't go through the permission
    // handlers above, and main.ts skips the device chooser for these sessions.
    ses.setDevicePermissionHandler(() => false);
    ses.on('select-hid-device', (event, _details, callback) => {
        event.preventDefault();
        callback();
    });
    ses.on('select-serial-port', (event, _ports, _contents, callback) => {
        event.preventDefault();
        callback('');
    });
    ses.on('select-usb-device', (event, _details, callback) => {
        event.preventDefault();
        callback();
    });
    handledPartitions.add(partition);
}
function dropView(view) {
    if (view.unattachedTimer !== undefined) {
        clearTimeout(view.unattachedTimer);
        view.unattachedTimer = undefined;
    }
    viewsById.delete(view.id);
}
const watchedOwners = new Set();
function watchOwner(owner) {
    if (watchedOwners.has(owner.id)) {
        return;
    }
    watchedOwners.add(owner.id);
    const ownerId = owner.id;
    owner.once('destroyed', () => {
        watchedOwners.delete(ownerId);
        for (const view of [...viewsById.values()]) {
            if (view.ownerId === ownerId) {
                dropView(view);
            }
        }
    });
}
function isString(value) {
    return typeof value === 'string';
}
/**
 * Registers an app document for `owner` (a local Hub page) and returns the
 * `<webview>` attributes that show it. Throws on invalid input.
 */
function createMcpAppView(owner, request) {
    // A destroyed owner never emits 'destroyed' again, so its views would
    // linger until the TTL.
    if (owner.isDestroyed?.()) {
        throw new Error('Owner WebContents is destroyed');
    }
    const { document, allow = '', serverName, serverOrigin = '', } = (request ?? {});
    if (!isString(document) ||
        Buffer.byteLength(document, 'utf8') > exports.MAX_MCP_APP_DOCUMENT_BYTES ||
        !isString(allow) ||
        allow.length > MAX_ALLOW_LENGTH ||
        !isString(serverName) ||
        serverName.length === 0 ||
        serverName.length > MAX_SERVER_NAME_LENGTH ||
        !isString(serverOrigin) ||
        serverOrigin.length > MAX_SERVER_ORIGIN_LENGTH) {
        throw new Error('Invalid MCP App view request');
    }
    const id = (0, node_crypto_1.randomBytes)(16).toString('hex');
    // Not an HTTPS origin (e.g. a stdio server): an authority of its own.
    const authorityId = (serverOrigin && serverOriginAuthorityId(serverOrigin)) || id;
    const partition = partitionForServer(serverName);
    ensurePartition(partition);
    const view = {
        id,
        hostAuthority: `h-${authorityId}`,
        appAuthority: `a-${authorityId}`,
        partition,
        document,
        allow,
        ownerId: owner.id,
    };
    view.unattachedTimer = setTimeout(() => {
        if (view.guestId === undefined) {
            dropView(view);
        }
    }, exports.UNATTACHED_VIEW_TTL_MS);
    view.unattachedTimer.unref?.();
    viewsById.set(view.id, view);
    watchOwner(owner);
    return { src: viewHostUrl(view), partition, origin: viewAppOrigin(view) };
}
/** The view whose bridge page is exactly `url`, if any. */
function viewForHostUrl(url) {
    if (!url) {
        return undefined;
    }
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        return undefined;
    }
    const match = VIEW_PATH.exec(parsed.pathname);
    const view = match && !match[2] ? viewsById.get(match[1]) : undefined;
    return view && viewHostUrl(view) === url ? view : undefined;
}
/**
 * Hardens a Hub page's `<webview>` attach for MCP App views: allows only a
 * `src` this module minted for that page, in its partition, with our preload
 * and a sandboxed, isolated guest, and refuses all other `<webview>` attaches.
 */
function installMcpAppViewAttachPolicy(contents) {
    contents.on('will-attach-webview', (event, webPreferences, params) => {
        const src = params.src ?? '';
        const partition = params.partition ?? webPreferences.partition ?? '';
        const view = viewForHostUrl(src);
        if (!view ||
            view.ownerId !== contents.id ||
            view.guestId !== undefined ||
            partition !== view.partition) {
            event.preventDefault();
            return;
        }
        delete webPreferences.preloadURL;
        webPreferences.preload = exports.MCP_APP_VIEW_PRELOAD_PATH;
        webPreferences.partition = view.partition;
        // Pin everything a <webview webpreferences="..."> attribute could use to
        // weaken the guest.
        webPreferences.nodeIntegration = false;
        webPreferences.nodeIntegrationInWorker = false;
        webPreferences.nodeIntegrationInSubFrames = false;
        webPreferences.contextIsolation = true;
        webPreferences.sandbox = true;
        webPreferences.webSecurity = true;
        webPreferences.allowRunningInsecureContent = false;
        webPreferences.experimentalFeatures = false;
        webPreferences.webviewTag = false;
        webPreferences.navigateOnDragDrop = false;
        webPreferences.plugins = false;
        webPreferences.javascript = true;
        delete params.allowpopups;
    });
}
/**
 * Locks down an MCP App guest: no popups (apps open links through the host,
 * `ui/open-link`) and its main frame stays on the bridge page it was created
 * for. Nested frames (the app, pages it embeds) navigate freely, bound by the
 * app's CSP. Binds the view to the guest so the view can't be reused, and
 * drops it with the guest.
 */
function configureMcpAppViewGuest(guest) {
    guest.setWindowOpenHandler(() => ({ action: 'deny' }));
    // Bluetooth pickers auto-select the first device when unhandled.
    guest.on('select-bluetooth-device', (event, _devices, callback) => {
        event.preventDefault();
        callback('');
    });
    let bound;
    /** Whether the main frame may load `url`; binds the view on first load. */
    const allowMainFrameUrl = (url) => {
        const view = viewForHostUrl(url);
        if (bound) {
            return view === bound;
        }
        if (!view || view.guestId !== undefined) {
            return false;
        }
        bound = view;
        view.guestId = guest.id;
        if (view.unattachedTimer !== undefined) {
            clearTimeout(view.unattachedTimer);
            view.unattachedTimer = undefined;
        }
        return true;
    };
    // Page-initiated navigations can be cancelled before they start.
    guest.on('will-navigate', (event) => {
        if (!allowMainFrameUrl(event.url)) {
            event.preventDefault();
        }
    });
    guest.on('will-redirect', (event) => {
        if (event.isMainFrame) {
            event.preventDefault();
        }
    });
    // The first load (the `<webview>`'s src) and loadURL() calls emit no
    // 'will-navigate'; stop those instead.
    guest.on('did-start-navigation', (event) => {
        if (event.isMainFrame &&
            !event.isSameDocument &&
            !allowMainFrameUrl(event.url)) {
            guest.stop();
        }
    });
    guest.once('destroyed', () => {
        if (bound) {
            dropView(bound);
        }
    });
}
/**
 * Whether `url` is the local Hub page: the LS-served app at
 * `https://127.0.0.1:<active LS port>/`, or the DEV_URL origin in development.
 * (computer/previewViewers.ts's isHubUiUrl only knows the port on macOS with
 * the computer preview on.)
 */
function isHubPageUrl(url, devUrl = process.env.DEV_URL, port = (0, authBootstrap_1.getActiveLsPort)()) {
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        return false;
    }
    if (devUrl) {
        try {
            if (parsed.origin === new URL(devUrl).origin) {
                return true;
            }
        }
        catch {
            // A bad DEV_URL allows nothing extra.
        }
    }
    const hub = new URL(constants_1.WINDOW_ORIGIN);
    return (parsed.protocol === hub.protocol &&
        parsed.hostname === hub.hostname &&
        port > 0 &&
        parsed.port === String(port));
}
/** Registers {@link MCP_APP_VIEW_CREATE_CHANNEL}: local Hub pages only. */
function registerMcpAppViewIpc() {
    electron_1.ipcMain.handle(exports.MCP_APP_VIEW_CREATE_CHANNEL, (event, request) => {
        const sender = event.sender;
        if ((0, remoteWindowSecurity_1.isRemoteContents)(sender) ||
            sender.getType?.() === 'webview' ||
            !isHubPageUrl(event.senderFrame?.url ?? sender.getURL())) {
            throw new Error('MCP App views are only available to the Hub page');
        }
        return createMcpAppView(sender, request);
    });
}
/** Clears all views and partitions. Tests only. */
function resetMcpAppViewsForTesting() {
    for (const view of [...viewsById.values()]) {
        dropView(view);
    }
    handledPartitions.clear();
    watchedOwners.clear();
}
