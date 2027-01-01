import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { compareDifferential, topologyDifferentialFields,
  classifyMutation, COMPARISON_CONTRACT }
  from '../lib/portable-qualification.js'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { createRenderJobHistory, normalizeBackupRetention,
  DEFAULT_BACKUP_RETENTION, rollingQuotaAlertReceiptCrossTrend }
  from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const DAY = 86400000
const loudReceipt = (at) => ({ at, clearedAlertingCount: 1,
  clearedQuietCount: 0, clearedCount: 1, highestClearedLevel: 'warn',
  remainingAlertingUnreadCount: 1, remainingQuietUnreadCount: 0,
  remainingUnreadCount: 1, highestRemainingLevel: 'warn' })

await t('topology attestation participates in three-way differential', async () => {
  for (const f of ['topologyPresent', 'topologyVerified', 'topologyClean',
    'topologyReconciliationDigest', 'topologyRegisteredCount',
    'topologyActualFileCount', 'topologyUnregisteredCount',
    'topologyMissingCount']) {
    assert.ok(f in COMPARISON_CONTRACT.fields, f)
  }
  const report = { topology_attestation: { present: true, verified: true,
    clean: true, reconciliation_digest: 'a'.repeat(64),
    registered_count: 2, actual_file_count: 2,
    unregistered_count: 0, missing_count: 0 } }
  const fields = topologyDifferentialFields(report)
  assert.equal(fields.topologyPresent, true)
  assert.equal(fields.topologyClean, true)
  assert.equal(fields.topologyRegisteredCount, 2)
  // raw attestation entry projects the same way
  const raw = topologyDifferentialFields({ kind:
    'production-topology-reconciliation', clean: false,
    reconciliationDigest: 'b'.repeat(64),
    registered: ['output.mp4', 'provenance-manifest.json'],
    actualFileCount: 3, unregistered: ['scratch.tmp'], missing: [] })
  assert.equal(raw.topologyPresent, true)
  assert.equal(raw.topologyClean, false)
  assert.equal(raw.topologyUnregisteredCount, 1)
  assert.equal(raw.topologyVerified, false)
  // absent is explicit, never silently clean
  const absent = topologyDifferentialFields({})
  assert.deepEqual(absent, { topologyPresent: false,
    topologyVerified: false, topologyClean: false,
    topologyReconciliationDigest: null, topologyRegisteredCount: null,
    topologyActualFileCount: null, topologyUnregisteredCount: null,
    topologyMissingCount: null })
  const auth = { originCompletenessProven: false, hostAttested: false,
    authorityUpgraded: false }
  const party = { ...auth, ...fields }
  const agree = compareDifferential({ coordinator: { ...party },
    portable: { ...party }, oracle: { ...party } })
  assert.equal(agree.ok, true, JSON.stringify(agree.divergences))
  // one party claiming dirty/different digest diverges, no majority vote
  const diverged = compareDifferential({ coordinator: { ...party },
    portable: { ...party, topologyClean: false,
      topologyUnregisteredCount: 1 },
    oracle: { ...party } })
  assert.equal(diverged.ok, false)
  assert.equal(diverged.majorityVoteApplied, false)
  assert.ok(diverged.divergences.some((d) => d.field === 'topologyClean'
    && d.party === 'portable'))
  // oracle not stating topology: stated fields are out of scope, loud
  const outOfScope = compareDifferential({ coordinator: { ...party },
    portable: { ...party }, oracle: { ...auth } })
  assert.equal(outOfScope.ok, false)
  assert.ok(outOfScope.divergences.some(
    (d) => d.code === 'field_not_in_oracle_scope'
      && d.field === 'topologyClean'))
  for (const id of ['topology_attestation_tamper',
    'topology_dirty_attestation',
    'topology_attestation_substitution_other_production']) {
    const m = classifyMutation(id)
    assert.equal(m.ok, true, id)
    assert.equal(m.detectionClass, 'A')
    assert.equal(m.expectedOutcome, 'reject')
  }
})

