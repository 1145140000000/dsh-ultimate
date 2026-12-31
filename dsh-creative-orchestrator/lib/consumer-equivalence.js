// Round 61 (GPT backend review RB-61-01..14): consumer semantic
// equivalence, cross-consumer noninterference, aggregation
// boundary integrity. Equivalence is field-level proof over an
// identical admissible context, never matching labels, hashes,
// verdicts, or normalized summaries; it is context-bounded and
// never assumed transitive. One consumer's projection,
// restrictions, dissent, or cache must not alter another's.
// Aggregation preserves multiplicity: consumer, interpretation,
// composition, and independent-root counts stay separate; no
// majority-vote truth. Pure deterministic: no fs, no network,
// no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const CONSUMER_EQUIVALENCE_VERSION =
  'dsh-consumer-equivalence/1'
export const EQUIVALENCE_VERDICTS = Object.freeze([
  'equivalent_within_context', 'non_equivalent',
  'indeterminate', 'invalid'])
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
const RRANK = { advisory: 0, conditional: 1, mandatory: 2,
  prohibitive: 3 }
// Closed semantic field set: comparison over anything less is
// not equivalence; unknown fields are never silently dropped.
export const SEMANTIC_FIELDS = Object.freeze([
  'sourceCompositionId', 'scope', 'classificationDimensions',
  'classification', 'strength', 'conditional', 'conditions',
  'population', 'temporal', 'inferenceType', 'dissent',
  'nonClaims', 'restrictions', 'completeness', 'generationId',
  'rootIds'])
