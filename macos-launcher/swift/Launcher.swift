import AppKit
import Darwin
import Foundation

private let appBundleId = "com.google.antigravity"
private let googleRequirement = #"identifier "com.google.antigravity" and anchor apple generic and certificate leaf[subject.OU] = "EQHXZ8M8AV""#
private let allowedShells: Set<String> = [
    "/bin/zsh", "/bin/bash", "/bin/sh",
    "/opt/homebrew/bin/zsh", "/opt/homebrew/bin/bash",
    "/usr/local/bin/zsh", "/usr/local/bin/bash",
]

func runCommand(_ executable: String, _ arguments: [String], env: [String: String]? = nil, timeout: TimeInterval = 5.0) -> (Int32, String)? {
    let p = Process()
    p.executableURL = URL(fileURLWithPath: executable)
    p.arguments = arguments
    if let env = env { p.environment = env }
    p.standardInput = FileHandle.nullDevice
    p.standardError = FileHandle.nullDevice
    let outPipe = Pipe()
    p.standardOutput = outPipe

    let done = DispatchSemaphore(value: 0)
    p.terminationHandler = { _ in done.signal() }
    do { try p.run() } catch {
        p.terminationHandler = nil
        return nil
    }
    if done.wait(timeout: .now() + timeout) == .timedOut {
        p.terminate()
        _ = done.wait(timeout: .now() + 1.0)
        return nil
    }
    return (p.terminationStatus, String(decoding: outPipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self))
}

func resolveAntigravityApp() -> String {
    if let envPath = ProcessInfo.processInfo.environment["ANTIGRAVITY_APP_PATH"]?.trimmingCharacters(in: .whitespacesAndNewlines), !envPath.isEmpty {
        return URL(fileURLWithPath: envPath).standardizedFileURL.path
    }
    let userApp = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Applications/Antigravity.app").path
    return FileManager.default.fileExists(atPath: userApp) ? userApp : "/Applications/Antigravity.app"
}

