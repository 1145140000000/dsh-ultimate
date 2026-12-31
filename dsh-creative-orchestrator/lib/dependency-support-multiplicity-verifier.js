// Round 71 independent verifier: zero production imports. Raw
// re-derivation via reachability sets and equivalence partitions
// (different computation from production path enumeration):
// counts, fragility, SPOF, identities, finding codes, verdict.
import { createHash } from 'node:crypto'
const VERSION = 'dsh-dependency-support-multiplicity/1'
const FOLDING = 'folding/1'
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 && v.length <= 100000
const arr = v => Array.isArray(v) && v.length <= 10000 ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
function canon(v, d = 0, seen = new Set()) {
  if (d > 32) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v)) return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null' }
  if (seen.has(v)) return '"__cycle__"'
  seen.add(v)
  const out = Array.isArray(v)
    ? '[' + v.map(x => canon(x, d + 1, seen)).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
        canon(v[k], d + 1, seen)).join(',') + '}'
  seen.delete(v); return out
}
const digest = (domain, v) => createHash('sha256')
  .update('DSH-SUPPORT-MULTIPLICITY-V1:' + domain + '\0' + canon(v))
  .digest('hex')
const record = s => ({
  generation: s.generation ?? null, populationId: s.populationId ?? null,
  populationDefinition: s.populationDefinition ?? null,
  consumerContextId: s.consumerContextId ?? null,
  consumerContextDefinition: s.consumerContextDefinition ?? null,
  scope: s.scope ?? null, purpose: s.purpose ?? null,
  temporalRef: s.temporalRef ?? null, historical: s.historical === true,
  claims: (arr(s.claims) ?? []).map(c => isObj(c) ? {
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null, conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() } : null),
  restrictions: strs(s.restrictions).sort(),
  qualifications: strs(s.qualifications).sort(),
  dissent: strs(s.dissent).sort(),
  dependencyRoots: strs(s.dependencyRoots).sort(),
  upstreamDependencies: strs(s.upstreamDependencies).sort(),
  underlyingSourceId: s.underlyingSourceId ?? null })
const BOUNDARY = ['populationId', 'populationDefinition',
  'consumerContextId', 'consumerContextDefinition', 'scope', 'purpose']

