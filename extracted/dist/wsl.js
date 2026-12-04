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
exports.WSL_STATE_FILE = exports.WSL_ENV_EXPORTS_VAR = exports.WSL_LS_VERSION_ENV = exports.PUBLIC_ARTIFACT_BASE_URL = exports.DEFAULT_UPDATER_BASE_URL = exports.WSL_EXE = void 0;
exports.resolveWslServerVersion = resolveWslServerVersion;
exports.serverInstallDir = serverInstallDir;
exports.serverBinaryPath = serverBinaryPath;
exports.isWslAvailable = isWslAvailable;
exports.decodeWslOutput = decodeWslOutput;
exports.parseWslListOutput = parseWslListOutput;
exports.isSupportedDevDistro = isSupportedDevDistro;
exports.listWslDistros = listWslDistros;
exports.setActiveWslDistro = setActiveWslDistro;
exports.getActiveWslDistro = getActiveWslDistro;
exports.readPersistedWslDistro = readPersistedWslDistro;
exports.persistWslDistro = persistWslDistro;
exports.windowsToDistroPath = windowsToDistroPath;
exports.distroToWindowsPath = distroToWindowsPath;
exports.getDistroHome = getDistroHome;
exports.wslShellArgs = wslShellArgs;
exports.buildInstallScript = buildInstallScript;
exports.resolveStableArtifactDir = resolveStableArtifactDir;
exports.resolveInsidersArtifactDir = resolveInsidersArtifactDir;
exports.linuxServerUrl = linuxServerUrl;
exports.resolveServerBinarySource = resolveServerBinarySource;
exports.ensureServerInstalled = ensureServerInstalled;
exports.buildWslLoginEnvProbeScript = buildWslLoginEnvProbeScript;
exports.loadWslLoginShellEnv = loadWslLoginShellEnv;
exports.pacResultToProxyUrl = pacResultToProxyUrl;
exports.buildWslEnvExports = buildWslEnvExports;
exports.resolveWslServerEnvironment = resolveWslServerEnvironment;
const child_process_1 = require("child_process");
const crypto = __importStar(require("crypto"));
const electron_1 = require("electron");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const string_decoder_1 = require("string_decoder");
const util_1 = require("util");
const js_yaml_1 = require("js-yaml");
const authBootstrap_1 = require("./authBootstrap");
const loginShellEnv_1 = require("./loginShellEnv");
const loginShellPolicy_1 = require("./loginShellPolicy");
exports.WSL_EXE = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'wsl.exe');
/** Auto-updater service; /releases maps stable versions to build execution ids. */
exports.DEFAULT_UPDATER_BASE_URL = 'https://antigravity-hub-auto-updater-974169037036.us-central1.run.app';
/** Public GCS bucket (HTTPS view) where release artifacts are published. */
exports.PUBLIC_ARTIFACT_BASE_URL = 'https://storage.googleapis.com/antigravity-public';
/** Optional override for the release version to install in WSL (dev Hubs report 0.0.0). */
exports.WSL_LS_VERSION_ENV = 'ANTIGRAVITY_WSL_LS_VERSION';
/** Internal env var carrying `export KEY='VALUE'` lines into WSL via `WSLENV`. */
exports.WSL_ENV_EXPORTS_VAR = 'AGY_WSL_ENV_EXPORTS';
const VERSION_RE = /^[A-Za-z0-9._-]{1,128}$/;
const ENV_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const WSL_SHELL_ENV_DELIMITER = '_AGY_SHELL_ENV_DELIMITER_';
const WSL_SHELL_ENV_MAX_CHARS = 1024 * 1024;
const WSL_SYSTEM_PROXY_PROBE_URL = 'https://cloudcode-pa.googleapis.com';
const WSL_SYSTEM_PROXY_TIMEOUT_MS = 5000;
const DEFAULT_WSL_NO_PROXY = 'localhost,127.0.0.1,::1';
const PROXY_DETECTION_ENV_KEYS = [
    'HTTPS_PROXY',
    'https_proxy',
    'HTTP_PROXY',
    'http_proxy',
    'ALL_PROXY',
    'all_proxy',
    'AGY_PROXY_URL',
];
const HOST_FORWARDABLE_PROXY_ENV_KEYS = [
    ...PROXY_DETECTION_ENV_KEYS,
    'NO_PROXY',
    'no_proxy',
    'AGY_PROXY_STRICT_SSL',
];
const WSL_SKIPPED_ENV_VARS = new Set([
    ...loginShellPolicy_1.LOGIN_SHELL_DROPPED_VARS,
    ...Object.keys(loginShellPolicy_1.LOGIN_SHELL_INJECTED_ENV),
    'ANTIGRAVITY_SERVER_CSRF_TOKEN',
    'AGY_REQUIRE_AUTHENTICATED_UI_BOOTSTRAP',
    'ANTIGRAVITY_VSCODE_HOST',
    exports.WSL_ENV_EXPORTS_VAR,
    'AGY_BROWSER_ACTIVE_PORT_FILE',
    'AGY_BROWSER_WS_URL',
    'CHROME_DEVTOOLS_MCP_JS',
    'CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY',
    'CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS',
    'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS',
    'HOME',
    'IFS',
    'WSL_DISTRO_NAME',
    'WSL_INTEROP',
    'WSLENV',
]);
/**
 * Default HTTP fetch implementation for WSL release metadata and binary
 * downloads. Routes through Electron's Chromium network stack (`net.fetch`)
 * when available so Windows WPAD/PAC scripts, `--proxy-pac-url` /
 * `--proxy-server` flags, and OS root CA stores are honored automatically
 * (b/586974444), falling back to global `fetch` in non-Electron test contexts.
 */
