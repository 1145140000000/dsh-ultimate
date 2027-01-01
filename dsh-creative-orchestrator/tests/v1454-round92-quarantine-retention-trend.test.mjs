import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeBackupRetention, summarizeBackupUsageTrend } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r92-'))
const historyPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: {} })
const day = 86400000
const writeQ = (stamp, ageDays, pad = 100) => {
  const name = `render-job-history.backup-${stamp}.quarantine.json`
  const p = path.join(tmp, name)
  fs.writeFileSync(p, '{corrupt' + 'c'.repeat(pad))
  const when = new Date(Date.now() - ageDays * day)
  fs.utimesSync(p, when, when)
  return name
}
const oldQ = writeQ('20260101-000001', 40)
const midQ = writeQ('20260101-000002', 10)
const newQ = writeQ('20260101-000003', 1)

await t('quarantine retention normalize: default off, invalid loud, persisted', async () => {
  assert.equal(h.getBackupRetention().retention.quarantineMaxAgeDays, 0)
  assert.equal(normalizeBackupRetention({ quarantineMaxAgeDays: -1 }).ok, false)
  assert.equal(normalizeBackupRetention({ quarantineMaxAgeDays: 1.5 }).ok, false)
  assert.equal(h.setBackupRetention({ quarantineMaxAgeDays: -3 }).ok, false)
  assert.equal(h.getBackupRetention().retention.quarantineMaxAgeDays, 0)
  const list = h.listQuarantinedBackups()
  assert.equal(list.count, 3); assert.equal(list.quarantineMaxAgeDays, 0)
  assert.ok(list.quarantined.every((b) => typeof b.ageDays === 'number' && b.expiresAt === null))
})

await t('preview: expired by quarantine age, zero mutation, off = nothing', async () => {
  const off = h.previewQuarantineCleanup()
  assert.equal(off.ok, true); assert.equal(off.retentionOff, true)
  assert.equal(off.wouldRemoveCount, 0); assert.equal(off.wouldKeepCount, 3)
  const pv = h.previewQuarantineCleanup({ maxAgeDays: 30 })
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true)
  assert.deepEqual(pv.wouldRemove.map((b) => b.backupFileName), [oldQ])
  assert.deepEqual(pv.wouldKeep.map((b) => b.backupFileName).sort(), [midQ, newQ].sort())
  assert.ok(pv.bytesFreed > 0); assert.ok(pv.wouldRemove[0].ageDays > 39)
  for (const name of [oldQ, midQ, newQ]) assert.ok(fs.existsSync(path.join(tmp, name)), name)
  assert.equal(h.previewQuarantineCleanup({ maxAgeDays: -1 }).ok, false)
  // Retention preview carries the quarantine preview for the same policy.
  const rp = h.previewBackupRetention({ quarantineMaxAgeDays: 30 })
  assert.equal(rp.quarantinePreview.wouldRemoveCount, 1)
})

await t('cleanup: off refuses loud, explicit age preview == real, idempotent', async () => {
  const refused = h.cleanupExpiredQuarantined()
  assert.equal(refused.ok, false); assert.match(refused.error, /retention-off/)
  assert.ok(fs.existsSync(path.join(tmp, oldQ)))
  const pv = h.previewQuarantineCleanup({ maxAgeDays: 30 })
  const r = h.cleanupExpiredQuarantined({ maxAgeDays: 30 })
  assert.equal(r.ok, true)
  assert.deepEqual(r.removed, pv.wouldRemove.map((b) => b.backupFileName))
  assert.equal(fs.existsSync(path.join(tmp, oldQ)), false)
  assert.equal(r.remainingQuarantined, 2)
  assert.equal(h.cleanupExpiredQuarantined({ maxAgeDays: 30 }).removedCount, 0)
})

