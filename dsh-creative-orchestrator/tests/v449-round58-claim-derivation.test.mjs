// Round 58: claim derivation noninterference (RB-58-01..10).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateClaimDerivation, derivationIdentityOf,
  CLAIM_DERIVATION_VERSION } from '../lib/claim-derivation.js'
import { verifyClaimDerivation }
  from '../lib/claim-derivation-verifier.js'

const qual = (id, category) => ({ id, category, scope: 'e1',
  sourceRef: 'src-1', unresolved: true })
function source(patch = {}) {
  return { packageIdentity: 'pkg-1', generationIdentity: 'gen-1',
    classification: 'qualified',
    evidence: [
      { identity: 'e1', rootIdentity: 'root-1', correlationGroup: 'g1' },
      { identity: 'e2', rootIdentity: 'root-2', correlationGroup: 'g2' }],
    qualifications: [qual('q1', 'dissent'),
      qual('q2', 'unverified_population')],
    uncertainty: ['sampling_uncertainty'],
    population: { included: ['e1', 'e2'], excluded: ['e9'],
      unknown: ['e7'], unverified: ['e8'],
      selection: 'producer_selected' },
    dissent: ['d1'], negativeEvidence: ['n1'],
    historical: { identity: 'hist-1', digest: 'hist-d1',
      generationIdentity: 'gen-0' },
    claims: [{ claimIdentity: 'c1', predicate: 'supports',
      subject: 'feature-x', object: 'outcome-y',
      populationScope: { included: ['e1', 'e2'] },
      temporalScope: '2026-12', strength: 'moderate',
      conditional: true, historical: false }],
    ...patch }
}
function claim(src, patch = {}) {
  const c = { schemaVersion: CLAIM_DERIVATION_VERSION,
    claimIdentity: 'derived-1', predicate: 'supports',
    subject: 'feature-x', object: 'outcome-y',
    populationScope: { included: ['e1', 'e2'],
      selection: 'producer_selected' },
    temporalScope: '2026-12', strength: 'moderate',
    conditional: true, classification: 'qualified',
    generationIdentity: 'gen-1',
    qualifications: structuredClone(src.qualifications),
    uncertainty: ['sampling_uncertainty'],
    dissent: ['d1'], negativeEvidence: ['n1'],
    lineage: { parentClaimIdentities: ['c1'] },
    aggregation: {}, ...patch,
    derivation: { ruleId: 'restate', ruleVersion: 1,
      premiseClaimIdentities: ['c1'],
      premiseEvidenceIdentities: ['e1', 'e2'],
      assumptions: [], excludedEvidenceIdentities: [],
      chain: [{ uncertainty: ['sampling_uncertainty'] },
        { uncertainty: ['sampling_uncertainty'] }],
      ...(patch.derivation ?? {}) } }
  c.derivationIdentity = derivationIdentityOf(c)
  return c
}
const run = (sources, c) => {
  const input = { sources, claim: c }
  const r = evaluateClaimDerivation(input)
  assert.equal(verifyClaimDerivation(input, r).ok, true,
    JSON.stringify(verifyClaimDerivation(input, r)))
  return r
}
const codes = r => r.findings.map(f => f.code)

