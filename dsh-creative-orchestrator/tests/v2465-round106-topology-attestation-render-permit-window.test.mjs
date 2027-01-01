import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'
import { commitProduction, reverifyCommittedProductionTopology,
  verifyTopologyAttestation, evaluateDistribution,
  evaluateProductionDistribution } from '../lib/production-commit.js'
import { createExecutionPermit } from '../lib/execution-integrity.js'
import { createOperationLifecycle } from '../lib/operation-lifecycle.js'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  compareQuotaAlertReceiptCrossWindows } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')

function commitFixture(root) {
  const src = path.join(root, 'plate.bin')
  fs.writeFileSync(src, Buffer.alloc(128, 7))
  const packet = { schemaVersion: 2, planTitle: 'r106',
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
  return { packet, bindingRecord: bound.bindingRecord, out, record, src }
}
const commitArgs = (root, f) => ({ destRoot: path.join(root, 'dest'),
  packet: f.packet, bindingRecord: f.bindingRecord,
  segmentRecords: [f.record], finalOutputPath: f.out,
  authorize: () => ({ ok: true, generation: 1 }),
  now: '2026-12-31T00:00:00Z' })

await t('topology attestation bound at commit; dirty dir barred from distribution', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r106-topo-'))
  try {
    const f = commitFixture(root)
    const commit = commitProduction(commitArgs(root, f))
    assert.equal(commit.ok, true, JSON.stringify(commit))
    const att = commit.topologyAttestation
    assert.equal(att.kind, 'production-topology-reconciliation')
    assert.equal(att.clean, true)
    assert.equal(att.identity, commit.identity)
    assert.equal(verifyTopologyAttestation(att,
      { identity: commit.identity }).ok, true)
    const tampered = { ...att, clean: false }
    assert.equal(verifyTopologyAttestation(tampered).ok, false)
    assert.equal(evaluateDistribution({ committed: true,
      authorizationCurrentlyValid: true, topologyAttestation: att }).allowed, true)
    assert.equal(evaluateDistribution({ committed: true,
      authorizationCurrentlyValid: true,
      requireTopologyAttestation: true }).reason,
      'production_topology_attestation_missing')
    assert.equal(evaluateProductionDistribution(commit.dir,
      { authorizationCurrentlyValid: true }).allowed, true)
    // attestation files beside manifest are registered, not residue,
    // and writing them does not change the fragment digest
    fs.writeFileSync(path.join(commit.dir, 'production-attestation-v3.json'), '{}')
    const reverified = reverifyCommittedProductionTopology(commit.dir)
    assert.equal(reverified.ok, true)
    assert.deepEqual(reverified.reconciliation.attestationFiles,
      ['production-attestation-v3.json'])
    assert.equal(reverified.topologyAttestation.reconciliationDigest,
      att.reconciliationDigest)
    // residue: distribution barred, idempotent commit loud
    fs.writeFileSync(path.join(commit.dir, 'scratch.tmp'), 'x')
    const dirty = evaluateProductionDistribution(commit.dir,
      { authorizationCurrentlyValid: true })
    assert.equal(dirty.allowed, false)
    assert.equal(dirty.reason, 'production_topology_dirty')
    assert.deepEqual(dirty.unregistered, ['scratch.tmp'])
    const again = commitProduction(commitArgs(root, f))
    assert.equal(again.ok, false)
    assert.equal(again.code, 'existing_production_topology_dirty')
    fs.rmSync(path.join(commit.dir, 'scratch.tmp'))
    const cleanAgain = commitProduction(commitArgs(root, f))
    assert.equal(cleanAgain.ok, true)
    assert.equal(cleanAgain.idempotent, true)
    assert.equal(cleanAgain.topologyAttestation.clean, true)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

const DIGEST = 'b'.repeat(64)
function lifecycleFixture(root) {
  const f = commitFixture(root)
  const lc = createOperationLifecycle({ root: path.join(root, 'store') })
  const artifactDigest = 'sha256:' + f.bindingRecord.bindings[0].contentDigest
  assert.equal(lc.register({ operationId: 'op-1',
    artifactDigests: [artifactDigest], evidenceDigests: ['sha256:e1'],
    authorizationDigest: 'sha256:auth-1', now: 1000 }).ok, true)
  const auth = lc.authorize({ operationId: 'op-1',
    authorizationDigest: 'sha256:auth-1', now: 1001 })
  assert.equal(auth.ok, true, JSON.stringify(auth))
  const staged = lc.stage({ capability: auth.capability, operationId: 'op-1',
    bindingRecord: f.bindingRecord,
    assetsById: { a1: { path: f.src } }, now: 1002 })
  assert.equal(staged.ok, true, JSON.stringify(staged))
  return { f, lc, auth, staged }
}

await t('render default: shot table requires bound permit, drift denies pre-render', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r106-render-'))
  try {
    const { f, lc, auth, staged } = lifecycleFixture(root)
    let ran = 0
    const renderer = ({ stagedPath, segmentPath }) => {
      ran++; fs.copyFileSync(stagedPath, segmentPath)
    }
    const base = { capability: auth.capability, operationId: 'op-1',
      bindingRecord: f.bindingRecord, staged: staged.staged,
      segmentDir: path.join(root, 'segments'), renderer, now: 1003 }
    const noPermit = lc.render({ ...base, expectedShotTableDigest: DIGEST })
    assert.equal(noPermit.ok, false)
    assert.equal(noPermit.code, 'execution_permit_required_for_render')
    assert.equal(ran, 0)
    const wrongPermit = createExecutionPermit({ authorizationId: 'a',
      purpose: 'render', shotTableDigest: 'c'.repeat(64) })
    const drift = lc.render({ ...base,
      executionPermitId: wrongPermit.permit.permitId,
      expectedShotTableDigest: DIGEST })
    assert.equal(drift.ok, false)
    assert.equal(drift.code, 'shot-table-digest-mismatch')
    assert.equal(drift.permitDenied, true)
    assert.equal(ran, 0)
    const unboundPermit = createExecutionPermit({ authorizationId: 'a',
      purpose: 'render' })
    const unbound = lc.render({ ...base,
      executionPermitId: unboundPermit.permit.permitId,
      expectedShotTableDigest: DIGEST })
    assert.equal(unbound.code, 'shot-table-not-bound')
    assert.equal(ran, 0)
    const permit = createExecutionPermit({ authorizationId: 'a',
      purpose: 'render', shotTableDigest: DIGEST })
    const rendered = lc.render({ ...base,
      executionPermitId: permit.permit.permitId,
      expectedShotTableDigest: DIGEST })
    assert.equal(rendered.ok, true, JSON.stringify(rendered))
    assert.equal(rendered.shotTableDigest, DIGEST)
    assert.equal(rendered.permitConsumed, true)
    assert.equal(ran, 1)
    const replay = lc.render({ ...base,
      executionPermitId: permit.permit.permitId,
      expectedShotTableDigest: DIGEST })
    assert.equal(replay.ok, false)
    assert.equal(replay.code, 'permit-replay')
    assert.equal(ran, 1)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

const receipts = [
  // previous window [0, 9999]: 2 loud
  { at: 1000, clearedCount: 1, clearedAlertingCount: 1, clearedQuietCount: 0,
    highestClearedLevel: 'warn', remainingAlertingUnreadCount: 1,
    highestRemainingLevel: 'critical' },
  { at: 2000, clearedCount: 0, clearedAlertingCount: 0, clearedQuietCount: 0,
    highestClearedLevel: null, remainingAlertingUnreadCount: 1,
    highestRemainingLevel: 'warn' },
  // current window [10000, 19999]: 1 loud + 1 clean
  { at: 11000, clearedCount: 1, clearedAlertingCount: 1, clearedQuietCount: 0,
    highestClearedLevel: 'over', remainingAlertingUnreadCount: 1,
    highestRemainingLevel: 'warn' },
  { at: 12000, clearedCount: 2, clearedAlertingCount: 2, clearedQuietCount: 0,
    highestClearedLevel: 'over', remainingAlertingUnreadCount: 0,
    highestRemainingLevel: null },
]

await t('receipt window comparison: current vs previous, delta, trend, loud sizing', async () => {
  const cmp = compareQuotaAlertReceiptCrossWindows(receipts,
    { from: 10000, to: 19999 })
  assert.equal(cmp.ok, true)
  assert.equal(cmp.windowMs, 10000)
  assert.equal(cmp.current.cross.total, 2)
  assert.equal(cmp.previous.cross.total, 2)
  assert.equal(cmp.previous.from, 0)
  assert.equal(cmp.previous.to, 9999)
  assert.equal(cmp.delta.total, 0)
  assert.equal(cmp.delta.loudTotal, -1)
  assert.equal(cmp.delta.matrix['cleared-alerting'].warn, 1)
  assert.equal(cmp.delta.rowTotals['cleared-none'], -1)
  assert.equal(cmp.trend, 'improving')
  const anchored = compareQuotaAlertReceiptCrossWindows(receipts,
    { windowMs: 10000 })
  assert.equal(anchored.current.to, 12000)
  assert.equal(anchored.current.cross.total, 2)
  const lone = compareQuotaAlertReceiptCrossWindows(receipts, { from: 10000 })
  assert.equal(lone.ok, false)
  assert.match(lone.error, /compare-window-required/)
  const badWidth = compareQuotaAlertReceiptCrossWindows(receipts,
    { windowMs: 0 })
  assert.equal(badWidth.ok, false)
  const empty = compareQuotaAlertReceiptCrossWindows([], { windowMs: 1000 })
  assert.equal(empty.ok, true)
  assert.equal(empty.trend, 'no-data')
  // export auto-compares on from+to over non-time-filtered set
  const json = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 90000, from: 10000, to: 19999 })
  assert.equal(json.count, 2)
  assert.equal(json.crossWindowComparison.previous.cross.total, 2)
  assert.equal(JSON.parse(json.content)
    .crossWindowComparison.trend, 'improving')
  const csv = formatQuotaAlertReadReceiptExport(receipts, 'csv',
    { now: 90000, compareWindowMs: 10000 })
  assert.equal(csv.crossWindowComparison.current.cross.total, 2)
  const plain = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 90000 })
  assert.equal(plain.crossWindowComparison, null)
  // history list wiring
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r106-rec-'))
  try {
    fs.writeFileSync(path.join(dir, 'render-job-history.quota-alert-history.json'),
      JSON.stringify({ version: 1, savedAt: 1, readThroughAt: null,
        transitions: [], readReceipts: receipts }))
    const history = createRenderJobHistory(
      { historyPath: path.join(dir, 'render-job-history.json') })
    const list = history.backupQuotaAlertReadReceiptHistory(
      { compareWindowMs: 10000, from: 10000, to: 19999 })
    assert.equal(list.crossWindowComparison.trend, 'improving')
    const bad = history.backupQuotaAlertReadReceiptHistory({ from: 10000 })
    assert.equal(bad.ok, false)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('wiring: dashboard compare window, mirrors byte-identical', async () => {
  assert.ok(core.includes('crossWindowComparison'))
  assert.ok(core.includes('时间窗对比'))
  assert.ok(core.includes('compareWindowMs'))
  assert.equal(html, htmlB)
})

console.log(`v2465 round106: ${n} passed`)