function defaultFetch(url) {
    if (typeof electron_1.net?.fetch === 'function') {
        return electron_1.net.fetch(url);
    }
    return fetch(url);
}
/**
 * Resolves and validates the server version to provision in WSL, honoring
 * `ANTIGRAVITY_WSL_LS_VERSION` when set (e.g. dev builds reporting `0.0.0`).
 */
function resolveWslServerVersion(appVersion, env = process.env) {
    const version = env[exports.WSL_LS_VERSION_ENV] || appVersion;
    if (!VERSION_RE.test(version) || /^\.+$/.test(version)) {
        throw new Error(`无效的 WSL 服务端版本：${JSON.stringify(version)}`);
    }
    return version;
}
/** POSIX path of the versioned server directory inside the distro. */
function serverInstallDir(version) {
    return `$HOME/.antigravity-server/bin/${version}`;
}
/** POSIX path of the server binary inside the distro. */
function serverBinaryPath(version) {
    return `${serverInstallDir(version)}/language_server`;
}
function isWslAvailable() {
    return process.platform === 'win32' && fs.existsSync(exports.WSL_EXE);
}
/**
 * Decodes wsl.exe output. wsl.exe's own messages (e.g. --list) are UTF-16LE
 * while output of Linux programs is UTF-8
 */
function decodeWslOutput(buf) {
    return buf.includes(0)
        ? buf.toString('utf16le').replace(/^\uFEFF/, '')
        : buf.toString('utf8');
}
/**
 * Parses `wsl.exe --list --verbose` output ("* Ubuntu  Running  2" rows);
 * the header row never matches (its last column is not a number).
 */
