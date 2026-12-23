//go:build windows

// SPDX-License-Identifier: MIT
// Windows standalone tool. Build with Go 1.23+ using only the standard library.
package main

import (
	"archive/zip"
	"bufio"
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"syscall"
)

const version = "2.43.0-beta.1"

func powershell(script string, vars ...string) (string, error) {
	path := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
	if !filepath.IsAbs(path) {
		return "", errors.New("无法定位 Windows PowerShell")
	}
	cmd := exec.Command(path, "-NoLogo", "-NoProfile", "-NonInteractive", "-Command",
		"$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);"+script)
	cmd.Env = append(os.Environ(), "PSModulePath="+filepath.Join(filepath.Dir(path), "Modules"))
	cmd.Env = append(cmd.Env, vars...)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	b, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("Windows 检查或快捷方式操作失败：%w %s", err, b)
	}
	return strings.TrimSpace(string(b)), nil
}

// Pass paths as data, never interpolate user-controlled paths into shell code.
func (i install) shortcut(remove bool) error {
	const check = "$p=$env:AGY_LINK; $exe=$env:AGY_TARGET; $ws=New-Object -ComObject WScript.Shell; " +
		"$exists=Test-Path -LiteralPath $p; if($exists -and ((Get-Item -Force -LiteralPath $p).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Link is a reparse point'}; " +
		"$s=$ws.CreateShortcut($p); if($exists -and ($s.TargetPath -ne $exe -or $s.Arguments)){throw 'Shortcut belongs to another application'}; "
	op := "if(!$exists){$s.TargetPath=$exe;$s.WorkingDirectory=Split-Path -LiteralPath $exe;$s.IconLocation=$exe+',0';$s.Save()}"
	if remove {
		op = "if($exists){Remove-Item -LiteralPath $p}"
	}
	_, err := powershell(check+op, "AGY_LINK="+i.link, "AGY_TARGET="+filepath.Join(i.app(), "Antigravity.exe"))
	return err
}

func run(action, src string) error {
	local := os.Getenv("LOCALAPPDATA")
	if !filepath.IsAbs(local) {
		return errors.New("找不到当前用户的 LocalAppData")
	}
	base := filepath.Join(local, "Antigravity-Native-i18n")
	if src == "" {
		src = filepath.Join(local, "Programs", "antigravity")
		if _, e := os.Stat(filepath.Join(src, "Antigravity.exe")); os.IsNotExist(e) {
			other := filepath.Join(os.Getenv("ProgramFiles"), "Antigravity")
			if filepath.IsAbs(other) {
				src = other
			}
		}
	}
	src, err := filepath.Abs(strings.Trim(src, "\""))
	if err != nil {
		return err
	}
	fmt.Println("原版目录：", src)
	if action == "status" {
		installed, e := inspect(filepath.Join(base, "App"))
		if e != nil {
			return e
		}
		if installed == nil {
			fmt.Println("副本状态：未安装")
		} else {
			fmt.Println("副本文件校验通过，版本", installed.Client)
		}
		if err = prepare(src, "", false); err != nil {
			return err
		}
		fmt.Println("原版通过兼容性检测，未写入任何文件")
		return nil
	}
	switch action {
	case "zh", "multi", "rebuild", "remove":
	default:
		return errors.New("操作应为 zh、multi、status、rebuild 或 remove")
	}
	desktop, err := powershell("[Environment]::GetFolderPath('DesktopDirectory')")
	if err != nil {
		return err
	}
	if !filepath.IsAbs(desktop) {
		return errors.New("无法定位桌面")
	}
	inst := install{src, base, filepath.Join(desktop, "Antigravity 原生多语言.lnk")}
	fmt.Println("正在校验并处理副本，请稍候…")
	if err := inst.apply(action); err != nil {
		return err
	}
	if action == "remove" {
		fmt.Println("已移除副本和快捷方式，可正常打开原版。")
	} else {
		fmt.Println("完成。请先退出原版，再双击桌面上的「Antigravity 原生多语言」。")
		fmt.Println("切换语言：设置 → 外观 → 语言 / Settings → Appearance → Language")
	}
	return nil
}

