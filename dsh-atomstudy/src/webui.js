/**
 * atomstudy · 独立 web UI 路由（S2）
 *
 * 本模块只依赖 node:fs / node:path / node:url，不 import 插件内其它 src 模块：
 * 各子模块（todo / tunnel / credential / analyze）由 index.js 以 `deps` 注入，
 * 任一缺失都必须降级为 `{ok:false, code:'module-off'}` 而不是抛异常。
 *
 * 返回的数组可直接交给宿主 `connection.fetch.register(...)`：每项形如
 * `{ path, methods, requestBody, fetch(Request) -> Response }`，与
 * dsh-svg-motion/bridge.js 同一范式（用 Web 标准 Response，不碰 node:http res）。
 *
 * SSE 说明：`/events` 返回 ReadableStream，connection 的 http-bridge 会逐块
 * `for await (const chunk of response.body)` 写给 socket，故是真流式，不是缓冲。
 *
 * @module dsh-atomstudy/webui
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** 路由前缀（契约固定）。 */
export const WEBUI_PREFIX = '/api/dsh-atomstudy'

/** patch 行 id；命名空间可能带 `include:` 前缀，故按后缀匹配。 */
export const NS_ROW_ID = 'dsh-atomstudy'

/** 面板 tab 清单：`atomstudy_open` 与 UI 共用同一份，避免两边漂移。 */
export const WEBUI_TABS = [
  { id: 'overview', label: '概览', stub: false },
  { id: 'analyze', label: '分析', stub: true },
  { id: 'todo', label: '待办', stub: false },
  { id: 'tunnel', label: '隧道', stub: false },
  { id: 'credential', label: '凭据', stub: true },
  { id: 'settings', label: '设置', stub: false },
]

const MAX_JSON_BODY_BYTES = 64 * 1024
const HEARTBEAT_MS = 15_000
const WEBUI_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'webui')
const INDEX_PATH = join(WEBUI_DIR, 'index.html')

const TODO_ACTIONS = new Set(['list', 'add', 'done', 'remove', 'clear'])
const TUNNEL_ACTIONS = new Set(['status', 'start', 'stop', 'restart', 'mapping'])
const CREDENTIAL_ACTIONS = new Set(['inventory', 'export'])

/* ------------------------------------------------------------------ 响应工具 */

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  })
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers?.get?.('content-length'))
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return { __error: 'too-large' }
  }
  const text = await request.text()
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BODY_BYTES) {
    return { __error: 'too-large' }
  }
  try {
    const parsed = JSON.parse(text)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { __error: 'malformed' }
    }
    return parsed
  } catch {
    return { __error: 'malformed' }
  }
}

function describeError(error) {
  if (error === null || error === undefined) return 'unknown error'
  if (typeof error === 'string') return error
  return String(error.message ?? error)
}

function nowIso() {
  return new Date().toISOString()
}

/* -------------------------------------------------------------- 事件广播中心 */

/**
 * 进程内订阅中心。index.js 在分析完成后调用 `atomstudyEvents.publish('analyze', …)`
 * 即可把事件推给所有打开的 UI；路由自身在待办/隧道动作成功时也会 publish。
 */
const subscribers = new Set()

export const atomstudyEvents = {
  /** @returns 取消订阅函数 */
  subscribe(listener) {
    subscribers.add(listener)
    return () => subscribers.delete(listener)
  },
  publish(type, payload = null) {
    const event = { type: String(type), at: nowIso(), payload }
    for (const listener of [...subscribers]) {
      try {
        listener(event)
      } catch {
        /* 单个订阅者出错不能影响其它订阅者 */
      }
    }
    return event
  },
  size() {
    return subscribers.size
  },
}

/* ------------------------------------------------------------ 模块适配（防御） */

/** 从任意形状的注入对象里取一个可调用函数。 */
function pickFn(holder, names) {
  if (holder === null || holder === undefined) return undefined
  if (typeof holder === 'function') return (arg) => holder(arg)
  for (const name of names) {
    if (typeof holder[name] === 'function') return holder[name].bind(holder)
  }
  return undefined
}

const UNIFIED_ENTRIES = ['run', 'handle', 'dispatch', 'call', 'invoke']

function moduleOff(module) {
  return { ok: false, code: 'module-off', module, message: `deps.${module} 未注入（对应模块关闭或未装配）` }
}

