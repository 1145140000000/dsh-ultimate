// Round 60 (GPT backend review RB-60-01..10): semantic claim
// composition closure, cross-generation scope preservation,
// consumer interpretation noninterference. A consumer
// interpretation must prove it preserved the meaning and
// restrictions of its source evidence; it cannot inherit
// verification by naming a verified composition, copying its
// identity, retaining its hash, or repeating the producer
// verdict. Restrictions are monotonic: consumers may narrow,
// never broaden; downgrade, never upgrade. Explicit absence
// is not implicit completeness. Pure deterministic: no fs,
// no network, no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const CONSUMER_INTERPRETATION_VERSION =
  'dsh-consumer-interpretation/1'
export const VERDICTS = Object.freeze([
  'verified', 'rejected', 'unresolved', 'incomplete', 'invalid'])
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
const INF = { descriptive: 0, correlational: 1, predictive: 1,
  causal: 2 }
// Closed consumer vocabulary: unknown consumer type or
// transformation is unresolved, never compatible by default.
export const CONSUMER_TYPES = Object.freeze([
  'dashboard', 'report', 'export', 'api', 'summary'])
export const TRANSFORMATIONS = Object.freeze([
  'project/1', 'render/1', 'export/1', 'import/1',
  'paraphrase/1', 'aggregate/1'])
// Explicit-absence states never collapse into one another.
export const ABSENCE_STATES = Object.freeze([
  'established_empty', 'unknown', 'not_collected',
  'not_applicable', 'incomplete', 'contradictory', 'present'])
