import test from 'node:test'
import assert from 'node:assert/strict'

import {
  serializePanelCatalogResponse,
  serializePanelCatalogResponseBuffer,
} from '../lib/panel-catalog.js'

function makeCatalog() {
  return {
    staticFingerprint: 'buffer-test-static-v1',
    capabilityRevision: 'buffer-test-capability-v1',
    savedValuesRevision: 'buffer-test-saved-v1',
    counts: {},
    executionCounts: {},
    executable: [],
    wired: [],
    computeWired: [],
    panels: [],
  }
}

test('response Buffer cache reuses the same Buffer for an identical response', () => {
  const catalog = makeCatalog()

  const first = serializePanelCatalogResponseBuffer(catalog)
  const second = serializePanelCatalogResponseBuffer(catalog)

  assert.ok(Buffer.isBuffer(first))
  assert.strictEqual(second, first)
  assert.equal(first.toString('utf8'), serializePanelCatalogResponse(catalog))
})

test('response Buffer cache returns a different Buffer when response changes', () => {
  const firstCatalog = makeCatalog()
  const secondCatalog = makeCatalog()

  secondCatalog.capabilityRevision = 'buffer-test-capability-v2'

  const first = serializePanelCatalogResponseBuffer(firstCatalog)
  const second = serializePanelCatalogResponseBuffer(secondCatalog)

  assert.ok(Buffer.isBuffer(first))
  assert.ok(Buffer.isBuffer(second))
  assert.notStrictEqual(second, first)
  assert.notEqual(second.toString('utf8'), first.toString('utf8'))
})

test('response Buffer contains the same JSON payload as the string API', () => {
  const catalog = makeCatalog()
  catalog.panels = [
    {
      panelId: 'example-panel',
      candidateExecution: 'render',
      capability: { status: 'available' },
    },
  ]

  const stringBody = serializePanelCatalogResponse(catalog)
  const bufferBody = serializePanelCatalogResponseBuffer(catalog)

  assert.equal(bufferBody.toString('utf8'), stringBody)
  assert.deepEqual(JSON.parse(bufferBody.toString('utf8')), JSON.parse(stringBody))
})
