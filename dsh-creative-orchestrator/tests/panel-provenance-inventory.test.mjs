import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildPanelProvenance,
  attachPanelProbeResults,
} from '../lib/panel-provenance.js'
import { buildPanelCatalog } from '../lib/panel-catalog.js'

test('inventory supplies fragment IDs and real shard source filenames', () => {
  const inventory = {
    templates: new Map([
      ['alphaPanel', {
        panelId: 'alphaPanel',
        sourceFile: 'panel-shard-01.js',
        template: '<div id="alphaPanel"></div>',
      }],
    ]),
    fragments: new Map([
      ['alphaPanel__1', {
        panelId: 'alphaPanel__1',
        sourceFile: 'panel-shard-07.js',
        template: '<span>fragment</span>',
      }],
      ['alphaPanel__2', {
        panelId: 'alphaPanel__2',
        sourceFile: 'panel-shard-07.js',
        template: '<span>fragment</span>',
      }],
      ['betaPanel__1', {
        panelId: 'betaPanel__1',
        sourceFile: 'panel-shard-09.js',
        template: '<span>fragment</span>',
      }],
    ]),
  }

  const catalog = buildPanelCatalog({
    panelTemplates: new Map([
      ['alphaPanel', '<div id="alphaPanel"></div>'],
    ]),
    inventory,
  })

  assert.equal(catalog.total, 1)
  assert.equal(catalog.panels[0].provenance.kind, 'declared')
  assert.equal(
    catalog.panels[0].provenance.sourceFile,
    'panel-shard-01.js',
  )

  assert.deepEqual(catalog.reconciliation, {
    entries: 4,
    unique: 1,
    fragments: 3,
    inline: 0,
    counts: { A: 0, B: 0, C: 0, D: 1 },
  })

  assert.equal(
    catalog.reconciliation.entries,
    catalog.reconciliation.unique + catalog.reconciliation.fragments,
  )
})

test('probe results map to ok, failed and skipped without conflating statuses', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'okPanel', class: 'B', capability: { status: 'pending' } },
      { panelId: 'failedPanel', class: 'C', capability: { status: 'pending' } },
      { panelId: 'skippedPanel', class: 'D', capability: { status: 'pending' } },
    ],
    probeResults: new Map([
      ['okPanel', { ok: true }],
      ['failedPanel', { ok: false, error: 'module-load-failed' }],
      ['skippedPanel', { status: 'skipped', reason: 'probe-timeout' }],
    ]),
  })

  assert.deepEqual(
    result.panels.map((panel) => panel.probe),
    [
      { status: 'ok', panelClass: 'B' },
      {
        status: 'failed',
        panelClass: 'C',
        reason: 'module-load-failed',
      },
      {
        status: 'skipped',
        panelClass: 'D',
        reason: 'probe-timeout',
      },
    ],
  )
})

test('metadata resolves render and unavailable probes without an async result', () => {
  const result = buildPanelProvenance({
    panels: [
      {
        panelId: 'renderPanel',
        class: 'A',
        execution: 'render',
        capability: { status: 'available' },
      },
      {
        panelId: 'unavailablePanel',
        class: 'D',
        execution: null,
        capability: {
          status: 'unavailable',
          reason: 'module-missing',
        },
      },
      {
        panelId: 'pendingPanel',
        class: 'C',
        capability: { status: 'pending' },
      },
    ],
  })

  assert.deepEqual(
    result.panels.map((panel) => panel.probe.status),
    ['ok', 'failed', 'skipped'],
  )

  assert.equal(result.panels[1].probe.reason, 'module-missing')
})

test('async probe results can be attached after synchronous catalog construction', () => {
  const catalog = {
    panels: [
      { panelId: 'computePanel', class: 'B' },
      { panelId: 'otherPanel', class: 'D' },
    ],
  }

  const returned = attachPanelProbeResults(catalog, new Map([
    ['computePanel', { ok: true }],
    ['otherPanel', { ok: false, error: 'describe-failed' }],
  ]))

  assert.equal(returned, catalog)
  assert.deepEqual(catalog.panels.map((panel) => panel.probe), [
    { status: 'ok', panelClass: 'B' },
    {
      status: 'failed',
      panelClass: 'D',
      reason: 'describe-failed',
    },
  ])
})

test('legacy buildPanelCatalog call remains valid without inventory', () => {
  const catalog = buildPanelCatalog({
    panelTemplates: new Map([
      ['legacyPanel', '<div id="legacyPanel"></div>'],
    ]),
  })

  assert.equal(catalog.ok, true)
  assert.equal(catalog.total, 1)
  assert.equal(catalog.panels[0].provenance.kind, 'declared')
  assert.equal(catalog.panels[0].provenance.sourceFile, null)
  assert.equal(catalog.reconciliation.entries, 1)
  assert.equal(catalog.reconciliation.unique, 1)
  assert.equal(catalog.reconciliation.fragments, 0)
})

test('3388 panel total remains unchanged while three fragments reconcile separately', () => {
  const panelTemplates = new Map()
  const inventoryTemplates = new Map()

  for (let i = 0; i < 3388; i += 1) {
    const id = `catalog${i}Panel`
    const template = `<div id="${id}"></div>`
    panelTemplates.set(id, template)
    inventoryTemplates.set(id, {
      panelId: id,
      sourceFile: `shard-${String(i % 12).padStart(2, '0')}.js`,
      template,
    })
  }

  const fragments = new Map([
    ['catalog0Panel__1', {
      panelId: 'catalog0Panel__1',
      sourceFile: 'shard-00.js',
      template: '<span>fragment 1</span>',
    }],
    ['catalog0Panel__2', {
      panelId: 'catalog0Panel__2',
      sourceFile: 'shard-00.js',
      template: '<span>fragment 2</span>',
    }],
    ['catalog1Panel__1', {
      panelId: 'catalog1Panel__1',
      sourceFile: 'shard-01.js',
      template: '<span>fragment 3</span>',
    }],
  ])

  const catalog = buildPanelCatalog({
    panelTemplates,
    inventory: {
      templates: inventoryTemplates,
      fragments,
    },
  })

  assert.equal(catalog.total, 3388)
  assert.equal(catalog.panels.length, 3388)
  assert.equal(catalog.reconciliation.unique, 3388)
  assert.equal(catalog.reconciliation.fragments, 3)
  assert.equal(catalog.reconciliation.entries, 3391)

  assert.equal(
    catalog.reconciliation.entries,
    catalog.reconciliation.unique + catalog.reconciliation.fragments,
  )

  assert.equal(
    Object.values(catalog.reconciliation.counts).reduce(
      (sum, value) => sum + value,
      0,
    ),
    3388,
  )

  assert.equal(
    catalog.panels[0].provenance.sourceFile,
    'shard-00.js',
  )
})

test('counts are based on unique panel rows, not duplicate input rows', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'samePanel', class: 'A' },
      { panelId: 'samePanel', class: 'B' },
      { panelId: 'otherPanel', class: 'D' },
    ],
  })

  assert.equal(result.panels.length, 2)
  assert.deepEqual(result.reconciliation.counts, {
    A: 1,
    B: 0,
    C: 0,
    D: 1,
  })
  assert.equal(result.reconciliation.unique, 2)
  assert.equal(result.reconciliation.entries, 2)
})
