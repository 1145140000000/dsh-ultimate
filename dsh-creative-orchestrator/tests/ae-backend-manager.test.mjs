import test from 'node:test'
import assert from 'node:assert/strict'

import { createAeBackendManager } from '../lib/ae-backend-manager.js'

function makeBae(overrides = {}) {
  const calls = {
    detect: 0,
    capabilities: 0,
    render: [],
    exportAep: [],
    health: 0
  }

  const defaults = {
    async detect() {
      calls.detect += 1
      return { ok: true, available: true, version: '1.0.0' }
    },

    async capabilities() {
      calls.capabilities += 1
      return {
        backend: 'bae',
        available: true,
        render: true,
        exportAep: true
      }
    },

    async render(input) {
      return {
        ok: true,
        backend: 'bae',
        output: input.output || '/tmp/bae-render.png'
      }
    },

    async exportAep(input) {
      return {
        ok: true,
        backend: 'bae',
        output: input.output || '/tmp/bae-export.aep'
      }
    },

    async health() {
      calls.health += 1
      return {
        ok: true,
        available: true,
        backend: 'bae',
        gpuName: 'Test GPU'
      }
    }
  }

  const implementation = {
    ...defaults,
    ...overrides
  }

  const backend = {
    ...implementation,

    async render(input) {
      calls.render.push(input)
      return implementation.render(input)
    },

    async exportAep(input) {
      calls.exportAep.push(input)
      return implementation.exportAep(input)
    }
  }

  return { backend, calls }
}

function makeEc(overrides = {}) {
  const calls = {
    capabilities: 0,
    renderFrame: [],
    exportProject: []
  }

  const backend = {
    async capabilities() {
      calls.capabilities += 1
      return {
        backend: 'ec',
        available: true,
        render: true,
        exportAep: true
      }
    },

    async renderFrame(input) {
      calls.renderFrame.push(input)
      return {
        ok: true,
        backend: 'ec',
        output: input.output || '/tmp/ec-render.png'
      }
    },

    async exportProject(input) {
      calls.exportProject.push(input)
      return {
        ok: true,
        backend: 'ec',
        output: input.output || '/tmp/ec-export.aep'
      }
    },

    ...overrides
  }

  return { backend, calls }
}

test('creates manager with auto preference by default', () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  assert.equal(manager.getPreferred(), 'auto')
  assert.equal(manager.getSelectedBackend(), null)
})

test('rejects an invalid initial preference', () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()

  assert.throws(
    () => createAeBackendManager({
      baeBackend: bae,
      ecBackend: ec,
      preferred: 'invalid'
    }),
    TypeError
  )
})

test('setPreferred accepts auto, bae and ec', () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()
  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  assert.equal(manager.setPreferred('bae'), 'bae')
  assert.equal(manager.getPreferred(), 'bae')

  assert.equal(manager.setPreferred('ec'), 'ec')
  assert.equal(manager.getPreferred(), 'ec')

  assert.equal(manager.setPreferred('auto'), 'auto')
  assert.equal(manager.getPreferred(), 'auto')
})

test('setPreferred rejects invalid values without changing current preference', () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()
  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec,
    preferred: 'ec'
  })

  assert.throws(() => manager.setPreferred('invalid'), TypeError)
  assert.equal(manager.getPreferred(), 'ec')

  assert.throws(() => manager.setPreferred('BAE'), TypeError)
  assert.equal(manager.getPreferred(), 'ec')

  assert.throws(() => manager.setPreferred(null), TypeError)
  assert.equal(manager.getPreferred(), 'ec')
})

test('auto mode selects BAE first when BAE render succeeds', async () => {
  const { backend: bae, calls: baeCalls } = makeBae()
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const input = {
    project: '/tmp/project.bae',
    comp: '/comps/main',
    frame: 15,
    output: '/tmp/frame.png'
  }

  const result = await manager.render(input)

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'bae')
  assert.equal(manager.getSelectedBackend(), 'bae')
  assert.deepEqual(baeCalls.render, [input])
  assert.equal(ecCalls.renderFrame.length, 0)
})

test('auto mode falls back to EC after BAE render failure and preserves BAE failure reason', async () => {
  const { backend: bae, calls: baeCalls } = makeBae({
    async render() {
      const error = new Error('BAE render process failed')
      error.code = 'bae_process_failed'
      error.failureReason = 'bae_process_failed'
      throw error
    }
  })
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const input = {
    project: '/tmp/project.bae',
    comp: '/comps/main',
    frame: 15,
    output: '/tmp/frame.png'
  }

  const result = await manager.render(input)

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'ec')
  assert.equal(result.fallback, true)
  assert.equal(result.fallbackFrom, 'bae')
  assert.equal(result.fallbackReason, 'bae_process_failed')
  assert.equal(result.baeFailure.failureReason, 'bae_process_failed')
  assert.equal(manager.getSelectedBackend(), 'ec')
  assert.deepEqual(baeCalls.render, [input])
  assert.deepEqual(ecCalls.renderFrame, [input])
  assert.equal(manager.getLastFailureReason(), 'bae_process_failed')
})

