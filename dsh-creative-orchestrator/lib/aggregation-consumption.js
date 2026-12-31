// Round 67 (GPT backend review RB-67-01..35): cross-consumer
// aggregation consumption integrity, semantic projection and
// downstream decision noninterference. Core ruling: a verified
// aggregate may be consumed only within the semantic,
// population, temporal, dependency and restriction boundaries
// that made it verifiable; verification of an aggregate does
// not verify every interpretation of it. Claim strength is
// monotonic non-increasing downstream. Pure deterministic: no
// fs, no network, no clocks, no randomness, no input mutation,
// no import of the Round 66 production module. Evidence-only:
// authority flags structurally false, tool count unchanged
// (277). No silent downgrade (RB-67-24).
import { createHash } from 'node:crypto'

export const AGGREGATION_CONSUMPTION_VERSION =
  'dsh-aggregation-consumption/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
// RB-67-27 precedence (note: differs from Round 66 order).
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const TOP_FIELDS = new Set(['schemaVersion', 'source', 'sources',
  'consumer', 'projection', 'currentSnapshot', 'chain', 'authority'])
const PROJECTION_FIELDS = new Set(['type', 'contractId', 'consumerId',
  'sourceAggregateId', 'sourceContentIdentity', 'sourceRef',
  'retainedFields', 'omittedFields', 'narrowedFields', 'encoding',
  'verdict', 'booleanVerified', 'counts', 'populationId',
  'populationDefinitionId', 'generation', 'componentGenerations',
  'crossGenerationComparison', 'temporalRef', 'interval',
  'historicalLabel', 'claimsCurrent', 'cacheTimestampRefresh',
  'scope', 'purpose', 'scopeRelation', 'method', 'weight',
  'independence', 'nestedProvenance', 'provenanceReference',
  'restrictions', 'dissent', 'claims', 'summaryClaims',
  'confidenceAsTruth', 'missingAs', 'defaults', 'subset',
  'counterfactual', 'cache', 'equivalenceClaimed',
  'equivalenceEvidence', 'collapsedMissingNull',
  'collapsedFalseAbsent', 'decision', 'authority', 'consensusClaim'])
export const LIMITS = Object.freeze({
  maxItems: 10000, maxStringLength: 100000, maxDepth: 32 })
