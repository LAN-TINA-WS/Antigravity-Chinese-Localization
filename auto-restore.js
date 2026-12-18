'use strict';

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { readAsarPackageVersion } = require('./asar-version');
const {
  findValidOfficialBackup,
  normalizeVersion,
  isLocalizedAsar,
  hashFile
} = require('./src/backup-utils');

/**
 * 寻找本地可用的汉化补丁包
 * 优先级：
 * 1. 根目录的 app.asar.ready（离线完整包或就绪包）
 * 2. releaseManager 缓存目录 downloads/ 中的已验证包
 */
async function findAvailablePatch({ workspaceDir, targetVersion, releaseManager } = {}) {
  const wsDir = workspaceDir || path.resolve(__dirname);
  const candidates = [];

  // 1. 根目录 app.asar.ready
  const readyPath = path.join(wsDir, 'app.asar.ready');
  if (fs.existsSync(readyPath)) {
    try {
      const stat = await fsp.stat(readyPath);
      if (stat.isFile() && stat.size > 0) {
        const patchVersion = readAsarPackageVersion(readyPath);
        candidates.push({
          source: 'ready-file',
          path: readyPath,
          version: patchVersion,
          size: stat.size
        });
      }
    } catch (_) {}
  }

  // 2. downloads/ 缓存目录中由 releaseManager 下载的补丁包
  if (releaseManager && typeof releaseManager.listFiles === 'function') {
    try {
      const cached = await releaseManager.listFiles();
      for (const item of cached) {
        if (!item.modified && item.path && fs.existsSync(item.path)) {
          const patchVersion = readAsarPackageVersion(item.path);
          candidates.push({
            source: 'download-cache',
            cacheId: item.cacheId,
            tag: item.tag,
            path: item.path,
            version: patchVersion,
            size: item.size,
            sha256: item.sha256
          });
        }
      }
    } catch (_) {}
  } else {
    // 即使未注入 releaseManager，也可直接扫描 downloads 目录（支持平铺文件与子目录）
    const downloadsDir = path.join(wsDir, 'downloads');
    if (fs.existsSync(downloadsDir)) {
      try {
        const entries = await fsp.readdir(downloadsDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isFile() && (entry.name.endsWith('.asar') || entry.name.endsWith('.ready'))) {
            const fullPath = path.join(downloadsDir, entry.name);
            try {
              const stat = await fsp.stat(fullPath);
              if (stat.size > 0) {
                candidates.push({
                  source: 'downloads-dir',
                  path: fullPath,
                  version: readAsarPackageVersion(fullPath),
                  size: stat.size
                });
              }
            } catch (_) {}
          } else if (entry.isDirectory() && !entry.name.startsWith('.')) {
            // 兼容 releaseManager 创建的 downloads/<cacheId>/app.asar.ready 结构
            const subDir = path.join(downloadsDir, entry.name);
            const candidateNames = ['app.asar.ready', 'app.asar'];
            for (const candName of candidateNames) {
              const subFile = path.join(subDir, candName);
              if (fs.existsSync(subFile)) {
                try {
                  const stat = await fsp.stat(subFile);
                  if (stat.isFile() && stat.size > 0) {
                    candidates.push({
                      source: 'downloads-sub-dir',
                      path: subFile,
                      version: readAsarPackageVersion(subFile),
                      size: stat.size
                    });
                  }
                } catch (_) {}
              }
            }
          }
        }
      } catch (_) {}
    }
  }

  const normTarget = normalizeVersion(targetVersion);
  // 同版本原包也能读出版本号，不能让它遮住后面的汉化缓存。
  if (normTarget) {
    const exactMatch = candidates.find(c => normalizeVersion(c.version) === normTarget && isLocalizedAsar(c.path));
    if (exactMatch) {
      return { ...exactMatch, isMatch: true };
    }
  }

  // 保留版本不可读和版本不匹配的诊断，跳过能识别为原版的归档。
  const primary = candidates.find(c => !c.version || isLocalizedAsar(c.path));
  return primary ? { ...primary, isMatch: false } : null;
}

/**
 * 诊断客户端当前状态（复用 src/backup-utils.js 统一发现 app.asar.bak 与 app.asar.backup-*）
 */
