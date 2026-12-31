// Round 66 (GPT backend review RB-66-01..25): cross-consumer
// evidence aggregation integrity, population completeness and
// adversarial consensus fabrication. Core ruling: aggregation
// is a population-bound evidence operation; the denominator is
// not a producer-controlled number; consensus requires more
// than agreement; missingness is not a vote. Pure deterministic:
// no fs, no network, no clocks, no randomness, no input
// mutation. Evidence-only: authority flags structurally false,
// tool count unchanged (277). No silent downgrade (RB-66-25).
import { createHash } from 'node:crypto'

export const CROSS_CONSUMER_AGGREGATION_VERSION =
  'dsh-cross-consumer-aggregation/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
// RB-66-21 deterministic precedence; findings retain every class.
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'unverifiable', 'incomplete', 'non_independent',
  'not_applicable', 'no_consensus', 'verified_with_limits',
  'verified']
export const EVIDENCE_STATES = Object.freeze([
  'agree', 'disagree', 'abstain', 'qualified', 'conditional'])
const TOP_FIELDS = new Set(['schemaVersion', 'population', 'policy',
  'declaredMemberIds', 'observations', 'exclusions',
  'producerSummary', 'nestedAggregates', 'counterfactual',
  'cache', 'historical', 'authority'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000, maxDepth: 32 })

export function canonicalJson(v, depth = 0) {
  if (depth > LIMITS.maxDepth) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v)) return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (Array.isArray(v))
    return '[' + v.map(x => canonicalJson(x, depth + 1)).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
      canonicalJson(v[k], depth + 1)).join(',') + '}'
}
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-CROSS-CONSUMER-AGGREGATION-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
const sortedUniq = v => [...new Set(v)].sort()
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forgedAuthority = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const multiset = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const multisetList = m => [...m.entries()].sort()
  .flatMap(([k, n]) => Array(n).fill(k))