/** 把子模块返回值收敛成统一外壳：{ok, ...}，数组包成 {ok,items}。 */
function normalize(result, module) {
  if (Array.isArray(result)) return { ok: true, module, items: result }
  if (result !== null && typeof result === 'object') {
    return result.ok === undefined ? { ok: true, module, value: result } : { ...result, module }
  }
  return { ok: true, module, value: result }
}

/**
 * 调子模块：依次尝试 ①函数本体 ②统一入口（run/handle/…）③按动作名直呼（如 todo.add）。
 * 三种形状都命中不了时返回明确错误码，不静默成功。
 */
async function callModule(holder, module, action, payload, actionAliases = {}) {
  if (holder === null || holder === undefined) return moduleOff(module)
  const body = { ...payload, action }
  const stripped = { ...payload }
  delete stripped.action
  try {
    if (typeof holder === 'function') return normalize(await holder(body), module)
    for (const entry of UNIFIED_ENTRIES) {
      if (typeof holder[entry] === 'function') return normalize(await holder[entry](body), module)
    }
    for (const name of actionAliases[action] ?? [action]) {
      if (typeof holder[name] === 'function') return normalize(await holder[name](stripped), module)
    }
    return {
      ok: false,
      code: 'module-shape-unsupported',
      module,
      message: `deps.${module} 没有可用于 action="${action}" 的入口`,
    }
  } catch (error) {
    return { ok: false, code: 'module-error', module, message: describeError(error) }
  }
}

/* ---------------------------------------------------------------- 配置与状态 */

const BOOLEAN_MODULES = [
  'masterEnabled',
  'enableSkill',
  'enableAnalyze',
  'enableTodo',
  'enableReview',
  'enableTunnel',
  'enableCredential',
  'enableWebUI',
  'allowWrite',
  'credentialAllowExport',
]

function moduleFlags(config) {
  const source = config !== null && typeof config === 'object' ? config : {}
  const flags = {}
  for (const key of BOOLEAN_MODULES) {
    flags[key] = typeof source[key] === 'boolean' ? source[key] : null
  }
  return flags
}

function boolFlag(flags, key, fallback) {
  return typeof flags[key] === 'boolean' ? flags[key] : fallback
}

/** 短 TTL 缓存：面板轮询与 SSE 抖动不会把 systemctl / 浏览器目录读爆。 */
function makeTtlCache(ttlMs) {
  let at = 0
  let value
  let pending
  return async (produce) => {
    if (Date.now() - at < ttlMs && value !== undefined) return value
    if (pending !== undefined) return pending
    pending = (async () => {
      try {
        value = await produce()
        at = Date.now()
        return value
      } finally {
        pending = undefined
      }
    })()
    return pending
  }
}

const tunnelCache = makeTtlCache(5_000)
const credentialCache = makeTtlCache(15_000)

async function todoSummary(deps, flags) {
  const enabled = boolFlag(flags, 'enableTodo', true)
  if (deps?.todo === null || deps?.todo === undefined) {
    return { enabled, available: false, code: 'module-off', count: 0, open: 0, items: [] }
  }
  const result = await callModule(deps.todo, 'todo', 'list', {}, { list: ['list', 'getList', 'all'] })
  if (result.ok !== true) {
    return { enabled, available: true, ok: false, code: result.code ?? 'todo-failed', count: 0, open: 0, items: [] }
  }
  const items = Array.isArray(result.items) ? result.items : Array.isArray(result.value) ? result.value : result.value?.items ?? []
  const list = items.map((item) => ({
    id: item?.id ?? null,
    title: String(item?.title ?? item?.text ?? ''),
    done: item?.done === true || item?.status === 'done',
    at: item?.at ?? item?.createdAt ?? null,
  }))
  return {
    enabled,
    available: true,
    ok: true,
    count: list.length,
    open: list.filter((item) => item.done !== true).length,
    items: list.slice(0, 50),
  }
}

async function tunnelSummary(deps) {
  if (deps?.tunnel === null || deps?.tunnel === undefined) {
    return { available: false, code: 'module-off', active: null, publicUrl: null, service: null }
  }
  return tunnelCache(async () => {
    const result = await callModule(deps.tunnel, 'tunnel', 'status', {}, {
      status: ['status', 'tunnelStatus', 'getStatus'],
    })
    if (result.ok !== true) {
      return { available: true, ok: false, code: result.code ?? 'tunnel-failed', active: null, publicUrl: null }
    }
    const value = result.value ?? result
    return {
      available: true,
      ok: true,
      active: value.active === true,
      provider: value.provider ?? null,
      service: value.service ?? null,
      publicUrl: value.publicUrl ?? null,
      localPort: value.localPort ?? null,
      since: value.since ?? null,
      logTail: Array.isArray(value.logTail) ? value.logTail.slice(-20) : [],
    }
  })
}

