import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, summarizeQuotaAlertUnread,
  normalizeQuotaAlertTimeRange, formatQuotaAlertHistoryExport,
  quotaAlertSeverity } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r98-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  const pad2 = (x) => String(x).padStart(2, '0')
  const d = new Date()
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
  const backupPath = path.join(tmp, `render-job-history.backup-${stamp}.json`)
  fs.writeFileSync(backupPath, JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(400) }], deleted: [] }))
  const bytes = fs.statSync(backupPath).size
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: Math.round(bytes * 1.4) } })
  return { tmp, historyPath, bytes, h }
}
function flip(h, warn) {
  h.setBackupRetention({ quotaAlertWarnPercent: warn ? 50 : 80,
    quotaAlertCriticalPercent: warn ? 90 : 95 }, { prune: false })
}
function seed(tmp, rows, readThroughAt = null) {
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'),
    JSON.stringify({ version: 1, savedAt: 1, readThroughAt, transitions: rows }))
}
const row = (at, toLevel) => ({ at, atIso: new Date(at).toISOString(), reason: 'seed',
  fromLevel: null, toLevel, usagePercent: 50, combinedBytes: 1, quotaBytes: 2,
  backupBytes: 1, quarantineBytes: 0, corruptBytes: 0,
  warnPercent: 80, criticalPercent: 95, suggestionCodes: [] })

await t('graded unread: only warn+ unread should show banner, ok only counts', async () => {
  assert.equal(quotaAlertSeverity('ok'), 0)
  assert.equal(quotaAlertSeverity('no-quota'), 0)
  assert.ok(quotaAlertSeverity('warn') < quotaAlertSeverity('critical'))
  assert.ok(quotaAlertSeverity('critical') < quotaAlertSeverity('over'))
  const rows = [row(1000, 'ok'), row(2000, 'warn'), row(3000, 'ok')]
  let s = summarizeQuotaAlertUnread(rows, null)
  assert.equal(s.unreadCount, 3); assert.equal(s.alertingUnreadCount, 1)
  assert.equal(s.quietUnreadCount, 2); assert.equal(s.shouldShowBanner, true)
  assert.equal(s.highestUnreadLevel, 'warn')
  assert.equal(s.latestAlertingUnread.at, 2000)
  s = summarizeQuotaAlertUnread(rows, 2000)
  assert.equal(s.unreadCount, 1); assert.equal(s.alertingUnreadCount, 0)
  assert.equal(s.quietUnreadCount, 1); assert.equal(s.shouldShowBanner, false)
  assert.equal(s.highestUnreadLevel, null)
  const { h } = fixture()
  const v1 = h.backupQuotaView()
  assert.equal(v1.alertUnreadCount, 1)
  assert.equal(v1.alertAlertingUnreadCount, 0)
  assert.equal(v1.alertQuietUnreadCount, 1)
  assert.equal(v1.alertBannerShouldShow, false)
  assert.equal(v1.alertLatestAlertingUnread, null)
  flip(h, true)
  const v2 = h.backupQuotaView()
  assert.equal(v2.alertAlertingUnreadCount, 1)
  assert.equal(v2.alertBannerShouldShow, true)
  assert.equal(v2.alertHighestUnreadLevel, 'warn')
  assert.equal(v2.alertLatestAlertingUnread.toLevel, 'warn')
  const hist = h.backupQuotaAlertHistory()
  assert.equal(hist.alertingUnreadCount, 1); assert.equal(hist.quietUnreadCount, 1)
  assert.equal(hist.bannerShouldShow, true)
  const marked = h.markQuotaAlertHistoryRead()
  assert.equal(marked.alertingUnreadCount, 0); assert.equal(marked.bannerShouldShow, false)
  flip(h, false)
  const v3 = h.backupQuotaView()
  assert.equal(v3.alertUnreadCount, 1); assert.equal(v3.alertQuietUnreadCount, 1)
  assert.equal(v3.alertBannerShouldShow, false)
})

