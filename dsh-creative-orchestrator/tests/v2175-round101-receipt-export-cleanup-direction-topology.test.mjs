import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory, normalizeQuotaAlertTransitionDirectionFilter,
  quotaAlertTransitionDirection, formatQuotaAlertReadReceiptExport,
  normalizeBackupRetention } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
import { auditArtifactTopology, compileShotTable } from '../lib/artifact-topology-gate.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r101-'))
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
const receipt = (at, cleared = 1) => ({ at, atIso: new Date(at).toISOString(),
  previousReadThroughAt: null, readThroughAt: at, clearedCount: cleared,
  clearedAlertingCount: cleared, clearedQuietCount: 0,
  highestClearedLevel: 'warn', remainingUnreadCount: 0,
  remainingAlertingUnreadCount: 0, remainingQuietUnreadCount: 0 })

await t('direction classes: classify + normalize aliases, unknown loud', async () => {
  assert.equal(quotaAlertTransitionDirection(row(1, 'ok', 'warn')), 'escalation')
  assert.equal(quotaAlertTransitionDirection(row(1, 'warn', 'over')), 'escalation')
  assert.equal(quotaAlertTransitionDirection(row(1, null, 'critical')), 'initial-alerting')
  assert.equal(quotaAlertTransitionDirection(row(1, 'over', 'warn')), 'de-escalation')
  assert.equal(quotaAlertTransitionDirection(row(1, 'warn', 'ok')), 'recovery')
  assert.equal(quotaAlertTransitionDirection(row(1, 'critical', 'no-quota')), 'recovery')
  assert.equal(quotaAlertTransitionDirection(row(1, null, 'ok')), 'quiet')
  assert.equal(quotaAlertTransitionDirection(row(1, 'ok', 'no-quota')), 'quiet')
  assert.deepEqual(normalizeQuotaAlertTransitionDirectionFilter(),
    { ok: true, directions: null })
  assert.deepEqual(normalizeQuotaAlertTransitionDirectionFilter('upgrade'),
    { ok: true, directions: ['escalation', 'initial-alerting'] })
  assert.deepEqual(normalizeQuotaAlertTransitionDirectionFilter('downgrade,recovery'),
    { ok: true, directions: ['de-escalation', 'recovery'] })
  assert.equal(normalizeQuotaAlertTransitionDirectionFilter('sideways').ok, false)
  assert.match(normalizeQuotaAlertTransitionDirectionFilter('sideways').error,
    /invalid-direction/)
})

