// Round 34 adversarial: end-to-end operation isolation + crash
// recovery (GPT B34-01..06, 24 scenario families). Real child
// processes are SIGKILLed at production lifecycle boundaries against
// the real filesystem; recovery conclusions come only from durable
// evidence. No mocked fsync/rename/ledger (GPT fakes 1-10).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync,
  readFileSync, readdirSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  createOperationLifecycle, recoverOperationStore, planRecovery,
  applyRecovery, snapshotSideEffects, diffSideEffects,
  assertLifecycleCapability,
} from '../lib/operation-lifecycle.js'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'
import { verifyCommittedProduction } from '../lib/production-commit.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const libDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
const shaBuf = b => createHash('sha256').update(b).digest('hex')

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r34-'))
  const asset = join(root, 'asset.bin')
  writeFileSync(asset, Buffer.from('RED-FRAME-BYTES-'.repeat(64)))
  const packet = {
    schemaVersion: 2, planTitle: 'r34', rendererContract: { fps: 24 },
    gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a-red', assetClass: 'verified-non-anchor',
      plateDigest: null, contentBinding: null,
      contentDigest: shaBuf(readFileSync(asset)),
      uri: `file://${asset}`, license: 'owned',
    }], excludedCandidates: [] }],
  }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a-red', sourceInSec: 0,
       sourceOutSec: 1, playbackRate: 1 }],
    { now: '2026-12-30T07:40:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  return { root, asset, packet, bindingRecord: bound.bindingRecord,
    storeRoot: join(root, 'store') }
}
const NOW = 1798587600000
function honestTo(lc, f, operationId = 'op-1') {
  const artifactDigest = 'sha256:' + f.bindingRecord.bindings[0].contentDigest
  assert.equal(lc.register({ operationId, artifactDigests: [artifactDigest],
    evidenceDigests: ['sha256:evidence-1'],
    authorizationDigest: 'sha256:auth-1', now: NOW }).ok, true)
  const auth = lc.authorize({ operationId,
    authorizationDigest: 'sha256:auth-1', now: NOW + 1 })
  assert.equal(auth.ok, true, JSON.stringify(auth))
  const staged = lc.stage({ capability: auth.capability, operationId,
    bindingRecord: f.bindingRecord,
    assetsById: { 'a-red': { path: f.asset } }, now: NOW + 2 })
  assert.equal(staged.ok, true, JSON.stringify(staged))
  const rendered = lc.render({ capability: auth.capability, operationId,
    bindingRecord: f.bindingRecord, staged: staged.staged,
    segmentDir: join(f.root, 'segments'),
    renderer: ({ stagedPath, segmentPath }) =>
      copyFileSync(stagedPath, segmentPath),
    now: NOW + 3 })
  assert.equal(rendered.ok, true, JSON.stringify(rendered))
  const finalOutputPath = join(f.root, 'final.bin')
  const assembled = lc.assemble({ capability: auth.capability, operationId,
    bindingRecord: f.bindingRecord,
    segmentRecords: rendered.segmentRecords,
    assembler: ({ segmentRecords }) =>
      copyFileSync(segmentRecords[0].segmentPath, finalOutputPath),
    finalOutputPath, now: NOW + 4 })
  assert.equal(assembled.ok, true, JSON.stringify(assembled))
  return { auth, staged, rendered, finalOutputPath, artifactDigest }
}