func resolveNode() -> String? {
    let fm = FileManager.default
    let home = fm.homeDirectoryForCurrentUser.path
    let env = ProcessInfo.processInfo.environment
    var seen = Set<String>()

    func accept(_ raw: String?) -> String? {
        guard let trimmed = raw?.trimmingCharacters(in: .whitespacesAndNewlines), !trimmed.isEmpty else { return nil }
        let path = URL(fileURLWithPath: trimmed).standardizedFileURL.path
        guard seen.insert(path).inserted, fm.isExecutableFile(atPath: path) else { return nil }
        let check = "const [M,m]=process.versions.node.split('.').map(Number);process.exit(M>18||(M===18&&m>=18)?0:1)"
        return runCommand(path, ["-e", check], timeout: 5.0)?.0 == 0 ? path : nil
    }

    if let hit = accept(env["ANTIGRAVITY_NODE_BIN"]) { return hit }

    for candidate in [
        "/opt/homebrew/bin/node", "/usr/local/bin/node", "/opt/local/bin/node", "/run/current-system/sw/bin/node",
        "\(home)/.volta/bin/node", "\(home)/.asdf/shims/node", "\(home)/.local/share/mise/shims/node",
        "\(home)/.local/share/fnm/aliases/default/bin/node", "\(home)/.fnm/aliases/default/bin/node",
        "\(home)/Library/Application Support/fnm/aliases/default/bin/node",
    ] {
        if let hit = accept(candidate) { return hit }
    }

    let nvmDir = (env["NVM_DIR"]?.isEmpty == false) ? env["NVM_DIR"]! : "\(home)/.nvm"
    for dir in ["\(nvmDir)/versions/node", "\(home)/node"] {
        let entries = ((try? fm.contentsOfDirectory(atPath: dir)) ?? []).sorted { $0.compare($1, options: .numeric) == .orderedDescending }
        for entry in entries {
            if let hit = accept("\(dir)/\(entry)/bin/node") { return hit }
        }
    }

    for dir in (env["PATH"] ?? "").split(separator: ":") {
        if let hit = accept("\(dir)/node") { return hit }
    }

    let shell = allowedShells.contains(env["SHELL"] ?? "") ? env["SHELL"]! : "/bin/zsh"
    if let (_, out) = runCommand(shell, ["-lic", #"printf "\n__ANTIGRAVITY_NODE__=%s\n" "$(command -v node)""#], timeout: 5.0) {
        let marker = "__ANTIGRAVITY_NODE__="
        if let line = out.split(whereSeparator: \.isNewline).reversed().first(where: { $0.hasPrefix(marker) }),
           let hit = accept(String(line.dropFirst(marker.count))) {
            return hit
        }
    }

    var nvmEnv = env
    nvmEnv["NVM_DIR"] = nvmDir
    let nvmCmd = #"[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" --no-use >/dev/null 2>&1 && nvm use --silent default >/dev/null 2>&1 && command -v node"#
    if let (_, out) = runCommand("/bin/bash", ["-c", nvmCmd], env: nvmEnv, timeout: 5.0) {
        return accept(out.split(whereSeparator: \.isNewline).last.map(String.init))
    }
    return nil
}

// AppKit can retain stale NSRunningApplication entries briefly after exit; confirm via read-only getpgid(2).
func pidGone(_ pid: pid_t) -> Bool {
    guard pid > 0 else { return true }
    errno = 0
    return getpgid(pid) == -1 && errno == ESRCH
}

func isAlive(_ app: NSRunningApplication) -> Bool {
    !app.isTerminated && !pidGone(app.processIdentifier)
}

final class Launcher: NSObject, NSApplicationDelegate {
    private let applicationPath = resolveAntigravityApp()
    private lazy var appURL = URL(fileURLWithPath: applicationPath)
    private let helper = Process()
    private let statusPipe = Pipe()
    private var childPID: Int32 = 0
    private var handling = false, alertOpen = false, waitingShown = false, shownError = false, ready = false
    private var buffer = ""

    private var aliveApps: [NSRunningApplication] {
        NSRunningApplication.runningApplications(withBundleIdentifier: appBundleId).filter { isAlive($0) }
    }

    private func focusApp(_ app: NSRunningApplication) {
        if app.isHidden { app.unhide() }
        app.activate(options: [.activateAllWindows])
        if app.bundleURL?.path == applicationPath && isAlive(app) { NSWorkspace.shared.open(appURL) }
    }

    @discardableResult
    private func prompt(_ title: String, _ detail: String, _ buttons: [String] = ["好"]) -> Bool {
        alertOpen = true
        defer { alertOpen = false }
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = detail
        buttons.forEach { alert.addButton(withTitle: $0) }
        if buttons.count > 1 { alert.buttons.last?.keyEquivalent = "\u{1b}" }
        return alert.runModal() == .alertFirstButtonReturn
    }

    private func end(_ title: String? = nil, _ detail: String = "") {
        if let title = title, !shownError {
            shownError = true
            _ = prompt(title, detail)
        }
        NSApp.terminate(nil)
    }

    func applicationDidFinishLaunching(_ notification: Notification) { begin() }

    func applicationWillTerminate(_ notification: Notification) {
        statusPipe.fileHandleForReading.readabilityHandler = nil
        if helper.isRunning { helper.terminate() } // Triggers helper.js SIGTERM handler to detach cleanly.
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if alertOpen {
            NSApp.activate(ignoringOtherApps: true)
        } else if childPID > 0, let active = aliveApps.first(where: { $0.processIdentifier == childPID }) {
            focusApp(active)
        }
        return false
    }

    private func begin() {
        if handling { return }
        handling = true

        if let ownId = Bundle.main.bundleIdentifier {
            let myPid = ProcessInfo.processInfo.processIdentifier
            if let existing = NSRunningApplication.runningApplications(withBundleIdentifier: ownId)
                .first(where: { $0.processIdentifier != myPid && isAlive($0) }) {
                if let active = aliveApps.first(where: { $0.bundleURL?.path == applicationPath }) ?? aliveApps.first {
                    focusApp(active)
                } else {
                    existing.activate(options: [.activateAllWindows])
                }
                end()
                return
            }
        }

        guard FileManager.default.fileExists(atPath: applicationPath) else {
            end("找不到 Antigravity", "未在 \(applicationPath) 找到 Google 官方版。请先安装，或通过 ANTIGRAVITY_APP_PATH 指定路径。")
            return
        }

        DispatchQueue.global(qos: .userInitiated).async {
            let codesignOk = runCommand("/usr/bin/codesign", ["--verify", "--deep", "--strict", "-R=" + googleRequirement, self.applicationPath], timeout: 30.0)?.0 == 0
            let spctlOk = runCommand("/usr/sbin/spctl", ["--assess", "--type", "execute", self.applicationPath], timeout: 30.0)?.0 == 0
            let runtime = resolveNode()
            DispatchQueue.main.async {
                guard codesignOk && spctlOk else {
                    self.end("无法验证 Google 官方签名", "请确认原版 Antigravity 未被修改且已完成更新，或从 Google 官网重新安装后再试。")
                    return
                }
                guard let node = runtime else {
                    self.end("未找到 Node.js (≥ 18.18.0)", "启动器需要本机已安装 Node.js 18.18.0 或更高版本（支持 Homebrew、官方安装包、nvm、fnm、mise、Volta 或 PATH）。你仍可直接打开原版 Antigravity。")
                    return
                }
                self.prepare(node)
            }
        }
    }

    private func prepare(_ node: String) {
        let apps = aliveApps
        guard let runningApp = apps.first else { start(node); return }
        guard apps.count == 1 && runningApp.bundleURL?.path == applicationPath else {
            end("另一个 Antigravity 正在运行", "检测到其他路径或多个 Antigravity 实例正在运行。请先保存工作并正常退出它们，再打开中文启动器。")
            return
        }
        guard prompt(
            "切换到中文界面？",
            "Antigravity 当前正在运行，需要退出后以中文模式重新打开。请先保存工作并等待运行中的任务结束；若正在安装更新，请先让更新完成。",
            ["退出并重新打开", "取消"]
        ) else { end(); return }

        if isAlive(runningApp) && !runningApp.terminate() && isAlive(runningApp) {
            end("请先退出 Antigravity", "无法自动请求原版退出（可能有未保存提示或正在更新）。请在原版按 ⌘Q 正常退出，再双击中文启动器。")
            return
        }
        waitForExit(runningApp, node, 100)
    }

    private func waitForExit(_ target: NSRunningApplication, _ node: String, _ tries: Int) {
        if !isAlive(target) || aliveApps.allSatisfy({ $0.processIdentifier != target.processIdentifier }) {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { self.start(node) }
            return
        }
        if tries <= 0 {
            end("Antigravity 仍在运行", "请处理原版窗口的保存确认或更新流程并正常退出，再打开中文启动器。")
            return
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.waitForExit(target, node, tries - 1) }
    }

    private func start(_ node: String) {
        guard aliveApps.isEmpty else { end("Antigravity 仍在运行", "请先正常退出所有 Antigravity 窗口，再打开中文启动器。"); return }
        guard let scriptURL = Bundle.main.url(forResource: "helper", withExtension: "js") else {
            end("启动器文件不完整", "缺少内置翻译辅助脚本 helper.js，请重新构建启动器。")
            return
        }

        helper.executableURL = URL(fileURLWithPath: node)
        helper.arguments = [scriptURL.path, applicationPath]
        var env = ProcessInfo.processInfo.environment
        for k in env.keys where k.hasPrefix("NODE_") || k.hasPrefix("DYLD_") || k.hasPrefix("ELECTRON_") { env.removeValue(forKey: k) }
        helper.environment = env
        helper.currentDirectoryURL = URL(fileURLWithPath: "/")
        helper.standardInput = FileHandle.nullDevice
        helper.standardError = FileHandle.nullDevice
        helper.standardOutput = statusPipe

        statusPipe.fileHandleForReading.readabilityHandler = { handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil; return }
            let chunk = String(decoding: data, as: UTF8.self)
            DispatchQueue.main.async { self.receive(chunk) }
        }
        helper.terminationHandler = { process in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                if self.shownError { return }
                if !self.ready && (process.terminationStatus != 0 || self.childPID == 0) {
                    self.end("启动器未能完成中文加载", "原版 Antigravity 文件和自动更新设置未更改；若原版窗口已打开，将继续以英文运行。")
                } else if !self.alertOpen {
                    self.end()
                }
            }
        }
        do { try helper.run() } catch { end("无法启动翻译组件", "请直接打开原版 Antigravity。") }
    }

    private func receive(_ chunk: String) {
        buffer += chunk
        while let idx = buffer.firstIndex(of: "\n") {
            let line = String(buffer[..<idx]).trimmingCharacters(in: .whitespacesAndNewlines)
            buffer.removeSubrange(...idx)
            if line.hasPrefix("pid ") { childPID = Int32(line.dropFirst(4)) ?? 0; continue }
            switch line {
            case "ready":
                ready = true
                if childPID > 0, let active = aliveApps.first(where: { $0.processIdentifier == childPID }) { focusApp(active) }
            case "waiting":
                if !ready && !waitingShown && helper.isRunning {
                    waitingShown = true
                    _ = prompt("中文界面仍在等待加载", "官方 Antigravity 可能仍在以英文运行（未强制结束进程）。若窗口始终是英文，请在任务完成后正常退出并重新打开中文启动器。")
                    if !helper.isRunning && !ready && !shownError { end() }
                }
            case "disconnected":
                end(
                    ready ? "中文翻译连接已断开" : "无法连接中文翻译组件",
                    "官方 Antigravity 可能仍在以英文运行（未强制结束进程）。如需恢复中文，请先保存工作并正常退出应用，再重新打开中文启动器。"
                )
            case "failed verify":
                end("无法验证 Google 官方签名", "请确认官方原版已完成更新，或从 Google 官网重新安装后再试。")
            case "failed spawn", "failed":
                end("无法打开 Antigravity", "请直接启动原版 Antigravity 检查运行状态。")
            default:
                break
            }
            if shownError { return }
        }
    }
}

let app = NSApplication.shared
let delegate = Launcher()
app.delegate = delegate
app.run()
