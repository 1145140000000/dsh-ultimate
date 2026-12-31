import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { runWithExecutionContext, assertRenderSideEffect, issueAuthorization, isBrandedAuthorization } from '../lib/execution-context.js'
import { createAuditChain, readAuditChainFile, verifyAuditChain, classifyAuditOutcomes, assertRetryAllowed, withDurableAudit } from '../lib/side-effect-boundary.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const execFileP = promisify(execFile)

function prodFiles() {
  const out = [join(root, 'index.js')]
  const walk = d => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else if (e.endsWith('.js')) out.push(p) } }
  walk(join(root, 'lib'))
  return out
}

test('R14 inventory: no raw server fetch / global fetch / transport injection in production source', () => {
  // Browser-surface fetch lives inside generated <script> strings in
  // exactly these two modules (same-origin + CSRF); everything else
  // server-side must go through guarded transport.
  const BROWSER_SURFACE = new Set(['lib/tools-panel.js', 'lib/webui-server.js'])
  const offenders = []
  for (const file of prodFiles()) {
    const rel = relative(root, file)
    const src = readFileSync(file, 'utf8')
    if (/globalThis\.fetch/.test(src)) offenders.push(`${rel}: globalThis.fetch`)
    // Test-only injection seams must default to guarded transport and
    // never to global fetch (R13/R14-03 residual, pinned here).
    if (/fetchImpl\s*=\s*(globalThis\.fetch|fetch\b)/.test(src)) offenders.push(`${rel}: fetchImpl raw default`)
    for (const [i, line] of src.split('\n').entries()) {
      if (/^\s*(\/\/|\*)/.test(line)) continue
      if (/(?<![\w.])fetch\s*\(/.test(line) && !BROWSER_SURFACE.has(rel) && !/guardedFetch/.test(line)) {
        offenders.push(`${rel}:${i + 1}: raw fetch`)
      }
      if (/\bhttps?\.(request|get)\s*\(/.test(line) && !['lib/egress-guard.js', 'lib/asset-fetcher.js'].includes(rel)) {
        offenders.push(`${rel}:${i + 1}: raw http`)
      }
      if (/new WebSocket\(/.test(line) && rel !== 'lib/multi-ai-webchannel.js') offenders.push(`${rel}:${i + 1}: websocket`)
      if (/createConnection\(/.test(line) && rel !== 'lib/frame-capture-runner.js') offenders.push(`${rel}:${i + 1}: raw socket`)
    }
  }
  assert.deepEqual(offenders, [])
  // Host proxy + CDP discovery are guarded loopback, redirect-refusing.
  const hostProxy = readFileSync(join(root, 'lib/host-proxy.js'), 'utf8')
  assert.match(hostProxy, /host-proxy:webui/)
  assert.match(hostProxy, /host-proxy-upstream-not-loopback/)
  assert.match(readFileSync(join(root, 'lib/multi-ai-webchannel.js'), 'utf8'), /cdp-non-loopback-refused/)
  assert.match(readFileSync(join(root, 'lib/frame-capture-runner.js'), 'utf8'), /refusing non-loopback CDP/)
})

test('R14 inventory: registration sinks enumerated, none unclassified', () => {
  const SINKS = {
    'index.js': 'apply/createTools integrity gate; lifecycle.registerTool; connection.fetch.register routes',
    'lib/dynamic-config.js': 'ctx.tools.register proxy under dynamic config lifecycle',
    'lib/compact-gateway.js': 'registerSingleTool compact on-demand under dispatch gate',
    'lib/tool-dispatcher.js': 'registerProvider adapter registry (inert until dispatch gate)',
    'lib/render-scheduler.js': 'registerResource capacity declaration (no executable)',
    'lib/sound-studio.js': 'engine registry (inert data)',
    'lib/registrars/render-and-audit-tools.js': 'renderScheduler.registerResource capacity declaration via tool',
    'lib/tool-registration.js': 'registration tracker/lifecycle wrapper (authority via apply gate)',
  }
  const found = new Set()
  for (const file of prodFiles()) {
    const rel = relative(root, file)
    const src = readFileSync(file, 'utf8')
    if (/\.register\(|registerTool\(|registerProvider\(|registerResource\(|connection\.fetch\.register/.test(src)) found.add(rel)
  }
  for (const rel of found) assert.ok(SINKS[rel], `unclassified registration sink: ${rel}`)
})

test('R14-04/05 forged, spread, serialized, mismatched authorization denied', async () => {
  const real = issueAuthorization({ policy: 'required', projectId: 'p1', taskId: 't1', purpose: 'render', state: 'approved' })
  assert.equal(isBrandedAuthorization(real), true)
  const forged = Object.freeze({ ...real })
  const serialized = JSON.parse(JSON.stringify(real))
  for (const bad of [forged, serialized, { policy: 'required', projectId: 'p1', state: 'approved', authorizationId: real.authorizationId }]) {
    await runWithExecutionContext({ projectId: 'p1', taskId: 't1', purpose: 'render', authorization: bad }, async () => {
      assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).code, 'authorization-unbranded')
    })
  }
  await runWithExecutionContext({ projectId: 'p1', taskId: 't2', purpose: 'render', authorization: real }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).code, 'authorization-task-mismatch')
  })
  await runWithExecutionContext({ projectId: 'p1', taskId: 't1', purpose: 'egress', authorization: real }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).code, 'authorization-purpose-mismatch')
  })
  await runWithExecutionContext({ projectId: 'p1', taskId: 't1', purpose: 'render', authorization: real }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).ok, true)
  })
})

