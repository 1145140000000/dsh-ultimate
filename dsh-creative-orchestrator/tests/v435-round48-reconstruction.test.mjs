import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  reconstructTransactionState, parseJournal,
  checkReconstructionClaims, canonicalJson,
} from '../lib/recovery-reconstruction.js'
import { verifyReconstruction }
  from '../lib/recovery-reconstruction-verifier.js'

const ID = { transactionId: 'T1', operationId: 'OP1',
  artifactDigest: 'art-1' }
const ev = (sequence, type, extra = {}) => ({
  eventId: `E${sequence}`, sequence, type, transactionId: 'T1',
  artifactDigest: 'art-1', sourceId: 'journal-a', ...extra })
const FULL = { requiredClasses: ['journal', 'commit_receipt',
    'publication_observation'],
  availableClasses: ['journal', 'commit_receipt',
    'publication_observation'] }
const input = (events, extra = {}) => ({
  transactionIdentity: ID, events, observationManifest: FULL, ...extra })
const chain = () => [ev(1, 'created'), ev(2, 'prepared'),
  ev(3, 'commit_requested'), ev(4, 'committed'), ev(5, 'published')]

test('legal chain infers published; verifier agrees; no authority', () => {
  const inp = input(chain())
  const frozen = canonicalJson(inp)
  const r = reconstructTransactionState(inp)
  assert.equal(canonicalJson(inp), frozen) // no input mutation
  assert.ok(r.reconstruction.inferred
    .some(c => c.claim === 'state:published'))
  assert.equal(r.authority.stateMutationAuthorized, false)
  assert.equal(r.authority.publicationAuthorized, false)
  assert.equal(verifyReconstruction(inp, r).ok, true)
  // Determinism + reorder tolerance (RB-48-08/10).
  const shuffled = input([...chain()].reverse())
  assert.equal(reconstructTransactionState(shuffled).reportDigest,
    r.reportDigest)
  assert.equal(reconstructTransactionState(inp).reportDigest,
    r.reportDigest)
})

test('forged cached label ignored; gap preserved as ambiguity', () => {
  const forged = input([ev(1, 'created'), ev(2, 'prepared')],
    { cachedState: 'published' })
  const r = reconstructTransactionState(forged)
  assert.ok(!r.reconstruction.inferred
    .some(c => c.claim === 'state:published'))
  assert.ok(r.reconstruction.ambiguous
    .some(c => c.claim === 'cached_state_unproven'))
  assert.equal(verifyReconstruction(forged, r).ok, true)

  const gap = input([ev(1, 'created'), ev(2, 'prepared'),
    ev(4, 'committed')])
  const g = reconstructTransactionState(gap)
  assert.deepEqual(g.integrity.sequenceGaps, [3])
  assert.ok(g.reconstruction.observed
    .some(c => c.claim === 'event:committed'))
  assert.ok(!g.reconstruction.inferred
    .some(c => c.claim.startsWith('state:')))
  assert.equal(verifyReconstruction(gap, g).ok, true)
})

test('duplicates: identical idempotent, conflicting quarantined', () => {
  const dup = input([...chain(), ev(2, 'prepared')])
  const r = reconstructTransactionState(dup)
  assert.equal(r.integrity.duplicates.length, 1)
  assert.ok(r.reconstruction.inferred
    .some(c => c.claim === 'state:published'))
  assert.equal(verifyReconstruction(dup, r).ok, true)

  const conflict = input([ev(1, 'created'), ev(2, 'prepared'),
    { ...ev(2, 'committed') }])
  const c = reconstructTransactionState(conflict)
  assert.ok(c.reconstruction.quarantined
    .some(x => x.claim === 'identity_collision'))
  assert.ok(!c.reconstruction.inferred
    .some(x => x.claim.startsWith('state:')))
  assert.equal(verifyReconstruction(conflict, c).ok, true)
})

test('competing terminals quarantine; orphan receipt; identity binding', () => {
  const term = input([ev(1, 'created'), ev(2, 'prepared'),
    ev(3, 'commit_requested'), ev(4, 'committed'),
    ev(5, 'published'), ev(6, 'aborted')])
  const r = reconstructTransactionState(term)
  assert.ok(r.reconstruction.quarantined
    .some(c => c.claim === 'competing_terminal_states'))
  assert.equal(verifyReconstruction(term, r).ok, true)

  const orphan = input([ev(1, 'created'), ev(2, 'prepared'),
    ev(3, 'receipt_recorded', { commitEventId: 'E99' })])
  const o = reconstructTransactionState(orphan)
  assert.ok(o.reconstruction.ambiguous
    .some(c => c.claim === 'orphan_receipt'))

  const wrongArt = input([ev(1, 'created'),
    ev(2, 'prepared', { artifactDigest: 'other' })])
  const w = reconstructTransactionState(wrongArt)
  assert.ok(w.reconstruction.quarantined
    .some(c => c.claim === 'artifact_digest_mismatch'))
  const wrongTx = input([ev(1, 'created'),
    ev(2, 'prepared', { transactionId: 'T2' })])
  assert.ok(reconstructTransactionState(wrongTx)
    .reconstruction.quarantined
    .some(c => c.claim === 'transaction_identity_mismatch'))
})

