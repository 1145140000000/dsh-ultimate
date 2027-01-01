import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'
import { verifySegmentProvenanceReceipt }
  from '../lib/production-commit.js'
import { createExecutionPermit } from '../lib/execution-integrity.js'
import { createOperationLifecycle } from '../lib/operation-lifecycle.js'
import { exportProductionEvidence }
  from '../lib/portable-evidence-export.js'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  rollingQuotaAlertReceiptCrossTrend } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')

function storeFixture(root) {
  const BINDING = 'abcdef0123456789' + 'f'.repeat(48)
  const PACKET = 'sha256:' + '1'.repeat(64)
  const ARTIFACT = Buffer.from('fake-video-bytes-round107')
  const OUTPUT_DIGEST = sha(ARTIFACT)
  const IDENTITY = createHash('sha256').update('DSH-PRODUCTION-V1\n' +
    JSON.stringify({ packetDigest: PACKET, bindingDigest: BINDING,
      outputDigest: OUTPUT_DIGEST })).digest('hex')
  fs.mkdirSync(path.join(root, 'ledgers'), { recursive: true })
  const prod = path.join(root, 'productions',
    `production-${BINDING.slice(0, 16)}`)
  fs.mkdirSync(prod, { recursive: true })
  for (const name of ['pending-operation', 'operation-state',
    'operation-journal']) {
    fs.writeFileSync(path.join(root, 'ledgers', `${name}.jsonl`), '')
  }
  fs.writeFileSync(path.join(root, 'ledgers', 'operation-journal.jsonl'),
    JSON.stringify({ event: 'commit_intent', operationId: 'op-107',
      bindingDigest: BINDING }) + '\n' +
    JSON.stringify({ event: 'commit_receipt', operationId: 'op-107',
      identity: IDENTITY }) + '\n')
  const manifest = { schemaVersion: 1, identity: IDENTITY,
    packetDigest: PACKET, bindingDigest: BINDING, outputRef: 'output.mp4',
    outputDigest: OUTPUT_DIGEST, segments: [], committedAt: 2000 }
  manifest.manifestDigest = createHash('sha256')
    .update('DSH-PROVENANCE-MANIFEST-V1\n' + JSON.stringify(manifest))
    .digest('hex')
  fs.writeFileSync(path.join(prod, 'provenance-manifest.json'),
    JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path.join(prod, 'output.mp4'), ARTIFACT)
  return { prod }
}

await t('portable export: distribution gate, dirty/revoked refused, attestation bound', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r107-port-'))
  try {
    const { prod } = storeFixture(root)
    const clean = exportProductionEvidence({ root })
    assert.equal(clean.ok, true, JSON.stringify(clean))
    assert.ok(clean.archiveBytes.toString('latin1')
      .includes('production/topology-attestation.json'))
    const revoked = exportProductionEvidence({ root,
      authorizationCurrentlyValid: false })
    assert.equal(revoked.ok, false)
    assert.equal(revoked.code, 'export_distribution_denied')
    assert.equal(revoked.reason, 'revoked_after_commit')
    fs.writeFileSync(path.join(prod, 'scratch.tmp'), 'x')
    const dirty = exportProductionEvidence({ root })
    assert.equal(dirty.ok, false)
    assert.equal(dirty.code, 'export_distribution_denied')
    assert.equal(dirty.reason, 'production_topology_dirty')
    assert.deepEqual(dirty.unregistered, ['scratch.tmp'])
    // caller-registered extra is honest, not residue
    const registered = exportProductionEvidence({ root,
      distributionExtraRegistered: ['scratch.tmp'] })
    assert.equal(registered.ok, true, JSON.stringify(registered))
    fs.rmSync(path.join(prod, 'scratch.tmp'))
    fs.rmSync(path.join(prod, 'output.mp4'))
    const missing = exportProductionEvidence({ root })
    assert.equal(missing.ok, false)
    assert.equal(missing.code, 'export_distribution_denied')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

const DIGEST = 'b'.repeat(64)
function lifecycleFixture(root) {
  const src = path.join(root, 'plate.bin')
  fs.writeFileSync(src, Buffer.alloc(128, 7))
  const packet = { schemaVersion: 2, planTitle: 'r107',
    rendererContract: { fps: 24 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a1', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha(fs.readFileSync(src)),
      uri: `file://${src}`, license: 'owned' }], excludedCandidates: [] }] }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a1', sourceInSec: 0, sourceOutSec: 1,
      playbackRate: 1 }], { now: '2026-12-31T00:00:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  const lc = createOperationLifecycle({ root: path.join(root, 'store') })
  const artifactDigest = 'sha256:' + bound.bindingRecord.bindings[0].contentDigest
  assert.equal(lc.register({ operationId: 'op-1',
    artifactDigests: [artifactDigest], evidenceDigests: ['sha256:e1'],
    authorizationDigest: 'sha256:auth-1', now: 1000 }).ok, true)
  const auth = lc.authorize({ operationId: 'op-1',
    authorizationDigest: 'sha256:auth-1', now: 1001 })
  const staged = lc.stage({ capability: auth.capability, operationId: 'op-1',
    bindingRecord: bound.bindingRecord,
    assetsById: { a1: { path: src } }, now: 1002 })
  assert.equal(staged.ok, true, JSON.stringify(staged))
  return { lc, auth, staged, bindingRecord: bound.bindingRecord }
}

