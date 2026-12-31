// Round 45 durability + adversarial failure recovery (GPT
// RB-45-01..09): durable spec first, independent raw-byte replay
// verifier, real SIGKILL crash boundaries, recovery idempotence,
// hostile durable-state mutation, historical monotonicity.
// SIGKILL proves process-termination recovery only, never
// power-loss durability. Recovery must not manufacture history.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  appendFileSync, copyFileSync, existsSync, linkSync, mkdirSync,
  mkdtempSync, readFileSync, readdirSync, renameSync, rmSync,
  symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  DURABLE_TRANSITIONS, CRASH_MATRIX, LEDGER_MATRIX, RECOVERY_MATRIX,
  classifyDurableObservation, evaluateCrashCampaign,
  checkHistoricalMonotonicity, enumerateRecoveryTransitions,
  filesystemDurabilityProfile, checkDurableClaim, buildDurableAssurance,
} from '../lib/durable-recovery.js'
import {
  verifyDurableReplay, compareReplayClassifications, REPLAY_LIMITS,
} from '../lib/durable-replay-verifier.js'
import {
  createOperationLifecycle, recoverOperationStore, snapshotSideEffects,
} from '../lib/operation-lifecycle.js'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'

const libDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
const NOW = 1798587600000
const shaBuf = b => createHash('sha256').update(b).digest('hex')
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const jdigest = v => 'sha256:' + createHash('sha256')
  .update('DSH:OPERATION-JOURNAL:V1\n' + canon(v)).digest('hex')
const plain = (d, v) => createHash('sha256')
  .update(d + '\n' + JSON.stringify(v)).digest('hex')