await t('time range normalize: ms/ISO/date-only, invalid and inverted loud', async () => {
  assert.deepEqual(normalizeQuotaAlertTimeRange({}), { ok: true, from: null, to: null })
  const r = normalizeQuotaAlertTimeRange({ from: '2026-12-01', to: '2026-12-31' })
  assert.equal(r.from, Date.UTC(2026, 11, 1))
  assert.equal(r.to, Date.UTC(2026, 11, 31) + 86399999)
  assert.equal(normalizeQuotaAlertTimeRange({ from: 1000, to: '2000' }).to, 2000)
  assert.equal(normalizeQuotaAlertTimeRange({ from: '2026-12-01T00:00:00.000Z' }).from, Date.UTC(2026, 11, 1))
  assert.equal(normalizeQuotaAlertTimeRange({ from: 'bogus' }).ok, false)
  assert.equal(normalizeQuotaAlertTimeRange({ from: '2026-13-99' }).ok, false)
  assert.equal(normalizeQuotaAlertTimeRange({ to: -5 }).ok, false)
  const inv = normalizeQuotaAlertTimeRange({ from: '2026-12-31', to: '2026-12-01' })
  assert.equal(inv.ok, false); assert.match(inv.error, /invalid-time-range/)
})

await t('time-range filter: list + export combined with levels', async () => {
  const { tmp, h } = fixture()
  const d1 = Date.UTC(2026, 11, 1, 12), d2 = Date.UTC(2026, 11, 15, 12), d3 = Date.UTC(2026, 11, 31, 23)
  seed(tmp, [row(d1, 'ok'), row(d2, 'warn'), row(d3, 'critical')])
  const mid = h.backupQuotaAlertHistory({ from: '2026-12-10', to: '2026-12-20' })
  assert.equal(mid.count, 3); assert.equal(mid.filteredCount, 1)
  assert.equal(mid.transitions[0].toLevel, 'warn')
  assert.equal(mid.from, Date.UTC(2026, 11, 10))
  assert.equal(h.backupQuotaAlertHistory({ to: '2026-12-31' }).filteredCount, 3)
  assert.equal(h.backupQuotaAlertHistory({ from: '2026-13-99' }).ok, false)
  assert.equal(h.backupQuotaAlertHistory({ from: d3, to: d1 }).ok, false)
  const json = h.backupQuotaAlertHistoryExport({ format: 'json', levels: 'warn,critical',
    from: '2026-12-10', to: '2026-12-31' })
  assert.equal(json.ok, true); assert.equal(json.count, 2); assert.equal(json.totalCount, 3)
  assert.match(json.fileName, /^quota-alert-history-warn-critical-from20261210-to20261231-\d{8}-2\.json$/)
  const parsed = JSON.parse(json.content)
  assert.equal(parsed.from, Date.UTC(2026, 11, 10))
  assert.equal(parsed.toIso, new Date(Date.UTC(2026, 11, 31) + 86399999).toISOString())
  assert.equal(parsed.currentLevel, 'critical')
  const csv = h.backupQuotaAlertHistoryExport({ format: 'csv', from: d2 })
  assert.equal(csv.count, 2)
  assert.match(csv.fileName, /-from20261215-\d{8}-2\.csv$/)
  assert.equal(csv.content.trimEnd().split('\n').length, 3)
  assert.equal(h.backupQuotaAlertHistoryExport({ format: 'csv', from: 'x' }).ok, false)
  const all = formatQuotaAlertHistoryExport([row(d1, 'ok')], 'json')
  assert.equal(all.from, null); assert.equal(all.to, null); assert.equal(all.count, 1)
  assert.match(all.fileName, /^quota-alert-history-\d{8}-1\.json$/)
})

await t('adapter + webui + dashboard wiring, dual mirror byte-identical', async () => {
  const { tmp, h } = fixture()
  const adapter = createPanelExecutionAdapter({ history: h })
  seed(tmp, [row(Date.UTC(2026, 11, 1, 12), 'ok'), row(Date.UTC(2026, 11, 20, 12), 'warn')])
  assert.equal(adapter.historyBackupQuotaAlertHistory({ from: '2026-12-10' }).filteredCount, 1)
  assert.equal(adapter.historyBackupQuotaAlertHistoryExport({ format: 'json', to: '2026-12-10' }).count, 1)
  assert.ok(server.includes('from: parsed.from, to: parsed.to'))
  assert.equal(html, htmlB)
  for (const marker of ['data-quota-alert-alerting-unread-count',
    'data-quota-alert-quiet-unread-count', 'alertAlertingUnreadCount',
    'data-render-history-quota-alert-from', 'data-render-history-quota-alert-to',
    'alertHistoryFrom.value', 'alertHistoryTo.value']) {
    assert.ok(core.includes(marker), marker)
  }
})

console.log(`v2098 round98: ${n} passed`)
