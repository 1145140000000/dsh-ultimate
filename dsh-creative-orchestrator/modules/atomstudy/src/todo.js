/**
 * atomstudy · 待办队列（todo.js）
 *
 * 持久化 JSON 队列，供 atomstudy 工具与 Web UI 共用。
 * 所有修改操作使用进程间目录锁，避免并发读改写丢失。
 *
 * @module dsh-atomstudy/todo
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'

const DATA_DIR = path.join(os.homedir(), '.dsh', 'atomstudy')
const TODO_FILE = path.join(DATA_DIR, 'todo.json')
const LOCK_DIR = `${TODO_FILE}.lock`

const SCHEMA_VERSION = 1
const LOCK_TIMEOUT_MS = 10000
const LOCK_RETRY_MS = 25
const STALE_LOCK_GRACE_MS = 5000
const BACKUP_PREFIX = 'todo.corrupt-'

function sleepSync(ms) {
  const cell = new Int32Array(new SharedArrayBuffer(4))
  Atomics.wait(cell, 0, 0, ms)
}

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 })

  const st = fs.lstatSync(DATA_DIR)
  if (!st.isDirectory() || st.isSymbolicLink()) {
    throw new Error('refusing to use invalid atomstudy data directory')
  }

  try {
    fs.chmodSync(DATA_DIR, 0o700)
  } catch {}
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false

  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

function readLockOwner(lockPath = LOCK_DIR) {
  try {
    const ownerPath = path.join(lockPath, 'owner.json')
    const raw = fs.readFileSync(ownerPath, 'utf8')
    const owner = JSON.parse(raw)

    if (
      !owner ||
      !Number.isInteger(owner.pid) ||
      typeof owner.token !== 'string' ||
      !owner.token ||
      !Number.isFinite(owner.createdAt)
    ) {
      return null
    }

    return owner
  } catch {
    return null
  }
}

function lockIsStale(owner, lockStat) {
  const age = Date.now() - lockStat.mtimeMs

  if (!owner) {
    return age >= STALE_LOCK_GRACE_MS
  }

  if (Date.now() - owner.createdAt < STALE_LOCK_GRACE_MS) {
    return false
  }

  return !isProcessAlive(owner.pid)
}
function tryReclaimStaleLock() {
  let lockStat

  try {
    lockStat = fs.lstatSync(LOCK_DIR)
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }

  if (!lockStat.isDirectory() || lockStat.isSymbolicLink()) {
    return false
  }

  const observedOwner = readLockOwner()
  if (!lockIsStale(observedOwner, lockStat)) return false

  const quarantine = `${LOCK_DIR}.stale-${process.pid}-${randomUUID()}`

  try {
    fs.renameSync(LOCK_DIR, quarantine)
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'EEXIST') {
      return false
    }
    throw error
  }

  let removed = false

  try {
    const quarantinedOwner = readLockOwner(quarantine)

    // rename 之后再次核对 owner，避免把检查前后变化的锁当成旧锁。
    const sameOwner =
      (!observedOwner && !quarantinedOwner) ||
      (
        observedOwner &&
        quarantinedOwner &&
        observedOwner.token === quarantinedOwner.token &&
        observedOwner.pid === quarantinedOwner.pid
      )

    const stillDead =
      !quarantinedOwner ||
      !isProcessAlive(quarantinedOwner.pid)

    if (sameOwner && stillDead) {
      fs.rmSync(quarantine, { recursive: true, force: true })
      removed = true
    } else {
      // 隔离后发现 owner 不匹配或仍存活，尽量恢复原锁目录。
      try {
        if (!fs.existsSync(LOCK_DIR)) {
          fs.renameSync(quarantine, LOCK_DIR)
        }
      } catch {}
    }
  } catch {
    // 隔离目录保留，不能因清理失败而删除正式路径上的锁。
  }

  return removed
}

function acquireQueueLock() {
  ensureDataDir()

  const deadline = Date.now() + LOCK_TIMEOUT_MS
  const token = randomUUID()

  while (Date.now() < deadline) {
    try {
      fs.mkdirSync(LOCK_DIR, { mode: 0o700 })

      const owner = {
        pid: process.pid,
        token,
        createdAt: Date.now(),
      }

      fs.writeFileSync(
        path.join(LOCK_DIR, 'owner.json'),
        `${JSON.stringify(owner)}\n`,
        { encoding: 'utf8', flag: 'wx', mode: 0o600 }
      )

      return token
    } catch (error) {
      if (error?.code !== 'EEXIST') {
        try {
          const owner = readLockOwner()
          if (owner?.token === token) {
            fs.rmSync(LOCK_DIR, { recursive: true, force: true })
          }
        } catch {}
        throw error
      }
    }

    try {
      tryReclaimStaleLock()
    } catch {}

    sleepSync(LOCK_RETRY_MS)
  }

  const error = new Error('todo queue lock timeout')
  error.code = 'TODO_QUEUE_LOCK_TIMEOUT'
  throw error
}

function releaseQueueLock(token) {
  if (!token) return

  const quarantine =
    `${LOCK_DIR}.release-${process.pid}-${randomUUID()}`

  try {
    fs.renameSync(LOCK_DIR, quarantine)
  } catch {
    return
  }

  const owner = readLockOwner(quarantine)

  if (owner?.token === token) {
    try {
      fs.rmSync(quarantine, { recursive: true, force: true })
    } catch {}
    return
  }

  // 如果隔离到的不是自己的锁，不能删除它。
  // 正式锁路径为空时尝试恢复。
  try {
    if (!fs.existsSync(LOCK_DIR)) {
      fs.renameSync(quarantine, LOCK_DIR)
    }
  } catch {}
}

function withQueueLock(fn) {
  const token = acquireQueueLock()

  try {
    return fn()
  } finally {
    releaseQueueLock(token)
  }
}
function emptyQueue() {
  return {
    version: SCHEMA_VERSION,
    updatedAt: null,
    items: [],
  }
}

function backupCorruptQueue(raw) {
  ensureDataDir()

  const digest = createHash('sha256')
    .update(raw)
    .digest('hex')
    .slice(0, 20)

  const backupPath = path.join(
    DATA_DIR,
    `${BACKUP_PREFIX}${digest}.json`
  )

  try {
    fs.writeFileSync(
      backupPath,
      raw,
      { encoding: 'utf8', flag: 'wx', mode: 0o600 }
    )
  } catch (error) {
    // 相同损坏内容已经备份过，不重复生成副本。
    if (error?.code !== 'EEXIST') throw error
  }

  return backupPath
}

function corruptQueueError(reason, backupPath) {
  const error = new Error(
    `todo queue is corrupt (${reason}); backup: ${backupPath}`
  )
  error.code = 'TODO_QUEUE_CORRUPT'
  error.backupPath = backupPath
  return error
}

function readQueue() {
  let raw

  try {
    const st = fs.lstatSync(TODO_FILE)

    if (!st.isFile() || st.isSymbolicLink()) {
      throw new Error('todo.json is not a regular file')
    }

    raw = fs.readFileSync(TODO_FILE, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return emptyQueue()
    throw error
  }

  let parsed

  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    const backupPath = backupCorruptQueue(raw)
    throw corruptQueueError(error.message, backupPath)
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !Array.isArray(parsed.items)
  ) {
    const backupPath = backupCorruptQueue(raw)
    throw corruptQueueError('invalid queue shape', backupPath)
  }

  return {
    version: Number.isInteger(parsed.version)
      ? parsed.version
      : SCHEMA_VERSION,
    updatedAt:
      typeof parsed.updatedAt === 'string'
        ? parsed.updatedAt
        : null,
    items: parsed.items,
  }
}

function writeQueue(queue) {
  ensureDataDir()

  try {
    const st = fs.lstatSync(TODO_FILE)
    if (!st.isFile() || st.isSymbolicLink()) {
      throw new Error('refusing to overwrite non-regular todo.json')
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }

  const payload = {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    items: queue.items,
  }

  const tmp = `${TODO_FILE}.tmp-${process.pid}-${randomUUID()}`

  try {
    fs.writeFileSync(
      tmp,
      `${JSON.stringify(payload, null, 2)}\n`,
      { encoding: 'utf8', flag: 'wx', mode: 0o600 }
    )

    fs.renameSync(tmp, TODO_FILE)

    try {
      fs.chmodSync(TODO_FILE, 0o600)
    } catch {}
  } catch (error) {
    try {
      fs.rmSync(tmp, { force: true })
    } catch {}

    throw error
  }

  return payload
}

function makeId(existing) {
  const base = `td_${Date.now().toString(36)}`
  let id = base
  let n = 1

  while (existing.some(item => item?.id === id)) {
    id = `${base}_${n}`
    n += 1
  }

  return id
}

function findItem(items, key) {
  if (typeof key !== 'string' || !key) {
    return { index: -1, item: null }
  }

  let index = items.findIndex(item => item && item.id === key)
  if (index >= 0) return { index, item: items[index] }

  index = items.findIndex(
    item => item && typeof item.text === 'string' && item.text === key
  )
  if (index >= 0) return { index, item: items[index] }

  index = items.findIndex(
    item =>
      item &&
      typeof item.text === 'string' &&
      item.text.startsWith(key)
  )

  return index >= 0
    ? { index, item: items[index] }
    : { index: -1, item: null }
}

function getInputFields(input) {
  const text =
    typeof input === 'string'
      ? input
      : input && typeof input.text === 'string'
        ? input.text
        : ''

  return {
    text,
    dim:
      input && typeof input === 'object' && typeof input.dim === 'string'
        ? input.dim
        : null,
    source:
      input && typeof input === 'object' && typeof input.source === 'string'
        ? input.source
        : null,
  }
}
/**
 * 列出待办。
 * @param {{done?:boolean}} [opts]
 */