const COUNT_KEYS = ['declared', 'eligible', 'received', 'missing',
  'excluded', 'unverifiable']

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
  .update('DSH-AGGREGATION-CONSUMPTION-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxItems ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
const sortedUniq = v => [...new Set(v)].sort()
const multiset = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const droppedFrom = (src, proj) => {
  const p = multiset(proj); const out = []
  for (const [k, n] of multiset(src))
    if ((p.get(k) ?? 0) < n) out.push(k)
  return out.sort() }
const hasCycle = (v, seen = new Set(), depth = 0) => {
  if (v === null || typeof v !== 'object' || depth > LIMITS.maxDepth)
    return depth > LIMITS.maxDepth
  if (seen.has(v)) return true
  seen.add(v)
  for (const x of Object.values(v))
    if (hasCycle(x, seen, depth + 1)) return true
  seen.delete(v); return false }
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forgedAuthority = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const countsOf = c => isObj(c) ? Object.fromEntries(COUNT_KEYS.map(
  k => [k, Number.isInteger(c[k]) && c[k] >= 0 ? c[k] : null])) : null

export function evaluateAggregationConsumption(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail: String(detail) })
  const limits = []
  const finish = extra => {
    const classes = sortedUniq(findings.map(f => f.verdict))
    const verdict = PRECEDENCE.find(v => classes.includes(v)) ??
      (limits.length ? 'verified_with_limits' : 'verified')
    return { schemaVersion: AGGREGATION_CONSUMPTION_VERSION,
      verdict, classifications: classes, findings, limits,
      limitations: [
        'semantic equivalence of arbitrary natural-language ' +
          'summaries is not established',
        'truth of source observations is not established',
        'external freshness of evidence is not established',
        'authenticity of external identities is not established'],
      decision: null,
      noninterference: 'consumption verification is evidence ' +
        'about the input, not permission to act',
      ...extra, authority: authorityAllFalse() }
  }
  if (!isObj(input)) {
    add('malformed_input', 'invalid', 'input not object')
    return finish({ consumptionIdentity: null })
  }
  if (hasCycle(input)) add('cyclic_provenance', 'invalid', 'input')
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k)) add('unknown_top_field', 'invalid', k)
  if (input.schemaVersion !== AGGREGATION_CONSUMPTION_VERSION)
    add('schema_version_mismatch', 'unverifiable',
      input.schemaVersion ?? null)
  if (forgedAuthority(input))
    add('authority_forged', 'invalid', 'input')

  const src = isObj(input.source) ? input.source : {}
  const proj = isObj(input.projection) ? input.projection : {}
  const consumer = isObj(input.consumer) ? input.consumer : {}
  for (const k of Object.keys(proj))
    if (!PROJECTION_FIELDS.has(k))
      add('unknown_projection_field', 'invalid', k)
  if (forgedAuthority(proj))
    add('authority_forged', 'invalid', 'projection')
  if (isObj(proj.decision) &&
      Object.values(proj.decision).some(v => v === true))
    add('decision_authority_claimed', 'invalid', 'decision')

  // RB-67-03 source binding; content identity recomputed, a
  // producer identifier alone is never sufficient.
  const { contentIdentity: claimedContent, ...srcCore } = src
  const sourceContentIdentity = digestDomain('source', srcCore)
  if (isStr(claimedContent) && claimedContent !== sourceContentIdentity)
    add('source_content_identity_forged', 'invalid', src.aggregateId)
  if (!isStr(src.aggregateId))
    add('source_identity_missing', 'incomplete', 'aggregateId')
  if (src.available === false || proj.sourceRef?.resolvable === false)
    add('source_unavailable', 'unverifiable', src.aggregateId ?? null)
  if (!isStr(proj.sourceAggregateId))
    add('projection_omits_source_identity', 'incomplete', 'projection')
  else if (isStr(src.aggregateId) &&
      proj.sourceAggregateId !== src.aggregateId)
    add('projection_source_mismatch', 'invalid', proj.sourceAggregateId)
  if (isStr(proj.sourceContentIdentity) &&
      proj.sourceContentIdentity !== sourceContentIdentity)
    add('projection_source_content_mismatch', 'invalid',
      proj.sourceAggregateId ?? null)
  // Duplicate source identity with conflicting content (T67-10).
  const byId = new Map()
  for (const s of arr(input.sources) ?? []) {
    if (!isObj(s) || !isStr(s.aggregateId)) continue
    const { contentIdentity: _c, ...core } = s
    const id = digestDomain('source', core)
    if (byId.has(s.aggregateId) && byId.get(s.aggregateId) !== id)
      add('duplicate_source_conflicting_content', 'inconsistent',
        s.aggregateId)
    byId.set(s.aggregateId, id)
  }
  // RB-67-33/34 composition closure + equivalence proof.
  for (const link of arr(input.chain) ?? [])
    if (!isObj(link) || link.sourceAggregateId !== src.aggregateId ||
        link.closureEstablished !== true)
      add('chain_closure_unestablished', 'unverifiable',
        link?.id ?? null)
  if (proj.equivalenceClaimed === true &&
      strs(proj.equivalenceEvidence).length === 0)
    add('equivalence_asserted_without_proof', 'unverifiable',
      'equivalence')

  // Source verdict is preserved, never upgraded (RB-67-05/27).
  const srcVerdict = VERDICTS.includes(src.verdict) ? src.verdict : null
  if (!srcVerdict)
    add('source_verdict_missing_or_invalid', 'unverifiable',
      src.verdict ?? null)
  else if (!['verified', 'verified_with_limits'].includes(srcVerdict))
    add('source_verdict_preserved', srcVerdict, srcVerdict)
  else if (srcVerdict === 'verified_with_limits')
    limits.push('source_verified_with_limits')
  if (isStr(proj.verdict)) {
    const allowed = proj.verdict === srcVerdict ||
      (srcVerdict === 'verified' &&
        proj.verdict === 'verified_with_limits')
    if (!allowed)
      add('claim_strengthening_or_verdict_conversion',
        'inconsistent', srcVerdict + '->' + proj.verdict)
  }
  if (proj.booleanVerified === true &&
      srcVerdict === 'verified_with_limits')
    add('verified_with_limits_collapsed_to_boolean', 'inconsistent',
      'booleanVerified')
  if (proj.confidenceAsTruth === true)
    add('confidence_represented_as_truth', 'inconsistent', 'confidence')

  // RB-67-07 population accounting preservation.
  const sc = countsOf(src.counts); const pc = countsOf(proj.counts)
  if (!sc || COUNT_KEYS.some(k => sc[k] === null))
    add('source_counts_malformed', 'invalid', 'counts')
  else {
    if (sc.eligible !== sc.received + sc.missing + sc.excluded +
        sc.unverifiable)
      add('source_accounting_identity_broken', 'invalid', 'counts')
    if (sc.eligible === 0 &&
        (proj.consensusClaim === true || proj.verdict === 'verified'))
      add('empty_population_presented_as_consensus', 'invalid',
        'eligible=0')
    if (!pc)
      add('projection_omits_population_accounting', 'incomplete',
        'counts')
    else {
      const subset = isObj(proj.subset) &&
        proj.subset.explicit === true &&
        proj.subset.originalDenominatorPreserved === true
      if (subset) limits.push('explicit_subset_original_denominator')
      for (const k of COUNT_KEYS) {
        if (pc[k] === sc[k]) continue
        if (k === 'declared' && pc[k] < sc[k] && !subset)
          add('declared_population_silently_narrowed',
            'incompatible', k)
        else if ((k === 'eligible' || k === 'missing') &&
            pc[k] < sc[k] && !subset)
          add('denominator_or_missingness_removed', 'invalid', k)
        else if (!subset)
          add('population_accounting_altered', 'inconsistent',
            k + ':' + sc[k] + '->' + pc[k])
      }
      if (proj.counts?.missing === null && sc.missing > 0)
        add('missing_collapsed_to_null', 'invalid', 'missing')
    }
  }
  if (isStr(proj.populationId) && isStr(src.populationId) &&
      proj.populationId !== src.populationId)
    add('population_identity_changed', 'invalid', proj.populationId)
  if (!isStr(proj.populationId) && isStr(src.populationId))
    add('population_identity_omitted', 'incomplete', 'populationId')
  if (isStr(proj.populationDefinitionId) &&
      isStr(src.populationDefinitionId) &&
      proj.populationDefinitionId !== src.populationDefinitionId)
    add('population_definition_changed_under_identity', 'invalid',
      proj.populationDefinitionId)
  // RB-67-11 missingness cannot become classification.
  if (isStr(proj.missingAs) || isObj(proj.defaults))
    add('missingness_converted_to_classification', 'inconsistent',
      proj.missingAs ?? 'defaults')
  if (proj.collapsedMissingNull === true)
    add('missing_null_collapsed', 'invalid', 'canonicalization')
  if (proj.collapsedFalseAbsent === true)
    add('false_absent_collapsed', 'invalid', 'canonicalization')

  // RB-67-08 independence qualification.
  const si = isObj(src.independence) ? src.independence : {}
  const pi = isObj(proj.independence) ? proj.independence : null
  if (!pi)
    add('independence_qualification_omitted', 'incomplete',
      'independence')
  else {
    if (pi.established === true && si.established !== true)
      add('shared_root_presented_as_independent', 'non_independent',
        'independence')
    if (si.established !== true && srcVerdict === 'verified' &&
        pi.established === true)
      add('independence_not_established', 'non_independent', 'source')
    if (Array.isArray(si.aliasFolding) && !Array.isArray(pi.aliasFolding))
      add('alias_folding_omitted', 'incomplete', 'aliasFolding')
    const srcRoots = sortedUniq(strs(si.dependencyRoots))
    const projRoots = sortedUniq(strs(pi.dependencyRoots))
    if (canonicalJson(srcRoots) !== canonicalJson(projRoots) &&
        srcRoots.length)
      add('dependency_root_substituted', 'inconsistent',
        projRoots.join(','))
    if (Number.isInteger(pi.independentRootCount) &&
        Number.isInteger(si.independentRootCount) &&
        pi.independentRootCount > si.independentRootCount)
      add('independent_root_count_inflated', 'non_independent',
        pi.independentRootCount)
  }

  // RB-67-09 weighted/unweighted separation.
  if (isStr(proj.method) && isStr(src.method) &&
      proj.method !== src.method)
    add('weighting_method_mislabeled', 'inconsistent',
      src.method + '->' + proj.method)
  if (src.method === 'weighted') {
    const sw = isObj(src.weight) ? src.weight : {}
    const pw = isObj(proj.weight) ? proj.weight : null
    if (!pw || !isStr(pw.source))
      add('weight_source_omitted', 'incomplete', 'weight.source')
    else {
      if (pw.normalization !== sw.normalization)
        add('weight_normalization_altered', 'invalid',
          String(pw.normalization))
      if (typeof pw.normalization === 'number' &&
          !Number.isFinite(pw.normalization))
        add('weight_nonfinite', 'invalid', 'normalization')
    }
    if (isObj(src.weight) &&
        typeof src.weight.normalization === 'number' &&
        !Number.isFinite(src.weight.normalization))
      add('weight_nonfinite', 'invalid', 'source.normalization')
  }

  // RB-67-10/21 nested provenance + export compression.
  const sn = isObj(src.nestedProvenance) ? src.nestedProvenance : null
  const pn = isObj(proj.nestedProvenance) ? proj.nestedProvenance : null
  if (sn && sortedUniq(strs(sn.memberIds)).length) {
    const ref = isObj(proj.provenanceReference)
      ? proj.provenanceReference : null
    const refOk = ref?.resolvable === true && ref?.immutable === true
    if (ref && !refOk)
      add('compact_provenance_reference_unresolvable',
        'unverifiable', ref.id ?? null)
    else if (!refOk &&
        canonicalJson(sortedUniq(strs(pn?.memberIds))) !==
          canonicalJson(sortedUniq(strs(sn.memberIds))))
      add('nested_provenance_truncated', 'incomplete',
        'nestedProvenance')
  }

  // RB-67-15 restrictions / dissent preservation (multiset).
  const droppedR = droppedFrom(src.restrictions, proj.restrictions)
  if (droppedR.length)
    add('minority_restrictions_removed', 'inconsistent',
      droppedR.join(','))
  else if (strs(src.restrictions).length)
    limits.push('restrictions_preserved')
  const droppedD = droppedFrom(src.dissent, proj.dissent)
  if (droppedD.length)
    add('dissent_removed', 'inconsistent', droppedD.join(','))

  // RB-67-22 summary claims subset of source claims.
  const srcClaims = new Map((arr(src.claims) ?? [])
    .filter(c => isObj(c) && isStr(c.id)).map(c => [c.id, c]))
  for (const c of [...(arr(proj.claims) ?? []),
      ...(arr(proj.summaryClaims) ?? [])]) {
    if (!isObj(c) || !isStr(c.id)) {
      add('claim_malformed', 'invalid', 'claim'); continue }
    const s = srcClaims.get(c.id)
    if (!s)
      add('summary_claim_not_in_source', 'inconsistent', c.id)
    else if (typeof c.strength === 'number' &&
        typeof s.strength === 'number' && c.strength > s.strength)
      add('summary_claim_stronger_than_source', 'inconsistent', c.id)
    else if (isStr(c.predicate) && isStr(s.predicate) &&
        c.predicate !== s.predicate && c.strengthened === true)
      add('summary_claim_stronger_than_source', 'inconsistent', c.id)
  }

  // RB-67-12/13 temporal + generation.
  const intervalBad = iv => isObj(iv) &&
    typeof iv.start === 'number' && typeof iv.end === 'number' &&
    iv.end < iv.start
  if (intervalBad(src.interval) || intervalBad(proj.interval))
    add('temporal_interval_malformed', 'invalid', 'interval')
  if (!isStr(proj.temporalRef) && isStr(src.temporalRef))
    add('temporal_boundary_omitted', 'incomplete', 'temporalRef')
  if (src.historical === true) {
    if (proj.claimsCurrent === true ||
        proj.historicalLabel !== 'historical')
      add('historical_presented_as_current', 'incompatible',
        'historical')
    else limits.push('historical_correctly_labeled')
  }
  if (proj.cacheTimestampRefresh === true)
    add('cache_timestamp_refreshes_age', 'inconsistent', 'cache')
  const compGens = sortedUniq(strs(proj.componentGenerations))
  if (compGens.length > 1) {
    if (proj.crossGenerationComparison === true)
      limits.push('explicit_cross_generation_comparison')
    else add('generations_silently_combined', 'inconsistent',
      compGens.join(','))
  }
  if (isStr(proj.generation) && isStr(src.generation) &&
      proj.generation !== src.generation &&
      proj.crossGenerationComparison !== true)
    add('generation_mismatch', 'incompatible',
      src.generation + '->' + proj.generation)

  // RB-67-14 consumer-context binding.
  if (!isStr(consumer.id))
    add('consumer_identity_missing', 'incomplete', 'consumer.id')
  if (isStr(proj.consumerId) && isStr(consumer.id) &&
      proj.consumerId !== consumer.id)
    add('consumer_identity_spoofed', 'invalid', proj.consumerId)
  const consumerContextIdentity = digestDomain('consumer-context', {
    id: consumer.id ?? null, scope: consumer.scope ?? null,
    purpose: consumer.purpose ?? null,
    generation: consumer.generation ?? null,
    temporalRef: consumer.temporalRef ?? null })
  if (isStr(consumer.contextIdentity) &&
      consumer.contextIdentity !== consumerContextIdentity)
    add('consumer_context_hash_mismatch', 'invalid', consumer.id)
  if (!isStr(consumer.purpose))
    add('consumer_purpose_omitted', 'incomplete', 'purpose')
  else if (isStr(src.purpose) && consumer.purpose !== src.purpose)
    add('consumer_purpose_mismatch', 'incompatible', consumer.purpose)
  if (isStr(consumer.scope) && isStr(src.scope) &&
      consumer.scope !== src.scope) {
    if (proj.scopeRelation === 'narrowed' && !droppedR.length)
      limits.push('scope_narrowed_restrictions_preserved')
    else add('consumer_scope_mismatch_or_widened', 'incompatible',
      consumer.scope)
  }
  if (isStr(proj.purpose) && isStr(src.purpose) &&
      proj.purpose !== src.purpose)
    add('projection_purpose_mismatch', 'incompatible', proj.purpose)
  if (isStr(proj.scope) && isStr(src.scope) &&
      proj.scope !== src.scope && proj.scopeRelation !== 'narrowed')
    add('projection_scope_mismatch_or_widened', 'incompatible',
      proj.scope)
  if (proj.type === 'narrowing' || proj.type === 'summary')
    limits.push('projection_type_' + proj.type)

  // RB-67-18 counterfactual integrity.
  const cf = isObj(proj.counterfactual) ? proj.counterfactual : null
  if (cf) {
    if (cf.replacesOriginal === true ||
        cf.originalAggregateId !== src.aggregateId)
      add('counterfactual_replaces_original', 'inconsistent',
        cf.id ?? null)
    else if (cf.inheritsOriginalVerdict === true)
      add('counterfactual_inherits_verdict', 'inconsistent',
        cf.id ?? null)
    else limits.push('counterfactual_linked_to_original')
  }

  // RB-67-20 membership-change invalidation.
  const snap = isObj(input.currentSnapshot)
    ? input.currentSnapshot : null
  if (snap && (snap.membershipIdentity !==
        src.membershipIdentity && isStr(snap.membershipIdentity) &&
        isStr(src.membershipIdentity))) {
    if (proj.claimsCurrent === true || proj.cache?.reuseClaimed)
      add('membership_changed_snapshot_reused', 'incompatible',
        snap.membershipIdentity)
    else if (proj.historicalLabel === 'historical')
      limits.push('old_snapshot_historical')
    else add('membership_changed_after_verification',
      'incompatible', snap.membershipIdentity)
  }

  // RB-67-06 boundary tuple + RB-67-19 cache identity.
  const boundary = {
    population: src.populationId ?? null, counts: sc,
    dependencyRoots: sortedUniq(strs(si.dependencyRoots)),
    independence: si.established ?? null,
    method: src.method ?? null,
    nested: src.nestedProvenanceId ?? null,
    scope: src.scope ?? null, purpose: src.purpose ?? null,
    restrictions: sortedUniq(strs(src.restrictions)),
    generation: src.generation ?? null,
    temporalRef: src.temporalRef ?? null,
    consumerContext: consumerContextIdentity,
    sourceVerdict: srcVerdict }
  const boundaryIdentity = digestDomain('boundary', boundary)
  const cacheIdentity = digestDomain('cache', {
    source: sourceContentIdentity, boundary: boundaryIdentity,
    population: src.populationId ?? null,
    generation: src.generation ?? null,
    temporalRef: src.temporalRef ?? null,
    consumerContext: consumerContextIdentity,
    contract: proj.contractId ?? null,
    schema: AGGREGATION_CONSUMPTION_VERSION })
  const cache = isObj(proj.cache) ? proj.cache : null
  if (cache?.reuseClaimed === true) {
    const dims = new Set(strs(cache.dimensions))
    for (const d of ['source', 'boundary', 'population',
        'generation', 'temporal', 'consumerContext', 'contract',
        'schema'])
      if (!dims.has(d))
        add('cache_key_omits_dimension', 'incompatible', d)
    if (isStr(cache.key) && cache.key !== cacheIdentity)
      add('cache_key_mismatch', 'incompatible', 'cache.key')
    if (isStr(cache.contractId) && isStr(proj.contractId) &&
        cache.contractId !== proj.contractId)
      add('cache_reused_across_projection_contract',
        'incompatible', cache.contractId)
  }
  const consumptionIdentity = digestDomain('consumption', {
    source: sourceContentIdentity, boundary: boundaryIdentity,
    cache: cacheIdentity,
    projectionType: proj.type ?? null,
    contract: proj.contractId ?? null,
    retained: sortedUniq(strs(proj.retainedFields)),
    omitted: sortedUniq(strs(proj.omittedFields)),
    narrowed: sortedUniq(strs(proj.narrowedFields)) })
  return finish({
    sourceAggregateId: src.aggregateId ?? null,
    sourceContentIdentity, sourceVerdict: srcVerdict,
    boundaryIdentity, cacheIdentity, consumptionIdentity,
    consumerContextIdentity, counts: sc,
    projectionCounts: pc,
    restrictionsPreserved: droppedR.length === 0,
    dissentPreserved: droppedD.length === 0,
    supportedClaims: [...srcClaims.keys()].sort() })
}
