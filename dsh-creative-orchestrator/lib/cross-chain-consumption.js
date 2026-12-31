// Round 69 (GPT backend review GPT-R69, RB-69-01..16):
// cross-chain decision-chain consumption integrity and evidence
// substitution resistance. A verified decision chain is evidence,
// not a credential: consuming it in another chain requires
// independently re-deriving its exact identity, semantic record,
// restrictions, qualifications, population, consumer context,
// generation, temporal bounds and dependency closure. Validity,
// consumability and composition validity never collapse into one
// boolean, and none of them is authority. Pure deterministic:
// no fs, no network, no clocks, no randomness, no input
// mutation. Producer summaries and declared verdicts/identities
// are never trusted. Tool count unchanged (277), decision null,
// authority structurally false, no consensus creation.
import { createHash } from 'node:crypto'

export const CROSS_CHAIN_VERSION = 'dsh-cross-chain-consumption/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
export const LIMITS = Object.freeze({
  maxItems: 10000, maxStringLength: 100000, maxDepth: 32 })

export function canonicalJson(v, depth = 0, seen = new Set()) {
  if (depth > LIMITS.maxDepth) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v))
      return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (seen.has(v)) return '"__cycle__"'
  seen.add(v)
  const out = Array.isArray(v)
    ? '[' + v.map(x => canonicalJson(x, depth + 1, seen)).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
        canonicalJson(v[k], depth + 1, seen)).join(',') + '}'
  seen.delete(v)
  return out
}
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-CROSS-CHAIN-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxItems ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
const multiset = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const dropped = (need, have) => {
  const h = multiset(have); const out = []
  for (const [k, n] of need) if ((h.get(k) ?? 0) < n) out.push(k)
  return out.sort() }
export const authorityAllFalse = () => ({
  releaseAuthorized: false, trustPromoted: false,
  autoRepairApplied: false, reauthorized: false,
  hostAttested: false, consensusCreated: false,
  decisionAuthorized: false })

// Semantic record of a source chain: everything identity must
// bind (RB-69-01). Declared identity, declared verdict, display
// metadata and producer summaries are explicitly non-semantic.
const semanticRecord = s => ({
  generation: s.generation ?? null,
  populationId: s.populationId ?? null,
  populationDefinition: s.populationDefinition ?? null,
  consumerContextId: s.consumerContextId ?? null,
  consumerContextDefinition: s.consumerContextDefinition ?? null,
  scope: s.scope ?? null, purpose: s.purpose ?? null,
  temporalRef: s.temporalRef ?? null,
  historical: s.historical === true,
  claims: (arr(s.claims) ?? []).map(c => isObj(c) ? {
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null,
    conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() } : null),
  restrictions: strs(s.restrictions).sort(),
  qualifications: strs(s.qualifications).sort(),
  dissent: strs(s.dissent).sort(),
  dependencyRoots: strs(s.dependencyRoots).sort(),
  upstreamDependencies: strs(s.upstreamDependencies).sort() })
export const sourceIdentity = s =>
  digestDomain('source-chain', semanticRecord(s))

