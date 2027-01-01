import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDynamicConfig, createPluginLifecycle, unwrapConfigValue } from '../lib/dynamic-config.js'
import { apply } from '../index.js'

function createVolatileCell(initial) {
  let value = initial
  return {
    get() { return value },
    set(next) { value = next },
  }
}

function createMockCordisCtx() {
  const listeners = new Map()
  const registeredTools = []
  const promptSections = []
  const promptContexts = []
  let disposed = false

  const ctx = {
    logger: { info() {}, warn() {}, error() {}, debug() {} },
    tools: {
      register(tool) {
        registeredTools.push(tool)
        return () => {
          const idx = registeredTools.indexOf(tool)
          if (idx >= 0) registeredTools.splice(idx, 1)
        }
      },
    },
    systemPrompt: {
      section(spec) {
        promptSections.push(spec)
        return () => {
          const idx = promptSections.indexOf(spec)
          if (idx >= 0) promptSections.splice(idx, 1)
        }
      },
      context(spec) {
        promptContexts.push(spec)
        return () => {
          const idx = promptContexts.indexOf(spec)
          if (idx >= 0) promptContexts.splice(idx, 1)
        }
      },
    },
    effect(fn) {
      return fn()
    },
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event).add(fn)
      return () => listeners.get(event)?.delete(fn)
    },
    emit(event, ...args) {
      const set = listeners.get(event)
      if (!set) return []
      return [...set].map((fn) => fn(...args))
    },
    dispose() {
      if (disposed) return
      disposed = true
      ctx.emit('dispose')
    },
    _state: { listeners, registeredTools, promptSections, promptContexts },
  }
  return ctx
}

test('1. volatile reference stability & dynamic live proxy', () => {
  const cell = createVolatileCell(100)
  const rawConfig = { count: cell, flag: true }
  const ctx = createMockCordisCtx()
  const dc = createDynamicConfig({
    ctx,
    rawConfig,
    defaults: { count: 10, flag: false },
    pluginId: 'test-plugin',
    normalize: (v, d) => ({ count: Number.isFinite(v.count) ? v.count : d.count, flag: v.flag !== false }),
  })

  const live = dc.getLiveProxy()
  assert.equal(dc.getRawConfig(), rawConfig)
  assert.equal(live.count, 100)
  assert.equal(dc.getVersion(), 1)

  cell.set(250)
  ctx.emit('loader/volatile-update')
  assert.equal(dc.getRawConfig(), rawConfig)
  assert.equal(live.count, 250)
  assert.equal(dc.get().count, 250)
  assert.equal(dc.getVersion(), 2)
  dc.dispose()
})

test('2 & 3. hot update & multiple sequential updates consistency', () => {
  const ctx = createMockCordisCtx()
  const cell = createVolatileCell('alpha')
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { mode: cell, order: 100 },
    defaults: { mode: 'default', order: 100 },
    pluginId: 'seq-plugin',
  })

  const seenVersions = []
  dc.subscribe((next, _prev, meta) => {
    seenVersions.push({ version: meta.version, mode: next.mode, order: next.order })
  })

  for (let i = 1; i <= 5; i += 1) {
    cell.set(`mode-${i}`)
    ctx.emit('loader/volatile-update', { order: 100 + i })
  }

  assert.equal(dc.getVersion(), 6)
  assert.equal(dc.get().mode, 'mode-5')
  assert.equal(dc.get().order, 105)
  assert.deepEqual(
    seenVersions.map((x) => x.version),
    [2, 3, 4, 5, 6],
  )
  dc.dispose()
})

test('4. concurrent & re-entrant updates are serialized in FIFO order', async () => {
  const ctx = createMockCordisCtx()
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { step: 0 },
    defaults: { step: 0 },
    pluginId: 'race-plugin',
  })

  const order = []
  dc.subscribe(async (next, _prev, meta) => {
    await new Promise((r) => setTimeout(r, next.step === 1 ? 25 : 5))
    order.push({ step: next.step, version: meta.version })
  })

  const p1 = dc.applyUpdate({ step: 1 })
  const p2 = dc.applyUpdate({ step: 2 })
  const p3 = dc.applyUpdate({ step: 3 })
  await Promise.all([p1, p2, p3])

  assert.deepEqual(order, [
    { step: 1, version: 2 },
    { step: 2, version: 3 },
    { step: 3, version: 4 },
  ])
  assert.equal(dc.get().step, 3)
  assert.equal(dc.getVersion(), 4)
  dc.dispose()
})

