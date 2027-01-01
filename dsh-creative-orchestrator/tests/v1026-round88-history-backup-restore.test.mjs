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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r88-'))
const h = createRenderJobHistory({ historyPath: path.join(tmp, 'render-job-history.json') })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: { text: 'v1' } })
h.record({ jobId: 'beta', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', parameters: {} })
const first = h.backupCurrentHistory()
assert.equal(first.ok, true)
// Mutate after the backup: delete beta, add gamma.
h.remove('beta')
h.record({ jobId: 'gamma', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'FAILED', parameters: {} })

await t('listBackups: newest first with entries/bytes; corrupt backup listed loud', async () => {
  fs.writeFileSync(path.join(tmp, 'render-job-history.backup-20200101-000000.json'), 'not json')
  fs.writeFileSync(path.join(tmp, 'unrelated.json'), '{}')
  const r = h.listBackups()
  assert.equal(r.ok, true); assert.equal(r.count, 2)
  assert.equal(r.backups[0].backupFileName, first.backupFileName)
  assert.equal(r.backups[0].entries, 2); assert.ok(r.backups[0].bytes > 0); assert.ok(r.backups[0].savedAt)
  assert.equal(r.backups[1].backupFileName, 'render-job-history.backup-20200101-000000.json')
  assert.match(r.backups[1].parseError, /history-backup-parse-failed/)
})

await t('backupFile: name-validated download resolution, traversal rejected', async () => {
  const ok = h.backupFile(first.backupFileName)
  assert.equal(ok.ok, true); assert.equal(ok.contentType, 'application/json'); assert.ok(ok.bytes > 0)
  assert.equal(fs.existsSync(ok.path), true)
  for (const bad of ['../render-job-history.json', 'render-job-history.json', '/etc/passwd',
    'render-job-history.backup-20200101-000000.json/../x', '', 'render-job-history.backup-19990101-000000.json']) {
    assert.equal(h.backupFile(bad).ok, false, bad)
  }
  assert.match(h.backupFile('render-job-history.backup-19990101-000000.json').error, /not-found/)
  assert.equal(h.readBackup('render-job-history.backup-20200101-000000.json').ok, false)
})

await t('previewRestoreBackup merge: dry-run revives deleted, zero mutation', async () => {
  const before = fs.readFileSync(path.join(tmp, 'render-job-history.json'), 'utf8')
  const pv = h.previewRestoreBackup(first.backupFileName)
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true); assert.equal(pv.mode, 'merge')
  assert.equal(pv.wouldImport, 1) // beta, revived past its tombstone
  assert.equal(pv.wouldUpdate, 0) // alpha unchanged (equal updatedAt skipped)
  assert.equal(pv.skippedCount, 1)
  assert.equal(h.get('beta'), null)
  assert.equal(fs.readFileSync(path.join(tmp, 'render-job-history.json'), 'utf8'), before)
  assert.equal(h.previewRestoreBackup(first.backupFileName, { mode: 'bogus' }).ok, false)
})

await t('restoreBackup merge: preview counts == restore, current backed up first', async () => {
  const pv = h.previewRestoreBackup(first.backupFileName)
  const r = h.restoreBackup(first.backupFileName)
  assert.equal(r.ok, true); assert.equal(r.mode, 'merge')
  assert.equal(r.imported, pv.wouldImport); assert.equal(r.updated, pv.wouldUpdate)
  assert.ok(r.preRestoreBackup?.backupFileName)
  assert.notEqual(r.preRestoreBackup.backupFileName, first.backupFileName)
  const pre = JSON.parse(fs.readFileSync(r.preRestoreBackup.backupPath, 'utf8'))
  assert.deepEqual(pre.jobs.map((j) => j.jobId).sort(), ['alpha', 'gamma']) // pre-restore state
  assert.equal(h.get('beta').state, 'SUCCEEDED') // revived
  assert.ok(h.get('gamma')) // merge keeps newer entries
})

await t('preview + restore replace: full swap drops absent entries loud', async () => {
  const pv = h.previewRestoreBackup(first.backupFileName, { mode: 'replace' })
  assert.equal(pv.ok, true); assert.equal(pv.mode, 'replace')
  assert.equal(pv.wouldRemove, 1); assert.deepEqual(pv.removedIds, ['gamma'])
  assert.equal(pv.estimatedRemainingAfter, 2)
  assert.ok(h.get('gamma')) // preview mutates nothing
  const r = h.restoreBackup(first.backupFileName, { mode: 'replace' })
  assert.equal(r.ok, true); assert.equal(r.removed, 1); assert.deepEqual(r.removedIds, ['gamma'])
  assert.ok(r.preRestoreBackup?.backupFileName)
  assert.equal(h.get('gamma'), null)
  assert.deepEqual(h.list({ limit: 10 }).map((e) => e.jobId).sort(), ['alpha', 'beta'])
  assert.equal(h.restoreBackup('render-job-history.backup-20200101-000000.json').ok, false) // corrupt
})

await t('adapter + webui + dashboard wiring, mirrors identical', async () => {
  const adapter = createPanelExecutionAdapter({ history: h })
  const list = adapter.historyBackups()
  assert.equal(list.ok, true); assert.ok(list.count >= 3)
  assert.match(list.backups[0].downloadUrl, /^\/api\/studio\/render-jobs\/backup\/.+\/download$/)
  const pv = adapter.historyBackupPreview(first.backupFileName)
  assert.equal(pv.ok, true)
  const file = adapter.historyBackupFile(first.backupFileName)
  assert.equal(file.ok, true); assert.equal(file.contentType, 'application/json')
  assert.equal(adapter.historyBackupFile('../../etc/passwd').ok, false)
  assert.match(server, /history-backup-preview/)
  assert.match(server, /history-restore-backup/)
  assert.match(server, /backups'\) === '1'/)
  assert.match(core, /data-render-history-backups/)
  assert.match(core, /history-restore-backup/)
  assert.match(core, /恢复前备份/)
  assert.equal(html, htmlB)
})
console.log(`v1026 round88 history-backup-restore: ${n} passed`)
