// Round 59 (GPT backend review RB-59-01..10): semantic claim
// composition integrity and cross-domain inference isolation.
// Individually valid derivations do not compose into a valid
// conclusion across semantic boundaries by producer desire:
// unknown means unknown, incompatible means incompatible,
// conditional means conditional, contradictory means
// contradictory. Correlation never becomes causation, alias
// never becomes identity, union never becomes universal,
// cycles never become independent support. Pure
// deterministic: no fs, no network, no clocks, no randomness,
// no input mutation.
import { createHash } from 'node:crypto'

export const CLAIM_COMPOSITION_VERSION = 'dsh-claim-composition/1'
export const CLASSIFICATIONS = Object.freeze([
  'complete', 'qualified', 'partial', 'incomplete',
  'unverified', 'contradictory', 'quarantined'])
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
export const STRENGTHS = Object.freeze([
  'speculative', 'weak', 'moderate', 'strong', 'conclusive'])
const SRANK = Object.fromEntries(STRENGTHS.map((s, i) => [s, i]))
// Closed composition rules (RB-59-01/10): unknown rule or
// version is unverified, never compatible by default.
export const COMPOSITION_RULES = Object.freeze({
  'compose_conjunction/1': { minComponents: 2 },
  'compose_intersection/1': { minComponents: 2 },
  'compose_union/1': { minComponents: 2 } })
export const KNOWN_DOMAINS = Object.freeze([
  'physical', 'financial', 'operational', 'creative',
  'biological', 'social'])
// Closed predicate vocabulary keyed namespace:name. Same
// string under another namespace is a different predicate
// (T59-26); compatibility is explicit, never transitive by
// assumption (T59-18).
export const PREDICATES = Object.freeze({
  'obs:observed': ['obs:observed', 'obs:measured'],
  'obs:measured': ['obs:measured', 'obs:observed'],
  'stat:correlated': ['stat:correlated', 'stat:associated'],
  'stat:associated': ['stat:associated', 'stat:correlated'],
  'causal:causes': ['causal:causes'],
  'causal:prevents': ['causal:prevents'],
  'desc:describes': ['desc:describes', 'obs:observed'] })
const CONTRADICTORY = [['causal:causes', 'causal:prevents']]
// Closed unit table: dimension + exact factor to base unit.
// Producer-declared dimension is never trusted (T59-24);
// conversion only via declared exact factor (T59-06/25).
export const UNITS = Object.freeze({
  m: { dimension: 'length', factor: 1 },
  km: { dimension: 'length', factor: 1000 },
  cm: { dimension: 'length', factor: 0.01 },
  s: { dimension: 'time', factor: 1 },
  min: { dimension: 'time', factor: 60 },
  h: { dimension: 'time', factor: 3600 },
  kg: { dimension: 'mass', factor: 1 },
  g: { dimension: 'mass', factor: 0.001 },
  count: { dimension: 'dimensionless', factor: 1 },
  percent: { dimension: 'ratio', factor: 0.01 } })
const INFERENCE_RANK = { descriptive: 0, correlational: 1, causal: 2 }
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-CLAIM-COMPOSITION-V1\0' + canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const multiset = items => { const m = new Map()
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1); return m }
const shortfall = (need, have) => { const h = multiset(have)
  return [...multiset(need)].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }
const predKey = p => isObj(p) ? `${p.namespace}:${p.name}` : ''
const entityKey = s => isObj(s) ? `${s.namespace}:${s.id}` : ''
const setOf = v => new Set(arr(v) ?? [])
const subset = (a, b) => [...a].every(x => b.has(x))

// Component content digest binds the semantic fields; a
// mutated component under an old digest is rejected
// (T59-28), identity alone never carries content.
export function componentDigestOf(c) {
  return digestOf({
    domain: c?.domain, predicate: c?.predicate, subject: c?.subject,
    temporal: c?.temporal, population: c?.population,
    measurement: c?.measurement, inferenceType: c?.inferenceType,
    strength: c?.strength, conditions: c?.conditions ?? [],
    qualifications: c?.qualifications ?? [],
    uncertainty: c?.uncertainty ?? [], dissent: c?.dissent ?? [],
    nonClaims: c?.nonClaims ?? [], rootIdentity: c?.rootIdentity,
    dependencies: [...(arr(c?.dependencies) ?? [])].sort() })
}
export function compositionIdentityOf(comp, components) {
  return digestOf({
    rule: `${comp?.ruleId ?? ''}/${comp?.ruleVersion ?? ''}`,
    components: components.map(c =>
      `${c.claimIdentity}:${c.contentDigest}`).sort(),
    domain: comp?.domain, predicate: comp?.predicate,
    subject: comp?.subject, temporal: comp?.temporal,
    population: comp?.population, measurement: comp?.measurement,
    inferenceType: comp?.inferenceType, strength: comp?.strength })
}

