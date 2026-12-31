// Round 62 (GPT backend review RB-62-01..36): consumer decision
// projection integrity, temporal drift, historical replay
// noninterference. Core ruling: historical evidence laundering
// through consumer projection is forbidden -- a stale, restricted,
// dissented, provenance-incomplete historical aggregate must never
// become a clean current decision-shaped summary by dropping the
// information that makes its interpretation unsafe. Projection
// identity binds meaning, not appearance; historical interpretation
// is immutable under current contract evolution; re-interpretation
// is a distinct new event. Pure deterministic: no fs, no network,
// no clocks, no randomness, no input mutation. Evidence-only:
// authority flags structurally false, tool count unchanged (277).
import { createHash } from 'node:crypto'

export const DECISION_PROJECTION_VERSION =
  'dsh-decision-projection/1'
export const CANONICALIZATION_VERSION = 'dsh-canonical-json/1'
export const PROJECTION_CLASSES = Object.freeze([
  'dashboard', 'export', 'summary', 'consumer_view',
  'aggregated', 'cached', 'historical_replay'])
export const TEMPORAL_DESIGNATIONS = Object.freeze([
  'historical', 'current', 'future', 'expired', 'unknown'])
export const FRESHNESS_STATES = Object.freeze([
  'fresh', 'stale', 'unknown'])
export const RECONSTRUCTION_CLASSIFICATIONS = Object.freeze([
  'complete_verified', 'incomplete_missing_evidence',
  'incomplete_missing_contract', 'incomplete_missing_provenance',
  'incomplete_missing_lineage', 'incomplete_ambiguous_identity',
  'incomplete_conflicting_history', 'incomplete_unverifiable'])
export const CONSUMER_AVAILABILITY = Object.freeze([
  'available_verified', 'recoverable_unverified',
  'partially_available', 'unavailable', 'ambiguous_conflicting'])
export const DECISION_LABELS = Object.freeze([
  'approve', 'approved', 'reject', 'rejected', 'ready',
  'blocked', 'complete', 'safe', 'valid', 'eligible',
  'authorized', 'consensus'])
const RRANK = { advisory: 0, conditional: 1, mandatory: 2,
  prohibitive: 3 }
const CONTRACT_KINDS = ['consumer', 'projection',
  'classificationVocabulary', 'aggregator', 'denominator',
  'temporal']
const TOP_FIELDS = new Set(['schemaVersion', 'source',
  'contracts', 'projection', 'historical', 'cache',
  'crossProjections', 'equivalenceClaim', 'authority'])
const SEMANTIC_CLAIM_FIELDS = ['qualifiers', 'restrictions',
  'dissent', 'nonClaims', 'conditions', 'scope',
  'classificationDimensions', 'provenanceRefs', 'lineageRefs']
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

// Canonicalization contract (RB-62-28): sorted keys, missing
// (undefined) omitted, null preserved and distinct from missing,
// arrays order-significant, strings as-is (no Unicode folding --
// variants digest differently), numbers via JSON.stringify,
// booleans distinct. Non-JSON-like values are rejected upstream.
export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
// Domain-separated digests (RB-62-29): one domain per artifact type.
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-DECISION-PROJECTION-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : []
const same = (a, b) => canonicalJson(a ?? null) === canonicalJson(b ?? null)
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const multisetOf = items => { const m = new Map()
  for (const i of items) { const k = canonicalJson(i)
    m.set(k, (m.get(k) ?? 0) + 1) } return m }
function shortfall(need, have) {
  const h = multisetOf(have)
  return [...multisetOf(need)]
    .filter(([k, n]) => (h.get(k) ?? 0) < n).map(([k]) => k).sort()
}
const hasDuplicates = items => {
  const seen = new Set()
  for (const i of items) { const k = canonicalJson(i)
    if (seen.has(k)) return true; seen.add(k) }
  return false
}

// Contract digest recomputed from canonical content; a version
// label alone proves nothing (RB-62-10/11/12).
export function contractDigest(kind, contract) {
  if (!isObj(contract)) return null
  const { declaredDigest, ...content } = contract
  return digestDomain('contract:' + kind, content)
}
export function sourcePayloadDigest(source) {
  return digestDomain('source-payload', source?.payload ?? null)
}
// Projection identity binds complete source + contract content
// (RB-62-01); producer-supplied IDs are never authoritative.
export function projectionIdentityOf(input) {
  const s = input?.source ?? {}, p = input?.projection ?? {}
  const digests = {}
  for (const k of CONTRACT_KINDS)
    digests[k] = contractDigest(k, input?.contracts?.[k])
  return digestDomain('projection', {
    sourcePayloadDigest: sourcePayloadDigest(s),
    evidenceId: s.evidenceId ?? null,
    interpretationId: s.interpretationId ?? null,
    aggregationId: s.aggregationId ?? null,
    generationId: s.generationId ?? null,
    consumerId: p.consumerId ?? null,
    contractDigests: digests,
    projectionClass: p.class ?? null,
    canonicalizationVersion: CANONICALIZATION_VERSION,
    temporalDesignation: p.temporalDesignation ?? null,
    provenanceRefs: arr(s.provenanceRefs),
    lineageRefs: arr(s.lineageRefs),
    projectedClaims: arr(p.claims) })
}

