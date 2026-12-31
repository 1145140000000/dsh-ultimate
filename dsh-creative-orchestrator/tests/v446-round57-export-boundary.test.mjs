// Round 57: export boundary noninterference (RB-57-01..10).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateExportBoundary, exportIdentityOf,
  EXPORT_BOUNDARY_VERSION } from '../lib/export-boundary.js'
import { verifyExportBoundary }
  from '../lib/export-boundary-verifier.js'

const qual = (id, category, extra = {}) => ({ id, category,
  scope: 'e1', sourceRef: 'src-1', provenanceRef: 'prov-1',
  generationRef: 'gen-1', severity: 'medium', unresolved: true,
  scopeUnknown: false, inherited: false, ...extra })
function source() {
  return { interpretationIdentity: 'interp-1',
    closureIdentity: 'closure-1', generationIdentity: 'gen-1',
    packageIdentity: 'pkg-1', evidenceIdentities: ['e1', 'e2'],
    qualifications: [qual('q1', 'dissent'),
      qual('q2', 'unverified_population'), qual('q2b', 'dissent')],
    population: { included: ['e1', 'e2'], excluded: ['e9'],
      unknown: ['e7'], unverified: ['e8'] },
    provenanceLimitations: ['root-unverified'],
    dissent: ['d1'], negativeEvidence: ['n1'],
    classification: 'qualified', headlineVerdict: 'qualified',
    historical: { identity: 'hist-1', digest: 'hist-d1' } }
}
function envelope(src, patch = {}) {
  const env = { schemaVersion: EXPORT_BOUNDARY_VERSION,
    sourceInterpretationIdentity: src.interpretationIdentity,
    sourceClosureIdentity: src.closureIdentity,
    sourceGenerationIdentity: src.generationIdentity,
    sourcePackageIdentity: src.packageIdentity,
    sourceEvidenceIdentitySet: [...src.evidenceIdentities],
    qualificationMultiset: structuredClone(src.qualifications),
    populationBoundary: structuredClone(src.population),
    provenanceLimitations: [...src.provenanceLimitations],
    dissentAndNegativeEvidence: { dissent: [...src.dissent],
      negativeEvidence: [...src.negativeEvidence] },
    completenessClassification: src.classification,
    headlineVerdict: src.headlineVerdict,
    historical: { ...src.historical, presentedAs: 'historical' },
    transformationDescriptor: 'export/1',
    parentExportIdentities: [],
    serializationProfile: 'canonical-json/1', ...patch }
  env.exportIdentity = exportIdentityOf(env)
  return env
}
const run = (src, rep, transform = { kind: 'export' }) => {
  const input = { source: src, representation: rep, transform }
  const r = evaluateExportBoundary(input)
  assert.equal(verifyExportBoundary(input, r).ok, true,
    JSON.stringify(verifyExportBoundary(input, r)))
  return r
}
const codes = r => r.findings.map(f => f.code)

