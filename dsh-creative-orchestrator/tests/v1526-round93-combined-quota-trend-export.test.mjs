import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, summarizeCombinedBackupQuota,
  summarizeCombinedBackupUsageTrend, formatBackupUsageTrendExport } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r93-'))
const historyPath = path.join(tmp, 'render-job-history.json')
const day = 86400000
const pad2 = (x) => String(x).padStart(2, '0')
const stamp = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
const healthy = (pad) => JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(pad) }], deleted: [] })
const write = (name, body, ageDays) => {
  const p = path.join(tmp, name); fs.writeFileSync(p, body)
  if (ageDays !== undefined) { const w = new Date(Date.now() - ageDays * day); fs.utimesSync(p, w, w) }
  return name
}
const now = new Date()
const a = write(`render-job-history.backup-${stamp(new Date(now - 2 * day))}.json`, healthy(300))
const b = write(`render-job-history.backup-${stamp(now)}.json`, healthy(300))
const q1 = write(`render-job-history.backup-${stamp(new Date(now - 1 * day))}.quarantine.json`, '{corrupt' + 'c'.repeat(200), 1)
const qOld = write('render-job-history.backup-20200101-000001.quarantine.json', '{old' + 'o'.repeat(50), 900)
const bytes = (name) => fs.statSync(path.join(tmp, name)).size
const backupBytes = bytes(a) + bytes(b)
const quarantineBytes = bytes(q1) + bytes(qOld)
// Quota fits backups alone but not backups + quarantine.
const h = createRenderJobHistory({ historyPath,
  backupRetention: { maxCount: 100, maxTotalBytes: backupBytes + 10 } })
h.record({ jobId: 'alpha', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'SUCCEEDED', parameters: {} })

await t('combined quota view: backup within, combined over, shares honest', async () => {
  const r = h.backupQuotaView({ days: 7 })
  assert.equal(r.ok, true)
  const c = r.combined
  assert.equal(c.backupBytes, backupBytes)
  assert.equal(c.quarantineBytes, quarantineBytes)
  assert.equal(c.combinedBytes, backupBytes + quarantineBytes)
  assert.equal(c.backupWithinQuota, true)
  assert.equal(c.combinedWithinQuota, false)
  assert.equal(c.combinedOverQuotaBytes, quarantineBytes - 10)
  assert.equal(c.combinedHeadroomBytes, 10 - quarantineBytes)
  assert.ok(Math.abs(c.backupSharePercent + c.quarantineSharePercent - 100) <= 0.1)
  assert.equal(c.quarantineExcludedFromAutoQuotaPrune, true)
  // Pure helper, quota off -> nulls.
  const pure = summarizeCombinedBackupQuota([{ backupFileName: 'x.json', bytes: 10 }],
    [{ backupFileName: 'y.quarantine.json', bytes: null }], null)
  assert.equal(pure.quotaBytes, null); assert.equal(pure.combinedWithinQuota, null)
  assert.equal(pure.quarantineUnknownBytes, 1); assert.equal(pure.combinedBytes, 10)
})

await t('combined trend: quarantine by quarantine time, before-window split', async () => {
  const r = h.backupQuotaView({ days: 7 })
  const tr = r.trend
  assert.equal(tr.series.length, 7)
  assert.equal(tr.currentBytes, backupBytes)
  assert.equal(tr.currentQuarantineBytes, quarantineBytes)
  assert.equal(tr.currentCombinedBytes, backupBytes + quarantineBytes)
  assert.equal(tr.quarantineBeforeWindow.count, 1)
  assert.equal(tr.quarantineBeforeWindow.bytes, bytes(qOld))
  const yesterday = tr.series[5]
  assert.equal(yesterday.quarantineCount, 1)
  assert.equal(yesterday.quarantineBytes, bytes(q1))
  assert.equal(tr.series[6].combinedCumulativeBytes, backupBytes + quarantineBytes)
  assert.equal(tr.combinedWithinQuota, false)
  assert.equal(tr.peakCombinedDay.combinedCumulativeBytes, backupBytes + quarantineBytes)
  const pure = summarizeCombinedBackupUsageTrend([], [{ backupFileName: 'nope', bytes: 5 }], null, { days: 3 })
  assert.equal(pure.quarantineUnknownDate, 1); assert.equal(pure.currentCombinedBytes, 0)
})

await t('trend export CSV/JSON: content, filename, unknown format loud', async () => {
  const csv = h.backupUsageTrendExport({ format: 'csv', days: 7 })
  assert.equal(csv.ok, true); assert.equal(csv.contentType, 'text/csv')
  assert.match(csv.fileName, /^backup-usage-trend-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv$/)
  const lines = csv.content.trim().split('\n')
  assert.equal(lines.length, 8) // header + 7 days
  assert.ok(lines[0].startsWith('date,count,bytes,healthyBytes,corruptBytes,cumulativeBytes,quarantineCount'))
  assert.ok(lines[0].includes('combinedCumulativeBytes'))
  const last = lines[7].split(',')
  assert.equal(Number(last[10]), backupBytes + quarantineBytes) // combinedCumulativeBytes
  const json = h.backupUsageTrendExport({ format: 'JSON', days: 7 })
  assert.equal(json.ok, true); assert.equal(json.contentType, 'application/json')
  const parsed = JSON.parse(json.content)
  assert.equal(parsed.trend.currentCombinedBytes, backupBytes + quarantineBytes)
  assert.equal(parsed.trend.series.length, 7)
  const bad = h.backupUsageTrendExport({ format: 'xml' })
  assert.equal(bad.ok, false); assert.match(bad.error, /unknown-format/)
  assert.equal(formatBackupUsageTrendExport(null, 'yaml').ok, false)
  // Export is read-only.
  assert.equal(h.listBackups().count, 2); assert.equal(h.listQuarantinedBackups().count, 2)
})

await t('adapter + webui + dashboard wiring, dual mirror', async () => {
  const adapter = createPanelExecutionAdapter({ history: h })
  assert.equal(adapter.historyBackupQuotaView({ days: 7 }).combined.combinedBytes, backupBytes + quarantineBytes)
  assert.equal(adapter.historyBackupUsageTrendExport({ format: 'csv', days: 7 }).ok, true)
  assert.equal(adapter.historyBackupUsageTrendExport({ format: 'nope' }).ok, false)
  for (const needle of ['history-backup-quota-view', 'history-backup-usage-trend-export',
    'parsed.format']) assert.ok(server.includes(needle), needle)
  for (const needle of ['合并配额视图', '导出趋势 CSV', '导出趋势 JSON',
    'data-render-history-backup-quota-view',
    'data-render-history-backup-usage-trend-export-',
    'history-backup-quota-view', 'history-backup-usage-trend-export',
    '隔离不参与自动配额清理']) assert.ok(core.includes(needle), needle)
  assert.equal(html, htmlB)
})

console.log(`v1526 round93 combined quota+trend export: ${n}/4 passed`)
