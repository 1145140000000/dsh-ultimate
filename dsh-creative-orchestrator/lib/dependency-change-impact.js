// Round 72 (GPT backend review, RB-72-01..25): cross-chain
// evidence dependency change impact and counterfactual stability.
// UnchangedReportedMultiplicity != UnchangedDependencyStructure;
// UnchangedDependencyStructure != UnchangedSemanticClosure.
// Original and updated graphs are independently reconstructed;
// producer no-op/change/affected summaries never compute anything.
// Pure deterministic, tool count 277, decision null, authority
// all false.
import { createHash } from 'node:crypto'

export const CHANGE_IMPACT_VERSION = 'dsh-dependency-change-impact/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
export const CLASSIFICATIONS = Object.freeze(['no_change',
  'serialization_only', 'structural_change', 'semantic_change',
  'structural_and_semantic_change', 'indeterminate'])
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
  .update('DSH-CHANGE-IMPACT-V1:' + domain + '\0' +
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
  replacementAuthorized: false, rollbackAuthorized: false,
  changeApproved: false })

// Ordered lineage keeps order (semantically ordered); every other
// collection is a multiset sorted for permutation invariance.
const record = s => ({
  generation: s.generation ?? null,
  populationId: s.populationId ?? null,
  populationDefinition: s.populationDefinition ?? null,
  populationMembers: strs(s.populationMembers).sort(),
  excludedMembers: strs(s.excludedMembers).sort(),
  consumerContextId: s.consumerContextId ?? null,
  consumerContextDefinition: s.consumerContextDefinition ?? null,
  scope: s.scope ?? null, purpose: s.purpose ?? null,
  temporalRef: s.temporalRef ?? null,
  temporalStart: s.temporalStart ?? null,
  temporalEnd: s.temporalEnd ?? null,
  historical: s.historical === true,
  claims: (arr(s.claims) ?? []).filter(isObj).map(c => ({
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null, conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id))),
  restrictions: strs(s.restrictions).sort(),
  qualifications: strs(s.qualifications).sort(),
  dissent: strs(s.dissent).sort(),
  dependencyRoots: strs(s.dependencyRoots).sort(),
  upstreamDependencies: strs(s.upstreamDependencies).sort(),
  aliases: strs(s.aliases).sort(),
  lineage: strs(s.lineage),
  underlyingSourceId: s.underlyingSourceId ?? null })
export const sourceIdentity = s => digestDomain('source', record(s))

const FIELDS = [
  ['generation', 'generation_changed'],
  ['populationId', 'population_changed'],
  ['populationDefinition', 'population_changed'],
  ['populationMembers', 'population_changed'],
  ['excludedMembers', 'population_denominator_changed'],
  ['consumerContextId', 'consumer_context_changed'],
  ['consumerContextDefinition', 'consumer_context_changed'],
  ['scope', 'scope_changed'], ['purpose', 'purpose_changed'],
  ['temporalRef', 'temporal_boundary_changed'],
  ['temporalStart', 'temporal_boundary_changed'],
  ['temporalEnd', 'temporal_boundary_changed'],
  ['claims', 'claim_changed'],
  ['restrictions', 'restriction_changed'],
  ['qualifications', 'qualification_changed'],
  ['dissent', 'dissent_changed'],
  ['dependencyRoots', 'dependency_root_changed'],
  ['upstreamDependencies', 'upstream_dependency_changed'],
  ['aliases', 'alias_equivalence_changed'],
  ['lineage', 'lineage_changed'],
  ['underlyingSourceId', 'underlying_source_changed'],
  ['historical', 'historical_designation_changed']]
const SEMANTIC = new Set(['population_changed',
  'population_denominator_changed', 'consumer_context_changed',
  'scope_changed', 'purpose_changed', 'temporal_boundary_changed',
  'claim_changed', 'restriction_changed', 'qualification_changed',
  'dissent_changed', 'generation_changed',
  'historical_designation_changed'])