function parseWslListOutput(output) {
    const distros = [];
    for (const line of output.split(/\r?\n/)) {
        const m = /^(\*?)\s*(\S+)\s+\S+\s+(\d+)\s*$/.exec(line);
        if (m) {
            distros.push({
                isDefault: m[1] === '*',
                name: m[2],
                version: parseInt(m[3], 10),
            });
        }
    }
    return distros;
}
/** True for WSL 2 distros that aren't container runtimes (docker/rancher/podman). */
function isSupportedDevDistro(d) {
    return d.version === 2 && !/^(docker-desktop|rancher-|podman-)/i.test(d.name);
}
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
async function execWsl(args) {
    try {
        const { stdout } = await execFileAsync(exports.WSL_EXE, args, {
            encoding: 'buffer',
            timeout: 30000,
        });
        return decodeWslOutput(stdout);
    }
    catch (err) {
        const e = err;
        const stderr = e.stderr ? `\n${decodeWslOutput(e.stderr)}` : '';
        throw new Error(`wsl.exe ${args.join(' ')} failed: ${e.message}${stderr}`);
    }
}
/** Lists installed distros suitable as dev environments. */
async function listWslDistros() {
    const output = await execWsl(['--list', '--verbose']);
    return parseWslListOutput(output).filter(isSupportedDevDistro);
}
// ---------------------------------------------------------------------------
// Active session state and path translation
// ---------------------------------------------------------------------------
let _activeDistro = '';
/** Marks the distro this app instance's LS runs in ('' = local mode). */
function setActiveWslDistro(distro) {
    _activeDistro = distro;
}
/** The distro this app instance's LS runs in, or '' in local mode. */
function getActiveWslDistro() {
    return _activeDistro;
}
/** userData file persisting the distro choice across relaunches that drop switches. */
exports.WSL_STATE_FILE = 'wsl_state.json';
/** Reads the persisted distro choice ('' = local mode or no/invalid state). */
function readPersistedWslDistro(stateFilePath) {
    try {
        const parsed = JSON.parse(fs.readFileSync(stateFilePath, 'utf-8'));
        const distro = parsed.distro;
        return typeof distro === 'string' ? distro : '';
    }
    catch {
        return '';
    }
}
/** Persists the distro choice ('' = local mode). Best-effort: logs failures, never throws. */
function persistWslDistro(stateFilePath, distro) {
    try {
        fs.writeFileSync(stateFilePath, JSON.stringify({ distro }), 'utf-8');
    }
    catch (err) {
        console.error('Failed to persist WSL distro choice:', err);
    }
}
/**
 * Translates a path picked in a Windows dialog into the distro's view.
 * Handles \\wsl.localhost\ and legacy \\wsl$\ UNC paths, drive letters
 * (mapped to /mnt/<drive> with a performance warning), and passes through
 * POSIX paths. Paths in a different distro are rejected.
 */
function windowsToDistroPath(winPath, distro) {
    const p = winPath.trim();
    if (p.startsWith('/')) {
        return { path: p };
    }
    const unc = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(\\.*)?$/i.exec(p);
    if (unc) {
        if (unc[1].toLowerCase() !== distro.toLowerCase()) {
            return {
                error: `此文件夹属于 WSL 发行版 "${unc[1]}"，但当前窗口连接到 "${distro}"。`,
            };
        }
        const rest = (unc[2] || '/').replace(/\\/g, '/');
        return { path: rest === '' ? '/' : rest };
    }
    const drive = /^([A-Za-z]):([\\/].*)?$/.exec(p);
    if (drive) {
        const rest = (drive[2] || '/').replace(/\\/g, '/');
        return {
            path: `/mnt/${drive[1].toLowerCase()}${rest}`,
            warning: '此文件夹位于 Windows 文件系统。从 WSL 访问（通过 /mnt）可能较慢 — 为获得最佳性能，建议将项目保留在 WSL 文件系统中。',
        };
    }
    return { error: `无法在 WSL 中打开此位置: ${winPath}` };
}
/** Maps a POSIX path inside the distro to its \\wsl.localhost UNC view. */
function distroToWindowsPath(posixPath, distro) {
    return `\\\\wsl.localhost\\${distro}${posixPath.replace(/\//g, '\\')}`;
}
/** Returns $HOME inside the distro. */
async function getDistroHome(distro) {
    const home = (await execWsl(wslShellArgs(distro, 'echo "$HOME"'))).trim();
    if (!home.startsWith('/')) {
        throw new Error(`Could not resolve $HOME in distro ${distro}: "${home}"`);
    }
    return home;
}
/**
 * Runs `sh -c <script>` in the distro. LS args are passed as positional
 * parameters to avoid quoting issues. Uses --exec so no intermediate shell
 * reinterprets the arguments.
 */
function wslShellArgs(distro, script, positional = []) {
    return ['-d', distro, '--exec', 'sh', '-c', script, 'sh', ...positional];
}
/** True if the given server version is already installed in the distro. */
async function isServerInstalled(distro, version) {
    try {
        await execWsl(wslShellArgs(distro, `test -x "${serverBinaryPath(version)}"`));
        return true;
    }
    catch {
        return false;
    }
}
/** Builds the interruption-safe install script run inside the distro. */
function buildInstallScript(version, sha256) {
    const dir = serverInstallDir(version);
    return [
        'set -e',
        `dir="${dir}"`,
        'mkdir -p "$dir"',
        'tmp="$dir/.language_server.partial.$$"',
        'trap \'rm -f "$tmp"\' EXIT',
        'cat > "$tmp"',
        `echo "${sha256}  $tmp" | sha256sum -c - >/dev/null`,
        'chmod +x "$tmp"',
        'mv -f "$tmp" "$dir/language_server"',
        'trap - EXIT',
    ].join('; ');
}
/**
 * Writes a Linux language server binary into the distro's versioned install
 * dir. Skips the copy when already installed.
 */