export function verifySupportMultiplicity(input, result) {
  const mismatches = []
  const bad = m => mismatches.push(m)
  if (!isObj(input) || !isObj(result)) return { verified: false,
    mismatches: ['malformed'] }
  const codes = []
  const add = (code, verdict) => codes.push([code, verdict])
  if (input.schemaVersion !== VERSION) add('schema_version_mismatch', 'invalid')
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid')
  const sources = arr(input.sources) ?? []
  const consumer = isObj(input.consumer) ? input.consumer : null
  if (!sources.length || !consumer) add('empty_composition', 'not_applicable')
  const byId = new Map(); const identities = {}; const owners = new Map()
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id)) { add('malformed_source', 'invalid'); continue }
    if (byId.has(s.id)) add('duplicate_source_id', 'invalid')
    byId.set(s.id, s)
    const identity = digest('source-chain', record(s))
    identities[s.id] = identity
    if (owners.has(identity) && owners.get(identity) !== s.id)
      add('alias_path_multiplication', 'inconsistent')
    owners.set(identity, s.id)
    if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
      add('source_identity_mismatch', 'inconsistent')
    if (s.historicalIdentity !== undefined &&
        isStr(s.declaredHistoricalIdentity) &&
        s.declaredHistoricalIdentity !== s.historicalIdentity)
      add('historical_identity_rewritten', 'inconsistent')
  }
  // Reachability via iterative expansion (verifier method).
  const reach = {}
  for (const id of byId.keys()) {
    let frontier = new Set(strs(byId.get(id).upstreamDependencies))
    const seen = new Set()
    while (frontier.size) {
      const next = new Set()
      for (const up of frontier) {
        if (!byId.has(up)) { add('dangling_dependency', 'inconsistent'); continue }
        if (up === id) add('cyclic_self_support', 'invalid')
        if (!seen.has(up)) { seen.add(up)
          for (const u2 of strs(byId.get(up).upstreamDependencies)) next.add(u2) }
      }
      frontier = next
    }
    reach[id] = seen
  }
  const elements = []
  let compositionIdentity = null, graphIdentity = null, multIdentity = null
  if (consumer) {
    const declared = strs(consumer.declaredSources)
    const declaredSet = new Set(declared)
    if (declaredSet.size !== declared.length)
      add('duplicate_declared_source', 'inconsistent')
    for (const id of declared)
      if (!byId.has(id)) add('unknown_declared_source', 'inconsistent')
    if (consumer.consensusClaim === true)
      add('consensus_from_multiplicity', 'no_consensus')
    if (consumer.trustPromoted === true)
      add('trust_promotion_from_multiplicity', 'no_consensus')
    if (consumer.autoRepair === true || consumer.autoPrune === true ||
        consumer.replacementSource)
      add('fragility_repair_escalation', 'invalid')
    if (consumer.decision !== undefined && consumer.decision !== null)
      add('consumer_decision_claimed', 'invalid')
    if (consumer.independenceClaim === true)
      add('independence_declaration_untrusted', 'non_independent')
    const applicable = s => {
      let ok = true
      for (const f of BOUNDARY)
        if (isStr(consumer[f]) && isStr(s[f]) && s[f] !== consumer[f]) {
          add(f.startsWith('population') ? 'population_mixing'
            : f.startsWith('consumerContext') ? 'consumer_context_mixing'
            : 'boundary_mixing', 'incompatible'); ok = false }
      if (s.historical === true || s.superseded === true || s.retired === true) {
        add('historical_or_retired_path_in_current', 'incompatible'); ok = false }
      if (isStr(consumer.generation) && isStr(s.generation) &&
          s.generation !== consumer.generation) {
        add('cross_generation_duplication', 'incompatible'); ok = false }
      if (isStr(consumer.temporalRef) && isStr(s.temporalRef) &&
          s.temporalRef !== consumer.temporalRef) {
        add('temporal_boundary_substitution', 'incompatible'); ok = false }
      return ok }
    const predicates = new Set()
    for (const c of arr(consumer.claims) ?? [])
      if (isObj(c) && isStr(c.predicate)) predicates.add(c.predicate)
    for (const id of declaredSet)
      for (const c of arr(byId.get(id)?.claims) ?? [])
        if (isObj(c) && isStr(c.predicate)) predicates.add(c.predicate)
    for (const predicate of [...predicates].sort()) {
      const partition = new Map()
      for (const id of [...declaredSet].sort()) {
        const s = byId.get(id); if (!s) continue
        if (!(arr(s.claims) ?? []).some(c => isObj(c) && c.predicate === predicate)) continue
        if (!applicable(s)) continue
        if (!partition.has(identities[id])) partition.set(identities[id], {
          id, identity: identities[id], roots: strs(s.dependencyRoots).sort(),
          upstream: [...reach[id]].sort(),
          underlying: isStr(s.underlyingSourceId) ? s.underlyingSourceId : null,
          provenanceComplete: s.provenanceComplete === true })
      }
      const paths = [...partition.values()]
      const refs = new Set()
      for (const c of arr(consumer.claims) ?? [])
        if (isObj(c) && c.predicate === predicate)
          for (const r of strs(c.dependsOn)) refs.add(r)
      const claimed = isObj(consumer.claimedSupport)
        ? consumer.claimedSupport[predicate] : undefined
      const declaredSupportCount = typeof claimed === 'number' ? claimed : refs.size
      const sigs = new Set(paths.map(p => canon(
        { roots: p.roots, upstream: p.upstream, u: p.underlying })))
      const incompleteProv = paths.some(p => !p.provenanceComplete)
      let indep = 0; const used = new Set()
      for (const p of paths) {
        if (!p.provenanceComplete || !p.underlying) continue
        const keys = [...p.roots.map(r => 'root:' + r),
          ...p.upstream.map(u => 'up:' + u), 'src:' + p.underlying]
        if (keys.some(k => used.has(k))) continue
        keys.forEach(k => used.add(k)); indep++ }
      const counts = new Map()
      for (const p of paths)
        for (const n of new Set([...p.roots.map(r => 'root:' + r),
            ...p.upstream.map(u => 'up:' + u),
            ...(p.underlying ? ['src:' + p.underlying] : [])]))
          counts.set(n, (counts.get(n) ?? 0) + 1)
      const shared = [...counts].filter(([, n]) => n > 1).map(([k]) => k).sort()
      const spof = []
      const cand = new Set(paths.flatMap(p => ['id:' + p.id,
        ...p.roots.map(r => 'root:' + r), ...p.upstream.map(u => 'up:' + u),
        ...(p.underlying ? ['src:' + p.underlying] : [])]))
      for (const node of [...cand].sort())
        if (paths.length && !paths.some(p => node !== 'id:' + p.id &&
            !p.roots.some(r => node === 'root:' + r) &&
            !p.upstream.some(u => node === 'up:' + u) &&
            node !== 'src:' + p.underlying)) spof.push(node)
      let fragility
      if (!paths.length) fragility = 'unsupported'
      else if (paths.length === 1) fragility = 'single_supported'
      else if (incompleteProv) fragility = 'indeterminate'
      else if (indep >= 2 && indep === paths.length && !shared.length)
        fragility = 'multi_supported_independent'
      else fragility = 'multi_supported_but_shared'
      if (!paths.length) add('zero_support_element', 'incomplete')
      if (incompleteProv && paths.length > 1)
        add('independence_indeterminate', 'non_independent')
      if (typeof claimed === 'number' && claimed > indep)
        add('producer_count_inflated', 'inconsistent')
      if (consumer.claimedNoSinglePointOfFailure === true && spof.length)
        add('single_point_of_failure_concealed', 'inconsistent')
      if (consumer.claimedRedundant === true &&
          (fragility === 'single_supported' || fragility === 'unsupported'))
        add('redundancy_declaration_false', 'inconsistent')
      elements.push({ predicate,
        elementIdentity: digest('element', { predicate,
          populationId: consumer.populationId ?? null,
          consumerContextId: consumer.consumerContextId ?? null,
          generation: consumer.generation ?? null,
          temporalRef: consumer.temporalRef ?? null }),
        declaredSupportCount, establishedSupportCount: paths.length,
        structurallyDistinctPathCount: sigs.size,
        independenceEstablishedCount: indep,
        foldedPathIdentities: paths.map(p => p.identity).sort(),
        sharedAncestorIdentities: shared,
        singlePointsOfFailure: spof.sort(), dominatorFindings: spof.sort(),
        vertexCutSize: !paths.length ? 0 : spof.length ? 1 : Math.min(2, paths.length),
        fragilityClassification: fragility })
    }
    compositionIdentity = digest('composition', {
      members: [...declaredSet].sort().map(id => identities[id] ?? null),
      consumer: { populationId: consumer.populationId ?? null,
        consumerContextId: consumer.consumerContextId ?? null,
        generation: consumer.generation ?? null,
        temporalRef: consumer.temporalRef ?? null } })
    graphIdentity = digest('graph', {
      nodes: [...byId.keys()].sort().map(id => identities[id]),
      edges: [...byId.keys()].sort().map(id =>
        [id, strs(byId.get(id).upstreamDependencies).sort()]) })
    multIdentity = digest('multiplicity', { compositionIdentity,
      dependencyGraphIdentity: graphIdentity, foldingRulesVersion: FOLDING,
      elements: elements.map(e => [e.predicate, e.establishedSupportCount,
        e.structurallyDistinctPathCount, e.independenceEstablishedCount,
        e.fragilityClassification, e.foldedPathIdentities]) })
    const cache = isObj(input.cache) ? input.cache : null
    if (cache) {
      if (isStr(cache.foldingRulesVersion) && cache.foldingRulesVersion !== FOLDING)
        add('cache_algorithm_version_substitution', 'inconsistent')
      if (isStr(cache.declaredIdentity) && cache.declaredIdentity !== multIdentity)
        add('cache_identity_underbound', 'inconsistent') }
    const summary = isObj(input.producerSummary) ? input.producerSummary : null
    if (summary)
      for (const e of elements)
        for (const k of ['establishedSupportCount',
            'structurallyDistinctPathCount', 'independenceEstablishedCount',
            'fragilityClassification'])
          if (isObj(summary[e.predicate]) &&
              summary[e.predicate][k] !== undefined &&
              canon(summary[e.predicate][k]) !== canon(e[k]))
            add('producer_summary_mismatch', 'inconsistent')
  }
  let verdict = 'verified'
  for (const v of PRECEDENCE)
    if (codes.some(([, x]) => x === v)) { verdict = v; break }
  if (verdict === 'verified' && codes.length) verdict = 'verified_with_limits'
  if (result.verdict !== verdict) bad('verdict:' + result.verdict + '!=' + verdict)
  if (result.decision !== null) bad('decision')
  if (!isObj(result.authority) ||
      Object.values(result.authority).some(v => v !== false)) bad('authority')
  if (canon(result.sourceIdentities ?? {}) !== canon(identities)) bad('identities')
  if ((result.compositionIdentity ?? null) !== compositionIdentity) bad('compositionIdentity')
  if ((result.dependencyGraphIdentity ?? null) !== graphIdentity) bad('graphIdentity')
  if ((result.multiplicityIdentity ?? null) !== multIdentity) bad('multiplicityIdentity')
  if (canon(result.semanticElements ?? []) !== canon(elements)) bad('elements')
  const expectedCodes = codes.map(([c]) => c).sort()
  const actualCodes = (arr(result.findings) ?? [])
    .map(f => f?.code).sort()
  if (canon(expectedCodes) !== canon(actualCodes)) bad('findingCodes')
  return { verified: mismatches.length === 0, mismatches }
}