async function checkClientStatus({ appDir, getResourcesDir } = {}) {
  if (!appDir) {
    throw new Error('appDir 参数必填');
  }
  const resDirFn = getResourcesDir || (dir => path.join(dir, 'resources'));
  const resourcesDir = path.resolve(resDirFn(appDir));
  const asarPath = path.join(resourcesDir, 'app.asar');
  const defaultBackupPath = path.join(resourcesDir, 'app.asar.bak');

  const isInstalled = fs.existsSync(asarPath);
  if (!isInstalled) {
    return {
      isInstalled: false,
      appDir,
      resourcesDir,
      asarPath,
      appVersion: null,
      isLocalized: false,
      hasBackup: false,
      staleBackups: [],
      isUpdateOverwritten: false
    };
  }

  const appVersion = readAsarPackageVersion(asarPath);
  const isLocalized = isLocalizedAsar(asarPath);
  const backupLookup = findValidOfficialBackup({
    resourcesDir,
    targetVersion: appVersion,
    isLocalizedAsar
  });
  const hasBackup = Boolean(backupLookup.match);
  const backupPath = backupLookup.match ? backupLookup.match.path : defaultBackupPath;
  // 当程序已安装但未汉化时，说明是官方原版安装或官方更新覆盖
  const isUpdateOverwritten = !isLocalized;

  return {
    isInstalled: true,
    appDir,
    resourcesDir,
    asarPath,
    backupPath,
    appVersion,
    isLocalized,
    hasBackup,
    staleBackups: backupLookup.staleBackups,
    isUpdateOverwritten
  };
}

/**
 * 执行自动恢复与安全安装
 */