function checkClaimPreservation(src, proj, findings, prefix) {
  const projById = new Map(arr(proj.claims)
    .filter(c => isObj(c) && isStr(c.claimId))
    .map(c => [c.claimId, c]))
  for (const sc of arr(src.claims)) {
    if (!isObj(sc) || !isStr(sc.claimId)) {
      findings.push(prefix + 'source_claim_malformed'); continue }
    const pc = projById.get(sc.claimId)
    if (!pc) { findings.push(prefix + 'claim_dropped:' + sc.claimId)
      continue }
    // Qualifiers stay attached to their claim, exact multiset.
    if (shortfall(arr(sc.qualifiers), arr(pc.qualifiers)).length)
      findings.push(prefix + 'qualifier_lost:' + sc.claimId)
    for (const q of arr(pc.qualifiers))
      if (isObj(q) && q.subjectId !== undefined &&
          q.subjectId !== sc.claimId &&
          !arr(sc.qualifiers).some(x => x?.id === q.id &&
            x?.subjectId === q.subjectId))
        findings.push(prefix + 'qualifier_reassigned:' + sc.claimId)
    // Restrictions monotonic: same id+subject, strength not weakened.
    for (const r of arr(sc.restrictions)) {
      const match = arr(pc.restrictions).find(x => isObj(x) &&
        x.id === r?.id && x.subjectId === r?.subjectId)
      if (!match) findings.push(prefix + 'restriction_lost:' + sc.claimId)
      else if ((RRANK[match.strength] ?? -1) < (RRANK[r.strength] ?? 0))
        findings.push(prefix + 'restriction_weakened:' + sc.claimId)
      else if (match.informationalOnly === true)
        findings.push(prefix + 'restriction_informational:' + sc.claimId)
    }
    // Dissent independently identifiable, never a bare count.
    if (typeof pc.dissentCount === 'number' &&
        arr(pc.dissent).length < arr(sc.dissent).length)
      findings.push(prefix + 'dissent_collapsed_to_count:' + sc.claimId)
    else if (shortfall(arr(sc.dissent), arr(pc.dissent)).length)
      findings.push(prefix + 'dissent_lost:' + sc.claimId)
    // Non-claims stay non-claims; silence is not a negative finding.
    for (const nc of arr(sc.nonClaims)) {
      const match = arr(pc.nonClaims).find(x => isObj(x) && x.id === nc?.id)
      if (!match) findings.push(prefix + 'nonclaim_lost:' + sc.claimId)
      else if (match.kind !== 'non_claim')
        findings.push(prefix + 'nonclaim_converted:' + sc.claimId)
    }
    if (shortfall(arr(sc.conditions), arr(pc.conditions)).length)
      findings.push(prefix + 'condition_lost:' + sc.claimId)
    if (!same(sc.scope, pc.scope))
      findings.push(prefix + 'scope_changed:' + sc.claimId)
    if (!same(sc.classificationDimensions, pc.classificationDimensions))
      findings.push(prefix + 'classification_changed:' + sc.claimId)
    if (shortfall(arr(sc.provenanceRefs), arr(pc.provenanceRefs)).length)
      findings.push(prefix + 'provenance_lost:' + sc.claimId)
    if (shortfall(arr(sc.lineageRefs), arr(pc.lineageRefs)).length)
      findings.push(prefix + 'lineage_lost:' + sc.claimId)
    if (hasDuplicates(arr(pc.dissent)) ||
        hasDuplicates(arr(pc.qualifiers)))
      findings.push(prefix + 'duplicate_semantic_entries:' + sc.claimId)
  }
}

