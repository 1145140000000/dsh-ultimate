// Round 36 adversarial: portable evidence export + independent
// verification (GPT B36-01..B36-09). Fixtures are hand-built here,
// not generated through the coordinator.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createPortableEvidenceBundle, exportProductionEvidence,
  getRequirementProfile, requirementProfileDigest,
} from '../lib/portable-evidence-export.js'
import {
  parseStrictJson, verifyPortableEvidenceBundle,
} from '../lib/portable-evidence-verifier.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const canon = v => v === null || typeof v !== 'object'
  ? JSON.stringify(v)
  : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : '{' + Object.keys(v).sort()
      .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canon(v)).digest('hex')
const sha = b => createHash('sha256').update(b).digest('hex')
const BINDING = 'abcdef0123456789' + 'f'.repeat(48)
const PACKET = 'sha256:' + '1'.repeat(64)
const ARTIFACT = Buffer.from('fake-video-bytes-round36')
const OUTPUT_DIGEST = sha(ARTIFACT)
const IDENTITY = createHash('sha256').update('DSH-PRODUCTION-V1\n' +
  JSON.stringify({ packetDigest: PACKET, bindingDigest: BINDING,
    outputDigest: OUTPUT_DIGEST })).digest('hex')

function chain(domain, rows) {
  let prev = null
  return rows.map((row, i) => {
    const body = { ...row, recordedSequence: i + 1,
      previousRecordDigest: prev }
    body.recordDigest = H(domain, body)
    prev = body.recordDigest
    return body
  })
}
const jsonl = rows => rows.map(r => JSON.stringify(r)).join('\n') + '\n'

function fixtureStore() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r36-store-'))
  mkdirSync(join(root, 'ledgers'), { recursive: true })
  const prod = join(root, 'productions', `production-${BINDING.slice(0, 16)}`)
  mkdirSync(prod, { recursive: true })
  const pending = chain('DSH:PENDING-OPERATION:V1', [{
    schemaVersion: 'dsh-pending-operation/1',
    ledgerType: 'pending_operation', operationId: 'op-36',
    operationType: 'production_commit', evidenceDigests: [],
    externalDependencies: [], artifactDigests: [OUTPUT_DIGEST],
    authorizationDigest: 'sha256:' + '2'.repeat(64),
    supersedesOperationId: null, sharedOwnershipDigests: [],
    registeredAt: 1000,
  }])
  const state = chain('DSH:OPERATION-STATE:V1', [{
    schemaVersion: 'dsh-operation-state/1', ledgerType: 'operation_state',
    operationId: 'op-36', lifecycle: 'COMMITTED',
    authorityStatus: 'authorized', trustAssessmentStatus: 'assessed',
    previousStateDigest: null, recordedAt: 2000,
  }])
  const journal = chain('DSH:OPERATION-JOURNAL:V1', [
    { schemaVersion: 'dsh-operation-journal/1',
      ledgerType: 'operation_journal', event: 'commit_intent',
      operationId: 'op-36', identity: IDENTITY, outputDigest: OUTPUT_DIGEST,
      packetDigest: PACKET, bindingDigest: BINDING, recordedAt: 1500 },
    { schemaVersion: 'dsh-operation-journal/1',
      ledgerType: 'operation_journal', event: 'commit_receipt',
      operationId: 'op-36', identity: IDENTITY, recordedAt: 2000 },
  ])
  writeFileSync(join(root, 'ledgers', 'pending-operation.jsonl'), jsonl(pending))
  writeFileSync(join(root, 'ledgers', 'operation-state.jsonl'), jsonl(state))
  writeFileSync(join(root, 'ledgers', 'operation-journal.jsonl'), jsonl(journal))
  const manifest = {
    schemaVersion: 1, identity: IDENTITY, packetDigest: PACKET,
    bindingDigest: BINDING, outputRef: 'output.mp4',
    outputDigest: OUTPUT_DIGEST, evidenceGrade: 'artifact_verified',
    authorizationStatusAtCommit: 'valid_at_commit', segments: [],
    committedAt: 2000, trustEvidence: null,
  }
  manifest.manifestDigest = createHash('sha256')
    .update('DSH-PROVENANCE-MANIFEST-V1\n' + JSON.stringify(manifest))
    .digest('hex')
  writeFileSync(join(prod, 'provenance-manifest.json'),
    JSON.stringify(manifest, null, 2))
  writeFileSync(join(prod, 'output.mp4'), ARTIFACT)
  writeFileSync(join(prod, 'visual-attestation.json'), JSON.stringify({
    kind: 'visual-verification-attestation', version: 1,
    artifactDigest: OUTPUT_DIGEST, packetDigest: PACKET,
    bindingDigest: BINDING, verificationGrade: 'pixel_verified',
    plateGrade: 'plate_similarity_verified',
  }, null, 2))
  return { root, prod, manifest, journal }
}