test('auto mode falls back to EC when BAE returns an unsuccessful result', async () => {
  const { backend: bae } = makeBae({
    async render() {
      return {
        ok: false,
        error: 'No usable rendering adapter',
        code: 'bae_no_gpu',
        failureReason: 'bae_no_gpu'
      }
    }
  })
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'ec')
  assert.equal(result.fallback, true)
  assert.equal(result.fallbackReason, 'bae_no_gpu')
  assert.equal(ecCalls.renderFrame.length, 1)
})

test('auto mode retains both failures when BAE and EC render fail', async () => {
  const { backend: bae } = makeBae({
    async render() {
      const error = new Error('BAE unavailable')
      error.failureReason = 'bae_missing_library'
      throw error
    }
  })
  const { backend: ec } = makeEc({
    async renderFrame() {
      const error = new Error('EC render failed')
      error.failureReason = 'ec_render_failed'
      throw error
    }
  })

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, false)
  assert.equal(result.fallbackAttempted, true)
  assert.equal(result.failureReason, 'bae_missing_library')
  assert.equal(result.baeFailure.failureReason, 'bae_missing_library')
  assert.equal(result.ecFailure.failureReason, 'ec_render_failed')
  assert.match(result.error, /BAE unavailable/)
  assert.match(result.error, /EC render failed/)
  assert.equal(manager.getSelectedBackend(), null)
  assert.equal(manager.getLastFailureReason(), 'bae_missing_library')
})

test('explicit BAE preference does not fall back to EC', async () => {
  const { backend: bae } = makeBae({
    async render() {
      const error = new Error('BAE failed')
      error.failureReason = 'bae_process_failed'
      throw error
    }
  })
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec,
    preferred: 'bae'
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, false)
  assert.equal(result.backend, 'bae')
  assert.equal(result.failureReason, 'bae_process_failed')
  assert.equal(result.fallbackAttempted, undefined)
  assert.equal(ecCalls.renderFrame.length, 0)
  assert.equal(manager.getSelectedBackend(), null)
})

test('explicit EC preference delegates render to renderFrame only', async () => {
  const { backend: bae, calls: baeCalls } = makeBae()
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec,
    preferred: 'ec'
  })

  const input = {
    project: '/tmp/project.bae',
    comp: '/comps/main',
    frame: 42,
    output: '/tmp/ec-frame.png'
  }

  const result = await manager.render(input)

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'ec')
  assert.deepEqual(ecCalls.renderFrame, [input])
  assert.equal(baeCalls.render.length, 0)
  assert.equal(manager.getSelectedBackend(), 'ec')
})

test('explicit EC preference delegates exportAep to exportProject only', async () => {
  const { backend: bae, calls: baeCalls } = makeBae()
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec,
    preferred: 'ec'
  })

  const input = {
    project: '/tmp/project.bae',
    output: '/tmp/final.aep',
    version: '2024'
  }

  const result = await manager.exportAep(input)

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'ec')
  assert.deepEqual(ecCalls.exportProject, [input])
  assert.equal(baeCalls.exportAep.length, 0)
  assert.equal(manager.getSelectedBackend(), 'ec')
})

test('auto export falls back from BAE exportAep to EC exportProject', async () => {
  const { backend: bae, calls: baeCalls } = makeBae({
    async exportAep() {
      const error = new Error('BAE export unavailable')
      error.failureReason = 'bae_process_failed'
      throw error
    }
  })
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const input = {
    project: '/tmp/project.bae',
    output: '/tmp/final.aep'
  }

  const result = await manager.exportAep(input)

  assert.equal(result.ok, true)
  assert.equal(result.backend, 'ec')
  assert.equal(result.fallback, true)
  assert.equal(result.fallbackReason, 'bae_process_failed')
  assert.deepEqual(baeCalls.exportAep, [input])
  assert.deepEqual(ecCalls.exportProject, [input])
})

test('detect reports BAE and EC independently', async () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc({
    async capabilities() {
      return { available: true, backend: 'ec' }
    }
  })

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.detect()

  assert.equal(result.ok, true)
  assert.equal(result.available.bae, true)
  assert.equal(result.available.ec, true)
  assert.equal(result.bae.backend, 'bae')
  assert.equal(result.ec.backend, 'ec')
})

