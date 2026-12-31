// Round 61 (GPT backend review RB-61-09..13): aggregation
// boundary integrity. Aggregation must not erase evidence
// multiplicity: consumer count, interpretation count, unique
// composition count, and independent root count are separate
// quantities. Denominators are reconstructed, never supplied;
// shared roots are deduplicated; majority is never truth;
// dissent, non-claims, and restrictions survive aggregation;
// scope never widens and classification never upgrades through
// aggregation or re-aggregation. Pure deterministic.
import { createHash } from 'node:crypto'

export const CONSUMER_AGGREGATION_VERSION =
  'dsh-consumer-aggregation/1'
const RANK = { unverified: 0, incomplete: 1, partial: 2,
  qualified: 3, complete: 4 }
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-CONSUMER-AGGREGATION-V1\0' + canonicalJson(v))
  .digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const same = (a, b) => canonicalJson(a) === canonicalJson(b)
const uniqSorted = xs => [...new Set(xs)].sort()
const multiset = items => { const m = new Map()
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1); return m }
const shortfall = (need, have) => { const h = multiset(have)
  return [...multiset(need)].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }

// An input is either a consumer interpretation or a prior
// aggregate. Aggregates carry ancestry; they are never
// independent source evidence (T61-44).
const isAggregate = x => isObj(x) && x.kind === 'aggregate'
const rootsOf = x => uniqSorted((arr(x?.rootIds) ?? []).map(String))
const consumersOf = x => isAggregate(x)
  ? uniqSorted((arr(x.consumerIds) ?? []).map(String))
  : (isStr(x?.consumerId) ? [x.consumerId] : [])
const dissentOf = x => (arr(x?.dissent?.entries) ?? []).map(String)
const nonClaimsOf = x => (arr(x?.nonClaims) ?? []).map(String)
const restrictionsOf = x => (arr(x?.restrictions) ?? []).map(r =>
  isObj(r) ? r.id + '@' + r.strength : String(r))

export function aggregationIdOf(inputs, population) {
  // Order-invariant: same inputs in any order, same identity;
  // different payloads never reuse an identity (T61-49/50).
  const ids = inputs.map(x => x?.interpretationId ?? x?.aggregationId ??
    digestOf(x)).map(String).sort()
  return digestOf({ kind: 'aggregation', inputIds: ids,
    population: population ?? null })
}

