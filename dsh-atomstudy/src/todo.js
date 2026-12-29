/**
 * atomstudy · 待办队列（todo.js）
 *
 * 职责：把「没处理完的事」落成一份可持续的 JSON 队列，供模型侧工具
 * （atomstudy_todo）与 web UI 共用。分析器算不出来的维度、需要视觉模型补参数
 * 的条目、需要人工复核的结论，都往这里写；补完即可删除。
 *
 * 存储：~/.dsh/atomstudy/todo.json（目录 0700，文件按需创建）
 * 结构：{ version, updatedAt, items: [{ id, text, dim, source, createdAt, done }] }
 *
 * 写盘策略：整体覆盖写临时文件再 rename，避免中途失败留下半个 JSON。
 *
 * @module dsh-atomstudy/todo
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** 数据目录（与模块契约一致：~/.dsh/atomstudy/）。 */
const DATA_DIR = path.join(os.homedir(), '.dsh', 'atomstudy')
/** 队列文件。 */
const TODO_FILE = path.join(DATA_DIR, 'todo.json')

const SCHEMA_VERSION = 1

/** 读队列；文件不存在/损坏一律当空队列，不抛。 */
function readQueue() {
  try {
    const raw = fs.readFileSync(TODO_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) throw new Error('bad shape')
    return { version: parsed.version || SCHEMA_VERSION, updatedAt: parsed.updatedAt || null, items: parsed.items }
  } catch {
    return { version: SCHEMA_VERSION, updatedAt: null, items: [] }
  }
}

/** 整体覆盖写队列：先写临时文件再 rename。 */
function writeQueue(queue) {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 })
  try {
    if (fs.lstatSync(TODO_FILE).isSymbolicLink()) {
      throw new Error('refusing to overwrite symlinked todo.json')
    }
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err
  }
  const payload = {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    items: queue.items,
  }
  const tmp = `${TODO_FILE}.tmp-${process.pid}-${Date.now()}`
  try {
    fs.writeFileSync(tmp, `${JSON.stringify(payload, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(tmp, TODO_FILE)
  } catch (err) {
    try { fs.rmSync(tmp, { force: true }) } catch {}
    throw err
  }
  return payload
}

/** 生成稳定 id：时间戳 + 计数器，避免同毫秒碰撞。 */
function makeId(existing) {
  const base = `td_${Date.now().toString(36)}`
  let id = base
  let n = 1
  while (existing.some((it) => it.id === id)) {
    id = `${base}_${n}`
    n += 1
  }
  return id
}

/** 按 id 或文本匹配一条；id 优先。 */
function findItem(items, key) {
  if (typeof key !== 'string' || !key) return { index: -1, item: null }
  let index = items.findIndex((it) => it && it.id === key)
  if (index >= 0) return { index, item: items[index] }
  index = items.findIndex((it) => it && typeof it.text === 'string' && it.text === key)
  if (index >= 0) return { index, item: items[index] }
  // 退一步：前缀匹配（UI 里可能只显示了截断文本）
  index = items.findIndex((it) => it && typeof it.text === 'string' && it.text.startsWith(key))
  return index >= 0 ? { index, item: items[index] } : { index: -1, item: null }
}

/**
 * 列出待办。
 * @param {{done?:boolean}} [opts] done 给了就按完成状态过滤
 * @returns {{version:number, updatedAt:string|null, file:string, items:object[]}}
 */
export function listTodos(opts = {}) {
  const q = readQueue()
  const items = typeof opts.done === 'boolean' ? q.items.filter((it) => Boolean(it.done) === opts.done) : q.items
  return { version: q.version, updatedAt: q.updatedAt, file: TODO_FILE, items }
}

/**
 * 加一条待办。重复文本（未完成的同名条目）不重复入队，直接返回既有条目。
 * @param {string|object} input 文本，或 {text, dim?, source?}
 * @returns {{ok:boolean, item:object|null, duplicate?:boolean, error?:string}}
 */
export function addTodo(input) {
  const text = typeof input === 'string' ? input : input && typeof input.text === 'string' ? input.text : ''
  if (!text.trim()) return { ok: false, item: null, error: 'text 为空' }

  const q = readQueue()
  const dup = q.items.find((it) => it && it.text === text && !it.done)
  if (dup) return { ok: true, item: dup, duplicate: true }

  const item = {
    id: makeId(q.items),
    text,
    dim: typeof input === 'object' && typeof input.dim === 'string' ? input.dim : null,
    source: typeof input === 'object' && typeof input.source === 'string' ? input.source : null,
    createdAt: new Date().toISOString(),
    done: false,
  }
  q.items.push(item)
  writeQueue(q)
  return { ok: true, item }
}

/**
 * 标记完成（不删除，保留完成痕迹；删除用 removeTodo）。
 * @param {string} key id 或文本
 * @returns {{ok:boolean, item?:object, error?:string}}
 */
export function doneTodo(key) {
  const q = readQueue()
  const { item } = findItem(q.items, key)
  if (!item) return { ok: false, error: `未找到待办：${key}` }
  item.done = true
  item.doneAt = new Date().toISOString()
  writeQueue(q)
  return { ok: true, item }
}

/**
 * 删除一条。
 * @param {string} key id 或文本
 * @returns {{ok:boolean, removed?:object, error?:string}}
 */
export function removeTodo(key) {
  const q = readQueue()
  const { index, item } = findItem(q.items, key)
  if (index < 0) return { ok: false, error: `未找到待办：${key}` }
  q.items.splice(index, 1)
  writeQueue(q)
  return { ok: true, removed: item }
}

/**
 * 清空（默认连已完成的一起清）。
 * @param {{onlyDone?:boolean}} [opts] onlyDone=true 时只清已完成
 * @returns {{ok:boolean, cleared:number}}
 */
export function clearTodos(opts = {}) {
  const q = readQueue()
  const before = q.items.length
  q.items = opts.onlyDone === true ? q.items.filter((it) => !it.done) : []
  writeQueue(q)
  return { ok: true, cleared: before - q.items.length }
}

/**
 * 批量写入（分析器产出 todo 时用）：已存在同名未完成条目不重复写。
 * @param {string[]|object[]} list
 * @returns {{ok:boolean, added:number, skipped:number}}
 */
export function addManyTodos(list) {
  if (!Array.isArray(list)) return { ok: false, added: 0, skipped: 0, error: 'list 必须是数组' }
  let added = 0
  let skipped = 0
  for (const entry of list) {
    const r = addTodo(entry)
    if (!r.ok) continue
    if (r.duplicate) skipped += 1
    else added += 1
  }
  return { ok: true, added, skipped }
}

/** 队列文件路径（给 web UI / 设置页展示用）。 */
export const TODO_FILE_PATH = TODO_FILE