await t('history batch thumbnail preview prewarms through the gate', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r111-batch-'))
  try {
    const seed = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    for (const [jobId, dir, dirty] of [['ec-clean-111', 'a', false],
      ['ec-dirty-111', 'b', true]]) {
      fs.mkdirSync(path.join(tmp, dir), { recursive: true })
      const artifact = path.join(tmp, dir, 'output.mp4')
      const thumbPath = path.join(tmp, dir, 'output.thumb.jpg')
      fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
      fs.writeFileSync(thumbPath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
      if (dirty) fs.writeFileSync(path.join(tmp, dir, 'scratch.tmp'), 'x')
      const rec = seed.record({ jobId, backend: 'effectcraft',
        operation: 'render', panelId: 'glowPanel', state: 'SUCCEEDED',
        createdAt: 1000, startedAt: 1000, finishedAt: 2000,
        result: { artifactPath: artifact, format: 'mp4',
          thumbnail: { kind: 'first-frame', thumbnailPath: thumbPath,
            bytes: 4, width: 320 } } })
      assert.equal(rec.ok, true, JSON.stringify(rec))
    }
    const jobs = { capabilities: () => ({ available: true }),
      submit: () => ({ ok: true, jobId: 'ec-new', state: 'QUEUED' }),
      getStatus: () => ({ ok: false, error: 'job-not-found' }),
      getResult: () => ({ ok: false, error: 'job-not-found' }),
      list: () => [] }
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobs, dataRoot: tmp })
    const batch = adapter.historyThumbnailBatchPreview(
      { jobIds: ['ec-clean-111', 'ec-dirty-111', 'ec-clean-111'] })
    assert.equal(batch.ok, true, JSON.stringify(batch))
    assert.equal(batch.count, 2) // deduped
    assert.equal(batch.okCount, 1)
    assert.equal(batch.deniedCount, 1)
    const cleanRow = batch.previews.find((p) => p.jobId === 'ec-clean-111')
    assert.equal(cleanRow.ok, true)
    assert.equal(cleanRow.restored, true)
    assert.equal(cleanRow.cached, false)
    assert.equal('dataUri' in cleanRow, false) // prewarm stays light
    const dirtyRow = batch.previews.find((p) => p.jobId === 'ec-dirty-111')
    assert.equal(dirtyRow.ok, false)
    assert.equal(dirtyRow.code, 'result_distribution_denied')
    // second batch: bytes served from cache, gate still rescanned
    const again = adapter.historyThumbnailBatchPreview(
      { jobIds: ['ec-clean-111'], includeDataUri: true })
    assert.equal(again.previews[0].cached, true)
    assert.ok(again.previews[0].dataUri
      .startsWith('data:image/jpeg;base64,'))
    assert.equal(again.previews[0].distributionGate.skipped, false)
    // residue appearing after prewarm still denies (cache != gate)
    fs.writeFileSync(path.join(tmp, 'a', 'late.tmp'), 'x')
    const denied = adapter.historyThumbnailBatchPreview(
      { jobIds: ['ec-clean-111'] })
    assert.equal(denied.okCount, 0)
    assert.equal(denied.deniedCount, 1)
    fs.rmSync(path.join(tmp, 'a', 'late.tmp'))
    // limit mode picks recent thumbnailAvailable history entries
    const recent = adapter.historyThumbnailBatchPreview({ limit: 1 })
    assert.equal(recent.ok, true)
    assert.equal(recent.count, 1)
    // loud bounds
    assert.equal(adapter.historyThumbnailBatchPreview(
      { jobIds: Array.from({ length: 51 }, (_, i) => 'j' + i) }).ok, false)
    assert.equal(adapter.historyThumbnailBatchPreview(
      { jobIds: 'ec-clean-111' }).ok, false)
    assert.equal(adapter.historyThumbnailBatchPreview(
      { limit: 0 }).ok, false)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('rolling loud line tiers by window width and persists', async () => {
  assert.equal(DEFAULT_BACKUP_RETENTION
    .quotaAlertRollingLoudThresholdNarrow, null)
  assert.equal(DEFAULT_BACKUP_RETENTION
    .quotaAlertRollingLoudThresholdWide, null)
  assert.equal(DEFAULT_BACKUP_RETENTION
    .quotaAlertRollingNarrowWindowMaxMs, null)
  const norm = normalizeBackupRetention({
    quotaAlertRollingLoudThresholdNarrow: 1,
    quotaAlertRollingLoudThresholdWide: 5,
    quotaAlertRollingNarrowWindowMaxMs: 7 * DAY })
  assert.equal(norm.ok, true, JSON.stringify(norm))
  assert.equal(norm.retention.quotaAlertRollingLoudThresholdNarrow, 1)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThresholdNarrow: -1 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThresholdWide: 1.5 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingNarrowWindowMaxMs: 0 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThresholdNarrow: null },
    { ...DEFAULT_BACKUP_RETENTION,
      quotaAlertRollingLoudThresholdNarrow: 1 })
    .retention.quotaAlertRollingLoudThresholdNarrow, null)
  // 2 loud receipts in each of 4 windows at either width
  const mk = (width) => [0, 1, 2, 3].flatMap((w) => [
    loudReceipt(1000 + w * width + 10),
    loudReceipt(1000 + w * width + 20)])
  const narrow = rollingQuotaAlertReceiptCrossTrend(mk(DAY),
    { windowMs: DAY, windows: 4, loudThreshold: 100,
      loudThresholdNarrow: 1, loudThresholdWide: 5,
      loudConsecutive: 2 })
  assert.equal(narrow.ok, true, JSON.stringify(narrow))
  assert.deepEqual(narrow.loudSequence, [2, 2, 2, 2])
  assert.equal(narrow.loudThresholdTier, 'narrow')
  assert.equal(narrow.loudThreshold, 1)
  assert.equal(narrow.narrowWindowMaxMs, 7 * DAY) // default boundary
  assert.equal(narrow.thresholdAlert, true)
  const wide = rollingQuotaAlertReceiptCrossTrend(mk(30 * DAY),
    { windowMs: 30 * DAY, windows: 4, loudThreshold: 100,
      loudThresholdNarrow: 1, loudThresholdWide: 5,
      loudConsecutive: 2 })
  assert.equal(wide.loudThresholdTier, 'wide')
  assert.equal(wide.loudThreshold, 5)
  assert.equal(wide.thresholdAlert, false)
  // tier unset for this width falls back to the base line
  const base = rollingQuotaAlertReceiptCrossTrend(mk(DAY),
    { windowMs: DAY, windows: 4, loudThreshold: 3,
      loudThresholdWide: 5 })
  assert.equal(base.loudThresholdTier, 'base')
  assert.equal(base.loudThreshold, 3)
  assert.equal(base.thresholdAlert, false)
  // explicit boundary moves a 3-day window into the wide tier
  const moved = rollingQuotaAlertReceiptCrossTrend(mk(3 * DAY),
    { windowMs: 3 * DAY, windows: 4, loudThreshold: 100,
      loudThresholdNarrow: 1, loudThresholdWide: 5,
      narrowWindowMaxMs: 2 * DAY })
  assert.equal(moved.loudThresholdTier, 'wide')
  assert.equal(moved.loudThreshold, 5)
  // invalid tier inputs are loud
  assert.equal(rollingQuotaAlertReceiptCrossTrend(mk(DAY),
    { windowMs: DAY, windows: 4, loudThresholdNarrow: -1 }).ok, false)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(mk(DAY),
    { windowMs: DAY, windows: 4, narrowWindowMaxMs: 0 }).ok, false)
})