test('5. update failure rollback preserves last valid config and version', () => {
  const ctx = createMockCordisCtx()
  let shouldThrow = false
  const faultyCell = {
    get() {
      if (shouldThrow) throw new Error('volatile read boom')
      return 42
    },
  }
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { threshold: faultyCell },
    defaults: { threshold: 10 },
    pluginId: 'rollback-plugin',
    validate: (merged) => {
      if (typeof merged.threshold !== 'number' || merged.threshold < 0 || merged.threshold > 100) {
        return { ok: false, error: new Error('threshold out of range 0..100') }
      }
      return { ok: true, value: merged }
    },
  })

  assert.equal(dc.get().threshold, 42)
  assert.equal(dc.getVersion(), 1)

  // Illegal non-object write
  const res1 = dc.applyUpdate('not-an-object')
  assert.equal(res1.ok, false)
  assert.equal(res1.rolledBack, true)
  assert.equal(dc.get().threshold, 42)
  assert.equal(dc.getVersion(), 1)

  // Validation failure
  const res2 = dc.applyUpdate({ threshold: 999 })
  assert.equal(res2.ok, false)
  assert.equal(res2.rolledBack, true)
  assert.equal(dc.get().threshold, 42)
  assert.equal(dc.getVersion(), 1)

  // Volatile .get() throws
  shouldThrow = true
  const res3 = dc.refresh()
  assert.equal(res3.ok, false)
  assert.equal(res3.rolledBack, true)
  assert.equal(dc.get().threshold, 42)
  assert.equal(dc.getVersion(), 1)
  assert.equal(dc.getState().rollbackCount, 3)
  dc.dispose()
})

test('6. listener exception is isolated and does not white-screen plugin', () => {
  const ctx = createMockCordisCtx()
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { value: 1 },
    defaults: { value: 1 },
    pluginId: 'listener-err-plugin',
  })

  let secondListenerCalled = false
  dc.subscribe(() => {
    throw new Error('broken listener')
  })
  dc.subscribe((next) => {
    secondListenerCalled = next.value === 2
  })

  const res = dc.applyUpdate({ value: 2 })
  assert.equal(res.ok, false)
  assert.equal(res.listenerErrors.length, 1)
  assert.equal(secondListenerCalled, true)
  assert.equal(dc.get().value, 2)
  dc.dispose()
})

test('7. repeated apply() and duplicate subscribe() do not double-register tools or listeners', () => {
  const ctx = createMockCordisCtx()
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { masterEnabled: true },
    defaults: { masterEnabled: true },
    pluginId: 'dedup-plugin',
  })

  let calls = 0
  const listener = () => { calls += 1 }
  dc.subscribe(listener)
  dc.subscribe(listener)
  dc.applyUpdate({ masterEnabled: false })
  assert.equal(calls, 1)

  const lc1 = createPluginLifecycle(ctx, dc, { pluginId: 'dedup-plugin' })
  const lc2 = createPluginLifecycle(ctx, dc, { pluginId: 'dedup-plugin' })
  assert.equal(lc1, lc2)

  lc1.registerTool({ name: 'demo_tool', description: 'd', parameters: { type: 'object', properties: {} }, execute: () => ({ ok: true }) })
  lc2.registerTool({ name: 'demo_tool', description: 'd', parameters: { type: 'object', properties: {} }, execute: () => ({ ok: true }) })
  assert.equal(ctx._state.registeredTools.length, 1)
  lc1.dispose()
})

