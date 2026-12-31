// Round 71 (GPT backend review, RB-71-01..22): cross-chain
// evidence dependency support multiplicity and single-point-of-
// failure integrity. MultiplePaths != MultipleIndependentSources;
// StructuralRedundancy != EvidentiaryIndependence. Four counts are
// kept distinct per semantic element (declared / established /
// structurally distinct / independence-established); aliases,
// replays, shared ancestors, same underlying source and cross-
// generation duplicates fold before counting; producer counts
// never compute anything. Pure deterministic, tool count 277,
// decision null, authority all false.
import { createHash } from 'node:crypto'

export const SUPPORT_MULTIPLICITY_VERSION =
  'dsh-dependency-support-multiplicity/1'
export const FOLDING_RULES_VERSION = 'folding/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
export const FRAGILITY = Object.freeze(['unsupported',
  'single_supported', 'multi_supported_but_shared',
  'multi_supported_independent', 'indeterminate'])
const LIMITS = { maxItems: 10000, maxStringLength: 100000, maxDepth: 32 }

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
  .update('DSH-SUPPORT-MULTIPLICITY-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxItems ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
export const authorityAllFalse = () => ({
  releaseAuthorized: false, trustPromoted: false,
  autoRepairApplied: false, reauthorized: false,
  hostAttested: false, consensusCreated: false,
  decisionAuthorized: false, removalAuthorized: false,
  replacementAuthorized: false })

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
  upstreamDependencies: strs(s.upstreamDependencies).sort(),
  underlyingSourceId: s.underlyingSourceId ?? null })
export const sourceIdentity = s =>
  digestDomain('source-chain', semanticRecord(s))
const BOUNDARY = ['populationId', 'populationDefinition',
  'consumerContextId', 'consumerContextDefinition', 'scope',
  'purpose']

