/**
 * 内置模块独立配置存储：atomstudy / svg-motion 并入创意工作坊后，
 * 各自保留独立配置分区与独立文件，互不污染、重启保留。
 * 路径：~/.dsh/creative-orchestrator/modules/<module>/config.json
 * （可用 DSH_MODULE_CONFIG_ROOT 覆盖根目录，测试用。）
 *
 * 并发与恢复：
 * - mkdir lock：跨进程互斥，revision 检查与写入处于同一临界区。
 * - 临时文件 + rename：主配置原子替换。
 * - .bak：保留上一份有效主配置。
 * - 主文件损坏时，优先恢复 .bak；两者都不可用才回退 defaults。
 */
import { randomBytes } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const LOCK_TIMEOUT_MS = 15_000
const LOCK_STALE_MS = 30_000
const LOCK_POLL_MS = 20

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err?.code === 'EPERM'
  }
}

export function moduleConfigPath(
  moduleName,
  root = process.env.DSH_MODULE_CONFIG_ROOT || join(homedir(), '.dsh', 'creative-orchestrator', 'modules'),
) {
  return join(root, moduleName, 'config.json')
}

export function createModuleConfigStore(moduleName, defaults = {}, root) {
  const file = moduleConfigPath(moduleName, root)
  const backupFile = `${file}.bak`
  const lockDir = `${file}.lock`
  let revision = 0

  const warn = (...args) => {
    console.warn(`[module-config-store:${moduleName}]`, ...args)
  }

  const backupCorruptFile = (source, err) => {
    try {
      if (!existsSync(source)) return
      const backup = `${file}.corrupt-${Date.now()}-${randomBytes(4).toString('hex')}`
      copyFileSync(source, backup)
      warn(`invalid config backed up to ${backup}:`, err?.message || err)
    } catch (backupErr) {
      warn('invalid config backup failed:', err?.message || err, backupErr?.message || backupErr)
    }
  }

  const parseFile = (source) => {
    const raw = readFileSync(source, 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('config root must be an object')
    }

    const nextRevision = Number.isInteger(parsed.__revision) && parsed.__revision >= 0
      ? parsed.__revision
      : 0
    const { __revision, ...value } = parsed
    return { value: { ...defaults, ...value }, revision: nextRevision }
  }

  // 仅原子替换主文件，不触碰 .bak；损坏恢复时使用。
  const replaceMainAtomic = (value, nextRevision) => {
    mkdirSync(dirname(file), { recursive: true })
    const tmp = `${file}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`
    try {
      writeFileSync(
        tmp,
        JSON.stringify({ ...value, __revision: nextRevision }, null, 2) + '\n',
        { encoding: 'utf8', mode: 0o600 },
      )
      renameSync(tmp, file)
    } catch (err) {
      try { if (existsSync(tmp)) unlinkSync(tmp) } catch { /* best-effort cleanup */ }
      throw err
    }
  }

  const writeAtomic = (value, nextRevision) => {
    mkdirSync(dirname(file), { recursive: true })

    const tmp = `${file}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`
    const backupTmp = `${backupFile}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`

    try {
      const serialized = JSON.stringify({ ...value, __revision: nextRevision }, null, 2) + '\n'

      // 先完整写好新主文件临时文件。
      writeFileSync(tmp, serialized, { encoding: 'utf8', mode: 0o600 })

      // 当前主文件存在且有效时，先原子更新上一份有效值。
      if (existsSync(file)) {
        let currentMainIsValid = true
        try {
          parseFile(file)
        } catch (err) {
          currentMainIsValid = false
          backupCorruptFile(file, err)
        }

        if (currentMainIsValid) {
          copyFileSync(file, backupTmp)
          renameSync(backupTmp, backupFile)
        }
      }

      // 最后才替换主文件；rename 前主文件仍是旧版本。
      renameSync(tmp, file)
    } catch (err) {
      try { if (existsSync(tmp)) unlinkSync(tmp) } catch { /* best-effort cleanup */ }
      try { if (existsSync(backupTmp)) unlinkSync(backupTmp) } catch { /* best-effort cleanup */ }
      throw err
    }

    revision = nextRevision
    return nextRevision
  }

  const acquireLock = () => {
    mkdirSync(dirname(file), { recursive: true })
    const token = randomBytes(16).toString('hex')
    const startedAt = Date.now()

    while (true) {
      try {
        mkdirSync(lockDir)
        try {
          writeFileSync(
            join(lockDir, 'owner.json'),
            JSON.stringify({ pid: process.pid, token, createdAt: Date.now() }),
            { encoding: 'utf8', flag: 'wx', mode: 0o600 },
          )
        } catch (err) {
          // owner 文件创建失败时撤销刚创建的锁目录。
          try { rmSync(lockDir, { recursive: true, force: true }) } catch { /* ignore */ }
          throw err
        }
        return { token }
      } catch (err) {
        if (err?.code !== 'EEXIST') throw err
      }

      // 锁存在：只回收已确认失去持有进程的过期锁。
      try {
        const lockStat = statSync(lockDir)
        const age = Date.now() - lockStat.mtimeMs
        let owner = null

        try {
          owner = JSON.parse(readFileSync(join(lockDir, 'owner.json'), 'utf8'))
        } catch {
          // 创建锁目录后、写 owner 前进程崩溃的情况。
        }

        const ownerMissingOrInvalid = !Number.isInteger(owner?.pid) || owner.pid <= 0
        const ownerDead = owner && !isProcessAlive(owner.pid)
        const abandoned = (ownerDead || ownerMissingOrInvalid) && age > LOCK_STALE_MS

        if (abandoned) {
          // rename 是回收锁的竞争点；多个回收者最多只有一个成功。
          const staleDir = `${lockDir}.stale-${process.pid}-${randomBytes(5).toString('hex')}`
          try {
            renameSync(lockDir, staleDir)
            rmSync(staleDir, { recursive: true, force: true })
          } catch (err) {
            if (!['ENOENT', 'EEXIST', 'ENOTEMPTY'].includes(err?.code)) throw err
          }
          continue
        }
      } catch (err) {
        if (err?.code === 'ENOENT') continue
        throw err
      }

      if (Date.now() - startedAt >= LOCK_TIMEOUT_MS) {
        const err = new Error(`config lock timeout after ${LOCK_TIMEOUT_MS}ms`)
        err.code = 'lock-timeout'
        throw err
      }
      sleepSync(LOCK_POLL_MS)
    }
  }

  const releaseLock = (lock) => {
    try {
      const owner = JSON.parse(readFileSync(join(lockDir, 'owner.json'), 'utf8'))
      if (owner?.token !== lock.token || owner?.pid !== process.pid) return

      // 先原子移走自己持有的锁，再清理；不会直接递归删除共享锁路径。
      const releasedDir = `${lockDir}.released-${process.pid}-${lock.token}`
      renameSync(lockDir, releasedDir)
      rmSync(releasedDir, { recursive: true, force: true })
    } catch (err) {
      if (err?.code !== 'ENOENT') warn('lock release failed:', err?.message || err)
    }
  }

  const withLock = (fn) => {
    const lock = acquireLock()
    try {
      return fn()
    } finally {
      releaseLock(lock)
    }
  }

  const readState = () => {
    if (!existsSync(file)) {
      // 主文件缺失时，也尝试从上一份有效值恢复。
      if (existsSync(backupFile)) {
        try {
          const recovered = parseFile(backupFile)
          replaceMainAtomic(recovered.value, recovered.revision)
          revision = recovered.revision
          warn('main config missing; restored from backup')
          return recovered
        } catch (err) {
          backupCorruptFile(backupFile, err)
        }
      }
      return { value: { ...defaults }, revision }
    }

    try {
      const current = parseFile(file)
      revision = current.revision
      return current
    } catch (mainErr) {
      backupCorruptFile(file, mainErr)

      if (existsSync(backupFile)) {
        try {
          const recovered = parseFile(backupFile)
          replaceMainAtomic(recovered.value, recovered.revision)
          revision = recovered.revision
          warn('corrupt main config restored from backup')
          return recovered
        } catch (backupErr) {
          backupCorruptFile(backupFile, backupErr)
          warn('backup is also invalid; falling back to defaults')
        }
      } else {
        warn('no backup available; falling back to defaults')
      }

      revision = 0
      return { value: { ...defaults }, revision }
    }
  }

  return {
    file,

    describe: () => withLock(() => {
      const current = readState()
      return {
        ns: `creative-orchestrator/modules/${moduleName}`,
        value: current.value,
        revision: current.revision,
        writable: true,
      }
    }),

    mutate: (patch, expectedRevision) => withLock(() => {
      const current = readState()

      if (
        expectedRevision !== undefined
        && expectedRevision !== null
        && Number.isInteger(expectedRevision)
        && expectedRevision !== current.revision
      ) {
        const err = new Error(`revision conflict: expected ${expectedRevision}, got ${current.revision}`)
        err.code = 'revision-conflict'
        err.expectedRevision = expectedRevision
        err.actualRevision = current.revision
        throw err
      }

      const next = {
        ...current.value,
        ...(patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {}),
      }
      const nextRevision = current.revision + 1
      const rev = writeAtomic(next, nextRevision)

      return {
        ns: `creative-orchestrator/modules/${moduleName}`,
        value: next,
        revision: rev,
        writable: true,
      }
    }),
  }
}