export function listTodos(opts = {}) {
  const queue = readQueue()

  const items =
    typeof opts.done === 'boolean'
      ? queue.items.filter(item => Boolean(item.done) === opts.done)
      : queue.items

  return {
    version: queue.version,
    updatedAt: queue.updatedAt,
    file: TODO_FILE,
    items,
  }
}

/**
 * 添加一条待办。
 * 未完成的同名条目不重复入队。
 */
export function addTodo(input) {
  const fields = getInputFields(input)

  if (!fields.text.trim()) {
    return { ok: false, item: null, error: 'text 为空' }
  }

  return withQueueLock(() => {
    const queue = readQueue()

    const duplicate = queue.items.find(
      item => item && item.text === fields.text && !item.done
    )

    if (duplicate) {
      return { ok: true, item: duplicate, duplicate: true }
    }

    const item = {
      id: makeId(queue.items),
      text: fields.text,
      dim: fields.dim,
      source: fields.source,
      createdAt: new Date().toISOString(),
      done: false,
    }

    queue.items.push(item)
    writeQueue(queue)

    return { ok: true, item }
  })
}

/**
 * 标记完成。
 */
export function doneTodo(key) {
  return withQueueLock(() => {
    const queue = readQueue()
    const { item } = findItem(queue.items, key)

    if (!item) {
      return { ok: false, error: `未找到待办：${key}` }
    }

    item.done = true
    item.doneAt = new Date().toISOString()

    writeQueue(queue)
    return { ok: true, item }
  })
}