// Hand-built byte-level corpus (RB-45-07): fixtures are constructed
// here from the protocol description, not emitted by the coordinator.
function handStore({ receipt = true, bundle = true, intent = true,
  tamperOutput = false, extraFile = false, duplicateIntent = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r45-hand-'))
  mkdirSync(join(root, 'ledgers'), { recursive: true })
  mkdirSync(join(root, 'productions'), { recursive: true })
  const output = Buffer.from('AUTHORIZED-OUTPUT-BYTES')
  const outputDigest = shaBuf(output)
  const packetDigest = 'a'.repeat(64), bindingDigest = 'b'.repeat(64)
  const identity = plain('DSH-PRODUCTION-V1',
    { packetDigest, bindingDigest, outputDigest })
  const events = []
  const push = (event, fields) => {
    const body = { schemaVersion: 'dsh-operation-journal/1',
      ledgerType: 'operation_journal', event, operationId: 'op-hand',
      ...fields, recordedSequence: events.length + 1,
      previousRecordDigest: events.length
        ? events[events.length - 1].recordDigest : null }
    body.recordDigest = jdigest(body)
    events.push(body)
  }
  push('ownership_acquired', { artifactDigests: ['sha256:x'],
    generation: 1, recordedAt: NOW })
  push('authorization_bound', { authorizationDigest: 'sha256:auth',
    recordedAt: NOW })
  if (intent) {
    push('commit_intent', { identity, outputDigest, packetDigest,
      bindingDigest, recordedAt: NOW })
    if (duplicateIntent) push('commit_intent', { identity, outputDigest,
      packetDigest, bindingDigest, recordedAt: NOW })
  }
  if (receipt) push('commit_receipt', { identity, recordedAt: NOW })
  writeFileSync(join(root, 'ledgers', 'operation-journal.jsonl'),
    events.map(e => JSON.stringify(e)).join('\n') + '\n')
  writeFileSync(join(root, 'ledgers', 'pending-operation.jsonl'),
    JSON.stringify({ operationId: 'op-hand' }) + '\n')
  writeFileSync(join(root, 'ledgers', 'operation-state.jsonl'), '')
  if (bundle) {
    const dir = join(root, 'productions',
      `production-${bindingDigest.slice(0, 16)}`)
    mkdirSync(dir)
    writeFileSync(join(dir, 'output.bin'),
      tamperOutput ? Buffer.from('SUBSTITUTED-BYTES') : output)
    const manifest = { schemaVersion: 1, identity, packetDigest,
      bindingDigest, outputRef: 'output.bin', outputDigest,
      evidenceGrade: 'artifact_verified',
      authorizationStatusAtCommit: 'valid_at_commit', segments: [],
      committedAt: NOW, trustEvidence: null }
    manifest.manifestDigest = plain('DSH-PROVENANCE-MANIFEST-V1', manifest)
    writeFileSync(join(dir, 'provenance-manifest.json'),
      JSON.stringify(manifest, null, 2))
    if (extraFile) writeFileSync(join(dir, 'evil.txt'), 'x')
  }
  return { root, identity }
}
const replayClass = (root, op = 'op-hand') =>
  verifyDurableReplay(root).operations
    .find(o => o.operationId === op)?.classification

test('RB-45-01/06 spec complete, classification table, monotonicity property', () => {
  for (const t of DURABLE_TRANSITIONS) {
    assert.ok(t.transition && t.previousDurableState &&
      t.intendedNextState && t.requiredDurableRecords.length &&
      t.synchronization.fileFsync && t.artifactIdentity &&
      t.recoveryClassification && t.permittedNextAction, t.transition)
  }
  const committed = classifyDurableObservation({ ledgerClean: true,
    decisionDurable: true, publicationVisible: true, receiptDurable: true,
    receiptBindingsComplete: true, bundleDigestMatches: true,
    identityConsistent: true })
  assert.equal(committed.classification, 'committed')
  assert.equal(committed.authorizes, false)
  // Central acceptance: visible publication, missing receipt.
  assert.equal(classifyDurableObservation({ ledgerClean: true,
    decisionDurable: true, publicationVisible: true })
    .classification, 'indeterminate')
  assert.equal(classifyDurableObservation({ ledgerClean: true,
    decisionDurable: true }).classification, 'quarantined')
  assert.equal(classifyDurableObservation({ ledgerClean: false,
    decisionDurable: true, publicationVisible: true, receiptDurable: true,
    receiptBindingsComplete: true, bundleDigestMatches: true,
    identityConsistent: true }).classification, 'indeterminate')
  // Property: no recovery transition strengthens without new
  // durable evidence; indeterminate never strengthens at all.
  for (const row of enumerateRecoveryTransitions()) {
    const strength = { rejected: 0, indeterminate: 1, quarantined: 2,
      committed: 3 }
    if (strength[row.to] > strength[row.from]) assert.equal(row.permitted, false)
  }
  assert.equal(checkHistoricalMonotonicity([
    { from: 'indeterminate', to: 'committed', newDurableEvidence: true },
  ]).ok, false)
  assert.equal(checkHistoricalMonotonicity([
    { from: 'quarantined', to: 'quarantined', authorityBefore: 1,
      authorityAfter: 2 },
  ]).ok, false)
  assert.equal(checkDurableClaim('crash-safe and power-loss safe').ok, false)
  assert.equal(checkDurableClaim('process-kill recovery qualified').ok, true)
})

test('RB-45-02/07 independent replay over hand-built corpus, read-only', () => {
  assert.equal(replayClass(handStore().root), 'committed')
  assert.equal(replayClass(handStore({ receipt: false }).root), 'indeterminate')
  assert.equal(replayClass(handStore({ bundle: false }).root), 'indeterminate')
  assert.equal(replayClass(handStore({ receipt: false, bundle: false }).root),
    'quarantined')
  assert.equal(replayClass(handStore({ intent: false }).root), 'indeterminate')
  assert.equal(replayClass(handStore({ tamperOutput: true }).root), 'rejected')
  assert.equal(replayClass(handStore({ extraFile: true }).root), 'rejected')
  assert.equal(replayClass(handStore({ duplicateIntent: true }).root), 'rejected')
  // Torn tail: valid prefix reported, history incomplete, bytes kept.
  const torn = handStore()
  const journal = join(torn.root, 'ledgers', 'operation-journal.jsonl')
  appendFileSync(journal, '{"schemaVersion":"dsh-operation-journ')
  const before = snapshotSideEffects(torn.root)
  const report = verifyDurableReplay(torn.root)
  assert.equal(report.operations[0].classification, 'indeterminate')
  assert.equal(report.ledgerClean, false)
  assert.deepEqual(snapshotSideEffects(torn.root).entries, before.entries)
  // Independence: verifier imports no production classification code.
  const src = readFileSync(join(libDir, 'durable-replay-verifier.js'), 'utf8')
  for (const banned of ['operation-lifecycle', 'durable-recovery',
      'production-commit', 'evidence-envelope', 'commit-protocol']) {
    assert.ok(!src.includes(`from './${banned}.js'`), banned)
  }
  // Resource limits (RB-45-09): oversized ledger fails closed.
  const big = handStore()
  const limited = verifyDurableReplay(big.root,
    { limits: { ...REPLAY_LIMITS, maxLedgerBytes: 10 } })
  assert.equal(limited.ledgerClean, false)
  assert.notEqual(limited.operations[0]?.classification, 'committed')
})

test('RB-45-05 hostile mutation between crash and recovery', () => {
  // Replace bundle output after publication, before receipt:
  // substitution must never become committed.
  const a = handStore({ receipt: false })
  assert.equal(replayClass(a.root), 'indeterminate')
  const dirA = join(a.root, 'productions',
    readdirSync(join(a.root, 'productions'))[0])
  writeFileSync(join(dirA, 'output.bin'), 'ATTACKER-BYTES')
  assert.equal(replayClass(a.root), 'rejected')
  // Forge receipt by appending a journal record with broken chain.
  const b = handStore({ receipt: false })
  appendFileSync(join(b.root, 'ledgers', 'operation-journal.jsonl'),
    JSON.stringify({ schemaVersion: 'dsh-operation-journal/1',
      event: 'commit_receipt', operationId: 'op-hand',
      identity: b.identity, recordedSequence: 99,
      previousRecordDigest: null, recordDigest: 'sha256:forged' }) + '\n')
  assert.notEqual(replayClass(b.root), 'committed')
  // Delete decision record (truncate journal to pre-intent prefix).
  const c = handStore()
  const lines = readFileSync(join(c.root, 'ledgers',
    'operation-journal.jsonl'), 'utf8').split('\n').filter(Boolean)
  writeFileSync(join(c.root, 'ledgers', 'operation-journal.jsonl'),
    lines.slice(0, 2).join('\n') + '\n')
  assert.equal(replayClass(c.root), 'indeterminate')
  // Symlink bundle + hardlink alias + replaced txn directory.
  const d = handStore()
  const prod = join(d.root, 'productions')
  const real = readdirSync(prod)[0]
  renameSync(join(prod, real), join(d.root, 'elsewhere'))
  symlinkSync(join(d.root, 'elsewhere'), join(prod, real))
  assert.equal(replayClass(d.root), 'rejected')
  const e = handStore()
  const dirE = join(e.root, 'productions',
    readdirSync(join(e.root, 'productions'))[0])
  linkSync(join(dirE, 'output.bin'), join(e.root, 'alias.bin'))
  assert.equal(replayClass(e.root), 'rejected')
  // Published then absent bundle: indeterminate, not quarantined.
  const f = handStore()
  rmSync(join(f.root, 'productions',
    readdirSync(join(f.root, 'productions'))[0]),
    { recursive: true, force: true })
  assert.equal(replayClass(f.root), 'indeterminate')
})

// Real lifecycle fixture (same shape as v420) for SIGKILL matrix.
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r45-'))
  const asset = join(root, 'asset.bin')
  writeFileSync(asset, Buffer.from('RED-FRAME-BYTES-'.repeat(64)))
  const packet = { schemaVersion: 2, planTitle: 'r45',
    rendererContract: { fps: 24 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{ assetId: 'a-red',
      assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: shaBuf(readFileSync(asset)),
      uri: `file://${asset}`, license: 'owned' }],
      excludedCandidates: [] }] }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet, [{ shotId: 'shot-1',
    assetId: 'a-red', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }],
    { now: '2026-12-30T09:50:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  return { root, asset, packet, bindingRecord: bound.bindingRecord,
    storeRoot: join(root, 'store') }
}
function childScript() {
  const lcUrl = pathToFileURL(join(libDir, 'operation-lifecycle.js')).href
  const pcUrl = pathToFileURL(join(libDir, 'packet-render-continuity.js')).href
  return `
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { createOperationLifecycle } from '${lcUrl}'
import { computePacketDigest, bindPacketSelections } from '${pcUrl}'
const [root, asset, storeRoot, boundary, marker] = process.argv.slice(2)
const NOW = ${NOW}
const hang = async () => { writeFileSync(marker, boundary);
  setInterval(() => {}, 1000); await new Promise(() => {}) }
const digest = createHash('sha256').update(readFileSync(asset)).digest('hex')
const packet = { schemaVersion: 2, planTitle: 'r45',
  rendererContract: { fps: 24 }, gateMode: 'gate',
  shotCards: [{ id: 'shot-1', assetCandidates: [{ assetId: 'a-red',
    assetClass: 'verified-non-anchor', plateDigest: null,
    contentBinding: null, contentDigest: digest,
    uri: 'file://' + asset, license: 'owned' }], excludedCandidates: [] }] }
packet.packetDigest = computePacketDigest(packet)
const bindingRecord = bindPacketSelections(packet, [{ shotId: 'shot-1',
  assetId: 'a-red', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }],
  { now: '2026-12-30T09:50:00Z' }).bindingRecord
const lc = createOperationLifecycle({ root: storeRoot })
lc.register({ operationId: 'op-1',
  artifactDigests: ['sha256:' + digest],
  evidenceDigests: ['sha256:evidence-1'],
  authorizationDigest: 'sha256:auth-1', now: NOW })
const auth = lc.authorize({ operationId: 'op-1',
  authorizationDigest: 'sha256:auth-1', now: NOW + 1 })
const staged = lc.stage({ capability: auth.capability, operationId: 'op-1',
  bindingRecord, assetsById: { 'a-red': { path: asset } }, now: NOW + 2 })
const rendered = lc.render({ capability: auth.capability,
  operationId: 'op-1', bindingRecord, staged: staged.staged,
  segmentDir: join(root, 'segments'),
  renderer: ({ stagedPath, segmentPath }) => copyFileSync(stagedPath, segmentPath),
  now: NOW + 3 })
const finalOutputPath = join(root, 'final.bin')
lc.assemble({ capability: auth.capability, operationId: 'op-1',
  bindingRecord, segmentRecords: rendered.segmentRecords,
  assembler: ({ segmentRecords }) =>
    copyFileSync(segmentRecords[0].segmentPath, finalOutputPath),
  finalOutputPath, now: NOW + 4 })
if (boundary === 'before_intent') await hang()
const args = { capability: auth.capability, operationId: 'op-1', packet,
  bindingRecord, segmentRecords: rendered.segmentRecords,
  finalOutputPath, now: NOW + 5 }
lc.prepareCommit(args)
if (boundary === 'intent_durable') await hang()
const pub = lc.publishCommit(args)
if (boundary === 'published_no_receipt') await hang()
lc.finalizeCommit({ ...args, identity: pub.identity })
writeFileSync(marker, 'committed')
`
}
async function killAt(boundary) {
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
  assert.ok(existsSync(marker), `${boundary}: ${err}`)
  if (child.exitCode === null) {
    child.kill('SIGKILL')
    await new Promise(r => child.on('exit', r))
  }
  return f
}

