import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPanelCatalog } from '../lib/panel-catalog.js'
import { loadAllPanelTemplates } from '../lib/panel-template-loader.js'
import { createPanelComputeExecutor } from '../lib/panel-compute-registry.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
import { buildPanelResultRenderModel, extractPanelParameterSchema, buildPanelThumbnailPreview } from '../lib/panel-result-render.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const libs = fs.readdirSync(new URL('../lib', import.meta.url)).filter((f) => f.endsWith('.js'))

await t('renderModel: cards/warnings normalized, scalars fallback', async () => {
  const m = buildPanelResultRenderModel({ status: 'ok', cards: [{ label: 'A', value: 1.234567 }], warnings: [{ code: 'W', message: 'm' }] })
  assert.equal(m.status, 'ok'); assert.equal(m.cards[0].value, '1.2346'); assert.equal(m.warnings[0].code, 'W')
  const f = buildPanelResultRenderModel({ status: 'x', a: 2, b: [1, 2], c: { d: 1 } })
  assert.deepEqual(f.cards.map((c) => c.label), ['a', 'b', 'c'])
  assert.deepEqual(buildPanelResultRenderModel(null), { status: null, cards: [], warnings: [], exemptions: [] })
})

await t('parameter schema: typed fields from panel HTML', async () => {
  const sample = '<section id="demoPanel"><input type="range" id="gain" min="0" max="2" step="0.1" value="1">'
    + '<select name="mode"><option value="a">A</option><option value="b">B</option></select>'
    + '<input type="checkbox" data-param="enabled" checked><input type="submit" value="go"></section>'
    + '<section id="otherPanel"><input type="text" id="nope"></section>'
  const schema = extractPanelParameterSchema(sample, 'demoPanel')
  assert.deepEqual(schema.map((s) => s.name), ['gain', 'mode', 'enabled'])
  assert.equal(schema[0].max, 2); assert.equal(schema[0].default, 1)
  assert.deepEqual(schema[1].options, ['a', 'b']); assert.equal(schema[2].default, true)
  const panelTemplates = await loadAllPanelTemplates({ uiDir: new URL('../ui', import.meta.url).pathname })
const cat = buildPanelCatalog({ dashboardHtml: html, panelTemplates, libFileNames: libs })
  assert.ok(cat.panels.every((p) => Array.isArray(p.parameters)))
  assert.ok(cat.panels.some((p) => p.parameters.length > 0), 'some panel exposes parameters')
})

await t('thumbnail: deterministic escaped SVG per category', async () => {
  const th = buildPanelThumbnailPreview({ panelId: 'bloomGlowPanel', category: 'glow', parameters: { text: '<光&影>' } })
  assert.equal(th.kind, 'svg-thumbnail'); assert.match(th.svg, /&lt;光&amp;影&gt;/); assert.doesNotMatch(th.svg, /gradient/i)
})

await t('executor + adapter: renderModel flows, A preview has thumbnail', async () => {
  const executor = createPanelComputeExecutor()
  const r = await executor.execute('adamPanel', {})
  assert.equal(r.ok, true); assert.ok(r.renderModel.cards.length > 0)
  const adapter = createPanelExecutionAdapter({})
  const c = await adapter.executeCompute({ panelId: 'adamPanel', parameters: {} })
  assert.equal(c.ok, true); assert.ok(c.renderModel.cards.length > 0)
  assert.ok(adapter.status(c.jobId).renderModel.cards.length > 0)
  const pv = adapter.preview({ panelId: 'bloomGlowPanel', parameters: {} })
  assert.equal(pv.ok, true); assert.equal(pv.thumbnail.category, 'glow')
})

await t('dashboard: backfill + thumbnail wiring, no innerHTML, mirrored', async () => {
  assert.match(core, /data-panel-result-cards/); assert.match(core, /data-panel-thumbnail/)
  assert.match(core, /data-panel-result-backfilled/)
  const block = html.slice(html.indexOf('Round 76/77: generic compute submit'))
  assert.equal(/\.innerHTML\s*=/.test(block.slice(0, block.indexOf('</script>'))), false)
  const mirror = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html)
})

await t('webui: catalog parameters + preview action', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r78-'))
  const srv = await startCreativeWebUiServer({ port: 0, dataRoot: dir, config: {} })
  try {
    const base = srv.url.replace(/\/$/, '')
    const home = await (await fetch(base + '/')).text()
    const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)[1]
    const cat = await (await fetch(`${base}/api/studio/panel-catalog`)).json()
    assert.ok(cat.panels.some((p) => p.parameters.length > 0))
    const pv = await (await fetch(`${base}/api/studio/render-jobs`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ action: 'preview', panelId: 'bloomGlowPanel', parameters: { text: '光' } }),
    })).json()
    assert.equal(pv.ok, true); assert.match(pv.thumbnail.svg, /<svg/)
  } finally { await srv.close() }
})

console.log(`v868 round78: ${n} passed`)