const QUARANTINE = new Set([
  'schema_version_mismatch', 'composition_identity_mismatch',
  'component_content_mutated', 'authority_forged', 'malformed_input'])

export function evaluateClaimComposition(input) {
  const findings = []
  const add = (code, detail) => findings.push({ code, detail })
  const components = arr(input?.components)?.filter(isObj) ?? null
  const comp = isObj(input?.composition) ? input.composition : null
  const finish = (verdict, classification, dimensions = {}) => ({
    schemaVersion: CLAIM_COMPOSITION_VERSION, verdict, classification,
    dimensions: {
      predicateCompatibility: 'unverified', entityIdentity: 'unverified',
      temporalCompatibility: 'unverified',
      populationCompatibility: 'unverified',
      measurementCompatibility: 'unverified',
      inferenceIsolation: 'unverified',
      conditionalPreservation: 'unverified',
      dependencyIntegrity: 'unverified',
      contradictionPreservation: 'unverified',
      qualificationCompleteness: 'unverified', ...dimensions },
    findings, authority: authorityAllFalse(),
    reportDigest: digestOf({ verdict, classification, findings }) })

  if (!components || components.length === 0 || !comp ||
      !isStr(comp.ruleId) || !(comp.strength in SRANK) ||
      !arr(comp.componentClaimIdentities))
    { add('malformed_input', 'components/composition shape')
      return finish('quarantined', 'quarantined') }
  if (comp.schemaVersion !== CLAIM_COMPOSITION_VERSION)
    add('schema_version_mismatch', String(comp.schemaVersion))
  if (forged(comp) || components.some(forged))
    add('authority_forged', 'authority flag true in input')
  const ruleKey = `${comp.ruleId}/${comp.ruleVersion}`
  const rule = COMPOSITION_RULES[ruleKey]
  if (!rule) add('unknown_composition_rule', ruleKey)
  else if (comp.componentClaimIdentities.length < rule.minComponents)
    add('rule_component_count', ruleKey)

  // Resolve declared components; duplicates by identity or
  // content digest deduplicate and add no support (T59-08/09).
  const byId = new Map(components.map(c => [c.claimIdentity, c]))
  const resolved = []
  const seenDigest = new Set()
  for (const id of comp.componentClaimIdentities) {
    const c = byId.get(id)
    if (!c) { add('component_not_found', String(id)); continue }
    if (c.contentDigest !== componentDigestOf(c))
      add('component_content_mutated', String(id))
    if (seenDigest.has(c.contentDigest)) {
      add('duplicate_component', String(id)); continue }
    seenDigest.add(c.contentDigest); resolved.push(c)
  }
  if (comp.compositionIdentity !== compositionIdentityOf(comp, resolved))
    add('composition_identity_mismatch', 'identity does not recompute')
  if (comp.componentClaimIdentities.includes(comp.compositionIdentity) ||
      resolved.some(c => (arr(c.dependencies) ?? [])
        .includes(comp.compositionIdentity)))
    add('self_composition', 'composition depends on itself')

  // RB-59-01 predicate/domain compatibility: closed matrix,
  // producer-declared compatibility never trusted (T59-12/13).
  let predicateCompatibility = 'compatible'
  const compPred = predKey(comp.predicate)
  if (!KNOWN_DOMAINS.includes(comp.domain) ||
      resolved.some(c => !KNOWN_DOMAINS.includes(c.domain))) {
    add('unknown_domain', String(comp.domain))
    predicateCompatibility = 'unverified' }
  if (!(compPred in PREDICATES)) {
    add('unknown_predicate', compPred); predicateCompatibility = 'unverified' }
  for (const c of resolved) {
    const pk = predKey(c.predicate)
    if (!(pk in PREDICATES)) {
      add('unknown_predicate', pk); predicateCompatibility = 'unverified' }
    else if (compPred in PREDICATES &&
             !PREDICATES[compPred].includes(pk)) {
      add('predicate_incompatible', `${pk} -> ${compPred}`)
      predicateCompatibility = 'incompatible' }
  }
  if (comp.declaredCompatible === true &&
      predicateCompatibility !== 'compatible')
    add('producer_declared_compatibility', ruleKey)
  if (isStr(comp.transitiveVia))
    add('transitive_compatibility_assumed', comp.transitiveVia)

  // RB-59-02 entity identity: namespace+id exact; alias or
  // similar id across namespaces is not identity (T59-04/35).
  let entityIdentity = 'identical'
  const entities = new Set(resolved.map(c => entityKey(c.subject)))
  if (entities.size > 1) {
    const aliasHit = resolved.some(c => resolved.some(o => o !== c &&
      (arr(c.subject?.aliases) ?? []).includes(o.subject?.id)))
    add(aliasHit ? 'entity_alias_substitution' : 'entity_mismatch',
      [...entities].sort().join(','))
    entityIdentity = 'mismatch' }
  if (entityKey(comp.subject) &&
      !entities.has(entityKey(comp.subject))) {
    add('entity_mismatch', entityKey(comp.subject))
    entityIdentity = 'mismatch' }

  // RB-59-03 temporal: simultaneous composition needs a
  // non-empty intersection; expansion beyond every component
  // rejected; observation window is not validity (T59-01/15/19).
  let temporalCompatibility = 'compatible'
  const wins = resolved.map(c => c.temporal).filter(isObj)
  if (wins.length === resolved.length && wins.length > 0) {
    const interStart = Math.max(...wins.map(w => w.start))
    const interEnd = Math.min(...wins.map(w => w.end))
    const unionStart = Math.min(...wins.map(w => w.start))
    const unionEnd = Math.max(...wins.map(w => w.end))
    if (comp.simultaneous === true && interStart > interEnd) {
      add('temporal_period_mismatch', 'empty intersection')
      temporalCompatibility = 'incompatible' }
    if (isObj(comp.temporal)) {
      if (comp.temporal.start < unionStart || comp.temporal.end > unionEnd) {
        add('temporal_expansion', 'beyond component union')
        temporalCompatibility = 'incompatible' }
      if (comp.simultaneous === true &&
          (comp.temporal.start < interStart ||
           comp.temporal.end > interEnd)) {
        add('temporal_period_mismatch', 'outside intersection')
        temporalCompatibility = 'incompatible' }
    }
    for (const c of resolved)
      if (c.temporal?.source === 'observation' &&
          comp.temporal?.source === 'validity') {
        add('observation_as_validity', c.claimIdentity)
        temporalCompatibility = 'incompatible' }
  } else temporalCompatibility = 'unverified'

  // RB-59-04 population algebra: composition inside union;
  // universal needs full declared universe with no unknown/
  // unverified/excluded residue; fabricated intersection or
  // containment labels unverified (T59-02/16/33).
  let populationCompatibility = 'compatible'
  const unionPop = new Set(resolved.flatMap(c =>
    arr(c.population?.included) ?? []))
  const compPop = setOf(comp.population?.included)
  if (!subset(compPop, unionPop)) {
    add('population_outside_union', [...compPop].sort().join(','))
    populationCompatibility = 'incompatible' }
  const residue = resolved.some(c =>
    (arr(c.population?.unknown) ?? []).length ||
    (arr(c.population?.unverified) ?? []).length ||
    (arr(c.population?.excluded) ?? []).length)
  if (comp.claimedUniversal === true &&
      (residue || !subset(setOf(comp.population?.universe), unionPop))) {
    add('population_union_inflation', 'union presented as universal')
    populationCompatibility = 'incompatible' }
  if (comp.claimedIntersection === true) {
    const inter = resolved.reduce((acc, c) => acc === null
      ? setOf(c.population?.included)
      : new Set([...acc].filter(x =>
          setOf(c.population?.included).has(x))), null)
    if (!inter || inter.size === 0 ||
        resolved.some(c => !(arr(c.population?.included) ?? []).length)) {
      add('population_intersection_fabricated', 'no verifiable overlap')
      populationCompatibility = 'unverified' }
  }
  if (isStr(comp.claimedSubsetOf)) {
    const parent = byId.get(comp.claimedSubsetOf)
    if (!parent || !subset(compPop, setOf(parent.population?.included))) {
      add('population_containment_forgery', comp.claimedSubsetOf)
      populationCompatibility = 'unverified' }
  }

  // RB-59-05 units: dimension from closed table only;
  // differing units need declared exact conversion; precision
  // limitations survive conversion (T59-05/06/24/25).
  let measurementCompatibility = 'compatible'
  const compUnit = UNITS[comp.measurement?.unit]
  if (comp.measurement && !compUnit) {
    add('unknown_unit', String(comp.measurement.unit))
    measurementCompatibility = 'unverified' }
  if (comp.measurement?.dimension && compUnit &&
      comp.measurement.dimension !== compUnit.dimension) {
    add('unit_dimension_forgery', comp.measurement.dimension)
    measurementCompatibility = 'incompatible' }
  for (const c of resolved) {
    if (!c.measurement) continue
    const u = UNITS[c.measurement.unit]
    if (!u) { add('unknown_unit', String(c.measurement.unit))
      measurementCompatibility = 'unverified'; continue }
    if (c.measurement.dimension && c.measurement.dimension !== u.dimension) {
      add('unit_dimension_forgery', c.claimIdentity)
      measurementCompatibility = 'incompatible' }
    if (!compUnit) continue
    if (u.dimension !== compUnit.dimension) {
      add('unit_dimension_mismatch',
        `${c.measurement.unit} -> ${comp.measurement.unit}`)
      measurementCompatibility = 'incompatible' }
    else if (c.measurement.unit !== comp.measurement.unit) {
      const conv = (arr(comp.conversions) ?? []).find(x => isObj(x) &&
        x.from === c.measurement.unit && x.to === comp.measurement.unit)
      const exact = u.factor / compUnit.factor
      if (!conv) { add('silent_unit_conversion',
          `${c.measurement.unit} -> ${comp.measurement.unit}`)
        measurementCompatibility = 'unverified' }
      else if (conv.factor !== exact) {
        add('unit_conversion_factor_wrong', String(conv.factor))
        measurementCompatibility = 'incompatible' }
      if (c.measurement.precisionLimited === true &&
          comp.measurement?.precisionLimited !== true) {
        add('conversion_precision_laundering', c.claimIdentity)
        measurementCompatibility = 'incompatible' }
    }
  }

  // RB-59-06 inference isolation: composed inference never
  // exceeds the weakest component type; causal needs every
  // component causal, cross-domain shortcut rejected.
  let inferenceIsolation = 'preserved'
  const compInf = INFERENCE_RANK[comp.inferenceType]
  if (compInf === undefined) {
    add('unknown_inference_type', String(comp.inferenceType))
    inferenceIsolation = 'unverified' }
  else if (resolved.length) {
    const minInf = Math.min(...resolved.map(c =>
      INFERENCE_RANK[c.inferenceType] ?? -1))
    if (compInf > minInf) {
      add(comp.inferenceType === 'causal'
        ? 'correlation_to_causation' : 'inference_type_upgrade',
        comp.inferenceType)
      inferenceIsolation = 'violated' }
    const domains = new Set(resolved.map(c => c.domain))
    if (comp.inferenceType === 'causal' && domains.size > 1 &&
        resolved.some(c => c.inferenceType !== 'causal')) {
      add('cross_domain_causal_shortcut', [...domains].sort().join(','))
      inferenceIsolation = 'violated' }
  }

  // RB-59-07 conditions/qualifications/uncertainty/dissent/
  // non-claims: union multiset preserved verbatim; paraphrase
  // is a drop; satisfied-condition claims need a dependency
  // (T59-10/20/21/22/29/30).
  let conditionalPreservation = 'preserved'
  const unionOf = key => resolved.flatMap(c => arr(c[key]) ?? [])
  const checks = [
    ['conditions', 'condition_dropped'],
    ['qualifications', 'qualification_dropped'],
    ['uncertainty', 'uncertainty_dropped'],
    ['dissent', 'dissent_dropped'],
    ['nonClaims', 'non_claim_dropped'] ]
  for (const [key, code] of checks) {
    const miss = shortfall(unionOf(key), arr(comp[key]) ?? [])
    if (miss.length) { add(code, miss.join(','))
      conditionalPreservation = 'dropped' }
  }
  for (const s of arr(comp.satisfiedConditions) ?? [])
    if (!resolved.some(c => (arr(c.dependencies) ?? []).length) &&
        !(arr(comp.conditionDependencies) ?? []).includes(s)) {
      add('condition_satisfaction_fabricated', String(s))
      conditionalPreservation = 'dropped' }
  if (comp.conditional !== true &&
      resolved.some(c => (arr(c.conditions) ?? []).length)) {
    add('unconditional_from_conditional', ruleKey)
    conditionalPreservation = 'dropped' }

  // RB-59-08 dependency graph: cycles and shared roots never
  // count as independent support (T59-07/23/27).
  let dependencyIntegrity = 'acyclic'
  const graph = new Map(resolved.map(c =>
    [c.claimIdentity, arr(c.dependencies) ?? []]))
  const state = new Map(); let cycle = false
  const visit = (id, stack) => {
    if (state.get(id) === 'done') return
    if (stack.includes(id)) { cycle = true; return }
    for (const dep of graph.get(id) ?? []) {
      if (!byId.has(dep) && dep !== comp.compositionIdentity) {
        add('dependency_not_disclosed', String(dep))
        dependencyIntegrity = 'incomplete' }
      if (graph.has(dep)) visit(dep, [...stack, id])
    }
    state.set(id, 'done') }
  for (const id of graph.keys()) visit(id, [])
  if (cycle) { add('circular_dependency', 'dependency ring')
    dependencyIntegrity = 'cyclic' }
  const roots = new Set(); const groups = new Set()
  for (const c of resolved) {
    if (isStr(c.rootIdentity)) {
      roots.add(c.rootIdentity)
      groups.add(isStr(c.correlationGroup) ? c.correlationGroup
        : c.rootIdentity) }
  }
  const independentRoots = Math.min(roots.size, groups.size)
  if (typeof comp.claimedIndependentRoots === 'number' &&
      comp.claimedIndependentRoots > independentRoots) {
    add('independence_overclaimed',
      `claimed ${comp.claimedIndependentRoots} > ${independentRoots}`)
    dependencyIntegrity = 'overclaimed' }

  // RB-59-09 contradictions preserved, never majority-resolved.
  let contradictionPreservation = 'none_present'
  const preds = resolved.map(c => predKey(c.predicate))
  const contradictory = CONTRADICTORY.some(([a, b]) =>
    preds.includes(a) && preds.includes(b)) ||
    (resolved.some(c => c.polarity === 'positive') &&
     resolved.some(c => c.polarity === 'negative'))
  if (contradictory) {
    contradictionPreservation = 'preserved'
    if (comp.claimedConsensus === true ||
        comp.contradictionCarried !== true) {
      add('contradiction_hidden', 'majority does not resolve')
      contradictionPreservation = 'hidden' }
  }

  // Strength/classification caps: never above weakest
  // component; any unverified dimension caps at unverified;
  // dimensions never collapse to a boolean (T59-31).
  let capRank = resolved.length
    ? Math.min(...resolved.map(c => RANK[c.classification] ?? 1)) : 1
  const dims = { predicateCompatibility, entityIdentity,
    temporalCompatibility, populationCompatibility,
    measurementCompatibility, inferenceIsolation,
    conditionalPreservation, dependencyIntegrity,
    contradictionPreservation,
    qualificationCompleteness:
      conditionalPreservation === 'preserved' ? 'complete' : 'incomplete' }
  const bad = Object.values(dims).some(v =>
    ['unverified', 'incompatible', 'mismatch', 'violated',
     'dropped', 'cyclic', 'overclaimed', 'hidden', 'incomplete'].includes(v))
  if (bad || !rule) capRank = Math.min(capRank, RANK.unverified)
  else if (findings.length) capRank = Math.min(capRank, RANK.partial)
  if (resolved.length &&
      SRANK[comp.strength] >
        Math.min(...resolved.map(c => SRANK[c.strength] ?? -1)))
    add('strength_exceeds_components', comp.strength)
  const claimedRank = RANK[comp.classification] ?? 1
  if (claimedRank > capRank)
    add('classification_exceeds_cap', `${comp.classification} > cap`)
  const classification = contradictory &&
      contradictionPreservation === 'preserved' && !bad
    ? 'contradictory'
    : Object.keys(RANK).find(k =>
        RANK[k] === Math.min(claimedRank, capRank)) ?? 'unverified'

  if (findings.some(f => QUARANTINE.has(f.code)))
    return finish('quarantined', 'quarantined', dims)
  if (findings.length === 0)
    return finish(contradictory ? 'contradictory' : 'composed',
      classification, dims)
  if (bad) return finish('unverified', classification, dims)
  return finish('downgraded', classification, dims)
}