await t('tier lines persist through history list/export; wiring', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r111-tier-'))
  try {
    const h = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    const set = h.setBackupRetention({
      quotaAlertRollingWindows: 4, quotaAlertRollingWindowMs: DAY,
      quotaAlertRollingLoudThreshold: 100,
      quotaAlertRollingLoudThresholdNarrow: 0,
      quotaAlertRollingLoudThresholdWide: 5 })
    assert.equal(set.ok, true, JSON.stringify(set))
    const again = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    assert.equal(again.getBackupRetention().retention
      .quotaAlertRollingLoudThresholdNarrow, 0)
    const listed = again.backupQuotaAlertReadReceiptHistory({})
    assert.equal(listed.ok, true, JSON.stringify(listed))
    assert.equal(listed.rollingTrend.loudThresholdTier, 'narrow')
    assert.equal(listed.rollingTrend.loudThreshold, 0)
    const exported = again.backupQuotaAlertReadReceiptExport(
      { format: 'json' })
    assert.equal(exported.ok, true, JSON.stringify(exported))
    assert.equal(exported.rollingTrend.loudThresholdTier, 'narrow')
    // per-call tier override wins over the persisted line
    const override = again.backupQuotaAlertReadReceiptHistory(
      { rollingLoudThresholdNarrow: 9 })
    assert.equal(override.rollingTrend.loudThreshold, 9)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
  assert.equal(html, htmlB)
  for (const needle of ['history-thumbnail-batch-preview',
    'data-render-history-thumbnail-batch-preview',
    'data-render-history-retention-rolling-loud-narrow',
    'data-render-history-retention-rolling-loud-wide',
    'data-render-history-retention-rolling-narrow-max-days',
    'quotaAlertRollingLoudThresholdNarrow',
    'quotaAlertRollingNarrowWindowMaxMs']) {
    assert.ok(core.includes(needle), 'dashboard ' + needle)
  }
  for (const needle of ['history-thumbnail-batch-preview',
    'rollingLoudThresholdNarrow', 'rollingNarrowWindowMaxMs',
    'quotaAlertRollingLoudThresholdWide']) {
    assert.ok(server.includes(needle), 'server ' + needle)
  }
})

console.log(`\n${n} tests passed`)
