import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, summarizeCombinedQuotaAlert,
  normalizeQuotaAlertThresholds, aggregateBackupUsageTrendWeekly,
  formatBackupUsageTrendExport } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

await t('alert levels: ok/warn/critical/over/no-quota + suggestions', async () => {
  const mk = (combinedBytes, quotaBytes = 1000) => ({ combinedBytes, quotaBytes,
    backupBytes: combinedBytes * 0.6, quarantineBytes: combinedBytes * 0.4, corruptBytes: 10 })
  assert.equal(summarizeCombinedQuotaAlert(mk(500)).level, 'ok')
  assert.equal(summarizeCombinedQuotaAlert(mk(500)).alert, false)
  assert.equal(summarizeCombinedQuotaAlert(mk(800)).level, 'warn')
  assert.equal(summarizeCombinedQuotaAlert(mk(950)).level, 'critical')
  const over = summarizeCombinedQuotaAlert(mk(1200))
  assert.equal(over.level, 'over'); assert.equal(over.usagePercent, 120)
  assert.equal(over.overQuotaBytes, 200); assert.equal(over.headroomBytes, -200)
  assert.deepEqual(over.suggestions.map((s) => s.code),
    ['cleanup-quarantine', 'cleanup-corrupt-backups', 'prune-backups', 'raise-quota'])
  const none = summarizeCombinedQuotaAlert(mk(500, null))
  assert.equal(none.level, 'no-quota'); assert.equal(none.usagePercent, null)
  assert.deepEqual(none.suggestions, [])
  // Custom thresholds.
  assert.equal(summarizeCombinedQuotaAlert(mk(600), { warnPercent: 50, criticalPercent: 90 }).level, 'warn')
})

await t('alert thresholds invalid: loud, never clamped', async () => {
  for (const bad of [{ warnPercent: 95, criticalPercent: 80 }, { warnPercent: 0 },
    { criticalPercent: 101 }, { warnPercent: 'x' }, { warnPercent: 80, criticalPercent: 80 }]) {
    const r = normalizeQuotaAlertThresholds(bad)
    assert.equal(r.ok, false); assert.match(r.error, /thresholds-invalid/)
    assert.equal(summarizeCombinedQuotaAlert({ combinedBytes: 1, quotaBytes: 10 }, bad).ok, false)
  }
  assert.deepEqual(normalizeQuotaAlertThresholds(), { ok: true, warnPercent: 80, criticalPercent: 95 })
})

await t('weekly aggregation: ISO weeks, flow sums, cumulative = last day', async () => {
  // 2026-12-28 is a Monday; series spans two ISO weeks.
  const day = (date, bytes, q, cum, qCum) => ({ date, count: 1, bytes, healthyBytes: bytes,
    corruptBytes: 0, cumulativeBytes: cum, quarantineCount: q ? 1 : 0, quarantineBytes: q,
    quarantineCumulativeBytes: qCum, combinedBytes: bytes + q,
    combinedCumulativeBytes: cum + qCum, quotaBytes: 1000,
    overQuotaBytes: 0, combinedOverQuotaBytes: Math.max(0, cum + qCum - 1000),
    withinQuota: true, combinedWithinQuota: cum + qCum <= 1000 })
  const trend = { from: '2026-12-28', to: '2027-01-05', quotaBytes: 1000,
    currentBytes: 900, currentQuarantineBytes: 300, currentCombinedBytes: 1200,
    series: [
      day('2026-12-28', 100, 0, 100, 0), day('2026-12-29', 100, 50, 200, 50),
      day('2027-01-03', 300, 0, 500, 50), // Sunday, same ISO week
      day('2027-01-04', 400, 250, 900, 300), // Monday, next week
      day('2027-01-05', 0, 0, 900, 300),
    ] }
  const w = aggregateBackupUsageTrendWeekly(trend)
  assert.equal(w.granularity, 'week'); assert.equal(w.weekCount, 2)
  assert.equal(w.weeks[0].weekStart, '2026-12-28'); assert.equal(w.weeks[0].weekEnd, '2027-01-03')
  assert.match(w.weeks[0].week, /^\d{4}-W\d{2}$/)
  assert.equal(w.weeks[0].days, 3); assert.equal(w.weeks[0].bytes, 500)
  assert.equal(w.weeks[0].combinedBytes, 550)
  assert.equal(w.weeks[0].combinedCumulativeBytes, 550) // last day of week
  assert.equal(w.weeks[1].weekStart, '2027-01-04'); assert.equal(w.weeks[1].bytes, 400)
  assert.equal(w.weeks[1].combinedCumulativeBytes, 1200)
  assert.equal(w.weeks[1].combinedOverQuotaBytes, 200)
  assert.equal(w.peakCombinedWeek.combinedCumulativeBytes, 1200)
  assert.equal(w.currentCombinedBytes, 1200)
})

