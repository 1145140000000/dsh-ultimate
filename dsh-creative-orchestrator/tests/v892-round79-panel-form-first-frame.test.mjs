import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { parseFieldBands, buildPanelFormModel, coercePanelFormValues } from '../lib/panel-form.js'
import { extractFirstFrameThumbnail, buildFirstFrameArgs } from '../lib/render-thumbnail.js'
import { buildPanelCatalog, resolvePanelCatalogCapabilities } from '../lib/panel-catalog.js'
import { createPanelComputeExecutor } from '../lib/panel-compute-registry.js'
import { loadAllPanelTemplates } from '../lib/panel-template-loader.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const libDir = new URL('../lib', import.meta.url)
const libs = fs.readdirSync(libDir).filter((f) => f.endsWith('.js'))

await t('parseFieldBands: bands from module source, bounded', async () => {
  const src = fs.readFileSync(new URL('../lib/cloud-cover.js', import.meta.url), 'utf8')
  const bands = parseFieldBands(src)
  assert.ok(bands.length >= 3)
  assert.equal(bands[0].name, 'coverRatio')
  assert.equal(bands[0].min, 0); assert.equal(bands[0].max, 1)
  assert.deepEqual(parseFieldBands('no bands here'), [])
})

await t('form model: html wins, field-bands fills no-input, default in band', async () => {
  const bands = parseFieldBands(fs.readFileSync(new URL('../lib/cloud-cover.js', import.meta.url), 'utf8'))
  const m = buildPanelFormModel({ panelId: 'cloudCoverPanel', parameters: [], fieldBands: bands })
  assert.equal(m.source, 'field-bands')
  assert.ok(m.fields[0].default >= bands[0].warnMin && m.fields[0].default <= bands[0].warnMax)
  const h = buildPanelFormModel({ panelId: 'xPanel', parameters: [{ name: 'a', type: 'number', default: 1 }], fieldBands: bands })
  assert.equal(h.source, 'html'); assert.equal(h.fields.length, 1)
  assert.equal(buildPanelFormModel({}).source, 'none')
})

await t('coerce: clamp, type, defaults, errors', async () => {
  const fields = [
    { name: 'coverRatio', type: 'number', min: 0, max: 1, default: 0.45 },
    { name: 'on', type: 'checkbox', default: false },
    { name: 'mode', type: 'select', options: ['a', 'b'], default: 'a' },
  ]
  const r = coercePanelFormValues(fields, { coverRatio: '5', on: 'true', mode: 'z', extra: 1 })
  assert.equal(r.values.coverRatio, 1); assert.equal(r.values.on, true)
  assert.equal(r.values.mode, 'a'); assert.equal(r.values.extra, 1)
  assert.equal(r.errors.length, 1)
  assert.equal(coercePanelFormValues(fields, {}).values.coverRatio, 0.45)
})

await t('catalog: no-input compute panels carry form when libSources given', async () => {
  const libSources = {}
  for (const f of libs) libSources[f] = fs.readFileSync(new URL(`../lib/${f}`, import.meta.url), 'utf8')
  const panelTemplates = await loadAllPanelTemplates({ uiDir: new URL('../ui', import.meta.url).pathname })
  const cat = buildPanelCatalog({ dashboardHtml: html, panelTemplates, libFileNames: libs, libSources })
  await resolvePanelCatalogCapabilities(cat, createPanelExecutionAdapter({ computeExecutor: createPanelComputeExecutor() }))
  const withForm = cat.computeWired.filter((p) => p.form?.fields?.length)
  assert.ok(withForm.length > 200, `form panels ${withForm.length}`)
  const cc = cat.panels.find((p) => p.panelId === 'cloudCoverPanel')
  if (cc && !cc.parameters.length) assert.ok(cc.form.fields.some((f) => f.name === 'coverRatio'))
})

await t('adapter form + compute coercion reaches module as numbers', async () => {
  const adapter = createPanelExecutionAdapter({})
  const form = adapter.form('cloudCoverPanel')
  assert.equal(form.ok, true); assert.equal(form.source, 'field-bands')
  const r = await adapter.executeCompute({ panelId: 'cloudCoverPanel', parameters: { coverRatio: '0.5' } })
  assert.equal(r.ok, true)
  assert.notEqual(r.result.status, 'not_evaluated')
})

await t('first-frame thumbnail: real ffmpeg extraction + loud failure', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-thumb-'))
  const mp4 = path.join(dir, 'output.mp4')
  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=red:s=320x180:r=10:d=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4], { stdio: 'ignore' })
  const thumb = await extractFirstFrameThumbnail({ artifactPath: mp4 })
  assert.equal(thumb.ok, true); assert.equal(thumb.kind, 'first-frame')
  assert.ok(thumb.dataUri.startsWith('data:image/jpeg;base64,'))
  assert.ok(fs.existsSync(thumb.thumbnailPath))
  const bad = await extractFirstFrameThumbnail({ artifactPath: path.join(dir, 'nope.mp4') })
  assert.equal(bad.ok, false); assert.match(bad.error, /artifact-missing/)
  assert.deepEqual(buildFirstFrameArgs({ inputPath: 'a.mp4', outputPath: 't.jpg' }).slice(0, 3), ['-y', '-i', 'a.mp4'])
  fs.rmSync(dir, { recursive: true, force: true })
})

await t('dashboard: schema form + real thumbnail wiring, mirrors identical', async () => {
  assert.ok(core.includes('data-panel-schema-form'))
  assert.ok(core.includes("action: 'thumbnail'"))
  const mirror = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html)
})

console.log(`v892 round79: ${n} passed`)
