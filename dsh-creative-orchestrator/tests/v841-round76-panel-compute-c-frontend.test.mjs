import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPanelCatalog, classifyPanel, COMPUTE_EXCLUDED_PANELS, resolvePanelCatalogCapabilities } from '../lib/panel-catalog.js'
import { loadAllPanelTemplates } from '../lib/panel-template-loader.js'
import { createPanelComputeExecutor, resolveComputeEntry, computeOverrideFor } from '../lib/panel-compute-registry.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const libs = fs.readdirSync(new URL('../lib', import.meta.url)).filter((f) => f.endsWith('.js'))
const panelTemplates = await loadAllPanelTemplates({ uiDir: new URL('../ui', import.meta.url).pathname })
const catalogExecutor = createPanelComputeExecutor()
const catalogAdapter = createPanelExecutionAdapter({
  computeExecutor: catalogExecutor,
})
const cat = buildPanelCatalog({ dashboardHtml: html, panelTemplates, libFileNames: libs })
await resolvePanelCatalogCapabilities(cat, catalogAdapter)

await t('catalog: C panels carry compute contract, excluded panel loud', async () => {
  const c = classifyPanel('acesOcioPanel', libs)
  assert.equal(c.class, 'C')
  assert.equal(c.match, 'related')
  assert.equal(c.backend, 'panel-compute')
  assert.equal(c.execution, 'compute')
  const u = classifyPanel('updatePanel', libs)
  assert.equal(u.execution, null)
  assert.match(u.excludedReason, /route factory/)
  assert.ok(COMPUTE_EXCLUDED_PANELS.updatePanel)
  assert.equal(cat.executable, cat.counts.A + cat.executionCounts.compute)
  assert.equal(cat.computeWired.length, cat.executionCounts.compute)
  assert.ok(cat.executionCounts.compute >= cat.counts.B + cat.counts.C - 1)
  assert.ok(cat.panels.filter(p => p.candidateExecution === 'compute').every(p => p.capability.status !== 'pending'), 'catalog must resolve all compute candidates before serving')
  assert.ok(cat.computeWired.every(p => p.capability.status === 'available' && Boolean(p.entry)))
})

await t('overrides: facsAu + taxonomyFlow adapt non-object entries', async () => {
  assert.equal(computeOverrideFor('facsAuPanel').entry, 'classifySmile')
  assert.equal(computeOverrideFor('taxonomyFlowPanel').entry, 'buildToolTaxonomy')
  assert.equal(resolveComputeEntry('facsAuPanel', { validateBlink() {}, classifySmile() {} }), 'classifySmile')
  const executor = createPanelComputeExecutor()
  const facs = await executor.execute('facsAuPanel', {})
  assert.equal(facs.ok, true, facs.error)
  assert.equal(facs.panelClass, 'C')
  const tax = await executor.execute('taxonomyFlowPanel', {})
  assert.equal(tax.ok, true, tax.error)
  assert.equal(tax.result.total, 0)
  const excluded = await executor.execute('updatePanel', {})
  assert.equal(excluded.ok, false)
  assert.match(excluded.error, /panel-compute-excluded/)
})

await t('all compute-wired panels (B+C) execute mechanistically', async () => {
  const executor = createPanelComputeExecutor()
  const fails = []
  for (const p of cat.computeWired) {
    const r = await executor.execute(p.panelId, {})
    if (!r.ok || !r.result || typeof r.result !== 'object' || !r.entry) fails.push(`${p.panelId} (${p.class}/${p.module}): ${r.error || 'bad result'}`)
  }
  assert.deepEqual(fails, [])
  // GPT r59/r61 B-class patch: fixed related sample by panelId in cat.panels.
  const cSample = cat.panels.find(
    p => p.panelId === 'acesOcioPanel'
  )
  assert.ok(cSample, 'acesOcioPanel must be present in the catalog')
  assert.equal(cSample.class, 'C')
  assert.equal(cSample.match, 'related')
  assert.equal(cSample.module, 'lib/aces-ocio-hdr-master.js')
  const d = await executor.describe(cSample.panelId)
  assert.equal(d.ok, true)
  assert.equal(d.match, 'related')
})

await t('adapter: C panel submitAsync routes to compute by default', async () => {
  const adapter = createPanelExecutionAdapter({})
  const sub = await adapter.submitAsync({ panelId: 'acesOcioPanel', parameters: {} })
  assert.equal(sub.ok, true, sub.error)
  assert.equal(sub.backend, 'panel-compute')
  assert.equal(sub.state, 'SUCCEEDED')
  assert.ok(sub.entry)
  const desc = await adapter.describePanel('acesOcioPanel')
  assert.equal(desc.backend, 'panel-compute')
  assert.equal(desc.match, 'related')
})

await t('dashboard: generic compute submit buttons, no innerHTML, mirrored', async () => {
  assert.match(core, /data-panel-compute-submit/)
  assert.match(core, /\/api\/studio\/panel-catalog/)
  assert.match(core, /operation: 'compute'/)
  const block = html.slice(html.indexOf('Round 76: generic compute submit'))
  assert.equal(/\.innerHTML\s*=/.test(block), false)
  const mirror = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html)
})

await t('webui: C panel compute submit + catalog executable counts', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r76-'))
  const srv = await startCreativeWebUiServer({ port: 0, dataRoot: dir, config: {} })
  try {
    const base = srv.url.replace(/\/$/, '')
    const home = await (await fetch(base + '/')).text()
    assert.match(home, /dsh-core\.js/)
    assert.match(core, /data-panel-compute-submit/)
    const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)[1]
    const catalog = await (await fetch(base + '/api/studio/panel-catalog')).json()
    assert.equal(catalog.executable, catalog.counts.A + catalog.executionCounts.compute)
    assert.ok(catalog.computeWired.some((p) => p.class === 'C'))
    assert.equal(catalog.total, 3388)
    assert.equal(catalog.panels.length, 3388)
    assert.equal(new Set(catalog.panels.map(p => p.panelId)).size, 3388)
    assert.ok(catalog.computeWired.every(p => p.capability?.status === 'available' && p.capability.entry))
    assert.ok(catalog.panels.every(p => p.capability?.status !== 'pending'))
    const subRes = await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ panelId: 'acesOcioPanel', operation: 'compute', parameters: {} }),
    })
    const sub = await subRes.json()
    assert.equal(subRes.status, 202, JSON.stringify(sub))
    assert.equal(sub.state, 'SUCCEEDED')
    assert.ok(sub.entry)
  } finally { await srv.close() }
})

console.log(`v841 round76: ${n} passed`)
