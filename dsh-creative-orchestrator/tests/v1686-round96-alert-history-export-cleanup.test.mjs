import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeBackupRetention,
  DEFAULT_BACKUP_RETENTION, formatQuotaAlertHistoryExport } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r96-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  const pad2 = (x) => String(x).padStart(2, '0')
  const d = new Date()
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
  const backupPath = path.join(tmp, `render-job-history.backup-${stamp}.json`)
  fs.writeFileSync(backupPath, JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(400) }], deleted: [] }))
  const bytes = fs.statSync(backupPath).size
  // Usage ~= 71.4%: ok under 80/95, warn under 50/90.
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: Math.round(bytes * 1.4) } })
  return { tmp, historyPath, bytes, h }
}
function flip(h, warn) {
  h.setBackupRetention({ quotaAlertWarnPercent: warn ? 50 : 80,
    quotaAlertCriticalPercent: warn ? 90 : 95 }, { prune: false })
}

await t('history cap configurable in retention policy, invalid loud, enforced on record', async () => {
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertHistoryMaxEntries, 200)
  for (const bad of [0, 1001, 1.5, 'x'])
    assert.equal(normalizeBackupRetention({ quotaAlertHistoryMaxEntries: bad }).ok, false, String(bad))
  const { historyPath, h } = fixture()
  assert.equal(h.setBackupRetention({ quotaAlertHistoryMaxEntries: 2 }, { prune: false }).ok, true)
  assert.equal(createRenderJobHistory({ historyPath }).getBackupRetention()
    .retention.quotaAlertHistoryMaxEntries, 2) // persisted across instances
  h.backupQuotaView() // ok (1)
  flip(h, true) // warn (2)
  flip(h, false) // ok (3 -> capped to newest 2)
  const hist = h.backupQuotaAlertHistory()
  assert.equal(hist.count, 2); assert.equal(hist.maxEntries, 2)
  assert.deepEqual(hist.transitions.map((x) => x.toLevel), ['warn', 'ok'])
  const badSave = h.setBackupRetention({ quotaAlertHistoryMaxEntries: 0 }, { prune: false })
  assert.equal(badSave.ok, false)
  assert.equal(h.getBackupRetention().retention.quotaAlertHistoryMaxEntries, 2) // old untouched
})

await t('alert history export CSV/JSON, unknown format and corrupt file loud', async () => {
  const { tmp, h } = fixture()
  h.backupQuotaView(); flip(h, true)
  const json = h.backupQuotaAlertHistoryExport({ format: 'json' })
  assert.equal(json.ok, true); assert.equal(json.count, 2); assert.equal(json.currentLevel, 'warn')
  assert.match(json.fileName, /^quota-alert-history-\d{8}-2\.json$/)
  const parsed = JSON.parse(json.content)
  assert.equal(parsed.transitions.length, 2)
  assert.equal(parsed.transitions[1].toLevel, 'warn')
  const csv = h.backupQuotaAlertHistoryExport({ format: 'csv' })
  assert.equal(csv.ok, true); assert.equal(csv.contentType, 'text/csv')
  const lines = csv.content.trimEnd().split('\n')
  assert.equal(lines.length, 3)
  assert.ok(lines[0].startsWith('at,atIso,reason,fromLevel,toLevel,usagePercent,'))
  assert.ok(lines[2].includes(',warn,')); assert.ok(lines[2].includes('raise-quota'))
  assert.equal(h.backupQuotaAlertHistoryExport({ format: 'xml' }).ok, false)
  assert.equal(formatQuotaAlertHistoryExport([], 'json').ok, true)
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  const broken = h.backupQuotaAlertHistoryExport({ format: 'json' })
  assert.equal(broken.ok, false); assert.match(broken.error, /quota-alert-history/)
})

