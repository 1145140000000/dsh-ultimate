/**
 * atomstudy 设置桥（bridge.js）
 *
 * 本 profile 不给 `plugins.row.config` 下发行级 `form`，故客户端设置页打这条自建路由。
 * 数据面全部委托给宿主 `settings` 服务，插件自身不落盘：
 *   describe → `settings.describe({ redactSecrets: true })`
 *   mutate   → `settings.mutate(ns, ops, expectedRevision)`
 *
 * 安全边界：路由经宿主 `connection.fetch.register` 注册，请求已由 connection 的 `/api`
 * 前置路由做过同源/Host 校验与 owner 鉴权；本模块再收紧四道：
 *   ① 只接受 POST；② 请求体 ≤ 64 KiB；③ 只放行 descriptor 里已存在的字段（不代理别的命名空间）；
 *   ④ 只认 `{op:'set'}` 且 path 长度为 1。
 * 命名空间按后缀匹配（允许 `include:` 之类前缀）。
 *
 * @module dsh-atomstudy/bridge
 */

/** 路由前缀（与 svg-motion 的 `-settings` 命名法保持一致）。 */
export const BRIDGE_PREFIX = '/api/dsh-atomstudy-settings'

/** patch 行 id；命名空间可能带 `include:` 前缀，故按后缀匹配。 */
export const NS_ROW_ID = 'dsh-atomstudy'

const MAX_JSON_BODY_BYTES = 64 * 1024

/** 构造 JSON 响应（Fetch 路由直接返回 Response，不写 node:http res）。 */
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'referrer-policy': 'no-referrer' },
  })
}

async function readJsonBody(request) {
  const text = await request.text()
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BODY_BYTES) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** 在 describe 结果里定位本插件条目；允许 `include:` 之类的前缀。 */
function resolveDescriptor(descriptors) {
  if (!Array.isArray(descriptors)) return undefined
  return descriptors.find((d) => String(d.ns) === NS_ROW_ID)
    ?? descriptors.find((d) => String(d.ns).endsWith(':' + NS_ROW_ID))
    ?? descriptors.find((d) => String(d.ns).endsWith(NS_ROW_ID))
}

/** 只保留客户端渲染需要的字段，不把整个 descriptor 原样透出。 */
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
 * 生成本插件的设置路由。
 *
 * @param settings 宿主 `settings` 服务
 * @returns 可直接交给 `connection.fetch.register` 的路由数组
 */
export function createAtomstudyBridge(settings, options = {}) {
  const descriptorOf = () => resolveDescriptor(settings.describe({ redactSecrets: true }))

  const describe = async () => {
    const descriptor = descriptorOf()
    if (descriptor === undefined) {
      return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
    }
    return { ok: true, value: { ...toView(descriptor), writable: settings.writable !== false } }
  }

  const mutate = async (body) => {
    if (body === null || typeof body !== 'object' || !Array.isArray(body.ops)) {
      return { ok: false, code: 'malformed', message: 'expected { ops: SettingsPathOp[] }' }
    }
    const descriptor = descriptorOf()
    if (descriptor === undefined) {
      return { ok: false, code: 'namespace-missing', message: `settings descriptor for "${NS_ROW_ID}" not found` }
    }
    const ns = String(descriptor.ns)
    // 只接受本插件已声明的字段，杜绝把任意路径写进别的命名空间。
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
    try {
      await settings.mutate(ns, ops, revision)
    } catch (error) {
      return { ok: false, code: 'settings-rejected', message: String(error && error.message ? error.message : error) }
    }
    if (typeof options.onMutated === "function") {
      try {
        const patch = Object.fromEntries(ops.map((o) => [o.path[0], o.value]))
        await options.onMutated(patch)
      } catch { /* bridge response stays authoritative */ }
    }
    const after = descriptorOf()
    return {
      ok: true,
      value: after === undefined ? undefined : { ...toView(after), writable: settings.writable !== false },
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
      if (body === undefined) {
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

  // 只读目录：给设置页渲染「有哪些 tab / 哪些导出目标」，不含任何用户数据。
  const catalog = async () => ({
    ok: true,
    value: {
      tabs: ['概览', '分析', '待办', '隧道', '凭据', '设置'],
      exportTargets: ['chromium-logins', 'chromium-cookies', 'firefox-logins'],
      confirmToken: 'I-UNDERSTAND-LOCAL-EXPORT',
    },
  })

  return [route('describe', () => describe()), route('mutate', (body) => mutate(body)), route('catalog', () => catalog())]
}