func main() {
	dir := flag.String("dir", "", "原版安装目录，默认自动检测")
	flag.Parse()
	fmt.Println("Antigravity 原生多语言  v" + version + "  ·  社区测试版  ·  Windows x64")
	interactive := flag.NArg() == 0
	action := flag.Arg(0)
	input := bufio.NewReader(os.Stdin)
	read := func() string { s, _ := input.ReadString('\n'); return strings.TrimSpace(s) }
	if interactive {
		fmt.Print("\n面向 2.42.0 及后续兼容版本，已实测 2.43.0。请先退出 Antigravity，预留约 1 GB。\n副本共用原版账号和设置，不自动更新。原版文件保持不变。\n\n" +
			"  1  创建简体中文优先副本\n  2  创建跟随系统的多语言副本\n  3  检查原版和副本状态\n  4  按原模式重建副本\n  5  卸载副本和快捷方式\n  0  退出\n\n请选择 [0-5]：")
		choice := read()
		if choice == "" || choice == "0" {
			return
		}
		action = map[string]string{"1": "zh", "2": "multi", "3": "status", "4": "rebuild", "5": "remove"}[choice]
		if action == "remove" {
			fmt.Print("确认卸载本工具创建的副本？输入 Y 继续：")
			if !strings.EqualFold(read(), "Y") {
				return
			}
		}
	}
	err := run(action, *dir)
	if err != nil {
		fmt.Fprintln(os.Stderr, "未能完成：", err)
	}
	if interactive {
		fmt.Print("\n按回车退出…")
		read()
	}
	if err != nil {
		os.Exit(1)
	}
}

// All inputs to the patcher are from a fingerprinted, private staging copy.
func replaceOne(b []byte, old, next string) ([]byte, error) {
	if bytes.Count(b, []byte(old)) != 1 {
		return nil, fmt.Errorf("补丁定位失败，已停止：%.45s", old)
	}
	return bytes.Replace(b, []byte(old), []byte(next), 1), nil
}

func languageUI(b []byte) ([]byte, error) {
	// Minified variable names change between builds. Match the exact flag read,
	// including the refresh path, without enabling other experiments.
	if !bytes.Contains(b, []byte("appearance-language")) || !bytes.Contains(b, []byte(`getExperimentEnabledProvider("enable-i18n")`)) {
		return nil, errors.New("未发现兼容的语言设置及状态监听器，请检查原版是否已开放此功能")
	}
	read := regexp.MustCompile(`([^\w$.])[$A-Za-z_][\w$]*\.getExperimentEnabled\("enable-i18n"\)`)
	count := len(read.FindAllIndex(b, -1))
	if count < 2 || count > 3 {
		return nil, fmt.Errorf("语言开关结构不兼容（匹配 %d 处）", count)
	}
	out := read.ReplaceAll(b, []byte("${1}true"))
	if bytes.Contains(out, []byte(`.getExperimentEnabled("enable-i18n")`)) {
		return nil, errors.New("存在未知语言开关读取方式")
	}
	return out, nil
}

func cacheKey(b, js []byte) ([]byte, error) {
	re := regexp.MustCompile(`/main\.js\?v=[\w.-]+`)
	if len(re.FindAllIndex(b, 2)) != 1 {
		return nil, errors.New("无法识别界面资源版本")
	}
	return re.ReplaceAll(b, []byte(fmt.Sprintf("/main.js?v=%x", sha256.Sum256(js)))), nil
}