function buildComposition(comp, add, label) {
  const sources = arr(comp?.sources) ?? []
  const consumers = arr(comp?.consumers) ?? []
  const byId = new Map(); const identities = {}
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id)) {
      add('malformed_source', 'invalid', label); continue }
    if (byId.has(s.id)) add('duplicate_source_id', 'invalid',
      label + ':' + s.id)
    byId.set(s.id, s); identities[s.id] = sourceIdentity(s)
    if (isStr(s.declaredIdentity) && s.declaredIdentity !== identities[s.id])
      add('source_identity_mismatch', 'inconsistent', label + ':' + s.id)
    if (s.temporalRef === undefined && s.temporalStart === undefined)
      add('temporal_metadata_missing', 'incomplete', label + ':' + s.id)
    if (s.populationDefinition === undefined)
      add('population_definition_missing', 'incomplete', label + ':' + s.id)
  }
  // Alias equivalence ambiguity: one alias claimed by two sources
  // with different identities.
  const aliasOwner = new Map()
  for (const s of byId.values())
    for (const a of strs(s.aliases)) {
      if (aliasOwner.has(a) &&
          identities[aliasOwner.get(a)] !== identities[s.id])
        add('conflicting_alias_equivalence', 'inconsistent', a)
      aliasOwner.set(a, s.id)
    }
  const closure = id => {
    const seen = new Set(); const stack = [id]
    while (stack.length) {
      const cur = stack.pop()
      for (const up of strs(byId.get(cur)?.upstreamDependencies)) {
        if (!byId.has(up)) {
          add('malformed_dependency_endpoint', 'invalid',
            label + ':' + cur + '->' + up); continue }
        if (up === id) add('lineage_cycle', 'invalid', label + ':' + id)
        if (!seen.has(up)) { seen.add(up); stack.push(up) }
      }
    }
    return seen
  }
  const closures = {}
  for (const id of byId.keys()) closures[id] = closure(id)
  const consumerById = new Map()
  for (const c of consumers) {
    if (!isObj(c) || !isStr(c.id)) {
      add('malformed_consumer', 'invalid', label); continue }
    consumerById.set(c.id, c)
  }
  const compositionIdentity = digestDomain('composition', {
    generation: comp?.generation ?? null,
    members: [...byId.keys()].sort().map(id => identities[id]),
    consumers: [...consumerById.keys()].sort().map(id => {
      const c = consumerById.get(id)
      return [id, strs(c.declaredSources).sort(),
        c.populationId ?? null, c.consumerContextId ?? null,
        c.generation ?? null, c.temporalRef ?? null] }) })
  // Per-predicate support structure (Round 71 semantics, simplified
  // folding: identity dedup, disjoint roots/upstream/underlying).
  const predicates = new Set()
  for (const s of byId.values())
    for (const c of arr(s.claims) ?? [])
      if (isObj(c) && isStr(c.predicate)) predicates.add(c.predicate)
  const elements = {}
  for (const predicate of [...predicates].sort()) {
    const paths = []; const seenId = new Set()
    for (const id of [...byId.keys()].sort()) {
      const s = byId.get(id)
      if (!(arr(s.claims) ?? []).some(c =>
        isObj(c) && c.predicate === predicate)) continue
      if (seenId.has(identities[id])) continue
      seenId.add(identities[id])
      paths.push({ id, identity: identities[id],
        roots: strs(s.dependencyRoots).sort(),
        upstream: [...closures[id]].sort(),
        underlying: isStr(s.underlyingSourceId)
          ? s.underlyingSourceId : null })
    }
    const used = new Set(); let independence = 0
    for (const p of paths) {
      if (!p.underlying) continue
      const keys = [...p.roots.map(r => 'root:' + r),
        ...p.upstream.map(u => 'up:' + u), 'src:' + p.underlying]
      if (keys.some(k => used.has(k))) continue
      keys.forEach(k => used.add(k)); independence++
    }
    const candidates = new Set(paths.flatMap(p =>
      ['id:' + p.id, ...p.roots.map(r => 'root:' + r),
       ...p.upstream.map(u => 'up:' + u),
       ...(p.underlying ? ['src:' + p.underlying] : [])]))
    const spof = []
    for (const node of [...candidates].sort()) {
      const survivors = paths.filter(p => node !== 'id:' + p.id &&
        !p.roots.some(r => node === 'root:' + r) &&
        !p.upstream.some(u => node === 'up:' + u) &&
        node !== 'src:' + p.underlying)
      if (paths.length && !survivors.length) spof.push(node)
    }
    elements[predicate] = {
      establishedSupportCount: paths.length,
      independenceEstablishedCount: independence,
      pathIdentities: paths.map(p => p.identity).sort(),
      singlePointsOfFailure: spof,
      dominators: spof,
      vertexCutSize: !paths.length ? 0 : spof.length ? 1
        : Math.min(2, paths.length),
      minimumCutMembers: spof.length ? spof
        : paths.map(p => 'id:' + p.id).sort() }
  }
  return { byId, identities, closures, consumerById,
    compositionIdentity, elements }
}

