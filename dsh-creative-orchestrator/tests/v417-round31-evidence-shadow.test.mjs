// Round 31 adversarial: evidence envelope + shadow evaluation.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createEvidenceEnvelope, verifyEnvelope, scopeCovers,
  validateEvidenceForOperation, assertEvidenceBinding,
} from '../lib/evidence-envelope.js'
import {
  createShadowRecord, verifyShadowChain, assessShadowDivergence,
} from '../lib/shadow-evaluation.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const scope = {
  environment: 'local', subjectDigest: 'sha256:subj', corpusDigest: 'sha256:corpus',
  policyDigest: 'sha256:policy', verifierId: 'verifier-a',
  operationKinds: ['repair_authorize', 'production_commit'],
  dimensions: ['visual', 'timeline'], interval: [0, 1000],
}
const mk = (over = {}) => createEvidenceEnvelope({
  evidenceType: 'verification', subjectDigest: 'sha256:subj',
  payload: { grade: 'pass' }, parentEvidenceDigests: ['sha256:p1'],
  scope, producer: { id: 'producer-a' }, verifier: { id: 'verifier-a', version: '3' },
  issuedAt: 100, validUntil: 200, authorityClass: 'authoritative_local',
  policyDigest: 'sha256:policy', corpusDigest: 'sha256:corpus', ...over,
})
const ctx = {
  trustedNow: 150, currentSubjectDigest: 'sha256:subj',
  currentParentDigests: ['sha256:p1'], requiredPolicyDigest: 'sha256:policy',
  requiredVerifier: { id: 'verifier-a', version: '3' }, payload: { grade: 'pass' },
}
const op = { kind: 'repair_authorize', requiresAuthority: true, scope: { ...scope, dimensions: ['visual'] } }

test('v417 envelope digest closure + tamper/wildcard/host_attested rejected', () => {
  const { ok, envelope } = mk(); assert.equal(ok, true)
  assert.equal(verifyEnvelope(envelope, { payload: { grade: 'pass' } }).ok, true)
  assert.equal(verifyEnvelope({ ...envelope, validUntil: 999 }).ok, false)
  assert.equal(verifyEnvelope(envelope, { payload: { grade: 'fail' } }).code, 'evidence_digest_mismatch')
  assert.equal(mk({ scope: { ...scope, subjectDigest: '*' } }).ok, false)
  assert.equal(mk({ authorityClass: 'host_attested' }).ok, false)
  const { dimensions, ...noDims } = scope
  assert.equal(mk({ scope: noDims }).ok, false)
})

test('v417 scope coverage dimension-by-dimension, no widening', () => {
  assert.equal(scopeCovers(scope, op.scope).ok, true)
  assert.equal(scopeCovers(scope, { ...op.scope, subjectDigest: 'sha256:other' }).ok, false)
  assert.equal(scopeCovers(scope, { ...op.scope, dimensions: ['visual', 'audio'] }).ok, false)
  assert.equal(scopeCovers(scope, { ...op.scope, interval: [0, 2000] }).ok, false)
  const { corpusDigest, ...missing } = op.scope
  assert.equal(scopeCovers(scope, missing).ok, false)
})

test('v417 freshness half-open + drift + binding unforgeable, no boolean', () => {
  const { envelope } = mk()
  const r = validateEvidenceForOperation(envelope, op, ctx)
  assert.equal(r.ok, true)
  assert.equal(assertEvidenceBinding(r.binding, ctx).ok, true)
  assert.equal(assertEvidenceBinding({ bindingDigest: r.binding.bindingDigest }, ctx).ok, false)
  assert.equal(validateEvidenceForOperation(true, op, ctx).code, 'boolean_evidence_rejected')
  assert.equal(validateEvidenceForOperation(envelope, op, { ...ctx, trustedNow: 200 }).code, 'evidence_expired')
  assert.equal(validateEvidenceForOperation(envelope, op, { ...ctx, trustedNow: 99 }).code, 'evidence_future_issued')
  assert.equal(validateEvidenceForOperation(envelope, op,
    { ...ctx, requiredVerifier: { id: 'verifier-a', version: '4' } }).code, 'verifier_drift')
  assert.equal(validateEvidenceForOperation(envelope, op,
    { ...ctx, currentParentDigests: [] }).code, 'parent_chain_stale')
  const na = mk({ authorityClass: 'non_authoritative' }).envelope
  assert.equal(validateEvidenceForOperation(na, op, ctx).code,
    'non_authoritative_evidence_cannot_authorize')
})

const shadowInput = (over = {}) => ({
  packetDigest: 'sha256:packet', productionCommitId: 'c1',
  authoritativeEvidenceDigest: 'sha256:ev', authoritativeGradeDigest: 'sha256:gr',
  shadowVerifier: { id: 'shadow-v', version: '1' },
  calibrationProfileDigest: 'sha256:cal', corpusDigest: 'sha256:corpus',
  evaluatorConfigDigest: 'sha256:cfg',
  scope: { dimensions: ['visual', 'timeline'] },
  dimensions: { visual: { terminalState: 'pass' } },
  authoritative: {
    visual: { terminalState: 'pass', hardFail: false },
    timeline: { terminalState: 'fail', hardFail: true },
  },
  startedAt: 1, completedAt: 2, ...over,
})

test('v417 shadow denominator-complete, chain, authority flip breaks digest', () => {
  const r1 = createShadowRecord(shadowInput()).record
  assert.equal(r1.denominator, 2)
  assert.equal(r1.results.timeline.terminalState, 'incomplete_evaluation')
  assert.equal(r1.authorityClass, 'non_authoritative')
  const r2 = createShadowRecord(shadowInput({
    dimensions: { visual: { terminalState: 'pass' }, timeline: { terminalState: 'pass' } },
  }), r1).record
  assert.equal(r2.divergence.timeline, 'critical_shadow_missed_hard_fail')
  assert.equal(verifyShadowChain([r1, r2]).ok, true)
  assert.equal(verifyShadowChain([{ ...r1, authorityClass: 'authoritative_local' }]).ok, false)
  assert.equal(verifyShadowChain([r2, r1]).ok, false)
  const a = assessShadowDivergence([r1, r2])
  assert.equal(a.dimensions.timeline.status, 'promotion_blocked_critical')
  assert.equal(a.dimensions.visual.promotionFromShadow, 'never')
})

test('v417 tool layer rejects caller derived/host claims', () => {
  assert.equal(evidenceGateAction({ operation: 'create_envelope', authorized: true }).ok, false)
  assert.equal(evidenceGateAction({ operation: 'shadow_record', hostAttested: true }).ok, false)
  const r = evidenceGateAction({ operation: 'shadow_record', shadowInput: shadowInput() })
  assert.equal(r.ok, true)
  assert.equal(evidenceGateAction({ operation: 'nope' }).ok, false)
})
