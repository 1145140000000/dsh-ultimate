// Round 37 adversarial: portable-evidence qualification and
// differential verification (GPT B37-01..B37-12, A01-A35 subset).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  appendFileSync, mkdtempSync, readFileSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AUTHENTICITY_LIMITATION, MUTATION_TAXONOMY, QUALIFIED_FLOORS,
  assessMutationOutcome, assertQualificationNotAuthority,
  assertScopeIsolation, buildQualificationReport, checkQualificationLanguage,
  checkResourceContract, classifyMutation, compareDifferential,
  createRegistryEvent, evaluateCampaign, freezeOracleManifest,
  qualificationAge, qualificationInvalidation, readRegistryFile,
  appendRegistryEventFile, transitionQualification,
  verifyArchiveStreaming, verifyOracleManifest, verifyRegistryChain,
} from '../lib/portable-qualification.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const base = () => ({
  bundleDigest: 'sha256:' + 'a'.repeat(64),
  claimId: 'production-integrity', profileId: 'production-integrity',
  profileVersion: 1, denominator: 7, observed: 7,
  presentEntries: ['a.json', 'b.json'], withheldEntries: [],
  disposition: 'pass', historicalTrust: 'pass',
  currentTrust: 'not_evaluated', replay: 'pass',
  originCompletenessProven: false, hostAttested: false,
  authorityUpgraded: false,
})
const scope = () => ({
  claimId: 'production-integrity', profileId: 'production-integrity',
  profileVersion: 1, verifierId: 'dsh-portable-evidence-verifier',
  verifierVersion: 1, coordinatorVersion: '3.0.115',
  corpusId: 'corpus-37-A', mutationCampaignId: 'mutation-37-A',
  maxArtifactBytes: 512 * 1024 * 1024,
  externalAnchor: 'unavailable', hostAttestation: 'unavailable',
})
const mandatory = () => ({
  differentialAgreement: true, structuralMutationsDetected: true,
  unresolvedCriticalDivergences: 0, unexplainedMismatches: 0,
  resourceBoundsRespected: true, limitationsReported: true,
  independentOracleReview: true,
})
const fullCoverage = () => Object.fromEntries(
  Object.entries(QUALIFIED_FLOORS).map(([k, n]) =>
    [k, Array.from({ length: n }, (_, i) => `${k}-${i}`)]))

test('B37-01 A01/A02/A04 differential: no voting, unknown fails, missing!=null', () => {
  const oracle = base()
  assert.equal(compareDifferential({
    coordinator: base(), portable: base(), oracle }).agreement, 'agree')
  // Diagnostic-only differences never alter disposition.
  assert.equal(compareDifferential({
    coordinator: { ...base(), timingMs: 5, explanation: 'x' },
    portable: { ...base(), timingMs: 9 }, oracle }).agreement, 'agree')
  // A01 coordinator valid, portable invalid -> hard failure.
  const a01 = compareDifferential({ coordinator: base(),
    portable: { ...base(), disposition: 'fail' }, oracle })
  assert.equal(a01.hardFailure, true)
  assert.equal(a01.majorityVoteApplied, false)
  // A02 both agree with each other, oracle disagrees -> hard failure.
  const wrong = { ...base(), denominator: 6 }
  assert.equal(compareDifferential({
    coordinator: wrong, portable: wrong, oracle }).hardFailure, true)
  // A04 unknown security-relevant field fails closed.
  assert.ok(compareDifferential({ coordinator: base(),
    portable: { ...base(), secretOverride: true }, oracle })
    .divergences.some(d => d.code === 'unknown_security_relevant_field'))
  // Missing is not null is not false.
  const missing = base(); delete missing.currentTrust
  assert.ok(compareDifferential({ coordinator: missing,
    portable: base(), oracle }).divergences
    .some(d => d.code === 'field_missing'))
  assert.equal(compareDifferential({
    coordinator: { ...base(), currentTrust: null },
    portable: base(), oracle }).hardFailure, true)
  // Authority boolean true anywhere diverges.
  assert.ok(compareDifferential({ coordinator: base(),
    portable: { ...base(), hostAttested: true }, oracle })
    .divergences.some(d =>
      d.code === 'authority_boolean_must_remain_false'))
  // Set order free, duplicates rejected.
  assert.equal(compareDifferential({
    coordinator: { ...base(), presentEntries: ['b.json', 'a.json'] },
    portable: base(), oracle }).agreement, 'agree')
  assert.equal(compareDifferential({
    coordinator: { ...base(), presentEntries: ['a.json', 'a.json'] },
    portable: base(), oracle }).hardFailure, true)
})

