import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  getStaticPanelCatalog,
  clearPanelCatalogStaticCacheForTests,
} from '../lib/panel-catalog.js'

const root = fs.mkdtempSync(
  path.join(os.tmpdir(), 'dsh-dashboard-source-cache-'),
)

try {
  clearPanelCatalogStaticCacheForTests()

  const uiDir = path.join(root, 'ui')
  const libDir = path.join(root, 'lib')

  fs.mkdirSync(uiDir, { recursive: true })
  fs.mkdirSync(libDir, { recursive: true })

  fs.writeFileSync(
    path.join(uiDir, 'dsh-panel-shard-0.js'),
    'fixture shard',
  )

  let actualHtml = '<div id="firstPanel"></div>'
  let dashboardReadCount = 0
  let templateLoadCount = 0

  const load = () => getStaticPanelCatalog({
    uiDir,
    libDir,

    // Simulates the actual resource loader. It is intentionally not tied
    // to production-dashboard.html or any filesystem dashboard path.
    loadDashboardHtml: async () => {
      dashboardReadCount += 1
      return actualHtml
    },

    loadTemplates: async () => {
      templateLoadCount += 1
      return new Map([
        ['firstPanel', '<div id="firstPanel"></div>'],
      ])
    },
  })

  const first = await load()
  const second = await load()

  assert.equal(first.total, 1)
  assert.equal(second.total, 1)

  // The actual HTML loader is consulted every time, but templates are cached.
  assert.equal(dashboardReadCount, 2)
  assert.equal(templateLoadCount, 1)

  // Change the actual resource content without changing any file path.
  actualHtml = [
    '<div id="firstPanel"></div>',
    '<div id="secondPanel"></div>',
  ].join('\n')

  const third = await load()

  assert.equal(third.total, 2)
  assert.equal(dashboardReadCount, 3)
  assert.equal(templateLoadCount, 2)

  // Same content again must hit the static cache.
  const fourth = await load()

  assert.equal(fourth.total, 2)
  assert.equal(dashboardReadCount, 4)
  assert.equal(templateLoadCount, 2)

  console.log(
    'panel-catalog-dashboard-source-cache: all assertions passed',
  )
} finally {
  clearPanelCatalogStaticCacheForTests()
  fs.rmSync(root, { recursive: true, force: true })
}
