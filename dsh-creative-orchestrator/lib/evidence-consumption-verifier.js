// Round 63 independent verifier (RB-63-15): raw reconstruction
// with zero production imports. Own canonicalization, identity
// derivation, context/lineage/temporal/population/restriction/
// dissent checks; production verdicts are never accepted as
// evidence -- disagreement fails verification.
import { createHash } from 'node:crypto'

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const dig = (d, v) => createHash('sha256')
  .update('DSH-EVIDENCE-CONSUMPTION-V1:' + d + '\0' + canon(v))
  .digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0
const arr = v => Array.isArray(v) ? v : []
const CF = ['producerId', 'consumerId', 'boundaryId', 'subject',
  'assertionId', 'assertionType', 'polarity', 'conditions',
  'semanticParentId', 'semanticVersion', 'generationId',
  'temporalClass', 'scope', 'restrictions', 'dissent', 'lineage',
  'layer']
const shortfall = (need, have) => {
  const h = new Map()
  for (const i of have) h.set(canon(i), (h.get(canon(i)) ?? 0) + 1)
  let m = 0
  const n = new Map()
  for (const i of need) n.set(canon(i), (n.get(canon(i)) ?? 0) + 1)
  for (const [k, c] of n) m += Math.max(0, c - (h.get(k) ?? 0))
  return m
}