export function evaluateSupportMultiplicity(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  const finish = (extra = {}) => {
    let verdict = 'verified'
    for (const v of PRECEDENCE)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    if (verdict === 'verified' && findings.length)
      verdict = 'verified_with_limits'
    return { schemaVersion: SUPPORT_MULTIPLICITY_VERSION, verdict,
      findings, decision: null, authority: authorityAllFalse(),
      sourceIdentities: extra.sourceIdentities ?? {},
      compositionIdentity: extra.compositionIdentity ?? null,
      dependencyGraphIdentity: extra.dependencyGraphIdentity ?? null,
      multiplicityIdentity: extra.multiplicityIdentity ?? null,
      semanticElements: extra.semanticElements ?? [],
      limitations: [
        'multiple paths do not establish multiple independent sources',
        'structural redundancy is not evidentiary independence',
        'fragility characterization grants no repair, replacement, ' +
          'trust, consensus, or consumption authority'] }
  }
  if (!isObj(input)) { add('malformed_input', 'invalid', 'not object')
    return finish() }
  if (input.schemaVersion !== SUPPORT_MULTIPLICITY_VERSION)
    add('schema_version_mismatch', 'invalid', String(input.schemaVersion))
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid', 'authority must be false')
  const sources = arr(input.sources) ?? []
  const consumer = isObj(input.consumer) ? input.consumer : null
  if (!sources.length || !consumer)
    add('empty_composition', 'not_applicable', 'sources+consumer')

  const byId = new Map(); const identities = {}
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
      add('alias_path_multiplication', 'inconsistent',
        identityOwners.get(identity) + '/' + s.id)
    identityOwners.set(identity, s.id)
    if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
      add('source_identity_mismatch', 'inconsistent', s.id)
    if (s.historicalIdentity !== undefined &&
        isStr(s.declaredHistoricalIdentity) &&
        s.declaredHistoricalIdentity !== s.historicalIdentity)
      add('historical_identity_rewritten', 'inconsistent', s.id)
  }
  // Directed graph: cycles / dangling / SCC self-support.
  const upstreamClosure = id => {
    const seen = new Set(); const stack = [id]
    while (stack.length) {
      const cur = stack.pop()
      for (const up of strs(byId.get(cur)?.upstreamDependencies)) {
        if (!byId.has(up)) {
          add('dangling_dependency', 'inconsistent', cur + '->' + up)
          continue }
        if (up === id) add('cyclic_self_support', 'invalid', id)
        if (!seen.has(up)) { seen.add(up); stack.push(up) }
      }
    }
    return seen
  }
  const closures = {}
  for (const id of byId.keys()) closures[id] = upstreamClosure(id)

  if (!consumer) return finish({ sourceIdentities: identities })
  const declared = strs(consumer.declaredSources)
  const declaredSet = new Set(declared)
  if (declaredSet.size !== declared.length)
    add('duplicate_declared_source', 'inconsistent', 'declaredSources')
  for (const id of declared)
    if (!byId.has(id)) add('unknown_declared_source', 'inconsistent', id)
  if (consumer.consensusClaim === true)
    add('consensus_from_multiplicity', 'no_consensus', 'consumer')
  if (consumer.trustPromoted === true)
    add('trust_promotion_from_multiplicity', 'no_consensus', 'consumer')
  if (consumer.autoRepair === true || consumer.autoPrune === true ||
      consumer.replacementSource)
    add('fragility_repair_escalation', 'invalid', 'no repair')
  if (consumer.decision !== undefined && consumer.decision !== null)
    add('consumer_decision_claimed', 'invalid', 'decision null')
  if (consumer.independenceClaim === true)
    add('independence_declaration_untrusted', 'non_independent',
      'identifiers alone do not establish independence')

  // Applicable current paths: boundary-bound, not historical /
  // superseded / retired, generation+temporal matching consumer.
  const applicable = s => {
    let ok = true
    for (const f of BOUNDARY)
      if (isStr(consumer[f]) && isStr(s[f]) && s[f] !== consumer[f]) {
        add(f.startsWith('population') ? 'population_mixing'
          : f.startsWith('consumerContext') ? 'consumer_context_mixing'
          : 'boundary_mixing', 'incompatible', s.id + ':' + f)
        ok = false }
    if (s.historical === true || s.superseded === true ||
        s.retired === true) {
      add('historical_or_retired_path_in_current', 'incompatible', s.id)
      ok = false }
    if (isStr(consumer.generation) && isStr(s.generation) &&
        s.generation !== consumer.generation) {
      add('cross_generation_duplication', 'incompatible', s.id)
      ok = false }
    if (isStr(consumer.temporalRef) && isStr(s.temporalRef) &&
        s.temporalRef !== consumer.temporalRef) {
      add('temporal_boundary_substitution', 'incompatible', s.id)
      ok = false }
    return ok
  }
  const predicates = new Set()
  for (const c of arr(consumer.claims) ?? [])
    if (isObj(c) && isStr(c.predicate)) predicates.add(c.predicate)
  for (const id of declaredSet)
    for (const c of arr(byId.get(id)?.claims) ?? [])
      if (isObj(c) && isStr(c.predicate)) predicates.add(c.predicate)

  const semanticElements = []
  for (const predicate of [...predicates].sort()) {
    const paths = []
    const seenIdentity = new Set()
    for (const id of [...declaredSet].sort()) {
      const s = byId.get(id); if (!s) continue
      const supports = (arr(s.claims) ?? []).some(c =>
        isObj(c) && c.predicate === predicate)
      if (!supports) continue
      if (!applicable(s)) continue
      const identity = identities[id]
      if (seenIdentity.has(identity)) continue
      seenIdentity.add(identity)
      paths.push({ id, identity,
        roots: strs(s.dependencyRoots).sort(),
        upstream: [...closures[id]].sort(),
        underlying: isStr(s.underlyingSourceId)
          ? s.underlyingSourceId : null,
        provenanceComplete: s.provenanceComplete === true })
    }
    const declaredRefs = new Set()
    for (const c of arr(consumer.claims) ?? [])
      if (isObj(c) && c.predicate === predicate)
        for (const r of strs(c.dependsOn)) declaredRefs.add(r)
    const claimed = isObj(consumer.claimedSupport)
      ? consumer.claimedSupport[predicate] : undefined
    const declaredSupportCount =
      typeof claimed === 'number' ? claimed : declaredRefs.size
    const establishedSupportCount = paths.length
    const pathSigs = new Set(paths.map(p => canonicalJson(
      { roots: p.roots, upstream: p.upstream, u: p.underlying })))
    const structurallyDistinctPathCount = pathSigs.size
    // Independence: greedy disjoint roots+upstream+underlying,
    // provenance-complete only; incomplete => indeterminate.
    const provenanceIncomplete = paths.some(p => !p.provenanceComplete)
    let independenceEstablishedCount = 0
    const used = new Set()
    for (const p of paths) {
      if (!p.provenanceComplete || !p.underlying) continue
      const keys = [...p.roots.map(r => 'root:' + r),
        ...p.upstream.map(u => 'up:' + u), 'src:' + p.underlying]
      if (keys.some(k => used.has(k))) continue
      keys.forEach(k => used.add(k))
      independenceEstablishedCount++
    }
    const nodeCounts = new Map()
    for (const p of paths)
      for (const n of new Set([...p.roots.map(r => 'root:' + r),
          ...p.upstream.map(u => 'up:' + u),
          ...(p.underlying ? ['src:' + p.underlying] : [])]))
        nodeCounts.set(n, (nodeCounts.get(n) ?? 0) + 1)
    const sharedAncestors = [...nodeCounts]
      .filter(([, n]) => n > 1).map(([k]) => k).sort()
    // SPOF: node whose removal kills every path.
    const spof = []
    const candidates = new Set(paths.flatMap(p =>
      ['id:' + p.id, ...p.roots.map(r => 'root:' + r),
       ...p.upstream.map(u => 'up:' + u),
       ...(p.underlying ? ['src:' + p.underlying] : [])]))
    for (const node of [...candidates].sort()) {
      const survivors = paths.filter(p =>
        node !== 'id:' + p.id &&
        !p.roots.some(r => node === 'root:' + r) &&
        !p.upstream.some(u => node === 'up:' + u) &&
        node !== 'src:' + p.underlying)
      if (paths.length && !survivors.length) spof.push(node)
    }
    let fragilityClassification
    if (!paths.length) fragilityClassification = 'unsupported'
    else if (paths.length === 1) fragilityClassification = 'single_supported'
    else if (provenanceIncomplete)
      fragilityClassification = 'indeterminate'
    else if (independenceEstablishedCount >= 2 &&
        independenceEstablishedCount === paths.length &&
        !sharedAncestors.length)
      fragilityClassification = 'multi_supported_independent'
    else fragilityClassification = 'multi_supported_but_shared'
    if (!paths.length)
      add('zero_support_element', 'incomplete', predicate)
    if (provenanceIncomplete && paths.length > 1)
      add('independence_indeterminate', 'non_independent', predicate)
    if (typeof claimed === 'number' &&
        claimed > independenceEstablishedCount)
      add('producer_count_inflated', 'inconsistent',
        predicate + ':' + claimed)
    if (consumer.claimedNoSinglePointOfFailure === true && spof.length)
      add('single_point_of_failure_concealed', 'inconsistent', predicate)
    if (consumer.claimedRedundant === true &&
        (fragilityClassification === 'single_supported' ||
         fragilityClassification === 'unsupported'))
      add('redundancy_declaration_false', 'inconsistent', predicate)
    semanticElements.push({
      predicate,
      elementIdentity: digestDomain('element',
        { predicate, populationId: consumer.populationId ?? null,
          consumerContextId: consumer.consumerContextId ?? null,
          generation: consumer.generation ?? null,
          temporalRef: consumer.temporalRef ?? null }),
      declaredSupportCount, establishedSupportCount,
      structurallyDistinctPathCount, independenceEstablishedCount,
      foldedPathIdentities: paths.map(p => p.identity).sort(),
      sharedAncestorIdentities: sharedAncestors,
      singlePointsOfFailure: spof.sort(),
      dominatorFindings: spof.sort(),
      vertexCutSize: !paths.length ? 0 : spof.length ? 1
        : Math.min(2, paths.length),
      fragilityClassification })
  }
  const compositionIdentity = digestDomain('composition', {
    members: [...declaredSet].sort().map(id => identities[id] ?? null),
    consumer: { populationId: consumer.populationId ?? null,
      consumerContextId: consumer.consumerContextId ?? null,
      generation: consumer.generation ?? null,
      temporalRef: consumer.temporalRef ?? null } })
  const dependencyGraphIdentity = digestDomain('graph', {
    nodes: [...byId.keys()].sort().map(id => identities[id]),
    edges: [...byId.keys()].sort().map(id =>
      [id, strs(byId.get(id).upstreamDependencies).sort()]) })
  const multiplicityIdentity = digestDomain('multiplicity', {
    compositionIdentity, dependencyGraphIdentity,
    foldingRulesVersion: FOLDING_RULES_VERSION,
    elements: semanticElements.map(e => [e.predicate,
      e.establishedSupportCount, e.structurallyDistinctPathCount,
      e.independenceEstablishedCount, e.fragilityClassification,
      e.foldedPathIdentities]) })
  const cache = isObj(input.cache) ? input.cache : null
  if (cache) {
    if (isStr(cache.foldingRulesVersion) &&
        cache.foldingRulesVersion !== FOLDING_RULES_VERSION)
      add('cache_algorithm_version_substitution', 'inconsistent',
        cache.foldingRulesVersion)
    if (isStr(cache.declaredIdentity) &&
        cache.declaredIdentity !== multiplicityIdentity)
      add('cache_identity_underbound', 'inconsistent', 'cache')
  }
  const summary = isObj(input.producerSummary)
    ? input.producerSummary : null
  if (summary)
    for (const e of semanticElements)
      for (const k of ['establishedSupportCount',
          'structurallyDistinctPathCount',
          'independenceEstablishedCount', 'fragilityClassification'])
        if (isObj(summary[e.predicate]) &&
            summary[e.predicate][k] !== undefined &&
            canonicalJson(summary[e.predicate][k]) !==
              canonicalJson(e[k]))
          add('producer_summary_mismatch', 'inconsistent',
            e.predicate + ':' + k)
  return finish({ sourceIdentities: identities, compositionIdentity,
    dependencyGraphIdentity, multiplicityIdentity, semanticElements })
}
