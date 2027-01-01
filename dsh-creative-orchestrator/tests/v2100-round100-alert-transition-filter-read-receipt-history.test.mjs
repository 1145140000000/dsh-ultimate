import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeQuotaAlertTransitionFilter,
  formatQuotaAlertHistoryExport } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r100-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  return { tmp, historyPath, h: createRenderJobHistory({ historyPath }) }
}
function seed(tmp, rows, readThroughAt = null, readReceipts) {
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'),
    JSON.stringify({ version: 1, savedAt: 1, readThroughAt, transitions: rows,
      ...(readReceipts ? { readReceipts } : {}) }))
}
const row = (at, fromLevel, toLevel, reason = 'quota-view') => ({ at,
  atIso: new Date(at).toISOString(), reason, fromLevel, toLevel,
  usagePercent: 50, combinedBytes: 1, quotaBytes: 2, backupBytes: 1,
  quarantineBytes: 0, corruptBytes: 0, warnPercent: 80,
  criticalPercent: 95, suggestionCodes: [] })

await t('transition filter normalize: pairs/null alias/dedupe, malformed loud', async () => {
  assert.deepEqual(normalizeQuotaAlertTransitionFilter(), { ok: true, transitions: null })
  assert.deepEqual(normalizeQuotaAlertTransitionFilter(''),
    { ok: true, transitions: null })
  assert.deepEqual(normalizeQuotaAlertTransitionFilter('OK>warn, warn->critical,ok>warn'),
    { ok: true, transitions: ['ok>warn', 'warn>critical'] })
  assert.deepEqual(normalizeQuotaAlertTransitionFilter(['initial>warn', 'none>ok']),
    { ok: true, transitions: ['null>warn', 'null>ok'] })
  assert.equal(normalizeQuotaAlertTransitionFilter('warn').ok, false)
  assert.match(normalizeQuotaAlertTransitionFilter('bogus>warn').error, /invalid-transition/)
  assert.match(normalizeQuotaAlertTransitionFilter('ok>bogus').error, /invalid-transition/)
  assert.match(normalizeQuotaAlertTransitionFilter('ok>warn>over').error, /invalid-transition/)
})