test('R14-06 audit append serialized across processes, no fork', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r14-audit-'))
  try {
    const file = join(dir, 'audit.jsonl')
    const child = join(dir, 'child.mjs')
    writeFileSync(child, `
      import { createAuditChain } from ${JSON.stringify(join(root, 'lib/side-effect-boundary.js'))}
      const chain = createAuditChain({ file: ${JSON.stringify(file)}, checkpointFile: ${JSON.stringify(join(dir, 'cp.json'))} })
      for (let i = 0; i < 25; i++) chain.append({ event: 'probe', pid: process.pid, i })
    `)
    await Promise.all([0, 1, 2, 3].map(() => execFileP(process.execPath, [child])))
    const records = readAuditChainFile(file)
    assert.equal(records.length, 100)
    assert.equal(verifyAuditChain(records).ok, true)
    assert.equal(new Set(records.map(r => r.seq)).size, 100)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('R14-07 unknown outcome classified, retry denied; paired outcome retryable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r14-unknown-'))
  try {
    const chain = createAuditChain({ file: join(dir, 'a.jsonl'), checkpointFile: join(dir, 'cp.json') })
    const done = withDurableAudit({ sink: chain, intent: { event: 'op', operationId: 'op-done' }, effect: () => 1 })
    assert.equal(done.ok, true)
    chain.append({ event: 'op', operationId: 'op-lost', phase: 'intent' }) // crash before terminal
    const records = chain.records()
    const cls = classifyAuditOutcomes(records)
    assert.deepEqual(cls.unknown.map(u => u.operationId), ['op-lost'])
    assert.deepEqual(cls.completed.map(u => u.operationId), ['op-done'])
    assert.equal(assertRetryAllowed(records, 'op-lost').code, 'outcome-unknown-retry-denied')
    assert.equal(assertRetryAllowed(records, 'op-done').ok, true)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('R14 CDP delegated capability refuses non-loopback', async () => {
  const { CdpClient } = await import('../lib/multi-ai-webchannel.js')
  await assert.rejects(() => CdpClient.attach('ws://192.168.1.5:9222/devtools/page/x'), /non-loopback/)
  const { MinimalCdpClient } = await import('../lib/frame-capture-runner.js')
  assert.throws(() => new MinimalCdpClient('ws://example.com:9222/x'), /non-loopback/)
})