/**
 * 删除一条。
 */
export function removeTodo(key) {
  return withQueueLock(() => {
    const queue = readQueue()
    const { index, item } = findItem(queue.items, key)

    if (index < 0) {
      return { ok: false, error: `未找到待办：${key}` }
    }

    queue.items.splice(index, 1)
    writeQueue(queue)

    return { ok: true, removed: item }
  })
}

/**
 * 清空待办。
 * onlyDone=true 时只删除已完成条目。
 */
export function clearTodos(opts = {}) {
  return withQueueLock(() => {
    const queue = readQueue()
    const before = queue.items.length

    queue.items =
      opts.onlyDone === true
        ? queue.items.filter(item => !item.done)
        : []

    writeQueue(queue)

    return {
      ok: true,
      cleared: before - queue.items.length,
    }
  })
}

/**
 * 批量写入。
 * 整个批次只读一次、只写一次，且在同一把锁内完成。
 */
export function addManyTodos(list) {
  if (!Array.isArray(list)) {
    return {
      ok: false,
      added: 0,
      skipped: 0,
      error: 'list 必须是数组',
    }
  }

  return withQueueLock(() => {
    const queue = readQueue()
    let added = 0
    let skipped = 0

    for (const entry of list) {
      const fields = getInputFields(entry)

      if (!fields.text.trim()) {
        skipped += 1
        continue
      }

      const duplicate = queue.items.some(
        item => item && item.text === fields.text && !item.done
      )

      if (duplicate) {
        skipped += 1
        continue
      }

      queue.items.push({
        id: makeId(queue.items),
        text: fields.text,
        dim: fields.dim,
        source: fields.source,
        createdAt: new Date().toISOString(),
        done: false,
      })

      added += 1
    }

    if (added > 0) writeQueue(queue)

    return { ok: true, added, skipped }
  })
}

/** 队列文件路径（给 Web UI / 设置页展示用）。 */
export const TODO_FILE_PATH = TODO_FILE
