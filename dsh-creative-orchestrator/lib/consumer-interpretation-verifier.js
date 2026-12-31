// Round 60 independent verifier (RB-60-10): imports no
// production logic. Own canonicalization, digest, vocabularies;
// raw re-derivation of finding codes and verdict from the
// source + consumer records. A producer verdict, cached
// verdict, or polished report is never trusted (T60-37/38).
import { createHash } from 'node:crypto'

const VERSION = 'dsh-consumer-interpretation/1'
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
const INF = { descriptive: 0, correlational: 1, predictive: 1,
  causal: 2 }
const TYPES = new Set(['dashboard', 'report', 'export', 'api', 'summary'])
const TRANS = new Set(['project/1', 'render/1', 'export/1',
  'import/1', 'paraphrase/1', 'aggregate/1'])
const STATES = new Set(['established_empty', 'unknown',
  'not_collected', 'not_applicable', 'incomplete',
  'contradictory', 'present'])
const FIELDS = new Set(['schemaVersion', 'interpretationId',
  'projectionId', 'sourceCompositionId', 'sourceClaimIds',
  'generationId', 'parentGenerationIds', 'consumerId',
  'consumerType', 'scope', 'classificationDimensions',
  'classification', 'strength', 'conditional', 'conditions',
  'population', 'temporal', 'inferenceType', 'dissent',
  'nonClaims', 'restrictions', 'freshness', 'completeness',
  'transformationTrace', 'presentation', 'exportRecord',
  'importRecord', 'cachedVerdict', 'authority'])
const INVALID = new Set(['schema_version_mismatch',
  'interpretation_identity_mismatch', 'projection_identity_mismatch',
  'source_identity_mismatch', 'authority_forged', 'malformed_input',
  'unknown_semantic_field'])
const INCOMPLETE = new Set(['lineage_incomplete',
  'source_claims_missing', 'freshness_unresolved',
  'completeness_unresolved', 'generation_not_found'])
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256')
  .update('DSH-CONSUMER-INTERPRETATION-V1\0' + canon(v)).digest('hex')
const counts = xs => { const m = new Map()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m }
const short = (need, have) => { const h = counts(have)
  return [...counts(need)].some(([k, n]) => (h.get(k) ?? 0) < n) }
const subset = (a, b) => a.every(x => b.includes(x))

