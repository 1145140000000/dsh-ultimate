// Round 35 adversarial: durable publication and recovery proof
// (GPT R35-B01..B07). Independent byte-level fixtures are specified
// here, not generated through the coordinator.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  statSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  classifyCommitObservation, enumerateCrashPoints,
  MUTATION_INVENTORY, assertMutationFenced,
} from '../lib/commit-protocol.js'
import {
  probeDurability, durabilityClaimAllowed, filesystemName,
} from '../lib/durability-qualification.js'
import {
  parseLedgerBytes, verifyRecoveryIndependently,
  compareClassifications,
} from '../lib/recovery-verifier.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

test('B01/B05 visibility/durability/ack separated, crash points exhaustive', () => {
  const rows = enumerateCrashPoints()
  assert.equal(rows.length, 8)
  const byKey = Object.fromEntries(rows.map(r =>
    [`${r.intentDurable}/${r.bundleVisible}/${r.receiptDurable}`,
     r.classification]))
  assert.equal(byKey['true/true/true'], 'committed')
  assert.equal(byKey['true/true/false'], 'indeterminate')
  assert.equal(byKey['true/false/false'], 'quarantined')
  assert.equal(byKey['false/true/false'], 'indeterminate')
  assert.equal(byKey['false/false/true'], 'indeterminate')
  const r = classifyCommitObservation({ intentDurable: true,
    bundleVisible: true, receiptDurable: false,
    manifestMatchesBundle: true })
  assert.equal(r.visibility, 'visible')
  assert.equal(r.acknowledgment, 'unacknowledged')
  assert.equal(r.durability, 'per_environment_qualification')
  assert.equal(r.timestampsUsed, false)
  // Disagreement never resolves to newest-wins.
  assert.equal(classifyCommitObservation({ intentDurable: true,
    bundleVisible: true, receiptDurable: true,
    manifestMatchesBundle: false,
    receiptBindingsComplete: true }).classification, 'indeterminate')
  assert.equal(classifyCommitObservation({ intentDurable: true,
    bundleVisible: true, receiptDurable: true,
    manifestMatchesBundle: true,
    receiptBindingsComplete: false }).reason,
    'receipt_bindings_incomplete')
})

test('B04 fencing inventory complete, stale generation denied everywhere', () => {
  assert.ok(MUTATION_INVENTORY.length >= 13)
  for (const m of MUTATION_INVENTORY) {
    assert.equal(m.fencingRequired, true, m.mutation)
    assert.equal(assertMutationFenced(m.mutation,
      { capabilityGeneration: 1, currentGeneration: 2 }).code,
      'stale_generation_fenced', m.mutation)
    assert.equal(assertMutationFenced(m.mutation,
      { capabilityGeneration: 2, currentGeneration: 2 }).ok, true)
  }
  assert.equal(assertMutationFenced('unlisted_mutation',
    { capabilityGeneration: 1, currentGeneration: 1 }).code,
    'mutation_not_in_inventory')
})

test('B03 probe qualifies, never certifies; tmpfs never durable', () => {
  assert.equal(filesystemName(0x01021994), 'tmpfs')
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r35-probe-'))
  const p = probeDurability(dir)
  assert.equal(p.ok, true)
  assert.ok(['D0', 'D1'].includes(p.level),
    'probe alone must cap at D1, got ' + p.level)
  assert.equal(p.durableLabel, false)
  assert.equal(p.hostAttested, false)
  assert.equal(durabilityClaimAllowed(p, 'crash_durable').ok, false)
  assert.equal(durabilityClaimAllowed(p, 'power_loss_durable').ok, false)
  // Documented profile for the wrong filesystem does not upgrade.
  const wrong = probeDurability(dir, { documentedProfile: {
    filesystem: 'no-such-fs', storageAssumptionsDocumented: true } })
  assert.ok(['D0', 'D1'].includes(wrong.level))
  if (p.filesystem === 'tmpfs') {
    const upgraded = probeDurability(dir, { documentedProfile: {
      filesystem: 'tmpfs', storageAssumptionsDocumented: true },
      powerLossEvidence: { controlledPowerInterruption: true,
        rebootRecoveryValidated: true } })
    assert.equal(upgraded.level, 'D1')
    assert.equal(upgraded.durableLabel, false)
  }
  // Probe cleans up after itself.
  assert.deepEqual(readdirSync(dir), [])
})

