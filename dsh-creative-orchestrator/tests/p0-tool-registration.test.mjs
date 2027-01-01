import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { ORCHESTRATOR_REGISTRY_IDS } from '../lib/tool-registration.js'

function createSpyCtx({ failOnTool = null, omitToolsRegister = false } = {}) {
  const registered = []
  const errors = []
  const warns = []
  const infos = []
  const disposers = []
  const ctx = {
    ...(omitToolsRegister
      ? {}
      : {
          tools: {
            register(toolDef) {
              if (failOnTool && toolDef.name === failOnTool) {
                throw new Error(`simulated host rejection for ${toolDef.name}`)
              }
              registered.push(toolDef)
              return () => {
                const idx = registered.indexOf(toolDef)
                if (idx >= 0) registered.splice(idx, 1)
              }
            },
          },
        }),
    effect(fn) {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
      return d
    },
    logger: {
      info: msg => infos.push(String(msg)),
      warn: msg => warns.push(String(msg)),
      error: msg => errors.push(String(msg)),
    },
    _registered: registered,
    _errors: errors,
    _warns: warns,
    _infos: infos,
  }
  return ctx
}

test('P0 Full mode: four-layer toolRegistration & identity table reconcile all 279 tools with zero anomalies', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p0-full-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const ctx = createSpyCtx()
  const out = apply(ctx, { dataRoot: root, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'full' })
  t.after(() => out.dispose())

  const statusTool = out.tools.find(x => x.name === 'creative_setup_status')
  const diagTool = out.tools.find(x => x.name === 'creative_setup_diagnose')
  const status = await statusTool.execute({})
  const diag = await diagTool.execute({ includeIdentityTable: true })

  for (const reg of [status.toolRegistration, diag.toolRegistration]) {
    assert.equal(reg.surface, 'full')
    assert.equal(reg.expectedCount, 279)
    assert.equal(reg.attemptedCount, 279)
    assert.equal(reg.registeredCount, 279)
    assert.equal(reg.failedCount, 0)
    assert.equal(reg.skippedCount, 0)
    assert.equal(reg.hostRegisterAvailable, true)
    assert.equal(reg.registrationComplete, true)
    assert.equal(reg.layers.A_definition.definedCount, 279)
    assert.equal(reg.layers.B_pluginLifecycle.attemptedCount, 279)
    assert.equal(reg.layers.C_hostRegister.registeredCount, 279)
    assert.equal(reg.layers.C_hostRegister.disposerReturnedCount, 279)
    assert.equal(reg.layers.D_sessionVisibility.observed, false)
  }

  const anomalies = diag.toolRegistration.identityTableSummary.anomalies
  assert.deepEqual(anomalies.duplicates, [])
  assert.deepEqual(anomalies.caseCollisions, [])
  assert.deepEqual(anomalies.missingFromDefinition, [])
  assert.deepEqual(anomalies.unmappedRegistryIds, [])
  assert.equal(diag.toolRegistration.identityTable.length, 279)

  for (const regId of ORCHESTRATOR_REGISTRY_IDS) {
    const row = diag.toolRegistration.identityTable.find(r => r.registryToolId === regId)
    assert.ok(row, `missing registryToolId row: ${regId}`)
    assert.equal(row.internalToolName, regId)
    assert.equal(row.registeredToolName, regId)
    assert.equal(row.registrationStatus, 'registered')
  }
})

test('P0 Compact mode: exposes creative_director_plan directly and supports search, describe, and multiplexed invoke across registry', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p0-compact-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const ctx = createSpyCtx()
  const out = apply(ctx, { dataRoot: root, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'compact' })
  t.after(() => out.dispose())

  const regNames = new Set(ctx._registered.map(x => x.name))
  assert.ok(regNames.has('creative_director_plan'), 'creative_director_plan must be directly available in compact mode')
  assert.ok(regNames.has('creative_catalog_search'))
  assert.ok(regNames.has('creative_tool_describe'))
  assert.ok(regNames.has('creative_tool_invoke'))

  const searchTool = ctx._registered.find(x => x.name === 'creative_catalog_search')
  const describeTool = ctx._registered.find(x => x.name === 'creative_tool_describe')
  const invokeTool = ctx._registered.find(x => x.name === 'creative_tool_invoke')

  const hits = await searchTool.execute({ query: 'creative_plugin_registry_list', limit: 5 })
  assert.equal(Array.isArray(hits), false, 'creative_catalog_search must return an object, not a bare array')
  assert.equal(hits.ok, true)
  assert.ok(hits.tools.some(x => x.name === 'creative_plugin_registry_list'))

  const desc = await describeTool.execute({ name: 'creative_plugin_registry_list' })
  assert.equal(desc.ok, true)
  assert.equal(desc.registered, true)
  assert.ok(ctx._registered.some(x => x.name === 'creative_plugin_registry_list'))

  // Direct creative_director_plan + multiplexed invoke of creative_director_production_packet
  const directorTool = ctx._registered.find(x => x.name === 'creative_director_plan')
  const plan = await directorTool.execute({ topic: 'compact smoke', durationSec: 10, fps: 24 })
  const packet = await invokeTool.execute({
    name: 'creative_director_production_packet',
    args: { plan, assets: [] },
  })
  assert.ok(packet.shots || packet.plan || packet.ok !== false)

  // Verify every registry toolId is resolvable through creative_tool_describe / creative_tool_invoke
  for (const regId of ORCHESTRATOR_REGISTRY_IDS) {
    const d = await describeTool.execute({ name: regId })
    assert.equal(d.ok, true, `describe failed for ${regId}`)
  }

  const diagTool = ctx._registered.find(x => x.name === 'creative_setup_diagnose')
  const diag = await diagTool.execute({ includeIdentityTable: true })
  assert.equal(diag.toolRegistration.surface, 'compact')
  assert.equal(diag.toolRegistration.registrationComplete, true)
})

