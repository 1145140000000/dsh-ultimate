// Round 15 production-boundary penetration verification (GPT R15-01..10).
// Rule: count effects, not exceptions. Every denial asserts zero
// registrations / handler runs / socket hits / file writes / spawns.
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import {
  runWithExecutionContext, assertRenderSideEffect, issueAuthorization,
  revokeAuthorization, completeAuthorization, configureLegacyAllowlist,
} from '../lib/execution-context.js'
import { guardedEgress } from '../lib/egress-guard.js'
import { withDurableAudit } from '../lib/side-effect-boundary.js'
import { createPluginLifecycle, createDynamicConfig } from '../lib/dynamic-config.js'

function mockHost({ failAt = -1 } = {}) {
  const registry = new Map()
  let calls = 0
  const ctx = {
    tools: {
      register(tool) {
        calls++
        if (calls === failAt) throw new Error('host register rejected (injected)')
        registry.set(tool.name, tool)
        return () => registry.delete(tool.name)
      },
    },
    effect(fn) { return fn() },
    logger: { info() {}, warn() {}, error() {} },
  }
  return { ctx, registry, calls: () => calls }
}
const tmpRoot = () => mkdtempSync(join(tmpdir(), 'dsh-r15-'))

test('R15-01 integrity failure: zero host registrations, zero tools', () => {
  const root = tmpRoot()
  try {
    const { ctx, registry, calls } = mockHost()
    const out = apply(ctx, { dataRoot: root, pipelineMode: 'studio', enableWebUI: false, pluginIntegrity: { expectedDigest: 'deadbeef'.repeat(8) } })
    assert.equal(out.registered, false)
    assert.deepEqual(out.tools, [])
    assert.equal(calls(), 0)
    assert.equal(registry.size, 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('R15-02 partial registration failure rolls back every prior registration', () => {
  const root = tmpRoot()
  try {
    const { ctx, registry, calls } = mockHost({ failAt: 3 })
    const out = apply(ctx, { dataRoot: root, pipelineMode: 'studio', enableWebUI: false })
    assert.equal(out.registered, false)
    assert.equal(out.code, 'registration-rolled-back')
    assert.ok(calls() >= 3)
    assert.equal(registry.size, 0, 'host registry must return to pre-activation state')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('R15-09 shadowing: duplicate tool ignored (original intact), renderer overwrite refused', async () => {
  const dc = createDynamicConfig({ ctx: {}, rawConfig: {}, defaults: {}, pluginId: 'r15-shadow', normalize: v => v || {}, validate: () => ({ ok: true }) })
  const lifecycle = createPluginLifecycle({}, dc, { pluginId: 'r15-shadow' })
  let originalRuns = 0, shadowRuns = 0
  const first = lifecycle.registerTool({ name: 'protected_tool', execute: () => { originalRuns++; return 'original' } })
  const second = lifecycle.registerTool({ name: 'protected_tool', execute: () => { shadowRuns++; return 'shadow' } })
  assert.equal(second, first)
  assert.equal(await second.execute({}), 'original')
  assert.equal(originalRuns, 1); assert.equal(shadowRuns, 0)
  lifecycle.dispose()

  const root = tmpRoot()
  try {
    const { ctx } = mockHost()
    const out = apply(ctx, { dataRoot: root, pipelineMode: 'studio', enableWebUI: false })
    const before = out.rendererRegistry.get('svg-native')
    assert.throws(() => out.registerRenderer({ id: 'svg-native', capabilities: async () => ({}), validate: async () => ({ ok: true }), renderFrame: async () => ({}), renderSegment: async () => ({}) }), /shadowing refused/)
    assert.equal(out.rendererRegistry.get('svg-native'), before)
    out.dispose()
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('R15-03..06 authorization matrix: denied attempts produce zero handler effects', async () => {
  let effects = 0
  const attempt = async (ctxFields) => runWithExecutionContext(ctxFields, async () => {
    const verdict = assertRenderSideEffect('creative_video_render_pipeline', { audit: [] })
    if (verdict.ok) effects++
    return verdict
  })
  const valid = () => issueAuthorization({ policy: 'required', projectId: 'p1', taskId: 't1', purpose: 'render', state: 'approved' })
  const base = { projectId: 'p1', taskId: 't1', purpose: 'render' }

  const real = valid()
  assert.equal((await attempt({ ...base, authorization: Object.freeze({ ...real }) })).ok, false) // spread forgery
  assert.equal((await attempt({ ...base, authorization: JSON.parse(JSON.stringify(real)) })).ok, false) // serialized
  assert.equal((await attempt({ ...base, authorization: { policy: 'required', projectId: 'p1', state: 'approved' } })).ok, false) // plain
  const revoked = valid(); revokeAuthorization(revoked.authorizationId)
  assert.equal((await attempt({ ...base, authorization: revoked })).code, 'authorization-revoked')
  const completed = valid(); completeAuthorization(completed.authorizationId)
  assert.equal((await attempt({ ...base, authorization: completed })).code, 'authorization-completed-replay')
  assert.equal((await attempt({ ...base, authorization: issueAuthorization({ policy: 'required', projectId: 'p1', taskId: 't1', purpose: 'render', state: 'approved', expiresAt: Date.now() - 1 }) })).code, 'authorization-expired')
  assert.equal((await attempt({ ...base, taskId: 't2', authorization: valid() })).code, 'authorization-task-mismatch')
  assert.equal((await attempt({ projectId: 'p1', purpose: 'render', authorization: valid() })).code, 'authorization-task-mismatch') // omitted dimension
  assert.equal((await attempt({ ...base, projectId: 'p2', authorization: valid() })).code, 'authorization-project-mismatch')
  assert.equal((await attempt({ taskId: 't1', purpose: 'render', authorization: valid() })).code, 'authorization-project-mismatch')
  assert.equal((await attempt({ ...base, purpose: 'egress', authorization: valid() })).code, 'authorization-purpose-mismatch')
  for (const state of ['draft', 'pending', 'rejected', 'stale']) { // R15-06 missing approval
    assert.equal((await attempt({ ...base, authorization: issueAuthorization({ policy: 'required', projectId: 'p1', taskId: 't1', purpose: 'render', state }) })).ok, false, state)
  }
  assert.equal(effects, 0)
  assert.equal((await attempt({ ...base, authorization: valid() })).ok, true) // legitimate path still works
  assert.equal(effects, 1)

  // Detached callback after revocation inherits ALS but must be denied.
  const auth = valid()
  let detached
  await runWithExecutionContext({ ...base, authorization: auth }, async () => {
    detached = new Promise(resolve => setTimeout(() => {
      const v = assertRenderSideEffect('creative_video_render_pipeline', { audit: [] })
      if (v.ok) effects++
      resolve(v)
    }, 5))
  })
  revokeAuthorization(auth.authorizationId)
  assert.equal((await detached).code, 'authorization-revoked')
  assert.equal(effects, 1)
})

test('R15-11 legacy allowlist: expired / wrong-scope entries produce zero effects', async () => {
  let effects = 0
  const attempt = async (projectId) => runWithExecutionContext({ projectId }, async () => {
    const v = assertRenderSideEffect('creative_video_render_pipeline', { audit: [] })
    if (v.ok) effects++
    return v
  })
  try {
    configureLegacyAllowlist([{ toolName: 'creative_video_render_pipeline', projectId: 'p1', reason: 'r15 penetration probe', owner: 'o', expiresAt: Date.now() - 1000 }])
    assert.equal((await attempt('p1')).ok, false)
    configureLegacyAllowlist([{ toolName: 'creative_video_render_pipeline', projectId: 'other', reason: 'r15 penetration probe', owner: 'o', expiresAt: Date.now() + 60000 }])
    assert.equal((await attempt('p1')).ok, false)
    configureLegacyAllowlist([{ toolName: 'creative_video_render_pipeline', projectId: 'p1', reason: 'r15 penetration probe', owner: 'o', expiresAt: Date.now() + 60000 }])
    assert.equal((await attempt('p1')).ok, true)
    assert.equal(effects, 1)
  } finally { configureLegacyAllowlist([]) }
})

function listener(handler) {
  return new Promise(resolve => {
    const state = { hits: 0, connections: 0, closed: 0 }
    const server = http.createServer((req, res) => { state.hits++; handler(req, res) })
    server.on('connection', socket => { state.connections++; socket.on('close', () => state.closed++) })
    server.listen(0, '127.0.0.1', () => resolve({ server, state, port: server.address().port }))
  })
}
const closeServer = s => new Promise(r => { s.closeAllConnections?.(); s.close(r) })

test('R15-07/08 socket-level egress: audit outage, redirect escape, proxy poison, credentials = zero trap hits', async () => {
  const trap = await listener((req, res) => res.end('trap'))
  const allowed = await listener((req, res) => {
    if (req.url === '/redirect') { res.writeHead(302, { location: `http://127.0.0.1:${trap.port}/escaped` }); res.end() }
    else res.end('ok')
  })
  const base = { purpose: 'r15-probe', authorizationId: 'r15-probe', allowPrivateNetwork: true, allowHttp: true, privateOnlyLoopback: true }
  const savedProxy = { ...process.env }
  try {
    // Legitimate loopback request reaches exactly the allowed listener.
    const okRes = await guardedEgress({ ...base, url: `http://127.0.0.1:${allowed.port}/ok` })
    assert.equal(okRes.ok, true); assert.equal(allowed.state.hits, 1)

    // Audit outage: no socket to allowed or trap.
    const deadAudit = { append() { throw new Error('audit down') } }
    const auditRes = await guardedEgress({ ...base, url: `http://127.0.0.1:${allowed.port}/ok`, audit: deadAudit })
    assert.equal(auditRes.code, 'AUDIT_UNAVAILABLE')
    assert.equal(allowed.state.hits, 1)

    // Redirect to another loopback port: origin escape, trap untouched.
    const redir = await guardedEgress({ ...base, url: `http://127.0.0.1:${allowed.port}/redirect` })
    assert.equal(redir.code, 'egress-redirect-origin-escape')
    assert.equal(trap.state.hits, 0); assert.equal(trap.state.connections, 0)

    // Proxy environment poisoning is ignored by the guarded transport.
    process.env.HTTP_PROXY = `http://127.0.0.1:${trap.port}`
    process.env.HTTPS_PROXY = `http://127.0.0.1:${trap.port}`
    process.env.ALL_PROXY = `http://127.0.0.1:${trap.port}`
    const proxied = await guardedEgress({ ...base, url: `http://127.0.0.1:${allowed.port}/ok` })
    assert.equal(proxied.ok, true)
    assert.equal(trap.state.connections, 0)

    // URL credentials refused before any socket.
    const cred = await guardedEgress({ ...base, url: `http://user:pass@127.0.0.1:${allowed.port}/ok` })
    assert.equal(cred.code, 'egress-credentials-in-url')
    assert.equal(allowed.state.hits, 3)

    // Mixed public/private DNS answers: denied, no connection attempted.
    const mixed = await guardedEgress({
      url: 'https://rebind.example.test/', purpose: 'r15-probe', authorizationId: 'r15-probe',
      lookupFn: async () => [{ address: '93.184.216.34', family: 4 }, { address: '127.0.0.1', family: 4 }],
    })
    assert.equal(mixed.code, 'egress-dns-blocked-address')
    assert.equal(trap.state.connections, 0)
  } finally {
    for (const k of ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY']) {
      if (savedProxy[k] === undefined) delete process.env[k]; else process.env[k] = savedProxy[k]
    }
    await closeServer(allowed.server); await closeServer(trap.server)
  }
})

test('R15-07 audit outage blocks durable-audit effect (zero file writes)', () => {
  const root = tmpRoot()
  try {
    const sentinel = join(root, 'sentinel.txt')
    let ran = 0
    const res = withDurableAudit({
      sink: { append() { throw new Error('audit down') } },
      intent: { event: 'r15-probe' },
      effect: () => { ran++; return 1 },
    })
    assert.equal(res.code, 'AUDIT_UNAVAILABLE')
    assert.equal(res.effectRan, false)
    assert.equal(ran, 0)
    assert.equal(existsSync(sentinel), false)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('R15-14 oversized body: bounded read, socket closed by client abort', async () => {
  const big = await listener((req, res) => {
    res.writeHead(200, { 'content-type': 'application/octet-stream' })
    const chunk = Buffer.alloc(16384, 65)
    let sent = 0
    const timer = setInterval(() => {
      sent += chunk.length
      if (sent > 1024 * 1024 || res.destroyed) { clearInterval(timer); try { res.end() } catch {} return }
      res.write(chunk)
    }, 2)
    res.on('close', () => clearInterval(timer))
  })
  try {
    const res = await guardedEgress({
      url: `http://127.0.0.1:${big.port}/big`, purpose: 'r15-probe', authorizationId: 'r15-probe',
      allowPrivateNetwork: true, allowHttp: true, privateOnlyLoopback: true, maxBodyBytes: 32768,
    })
    assert.equal(res.ok, false)
    assert.equal(res.code, 'egress-body-too-large')
    await new Promise(r => setTimeout(r, 50))
    assert.ok(big.state.closed >= 1, 'server must observe socket closure')
  } finally { await closeServer(big.server) }
})

test('R15-10 poisoned config cannot widen WebUI bind or executable paths', () => {
  const root = tmpRoot()
  try {
    const { ctx } = mockHost()
    const out = apply(ctx, {
      dataRoot: root, pipelineMode: 'studio', enableWebUI: false,
      webUiHost: '0.0.0.0', chromiumPath: 'chromium; rm -rf /', ffmpegPath: '$(evil)',
    })
    assert.equal(out.config.webUiHost, '127.0.0.1')
    assert.equal(out.config.chromiumPath, 'chromium')
    assert.equal(out.config.ffmpegPath, 'ffmpeg')
    out.dispose()
  } finally { rmSync(root, { recursive: true, force: true }) }
})
