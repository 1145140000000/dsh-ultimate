import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  buildPanelCatalog,
  getStaticPanelCatalog,
  clearPanelCatalogStaticCacheForTests,
  resolvePanelCatalogCapabilities,
  serializePanelCatalogResponse,
  attachPanelCatalogSavedValues,
} from '../lib/panel-catalog.js'

const root = fs.mkdtempSync(
  path.join(os.tmpdir(), 'dsh-panel-catalog-cache-'),
)

const uiDir = path.join(root, 'ui')
const libDir = path.join(root, 'lib')
const dashboardPath = path.join(uiDir, 'production-dashboard.html')

fs.mkdirSync(uiDir, { recursive: true })
fs.mkdirSync(libDir, { recursive: true })

const write = (file, value) => {
  fs.writeFileSync(file, value)
  // Ensure metadata changes even on filesystems with coarse mtime resolution.
  const now = new Date(Date.now() + 2000)
  fs.utimesSync(file, now, now)
}

try {
  clearPanelCatalogStaticCacheForTests()

  write(dashboardPath, '<div id="inlineOnePanel"></div>')
  write(path.join(uiDir, 'dsh-panel-shard-0.js'), 'fixture shard v1')
  write(path.join(libDir, 'inline-one.js'), 'export const x = 1')

  let htmlReads = 0
  let templateReads = 0

  const templateMap = new Map([
    ['inlineOnePanel', '<div id="inlineOnePanel"></div>'],
  ])

  const load = () => getStaticPanelCatalog({
    uiDir,
    libDir,
    loadDashboardHtml: () => {
      htmlReads += 1
      return fs.readFileSync(dashboardPath, 'utf8')
    },
    loadTemplates: async () => {
      templateReads += 1
      return templateMap
    },
  })

  const first = await load()
  const second = await load()

  assert.equal(first.total, 1)
  assert.equal(second.total, 1)
  assert.equal(htmlReads, 2, 'r69: actual HTML read every request, templates cached')
  assert.equal(templateReads, 1, 'warm hit must not reload panel templates')

  // Cache invalidates when dashboard HTML changes.
  write(dashboardPath, [
    '<div id="inlineOnePanel"></div>',
    '<div id="inlineTwoPanel"></div>',
  ].join('\n'))

  const third = await load()
  assert.equal(third.total, 2)
  assert.equal(htmlReads, 3)
  assert.equal(templateReads, 2, 'r71: templateReads 1->2->3->4')

  // Cache invalidates when a shard changes.
  write(path.join(uiDir, 'dsh-panel-shard-0.js'), 'fixture shard v2')
  await load()
  assert.equal(templateReads, 3)

  // Cache invalidates when the lib directory changes.
  write(path.join(libDir, 'new-module.js'), 'export const y = 2')
  await load()
  assert.equal(htmlReads, 5)
  assert.equal(templateReads, 4)

  // Each returned catalog must be independent and mutable.
  first.panels[0].capability.status = 'unavailable'
  const fresh = await load()
  assert.notEqual(fresh.panels[0].capability.status, 'unavailable')

  // r71: serialized response cache via real static-cache identity.
  const bodyA = serializePanelCatalogResponse(fresh)
  const again = await load()
  const bodyB = serializePanelCatalogResponse(again)
  assert.equal(bodyA, bodyB)
  again.savedValues = { inlineOnePanel: { quality: 'high' } }
  const bodyC = serializePanelCatalogResponse(again)
  assert.notEqual(bodyC, bodyB)
  assert.deepEqual(JSON.parse(bodyC).savedValues, {
    inlineOnePanel: { quality: 'high' },
  })

  // Resolver: concurrency bound, per-item failure isolation, no pending.
  let active = 0
  let maximumActive = 0
  let releaseStuck

  const stuck = new Promise(resolve => {
    releaseStuck = resolve
  })

  const panels = Array.from({ length: 20 }, (_, i) => ({
    panelId: `panel${i}Panel`,
    class: 'C',
    candidateExecution: 'compute',
    execution: null,
    module: `lib/panel-${i}.js`,
    capability: {
      status: 'pending',
      reason: null,
      module: `lib/panel-${i}.js`,
      entry: null,
    },
  }))

  const catalog = {
    ok: true,
    total: panels.length,
    panels,
    counts: { A: 0, B: 0, C: panels.length, D: 0 },
    executionCounts: { render: 0, compute: 0, none: panels.length },
    executable: 0,
    wired: [],
    computeWired: [],
  }

  const adapter = {
    async describePanel(panelId) {
      active += 1
      maximumActive = Math.max(maximumActive, active)

      try {
        if (panelId === 'panel0Panel') {
          await stuck
          return {
            ok: true,
            capability: {
              status: 'available',
              reason: null,
              module: 'lib/panel-0.js',
              entry: 'buildPanel0Snapshot',
            },
          }
        }

        if (panelId === 'panel1Panel') {
          throw new Error('fixture describe failure')
        }

        await new Promise(resolve => setTimeout(resolve, 2))

        return {
          ok: true,
          capability: {
            status: 'available',
            reason: null,
            module: `lib/${panelId}.js`,
            entry: `build${panelId}Snapshot`,
          },
        }
      } finally {
        active -= 1
      }
    },
  }

  await resolvePanelCatalogCapabilities(catalog, adapter, {
    workerCount: 4,
    itemTimeoutMs: 25,
    totalTimeoutMs: 100,
  })

  assert.ok(maximumActive <= 4, `observed concurrency ${maximumActive}`)
  assert.ok(
    catalog.panels.every(panel => panel.capability.status !== 'pending'),
  )
  assert.equal(
    catalog.panels.find(panel => panel.panelId === 'panel0Panel')
      .capability.reason,
    'describe-timeout',
  )
  assert.equal(
    catalog.panels.find(panel => panel.panelId === 'panel1Panel')
      .capability.reason,
    'describe-failed',
  )
  assert.ok(catalog.computeWired.length > 0)
  assert.equal(
    catalog.executable,
    catalog.executionCounts.render + catalog.executionCounts.compute,
  )

  // Release the deliberately stuck operation so the test leaves no live work.
  releaseStuck()

  // Production catalog regression: total remains 3388.
  // This test uses the same production files as panel-catalog-capability.
  const productionUi = new URL('../ui/', import.meta.url).pathname
  const productionDashboardPath = path.join(
    productionUi,
    'production-dashboard.html',
  )
  const productionHtml = fs.readFileSync(productionDashboardPath, 'utf8')

  const { loadAllPanelTemplates } = await import(
    '../lib/panel-template-loader.js'
  )

  const productionTemplates = await loadAllPanelTemplates({
    uiDir: productionUi,
  })

  const productionCatalog = buildPanelCatalog({
    dashboardHtml: productionHtml,
    panelTemplates: productionTemplates,
    libFileNames: fs.readdirSync(new URL('../lib/', import.meta.url))
      .filter(name => name.endsWith('.js')),
  })

  assert.equal(productionCatalog.total, 3388)
  assert.equal(productionCatalog.panels.length, 3388)

  console.log('panel-catalog-cache: all assertions passed')
} finally {
  clearPanelCatalogStaticCacheForTests()
  fs.rmSync(root, { recursive: true, force: true })
}

test('attaching saved values repeatedly clears values omitted by the next attachment', () => {
  const sharedPanel = {
    panelId: 'saved-values-regression-panel',
    candidateExecution: 'render',
    execution: 'render',
    capability: { status: 'available' },
  }

  const catalog = {
    panels: [sharedPanel],
    counts: {},
    executionCounts: {},
    executable: [],
    wired: [],
    computeWired: [],
  }

  attachPanelCatalogSavedValues(catalog, {
    'saved-values-regression-panel': {
      quality: 'high',
    },
  })

  assert.deepEqual(
    catalog.panels[0].savedValues,
    { quality: 'high' },
  )

  // The first attachment must not mutate the shared static panel.
  assert.equal(
    Object.prototype.hasOwnProperty.call(sharedPanel, 'savedValues'),
    false,
  )

  attachPanelCatalogSavedValues(catalog, {})

  assert.equal(
    Object.prototype.hasOwnProperty.call(catalog.panels[0], 'savedValues'),
    false,
  )
  assert.equal(
    Object.prototype.hasOwnProperty.call(sharedPanel, 'savedValues'),
    false,
  )
})