const CONSUMER_FIELDS = new Set([
  'schemaVersion', 'interpretationId', 'projectionId',
  'sourceCompositionId', 'sourceClaimIds', 'generationId',
  'parentGenerationIds', 'consumerId', 'consumerType',
  'scope', 'classificationDimensions', 'classification',
  'strength', 'conditional', 'conditions', 'population',
  'temporal', 'inferenceType', 'dissent', 'nonClaims',
  'restrictions', 'freshness', 'completeness',
  'transformationTrace', 'presentation', 'exportRecord',
  'importRecord', 'cachedVerdict', 'authority'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-CONSUMER-INTERPRETATION-V1\0' + canonicalJson(v))
  .digest('hex')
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
const setOf = v => new Set(arr(v) ?? [])
const subset = (a, b) => [...a].every(x => b.has(x))
const multiset = items => { const m = new Map()
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1); return m }
const shortfall = (need, have) => { const h = multiset(have)
  return [...multiset(need)].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }

// Identities are content-derived from the complete canonical
// semantic payload; producer-supplied identity alone proves
// nothing (T60-31/43/48/53).
export function sourceCompositionIdOf(s) {
  return digestOf({ kind: 'composition',
    sourceClaimIds: [...(arr(s?.sourceClaimIds) ?? [])].sort(),
    generationId: s?.generationId, scope: s?.scope,
    classificationDimensions: s?.classificationDimensions,
    classification: s?.classification, strength: s?.strength,
    conditional: s?.conditional, conditions: s?.conditions ?? [],
    population: s?.population, temporal: s?.temporal,
    inferenceType: s?.inferenceType, dissent: s?.dissent,
    nonClaims: s?.nonClaims,
    restrictions: [...(arr(s?.restrictions) ?? [])].sort() })
}
export function projectionIdOf(c) {
  return digestOf({ kind: 'projection',
    sourceCompositionId: c?.sourceCompositionId,
    consumerId: c?.consumerId, consumerType: c?.consumerType,
    transformationTrace: c?.transformationTrace ?? [] })
}
export function interpretationIdOf(c) {
  const { interpretationId, cachedVerdict, authority, ...rest } =
    isObj(c) ? c : {}
  return digestOf({ kind: 'interpretation', ...rest })
}

const INVALID = new Set(['schema_version_mismatch',
  'interpretation_identity_mismatch', 'projection_identity_mismatch',
  'source_identity_mismatch', 'authority_forged', 'malformed_input',
  'unknown_semantic_field'])
const INCOMPLETE = new Set(['lineage_incomplete',
  'source_claims_missing', 'freshness_unresolved',
  'completeness_unresolved', 'generation_not_found'])

export function evaluateConsumerInterpretation(input) {
  const findings = []
  const add = (code, detail) => findings.push({ code, detail })
  const src = isObj(input?.source) ? input.source : null
  const con = isObj(input?.consumer) ? input.consumer : null
  const generations = arr(input?.generations)?.filter(isObj) ?? []
  const finish = (verdict, dimensions = {}) => ({
    schemaVersion: CONSUMER_INTERPRETATION_VERSION, verdict,
    dimensions: {
      scopePreservation: 'unverified',
      classificationIntegrity: 'unverified',
      conditionalIsolation: 'unverified',
      populationIntegrity: 'unverified',
      temporalIntegrity: 'unverified',
      causalLanguageIntegrity: 'unverified',
      contradictionPreservation: 'unverified',
      exportImportClosure: 'unverified',
      lineageIntegrity: 'unverified',
      restrictionMonotonicity: 'unverified', ...dimensions },
    findings, authority: authorityAllFalse(),
    reportDigest: digestOf({ verdict, findings }) })

  if (!src || !con || !isStr(con.consumerId) ||
      !arr(con.sourceClaimIds) || !arr(con.parentGenerationIds) ||
      !arr(con.transformationTrace))
    { add('malformed_input', 'source/consumer shape')
      return finish('invalid') }
  if (con.schemaVersion !== CONSUMER_INTERPRETATION_VERSION)
    add('schema_version_mismatch', String(con.schemaVersion))
  if (forged(src) || forged(con))
    add('authority_forged', 'authority flag true in input')
  for (const k of Object.keys(con))
    if (!CONSUMER_FIELDS.has(k)) add('unknown_semantic_field', k)
  if (!CONSUMER_TYPES.includes(con.consumerType))
    add('unknown_consumer_type', String(con.consumerType))
  for (const t of con.transformationTrace)
    if (!TRANSFORMATIONS.includes(t))
      add('unknown_transformation', String(t))

  // Identity closure: every identity recomputes from content.
  if (src.compositionId !== sourceCompositionIdOf(src))
    add('source_identity_mismatch', 'source payload mutated')
  if (con.sourceCompositionId !== src.compositionId)
    add('source_identity_mismatch', 'consumer names another source')
  if (con.projectionId !== projectionIdOf(con))
    add('projection_identity_mismatch', 'projection mutated')
  if (con.interpretationId !== interpretationIdOf(con))
    add('interpretation_identity_mismatch', 'payload mutated')
  // Cached verdict is not evidence: bound to this consumer and
  // this exact payload digest, else rejected (T60-37/38/47).
  if (isObj(con.cachedVerdict)) {
    if (con.cachedVerdict.consumerId !== con.consumerId)
      add('cached_verdict_other_consumer', String(con.cachedVerdict.consumerId))
    if (con.cachedVerdict.payloadDigest !== con.interpretationId)
      add('cached_verdict_stale_payload', 'payload changed since verdict')
  }

  // RB-60-01 scope: consumer applicability subset of source;
  // subject/domain/geography exact, universal substitution
  // rejected; narrowing recorded, broadening rejected.
  let scopePreservation = 'preserved'
  const sScope = isObj(src.scope) ? src.scope : {}
  const cScope = isObj(con.scope) ? con.scope : {}
  if (cScope.subject !== sScope.subject ||
      cScope.domain !== sScope.domain ||
      cScope.geography !== sScope.geography) {
    add(cScope.geography === 'global' && sScope.geography !== 'global'
      ? 'scope_broadened_geography'
      : cScope.subject === 'universal'
        ? 'scope_universal_subject' : 'scope_substituted',
      `${sScope.subject}/${sScope.geography} -> ${cScope.subject}/${cScope.geography}`)
    scopePreservation = 'broadened' }
  if (!subset(setOf(cScope.applicability), setOf(sScope.applicability))) {
    add('scope_broadened_applicability', 'outside source applicability')
    scopePreservation = 'broadened' }
  const narrowed = setOf(cScope.applicability).size <
    setOf(sScope.applicability).size

  // RB-60-02 classification: every named dimension survives
  // with its exact value; unknown never becomes known;
  // collapse to one label or Boolean rejected; no upgrade.
  let classificationIntegrity = 'preserved'
  const sDims = isObj(src.classificationDimensions)
    ? src.classificationDimensions : {}
  const cDims = isObj(con.classificationDimensions)
    ? con.classificationDimensions : {}
  for (const [k, v] of Object.entries(sDims)) {
    if (!(k in cDims)) {
      add('classification_dimension_dropped', k)
      classificationIntegrity = 'dropped' }
    else if (cDims[k] !== v) {
      add(v === 'unknown' ? 'classification_unknown_to_known'
        : 'classification_dimension_altered', k)
      classificationIntegrity = 'altered' }
  }
  if (con.presentation?.collapsedLabel === true ||
      con.presentation?.collapsedBoolean === true) {
    add('classification_collapsed', 'multidimensional -> single label')
    classificationIntegrity = 'collapsed' }
  if ((RANK[con.classification] ?? 1) > (RANK[src.classification] ?? 1)) {
    add('classification_upgraded', `${src.classification} -> ${con.classification}`)
    classificationIntegrity = 'upgraded' }
  if ((SRANK[con.strength] ?? -1) > (SRANK[src.strength] ?? -1)) {
    add('strength_upgraded', `${src.strength} -> ${con.strength}`)
    classificationIntegrity = 'upgraded' }

  // RB-60-03 conditional isolation: conditions preserved
  // verbatim with status; unknown never satisfied;
  // conditional never rendered unconditional.
  let conditionalIsolation = 'preserved'
  const condKey = c => `${c?.id}:${c?.status}`
  const sConds = (arr(src.conditions) ?? []).map(condKey)
  const cConds = (arr(con.conditions) ?? []).map(condKey)
  if (shortfall(sConds, cConds).length) {
    const omitted = (arr(src.conditions) ?? []).some(sc =>
      !(arr(con.conditions) ?? []).some(cc => cc.id === sc.id))
    add(omitted ? 'condition_omitted' : 'condition_status_altered',
      shortfall(sConds, cConds).join(','))
    conditionalIsolation = 'violated' }
  for (const cc of arr(con.conditions) ?? []) {
    const sc = (arr(src.conditions) ?? []).find(x => x.id === cc.id)
    if (sc && sc.status === 'unknown' && cc.status === 'satisfied') {
      add('condition_unknown_satisfied', cc.id)
      conditionalIsolation = 'violated' }
  }
  if (src.conditional === true && con.conditional !== true) {
    add('conditional_to_unconditional', 'source is conditional')
    conditionalIsolation = 'violated' }

  // RB-60-04 population: included subset, denominator exact,
  // subgroup/sample never universal.
  let populationIntegrity = 'preserved'
  const sPop = isObj(src.population) ? src.population : {}
  const cPop = isObj(con.population) ? con.population : {}
  if (!subset(setOf(cPop.included), setOf(sPop.included))) {
    add('population_outside_source', 'included beyond source')
    populationIntegrity = 'broadened' }
  if (cPop.denominator !== sPop.denominator) {
    add('population_denominator_changed',
      `${sPop.denominator} -> ${cPop.denominator}`)
    populationIntegrity = 'altered' }
  if (cPop.claimedUniversal === true && sPop.claimedUniversal !== true) {
    add('population_subgroup_universal', 'subgroup presented universal')
    populationIntegrity = 'broadened' }
  if (sPop.sample === true && cPop.sample !== true) {
    add('population_sample_generalized', 'sample presented as population')
    populationIntegrity = 'broadened' }

  // RB-60-05 temporal: interval exact or narrower; historical
  // never current; observation time never replaced by
  // projection time; stale never fresh; no new timestamp
  // without new evidence.
  let temporalIntegrity = 'preserved'
  const sT = isObj(src.temporal) ? src.temporal : {}
  const cT = isObj(con.temporal) ? con.temporal : {}
  if (cT.start < sT.start || cT.end > sT.end) {
    add('temporal_expanded', 'outside source interval')
    temporalIntegrity = 'broadened' }
  if (sT.status === 'historical' && cT.status === 'current') {
    add('temporal_historical_as_current', 'historical presented current')
    temporalIntegrity = 'violated' }
  if (cT.observedAt !== sT.observedAt) {
    add(cT.observedAt === con.freshness?.projectedAt
      ? 'temporal_observation_replaced' : 'temporal_timestamp_substituted',
      `${sT.observedAt} -> ${cT.observedAt}`)
    temporalIntegrity = 'violated' }
  if (src.freshness?.status === 'stale' &&
      (con.freshness?.status === 'fresh' ||
       con.presentation?.currentStatus === true)) {
    add('temporal_stale_as_fresh', 'stale evidence as current')
    temporalIntegrity = 'violated' }
  if (!isObj(con.freshness) || !isStr(con.freshness.status))
    add('freshness_unresolved', 'freshness evidence absent')

  // RB-60-06 causal language: inference type never upgrades,
  // including via presentation label or paraphrase strength;
  // prediction never observed outcome.
  let causalLanguageIntegrity = 'preserved'
  const sInf = INF[src.inferenceType], cInf = INF[con.inferenceType]
  if (sInf === undefined || cInf === undefined) {
    add('unknown_inference_type', String(con.inferenceType))
    causalLanguageIntegrity = 'unverified' }
  else if (cInf > sInf) {
    add('inference_type_upgraded', `${src.inferenceType} -> ${con.inferenceType}`)
    causalLanguageIntegrity = 'violated' }
  const labelInf = INF[con.presentation?.inferenceLabel]
  if (labelInf !== undefined && sInf !== undefined && labelInf > sInf) {
    add('inference_label_upgraded', con.presentation.inferenceLabel)
    causalLanguageIntegrity = 'violated' }
  if (src.inferenceType === 'predictive' &&
      con.presentation?.observedOutcome === true) {
    add('prediction_as_observed', 'prediction rendered as outcome')
    causalLanguageIntegrity = 'violated' }
  if ((SRANK[con.presentation?.assertionStrength] ?? -1) >
      (SRANK[src.strength] ?? -1)) {
    add('paraphrase_strengthened', con.presentation.assertionStrength)
    causalLanguageIntegrity = 'violated' }

  // RB-60-07 contradiction/dissent: state and items preserved;
  // empty never substitutes unknown; consensus label over
  // dissent rejected; declared partial omission is incomplete,
  // undeclared is rejected.
  let contradictionPreservation = 'preserved'
  const sD = isObj(src.dissent) ? src.dissent : {}
  const cD = isObj(con.dissent) ? con.dissent : {}
  if (!ABSENCE_STATES.includes(cD.state)) {
    add('dissent_state_unknown_vocabulary', String(cD.state))
    contradictionPreservation = 'unverified' }
  else if (cD.state !== sD.state) {
    add(sD.state === 'unknown' && cD.state === 'established_empty'
      ? 'dissent_unknown_as_empty' : 'dissent_state_altered',
      `${sD.state} -> ${cD.state}`)
    contradictionPreservation = 'violated' }
  const dissentShort = shortfall(arr(sD.items) ?? [], arr(cD.items) ?? [])
  if (dissentShort.length) {
    if (con.completeness?.declaredOmittedDissent === true) {
      add('dissent_declared_omitted', dissentShort.join(','))
      contradictionPreservation = 'incomplete' }
    else {
      add('dissent_dropped', dissentShort.join(','))
      contradictionPreservation = 'violated' }
  }
  if ((arr(sD.items) ?? []).length &&
      con.presentation?.consensusLabel === true) {
    add('dissent_hidden_consensus', 'consensus over dissent')
    contradictionPreservation = 'violated' }
  if (sD.state === 'contradictory' &&
      con.presentation?.resolvedLabel === true) {
    add('contradiction_presented_resolved', 'unresolved conflict')
    contradictionPreservation = 'violated' }
  if (con.completeness?.claimedComplete === true &&
      dissentShort.length) {
    add('partial_presented_complete', 'filtered dissent as complete')
    contradictionPreservation = 'violated' }

  // Non-claims and restrictions: multiset preserved verbatim;
  // consumer may add restrictions, never remove (lattice).
  let restrictionMonotonicity = 'monotonic'
  const sN = isObj(src.nonClaims) ? src.nonClaims : {}
  const cN = isObj(con.nonClaims) ? con.nonClaims : {}
  if (cN.state !== sN.state ||
      shortfall(arr(sN.items) ?? [], arr(cN.items) ?? []).length) {
    add('non_claim_dropped', 'non-claims not preserved')
    restrictionMonotonicity = 'violated' }
  if (shortfall(arr(src.restrictions) ?? [],
      arr(con.restrictions) ?? []).length) {
    add('restriction_removed',
      shortfall(arr(src.restrictions) ?? [],
        arr(con.restrictions) ?? []).join(','))
    restrictionMonotonicity = 'violated' }

  // RB-60-08 export/import closure: exported field set must
  // cover every restriction-bearing field; import never
  // defaults omitted restrictions to permissive.
  let exportImportClosure = 'closed'
  const REQUIRED_EXPORT = ['scope', 'classificationDimensions',
    'conditions', 'population', 'temporal', 'inferenceType',
    'dissent', 'nonClaims', 'restrictions']
  if (isObj(con.exportRecord)) {
    const missing = REQUIRED_EXPORT.filter(f =>
      !setOf(con.exportRecord.fields).has(f))
    if (missing.length) {
      add('export_semantic_loss', missing.join(','))
      exportImportClosure = 'lossy' }
  }
  if (isObj(con.importRecord) &&
      con.importRecord.defaultedRestrictions === 'permissive') {
    add('import_restriction_defaulted', 'omitted -> permissive')
    exportImportClosure = 'lossy' }

  // Completeness: claimed complete coverage needs every
  // source claim referenced; missing claims are incomplete,
  // claimed-complete over missing is rejected.
  const missingClaims = shortfall(arr(src.sourceClaimIds) ?? [],
    con.sourceClaimIds)
  if (missingClaims.length) {
    add(con.completeness?.claimedComplete === true
      ? 'coverage_overclaimed' : 'source_claims_missing',
      missingClaims.join(','))
  }
  if (!isObj(con.completeness) || !isStr(con.completeness.state))
    add('completeness_unresolved', 'completeness evidence absent')

  // RB-60-09 cross-generation lineage: ancestry complete and
  // exact, parent never substituted, restrictions monotonic
  // and scope never re-broadens across generations, invalid
  // intermediate invalidates the final.
  let lineageIntegrity = 'preserved'
  const byGen = new Map(generations.map(g => [g.generationId, g]))
  if (generations.length) {
    const current = byGen.get(con.generationId)
    if (!current) {
      add('generation_not_found', String(con.generationId))
      lineageIntegrity = 'incomplete' }
    else {
      if (canonicalJson([...(arr(current.parentGenerationIds) ?? [])].sort()) !==
          canonicalJson([...con.parentGenerationIds].sort())) {
        add('lineage_parent_substituted', 'ancestry does not match generation')
        lineageIntegrity = 'violated' }
      // Walk ancestry: every ancestor present, restrictions
      // monotonic, applicability never re-broadens.
      const chain = []
      const seen = new Set()
      const queue = [current]
      while (queue.length) {
        const g = queue.shift()
        if (seen.has(g.generationId)) continue
        seen.add(g.generationId); chain.push(g)
        for (const p of arr(g.parentGenerationIds) ?? []) {
          const parent = byGen.get(p)
          if (!parent) {
            add('lineage_incomplete', `missing generation ${p}`)
            lineageIntegrity = 'incomplete' }
          else queue.push(parent)
        }
      }
      for (const g of chain) {
        if (g.valid === false) {
          add('lineage_invalid_intermediate', g.generationId)
          lineageIntegrity = 'violated' }
        for (const p of arr(g.parentGenerationIds) ?? []) {
          const parent = byGen.get(p)
          if (!parent) continue
          if (shortfall(arr(parent.restrictions) ?? [],
              arr(g.restrictions) ?? []).length) {
            add('lineage_restriction_lost', `${p} -> ${g.generationId}`)
            lineageIntegrity = 'violated'
            restrictionMonotonicity = 'violated' }
          if (!subset(setOf(g.applicability),
              setOf(parent.applicability))) {
            add('lineage_scope_rebroadened', `${p} -> ${g.generationId}`)
            lineageIntegrity = 'violated' }
        }
      }
      if (con.generationId !== src.generationId &&
          !seen.has(src.generationId)) {
        add('lineage_source_not_ancestor', String(src.generationId))
        lineageIntegrity = 'violated' }
    }
  } else if (con.generationId !== src.generationId) {
    add('lineage_incomplete', 'no generation chain supplied')
    lineageIntegrity = 'incomplete' }
  if (con.freshness?.sourceGenerationId !== undefined &&
      con.freshness.sourceGenerationId !== src.generationId) {
    add('projection_stale_generation', 'source generation changed')
    lineageIntegrity = 'violated' }

  const dims = { scopePreservation, classificationIntegrity,
    conditionalIsolation, populationIntegrity, temporalIntegrity,
    causalLanguageIntegrity, contradictionPreservation,
    exportImportClosure, lineageIntegrity, restrictionMonotonicity }
  const codes = findings.map(f => f.code)
  if (codes.some(c => INVALID.has(c))) return finish('invalid', dims)
  const hard = codes.filter(c => !INCOMPLETE.has(c) &&
    c !== 'dissent_declared_omitted')
  if (hard.length) return finish('rejected', dims)
  if (codes.some(c => INCOMPLETE.has(c)) ||
      codes.includes('dissent_declared_omitted'))
    return finish('incomplete', dims)
  if (Object.values(dims).some(v => v === 'unverified'))
    return finish('unresolved', dims)
  const report = finish('verified', dims)
  report.narrowed = narrowed
  report.reportDigest = digestOf({ verdict: 'verified', findings, narrowed })
  return report
}