// Child driver: runs production lifecycle steps, writes a marker at
// the requested boundary, then hangs so the parent can SIGKILL it.
function childScript() {
  const lcUrl = pathToFileURL(join(libDir, 'operation-lifecycle.js')).href
  const pcUrl = pathToFileURL(join(libDir, 'packet-render-continuity.js')).href
  const commitUrl = pathToFileURL(join(libDir, 'production-commit.js')).href
  return `
import { copyFileSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { createOperationLifecycle, planRecovery, assertLifecycleCapability }
  from '${lcUrl}'
import { computePacketDigest, bindPacketSelections } from '${pcUrl}'
import { resolveStagedHandle } from '${commitUrl}'
const [root, asset, storeRoot, boundary, marker] = process.argv.slice(2)
const NOW = ${NOW}
const hang = () => { writeFileSync(marker, boundary); setInterval(() => {}, 1000) }
if (boundary === 'present_stale') {
  const stale = JSON.parse(readFileSync(marker, 'utf8'))
  const cap = assertLifecycleCapability(stale.capability, { operationId: 'op-1' })
  const handle = resolveStagedHandle(stale.handle)
  writeFileSync(marker + '.result', JSON.stringify({ cap, handle }))
  process.exit(0)
}
if (boundary === 'plan_recovery') {
  planRecovery(storeRoot, { now: NOW + 100 })
  hang(); await new Promise(() => {})
}
const digest = createHash('sha256').update(readFileSync(asset)).digest('hex')
const packet = { schemaVersion: 2, planTitle: 'r34',
  rendererContract: { fps: 24 }, gateMode: 'gate',
  shotCards: [{ id: 'shot-1', assetCandidates: [{ assetId: 'a-red',
    assetClass: 'verified-non-anchor', plateDigest: null,
    contentBinding: null, contentDigest: digest,
    uri: 'file://' + asset, license: 'owned' }], excludedCandidates: [] }] }
packet.packetDigest = computePacketDigest(packet)
const bound = bindPacketSelections(packet, [{ shotId: 'shot-1',
  assetId: 'a-red', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }],
  { now: '2026-12-30T07:40:00Z' })
const bindingRecord = bound.bindingRecord
const lc = createOperationLifecycle({ root: storeRoot })
const artifactDigest = 'sha256:' + digest
lc.register({ operationId: 'op-1', artifactDigests: [artifactDigest],
  evidenceDigests: ['sha256:evidence-1'],
  authorizationDigest: 'sha256:auth-1', now: NOW })
if (boundary === 'registered') { hang(); await new Promise(() => {}) }
const auth = lc.authorize({ operationId: 'op-1',
  authorizationDigest: 'sha256:auth-1', now: NOW + 1 })
if (boundary === 'authorized') {
  writeFileSync(marker + '.stale', JSON.stringify({
    capability: JSON.parse(JSON.stringify(auth.capability)),
    handle: 'staged://not-yet' }))
  hang(); await new Promise(() => {})
}
const staged = lc.stage({ capability: auth.capability, operationId: 'op-1',
  bindingRecord, assetsById: { 'a-red': { path: asset } }, now: NOW + 2 })
if (boundary === 'staging_finalized') {
  writeFileSync(marker + '.stale', JSON.stringify({
    capability: JSON.parse(JSON.stringify(auth.capability)),
    handle: staged.staged[0].handle }))
  hang(); await new Promise(() => {})
}
if (boundary === 'render_partial') {
  writeFileSync(join(root, 'partial.segment'), 'half-written')
  hang(); await new Promise(() => {})
}
const rendered = lc.render({ capability: auth.capability,
  operationId: 'op-1', bindingRecord, staged: staged.staged,
  segmentDir: join(root, 'segments'),
  renderer: ({ stagedPath, segmentPath }) => copyFileSync(stagedPath, segmentPath),
  now: NOW + 3 })
if (boundary === 'render_completed') { hang(); await new Promise(() => {}) }
const finalOutputPath = join(root, 'final.bin')
lc.assemble({ capability: auth.capability, operationId: 'op-1',
  bindingRecord, segmentRecords: rendered.segmentRecords,
  assembler: ({ segmentRecords }) =>
    copyFileSync(segmentRecords[0].segmentPath, finalOutputPath),
  finalOutputPath, now: NOW + 4 })
if (boundary === 'assembly_completed') { hang(); await new Promise(() => {}) }
const args = { capability: auth.capability, operationId: 'op-1', packet,
  bindingRecord, segmentRecords: rendered.segmentRecords,
  finalOutputPath, now: NOW + 5 }
const prep = lc.prepareCommit(args)
if (boundary === 'commit_intent') { hang(); await new Promise(() => {}) }
const pub = lc.publishCommit(args)
if (boundary === 'commit_published') { hang(); await new Promise(() => {}) }
lc.finalizeCommit({ ...args, identity: pub.identity })
writeFileSync(marker, 'committed')
`
}
async function killAtBoundary(boundary) {
  const f = fixture()
  const script = join(f.root, 'child.mjs')
  writeFileSync(script, childScript())
  const marker = join(f.root, 'marker')
  const child = spawn(process.execPath,
    [script, f.root, f.asset, f.storeRoot, boundary, marker],
    { stdio: ['ignore', 'pipe', 'pipe'] })
  let err = ''
  child.stderr.on('data', d => { err += d })
  const deadline = Date.now() + 20000
  while (!existsSync(marker) && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 50))
  }
  assert.ok(existsSync(marker), `child never reached ${boundary}: ${err}`)
  child.kill('SIGKILL')
  await new Promise(r => child.on('exit', r))
  return { f, marker, script }
}
const classify = (report, op = 'op-1') =>
  report.classifications.find(c => c.operationId === op)?.classification

