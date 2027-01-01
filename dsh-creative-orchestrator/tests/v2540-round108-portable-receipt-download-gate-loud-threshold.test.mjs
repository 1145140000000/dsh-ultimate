import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { summarizeSegmentProvenanceReceipt }
  from '../lib/production-commit.js'
import { exportProductionEvidence }
  from '../lib/portable-evidence-export.js'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { formatQuotaAlertReadReceiptExport,
  rollingQuotaAlertReceiptCrossTrend } from '../lib/render-job-history.js'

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
  const ARTIFACT = Buffer.from('fake-video-bytes-round108')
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
    JSON.stringify({ event: 'commit_intent', operationId: 'op-108',
      bindingDigest: BINDING }) + '\n' +
    JSON.stringify({ event: 'commit_receipt', operationId: 'op-108',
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
const receipt = () => summarizeSegmentProvenanceReceipt(SEGMENTS,
  { operationId: 'op-108', shotTableDigest: DIGEST,
    executionPermitId: 'permit-108' })

await t('portable export binds segment provenance receipt entry', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r108-port-'))
  try {
    const { prod } = storeFixture(root)
    // required but absent: loud, no bundle
    const missing = exportProductionEvidence({ root,
      requireSegmentProvenanceReceipt: true })
    assert.equal(missing.ok, false)
    assert.equal(missing.code,
      'export_segment_provenance_receipt_required')
    // caller-supplied verified receipt binds entry + snapshot digest
    const clean = exportProductionEvidence({ root,
      segmentProvenanceReceipt: receipt(),
      requireSegmentProvenanceReceipt: true })
    assert.equal(clean.ok, true, JSON.stringify(clean))
    const text = clean.archiveBytes.toString('latin1')
    assert.ok(text.includes('production/segment-provenance-receipt.json'))
    assert.ok(text.includes(receipt().receiptDigest))
    // tampered receipt refused by name
    const tampered = exportProductionEvidence({ root,
      segmentProvenanceReceipt: { ...receipt(),
        shotTableDigest: 'c'.repeat(64) } })
    assert.equal(tampered.ok, false)
    assert.equal(tampered.code,
      'export_segment_provenance_receipt_invalid')
    // receipt for another operation refused
    const wrongOp = exportProductionEvidence({ root,
      segmentProvenanceReceipt: summarizeSegmentProvenanceReceipt(
        SEGMENTS, { operationId: 'op-other',
          shotTableDigest: DIGEST, executionPermitId: 'p' }) })
    assert.equal(wrongOp.ok, false)
    assert.equal(wrongOp.reason,
      'segment_provenance_receipt_operation_mismatch')
    // receipt segments swapped vs manifest refused
    const swapped = exportProductionEvidence({ root,
      segmentProvenanceReceipt: summarizeSegmentProvenanceReceipt(
        [{ ...SEGMENTS[0], segmentOutputDigest: '9'.repeat(64) }],
        { operationId: 'op-108', shotTableDigest: DIGEST,
          executionPermitId: 'permit-108' }) })
    assert.equal(swapped.ok, false)
    assert.equal(swapped.reason,
      'segment_provenance_receipt_segments_mismatch')
    // on-disk receipt file is registered (not dirty) and auto-bound
    fs.writeFileSync(path.join(prod, 'segment-provenance-receipt.json'),
      JSON.stringify(receipt(), null, 2))
    const onDisk = exportProductionEvidence({ root,
      requireSegmentProvenanceReceipt: true })
    assert.equal(onDisk.ok, true, JSON.stringify(onDisk))
    assert.ok(onDisk.archiveBytes.toString('latin1')
      .includes('production/segment-provenance-receipt.json'))
    // malformed on-disk receipt loud, never silently skipped
    fs.writeFileSync(path.join(prod, 'segment-provenance-receipt.json'),
      '{not json')
    const malformed = exportProductionEvidence({ root })
    assert.equal(malformed.ok, false)
    assert.equal(malformed.code,
      'export_segment_provenance_receipt_malformed')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

await t('render-job download passes distribution topology gate', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r108-dl-'))
  try {
    const artifact = path.join(tmp, 'output.mp4')
    fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
    const jobs = {
      capabilities: () => ({ available: true }),
      submit: () => ({ ok: true, jobId: 'ec-r108', state: 'QUEUED' }),
      getStatus: (jobId) => ({ ok: true, jobId, state: 'SUCCEEDED',
        result: { artifactPath: artifact, format: 'mp4' } }),
      getResult: () => ({ ok: true, state: 'SUCCEEDED' }),
      list: () => [],
    }
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobs, dataRoot: tmp })
    const clean = adapter.resultFile('ec-r108')
    assert.equal(clean.ok, true, JSON.stringify(clean))
    assert.equal(clean.distributionGate.allowed, true)
    assert.equal(clean.distributionGate.skipped, false)
    // residue in the artifact dir denies distribution by name
    fs.writeFileSync(path.join(tmp, 'scratch.tmp'), 'x')
    const dirty = adapter.resultFile('ec-r108')
    assert.equal(dirty.ok, false)
    assert.equal(dirty.code, 'result_distribution_denied')
    assert.match(dirty.error, /TOPOLOGY_UNREGISTERED_FILE scratch\.tmp/)
    assert.deepEqual(dirty.reconciliation.unregistered, ['scratch.tmp'])
    // explicit escape hatch is named, never silent
    const allowed = adapter.resultFile('ec-r108',
      { allowDirtyTopology: true })
    assert.equal(allowed.ok, true)
    assert.equal(allowed.distributionGate.skipped, true)
    fs.rmSync(path.join(tmp, 'scratch.tmp'))
    assert.equal(adapter.resultFile('ec-r108').ok, true)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

const loudReceipt = (at) => ({ at, clearedCount: 0, clearedAlertingCount: 0,
  clearedQuietCount: 0, highestClearedLevel: null,
  remainingAlertingUnreadCount: 1, highestRemainingLevel: 'warn' })
const cleanReceipt = (at) => ({ at, clearedCount: 1,
  clearedAlertingCount: 1, clearedQuietCount: 0,
  highestClearedLevel: 'warn', remainingAlertingUnreadCount: 0,
  highestRemainingLevel: null })
// windows of 10000 ending 39999: loud 3 -> 2 -> 1 -> 0
const receipts = [
  loudReceipt(1000), loudReceipt(2000), loudReceipt(3000),
  loudReceipt(11000), loudReceipt(12000),
  loudReceipt(21000),
  cleanReceipt(31000),
]

await t('rolling loud threshold line marks consecutive over-threshold', async () => {
  const trend = rollingQuotaAlertReceiptCrossTrend(receipts,
    { from: 30000, to: 39999, windows: 4, loudThreshold: 1 })
  assert.equal(trend.ok, true, JSON.stringify(trend))
  assert.deepEqual(trend.loudSequence, [3, 2, 1, 0])
  assert.equal(trend.loudThreshold, 1)
  assert.deepEqual(trend.overThresholdIndices, [0, 1])
  assert.deepEqual(trend.series.map((s) => s.overLoudThreshold),
    [true, true, false, false])
  assert.equal(trend.maxConsecutiveOverThreshold, 2)
  assert.equal(trend.thresholdAlert, true)
  assert.deepEqual(trend.thresholdAlertRuns,
    [{ startIndex: 0, endIndex: 1, length: 2, peakLoudTotal: 3 }])
  // stricter consecutive requirement: no alert, runs still honest
  const strict = rollingQuotaAlertReceiptCrossTrend(receipts,
    { from: 30000, to: 39999, windows: 4, loudThreshold: 1,
      loudConsecutive: 3 })
  assert.equal(strict.thresholdAlert, false)
  assert.deepEqual(strict.thresholdAlertRuns, [])
  assert.equal(strict.maxConsecutiveOverThreshold, 2)
  // no threshold: fields present, nothing marked
  const plain = rollingQuotaAlertReceiptCrossTrend(receipts,
    { from: 30000, to: 39999, windows: 4 })
  assert.equal(plain.loudThreshold, null)
  assert.equal(plain.thresholdAlert, false)
  assert.deepEqual(plain.overThresholdIndices, [])
  // invalid threshold / consecutive loud
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 4, loudThreshold: -1 }).ok, false)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 4, loudThreshold: 1.5 }).ok, false)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 4, loudThreshold: 1,
      loudConsecutive: 0 }).ok, false)
  // export threading
  const json = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 90000, from: 30000, to: 39999, rollingWindows: 4,
      rollingLoudThreshold: 1 })
  assert.equal(json.rollingTrend.thresholdAlert, true)
  assert.equal(JSON.parse(json.content).rollingTrend.loudThreshold, 1)
})

await t('wiring: dashboard threshold line, webui gate, mirrors identical', async () => {
  assert.ok(core.includes('loud 阈值线'))
  assert.ok(core.includes('rollingLoudThreshold'))
  assert.ok(core.includes('连续超线告警'))
  assert.ok(server.includes('allowDirtyTopology'))
  assert.ok(server.includes('result_distribution_denied'))
  assert.ok(server.includes('rollingLoudThreshold'))
  assert.equal(html, htmlB)
})

console.log(`v2540 round108: ${n} passed`)