async function executeAutoRestore({
  appDir,
  getResourcesDir,
  workspaceDir,
  releaseManager,
  isAppRunning,
  stopProcesses,
  forceStop = true,
  candidatePatch = null,
  stopTimeoutMs = 3000,
  fetchRemote = false,
  maxRemotePages = 3,
  ignoreWriteLock = false
} = {}) {
  const wsDir = workspaceDir || path.resolve(__dirname);
  const status = await checkClientStatus({ appDir, getResourcesDir });

  if (!status.isInstalled) {
    return {
      success: false,
      code: 'NOT_INSTALLED',
      message: `未在目标目录找到 Antigravity 程序：${appDir}`
    };
  }

  if (status.isLocalized) {
    return {
      success: true,
      code: 'ALREADY_LOCALIZED',
      appVersion: status.appVersion,
      message: `当前客户端 (v${status.appVersion || '未知'}) 已处于汉化状态，无需重复安装。`
    };
  }

  // 寻找或使用指定的本地补丁包
  let patch = candidatePatch || await findAvailablePatch({
    workspaceDir: wsDir,
    targetVersion: status.appVersion,
    releaseManager
  });

  const appNorm = normalizeVersion(status.appVersion);
  // 候选元数据和缓存标签可能过期，写入前以实际归档中的版本为准。
  let patchVersion = patch ? readAsarPackageVersion(patch.path) : null;
  let patchNorm = normalizeVersion(patchVersion);

  // 仅在显式开启 fetchRemote 且本地未命中严格匹配版本时，通过 releaseManager 安全拉取云端匹配 Release
  let fetchedFromRemote = false;
  let remoteTag = null;
  let remoteAttempted = false;
  let remoteStatus = null;
  let remoteError = '';

  if (fetchRemote && !candidatePatch && appNorm && (!patch || patchNorm !== appNorm)) {
    remoteAttempted = true;
    if (!releaseManager || typeof releaseManager.fetchReleaseForVersion !== 'function') {
      remoteStatus = 'FETCH_FAILED';
      remoteError = '未提供可用的云端发布管理器';
    } else {
      try {
        const fetched = await releaseManager.fetchReleaseForVersion(status.appVersion, {
          maxPages: maxRemotePages,
          ignoreWriteLock: Boolean(ignoreWriteLock)
        });
        if (fetched && fetched.downloaded && fetched.path) {
          fetchedFromRemote = true;
          remoteTag = fetched.tag || null;
          remoteStatus = 'DOWNLOADED';
          patch = {
            source: 'download-cache',
            cacheId: fetched.cacheId,
            tag: fetched.tag,
            path: fetched.path,
            size: fetched.size,
            sha256: fetched.sha256
          };
          patchVersion = readAsarPackageVersion(patch.path);
          patchNorm = normalizeVersion(patchVersion);
        } else if (fetched && fetched.reason === 'REMOTE_NOT_FOUND') {
          remoteStatus = 'NOT_FOUND';
        } else {
          remoteStatus = 'FETCH_FAILED';
          remoteError = (fetched && fetched.error) || '云端拉取匹配补丁失败';
        }
      } catch (err) {
        remoteStatus = 'FETCH_FAILED';
        remoteError = err && err.message ? err.message : String(err);
      }
    }
  }

  if (!patch) {
    if (remoteAttempted && remoteStatus === 'NOT_FOUND') {
      return {
        success: false,
        code: 'VERSION_MISMATCH',
        appVersion: status.appVersion,
        patchVersion: null,
        remoteAttempted: true,
        remoteStatus,
        message: `[安全拦截] 本地未找到可用补丁，且云端 GitHub Releases 暂未发布适配 v${status.appVersion} 的汉化包。为防止跨版本覆盖导致异常，已安全拦截。`
      };
    }
    if (remoteAttempted && remoteStatus === 'FETCH_FAILED') {
      return {
        success: false,
        code: 'REMOTE_FETCH_FAILED',
        appVersion: status.appVersion,
        patchVersion: null,
        remoteAttempted: true,
        remoteStatus,
        remoteError,
        message: `[安全拦截] 本地未找到可用补丁，且云端拉取适配 v${status.appVersion} 的汉化包失败（${remoteError}），已安全拦截。`
      };
    }
    return {
      success: false,
      code: 'NO_PATCH_FOUND',
      appVersion: status.appVersion,
      message: '本地未找到可用的汉化补丁包 (app.asar.ready 或 downloads 缓存)，请启动控制中心下载。'
    };
  }

  if (!appNorm || !patchNorm) {
    if (fetchedFromRemote && appNorm && !patchNorm) {
      return {
        success: false,
        code: 'REMOTE_FETCH_FAILED',
        appVersion: status.appVersion,
        patchVersion: null,
        patchPath: patch.path,
        remoteAttempted: true,
        remoteStatus: 'VERIFY_FAILED',
        remoteError: '下载的云端汉化包无法读取有效版本号',
        message: `[安全拦截] 从云端 Release (${remoteTag || '未知'}) 拉取的汉化包无法读取有效版本号，已阻止覆盖。`
      };
    }
    return {
      success: false,
      code: 'VERSION_UNKNOWN',
      appVersion: status.appVersion,
      patchVersion,
      patchPath: patch.path,
      message: '[安全拦截] 无法读取客户端或汉化包版本，已阻止覆盖。请确认客户端和同版本汉化包完整后重试。'
    };
  }

  // 核心安全拦截：版本兼容性校验
  // 仅允许已确认版本相同的客户端与补丁，避免覆盖官方更新。
  if (appNorm !== patchNorm) {
    let message = `[安全拦截] 客户端已由官方更新为 v${status.appVersion}，但本地补丁版本为 v${patchVersion}。为防止界面崩溃或白屏，已阻止覆盖。请通过控制中心下载对应 v${status.appVersion} 的汉化包。`;
    if (fetchedFromRemote) {
      message = `[安全拦截] 云端 Release (${remoteTag || '未知'}) 归档内实际版本为 v${patchVersion}，与当前客户端 v${status.appVersion} 不一致。为防止界面崩溃或白屏，已阻止覆盖。`;
    } else if (remoteAttempted && remoteStatus === 'NOT_FOUND') {
      message = `[安全拦截] 客户端已由官方更新为 v${status.appVersion}，本地补丁版本为 v${patchVersion}，且云端 GitHub Releases 暂未发布适配 v${status.appVersion} 的汉化包。为防止界面崩溃或白屏，已阻止覆盖。`;
    } else if (remoteAttempted && remoteStatus === 'FETCH_FAILED') {
      message = `[安全拦截] 客户端已由官方更新为 v${status.appVersion}，本地补丁版本为 v${patchVersion}，且云端拉取失败（${remoteError}）。为防止界面崩溃或白屏，已阻止覆盖。`;
    }
    return {
      success: false,
      code: 'VERSION_MISMATCH',
      appVersion: status.appVersion,
      patchVersion,
      patchPath: patch.path,
      ...(remoteAttempted ? { remoteAttempted: true, remoteStatus, ...(remoteError ? { remoteError } : {}) } : {}),
      message
    };
  }

  // 指定的补丁和云端下载不经过本地候选筛选，停进程前统一核实。
  if (!isLocalizedAsar(patch.path)) {
    const reason = '补丁包中未检测到汉化标记';
    return {
      success: false,
      code: fetchedFromRemote ? 'REMOTE_FETCH_FAILED' : 'INSTALL_FAILED',
      appVersion: status.appVersion,
      patchVersion,
      patchPath: patch.path,
      ...(fetchedFromRemote ? { remoteAttempted: true, remoteStatus: 'VERIFY_FAILED', remoteError: reason } : {}),
      message: `[安全拦截] ${reason}，已阻止覆盖。请确认使用的是同版本汉化包。`
    };
  }

  // 检查并关闭运行中进程（Fail-closed：进程检测异常时严禁当作未运行强行覆盖 [H-10]）
  if (typeof isAppRunning === 'function') {
    let running = false;
    try {
      running = Boolean(await isAppRunning());
    } catch (err) {
      return {
        success: false,
        code: 'PROCESS_CHECK_FAILED',
        message: `无法确认 Antigravity 进程状态，已安全中止覆盖: ${err && err.message ? err.message : String(err)}`
      };
    }

    if (running) {
      if (!forceStop) {
        return {
          success: false,
          code: 'APP_RUNNING',
          message: 'Antigravity 正在运行中，请退出客户端后再执行恢复。'
        };
      }
      if (typeof stopProcesses !== 'function') {
        return {
          success: false,
          code: 'APP_RUNNING',
          message: 'Antigravity 正在运行中，请退出客户端后再执行恢复。'
        };
      }
      try {
        await stopProcesses();
      } catch (_) {}
      const deadline = Date.now() + stopTimeoutMs;
      while (Date.now() < deadline) {
        let stillRunning;
        try {
          stillRunning = Boolean(await isAppRunning());
        } catch (err) {
          return {
            success: false,
            code: 'PROCESS_CHECK_FAILED',
            message: `无法确认 Antigravity 进程状态，已安全中止覆盖: ${err && err.message ? err.message : String(err)}`
          };
        }
        if (!stillRunning) break;
        await new Promise(r => setTimeout(r, 100));
      }
      let finalRunning;
      try {
        finalRunning = Boolean(await isAppRunning());
      } catch (err) {
        return {
          success: false,
          code: 'PROCESS_CHECK_FAILED',
          message: `无法确认 Antigravity 进程状态，已安全中止覆盖: ${err && err.message ? err.message : String(err)}`
        };
      }
      if (finalRunning) {
        return {
          success: false,
          code: 'APP_RUNNING',
          message: '未能成功退出 Antigravity 客户端，文件仍在被占用，请先手动退出后再执行恢复。'
        };
      }
    }
  }

  // 安全检查：拒绝符号链接/目录联接（直接 lstat，杜绝悬空符号链接绕过）
  async function assertNotLink(targetPath, label) {
    try {
      const st = await fsp.lstat(targetPath);
      if (st.isSymbolicLink()) {
        throw new Error(`${label}不允许使用符号链接或目录联接: ${targetPath}`);
      }
      return st;
    } catch (err) {
      if (err && err.code === 'ENOENT') return null;
      throw err;
    }
  }

  // 执行安全备份与原子安装（若补丁来自 download-cache，通过 releaseManager.withCachedFile 协同加锁并强制 SHA-256 校验）
  const asarPath = status.asarPath;
  const resourcesDir = status.resourcesDir;
  const standardBackup = path.join(resourcesDir, 'app.asar.bak');

  const performBackupAndInstall = async (sourcePatchPath, expectedSha256) => {
    try {
      await assertNotLink(appDir, '安装目录');
      await assertNotLink(resourcesDir, 'Resources 目录');
      await assertNotLink(asarPath, 'app.asar');
      await assertNotLink(standardBackup, 'app.asar.bak');
      await assertNotLink(sourcePatchPath, '汉化补丁文件');
    } catch (err) {
      return {
        success: false,
        code: 'BACKUP_FAILED',
        message: `安全路径校验失败: ${err.message}`
      };
    }

    let createdBackupPath = null;
    try {
      const backupStat = await assertNotLink(standardBackup, 'app.asar.bak');
      const backupExists = Boolean(backupStat);
      const backupLocalized = backupExists && isLocalizedAsar(standardBackup);
      const backupVersion = backupExists ? readAsarPackageVersion(standardBackup) : null;
      const backupInvalid = backupExists && (!backupStat.isFile() || backupStat.size === 0 || !backupVersion);
      const isDifferentVersion = backupExists && status.appVersion && backupVersion &&
        (normalizeVersion(status.appVersion) !== normalizeVersion(backupVersion));

      // 如果备份不存在、0 字节/损坏无法读取版本、已被汉化污染、或备份版本与当前官方原版不一致
      if (!backupExists || backupLocalized || backupInvalid || isDifferentVersion) {
        if (backupExists && !backupLocalized && !backupInvalid) {
          const safeVer = String(backupVersion || 'old')
            .replace(/[^A-Za-z0-9._-]/g, '_')
            .replace(/\.{2,}/g, '_')
            .replace(/^[._]+|[._]+$/g, '')
            .slice(0, 48) || 'old';
          const archivedName = `app.asar.bak.${safeVer}.${Date.now().toString().slice(-6)}`;
          try {
            await fsp.copyFile(standardBackup, path.join(resourcesDir, archivedName), fs.constants.COPYFILE_EXCL);
          } catch (_) {}
        }
        const bakStage = path.join(resourcesDir, `.app.asar.bak-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.stage`);
        try {
          await fsp.copyFile(asarPath, bakStage, fs.constants.COPYFILE_EXCL);
          if (await hashFile(asarPath) !== await hashFile(bakStage)) {
            throw new Error('备份暂存写入校验失败，SHA256 不一致');
          }
          await fsp.rename(bakStage, standardBackup);
        } catch (bakErr) {
          try { await fsp.unlink(bakStage); } catch (_) {}
          throw bakErr;
        }
        createdBackupPath = standardBackup;
      }
    } catch (err) {
      // 备份若失败，不强行写目标
      return {
        success: false,
        code: 'BACKUP_FAILED',
        message: `创建安全原版备份失败: ${err.message}`
      };
    }

    // 原子安装补丁
    const token = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const stagePath = path.join(resourcesDir, `.app.asar.restore-${token}.stage`);
    try {
      // 1. 以 COPYFILE_EXCL 复制到同目录暂存文件，杜绝预设软链替换
      await fsp.copyFile(sourcePatchPath, stagePath, fs.constants.COPYFILE_EXCL);
      // 2. 哈希比对确认复制完整性，并强校验下载缓存声明的期望 SHA-256
      const patchHash = await hashFile(sourcePatchPath);
      const stageHash = await hashFile(stagePath);
      if (patchHash !== stageHash) {
        throw new Error('汉化包暂存写入校验失败，SHA256 不一致');
      }
      if (expectedSha256 && stageHash !== String(expectedSha256).toLowerCase()) {
        throw new Error('汉化包 SHA256 校验失败，缓存文件可能已损坏或被篡改');
      }
      // 等待进程退出和复制期间文件可能变化，提交前再次核对实际版本。
      if (normalizeVersion(readAsarPackageVersion(stagePath)) !== appNorm ||
          normalizeVersion(readAsarPackageVersion(asarPath)) !== appNorm) {
        throw new Error('客户端或暂存汉化包版本已变化，已阻止覆盖，请重新检查后重试');
      }
      if (!isLocalizedAsar(stagePath)) {
        throw new Error('暂存补丁包中未检测到汉化标记，已阻止覆盖');
      }
      // 3. 原子重命名覆盖目标
      await fsp.rename(stagePath, asarPath);

      return {
        success: true,
        code: 'RESTORED',
        appVersion: status.appVersion,
        patchVersion,
        patchPath: sourcePatchPath,
        backupPath: createdBackupPath || standardBackup,
        ...(fetchedFromRemote ? { fetchedFromRemote: true, releaseTag: remoteTag } : {}),
        message: fetchedFromRemote
          ? `汉化补丁 (v${patchVersion}，已从云端 Release ${remoteTag} 拉取并校验) 已成功安全恢复！`
          : `汉化补丁 (v${patchVersion}) 已成功安全恢复！`
      };
    } catch (err) {
      // 清理暂存文件
      try {
        await fsp.unlink(stagePath);
      } catch (_) {}
      return {
        success: false,
        code: 'INSTALL_FAILED',
        message: `覆盖汉化补丁失败: ${err.message}`
      };
    }
  };

  if (patch.source === 'download-cache' && patch.cacheId && releaseManager && typeof releaseManager.withCachedFile === 'function') {
    try {
      return await releaseManager.withCachedFile(patch.cacheId, async (verifiedCache) => {
        return performBackupAndInstall(verifiedCache.path, verifiedCache.sha256 || patch.sha256);
      });
    } catch (err) {
      return {
        success: false,
        code: 'INSTALL_FAILED',
        message: `缓存校验或加锁失败: ${err.message}`
      };
    }
  }

  return performBackupAndInstall(patch.path, patch.sha256);
}

module.exports = {
  isLocalizedAsar,
  hashFile,
  normalizeVersion,
  findAvailablePatch,
  checkClientStatus,
  executeAutoRestore
};
