// Round 59 independent verifier (RB-59-10): imports no
// production logic. Own canonicalization, digest, predicate/
// unit/domain tables; raw re-derivation of finding codes,
// verdict and classification. A polished production verdict
// is never trusted (T59-14/36).
import { createHash } from 'node:crypto'

const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
const RULES = new Set(['compose_conjunction/1',
  'compose_intersection/1', 'compose_union/1'])
const DOMAINS = new Set(['physical', 'financial', 'operational',
  'creative', 'biological', 'social'])
const PREDS = {
  'obs:observed': ['obs:observed', 'obs:measured'],
  'obs:measured': ['obs:measured', 'obs:observed'],
  'stat:correlated': ['stat:correlated', 'stat:associated'],
  'stat:associated': ['stat:associated', 'stat:correlated'],
  'causal:causes': ['causal:causes'],
  'causal:prevents': ['causal:prevents'],
  'desc:describes': ['desc:describes', 'obs:observed'] }
const UNITS = {
  m: ['length', 1], km: ['length', 1000], cm: ['length', 0.01],
  s: ['time', 1], min: ['time', 60], h: ['time', 3600],
  kg: ['mass', 1], g: ['mass', 0.001],
  count: ['dimensionless', 1], percent: ['ratio', 0.01] }
const INF = { descriptive: 0, correlational: 1, causal: 2 }
const QUARANTINE = new Set(['schema_version_mismatch',
  'composition_identity_mismatch', 'component_content_mutated',
  'authority_forged', 'malformed_input'])
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256')
  .update('DSH-CLAIM-COMPOSITION-V1\0' + canon(v)).digest('hex')
const counts = xs => { const m = new Map()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m }
const short = (need, have) => { const h = counts(have)
  return [...counts(need)].some(([k, n]) => (h.get(k) ?? 0) < n) }
const pk = p => isObj(p) ? `${p.namespace}:${p.name}` : ''
const ek = s => isObj(s) ? `${s.namespace}:${s.id}` : ''

