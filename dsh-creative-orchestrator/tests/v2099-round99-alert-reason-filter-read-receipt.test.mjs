import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeQuotaAlertReasonFilter,
  formatQuotaAlertHistoryExport, QUOTA_ALERT_REASONS } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r99-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  const h = createRenderJobHistory({ historyPath })
  return { tmp, historyPath, h }
}
function seed(tmp, rows, readThroughAt = null) {
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'),
    JSON.stringify({ version: 1, savedAt: 1, readThroughAt, transitions: rows }))
}
const row = (at, toLevel, reason) => ({ at, atIso: new Date(at).toISOString(), reason,
  fromLevel: null, toLevel, usagePercent: 50, combinedBytes: 1, quotaBytes: 2,
  backupBytes: 1, quarantineBytes: 0, corruptBytes: 0,
  warnPercent: 80, criticalPercent: 95, suggestionCodes: [] })

await t('reason filter normalize: array/comma/dedupe, malformed loud', async () => {
  assert.deepEqual(QUOTA_ALERT_REASONS, ['quota-view', 'retention-change', 'trend-export'])
  assert.deepEqual(normalizeQuotaAlertReasonFilter(), { ok: true, reasons: null })
  assert.deepEqual(normalizeQuotaAlertReasonFilter(''), { ok: true, reasons: null })
  assert.deepEqual(normalizeQuotaAlertReasonFilter('Quota-View, retention-change,quota-view'),
    { ok: true, reasons: ['quota-view', 'retention-change'] })
  assert.deepEqual(normalizeQuotaAlertReasonFilter(['trend-export']),
    { ok: true, reasons: ['trend-export'] })
  assert.equal(normalizeQuotaAlertReasonFilter('bad reason!').ok, false)
  assert.match(normalizeQuotaAlertReasonFilter('../x').error, /invalid-reason/)
})

await t('reason filter: list + export stacked with levels and time range', async () => {
  const { tmp, h } = fixture()
  const d1 = Date.UTC(2026, 11, 1, 12), d2 = Date.UTC(2026, 11, 15, 12), d3 = Date.UTC(2026, 11, 31, 12)
  seed(tmp, [row(d1, 'ok', 'quota-view'), row(d2, 'warn', 'retention-change'),
    row(d3, 'critical', 'retention-change'), row(d3 + 1000, 'ok', 'trend-export')])
  const byReason = h.backupQuotaAlertHistory({ reasons: 'retention-change' })
  assert.equal(byReason.count, 4); assert.equal(byReason.filteredCount, 2)
  assert.deepEqual(byReason.reasons, ['retention-change'])
  assert.equal(h.backupQuotaAlertHistory({ reasons: ['quota-view', 'trend-export'] }).filteredCount, 2)
  assert.equal(h.backupQuotaAlertHistory({ reasons: 'retention-change', levels: 'critical' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ reasons: 'retention-change', to: '2026-12-20' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ reasons: 'nope!' }).ok, false)
  const json = h.backupQuotaAlertHistoryExport({ format: 'json', reasons: 'retention-change',
    levels: 'warn,critical', from: '2026-12-10' })
  assert.equal(json.ok, true); assert.equal(json.count, 2); assert.equal(json.totalCount, 4)
  assert.deepEqual(json.reasons, ['retention-change'])
  assert.match(json.fileName, /^quota-alert-history-warn-critical-reason-retention-change-from20261210-\d{8}-2\.json$/)
  const parsed = JSON.parse(json.content)
  assert.deepEqual(parsed.reasons, ['retention-change'])
  assert.equal(parsed.currentLevel, 'ok')
  const csv = h.backupQuotaAlertHistoryExport({ format: 'csv', reasons: 'quota-view,trend-export' })
  assert.equal(csv.count, 2)
  assert.match(csv.fileName, /-reason-quota-view-trend-export-\d{8}-2\.csv$/)
  assert.equal(h.backupQuotaAlertHistoryExport({ format: 'csv', reasons: 'bad!' }).ok, false)
  const all = formatQuotaAlertHistoryExport([row(d1, 'ok', 'quota-view')], 'json')
  assert.equal(all.reasons, null); assert.equal(all.count, 1)
  assert.match(all.fileName, /^quota-alert-history-\d{8}-1\.json$/)
})

await t('graded read receipt: cleared alerting/quiet, partial, idempotent', async () => {
  const { tmp, h } = fixture()
  seed(tmp, [row(1000, 'ok', 'quota-view'), row(2000, 'warn', 'retention-change'),
    row(3000, 'critical', 'quota-view'), row(4000, 'ok', 'trend-export')])
  const partial = h.markQuotaAlertHistoryRead({ throughAt: 3000 })
  assert.equal(partial.ok, true)
  assert.equal(partial.clearedCount, 3)
  assert.equal(partial.clearedAlertingCount, 2)
  assert.equal(partial.clearedQuietCount, 1)
  assert.equal(partial.readReceipt.highestClearedLevel, 'critical')
  assert.equal(partial.readReceipt.previousReadThroughAt, null)
  assert.equal(partial.readReceipt.remainingUnreadCount, 1)
  assert.equal(partial.readReceipt.remainingAlertingUnreadCount, 0)
  assert.equal(partial.readReceipt.remainingQuietUnreadCount, 1)
  assert.equal(partial.unreadCount, 1); assert.equal(partial.bannerShouldShow, false)
  const rest = h.markQuotaAlertHistoryRead()
  assert.equal(rest.clearedCount, 1); assert.equal(rest.clearedAlertingCount, 0)
  assert.equal(rest.clearedQuietCount, 1); assert.equal(rest.readReceipt.highestClearedLevel, null)
  assert.equal(rest.readReceipt.previousReadThroughAt, 3000)
  const again = h.markQuotaAlertHistoryRead()
  assert.equal(again.clearedCount, 0); assert.equal(again.clearedAlertingCount, 0)
  assert.equal(again.readThroughAt, 4000)
  const backwards = h.markQuotaAlertHistoryRead({ throughAt: 1000 })
  assert.equal(backwards.clearedCount, 0); assert.equal(backwards.readThroughAt, 4000)
})

await t('adapter + webui + dashboard wiring, dual mirror byte-identical', async () => {
  const { tmp, h } = fixture()
  const adapter = createPanelExecutionAdapter({ history: h })
  seed(tmp, [row(1000, 'warn', 'retention-change'), row(2000, 'ok', 'quota-view')])
  assert.equal(adapter.historyBackupQuotaAlertHistory({ reasons: 'retention-change' }).filteredCount, 1)
  assert.equal(adapter.historyBackupQuotaAlertHistoryExport({ format: 'json', reasons: 'quota-view' }).count, 1)
  const marked = adapter.historyMarkQuotaAlertHistoryRead({})
  assert.equal(marked.clearedAlertingCount, 1); assert.equal(marked.clearedQuietCount, 1)
  assert.ok(server.includes('reasons: parsed.reasons'))
  assert.equal(html, htmlB)
  for (const marker of ['data-render-history-quota-alert-reason-filter',
    'alertHistoryReasonSel.value', 'data-quota-alert-cleared-alerting-count',
    'data-quota-alert-cleared-quiet-count', 'r.readReceipt']) {
    assert.ok(core.includes(marker), marker)
  }
})

console.log(`v2099 round99: ${n} passed`)