export function verifyEvidenceConsumptionReport(input, report) {
  const problems = []
  if (!isObj(input) || !isObj(report))
    return { verified: false, problems: ['malformed'],
      authority: { authorizes: false } }
  const policy = isObj(input.policy) ? input.policy : {}
  const dest = isObj(input.destination) ? input.destination : {}
  const composite = isObj(input.composite) ? input.composite : {}
  const artifacts = arr(input.artifacts)
  const verdicts = new Set()
  const compatC = new Set(arr(policy.compatibleConsumers)
    .filter(p => Array.isArray(p) && p.length === 2)
    .map(p => p[0] + '\0' + p[1]))
  const compatB = new Set(arr(policy.compatibleBoundaries)
    .filter(p => Array.isArray(p) && p.length === 2)
    .map(p => p[0] + '\0' + p[1]))
  if (input.schemaVersion !== 'dsh-evidence-consumption/1')
    verdicts.add('UNRESOLVED')
  const TOP = new Set(['schemaVersion', 'policy', 'destination',
    'artifacts', 'population', 'composite', 'authority'])
  for (const k of Object.keys(input))
    if (!TOP.has(k)) verdicts.add('INVALID_COMPOSITION')
  const authForged = o => isObj(o?.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (authForged(input)) verdicts.add('INVALID_COMPOSITION')
  const contribs = []
  const seenCtx = new Set()
  for (const art of artifacts) {
    if (!isObj(art) || !isObj(art.context)) {
      verdicts.add('UNRESOLVED'); continue }
    const ctx = art.context
    const contentId = dig('content', art.payload ?? null)
    const cObj = {}; for (const f of CF) cObj[f] = ctx[f] ?? null
    const contextId = dig('context', cObj)
    const assertionId = dig('assertion', {
      subject: ctx.subject ?? null, assertionId: ctx.assertionId ?? null,
      assertionType: ctx.assertionType ?? null,
      polarity: ctx.polarity ?? null,
      conditions: ctx.conditions ?? null,
      semanticParentId: ctx.semanticParentId ?? null,
      semanticVersion: ctx.semanticVersion ?? null })
    for (const f of CF)
      if (ctx[f] === undefined || ctx[f] === null)
        verdicts.add('UNRESOLVED')
    if (!['current', 'historical', 'superseded', 'unresolved']
        .includes(ctx.temporalClass)) verdicts.add('UNRESOLVED')
    if (!['source_assertion', 'evidence_consumption',
        'consumer_interpretation', 'composite_projection',
        'historical_reconstruction'].includes(ctx.layer))
      verdicts.add('UNRESOLVED')
    if (ctx.layer !== 'source_assertion' &&
        policy.allowDerivedLayers !== true)
      verdicts.add('INVALID_COMPOSITION')
    const d = isObj(art.declared) ? art.declared : {}
    if (d.contentDigest !== undefined && d.contentDigest !== contentId)
      verdicts.add('IDENTITY_COLLISION')
    if (d.contextId !== undefined && d.contextId !== contextId)
      verdicts.add('IDENTITY_COLLISION')
    if (d.assertionId !== undefined && d.assertionId !== assertionId)
      verdicts.add('IDENTITY_COLLISION')
    if (authForged(art)) verdicts.add('INVALID_COMPOSITION')
    if (seenCtx.has(contextId)) verdicts.add('IDENTITY_COLLISION')
    seenCtx.add(contextId)
    let relation
    if (ctx.consumerId === dest.consumerId) relation = 'same'
    else if (compatC.has(ctx.consumerId + '\0' + dest.consumerId))
      relation = 'compatible'
    else if (ctx.temporalClass === 'historical' ||
             ctx.temporalClass === 'superseded') relation = 'historical'
    else if (isStr(ctx.consumerId) && isStr(dest.consumerId) &&
             policy.consumerRelationsComplete === true)
      relation = 'incompatible'
    else relation = 'unknown'
    if (relation === 'incompatible' ||
        relation === 'historical' && dest.temporalClass === 'current')
      verdicts.add('INCOMPATIBLE_CONTEXT')
    else if (relation === 'unknown') verdicts.add('UNRESOLVED')
    if (isStr(ctx.boundaryId) && isStr(dest.boundaryId) &&
        ctx.boundaryId !== dest.boundaryId &&
        !compatB.has(ctx.boundaryId + '\0' + dest.boundaryId))
      verdicts.add('INCOMPATIBLE_CONTEXT')
    if (dest.temporalClass === 'current' &&
        ctx.temporalClass !== 'current')
      verdicts.add('TEMPORAL_CONFLICT')
    if (d.temporalClass !== undefined &&
        d.temporalClass !== ctx.temporalClass)
      verdicts.add('TEMPORAL_CONFLICT')
    if (isStr(ctx.generationId) && isStr(dest.generationId) &&
        ctx.generationId !== dest.generationId &&
        policy.explicitCrossGeneration !== true)
      verdicts.add('TEMPORAL_CONFLICT')
    if (isStr(dest.semanticParentId) &&
        ctx.semanticParentId !== dest.semanticParentId)
      verdicts.add('SEMANTIC_CONFLICT')
    const lin = isObj(ctx.lineage) ? ctx.lineage : null
    if (!lin || !Array.isArray(lin.ancestors))
      verdicts.add('MISSING_LINEAGE')
    else {
      const anc = lin.ancestors
      if (new Set(anc).size !== anc.length ||
          anc.includes(contextId) ||
          lin.parentContextId != null &&
            anc[anc.length - 1] !== lin.parentContextId ||
          lin.rootId != null && anc.length > 0 && anc[0] !== lin.rootId ||
          lin.requiredDepth != null && anc.length < lin.requiredDepth)
        verdicts.add('MISSING_LINEAGE')
      if (lin.parentSemanticId != null &&
          lin.parentSemanticId !== ctx.semanticParentId)
        verdicts.add('SEMANTIC_CONFLICT')
      if (lin.parentBoundaryId != null &&
          lin.parentBoundaryId !== ctx.boundaryId &&
          !compatB.has(lin.parentBoundaryId + '\0' + ctx.boundaryId))
        verdicts.add('INCOMPATIBLE_CONTEXT')
    }
    contribs.push({ contentId, contextId, assertionId,
      temporalClass: ctx.temporalClass ?? null,
      generationId: ctx.generationId ?? null,
      restrictions: arr(ctx.restrictions), dissent: arr(ctx.dissent),
      scope: arr(ctx.scope), polarity: ctx.polarity })
  }
  if (artifacts.length === 0) verdicts.add('UNRESOLVED')
  const pop = isObj(input.population) ? input.population : {}
  const required = arr(pop.requiredContextIds)
  const excludedIds = new Set()
  for (const e of arr(pop.excluded)) {
    if (!isObj(e) || !isStr(e.contextId) || !isStr(e.reason) ||
        !isStr(e.provenanceId)) verdicts.add('MISSING_CONTRIBUTORS')
    else excludedIds.add(e.contextId)
  }
  const present = new Set(contribs.map(c => c.contextId))
  const missing = required.filter(id =>
    !present.has(id) && !excludedIds.has(id))
  if (missing.length > 0) verdicts.add('MISSING_CONTRIBUTORS')
  if (pop.declaredComplete === true && missing.length > 0)
    verdicts.add('MISSING_CONTRIBUTORS')
  if (pop.declaredCount !== undefined &&
      pop.declaredCount !== contribs.length)
    verdicts.add('INVALID_COMPOSITION')
  const unobserved = arr(pop.unobservedContextIds)
  for (const id of unobserved)
    if (arr(pop.declaredNonexistent).includes(id))
      verdicts.add('MISSING_CONTRIBUTORS')
  let inter = null
  for (const c of contribs) {
    const s = new Set(c.scope)
    inter = inter === null ? s
      : new Set([...inter].filter(x => s.has(x)))
  }
  const effectiveScope = [...(inter ?? [])].sort()
  for (const s of arr(composite.claimedScope))
    if (!effectiveScope.includes(s)) verdicts.add('SEMANTIC_CONFLICT')
  const needR = contribs.flatMap(c => c.restrictions)
  const needD = contribs.flatMap(c => c.dissent)
  if (shortfall(needR, arr(composite.claimedRestrictions)) > 0)
    verdicts.add('RESTRICTION_VIOLATION')
  if (shortfall(needD, arr(composite.claimedDissent)) > 0)
    verdicts.add('DISSENT_LOSS')
  if (composite.claimedConsensus === true &&
      (needD.length > 0 || missing.length > 0 ||
       unobserved.length > 0)) verdicts.add('DISSENT_LOSS')
  const claim = isObj(composite.claim) ? composite.claim : {}
  const polarities = new Set(contribs.map(c => c.polarity).filter(isStr))
  let grounding = 'unresolved'
  if (polarities.size > 1) {
    grounding = 'contradicted'
    if (composite.claimedGrounding === 'jointly_supported' ||
        composite.claimedGrounding === 'directly_asserted')
      verdicts.add('SEMANTIC_CONFLICT')
  } else if (isStr(claim.polarity) && polarities.has(claim.polarity))
    grounding = contribs.length === 1
      ? 'directly_asserted' : 'jointly_supported'
  else if (isStr(claim.polarity)) {
    grounding = 'partially_supported'
    verdicts.add('SEMANTIC_CONFLICT')
  }
  if (composite.claimedGrounding === 'directly_asserted' &&
      grounding !== 'directly_asserted')
    verdicts.add('SEMANTIC_CONFLICT')
  if (composite.claimedTemporalClass === 'current' &&
      contribs.some(c => c.temporalClass !== 'current'))
    verdicts.add('TEMPORAL_CONFLICT')
  const ordered = policy.orderSensitive === true ? contribs
    : [...contribs].sort((a, b) => a.contextId < b.contextId ? -1 : 1)
  const compositeIdentity = artifacts.length === 0 ? null
    : dig('composite', {
      contributors: ordered.map(c => ({ content: c.contentId,
        context: c.contextId, assertion: c.assertionId,
        temporal: c.temporalClass, generation: c.generationId })),
      consumerId: dest.consumerId ?? null,
      boundaryId: dest.boundaryId ?? null,
      effectiveScope, restrictions: needR, dissent: needD,
      excluded: [...excludedIds].sort(),
      policyId: policy.policyId ?? null,
      orderSensitive: policy.orderSensitive === true })
  if (composite.claimedCompositeId !== undefined &&
      composite.claimedCompositeId !== compositeIdentity)
    verdicts.add('IDENTITY_COLLISION')
  const order = ['IDENTITY_COLLISION', 'RESTRICTION_VIOLATION',
    'DISSENT_LOSS', 'SEMANTIC_CONFLICT', 'TEMPORAL_CONFLICT',
    'INCOMPATIBLE_CONTEXT', 'MISSING_LINEAGE',
    'MISSING_CONTRIBUTORS', 'INVALID_COMPOSITION', 'UNRESOLVED']
  let expected = 'VALID_COMPOSITION'
  for (const v of order) if (verdicts.has(v)) { expected = v; break }
  if (report.verdict !== expected)
    problems.push('verdict:' + report.verdict + '!=' + expected)
  if (report.compositeIdentity !== compositeIdentity)
    problems.push('composite_identity_mismatch')
  if (report.grounding !== grounding)
    problems.push('grounding_mismatch')
  const popExpected = { known: required.length,
    observed: contribs.length, missing: missing.length,
    excluded: excludedIds.size, unobserved: unobserved.length,
    dissenting: contribs.filter(c => c.dissent.length > 0).length }
  if (canon(report.population ?? null) !== canon(popExpected))
    problems.push('population_mismatch')
  if (canon(report.effectiveScope ?? null) !== canon(effectiveScope))
    problems.push('scope_mismatch')
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority_not_all_false')
  return { verified: problems.length === 0, problems,
    expectedVerdict: expected, compositeIdentity, grounding,
    authority: { authorizes: false } }
}
