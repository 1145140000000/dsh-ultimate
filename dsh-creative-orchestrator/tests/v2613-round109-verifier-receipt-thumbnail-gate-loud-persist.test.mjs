import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { summarizeSegmentProvenanceReceipt }
  from '../lib/production-commit.js'
import { exportProductionEvidence }
  from '../lib/portable-evidence-export.js'
import { verifyPortableEvidenceBundle }
  from '../lib/portable-evidence-verifier.js'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { createRenderJobHistory, normalizeBackupRetention,
  DEFAULT_BACKUP_RETENTION } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const DIGEST = 'b'.repeat(64)
const SEGMENTS = [{ shotId: 'shot-1', assetId: 'a1',
  consumedDigest: 'sha256:' + '1'.repeat(64),
  segmentOutputDigest: '2'.repeat(64),
  segmentProvenanceDigest: '3'.repeat(64),
  frameCount: 24, fps: 24, rendererIdentity: 'test' }]

function storeFixture(root) {
  const BINDING = 'abcdef0123456789' + 'f'.repeat(48)
  const PACKET = 'sha256:' + '1'.repeat(64)
  const ARTIFACT = Buffer.from('fake-video-bytes-round109')
  const OUTPUT_DIGEST = sha(ARTIFACT)
  const IDENTITY = createHash('sha256').update('DSH-PRODUCTION-V1\n' +
    JSON.stringify({ packetDigest: PACKET, bindingDigest: BINDING,
      outputDigest: OUTPUT_DIGEST })).digest('hex')
  fs.mkdirSync(path.join(root, 'ledgers'), { recursive: true })
  const prod = path.join(root, 'productions',
    `production-${BINDING.slice(0, 16)}`)
  fs.mkdirSync(prod, { recursive: true })
  for (const name of ['pending-operation', 'operation-state']) {
    fs.writeFileSync(path.join(root, 'ledgers', `${name}.jsonl`), '')
  }
  fs.writeFileSync(path.join(root, 'ledgers', 'operation-journal.jsonl'),
    JSON.stringify({ event: 'commit_intent', operationId: 'op-109',
      bindingDigest: BINDING }) + '\n' +
    JSON.stringify({ event: 'commit_receipt', operationId: 'op-109',
      identity: IDENTITY }) + '\n')
  const manifest = { schemaVersion: 1, identity: IDENTITY,
    packetDigest: PACKET, bindingDigest: BINDING, outputRef: 'output.mp4',
    outputDigest: OUTPUT_DIGEST, segments: SEGMENTS,
    shotTable: { digest: DIGEST, shotCount: 1 }, committedAt: 2000 }
  manifest.manifestDigest = createHash('sha256')
    .update('DSH-PROVENANCE-MANIFEST-V1\n' + JSON.stringify(manifest))
    .digest('hex')
  fs.writeFileSync(path.join(prod, 'provenance-manifest.json'),
    JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path.join(prod, 'output.mp4'), ARTIFACT)
  return { prod }
}
const receipt = (over = {}) => summarizeSegmentProvenanceReceipt(SEGMENTS,
  { operationId: 'op-109', shotTableDigest: DIGEST,
    executionPermitId: 'permit-109', ...over })
const codes = (r) => r.findings.map((f) => f.code)

