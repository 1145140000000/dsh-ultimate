import assert from 'node:assert/strict'
import test from 'node:test'

import { buildPanelProvenance } from '../lib/panel-provenance.js'

test('assigns all four provenance kinds from explicit ID sets', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'registered-panel', class: 'A' },
      { panelId: 'declared-panel', class: 'B' },
      { panelId: 'inline-panel', class: 'C' },
      { panelId: 'fragment-panel', class: 'D' },
    ],
    templateIds: ['declared-panel'],
    dashboardIds: ['inline-panel'],
    fragmentIds: ['fragment-panel'],
    sourceFileById: {
      'registered-panel': 'lib/registered-panel.js',
      'declared-panel': 'templates/declared-panel.html',
      'inline-panel': 'dashboard.html',
      'fragment-panel': 'fragments/fragment-panel.html',
    },
  })

  assert.deepEqual(
    result.panels.map((panel) => panel.provenance),
    [
      { kind: 'registered', sourceFile: 'lib/registered-panel.js' },
      { kind: 'declared', sourceFile: 'templates/declared-panel.html' },
      { kind: 'inline', sourceFile: 'dashboard.html' },
      { kind: 'fragment', sourceFile: 'fragments/fragment-panel.html' },
    ],
  )
})

test('uses deterministic precedence when an ID appears in multiple origin sets', () => {
  const result = buildPanelProvenance({
    panels: [{ panelId: 'shared-panel', class: 'C' }],
    templateIds: ['shared-panel'],
    dashboardIds: ['shared-panel'],
    fragmentIds: ['shared-panel'],
  })

  assert.deepEqual(result.panels[0].provenance, {
    kind: 'fragment',
    sourceFile: null,
  })
})

test('uses Map source-file lookup and leaves unknown source files null', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'known', class: 'A' },
      { panelId: 'unknown', class: 'D' },
    ],
    sourceFileById: new Map([['known', 'lib/known.js']]),
  })

  assert.equal(result.panels[0].provenance.sourceFile, 'lib/known.js')
  assert.equal(result.panels[1].provenance.sourceFile, null)
})

test('marks probes skipped rather than treating static classification as a successful probe', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'render-panel', class: 'A' },
      { panelId: 'compute-panel', class: 'C' },
      { panelId: 'unknown-panel', class: 'D' },
    ],
  })

  for (const panel of result.panels) {
    assert.deepEqual(panel.probe, {
      status: 'skipped',
      panelClass: panel.class,
      reason: 'Capability probe has not been resolved.', // r110 GPT semantics; Muse adaptation, pending GPT confirm
    })
  }
})

test('reconciles unique non-fragment IDs and fragment IDs', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'registered', class: 'A' },
      { panelId: 'declared', class: 'B' },
      { panelId: 'inline', class: 'C' },
      { panelId: 'fragment-one', class: 'D' },
      { panelId: 'fragment-two', class: 'D' },
    ],
    templateIds: ['declared'],
    dashboardIds: ['inline'],
    fragmentIds: ['fragment-one', 'fragment-two'],
  })

  // r110: fragments are independent inventory records; entries = unique panel rows + fragments.
  assert.deepEqual(result.reconciliation, {
    entries: 7,
    unique: 5,
    fragments: 2,
    inline: 1,
    counts: { A: 1, B: 1, C: 1, D: 2 },
  })

  assert.equal(
    result.reconciliation.entries,
    result.reconciliation.unique + result.reconciliation.fragments,
  )
})

test('counts classifications from the same panel table', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'a1', class: 'A' },
      { panelId: 'a2', class: 'A' },
      { panelId: 'b1', class: 'B' },
      { panelId: 'c1', class: 'C' },
      { panelId: 'd1', class: 'D' },
    ],
  })

  assert.deepEqual(result.reconciliation.counts, {
    A: 2,
    B: 1,
    C: 1,
    D: 1,
  })

  assert.equal(
    Object.values(result.reconciliation.counts).reduce((sum, count) => sum + count, 0),
    result.reconciliation.entries,
  )
})

test('reports invalid or missing panel classes as misclassified', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'valid-panel', class: 'A' },
      { panelId: 'invalid-panel', class: 'E' },
      { panelId: 'missing-class-panel' },
    ],
  })

  assert.deepEqual(result.misclassified, [
    {
      panelId: 'invalid-panel',
      panelClass: 'E',
      reason: 'Panel class is missing or is not one of A, B, C, D.',
    },
    {
      panelId: 'missing-class-panel',
      panelClass: null,
      reason: 'Panel class is missing or is not one of A, B, C, D.',
    },
  ])

  assert.deepEqual(result.reconciliation.counts, {
    A: 1,
    B: 0,
    C: 0,
    D: 0,
  })
})

test('does not mutate the input panel objects or origin collections', () => {
  const panels = [
    { panelId: 'declared-panel', class: 'B', parameters: ['query'] },
  ]
  const templateIds = ['declared-panel']
  const dashboardIds = []
  const fragmentIds = []
  const sourceFileById = { 'declared-panel': 'templates/panel.html' }

  const originalPanel = structuredClone(panels[0])
  const originalTemplateIds = [...templateIds]
  const originalDashboardIds = [...dashboardIds]
  const originalFragmentIds = [...fragmentIds]
  const originalSourceFileById = { ...sourceFileById }

  const result = buildPanelProvenance({
    panels,
    templateIds,
    dashboardIds,
    fragmentIds,
    sourceFileById,
  })

  assert.deepEqual(panels[0], originalPanel)
  assert.deepEqual(templateIds, originalTemplateIds)
  assert.deepEqual(dashboardIds, originalDashboardIds)
  assert.deepEqual(fragmentIds, originalFragmentIds)
  assert.deepEqual(sourceFileById, originalSourceFileById)

  assert.notEqual(result.panels[0], panels[0])
  assert.deepEqual(result.panels[0].provenance, {
    kind: 'declared',
    sourceFile: 'templates/panel.html',
  })
})

test('ignores malformed panel rows and empty IDs without throwing', () => {
  const result = buildPanelProvenance({
    panels: [
      null,
      undefined,
      'not-an-object',
      {},
      { panelId: '', class: 'A' },
      { panelId: 'valid-panel', class: 'D' },
    ],
  })

  assert.equal(result.panels.length, 1)
  assert.equal(result.panels[0].panelId, 'valid-panel')
  assert.deepEqual(result.reconciliation, {
    entries: 1,
    unique: 1,
    fragments: 0,
    inline: 0,
    counts: { A: 0, B: 0, C: 0, D: 1 },
  })
})

test('deduplicates repeated panel IDs for reconciliation and returned rows', () => {
  const result = buildPanelProvenance({
    panels: [
      { panelId: 'same-panel', class: 'A' },
      { panelId: 'same-panel', class: 'B' },
      { panelId: 'fragment-panel', class: 'D' },
    ],
    fragmentIds: ['fragment-panel'],
  })

  assert.equal(result.panels.length, 2)
  assert.equal(result.reconciliation.entries, 3) // r110 semantics, pending GPT confirm
  assert.equal(result.reconciliation.unique, 2)
  assert.equal(result.reconciliation.fragments, 1)
})