export function verifyClaimComposition(input, report) {
  const problems = []
  if (!isObj(report)) return { ok: false, problems: ['report missing'] }
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority not all false')
  const components = arr(input?.components).filter(isObj)
  const comp = isObj(input?.composition) ? input.composition : null
  const codes = new Set()
  const compare = (verdict, classification) => {
    const reported = new Set(arr(report.findings)
      .filter(isObj).map(f => f.code))
    for (const c of codes) if (!reported.has(c))
      problems.push(`missing finding ${c}`)
    for (const c of reported) if (!codes.has(c))
      problems.push(`invented finding ${c}`)
    if (report.verdict !== verdict)
      problems.push(`verdict ${report.verdict} != ${verdict}`)
    if (report.classification !== classification)
      problems.push(
        `classification ${report.classification} != ${classification}`)
    if (report.reportDigest !== digest({ verdict: report.verdict,
        classification: report.classification,
        findings: report.findings }))
      problems.push('report digest mismatch')
    return { ok: problems.length === 0, problems,
      verdict, classification, codes: [...codes].sort() }
  }
  if (!components.length || !comp ||
      typeof comp.ruleId !== 'string' || !(comp.strength in SRANK) ||
      !Array.isArray(comp.componentClaimIdentities)) {
    codes.add('malformed_input')
    return compare('quarantined', 'quarantined') }
  if (comp.schemaVersion !== 'dsh-claim-composition/1')
    codes.add('schema_version_mismatch')
  const forged = o => isObj(o?.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forged(comp) || components.some(forged)) codes.add('authority_forged')
  const ruleKey = `${comp.ruleId}/${comp.ruleVersion}`
  const rule = RULES.has(ruleKey)
  if (!rule) codes.add('unknown_composition_rule')
  else if (comp.componentClaimIdentities.length < 2)
    codes.add('rule_component_count')
  const byId = new Map(components.map(c => [c.claimIdentity, c]))
  const compDigest = c => digest({
    domain: c?.domain, predicate: c?.predicate, subject: c?.subject,
    temporal: c?.temporal, population: c?.population,
    measurement: c?.measurement, inferenceType: c?.inferenceType,
    strength: c?.strength, conditions: c?.conditions ?? [],
    qualifications: c?.qualifications ?? [],
    uncertainty: c?.uncertainty ?? [], dissent: c?.dissent ?? [],
    nonClaims: c?.nonClaims ?? [], rootIdentity: c?.rootIdentity,
    dependencies: [...arr(c?.dependencies)].sort() })
  const resolved = []; const seen = new Set()
  for (const id of comp.componentClaimIdentities) {
    const c = byId.get(id)
    if (!c) { codes.add('component_not_found'); continue }
    if (c.contentDigest !== compDigest(c))
      codes.add('component_content_mutated')
    if (seen.has(c.contentDigest)) { codes.add('duplicate_component'); continue }
    seen.add(c.contentDigest); resolved.push(c) }
  const identity = digest({
    rule: ruleKey,
    components: resolved.map(c =>
      `${c.claimIdentity}:${c.contentDigest}`).sort(),
    domain: comp.domain, predicate: comp.predicate,
    subject: comp.subject, temporal: comp.temporal,
    population: comp.population, measurement: comp.measurement,
    inferenceType: comp.inferenceType, strength: comp.strength })
  if (comp.compositionIdentity !== identity)
    codes.add('composition_identity_mismatch')
  if (comp.componentClaimIdentities.includes(comp.compositionIdentity) ||
      resolved.some(c => arr(c.dependencies)
        .includes(comp.compositionIdentity)))
    codes.add('self_composition')

  let predBad = false
  const cp = pk(comp.predicate)
  if (!DOMAINS.has(comp.domain) ||
      resolved.some(c => !DOMAINS.has(c.domain))) {
    codes.add('unknown_domain'); predBad = true }
  if (!(cp in PREDS)) { codes.add('unknown_predicate'); predBad = true }
  for (const c of resolved) {
    const k = pk(c.predicate)
    if (!(k in PREDS)) { codes.add('unknown_predicate'); predBad = true }
    else if (cp in PREDS && !PREDS[cp].includes(k)) {
      codes.add('predicate_incompatible'); predBad = true } }
  if (comp.declaredCompatible === true && predBad)
    codes.add('producer_declared_compatibility')
  if (typeof comp.transitiveVia === 'string' && comp.transitiveVia)
    codes.add('transitive_compatibility_assumed')

  let entityBad = false
  const entities = new Set(resolved.map(c => ek(c.subject)))
  if (entities.size > 1) {
    const alias = resolved.some(c => resolved.some(o => o !== c &&
      arr(c.subject?.aliases).includes(o.subject?.id)))
    codes.add(alias ? 'entity_alias_substitution' : 'entity_mismatch')
    entityBad = true }
  if (ek(comp.subject) && !entities.has(ek(comp.subject))) {
    codes.add('entity_mismatch'); entityBad = true }

  let temporalBad = false
  const wins = resolved.map(c => c.temporal).filter(isObj)
  if (wins.length === resolved.length && wins.length) {
    const iS = Math.max(...wins.map(w => w.start))
    const iE = Math.min(...wins.map(w => w.end))
    const uS = Math.min(...wins.map(w => w.start))
    const uE = Math.max(...wins.map(w => w.end))
    if (comp.simultaneous === true && iS > iE) {
      codes.add('temporal_period_mismatch'); temporalBad = true }
    if (isObj(comp.temporal)) {
      if (comp.temporal.start < uS || comp.temporal.end > uE) {
        codes.add('temporal_expansion'); temporalBad = true }
      if (comp.simultaneous === true &&
          (comp.temporal.start < iS || comp.temporal.end > iE)) {
        codes.add('temporal_period_mismatch'); temporalBad = true } }
    for (const c of resolved)
      if (c.temporal?.source === 'observation' &&
          comp.temporal?.source === 'validity') {
        codes.add('observation_as_validity'); temporalBad = true }
  } else temporalBad = true

  let popBad = false
  const unionPop = new Set(resolved.flatMap(c =>
    arr(c.population?.included)))
  const compPop = new Set(arr(comp.population?.included))
  if (![...compPop].every(x => unionPop.has(x))) {
    codes.add('population_outside_union'); popBad = true }
  const residue = resolved.some(c =>
    arr(c.population?.unknown).length ||
    arr(c.population?.unverified).length ||
    arr(c.population?.excluded).length)
  if (comp.claimedUniversal === true &&
      (residue || !arr(comp.population?.universe)
        .every(x => unionPop.has(x)))) {
    codes.add('population_union_inflation'); popBad = true }
  if (comp.claimedIntersection === true) {
    const inter = resolved.reduce((acc, c) => acc === null
      ? new Set(arr(c.population?.included))
      : new Set([...acc].filter(x =>
          arr(c.population?.included).includes(x))), null)
    if (!inter || !inter.size ||
        resolved.some(c => !arr(c.population?.included).length)) {
      codes.add('population_intersection_fabricated'); popBad = true } }
  if (typeof comp.claimedSubsetOf === 'string' && comp.claimedSubsetOf) {
    const parent = byId.get(comp.claimedSubsetOf)
    if (!parent || ![...compPop].every(x =>
        arr(parent.population?.included).includes(x))) {
      codes.add('population_containment_forgery'); popBad = true } }

  let unitBad = false
  const cu = UNITS[comp.measurement?.unit]
  if (comp.measurement && !cu) { codes.add('unknown_unit'); unitBad = true }
  if (comp.measurement?.dimension && cu &&
      comp.measurement.dimension !== cu[0]) {
    codes.add('unit_dimension_forgery'); unitBad = true }
  for (const c of resolved) {
    if (!c.measurement) continue
    const u = UNITS[c.measurement.unit]
    if (!u) { codes.add('unknown_unit'); unitBad = true; continue }
    if (c.measurement.dimension && c.measurement.dimension !== u[0]) {
      codes.add('unit_dimension_forgery'); unitBad = true }
    if (!cu) continue
    if (u[0] !== cu[0]) {
      codes.add('unit_dimension_mismatch'); unitBad = true }
    else if (c.measurement.unit !== comp.measurement.unit) {
      const conv = arr(comp.conversions).find(x => isObj(x) &&
        x.from === c.measurement.unit && x.to === comp.measurement.unit)
      if (!conv) { codes.add('silent_unit_conversion'); unitBad = true }
      else if (conv.factor !== u[1] / cu[1]) {
        codes.add('unit_conversion_factor_wrong'); unitBad = true }
      if (c.measurement.precisionLimited === true &&
          comp.measurement?.precisionLimited !== true) {
        codes.add('conversion_precision_laundering'); unitBad = true } }
  }

  let infBad = false
  if (!(comp.inferenceType in INF)) {
    codes.add('unknown_inference_type'); infBad = true }
  else if (resolved.length) {
    const minInf = Math.min(...resolved.map(c => INF[c.inferenceType] ?? -1))
    if (INF[comp.inferenceType] > minInf) {
      codes.add(comp.inferenceType === 'causal'
        ? 'correlation_to_causation' : 'inference_type_upgrade')
      infBad = true }
    if (comp.inferenceType === 'causal' &&
        new Set(resolved.map(c => c.domain)).size > 1 &&
        resolved.some(c => c.inferenceType !== 'causal')) {
      codes.add('cross_domain_causal_shortcut'); infBad = true } }

  let condBad = false
  for (const [key, code] of [['conditions', 'condition_dropped'],
      ['qualifications', 'qualification_dropped'],
      ['uncertainty', 'uncertainty_dropped'],
      ['dissent', 'dissent_dropped'],
      ['nonClaims', 'non_claim_dropped']])
    if (short(resolved.flatMap(c => arr(c[key])), arr(comp[key]))) {
      codes.add(code); condBad = true }
  for (const s of arr(comp.satisfiedConditions))
    if (!resolved.some(c => arr(c.dependencies).length) &&
        !arr(comp.conditionDependencies).includes(s)) {
      codes.add('condition_satisfaction_fabricated'); condBad = true }
  if (comp.conditional !== true &&
      resolved.some(c => arr(c.conditions).length)) {
    codes.add('unconditional_from_conditional'); condBad = true }

  let depBad = false
  const graph = new Map(resolved.map(c =>
    [c.claimIdentity, arr(c.dependencies)]))
  const done = new Set(); let cycle = false
  const visit = (id, stack) => {
    if (done.has(id)) return
    if (stack.includes(id)) { cycle = true; return }
    for (const dep of graph.get(id) ?? []) {
      if (!byId.has(dep) && dep !== comp.compositionIdentity)
        codes.add('dependency_not_disclosed')
      if (graph.has(dep)) visit(dep, [...stack, id]) }
    done.add(id) }
  for (const id of graph.keys()) visit(id, [])
  if (cycle) { codes.add('circular_dependency'); depBad = true }
  const roots = new Set(); const groups = new Set()
  for (const c of resolved)
    if (typeof c.rootIdentity === 'string' && c.rootIdentity) {
      roots.add(c.rootIdentity)
      groups.add(c.correlationGroup || c.rootIdentity) }
  const independent = Math.min(roots.size, groups.size)
  if (typeof comp.claimedIndependentRoots === 'number' &&
      comp.claimedIndependentRoots > independent) {
    codes.add('independence_overclaimed'); depBad = true }
  if (codes.has('dependency_not_disclosed')) depBad = true

  const preds = resolved.map(c => pk(c.predicate))
  const contradictory =
    (preds.includes('causal:causes') && preds.includes('causal:prevents')) ||
    (resolved.some(c => c.polarity === 'positive') &&
     resolved.some(c => c.polarity === 'negative'))
  let contraBad = false
  if (contradictory && (comp.claimedConsensus === true ||
      comp.contradictionCarried !== true)) {
    codes.add('contradiction_hidden'); contraBad = true }

  const bad = predBad || entityBad || temporalBad || popBad ||
    unitBad || infBad || condBad || depBad || contraBad
  let cap = resolved.length
    ? Math.min(...resolved.map(c => RANK[c.classification] ?? 1)) : 1
  if (bad || !rule) cap = Math.min(cap, RANK.unverified)
  else if (codes.size) cap = Math.min(cap, RANK.partial)
  if (resolved.length && SRANK[comp.strength] >
      Math.min(...resolved.map(c => SRANK[c.strength] ?? -1)))
    codes.add('strength_exceeds_components')
  const claimed = RANK[comp.classification] ?? 1
  if (claimed > cap) codes.add('classification_exceeds_cap')
  const classification = contradictory && !contraBad && !bad
    ? 'contradictory'
    : Object.keys(RANK).find(k => RANK[k] === Math.min(claimed, cap))
      ?? 'unverified'
  if ([...codes].some(c => QUARANTINE.has(c)))
    return compare('quarantined', 'quarantined')
  if (codes.size === 0)
    return compare(contradictory ? 'contradictory' : 'composed',
      classification)
  return compare(bad ? 'unverified' : 'downgraded', classification)
}
