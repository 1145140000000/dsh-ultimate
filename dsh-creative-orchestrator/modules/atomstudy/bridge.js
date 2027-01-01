/**
 * atomstudy 设置桥（bridge.js）
 *
 * 独立模块配置存储：数据落盘 ~/.dsh/creative-orchestrator/modules/atomstudy/config.json（0600，原子写，revision 乐观锁）。
 * 变更后经 options.onMutated 回调通知 runtime dynamicConfig 即时生效。
 *
 * 安全边界：路由经宿主 `connection.fetch.register` 注册，请求已由 connection 的 `/api`
 * 前置路由做过同源/Host 校验与 owner 鉴权；本模块再收紧四道：
 *   ① 只接受 POST；② 请求体 ≤ 64 KiB；③ 只放行 descriptor 里已存在的字段；
 *   ④ 只认 `{op:'set'}` 且 path 长度为 1，并传递 revision 做乐观并发控制。
 *
 * @module dsh-atomstudy/bridge
 */

import { createModuleConfigStore } from '../../lib/module-config-store.js'

/** 路由前缀（与 svg-motion 的 `-settings` 命名法保持一致）。 */
export const BRIDGE_PREFIX = '/api/dsh-atomstudy-settings'

/** 模块标识（保留导出以兼容历史调用/测试）。 */
export const NS_ROW_ID = 'dsh-atomstudy'

const MAX_JSON_BODY_BYTES = 64 * 1024

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'referrer-policy': 'no-referrer' },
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

function toView(descriptor) {
  return {
    ns: String(descriptor.ns),
    value: descriptor.value,
    revision: descriptor.revision,
    ...(descriptor.base === undefined ? {} : { base: descriptor.base }),
    ...(descriptor.user === undefined ? {} : { user: descriptor.user }),
  }
}

/**
 * 生成本模块的设置路由。
 *
 * @param _settings 兼容参数（已改走独立 module-config-store）
 * @param options   `{ defaults, root, onMutated }`
 * @returns 可直接交给 `connection.fetch.register` 的路由数组
 */
export function createAtomstudyBridge(_settings, options = {}) {
  const store = createModuleConfigStore('atomstudy', options.defaults || {}, options.root)
  const descriptorOf = () => store.describe()

  const describe = async () => {
    const descriptor = descriptorOf()
    if (descriptor === undefined) {
      return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
    }
    return { ok: true, value: { ...toView(descriptor), writable: true } }
  }

  const mutate = async (body) => {
    if (body === null || typeof body !== 'object' || !Array.isArray(body.ops)) {
      return { ok: false, code: 'malformed', message: 'expected { ops: SettingsPathOp[] }' }
    }
    const descriptor = descriptorOf()
    if (descriptor === undefined) {
      return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
    }
    const allowed = new Set(Object.keys(descriptor.value ?? {}))
    const ops = []
    for (const op of body.ops) {
      if (op === null || typeof op !== 'object') {
        return { ok: false, code: 'unsupported-op', message: 'op must be an object' }
      }
      if (op.op !== 'set') {
        return { ok: false, code: 'unsupported-op', message: 'only { op: "set" } is accepted' }
      }
      if (!Array.isArray(op.path) || op.path.length !== 1 || !allowed.has(op.path[0])) {
        return { ok: false, code: 'unknown-field', message: `field not editable: ${JSON.stringify(op.path)}` }
      }
      ops.push({ op: 'set', path: [op.path[0]], value: op.value })
    }
    const revision = Number.isInteger(body.revision) ? body.revision : undefined
    const patch = Object.fromEntries(ops.map((o) => [o.path[0], o.value]))
    try {
      store.mutate(patch, revision)
    } catch (error) {
      const code = error && error.code === 'revision-conflict' ? 'revision-conflict' : 'settings-rejected'
      return { ok: false, code, message: String(error && error.message ? error.message : error) }
    }
    if (typeof options.onMutated === 'function') {
      try {
        await options.onMutated(patch)
      } catch (err) {
        console.warn('[atomstudy-bridge] onMutated hook failed:', err?.message || err)
      }
    }
    const after = descriptorOf()
    return {
      ok: true,
      value: after === undefined ? undefined : { ...toView(after), writable: true },
    }
  }

  const guard = (request) => {
    if (request.method !== 'POST') {
      return jsonResponse(405, { ok: false, code: 'method', message: `method not allowed: ${request.method}` })
    }
    return undefined
  }

  const route = (suffix, run) => ({
    path: `${BRIDGE_PREFIX}/${suffix}`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const rejection = guard(request)
      if (rejection !== undefined) return rejection
      const body = await readJsonBody(request)
      if (body?.__error === 'too-large') {
        return jsonResponse(413, { ok: false, code: 'payload-too-large', message: 'JSON body exceeds 64 KiB limit' })
      }
      if (body?.__error === 'malformed' || body === undefined) {
        return jsonResponse(400, { ok: false, code: 'malformed', message: 'malformed JSON body' })
      }
      try {
        return jsonResponse(200, await run(body))
      } catch (error) {
        return jsonResponse(500, {
          ok: false,
          code: 'internal',
          message: String(error && error.message ? error.message : error),
        })
      }
    },
  })

  // 只读目录：不含任何用户数据。
  const catalog = async () => ({
    ok: true,
    value: {
      tabs: ['概览', '分析', '待办', '隧道', '设置'],
      tunnelProviders: ['mefrp'],
    },
  })

  return [route('describe', () => describe()), route('mutate', (body) => mutate(body)), route('catalog', () => catalog())]
}
