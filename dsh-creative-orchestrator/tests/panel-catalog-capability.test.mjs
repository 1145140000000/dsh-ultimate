import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  buildPanelCatalog,
  extractPanelIds,
  resolvePanelCatalogCapabilities,
} from '../lib/panel-catalog.js'

import {
  createPanelComputeExecutor,
} from '../lib/panel-compute-registry.js'

import {
  createPanelExecutionAdapter,
} from '../lib/panel-execution-adapter.js'

import {
  loadAllPanelTemplates,
} from '../lib/panel-template-loader.js'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-panel-capability-'))

try {
  const libDir = path.join(root, 'lib')
  fs.mkdirSync(libDir, { recursive: true })

  const writeModule = (name) => {
    const file = path.join(libDir, name)
    fs.writeFileSync(file, 'export const fixture = true\n')
    return file
  }

  // Module exists but exports no supported compute entry.
  writeModule('no-entry.js')

  // Module exists and has a supported entry. The injected loader lets this
  // test exercise the same registry resolution without importing fixture code.
  writeModule('valid-entry.js')

  // Module exists but its import fails.
  writeModule('import-failure.js')

  const importModule = async (moduleUrl) => {
    const name = path.basename(String(moduleUrl).startsWith('file:') ? new URL(moduleUrl).pathname : String(moduleUrl))

    if (name === 'no-entry.js') return {}

    if (name === 'valid-entry.js') {
      return {
        buildValidEntrySnapshot(input) {
          return { status: 'ok', received: input }
        },
      }
    }

    if (name === 'import-failure.js') {
      throw new Error('fixture import exploded')
    }

    throw new Error(`unexpected fixture module: ${name}`)
  }

  const executor = createPanelComputeExecutor({ libDir, importModule })
  const adapter = createPanelExecutionAdapter({ computeExecutor: executor })

  const noEntry = await executor.describe('noEntryPanel')
  assert.equal(noEntry.ok, false)
  assert.equal(noEntry.capability.status, 'unavailable')
  assert.equal(noEntry.capability.reason, 'no-entry')
  assert.equal(noEntry.capability.entry, null)

  const importFailure = await executor.describe('importFailurePanel')
  assert.equal(importFailure.ok, false)
  assert.equal(importFailure.capability.status, 'unavailable')
  assert.equal(importFailure.capability.reason, 'import-failed')
  assert.match(importFailure.error, /fixture import exploded/)

  const valid = await executor.describe('validEntryPanel')
  assert.equal(valid.ok, true)
  assert.equal(valid.capability.status, 'available')
  assert.equal(valid.capability.reason, null)
  assert.equal(valid.capability.entry, 'buildValidEntrySnapshot')

  const executed = await executor.execute('validEntryPanel', { amount: 7 })
  assert.equal(executed.ok, true)
  assert.equal(executed.entry, valid.capability.entry)
  assert.deepEqual(executed.result, {
    status: 'ok',
    received: { amount: 7 },
  })

  // Override selection and adaptation must be shared by describe and execute.
  const overrideDir = path.join(root, 'override-lib')
  fs.mkdirSync(overrideDir, { recursive: true })
  fs.writeFileSync(
    path.join(overrideDir, 'facs-au.js'),
    'export const fixture = true\n',
  )

  let overrideInput
  const overrideExecutor = createPanelComputeExecutor({
    libDir: overrideDir,
    importModule: async () => ({
      validateBlink() {
        throw new Error('wrong entry selected')
      },
      classifySmile(entries) {
        overrideInput = entries
        return { status: 'ok', total: entries.length }
      },
    }),
  })

  const overrideDescription = await overrideExecutor.describe('facsAuPanel')
  assert.equal(overrideDescription.ok, true)
  assert.equal(overrideDescription.capability.entry, 'classifySmile')

  const overrideResult = await overrideExecutor.execute('facsAuPanel', {
    entries: [{ id: 'a' }, { id: 'b' }],
  })

  assert.equal(overrideResult.ok, true)
  assert.equal(overrideResult.entry, overrideDescription.capability.entry)
  assert.deepEqual(overrideInput, [{ id: 'a' }, { id: 'b' }])
  assert.equal(overrideResult.result.total, 2)

  // Catalog does not advertise candidates as executable before live resolve.
  const candidateCatalog = buildPanelCatalog({
    panelTemplates: new Map([
      ['noEntryPanel', '<div id="noEntryPanel"></div>'],
      ['importFailurePanel', '<div id="importFailurePanel"></div>'],
      ['validEntryPanel', '<div id="validEntryPanel"></div>'],
    ]),
    libFileNames: [
      'no-entry.js',
      'import-failure.js',
      'valid-entry.js',
    ],
  })

  assert.equal(candidateCatalog.executable, 0)
  assert.equal(candidateCatalog.panels.length, 3)
  assert.ok(candidateCatalog.panels.every(
    panel => panel.capability.status === 'pending',
  ))

  await resolvePanelCatalogCapabilities(candidateCatalog, adapter)

  const byId = new Map(
    candidateCatalog.panels.map(panel => [panel.panelId, panel]),
  )

  assert.equal(byId.get('noEntryPanel').execution, null)
  assert.equal(byId.get('noEntryPanel').capability.reason, 'no-entry')

  assert.equal(byId.get('importFailurePanel').execution, null)
  assert.equal(byId.get('importFailurePanel').capability.reason, 'import-failed')

  assert.equal(byId.get('validEntryPanel').execution, 'compute')
  assert.equal(byId.get('validEntryPanel').capability.status, 'available')
  assert.equal(byId.get('validEntryPanel').entry, 'buildValidEntrySnapshot')

  assert.equal(candidateCatalog.computeWired.length, 1)
  assert.equal(candidateCatalog.executable, 1)

  // Production collection contract: shard templates ∪ dashboard inline IDs.
  const uiDir = new URL('../ui/', import.meta.url).pathname
  const dashboardPath = new URL('../ui/production-dashboard.html', import.meta.url)
  const dashboardHtml = fs.readFileSync(dashboardPath, 'utf8')
  const templates = await loadAllPanelTemplates({ uiDir })

  const shardIds = new Set(templates.keys())
  const inlineIds = new Set(extractPanelIds(dashboardHtml))
  const overlap = [...inlineIds].filter(id => shardIds.has(id))
  const union = new Set([...shardIds, ...inlineIds])

  assert.equal(shardIds.size, 3370)
  assert.equal(inlineIds.size, 18)
  assert.deepEqual(overlap, [])
  assert.equal(union.size, 3388)

  const fullCatalog = buildPanelCatalog({
    dashboardHtml,
    panelTemplates: templates,
    libFileNames: fs.readdirSync(new URL('../lib/', import.meta.url))
      .filter(name => name.endsWith('.js')),
  })

  assert.equal(fullCatalog.total, 3388)
  assert.equal(fullCatalog.panels.length, 3388)
  assert.equal(
    new Set(fullCatalog.panels.map(panel => panel.panelId)).size,
    3388,
  )

  console.log('panel-catalog-capability: all assertions passed')
} finally {
  fs.rmSync(root, { recursive: true, force: true })
}
