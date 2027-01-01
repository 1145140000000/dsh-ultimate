import assert from 'node:assert/strict'
import { extractOrderedSourceRange } from './helpers/source-adapters.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r82-'))
const artifact = path.join(tmp, 'out.mp4'); fs.writeFileSync(artifact, Buffer.from([1,2,3]))
let submitted = []
function fakeJobs() {
  return {
    capabilities: () => ({ available: true }),
    submit: (recipe) => { submitted.push(recipe); return { ok: true, jobId: 'ec-new', state: 'QUEUED' } },
    getStatus: () => ({ ok: false, error: 'job-not-found' }),
    getResult: () => ({ ok: false }),
    list: () => [],
  }
}
await t('history: downloadable/rerunnable flags + urls', async () => {
  const a = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs(), dataRoot: tmp })
  // seed history via compute job then check shape, plus manual render entry through history store
  const r = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.5 } })
  assert.equal(r.ok, true)
  const h = a.history({})
  assert.equal(h.ok, true)
  const row = h.jobs.find(j => j.jobId === r.jobId)
  assert.equal(row.rerunnable, true)
  assert.equal(row.downloadable, false)
  assert.equal(row.downloadUrl, null)
})
await t('rerun: compute history job resubmits with recorded parameters', async () => {
  const a = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs(), dataRoot: tmp })
  const r = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.6 } })
  const rr = await a.rerun(r.jobId)
  assert.equal(rr.ok, true)
  assert.equal(rr.rerunOf, r.jobId)
  assert.notEqual(rr.jobId, r.jobId)
})
await t('rerun: unknown job loud error', async () => {
  const a = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs(), dataRoot: tmp })
  const rr = await a.rerun('nope-123')
  assert.equal(rr.ok, false); assert.match(rr.error, /rerun-not-found/)
})
await t('history download: succeeded render entry downloadable, resultFile resolves via history', async () => {
  const a = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs(), dataRoot: tmp })
  // write a render history entry directly through a second adapter sharing dataRoot is complex;
  // instead verify flags logic via history() on seeded file
  const histFile = path.join(tmp, 'render-job-history.json')
  const data = JSON.parse(fs.readFileSync(histFile, 'utf8'))
  const entries = data.jobs || []
  entries.push({ jobId: 'ec-hist1', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'SUCCEEDED', parameters: { category: 'glow', text: 'hi' }, result: { artifactPath: artifact, format: 'mp4' }, error: null, createdAt: Date.now(), startedAt: Date.now(), finishedAt: Date.now(), updatedAt: Date.now() })
  fs.writeFileSync(histFile, JSON.stringify({ ...data, jobs: entries }))
  const b = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs(), dataRoot: tmp })
  const h = b.history({})
  const row = h.jobs.find(j => j.jobId === 'ec-hist1')
  assert.ok(row, 'history row present')
  assert.equal(row.downloadable, true)
  assert.match(row.downloadUrl, /\/download$/)
  assert.equal(row.rerunnable, true)
  const f = b.resultFile('ec-hist1')
  assert.equal(f.ok, true); assert.equal(f.fileName, 'out.mp4')
  submitted = []
  const rr = await b.rerun('ec-hist1')
  assert.equal(rr.ok, true); assert.equal(rr.rerunOf, 'ec-hist1')
  assert.equal(submitted[0].category, 'glow')
})
await t('webui: rerun action route', async () => {
  assert.match(server, /action === 'rerun'/)
  assert.match(server, /adapter\.rerun/)
})
await t('dashboard: history panel wired, mirrors identical, no innerHTML in block', async () => {
  assert.equal(html, htmlB)
  assert.match(core, /renderHistoryPanel/)
  assert.match(core, /data-render-history-rerun/)
  assert.match(core, /history=1/)
  const block = extractOrderedSourceRange(core, 'function wireRenderHistory', 'function init()', 'render history block')
  assert.equal(block.includes('innerHTML'), false)
})
console.log(`v942 round82: ${n} passed`)