/** 只出摘要：绝不透出明文口令 / Cookie 值。 */
function summarizeInventory(value) {
  const groups = ['browsers', 'agents', 'mcp']
  const counts = {}
  const entries = []
  for (const group of groups) {
    const list = Array.isArray(value?.[group]) ? value[group] : []
    counts[group] = list.length
    for (const entry of list.slice(0, 40)) {
      entries.push({
        group,
        label: String(entry?.label ?? entry?.name ?? entry?.id ?? entry?.browser ?? ''),
        note: String(entry?.note ?? entry?.status ?? ''),
        profiles: Number(entry?.profiles ?? entry?.count ?? 0) || 0,
      })
    }
  }
  return { counts, entries, note: typeof value?.note === 'string' ? value.note : null }
}

async function credentialSummary(deps, flags) {
  const enabled = boolFlag(flags, 'enableCredential', false)
  if (deps?.credential === null || deps?.credential === undefined) {
    return { enabled, available: false, code: 'module-off', counts: null, entries: [] }
  }
  if (enabled === false) {
    // 模块默认关：给出明确提示而不是空白，也不去读浏览器目录。
    return { enabled, available: true, ok: false, code: 'module-disabled', counts: null, entries: [] }
  }
  return credentialCache(async () => {
    const result = await callModule(deps.credential, 'credential', 'inventory', {}, {
      inventory: ['inventory', 'credentialInventory', 'list'],
    })
    if (result.ok !== true) {
      return { enabled, available: true, ok: false, code: result.code ?? 'credential-failed', counts: null, entries: [] }
    }
    return { enabled, available: true, ok: true, ...summarizeInventory(result.value ?? result) }
  })
}

function analyzeSummary(deps) {
  const holder = deps?.analyze
  if (holder === null || holder === undefined) {
    return { available: false, code: 'module-off', last: null }
  }
  const last = holder.last ?? holder.lastRun ?? null
  if (last === null || typeof last !== 'object') {
    return { available: true, last: null, note: '尚无分析记录（由 atomstudy_learn_video 写入）' }
  }
  return {
    available: true,
    last: {
      at: last.at ?? null,
      path: typeof last.path === 'string' ? last.path : null,
      goal: last.goal ?? null,
      durationSec: last.durationSec ?? null,
      confidence: last.confidence ?? null,
      cuts: last.cuts ?? null,
    },
  }
}

async function buildState(deps) {
  const flags = moduleFlags(deps?.config)
  const [todo, tunnel, credential] = await Promise.all([
    todoSummary(deps, flags).catch((error) => ({ enabled: false, available: false, code: 'internal', message: describeError(error), count: 0, open: 0, items: [] })),
    tunnelSummary(deps).catch((error) => ({ available: false, code: 'internal', message: describeError(error) })),
    credentialSummary(deps, flags).catch((error) => ({ enabled: false, available: false, code: 'internal', message: describeError(error) })),
  ])
  return {
    ok: true,
    at: nowIso(),
    prefix: WEBUI_PREFIX,
    tabs: WEBUI_TABS,
    modules: flags,
    todo,
    tunnel,
    credential,
    analyze: analyzeSummary(deps),
    events: { subscribers: atomstudyEvents.size() },
  }
}

/* ---------------------------------------------------------------- 设置桥（同范式） */

function resolveDescriptor(descriptors) {
  if (!Array.isArray(descriptors)) return undefined
  return (
    descriptors.find((d) => String(d.ns) === NS_ROW_ID) ??
    descriptors.find((d) => String(d.ns).endsWith(':' + NS_ROW_ID)) ??
    descriptors.find((d) => String(d.ns).endsWith(NS_ROW_ID))
  )
}

function toView(descriptor) {
  return {
    ns: String(descriptor.ns),
    value: descriptor.value,
    revision: descriptor.revision,
    ...(descriptor.base === undefined ? {} : { base: descriptor.base }),
    ...(descriptor.user === undefined ? {} : { user: descriptor.user }),
  }
}

function settingsDescribe(settings) {
  if (settings === null || settings === undefined || typeof settings.describe !== 'function') {
    return { ok: false, code: 'module-off', module: 'settings', message: 'deps.settings 未注入' }
  }
  const descriptor = resolveDescriptor(settings.describe({ redactSecrets: true }))
  if (descriptor === undefined) {
    return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
  }
  return { ok: true, value: { ...toView(descriptor), writable: settings.writable !== false } }
}