test('B37-02 A03 oracle independence: freeze, modification exposed', () => {
  const frozen = freezeOracleManifest({ oracleId: 'oracle-37', cases: [{
    caseId: 'case-1', rationale: 'hand-derived from profile denominator',
    expected: base(),
  }] })
  assert.equal(frozen.ok, true)
  assert.equal(verifyOracleManifest(frozen.manifest,
    frozen.manifest.oracleDigest).ok, true)
  const tampered = structuredClone(frozen.manifest)
  tampered.cases[0].expected.denominator = 1
  const v = verifyOracleManifest(tampered, frozen.manifest.oracleDigest)
  assert.equal(v.ok, false)
  assert.equal(v.auditTrailExposed, true)
  assert.equal(v.independenceInvalidatedUntilReviewed, true)
  assert.equal(freezeOracleManifest({ cases: [{
    caseId: 'x', rationale: 'r', expected: {},
    generatedBy: 'portable_verifier' }] }).code,
    'oracle_generated_by_implementation')
  assert.equal(freezeOracleManifest({ cases: [{
    caseId: 'x', expected: {} }] }).code, 'oracle_rationale_required')
})

test('B37-03/04 A05-A15 mutation taxonomy and forgery boundary', () => {
  assert.ok(MUTATION_TAXONOMY.length >= 18)
  for (const m of MUTATION_TAXONOMY) {
    assert.ok(['A', 'B', 'C'].includes(m.detectionClass), m.mutationId)
    assert.ok(m.expectedOutcome && m.externalAnchorDependency)
  }
  assert.equal(classifyMutation('fully_rehashed_consistent_forgery')
    .detectableFromBundleAlone, false)
  // A06 honest unanchored report is a limitation, not a failure.
  const honest = assessMutationOutcome({
    mutationId: 'fully_rehashed_consistent_forgery',
    reportedAs: 'unanchored' })
  assert.equal(honest.ok, true)
  assert.equal(honest.verifierFailure, false)
  assert.match(honest.authenticityLimitation,
    /cannot establish historical authenticity/)
  // Claiming detection/authentication of class C violates the boundary.
  assert.equal(assessMutationOutcome({
    mutationId: 'fully_rehashed_consistent_forgery',
    reportedAs: 'unanchored', claimedAuthenticated: true }).ok, false)
  // Mandatory class A undetected is a verifier failure.
  assert.equal(assessMutationOutcome({
    mutationId: 'artifact_substitution_no_digest_update',
    detected: false }).verifierFailure, true)
  assert.equal(assessMutationOutcome({
    mutationId: 'revocation_rollback', detected: true }).ok, true)
  assert.equal(checkQualificationLanguage(
    'tamper-proof authenticity verified').ok, false)
  assert.equal(checkQualificationLanguage(AUTHENTICITY_LIMITATION).ok, true)
})

test('B37-05/06/07 A28-A30/A35 states, floors, scope, invalidation', () => {
  const campaign = { scope: scope(), mandatory: mandatory(),
    coverage: fullCoverage() }
  const ev = evaluateCampaign(campaign)
  assert.equal(ev.state, 'qualified', JSON.stringify(ev.shortfalls))
  assert.equal(ev.weightedScore, null)
  assert.equal(ev.singleBadge, null)
  // Duplicate case ids never inflate coverage.
  const dup = evaluateCampaign({ scope: scope(), mandatory: mandatory(),
    coverage: { ...fullCoverage(),
      validBundles: Array(30).fill('same-bundle') } })
  assert.equal(dup.state, 'qualified_limited')
  // Failed mandatory case cannot be compensated by volume.
  const failed = evaluateCampaign({ scope: scope(),
    mandatory: { ...mandatory(), unresolvedCriticalDivergences: 1 },
    coverage: fullCoverage() })
  assert.equal(failed.state, 'failed')
  // State machine legality + promotion gate.
  assert.equal(transitionQualification({
    from: 'unqualified', to: 'qualified', campaign }).code,
    'qualification_transition_illegal')
  assert.equal(transitionQualification({
    from: 'in_progress', to: 'qualified', campaign }).ok, true)
  assert.equal(transitionQualification({
    from: 'revoked', to: 'in_progress' }).code,
    'qualification_transition_illegal')
  assert.equal(transitionQualification({
    from: 'unqualified', to: 'in_progress', campaign: {} }).code,
    'qualification_campaign_incomplete')
  // A35 scope isolation: other claim/profile/verifier never inherits.
  assert.equal(assertScopeIsolation(scope(), scope()).ok, true)
  for (const change of [{ claimId: 'other' },
    { profileVersion: 2 }, { verifierVersion: 2 },
    { maxArtifactBytes: 1024 }]) {
    assert.equal(assertScopeIsolation(scope(),
      { ...scope(), ...change }).code,
      'qualification_inheritance_prohibited')
  }
  // A28/A29 invalidation consequences.
  assert.equal(qualificationInvalidation(
    'verifier_security_logic_change', 'qualified').consequence, 'suspended')
  assert.equal(qualificationInvalidation(
    'policy_semantics_change', 'qualified').consequence, 'unqualified')
  assert.equal(qualificationInvalidation(
    'revocation_checkpoint_advance', 'qualified').consequence,
    'reevaluate_current_trust_only')
  // A30 age: degraded after review interval, no silent reuse.
  const aged = qualificationAge({ qualifiedAt: 0,
    evaluatedAt: 31 * 24 * 3600e3 })
  assert.equal(aged.state, 'degraded')
  assert.equal(aged.silentReuse, false)
  assert.equal(qualificationAge({ qualifiedAt: 1000,
    evaluatedAt: 500 }).code, 'clock_rollback')
})