// The signed server contains multiple ZIPs. Select by the UI catalog, not order.
func uiBundle(data []byte) (*zip.Reader, error) {
	for n := len(data); n > 0; {
		pos := bytes.LastIndex(data[:n], []byte("PK\x05\x06"))
		if pos < 0 {
			break
		}
		n = pos
		if pos+22 > len(data) {
			continue
		}
		le := binary.LittleEndian
		offset := pos - int(le.Uint32(data[pos+12:])) - int(le.Uint32(data[pos+16:]))
		if offset < 0 || offset >= pos {
			continue
		}
		section := data[offset : pos+22]
		z, err := zip.NewReader(bytes.NewReader(section), int64(len(section)))
		if err != nil {
			continue
		}
		if f, err := z.Open("i18n/zh-CN.json"); err == nil {
			f.Close()
			return z, nil
		}
	}
	return nil, errors.New("未找到原生界面资源")
}

func extractUI(resources string, write bool) error {
	raw, err := os.ReadFile(filepath.Join(resources, "bin", "language_server.exe"))
	if err != nil {
		return err
	}
	if !bytes.Contains(raw, []byte("web_bundle_path")) || !bytes.Contains(raw, []byte("IETF BCP 47 UI locale override")) {
		return errors.New("客户端缺少兼容的本地界面参数")
	}
	z, err := uiBundle(raw)
	if err != nil {
		return err
	}
	catalog, err := fs.ReadFile(z, "i18n/zh-CN.json")
	if err != nil {
		return err
	}
	var labels map[string]struct{ Message string }
	if json.Unmarshal(catalog, &labels) != nil {
		return errors.New("简体中文资源格式不兼容")
	}
	found := false
	for _, label := range labels {
		if label.Message == "语言" {
			found = true
			break
		}
	}
	if !found {
		return errors.New("未找到语言选择器译文")
	}
	js, err := fs.ReadFile(z, "main.js")
	if err != nil {
		return err
	}
	js, err = languageUI(js)
	if err != nil {
		return err
	}
	html, err := fs.ReadFile(z, "index.html")
	if err != nil {
		return err
	}
	html, err = cacheKey(html, js)
	if err != nil {
		return err
	}
	if !write {
		return nil
	}
	root := filepath.Join(resources, "ui-zh")
	if err = os.Mkdir(root, 0755); err != nil {
		return err
	}
	for _, entry := range z.File {
		if entry.FileInfo().IsDir() {
			continue
		}
		rel, err := filepath.Localize(entry.Name)
		if err != nil || !entry.Mode().IsRegular() {
			return fmt.Errorf("无效资源路径 %q", entry.Name)
		}
		var content []byte
		switch entry.Name {
		case "main.js":
			content = js
		case "index.html":
			content = html
		default:
			r, e := entry.Open()
			if e != nil {
				return e
			}
			content, err = io.ReadAll(r)
			r.Close()
			if err != nil {
				return err
			}
		}
		out := filepath.Join(root, rel)
		if err = os.MkdirAll(filepath.Dir(out), 0755); err != nil {
			return err
		}
		if err = os.WriteFile(out, content, 0644); err != nil {
			return err
		}
	}
	return nil
}

func hostModule(name string, b []byte, multi bool) ([]byte, error) {
	switch name {
	case "languageServer.js":
		if !bytes.Contains(b, []byte("if (wsl)")) || !bytes.Contains(b, []byte("const args = [")) || bytes.Contains(b, []byte("--web_bundle_path")) {
			return nil, errors.New("原版启动参数不兼容或已修改")
		}
		flags := "'--web_bundle_path=' + require('path').join(process.resourcesPath,'ui-zh')"
		if !multi {
			flags += ", '--locale=zh-CN'"
		}
		const key = "let spawnCmd = exports.LS_BINARY;"
		return replaceOne(b, key, "if (!wsl) { args.push("+flags+"); }\n        "+key)
	case "main.js":
		return replaceOne(b, "electron_1.app.setAsDefaultProtocolClient(PROTOCOL, ...protocolClientArgs);", "/* Keep the original protocol handler. */")
	case "updater.js":
		for _, fn := range []string{"initAutoUpdater(isHeadless, settingsService)", "checkForUpdates(isManual = false)", "setAutoUpdateChecking(enabled)"} {
			key := "function " + fn + " {"
			var err error
			b, err = replaceOne(b, key, key+"\n    return; // Update only the original installation.\n")
			if err != nil {
				return nil, err
			}
		}
		return b, nil
	}
	return nil, errors.New("未知模块")
}