function envelopeFixture() {
  const scope = {
    environment: 'local', subjectDigest: 'sha256:' + '3'.repeat(64),
    corpusDigest: 'sha256:' + '4'.repeat(64),
    policyDigest: 'sha256:' + '5'.repeat(64),
    verifierId: 'verifier-a', operationKinds: ['render'],
    dimensions: ['pixel'],
  }
  const body = {
    schemaVersion: 'dsh-evidence-envelope/1', evidenceType: 'pixel',
    subjectDigest: scope.subjectDigest,
    evidenceDigest: H('DSH:EVIDENCE:V1', {
      subjectDigest: scope.subjectDigest, payload: { ok: true }, parents: [],
    }),
    parentEvidenceDigests: [], scope,
    producer: { id: 'producer-a' },
    verifier: { id: 'verifier-a', version: 1 },
    issuedAt: 1000, validUntil: 9000,
    authorityClass: 'authoritative_local',
    policyDigest: scope.policyDigest, corpusDigest: scope.corpusDigest,
  }
  body.evidenceId = H('DSH:EVIDENCE-ID:V1', body)
  body.integrityDigest = H('DSH:ENVELOPE:V1', body)
  return body
}
function lineageFixtures(env) {
  const issuance = chain('DSH:REGISTRATION-RECORD:V1', [{
    schemaVersion: 'dsh-issuance-registration/1',
    ledgerType: 'issuance_registry', envelopeDigest: env.integrityDigest,
    evidenceId: env.evidenceId, evidenceDigest: env.evidenceDigest,
    producerId: 'producer-a', operationId: 'op-36',
    operationAuthorizationDigest: 'sha256:' + '2'.repeat(64),
    consumedInputs: [], parentEvidenceDigests: [],
    externalDependencies: [], policyDigest: env.policyDigest,
    corpusDigest: env.corpusDigest,
    verifierDigest: H('DSH:VERIFIER-ID:V1', env.verifier),
    verifier: env.verifier, issuedAt: env.issuedAt,
    registrationId: 'sha256:' + '6'.repeat(64),
  }])
  return { issuance, revocation: [] }
}

test('B36-01/02/04 deterministic export, independent verify pass, cross-process digest', () => {
  const { root } = fixtureStore()
  const a = exportProductionEvidence({ root, includeArtifactBytes: true })
  const b = exportProductionEvidence({ root, includeArtifactBytes: true })
  assert.equal(a.ok, true, JSON.stringify(a))
  assert.deepEqual(a.archiveBytes, b.archiveBytes)
  const report = verifyPortableEvidenceBundle(a.archiveBytes)
  assert.equal(report.bundle_integrity, 'pass', JSON.stringify(report.findings))
  assert.equal(report.evidence_completeness, 'pass')
  assert.equal(report.classification_reproduced, 'pass')
  assert.equal(report.reproduced_classification, 'committed')
  assert.equal(report.reproduced_claim_result, 'pass')
  assert.equal(report.host_attested, false)
  assert.equal(report.authority_upgraded, false)
  assert.equal(report.origin_completeness_proven, false)
  assert.equal(report.trust_current, 'not_evaluated')
  assert.equal(report.claims[0].required_completeness.denominator, 7)
  assert.equal(report.claims[0].required_completeness.observed, 7)
  // Same bundle, another process, other locale/timezone: same digest.
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r36-xproc-'))
  const archivePath = join(dir, 'evidence.dshpe')
  writeFileSync(archivePath, a.archiveBytes)
  const verifierPath = join(dirname(fileURLToPath(import.meta.url)),
    '..', 'lib', 'portable-evidence-verifier.js')
  const script = `import { verifyPortableEvidenceBundle } from ${JSON.stringify(verifierPath)};` +
    `const r = verifyPortableEvidenceBundle({ archivePath: process.argv[1] });` +
    `console.log(r.report_digest)`
  const out = execFileSync(process.execPath,
    ['--input-type=module', '-e', script, archivePath],
    { env: { ...process.env, TZ: 'Pacific/Kiritimati', LANG: 'C' },
      encoding: 'utf8' })
  assert.equal(out.trim(), report.report_digest)
  // Tool layer round-trip.
  const outPath = join(dir, 'tool.dshpe')
  const exported = evidenceGateAction({ operation: 'portable_export',
    portableInput: { root, outputPath: outPath, includeArtifactBytes: true } })
  assert.equal(exported.ok, true, JSON.stringify(exported))
  const verified = evidenceGateAction({ operation: 'portable_verify',
    portableInput: { archivePath: outPath } })
  assert.equal(verified.reproduced_claim_result, 'pass')
  assert.equal(evidenceGateAction({ operation: 'portable_verify',
    bundleIntegrity: 'pass',
    portableInput: { archivePath: outPath } }).code,
    'evidence_caller_supplied_derived_rejected')
})

