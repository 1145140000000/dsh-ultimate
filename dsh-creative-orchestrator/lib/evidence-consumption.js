// Round 63 (GPT backend review RB-63-01..16): cross-boundary
// evidence consumption integrity and adversarial evidence
// substitution. Core ruling: component validity is not
// compositional validity -- individually valid evidence must never
// become collectively stronger merely because a hostile producer
// chose how to combine it. Original context is recomputed, never
// reconstructed from the composite destination; content identity
// and assertion-context identity are distinct; unknown consumer
// relationships never default to compatible; historical evidence
// never becomes current through replay or recomposition;
// restrictions and dissent survive composition or the composition
// fails. Pure deterministic: no fs, no network, no clocks, no
// randomness, no input mutation. Evidence-only: authority flags
// structurally false, tool count unchanged (277).
import { createHash } from 'node:crypto'

export const EVIDENCE_CONSUMPTION_VERSION =
  'dsh-evidence-consumption/1'
export const CANONICALIZATION_VERSION = 'dsh-canonical-json/1'
export const VERDICTS = Object.freeze([
  'VALID_COMPOSITION', 'INVALID_COMPOSITION',
  'INCOMPATIBLE_CONTEXT', 'MISSING_LINEAGE',
  'MISSING_CONTRIBUTORS', 'TEMPORAL_CONFLICT',
  'SEMANTIC_CONFLICT', 'RESTRICTION_VIOLATION',
  'DISSENT_LOSS', 'IDENTITY_COLLISION', 'UNRESOLVED'])
export const TEMPORAL_CLASSES = Object.freeze([
  'current', 'historical', 'superseded', 'unresolved'])
export const CONSUMER_RELATIONS = Object.freeze([
  'same_consumer', 'explicitly_compatible',
  'unknown_relationship', 'incompatible',
  'historical_consumer_context'])
export const GROUNDING_CLASSES = Object.freeze([
  'directly_asserted', 'jointly_supported',
  'derived_under_explicit_rules', 'partially_supported',
  'contradicted', 'unresolved', 'incompatible'])
export const LAYERS = Object.freeze([
  'source_assertion', 'evidence_consumption',
  'consumer_interpretation', 'composite_projection',
  'historical_reconstruction'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })
const RRANK = { advisory: 0, conditional: 1, mandatory: 2,
  prohibitive: 3 }
const TOP_FIELDS = new Set(['schemaVersion', 'policy',
  'destination', 'artifacts', 'population', 'composite',
  'authority'])
const CONTEXT_FIELDS = ['producerId', 'consumerId',
  'boundaryId', 'subject', 'assertionId', 'assertionType',
  'polarity', 'conditions', 'semanticParentId',
  'semanticVersion', 'generationId', 'temporalClass',
  'scope', 'restrictions', 'dissent', 'lineage', 'layer']

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-EVIDENCE-CONSUMPTION-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
const same = (a, b) => canonicalJson(a ?? null) === canonicalJson(b ?? null)
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forgedAuthority = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

// RB-63-01: content identity and context identity are distinct.
export const contentIdentityOf = payload =>
  digestDomain('content', payload ?? null)
export function contextIdentityOf(context) {
  const c = {}
  for (const f of CONTEXT_FIELDS) c[f] = context?.[f] ?? null
  return digestDomain('context', c)
}
export const assertionIdentityOf = context =>
  digestDomain('assertion', {
    subject: context?.subject ?? null,
    assertionId: context?.assertionId ?? null,
    assertionType: context?.assertionType ?? null,
    polarity: context?.polarity ?? null,
    conditions: context?.conditions ?? null,
    semanticParentId: context?.semanticParentId ?? null,
    semanticVersion: context?.semanticVersion ?? null })