export function evaluateCrossConsumerAggregation(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail: String(detail) })
  const finish = extra => {
    const classes = sortedUniq(findings.map(f => f.verdict))
    const verdict = PRECEDENCE.find(v => classes.includes(v)) ??
      (extra?.limits?.length ? 'verified_with_limits' : 'verified')
    return { schemaVersion: CROSS_CONSUMER_AGGREGATION_VERSION,
      verdict, classifications: classes, findings,
      ...extra, authority: authorityAllFalse() }
  }
  if (!isObj(input)) {
    add('malformed_input', 'invalid', 'input not object')
    return finish({ counts: null, aggregationIdentity: null })
  }
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k)) add('unknown_top_field', 'invalid', k)
  if (input.schemaVersion !== CROSS_CONSUMER_AGGREGATION_VERSION)
    add('schema_version_mismatch', 'unverifiable',
      input.schemaVersion ?? null)
  if (forgedAuthority(input))
    add('authority_forged', 'invalid', 'input')

  // RB-66-02: population definition, four claims never collapsed.
  const pop = isObj(input.population) ? input.population : {}
  const popFields = ['id', 'scope', 'purpose', 'selectionCriteria',
    'generation', 'temporalRef']
  const popMissing = popFields.filter(f => !isStr(pop[f]))
  const eligibleIds = sortedUniq(strs(pop.eligibleMemberIds))
  if (popMissing.length || !Array.isArray(pop.eligibleMemberIds))
    add('population_definition_incomplete', 'unverifiable',
      popMissing.join(',') || 'eligibleMemberIds')
  const just = isObj(pop.justification) ? pop.justification : {}
  const justification = {
    exists: isStr(pop.id),
    internallyValid: popMissing.length === 0,
    supported: strs(just.evidence).length > 0,
    independentlyJustified: just.independentlyJustified === true &&
      strs(just.evidence).length > 0 && pop.producerSelected !== true }
  if (!justification.independentlyJustified)
    add('population_not_independently_justified', 'unverifiable',
      pop.producerSelected === true ? 'producer_selected' : 'unjustified')
  const populationIdentity = digestDomain('population', {
    id: pop.id ?? null, scope: pop.scope ?? null,
    purpose: pop.purpose ?? null,
    selectionCriteria: pop.selectionCriteria ?? null,
    eligibilityRules: strs(pop.eligibilityRules),
    generation: pop.generation ?? null,
    temporalRef: pop.temporalRef ?? null,
    eligibleMemberIds: eligibleIds,
    exclusionRules: (arr(pop.exclusionRules) ?? [])
      .map(r => ({ id: r?.id ?? null, basis: r?.basis ?? null })) })
  if (isStr(pop.definitionIdentity) &&
      pop.definitionIdentity !== populationIdentity)
    add('population_identity_forged', 'inconsistent', pop.id)

  const policy = isObj(input.policy) ? input.policy : {}
  if (!isStr(policy.id) || !isStr(policy.version))
    add('policy_incomplete', 'unverifiable', 'id/version')
  const consensusType = ['unanimous', 'majority',
    'weighted_majority', 'none'].includes(policy.consensusType)
    ? policy.consensusType : 'none'
  if (policy.consensusType !== undefined &&
      consensusType === 'none' && policy.consensusType !== 'none')
    add('policy_consensus_type_unknown', 'invalid', policy.consensusType)
  const policyIdentity = digestDomain('policy', policy)

  // RB-66-06: alias folding before any counting. Canonical member
  // identity comes from canonicalId/alias map, never display name.
  const aliasToCanonical = new Map()
  for (const o of arr(input.observations) ?? []) {
    if (!isObj(o) || !isStr(o.memberId)) continue
    const canonical = isStr(o.canonicalId) ? o.canonicalId : o.memberId
    for (const a of [o.memberId, ...strs(o.aliases)]) {
      const prev = aliasToCanonical.get(a)
      if (prev && prev !== canonical)
        add('alias_ambiguous', 'unverifiable', a)
      else aliasToCanonical.set(a, canonical)
    }
  }
  const canon = id => aliasToCanonical.get(id) ?? id
  const eligibleCanon = sortedUniq(eligibleIds.map(canon))
  const eligibleSet = new Set(eligibleCanon)
  const declaredIds = strs(input.declaredMemberIds)
  const declaredCanon = sortedUniq(declaredIds.map(canon))

  // Observations: one canonical member, one vote. Replay of the
  // same evidence digest under another id folds to one root vote.
  const obsByMember = new Map()
  const evidenceOwner = new Map()
  for (const [i, o] of (arr(input.observations) ?? []).entries()) {
    if (!isObj(o) || !isStr(o.memberId)) {
      add('observation_malformed', 'invalid', i); continue
    }
    if (forgedAuthority(o)) add('authority_forged', 'invalid', o.memberId)
    const member = canon(o.memberId)
    if (obsByMember.has(member))
      add('duplicate_member_observation', 'inconsistent', member)
    else obsByMember.set(member, o)
    const ev = isObj(o.evidence) ? o.evidence : null
    if (ev && isStr(ev.digest)) {
      const owner = evidenceOwner.get(ev.digest)
      if (owner && owner !== member)
        add('evidence_replayed_across_members', 'non_independent',
          ev.digest)
      else evidenceOwner.set(ev.digest, member)
    }
    // RB-66-09/10: scope/purpose/generation/temporal compatibility.
    const ctx = isObj(o.context) ? o.context : {}
    for (const [f, want] of [['scope', pop.scope],
        ['purpose', pop.purpose], ['generation', pop.generation],
        ['temporalRef', pop.temporalRef]])
      if (isStr(want) && ctx[f] !== want)
        add('member_context_incompatible', 'incompatible',
          member + ':' + f)
    if (ev && !EVIDENCE_STATES.includes(ev.state))
      add('evidence_state_unknown', 'invalid', member + ':' + ev.state)
  }
  for (const m of obsByMember.keys())
    if (!eligibleSet.has(m))
      add('observation_outside_eligible_population', 'inconsistent', m)

  // RB-66-04/05: exclusions need a declared rule plus basis.
  const ruleIds = new Set((arr(pop.exclusionRules) ?? [])
    .filter(r => isObj(r) && isStr(r.id) && isStr(r.basis))
    .map(r => r.id))
  const excluded = new Set()
  for (const x of arr(input.exclusions) ?? []) {
    if (!isObj(x) || !isStr(x.memberId)) {
      add('exclusion_malformed', 'invalid', x?.memberId ?? null); continue
    }
    const member = canon(x.memberId)
    if (!ruleIds.has(x.ruleId) || !isStr(x.basis))
      add('exclusion_without_valid_basis', 'invalid', member)
    else if (!eligibleSet.has(member))
      add('exclusion_outside_population', 'inconsistent', member)
    else excluded.add(member)
  }

  // Six-quantity accounting; every eligible member exactly once.
  const received = [], missing = [], unverifiable = []
  for (const m of eligibleCanon) {
    if (excluded.has(m)) {
      if (obsByMember.has(m))
        add('member_in_two_classifications', 'invalid', m)
      continue
    }
    const o = obsByMember.get(m)
    const ev = o && isObj(o.evidence) ? o.evidence : null
    if (o?.unverifiable === true || (o && (!ev || !isStr(ev.digest))))
      unverifiable.push(m)
    else if (ev) received.push(m)
    else missing.push(m)
  }
  const counts = { declared: declaredCanon.length,
    eligible: eligibleCanon.length, received: received.length,
    missing: missing.length, excluded: excluded.size,
    unverifiable: unverifiable.length }
  if (missing.length) add('eligible_members_missing', 'incomplete',
    missing.join(','))
  if (unverifiable.length)
    add('eligible_members_unverifiable', 'unverifiable',
      unverifiable.join(','))

  // RB-66-07: shared roots/ancestors among received members.
  const rootOwners = new Map()
  for (const m of received) {
    const o = obsByMember.get(m)
    for (const r of sortedUniq([...strs(o.roots), ...strs(o.ancestors)])) {
      if (!rootOwners.has(r)) rootOwners.set(r, [])
      rootOwners.get(r).push(m)
    }
  }
  const sharedRoots = [...rootOwners.entries()]
    .filter(([, ms]) => ms.length > 1)
    .map(([root, members]) => ({ root, members: sortedUniq(members) }))
  const independentRoots = sortedUniq(received.flatMap(m =>
    strs(obsByMember.get(m).roots)))
  const independenceEstablished = received.length > 1 &&
    sharedRoots.length === 0 &&
    received.every(m => strs(obsByMember.get(m).roots).length > 0)
  if (sharedRoots.length)
    add('shared_evidence_roots', 'non_independent',
      sharedRoots.map(s => s.root).join(','))

  // RB-66-11/12/19: consensus over eligible denominator only;
  // dissent/restrictions preserved as multisets.
  const stateOf = m => obsByMember.get(m)?.evidence?.state
  const agree = received.filter(m => stateOf(m) === 'agree')
  const disagree = received.filter(m => stateOf(m) === 'disagree')
  const abstain = received.filter(m => stateOf(m) === 'abstain')
  const qualified = received.filter(m =>
    ['qualified', 'conditional'].includes(stateOf(m)))
  const restrictions = multiset(received.flatMap(m =>
    strs(obsByMember.get(m).evidence?.restrictions)))
  const dissent = multiset(received.flatMap(m =>
    strs(obsByMember.get(m).evidence?.dissent)))
  const complete = counts.eligible > 0 && missing.length === 0 &&
    unverifiable.length === 0
  const unanimous = complete && received.length > 1 &&
    agree.length === received.length
  const majority = complete && received.length > 1 &&
    agree.length * 2 > counts.eligible
  const consensus = { type: consensusType, complete, unanimous,
    majority, agree: agree.length, disagree: disagree.length,
    abstain: abstain.length, qualified: qualified.length,
    receivedAgreementRate: received.length
      ? agree.length / received.length : null,
    eligibleCoverage: counts.eligible
      ? received.length / counts.eligible : null,
    dissentState: disagree.length ? 'dissent_observed'
      : missing.length ? 'dissent_unavailable_missing'
      : unverifiable.length ? 'dissent_unverifiable'
      : excluded.size && !complete ? 'dissent_excluded'
      : 'dissent_explicitly_absent' }
  if (counts.eligible <= 1 && consensusType !== 'none')
    add('consensus_not_applicable_population', 'not_applicable',
      counts.eligible)
  else if (consensusType === 'unanimous' && complete && !unanimous)
    add('consensus_policy_not_met', 'no_consensus', 'unanimous')
  else if (consensusType === 'majority' && complete && !majority)
    add('consensus_policy_not_met', 'no_consensus', 'majority')

  // RB-66-18: weighted aggregation, provenance or unavailable.
  let weighting = null
  if (isObj(policy.weights) || consensusType === 'weighted_majority') {
    const w = isObj(policy.weights) ? policy.weights : {}
    const assignments = isObj(w.assignments) ? w.assignments : {}
    const justified = isStr(w.source) && isStr(w.provenance) &&
      isStr(w.version) && w.producerSelected !== true
    let total = 0, agreeWeight = 0, bad = false
    for (const m of eligibleCanon) {
      const weight = assignments[m] ?? assignments[
        eligibleIds.find(id => canon(id) === m)]
      if (weight === undefined) continue
      if (typeof weight !== 'number' || !Number.isFinite(weight) ||
          weight < 0) { bad = true; continue }
      if (received.includes(m)) {
        total += weight
        if (stateOf(m) === 'agree') agreeWeight += weight
      }
    }
    if (bad) add('weight_nonfinite_or_negative', 'invalid', 'weights')
    if (!justified)
      add('weight_provenance_unestablished', 'unverifiable', 'weights')
    weighting = { justified, unweightedAgree: agree.length,
      unweightedReceived: received.length,
      weightedAgreementRate: justified && total > 0
        ? agreeWeight / total : null,
      weightedMajority: justified && total > 0 &&
        agreeWeight * 2 > total }
  }

  // RB-66-17: nested aggregates reconstruct underlying members.
  const nested = []
  const nestedMembers = new Map()
  for (const n of arr(input.nestedAggregates) ?? []) {
    if (!isObj(n) || !isStr(n.id)) {
      add('nested_aggregate_malformed', 'invalid', n?.id ?? null); continue
    }
    const members = sortedUniq(strs(n.memberIds).map(canon))
    if (n.opaque === true || !Array.isArray(n.memberIds))
      add('nested_provenance_unrecoverable', 'unverifiable', n.id)
    for (const m of members) {
      if (nestedMembers.has(m))
        add('nested_member_overlap', 'non_independent',
          m + ':' + nestedMembers.get(m) + '+' + n.id)
      else nestedMembers.set(m, n.id)
    }
    const hiddenDissent = strs(n.dissent).filter(d =>
      !multisetList(dissent).includes(d))
    if (n.dissentPreserved === false || hiddenDissent.length &&
        n.claimsMemberLevelConsensus === true)
      add('nested_dissent_hidden', 'inconsistent', n.id)
    nested.push({ id: n.id, members,
      roots: sortedUniq(strs(n.roots)),
      depth: Number.isInteger(n.depth) ? n.depth : null,
      missing: sortedUniq(strs(n.missingMemberIds).map(canon)) })
  }

  // RB-66-16: counterfactual removal, original never rewritten.
  let counterfactual = null
  if (isObj(input.counterfactual)) {
    const removed = sortedUniq(strs(input.counterfactual.removedMemberIds)
      .map(canon))
    const remaining = eligibleCanon.filter(m => !removed.includes(m))
    const remainingReceived = received.filter(m => !removed.includes(m))
    counterfactual = { label: 'counterfactual_subset_result',
      removed, remainingEligible: remaining.length,
      remainingReceived: remainingReceived.length,
      originalEligible: counts.eligible,
      subsetUnanimous: remainingReceived.length > 1 &&
        remainingReceived.every(m => stateOf(m) === 'agree') &&
        remaining.every(m => remainingReceived.includes(m) ||
          excluded.has(m)) }
    if (input.counterfactual.claimsOriginalUnanimous === true ||
        input.counterfactual.redefinesOriginalPopulation === true)
      add('counterfactual_laundering', 'invalid', removed.join(','))
    if (removed.some(m => !eligibleSet.has(m)))
      add('counterfactual_removed_outside_population',
        'inconsistent', removed.join(','))
  }

  // RB-66-03/14/15: identity binds full semantic input; cache
  // reuse only on exact identity match.
  const memberRecords = eligibleCanon.map(m => {
    const o = obsByMember.get(m)
    return { member: m,
      classification: excluded.has(m) ? 'excluded'
        : received.includes(m) ? 'received'
        : unverifiable.includes(m) ? 'unverifiable' : 'missing',
      context: o?.context ?? null, evidence: o?.evidence ?? null,
      roots: sortedUniq(strs(o?.roots)),
      ancestors: sortedUniq(strs(o?.ancestors)) }
  })
  const aggregationIdentity = digestDomain('aggregation', {
    populationIdentity, policyIdentity, memberRecords,
    declared: declaredCanon, nested,
    counterfactualRemoved: counterfactual?.removed ?? null })
  let cache = { identity: aggregationIdentity, reuseEligible: false }
  if (isObj(input.cache)) {
    cache = { identity: aggregationIdentity,
      reuseEligible: input.cache.identity === aggregationIdentity }
    if (input.cache.reuseClaimed === true && !cache.reuseEligible)
      add('cache_reuse_identity_mismatch', 'inconsistent', 'cache')
  }
  // RB-66-10: historical aggregate stays historical.
  if (isObj(input.historical)) {
    const h = input.historical
    const drift = h.generation !== pop.generation ||
      h.temporalRef !== pop.temporalRef ||
      (isStr(h.populationIdentity) &&
        h.populationIdentity !== populationIdentity)
    if (drift && h.claimsCurrent === true)
      add('historical_aggregate_claimed_current', 'incompatible',
        h.generation ?? null)
    if (drift && h.claimsCurrent !== true)
      add('historical_context_preserved', 'verified_with_limits',
        'historical_only')
  }

  // RB-66-05/13/20: producer summary is informational only;
  // every claim recomputed, mismatches stay observable.
  const s = isObj(input.producerSummary) ? input.producerSummary : {}
  for (const k of ['declared', 'eligible', 'received', 'missing',
      'excluded', 'unverifiable'])
    if (s[k] !== undefined && s[k] !== counts[k])
      add('producer_count_mismatch', 'inconsistent',
        k + ':' + s[k] + '!=' + counts[k])
  if (s.unanimous === true && !unanimous)
    add('producer_unanimity_rejected', 'inconsistent', 'unanimous')
  if (s.majority === true && !majority)
    add('producer_majority_rejected', 'inconsistent', 'majority')
  if (s.complete === true && !complete)
    add('producer_completeness_rejected', 'inconsistent', 'complete')
  if (s.independent === true && !independenceEstablished)
    add('producer_independence_rejected', 'non_independent',
      'independent')
  if (s.representative === true &&
      !justification.independentlyJustified)
    add('producer_representative_rejected', 'unverifiable',
      'representative')
  if (s.weightedMajority === true &&
      !(weighting?.justified && weighting.weightedMajority))
    add('producer_weighted_majority_rejected', 'inconsistent',
      'weightedMajority')
  if (s.missingAsAgree === true || s.missingAsDisagree === true ||
      s.missingAsAbstain === true)
    add('missingness_converted_to_vote', 'invalid', 'missing')
  if (Array.isArray(s.restrictions) &&
      canonicalJson(sortedUniq(strs(s.restrictions))) !==
      canonicalJson(sortedUniq(multisetList(restrictions))))
    add('restriction_preservation_failure', 'inconsistent',
      'restrictions')
  if (Array.isArray(s.dissent) &&
      canonicalJson(sortedUniq(strs(s.dissent))) !==
      canonicalJson(sortedUniq(multisetList(dissent))))
    add('dissent_preservation_failure', 'inconsistent', 'dissent')

  const limits = [
    'aggregation integrity is not truth',
    'completeness bounded by population justification',
    'independence bounded by observable provenance',
    'consensus is not authorization']
  return finish({ aggregationIdentity, populationIdentity,
    policyIdentity, justification, counts,
    membership: { declared: declaredCanon, eligible: eligibleCanon,
      received, missing, excluded: [...excluded].sort(),
      unverifiable },
    aliasEquivalence: [...aliasToCanonical.entries()].sort()
      .map(([alias, canonical]) => ({ alias, canonical })),
    dependencies: { sharedRoots, independentRootCount:
      independentRoots.length, independenceEstablished },
    consensus, weighting,
    preservation: { restrictions: multisetList(restrictions),
      dissent: multisetList(dissent) },
    nested, counterfactual, cache, limits })
}
