import test from 'node:test'
import assert from 'node:assert/strict'
import { createRenderJobRenderer } from '../lib/render-job-renderer.js'

function makeJob(overrides = {}) {
  return {
    jobId: 'rj-test',
    panelId: 'studio',
    operation: 'render',
    parameters: {
      projectPath: '/work/project.aep',
      workDir: '/work',
      comp: 'Main',
      frame: 0,
      resolution: '1920x1080',
      fps: 30,
      durationSec: 5,
    },
    output: {
      outputPath: '/work/output.mp4',
    },
    ...overrides,
  }
}

function fakeBackends({
  baeAvailable = true,
  effectCraftAvailable = true,
  baeRender,
  effectCraftRender,
  baeDetect,
  effectCraftDetect,
} = {}) {
  const calls = {
    baeDetect: 0,
    effectCraftDetect: 0,
    baeRender: 0,
    effectCraftRender: 0,
    baeInputs: [],
    effectCraftInputs: [],
  }

  const bae = {
    async detect() {
      calls.baeDetect++
      return baeDetect
        ? baeDetect()
        : { available: baeAvailable, backend: 'bae', reason: baeAvailable ? null : 'no-gpu' }
    },
    async capabilities() {
      return { available: baeAvailable, backend: 'bae' }
    },
    async render(input) {
      calls.baeRender++
      calls.baeInputs.push(input)
      return baeRender
        ? baeRender(input)
        : { ok: true, backend: 'bae', outputPath: input.outputPath, artifact: { path: input.outputPath, size: 10 } }
    },
  }

  const effectcraft = {
    async detect() {
      calls.effectCraftDetect++
      return effectCraftDetect
        ? effectCraftDetect()
        : { available: effectCraftAvailable, backend: 'effectcraft', reason: effectCraftAvailable ? null : 'missing' }
    },
    async render(input) {
      calls.effectCraftRender++
      calls.effectCraftInputs.push(input)
      return effectCraftRender
        ? effectCraftRender(input)
        : { ok: true, backend: 'effectcraft', outputPath: input.outputPath, artifact: { path: input.outputPath, size: 20 } }
    },
  }

  return { bae, effectcraft, calls }
}

test('R202: BAE healthy success selects BAE and maps job parameters/output', async () => {
  const fake = fakeBackends()
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
    healthTtlMs: 5000,
  })
  const progress = []

  const result = await adapter.renderer(makeJob(), {
    signal: new AbortController().signal,
    onProgress: value => progress.push(value),
  })

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'bae')
  assert.equal(result.outputPath, '/work/output.mp4')
  assert.equal(fake.calls.baeRender, 1)
  assert.equal(fake.calls.effectCraftRender, 0)

  const input = fake.calls.baeInputs[0]
  assert.equal(input.projectPath, '/work/project.aep')
  assert.equal(input.outputPath, '/work/output.mp4')
  assert.equal(input.resolution, '1920x1080')
  assert.equal(input.fps, 30)
  assert.equal(input.durationSec, 5)

  assert.deepEqual(progress.map(item => item.phase), [
    'probe', 'select', 'render', 'done', 'done',
  ])
  assert.equal(progress.at(-1).percent, 100)
})

test('R202: BAE unhealthy selects EffectCraft and records fallback reason', async () => {
  const fake = fakeBackends({ baeAvailable: false, effectCraftAvailable: true })
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })

  const result = await adapter.renderer(makeJob(), {})

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'effectcraft')
  assert.equal(result.fallbackFrom, 'bae')
  assert.equal(result.fallbackReason, 'no-gpu')
  assert.equal(fake.calls.baeRender, 0)
  assert.equal(fake.calls.effectCraftRender, 1)
})

test('R202: BAE render failure falls back once to healthy EffectCraft', async () => {
  const fake = fakeBackends({
    baeRender: async () => ({
      ok: false,
      code: 'bae-gpu-failure',
      error: 'GPU device lost',
    }),
  })
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })

  const result = await adapter.renderer(makeJob(), {})

  assert.equal(result.backend, 'effectcraft')
  assert.equal(result.fallbackFrom, 'bae')
  assert.match(result.fallbackReason, /GPU device lost/)
  assert.equal(fake.calls.baeRender, 1)
  assert.equal(fake.calls.effectCraftRender, 1)
})

test('R202: both unhealthy throws typed renderer-unavailable', async () => {
  const fake = fakeBackends({
    baeAvailable: false,
    effectCraftAvailable: false,
  })
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })

  await assert.rejects(
    adapter.renderer(makeJob(), {}),
    error => {
      assert.equal(error.code, 'renderer-unavailable')
      assert.match(error.message, /No render backend/)
      assert.equal(error.health.available, false)
      return true
    },
  )

  assert.equal(fake.calls.baeRender, 0)
  assert.equal(fake.calls.effectCraftRender, 0)
})

test('R202: BAE abort prevents EffectCraft fallback', async () => {
  const fake = fakeBackends({
    baeRender: async () => {
      const error = new Error('cancelled')
      error.code = 'ABORT_ERR'
      throw error
    },
  })
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })
  const controller = new AbortController()
  controller.abort()

  await assert.rejects(
    adapter.renderer(makeJob(), { signal: controller.signal }),
    error => error.code === 'ABORT_ERR',
  )

  assert.equal(fake.calls.effectCraftRender, 0)
})

test('R202: health probe result is cached until TTL expires', async () => {
  const fake = fakeBackends()
  let clock = 1000
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
    healthTtlMs: 5000,
    now: () => clock,
  })

  await adapter.health()
  await adapter.health()
  assert.equal(fake.calls.baeDetect, 1)
  assert.equal(fake.calls.effectCraftDetect, 1)

  clock += 5001
  await adapter.health()
  assert.equal(fake.calls.baeDetect, 2)
  assert.equal(fake.calls.effectCraftDetect, 2)
})

test('R202: BAE failure plus EffectCraft failure reports both causes', async () => {
  const fake = fakeBackends({
    baeRender: async () => {
      throw new Error('BAE process crashed')
    },
    effectCraftRender: async () => {
      throw new Error('EffectCraft output missing')
    },
  })
  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })

  await assert.rejects(
    adapter.renderer(makeJob(), {}),
    error => {
      assert.equal(error.code, 'render-backends-failed')
      assert.match(error.message, /BAE process crashed/)
      assert.match(error.message, /EffectCraft output missing/)
      return true
    },
  )

  assert.equal(fake.calls.baeRender, 1)
  assert.equal(fake.calls.effectCraftRender, 1)
})

test('R202: abort during BAE render prevents EffectCraft fallback', async () => {
  let markStarted
  let releaseRender

  const started = new Promise(resolve => {
    markStarted = resolve
  })

  const pendingRender = new Promise(resolve => {
    releaseRender = resolve
  })

  const fake = fakeBackends({
    baeRender: async () => {
      markStarted()
      await pendingRender
      const error = new Error('BAE stopped after abort')
      error.code = 'ABORT_ERR'
      throw error
    },
  })

  const adapter = createRenderJobRenderer({
    baeBackend: fake.bae,
    effectCraftBackend: fake.effectcraft,
  })

  const controller = new AbortController()
  const renderPromise = adapter.renderer(makeJob(), {
    signal: controller.signal,
  })

  await started
  controller.abort()
  releaseRender()

  await assert.rejects(
    renderPromise,
    error => error.code === 'ABORT_ERR',
  )

  assert.equal(fake.calls.baeRender, 1)
  assert.equal(fake.calls.effectCraftRender, 0)
})