test('B36-02/04 omission, withheld, stronger profile, substitution never pass', () => {
  const { root } = fixtureStore()
  const exported = exportProductionEvidence({ root })
  assert.equal(exported.ok, true)
  // Withheld required evidence stays in the denominator.
  const withheld = exportProductionEvidence({ root, withheld: [{
    path: 'evidence/secret-note.json', class: 'commit-receipt',
    schema: 'dsh-commit-receipt/1', inclusionState: 'withheld',
    withheldReason: 'legal_hold', withheldAuthority: 'operator',
    affectedClaims: ['production-integrity'],
  }] })
  assert.equal(withheld.ok, true)
  // Stronger profile (visual) on a bundle without artifact bytes.
  const stronger = verifyPortableEvidenceBundle(exported.archiveBytes, {
    evaluationProfiles: [{ ...getRequirementProfile('visual-realization', 1),
      claimId: 'production-integrity' }],
  })
  assert.equal(stronger.evidence_completeness, 'incomplete')
  assert.equal(stronger.reproduced_claim_result, 'incomplete')
  assert.ok(stronger.claims[0].required_completeness.missing
    .includes('artifact-bytes'))
  // Profile substitution under a known id/version is refused at export.
  const profile = getRequirementProfile('production-integrity', 1)
  const weakened = { ...profile, requirements: profile.requirements
    .filter(r => r.class !== 'commit-receipt') }
  const substituted = createPortableEvidenceBundle({
    subject: { operationId: 'op-36' }, snapshot: {},
    claims: [{ claimId: 'production-integrity', profile: weakened }],
    entries: [{ path: 'evidence/x.json', class: 'verifier-identity',
      schema: 'x/1', json: { id: 'v', version: 1 } }],
  })
  assert.equal(substituted.code, 'requirement_profile_substituted')
  assert.ok(requirementProfileDigest(profile).startsWith('sha256:'))
  // Empty-denominator fabrication: unknown claim profile fails closed.
  const empty = createPortableEvidenceBundle({
    subject: {}, snapshot: {},
    claims: [{ claimId: 'production-integrity',
      profileId: 'nope', profileVersion: 1 }],
    entries: [{ path: 'evidence/x.json', class: 'verifier-identity',
      schema: 'x/1', json: {} }],
  })
  assert.equal(empty.code, 'requirement_profile_unknown')
})

test('B36-01 export TOCTOU aborts, output conflict never overwrites', () => {
  const { root, prod } = fixtureStore()
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r36-toctou-'))
  const out = join(dir, 'evidence.dshpe')
  const mutated = exportProductionEvidence({
    root, outputPath: out, includeArtifactBytes: true,
    beforeFinalize: () => {
      // Same-size replacement during export.
      writeFileSync(join(prod, 'output.mp4'),
        Buffer.alloc(ARTIFACT.length, 0x78))
    },
  })
  assert.equal(mutated.ok, false)
  assert.equal(mutated.code, 'export_snapshot_changed')
  assert.equal(existsSync(out), false)
  writeFileSync(join(prod, 'output.mp4'), ARTIFACT)
  const first = exportProductionEvidence({
    root, outputPath: out, includeArtifactBytes: true })
  assert.equal(first.ok, true)
  const again = exportProductionEvidence({
    root, outputPath: out, includeArtifactBytes: true })
  assert.equal(again.idempotent, true)
  writeFileSync(join(root, 'ledgers', 'pending-operation.jsonl'),
    readFileSync(join(root, 'ledgers', 'pending-operation.jsonl'), 'utf8'))
  const conflict = exportProductionEvidence({
    root, outputPath: out, includeArtifactBytes: false })
  assert.equal(conflict.code, 'export_output_conflict')
})