async function settingsMutate(settings, body) {
  if (settings === null || settings === undefined || typeof settings.describe !== 'function') {
    return { ok: false, code: 'module-off', module: 'settings', message: 'deps.settings 未注入' }
  }
  if (body === null || typeof body !== 'object' || !Array.isArray(body.ops)) {
    return { ok: false, code: 'malformed', message: 'expected { ops: SettingsPathOp[] }' }
  }
  const descriptor = resolveDescriptor(settings.describe({ redactSecrets: true }))
  if (descriptor === undefined) {
    return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
  }
  const allowed = new Set(Object.keys(descriptor.value ?? {}))
  const ops = []
  for (const op of body.ops) {
    if (op === null || typeof op !== 'object' || op.op !== 'set') {
      return { ok: false, code: 'unsupported-op', message: 'only { op: "set" } is accepted' }
    }
    if (!Array.isArray(op.path) || op.path.length !== 1 || !allowed.has(op.path[0])) {
      return { ok: false, code: 'unknown-field', message: `field not editable: ${JSON.stringify(op.path)}` }
    }
    ops.push({ op: 'set', path: [op.path[0]], value: op.value })
  }
  const revision = Number.isInteger(body.revision) ? body.revision : undefined
  try {
    await settings.mutate(String(descriptor.ns), ops, revision)
  } catch (error) {
    return { ok: false, code: 'settings-rejected', message: describeError(error) }
  }
  const after = resolveDescriptor(settings.describe({ redactSecrets: true }))
  return {
    ok: true,
    value: after === undefined ? undefined : { ...toView(after), writable: settings.writable !== false },
  }
}

/* ------------------------------------------------------------------ SSE 路由 */

function createEventsRoute(deps) {
  return {
    path: `${WEBUI_PREFIX}/events`,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: (request) => {
      const encoder = new TextEncoder()
      const flags = moduleFlags(deps?.config)
      let heartbeat
      let unsubscribe = () => {}
      let closed = false

      const stream = new ReadableStream({
        start(controller) {
          const write = (text) => {
            if (closed) return
            try {
              controller.enqueue(encoder.encode(text))
            } catch {
              cleanup()
            }
          }
          const push = (event) => { const safeType = String(event?.type ?? 'message').replace(/[\r\n]/g, ''); write(`event: ${safeType}\ndata: ${JSON.stringify(event)}\n\n`) }

          function cleanup() {
            if (closed) return
            closed = true
            clearInterval(heartbeat)
            unsubscribe()
            try {
              controller.close()
            } catch {
              /* 已关闭 */
            }
          }

          // 首帧：把模块开关推给页面，省掉一次 panel/state 往返。
          push({ type: 'hello', at: nowIso(), payload: { prefix: WEBUI_PREFIX, tabs: WEBUI_TABS, modules: flags } })
          unsubscribe = atomstudyEvents.subscribe(push)
          heartbeat = setInterval(() => write(': keepalive\n\n'), HEARTBEAT_MS)
          heartbeat.unref?.()
          request.signal?.addEventListener?.('abort', cleanup, { once: true })
        },
        cancel() {
          closed = true
          clearInterval(heartbeat)
          unsubscribe()
        },
      })

      return new Response(stream, {
        status: 200,
        headers: {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
          'x-accel-buffering': 'no',
          'referrer-policy': 'no-referrer',
        },
      })
    },
  }
}

/* ------------------------------------------------------------------ 主入口 */

/**
 * 生成 atomstudy 的 web UI 路由。
 *
 * @param deps {settings?, todo?, tunnel?, credential?, analyze?, config?, emit?}
 * @returns 可直接交给 `connection.fetch.register` 的路由数组
 */