await t('direction filter: list + export stacked, filename/JSON carry class', async () => {
  const { tmp, h } = fixture()
  const d = Date.UTC(2026, 11, 1, 12)
  seed(tmp, [row(d, null, 'ok'), row(d + 1, 'ok', 'warn'),
    row(d + 2, 'warn', 'critical'), row(d + 3, 'critical', 'warn'),
    row(d + 4, 'warn', 'ok')])
  const up = h.backupQuotaAlertHistory({ directions: 'upgrade' })
  assert.equal(up.filteredCount, 2)
  assert.deepEqual(up.directionFilter, ['escalation', 'initial-alerting'])
  assert.equal(up.transitions[0].direction, 'escalation')
  assert.equal(h.backupQuotaAlertHistory({ directions: 'recovery' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ directions: 'downgrade' }).filteredCount, 2)
  assert.equal(h.backupQuotaAlertHistory(
    { directions: 'escalation', levels: 'critical' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertHistory({ directions: 'bogus' }).ok, false)
  const json = h.backupQuotaAlertHistoryExport(
    { format: 'json', directions: 'recovery' })
  assert.equal(json.count, 1); assert.deepEqual(json.directionFilter, ['recovery'])
  assert.match(json.fileName, /-direction-recovery-\d{8}-1\.json$/)
  assert.deepEqual(JSON.parse(json.content).directionFilter, ['recovery'])
  const plain = h.backupQuotaAlertHistoryExport({ format: 'json' })
  assert.equal(plain.directionFilter, null); assert.equal(plain.count, 5)
})

await t('receipt cap independent: retention field, mark trim, save trim', async () => {
  assert.equal(normalizeBackupRetention({}).retention.quotaAlertReadReceiptMaxEntries, 200)
  assert.equal(normalizeBackupRetention(
    { quotaAlertReadReceiptMaxEntries: 0 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertReadReceiptMaxEntries: 1001 }).ok, false)
  const { tmp, historyPath, h } = fixture()
  const d = Date.UTC(2026, 11, 1, 12)
  seed(tmp, [row(d, null, 'warn')], null,
    [receipt(d + 1), receipt(d + 2), receipt(d + 3)])
  // shrink receipt cap only: transitions untouched, receipts trimmed
  const set = h.setBackupRetention({ quotaAlertReadReceiptMaxEntries: 2 })
  assert.equal(set.ok, true)
  assert.equal(set.retention.quotaAlertReadReceiptMaxEntries, 2)
  assert.equal(set.readReceiptCleanup.removedCount, 1)
  assert.equal(h.backupQuotaAlertReadReceiptHistory({}).count, 2)
  assert.equal(h.backupQuotaAlertReadReceiptHistory({}).maxEntries, 2)
  // seeded transition survives receipt trim (save re-evaluates the
  // alert and may append its own transition — that is Round 95)
  assert.equal(h.backupQuotaAlertHistory({}).transitions[0].toLevel, 'warn')
  // mark-read respects independent cap (2), newest survives
  h.markQuotaAlertHistoryRead({ now: d + 10 })
  const hist = createRenderJobHistory({ historyPath })
    .backupQuotaAlertReadReceiptHistory({})
  assert.equal(hist.count, 2)
  assert.equal(hist.readReceipts[1].at, d + 10)
})

await t('receipt export + cleanup preview/real, corrupt loud, wiring', async () => {
  const { tmp, historyPath, h } = fixture()
  const d1 = Date.UTC(2026, 11, 1, 12), d2 = Date.UTC(2026, 11, 20, 12)
  seed(tmp, [row(d1, null, 'warn')], d2,
    [receipt(d1 + 1, 1), receipt(d2 + 1, 0), receipt(d2 + 2, 2)])
  const json = h.backupQuotaAlertReadReceiptExport({ format: 'json' })
  assert.equal(json.ok, true); assert.equal(json.count, 3); assert.equal(json.totalCount, 3)
  assert.match(json.fileName, /^quota-alert-read-receipts-\d{8}-3\.json$/)
  assert.equal(JSON.parse(json.content).readReceipts.length, 3)
  const csv = h.backupQuotaAlertReadReceiptExport(
    { format: 'csv', from: '2026-12-10' })
  assert.equal(csv.count, 2)
  assert.match(csv.fileName, /-from20261210-/)
  assert.match(csv.content.split('\n')[0], /^at,atIso,previousReadThroughAt/)
  assert.equal(formatQuotaAlertReadReceiptExport([], 'xml').ok, false)
  assert.equal(h.backupQuotaAlertReadReceiptExport({ from: 'nope' }).ok, false)
  // preview == real, idempotent, transitions/watermark untouched
  const pv = h.previewQuotaAlertReadReceiptCleanup({ maxEntries: 1 })
  assert.equal(pv.dryRun, true); assert.equal(pv.wouldRemoveCount, 2)
  assert.equal(h.backupQuotaAlertReadReceiptHistory({}).count, 3)
  const done = h.cleanupQuotaAlertReadReceipts({ maxEntries: 1 })
  assert.equal(done.removedCount, 2); assert.equal(done.remainingCount, 1)
  assert.equal(h.cleanupQuotaAlertReadReceipts({ maxEntries: 1 }).removedCount, 0)
  assert.equal(h.backupQuotaAlertHistory({}).count, 1)
  assert.equal(h.backupQuotaAlertHistory({}).readThroughAt, d2)
  assert.equal(h.previewQuotaAlertReadReceiptCleanup({ maxEntries: 0 }).ok, false)
  // corrupt loud, never exports/cleans empty
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'), '{broken')
  assert.equal(h.backupQuotaAlertReadReceiptExport({}).ok, false)
  assert.equal(h.cleanupQuotaAlertReadReceipts({}).ok, false)
  // adapter + webui + dashboard wiring, mirror byte-identical
  seed(tmp, [row(d1, null, 'warn')], null, [receipt(d1 + 1)])
  const adapter = createPanelExecutionAdapter(
    { history: createRenderJobHistory({ historyPath }) })
  assert.equal(adapter.historyBackupQuotaAlertReadReceiptExport({}).count, 1)
  assert.equal(adapter.historyQuotaAlertReadReceiptCleanupPreview(
    { maxEntries: 1 }).wouldRemoveCount, 0)
  assert.equal(adapter.historyCleanupQuotaAlertReadReceipts(
    { maxEntries: 1 }).removedCount, 0)
  assert.equal(adapter.historyBackupQuotaAlertHistory(
    { directions: 'initial-alerting' }).filteredCount, 1)
  assert.equal(html, htmlB)
  assert.match(server, /history-backup-quota-alert-read-receipt-export/)
  assert.match(server, /history-cleanup-quota-alert-read-receipts/)
  assert.match(server, /directions: parsed\.directions/)
  assert.match(server, /quotaAlertReadReceiptMaxEntries: parsed\.quotaAlertReadReceiptMaxEntries/)
  assert.match(core, /data-render-history-quota-alert-direction-filter/)
  assert.match(core, /data-render-history-backup-quota-alert-read-receipt-export-' \+ format/)
  assert.match(core, /data-render-history-cleanup-quota-alert-read-receipts/)
  assert.match(core, /data-render-history-retention-read-receipt-max/)
})

await t('nano topology gate: flat deliverable passes, bloat loud', async () => {
  const good = auditArtifactTopology([
    { path: 'render.sh', role: 'driver' }, { path: 'scene.py', role: 'scene' },
    { path: 'assets/capture.py', role: 'asset' }],
    { referenced: ['scene.py', 'assets/capture.py'] })
  assert.equal(good.ok, true, JSON.stringify(good.violations))
  assert.equal(good.countedFiles, 2)
  const bad = auditArtifactTopology([
    { path: 'render.sh' }, { path: 'scene.py' }, { path: 'act2/scene.py' },
    { path: 'preview/frame001.png' }, { path: 'node_modules/x/index.js' },
    { path: 'README.md' }, { path: 'package-lock.json' },
    { path: 'config.json' }, { path: 'extra.py' }],
    { referenced: ['scene.py'] })
  assert.equal(bad.ok, false)
  const codes = bad.violations.map((v) => v.code)
  for (const c of ['TOPOLOGY_SCRATCH_RESIDUE', 'TOPOLOGY_VENDORED_ENGINE',
    'TOPOLOGY_DOCS_IN_DELIVERABLE', 'TOPOLOGY_LOCKFILE_IN_DELIVERABLE',
    'TOPOLOGY_CONFIG_LAYER', 'TOPOLOGY_TOO_MANY_FILES',
    'TOPOLOGY_UNREFERENCED_FILE']) assert.ok(codes.includes(c), c)
  assert.equal(auditArtifactTopology([{ path: 'scene.py' }]).ok, false)
  assert.match(JSON.stringify(auditArtifactTopology([{ path: 'scene.py' }]).violations),
    /TOPOLOGY_ENTRY_MISSING/)
  const merged = auditArtifactTopology(
    [{ path: 'render.sh', role: 'scene' }])
  assert.ok(merged.violations.some((v) => v.code === 'TOPOLOGY_DRIVER_SCENE_MERGED'))
})

await t('nano shot table: one table tiles, gaps/parallel arrays loud', async () => {
  const ok = compileShotTable({ fps: 30, durationSec: 6, shots: [
    { id: 's1', t0: 0, t1: 2.5, camera: 'push-in', palette: 'ink', cue: 'beat-1' },
    { id: 's2', t0: 2.5, t1: 6, camera: 'orbit', subtitle: 'title' }] })
  assert.equal(ok.ok, true, JSON.stringify(ok.errors))
  assert.equal(ok.shotCount, 2); assert.equal(ok.totalFrames, 75 + 105)
  assert.match(ok.digest, /^[0-9a-f]{64}$/)
  assert.equal(compileShotTable({ fps: 30, shots: [
    { id: 's1', t0: 0, t1: 2.5, camera: 'push-in', palette: 'ink', cue: 'beat-1' },
    { id: 's2', t0: 2.5, t1: 6, camera: 'orbit', subtitle: 'title' }] }).digest, ok.digest)
  const gap = compileShotTable({ shots: [{ t0: 0, t1: 2 }, { t0: 3, t1: 4 }] })
  assert.equal(gap.ok, false); assert.equal(gap.digest, null)
  assert.ok(gap.errors.some((e) => e.code === 'SHOT_TABLE_GAP'))
  const overlap = compileShotTable({ shots: [{ t0: 0, t1: 3 }, { t0: 2, t1: 4 }] })
  assert.ok(overlap.errors.some((e) => e.code === 'SHOT_TABLE_OVERLAP'))
  const parallel = compileShotTable({ shots: [{ t0: 0, t1: 2 }], cameras: ['push'] })
  assert.ok(parallel.errors.some((e) => e.code === 'SHOT_TABLE_PARALLEL_ARRAY'))
  assert.equal(compileShotTable({ shots: [] }).ok, false)
  assert.ok(compileShotTable({ durationSec: 9, shots: [{ t0: 0, t1: 2 }] })
    .errors.some((e) => e.code === 'SHOT_TABLE_DURATION_MISMATCH'))
})

console.log(`\n${n} passed`)