test('v420 A1-8/16 crash at every lifecycle boundary: quarantined, no resurrection, recovery idempotent', async () => {
  for (const boundary of ['registered', 'authorized', 'staging_finalized',
      'render_partial', 'render_completed', 'assembly_completed',
      'commit_intent']) {
    const { f } = await killAtBoundary(boundary)
    const before = snapshotSideEffects(f.storeRoot)
    const report = recoverOperationStore(f.storeRoot, { now: NOW + 100 })
    // Crash after registration: no authority existed, stays
    // registered (GPT case 1); every later boundary quarantines.
    const expected = boundary === 'registered' ? 'registered' : 'quarantined'
    assert.equal(classify(report), expected, boundary)
    const after = snapshotSideEffects(f.storeRoot)
    const diff = diffSideEffects(before, after)
    // Recovery writes audit (+recovery quarantine) only: zero new
    // production effects (GPT section 8 equation).
    assert.equal(diff.production.created, 0, boundary)
    assert.equal(diff.production.modified, 0, boundary)
    assert.equal(diff.production.deleted, 0, boundary)
    const again = recoverOperationStore(f.storeRoot, { now: NOW + 200 })
    assert.equal(classify(again), expected, boundary)
    assert.equal(again.recoveryDigest, report.recoveryDigest, boundary)
    if (boundary !== 'registered') {
      // No authority resurrection: quarantined op cannot re-authorize.
      const lc = createOperationLifecycle({ root: f.storeRoot })
      assert.equal(lc.authorize({ operationId: 'op-1',
        authorizationDigest: 'sha256:auth-1', now: NOW + 300 }).ok, false)
    }
  }
})

test('v420 B9-12 revocation at boundaries + recovery revocation evidence invalidates', async () => {
  for (const boundary of ['registered', 'staging_finalized',
      'render_completed', 'assembly_completed']) {
    const { f } = await killAtBoundary(boundary)
    const report = recoverOperationStore(f.storeRoot,
      { now: NOW + 100, revokedEvidenceDigests: ['sha256:evidence-1'] })
    assert.equal(classify(report), 'invalidated', boundary)
  }
  // In-process boundary gate: revocation observed before staging
  // durably invalidates and blocks the side effect.
  const f = fixture()
  let revoked = false
  const lc = createOperationLifecycle({ root: f.storeRoot,
    isRevoked: () => revoked })
  const artifactDigest = 'sha256:' + f.bindingRecord.bindings[0].contentDigest
  lc.register({ operationId: 'op-1', artifactDigests: [artifactDigest],
    evidenceDigests: ['sha256:evidence-1'], now: NOW })
  const auth = lc.authorize({ operationId: 'op-1',
    authorizationDigest: 'sha256:auth-1', now: NOW + 1 })
  revoked = true
  const staged = lc.stage({ capability: auth.capability,
    operationId: 'op-1', bindingRecord: f.bindingRecord,
    assetsById: { 'a-red': { path: f.asset } }, now: NOW + 2 })
  assert.equal(staged.ok, false)
  assert.equal(staged.code, 'revocation_observed_at_boundary')
  assert.equal(existsSync(join(f.storeRoot, 'staging')), false)
})