test('8 & 9 & 10. dispose cleanup, late events ignored, tools & prompts read live config', () => {
  const ctx = createMockCordisCtx()
  const masterCell = createVolatileCell(true)
  const orderCell = createVolatileCell(9500)
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { masterEnabled: masterCell, order: orderCell },
    defaults: { masterEnabled: true, order: 9500 },
    pluginId: 'live-plugin',
  })
  const lc = createPluginLifecycle(ctx, dc, { pluginId: 'live-plugin' })

  lc.registerPromptSection((rt) => ({
    name: 'live:section',
    order: rt.order,
    enabled: rt.masterEnabled,
    text: `section-order-${rt.order}`,
  }))

  lc.registerTool({
    name: 'live_tool',
    description: 'reads live config',
    parameters: { type: 'object', properties: {} },
    execute: () => ({ ok: true, order: dc.get().order, version: dc.getVersion() }),
  })

  assert.equal(ctx._state.promptSections.length, 1)
  assert.equal(ctx._state.promptSections[0].order, 9500)
  assert.deepEqual(ctx._state.registeredTools[0].execute({}), { ok: true, order: 9500, version: 1 })

  // Hot-update order -> prompt re-registers with new order and tool reads new order
  orderCell.set(9650)
  ctx.emit('loader/volatile-update')
  assert.equal(ctx._state.promptSections.length, 1)
  assert.equal(ctx._state.promptSections[0].order, 9650)
  assert.deepEqual(ctx._state.registeredTools[0].execute({}), { ok: true, order: 9650, version: 2 })

  // Disable masterEnabled -> prompt disposed, tool proxy returns module-off
  masterCell.set(false)
  ctx.emit('loader/volatile-update')
  assert.equal(ctx._state.promptSections.length, 0)
  assert.equal(ctx._state.registeredTools[0].execute({}).code, 'module-off')

  // Re-enable masterEnabled -> prompt returns, tool works again
  masterCell.set(true)
  ctx.emit('loader/volatile-update')
  assert.equal(ctx._state.promptSections.length, 1)
  assert.equal(ctx._state.registeredTools[0].execute({}).ok, true)

  // Dispose plugin -> cleans up prompts, tools, listeners; late events are ignored
  let timerRan = false
  lc.setTimeout(() => { timerRan = true }, 10)
  ctx.dispose()
  assert.equal(lc.isDisposed(), true)
  assert.equal(dc.isDisposed(), true)
  assert.equal(ctx._state.promptSections.length, 0)
  assert.equal(ctx._state.registeredTools.length, 0)
  assert.equal(ctx._state.listeners.get('loader/volatile-update').size, 0)

  // Late volatile-update event after dispose
  const prevVersion = dc.getVersion()
  orderCell.set(9999)
  ctx.emit('loader/volatile-update')
  assert.equal(dc.getVersion(), prevVersion)
  assert.equal(timerRan, false)
})

test('11. dsh-creative-orchestrator apply() supports volatile config, loader/volatile-update, and dispose', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-orch-volatile-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const ctx = createMockCordisCtx()
  const timeoutCell = createVolatileCell(15000)
  const out = apply(ctx, { dataRoot: root, externalProviderTimeoutMs: timeoutCell })

  assert.equal(out.config.externalProviderTimeoutMs, 15000)
  assert.equal(out.dynamicConfig.getVersion(), 1)

  timeoutCell.set(45000)
  ctx.emit('loader/volatile-update')
  assert.equal(out.config.externalProviderTimeoutMs, 45000)
  assert.equal(out.dynamicConfig.getVersion(), 2)

  // Invalid update rolls back
  const bad = out.dynamicConfig.applyUpdate({ externalProviderTimeoutMs: -10 })
  assert.equal(bad.ok, false)
  assert.equal(bad.rolledBack, true)
  assert.equal(out.config.externalProviderTimeoutMs, 45000)

  // Dispose cleans up
  ctx.dispose()
  assert.equal(out.lifecycle.isDisposed(), true)
  assert.equal(ctx._state.registeredTools.length, 0)
})

test("12. deep equality prevents spurious version bumps on identical array volatile cells", () => {
  const ctx = createMockCordisCtx()
  const rootsCell = { get: () => ["/tmp/a", "/tmp/b"] }
  const dc = createDynamicConfig({
    ctx,
    rawConfig: { mediaRoots: rootsCell },
    defaults: {},
    pluginId: "deep-eq-plugin",
  })
  assert.equal(dc.getVersion(), 1)
  const res = dc.refresh()
  assert.equal(res.unchanged, true)
  assert.equal(dc.getVersion(), 1)
  dc.dispose()
})

test("13. dsh-creative-orchestrator repeated apply is idempotent and compact->full expands tools", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "dsh-orch-r710-"))
  t.after(() => rm(root, { recursive: true, force: true }))
  const ctx = createMockCordisCtx()
  const surfaceCell = createVolatileCell("compact")
  const out1 = apply(ctx, { dataRoot: root, pipelineMode: 'studio', toolSurface: surfaceCell })
  const out2 = apply(ctx, { dataRoot: root, pipelineMode: 'studio', toolSurface: surfaceCell })
  assert.equal(out1, out2)
  const compactCount = ctx._state.registeredTools.length
  assert.ok(compactCount > 0, 'compact surface must register tools')

  surfaceCell.set("full")
  ctx.emit("loader/volatile-update")

  const fullCount = ctx._state.registeredTools.length
  assert.ok(fullCount >= 178, `full surface must register at least 178 tools; got ${fullCount}`)
  assert.ok(
    compactCount * 5 < fullCount,
    `compact surface must remain below 20% of full surface; compact=${compactCount}, full=${fullCount}`
  )
  ctx.dispose()
})