// Preserve unmodified offsets and unpacked metadata. Append three new modules,
// updating their single-block integrity records and the Chromium Pickle lengths.
func patchASAR(file, client string, multi, write bool) error {
	raw, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	le := binary.LittleEndian
	if len(raw) < 16 {
		return errors.New("ASAR 头部缺失")
	}
	start := 8 + int(le.Uint32(raw[4:]))
	end := 16 + int(le.Uint32(raw[12:]))
	if end > start || start > len(raw) {
		return errors.New("ASAR 头部长度错误")
	}
	var header map[string]any
	if err = json.Unmarshal(raw[16:end], &header); err != nil {
		return err
	}
	body := raw[start:]
	for _, name := range []string{"package.json", "languageServer.js", "main.js", "updater.js"} {
		m := header
		keys := []string{"files", "dist", "files", name}
		if name == "package.json" {
			keys = []string{"files", name}
		}
		for _, key := range keys {
			m, _ = m[key].(map[string]any)
		}
		var pos, size int
		if _, err = fmt.Sscan(fmt.Sprint(m["offset"]), &pos); err != nil {
			return err
		}
		sizeN, ok := m["size"].(float64)
		size = int(sizeN)
		if !ok || size <= 0 || pos < 0 || pos > len(body)-size {
			return fmt.Errorf("ASAR 模块无效 %s", name)
		}
		original := body[pos : pos+size]
		if name == "package.json" {
			var pkg struct{ Name, Version, Main string }
			if json.Unmarshal(original, &pkg) != nil || pkg.Name != "antigravity" || pkg.Version != client || pkg.Main != "dist/main.js" {
				return errors.New("客户端版本与 app.asar 不一致，请先还原官方版本")
			}
			continue
		}
		updated, err := hostModule(name, original, multi)
		if err != nil {
			return err
		}
		integrity, _ := m["integrity"].(map[string]any)
		block, _ := integrity["blockSize"].(float64)
		if integrity["hash"] != fmt.Sprintf("%x", sha256.Sum256(original)) || integrity["algorithm"] != "SHA256" || float64(len(updated)) > block {
			return errors.New("不支持的 ASAR 分块")
		}
		sum := fmt.Sprintf("%x", sha256.Sum256(updated))
		integrity["hash"], integrity["blocks"] = sum, []string{sum}
		m["size"], m["offset"] = len(updated), fmt.Sprint(len(body))
		body = append(body, updated...)
	}
	if !write {
		return nil
	}
	h, err := json.Marshal(header)
	if err != nil {
		return err
	}
	padded := (len(h) + 3) &^ 3
	buf := make([]byte, 16+padded)
	for i, n := range []int{4, padded + 8, padded + 4, len(h)} {
		le.PutUint32(buf[i*4:], uint32(n))
	}
	copy(buf[16:], h)
	return os.WriteFile(file, append(buf, body...), 0644)
}

const marker = ".native-i18n.json"

func checkPath(path string) error {
	info, err := os.Lstat(path)
	if err != nil {
		return err
	}
	if info.Sys().(*syscall.Win32FileAttributeData).FileAttributes&syscall.FILE_ATTRIBUTE_REPARSE_POINT != 0 {
		return fmt.Errorf("不处理链接或联接点：%s", path)
	}
	return nil
}

func hashFile(src, dst string) (string, error) {
	in, err := os.Open(src)
	if err != nil {
		return "", err
	}
	defer in.Close()
	hash := sha256.New()
	var writer io.Writer = hash
	var out *os.File
	if dst != "" {
		if err = os.MkdirAll(filepath.Dir(dst), 0755); err != nil {
			return "", err
		}
		out, err = os.OpenFile(dst, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0644)
		if err != nil {
			return "", err
		}
		writer = io.MultiWriter(hash, out)
	}
	_, err = io.Copy(writer, in)
	if out != nil {
		if e := out.Close(); err == nil {
			err = e
		}
	}
	return fmt.Sprintf("%x", hash.Sum(nil)), err
}