async function installServerBinary(distro, version, data) {
    if (await isServerInstalled(distro, version)) {
        console.log(`[WSL] Server ${version} already installed in ${distro}`);
        return;
    }
    const sha256 = crypto.hash('sha256', data, 'hex');
    const script = buildInstallScript(version, sha256);
    console.log(`[WSL] Installing server ${version} into ${distro}…`);
    await new Promise((resolve, reject) => {
        const proc = (0, child_process_1.spawn)(exports.WSL_EXE, wslShellArgs(distro, script), {
            stdio: ['pipe', 'ignore', 'pipe'],
        });
        const stderrChunks = [];
        proc.stderr.on('data', (d) => stderrChunks.push(d));
        proc.stdin?.on('error', (err) => {
            if (err.code !== 'EPIPE') {
                reject(err);
            }
        });
        proc.stdin?.end(data);
        proc.on('error', reject);
        proc.on('exit', (code) => {
            if (code === 0) {
                resolve();
            }
            else {
                reject(new Error(`WSL install failed (code=${code}): ${decodeWslOutput(Buffer.concat(stderrChunks))}`));
            }
        });
    });
    console.log(`[WSL] Installed server ${version} into ${distro}`);
}
/** URL of the GCS folder with stable `version` artifacts (antigravity-hub/<version>-<execution_id>/). */
async function resolveStableArtifactDir(version, fetchImpl = defaultFetch) {
    const url = `${exports.DEFAULT_UPDATER_BASE_URL}/releases`;
    const res = await fetchImpl(url);
    if (!res.ok) {
        throw new Error(`Failed to list releases: HTTP ${res.status}`);
    }
    const releases = (await res.json());
    const release = releases.find((r) => r.version === version);
    if (!release) {
        throw new Error(`Release ${version} not found at ${url}`);
    }
    return `${exports.PUBLIC_ARTIFACT_BASE_URL}/antigravity-hub/${version}-${release.execution_id}`;
}
/** URL of the GCS folder for the latest insiders version, as published in the latest-<arch>-linux.yml channel file. */
async function resolveInsidersArtifactDir(arch, fetchImpl = defaultFetch) {
    const url = `${exports.PUBLIC_ARTIFACT_BASE_URL}/insiders/latest-${arch}-linux.yml`;
    const res = await fetchImpl(url);
    if (!res.ok) {
        throw new Error(`Failed to fetch insiders channel file: HTTP ${res.status}`);
    }
    const match = (0, js_yaml_1.load)(await res.text());
    if (!match?.version) {
        throw new Error(`No version in insiders channel file at ${url}`);
    }
    return `${exports.PUBLIC_ARTIFACT_BASE_URL}/insiders/${String(match.version)}`;
}
/** URL of the raw Linux LS binary for `arch` in a release artifact folder. */
function linuxServerUrl(artifactDir, arch) {
    return `${artifactDir}/unsigned/language_server-linux-${arch}`;
}
/**
 * Returns the Linux LS binary from the same build as this Hub, downloaded
 * from the release bucket. ANTIGRAVITY_WSL_LS_PATH overrides (for dev).
 */
