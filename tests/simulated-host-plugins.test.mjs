import test from 'node:test'
import assert from 'node:assert/strict'

function volatileCell(initial) {
  let value = initial
  return {
    get() { return value },
    set(next) { value = next },
  }
}

function assertToolManifest(tools, expectedNames) {
  const actualNames = tools.map((t) => t.name)
  assert.equal(new Set(actualNames).size, actualNames.length, 'duplicate tool registration detected')
  assert.deepEqual(actualNames, expectedNames)
  for (const t of tools) {
    assert.equal(typeof t.name, 'string')
    assert.ok(t.name.length > 0)
    assert.equal(typeof t.description, 'string')
    assert.ok(t.description.length > 0, `missing description on ${t.name}`)
    assert.equal(typeof t.execute, 'function', `missing execute() on ${t.name}`)
    assert.ok(t.parameters !== undefined, `missing parameters schema on ${t.name}`)
  }
}

function createSimHostCtx() {
  const listeners = new Map()
  const tools = []
  const sections = []
  const contexts = []
  const routes = []
  const settings = {
    writable: true,
    describe: () => [],
    mutate: async () => {},
  }
  const ctx = {
    logger: { info() {}, warn() {}, error() {}, debug() {} },
    get: () => undefined,
    effect(fn) { return fn() },
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event).add(fn)
      return () => listeners.get(event)?.delete(fn)
    },
    emit(event, ...args) {
      for (const fn of [...(listeners.get(event) || [])]) fn(...args)
    },
    tools: {
      register(t) {
        tools.push(t)
        return () => {
          const i = tools.indexOf(t)
          if (i >= 0) tools.splice(i, 1)
        }
      },
    },
    systemPrompt: {
      section(s) {
        sections.push(s)
        return () => {
          const i = sections.indexOf(s)
          if (i >= 0) sections.splice(i, 1)
        }
      },
      context(c) {
        contexts.push(c)
        return () => {
          const i = contexts.indexOf(c)
          if (i >= 0) contexts.splice(i, 1)
        }
      },
    },
    inject(deps, cb) {
      if (Array.isArray(deps) && deps.includes('connection')) {
        cb({
          effect: ctx.effect,
          settings,
          connection: {
            fetch: {
              register(r) {
                routes.push(r)
                return () => {
                  const i = routes.indexOf(r)
                  if (i >= 0) routes.splice(i, 1)
                }
              },
            },
          },
        })
      }
    },
    dispose() {
      ctx.emit('dispose')
    },
    _state: { listeners, tools, sections, contexts, routes },
  }
  return ctx
}

import { existsSync } from 'node:fs'
const hasAipjPreset = existsSync(new URL('../dsh-aipj-preset/index.js', import.meta.url))

test('Simulated Host: dsh-aipj-preset hot-updates prompt orders/flags, tools, and cleans up on dispose', { skip: !hasAipjPreset && 'optional dsh-aipj-preset not present in archive' }, async () => {
  const { apply } = await import('../dsh-aipj-preset/index.js')
  const ctx = createSimHostCtx()

  const enableKernel = volatileCell(true)
  const kernelOrder = volatileCell(10300)
  const injectMemory = volatileCell(true)
  const memoryBudgetChars = volatileCell(1200)

  const lc = apply(ctx, {
    enableKernel,
    enableReinforce: volatileCell(true),
    kernelOrder,
    reinforceOrder: volatileCell(10400),
    memoryOrder: volatileCell(10250),
    injectMemory,
    autoPurge: volatileCell(true),
    autoWorkspace: volatileCell(false),
    memoryBudgetChars,
    purgeCooldownMs: volatileCell(60000),
  })

  // Repeated apply on same ctx does not double-register
  const lc2 = apply(ctx, {})
  assert.equal(lc, lc2)
  assert.equal(ctx._state.tools.length, 2)

  const profileTool = ctx._state.tools.find((t) => t.name === 'aipj_profile')
  const memoryTool = ctx._state.tools.find((t) => t.name === 'aipj_memory')
  assert.equal(profileTool.execute({}).config.kernelOrder, 10300)
  assert.equal(memoryTool.execute({ action: 'status' }).injected.budgetChars, 1200)

  // Hot-update volatile cells
  kernelOrder.set(10355)
  memoryBudgetChars.set(2400)
  ctx.emit('loader/volatile-update')

  assert.equal(profileTool.execute({}).config.kernelOrder, 10355)
  assert.equal(profileTool.execute({}).configVersion, 2)
  assert.equal(memoryTool.execute({ action: 'status' }).injected.budgetChars, 2400)
  assert.ok(ctx._state.sections.some((s) => s.name === 'aipj:kernel' && s.order === 10355))

  // Disable kernel section -> disposed from systemPrompt
  enableKernel.set(false)
  ctx.emit('loader/volatile-update')
  assert.equal(ctx._state.sections.some((s) => s.name === 'aipj:kernel'), false)

  // Dispose cleans up everything and ignores late events
  ctx.dispose()
  assert.equal(ctx._state.tools.length, 0)
  assert.equal(ctx._state.sections.length, 0)
  assert.equal(ctx._state.routes.length, 0)
  const verBefore = lc.dynamicConfig.getVersion()
  kernelOrder.set(10900)
  ctx.emit('loader/volatile-update')
  assert.equal(lc.dynamicConfig.getVersion(), verBefore)
})