// Fingerprint sorted slash-separated paths and content. Never copy the uninstaller.
func tree(src, dst string, original bool) (string, error) {
	var names []string
	err := filepath.WalkDir(src, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if err = checkPath(path); err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		if !d.Type().IsRegular() {
			return fmt.Errorf("不支持的文件 %s", path)
		}
		name, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		if !original && name == marker {
			return nil
		}
		if original && (name == "Uninstall Antigravity.exe" || name == filepath.Join("resources", "app.asar.bak")) {
			return nil
		}
		if original {
			path := filepath.ToSlash(name)
			if !strings.Contains(path, "/") && !strings.EqualFold(path, "Antigravity.exe") {
				switch strings.ToLower(filepath.Ext(path)) {
				case ".bin", ".dat", ".dll", ".html", ".json", ".pak", ".txt":
				default:
					if path != "version" {
						return nil
					}
				}
			} else if strings.Contains(path, "/") && !strings.HasPrefix(path, "resources/") && !strings.HasPrefix(path, "locales/") {
				return nil
			}
			if strings.HasPrefix(path, "resources/") && !strings.HasPrefix(path, "resources/app.asar.unpacked/") {
				switch path {
				case "resources/app.asar", "resources/default_app.asar", "resources/elevate.exe", "resources/app-update.yml", "resources/bin/agy-desktop-helper.exe", "resources/bin/agy-desktop-rtc.exe", "resources/bin/language_server.exe":
				default:
					return nil
				}
			}
		}
		names = append(names, filepath.ToSlash(name))
		return nil
	})
	if err != nil {
		return "", err
	}
	sort.Strings(names)
	h := sha256.New()
	for _, name := range names {
		out := ""
		if dst != "" {
			out = filepath.Join(dst, name)
		}
		digest, err := hashFile(filepath.Join(src, name), out)
		if err != nil {
			return "", err
		}
		fmt.Fprintf(h, "%s  %s\n", digest, name)
	}
	return fmt.Sprintf("%x", h.Sum(nil)), nil
}

func verifySource(src string) (string, error) {
	client, err := powershell(
		"foreach($file in @($env:AG_APP,$env:AG_SERVER)){"+
			"$s=Get-AuthenticodeSignature -LiteralPath $file;"+
			"if($s.Status -ne 'Valid' -or $s.SignerCertificate.GetNameInfo('SimpleName',$false) -ne 'Google LLC'){throw ('Expected valid Google LLC signature: '+$file)}};"+
			"$v=(Get-Item -LiteralPath $env:AG_APP).VersionInfo;"+
			"if([version]$v.FileVersion -lt [version]'2.42.0'){throw 'Requires Antigravity 2.42.0 or later'};"+
			"'{0}.{1}.{2}' -f $v.FileMajorPart,$v.FileMinorPart,$v.FileBuildPart",
		"AG_APP="+filepath.Join(src, "Antigravity.exe"), "AG_SERVER="+filepath.Join(src, "resources", "bin", "language_server.exe"))
	if err != nil {
		return "", err
	}
	fmt.Println("检测到官方签名的 Antigravity", client)
	return client, nil
}

type receipt struct {
	Tool, Client, Hash string
	Multi              bool
}

func prepare(src, stage string, multi bool) error {
	write := stage != ""
	for _, file := range []string{"icudtl.dat", "resources.pak", "resources/app.asar", "resources/bin/language_server.exe"} {
		if _, err := os.Stat(filepath.Join(src, file)); err != nil {
			return err
		}
	}
	if write {
		if _, err := tree(src, stage, true); err != nil {
			return err
		}
		src = stage
	}
	client, err := verifySource(src)
	if err != nil {
		return err
	}
	res := filepath.Join(src, "resources")
	if err = patchASAR(filepath.Join(res, "app.asar"), client, multi, write); err != nil {
		return err
	}
	if err = extractUI(res, write); err != nil {
		return err
	}
	if !write {
		return nil
	}
	hash, err := tree(stage, "", false)
	if err != nil {
		return err
	}
	b, err := json.Marshal(receipt{"Antigravity-Native-i18n", client, hash, multi})
	if err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(stage, marker), b, 0644)
}