await t('transition filter: list + export stacked with levels/reasons/time', async () => {
  const { tmp, h } = fixture()
  const d1 = Date.UTC(2026, 11, 1, 12), d2 = Date.UTC(2026, 11, 15, 12)
  const d3 = Date.UTC(2026, 11, 31, 12)
  seed(tmp, [row(d1, null, 'ok'), row(d2, 'ok', 'warn'),
    row(d3, 'warn', 'critical', 'retention-change'), row(d3 + 1000, 'critical', 'warn')])
  const up = h.backupQuotaAlertHistory({ transitions: 'ok>warn,warn>critical' })
  assert.equal(up.count, 4); assert.equal(up.filteredCount, 2)
  assert.deepEqual(up.transitionFilter, ['ok>warn', 'warn>critical'])
  assert.equal(h.backupQuotaAlertHistory({ transitions: 'null>ok' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ transitions: 'critical>warn' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory(
    { transitions: 'warn>critical', reasons: 'quota-view' }).filteredCount, 0)
  assert.equal(h.backupQuotaAlertHistory(
    { transitions: 'ok>warn,warn>critical', to: '2026-12-20' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ transitions: 'nope' }).ok, false)
  const json = h.backupQuotaAlertHistoryExport({ format: 'json',
    transitions: 'ok>warn,warn>critical', levels: 'warn,critical' })
  assert.equal(json.ok, true); assert.equal(json.count, 2); assert.equal(json.totalCount, 4)
  assert.deepEqual(json.transitionFilter, ['ok>warn', 'warn>critical'])
  assert.match(json.fileName,
    /^quota-alert-history-warn-critical-transition-ok-to-warn-warn-to-critical-\d{8}-2\.json$/)
  assert.deepEqual(JSON.parse(json.content).transitionFilter, ['ok>warn', 'warn>critical'])
  const csv = formatQuotaAlertHistoryExport(
    [row(d1, null, 'ok'), row(d2, 'ok', 'warn')], 'csv', { transitions: 'ok>warn' })
  assert.equal(csv.count, 1)
  assert.match(csv.fileName, /-transition-ok-to-warn-/)
  assert.equal(formatQuotaAlertHistoryExport([], 'json', { transitions: 'x>y' }).ok, false)
  // no filter: export shape unchanged
  const plain = h.backupQuotaAlertHistoryExport({ format: 'json' })
  assert.equal(plain.transitionFilter, null); assert.equal(plain.count, 4)
})

await t('read receipt history: every mark-read persisted, cap, survives cleanup/record', async () => {
  const { tmp, historyPath, h } = fixture()
  const d1 = Date.UTC(2026, 11, 1, 12), d2 = Date.UTC(2026, 11, 15, 12)
  seed(tmp, [row(d1, null, 'warn'), row(d2, 'warn', 'ok')])
  const r1 = h.markQuotaAlertHistoryRead({ throughAt: d1, now: d1 + 10 })
  assert.equal(r1.ok, true); assert.equal(r1.clearedCount, 1)
  assert.equal(r1.readReceipt.at, d1 + 10); assert.equal(r1.readReceiptCount, 1)
  // zero-clear repeat still leaves a trace
  const r2 = h.markQuotaAlertHistoryRead({ throughAt: d1, now: d1 + 20 })
  assert.equal(r2.clearedCount, 0); assert.equal(r2.readReceiptCount, 2)
  const r3 = h.markQuotaAlertHistoryRead({ now: d2 + 30 })
  assert.equal(r3.clearedCount, 1); assert.equal(r3.clearedQuietCount, 1)
  // fresh instance sees persisted receipts
  const h2 = createRenderJobHistory({ historyPath })
  const hist = h2.backupQuotaAlertReadReceiptHistory({})
  assert.equal(hist.ok, true); assert.equal(hist.count, 3)
  assert.deepEqual(hist.readReceipts.map((r) => r.clearedCount), [1, 0, 1])
  assert.equal(hist.readReceipts[0].clearedAlertingCount, 1)
  assert.equal(hist.currentLevel, 'ok')
  assert.equal(h2.backupQuotaAlertReadReceiptHistory({ limit: 2 }).readReceipts.length, 2)
  assert.equal(h2.backupQuotaAlertHistory({}).readReceiptCount, 3)
  // trim cleanup keeps receipts; recording a transition keeps them too
  assert.equal(h2.cleanupQuotaAlertHistory({ maxEntries: 1 }).removedCount, 1)
  assert.equal(h2.backupQuotaAlertReadReceiptHistory({}).count, 3)
  const view = h2.backupQuotaView({ now: d2 + 40 })
  assert.equal(view.ok, true)
  assert.equal(h2.backupQuotaAlertReadReceiptHistory({}).count, 3)
})

await t('read receipts: corrupt history loud, adapter/webui/dashboard wiring, mirror', async () => {
  const { tmp, historyPath, h } = fixture()
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  const bad = h.backupQuotaAlertReadReceiptHistory({})
  assert.equal(bad.ok, false); assert.match(bad.error, /quota-alert-history/)
  assert.equal(h.markQuotaAlertHistoryRead({}).ok, false)
  // adapter passthrough
  seed(tmp, [row(1000, null, 'warn')])
  const adapter = createPanelExecutionAdapter({ history: createRenderJobHistory({ historyPath }) })
  assert.equal(adapter.historyBackupQuotaAlertReadReceipts({}).count, 0)
  adapter.historyMarkQuotaAlertHistoryRead({ now: 2000 })
  assert.equal(adapter.historyBackupQuotaAlertReadReceipts({}).count, 1)
  assert.equal(adapter.historyBackupQuotaAlertHistory(
    { transitions: 'null>warn' }).filteredCount, 1)
  // wiring + mirror byte-identical
  assert.equal(html, htmlB)
  assert.match(server, /history-backup-quota-alert-read-receipts/)
  assert.match(server, /transitions: parsed\.transitions/)
  assert.match(core, /data-render-history-quota-alert-transition-filter/)
  assert.match(core, /data-render-history-backup-quota-alert-read-receipts/)
  assert.match(core, /history-backup-quota-alert-read-receipts/)
})

console.log(`\n${n} passed`)