await t('portable verifier independently validates segment receipt', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r109-port-'))
  try {
    storeFixture(root)
    const clean = exportProductionEvidence({ root,
      segmentProvenanceReceipt: receipt(),
      requireSegmentProvenanceReceipt: true })
    assert.equal(clean.ok, true, JSON.stringify(clean))
    const report = verifyPortableEvidenceBundle(clean.archiveBytes,
      { requireSegmentProvenanceReceipt: true })
    assert.equal(report.segment_provenance_receipt.present, true)
    assert.equal(report.segment_provenance_receipt.verified, true,
      JSON.stringify(report.findings))
    assert.equal(report.segment_provenance_receipt.receipt_digest,
      receipt().receiptDigest)
    assert.equal(report.segment_provenance_receipt.segment_count, 1)
    assert.equal(report.segment_provenance_receipt.permit_consumed, true)
    assert.ok(!codes(report).some((c) => c.startsWith('E_SEGMENT_RECEIPT_')),
      JSON.stringify(report.findings))
    // no receipt + required: loud finding, present stays honest false
    const bare = exportProductionEvidence({ root })
    assert.equal(bare.ok, true)
    const bareReport = verifyPortableEvidenceBundle(bare.archiveBytes,
      { requireSegmentProvenanceReceipt: true })
    assert.equal(bareReport.segment_provenance_receipt.present, false)
    assert.ok(codes(bareReport).includes('E_SEGMENT_RECEIPT_REQUIRED'))
    // tampered receipt smuggled as extra entry: verifier re-derives
    // the digest itself and refuses to call it verified
    const tampered = { ...receipt(), shotTableDigest: 'c'.repeat(64) }
    const smuggled = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/segment-provenance-receipt.json',
      class: 'segment-provenance-receipt',
      schema: 'dsh-segment-provenance-receipt/1', json: tampered }] })
    assert.equal(smuggled.ok, true, JSON.stringify(smuggled))
    const smuggledReport = verifyPortableEvidenceBundle(smuggled.archiveBytes)
    assert.equal(smuggledReport.segment_provenance_receipt.verified, false)
    assert.ok(codes(smuggledReport)
      .includes('E_SEGMENT_RECEIPT_DIGEST_MISMATCH'))
    assert.ok(codes(smuggledReport)
      .includes('E_SEGMENT_RECEIPT_SNAPSHOT_MISMATCH'))
    assert.ok(codes(smuggledReport)
      .includes('E_SEGMENT_RECEIPT_SHOT_TABLE_MISMATCH'))
    // self-consistent receipt for another operation / swapped
    // segments: digest verifies, binding does not
    const wrongOp = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/segment-provenance-receipt.json',
      class: 'segment-provenance-receipt',
      schema: 'dsh-segment-provenance-receipt/1',
      json: receipt({ operationId: 'op-other' }) }] })
    const wrongOpReport = verifyPortableEvidenceBundle(wrongOp.archiveBytes)
    assert.ok(codes(wrongOpReport)
      .includes('E_SEGMENT_RECEIPT_OPERATION_MISMATCH'))
    assert.ok(!codes(wrongOpReport)
      .includes('E_SEGMENT_RECEIPT_DIGEST_MISMATCH'))
    const swapped = summarizeSegmentProvenanceReceipt(
      [{ ...SEGMENTS[0], segmentOutputDigest: '9'.repeat(64) }],
      { operationId: 'op-109', shotTableDigest: DIGEST,
        executionPermitId: 'permit-109' })
    const swappedBundle = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/segment-provenance-receipt.json',
      class: 'segment-provenance-receipt',
      schema: 'dsh-segment-provenance-receipt/1', json: swapped }] })
    assert.ok(codes(verifyPortableEvidenceBundle(swappedBundle.archiveBytes))
      .includes('E_SEGMENT_RECEIPT_SEGMENTS_MISMATCH'))
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

