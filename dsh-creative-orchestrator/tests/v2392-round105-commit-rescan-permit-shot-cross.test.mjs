import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { buildDirectorPlan } from '../lib/director.js'
import { shotTableFromDirectorPlan } from '../lib/artifact-topology-gate.js'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'
import { commitProduction, reverifyCommittedProductionTopology,
  scanCommittedProductionDir } from '../lib/production-commit.js'
import { createExecutionPermit, commitExecutionPermit }
  from '../lib/execution-integrity.js'
import { thinkingManifestAction } from '../lib/thinking-lifecycle.js'
import { loadThinkingManifest, saveThinkingManifest }
  from '../lib/thinking-flow.js'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  summarizeQuotaAlertReceiptCross } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')

function commitFixture(root) {
  const src = path.join(root, 'plate.bin')
  fs.writeFileSync(src, Buffer.alloc(128, 7))
  const packet = { schemaVersion: 2, planTitle: 'r105',
    rendererContract: { fps: 24 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a1', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha(fs.readFileSync(src)),
      uri: `file://${src}`, license: 'owned' }], excludedCandidates: [] }] }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a1', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }],
    { now: '2026-12-31T00:00:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  const out = path.join(root, 'final.mp4')
  fs.writeFileSync(out, Buffer.alloc(256, 3))
  const record = { shotId: 'shot-1', assetId: 'a1',
    bindingDigest: bound.bindingRecord.bindingDigest,
    consumedDigest: sha(fs.readFileSync(src)),
    segmentOutputDigest: sha(fs.readFileSync(out)),
    segmentProvenanceDigest: 'a'.repeat(64), frameCount: 24, fps: 24,
    rendererIdentity: 'test' }
  return { packet, bindingRecord: bound.bindingRecord, out, record }
}