export function createAtomstudyRoutes(deps = {}) {
  const publish = (type, payload) => {
    const event = atomstudyEvents.publish(type, payload)
    if (typeof deps.emit === 'function') {
      try {
        deps.emit(event)
      } catch {
        /* 宿主的 emit 失败不应影响路由本身 */
      }
    }
    return event
  }

  const serveIndex = () => {
    let html
    try {
      html = readFileSync(INDEX_PATH, 'utf8')
    } catch (error) {
      return jsonResponse(500, { ok: false, code: 'webui-missing', message: describeError(error) })
    }
    return new Response(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        'referrer-policy': 'no-referrer',
        // 零外部请求由 CSP 兜底：脚本/样式内联，连接只允许同源（SSE）。
        'content-security-policy':
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'",
      },
    })
  }

  const postRoute = (suffix, run) => ({
    path: `${WEBUI_PREFIX}/${suffix}`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      if (request.method !== 'POST') {
        return jsonResponse(405, { ok: false, code: 'method', message: `method not allowed: ${request.method}` })
      }
      const body = await readJsonBody(request)
      if (body?.__error === 'too-large') {
        return jsonResponse(413, { ok: false, code: 'payload-too-large', message: 'JSON body exceeds 64 KiB limit' })
      }
      if (body?.__error === 'malformed' || body === undefined) {
        return jsonResponse(400, { ok: false, code: 'malformed', message: 'malformed JSON body' })
      }
      return jsonResponse(200, await run(body))
    },
  })

  const todoRoute = postRoute('panel/todo', async (body) => {
    const action = String(body?.action ?? '')
    if (!TODO_ACTIONS.has(action)) {
      return { ok: false, code: 'bad-action', message: `unsupported action: ${JSON.stringify(action)}` }
    }
    const result = await callModule(deps.todo, 'todo', action, body, {
      list: ['list', 'getList', 'all'],
      add: ['add', 'create', 'push'],
      done: ['done', 'complete', 'finish'],
      remove: ['remove', 'delete', 'drop'],
      clear: ['clear', 'reset'],
    })
    if (result.ok === true) publish('todo', { action, count: result.items?.length ?? undefined })
    return result
  })

  const tunnelRoute = postRoute('panel/tunnel', async (body) => {
    const action = String(body?.action ?? '')
    if (!TUNNEL_ACTIONS.has(action)) {
      return { ok: false, code: 'bad-action', message: `unsupported action: ${JSON.stringify(action)}` }
    }
    const result = await callModule(deps.tunnel, 'tunnel', action, body, {
      status: ['status', 'tunnelStatus', 'getStatus'],
      start: ['action', 'tunnelAction', 'start'],
      stop: ['action', 'tunnelAction', 'stop'],
      restart: ['action', 'tunnelAction', 'restart'],
      mapping: ['mapping', 'productMapping', 'getMapping'],
    })
    if (result.ok === true) publish('tunnel', { action, active: result.value?.activeAfter ?? result.activeAfter ?? null })
    return result
  })

  const credentialRoute = postRoute('panel/credential', async (body) => {
    const action = String(body?.action ?? '')
    if (!CREDENTIAL_ACTIONS.has(action)) {
      return { ok: false, code: 'bad-action', message: `unsupported action: ${JSON.stringify(action)}` }
    }
    const result = await callModule(deps.credential, 'credential', action, body, {
      inventory: ['inventory', 'credentialInventory', 'list'],
      export: ['export', 'credentialExport'],
    })
    // 只回掩码视图：即便子模块多给了字段，也不把明文带出路由边界。
    if (action === 'inventory' && result.ok === true) {
      return { ...result, value: summarizeInventory(result.value ?? result) }
    }
    return result
  })

  return [
    {
      path: `${WEBUI_PREFIX}/ui`,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: (request) => {
        if (request.method !== 'GET') {
          return jsonResponse(405, { ok: false, code: 'method', message: `method not allowed: ${request.method}` })
        }
        return serveIndex()
      },
    },
    {
      path: `${WEBUI_PREFIX}/panel/state`,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (request.method !== 'GET') {
          return jsonResponse(405, { ok: false, code: 'method', message: `method not allowed: ${request.method}` })
        }
        try {
          return jsonResponse(200, await buildState(deps))
        } catch (error) {
          // 兜底：状态聚合永不让面板吃 500。
          return jsonResponse(200, {
            ok: true,
            degraded: true,
            at: nowIso(),
            modules: moduleFlags(deps?.config),
            todo: { available: false, code: 'internal', count: 0, open: 0, items: [] },
            tunnel: { available: false, code: 'internal' },
            credential: { available: false, code: 'internal' },
            analyze: { available: false, code: 'internal' },
            error: describeError(error),
          })
        }
      },
    },
    todoRoute,
    tunnelRoute,
    credentialRoute,
    createEventsRoute(deps),
    postRoute('settings/describe', () => settingsDescribe(deps.settings)),
    postRoute('settings/mutate', (body) => settingsMutate(deps.settings, body)),
  ]
}