test('Simulated Host: dsh-atomstudy hot-updates masterEnabled, skillOrder, tool configs, and WebUI routes', async () => {
  const { apply } = await import('../dsh-creative-orchestrator/modules/atomstudy/index.js')
  const ctx = createSimHostCtx()

  const masterEnabled = volatileCell(true)
  const skillOrder = volatileCell(9800)
  const enableWebUI = volatileCell(true)
  const reviewThreshold = volatileCell(80)

  // Explicit studio mode for legacy full-tool hot-update verification
  const lc = apply(ctx, {
    masterEnabled,
    enableSkill: volatileCell(true),
    skillOrder,
    enableWebUI,
    reviewThreshold,
    pipelineMode: 'studio',
  })

  assertToolManifest(ctx._state.tools, [
    'atomstudy_probe',
    'atomstudy_learn_video',
    'atomstudy_todo',
    'atomstudy_skill_pack',
    'atomstudy_review',
    'atomstudy_tunnel',
    'atomstudy_open',
    'atomstudy_moodreel_distill',
    'atomstudy_moodreel_compare',
  ])
  assert.equal(ctx._state.sections.length, 1)
  assert.equal(ctx._state.sections[0].order, 9800)

  // Hot-update skillOrder & reviewThreshold
  skillOrder.set(9850)
  reviewThreshold.set(92)
  ctx.emit('loader/volatile-update')

  assert.equal(ctx._state.sections[0].order, 9850)
  const probeTool = ctx._state.tools.find((t) => t.name === 'atomstudy_probe')
  const reviewTool = ctx._state.tools.find((t) => t.name === 'atomstudy_review')
  const revRes = await reviewTool.execute({ scores: { clarity: 4 } })
  assert.equal(revRes.threshold, 92)

  // Disable masterEnabled -> skill removed, tool calls return module-off
  masterEnabled.set(false)
  ctx.emit('loader/volatile-update')
  assert.equal(ctx._state.sections.length, 0)
  const offRes = await probeTool.execute({})
  assert.equal(offRes.enabled, false)

  // Invalid update rolls back
  const bad = lc.dynamicConfig.applyUpdate({ reviewThreshold: 'not-a-number' })
  assert.equal(bad.ok, false)
  assert.equal(bad.rolledBack, true)
  assert.equal(lc.dynamicConfig.get().reviewThreshold, 92)

  ctx.dispose()
  assert.equal(ctx._state.tools.length, 0)
  assert.equal(ctx._state.routes.length, 0)
})