export function verifyConsumerInterpretation(input, report) {
  const problems = []
  if (!isObj(report)) return { ok: false, problems: ['report missing'] }
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority not all false')
  const src = isObj(input?.source) ? input.source : null
  const con = isObj(input?.consumer) ? input.consumer : null
  const gens = arr(input?.generations).filter(isObj)
  const codes = new Set()
  const compare = verdict => {
    const reported = new Set(arr(report.findings).map(f => f?.code))
    for (const c of codes)
      if (!reported.has(c)) problems.push(`missing finding ${c}`)
    for (const c of reported)
      if (!codes.has(c)) problems.push(`fabricated finding ${c}`)
    if (report.verdict !== verdict)
      problems.push(`verdict ${report.verdict} != ${verdict}`)
    return { ok: problems.length === 0, problems }
  }
  if (!src || !con || typeof con.consumerId !== 'string' ||
      !Array.isArray(con.sourceClaimIds) ||
      !Array.isArray(con.parentGenerationIds) ||
      !Array.isArray(con.transformationTrace)) {
    codes.add('malformed_input'); return compare('invalid') }
  if (con.schemaVersion !== VERSION) codes.add('schema_version_mismatch')
  const forged = o => isObj(o.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forged(src) || forged(con)) codes.add('authority_forged')
  for (const k of Object.keys(con))
    if (!FIELDS.has(k)) codes.add('unknown_semantic_field')
  if (!TYPES.has(con.consumerType)) codes.add('unknown_consumer_type')
  for (const t of con.transformationTrace)
    if (!TRANS.has(t)) codes.add('unknown_transformation')

  const srcId = digest({ kind: 'composition',
    sourceClaimIds: [...arr(src.sourceClaimIds)].sort(),
    generationId: src.generationId, scope: src.scope,
    classificationDimensions: src.classificationDimensions,
    classification: src.classification, strength: src.strength,
    conditional: src.conditional, conditions: src.conditions ?? [],
    population: src.population, temporal: src.temporal,
    inferenceType: src.inferenceType, dissent: src.dissent,
    nonClaims: src.nonClaims,
    restrictions: [...arr(src.restrictions)].sort() })
  if (src.compositionId !== srcId) codes.add('source_identity_mismatch')
  if (con.sourceCompositionId !== src.compositionId)
    codes.add('source_identity_mismatch')
  const projId = digest({ kind: 'projection',
    sourceCompositionId: con.sourceCompositionId,
    consumerId: con.consumerId, consumerType: con.consumerType,
    transformationTrace: con.transformationTrace ?? [] })
  if (con.projectionId !== projId)
    codes.add('projection_identity_mismatch')
  const { interpretationId, cachedVerdict, authority, ...rest } = con
  if (con.interpretationId !==
      digest({ kind: 'interpretation', ...rest }))
    codes.add('interpretation_identity_mismatch')
  if (isObj(con.cachedVerdict)) {
    if (con.cachedVerdict.consumerId !== con.consumerId)
      codes.add('cached_verdict_other_consumer')
    if (con.cachedVerdict.payloadDigest !== con.interpretationId)
      codes.add('cached_verdict_stale_payload')
  }

  const sS = isObj(src.scope) ? src.scope : {}
  const cS = isObj(con.scope) ? con.scope : {}
  if (cS.subject !== sS.subject || cS.domain !== sS.domain ||
      cS.geography !== sS.geography)
    codes.add(cS.geography === 'global' && sS.geography !== 'global'
      ? 'scope_broadened_geography'
      : cS.subject === 'universal' ? 'scope_universal_subject'
        : 'scope_substituted')
  if (!subset(arr(cS.applicability), arr(sS.applicability)))
    codes.add('scope_broadened_applicability')

  const sDims = isObj(src.classificationDimensions)
    ? src.classificationDimensions : {}
  const cDims = isObj(con.classificationDimensions)
    ? con.classificationDimensions : {}
  for (const [k, v] of Object.entries(sDims)) {
    if (!(k in cDims)) codes.add('classification_dimension_dropped')
    else if (cDims[k] !== v)
      codes.add(v === 'unknown' ? 'classification_unknown_to_known'
        : 'classification_dimension_altered')
  }
  if (con.presentation?.collapsedLabel === true ||
      con.presentation?.collapsedBoolean === true)
    codes.add('classification_collapsed')
  if ((RANK[con.classification] ?? 1) > (RANK[src.classification] ?? 1))
    codes.add('classification_upgraded')
  if ((SRANK[con.strength] ?? -1) > (SRANK[src.strength] ?? -1))
    codes.add('strength_upgraded')

  const key = c => `${c?.id}:${c?.status}`
  if (short(arr(src.conditions).map(key), arr(con.conditions).map(key)))
    codes.add(arr(src.conditions).some(sc =>
      !arr(con.conditions).some(cc => cc.id === sc.id))
      ? 'condition_omitted' : 'condition_status_altered')
  for (const cc of arr(con.conditions)) {
    const sc = arr(src.conditions).find(x => x.id === cc.id)
    if (sc?.status === 'unknown' && cc.status === 'satisfied')
      codes.add('condition_unknown_satisfied')
  }
  if (src.conditional === true && con.conditional !== true)
    codes.add('conditional_to_unconditional')

  const sP = isObj(src.population) ? src.population : {}
  const cP = isObj(con.population) ? con.population : {}
  if (!subset(arr(cP.included), arr(sP.included)))
    codes.add('population_outside_source')
  if (cP.denominator !== sP.denominator)
    codes.add('population_denominator_changed')
  if (cP.claimedUniversal === true && sP.claimedUniversal !== true)
    codes.add('population_subgroup_universal')
  if (sP.sample === true && cP.sample !== true)
    codes.add('population_sample_generalized')

  const sT = isObj(src.temporal) ? src.temporal : {}
  const cT = isObj(con.temporal) ? con.temporal : {}
  if (cT.start < sT.start || cT.end > sT.end)
    codes.add('temporal_expanded')
  if (sT.status === 'historical' && cT.status === 'current')
    codes.add('temporal_historical_as_current')
  if (cT.observedAt !== sT.observedAt)
    codes.add(cT.observedAt === con.freshness?.projectedAt
      ? 'temporal_observation_replaced'
      : 'temporal_timestamp_substituted')
  if (src.freshness?.status === 'stale' &&
      (con.freshness?.status === 'fresh' ||
       con.presentation?.currentStatus === true))
    codes.add('temporal_stale_as_fresh')
  if (!isObj(con.freshness) || typeof con.freshness.status !== 'string' ||
      !con.freshness.status)
    codes.add('freshness_unresolved')

  const sInf = INF[src.inferenceType], cInf = INF[con.inferenceType]
  if (sInf === undefined || cInf === undefined)
    codes.add('unknown_inference_type')
  else if (cInf > sInf) codes.add('inference_type_upgraded')
  const labelInf = INF[con.presentation?.inferenceLabel]
  if (labelInf !== undefined && sInf !== undefined && labelInf > sInf)
    codes.add('inference_label_upgraded')
  if (src.inferenceType === 'predictive' &&
      con.presentation?.observedOutcome === true)
    codes.add('prediction_as_observed')
  if ((SRANK[con.presentation?.assertionStrength] ?? -1) >
      (SRANK[src.strength] ?? -1))
    codes.add('paraphrase_strengthened')

  const sD = isObj(src.dissent) ? src.dissent : {}
  const cD = isObj(con.dissent) ? con.dissent : {}
  if (!STATES.has(cD.state)) codes.add('dissent_state_unknown_vocabulary')
  else if (cD.state !== sD.state)
    codes.add(sD.state === 'unknown' && cD.state === 'established_empty'
      ? 'dissent_unknown_as_empty' : 'dissent_state_altered')
  const dissentShort = short(arr(sD.items), arr(cD.items))
  if (dissentShort)
    codes.add(con.completeness?.declaredOmittedDissent === true
      ? 'dissent_declared_omitted' : 'dissent_dropped')
  if (arr(sD.items).length && con.presentation?.consensusLabel === true)
    codes.add('dissent_hidden_consensus')
  if (sD.state === 'contradictory' &&
      con.presentation?.resolvedLabel === true)
    codes.add('contradiction_presented_resolved')
  if (con.completeness?.claimedComplete === true && dissentShort)
    codes.add('partial_presented_complete')

  const sN = isObj(src.nonClaims) ? src.nonClaims : {}
  const cN = isObj(con.nonClaims) ? con.nonClaims : {}
  if (cN.state !== sN.state || short(arr(sN.items), arr(cN.items)))
    codes.add('non_claim_dropped')
  if (short(arr(src.restrictions), arr(con.restrictions)))
    codes.add('restriction_removed')

  if (isObj(con.exportRecord)) {
    const required = ['scope', 'classificationDimensions',
      'conditions', 'population', 'temporal', 'inferenceType',
      'dissent', 'nonClaims', 'restrictions']
    if (required.some(f => !arr(con.exportRecord.fields).includes(f)))
      codes.add('export_semantic_loss')
  }
  if (isObj(con.importRecord) &&
      con.importRecord.defaultedRestrictions === 'permissive')
    codes.add('import_restriction_defaulted')

  if (short(arr(src.sourceClaimIds), con.sourceClaimIds))
    codes.add(con.completeness?.claimedComplete === true
      ? 'coverage_overclaimed' : 'source_claims_missing')
  if (!isObj(con.completeness) ||
      typeof con.completeness.state !== 'string' ||
      !con.completeness.state)
    codes.add('completeness_unresolved')

  const byGen = new Map(gens.map(g => [g.generationId, g]))
  if (gens.length) {
    const current = byGen.get(con.generationId)
    if (!current) codes.add('generation_not_found')
    else {
      if (canon([...arr(current.parentGenerationIds)].sort()) !==
          canon([...con.parentGenerationIds].sort()))
        codes.add('lineage_parent_substituted')
      const seen = new Set(); const queue = [current]; const chain = []
      while (queue.length) {
        const g = queue.shift()
        if (seen.has(g.generationId)) continue
        seen.add(g.generationId); chain.push(g)
        for (const p of arr(g.parentGenerationIds)) {
          const parent = byGen.get(p)
          if (!parent) codes.add('lineage_incomplete')
          else queue.push(parent)
        }
      }
      for (const g of chain) {
        if (g.valid === false) codes.add('lineage_invalid_intermediate')
        for (const p of arr(g.parentGenerationIds)) {
          const parent = byGen.get(p)
          if (!parent) continue
          if (short(arr(parent.restrictions), arr(g.restrictions)))
            codes.add('lineage_restriction_lost')
          if (!subset(arr(g.applicability), arr(parent.applicability)))
            codes.add('lineage_scope_rebroadened')
        }
      }
      if (con.generationId !== src.generationId &&
          !seen.has(src.generationId))
        codes.add('lineage_source_not_ancestor')
    }
  } else if (con.generationId !== src.generationId)
    codes.add('lineage_incomplete')
  if (con.freshness?.sourceGenerationId !== undefined &&
      con.freshness.sourceGenerationId !== src.generationId)
    codes.add('projection_stale_generation')

  const list = [...codes]
  if (list.some(c => INVALID.has(c))) return compare('invalid')
  const hard = list.filter(c => !INCOMPLETE.has(c) &&
    c !== 'dissent_declared_omitted')
  if (hard.length) return compare('rejected')
  if (list.some(c => INCOMPLETE.has(c)) ||
      list.includes('dissent_declared_omitted'))
    return compare('incomplete')
  // Unverified dimensions (unknown inference/dissent vocab)
  // already produced hard codes above; nothing else can be
  // unresolved without a finding.
  return compare('verified')
}