await t('commit rescans published dir; residue/missing loud by name', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r105-commit-'))
  try {
    const f = commitFixture(root)
    const commit = commitProduction({ destRoot: path.join(root, 'dest'),
      packet: f.packet, bindingRecord: f.bindingRecord,
      segmentRecords: [f.record], finalOutputPath: f.out,
      authorize: () => ({ ok: true, generation: 1 }),
      now: '2026-12-31T00:00:00Z' })
    assert.equal(commit.ok, true, JSON.stringify(commit))
    assert.equal(commit.topologyReconciliation.scanned, true)
    assert.deepEqual(commit.topologyReconciliation.unregistered, [])
    assert.deepEqual(commit.topologyReconciliation.registered,
      ['output.mp4', 'provenance-manifest.json'])
    const clean = reverifyCommittedProductionTopology(commit.dir)
    assert.equal(clean.ok, true)
    fs.writeFileSync(path.join(commit.dir, 'scratch.tmp'), 'x')
    fs.mkdirSync(path.join(commit.dir, 'frames'))
    fs.writeFileSync(path.join(commit.dir, 'frames', 'f001.png'), 'x')
    const dirty = reverifyCommittedProductionTopology(commit.dir)
    assert.equal(dirty.ok, false)
    assert.equal(dirty.code, 'committed_topology_unregistered_file')
    assert.deepEqual(dirty.unregistered, ['frames/f001.png', 'scratch.tmp'])
    const withExtra = reverifyCommittedProductionTopology(commit.dir,
      { extraRegistered: ['scratch.tmp', 'frames/f001.png'] })
    assert.equal(withExtra.ok, true)
    fs.rmSync(path.join(commit.dir, 'output.mp4'))
    const missing = reverifyCommittedProductionTopology(commit.dir,
      { extraRegistered: ['scratch.tmp', 'frames/f001.png'] })
    assert.equal(missing.ok, false)
    assert.equal(missing.code, 'committed_topology_registered_file_missing')
    assert.deepEqual(missing.missing, ['output.mp4'])
    const scan = scanCommittedProductionDir(commit.dir, { maxFiles: 1 })
    assert.equal(scan.truncated, true)
    const unreadable = reverifyCommittedProductionTopology(
      path.join(root, 'nope'))
    assert.equal(unreadable.ok, false)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

const DIGEST = 'b'.repeat(64)
await t('permit binds shotTableDigest; commit revalidates, drift denies', async () => {
  const bad = createExecutionPermit({ authorizationId: 'a', purpose: 'render',
    shotTableDigest: 'not-a-digest' })
  assert.equal(bad.ok, false)
  assert.equal(bad.code, 'shot-table-digest-invalid')
  const issued = createExecutionPermit({ authorizationId: 'a', purpose: 'render',
    shotTableDigest: DIGEST.toUpperCase() })
  assert.equal(issued.ok, true)
  assert.equal(issued.permit.shotTableDigest, DIGEST)
  let ran = 0
  const drift = commitExecutionPermit(issued.permit.permitId, {
    expectedShotTableDigest: 'c'.repeat(64), effect: () => { ran++ } })
  assert.equal(drift.ok, false)
  assert.equal(drift.code, 'shot-table-digest-mismatch')
  assert.equal(ran, 0)
  const okCommit = commitExecutionPermit(issued.permit.permitId, {
    expectedShotTableDigest: DIGEST, effect: () => { ran++; return 'done' } })
  assert.equal(okCommit.ok, true)
  assert.equal(okCommit.result, 'done')
  assert.equal(ran, 1)
  const unbound = createExecutionPermit({ authorizationId: 'a', purpose: 'render' })
  const notBound = commitExecutionPermit(unbound.permit.permitId, {
    expectedShotTableDigest: DIGEST, effect: () => { ran++ } })
  assert.equal(notBound.ok, false)
  assert.equal(notBound.code, 'shot-table-not-bound')
  const viaVerifier = createExecutionPermit({ authorizationId: 'a',
    purpose: 'render', shotTableDigest: DIGEST })
  const verifierDrift = commitExecutionPermit(viaVerifier.permit.permitId, {
    verifyShotTable: () => ({ ok: true, digest: 'd'.repeat(64) }),
    effect: () => { ran++ } })
  assert.equal(verifierDrift.code, 'shot-table-digest-mismatch')
  assert.equal(ran, 1)
})

const plan = () => buildDirectorPlan({ topic: 'r105', goal: 'title',
  durationSec: 6, fps: 12, motionSeed: 'r105', audioPlan: { mode: 'none' } })
const policy = { enabled: true, projectIds: ['proj-r105'],
  rendererIds: ['svg-native'], maxDurationSec: 30, maxWidth: 1920,
  maxHeight: 1080, version: 1 }
const createArgs = { action: 'create', projectId: 'proj-r105',
  audioDecision: 'none', rendererId: 'svg-native', durationSec: 6, fps: 12,
  width: 640, height: 360, outputName: 'r105' }

await t('lifecycle execution-permit: approved only, digest bound, drift refuses', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r105-life-'))
  try {
    const p = plan()
    const expected = shotTableFromDirectorPlan(p).digest
    await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: p })
    const early = await thinkingManifestAction({ dir, policy },
      { action: 'execution-permit', projectId: 'proj-r105' })
    assert.equal(early.ok, false)
    assert.equal(early.code, 'not-approved')
    const a = await thinkingManifestAction({ dir, policy },
      { action: 'approve', projectId: 'proj-r105', revision: 1 })
    assert.equal(a.ok, true)
    const issued = await thinkingManifestAction({ dir, policy },
      { action: 'execution-permit', projectId: 'proj-r105', revision: 1,
        requireShotTable: true })
    assert.equal(issued.ok, true, JSON.stringify(issued))
    assert.equal(issued.shotTableDigest, expected)
    assert.equal(issued.shotTableBound, true)
    let ran = 0
    const committed = commitExecutionPermit(issued.permitId, {
      expectedShotTableDigest: expected, effect: () => { ran++ } })
    assert.equal(committed.ok, true)
    assert.equal(ran, 1)
    const loaded = await loadThinkingManifest(dir, 'proj-r105')
    const tampered = { ...loaded.manifest,
      shotTable: { ...loaded.manifest.shotTable, digest: 'f'.repeat(64) } }
    await saveThinkingManifest(dir, tampered, loaded.manifest.revision)
    const drift = await thinkingManifestAction({ dir, policy },
      { action: 'execution-permit', projectId: 'proj-r105' })
    assert.equal(drift.ok, false)
    assert.equal(drift.code, 'shot-table-drift')
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

const receipts = [
  { at: 1000, clearedCount: 1, clearedAlertingCount: 1, clearedQuietCount: 0,
    highestClearedLevel: 'warn', remainingAlertingUnreadCount: 2,
    highestRemainingLevel: 'critical' },
  { at: 2000, clearedCount: 2, clearedAlertingCount: 2, clearedQuietCount: 0,
    highestClearedLevel: 'over', remainingAlertingUnreadCount: 0,
    highestRemainingLevel: null },
  { at: 3000, clearedCount: 1, clearedAlertingCount: 0, clearedQuietCount: 1,
    highestClearedLevel: null, remainingAlertingUnreadCount: 1 },
  { at: 4000, clearedCount: 0, clearedAlertingCount: 0, clearedQuietCount: 0,
    highestClearedLevel: null, remainingAlertingUnreadCount: 1,
    highestRemainingLevel: 'warn' },
  { at: 5000, clearedCount: 0, clearedAlertingCount: 0, clearedQuietCount: 0,
    highestClearedLevel: null, remainingAlertingUnreadCount: 0 },
]

await t('receipt cross summary: matrix, totals, loud cells, export+list', async () => {
  const cross = summarizeQuotaAlertReceiptCross(receipts)
  assert.equal(cross.total, 5)
  assert.equal(cross.matrix['cleared-alerting'].critical, 1)
  assert.equal(cross.matrix['cleared-alerting'].none, 1)
  assert.equal(cross.matrix['cleared-quiet-only'].unknown, 1)
  assert.equal(cross.matrix['cleared-none'].warn, 1)
  assert.equal(cross.rowTotals['cleared-alerting'], 2)
  assert.equal(cross.columnTotals.none, 2)
  assert.equal(cross.clearedAlertingWithRemainingAlerting, 1)
  assert.equal(cross.clearedNoneWithRemainingAlerting, 1)
  const empty = summarizeQuotaAlertReceiptCross([])
  assert.equal(empty.total, 0)
  assert.equal(empty.matrix['cleared-none'].none, 0)
  const json = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 9000, clearedClasses: 'alerting' })
  assert.equal(json.crossSummary.total, 2)
  assert.equal(JSON.parse(json.content).crossSummary.total, 2)
  const csv = formatQuotaAlertReadReceiptExport(receipts, 'csv', { now: 9000 })
  assert.equal(csv.crossSummary.total, 5)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r105-rec-'))
  try {
    fs.writeFileSync(path.join(dir, 'render-job-history.quota-alert-history.json'),
      JSON.stringify({ version: 1, savedAt: 1, readThroughAt: null,
        transitions: [], readReceipts: receipts }))
    const history = createRenderJobHistory(
      { historyPath: path.join(dir, 'render-job-history.json') })
    const list = history.backupQuotaAlertReadReceiptHistory(
      { remainingLevels: 'warn+' })
    assert.equal(list.filteredCount, 2)
    assert.equal(list.crossSummary.total, 2)
    assert.equal(list.crossSummary.clearedAlertingWithRemainingAlerting, 1)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('wiring: dashboard cross summary, mirrors byte-identical', async () => {
  assert.ok(core.includes('crossSummary'))
  assert.ok(core.includes('交叉汇总'))
  assert.equal(html, htmlB)
})

console.log(`v2392 round105: ${n} passed`)