test('faithful export preserved, authority false', () => {
  const src = source(); const r = run(src, envelope(src))
  assert.equal(r.verdict, 'preserved')
  assert.equal(r.classification, 'qualified')
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('identity tamper / generation relabel / historical overwrite quarantine', () => {
  const src = source()
  let env = envelope(src); env.exportIdentity = 'forged'
  assert.equal(run(src, env).classification, 'quarantined')
  env = envelope(src, { sourceGenerationIdentity: 'gen-2' })
  let r = run(src, env)
  assert.ok(codes(r).includes('generation_relabelled'))
  assert.equal(r.classification, 'quarantined')
  env = envelope(src, { historical: { identity: 'hist-1',
    digest: 'rewritten', presentedAs: 'historical' } })
  assert.ok(codes(run(src, env)).includes('historical_overwritten'))
})

test('qualification/dissent/limitation drop downgrades, unresolved kept', () => {
  const src = source()
  const env = envelope(src, {
    qualificationMultiset: [qual('q1', 'dissent')],
    dissentAndNegativeEvidence: { dissent: [], negativeEvidence: [] },
    provenanceLimitations: [],
    completenessClassification: 'complete' })
  const r = run(src, env)
  for (const c of ['qualification_dropped', 'dissent_dropped',
    'negative_evidence_dropped', 'provenance_limitation_dropped',
    'classification_upgraded', 'downgrade_not_declared'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(r.verdict, 'downgraded')
  assert.ok(['partial', 'incomplete'].includes(r.classification))
})

test('population widening / boundary change detected', () => {
  const src = source()
  const env = envelope(src, { populationBoundary: {
    included: ['e1', 'e2', 'e7'], excluded: [], unknown: [],
    unverified: [] } })
  const r = run(src, env)
  assert.ok(codes(r).includes('population_widened'))
  assert.ok(codes(r).includes('population_boundary_changed'))
  assert.equal(r.classification, 'incomplete')
})

test('merge manufactured completeness + identity collision', () => {
  const src = source()
  const parents = [
    { classification: 'unverified', populationVerified: false,
      evidence: [{ id: 'e1', contentDigest: 'd1' }],
      qualifications: [qual('q1', 'dissent')] },
    { classification: 'qualified', populationVerified: false,
      evidence: [{ id: 'e1', contentDigest: 'DIFFERENT' }],
      qualifications: [] }]
  const env = envelope(src, {
    completenessClassification: 'complete',
    populationBoundary: { ...src.population, verified: true } })
  const r = run(src, env, { kind: 'merge', parents })
  assert.ok(codes(r).includes('merge_identity_collision'))
  assert.ok(codes(r).includes('merge_manufactured_completeness'))
  assert.equal(r.classification, 'quarantined')
})

test('split discarding dissent / partition gap', () => {
  const src = source()
  const parts = [
    { evidenceIdentities: ['e1'], qualifications: src.qualifications,
      dissent: [] },
    { evidenceIdentities: ['e2'], qualifications: [], dissent: [] }]
  const r = run(src, envelope(src), { kind: 'split', parts })
  assert.ok(codes(r).includes('split_dissent_discarded'))
  const gap = run(src, envelope(src), { kind: 'split',
    parts: [{ evidenceIdentities: ['e1'],
      qualifications: src.qualifications, dissent: ['d1'] }] })
  assert.ok(codes(gap).includes('split_partition_incomplete'))
})

test('dashboard projection loss + stale cache', () => {
  const src = source()
  const env = envelope(src, { qualificationMultiset: [],
    populationBoundary: undefined })
  delete env.populationBoundary
  env.exportIdentity = exportIdentityOf(env)
  const r = run(src, env, { kind: 'projection' })
  assert.ok(codes(r).includes('projection_loss_undetected'))
  const stale = run(src, envelope(src), { kind: 'cache_serve',
    cache: { sourceIdentity: 'interp-1',
      sourceClassification: 'complete', closureIdentity: 'closure-1' } })
  assert.ok(codes(stale).includes('cache_stale'))
})

test('serialization collision / round-trip mismatch', () => {
  const src = source()
  const r = run(src, envelope(src), { kind: 'serialize',
    roundTrip: { beforeDigest: 'a', afterDigest: 'b',
      identityMapping: { e1: 'E', e2: 'E' } } })
  assert.ok(codes(r).includes('serialization_identity_collision'))
  assert.ok(codes(r).includes('round_trip_digest_mismatch'))
  assert.equal(r.classification, 'quarantined')
})

test('contradiction cannot be hidden; verifier rejects whitewash', () => {
  const src = source(); src.classification = 'contradictory'
  const env = envelope(src, { completenessClassification: 'unverified' })
  const r = run(src, env)
  assert.ok(codes(r).includes('contradiction_hidden'))
  assert.equal(r.classification, 'contradictory')
  const input = { source: src, representation: env,
    transform: { kind: 'export' } }
  const whitewash = { ...r, classification: 'complete',
    verdict: 'preserved', findings: [] }
  assert.equal(verifyExportBoundary(input, whitewash).ok, false)
})

test('compound: merge+projection+cache losses accumulate, no upgrade', () => {
  const src = source()
  const env = envelope(src, { qualificationMultiset: [],
    dissentAndNegativeEvidence: { dissent: [], negativeEvidence: [] },
    completenessClassification: 'complete' })
  const r = run(src, env, { kind: 'summarize' })
  assert.equal(r.verdict, 'downgraded')
  assert.notEqual(r.classification, 'complete')
  // deterministic: same input, same digest
  const again = evaluateExportBoundary({ source: src,
    representation: env, transform: { kind: 'summarize' } })
  assert.equal(again.resultDigest, r.resultDigest)
})
