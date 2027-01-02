// r73 (GPT): bounded compute pool — concurrency cap, queue, failure isolation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

function fakeExecutor(handler) {
  return {
    available: () => true,
    form: () => ({ ok: false, fields: [] }),
    describe: async () => ({ ok: true }),
    execute: handler,
  }
}

test('compute pool caps concurrency at 4 and queues the rest', async () => {
  let active = 0
  let maxActive = 0
  const adapter = createPanelExecutionAdapter({
    effectcraftJobs: null,
    computeExecutor: fakeExecutor(async () => {
      active++
      maxActive = Math.max(maxActive, active)
      await new Promise(r => setTimeout(r, 30))
      active--
      return { ok: true, result: {}, entry: 'e', module: 'lib/x.js', durationMs: 30 }
    }),
  })
  const results = await Promise.all(
    Array.from({ length: 8 }, () => adapter.executeCompute({ panelId: 'xPanel' })),
  )
  assert.ok(results.every(r => r.ok))
  assert.ok(maxActive <= 4, `maxActive=${maxActive}`)
})

test('compute failure is isolated, queue keeps working', async () => {
  let calls = 0
  const adapter = createPanelExecutionAdapter({
    effectcraftJobs: null,
    computeExecutor: fakeExecutor(async () => {
      calls++
      if (calls === 1) return { ok: false, error: 'boom' }
      return { ok: true, result: {}, entry: 'e', module: 'lib/x.js', durationMs: 1 }
    }),
  })
  const first = await adapter.executeCompute({ panelId: 'xPanel' })
  const second = await adapter.executeCompute({ panelId: 'xPanel' })
  assert.equal(first.ok, false)
  assert.equal(second.ok, true)
})