async function resolveServerBinarySource(version, isInsiders, fetchImpl = defaultFetch) {
    const override = process.env.ANTIGRAVITY_WSL_LS_PATH;
    if (override) {
        if (!fs.existsSync(override)) {
            throw new Error(`ANTIGRAVITY_WSL_LS_PATH does not exist: ${override}`);
        }
        return fs.promises.readFile(override);
    }
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
    const artifactDir = isInsiders
        ? await resolveInsidersArtifactDir(arch, fetchImpl)
        : await resolveStableArtifactDir(version, fetchImpl);
    const url = linuxServerUrl(artifactDir, arch);
    console.log(`[WSL] Downloading server binary from ${url}`);
    const res = await fetchImpl(url);
    if (!res.ok) {
        throw new Error(`Failed to download WSL server binary: HTTP ${res.status}`);
    }
    // Readable.fromWeb(res.body) hangs with Electron's fetch; buffer instead.
    return Buffer.from(await res.arrayBuffer());
}
/** Installs the server into the distro if missing; returns its POSIX path. */
async function ensureServerInstalled(distro, version, isInsiders, onStatus, fetchImpl = defaultFetch) {
    const validatedVersion = resolveWslServerVersion(version, {});
    if (!(await isServerInstalled(distro, validatedVersion))) {
        onStatus?.('正在下载 Antigravity 二进制组件\u2026');
        const data = await resolveServerBinarySource(validatedVersion, isInsiders, fetchImpl);
        onStatus?.(`正在安装到 ${distro}\u2026`);
        await installServerBinary(distro, validatedVersion, data);
    }
    return serverBinaryPath(validatedVersion);
}
function shSingleQuote(value) {
    return `'${value.replace(/'/g, "'\\''")}'`;
}
/**
 * Builds the POSIX `sh -c` script executed inside WSL to dump the user's
 * interactive login-shell environment (`~/.profile`, `~/.bashrc`, `~/.zshrc`,
 * etc., including `https_proxy` and `PATH`).
 *
 * Do NOT wrap `exec "$lsh"` in `setsid`: `wsl.exe --exec` already runs without
 * a controlling terminal when stdio are pipes/`ignore`, and starts `sh` as a
 * process-group leader (`getpid() == getpgrp()`), where `util-linux` `setsid`
 * forks and `_exit(0)`s the leader immediately — causing `wslinit` to close
 * the stdout relay before the login shell prints anything.
 */
function buildWslLoginEnvProbeScript() {
    const injected = Object.entries(loginShellPolicy_1.LOGIN_SHELL_INJECTED_ENV)
        .map(([k, v]) => `${k}=${shSingleQuote(v)}`)
        .join(' ');
    const stdinShells = loginShellPolicy_1.LOGIN_SHELLS_READING_STDIN.join('|');
    const dumpCmd = `printf '${WSL_SHELL_ENV_DELIMITER}'; /usr/bin/env; printf '${WSL_SHELL_ENV_DELIMITER}'; exit`;
    return [
        'pw=$(getent passwd "$(id -u 2>/dev/null)" 2>/dev/null) || pw=',
        'lsh=/bin/sh',
        'for c in "${pw##*:}" "${SHELL:-}" /bin/bash /bin/sh; do',
        '  case $c in /*) [ -f "$c" ] && [ -x "$c" ] && { lsh=$c; break; } ;; esac',
        'done',
        `export ${injected}`,
        'case ${lsh##*/} in',
        `  ${stdinShells})`,
        '    exec "$lsh" -l 2>/dev/null <<\'AGY_EOF\'',
        dumpCmd,
        'AGY_EOF',
        '    ;;',
        '  *)',
        `    exec "$lsh" -i -l -c ${shSingleQuote(dumpCmd)} </dev/null 2>/dev/null`,
        '    ;;',
        'esac',
    ].join('\n');
}
/**
 * Reads the user's interactive login-shell environment inside `distro`.
 * Resolves immediately once the framed `env` dump arrives (without waiting for
 * background jobs spawned by shell rc files) and returns `{}` on error/timeout.
 */