test('RB-45-03/04 SIGKILL at durable boundaries + recovery x3 idempotent + replay agreement', async () => {
  const cases = [
    ['before_intent', 'quarantined'],
    ['intent_durable', 'quarantined'],
    ['published_no_receipt', 'indeterminate'],
    ['committed', 'committed'],
  ]
  for (const [boundary, expected] of cases) {
    const f = await killAt(boundary)
    // Independent replay BEFORE recovery mutates anything.
    const replayBefore = verifyDurableReplay(f.storeRoot)
    const replayOp = replayBefore.operations
      .find(o => o.operationId === 'op-1')
    assert.equal(replayOp.classification, expected,
      `${boundary} replay: ${JSON.stringify(replayOp)}`)
    let digest = null
    for (let i = 0; i < 3; i++) {
      const report = recoverOperationStore(f.storeRoot,
        { now: NOW + 100 + i * 100 })
      const cls = report.classifications
        .find(c => c.operationId === 'op-1').classification
      assert.equal(cls, expected, `${boundary} recovery ${i}`)
      if (digest === null) digest = report.recoveryDigest
      assert.equal(report.recoveryDigest, digest, boundary)
      const replay = verifyDurableReplay(f.storeRoot)
      const cmp = compareReplayClassifications(report.classifications, replay)
      assert.equal(cmp.ok, true, `${boundary}: ${JSON.stringify(cmp)}`)
    }
    // Staging artifacts never became publishable via restart.
    if (boundary === 'before_intent') {
      const prod = join(f.storeRoot, 'productions')
      const published = existsSync(prod)
        ? readdirSync(prod).filter(n => n.startsWith('production-')) : []
      assert.equal(published.length, 0)
    }
  }
})