await t('auto-clean: saving policy and quarantining both expire old files', async () => {
  const set = h.setBackupRetention({ quarantineMaxAgeDays: 5 })
  assert.equal(set.ok, true)
  assert.deepEqual(set.quarantinePruned.removed, [midQ]) // 10d old > 5d
  assert.equal(fs.existsSync(path.join(tmp, midQ)), false)
  const h2 = createRenderJobHistory({ historyPath })
  assert.equal(h2.getBackupRetention().retention.quarantineMaxAgeDays, 5)
  // New corrupt backup quarantined; the 1d-old file (now aged past 5d
  // via utimes) is auto-cleaned in the same action.
  const p = path.join(tmp, newQ); const when = new Date(Date.now() - 9 * day); fs.utimesSync(p, when, when)
  fs.writeFileSync(path.join(tmp, 'render-job-history.backup-20260101-000010.json'), '{broken')
  const q = h.quarantineCorruptBackups()
  assert.equal(q.ok, true); assert.equal(q.quarantinedCount, 1)
  assert.deepEqual(q.autoCleanedQuarantine.removed, [newQ])
  assert.equal(h.listQuarantinedBackups().count, 1)
})

await t('usage trend: per-day cumulative vs quota, zero-filled gaps', async () => {
  const writeBackup = (stamp, body) => {
    const name = `render-job-history.backup-${stamp}.json`
    fs.writeFileSync(path.join(tmp, name), body); return name
  }
  const healthy = (pad) => JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(pad) }], deleted: [] })
  const now = new Date(); const pad2 = (x) => String(x).padStart(2, '0')
  const stamp = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
  const a = writeBackup(stamp(new Date(now - 2 * day)), healthy(300))
  const b = writeBackup(stamp(now), healthy(300))
  const c = writeBackup('20200101-000001', healthy(300)) // before window
  const bytes = (name) => fs.statSync(path.join(tmp, name)).size
  // Constructor policy (in-memory) so saving does not prune c first.
  const hq = createRenderJobHistory({ historyPath, backupRetention: { maxCount: 100, maxTotalBytes: bytes(a) + bytes(b) } })
  const r = hq.backupUsageTrend({ days: 7 })
  assert.equal(r.ok, true)
  assert.equal(r.trend.series.length, 7)
  assert.equal(r.trend.beforeWindow.count, 1); assert.equal(r.trend.beforeWindow.bytes, bytes(c))
  const today = r.trend.series[6], twoAgo = r.trend.series[4]
  assert.equal(twoAgo.count, 1); assert.equal(today.count, 1)
  assert.equal(r.trend.currentBytes, bytes(a) + bytes(b) + bytes(c))
  assert.equal(r.trend.overQuotaBytes, bytes(c))
  assert.equal(r.trend.withinQuota, false)
  assert.equal(r.trend.peakDay.cumulativeBytes, r.trend.currentBytes)
  // Pure helper: quota off -> nulls, unknown dates counted honest.
  const pure = summarizeBackupUsageTrend([{ backupFileName: 'nope.json', bytes: 5 }], null, { days: 3 })
  assert.equal(pure.quotaBytes, null); assert.equal(pure.withinQuota, null); assert.equal(pure.unknownDate, 1)
})

await t('adapter + webui + dashboard wiring, dual mirror', async () => {
  const adapter = createPanelExecutionAdapter({ history: h })
  assert.equal(adapter.historyQuarantineCleanupPreview({ maxAgeDays: 5 }).ok, true)
  assert.equal(adapter.historyCleanupExpiredQuarantined().ok, true) // policy 5d, nothing expired
  const trend = adapter.historyBackupUsageTrend({ days: 7 })
  assert.equal(trend.ok, true); assert.equal(trend.trend.series.length, 7)
  for (const needle of ['history-quarantine-cleanup-preview', 'history-cleanup-expired-quarantined',
    'history-backup-usage-trend', 'quarantineMaxAgeDays: parsed.quarantineMaxAgeDays']) {
    assert.ok(server.includes(needle), needle)
  }
  for (const needle of ['data-render-history-retention-quarantine-days', '预览隔离清理', '清理过期隔离文件',
    'data-render-history-quarantine-cleanup-preview', 'data-render-history-cleanup-expired-quarantined',
    'data-render-history-backup-usage-trend', 'history-backup-usage-trend',
    'quarantineMaxAgeDays: Number(retentionQuarantineDays.value']) {
    assert.ok(core.includes(needle), needle)
  }
  assert.equal(html, htmlB)
})

console.log(`v1454 round92 quarantine retention+trend: ${n}/6 passed`)