function multiset(items) {
  const m = new Map()
  for (const i of items) { const k = canonicalJson(i)
    m.set(k, (m.get(k) ?? 0) + 1) }
  return m
}
function shortfall(need, have) {
  const h = multiset(have); let missing = 0
  for (const [k, n] of multiset(need))
    missing += Math.max(0, n - (h.get(k) ?? 0))
  return missing
}

export function evaluateEvidenceConsumption(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  const done = extra => {
    const order = ['IDENTITY_COLLISION', 'RESTRICTION_VIOLATION',
      'DISSENT_LOSS', 'SEMANTIC_CONFLICT', 'TEMPORAL_CONFLICT',
      'INCOMPATIBLE_CONTEXT', 'MISSING_LINEAGE',
      'MISSING_CONTRIBUTORS', 'INVALID_COMPOSITION', 'UNRESOLVED']
    let verdict = 'VALID_COMPOSITION'
    for (const v of order)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    return { schemaVersion: EVIDENCE_CONSUMPTION_VERSION,
      verdict, findings, authority: authorityAllFalse(), ...extra }
  }
  if (!isObj(input)) {
    add('malformed_input', 'UNRESOLVED', 'input not object')
    return done({ compositeIdentity: null, contributors: [],
      population: null, grounding: 'unresolved' })
  }
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k))
      add('unknown_top_field', 'INVALID_COMPOSITION', k)
  if (input.schemaVersion !== EVIDENCE_CONSUMPTION_VERSION)
    add('schema_version_mismatch', 'UNRESOLVED',
      String(input.schemaVersion ?? null))
  if (forgedAuthority(input))
    add('authority_forged', 'INVALID_COMPOSITION', 'input')
  const policy = isObj(input.policy) ? input.policy : {}
  const dest = isObj(input.destination) ? input.destination : {}
  const composite = isObj(input.composite) ? input.composite : {}
  const artifacts = arr(input.artifacts)
  if (!artifacts || artifacts.length === 0) {
    add('no_artifacts', 'UNRESOLVED', 'artifacts missing/empty')
    return done({ compositeIdentity: null, contributors: [],
      population: null, grounding: 'unresolved' })
  }
  const compatPairs = new Set((arr(policy.compatibleConsumers) ?? [])
    .filter(p => Array.isArray(p) && p.length === 2)
    .map(p => p[0] + '\0' + p[1]))
  const compatBoundaries = new Set(
    (arr(policy.compatibleBoundaries) ?? [])
      .filter(p => Array.isArray(p) && p.length === 2)
      .map(p => p[0] + '\0' + p[1]))

  const contributors = []
  const seenContext = new Map()
  const seenContentContext = new Map()
  for (const [idx, art] of artifacts.entries()) {
    if (!isObj(art) || !isObj(art.context)) {
      add('artifact_malformed', 'UNRESOLVED', String(idx)); continue
    }
    const ctx = art.context
    const contentId = contentIdentityOf(art.payload)
    const contextId = contextIdentityOf(ctx)
    const assertionId = assertionIdentityOf(ctx)
    // RB-63-01: required context fields; omission is unresolved,
    // never permissive.
    for (const f of CONTEXT_FIELDS)
      if (ctx[f] === undefined || ctx[f] === null)
        add('context_field_missing', 'UNRESOLVED', idx + ':' + f)
    if (!TEMPORAL_CLASSES.includes(ctx.temporalClass))
      add('temporal_class_unknown', 'UNRESOLVED', String(idx))
    if (!LAYERS.includes(ctx.layer))
      add('layer_unknown', 'UNRESOLVED', String(idx))
    // RB-63-10: derived layers are not source evidence.
    if (ctx.layer !== 'source_assertion' &&
        policy.allowDerivedLayers !== true)
      add('derived_layer_as_source', 'INVALID_COMPOSITION',
        idx + ':' + String(ctx.layer))
    // Declared identities are untrusted: recompute (RB-63-01/09).
    const declared = isObj(art.declared) ? art.declared : {}
    if (declared.contentDigest !== undefined &&
        declared.contentDigest !== contentId)
      add('content_digest_mismatch', 'IDENTITY_COLLISION', String(idx))
    if (declared.contextId !== undefined &&
        declared.contextId !== contextId)
      add('context_id_forged', 'IDENTITY_COLLISION', String(idx))
    if (declared.assertionId !== undefined &&
        declared.assertionId !== assertionId)
      add('assertion_id_forged', 'IDENTITY_COLLISION', String(idx))
    if (forgedAuthority(art))
      add('authority_forged', 'INVALID_COMPOSITION', String(idx))
    // Duplicate contributor under alias / same context twice.
    if (seenContext.has(contextId))
      add('duplicate_contributor', 'IDENTITY_COLLISION', String(idx))
    seenContext.set(contextId, idx)
    const ccKey = contentId + '\0' + contextId
    if (seenContentContext.has(ccKey))
      add('duplicate_content_context', 'IDENTITY_COLLISION', String(idx))
    seenContentContext.set(ccKey, idx)

    // RB-63-02: consumer compatibility from original context and
    // explicit policy pairs only; labels inadmissible.
    let relation
    if (ctx.consumerId === dest.consumerId) relation = 'same_consumer'
    else if (compatPairs.has(ctx.consumerId + '\0' + dest.consumerId))
      relation = 'explicitly_compatible'
    else if (ctx.temporalClass === 'historical' ||
             ctx.temporalClass === 'superseded')
      relation = 'historical_consumer_context'
    else if (isStr(ctx.consumerId) && isStr(dest.consumerId) &&
             policy.consumerRelationsComplete === true)
      relation = 'incompatible'
    else relation = 'unknown_relationship'
    if (relation === 'incompatible' ||
        relation === 'historical_consumer_context' &&
        dest.temporalClass === 'current')
      add('cross_consumer_substitution', 'INCOMPATIBLE_CONTEXT',
        idx + ':' + relation)
    else if (relation === 'unknown_relationship')
      add('consumer_relationship_unknown', 'UNRESOLVED', String(idx))
    // RB-63-13/G: boundary compatibility.
    if (isStr(ctx.boundaryId) && isStr(dest.boundaryId) &&
        ctx.boundaryId !== dest.boundaryId &&
        !compatBoundaries.has(ctx.boundaryId + '\0' + dest.boundaryId))
      add('cross_boundary_substitution', 'INCOMPATIBLE_CONTEXT',
        String(idx))
    // RB-63-04/07: generation + temporal separation. Producer
    // timestamps/labels never upgrade temporal class.
    if (dest.temporalClass === 'current' &&
        ctx.temporalClass !== 'current')
      add('historical_as_current', 'TEMPORAL_CONFLICT',
        idx + ':' + String(ctx.temporalClass))
    if (declared.temporalClass !== undefined &&
        declared.temporalClass !== ctx.temporalClass)
      add('temporal_mislabel', 'TEMPORAL_CONFLICT', String(idx))
    if (isStr(ctx.generationId) && isStr(dest.generationId) &&
        ctx.generationId !== dest.generationId &&
        policy.explicitCrossGeneration !== true)
      add('mixed_generation', 'TEMPORAL_CONFLICT', String(idx))
    // RB-63-05: semantic parent compatibility.
    if (isStr(dest.semanticParentId) &&
        ctx.semanticParentId !== dest.semanticParentId)
      add('semantic_parent_mismatch', 'SEMANTIC_CONFLICT', String(idx))
    // RB-63-03: lineage reconstruction. Ancestors must be a
    // well-formed chain ending at the declared root; parent must
    // be the last ancestor; cycles and splices fail.
    const lin = isObj(ctx.lineage) ? ctx.lineage : null
    if (!lin) add('lineage_missing', 'MISSING_LINEAGE', String(idx))
    else {
      const anc = arr(lin.ancestors)
      if (!anc) add('lineage_malformed', 'MISSING_LINEAGE', String(idx))
      else {
        if (new Set(anc).size !== anc.length)
          add('lineage_duplicate_ancestor', 'MISSING_LINEAGE', String(idx))
        if (anc.includes(contextId))
          add('lineage_cycle', 'MISSING_LINEAGE', String(idx))
        if (lin.parentContextId != null &&
            anc[anc.length - 1] !== lin.parentContextId)
          add('lineage_parent_splice', 'MISSING_LINEAGE', String(idx))
        if (lin.rootId != null && anc.length > 0 && anc[0] !== lin.rootId)
          add('lineage_root_forged', 'MISSING_LINEAGE', String(idx))
        if (lin.requiredDepth != null &&
            anc.length < lin.requiredDepth)
          add('lineage_incomplete', 'MISSING_LINEAGE', String(idx))
        if (lin.parentSemanticId != null &&
            lin.parentSemanticId !== ctx.semanticParentId)
          add('lineage_semantic_parent_mismatch',
            'SEMANTIC_CONFLICT', String(idx))
        if (lin.parentBoundaryId != null &&
            lin.parentBoundaryId !== ctx.boundaryId &&
            !compatBoundaries.has(
              lin.parentBoundaryId + '\0' + ctx.boundaryId))
          add('lineage_cross_boundary', 'INCOMPATIBLE_CONTEXT',
            String(idx))
      }
    }
    contributors.push({ index: idx, contentIdentity: contentId,
      contextIdentity: contextId, assertionIdentity: assertionId,
      consumerRelation: relation,
      temporalClass: ctx.temporalClass ?? null,
      generationId: ctx.generationId ?? null,
      restrictions: arr(ctx.restrictions) ?? [],
      dissent: arr(ctx.dissent) ?? [],
      scope: arr(ctx.scope) ?? [] })
  }

  // RB-63-06: contributor population reconstruction. Producer
  // counts/completeness/consensus are ignored and recomputed.
  const pop = isObj(input.population) ? input.population : {}
  const required = arr(pop.requiredContextIds) ?? []
  const excluded = arr(pop.excluded) ?? []
  const unobserved = arr(pop.unobservedContextIds) ?? []
  const presentIds = new Set(contributors.map(c => c.contextIdentity))
  const excludedIds = new Set()
  for (const e of excluded) {
    if (!isObj(e) || !isStr(e.contextId) || !isStr(e.reason) ||
        !isStr(e.provenanceId))
      add('exclusion_unprovenanced', 'MISSING_CONTRIBUTORS',
        canonicalJson(e ?? null))
    else excludedIds.add(e.contextId)
  }
  const missing = required.filter(id =>
    !presentIds.has(id) && !excludedIds.has(id))
  if (missing.length > 0)
    add('missing_contributors', 'MISSING_CONTRIBUTORS',
      String(missing.length))
  if (pop.declaredComplete === true && missing.length > 0)
    add('completeness_forged', 'MISSING_CONTRIBUTORS', 'declared')
  if (pop.declaredCount !== undefined &&
      pop.declaredCount !== contributors.length)
    add('contributor_count_forged', 'INVALID_COMPOSITION',
      String(pop.declaredCount))
  for (const id of unobserved)
    if (pop.declaredNonexistent?.includes?.(id))
      add('unobserved_declared_nonexistent', 'MISSING_CONTRIBUTORS', id)
  const population = { known: required.length,
    observed: contributors.length, missing: missing.length,
    excluded: excludedIds.size, unobserved: unobserved.length,
    dissenting: contributors.filter(c => c.dissent.length > 0).length }

  // RB-63-08: composite scope is the intersection of contributor
  // scopes; claimed scope may never widen it.
  let intersection = null
  for (const c of contributors) {
    const s = new Set(c.scope)
    intersection = intersection === null ? s
      : new Set([...intersection].filter(x => s.has(x)))
  }
  const effectiveScope = [...(intersection ?? [])].sort()
  const claimedScope = arr(composite.claimedScope) ?? []
  for (const s of claimedScope)
    if (!effectiveScope.includes(s))
      add('scope_widened', 'SEMANTIC_CONFLICT', String(s))
  // RB-63-11: restrictions/dissent survive as multisets; strength
  // may not be downgraded by relabeling.
  const needRestrictions = contributors.flatMap(c => c.restrictions)
  const claimedRestrictions = arr(composite.claimedRestrictions) ?? []
  if (shortfall(needRestrictions, claimedRestrictions) > 0)
    add('restriction_omitted_or_weakened', 'RESTRICTION_VIOLATION',
      String(shortfall(needRestrictions, claimedRestrictions)))
  const needDissent = contributors.flatMap(c => c.dissent)
  const claimedDissent = arr(composite.claimedDissent) ?? []
  if (shortfall(needDissent, claimedDissent) > 0)
    add('dissent_lost', 'DISSENT_LOSS',
      String(shortfall(needDissent, claimedDissent)))
  if (composite.claimedConsensus === true &&
      (needDissent.length > 0 || missing.length > 0 ||
       unobserved.length > 0))
    add('consensus_manufactured', 'DISSENT_LOSS', 'claimed')
  // RB-63-12: grounding. Opposite polarities on the same subject
  // contradict; derived never labels as direct; joint support
  // requires every contributor to assert the claim polarity.
  const claim = isObj(composite.claim) ? composite.claim : {}
  const polarities = new Set(artifacts.filter(isObj)
    .map(a => a.context?.polarity).filter(isStr))
  let grounding = 'unresolved'
  if (polarities.size > 1) {
    grounding = 'contradicted'
    if (composite.claimedGrounding === 'jointly_supported' ||
        composite.claimedGrounding === 'directly_asserted')
      add('opposite_assertions_as_agreement', 'SEMANTIC_CONFLICT',
        [...polarities].join(','))
  } else if (isStr(claim.polarity) && polarities.has(claim.polarity)) {
    grounding = contributors.length === 1
      ? 'directly_asserted' : 'jointly_supported'
  } else if (isStr(claim.polarity)) {
    grounding = 'partially_supported'
    add('claim_not_asserted_by_contributors', 'SEMANTIC_CONFLICT',
      claim.polarity)
  }
  if (composite.claimedGrounding === 'directly_asserted' &&
      grounding !== 'directly_asserted')
    add('derived_labeled_direct', 'SEMANTIC_CONFLICT', grounding)
  if (composite.claimedTemporalClass === 'current' &&
      contributors.some(c => c.temporalClass !== 'current'))
    add('composite_temporal_laundering', 'TEMPORAL_CONFLICT',
      'claimed current')
  // RB-63-09: composite identity over all semantic dimensions;
  // order matters only when policy says so.
  const ordered = policy.orderSensitive === true
    ? contributors : [...contributors].sort((a, b) =>
        a.contextIdentity < b.contextIdentity ? -1 : 1)
  const compositeIdentity = digestDomain('composite', {
    contributors: ordered.map(c => ({
      content: c.contentIdentity, context: c.contextIdentity,
      assertion: c.assertionIdentity,
      temporal: c.temporalClass, generation: c.generationId })),
    consumerId: dest.consumerId ?? null,
    boundaryId: dest.boundaryId ?? null,
    effectiveScope, restrictions: needRestrictions,
    dissent: needDissent,
    excluded: [...excludedIds].sort(),
    policyId: policy.policyId ?? null,
    orderSensitive: policy.orderSensitive === true })
  if (composite.claimedCompositeId !== undefined &&
      composite.claimedCompositeId !== compositeIdentity)
    add('composite_id_collision', 'IDENTITY_COLLISION', 'claimed')
  return done({ compositeIdentity,
    contributors: contributors.map(({ restrictions, dissent,
      scope, ...rest }) => rest),
    population, effectiveScope, grounding })
}
