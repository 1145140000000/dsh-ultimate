import assert from 'node:assert/strict'
import { extractOrderedSourceRange } from './helpers/source-adapters.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, historyExportFileName } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r86-'))
const h = createRenderJobHistory({ historyPath: path.join(tmp, 'render-job-history.json') })
h.record({ jobId: 'keep', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: { text: 'old' }, updatedAt: 5000 })
h.record({ jobId: 'gone', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'FAILED', parameters: {} })
h.remove('gone')

await t('importEntries: merge newer wins, older/tombstone/invalid skipped loud', async () => {
  const r = h.importEntries({ jobs: [
    { jobId: 'keep', panelId: 'glowPanel', state: 'SUCCEEDED', parameters: { text: 'stale' }, createdAt: 1, updatedAt: 4000 },
    { jobId: 'gone', panelId: 'glowPanel', state: 'FAILED', createdAt: 1, updatedAt: 9000 },
    { panelId: 'noIdPanel', state: 'FAILED' },
    { jobId: 'new-1', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', parameters: { coverage: 0.5 }, createdAt: 2, updatedAt: 6000 },
  ] })
  assert.equal(r.ok, true); assert.equal(r.imported, 1); assert.equal(r.updated, 0)
  assert.deepEqual(r.skipped.map((x) => x.reason).sort(), ['deleted-tombstone', 'existing-newer-or-equal', 'missing-jobId'])
  assert.equal(h.get('keep').parameters.text, 'old')
  assert.equal(h.get('gone'), null)
  assert.ok(h.get('new-1'))
})
await t('importEntries: update path, duplicate-in-payload, non-terminal -> INTERRUPTED', async () => {
  const r = h.importEntries(JSON.stringify([
    { jobId: 'keep', panelId: 'glowPanel', state: 'SUCCEEDED', parameters: { text: 'mid' }, createdAt: 1, updatedAt: Date.now() + 50000 },
    { jobId: 'keep', panelId: 'glowPanel', state: 'SUCCEEDED', parameters: { text: 'newest' }, createdAt: 1, updatedAt: Date.now() + 100000 },
    { jobId: 'wip', panelId: 'glowPanel', state: 'RUNNING', parameters: { text: 'x' }, createdAt: 3, updatedAt: Date.now() + 100000 },
  ]))
  assert.equal(r.ok, true); assert.equal(r.updated, 1); assert.equal(r.imported, 1)
  assert.equal(r.convertedInterrupted, 1)
  assert.equal(h.get('keep').parameters.text, 'newest')
  assert.equal(h.get('wip').state, 'INTERRUPTED')
  assert.match(h.get('wip').error, /not requeued/)
})
await t('importEntries: reviveDeleted explicit, invalid payloads loud, round-trip export', async () => {
  assert.equal(h.importEntries('not json').ok, false)
  assert.equal(h.importEntries({ nope: 1 }).ok, false)
  const revived = h.importEntries({ jobs: [{ jobId: 'gone', state: 'FAILED', createdAt: 1, updatedAt: 9500 }] }, { reviveDeleted: true })
  assert.equal(revived.imported, 1); assert.ok(h.get('gone'))
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r86b-'))
  const h2 = createRenderJobHistory({ historyPath: path.join(dir, 'render-job-history.json') })
  const exp = h.exportEntries({})
  const back = h2.importEntries(exp)
  assert.equal(back.imported, exp.count)
  assert.equal(h2.list({ limit: 500 }).length, exp.count)
})
await t('historyExportFileName: filters + selected + sanitized + timestamp', async () => {
  const at = new Date(2026, 11, 31, 5, 42, 7)
  assert.equal(historyExportFileName({ state: 'FAILED', query: 'glow panel!' }, at),
    'render-history-state-FAILED-q-glow-panel-20261231-054207.json')
  assert.equal(historyExportFileName({ jobIds: ['a', 'b'] }, at),
    'render-history-selected-2-20261231-054207.json')
  assert.equal(historyExportFileName({}, at), 'render-history-20261231-054207.json')
})
await t('adapter: historyExport fileName + historyImport merge', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r86a-'))
  const a = createPanelExecutionAdapter({ effectcraftJobs: { capabilities: () => ({}), submit: () => ({ ok: true, jobId: 'x', state: 'QUEUED' }), getStatus: () => ({ ok: false }), getResult: () => ({ ok: false }), list: () => [] }, dataRoot: dir })
  const r1 = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.5 } })
  const exp = a.historyExport({ state: 'SUCCEEDED', query: 'cloud' })
  assert.match(exp.fileName, /^render-history-state-SUCCEEDED-q-cloud-\d{8}-\d{6}\.json$/)
  assert.equal(JSON.parse(exp.json).fileName, exp.fileName)
  const imp = a.historyImport({ jobs: [{ jobId: 'imported-1', panelId: 'glowPanel', state: 'SUCCEEDED', parameters: { text: 'hi' }, createdAt: 1, updatedAt: 8000 }] })
  assert.equal(imp.ok, true); assert.equal(imp.imported, 1)
  assert.ok(a.historyDetail('imported-1').ok)
  assert.ok(a.historyDetail(r1.jobId).ok)
})
await t('webui + dashboard: history-import wired, mirrors identical, no innerHTML', async () => {
  assert.match(server, /action === 'history-import'/)
  assert.match(server, /adapter\.historyImport/)
  assert.equal(html, htmlB)
  for (const attr of ['data-render-history-import', 'data-render-history-import-file']) assert.match(core, new RegExp(attr), attr)
  assert.match(core, /history-import/)
  assert.match(core, /r\.fileName/)
  const block = extractOrderedSourceRange(core, 'function wireRenderHistory', 'function init()', 'render history block')
  assert.equal(block.includes('innerHTML'), false)
})
console.log(`v1024 round86: ${n} passed`)
