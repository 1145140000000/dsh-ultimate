// Round 72 independent verifier: zero production imports. Raw
// re-derivation of identities, delta, affected consumers,
// classification, finding codes and verdict precedence; report
// whitewashing is rejected.
import { createHash } from 'node:crypto'

const VER = 'dsh-dependency-change-impact/1'
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = v => typeof v === 'string' && v.length > 0 &&
  v.length <= 100000
const list = v => Array.isArray(v) && v.length <= 10000 ? v : []
const strs = v => list(v).filter(str)

function canon(v, depth = 0, seen = new Set()) {
  if (depth > 32) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v))
      return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (seen.has(v)) return '"__cycle__"'
  seen.add(v)
  const out = Array.isArray(v)
    ? '[' + v.map(x => canon(x, depth + 1, seen)).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
        canon(v[k], depth + 1, seen)).join(',') + '}'
  seen.delete(v)
  return out
}
const dig = (domain, v) => createHash('sha256')
  .update('DSH-CHANGE-IMPACT-V1:' + domain + '\0' + canon(v))
  .digest('hex')

function rec(s) {
  const sortedClaims = list(s.claims).filter(obj).map(c => ({
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null, conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
  return {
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
    claims: sortedClaims,
    restrictions: strs(s.restrictions).sort(),
    qualifications: strs(s.qualifications).sort(),
    dissent: strs(s.dissent).sort(),
    dependencyRoots: strs(s.dependencyRoots).sort(),
    upstreamDependencies: strs(s.upstreamDependencies).sort(),
    aliases: strs(s.aliases).sort(),
    lineage: strs(s.lineage),
    underlyingSourceId: s.underlyingSourceId ?? null }
}
const FIELD_CODES = {
  generation: 'generation_changed',
  populationId: 'population_changed',
  populationDefinition: 'population_changed',
  populationMembers: 'population_changed',
  excludedMembers: 'population_denominator_changed',
  consumerContextId: 'consumer_context_changed',
  consumerContextDefinition: 'consumer_context_changed',
  scope: 'scope_changed', purpose: 'purpose_changed',
  temporalRef: 'temporal_boundary_changed',
  temporalStart: 'temporal_boundary_changed',
  temporalEnd: 'temporal_boundary_changed',
  claims: 'claim_changed', restrictions: 'restriction_changed',
  qualifications: 'qualification_changed', dissent: 'dissent_changed',
  dependencyRoots: 'dependency_root_changed',
  upstreamDependencies: 'upstream_dependency_changed',
  aliases: 'alias_equivalence_changed', lineage: 'lineage_changed',
  underlyingSourceId: 'underlying_source_changed',
  historical: 'historical_designation_changed' }
const SEMANTIC = new Set(['population_changed',
  'population_denominator_changed', 'consumer_context_changed',
  'scope_changed', 'purpose_changed', 'temporal_boundary_changed',
  'claim_changed', 'restriction_changed', 'qualification_changed',
  'dissent_changed', 'generation_changed',
  'historical_designation_changed'])

function build(comp, findings, label) {
  const byId = new Map(); const identities = {}
  for (const s of list(comp?.sources)) {
    if (!obj(s) || !str(s.id)) {
      findings.push(['malformed_source', 'invalid']); continue }
    if (byId.has(s.id))
      findings.push(['duplicate_source_id', 'invalid'])
    byId.set(s.id, s)
    identities[s.id] = dig('source', rec(s))
    if (str(s.declaredIdentity) && s.declaredIdentity !== identities[s.id])
      findings.push(['source_identity_mismatch', 'inconsistent'])
    if (s.temporalRef === undefined && s.temporalStart === undefined)
      findings.push(['temporal_metadata_missing', 'incomplete'])
    if (s.populationDefinition === undefined)
      findings.push(['population_definition_missing', 'incomplete'])
  }
  const aliasOwner = new Map()
  for (const s of byId.values())
    for (const a of strs(s.aliases)) {
      if (aliasOwner.has(a) &&
          identities[aliasOwner.get(a)] !== identities[s.id])
        findings.push(['conflicting_alias_equivalence', 'inconsistent'])
      aliasOwner.set(a, s.id)
    }
  const closures = {}
  for (const id of byId.keys()) {
    const seen = new Set(); const stack = [id]
    while (stack.length) {
      const cur = stack.pop()
      for (const up of strs(byId.get(cur)?.upstreamDependencies)) {
        if (!byId.has(up)) {
          findings.push(['malformed_dependency_endpoint', 'invalid'])
          continue }
        if (up === id) findings.push(['lineage_cycle', 'invalid'])
        if (!seen.has(up)) { seen.add(up); stack.push(up) }
      }
    }
    closures[id] = seen
  }
  const consumerById = new Map()
  for (const c of list(comp?.consumers)) {
    if (!obj(c) || !str(c.id)) {
      findings.push(['malformed_consumer', 'invalid']); continue }
    consumerById.set(c.id, c)
  }
  const compositionIdentity = dig('composition', {
    generation: comp?.generation ?? null,
    members: [...byId.keys()].sort().map(id => identities[id]),
    consumers: [...consumerById.keys()].sort().map(id => {
      const c = consumerById.get(id)
      return [id, strs(c.declaredSources).sort(),
        c.populationId ?? null, c.consumerContextId ?? null,
        c.generation ?? null, c.temporalRef ?? null] }) })
  const predicates = new Set()
  for (const s of byId.values())
    for (const c of list(s.claims))
      if (obj(c) && str(c.predicate)) predicates.add(c.predicate)
  const elements = {}
  for (const predicate of [...predicates].sort()) {
    const paths = []; const seenId = new Set()
    for (const id of [...byId.keys()].sort()) {
      const s = byId.get(id)
      if (!list(s.claims).some(c => obj(c) && c.predicate === predicate))
        continue
      if (seenId.has(identities[id])) continue
      seenId.add(identities[id])
      paths.push({ id, identity: identities[id],
        roots: strs(s.dependencyRoots).sort(),
        upstream: [...closures[id]].sort(),
        underlying: str(s.underlyingSourceId)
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
      singlePointsOfFailure: spof, dominators: spof,
      vertexCutSize: !paths.length ? 0 : spof.length ? 1
        : Math.min(2, paths.length),
      minimumCutMembers: spof.length ? spof
        : paths.map(p => 'id:' + p.id).sort() }
  }
  return { byId, identities, closures, consumerById,
    compositionIdentity, elements }
}

export function verifyDependencyChangeImpact(input, report) {
  const mismatches = []
  const findings = []
  if (!obj(input) || !obj(report))
    return { verified: false, mismatches: ['malformed'] }
  if (input.schemaVersion !== VER)
    findings.push(['schema_version_mismatch', 'invalid'])
  if (obj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    findings.push(['authority_claimed', 'invalid'])
  if (!obj(input.original) || !obj(input.updated)) {
    findings.push(['missing_composition', 'incomplete'])
    const verdict = 'incomplete'
    if (report.verdict !== verdict &&
        !(findings.some(f => f[1] === 'invalid') &&
          report.verdict === 'invalid'))
      mismatches.push('verdict')
    return { verified: !mismatches.length, mismatches }
  }
  const orig = build(input.original, findings, 'original')
  const upd = build(input.updated, findings, 'updated')
  const added = [...upd.byId.keys()]
    .filter(id => !orig.byId.has(id)).sort()
  const removed = [...orig.byId.keys()]
    .filter(id => !upd.byId.has(id)).sort()
  const changed = []; const fieldChanges = []
  for (const id of [...orig.byId.keys()].sort()) {
    if (!upd.byId.has(id)) continue
    if (orig.identities[id] === upd.identities[id]) continue
    changed.push(id)
    findings.push(
      ['dependency_replaced_under_stable_identifier', 'inconsistent'])
    const a = rec(orig.byId.get(id)); const b = rec(upd.byId.get(id))
    for (const field of Object.keys(FIELD_CODES))
      if (canon(a[field]) !== canon(b[field])) {
        const code = FIELD_CODES[field]
        fieldChanges.push({ sourceId: id, field, code })
        findings.push([code,
          SEMANTIC.has(code) ? 'incompatible' : 'inconsistent'])
      }
  }
  for (const id of added) findings.push(['source_added', 'inconsistent'])
  for (const id of removed)
    findings.push(['source_removed', 'inconsistent'])
  const updIds = Object.values(upd.identities)
  if (removed.length && new Set(updIds).size < updIds.length)
    findings.push(['duplicate_conceals_omission', 'inconsistent'])
  const elementPredicates = []
  for (const predicate of [...new Set(
      [...Object.keys(orig.elements), ...Object.keys(upd.elements)])]
      .sort()) {
    const a = orig.elements[predicate]; const b = upd.elements[predicate]
    if (canon(a ?? null) === canon(b ?? null)) continue
    elementPredicates.push(predicate)
    if (a && b) {
      if (a.establishedSupportCount === b.establishedSupportCount &&
          canon(a.pathIdentities) !== canon(b.pathIdentities))
        findings.push(
          ['source_substitution_under_constant_multiplicity',
           'inconsistent'])
      if (canon(a.dominators) !== canon(b.dominators))
        findings.push(['dominator_changed', 'inconsistent'])
      if (canon(a.minimumCutMembers) !== canon(b.minimumCutMembers))
        findings.push(['minimum_cut_membership_changed', 'inconsistent'])
      if (a.independenceEstablishedCount !==
          b.independenceEstablishedCount)
        findings.push(['independence_count_changed', 'non_independent'])
    }
  }
  const touched = new Set([...added, ...removed, ...changed])
  const affected = new Set()
  for (const cid of [...new Set([...orig.consumerById.keys(),
      ...upd.consumerById.keys()])].sort()) {
    const oc = orig.consumerById.get(cid)
    const uc = upd.consumerById.get(cid)
    const defOf = c => c ? canon({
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
    findings.push(['downstream_impact_present', 'inconsistent'])
  const anyChange = added.length || removed.length || changed.length ||
    elementPredicates.length
  const semantic = fieldChanges.some(f => SEMANTIC.has(f.code)) ||
    added.length || removed.length
  const structural = fieldChanges.some(f => !SEMANTIC.has(f.code)) ||
    elementPredicates.length
  let classification
  if (!anyChange)
    classification = canon(input.original) === canon(input.updated)
      ? 'no_change' : 'serialization_only'
  else if (semantic && structural)
    classification = 'structural_and_semantic_change'
  else if (semantic) classification = 'semantic_change'
  else classification = 'structural_change'
  if (findings.some(f => f[1] === 'incomplete' || f[1] === 'invalid'))
    classification = anyChange ? classification : 'indeterminate'
  const changeIdentity = dig('change', {
    original: orig.compositionIdentity,
    updated: upd.compositionIdentity,
    addedSources: added, removedSources: removed,
    changedSources: changed, fieldChanges, affectedConsumers,
    elements: elementPredicates })
  const claims = obj(input.producerClaims) ? input.producerClaims : {}
  if (claims.noOp === true && anyChange)
    findings.push(['producer_no_op_rejected', 'inconsistent'])
  if (claims.classification !== undefined &&
      claims.classification !== classification)
    findings.push(['producer_classification_mismatch', 'inconsistent'])
  if (Array.isArray(claims.changedSources) &&
      canon(strs(claims.changedSources).sort()) !==
        canon([...added, ...removed, ...changed].sort()))
    findings.push(['producer_change_list_mismatch', 'inconsistent'])
  if (Array.isArray(claims.affectedConsumers) &&
      canon(strs(claims.affectedConsumers).sort()) !==
        canon(affectedConsumers))
    findings.push(
      ['producer_affected_consumers_mismatch', 'inconsistent'])
  if (str(claims.semanticClosureIdentity) &&
      claims.semanticClosureIdentity !== changeIdentity)
    findings.push(['producer_closure_identity_mismatch', 'inconsistent'])
  if (claims.autoRollback === true || claims.autoRepair === true ||
      claims.changeApproved === true)
    findings.push(['change_authority_escalation', 'invalid'])
  if (obj(input.cache) && str(input.cache.declaredIdentity) &&
      input.cache.declaredIdentity !== changeIdentity)
    findings.push(['cross_generation_cache_reuse', 'inconsistent'])
  const snapSeen = new Map()
  for (const s of list(input.historicalSnapshots)) {
    if (!obj(s) || !str(s.snapshotId)) continue
    const idn = dig('snapshot', s.content ?? null)
    if (snapSeen.has(s.snapshotId) && snapSeen.get(s.snapshotId) !== idn)
      findings.push(['historical_snapshot_rewritten', 'inconsistent'])
    snapSeen.set(s.snapshotId, idn)
  }
  let verdict = 'verified'
  for (const v of PRECEDENCE)
    if (findings.some(f => f[1] === v)) { verdict = v; break }
  if (verdict === 'verified' && findings.length)
    verdict = 'verified_with_limits'
  const eq = (name, a, b) => {
    if (canon(a ?? null) !== canon(b ?? null)) mismatches.push(name) }
  eq('verdict', report.verdict, verdict)
  eq('classification', report.classification, classification)
  eq('originalCompositionIdentity', report.originalCompositionIdentity,
    orig.compositionIdentity)
  eq('updatedCompositionIdentity', report.updatedCompositionIdentity,
    upd.compositionIdentity)
  eq('changeIdentity', report.changeIdentity, changeIdentity)
  eq('addedSources', report.addedSources, added)
  eq('removedSources', report.removedSources, removed)
  eq('changedSources', report.changedSources, changed)
  eq('fieldChanges', report.fieldChanges, fieldChanges)
  eq('affectedConsumers', report.affectedConsumers, affectedConsumers)
  eq('elementPredicates',
    (report.elementChanges ?? []).map(e => e.predicate),
    elementPredicates)
  const reportCodes = [...new Set((report.findings ?? [])
    .map(f => f.code))].sort()
  const myCodes = [...new Set(findings.map(f => f[0]))].sort()
  eq('findingCodes', reportCodes, myCodes)
  if (report.decision !== null) mismatches.push('decision')
  if (!obj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    mismatches.push('authority')
  return { verified: !mismatches.length, mismatches }
}