function loadWslLoginShellEnv(distro, timeoutMs = loginShellPolicy_1.LOGIN_SHELL_ENV_WAIT_SEC * 1000, spawnImpl = child_process_1.spawn) {
    if (process.platform !== 'win32' && spawnImpl === child_process_1.spawn) {
        return Promise.resolve({});
    }
    return new Promise((resolve) => {
        let child;
        try {
            const probeEnv = { ...process.env };
            for (const key of Object.keys(probeEnv)) {
                if (key.toUpperCase() === 'WSLENV') {
                    delete probeEnv[key];
                }
            }
            child = spawnImpl(exports.WSL_EXE, wslShellArgs(distro, buildWslLoginEnvProbeScript()), {
                stdio: ['ignore', 'pipe', 'ignore'],
                windowsHide: true,
                env: probeEnv,
            });
        }
        catch (err) {
            console.warn(`[WSL] Failed to spawn login shell env probe in ${distro}:`, err);
            resolve({});
            return;
        }
        if (!child?.stdout) {
            resolve({});
            return;
        }
        const decoder = new string_decoder_1.StringDecoder('utf8');
        let stdout = '';
        let done = false;
        const finish = (env) => {
            if (done) {
                return;
            }
            done = true;
            clearTimeout(timer);
            child?.stdout?.destroy?.();
            child?.unref?.();
            resolve(env);
        };
        const timer = setTimeout(() => {
            console.warn(`[WSL] Timed out reading login shell environment in ${distro} after ${timeoutMs} ms`);
            try {
                child?.kill?.();
            }
            catch {
                // Best-effort cleanup.
            }
            finish({});
        }, timeoutMs);
        timer.unref?.();
        child.stdout.on('data', (chunk) => {
            if (done) {
                return;
            }
            stdout += typeof chunk === 'string' ? chunk : decoder.write(chunk);
            const parsed = (0, loginShellEnv_1.parseShellEnvOutput)(stdout);
            if (parsed) {
                try {
                    child?.kill?.();
                }
                catch {
                    // Best-effort cleanup of lingering rc background jobs.
                }
                finish(parsed);
            }
            else if (stdout.length >= WSL_SHELL_ENV_MAX_CHARS) {
                console.warn(`[WSL] Login shell in ${distro} printed ${WSL_SHELL_ENV_MAX_CHARS} chars without an environment`);
                try {
                    child?.kill?.();
                }
                catch {
                    // Best-effort cleanup.
                }
                finish({});
            }
        });
        child.on('error', (err) => {
            console.warn(`[WSL] Error reading login shell environment in ${distro}:`, err);
            finish({});
        });
        child.on('close', () => {
            stdout += decoder.end();
            finish((0, loginShellEnv_1.parseShellEnvOutput)(stdout) ?? {});
        });
    });
}
/**
 * Converts a Chromium/Electron `session.resolveProxy()` PAC directive string
 * (e.g. `"PROXY proxy-dmz.intel.com:912; DIRECT"`) into a proxy URL usable by
 * Linux processes inside WSL, skipping `DIRECT` and Windows-loopback proxies
 * (which are unreachable from default WSL 2 NAT networking).
 */
function pacResultToProxyUrl(pacResult) {
    for (const rawEntry of pacResult.split(';')) {
        const entry = rawEntry.trim();
        if (!entry) {
            continue;
        }
        if (/^DIRECT$/i.test(entry)) {
            return undefined;
        }
        const m = /^(PROXY|HTTP|HTTPS|SOCKS5|SOCKS4|SOCKS)\s+(\S+)$/i.exec(entry);
        if (!m) {
            continue;
        }
        const kind = m[1].toUpperCase();
        const target = m[2];
        const scheme = kind === 'HTTPS'
            ? 'https'
            : kind === 'SOCKS4'
                ? 'socks4'
                : kind === 'SOCKS5' || kind === 'SOCKS'
                    ? 'socks5'
                    : 'http';
        let parsed;
        try {
            parsed = new URL(`${scheme}://${target}`);
        }
        catch {
            continue;
        }
        if (!parsed.host ||
            parsed.username ||
            parsed.password ||
            (parsed.pathname !== '' && parsed.pathname !== '/') ||
            parsed.search ||
            parsed.hash) {
            continue;
        }
        const hostUnbracketed = parsed.hostname.replace(/^\[|\]$/g, '');
        if ((0, authBootstrap_1.isLoopbackHostname)(parsed.hostname) ||
            (0, authBootstrap_1.isLoopbackHostname)(hostUnbracketed)) {
            continue;
        }
        const portMatch = /:(\d+)$/.exec(target);
        const portSuffix = portMatch ? `:${portMatch[1]}` : '';
        return `${scheme}://${parsed.hostname}${portSuffix}`;
    }
    return undefined;
}
function hasConfiguredProxyEnv(env) {
    return PROXY_DETECTION_ENV_KEYS.some((k) => Boolean(env[k]?.trim()));
}
/**
 * True when a Windows host proxy env value points to a non-loopback endpoint
 * reachable from WSL 2 NAT (skipping Windows-local 127.0.0.1 / localhost / ::1
 * proxies so they neither break WSL outbound calls nor shadow WPAD/PAC).
 */