func inspect(path string) (*receipt, error) {
	if _, err := os.Lstat(path); os.IsNotExist(err) {
		return nil, nil
	}
	if err := checkPath(path); err != nil {
		return nil, err
	}
	file := filepath.Join(path, marker)
	if err := checkPath(file); err != nil {
		return nil, fmt.Errorf("目录缺少有效安装记录，保留原状：%w", err)
	}
	b, err := os.ReadFile(file)
	if err != nil {
		return nil, err
	}
	var x receipt
	if json.Unmarshal(b, &x) != nil || x.Tool != "Antigravity-Native-i18n" {
		return nil, errors.New("安装记录无效，停止处理")
	}
	h, err := tree(path, "", false)
	if err != nil {
		return nil, err
	}
	if x.Hash != h {
		return nil, fmt.Errorf("目录内容已变化，保留原状，请人工检查 %s", path)
	}
	return &x, nil
}

type install struct {
	src, base, link string
}

func (i install) app() string { return filepath.Join(i.base, "App") }

func (i install) apply(action string) error {
	if !filepath.IsAbs(i.base) || !filepath.IsAbs(i.link) {
		return errors.New("无法确定本地目录")
	}
	if err := os.MkdirAll(i.base, 0755); err != nil {
		return err
	}
	if err := checkPath(i.base); err != nil {
		return err
	}
	if action != "remove" {
		if _, err := os.Stat(filepath.Join(i.src, marker)); err == nil {
			return errors.New("请选择原版安装目录")
		}
		rel, err := filepath.Rel(i.src, i.base)
		if err == nil && filepath.IsLocal(rel) {
			return errors.New("原版目录不可包含副本")
		}
		if _, err = os.Stat(filepath.Join(i.src, "Antigravity.exe")); err != nil {
			return fmt.Errorf("找不到原版，可用 -dir 指定安装目录：%w", err)
		}
	}
	lock := filepath.Join(i.base, "install.lock")
	f, err := os.OpenFile(lock, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return fmt.Errorf("无法锁定目录，请确认没有其他安装任务：%w", err)
	}
	f.Close()
	defer os.Remove(lock)
	app := i.app()
	previous := filepath.Join(i.base, "Previous")
	if _, e := os.Lstat(previous); !os.IsNotExist(e) {
		return fmt.Errorf("有尚未清理的旧副本，保留原状：%s", previous)
	}
	old, err := inspect(app)
	if err != nil {
		return err
	}
	if action == "remove" && old == nil {
		return errors.New("没有已安装的副本")
	}
	if action == "rebuild" && old == nil {
		return errors.New("请先安装")
	}
	stage := ""
	if action != "remove" {
		multi := action == "multi" || (action == "rebuild" && old.Multi)
		stage, err = os.MkdirTemp(i.base, ".stage-")
		if err != nil {
			return err
		}
		defer os.RemoveAll(stage)
		if err = prepare(i.src, stage, multi); err != nil {
			return err
		}

	}
	if old != nil {
		if err = os.Rename(app, previous); err != nil {
			return fmt.Errorf("请先完全退出副本：%w", err)
		}
	}
	rollback := func(reason error) error {
		if old != nil {
			return errors.Join(reason, os.Rename(previous, app))
		}
		return reason
	}
	if stage != "" {
		if err = os.Rename(stage, app); err != nil {
			return rollback(err)
		}
	}
	if err = i.shortcut(action == "remove"); err != nil {
		if stage != "" {
			if e := os.Rename(app, stage); e != nil {
				return errors.Join(err, e)
			}
		}
		return rollback(err)
	}
	if old != nil {
		if err = os.RemoveAll(previous); err != nil {
			return fmt.Errorf("操作已生效，旧副本清理未完成：%w", err)
		}
	}
	return nil
}