const RECORD_FIELDS = new Set([...SEMANTIC_FIELDS,
  'schemaVersion', 'interpretationId', 'consumerId',
  'consumerType', 'lineageId', 'label', 'cachedVerdict',
  'authority'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-CONSUMER-EQUIVALENCE-V1\0' + canonicalJson(v))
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
const same = (a, b) => canonicalJson(a) === canonicalJson(b)
const multiset = items => { const m = new Map()
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1); return m }
const shortfall = (need, have) => { const h = multiset(have)
  return [...multiset(need)].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }

// Identity is content-derived from the complete semantic payload
// plus consumer lineage; a supplied identity proves nothing.
export function interpretationIdOf(r) {
  const payload = {}
  for (const f of [...SEMANTIC_FIELDS, 'consumerId', 'lineageId'])
    if (r?.[f] !== undefined) payload[f] = r[f]
  return digestOf({ kind: 'consumer-interpretation', payload })
}
export function validateRecord(r) {
  const findings = []
  if (!isObj(r)) return ['record_not_object']
  for (const k of Object.keys(r))
    if (!RECORD_FIELDS.has(k)) findings.push('unknown_field:' + k)
  if (!isStr(r.consumerId)) findings.push('consumer_id_missing')
  if (forged(r)) findings.push('authority_forged')
  if (r.interpretationId !== undefined &&
      r.interpretationId !== interpretationIdOf(r))
    findings.push('identity_mismatch')
  return findings
}
const missingFields = r => SEMANTIC_FIELDS.filter(f => r?.[f] === undefined)
// Restrictions compare by id+strength: renaming or weakening a
// restriction is semantic weakening, not preservation (T61-26).
const restrictionKeys = r => (arr(r?.restrictions) ?? []).map(x =>
  isObj(x) ? x.id + '@' + (RRANK[x.strength] ?? -1) : String(x))
function restrictionWeakening(a, b) {
  const byId = r => new Map((arr(r?.restrictions) ?? [])
    .filter(isObj).map(x => [x.id, RRANK[x.strength] ?? -1]))
  const A = byId(a), B = byId(b), out = []
  for (const [id, rank] of A)
    if (!B.has(id) || B.get(id) < rank) out.push(id)
  return out.sort()
}

// RB-61-01/02: field-level equivalence over an identical context.
// Differing scope/population/temporal/generation contexts can at
// most yield a context-bounded result, never unconditional.
export function compareConsumerEquivalence(input) {
  const { left, right, context, claim } = input ?? {}
  const findings = []
  const lv = validateRecord(left), rv = validateRecord(right)
  findings.push(...lv.map(f => 'left:' + f), ...rv.map(f => 'right:' + f))
  if (findings.length) return result('invalid', findings, left, right, context)
  const lm = missingFields(left), rm = missingFields(right)
  if (lm.length || rm.length) {
    // Omitted dissent/fields: indeterminate, never equivalent.
    findings.push(...lm.map(f => 'left_missing:' + f),
      ...rm.map(f => 'right_missing:' + f))
    return result('indeterminate', findings, left, right, context)
  }
  if (!isObj(context) || !Array.isArray(context.comparisonDomain))
    return result('invalid', ['comparison_domain_missing'], left, right, context)
  const domain = context.comparisonDomain
  const omitted = SEMANTIC_FIELDS.filter(f => !domain.includes(f))
  if (omitted.length) {
    findings.push(...omitted.map(f => 'domain_omits:' + f))
    return result('indeterminate', findings, left, right, context)
  }
  for (const f of SEMANTIC_FIELDS)
    if (!same(left[f], right[f])) findings.push('field_differs:' + f)
  const weak = [...restrictionWeakening(left, right),
    ...restrictionWeakening(right, left)]
  if (weak.length) findings.push('restriction_weakened:' + weak.join(','))
  // Context must be identical for both sides; a claim of
  // unconditional equivalence across contexts is rejected.
  const ctxOf = r => ({ scope: r.scope, population: r.population,
    temporal: r.temporal, generationId: r.generationId })
  const contextBounded = !same(ctxOf(left), ctxOf(right)) ||
    (context.contextId !== undefined &&
     context.contextId !== digestOf(ctxOf(left)))
  if (claim?.unconditional === true && contextBounded)
    findings.push('unconditional_claim_across_contexts')
  if (claim?.verdict !== undefined) {
    // A supplied verdict without recomputed comparison evidence
    // is rejected; cached verdicts bind the full payload.
    const evidence = digestOf({ left: interpretationIdOf(left),
      right: interpretationIdOf(right), domain: [...domain].sort(),
      context: context.contextId ?? null })
    if (claim.evidenceDigest !== evidence)
      findings.push('claim_without_comparison_evidence')
  }
  const verdict = findings.length ? 'non_equivalent'
    : 'equivalent_within_context'
  return result(verdict, findings, left, right, context, contextBounded)
}
function result(verdict, findings, left, right, context, contextBounded) {
  return { schemaVersion: CONSUMER_EQUIVALENCE_VERSION, verdict,
    findings: [...new Set(findings)].sort(),
    leftId: isObj(left) ? interpretationIdOf(left) : null,
    rightId: isObj(right) ? interpretationIdOf(right) : null,
    contextBounded: contextBounded ?? true,
    // Equivalence is never truth and never authorization.
    equivalenceIsTruth: false, authority: authorityAllFalse() }
}

// RB-61-03: transitivity is never assumed. A≡B and B≡C do not
// yield A≡C; differing contexts, stale edges, changed lineage,
// and inconsistent cycles are all detected.
export function evaluateEquivalenceChain(input) {
  const { edges, inference } = input ?? {}
  const findings = []
  if (!Array.isArray(edges) || !edges.length)
    return chainResult(['edges_missing'])
  if (inference?.implicitTransitive === true)
    findings.push('implicit_transitive_inference_rejected')
  const contexts = new Set(edges.map(e => e?.contextId))
  if (contexts.size > 1 && inference?.transitive === true)
    findings.push('transitive_across_contexts_rejected')
  for (const e of edges) {
    if (!isObj(e) || !isStr(e.a) || !isStr(e.b))
      { findings.push('edge_malformed'); continue }
    if (e.aCurrentId !== undefined && e.aCurrentId !== e.a)
      findings.push('stale_edge_identity:' + e.a)
    if (e.bCurrentId !== undefined && e.bCurrentId !== e.b)
      findings.push('stale_edge_identity:' + e.b)
    if (e.lineageChanged === true)
      findings.push('lineage_changed_edge_invalidated')
    if (e.evidenceDigest === undefined)
      findings.push('edge_without_evidence')
  }
  // Cycle with inconsistent domains is a contradiction.
  const adj = new Map()
  for (const e of edges) if (isObj(e)) {
    if (!adj.has(e.a)) adj.set(e.a, [])
    adj.get(e.a).push(e)
  }
  const seen = new Set(), stack = []
  const visit = (node, domains) => {
    if (stack.includes(node)) {
      if (new Set(domains).size > 1)
        findings.push('cycle_inconsistent_domains')
      return
    }
    if (seen.has(node)) return
    seen.add(node); stack.push(node)
    for (const e of adj.get(node) ?? [])
      visit(e.b, [...domains, e.contextId])
    stack.pop()
  }
  for (const n of adj.keys()) visit(n, [])
  return chainResult(findings)
}
const chainResult = findings => ({
  schemaVersion: CONSUMER_EQUIVALENCE_VERSION,
  verdict: findings.length ? 'rejected' : 'edges_recorded_no_inference',
  findings: [...new Set(findings)].sort(),
  transitiveEquivalenceEstablished: false,
  authority: authorityAllFalse() })

// RB-61-04/05/06: cross-consumer noninterference and shared
// cache isolation. B's record must be byte-identical before and
// after A's activity; caches bind consumer+temporal+generation+
// payload; aliases never substitute for identity.
export function checkCrossConsumerNoninterference(input) {
  const { actorConsumerId, subjectBefore, subjectAfter, cacheEntry,
    aliasClaim } = input ?? {}
  const findings = []
  if (isObj(subjectBefore) && isObj(subjectAfter)) {
    if (subjectBefore.consumerId === actorConsumerId)
      findings.push('actor_is_subject')
    for (const f of SEMANTIC_FIELDS)
      if (!same(subjectBefore[f], subjectAfter[f]))
        findings.push('interference_field_changed:' + f)
    if (restrictionWeakening(subjectBefore, subjectAfter).length)
      findings.push('interference_restrictions_weakened')
    const dBefore = subjectBefore.dissent, dAfter = subjectAfter.dissent
    if (isObj(dBefore) && (dBefore.entries?.length ?? 0) >
        (dAfter?.entries?.length ?? 0))
      findings.push('interference_dissent_lost')
  } else findings.push('subject_records_missing')
  if (cacheEntry !== undefined) {
    if (!isObj(cacheEntry) || !isStr(cacheEntry.consumerId))
      findings.push('cache_missing_consumer_identity')
    else if (isObj(subjectBefore) &&
        cacheEntry.consumerId !== subjectBefore.consumerId)
      findings.push('cache_consumer_mismatch')
    if (!isObj(cacheEntry?.temporal)) findings.push('cache_missing_temporal')
    if (!isStr(cacheEntry?.generationId))
      findings.push('cache_missing_generation')
    if (isObj(cacheEntry) && isObj(subjectBefore) &&
        cacheEntry.payloadDigest !== interpretationIdOf(subjectBefore))
      findings.push('cache_payload_not_bound')
  }
  if (aliasClaim !== undefined &&
      aliasClaim.aliasOf !== aliasClaim.consumerId)
    findings.push('alias_substitution_identity_mismatch')
  return { schemaVersion: CONSUMER_EQUIVALENCE_VERSION,
    verdict: findings.length ? 'interference_detected' : 'isolated',
    findings: [...new Set(findings)].sort(),
    authority: authorityAllFalse() }
}

// RB-61-07/08: dissent/non-claim visibility and restriction
// monotonicity along one consumer lineage. Missing dissent is
// never agreement; non-claims never become positive claims.
export function checkLineagePreservation(input) {
  const { stages, projection } = input ?? {}
  const findings = []
  if (!Array.isArray(stages) || stages.length < 2)
    return lineageResult(['stages_missing'])
  for (let i = 1; i < stages.length; i++) {
    const prev = stages[i - 1], cur = stages[i]
    if (prev.consumerId !== cur.consumerId ||
        prev.lineageId !== cur.lineageId)
      findings.push('lineage_identity_changed')
    if (restrictionWeakening(prev, cur).length)
      findings.push('restriction_removed_or_weakened')
    const pd = prev.dissent, cd = cur.dissent
    if ((pd?.entries?.length ?? 0) > (cd?.entries?.length ?? 0))
      findings.push('dissent_lost_in_lineage')
    if (cd?.state === 'established_empty' && pd?.state === 'unknown')
      findings.push('missing_dissent_treated_as_agreement')
    const lostNonClaims = shortfall(
      (arr(prev.nonClaims) ?? []).map(String),
      (arr(cur.nonClaims) ?? []).map(String))
    if (lostNonClaims.length) findings.push('non_claims_lost')
    const converted = (arr(cur.positiveClaims) ?? [])
      .filter(c => (arr(prev.nonClaims) ?? []).includes(c))
    if (converted.length) findings.push('non_claim_converted_to_positive')
  }
  if (projection !== undefined) {
    const last = stages[stages.length - 1]
    if ((last.dissent?.entries?.length ?? 0) >
        (projection.dissent?.entries?.length ?? 0))
      findings.push('dissent_hidden_in_projection')
    if (shortfall(restrictionKeys(last), restrictionKeys(projection)).length)
      findings.push('restrictions_omitted_in_projection')
  }
  return lineageResult(findings)
}
const lineageResult = findings => ({
  schemaVersion: CONSUMER_EQUIVALENCE_VERSION,
  verdict: findings.length ? 'preservation_failure' : 'preserved',
  findings: [...new Set(findings)].sort(),
  authority: authorityAllFalse() })
