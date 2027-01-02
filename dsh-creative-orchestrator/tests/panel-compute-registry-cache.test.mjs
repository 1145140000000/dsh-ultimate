import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  createPanelComputeExecutor,
} from '../lib/panel-compute-registry.js'

const root = fs.mkdtempSync(
  path.join(os.tmpdir(), 'dsh-panel-registry-cache-'),
)

try {
  const libDir = path.join(root, 'lib')
  fs.mkdirSync(libDir, { recursive: true })

  fs.writeFileSync(
    path.join(libDir, 'retry-panel.js'),
    'export const fixture = true\n',
  )

  const ttlMs = 80
  let importCount = 0

  const executor = createPanelComputeExecutor({
    libDir,
    failureCacheTtlMs: ttlMs,

    importModule: async modulePath => {
      assert.equal(
        path.basename(String(modulePath).replace(/^file:\/\//, '')),
        'retry-panel.js',
      )

      importCount += 1

      if (importCount === 1) {
        throw new Error('first import fails')
      }

      return {
        buildRetryPanelSnapshot(input) {
          return { ok: true, input }
        },
      }
    },
  })

  // State 1: first import fails.
  const first = await executor.describe('retryPanelPanel')

  assert.equal(first.ok, false)
  assert.equal(first.capability.status, 'unavailable')
  assert.equal(first.capability.reason, 'import-failed')
  assert.match(first.error, /first import fails/)
  assert.equal(importCount, 1)

  // State 2: within TTL, reuse the same failed panel resolution.
  const second = await executor.describe('retryPanelPanel')

  assert.equal(second.ok, false)
  assert.equal(second.capability.reason, 'import-failed')
  assert.equal(importCount, 1)

  // State 3: after TTL, retry must call importModule again.
  await new Promise(resolve => setTimeout(resolve, ttlMs + 40))

  const third = await executor.describe('retryPanelPanel')

  assert.equal(third.ok, true)
  assert.equal(third.capability.status, 'available')
  assert.equal(third.capability.reason, null)
  assert.equal(
    third.capability.entry,
    'buildRetryPanelSnapshot',
  )
  assert.equal(importCount, 2)

  // Successful module/panel result remains cached.
  const fourth = await executor.describe('retryPanelPanel')

  assert.equal(fourth.ok, true)
  assert.equal(importCount, 2)

  const executed = await executor.execute(
    'retryPanelPanel',
    { amount: 7 },
  )

  assert.equal(executed.ok, true)
  assert.equal(executed.entry, third.capability.entry)
  assert.deepEqual(executed.result, {
    ok: true,
    input: { amount: 7 },
  })

  console.log('panel-compute-registry-cache: all assertions passed')
} finally {
  fs.rmSync(root, { recursive: true, force: true })
}