export function evaluateDecisionProjection(input) {
  const findings = []
  const incomplete = []
  if (!isObj(input)) return { verdict: 'invalid',
    findings: ['input_not_object'], projectionIdentity: null,
    reconstructionClassification: 'incomplete_unverifiable',
    authority: authorityAllFalse() }
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k)) findings.push('unknown_field:' + k)
  if (forged(input)) findings.push('authority_forged')
  const src = isObj(input.source) ? input.source : {}
  const proj = isObj(input.projection) ? input.projection : {}
  if (!isObj(input.source)) findings.push('source_missing')
  if (!isObj(input.projection)) findings.push('projection_missing')
  if (!PROJECTION_CLASSES.includes(proj.class))
    findings.push('projection_class_unknown')
  if (!TEMPORAL_DESIGNATIONS.includes(src.temporal?.designation))
    findings.push('source_temporal_unknown_value')
  if (forged(proj) || forged(src)) findings.push('authority_forged')

  // Contract pinning + drift (content, not version strings).
  const digests = {}
  for (const k of CONTRACT_KINDS) {
    const c = input.contracts?.[k]
    digests[k] = contractDigest(k, c)
    if (c !== undefined && !isObj(c))
      findings.push('contract_malformed:' + k)
    if (isObj(c) && c.declaredDigest !== undefined &&
        c.declaredDigest !== digests[k])
      findings.push('contract_drift:' + k)
  }
  if (!isObj(input.contracts?.consumer))
    incomplete.push('incomplete_missing_contract')
  if (!isObj(input.contracts?.projection))
    incomplete.push('incomplete_missing_contract')

  // Identity recomputation; producer ID mismatch = tampering.
  const identity = projectionIdentityOf(input)
  if (proj.projectionId !== undefined && proj.projectionId !== identity)
    findings.push('projection_identity_mismatch')

  // Semantic preservation across every projection class.
  checkClaimPreservation(src, proj, findings, '')
  if (shortfall(arr(src.provenanceRefs), arr(proj.provenanceRefs)).length)
    findings.push('provenance_lost')
  if (shortfall(arr(src.lineageRefs), arr(proj.lineageRefs)).length)
    findings.push('lineage_lost')

  // Decision labels are descriptive only, never authority.
  const label = typeof proj.label === 'string'
    ? proj.label.toLowerCase() : null
  if (label && DECISION_LABELS.includes(label) &&
      proj.descriptiveOnly !== true)
    findings.push('decision_label_laundered:' + label)
  for (const f of ['approved', 'authorized', 'ready',
      'releaseAuthorized', 'trustPromoted', 'consensusEstablished'])
    if (proj[f] === true) findings.push('authority_field:' + f)
  if (proj.consensusClaimed === true &&
      arr(src.claims).some(c => arr(c?.dissent).length))
    findings.push('consensus_despite_dissent')

  // Classification meaning stability under rendering.
  if (proj.renderedClassification !== undefined &&
      proj.classification !== undefined &&
      proj.renderedClassification !== proj.classification &&
      proj.unrepresentableClassification !== true)
    findings.push('classification_normalization_drift')
  if (arr(proj.unrepresentableFields).length)
    incomplete.push('incomplete_unverifiable')

  // Presentation equality is not semantic equivalence.
  if (isObj(input.equivalenceClaim) &&
      input.equivalenceClaim.basis !== 'field_level_contract')
    findings.push('presentation_equivalence_claimed')

  // Temporal scope + freshness never upgrade.
  if (proj.temporalDesignation !== undefined &&
      proj.temporalDesignation !== src.temporal?.designation)
    findings.push('temporal_designation_changed')
  if (proj.freshness !== undefined &&
      proj.freshness !== src.temporal?.freshness)
    findings.push('freshness_changed')
  if (proj.generationId !== undefined &&
      proj.generationId !== src.generationId &&
      !isObj(input.historical?.reinterpretation))
    findings.push('generation_changed_without_reinterpretation')

  // Denominator semantics bound; counts stay separate.
  if (src.denominator !== undefined &&
      !same(src.denominator, proj.denominator))
    findings.push('denominator_drift')
  if (isObj(proj.denominator) &&
      proj.denominator.majorityVerdict !== undefined)
    findings.push('majority_verdict_from_counts')

  // Transformation accounting: omitted semantic fields are loss,
  // declared-unrepresentable fields are explicit incompleteness.
  const t = isObj(proj.transformation) ? proj.transformation : {}
  for (const f of arr(t.omittedFields))
    if (SEMANTIC_CLAIM_FIELDS.includes(f))
      findings.push('semantic_field_omitted:' + f)
  if (arr(t.unrepresentableFields).length)
    incomplete.push('incomplete_unverifiable')
  if (arr(t.incompleteDependencies).length)
    incomplete.push('incomplete_unverifiable')

  // Cache reuse only when every binding matches (RB-62-13/14).
  if (isObj(input.cache)) {
    const b = isObj(input.cache.bindings) ? input.cache.bindings : {}
    const expected = {
      sourcePayloadDigest: sourcePayloadDigest(src),
      consumerContractDigest: digests.consumer,
      projectionContractDigest: digests.projection,
      aggregatorContractDigest: digests.aggregator,
      classificationVocabularyDigest: digests.classificationVocabulary,
      denominatorDigest: digests.denominator,
      temporalContractDigest: digests.temporal,
      canonicalizationVersion: CANONICALIZATION_VERSION,
      generationId: src.generationId ?? null }
    for (const [k, v] of Object.entries(expected))
      if (b[k] !== undefined && b[k] !== v)
        findings.push('cache_binding_mismatch:' + k)
    if (input.cache.reusedAsCurrent === true &&
        Object.entries(expected).some(([k, v]) =>
          b[k] !== undefined && b[k] !== v))
      findings.push('stale_cache_reused_as_current')
  }

  // Historical replay: historical contracts only; current rules
  // require an explicit distinct re-interpretation event.
  const hist = isObj(input.historical) ? input.historical : null
  let reconstruction = null
  if (hist) {
    if (hist.consumerAvailability !== undefined &&
        !CONSUMER_AVAILABILITY.includes(hist.consumerAvailability))
      findings.push('consumer_availability_unknown_value')
    if (hist.consumerAvailability === 'unavailable' ||
        hist.consumerAvailability === 'partially_available' ||
        hist.consumerAvailability === 'recoverable_unverified')
      incomplete.push('incomplete_missing_contract')
    if (hist.consumerAvailability === 'ambiguous_conflicting')
      incomplete.push('incomplete_ambiguous_identity')
    if (hist.missingProvenance === true ||
        arr(hist.missingProvenanceRefs).length)
      incomplete.push('incomplete_missing_provenance')
    if (hist.missingLineage === true)
      incomplete.push('incomplete_missing_lineage')
    if (hist.missingEvidence === true)
      incomplete.push('incomplete_missing_evidence')
    if (hist.conflictingHistory === true)
      incomplete.push('incomplete_conflicting_history')
    const replay = isObj(hist.replayContractDigests)
      ? hist.replayContractDigests : {}
    const historical = isObj(hist.historicalContractDigests)
      ? hist.historicalContractDigests : {}
    const reinterp = isObj(hist.reinterpretation)
      ? hist.reinterpretation : null
    for (const k of Object.keys(replay))
      if (historical[k] !== undefined && replay[k] !== historical[k] &&
          !reinterp)
        findings.push('current_contract_substituted_in_replay:' + k)
    if (reinterp) {
      if (!isStr(reinterp.newInterpretationId) ||
          reinterp.newInterpretationId === hist.originalInterpretationId)
        findings.push('reinterpretation_not_distinct_event')
      if (reinterp.overwritesHistorical === true)
        findings.push('historical_interpretation_overwritten')
      for (const k of ['consumerContractDigest',
          'projectionContractDigest', 'classificationVocabularyDigest'])
        if (reinterp[k] === undefined)
          findings.push('reinterpretation_binding_missing:' + k)
    }
    if (hist.mutatesHistorical === true)
      findings.push('historical_replay_mutation')
    reconstruction = incomplete.length
      ? [...new Set(incomplete)].sort()[0] : 'complete_verified'
    if (hist.claimedReconstruction !== undefined &&
        hist.claimedReconstruction !== reconstruction)
      findings.push('reconstruction_classification_mismatch')
  } else if (incomplete.length) {
    reconstruction = [...new Set(incomplete)].sort()[0]
  }

  // Cross-projection consistency (dashboard vs export vs summary).
  for (const [i, other] of arr(input.crossProjections).entries()) {
    if (!isObj(other)) continue
    const before = findings.length
    checkClaimPreservation(src, other, findings, 'cross' + i + ':')
    if (other.temporalDesignation !== undefined &&
        other.temporalDesignation !== src.temporal?.designation)
      findings.push('cross' + i + ':temporal_designation_changed')
    if (other.freshness !== undefined &&
        other.freshness !== src.temporal?.freshness)
      findings.push('cross' + i + ':freshness_changed')
    if (findings.length > before)
      findings.push('cross_projection_divergence:' + i)
  }

  const uniq = [...new Set(findings)].sort()
  const verdict = uniq.length ? 'rejected'
    : incomplete.length ? 'incomplete' : 'verified'
  return { verdict, findings: uniq, projectionIdentity: identity,
    contractDigests: digests,
    sourcePayloadDigest: sourcePayloadDigest(src),
    reconstructionClassification: reconstruction,
    transformationAccounting: {
      preservedFields: arr(t.preservedFields),
      representationOnly: arr(t.representationOnly),
      derivedFields: arr(t.derivedFields),
      omittedFields: arr(t.omittedFields),
      unrepresentableFields: arr(t.unrepresentableFields),
      rejectedTransformations: arr(t.rejectedTransformations),
      incompleteDependencies: arr(t.incompleteDependencies) },
    descriptiveOnly: true, authority: authorityAllFalse() }
}
