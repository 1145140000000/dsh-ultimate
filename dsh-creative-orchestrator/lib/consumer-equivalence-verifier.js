// Round 61 independent verifier (RB-61-14). Does NOT import the
// production modules; canonicalization, identity reconstruction,
// semantic comparison, population reconstruction, and ancestry
// validation are re-derived here from raw inputs. A fabricated
// production verdict, denominator, or root-uniqueness claim is
// rejected by reconstruction, never trusted.
import { createHash } from 'node:crypto'

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
const hash = (domain, v) => createHash('sha256')
  .update(domain + '\0' + canon(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const SEMANTIC = ['sourceCompositionId', 'scope',
  'classificationDimensions', 'classification', 'strength',
  'conditional', 'conditions', 'population', 'temporal',
  'inferenceType', 'dissent', 'nonClaims', 'restrictions',
  'completeness', 'generationId', 'rootIds']
const authority = () => ({ recoveryAuthorized: false,
  repairAuthorized: false, reauthorizationAuthorized: false,
  trustUpgraded: false, capabilityRestored: false,
  hostAttested: false, authorizes: false })

function recordId(r) {
  const payload = {}
  for (const f of [...SEMANTIC, 'consumerId', 'lineageId'])
    if (r?.[f] !== undefined) payload[f] = r[f]
  return hash('DSH-CONSUMER-EQUIVALENCE-V1',
    { kind: 'consumer-interpretation', payload })
}

// Re-derive the equivalence verdict from raw records and compare
// against the production report; any divergence rejects.
export function verifyEquivalenceReport(input, report) {
  const findings = []
  const { left, right, context } = input ?? {}
  let expected
  if (!isObj(left) || !isObj(right)) expected = 'invalid'
  else if ((left.interpretationId !== undefined &&
      left.interpretationId !== recordId(left)) ||
      (right.interpretationId !== undefined &&
      right.interpretationId !== recordId(right)))
    expected = 'invalid'
  else if (SEMANTIC.some(f => left[f] === undefined ||
      right[f] === undefined)) expected = 'indeterminate'
  else if (!Array.isArray(context?.comparisonDomain) ||
      SEMANTIC.some(f => !context.comparisonDomain.includes(f)))
    expected = 'indeterminate'
  else expected = SEMANTIC.every(f => canon(left[f]) === canon(right[f]))
    ? 'equivalent_within_context' : 'non_equivalent'
  if (!isObj(report) || report.verdict !== expected)
    findings.push('verdict_reconstruction_mismatch')
  if (isObj(report) && report.equivalenceIsTruth !== false)
    findings.push('equivalence_claimed_as_truth')
  if (isObj(report?.authority) &&
      Object.values(report.authority).some(v => v === true))
    findings.push('authority_forged')
  // Determinism: repeated verification must not change verdict.
  return { verdict: findings.length ? 'rejected' : 'verified',
    expectedVerdict: expected,
    findings: [...new Set(findings)].sort(), authority: authority() }
}

// Re-derive aggregation counts/denominator/roots from raw inputs.
export function verifyAggregationReport(input, report) {
  const findings = []
  const inputs = Array.isArray(input?.inputs) ? input.inputs : []
  const consumers = new Set(), roots = new Set(), compositions = new Set()
  for (const x of inputs) {
    if (!isObj(x)) continue
    if (x.kind === 'aggregate')
      for (const c of x.consumerIds ?? []) consumers.add(String(c))
    else if (typeof x.consumerId === 'string') consumers.add(x.consumerId)
    for (const r of x.rootIds ?? []) roots.add(String(r))
    if (typeof x.sourceCompositionId === 'string')
      compositions.add(x.sourceCompositionId)
  }
  const expectedCounts = { consumerCount: consumers.size,
    interpretationCount: inputs.length,
    uniqueCompositionCount: compositions.size,
    independentRootCount: roots.size }
  if (!isObj(report) || canon(report.counts) !== canon(expectedCounts))
    findings.push('counts_reconstruction_mismatch')
  const pop = isObj(input?.declared?.population)
    ? input.declared.population : {}
  const reconstructed = (pop.included ?? inputs.length) +
    (pop.missing ?? 0) + (pop.unverifiable ?? 0) + (pop.excluded ?? 0)
  if (isObj(report?.denominator) &&
      report.denominator.declared !== null &&
      report.denominator.declared !== undefined &&
      report.denominator.declared !== reconstructed)
    findings.push('denominator_reconstruction_mismatch')
  if (isObj(report) && report.consensusEstablished !== false)
    findings.push('consensus_claimed')
  if (isObj(report?.authority) &&
      Object.values(report.authority).some(v => v === true))
    findings.push('authority_forged')
  const ids = inputs.map(x => x?.interpretationId ?? x?.aggregationId ??
    hash('DSH-CONSUMER-AGGREGATION-V1', x)).map(String).sort()
  const expectedId = hash('DSH-CONSUMER-AGGREGATION-V1',
    { kind: 'aggregation', inputIds: ids,
      population: input?.declared?.population ?? null })
  if (isObj(report) && report.aggregationId !== expectedId)
    findings.push('aggregation_identity_mismatch')
  return { verdict: findings.length ? 'rejected' : 'verified',
    expectedCounts, findings: [...new Set(findings)].sort(),
    authority: authority() }
}
