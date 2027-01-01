import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeBackupRetention,
  DEFAULT_BACKUP_RETENTION } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r95-'))
  const historyPath = path.join(tmp, 'render-job-history.json')
  const pad2 = (x) => String(x).padStart(2, '0')
  const d = new Date()
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-000001`
  const backupPath = path.join(tmp, `render-job-history.backup-${stamp}.json`)
  fs.writeFileSync(backupPath, JSON.stringify({ version: 1, savedAt: 1, jobs: [{ jobId: 'x', pad: 'p'.repeat(400) }], deleted: [] }))
  const bytes = fs.statSync(backupPath).size
  return { tmp, historyPath, bytes }
}

await t('thresholds persist in retention policy, invalid loud, old untouched', async () => {
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertWarnPercent, 80)
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertCriticalPercent, 95)
  for (const bad of [{ quotaAlertWarnPercent: 95, quotaAlertCriticalPercent: 80 },
    { quotaAlertWarnPercent: 0 }, { quotaAlertCriticalPercent: 101 },
    { quotaAlertWarnPercent: 'x' }, { quotaAlertWarnPercent: 90, quotaAlertCriticalPercent: 90 }]) {
    const r = normalizeBackupRetention(bad)
    assert.equal(r.ok, false); assert.match(r.error, /thresholds-invalid/)
  }
  // Partial patch merges with base pair before validating.
  assert.equal(normalizeBackupRetention({ quotaAlertWarnPercent: 96 }).ok, false) // 96 !< 95
  const { historyPath } = fixture()
  const h = createRenderJobHistory({ historyPath })
  const saved = h.setBackupRetention({ quotaAlertWarnPercent: 50, quotaAlertCriticalPercent: 90 })
  assert.equal(saved.ok, true)
  assert.equal(saved.retention.quotaAlertWarnPercent, 50)
  const badSave = h.setBackupRetention({ quotaAlertWarnPercent: 99 })
  assert.equal(badSave.ok, false)
  assert.equal(h.getBackupRetention().retention.quotaAlertWarnPercent, 50)
  // Cross-instance: persisted policy file carries thresholds.
  const again = createRenderJobHistory({ historyPath })
  assert.equal(again.getBackupRetention().retention.quotaAlertWarnPercent, 50)
  assert.equal(again.getBackupRetention().retention.quotaAlertCriticalPercent, 90)
  const pv = again.previewBackupRetention({ quotaAlertWarnPercent: 60 })
  assert.equal(pv.ok, true); assert.equal(pv.candidateRetention.quotaAlertWarnPercent, 60)
  assert.equal(again.getBackupRetention().retention.quotaAlertWarnPercent, 50) // preview zero mutation
})

await t('quota view uses persisted thresholds; explicit override wins', async () => {
  const { historyPath, bytes } = fixture()
  // Usage = bytes / (bytes*1.4) ~= 71.4%: ok under 80/95, warn under 50/90.
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: Math.round(bytes * 1.4) } })
  assert.equal(h.backupQuotaView().alert.level, 'ok')
  h.setBackupRetention({ quotaAlertWarnPercent: 50, quotaAlertCriticalPercent: 90 })
  const view = h.backupQuotaView()
  assert.equal(view.alert.level, 'warn')
  assert.equal(view.alert.warnPercent, 50)
  assert.equal(h.backupQuotaView({ warnPercent: 80, criticalPercent: 95 }).alert.level, 'ok')
  assert.equal(h.backupQuotaView({ warnPercent: 99, criticalPercent: 90 }).ok, false)
  // Export alert follows persisted thresholds too.
  assert.equal(h.backupUsageTrendExport({ format: 'json' }).alert.level, 'warn')
})

await t('alert history: only level changes recorded, persisted, capped view', async () => {
  const { tmp, historyPath, bytes } = fixture()
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: Math.round(bytes * 1.4) } })
  assert.equal(h.backupQuotaAlertHistory().count, 0)
  const v1 = h.backupQuotaView()
  assert.equal(v1.alert.level, 'ok')
  assert.equal(v1.alertTransition.fromLevel, null)
  assert.equal(v1.alertTransition.toLevel, 'ok')
  assert.equal(v1.alertHistoryCount, 1)
  const v2 = h.backupQuotaView() // same level: silent
  assert.equal(v2.alertTransition, null)
  assert.equal(h.backupQuotaAlertHistory().count, 1)
  // Threshold change flips ok -> warn and leaves a retention-change trace.
  const saved = h.setBackupRetention({ quotaAlertWarnPercent: 50, quotaAlertCriticalPercent: 90 })
  assert.equal(saved.alert.level, 'warn')
  assert.equal(saved.alertTransition.fromLevel, 'ok')
  assert.equal(saved.alertTransition.toLevel, 'warn')
  assert.equal(saved.alertTransition.reason, 'retention-change')
  assert.ok(saved.alertTransition.suggestionCodes.includes('raise-quota'))
  const hist = h.backupQuotaAlertHistory()
  assert.equal(hist.count, 2); assert.equal(hist.currentLevel, 'warn')
  assert.deepEqual(hist.transitions.map((x) => x.toLevel), ['ok', 'warn'])
  assert.equal(h.backupQuotaAlertHistory({ limit: 1 }).transitions.length, 1)
  // Persisted across instances; recordAlert:false records nothing.
  const again = createRenderJobHistory({ historyPath })
  assert.equal(again.backupQuotaAlertHistory().count, 2)
  again.setBackupRetention({ quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95 }, { prune: false })
  // setBackupRetention re-evaluates: warn -> ok recorded.
  assert.equal(again.backupQuotaAlertHistory().count, 3)
  const quiet = again.backupQuotaView({ warnPercent: 10, criticalPercent: 20, recordAlert: false })
  assert.equal(quiet.alert.level, 'critical')
  assert.equal(again.backupQuotaAlertHistory().count, 3)
  assert.ok(fs.existsSync(path.join(tmp, 'render-job-history.quota-alert-history.json')))
  // Corrupt history file: loud, never silently reset.
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  const broken = again.backupQuotaAlertHistory()
  assert.equal(broken.ok, false); assert.match(broken.error, /quota-alert-history/)
  const view = again.backupQuotaView()
  assert.equal(view.ok, true); assert.match(view.alertHistoryError, /quota-alert-history/)
})

await t('adapter + webui + dashboard wiring, dual mirror', async () => {
  const { historyPath, bytes } = fixture()
  const h = createRenderJobHistory({ historyPath,
    backupRetention: { maxCount: 100, maxTotalBytes: Math.round(bytes * 1.4) } })
  const adapter = createPanelExecutionAdapter({ history: h })
  adapter.historyBackupQuotaView({})
  assert.equal(adapter.historyBackupQuotaAlertHistory({ limit: 5 }).count, 1)
  assert.equal(adapter.historyBackupRetention({ quotaAlertWarnPercent: 50 }).ok, true)
  for (const needle of ['history-backup-quota-alert-history', 'parsed.quotaAlertWarnPercent',
    'parsed.quotaAlertCriticalPercent', 'historyBackupQuotaAlertHistory'])
    assert.ok(server.includes(needle), needle)
  for (const needle of ['告警历史', 'data-render-history-retention-alert-warn',
    'data-render-history-retention-alert-critical', 'quotaAlertWarnPercent: Number(retentionAlertWarn.value',
    "action: 'history-backup-quota-alert-history'"]) assert.ok(core.includes(needle), needle)
  assert.equal(html, htmlB)
})

console.log(`v1670 round95 alert threshold persist+history: ${n}/4 passed`)
