import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r87-'))
const h = createRenderJobHistory({ historyPath: path.join(tmp, 'render-job-history.json') })
h.record({ jobId: 'keep', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: { text: 'old' } })
h.record({ jobId: 'gone', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'FAILED', parameters: {} })
h.remove('gone')
const future = Date.now() + 100000
const payload = { jobs: [
  { jobId: 'keep', panelId: 'glowPanel', state: 'SUCCEEDED', parameters: { text: 'newer' }, createdAt: 1, updatedAt: future },
  { jobId: 'gone', panelId: 'glowPanel', state: 'FAILED', createdAt: 1, updatedAt: future },
  { panelId: 'noIdPanel', state: 'FAILED' },
  { jobId: 'wip', panelId: 'glowPanel', state: 'RUNNING', parameters: {}, createdAt: 2, updatedAt: future },
  { jobId: 'fresh', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', parameters: {}, createdAt: 3, updatedAt: future },
] }

await t('previewImport: dry-run counts/conflicts, zero mutation, zero persist', async () => {
  const before = fs.readFileSync(path.join(tmp, 'render-job-history.json'), 'utf8')
  const pv = h.previewImport(payload)
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true)
  assert.equal(pv.wouldImport, 2); assert.equal(pv.wouldUpdate, 1); assert.equal(pv.skippedCount, 2)
  assert.equal(pv.convertedInterrupted, 1)
  assert.equal(pv.remaining, 1); assert.equal(pv.estimatedRemainingAfter, 3)
  const byId = Object.fromEntries(pv.conflicts.map((c) => [String(c.jobId), c]))
  assert.equal(byId.keep.kind, 'update'); assert.equal(byId.keep.existingState, 'SUCCEEDED')
  assert.equal(byId.gone.kind, 'skip'); assert.equal(byId.gone.reason, 'deleted-tombstone')
  assert.equal(byId.wip.kind, 'new'); assert.equal(byId.wip.willConvertInterrupted, true)
  assert.equal(h.get('keep').parameters.text, 'old')
  assert.equal(h.get('fresh'), null); assert.equal(h.get('wip'), null)
  assert.equal(fs.readFileSync(path.join(tmp, 'render-job-history.json'), 'utf8'), before)
  assert.equal(fs.readdirSync(tmp).filter((f) => f.includes('.backup-')).length, 0)
  assert.equal(h.previewImport('not json').ok, false)
  assert.equal(h.previewImport({ nope: 1 }).ok, false)
})

await t('importEntries: preview counts == real import, pre-import backup written', async () => {
  const pv = h.previewImport(payload)
  const r = h.importEntries(payload)
  assert.equal(r.ok, true)
  assert.equal(r.imported, pv.wouldImport); assert.equal(r.updated, pv.wouldUpdate)
  assert.equal(r.skippedCount, pv.skippedCount); assert.equal(r.convertedInterrupted, pv.convertedInterrupted)
  assert.equal(h.get('keep').parameters.text, 'newer')
  assert.equal(h.get('wip').state, 'INTERRUPTED')
  assert.ok(r.backup?.backupFileName?.match(/^render-job-history\.backup-\d{8}-\d{6}(-\d+)?\.json$/))
  const backup = JSON.parse(fs.readFileSync(r.backup.backupPath, 'utf8'))
  assert.equal(backup.backupOf, 'render-job-history.json')
  assert.deepEqual(backup.jobs.map((j) => j.jobId), ['keep'])
  assert.equal(backup.jobs[0].parameters.text, 'old')
  assert.ok(backup.deleted.includes('gone'))
})

await t('importEntries: no-change import makes no backup; backup:false opts out', async () => {
  const count = () => fs.readdirSync(tmp).filter((f) => f.includes('.backup-')).length
  const before = count()
  const noop = h.importEntries({ jobs: [{ jobId: 'keep', state: 'SUCCEEDED', createdAt: 1, updatedAt: 1 }] })
  assert.equal(noop.ok, true); assert.equal(noop.imported + noop.updated, 0); assert.equal(noop.backup, null)
  assert.equal(count(), before)
  const opted = h.importEntries({ jobs: [{ jobId: 'opt-out', state: 'FAILED', createdAt: 4, updatedAt: future }] }, { backup: false })
  assert.equal(opted.imported, 1); assert.equal(opted.backup, null); assert.equal(count(), before)
})

await t('backupCurrentHistory: keeps newest 10 backups', async () => {
  for (let i = 0; i < 12; i++) assert.equal(h.backupCurrentHistory().ok, true)
  const files = fs.readdirSync(tmp).filter((f) => f.includes('.backup-'))
  assert.equal(files.length, 10)
})

await t('adapter + webui + dashboard wiring, mirrors identical', async () => {
  const adapter = createPanelExecutionAdapter({ history: h })
  const pv = adapter.historyImportPreview({ jobs: [{ jobId: 'via-adapter', state: 'FAILED', createdAt: 5, updatedAt: future }] })
  assert.equal(pv.ok, true); assert.equal(pv.wouldImport, 1); assert.equal(h.get('via-adapter'), null)
  const r = adapter.historyImport({ jobs: [{ jobId: 'via-adapter', state: 'FAILED', createdAt: 5, updatedAt: future }] })
  assert.equal(r.imported, 1); assert.ok(r.backup?.backupFileName)
  assert.match(server, /history-import-preview/)
  assert.match(core, /history-import-preview/)
  assert.match(core, /导入预览：将导入/)
  assert.match(core, /导入前备份/)
  assert.equal(html, htmlB)
})
console.log(`v1025 round87 history-import-preview-backup: ${n} passed`)