await t('thumbnail/open share the download distribution gate', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r109-thumb-'))
  try {
    const artifact = path.join(tmp, 'output.mp4')
    const thumbPath = path.join(tmp, 'output.thumb.jpg')
    fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
    fs.writeFileSync(thumbPath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    const jobs = {
      capabilities: () => ({ available: true }),
      submit: () => ({ ok: true, jobId: 'ec-r109', state: 'QUEUED' }),
      getStatus: (jobId) => ({ ok: true, jobId, state: 'SUCCEEDED',
        result: { artifactPath: artifact, format: 'mp4',
          thumbnail: { kind: 'first-frame', thumbnailPath: thumbPath,
            bytes: 4, width: 320 } } }),
      getResult: () => ({ ok: true, state: 'SUCCEEDED' }),
      list: () => [],
    }
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobs, dataRoot: tmp })
    // clean: nested thumbnail file is registered, both gates pass
    const cleanThumb = adapter.thumbnail('ec-r109')
    assert.equal(cleanThumb.ok, true, JSON.stringify(cleanThumb))
    assert.ok(cleanThumb.dataUri.startsWith('data:image/jpeg;base64,'))
    assert.equal(cleanThumb.distributionGate.skipped, false)
    assert.equal(adapter.resultFile('ec-r109').ok, true)
    // residue: thumbnail preview denied exactly like download
    fs.writeFileSync(path.join(tmp, 'scratch.tmp'), 'x')
    const dirtyThumb = adapter.thumbnail('ec-r109')
    assert.equal(dirtyThumb.ok, false)
    assert.equal(dirtyThumb.code, 'result_distribution_denied')
    assert.deepEqual(dirtyThumb.reconciliation.unregistered, ['scratch.tmp'])
    assert.equal(adapter.resultFile('ec-r109').code,
      'result_distribution_denied')
    // named escape hatch works for preview too, never silent
    const allowed = adapter.thumbnail('ec-r109',
      { allowDirtyTopology: true })
    assert.equal(allowed.ok, true)
    assert.equal(allowed.distributionGate.skipped, true)
    fs.rmSync(path.join(tmp, 'scratch.tmp'))
    assert.equal(adapter.thumbnail('ec-r109').ok, true)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('rolling loud threshold persists in retention policy', async () => {
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertRollingLoudThreshold, null)
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertRollingLoudConsecutive, 2)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThreshold: 1 }).retention
    .quotaAlertRollingLoudThreshold, 1)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThreshold: null },
    { ...DEFAULT_BACKUP_RETENTION, quotaAlertRollingLoudThreshold: 3 })
    .retention.quotaAlertRollingLoudThreshold, null)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThreshold: -1 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudThreshold: 1.5 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudConsecutive: 0 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingLoudConsecutive: 13 }).ok, false)

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r109-loud-'))
  try {
    const historyPath = path.join(tmp, 'render-job-history.json')
    const loud = (at) => ({ at, clearedCount: 0, clearedAlertingCount: 0,
      clearedQuietCount: 0, highestClearedLevel: null,
      remainingAlertingUnreadCount: 1, highestRemainingLevel: 'warn' })
    const cleanR = (at) => ({ at, clearedCount: 1,
      clearedAlertingCount: 1, clearedQuietCount: 0,
      highestClearedLevel: 'warn', remainingAlertingUnreadCount: 0,
      highestRemainingLevel: null })
    fs.writeFileSync(path.join(tmp,
      'render-job-history.quota-alert-history.json'), JSON.stringify({
      version: 1, savedAt: 90000, readThroughAt: null, transitions: [],
      readReceipts: [loud(1000), loud(2000), loud(3000),
        loud(11000), loud(12000), loud(21000), cleanR(31000)] }))
    const h = createRenderJobHistory({ historyPath })
    // no persisted line yet: rolling trend carries no threshold
    const plain = h.backupQuotaAlertReadReceiptHistory(
      { from: 30000, to: 39999, compareWindowMs: 10000, rollingWindows: 4 })
    assert.equal(plain.rollingTrend.loudThreshold, null)
    // save the line; it persists across instances and applies by
    // default to list + export
    const saved = h.setBackupRetention(
      { quotaAlertRollingLoudThreshold: 1,
        quotaAlertRollingLoudConsecutive: 2 })
    assert.equal(saved.ok, true, JSON.stringify(saved))
    const again = createRenderJobHistory({ historyPath })
    assert.equal(again.getBackupRetention().retention
      .quotaAlertRollingLoudThreshold, 1)
    const listed = again.backupQuotaAlertReadReceiptHistory(
      { from: 30000, to: 39999, compareWindowMs: 10000, rollingWindows: 4 })
    assert.equal(listed.rollingTrend.loudThreshold, 1)
    assert.equal(listed.rollingTrend.thresholdAlert, true)
    const exported = again.backupQuotaAlertReadReceiptExport(
      { format: 'json', from: 30000, to: 39999, compareWindowMs: 10000,
        rollingWindows: 4 })
    assert.equal(exported.rollingTrend.loudThreshold, 1)
    assert.equal(JSON.parse(exported.content).rollingTrend.thresholdAlert, true)
    // explicit per-call override wins; explicit null turns it off
    const override = again.backupQuotaAlertReadReceiptHistory(
      { from: 30000, to: 39999, compareWindowMs: 10000, rollingWindows: 4,
        rollingLoudThreshold: 5 })
    assert.equal(override.rollingTrend.loudThreshold, 5)
    assert.equal(override.rollingTrend.thresholdAlert, false)
    const off = again.backupQuotaAlertReadReceiptHistory(
      { from: 30000, to: 39999, compareWindowMs: 10000, rollingWindows: 4,
        rollingLoudThreshold: null })
    assert.equal(off.rollingTrend.loudThreshold, null)
    // invalid save rejects loud, persisted line untouched
    assert.equal(again.setBackupRetention(
      { quotaAlertRollingLoudThreshold: -2 }).ok, false)
    assert.equal(createRenderJobHistory({ historyPath })
      .getBackupRetention().retention.quotaAlertRollingLoudThreshold, 1)
    // clearing via explicit null persists too
    assert.equal(again.setBackupRetention(
      { quotaAlertRollingLoudThreshold: null }).ok, true)
    assert.equal(createRenderJobHistory({ historyPath })
      .getBackupRetention().retention.quotaAlertRollingLoudThreshold, null)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('wiring: dashboard loud inputs, webui thumbnail gate, mirrors', async () => {
  assert.ok(core.includes('data-render-history-retention-rolling-loud-threshold'))
  assert.ok(core.includes('data-render-history-retention-rolling-loud-consecutive'))
  assert.ok(core.includes('quotaAlertRollingLoudThreshold'))
  assert.ok(core.includes('阈值线:保留策略'))
  assert.ok(server.includes('quotaAlertRollingLoudThreshold'))
  assert.ok(server.includes("adapter.thumbnail(String(parsed.jobId || ''), { allowDirtyTopology:"))
  assert.equal(html, htmlB)
})

console.log(`v2613 round109: ${n} passed`)
