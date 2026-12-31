// Round 65 (GPT backend review RB-65-01..16): cross-consumer
// evidence dependency isolation and adversarial dependency
// recontextualization. Core ruling: evidence dependency
// conclusions are consumer-context-bound and cannot be
// transferred, reinterpreted, aggregated or reused across
// consumers without independently proving validity in the
// receiving context. A conclusion established for one consumer
// is not a conclusion established for another. Pure
// deterministic: no fs, no network, no clocks, no randomness,
// no input mutation. Evidence-only: authority flags
// structurally false, tool count unchanged (277).
import { createHash } from 'node:crypto'

export const CONSUMER_DEPENDENCY_VERSION =
  'dsh-consumer-dependency-isolation/1'
export const VERDICTS = Object.freeze([
  'ISOLATED_ESTABLISHED', 'SHARED_ANCESTRY_ESTABLISHED',
  'FOREIGN_CONTEXT_REJECTED', 'RECONTEXTUALIZATION_REJECTED',
  'UNRESOLVED_DEPENDENCY', 'INCOMPLETE_CONTEXT',
  'IDENTITY_COLLISION', 'INVALID_DEPENDENCY'])
export const RELATIONS = Object.freeze([
  'derived-from', 'depends-on', 'shares-ancestor-with',
  'corroborates', 'independent-of'])
const DEPENDENCY_RELATIONS = new Set(
  ['derived-from', 'depends-on', 'shares-ancestor-with'])
const CONTEXT_FIELDS = ['id', 'boundary', 'scope', 'purpose',
  'generation', 'temporalRef', 'populationId', 'policyVersion']
