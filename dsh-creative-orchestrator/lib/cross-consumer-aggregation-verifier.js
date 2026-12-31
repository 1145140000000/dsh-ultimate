// Round 66 independent verifier (RB-66-20): imports no
// production logic. Raw inputs are re-derived with this file's
// own canonicalization, classification and identity code;
// producer summaries and the production result are never
// trusted. A correctly calculated aggregate over an unjustified
// denominator is rejected here exactly as in production.
import { createHash } from 'node:crypto'

const VERDICTS = ['verified', 'verified_with_limits', 'incomplete',
  'unverifiable', 'inconsistent', 'incompatible',
  'non_independent', 'invalid', 'no_consensus', 'not_applicable']
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'unverifiable', 'incomplete', 'non_independent',
  'not_applicable', 'no_consensus', 'verified_with_limits',
  'verified']
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = v => typeof v === 'string' && v.length > 0
const list = v => Array.isArray(v) ? v : []
const strings = v => list(v).filter(str)
const uniqSorted = v => [...new Set(v)].sort()

function canon(v, depth = 0) {
  if (depth > 32) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v))
      return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (Array.isArray(v))
    return '[' + v.map(x => canon(x, depth + 1)).join(',') + ']'
  const parts = []
  for (const k of Object.keys(v).sort()) {
    if (v[k] === undefined) continue
    parts.push(JSON.stringify(k.normalize('NFC')) + ':' +
      canon(v[k], depth + 1))
  }
  return '{' + parts.join(',') + '}'
}
const digest = (domain, v) => createHash('sha256')
  .update('DSH-CROSS-CONSUMER-AGGREGATION-V1:' + domain + '\0' +
    canon(v)).digest('hex')