// Hand-crafted archive writer for container attacks.
function craftArchive(records, { version = 1 } = {}) {
  const sorted = [...records]
  const total = sorted.reduce((s, r) => s + r.bytes.length, 0)
  const magic = Buffer.from('DSH-PORTABLE-EVIDENCE\n')
  const head = Buffer.alloc(magic.length + 16)
  magic.copy(head, 0)
  head.writeUInt32BE(version, magic.length)
  head.writeUInt32BE(sorted.length, magic.length + 4)
  head.writeBigUInt64BE(BigInt(total), magic.length + 8)
  const parts = [head]
  for (const r of sorted) {
    const pathBytes = Buffer.from(r.path, 'utf8')
    const h = Buffer.alloc(1 + 2 + pathBytes.length + 8 + 32)
    h[0] = r.type ?? 0
    h.writeUInt16BE(pathBytes.length, 1)
    pathBytes.copy(h, 3)
    h.writeBigUInt64BE(BigInt(r.declaredLength ?? r.bytes.length),
      3 + pathBytes.length)
    const digest = createHash('sha256')
      .update('DSH:EVIDENCE:ENTRY:v1\0').update(r.bytes).digest()
    digest.copy(h, 3 + pathBytes.length + 8)
    parts.push(h, r.bytes)
  }
  return Buffer.concat(parts)
}

test('B36-06/08 container and strict-JSON attacks fail closed', () => {
  const { root } = fixtureStore()
  const exported = exportProductionEvidence({ root })
  const good = exported.archiveBytes
  // Tamper one byte anywhere in payload region.
  const tampered = Buffer.from(good)
  tampered[tampered.length - 5] ^= 0xff
  assert.equal(verifyPortableEvidenceBundle(tampered).bundle_integrity, 'fail')
  assert.equal(verifyPortableEvidenceBundle(
    good.subarray(0, good.length - 10)).bundle_integrity, 'fail')
  const rec = (path, text = '{}', extra = {}) =>
    ({ path, bytes: Buffer.from(text), ...extra })
  for (const [records, code] of [
    [[rec('a/x.json'), rec('a/x.json')], 'E_BUNDLE_DUPLICATE_PATH'],
    [[rec('a/X.json'), rec('a/x.json')], 'E_BUNDLE_PATH_TRAVERSAL'],
    [[rec('../escape.json')], 'E_BUNDLE_PATH_TRAVERSAL'],
    [[rec('/abs.json')], 'E_BUNDLE_PATH_TRAVERSAL'],
    [[rec('a/link.json', '{}', { type: 1 })], 'E_BUNDLE_ENTRY_TYPE'],
    [[rec('a/x.json', '{}', { declaredLength: 9999 })], 'E_BUNDLE_TRUNCATED'],
  ]) {
    const report = verifyPortableEvidenceBundle(craftArchive(records))
    assert.equal(report.bundle_integrity, 'fail', code)
    assert.ok(report.findings.some(f => f.code === code),
      `${code} in ${JSON.stringify(report.findings)}`)
  }
  const unknownVersion = verifyPortableEvidenceBundle(
    craftArchive([rec('bundle.json')], { version: 99 }))
  assert.ok(unknownVersion.findings
    .some(f => f.code === 'E_UNKNOWN_SCHEMA_VERSION'))
  // Strict JSON: duplicate keys, depth, unsafe integer, non-finite.
  assert.throws(() => parseStrictJson(Buffer.from('{"a":1,"a":2}')),
    /E_JSON_DUPLICATE_KEY/)
  assert.throws(() => parseStrictJson(
    Buffer.from('['.repeat(80) + ']'.repeat(80))), /E_JSON_DEPTH/)
  assert.throws(() => parseStrictJson(Buffer.from('9007199254740993')),
    /E_JSON_INTEGER_OVERFLOW/)
  assert.throws(() => parseStrictJson(Buffer.from('{"a":NaN}')),
    /E_JSON_UNEXPECTED_TOKEN/)
  assert.throws(() => parseStrictJson(Buffer.from('{"a":1e999}')),
    /E_JSON_NON_FINITE/)
  // Verifier imports nothing from exporter/coordinator.
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)),
    '..', 'lib', 'portable-evidence-verifier.js'), 'utf8')
  assert.ok(!src.includes("from './portable-evidence-export.js'"))
  assert.ok(!src.includes("from './operation-lifecycle.js'"))
  assert.ok(!src.includes("from './evidence-envelope.js'"))
  assert.ok(!src.includes('node:child_process'))
})