function isUsableHostProxyUrl(rawValue) {
    const trimmed = rawValue?.trim();
    if (!trimmed) {
        return false;
    }
    const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
        ? trimmed
        : `http://${trimmed}`;
    try {
        const parsed = new URL(withScheme);
        if (!parsed.hostname) {
            return false;
        }
        const unbracketed = parsed.hostname.replace(/^\[|\]$/g, '');
        return (!(0, authBootstrap_1.isLoopbackHostname)(parsed.hostname) && !(0, authBootstrap_1.isLoopbackHostname)(unbracketed));
    }
    catch {
        return false;
    }
}
function hasUsableHostProxyEnv(env) {
    return PROXY_DETECTION_ENV_KEYS.some((k) => isUsableHostProxyUrl(env[k]));
}
/**
 * Serializes validated environment variables as POSIX `export KEY='VALUE'`
 * statements suitable for passing via `AGY_WSL_ENV_EXPORTS/u` in `WSLENV`.
 */
function buildWslEnvExports(vars) {
    const lines = [];
    for (const [key, value] of Object.entries(vars)) {
        if (value === undefined ||
            !ENV_NAME_RE.test(key) ||
            WSL_SKIPPED_ENV_VARS.has(key) ||
            value.includes('\0')) {
            continue;
        }
        lines.push(`export ${key}=${shSingleQuote(value)}`);
    }
    return lines.join('\n');
}
async function resolveProxyWithTimeout(resolveSystemProxy, url, timeoutMs = WSL_SYSTEM_PROXY_TIMEOUT_MS) {
    let timer;
    const timeout = new Promise((resolve) => {
        timer = setTimeout(() => resolve(undefined), timeoutMs);
        timer.unref?.();
    });
    try {
        return await Promise.race([resolveSystemProxy(url), timeout]);
    }
    catch {
        return undefined;
    }
    finally {
        clearTimeout(timer);
    }
}
/**
 * Resolves the POSIX `export` block for launching `language_server` in WSL:
 * 1. Loads the distro's interactive login-shell environment (`~/.profile`,
 *    `~/.bashrc`, etc.). If that defines a proxy, it wins.
 * 2. Otherwise, forwards explicit Windows proxy environment variables
 *    (`HTTPS_PROXY`, `HTTP_PROXY`, `ALL_PROXY`, `AGY_PROXY_URL`, `NO_PROXY`).
 * 3. Otherwise, queries Chromium/Windows system proxy settings (`resolveProxy`,
 *    covering corporate WPAD/PAC) for a non-loopback proxy fallback.
 */
async function resolveWslServerEnvironment(opts) {
    const hostEnv = opts.hostEnv ?? process.env;
    const loadLoginEnv = opts.loadDistroLoginEnv ?? loadWslLoginShellEnv;
    const merged = {
        ...(await loadLoginEnv(opts.distro)),
    };
    if (!hasConfiguredProxyEnv(merged)) {
        if (hasUsableHostProxyEnv(hostEnv)) {
            const proxyUrlKeys = new Set(PROXY_DETECTION_ENV_KEYS);
            for (const key of HOST_FORWARDABLE_PROXY_ENV_KEYS) {
                const val = hostEnv[key]?.trim();
                if (!val) {
                    continue;
                }
                if (proxyUrlKeys.has(key) && !isUsableHostProxyUrl(val)) {
                    continue;
                }
                merged[key] = val;
            }
            if (!merged.NO_PROXY && !merged.no_proxy) {
                merged.NO_PROXY = DEFAULT_WSL_NO_PROXY;
                merged.no_proxy = DEFAULT_WSL_NO_PROXY;
            }
        }
        else if (opts.resolveSystemProxy) {
            const pacResult = await resolveProxyWithTimeout(opts.resolveSystemProxy, WSL_SYSTEM_PROXY_PROBE_URL);
            const proxyUrl = pacResult ? pacResultToProxyUrl(pacResult) : undefined;
            if (proxyUrl) {
                merged.HTTPS_PROXY = proxyUrl;
                merged.https_proxy = proxyUrl;
                merged.HTTP_PROXY = proxyUrl;
                merged.http_proxy = proxyUrl;
                if (!merged.NO_PROXY && !merged.no_proxy) {
                    merged.NO_PROXY = DEFAULT_WSL_NO_PROXY;
                    merged.no_proxy = DEFAULT_WSL_NO_PROXY;
                }
            }
        }
    }
    return buildWslEnvExports(merged);
}