test('v420 C18-20 published bundle without receipt is indeterminate, never committed; honest commit verifies', async () => {
  const { f } = await killAtBoundary('commit_published')
  const report = recoverOperationStore(f.storeRoot, { now: NOW + 100 })
  assert.equal(classify(report), 'indeterminate')
  const again = recoverOperationStore(f.storeRoot, { now: NOW + 200 })
  assert.equal(classify(again), 'indeterminate')
  assert.equal(again.recoveryDigest, report.recoveryDigest)

  const g = fixture()
  const lc = createOperationLifecycle({ root: g.storeRoot })
  const h = honestTo(lc, g)
  const committed = lc.commit({ capability: h.auth.capability,
    operationId: 'op-1', packet: g.packet, bindingRecord: g.bindingRecord,
    segmentRecords: h.rendered.segmentRecords,
    finalOutputPath: h.finalOutputPath, now: NOW + 5 })
  assert.equal(committed.ok, true, JSON.stringify(committed))
  assert.equal(committed.classification, 'committed')
  const prodDir = join(g.storeRoot, 'productions',
    readdirSync(join(g.storeRoot, 'productions'))
      .find(n => n.startsWith('production-')))
  assert.equal(verifyCommittedProduction(prodDir).ok, true)
  const rec = recoverOperationStore(g.storeRoot, { now: NOW + 100 })
  assert.equal(classify(rec), 'committed')
  const rec2 = recoverOperationStore(g.storeRoot, { now: NOW + 200 })
  assert.equal(rec2.recoveryDigest, rec.recoveryDigest)
})