export function evaluateDependencyChangeImpact(input) {
  const findings = []
  const add = (code, verdict, detail) => {
    if (!findings.some(f => f.code === code && f.detail === detail))
      findings.push({ code, verdict, detail }) }
  const finish = (extra = {}) => {
    let verdict = 'verified'
    for (const v of PRECEDENCE)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    if (verdict === 'verified' && findings.length)
      verdict = 'verified_with_limits'
    return { schemaVersion: CHANGE_IMPACT_VERSION, verdict, findings,
      decision: null, authority: authorityAllFalse(),
      classification: extra.classification ?? 'indeterminate',
      originalCompositionIdentity:
        extra.originalCompositionIdentity ?? null,
      updatedCompositionIdentity:
        extra.updatedCompositionIdentity ?? null,
      changeIdentity: extra.changeIdentity ?? null,
      addedSources: extra.addedSources ?? [],
      removedSources: extra.removedSources ?? [],
      changedSources: extra.changedSources ?? [],
      fieldChanges: extra.fieldChanges ?? [],
      affectedConsumers: extra.affectedConsumers ?? [],
      elementChanges: extra.elementChanges ?? [],
      limitations: [
        'equal counts do not establish equal evidence',
        'change-impact findings grant no approval, rollback, ' +
          'repair, replacement, trust, or consumption authority'] }
  }
  if (!isObj(input)) { add('malformed_input', 'invalid', 'not object')
    return finish() }
  if (input.schemaVersion !== CHANGE_IMPACT_VERSION)
    add('schema_version_mismatch', 'invalid', String(input.schemaVersion))
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid', 'authority must be false')
  if (!isObj(input.original) || !isObj(input.updated)) {
    add('missing_composition', 'incomplete', 'original+updated')
    return finish() }
  const orig = buildComposition(input.original, add, 'original')
  const upd = buildComposition(input.updated, add, 'updated')

  const addedSources = [...upd.byId.keys()]
    .filter(id => !orig.byId.has(id)).sort()
  const removedSources = [...orig.byId.keys()]
    .filter(id => !upd.byId.has(id)).sort()
  const changedSources = []; const fieldChanges = []
  for (const id of [...orig.byId.keys()].sort()) {
    if (!upd.byId.has(id)) continue
    if (orig.identities[id] === upd.identities[id]) continue
    changedSources.push(id)
    add('dependency_replaced_under_stable_identifier', 'inconsistent', id)
    const a = record(orig.byId.get(id)); const b = record(upd.byId.get(id))
    for (const [field, code] of FIELDS)
      if (canonicalJson(a[field]) !== canonicalJson(b[field])) {
        fieldChanges.push({ sourceId: id, field, code })
        add(code, SEMANTIC.has(code) ? 'incompatible' : 'inconsistent',
          id + ':' + field)
      }
  }
  for (const id of addedSources)
    add('source_added', 'inconsistent', id)
  for (const id of removedSources)
    add('source_removed', 'inconsistent', id)
  // Duplicate concealing omission: same identity twice in updated
  // while an original member vanished.
  const updIdentities = Object.values(upd.identities)
  if (removedSources.length &&
      new Set(updIdentities).size < updIdentities.length)
    add('duplicate_conceals_omission', 'inconsistent', 'updated')

  const elementChanges = []
  const allPredicates = [...new Set([...Object.keys(orig.elements),
    ...Object.keys(upd.elements)])].sort()
  for (const predicate of allPredicates) {
    const a = orig.elements[predicate]; const b = upd.elements[predicate]
    if (canonicalJson(a ?? null) === canonicalJson(b ?? null)) continue
    elementChanges.push({ predicate, before: a ?? null, after: b ?? null })
    if (a && b) {
      if (a.establishedSupportCount === b.establishedSupportCount &&
          canonicalJson(a.pathIdentities) !==
            canonicalJson(b.pathIdentities))
        add('source_substitution_under_constant_multiplicity',
          'inconsistent', predicate)
      if (canonicalJson(a.dominators) !== canonicalJson(b.dominators))
        add('dominator_changed', 'inconsistent', predicate)
      if (canonicalJson(a.minimumCutMembers) !==
          canonicalJson(b.minimumCutMembers))
        add('minimum_cut_membership_changed', 'inconsistent', predicate)
      if (a.independenceEstablishedCount !==
          b.independenceEstablishedCount)
        add('independence_count_changed', 'non_independent', predicate)
    }
  }
  // Affected consumers: declared sources (either generation) or
  // their transitive upstream intersect added/removed/changed, or
  // the consumer definition itself changed.
  const touched = new Set([...addedSources, ...removedSources,
    ...changedSources])
  const affected = new Set()
  const consumerIds = [...new Set([...orig.consumerById.keys(),
    ...upd.consumerById.keys()])].sort()
  for (const cid of consumerIds) {
    const oc = orig.consumerById.get(cid)
    const uc = upd.consumerById.get(cid)
    const defOf = c => c ? canonicalJson({
      declaredSources: strs(c.declaredSources).sort(),
      populationId: c.populationId ?? null,
      consumerContextId: c.consumerContextId ?? null,
      generation: c.generation ?? null,
      temporalRef: c.temporalRef ?? null }) : null
    if (defOf(oc) !== defOf(uc)) affected.add(cid)
    for (const [comp, c] of [[orig, oc], [upd, uc]]) {
      if (!c) continue
      for (const sid of strs(c.declaredSources)) {
        if (touched.has(sid)) affected.add(cid)
        for (const up of comp.closures[sid] ?? [])
          if (touched.has(up)) affected.add(cid)
      }
    }
  }
  const affectedConsumers = [...affected].sort()
  if (affectedConsumers.length)
    add('downstream_impact_present', 'inconsistent',
      affectedConsumers.join(','))

  const anyChange = addedSources.length || removedSources.length ||
    changedSources.length || elementChanges.length
  const semantic = fieldChanges.some(f => SEMANTIC.has(f.code)) ||
    addedSources.length || removedSources.length
  const structural = fieldChanges.some(f => !SEMANTIC.has(f.code)) ||
    elementChanges.length
  let classification
  if (!anyChange)
    classification = canonicalJson(input.original) ===
      canonicalJson(input.updated) ? 'no_change' : 'serialization_only'
  else if (semantic && structural)
    classification = 'structural_and_semantic_change'
  else if (semantic) classification = 'semantic_change'
  else classification = 'structural_change'
  if (findings.some(f => f.verdict === 'incomplete' ||
      f.verdict === 'invalid'))
    classification = anyChange ? classification : 'indeterminate'

  const changeIdentity = digestDomain('change', {
    original: orig.compositionIdentity,
    updated: upd.compositionIdentity,
    addedSources, removedSources, changedSources,
    fieldChanges, affectedConsumers,
    elements: elementChanges.map(e => e.predicate) })

  // Producer claims never compute anything; mismatches are findings.
  const claims = isObj(input.producerClaims) ? input.producerClaims : {}
  if (claims.noOp === true && anyChange)
    add('producer_no_op_rejected', 'inconsistent', 'noOp')
  if (claims.classification !== undefined &&
      claims.classification !== classification)
    add('producer_classification_mismatch', 'inconsistent',
      String(claims.classification))
  if (arr(claims.changedSources) &&
      canonicalJson(strs(claims.changedSources).sort()) !==
        canonicalJson([...addedSources, ...removedSources,
          ...changedSources].sort()))
    add('producer_change_list_mismatch', 'inconsistent', 'changedSources')
  if (arr(claims.affectedConsumers) &&
      canonicalJson(strs(claims.affectedConsumers).sort()) !==
        canonicalJson(affectedConsumers))
    add('producer_affected_consumers_mismatch', 'inconsistent',
      'affectedConsumers')
  if (isStr(claims.semanticClosureIdentity) &&
      claims.semanticClosureIdentity !== changeIdentity)
    add('producer_closure_identity_mismatch', 'inconsistent', 'closure')
  if (claims.autoRollback === true || claims.autoRepair === true ||
      claims.changeApproved === true)
    add('change_authority_escalation', 'invalid', 'no approval/rollback')
  const cache = isObj(input.cache) ? input.cache : null
  if (cache && isStr(cache.declaredIdentity) &&
      cache.declaredIdentity !== changeIdentity)
    add('cross_generation_cache_reuse', 'inconsistent', 'cache')
  // Historical snapshot immutability: same snapshot id, new content.
  const snaps = arr(input.historicalSnapshots) ?? []
  const snapSeen = new Map()
  for (const s of snaps) {
    if (!isObj(s) || !isStr(s.snapshotId)) continue
    const idn = digestDomain('snapshot', s.content ?? null)
    if (snapSeen.has(s.snapshotId) && snapSeen.get(s.snapshotId) !== idn)
      add('historical_snapshot_rewritten', 'inconsistent', s.snapshotId)
    snapSeen.set(s.snapshotId, idn)
  }
  return finish({ classification,
    originalCompositionIdentity: orig.compositionIdentity,
    updatedCompositionIdentity: upd.compositionIdentity,
    changeIdentity, addedSources, removedSources, changedSources,
    fieldChanges, affectedConsumers, elementChanges })
}