export function verifyCrossConsumerAggregation(input, result) {
  const mismatches = []
  const bad = (code, detail) => mismatches.push({ code, detail })
  if (!obj(input) || !obj(result)) {
    bad('malformed', 'input/result not object')
    return finish(mismatches)
  }
  if (result.schemaVersion !== 'dsh-cross-consumer-aggregation/1')
    bad('schema_version', result.schemaVersion ?? null)
  if (!VERDICTS.includes(result.verdict))
    bad('verdict_vocabulary', result.verdict ?? null)
  const auth = obj(result.authority) ? result.authority : {}
  if (Object.values(auth).some(v => v !== false) ||
      Object.keys(auth).length === 0)
    bad('authority_not_all_false', 'authority')

  const pop = obj(input.population) ? input.population : {}
  const alias = new Map()
  for (const o of list(input.observations)) {
    if (!obj(o) || !str(o.memberId)) continue
    const canonical = str(o.canonicalId) ? o.canonicalId : o.memberId
    for (const a of [o.memberId, ...strings(o.aliases)])
      if (!alias.has(a)) alias.set(a, canonical)
  }
  const fold = id => alias.get(id) ?? id
  const eligible = uniqSorted(strings(pop.eligibleMemberIds).map(fold))
  const declared = uniqSorted(strings(input.declaredMemberIds).map(fold))
  const obs = new Map()
  for (const o of list(input.observations))
    if (obj(o) && str(o.memberId) && !obs.has(fold(o.memberId)))
      obs.set(fold(o.memberId), o)
  const rules = new Set(list(pop.exclusionRules)
    .filter(r => obj(r) && str(r.id) && str(r.basis)).map(r => r.id))
  const excluded = new Set()
  for (const x of list(input.exclusions))
    if (obj(x) && str(x.memberId) && rules.has(x.ruleId) &&
        str(x.basis) && eligible.includes(fold(x.memberId)))
      excluded.add(fold(x.memberId))
  const received = [], missing = [], unverifiable = []
  for (const m of eligible) {
    if (excluded.has(m)) continue
    const o = obs.get(m)
    const ev = o && obj(o.evidence) ? o.evidence : null
    if (o?.unverifiable === true || (o && (!ev || !str(ev.digest))))
      unverifiable.push(m)
    else if (ev) received.push(m)
    else missing.push(m)
  }
  const counts = { declared: declared.length,
    eligible: eligible.length, received: received.length,
    missing: missing.length, excluded: excluded.size,
    unverifiable: unverifiable.length }
  for (const k of Object.keys(counts))
    if (result.counts?.[k] !== counts[k])
      bad('count_mismatch', k + ':' + result.counts?.[k] +
        '!=' + counts[k])
  if (counts.eligible !== counts.received + counts.missing +
      counts.excluded + counts.unverifiable)
    bad('accounting_identity', 'eligible partition')

  const rootOwners = new Map()
  for (const m of received)
    for (const r of uniqSorted([...strings(obs.get(m).roots),
        ...strings(obs.get(m).ancestors)])) {
      if (!rootOwners.has(r)) rootOwners.set(r, [])
      rootOwners.get(r).push(m)
    }
  const shared = [...rootOwners.values()].some(ms => ms.length > 1)
  const independence = received.length > 1 && !shared &&
    received.every(m => strings(obs.get(m).roots).length > 0)
  if (result.dependencies?.independenceEstablished !== independence)
    bad('independence_mismatch', String(independence))

  const agree = received.filter(m =>
    obs.get(m)?.evidence?.state === 'agree').length
  const complete = counts.eligible > 0 && !missing.length &&
    !unverifiable.length
  const unanimous = complete && received.length > 1 &&
    agree === received.length
  const majority = complete && received.length > 1 &&
    agree * 2 > counts.eligible
  if (result.consensus?.unanimous !== unanimous)
    bad('unanimous_mismatch', String(unanimous))
  if (result.consensus?.majority !== majority)
    bad('majority_mismatch', String(majority))
  if (result.consensus?.complete !== complete)
    bad('complete_mismatch', String(complete))

  // Identity re-derivation from raw semantic input.
  const populationIdentity = digest('population', {
    id: pop.id ?? null, scope: pop.scope ?? null,
    purpose: pop.purpose ?? null,
    selectionCriteria: pop.selectionCriteria ?? null,
    eligibilityRules: strings(pop.eligibilityRules),
    generation: pop.generation ?? null,
    temporalRef: pop.temporalRef ?? null,
    eligibleMemberIds: uniqSorted(strings(pop.eligibleMemberIds)),
    exclusionRules: list(pop.exclusionRules)
      .map(r => ({ id: r?.id ?? null, basis: r?.basis ?? null })) })
  if (result.populationIdentity !== populationIdentity)
    bad('population_identity_mismatch', 'population')
  const policyIdentity = digest('policy',
    obj(input.policy) ? input.policy : {})
  if (result.policyIdentity !== policyIdentity)
    bad('policy_identity_mismatch', 'policy')
  const memberRecords = eligible.map(m => {
    const o = obs.get(m)
    return { member: m,
      classification: excluded.has(m) ? 'excluded'
        : received.includes(m) ? 'received'
        : unverifiable.includes(m) ? 'unverifiable' : 'missing',
      context: o?.context ?? null, evidence: o?.evidence ?? null,
      roots: uniqSorted(strings(o?.roots)),
      ancestors: uniqSorted(strings(o?.ancestors)) }
  })
  const nested = list(input.nestedAggregates)
    .filter(n => obj(n) && str(n.id))
    .map(n => ({ id: n.id,
      members: uniqSorted(strings(n.memberIds).map(fold)),
      roots: uniqSorted(strings(n.roots)),
      depth: Number.isInteger(n.depth) ? n.depth : null,
      missing: uniqSorted(strings(n.missingMemberIds).map(fold)) }))
  const removed = obj(input.counterfactual)
    ? uniqSorted(strings(input.counterfactual.removedMemberIds)
        .map(fold)) : null
  const aggregationIdentity = digest('aggregation', {
    populationIdentity, policyIdentity, memberRecords,
    declared, nested, counterfactualRemoved: removed })
  if (result.aggregationIdentity !== aggregationIdentity)
    bad('aggregation_identity_mismatch', 'aggregation')

  // Verdict must follow precedence over retained classifications,
  // and a verified verdict cannot coexist with failure findings.
  const classes = uniqSorted(list(result.findings)
    .map(f => f?.verdict).filter(v => VERDICTS.includes(v)))
  if (canon(classes) !== canon(uniqSorted(
      list(result.classifications).filter(v => VERDICTS.includes(v)))))
    bad('classifications_mismatch', classes.join(','))
  const expected = PRECEDENCE.find(v => classes.includes(v)) ??
    (list(result.limits).length ? 'verified_with_limits' : 'verified')
  if (result.verdict !== expected)
    bad('verdict_precedence_mismatch',
      result.verdict + '!=' + expected)
  if (['verified', 'verified_with_limits'].includes(result.verdict) &&
      (missing.length || unverifiable.length))
    bad('verified_despite_incomplete_population', result.verdict)
  return finish(mismatches, { counts, aggregationIdentity })
}
function finish(mismatches, extra = {}) {
  return { verified: mismatches.length === 0, mismatches, ...extra,
    authority: { recoveryAuthorized: false, repairAuthorized: false,
      reauthorizationAuthorized: false, trustUpgraded: false,
      capabilityRestored: false, hostAttested: false,
      authorizes: false } }
}