// Independent fixture: hand-built journal bytes with own canonical
// form, not produced by the coordinator.
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
function journalLine(event, fields, seq, prev) {
  const body = { schemaVersion: 'dsh-operation-journal/1',
    ledgerType: 'operation_journal', event, ...fields,
    recordedSequence: seq, previousRecordDigest: prev }
  body.recordDigest = 'sha256:' + createHash('sha256')
    .update('DSH:OPERATION-JOURNAL:V1\n' + canon(body)).digest('hex')
  return body
}
function fixtureStore({ bundle = true, receipt = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r35-store-'))
  mkdirSync(join(root, 'ledgers'), { recursive: true })
  mkdirSync(join(root, 'productions'), { recursive: true })
  const bindingDigest = 'abcdef0123456789' + 'f'.repeat(48)
  const intent = journalLine('commit_intent',
    { operationId: 'op-x', bindingDigest }, 1, null)
  const lines = [intent]
  if (receipt) {
    lines.push(journalLine('commit_receipt',
      { operationId: 'op-x', bindingDigest }, 2, intent.recordDigest))
  }
  writeFileSync(join(root, 'ledgers', 'operation-journal.jsonl'),
    lines.map(l => JSON.stringify(l)).join('\n') + '\n')
  if (bundle) {
    mkdirSync(join(root, 'productions',
      `production-${bindingDigest.slice(0, 16)}`))
  }
  return root
}

test('B02/B07 independent verifier: own semantics, read-only, hard disagreement', () => {
  const root = fixtureStore()
  const journalPath = join(root, 'ledgers', 'operation-journal.jsonl')
  const before = readFileSync(journalPath)
  const mtime = statSync(journalPath).mtimeMs
  const report = verifyRecoveryIndependently(root)
  assert.equal(report.readOnly, true)
  assert.equal(report.hostAttested, false)
  assert.equal(report.operations[0].classification, 'committed')
  assert.deepEqual(readFileSync(journalPath), before)
  assert.equal(statSync(journalPath).mtimeMs, mtime)
  // Published without receipt -> indeterminate, independently.
  const noReceipt = verifyRecoveryIndependently(
    fixtureStore({ receipt: false }))
  assert.equal(noReceipt.operations[0].classification, 'indeterminate')
  // Disagreement is a hard failure.
  const cmp = compareClassifications(
    [{ operationId: 'op-x', classification: 'quarantined' }], report)
  assert.equal(cmp.ok, false)
  assert.equal(cmp.hardFailure, true)
  assert.equal(compareClassifications(
    [{ operationId: 'op-x', classification: 'committed' }],
    report).ok, true)
  // Verifier must not import coordinator classification code.
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)),
    '..', 'lib', 'recovery-verifier.js'), 'utf8')
  assert.ok(!src.includes("from './operation-lifecycle.js'"))
  assert.ok(!src.includes("from './evidence-envelope.js'"))
})

test('B06 torn tail fail-closed, bytes preserved, never repaired', () => {
  const good = JSON.stringify({ a: 1 }) + '\n'
  const torn = parseLedgerBytes(Buffer.from(good + '{"a":2'))
  assert.equal(torn.ok, false)
  assert.equal(torn.code, 'ledger_torn_tail')
  assert.equal(torn.records.length, 1)
  assert.equal(torn.originalBytesPreserved, true)
  const corrupt = parseLedgerBytes(Buffer.from('not json\n' + good))
  assert.equal(corrupt.code, 'ledger_corrupt_line')
  const unterminated = parseLedgerBytes(Buffer.from(good.slice(0, -1)))
  assert.equal(unterminated.code, 'ledger_unterminated_tail')
  // Tampered journal record breaks independent chain verification.
  const root = fixtureStore()
  const p = join(root, 'ledgers', 'operation-journal.jsonl')
  const tampered = readFileSync(p, 'utf8')
    .replace('commit_intent', 'commit_receipt')
  writeFileSync(p, tampered)
  const report = verifyRecoveryIndependently(root)
  assert.equal(report.ledgerClean, false)
  assert.equal(report.operations[0].classification, 'indeterminate')
  assert.equal(readFileSync(p, 'utf8'), tampered,
    'verifier must not repair the ledger')
})

test('tool layer exposes Round 35 operations, derived claims rejected', () => {
  assert.equal(evidenceGateAction({ operation: 'commit_crash_points' })
    .crashPoints.length, 8)
  assert.ok(evidenceGateAction({ operation: 'fencing_inventory' })
    .mutations.length >= 13)
  const root = fixtureStore()
  const v = evidenceGateAction({ operation: 'recovery_verify_independent',
    lifecycleInput: { root } })
  assert.equal(v.operations[0].classification, 'committed')
  assert.equal(evidenceGateAction({ operation: 'commit_classify',
    classification: 'committed' }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(existsSync(join(root, 'ledgers',
    'operation-journal.jsonl')), true)
})