export function evaluateCrossChainConsumption(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  const finish = (extra = {}) => {
    let verdict = 'verified'
    for (const v of PRECEDENCE)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    if (verdict === 'verified' && findings.length)
      verdict = 'verified_with_limits'
    return { schemaVersion: CROSS_CHAIN_VERSION, verdict,
      findings, decision: null, authority: authorityAllFalse(),
      sourceIdentities: extra.sourceIdentities ?? {},
      compositionIdentity: extra.compositionIdentity ?? null,
      ...extra.public }
  }
  if (!isObj(input)) { add('malformed_input', 'invalid', 'not object')
    return finish() }
  if (input.schemaVersion !== CROSS_CHAIN_VERSION)
    add('schema_version_mismatch', 'invalid', String(input.schemaVersion))
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid', 'authority must be false')
  const sources = arr(input.sources) ?? []
  const consumer = isObj(input.consumer) ? input.consumer : null
  if (!sources.length || !consumer)
    add('empty_composition', 'not_applicable',
      'sources and consumer required')

  // Source reconstruction: identity re-derived, never declared.
  const byId = new Map()
  const identities = {}
  const identityOwners = new Map()
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id)) {
      add('malformed_source', 'invalid', 'source id'); continue }
    if (byId.has(s.id)) add('duplicate_source_id', 'invalid', s.id)
    byId.set(s.id, s)
    const identity = sourceIdentity(s)
    identities[s.id] = identity
    if (identityOwners.has(identity) &&
        identityOwners.get(identity) !== s.id)
      add('duplicate_source_alias', 'inconsistent',
        identityOwners.get(identity) + '/' + s.id)
    identityOwners.set(identity, s.id)
    if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
      add('source_identity_mismatch', 'inconsistent', s.id)
    for (const c of arr(s.claims) ?? [])
      if (!isObj(c) || !isStr(c.id) || !isStr(c.predicate) ||
          typeof c.strength !== 'number')
        add('malformed_claim', 'invalid', s.id)
  }

  // Cross-chain dependency graph over source chains: cycles and
  // dangling upstream references fail closed (RB-69-07).
  const visit = (id, stack) => {
    if (stack.has(id)) { add('dependency_cycle', 'invalid', id); return }
    const s = byId.get(id); if (!s) return
    stack.add(id)
    for (const up of strs(s.upstreamDependencies)) {
      if (!byId.has(up)) add('dangling_dependency', 'inconsistent',
        id + '->' + up)
      else visit(up, stack)
    }
    stack.delete(id)
  }
  for (const id of byId.keys()) visit(id, new Set())

  let publicExtra = {}
  let compositionIdentity = null
  if (consumer) {
    const declared = strs(consumer.declaredSources)
    const declaredSet = new Set(declared)
    if (declaredSet.size !== declared.length)
      add('duplicate_declared_source', 'inconsistent', 'declaredSources')
    for (const id of declared)
      if (!byId.has(id)) add('unknown_declared_source', 'inconsistent', id)
    if (consumer.orderSignificant === true &&
        Array.isArray(consumer.sourceOrder) &&
        canonicalJson(strs(consumer.sourceOrder)) !==
          canonicalJson(declared))
      add('source_order_mismatch', 'inconsistent', 'sourceOrder')

    // Downstream dependency references bind exact source claims.
    const usedSources = new Set()
    const ceiling = new Map()
    for (const id of declaredSet) {
      const s = byId.get(id); if (!s) continue
      for (const c of arr(s.claims) ?? [])
        if (isObj(c) && isStr(c.predicate) &&
            typeof c.strength === 'number')
          ceiling.set(c.predicate,
            Math.max(ceiling.get(c.predicate) ?? -Infinity, c.strength))
    }
    const claimOf = (chainId, claimId) =>
      (arr(byId.get(chainId)?.claims) ?? [])
        .find(c => isObj(c) && c.id === claimId)
    for (const c of arr(consumer.claims) ?? []) {
      if (!isObj(c) || !isStr(c.predicate) ||
          typeof c.strength !== 'number') {
        add('malformed_claim', 'invalid', 'consumer'); continue }
      const deps = strs(c.dependsOn)
      if (!deps.length)
        add('dependency_closure_incomplete', 'incomplete',
          c.predicate)
      for (const ref of deps) {
        const [chainId, claimId] = ref.split(':')
        if (!declaredSet.has(chainId)) {
          add(byId.has(chainId) ? 'source_substitution'
            : 'undeclared_source_dependency', 'inconsistent', ref)
          continue
        }
        usedSources.add(chainId)
        const target = claimOf(chainId, claimId)
        if (!target) add('dangling_dependency', 'inconsistent', ref)
        else if (target.predicate !== c.predicate)
          add('dependency_substitution', 'inconsistent', ref)
        else if (target.conditional === true &&
            c.conditional !== true)
          add('conditional_to_unconditional', 'inconsistent',
            c.predicate)
      }
      if (!ceiling.has(c.predicate))
        add('claim_not_in_source_closure', 'inconsistent', c.predicate)
      else if (c.strength > ceiling.get(c.predicate))
        add('claim_amplification', 'inconsistent', c.predicate)
    }
    for (const id of declaredSet)
      if (byId.has(id) && !usedSources.has(id) &&
          consumer.membershipExact !== false)
        add('membership_mismatch', 'inconsistent',
          'declared but unused: ' + id)

    // Inherited restriction / qualification / dissent closure.
    const inherited = field => {
      const m = new Map()
      for (const id of declaredSet) {
        const local = multiset(byId.get(id)?.[field])
        for (const [k, n] of local)
          m.set(k, Math.max(m.get(k) ?? 0, n))
      }
      return m
    }
    const lostR = dropped(inherited('restrictions'),
      consumer.restrictions)
    if (lostR.length) {
      const asMeta = lostR.filter(x =>
        strs(consumer.metadataRestrictions).includes(x))
      add(asMeta.length === lostR.length
        ? 'limitation_as_metadata' : 'restriction_loss',
        'inconsistent', lostR.join(','))
    }
    const lostQ = dropped(inherited('qualifications'),
      consumer.qualifications)
    if (lostQ.length)
      add('qualification_weakening', 'inconsistent', lostQ.join(','))
    const lostD = dropped(inherited('dissent'), consumer.dissent)
    if (lostD.length)
      add('dissent_suppression', 'inconsistent', lostD.join(','))
    // Claim-level restrictions must stay attached (RB-69-05).
    for (const id of declaredSet)
      for (const c of arr(byId.get(id)?.claims) ?? [])
        if (isObj(c) && strs(c.restrictions).length &&
            dropped(multiset(c.restrictions),
              consumer.restrictions).length)
          add('restriction_detached', 'inconsistent',
            id + ':' + c.id)
    if (consumer.conflictResolution === 'permissive' &&
        inherited('restrictions').size > 1)
      add('conflicting_restrictions_permissive', 'incompatible',
        'permissive resolution forbidden')

    // Population / context / generation / temporal isolation.
    const distinct = field => new Set([...declaredSet]
      .map(id => byId.get(id)?.[field]).filter(isStr))
    const checkField = (field, code) => {
      const vals = distinct(field)
      if (vals.size > 1) add(code, 'incompatible', field)
      else if (vals.size === 1 && isStr(consumer[field]) &&
          !vals.has(consumer[field])) add(code, 'incompatible', field)
    }
    checkField('populationId', 'population_incompatible')
    checkField('populationDefinition',
      'population_definition_mismatch')
    checkField('consumerContextId', 'consumer_context_incompatible')
    checkField('consumerContextDefinition',
      'consumer_context_incompatible')
    checkField('generation', 'generation_mismatch')
    checkField('scope', 'scope_incompatible')
    checkField('purpose', 'purpose_incompatible')
    if (isStr(consumer.populationId) &&
        distinct('populationId').size === 1 &&
        !distinct('populationId').has(consumer.populationId))
      add('population_broadening', 'incompatible', 'populationId')
    const historical = [...declaredSet]
      .some(id => byId.get(id)?.historical === true)
    if (historical && consumer.claimsCurrent === true)
      add('historical_as_current', 'incompatible', 'claimsCurrent')
    if (historical && !strs(consumer.restrictions)
        .some(x => x.startsWith('temporal:')))
      add('temporal_restriction_loss', 'inconsistent', 'temporal')
    if (isStr(consumer.temporalRef) &&
        distinct('temporalRef').size === 1 &&
        !distinct('temporalRef').has(consumer.temporalRef))
      add(consumer.claimsCurrent === true ? 'temporal_refresh'
        : 'temporal_reinterpretation', 'incompatible', 'temporalRef')
    for (const id of declaredSet)
      for (const t of strs(byId.get(id)?.temporalDependencies))
        if (!strs(consumer.temporalDependencies).includes(t))
          add('temporal_dependency_loss', 'inconsistent', t)

    // Independence / consensus fabrication (RB-69-10).
    const roots = new Set()
    for (const id of declaredSet)
      for (const r of strs(byId.get(id)?.dependencyRoots)) roots.add(r)
    if (typeof consumer.claimedIndependentCount === 'number' &&
        consumer.claimedIndependentCount > roots.size)
      add('independence_fabrication', 'non_independent',
        String(consumer.claimedIndependentCount))
    if (consumer.consensusClaim === true &&
        (inherited('dissent').size || inherited('restrictions').size ||
         roots.size < declaredSet.size))
      add('consensus_manufactured', 'no_consensus', 'cross-chain')
    if (consumer.decision !== undefined && consumer.decision !== null)
      add('consumer_decision_claimed', 'invalid', 'decision null')

    compositionIdentity = digestDomain('composition', {
      declaredSources: declared.map(id => identities[id] ?? null),
      consumer: {
        generation: consumer.generation ?? null,
        populationId: consumer.populationId ?? null,
        populationDefinition: consumer.populationDefinition ?? null,
        consumerContextId: consumer.consumerContextId ?? null,
        temporalRef: consumer.temporalRef ?? null,
        claims: consumer.claims ?? [],
        restrictions: strs(consumer.restrictions).sort(),
        qualifications: strs(consumer.qualifications).sort(),
        dissent: strs(consumer.dissent).sort() } })
    if (isStr(consumer.declaredCompositionIdentity) &&
        consumer.declaredCompositionIdentity !== compositionIdentity)
      add('composition_identity_mismatch', 'inconsistent', 'consumer')

    // Producer summaries recomputed, never trusted (RB-69-13).
    const summary = isObj(consumer.producerSummary)
      ? consumer.producerSummary : null
    if (summary) {
      const recomputed = {
        sourceCount: declaredSet.size,
        chainCount: declaredSet.size,
        crossChainValid: !findings.length,
        inheritedRestrictions:
          [...inherited('restrictions').keys()].sort(),
        dependencyClosure: [...usedSources].sort(),
        compositionIdentity }
      for (const [k, v] of Object.entries(recomputed))
        if (summary[k] !== undefined &&
            canonicalJson(summary[k]) !== canonicalJson(v))
          add('producer_summary_mismatch', 'inconsistent', k)
    }
    publicExtra = {
      declaredMembership: [...declaredSet].sort(),
      usedMembership: [...usedSources].sort(),
      inheritedRestrictions:
        [...inherited('restrictions').keys()].sort(),
      independentRootCount: roots.size }
  }
  return finish({ sourceIdentities: identities,
    compositionIdentity, public: publicExtra })
}