test('detect reports an unavailable BAE backend without throwing', async () => {
  const { backend: bae } = makeBae({
    async detect() {
      const error = new Error('BAE executable not found')
      error.code = 'bae_missing_library'
      throw error
    }
  })
  const { backend: ec } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.detect()

  assert.equal(result.bae.available, false)
  assert.equal(result.ec.available, true)
  assert.equal(result.ok, true)
  assert.equal(result.bae.error, 'BAE executable not found')
})

test('capabilities exposes both backend capability records', async () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.capabilities()

  assert.equal(result.bae.backend, 'bae')
  assert.equal(result.ec.backend, 'ec')
  assert.equal(result.bae.render, true)
  assert.equal(result.ec.render, true)
  assert.equal(result.render, true)
  assert.equal(result.exportAep, true)
})

test('health reports backend health and the current preference', async () => {
  const { backend: bae } = makeBae()
  const { backend: ec } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec,
    preferred: 'auto'
  })

  const result = await manager.health()

  assert.equal(result.ok, true)
  assert.equal(result.status, 'ready')
  assert.equal(result.preferred, 'auto')
  assert.equal(result.bae.ok, true)
  assert.equal(result.ec.ok, true)
})

test('health handles missing EC backend without throwing', async () => {
  const { backend: bae } = makeBae()

  const manager = createAeBackendManager({
    baeBackend: bae
  })

  const result = await manager.health()

  assert.equal(result.bae.ok, true)
  assert.equal(result.ec.available, false)
  assert.equal(result.ok, true)
})

test('changing preference clears the selected backend and stale failure state', async () => {
  const { backend: bae } = makeBae({
    async render() {
      const error = new Error('BAE failed')
      error.failureReason = 'bae_process_failed'
      throw error
    }
  })
  const { backend: ec } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, true)
  assert.equal(manager.getSelectedBackend(), 'ec')
  assert.equal(manager.getLastFailureReason(), 'bae_process_failed')

  manager.setPreferred('bae')

  assert.equal(manager.getPreferred(), 'bae')
  assert.equal(manager.getSelectedBackend(), null)
  assert.equal(manager.getLastFailureReason(), null)
  assert.equal(manager.getLastFailure(), null)
})

test('missing EC renderFrame produces a structured explicit-EC failure', async () => {
  const { backend: bae } = makeBae()
  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: {
      async capabilities() {
        return { available: true }
      }
    },
    preferred: 'ec'
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, false)
  assert.equal(result.backend, 'ec')
  assert.match(result.error, /renderFrame/)
})

test('missing EC exportProject produces a structured explicit-EC failure', async () => {
  const { backend: bae } = makeBae()
  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: {
      async capabilities() {
        return { available: true }
      }
    },
    preferred: 'ec'
  })

  const result = await manager.exportAep({
    project: '/tmp/project.bae',
    output: '/tmp/final.aep'
  })

  assert.equal(result.ok, false)
  assert.equal(result.backend, 'ec')
  assert.match(result.error, /exportProject/)
})

test('manager forwards cancellation and timeout options unchanged to BAE factory', () => {
  const { backend: ec } = makeEc()
  let receivedOptions

  const manager = createAeBackendManager({
    ecBackend: ec,
    baePath: '/opt/bae/bin/bae',
    renderTimeoutMs: 45678,
    createBaeBackend(options) {
      receivedOptions = options
      return makeBae().backend
    }
  })

  assert.equal(typeof manager.render, 'function')
  assert.equal(receivedOptions.binaryPath, '/opt/bae/bin/bae')
  assert.equal(receivedOptions.baePath, '/opt/bae/bin/bae')
  assert.equal(receivedOptions.timeoutMs, 45678)
  assert.equal(receivedOptions.renderTimeoutMs, 45678)
})

test('successful partial BAE render is not treated as a backend failure', async () => {
  const partial = {
    ok: true,
    partial: true,
    backend: 'bae',
    output: '/tmp/partial.png',
    failed_effects: ['blur'],
    failed_footage: ['missing.mov'],
    undrawn_text: ['Title'],
    missing_fonts: ['ArialMT']
  }

  const { backend: bae } = makeBae({
    async render() {
      return partial
    }
  })
  const { backend: ec, calls: ecCalls } = makeEc()

  const manager = createAeBackendManager({
    baeBackend: bae,
    ecBackend: ec
  })

  const result = await manager.render({
    project: '/tmp/project.bae',
    comp: '/comps/main'
  })

  assert.equal(result.ok, true)
  assert.equal(result.partial, true)
  assert.deepEqual(result.failed_effects, ['blur'])
  assert.deepEqual(result.failed_footage, ['missing.mov'])
  assert.deepEqual(result.undrawn_text, ['Title'])
  assert.deepEqual(result.missing_fonts, ['ArialMT'])
  assert.equal(ecCalls.renderFrame.length, 0)
})
