import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeBackupRetention } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r91-'))
const historyPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: {} })
const writeBackup = (stamp, body) => {
  const name = `render-job-history.backup-${stamp}.json`
  fs.writeFileSync(path.join(tmp, name), body)
  return name
}
const healthy = (pad) => JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(pad) }], deleted: [] })
// oldest..newest: healthy, corrupt, healthy, healthy(newest)
const names = [
  writeBackup('20260101-000001', healthy(400)),
  writeBackup('20260101-000002', '{corrupt' + 'c'.repeat(400)),
  writeBackup('20260101-000003', healthy(400)),
  writeBackup('20260101-000004', healthy(400)),
]
const bytesOf = (name) => fs.statSync(path.join(tmp, name)).size

await t('quota normalize: default off, invalid loud, old policy untouched', async () => {
  assert.deepEqual(h.getBackupRetention().retention, { maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(normalizeBackupRetention({ maxTotalBytes: -1 }).ok, false)
  assert.equal(normalizeBackupRetention({ maxTotalBytes: 1.5 }).ok, false)
  assert.equal(h.setBackupRetention({ maxTotalBytes: -5 }).ok, false)
  assert.equal(h.getBackupRetention().retention.maxTotalBytes, 0)
  const u = h.backupUsage().usage
  assert.equal(u.quotaBytes, null); assert.equal(u.withinQuota, null); assert.equal(u.overQuotaBytes, 0)
})

await t('quota preview: oldest healthy pruned first, corrupt+newest kept, zero mutation', async () => {
  const total = names.reduce((a, x) => a + bytesOf(x), 0)
  // Quota that forces dropping exactly the oldest healthy backup:
  // corrupt (names[1]) must NOT be auto-pruned by quota.
  const quota = total - bytesOf(names[0])
  const pv = h.previewBackupRetention({ maxCount: 100, maxTotalBytes: quota })
  assert.equal(pv.ok, true)
  assert.deepEqual(pv.wouldPrune.map((b) => [b.backupFileName, b.reason]), [[names[0], 'quota']])
  assert.equal(pv.remainingBytes, quota)
  assert.equal(pv.withinQuotaAfter, true); assert.equal(pv.overQuotaBytesAfter, 0)
  for (const name of names) assert.ok(fs.existsSync(path.join(tmp, name)), name)
  assert.equal(h.getBackupRetention().retention.maxTotalBytes, 0)
  // Tiny quota: every healthy non-newest goes, corrupt + newest survive,
  // excess reported honestly instead of deleting the last snapshot.
  const pv2 = h.previewBackupRetention({ maxCount: 100, maxTotalBytes: 10 })
  assert.deepEqual(pv2.wouldPrune.map((b) => b.backupFileName), [names[2], names[0]])
  assert.deepEqual(pv2.wouldKeep.map((b) => b.backupFileName), [names[3], names[1]])
  assert.equal(pv2.withinQuotaAfter, false)
  assert.equal(pv2.overQuotaBytesAfter, pv2.remainingBytes - 10)
})

await t('quota save: preview == real prune, policy persisted, usage quota status', async () => {
  const total = names.reduce((a, x) => a + bytesOf(x), 0)
  const quota = total - bytesOf(names[0])
  const pv = h.previewBackupRetention({ maxCount: 100, maxTotalBytes: quota })
  const set = h.setBackupRetention({ maxCount: 100, maxTotalBytes: quota })
  assert.equal(set.ok, true)
  assert.deepEqual(set.pruned, pv.wouldPrune.map((b) => b.backupFileName))
  assert.equal(fs.existsSync(path.join(tmp, names[0])), false)
  assert.ok(fs.existsSync(path.join(tmp, names[1]))) // corrupt untouched by quota
  const u = h.backupUsage().usage
  assert.equal(u.quotaBytes, quota); assert.equal(u.withinQuota, true); assert.equal(u.overQuotaBytes, 0)
  const h2 = createRenderJobHistory({ historyPath })
  assert.equal(h2.getBackupRetention().retention.maxTotalBytes, quota)
  // Manual backup under quota prunes oldest healthy to stay in quota.
  const before = h.listBackups().backups.map((b) => b.backupFileName)
  const now = h.backupCurrentHistory()
  assert.equal(now.ok, true)
  assert.ok(h.backupUsage().usage.totalBytes <= quota || h.listBackups().count <= 2)
  assert.ok(!before.includes(now.backupFileName))
})

await t('quarantine: corrupt renamed, excluded from list/quota, download+delete', async () => {
  assert.equal(h.listBackups().usage.corruptCount, 1)
  const badMode = h.cleanupCorruptBackups({ mode: 'shred' })
  assert.equal(badMode.ok, false); assert.match(badMode.error, /unknown-mode/)
  const r = h.quarantineCorruptBackups()
  assert.equal(r.ok, true); assert.equal(r.mode, 'quarantine')
  assert.equal(r.quarantinedCount, 1); assert.equal(r.removedCount, 0)
  const qName = r.quarantined[0].quarantinedFileName
  assert.equal(qName, names[1].replace(/\.json$/, '.quarantine.json'))
  assert.equal(fs.existsSync(path.join(tmp, names[1])), false)
  assert.ok(fs.existsSync(path.join(tmp, qName)))
  assert.equal(h.listBackups().usage.corruptCount, 0)
  const list = h.listQuarantinedBackups()
  assert.equal(list.count, 1)
  assert.equal(list.quarantined[0].originalBackupFileName, names[1])
  assert.equal(list.totalBytes, bytesOf(qName))
  // Forensic download resolves; plain deleteBackup refuses quarantine.
  const file = h.backupFile(qName)
  assert.equal(file.ok, true); assert.equal(file.quarantined, true)
  assert.equal(h.deleteBackup(qName).ok, false)
  assert.equal(h.deleteQuarantinedBackup('../' + qName).ok, false)
  assert.equal(h.deleteQuarantinedBackup('render-job-history.backup-20260101-000099.quarantine.json').ok, false)
  const del = h.deleteQuarantinedBackup(qName)
  assert.equal(del.ok, true); assert.equal(del.remainingQuarantined, 0)
  assert.equal(fs.existsSync(path.join(tmp, qName)), false)
  // Idempotent: nothing corrupt left to quarantine.
  assert.equal(h.quarantineCorruptBackups().quarantinedCount, 0)
})

await t('adapter + webui + dashboard wiring (quota MB, quarantine, dual mirror)', async () => {
  writeBackup('20260101-000010', '{broken again')
  const adapter = createPanelExecutionAdapter({ history: h })
  const q = adapter.historyQuarantineCorruptBackups()
  assert.equal(q.ok, true); assert.equal(q.quarantinedCount, 1)
  const backups = adapter.historyBackups()
  assert.equal(backups.quarantinedCount, 1)
  assert.match(backups.quarantined[0].downloadUrl, /quarantine\.json\/download$/)
  assert.equal(adapter.historyQuarantinedBackups().count, 1)
  assert.equal(adapter.historyDeleteQuarantinedBackup(backups.quarantined[0].backupFileName).ok, true)
  assert.equal(adapter.historyCleanupCorruptBackups('quarantine').mode, 'quarantine')
  for (const needle of ['history-quarantine-corrupt-backups', 'history-delete-quarantined-backup', 'maxTotalBytes: parsed.maxTotalBytes']) {
    assert.ok(server.includes(needle), needle)
  }
  for (const needle of ['data-render-history-retention-quota-mb', '隔离损坏备份', 'data-render-history-quarantine-corrupt',
    'data-render-history-quarantined-row', 'history-quarantine-corrupt-backups', 'maxTotalBytes: Math.round']) {
    assert.ok(core.includes(needle), needle)
  }
  assert.equal(html, htmlB)
})

console.log(`v1029 round91 backup quota+quarantine: ${n}/5 passed`)