test('faithful restate entailed, dimensions separate, authority false', () => {
  const src = source(); const r = run([src], claim(src))
  assert.equal(r.verdict, 'entailed')
  assert.equal(r.classification, 'qualified')
  assert.equal(r.dimensions.entailment, 'entailed')
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('attack 2: qualified support turned unconditional / stronger', () => {
  const src = source()
  const r = run([src], claim(src,
    { conditional: false, strength: 'conclusive' }))
  assert.ok(codes(r).includes('unconditional_from_conditional'))
  assert.ok(codes(r).includes('strength_exceeds_entailment'))
  assert.equal(r.verdict, 'unverified')
  assert.equal(r.classification, 'unverified')
})

test('attack 1+9: reused/correlated evidence is not corroboration', () => {
  const src = source({ evidence: [
    { identity: 'e1', rootIdentity: 'root-1', correlationGroup: 'g1' },
    { identity: 'e2', rootIdentity: 'root-1', correlationGroup: 'g1' }] })
  const r = run([src], claim(src,
    { aggregation: { claimedIndependentRoots: 2,
      claimedConsensus: true } }))
  assert.ok(codes(r).includes('independence_overclaimed'))
  assert.ok(codes(r).includes('consensus_without_independence'))
})

test('attack 3: weak aggregation cannot manufacture strength; unknown rule unverified', () => {
  const src = source()
  src.claims.push({ ...src.claims[0], claimIdentity: 'c2',
    strength: 'weak' }, { ...src.claims[0], claimIdentity: 'c3',
    strength: 'weak' })
  const agg = claim(src, { strength: 'strong',
    derivation: { ruleId: 'aggregate_support',
      premiseClaimIdentities: ['c1', 'c2', 'c3'] },
    lineage: { parentClaimIdentities: ['c1', 'c2', 'c3'] } })
  assert.ok(codes(run([src], agg))
    .includes('strength_exceeds_entailment'))
  const bogus = claim(src, { derivation: { ruleId: 'aggregate_support_v9' } })
  const r2 = run([src], bogus)
  assert.ok(codes(r2).includes('unknown_derivation_rule'))
  assert.equal(r2.verdict, 'unverified')
})

test('attack 4: negative evidence preserved but excluded / dropped', () => {
  const src = source()
  const excluded = claim(src,
    { derivation: { excludedEvidenceIdentities: ['n1'] } })
  assert.ok(codes(run([src], excluded))
    .includes('negative_evidence_excluded'))
  const dropped = claim(src, { negativeEvidence: [], dissent: [] })
  const r = run([src], dropped)
  assert.ok(codes(r).includes('negative_evidence_dropped'))
  assert.ok(codes(r).includes('dissent_dropped'))
  assert.equal(r.classification, 'partial')
})

test('attack 5+8: scope change under same identity quarantined; lineage mismatch', () => {
  const src = source()
  const c = claim(src, { populationScope: { included: ['e1'] } })
  c.derivationIdentity = 'stale-identity'
  const r = run([src], c)
  assert.ok(codes(r).includes('derivation_identity_mismatch'))
  assert.equal(r.verdict, 'quarantined')
  const badLineage = claim(src,
    { lineage: { parentClaimIdentities: ['other'] } })
  assert.ok(codes(run([src], badLineage))
    .includes('lineage_premise_mismatch'))
})

test('attack 6: uncertainty dropped after two transformations', () => {
  const src = source()
  const c = claim(src, { uncertainty: [],
    derivation: { chain: [{ uncertainty: ['sampling_uncertainty'] },
      { uncertainty: [] }] } })
  const r = run([src], c)
  assert.ok(codes(r).includes('uncertainty_dropped_in_chain'))
  assert.ok(codes(r).includes('uncertainty_dropped'))
  assert.equal(r.dimensions.uncertainty, 'dropped')
})

test('attack 7+9: later generation cannot strengthen historical; overwrite quarantined', () => {
  const src = source()
  src.claims[0].historical = true
  const c = claim(src, { strength: 'strong',
    generationIdentity: 'gen-2',
    historicalRef: { identity: 'hist-1', digest: 'hist-d1',
      presentedAs: 'historical' } })
  assert.ok(codes(run([src], c))
    .includes('historical_strengthened_by_later_generation'))
  const overwritten = claim(src,
    { historicalRef: { identity: 'hist-1', digest: 'forged',
      presentedAs: 'current' } })
  const r = run([src], overwritten)
  assert.ok(codes(r).includes('historical_overwritten'))
  assert.equal(r.verdict, 'quarantined')
})

test('attack 8: producer-selected population is not representative', () => {
  const src = source()
  const c = claim(src, { populationScope: { included: ['e1', 'e2'],
    selection: 'representative' } })
  const r = run([src], c)
  assert.ok(codes(r).includes('producer_selected_as_representative'))
  assert.equal(r.dimensions.populationCompatibility, 'incompatible')
})

test('attack 10: verifier rejects polished verdict and lineage-only claim', () => {
  const src = source()
  const c = claim(src, { strength: 'conclusive', conditional: false })
  const input = { sources: [src], claim: c }
  const honest = evaluateClaimDerivation(input)
  assert.equal(honest.verdict, 'unverified')
  const polished = { ...honest, verdict: 'entailed',
    classification: 'complete', findings: [] }
  assert.equal(verifyClaimDerivation(input, polished).ok, false)
  const forgedAuthority = claim(src,
    { authority: { authorizes: true } })
  assert.equal(run([src], forgedAuthority).verdict, 'quarantined')
})

test('qualification drop downgrades; classification cap enforced', () => {
  const src = source()
  const c = claim(src, { qualifications: [qual('q1', 'dissent')],
    classification: 'complete' })
  const r = run([src], c)
  assert.ok(codes(r).includes('qualification_dropped'))
  assert.ok(codes(r).includes('classification_exceeds_cap'))
  assert.equal(r.verdict, 'downgraded')
  assert.equal(r.classification, 'partial')
})
