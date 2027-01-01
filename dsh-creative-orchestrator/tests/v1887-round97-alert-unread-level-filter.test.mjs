import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeQuotaAlertLevelFilter,
  formatQuotaAlertHistoryExport } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r97-'))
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

await t('unread watermark: transitions unread until marked, persists across instances', async () => {
  const { historyPath, h } = fixture()
  const v1 = h.backupQuotaView() // ok, first observation
  assert.equal(v1.alertUnreadCount, 1)
  assert.equal(v1.alertLatestUnread.toLevel, 'ok')
  flip(h, true) // warn
  let hist = h.backupQuotaAlertHistory()
  assert.equal(hist.count, 2); assert.equal(hist.unreadCount, 2)
  assert.deepEqual(hist.transitions.map((x) => x.unread), [true, true])
  const marked = h.markQuotaAlertHistoryRead()
  assert.equal(marked.ok, true); assert.equal(marked.unreadCount, 0)
  assert.ok(marked.readThroughAt >= hist.transitions[1].at)
  // Same-level re-evaluation records nothing and stays read.
  assert.equal(h.backupQuotaView().alertUnreadCount, 0)
  // New change is unread again; watermark survives a fresh instance.
  flip(h, false) // ok
  const h2 = createRenderJobHistory({ historyPath })
  hist = h2.backupQuotaAlertHistory()
  assert.equal(hist.count, 3); assert.equal(hist.unreadCount, 1)
  assert.deepEqual(hist.transitions.map((x) => x.unread), [false, false, true])
  // Watermark only moves forward; partial mark by throughAt works.
  const back = h2.markQuotaAlertHistoryRead({ throughAt: 1 })
  assert.equal(back.unreadCount, 1)
  assert.equal(h2.markQuotaAlertHistoryRead({ throughAt: 'x' }).ok, false)
  assert.equal(h2.markQuotaAlertHistoryRead().unreadCount, 0)
  // Cleanup trim preserves the watermark (no unread resurrection).
  flip(h2, true); flip(h2, false)
  assert.equal(h2.backupQuotaAlertHistory().unreadCount, 2)
  h2.markQuotaAlertHistoryRead()
  assert.equal(h2.cleanupQuotaAlertHistory({ maxEntries: 2 }).ok, true)
  assert.equal(h2.backupQuotaAlertHistory().unreadCount, 0)
})

await t('level filter: list + export by toLevel, unknown level loud', async () => {
  const { h } = fixture()
  h.backupQuotaView(); flip(h, true); flip(h, false); flip(h, true) // ok,warn,ok,warn
  assert.deepEqual(normalizeQuotaAlertLevelFilter('warn, critical').levels, ['warn', 'critical'])
  assert.equal(normalizeQuotaAlertLevelFilter('').levels, null)
  assert.equal(normalizeQuotaAlertLevelFilter(['bogus']).ok, false)
  const warns = h.backupQuotaAlertHistory({ levels: 'warn' })
  assert.equal(warns.count, 4); assert.equal(warns.filteredCount, 2)
  assert.ok(warns.transitions.every((x) => x.toLevel === 'warn'))
  assert.equal(h.backupQuotaAlertHistory({ levels: 'nope' }).ok, false)
  const json = h.backupQuotaAlertHistoryExport({ format: 'json', levels: ['warn', 'critical'] })
  assert.equal(json.ok, true); assert.equal(json.count, 2); assert.equal(json.totalCount, 4)
  assert.deepEqual(json.levels, ['warn', 'critical'])
  assert.match(json.fileName, /^quota-alert-history-warn-critical-\d{8}-2\.json$/)
  const parsed = JSON.parse(json.content)
  assert.equal(parsed.count, 2); assert.equal(parsed.totalCount, 4)
  assert.equal(parsed.currentLevel, 'warn') // overall, not filtered
  assert.ok(parsed.transitions.every((x) => x.toLevel === 'warn'))
  const csv = h.backupQuotaAlertHistoryExport({ format: 'csv', levels: 'ok' })
  assert.equal(csv.count, 2)
  assert.match(csv.fileName, /^quota-alert-history-ok-\d{8}-2\.csv$/)
  assert.equal(csv.content.trimEnd().split('\n').length, 3)
  assert.equal(h.backupQuotaAlertHistoryExport({ format: 'csv', levels: 'bogus' }).ok, false)
  // Unfiltered export unchanged (Round 96 shape).
  const all = formatQuotaAlertHistoryExport(h.backupQuotaAlertHistory().transitions, 'json')
  assert.equal(all.levels, null); assert.match(all.fileName, /^quota-alert-history-\d{8}-4\.json$/)
})

await t('mark-read on corrupt history loud, never resets', async () => {
  const { tmp, h } = fixture()
  h.backupQuotaView()
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  const r = h.markQuotaAlertHistoryRead()
  assert.equal(r.ok, false); assert.match(r.error, /quota-alert-history/)
  assert.equal(fs.readFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), 'utf8'), '{broken')
})

await t('adapter + webui + dashboard wiring, dual mirror byte-identical', async () => {
  const { historyPath, h } = fixture()
  const adapter = createPanelExecutionAdapter({ history: h })
  h.backupQuotaView(); flip(h, true)
  assert.equal(adapter.historyBackupQuotaAlertHistory({ levels: 'warn' }).filteredCount, 1)
  assert.equal(adapter.historyBackupQuotaAlertHistoryExport({ format: 'json', levels: 'warn' }).count, 1)
  assert.equal(adapter.historyMarkQuotaAlertHistoryRead({}).unreadCount, 0)
  assert.ok(server.includes("history-mark-quota-alert-history-read"))
  assert.ok(server.includes('levels: parsed.levels'))
  assert.equal(html, htmlB)
  for (const marker of ['data-quota-alert-global-banner', 'data-quota-alert-unread-count',
    'history-mark-quota-alert-history-read', '__dshQuotaAlertPoll',
    'data-render-history-quota-alert-level-filter', 'alertUnreadCount',
    'position:fixed;left:16px;right:16px;bottom:16px']) {
    assert.ok(core.includes(marker), marker)
  }
  assert.ok(!html.includes('backupControls.appendChild(quotaAlertBanner)'))
  assert.ok(historyPath.endsWith('render-job-history.json'))
})

console.log(`v1887 round97: ${n} passed`)