await t('weekly export CSV/JSON + unknown granularity loud + history wiring', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r94-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  const pad2 = (x) => String(x).padStart(2, '0')
  const stamp = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
  const body = JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(300) }], deleted: [] })
  fs.writeFileSync(path.join(tmp, `render-job-history.backup-${stamp(new Date())}.json`), body)
  const qPath = path.join(tmp, `render-job-history.backup-${stamp(new Date())}.quarantine.json`)
  fs.writeFileSync(qPath, '{corrupt' + 'c'.repeat(200))
  const total = fs.statSync(path.join(tmp, `render-job-history.backup-${stamp(new Date())}.json`)).size
    + fs.statSync(qPath).size
  // Quota just above combined -> critical (>=95%) but not over.
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: total + 1 } })
  const view = h.backupQuotaView({ days: 14 })
  assert.equal(view.ok, true); assert.equal(view.alert.level, 'critical')
  assert.equal(view.alert.alert, true)
  assert.ok(view.alert.suggestions.some((s) => s.code === 'cleanup-quarantine'))
  assert.equal(h.backupQuotaView({ warnPercent: 99, criticalPercent: 90 }).ok, false)
  const csv = h.backupUsageTrendExport({ format: 'csv', days: 14, granularity: 'week' })
  assert.equal(csv.ok, true); assert.equal(csv.granularity, 'week')
  assert.match(csv.fileName, /^backup-usage-trend-weekly-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv$/)
  const lines = csv.content.trim().split('\n')
  assert.ok(lines[0].startsWith('week,weekStart,weekEnd,days,count,bytes'))
  assert.ok(lines.length >= 2 && lines.length <= 4) // header + <=3 ISO weeks in 14d
  const json = h.backupUsageTrendExport({ format: 'json', days: 14, granularity: 'WEEK' })
  const parsed = JSON.parse(json.content)
  assert.equal(parsed.granularity, 'week')
  assert.equal(parsed.weekly.currentCombinedBytes, total)
  assert.equal(json.alert.level, 'critical')
  const bad = h.backupUsageTrendExport({ format: 'csv', granularity: 'month' })
  assert.equal(bad.ok, false); assert.match(bad.error, /unknown-granularity/)
  assert.equal(formatBackupUsageTrendExport(null, 'csv', { granularity: 'year' }).ok, false)
  // Daily export unchanged.
  const daily = h.backupUsageTrendExport({ format: 'csv', days: 7 })
  assert.match(daily.fileName, /^backup-usage-trend-\d{4}-/)
  assert.equal(daily.content.trim().split('\n').length, 8)
  // Read-only.
  assert.equal(h.listBackups().count, 1); assert.equal(h.listQuarantinedBackups().count, 1)
  const adapter = createPanelExecutionAdapter({ history: h })
  assert.equal(adapter.historyBackupQuotaView({ days: 14 }).alert.level, 'critical')
  assert.equal(adapter.historyBackupUsageTrendExport({ format: 'csv', granularity: 'week' }).ok, true)
})

await t('webui + dashboard wiring, dual mirror', async () => {
  for (const needle of ['parsed.warnPercent', 'parsed.criticalPercent', 'parsed.granularity'])
    assert.ok(server.includes(needle), needle)
  for (const needle of ['配额告警', '导出周趋势 CSV', '导出周趋势 JSON',
    "granularity === 'week' ? '-weekly' : ''",
    "trendExportBtn('csv', '导出周趋势 CSV', 'week')",
    "granularity: granularity || 'day'"]) assert.ok(core.includes(needle), needle)
  assert.equal(html, htmlB)
})

console.log(`v1598 round94 quota alert+weekly trend: ${n}/5 passed`)