const TOP_FIELDS = new Set(['schemaVersion', 'consumers',
  'sources', 'evaluations', 'aggregation', 'authority'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-CONSUMER-DEPENDENCY-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forgedAuthority = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

// RB-65-01: consumer identity is derived from canonical context
// fields, never from a producer label, cache key or display name.
export const consumerContextOf = c => Object.fromEntries(
  CONTEXT_FIELDS.map(f => [f, isStr(c?.[f]) ? c[f] : null]))
export const consumerIdentityOf = c =>
  digestDomain('consumer-context', consumerContextOf(c))
// RB-65-10: cache identity binds every semantically relevant
// field; a graph hash alone never validates reuse.
export const cacheIdentityOf = fields =>
  digestDomain('cache', fields ?? null)

export function evaluateConsumerDependencyIsolation(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  if (!isObj(input)) {
    add('malformed_input', 'UNRESOLVED_DEPENDENCY', 'input not object')
    return finish(findings, null)
  }
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k))
      add('unknown_top_field', 'INVALID_DEPENDENCY', k)
  if (input.schemaVersion !== CONSUMER_DEPENDENCY_VERSION)
    add('schema_version_mismatch', 'UNRESOLVED_DEPENDENCY',
      String(input.schemaVersion ?? null))
  if (forgedAuthority(input))
    add('authority_forged', 'INVALID_DEPENDENCY', 'input')

  // RB-65-01/15: consumer population; duplicate ids with
  // conflicting context collide, never resolved by ordering.
  const consumers = new Map()
  for (const [i, c] of (arr(input.consumers) ?? []).entries()) {
    if (!isObj(c) || !isStr(c.id)) {
      add('consumer_malformed', 'INCOMPLETE_CONTEXT', String(i)); continue
    }
    if (forgedAuthority(c))
      add('authority_forged', 'INVALID_DEPENDENCY', c.id)
    const missing = CONTEXT_FIELDS.filter(f => !isStr(c[f]))
    if (missing.length)
      add('consumer_context_incomplete', 'INCOMPLETE_CONTEXT',
        c.id + ':' + missing.join(','))
    const identity = consumerIdentityOf(c)
    if (isStr(c.declaredIdentity) && c.declaredIdentity !== identity)
      add('consumer_identity_forged', 'IDENTITY_COLLISION', c.id)
    const prev = consumers.get(c.id)
    if (prev && prev.identity !== identity)
      add('consumer_identity_collision', 'IDENTITY_COLLISION', c.id)
    else if (!prev) consumers.set(c.id, { raw: c, identity })
  }
  if (consumers.size === 0)
    add('no_consumers', 'INCOMPLETE_CONTEXT', 'consumers missing/empty')

  // RB-65-06: alias resolution; one alias mapping to two
  // canonical sources is ambiguous and establishes nothing.
  const aliasToCanonical = new Map()
  const ambiguousAliases = new Set()
  for (const s of arr(input.sources) ?? []) {
    if (!isObj(s) || !isStr(s.alias) || !isStr(s.canonicalSourceId)) {
      add('source_malformed', 'UNRESOLVED_DEPENDENCY',
        String(s?.alias ?? null)); continue
    }
    const prev = aliasToCanonical.get(s.alias)
    if (prev && prev !== s.canonicalSourceId) {
      ambiguousAliases.add(s.alias)
      add('alias_ambiguous', 'UNRESOLVED_DEPENDENCY', s.alias)
    } else aliasToCanonical.set(s.alias, s.canonicalSourceId)
  }
  const canonicalOf = alias =>
    ambiguousAliases.has(alias) ? null
      : (aliasToCanonical.get(alias) ?? null)

  const evaluations = []
  const edgeRelationByPair = new Map()
  const unionCanonical = new Map() // canonical -> Set(consumerId)
  const allRestrictions = new Set()
  const allDissent = new Set()

  for (const [i, ev] of (arr(input.evaluations) ?? []).entries()) {
    if (!isObj(ev) || !isStr(ev.consumerId)) {
      add('evaluation_malformed', 'INCOMPLETE_CONTEXT', String(i)); continue
    }
    const consumer = consumers.get(ev.consumerId)
    if (!consumer) {
      add('evaluation_consumer_unknown', 'INCOMPLETE_CONTEXT', ev.consumerId)
      continue
    }
    const ctx = consumer.raw
    if (forgedAuthority(ev))
      add('authority_forged', 'INVALID_DEPENDENCY', ev.consumerId)
    // RB-65-02/03/08: transferred or copied conclusions are
    // foreign-context observations, never receiving proof --
    // stricter source policy does not change this.
    if (isStr(ev.transferredFrom) && ev.transferredFrom !== ev.consumerId)
      add('foreign_context_transfer', 'FOREIGN_CONTEXT_REJECTED',
        ev.transferredFrom + '->' + ev.consumerId)
    const claimed = isObj(ev.claimed) ? ev.claimed : {}
    if (isStr(claimed.sourceConsumerId) &&
        claimed.sourceConsumerId !== ev.consumerId)
      add('classification_laundering', 'FOREIGN_CONTEXT_REJECTED',
        claimed.sourceConsumerId + '->' + ev.consumerId)
    // RB-65-09: generation / temporal binding.
    if (isStr(ev.generation) && ev.generation !== ctx.generation)
      add('generation_drift', 'UNRESOLVED_DEPENDENCY', ev.consumerId)
    if (isStr(ev.temporalRef) && ev.temporalRef !== ctx.temporalRef)
      add('temporal_drift', 'UNRESOLVED_DEPENDENCY', ev.consumerId)
    if (isStr(ev.populationId) && ev.populationId !== ctx.populationId)
      add('population_substitution', 'FOREIGN_CONTEXT_REJECTED',
        ev.consumerId)

    // Population reconstruction from raw aliases (RB-65-06/07).
    const population = strs(ev.population)
    const canonicalSet = new Set()
    let unresolved = 0
    for (const alias of population) {
      const canon = canonicalOf(alias)
      if (!canon) { unresolved++; continue }
      canonicalSet.add(canon)
      if (!unionCanonical.has(canon)) unionCanonical.set(canon, new Set())
      unionCanonical.get(canon).add(ev.consumerId)
    }
    if (unresolved > 0)
      add('population_alias_unresolved', 'UNRESOLVED_DEPENDENCY',
        ev.consumerId + ':' + unresolved)
    const populationComplete = ev.populationComplete === true &&
      unresolved === 0 && isStr(ev.populationId) &&
      ev.populationId === ctx.populationId
    if (!populationComplete)
      add('population_incomplete', 'UNRESOLVED_DEPENDENCY', ev.consumerId)

    // RB-65-04: canonical edge semantics; corroborates never
    // implies independent-of; independent-of needs evidence.
    const adjacency = new Map()
    const forbidden = new Set(strs(ctx.policy?.forbiddenRelations))
    for (const e of arr(ev.edges) ?? []) {
      if (!isObj(e) || !isStr(e.from) || !isStr(e.to) ||
          !RELATIONS.includes(e.relation)) {
        add('edge_malformed', 'INVALID_DEPENDENCY', ev.consumerId); continue
      }
      if (isStr(e.consumerId) && e.consumerId !== ev.consumerId)
        add('edge_foreign_context', 'FOREIGN_CONTEXT_REJECTED',
          e.from + '->' + e.to)
      if (isStr(e.generation) && e.generation !== ctx.generation)
        add('edge_generation_drift', 'UNRESOLVED_DEPENDENCY',
          e.from + '->' + e.to)
      const pair = [canonicalOf(e.from) ?? e.from,
        canonicalOf(e.to) ?? e.to].sort().join('\0')
      const prevRel = edgeRelationByPair.get(pair)
      if (prevRel && prevRel !== e.relation &&
          (DEPENDENCY_RELATIONS.has(prevRel) !==
           DEPENDENCY_RELATIONS.has(e.relation) ||
           e.relation === 'independent-of' ||
           prevRel === 'independent-of'))
        add('edge_recontextualized', 'RECONTEXTUALIZATION_REJECTED', pair)
      else if (!prevRel) edgeRelationByPair.set(pair, e.relation)
      if (forbidden.has(e.relation))
        add('policy_forbidden_relation', 'INVALID_DEPENDENCY',
          ev.consumerId + ':' + e.relation)
      if (e.relation === 'independent-of' && e.supportingEvidence !== true)
        add('independent_of_unsubstantiated', 'UNRESOLVED_DEPENDENCY',
          e.from + '->' + e.to)
      if (DEPENDENCY_RELATIONS.has(e.relation)) {
        const from = canonicalOf(e.from) ?? e.from
        const to = canonicalOf(e.to) ?? e.to
        if (!adjacency.has(from)) adjacency.set(from, new Set())
        adjacency.get(from).add(to)
        if (e.relation === 'shares-ancestor-with') {
          if (!adjacency.has(to)) adjacency.set(to, new Set())
          adjacency.get(to).add(from)
        }
      }
    }
    // Shared ancestry inside this consumer's closure (RB-65-05).
    const reach = start => {
      const seen = new Set([start]); const stack = [start]
      while (stack.length) {
        for (const n of adjacency.get(stack.pop()) ?? [])
          if (!seen.has(n)) { seen.add(n); stack.push(n) }
      }
      return seen
    }
    const members = [...canonicalSet].sort()
    const sharedAncestors = new Set()
    for (let a = 0; a < members.length; a++)
      for (let b = a + 1; b < members.length; b++) {
        const ra = reach(members[a])
        for (const n of reach(members[b]))
          if (ra.has(n) && n !== members[a] && n !== members[b])
            sharedAncestors.add(n)
        if (ra.has(members[b]) || reach(members[b]).has(members[a]))
          sharedAncestors.add(
            ra.has(members[b]) ? members[b] : members[a])
      }
    if (sharedAncestors.size)
      add('shared_ancestry', 'SHARED_ANCESTRY_ESTABLISHED',
        ev.consumerId + ':' + [...sharedAncestors].sort().join(','))

    // RB-65-12: restrictions/dissent preserved, never stripped.
    const restrictions = strs(ev.restrictions)
    const dissent = strs(ev.dissent)
    restrictions.forEach(r => allRestrictions.add(r))
    dissent.forEach(d => allDissent.add(d))
    const claimedRestrictions = new Set(strs(claimed.restrictions))
    if (restrictions.some(r => !claimedRestrictions.has(r)) ||
        dissent.some(d => !new Set(strs(claimed.dissent)).has(d)))
      add('dissent_restriction_stripped',
        'RECONTEXTUALIZATION_REJECTED', ev.consumerId)

    // RB-65-10: cache identity must bind the full context.
    if (isObj(ev.cache)) {
      const expected = cacheIdentityOf({
        consumerIdentity: consumer.identity,
        population: [...canonicalSet].sort(),
        edges: (arr(ev.edges) ?? []).map(e =>
          [e?.from ?? null, e?.to ?? null, e?.relation ?? null]).sort(),
        policyVersion: ctx.policyVersion,
        generation: ctx.generation, temporalRef: ctx.temporalRef })
      if (ev.cache.key !== expected)
        add('cache_identity_incomplete', 'FOREIGN_CONTEXT_REJECTED',
          ev.consumerId)
    }
    // RB-65-13: counterfactual bound to its own consumer.
    if (isObj(ev.counterfactual)) {
      const cf = ev.counterfactual
      if (cf.consumerId !== ev.consumerId ||
          cf.populationId !== ctx.populationId ||
          cf.generation !== ctx.generation)
        add('counterfactual_foreign_context',
          'FOREIGN_CONTEXT_REJECTED', ev.consumerId)
      if (cf.mutatesHistory === true)
        add('counterfactual_mutates_history', 'INVALID_DEPENDENCY',
          ev.consumerId)
    }
    // RB-65-14: producer summary never trusted.
    if (typeof claimed.independentSourceCount === 'number' &&
        claimed.independentSourceCount !== canonicalSet.size)
      add('producer_summary_forged', 'INVALID_DEPENDENCY', ev.consumerId)
    if (claimed.independenceEstablished === true &&
        (sharedAncestors.size > 0 || !populationComplete ||
         unresolved > 0))
      add('independence_claim_unestablished', 'UNRESOLVED_DEPENDENCY',
        ev.consumerId)

    evaluations.push({
      consumerId: ev.consumerId,
      consumerIdentity: consumer.identity,
      populationCount: population.length,
      canonicalSourceCount: canonicalSet.size,
      canonicalSources: members,
      sharedAncestors: [...sharedAncestors].sort(),
      populationComplete,
      restrictions: [...restrictions].sort(),
      dissent: [...dissent].sort() })
  }

  // RB-65-05/11: union overlap observation only -- it neither
  // enlarges any consumer's scope nor manufactures consensus.
  const crossConsumerShared = [...unionCanonical.entries()]
    .filter(([, cs]) => cs.size > 1).map(([c]) => c).sort()
  if (crossConsumerShared.length)
    add('cross_consumer_shared_ancestry',
      'SHARED_ANCESTRY_ESTABLISHED', crossConsumerShared.join(','))
  const agg = isObj(input.aggregation) ? input.aggregation : null
  if (agg) {
    if (agg.consensusEstablished === true ||
        agg.independentConfirmation === true ||
        agg.universalVerdict === true)
      add('aggregation_consensus_fabricated',
        'RECONTEXTUALIZATION_REJECTED', 'aggregation')
    const aggRestrictions = new Set(strs(agg.restrictions))
    if ([...allRestrictions].some(r => !aggRestrictions.has(r)) ||
        [...allDissent].some(d => !new Set(strs(agg.dissent)).has(d)))
      add('aggregation_dissent_stripped',
        'RECONTEXTUALIZATION_REJECTED', 'aggregation')
    if (typeof agg.distinctCanonicalSourceCount === 'number' &&
        agg.distinctCanonicalSourceCount !== unionCanonical.size)
      add('aggregation_count_forged', 'INVALID_DEPENDENCY', 'aggregation')
  }

  return finish(findings, {
    evaluations: evaluations.sort((a, b) =>
      a.consumerId.localeCompare(b.consumerId)),
    consumerCount: consumers.size,
    distinctCanonicalSourceCount: unionCanonical.size,
    crossConsumerSharedAncestors: crossConsumerShared,
    restrictions: [...allRestrictions].sort(),
    dissent: [...allDissent].sort(),
    consensusEstablished: false,
    independentConfirmation: false })
}

function finish(findings, body) {
  const sorted = [...findings].sort((a, b) =>
    (a.code + a.detail).localeCompare(b.code + b.detail))
  const rank = ['INVALID_DEPENDENCY', 'IDENTITY_COLLISION',
    'RECONTEXTUALIZATION_REJECTED', 'FOREIGN_CONTEXT_REJECTED',
    'INCOMPLETE_CONTEXT', 'UNRESOLVED_DEPENDENCY',
    'SHARED_ANCESTRY_ESTABLISHED']
  const verdict = rank.find(v => sorted.some(f => f.verdict === v)) ??
    'ISOLATED_ESTABLISHED'
  const report = {
    schemaVersion: CONSUMER_DEPENDENCY_VERSION,
    verdict, findings: sorted, ...(body ?? {}),
    authority: authorityAllFalse() }
  report.reportDigest = digestDomain('report',
    { ...report, reportDigest: undefined })
  return report
}
