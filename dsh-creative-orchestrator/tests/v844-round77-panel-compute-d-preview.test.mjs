import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPanelCatalog, classifyPanel, PANEL_MODULE_ALIASES, resolvePanelCatalogCapabilities } from '../lib/panel-catalog.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
import { loadAllPanelTemplates } from '../lib/panel-template-loader.js'
import { createPanelComputeExecutor, summarizeComputeResult } from '../lib/panel-compute-registry.js'
import { buildJobHealthSnapshot } from '../lib/job-health.js'
import { buildNekoSnapshot } from '../lib/neko-assistant.js'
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

await t('catalog: D class empty, only excluded updatePanel not executable', async () => {
  assert.equal(cat.counts.D, 0, JSON.stringify(cat.counts))
  assert.equal(cat.executable, cat.total - 1)
  const none = cat.panels.filter((p) => !p.execution)
  assert.deepEqual(none.map((p) => p.panelId), ['updatePanel'])
  assert.ok(Object.keys(PANEL_MODULE_ALIASES).length >= 56)
  const a = classifyPanel('adamPanel', libs)
  assert.equal(a.match, 'alias')
  assert.equal(a.module, 'lib/adam-bias-correction.js')
  assert.equal(a.execution, 'compute')
  const j = classifyPanel('jobHealthPanel', libs)
  assert.equal(j.class, 'B')
  assert.equal(j.module, 'lib/job-health.js')
})

await t('all alias + new-module panels execute with preview', async () => {
  const executor = createPanelComputeExecutor()
  const fails = []
  for (const panelId of [...Object.keys(PANEL_MODULE_ALIASES), 'jobHealthPanel']) {
    const r = await executor.execute(panelId, {})
    if (!r.ok || !r.result || typeof r.result !== 'object' || !r.preview || !Array.isArray(r.preview.fields)) {
      fails.push(`${panelId}: ${r.error || 'bad result/preview'}`)
    }
  }
  assert.deepEqual(fails, [])
  const adam = await executor.execute('adamPanel', {})
  assert.equal(adam.match, 'alias')
  assert.ok(adam.preview.fields.length > 0)
})

await t('new modules: job-health + neko snapshots', async () => {
  assert.equal(buildJobHealthSnapshot({}).status, 'no-data')
  const h = buildJobHealthSnapshot({ entries: [
    { state: 'SUCCEEDED', durationMs: 100 }, { state: 'SUCCEEDED', durationMs: 300 },
    { state: 'FAILED', jobId: 'j1', error: 'boom' }, { state: 'RUNNING' },
  ] })
  assert.equal(h.status, 'degraded')
  assert.equal(h.successRate, 2 / 3)
  assert.equal(h.avgDurationMs, 200)
  assert.equal(h.activeCount, 1)
  assert.equal(h.recentFailures[0].error, 'boom')
  assert.equal(buildNekoSnapshot({}).label, 'IDLE')
  assert.equal(buildNekoSnapshot({ activity: 'working', energy: 0.9 }).pose, 'type')
  assert.equal(buildNekoSnapshot({ activity: 'bogus', energy: 0.1 }).pose, 'curl')
})

await t('summarizeComputeResult: scalars kept, nested summarized, capped', async () => {
  const p = summarizeComputeResult({ status: 'ok', a: 1, b: 'x'.repeat(100), c: [1, 2], d: { e: 1 }, f: true, g: 2, h: 3, i: 4, j: 5 })
  assert.equal(p.status, 'ok')
  assert.equal(p.fields.length, 8)
  assert.match(p.fields.find((f) => f.key === 'b').value, /…$/)
  assert.equal(p.fields.find((f) => f.key === 'c').value, '[2 items]')
  assert.equal(p.fields.find((f) => f.key === 'd').value, '{1 fields}')
  assert.deepEqual(summarizeComputeResult(null), { status: null, fields: [] })
})

await t('dashboard: result preview element, no innerHTML, mirrored', async () => {
  assert.match(core, /data-panel-compute-preview/)
  const block = html.slice(html.indexOf('Round 76/77: generic compute submit'))
  assert.equal(/\.innerHTML\s*=/.test(block), false)
  const mirror = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html)
})

await t('webui: alias panel compute submit returns preview, catalog D=0', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r77-'))
  const srv = await startCreativeWebUiServer({ port: 0, dataRoot: dir, config: {} })
  try {
    const base = srv.url.replace(/\/$/, '')
    const home = await (await fetch(base + '/')).text()
    assert.match(home, /dsh-core\.js/)
    assert.match(core, /data-panel-compute-preview/)
    const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)[1]
    const catalog = await (await fetch(base + '/api/studio/panel-catalog')).json()
    assert.equal(catalog.counts.D, 0)
    assert.equal(catalog.executable, catalog.total - 1)
    const subRes = await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ panelId: 'fftPanel', operation: 'compute', parameters: {} }),
    })
    const sub = await subRes.json()
    assert.equal(subRes.status, 202, JSON.stringify(sub))
    assert.equal(sub.state, 'SUCCEEDED')
    assert.ok(sub.preview && Array.isArray(sub.preview.fields))
  } finally { await srv.close() }
})

console.log(`v844 round77: ${n} passed`)