test('RB-45-03/08/09 matrices accounted, fs profile capped, assurance honest', () => {
  // Every matrix point accounted for in evaluation; missing = fail.
  const rows = CRASH_MATRIX.map(p => ({ id: p.id,
    classification: p.expected[0], replayClassification: p.expected[0] }))
  assert.equal(evaluateCrashCampaign(rows).ok, true)
  assert.equal(evaluateCrashCampaign(rows.slice(1)).ok, false)
  assert.equal(evaluateCrashCampaign(rows.map(r => r.id === 'C17'
    ? { ...r, classification: 'committed' } : r)).ok, false)
  for (const m of [LEDGER_MATRIX, RECOVERY_MATRIX]) {
    const r = m.map(p => ({ id: p.id, classification: p.expected[0] }))
    assert.equal(evaluateCrashCampaign(r, m).ok, true)
  }
  const profile = filesystemDurabilityProfile(tmpdir())
  assert.equal(profile.durabilityLevel, 'D1')
  assert.equal(profile.sigkillProvesPowerLoss, false)
  const assurance = buildDurableAssurance({
    campaign: evaluateCrashCampaign(rows),
    monotonicity: checkHistoricalMonotonicity([]), profile })
  assert.equal(assurance.authorizes, false)
  assert.equal(assurance.hashIntegrityIsAuthenticity, false)
  assert.ok(assurance.assuranceDigest.startsWith('sha256:'))
})
