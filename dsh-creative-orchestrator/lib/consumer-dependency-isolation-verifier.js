// Round 65 independent verifier: does not import the production
// module. Re-derives consumer identities, alias resolution,
// shared ancestry, cross-consumer overlap and every finding code
// from the raw fixture with its own canonicalization and digest,
// then compares against the production report. A polished or
// forged report is rejected.
import { createHash } from 'node:crypto'

const canon = v => v === null || typeof v !== 'object'
  ? JSON.stringify(v)
  : Array.isArray(v)
    ? '[' + v.map(canon).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
        .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
const dig = (domain, v) => createHash('sha256')
  .update('DSH-CONSUMER-DEPENDENCY-V1:' + domain + '\0' + canon(v))
  .digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0
const list = v => Array.isArray(v) ? v : []
const REL = ['derived-from', 'depends-on', 'shares-ancestor-with',
  'corroborates', 'independent-of']
const DEP = new Set(REL.slice(0, 3))
const FIELDS = ['id', 'boundary', 'scope', 'purpose', 'generation',
  'temporalRef', 'populationId', 'policyVersion']

export function verifyConsumerDependencyReport(input, report) {
  const problems = []
  if (!isObj(input) || !isObj(report))
    return { verified: false, problems: ['malformed'] }
  if (report.schemaVersion !== 'dsh-consumer-dependency-isolation/1')
    problems.push('schema')
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority')
  if (report.consensusEstablished !== false ||
      report.independentConfirmation !== false)
    problems.push('consensus_flag')

  const codes = new Set()
  const forged = o => isObj(o?.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forged(input)) codes.add('authority_forged')
  const TOP = ['schemaVersion', 'consumers', 'sources',
    'evaluations', 'aggregation', 'authority']
  for (const k of Object.keys(input))
    if (!TOP.includes(k)) codes.add('unknown_top_field')
  if (input.schemaVersion !== 'dsh-consumer-dependency-isolation/1')
    codes.add('schema_version_mismatch')

  const consumers = new Map()
  for (const c of list(input.consumers)) {
    if (!isObj(c) || !isStr(c.id)) { codes.add('consumer_malformed'); continue }
    if (forged(c)) codes.add('authority_forged')
    if (FIELDS.some(f => !isStr(c[f])))
      codes.add('consumer_context_incomplete')
    const identity = dig('consumer-context',
      Object.fromEntries(FIELDS.map(f => [f, isStr(c[f]) ? c[f] : null])))
    if (isStr(c.declaredIdentity) && c.declaredIdentity !== identity)
      codes.add('consumer_identity_forged')
    const prev = consumers.get(c.id)
    if (prev && prev.identity !== identity)
      codes.add('consumer_identity_collision')
    else if (!prev) consumers.set(c.id, { raw: c, identity })
  }
  if (consumers.size === 0) codes.add('no_consumers')

  const alias = new Map(); const ambiguous = new Set()
  for (const s of list(input.sources)) {
    if (!isObj(s) || !isStr(s.alias) || !isStr(s.canonicalSourceId)) {
      codes.add('source_malformed'); continue
    }
    if (alias.has(s.alias) && alias.get(s.alias) !== s.canonicalSourceId) {
      ambiguous.add(s.alias); codes.add('alias_ambiguous')
    } else alias.set(s.alias, s.canonicalSourceId)
  }
  const canonOf = a => ambiguous.has(a) ? null : (alias.get(a) ?? null)

  const pairRel = new Map()
  const union = new Map()
  const allR = new Set(); const allD = new Set()
  const expectedEvals = []
  for (const ev of list(input.evaluations)) {
    if (!isObj(ev) || !isStr(ev.consumerId)) {
      codes.add('evaluation_malformed'); continue
    }
    const consumer = consumers.get(ev.consumerId)
    if (!consumer) { codes.add('evaluation_consumer_unknown'); continue }
    const ctx = consumer.raw
    if (forged(ev)) codes.add('authority_forged')
    if (isStr(ev.transferredFrom) && ev.transferredFrom !== ev.consumerId)
      codes.add('foreign_context_transfer')
    const claimed = isObj(ev.claimed) ? ev.claimed : {}
    if (isStr(claimed.sourceConsumerId) &&
        claimed.sourceConsumerId !== ev.consumerId)
      codes.add('classification_laundering')
    if (isStr(ev.generation) && ev.generation !== ctx.generation)
      codes.add('generation_drift')
    if (isStr(ev.temporalRef) && ev.temporalRef !== ctx.temporalRef)
      codes.add('temporal_drift')
    if (isStr(ev.populationId) && ev.populationId !== ctx.populationId)
      codes.add('population_substitution')
    const population = list(ev.population).filter(isStr)
    const canonSet = new Set(); let unresolved = 0
    for (const a of population) {
      const c = canonOf(a)
      if (!c) { unresolved++; continue }
      canonSet.add(c)
      if (!union.has(c)) union.set(c, new Set())
      union.get(c).add(ev.consumerId)
    }
    if (unresolved) codes.add('population_alias_unresolved')
    const complete = ev.populationComplete === true && !unresolved &&
      ev.populationId === ctx.populationId && isStr(ev.populationId)
    if (!complete) codes.add('population_incomplete')
    const adj = new Map()
    const forbidden = new Set(list(ctx.policy?.forbiddenRelations))
    for (const e of list(ev.edges)) {
      if (!isObj(e) || !isStr(e.from) || !isStr(e.to) ||
          !REL.includes(e.relation)) { codes.add('edge_malformed'); continue }
      if (isStr(e.consumerId) && e.consumerId !== ev.consumerId)
        codes.add('edge_foreign_context')
      if (isStr(e.generation) && e.generation !== ctx.generation)
        codes.add('edge_generation_drift')
      const pair = [canonOf(e.from) ?? e.from,
        canonOf(e.to) ?? e.to].sort().join('\0')
      const prev = pairRel.get(pair)
      if (prev && prev !== e.relation &&
          (DEP.has(prev) !== DEP.has(e.relation) ||
           e.relation === 'independent-of' ||
           prev === 'independent-of'))
        codes.add('edge_recontextualized')
      else if (!prev) pairRel.set(pair, e.relation)
      if (forbidden.has(e.relation)) codes.add('policy_forbidden_relation')
      if (e.relation === 'independent-of' && e.supportingEvidence !== true)
        codes.add('independent_of_unsubstantiated')
      if (DEP.has(e.relation)) {
        const f = canonOf(e.from) ?? e.from
        const t = canonOf(e.to) ?? e.to
        if (!adj.has(f)) adj.set(f, new Set())
        adj.get(f).add(t)
        if (e.relation === 'shares-ancestor-with') {
          if (!adj.has(t)) adj.set(t, new Set())
          adj.get(t).add(f)
        }
      }
    }
    const reach = s => {
      const seen = new Set([s]); const st = [s]
      while (st.length)
        for (const n of adj.get(st.pop()) ?? [])
          if (!seen.has(n)) { seen.add(n); st.push(n) }
      return seen
    }
    const members = [...canonSet].sort()
    const shared = new Set()
    for (let a = 0; a < members.length; a++)
      for (let b = a + 1; b < members.length; b++) {
        const ra = reach(members[a]); const rb = reach(members[b])
        for (const n of rb)
          if (ra.has(n) && n !== members[a] && n !== members[b])
            shared.add(n)
        if (ra.has(members[b])) shared.add(members[b])
        if (rb.has(members[a])) shared.add(members[a])
      }
    if (shared.size) codes.add('shared_ancestry')
    const restrictions = list(ev.restrictions).filter(isStr)
    const dissent = list(ev.dissent).filter(isStr)
    restrictions.forEach(r => allR.add(r))
    dissent.forEach(d => allD.add(d))
    if (restrictions.some(r => !list(claimed.restrictions).includes(r)) ||
        dissent.some(d => !list(claimed.dissent).includes(d)))
      codes.add('dissent_restriction_stripped')
    if (isObj(ev.cache)) {
      const expected = dig('cache', {
        consumerIdentity: consumer.identity,
        population: members,
        edges: list(ev.edges).map(e =>
          [e?.from ?? null, e?.to ?? null, e?.relation ?? null]).sort(),
        policyVersion: ctx.policyVersion,
        generation: ctx.generation, temporalRef: ctx.temporalRef })
      if (ev.cache.key !== expected) codes.add('cache_identity_incomplete')
    }
    if (isObj(ev.counterfactual)) {
      const cf = ev.counterfactual
      if (cf.consumerId !== ev.consumerId ||
          cf.populationId !== ctx.populationId ||
          cf.generation !== ctx.generation)
        codes.add('counterfactual_foreign_context')
      if (cf.mutatesHistory === true)
        codes.add('counterfactual_mutates_history')
    }
    if (typeof claimed.independentSourceCount === 'number' &&
        claimed.independentSourceCount !== canonSet.size)
      codes.add('producer_summary_forged')
    if (claimed.independenceEstablished === true &&
        (shared.size || !complete || unresolved))
      codes.add('independence_claim_unestablished')
    expectedEvals.push({
      consumerId: ev.consumerId, consumerIdentity: consumer.identity,
      populationCount: population.length,
      canonicalSourceCount: canonSet.size, canonicalSources: members,
      sharedAncestors: [...shared].sort(), populationComplete: complete,
      restrictions: [...restrictions].sort(),
      dissent: [...dissent].sort() })
  }
  const cross = [...union.entries()].filter(([, s]) => s.size > 1)
    .map(([c]) => c).sort()
  if (cross.length) codes.add('cross_consumer_shared_ancestry')
  const agg = isObj(input.aggregation) ? input.aggregation : null
  if (agg) {
    if (agg.consensusEstablished === true ||
        agg.independentConfirmation === true ||
        agg.universalVerdict === true)
      codes.add('aggregation_consensus_fabricated')
    if ([...allR].some(r => !list(agg.restrictions).includes(r)) ||
        [...allD].some(d => !list(agg.dissent).includes(d)))
      codes.add('aggregation_dissent_stripped')
    if (typeof agg.distinctCanonicalSourceCount === 'number' &&
        agg.distinctCanonicalSourceCount !== union.size)
      codes.add('aggregation_count_forged')
  }

  const reportCodes = new Set(list(report.findings).map(f => f?.code))
  for (const c of codes) if (!reportCodes.has(c)) problems.push('missing:' + c)
  for (const c of reportCodes) if (!codes.has(c)) problems.push('extra:' + c)
  expectedEvals.sort((a, b) => a.consumerId.localeCompare(b.consumerId))
  if (canon(expectedEvals) !== canon(list(report.evaluations)))
    problems.push('evaluations')
  if (report.consumerCount !== consumers.size) problems.push('consumerCount')
  if (report.distinctCanonicalSourceCount !== union.size)
    problems.push('distinctCanonicalSourceCount')
  if (canon(cross) !== canon(list(report.crossConsumerSharedAncestors)))
    problems.push('crossConsumerSharedAncestors')
  const { reportDigest, ...rest } = report
  if (reportDigest !== dig('report', rest)) problems.push('reportDigest')
  return { verified: problems.length === 0, problems }
}