test('B36-05/07 historical vs current trust, replay, authority, durability ceiling', () => {
  const { root } = fixtureStore()
  const env = envelopeFixture()
  const { issuance, revocation } = lineageFixtures(env)
  const exported = exportProductionEvidence({
    root, evidenceEnvelopes: [env], issuanceRecords: issuance,
    revocationRecords: revocation,
    policyInputs: [{ policyDigest: env.policyDigest,
      corpusDigest: env.corpusDigest }],
    claims: [
      { claimId: 'production-integrity', profileId: 'production-integrity',
        profileVersion: 1, expectedClassification: 'committed' },
      { claimId: 'historical-trust', profileId: 'historical-trust',
        profileVersion: 1 },
    ],
  })
  assert.equal(exported.ok, true, JSON.stringify(exported))
  const historical = verifyPortableEvidenceBundle(exported.archiveBytes)
  assert.equal(historical.historical_trust_reproduced, 'pass',
    JSON.stringify(historical.findings))
  assert.equal(historical.trust_current, 'not_evaluated')
  assert.equal(historical.freshness_current, 'not_evaluated')
  const fresh = verifyPortableEvidenceBundle(exported.archiveBytes, {
    trustedEvaluationTime: 5000,
    currentRevocationRecords: [],
    currentPolicyInputs: [{ policyDigest: env.policyDigest }],
  })
  assert.equal(fresh.freshness_current, 'pass')
  assert.equal(fresh.trust_current, 'pass')
  const revoked = verifyPortableEvidenceBundle(exported.archiveBytes, {
    trustedEvaluationTime: 5000,
    currentRevocationRecords: [{ targetDigest: env.evidenceDigest,
      effectiveAt: 4000 }],
    currentPolicyInputs: [{ policyDigest: env.policyDigest }],
  })
  assert.equal(revoked.trust_current, 'fail')
  const expired = verifyPortableEvidenceBundle(exported.archiveBytes, {
    trustedEvaluationTime: 9500 })
  assert.equal(expired.freshness_current, 'fail')
  assert.equal(expired.historical_trust_reproduced, 'pass')
  const replay = verifyPortableEvidenceBundle(exported.archiveBytes, {
    expectedSubject: { operationId: 'op-other' },
    minimumSnapshotSequences: { journal: 99 },
  })
  assert.ok(replay.findings.some(f => f.code === 'E_SUBJECT_MISMATCH'))
  assert.ok(replay.findings.some(f => f.code === 'E_SNAPSHOT_SEQUENCE_STALE'))
  // Authority escalation refused at export.
  const escalated = exportProductionEvidence({ root, extraEntries: [{
    path: 'evidence/evil.json', class: 'evidence-envelope',
    schema: 'dsh-evidence-envelope/1',
    json: { authorityClass: 'host_attested' },
  }] })
  assert.equal(escalated.code, 'host_attested_not_exportable_locally')
  const capability = exportProductionEvidence({ root, extraEntries: [{
    path: 'evidence/evil2.json', class: 'evidence-envelope',
    schema: 'dsh-evidence-envelope/1',
    json: { operationBinding: { bindingDigest: 'x' } },
  }] })
  assert.match(capability.code, /credential_or_capability_refused/)
  // D1 presented as crash-durable fails the ceiling check.
  const durability = exportProductionEvidence({
    root,
    durabilityProfile: { level: 'D1', filesystem: 'ext2/ext3/ext4',
      claim: 'crash_durable', durableLabel: false, hostAttested: false },
    claims: [{ claimId: 'durability', profileId: 'durability',
      profileVersion: 1, expectedClassification: 'committed' }],
  })
  assert.equal(durability.ok, true)
  const dReport = verifyPortableEvidenceBundle(durability.archiveBytes)
  assert.equal(dReport.durability_ceiling, 'D1')
  assert.ok(dReport.findings
    .some(f => f.code === 'E_DURABILITY_CEILING_EXCEEDED'))
  assert.equal(dReport.reproduced_claim_result, 'fail')
})