await t('cleanup preview == cleanup, zero-mutation preview, invalid/corrupt loud', async () => {
  const { tmp, h } = fixture()
  h.backupQuotaView(); flip(h, true); flip(h, false); flip(h, true)
  assert.equal(h.backupQuotaAlertHistory().count, 4)
  const pv = h.previewQuotaAlertHistoryCleanup({ maxEntries: 2 })
  assert.equal(pv.ok, true); assert.equal(pv.dryRun, true)
  assert.equal(pv.wouldRemoveCount, 2); assert.equal(pv.wouldKeepCount, 2)
  assert.equal(h.backupQuotaAlertHistory().count, 4) // preview zero mutation
  const done = h.cleanupQuotaAlertHistory({ maxEntries: 2 })
  assert.equal(done.ok, true); assert.equal(done.removedCount, pv.wouldRemoveCount)
  assert.equal(done.remainingCount, 2); assert.equal(done.currentLevel, 'warn')
  assert.deepEqual(h.backupQuotaAlertHistory().transitions.map((x) => x.toLevel), ['ok', 'warn'])
  assert.equal(h.cleanupQuotaAlertHistory({ maxEntries: 2 }).removedCount, 0) // idempotent
  for (const bad of [0, 1001, 2.5]) {
    assert.equal(h.previewQuotaAlertHistoryCleanup({ maxEntries: bad }).ok, false)
    assert.equal(h.cleanupQuotaAlertHistory({ maxEntries: bad }).ok, false)
  }
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  assert.equal(h.previewQuotaAlertHistoryCleanup().ok, false)
  assert.equal(h.cleanupQuotaAlertHistory().ok, false)
  assert.equal(fs.readFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), 'utf8'),
    '{broken') // never silently reset
})

await t('shrinking cap on retention save trims oldest and reports', async () => {
  const { h } = fixture()
  h.backupQuotaView(); flip(h, true); flip(h, false)
  assert.equal(h.backupQuotaAlertHistory().count, 3)
  const saved = h.setBackupRetention({ quotaAlertHistoryMaxEntries: 1 }, { prune: false })
  assert.equal(saved.ok, true)
  assert.equal(saved.alertHistoryCleanup.removedCount, 2)
  assert.equal(saved.alertHistoryCleanup.remainingCount, 1)
  assert.equal(h.backupQuotaAlertHistory().count, 1)
  assert.equal(h.backupQuotaAlertHistory().currentLevel, 'ok')
})

await t('adapter + webui + dashboard banner/export/cleanup wiring, dual mirror', async () => {
  const { h } = fixture()
  const adapter = createPanelExecutionAdapter({ history: h })
  adapter.historyBackupQuotaView({})
  assert.equal(adapter.historyBackupQuotaAlertHistoryExport({ format: 'csv' }).ok, true)
  assert.equal(adapter.historyQuotaAlertHistoryCleanupPreview({ maxEntries: 1 }).ok, true)
  assert.equal(adapter.historyCleanupQuotaAlertHistory({ maxEntries: 1 }).ok, true)
  assert.equal(adapter.historyBackupRetention({ quotaAlertHistoryMaxEntries: 50 }).ok, true)
  for (const needle of ['history-backup-quota-alert-history-export',
    'history-quota-alert-history-cleanup-preview', 'history-cleanup-quota-alert-history',
    'parsed.quotaAlertHistoryMaxEntries', 'historyBackupQuotaAlertHistoryExport'])
    assert.ok(server.includes(needle), needle)
  for (const needle of ['data-render-history-quota-alert-banner',
    'data-render-history-quota-alert-banner-dismiss', 'showQuotaAlertBanner',
    'proactiveQuotaAlertCheck', '配额告警等级变化',
    'data-render-history-retention-alert-history-max',
    'quotaAlertHistoryMaxEntries: Number(retentionAlertHistoryMax.value',
    "action: 'history-backup-quota-alert-history-export'",
    "action: 'history-quota-alert-history-cleanup-preview'",
    "action: 'history-cleanup-quota-alert-history'",
    '导出告警历史 CSV', '清理告警历史'])
    assert.ok(core.includes(needle), needle)
  assert.equal(html, htmlB)
})

console.log(`v1686 round96 alert history export+cleanup+banner: ${n}/5 passed`)
