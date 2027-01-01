import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, summarizeBackupUsage } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r90-'))
const historyPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: {} })
const writeBackup = (stamp, body) => {
  const name = `render-job-history.backup-${stamp}.json`
  fs.writeFileSync(path.join(tmp, name), body)
  return name
}
const healthy = (jobs = []) => JSON.stringify({ version: 1, savedAt: 1, jobs, deleted: [] })
const names = [
  writeBackup('20260101-000001', healthy()),
  writeBackup('20260101-000002', healthy([{ jobId: 'x' }])),
  writeBackup('20260101-000003', '{not json'),
  writeBackup('20260101-000004', JSON.stringify({ version: 1, savedAt: 1 })), // jobs missing = corrupt
  writeBackup('20260101-000005', healthy([{ jobId: 'y' }, { jobId: 'z' }])),
]

await t('usage stats: totals, healthy/corrupt split, largest/newest/oldest', async () => {
  const list = h.listBackups()
  assert.equal(list.count, 5)
  const u = list.usage
  assert.equal(u.count, 5)
  assert.equal(u.healthyCount, 3); assert.equal(u.corruptCount, 2)
  assert.equal(u.totalBytes, list.backups.reduce((a, b) => a + b.bytes, 0))
  assert.equal(u.healthyBytes + u.corruptBytes, u.totalBytes)
  assert.deepEqual([...u.corruptFileNames].sort(), [names[2], names[3]].sort())
  assert.equal(u.newestBackup, names[4]); assert.equal(u.oldestBackup, names[0])
  assert.equal(u.averageBytes, Math.round(u.totalBytes / 5))
  assert.ok(u.largestBackup.bytes >= u.averageBytes)
  assert.deepEqual(h.backupUsage().usage, u)
  assert.deepEqual(summarizeBackupUsage([]), { count: 0, totalBytes: 0, healthyCount: 0, healthyBytes: 0,
    corruptCount: 0, corruptBytes: 0, corruptFileNames: [], unknownBytes: 0, averageBytes: 0,
    largestBackup: null, newestBackup: null, oldestBackup: null, quotaBytes: null, overQuotaBytes: 0, withinQuota: null })
})

await t('retention dry-run: exact would-prune set + reasons, zero mutation', async () => {
  const policyBefore = fs.existsSync(path.join(tmp, 'render-job-history.backup-policy.json'))
  const pv = h.previewBackupRetention({ maxCount: 2 })
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true)
  assert.deepEqual(pv.candidateRetention, { maxCount: 2, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.deepEqual(pv.retention, { maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(pv.wouldKeepCount, 2); assert.equal(pv.wouldPruneCount, 3)
  assert.deepEqual(pv.wouldPrune.map((b) => b.backupFileName), [names[2], names[1], names[0]])
  assert.ok(pv.wouldPrune.every((b) => b.reason === 'count'))
  assert.equal(pv.bytesFreed, pv.wouldPrune.reduce((a, b) => a + b.bytes, 0))
  assert.equal(pv.remainingBytes + pv.bytesFreed, pv.usage.totalBytes)
  // Zero mutation: files, policy and persisted policy file untouched.
  for (const name of names) assert.ok(fs.existsSync(path.join(tmp, name)), name)
  assert.deepEqual(h.getBackupRetention().retention, { maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(fs.existsSync(path.join(tmp, 'render-job-history.backup-policy.json')), policyBefore)
  // Age reason + newest always survives even when everything is old.
  const pvAge = h.previewBackupRetention({ maxCount: 100, maxAgeDays: 30, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null }, { now: Date.now() + 10 * 365 * 86400000 })
  assert.equal(pvAge.wouldKeepCount, 1)
  assert.equal(pvAge.wouldKeep[0].backupFileName, names[4])
  assert.ok(pvAge.wouldPrune.every((b) => b.reason === 'age'))
  // Invalid candidate rejects loud, same as saving.
  const bad = h.previewBackupRetention({ maxCount: 0 })
  assert.equal(bad.ok, false); assert.match(bad.error, /retention-invalid/)
})

await t('preview == actual prune when the policy is saved', async () => {
  const pv = h.previewBackupRetention({ maxCount: 3 })
  const set = h.setBackupRetention({ maxCount: 3 })
  assert.equal(set.ok, true)
  assert.deepEqual(set.pruned.sort(), pv.wouldPrune.map((b) => b.backupFileName).sort())
  assert.equal(set.remainingBackups, pv.wouldKeepCount)
  for (const b of pv.wouldPrune) assert.equal(fs.existsSync(path.join(tmp, b.backupFileName)), false)
})

await t('cleanup corrupt: only parseError backups go, healthy + history untouched', async () => {
  // Remaining after count-3 prune: names[4] healthy, names[3] corrupt, names[2] corrupt.
  assert.deepEqual(h.listBackups().backups.map((b) => b.backupFileName), [names[4], names[3], names[2]])
  const historyBefore = fs.readFileSync(historyPath, 'utf8')
  const r = h.cleanupCorruptBackups()
  assert.equal(r.ok, true); assert.equal(r.removedCount, 2); assert.deepEqual(r.failed, [])
  assert.deepEqual(r.removed.sort(), [names[2], names[3]].sort())
  assert.ok(r.bytesFreed > 0); assert.equal(r.remainingBackups, 1)
  assert.equal(r.usage.corruptCount, 0); assert.equal(r.usage.healthyCount, 1)
  assert.ok(fs.existsSync(path.join(tmp, names[4])))
  assert.equal(fs.readFileSync(historyPath, 'utf8'), historyBefore)
  // Idempotent: second cleanup is a no-op success.
  const again = h.cleanupCorruptBackups()
  assert.equal(again.ok, true); assert.equal(again.removedCount, 0); assert.equal(again.bytesFreed, 0)
  // Even a corrupt newest backup is cleaned (explicit action).
  const corruptNewest = writeBackup('20260101-000009', 'broken')
  const r2 = h.cleanupCorruptBackups()
  assert.deepEqual(r2.removed, [corruptNewest])
  assert.ok(fs.existsSync(path.join(tmp, names[4])))
})

await t('adapter + webui + dashboard wiring, mirrors identical', async () => {
  const adapter = createPanelExecutionAdapter({ dataRoot: tmp })
  const pv = adapter.historyBackupRetentionPreview({ maxCount: 1 })
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true)
  const usage = adapter.historyBackupUsage()
  assert.equal(usage.ok, true); assert.equal(usage.usage.count, 1)
  assert.ok(adapter.historyBackups().usage)
  const cleanup = adapter.historyCleanupCorruptBackups()
  assert.equal(cleanup.ok, true); assert.equal(cleanup.removedCount, 0)
  for (const action of ['history-backup-retention-preview', 'history-backup-usage', 'history-cleanup-corrupt-backups']) {
    assert.ok(server.includes(`action === '${action}'`), action)
    assert.ok(core.includes(`action: '${action}'`), action)
  }
  for (const marker of ['data-render-history-retention-preview', 'data-render-history-backup-usage',
    'data-render-history-cleanup-corrupt', '预览保留策略', '清理损坏备份', '备份占用']) {
    assert.ok(core.includes(marker), marker)
  }
  assert.equal(html, htmlB)
})
console.log(`v1028 round90: ${n} passed`)