test('P0 Failure classification: distinguishes host-api-missing and host-register-rejected with [orchestrator] logs', async t => {
  const root1 = await mkdtemp(join(tmpdir(), 'dsh-p0-missing-'))
  const root2 = await mkdtemp(join(tmpdir(), 'dsh-p0-reject-'))
  t.after(() => Promise.all([rm(root1, { recursive: true, force: true }), rm(root2, { recursive: true, force: true })]))

  const ctxMissing = createSpyCtx({ omitToolsRegister: true })
  const outMissing = apply(ctxMissing, { dataRoot: root1, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'compact' })
  t.after(() => outMissing.dispose())
  const repMissing = outMissing.getToolRegistrationReport()
  assert.equal(repMissing.hostRegisterAvailable, false)
  assert.equal(repMissing.registrationComplete, false)
  assert.ok(repMissing.failures.some(f => f.errorCode === 'host-api-missing' && f.stage === 'C:hostRegister'))

  const ctxReject = createSpyCtx({ failOnTool: 'creative_director_plan' })
  const outReject = apply(ctxReject, { dataRoot: root2, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'compact' })
  t.after(() => outReject.dispose())
  const repReject = outReject.getToolRegistrationReport()
  assert.equal(repReject.hostRegisterAvailable, true)
  assert.equal(repReject.registrationComplete, false)
  assert.ok(repReject.failedCount >= 1)
  const fail = repReject.failures.find(f => f.toolName === 'creative_director_plan')
  assert.equal(fail.errorCode, 'host-register-rejected')
  assert.equal(fail.stage, 'C:hostRegister')
  assert.ok(ctxReject._errors.some(line => line.includes('[orchestrator]') && line.includes('creative_director_plan')))
  // R15-02: registration is all-or-nothing; single-tool rejection
  // rolls back every prior host registration (zero remain live).
  assert.equal(outReject.registered, false)
  assert.equal(outReject.code, 'registration-rolled-back')
})

test('P0 Cordis strict getter guard: creative_setup_diagnose degrades gracefully when ctx.llm throws without inject', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p0-strict-llm-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const ctx = createSpyCtx()
  Object.defineProperty(ctx, 'llm', {
    enumerable: true,
    get() { throw new Error('cannot get property "llm" without inject') },
  })
  const out = apply(ctx, { dataRoot: root, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'compact' })
  t.after(() => out.dispose())

  const diagTool = out.tools.find(x => x.name === 'creative_setup_diagnose')
  const diag = await diagTool.execute({})
  const llmCheck = diag.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(llmCheck.ok, false)
  assert.equal(llmCheck.status, 'not-injected')
  assert.equal(diag.toolRegistration.registrationComplete, true)
})

test('P0 Cordis strict getter guard: creative_director_decide & svg_motion_plan degrade gracefully when ctx.llm throws without inject', async () => {
  const { runPlanner } = await import('../lib/llm-planner.js')
  const { runPlanner: runSvgPlanner } = await import('../modules/svg-motion/planner.js')
  const throwingCtx = {}
  Object.defineProperty(throwingCtx, 'llm', {
    get() {
      throw new Error('cannot get property "llm" without inject')
    },
  })
  const r1 = await runPlanner(throwingCtx, { provider: 'openai', model: 'gpt-5' }, { goal: 'test fallback' })
  assert.equal(r1.status, 'degraded')
  assert.equal(r1.reason, 'no-llm')
  const r2 = await runSvgPlanner(throwingCtx, { provider: 'openai', model: 'gpt-5' }, { goal: 'test fallback' })
  assert.equal(r2.status, 'degraded')
  assert.equal(r2.reason, 'no-llm')
})
