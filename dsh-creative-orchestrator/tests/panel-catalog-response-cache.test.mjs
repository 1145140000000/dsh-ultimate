// r73 (GPT): capability revision changes invalidate serialized response.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computePanelCapabilityRevision,
  resolvePanelCatalogCapabilities,
} from '../lib/panel-catalog.js'

function makeCatalog(status = 'pending') {
  return {
    ok: true, total: 1, counts: {},
    executionCounts: { render: 0, compute: 0, none: 1 },
    executable: 0, wired: [], computeWired: [],
    panels: [{
      panelId: 'examplePanel', candidateExecution: 'compute',
      execution: null, backend: null, operation: null,
      module: 'lib/example.js', entry: null,
      capability: { status, reason: null, module: 'lib/example.js', entry: null },
    }],
  }
}

test('capability revision is stable for same projection, changes on status flip', async () => {
  const adapter = {
    async describePanel() {
      return { ok: true, capability: { status: 'available', reason: null, module: 'lib/example.js', entry: 'buildExampleSnapshot' } }
    },
  }
  const a = makeCatalog()
  await resolvePanelCatalogCapabilities(a, adapter)
  const b = makeCatalog()
  await resolvePanelCatalogCapabilities(b, adapter)
  assert.equal(a.capabilityRevision, b.capabilityRevision)
  assert.equal(a.capabilityRevision, computePanelCapabilityRevision(a))

  const c = makeCatalog()
  c.panels[0].capability = { status: 'unavailable', reason: 'no-entry', module: 'lib/example.js', entry: null }
  assert.notEqual(computePanelCapabilityRevision(c), a.capabilityRevision)
})