test('B37-08 A27/A31 append-only registry, torn tail, revocation', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r37-reg-'))
  const path = join(dir, 'registry.jsonl')
  const ev = (eventType, state, ts) => ({
    eventType, qualificationId: 'qual-37-1', claimId: 'production-integrity',
    scopeKey: 'sha256:' + 'b'.repeat(64), verifierId: 'v1',
    policyDigest: 'sha256:' + 'c'.repeat(64),
    profileDigest: 'sha256:' + 'd'.repeat(64),
    state, reason: 'round37 test', timestamp: ts,
    evidenceReferences: [],
  })
  assert.equal(appendRegistryEventFile(path,
    ev('qualification_started', 'in_progress', 1000)).ok, true)
  assert.equal(appendRegistryEventFile(path,
    ev('qualification_promoted', 'qualified_limited', 2000)).ok, true)
  assert.equal(appendRegistryEventFile(path,
    ev('qualification_revoked', 'revoked', 3000)).ok, true)
  const read = readRegistryFile(path)
  assert.equal(read.ok, true)
  assert.equal(read.events.length, 3)
  // A31 historical promotion preserved, current status revoked.
  assert.equal(read.events[1].state, 'qualified_limited')
  assert.equal(read.currentStatus['qual-37-1'], 'revoked')
  assert.equal(verifyRegistryChain(read.events).externallyTamperProof, false)
  // Identity reuse for a new start is refused at chain verification.
  const reuse = createRegistryEvent(
    ev('qualification_started', 'in_progress', 4000), read.events.at(-1))
  assert.equal(verifyRegistryChain([...read.events, reuse.event]).code,
    'registry_qualification_identity_reused')
  // A27 interrupted write: torn tail reported, history not rewritten.
  const before = readFileSync(path, 'utf8')
  appendFileSync(path, '{"partial":')
  const torn = readRegistryFile(path)
  assert.equal(torn.ok, true)
  assert.equal(torn.tornTail, true)
  assert.equal(torn.events.length, 3)
  assert.equal(readFileSync(path, 'utf8'), before + '{"partial":')
  // Tampered history fails closed.
  const lines = before.trim().split('\n')
  const first = JSON.parse(lines[0]); first.reason = 'rewritten'
  writeFileSync(path, [JSON.stringify(first), ...lines.slice(1)].join('\n') + '\n')
  assert.equal(readRegistryFile(path).ok, false)
})

function craftArchive(records) {
  const magic = Buffer.from('DSH-PORTABLE-EVIDENCE\n')
  const total = records.reduce((s, r) => s + r.bytes.length, 0)
  const head = Buffer.alloc(magic.length + 16)
  magic.copy(head, 0)
  head.writeUInt32BE(1, magic.length)
  head.writeUInt32BE(records.length, magic.length + 4)
  head.writeBigUInt64BE(BigInt(total), magic.length + 8)
  const parts = [head]
  for (const r of records) {
    const pb = Buffer.from(r.path, 'utf8')
    const h = Buffer.alloc(3 + pb.length + 8 + 32)
    h[0] = 0; h.writeUInt16BE(pb.length, 1); pb.copy(h, 3)
    h.writeBigUInt64BE(BigInt(r.bytes.length), 3 + pb.length)
    createHash('sha256').update('DSH:EVIDENCE:ENTRY:v1\0')
      .update(r.bytes).digest().copy(h, 3 + pb.length + 8)
    parts.push(h, r.bytes)
  }
  return Buffer.concat(parts)
}