test('torn tail vs middle corruption; crash boundaries', () => {
  const lines = chain().map(e => JSON.stringify(e))
  const torn = lines.join('\n') + '\n{"eventId":"E6","sequ'
  const p = parseJournal(torn)
  assert.equal(p.records.length, 5)
  assert.ok(p.tornTail)
  const r = reconstructTransactionState(
    { transactionIdentity: ID, journalText: torn,
      observationManifest: FULL })
  assert.ok(r.reconstruction.ambiguous
    .some(c => c.claim === 'torn_tail_unresolved'))

  const middle = [lines[0], '{"broken"', lines[1]].join('\n') + '\n'
  const m = parseJournal(middle)
  assert.ok(m.middleCorruption?.validAfterCorruption)
  const mr = reconstructTransactionState(
    { transactionIdentity: ID, journalText: middle,
      observationManifest: FULL })
  assert.ok(mr.reconstruction.quarantined
    .some(c => c.claim === 'journal_middle_corruption'))

  // Interruption before/during/after every record write:
  // prefix reconstruction never fabricates a terminal state.
  for (let cut = 0; cut <= lines.length; cut++) {
    for (const partial of [false, true]) {
      const text = lines.slice(0, cut).join('\n')
        + (cut ? '\n' : '')
        + (partial && cut < lines.length
          ? lines[cut].slice(0, 10) : '')
      const rep = reconstructTransactionState(
        { transactionIdentity: ID, journalText: text,
          observationManifest: FULL })
      const inferred = rep.reconstruction.inferred
        .find(c => c.claim.startsWith('state:'))
      if (cut < 5) {
        assert.notEqual(inferred?.claim, 'state:published')
      }
      assert.equal(rep.authority.recoveryExecutionAuthorized, false)
    }
  }
})

test('clock skew, partial observations, malformed, unknown type', () => {
  const skew = input([ev(1, 'created', { timestamp: 100 }),
    ev(2, 'prepared', { timestamp: 50 }),
    ev(3, 'commit_requested', { timestamp: 80 })])
  const r = reconstructTransactionState(skew)
  assert.equal(r.integrity.timestampAnomalies.length, 1)
  assert.ok(r.reconstruction.inferred
    .some(c => c.claim === 'state:commit_requested'))

  const partial = { transactionIdentity: ID, events: chain(),
    observationManifest: {
      requiredClasses: ['journal', 'commit_receipt',
        'publication_observation'],
      availableClasses: ['journal'],
      observations: [
        { claim: 'event:published', sourceId: 'fs-obs',
          scope: 'artifact', status: 'unavailable' },
        { claim: 'event:created', sourceId: 'journal-a',
          scope: 'transaction', status: 'observed' }] } }
  const pr = reconstructTransactionState(partial)
  assert.deepEqual(pr.evidenceCoverage.missing,
    ['commit_receipt', 'publication_observation'])
  assert.equal(pr.observationComparison.unavailable.length, 1)
  assert.equal(pr.observationComparison.matched.length, 1)
  assert.equal(verifyReconstruction(partial, pr).ok, true)

  const bad = input([ev(1, 'created'),
    { eventId: 'EX', sequence: -1, type: 'prepared',
      transactionId: 'T1' },
    ev(2, 'teleported')])
  const br = reconstructTransactionState(bad)
  assert.ok(br.reconstruction.quarantined
    .some(c => c.claim === 'malformed_evidence'))
  assert.ok(br.reconstruction.ambiguous
    .some(c => c.claim === 'unsupported_event_type'))
})

test('forbidden claims and tampered report rejected; verifier independent', () => {
  const inp = input(chain())
  const r = reconstructTransactionState(inp)
  assert.equal(checkReconstructionClaims(r).ok, true)
  assert.equal(checkReconstructionClaims(
    { transaction_recovered: true }).ok, false)
  assert.equal(checkReconstructionClaims(
    { nested: { host_attested: true } }).ok, false)
  const tampered = { ...r, authority: { ...r.authority,
    publicationAuthorized: true } }
  assert.equal(verifyReconstruction(inp, tampered).ok, false)
  const forgedState = input([ev(1, 'created')])
  const fr = reconstructTransactionState(forgedState)
  const lying = { ...fr, reconstruction: { ...fr.reconstruction,
    inferred: [{ kind: 'inferred', claim: 'state:published',
      evidenceIds: ['E1'], rule: 'forged' }] } }
  assert.equal(verifyReconstruction(forgedState, lying).ok, false)

  const here = dirname(fileURLToPath(import.meta.url))
  const verifierSrc = readFileSync(join(here, '..', 'lib',
    'recovery-reconstruction-verifier.js'), 'utf8')
  assert.ok(!verifierSrc.includes("from './recovery-reconstruction"))
  const prodSrc = readFileSync(join(here, '..', 'lib',
    'recovery-reconstruction.js'), 'utf8')
  assert.ok(!/node:fs|fetch\(|Date\.now|Math\.random/.test(prodSrc))
})
