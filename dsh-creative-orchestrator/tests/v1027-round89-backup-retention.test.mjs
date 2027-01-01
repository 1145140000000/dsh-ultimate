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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r89-'))
const historyPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: {} })

await t('retention defaults + normalize validation loud', async () => {
  assert.deepEqual(h.getBackupRetention().retention, { maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(normalizeBackupRetention({ maxCount: 0 }).ok, false)
  assert.equal(normalizeBackupRetention({ maxCount: 101 }).ok, false)
  assert.equal(normalizeBackupRetention({ maxAgeDays: -1 }).ok, false)
  assert.equal(normalizeBackupRetention({ maxCount: 2.5 }).ok, false)
  assert.deepEqual(normalizeBackupRetention({ maxCount: 3 }).retention, { maxCount: 3, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  const bad = h.setBackupRetention({ maxCount: 0 })
  assert.equal(bad.ok, false); assert.match(bad.error, /retention-invalid/)
  assert.deepEqual(h.getBackupRetention().retention, { maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
})

await t('manual backup + count retention prunes oldest, newest survives', async () => {
  for (const stamp of ['20260101-000001', '20260101-000002', '20260101-000003']) {
    fs.writeFileSync(path.join(tmp, `render-job-history.backup-${stamp}.json`),
      JSON.stringify({ version: 1, savedAt: 1, jobs: [], deleted: [] }))
  }
  const set = h.setBackupRetention({ maxCount: 2 })
  assert.equal(set.ok, true); assert.equal(set.remainingBackups, 2); assert.equal(set.pruned.length, 1)
  const now = h.backupCurrentHistory()
  assert.equal(now.ok, true); assert.equal(now.remainingBackups, 2)
  assert.equal(now.retention.maxCount, 2)
  assert.equal(h.listBackups().backups[0].backupFileName, now.backupFileName)
})

await t('age retention drops old by stamp, newest always survives', async () => {
  fs.writeFileSync(path.join(tmp, 'render-job-history.backup-20200101-000000.json'),
    JSON.stringify({ version: 1, savedAt: 1, jobs: [], deleted: [] }))
  const set = h.setBackupRetention({ maxCount: 100, maxAgeDays: 30, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(set.ok, true)
  assert.ok(set.pruned.includes('render-job-history.backup-20200101-000000.json'))
  assert.ok(h.listBackups().count >= 1)
  // Even if every backup is old, the newest one is kept.
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r89b-'))
  const h2 = createRenderJobHistory({ historyPath: path.join(tmp2, 'render-job-history.json'), backupRetention: { maxCount: 100, maxAgeDays: 1 } })
  fs.writeFileSync(path.join(tmp2, 'render-job-history.backup-20200101-000000.json'), JSON.stringify({ jobs: [] }))
  fs.writeFileSync(path.join(tmp2, 'render-job-history.backup-20200102-000000.json'), JSON.stringify({ jobs: [] }))
  const pruned = h2.pruneBackups()
  assert.equal(pruned.remaining, 1)
  assert.equal(h2.listBackups().backups[0].backupFileName, 'render-job-history.backup-20200102-000000.json')
})

await t('retention persists across instances; constructor override wins in memory', async () => {
  const again = createRenderJobHistory({ historyPath })
  assert.deepEqual(again.getBackupRetention().retention, { maxCount: 100, maxAgeDays: 30, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  const override = createRenderJobHistory({ historyPath, backupRetention: { maxCount: 5 } })
  assert.deepEqual(override.getBackupRetention().retention, { maxCount: 5, maxAgeDays: 30, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.throws(() => createRenderJobHistory({ historyPath, backupRetention: { maxCount: 0 } }), /retention-invalid/)
})

await t('deleteBackup: removes one, traversal/unknown reject loud, history untouched', async () => {
  const list = h.listBackups()
  const target = list.backups[list.backups.length - 1].backupFileName
  const before = fs.readFileSync(historyPath, 'utf8')
  const del = h.deleteBackup(target)
  assert.equal(del.ok, true); assert.equal(del.removed, 1)
  assert.equal(fs.existsSync(path.join(tmp, target)), false)
  assert.equal(fs.readFileSync(historyPath, 'utf8'), before)
  for (const bad of ['../render-job-history.json', 'render-job-history.json', '', target]) {
    assert.equal(h.deleteBackup(bad).ok, false, bad)
  }
})

await t('adapter + webui + dashboard wiring, mirrors identical', async () => {
  const adapter = createPanelExecutionAdapter({ dataRoot: tmp })
  const now = adapter.historyBackupNow()
  assert.equal(now.ok, true); assert.ok(now.backupFileName)
  const got = adapter.historyBackupRetention()
  assert.equal(got.ok, true); assert.equal(got.retention.maxCount, 100)
  const set = adapter.historyBackupRetention({ maxCount: 3, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
  assert.equal(set.ok, true); assert.equal(set.retention.maxCount, 3)
  assert.ok(adapter.historyBackups().retention)
  const del = adapter.historyDeleteBackup(now.backupFileName)
  assert.equal(del.ok, true)
  for (const action of ['history-backup-now', 'history-delete-backup', 'history-backup-retention']) {
    assert.ok(server.includes(`action === '${action}'`), action)
    assert.ok(core.includes(`action: '${action}'`), action)
  }
  for (const marker of ['data-render-history-backup-now', 'data-render-history-backup-delete',
    'data-render-history-retention-count', 'data-render-history-retention-days', '立即备份', '删除备份', '保存保留策略']) {
    assert.ok(core.includes(marker), marker)
  }
  assert.equal(html, htmlB)
})
console.log(`v1027 round89: ${n} passed`)