// RB-61-09..13. `declared` is the aggregator's untrusted claim;
// every quantity is reconstructed from raw inputs.
export function aggregateConsumerInterpretations(input) {
  const { inputs, declared, aggregate } = input ?? {}
  const findings = []
  if (!Array.isArray(inputs) || !inputs.length)
    return aggResult(['inputs_missing'], null)
  if (inputs.length > LIMITS.maxMembers)
    return aggResult(['inputs_too_many'], null)
  for (const x of inputs) if (forged(x)) findings.push('authority_forged')
  if (forged(declared) || forged(aggregate))
    findings.push('authority_forged')

  // Duplicate interpretation identity (T61-33).
  const ids = inputs.map(x => x?.interpretationId ?? x?.aggregationId)
    .filter(isStr)
  if (new Set(ids).size !== ids.length)
    findings.push('duplicate_interpretation_identity')

  // Multiplicity kept separate (RB-61-10).
  const consumerIds = uniqSorted(inputs.flatMap(consumersOf))
  const compositionIds = uniqSorted(inputs
    .map(x => x?.sourceCompositionId).filter(isStr))
  const rootIds = uniqSorted(inputs.flatMap(rootsOf))
  const counts = { consumerCount: consumerIds.length,
    interpretationCount: inputs.length,
    uniqueCompositionCount: compositionIds.length,
    independentRootCount: rootIds.length }
  // Shared roots across inputs: detected, counted once.
  const rootUse = multiset(inputs.flatMap(rootsOf))
  const sharedRoots = [...rootUse].filter(([, n]) => n > 1)
    .map(([k]) => k).sort()
  if (declared?.independentRootCount !== undefined &&
      declared.independentRootCount !== counts.independentRootCount)
    findings.push('root_uniqueness_fabricated')
  if (declared?.countsIndependentEvidence !== undefined &&
      declared.countsIndependentEvidence > counts.independentRootCount)
    findings.push('shared_roots_counted_as_independent')
  if (inputs.some(isAggregate) &&
      declared?.treatsAggregatesAsSourceEvidence === true)
    findings.push('aggregate_counted_as_source_evidence')

  // Denominator honesty (RB-61-09): missing/unverifiable/excluded
  // stay in the denominator; partial is never complete.
  const pop = isObj(declared?.population) ? declared.population : {}
  const denominator = {
    declared: pop.declared ?? null,
    included: pop.included ?? inputs.length,
    missing: pop.missing ?? 0,
    unverifiable: pop.unverifiable ?? 0,
    excluded: pop.excluded ?? 0 }
  const reconstructed = denominator.included + denominator.missing +
    denominator.unverifiable + denominator.excluded
  if (denominator.declared !== null &&
      denominator.declared !== reconstructed)
    findings.push('denominator_manipulation')
  if (declared?.denominator !== undefined &&
      declared.denominator !== reconstructed)
    findings.push('denominator_fabricated')
  if (declared?.complete === true &&
      (denominator.missing > 0 || denominator.unverifiable > 0 ||
       denominator.excluded > 0))
    findings.push('partial_presented_as_complete')

  // No majority-vote truth (RB-61-11).
  if (declared?.consensus === true || declared?.verifiedTruth === true ||
      declared?.majorityVerdict !== undefined)
    findings.push('majority_vote_truth_rejected')

  // Preservation through aggregation (RB-61-12).
  if (isObj(aggregate)) {
    const needDissent = inputs.flatMap(dissentOf)
    if (shortfall(needDissent, dissentOf(aggregate)).length)
      findings.push('dissent_disappears_in_aggregate')
    if (shortfall(inputs.flatMap(nonClaimsOf),
        nonClaimsOf(aggregate)).length)
      findings.push('non_claims_omitted_in_aggregate')
    if (shortfall(inputs.flatMap(restrictionsOf),
        restrictionsOf(aggregate)).length)
      findings.push('restrictions_disappear_in_aggregate')
    // Scope: aggregate scope must equal the common input scope or
    // be narrower; merging different scopes broader is rejected.
    const scopes = inputs.map(x => x?.scope).filter(isObj)
    if (isObj(aggregate.scope) && scopes.length &&
        !scopes.some(s => same(s, aggregate.scope)) &&
        aggregate.scopeNarrowingDeclared !== true)
      findings.push('scope_widened_in_aggregate')
    if (inputs.some(x => x?.conditional === true) &&
        aggregate.conditional === false)
      findings.push('conditional_becomes_unconditional')
    // Classification/strength cap at the worst input: aggregation
    // never verifies the unverified (T61-41).
    const worstClass = Math.min(...inputs.map(x =>
      RANK[x?.classification] ?? 0))
    if ((RANK[aggregate.classification] ?? 0) > worstClass)
      findings.push('classification_upgraded_in_aggregate')
    const worstStrength = Math.min(...inputs.map(x =>
      SRANK[x?.strength] ?? 0))
    if ((SRANK[aggregate.strength] ?? 0) > worstStrength)
      findings.push('strength_upgraded_in_aggregate')
    // Ancestry: consumer identities and roots survive (T61-45).
    if (shortfall(consumerIds,
        (arr(aggregate.consumerIds) ?? []).map(String)).length)
      findings.push('consumer_identities_dropped')
    if (shortfall(rootIds, rootsOf(aggregate)).length)
      findings.push('ancestry_roots_dropped')
    if (aggregate.denominator !== undefined &&
        aggregate.denominator > reconstructed)
      findings.push('nested_denominator_widened')
    const expectedId = aggregationIdOf(inputs, declared?.population)
    if (aggregate.aggregationId !== undefined &&
        aggregate.aggregationId !== expectedId)
      findings.push('aggregation_identity_mismatch')
  }
  // Ancestry cycle (T61-48).
  const graph = new Map(inputs.filter(isAggregate)
    .map(x => [x.aggregationId,
      (arr(x.inputIds) ?? []).map(String)]))
  const visiting = new Set(), done = new Set()
  const dfs = n => {
    if (visiting.has(n)) { findings.push('ancestry_cycle'); return }
    if (done.has(n)) return
    visiting.add(n)
    for (const m of graph.get(n) ?? []) if (graph.has(m)) dfs(m)
    visiting.delete(n); done.add(n)
  }
  for (const n of graph.keys()) dfs(n)

  // Cached verdict binds the full payload (T61-54).
  if (declared?.cachedVerdict !== undefined) {
    const bound = digestOf({ inputs: inputs.map(x =>
      x?.interpretationId ?? x?.aggregationId ?? digestOf(x)).sort(),
      population: declared.population ?? null })
    if (declared.cachedVerdict.payloadDigest !== bound)
      findings.push('stale_cached_aggregation_verdict')
  }
  return aggResult(findings, { counts, denominator, sharedRoots,
    consumerIds, rootIds,
    aggregationId: aggregationIdOf(inputs, declared?.population) })
}
function aggResult(findings, detail) {
  return { schemaVersion: CONSUMER_AGGREGATION_VERSION,
    verdict: findings.length ? 'aggregation_failure' : 'aggregated',
    findings: [...new Set(findings)].sort(),
    counts: detail?.counts ?? null,
    denominator: detail?.denominator ?? null,
    sharedRoots: detail?.sharedRoots ?? [],
    consumerIds: detail?.consumerIds ?? [],
    rootIds: detail?.rootIds ?? [],
    aggregationId: detail?.aggregationId ?? null,
    consensusEstablished: false, authority: authorityAllFalse() }
}