test('B37-09/10/11 A16-A26 streaming bounds and transport corruption', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r37-stream-'))
  const big = Buffer.alloc(2 * 1024 * 1024, 0x61)
  const archive = craftArchive([
    { path: 'bundle.json', bytes: Buffer.from('{}') },
    { path: 'evidence/artifact.bin', bytes: big },
  ])
  const path = join(dir, 'evidence.dshpe')
  writeFileSync(path, archive)
  const ok = verifyArchiveStreaming(path)
  assert.equal(ok.ok, true, JSON.stringify(ok.findings))
  assert.ok(ok.maxChunkObserved <= 64 * 1024)
  assert.equal(ok.wholeEntryLoaded, false)
  assert.equal(ok.sampled, false)
  assert.equal(ok.entries[1].bytes, big.length)
  // A19 truncation by one byte, A20 appended garbage, A21 byte flip.
  for (const [name, bytes] of [
    ['trunc', archive.subarray(0, archive.length - 1)],
    ['garbage', Buffer.concat([archive, Buffer.from('x')])],
    ['flip', Buffer.from(archive).map((b, i) =>
      i === archive.length - 10 ? b ^ 0xff : b)],
  ]) {
    const p = join(dir, name + '.dshpe')
    writeFileSync(p, bytes)
    assert.equal(verifyArchiveStreaming(p).ok, false, name)
  }
  // A13 duplicate + case-fold ambiguity.
  for (const records of [
    [{ path: 'a/x.json', bytes: Buffer.from('{}') },
     { path: 'a/x.json', bytes: Buffer.from('{}') }],
    [{ path: 'a/X.json', bytes: Buffer.from('{}') },
     { path: 'a/x.json', bytes: Buffer.from('{}') }],
  ]) {
    const p = join(dir, 'dup.dshpe')
    writeFileSync(p, craftArchive(records))
    assert.equal(verifyArchiveStreaming(p).ok, false)
  }
  // A16/A24 partial (interrupted) output never verifies.
  const partial = join(dir, 'partial.dshpe')
  writeFileSync(partial, archive.subarray(0, 100))
  const pr = verifyArchiveStreaming(partial)
  assert.equal(pr.ok, false)
  assert.notEqual(pr.disposition, 'structural_pass')
  // A23 resource contract: limits, sampling, partial-read claims.
  assert.equal(checkResourceContract({ artifactBytes: 600 * 1024 * 1024 }).ok,
    false)
  assert.equal(checkResourceContract({
    sampledSecurityCheck: 'artifact_digest' }).ok, false)
  assert.equal(checkResourceContract({
    partialReadClaimedVerified: true }).ok, false)
  assert.equal(checkResourceContract({ archiveBytes: 1024 }).ok, true)
  // Streaming entry limit is explicit, not partial success.
  assert.equal(verifyArchiveStreaming(path,
    { limits: { maxArtifactBytes: 1024 } }).code,
    'resource_limit_entry_too_large')
})

test('B37-12 A32-A34 authority separation, report, tool layer', () => {
  for (const action of ['repair', 'reauthorization',
    'capability_restoration', 'host_attestation', 'trust_upgrade']) {
    assert.equal(assertQualificationNotAuthority(action).code,
      'qualification_is_not_authority')
  }
  const { report } = buildQualificationReport({ claims: [{
    claimId: 'production-integrity',
    campaign: { scope: scope(), mandatory: mandatory(),
      coverage: fullCoverage() },
  }, {
    claimId: 'visual-realization',
    campaign: { scope: { ...scope(), claimId: 'visual-realization' },
      mandatory: mandatory(), coverage: {} },
  }] })
  assert.equal(report.claims[0].state, 'qualified')
  assert.equal(report.claims[1].state, 'qualified_limited')
  assert.equal(report.singleBadge, null)
  assert.equal(report.hostAttested, false)
  assert.equal(report.authorizesRepair, false)
  assert.match(report.authenticityLimitation, /external anchor/)
  assert.ok(report.reportDigest.startsWith('sha256:'))
  // Tool layer round-trip + caller derived assertions rejected.
  const via = evidenceGateAction({ operation: 'portable_differential',
    qualificationInput: { coordinator: base(), portable: base(),
      oracle: base() } })
  assert.equal(via.agreement, 'agree')
  assert.equal(evidenceGateAction({ operation: 'qualification_evaluate',
    qualified: true, qualificationInput: {} }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(evidenceGateAction({
    operation: 'qualification_authority_check',
    qualificationInput: { action: 'repair' } }).code,
    'qualification_is_not_authority')
  // Independence: qualification module imports no coordinator/exporter.
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)),
    '..', 'lib', 'portable-qualification.js'), 'utf8')
  assert.ok(!src.includes("from './portable-evidence-export.js'"))
  assert.ok(!src.includes("from './operation-lifecycle.js'"))
  assert.ok(!src.includes('node:child_process'))
})