await t('render permit sealed into segment provenance receipt; assemble verifies', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r107-rec-'))
  try {
    const { lc, auth, staged, bindingRecord } = lifecycleFixture(root)
    const permit = createExecutionPermit({ authorizationId: 'a',
      purpose: 'render', shotTableDigest: DIGEST })
    const rendered = lc.render({ capability: auth.capability,
      operationId: 'op-1', bindingRecord, staged: staged.staged,
      segmentDir: path.join(root, 'segments'),
      renderer: ({ stagedPath, segmentPath }) =>
        fs.copyFileSync(stagedPath, segmentPath),
      now: 1003, executionPermitId: permit.permit.permitId,
      expectedShotTableDigest: DIGEST })
    assert.equal(rendered.ok, true, JSON.stringify(rendered))
    const receipt = rendered.segmentProvenanceReceipt
    assert.equal(receipt.kind, 'segment-provenance-receipt')
    assert.equal(receipt.executionPermitId, permit.permit.permitId)
    assert.equal(receipt.shotTableDigest, DIGEST)
    assert.equal(receipt.segments[0].segmentProvenanceDigest,
      rendered.segmentRecords[0].segmentProvenanceDigest)
    assert.equal(verifySegmentProvenanceReceipt(receipt,
      { segmentRecords: rendered.segmentRecords,
        shotTableDigest: DIGEST }).ok, true)
    assert.equal(verifySegmentProvenanceReceipt(
      { ...receipt, shotTableDigest: 'c'.repeat(64) }).code,
      'segment_provenance_receipt_digest_mismatch')
    let assembled = 0
    const base = { capability: auth.capability, operationId: 'op-1',
      bindingRecord, segmentRecords: rendered.segmentRecords,
      assembler: ({ segmentRecords, finalOutputPath }) => {
        assembled++
        fs.copyFileSync(segmentRecords[0].segmentPath, finalOutputPath)
      },
      finalOutputPath: path.join(root, 'final.mp4'), now: 1004 }
    const noReceipt = lc.assemble({ ...base,
      requireSegmentProvenanceReceipt: true })
    assert.equal(noReceipt.code, 'segment_provenance_receipt_required')
    assert.equal(assembled, 0)
    const swapped = lc.assemble({ ...base,
      segmentRecords: rendered.segmentRecords.map(r =>
        ({ ...r, segmentOutputDigest: 'd'.repeat(64) })),
      segmentProvenanceReceipt: receipt })
    assert.equal(swapped.code,
      'segment_provenance_receipt_segments_mismatch')
    assert.equal(assembled, 0)
    const wrongTable = lc.assemble({ ...base,
      segmentProvenanceReceipt: receipt,
      expectedShotTableDigest: 'c'.repeat(64) })
    assert.equal(wrongTable.code,
      'segment_provenance_receipt_shot_table_mismatch')
    assert.equal(assembled, 0)
    const ok = lc.assemble({ ...base,
      segmentProvenanceReceipt: receipt,
      requireSegmentProvenanceReceipt: true,
      expectedShotTableDigest: DIGEST })
    assert.equal(ok.ok, true, JSON.stringify(ok))
    assert.equal(assembled, 1)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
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

await t('rolling multi-window loud trend: sequence, streak, loud sizing', async () => {
  const trend = rollingQuotaAlertReceiptCrossTrend(receipts,
    { from: 30000, to: 39999, windows: 4 })
  assert.equal(trend.ok, true, JSON.stringify(trend))
  assert.deepEqual(trend.loudSequence, [3, 2, 1, 0])
  assert.equal(trend.trend, 'improving')
  assert.equal(trend.streak, 3)
  assert.equal(trend.series[0].from, 0)
  assert.equal(trend.series[3].loudDeltaVsPrevious, -1)
  const anchored = rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 3 })
  assert.equal(anchored.series.length, 3)
  assert.equal(anchored.series[2].to, 31000)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 1 }).ok, false)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windowMs: 10000, windows: 13 }).ok, false)
  assert.equal(rollingQuotaAlertReceiptCrossTrend(receipts,
    { windows: 4 }).ok, false)
  const empty = rollingQuotaAlertReceiptCrossTrend([],
    { windowMs: 1000, windows: 4 })
  assert.equal(empty.trend, 'no-data')
  assert.deepEqual(empty.loudSequence, [])
  // export + list wiring
  const json = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 90000, from: 30000, to: 39999, rollingWindows: 4 })
  assert.deepEqual(json.rollingTrend.loudSequence, [3, 2, 1, 0])
  assert.deepEqual(JSON.parse(json.content).rollingTrend.loudSequence,
    [3, 2, 1, 0])
  const plain = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 90000 })
  assert.equal(plain.rollingTrend, null)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r107-roll-'))
  try {
    fs.writeFileSync(path.join(dir,
      'render-job-history.quota-alert-history.json'),
      JSON.stringify({ version: 1, savedAt: 1, readThroughAt: null,
        transitions: [], readReceipts: receipts }))
    const history = createRenderJobHistory(
      { historyPath: path.join(dir, 'render-job-history.json') })
    const list = history.backupQuotaAlertReadReceiptHistory(
      { from: 30000, to: 39999, rollingWindows: 4 })
    assert.deepEqual(list.rollingTrend.loudSequence, [3, 2, 1, 0])
    const bad = history.backupQuotaAlertReadReceiptHistory(
      { rollingWindows: 4 })
    assert.equal(bad.ok, false)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('wiring: dashboard rolling trend, mirrors byte-identical', async () => {
  assert.ok(core.includes('rollingTrend'))
  assert.ok(core.includes('多窗滚动趋势'))
  assert.ok(core.includes('rollingWindows'))
  assert.equal(html, htmlB)
})

console.log(`v2538 round107: ${n} passed`)