test('Simulated Host: dsh-svg-motion hot-updates canvas, stylePreset, skillOrder, and tool toggles', async () => {
  const { apply } = await import('../dsh-creative-orchestrator/modules/svg-motion/index.js')
  const ctx = createSimHostCtx()

  const masterEnabled = volatileCell(true)
  const skillOrder = volatileCell(9500)
  const canvasWidth = volatileCell(1920)
  const stylePreset = volatileCell('editorial-natural')
  const enableStyleLibrary = volatileCell(true)

  const lc = apply(ctx, {
    masterEnabled,
    enableSkill: volatileCell(true),
    skillOrder,
    enableWorkflowTools: volatileCell(true),
    enableDistill: volatileCell(true),
    enableStyleLibrary,
    stylePreset,
    canvasWidth,
  })

  const expectedSvgTools = [
    'svg_motion_profile',
    'svg_motion_art_direction',
    'svg_motion_plan',
    'svg_motion_brief',
    'svg_motion_style',
    'svg_motion_reference_catalog',
    'svg_motion_chat_ui',
    'svg_motion_storyboard',
    'svg_motion_transition',
    'svg_motion_prompts',
    'svg_motion_score',
    'svg_motion_task',
    'svg_distill_ingest',
    'svg_req_extract',
    'svg_distill_emit',
  ]
  assertToolManifest(ctx._state.tools, expectedSvgTools)
  assert.equal(ctx._state.sections.length, 2)

  const profileTool = ctx._state.tools.find((t) => t.name === 'svg_motion_profile')
  const styleTool = ctx._state.tools.find((t) => t.name === 'svg_motion_style')
  assert.equal(profileTool.execute({}).canvas.width, 1920)
  assert.equal(profileTool.execute({}).styleLibrary.defaults.styleId, 'editorial-natural')

  // Hot-update canvasWidth, stylePreset, skillOrder
  canvasWidth.set(3840)
  stylePreset.set('cyber-glitch')
  skillOrder.set(9555)
  ctx.emit('loader/volatile-update')

  assert.equal(profileTool.execute({}).canvas.width, 3840)
  assert.equal(profileTool.execute({}).styleLibrary.defaults.styleId, 'cyber-glitch')
  assert.equal(profileTool.execute({}).configVersion, 2)
  assert.ok(ctx._state.sections.some((s) => s.name === 'svg-motion:skill' && s.order === 9555))

  // Disable style library -> svg_motion_style returns module-off
  enableStyleLibrary.set(false)
  ctx.emit('loader/volatile-update')
  assert.equal(styleTool.execute({ action: 'list' }).code, 'module-off')

  // Repeated apply does not double-register
  apply(ctx, {})
  assertToolManifest(ctx._state.tools, expectedSvgTools)

  ctx.dispose()
  assert.equal(ctx._state.tools.length, 0)
  assert.equal(ctx._state.sections.length, 0)
  assert.equal(ctx._state.routes.length, 0)
})

test("Simulated Host: settings bridge mutate immediately syncs dynamicConfig without loader/volatile-update", { skip: !hasAipjPreset && "optional dsh-aipj-preset not present in archive" }, async () => {
  const { createAipjBridge } = await import("../dsh-aipj-preset/bridge.js")
  const { apply } = await import("../dsh-aipj-preset/index.js")
  const ctx = createSimHostCtx()
  const state = {
    enableKernel: true, enableReinforce: true, kernelOrder: 10300, reinforceOrder: 10400,
    memoryOrder: 10250, injectMemory: true, autoPurge: true, autoWorkspace: false,
    memoryBudgetChars: 1200, purgeCooldownMs: 60000,
  }
  const settings = {
    writable: true,
    _rev: 1,
    describe: () => [{ ns: "dsh-aipj-preset", value: { ...state }, revision: settings._rev }],
    mutate: async (_ns, ops) => {
      for (const op of ops) state[op.path[0]] = op.value
      settings._rev += 1
    },
  }
  const routes = []
  const customCtx = {
    ...ctx,
    inject(deps, cb) {
      if (Array.isArray(deps) && deps.includes("connection")) {
        cb({
          effect: ctx.effect,
          settings,
          connection: { fetch: { register(r) { routes.push(r); return () => {} } } },
        })
      }
    },
  }
  const lc = apply(customCtx, { ...state })
  const mutateRoute = routes.find((r) => r.path.endsWith("/mutate"))
  assert.ok(mutateRoute)
  const req = new Request("http://localhost" + mutateRoute.path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ revision: 1, ops: [{ op: "set", path: ["kernelOrder"], value: 10480 }] }),
  })
  const res = await (await mutateRoute.fetch(req)).json()
  assert.equal(res.ok, true)
  assert.equal(lc.dynamicConfig.get().kernelOrder, 10480)
  assert.equal(lc.dynamicConfig.getVersion(), 2)
  customCtx.dispose()
})
