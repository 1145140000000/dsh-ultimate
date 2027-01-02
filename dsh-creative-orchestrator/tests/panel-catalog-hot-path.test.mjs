// r71 (GPT) hot-path regressions, adapted to actual catalog shape:
// executable is a number, describe returns capability {status,module,entry}.
import test from 'node:test'
import assert from 'node:assert/strict'

import {
  serializePanelCatalogResponse,
  resolvePanelCatalogCapabilities,
} from '../lib/panel-catalog.js'

function makeCatalog() {
  const panel = {
    panelId: 'examplePanel',
    candidateExecution: 'compute',
    execution: null,
    backend: null,
    operation: null,
    module: 'lib/example.js',
    entry: null,
    capability: { status: 'pending', reason: null, module: 'lib/example.js', entry: null },
  }
  return {
    ok: true,
    total: 1,
    counts: {},
    executionCounts: { render: 0, compute: 0, none: 1 },
    executable: 0,
    wired: [],
    computeWired: [],
    panels: [panel],
  }
}

test('capabilities are resolved again for each request', async () => {
  let calls = 0
  const adapter = {
    async describePanel() {
      calls += 1
      return {
        ok: true,
        capability: {
          status: 'available',
          reason: null,
          module: 'lib/example.js',
          entry: `entry${calls}`,
        },
      }
    },
  }
  const first = makeCatalog()
  await resolvePanelCatalogCapabilities(first, adapter)
  assert.equal(calls, 1)
  assert.equal(first.panels[0].entry, 'entry1')
  assert.equal(first.panels[0].capability.status, 'available')

  const second = makeCatalog()
  await resolvePanelCatalogCapabilities(second, adapter)
  assert.equal(calls, 2)
  assert.equal(second.panels[0].entry, 'entry2')
})

test('serialized catalog without static identity reflects mutations', () => {
  const catalog = makeCatalog()
  catalog.panels[0].execution = 'compute'
  catalog.panels[0].entry = 'buildExampleSnapshot'
  catalog.panels[0].capability = {
    status: 'available', reason: null,
    module: 'lib/example.js', entry: 'buildExampleSnapshot',
  }
  const first = serializePanelCatalogResponse(catalog)
  assert.equal(JSON.parse(first).panels[0].entry, 'buildExampleSnapshot')

  catalog.savedValues = { examplePanel: { quality: 'high' } }
  const second = serializePanelCatalogResponse(catalog)
  assert.deepEqual(JSON.parse(second).savedValues, {
    examplePanel: { quality: 'high' },
  })
})

test('total timeout prevents late describe mutating returned catalog', async () => {
  let releaseDescribe
  const adapter = {
    describePanel() {
      return new Promise(resolve => { releaseDescribe = resolve })
    },
  }
  const catalog = makeCatalog()
  await resolvePanelCatalogCapabilities(catalog, adapter, {
    workerCount: 1,
    itemTimeoutMs: 10000,
    totalTimeoutMs: 20,
  })
  assert.equal(catalog.panels[0].capability.status, 'unavailable')
  assert.equal(catalog.panels[0].capability.reason, 'total-timeout')
  const returned = { ...catalog.panels[0].capability }

  releaseDescribe?.({
    ok: true,
    capability: {
      status: 'available', reason: null,
      module: 'lib/example.js', entry: 'lateEntry',
    },
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(catalog.panels[0].capability, returned)
  assert.notEqual(catalog.panels[0].entry, 'lateEntry')
})
