import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPanelFormValuesStore, sanitizePanelValues } from '../lib/panel-form-values.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r80-'))

await t('sanitize: primitives only, bounded keys/strings', async () => {
  const out = sanitizePanelValues({ a: 1, b: 'x', c: true, d: { nested: 1 }, e: [1], f: 'y'.repeat(600), 'bad key!': 2 })
  assert.deepEqual(out, { a: 1, b: 'x', c: true })
})

await t('store: set/get/clear/all survive a fresh instance (restart)', async () => {
  const valuesPath = path.join(tmp, 'panel-form-values.json')
  const s1 = createPanelFormValuesStore({ valuesPath })
  assert.equal(s1.set('cloudCoverPanel', { coverage: 0.7, label: 'hi' }).ok, true)
  const s2 = createPanelFormValuesStore({ valuesPath })
  assert.deepEqual(s2.get('cloudCoverPanel'), { coverage: 0.7, label: 'hi' })
  assert.deepEqual(Object.keys(s2.all()), ['cloudCoverPanel'])
  assert.equal(s2.clear('cloudCoverPanel').cleared, true)
  assert.equal(createPanelFormValuesStore({ valuesPath }).get('cloudCoverPanel'), null)
})

await t('store: two instances merge-on-write, neither clobbers', async () => {
  const valuesPath = path.join(tmp, 'merge.json')
  const a = createPanelFormValuesStore({ valuesPath })
  const b = createPanelFormValuesStore({ valuesPath })
  a.set('panelA', { x: 1 })
  b.set('panelB', { y: 2 })
  const c = createPanelFormValuesStore({ valuesPath })
  assert.deepEqual(c.get('panelA'), { x: 1 })
  assert.deepEqual(c.get('panelB'), { y: 2 })
})

await t('adapter: compute submit persists coerced values; form() returns them as saved defaults', async () => {
  const adapter = createPanelExecutionAdapter({ dataRoot: tmp })
  const r = await adapter.executeCompute({ panelId: 'cloudCoverPanel', parameters: {} })
  assert.equal(r.ok, true)
  const saved = adapter.formValues('get', 'cloudCoverPanel')
  assert.equal(saved.ok, true)
  assert.ok(saved.values && Object.keys(saved.values).length > 0, 'coerced defaults persisted')
  const form = adapter.form('cloudCoverPanel')
  assert.equal(form.ok, true)
  assert.deepEqual(form.savedValues, saved.values)
  assert.ok(form.fields.some((f) => f.saved === true), 'saved field marked')
  assert.equal(adapter.capabilities().formValues.available, true)
})

await t('adapter: render submit persists parameters; form-values set/clear roundtrip', async () => {
  const jobs = {
    capabilities: () => ({ available: true }),
    submit: (recipe, opts) => ({ ok: true, jobId: 'ec-test1', state: 'QUEUED' }),
    getStatus: () => ({ ok: false, error: 'job-not-found' }),
    list: () => [],
  }
  const adapter = createPanelExecutionAdapter({ effectcraftJobs: jobs, dataRoot: tmp })
  const r = adapter.submit({ panelId: 'bloomGlowPanel', parameters: { intensity: 2.5 } })
  assert.equal(r.ok, true)
  assert.deepEqual(adapter.formValues('get', 'bloomGlowPanel').values, { intensity: 2.5 })
  assert.equal(adapter.form('bloomGlowPanel').savedValues.intensity, 2.5)
  adapter.formValues('set', 'bloomGlowPanel', { intensity: 3 })
  assert.equal(adapter.formValues('get', 'bloomGlowPanel').values.intensity, 3)
  adapter.formValues('clear', 'bloomGlowPanel')
  assert.equal(adapter.formValues('get', 'bloomGlowPanel').values, null)
})

await t('dashboard: saved-value restore + A-class direct render polling wired, mirrors identical', async () => {
  for (const needle of ['data-panel-render-submit', 'data-panel-render-cancel', 'data-panel-render-status',
    '直接渲染', 'pollJob', "action: 'form-values'", 'applySavedValues', 'wireSaveOnChange',
    "action: 'thumbnail'", 'data-render-job-id']) {
    assert.ok(core.includes(needle), `dashboard missing ${needle}`)
  }
  const mirror = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html, 'dashboard mirrors byte-identical')
})

await t('webui: form-values action + catalog savedValues + adapter dataRoot wired', async () => {
  const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
  assert.ok(server.includes("parsed.action === 'form-values'"))
  assert.ok(server.includes('catalog.savedValues'))
  assert.ok(server.includes('dataRoot: resolvedDataRoot'))
})

console.log(`v916 round80: ${n} passed`)