test('v420 D21 serialized capability + staged handle from dead process rejected in new process', async () => {
  const { f, marker, script } = await killAtBoundary('staging_finalized')
  const stale = readFileSync(marker + '.stale', 'utf8')
  // Plain-object capability in this process: rejected.
  assert.equal(assertLifecycleCapability(
    JSON.parse(stale).capability, { operationId: 'op-1' }).ok, false)
  // Fresh process presenting captured token + real staged handle.
  writeFileSync(marker, stale)
  const r = spawnSync(process.execPath,
    [script, f.root, f.asset, f.storeRoot, 'present_stale', marker],
    { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  const result = JSON.parse(readFileSync(marker + '.result', 'utf8'))
  assert.equal(result.cap.ok, false)
  assert.equal(result.handle.ok, false)
  // Capability-flow audit: lifecycle/commit modules take no authority
  // from env/argv (GPT B34-04 search list, scoped to trust boundary).
  for (const file of ['operation-lifecycle.js', 'production-commit.js',
      'operation-quarantine.js', 'pending-operation-registry.js']) {
    const src = readFileSync(join(libDir, file), 'utf8')
    assert.ok(!src.includes('process.env'), file)
    assert.ok(!src.includes('process.argv'), file)
  }
})

test('v420 D22-23 ownership: live owner blocks, recovery transfer fences stale owner', async () => {
  const f = fixture()
  const artifactDigest = 'sha256:' + f.bindingRecord.bindings[0].contentDigest
  const lc = createOperationLifecycle({ root: f.storeRoot })
  lc.register({ operationId: 'op-1', artifactDigests: [artifactDigest],
    evidenceDigests: ['sha256:evidence-1'], now: NOW })
  const auth1 = lc.authorize({ operationId: 'op-1',
    authorizationDigest: 'sha256:auth-1', now: NOW + 1 })
  assert.equal(auth1.ok, true)
  // Concurrent contender with explicit shared-ownership record still
  // cannot authorize while op-1 owns the artifact live (no stealing).
  const lc2 = createOperationLifecycle({ root: f.storeRoot })
  assert.equal(lc2.register({ operationId: 'op-2',
    artifactDigests: [artifactDigest],
    sharedOwnershipDigests: [artifactDigest],
    evidenceDigests: ['sha256:evidence-2'], now: NOW + 2 }).ok, true)
  const blocked = lc2.authorize({ operationId: 'op-2',
    authorizationDigest: 'sha256:auth-2', now: NOW + 3 })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'artifact_owned_by_live_operation')
  // Owner dies / is recovered to quarantine (terminal authority);
  // only then may op-2 authorize, at a higher fencing generation.
  const report = recoverOperationStore(f.storeRoot, { now: NOW + 100 })
  assert.equal(classify(report, 'op-1'), 'quarantined')
  const lc3 = createOperationLifecycle({ root: f.storeRoot })
  const auth2 = lc3.authorize({ operationId: 'op-2',
    authorizationDigest: 'sha256:auth-2', now: NOW + 150 })
  assert.equal(auth2.ok, true, JSON.stringify(auth2))
  assert.ok(auth2.ownershipGeneration > auth1.ownershipGeneration)
  // Stale owner capability is fenced at the mutation boundary.
  const stale = lc3.stage({ capability: auth1.capability,
    operationId: 'op-1', bindingRecord: f.bindingRecord,
    assetsById: { 'a-red': { path: f.asset } }, now: NOW + 160 })
  assert.equal(stale.ok, false)
})

test('v420 D24/B13-15 recovery-of-recovery, torn tail, duplicate replay converge', async () => {
  // Crash after recovery decision persisted, before apply.
  const { f } = await killAtBoundary('render_completed')
  const script = join(f.root, 'child.mjs')
  const marker2 = join(f.root, 'marker2')
  const child = spawn(process.execPath,
    [script, f.root, f.asset, f.storeRoot, 'plan_recovery', marker2],
    { stdio: ['ignore', 'pipe', 'pipe'] })
  const deadline = Date.now() + 20000
  while (!existsSync(marker2) && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 50))
  }
  assert.ok(existsSync(marker2))
  child.kill('SIGKILL')
  await new Promise(r => child.on('exit', r))
  const applied = applyRecovery(f.storeRoot, { now: NOW + 200 })
  assert.equal(classify(applied), 'quarantined')
  const again = applyRecovery(f.storeRoot, { now: NOW + 300 })
  assert.equal(again.recoveryDigest, applied.recoveryDigest)

  // Duplicate replay of every persisted record: no semantic change.
  const g = fixture()
  const lc = createOperationLifecycle({ root: g.storeRoot })
  honestTo(lc, g)
  for (const name of readdirSync(join(g.storeRoot, 'ledgers'))) {
    const path = join(g.storeRoot, 'ledgers', name)
    appendFileSync(path, readFileSync(path, 'utf8'))
  }
  const replayed = recoverOperationStore(g.storeRoot, { now: NOW + 100 })
  assert.equal(classify(replayed), 'quarantined')

  // Physically torn journal tail: conservative indeterminate,
  // authoritative operations not allowed, nothing truncated.
  const h = fixture()
  const lc2 = createOperationLifecycle({ root: h.storeRoot })
  honestTo(lc2, h)
  const journalPath = join(h.storeRoot, 'ledgers',
    'operation-journal.jsonl')
  appendFileSync(journalPath, '{"schemaVersion":"dsh-operation-journ')
  const torn = planRecovery(h.storeRoot, { now: NOW + 100 })
  assert.equal(torn.authoritativeOperationsAllowed, false)
  assert.equal(torn.decisions[0].classification, 'indeterminate')
  assert.ok(readFileSync(journalPath, 'utf8')
    .includes('dsh-operation-journ')) // tail preserved, not truncated
})

test('v420 tool surface: lifecycle recovery via evidence gate, caller classification rejected', () => {
  const f = fixture()
  const lc = createOperationLifecycle({ root: f.storeRoot })
  honestTo(lc, f)
  const r = evidenceGateAction({ operation: 'lifecycle_recover',
    lifecycleInput: { root: f.storeRoot, now: NOW + 100 } })
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.equal(classify(r), 'quarantined')
  assert.equal(r.hostAttested, false)
  const forged = evidenceGateAction({ operation: 'lifecycle_recover',
    classification: 'committed',
    lifecycleInput: { root: f.storeRoot, now: NOW + 200 } })
  assert.equal(forged.ok, false)
})
