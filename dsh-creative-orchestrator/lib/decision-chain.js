// Round 68 (GPT backend review, Round 67 review section 15):
// cross-consumer decision-chain composition integrity, semantic
// dependency closure and multi-stage noninterference. Governing
// invariant: Claims(Dn) subset of Closure(Claims(S1..Sk)), where
// the closure carries every restriction, qualification,
// population boundary, dependency, generation, temporal
// constraint and consumer context. Local correctness cannot be
// composed into global semantic dishonesty. Pure deterministic:
// no fs, no network, no clocks, no randomness, no input
// mutation. Evidence-only: authority flags structurally false,
// tool count unchanged (277), decision always null, no
// consensus creation through composition, no trust promotion,
// no automatic repair, no reauthorization, no host attestation,
// no historical rewriting, no scope widening.
import { createHash } from 'node:crypto'

export const DECISION_CHAIN_VERSION = 'dsh-decision-chain/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const VERDICT_RANK = { invalid: 0, inconsistent: 1, incompatible: 2,
  non_independent: 3, no_consensus: 4, unverifiable: 5,
  incomplete: 6, not_applicable: 7, verified_with_limits: 8,
  verified: 9 }
export const LIMITS = Object.freeze({
  maxItems: 10000, maxStringLength: 100000, maxDepth: 32 })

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
  .update('DSH-DECISION-CHAIN-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxItems ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
const multiset = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const dropped = (need, have) => {
  const h = multiset(have); const out = []
  for (const [k, n] of need) if ((h.get(k) ?? 0) < n) out.push(k)
  return out.sort() }
export const authorityAllFalse = () => ({
  releaseAuthorized: false, trustPromoted: false,
  autoRepairApplied: false, reauthorized: false,
  hostAttested: false, consensusCreated: false,
  decisionAuthorized: false })

export function evaluateDecisionChain(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  const finish = (extra = {}) => {
    let verdict = 'verified'
    for (const v of PRECEDENCE)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    if (verdict === 'verified' && findings.length)
      verdict = 'verified_with_limits'
    return { schemaVersion: DECISION_CHAIN_VERSION, verdict,
      findings, decision: null, authority: authorityAllFalse(),
      chainIdentity: digestDomain('chain', {
        sources: extra.sourceIds ?? [], stages: extra.stageIds ?? [],
        final: isObj(input?.final) ? input.final.stageId ?? null : null }),
      ...extra.public }
  }
  if (!isObj(input)) { add('malformed_input', 'invalid', 'not object')
    return finish() }
  if (input.schemaVersion !== DECISION_CHAIN_VERSION)
    add('schema_version_mismatch', 'invalid', String(input.schemaVersion))
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid', 'authority must be false')
  const sources = arr(input.sources) ?? []
  const stages = arr(input.stages) ?? []
  if (!sources.length || !stages.length)
    add('empty_chain', 'not_applicable', 'sources and stages required')

  const nodes = new Map()
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id)) {
      add('malformed_source', 'invalid', 'source id'); continue }
    if (nodes.has(s.id)) add('duplicate_node_id', 'invalid', s.id)
    nodes.set(s.id, { ...s, kind: 'source' })
  }
  for (const s of stages) {
    if (!isObj(s) || !isStr(s.id)) {
      add('malformed_stage', 'invalid', 'stage id'); continue }
    if (nodes.has(s.id)) add('duplicate_node_id', 'invalid', s.id)
    nodes.set(s.id, { ...s, kind: 'stage' })
  }

  // Transitive closure with cycle detection.
  const closureCache = new Map()
  const closure = (id, stack) => {
    if (closureCache.has(id)) return closureCache.get(id)
    if (stack.has(id)) { add('consumer_chain_cycle', 'invalid', id)
      return new Set() }
    const node = nodes.get(id)
    if (!node) { add('unknown_input', 'inconsistent', id)
      return new Set() }
    if (node.kind === 'source') return new Set([id])
    stack.add(id)
    const out = new Set()
    for (const inp of strs(node.inputs))
      for (const x of closure(inp, stack)) out.add(x)
    stack.delete(id)
    closureCache.set(id, out)
    return out
  }

  const claimCeiling = srcIds => {
    const m = new Map()
    for (const id of srcIds) {
      const s = nodes.get(id)
      for (const c of arr(s?.claims) ?? [])
        if (isObj(c) && isStr(c.predicate) &&
            typeof c.strength === 'number')
          m.set(c.predicate, Math.max(m.get(c.predicate) ?? -Infinity,
            c.strength))
    }
    return m
  }
  const unionMulti = (srcIds, field) => {
    const m = new Map()
    for (const id of srcIds)
      for (const [k, n] of multiset(nodes.get(id)?.[field]))
        m.set(k, Math.max(m.get(k) ?? 0, n))
    return m
  }
  const checkClaims = (claims, ceiling, where) => {
    for (const c of arr(claims) ?? []) {
      if (!isObj(c) || !isStr(c.predicate) ||
          typeof c.strength !== 'number') {
        add('malformed_claim', 'invalid', where); continue }
      if (!ceiling.has(c.predicate))
        add('claim_not_in_source_closure', 'inconsistent',
          where + ':' + c.predicate)
      else if (c.strength > ceiling.get(c.predicate))
        add('multi_stage_claim_strengthening', 'inconsistent',
          where + ':' + c.predicate)
    }
  }

  const cacheSeen = new Map()
  for (const st of stages) {
    if (!isObj(st) || !isStr(st.id)) continue
    const inputs = strs(st.inputs)
    if (!inputs.length)
      add('stage_without_inputs', 'incomplete', st.id)
    const srcIds = closure(st.id, new Set())
    const ceiling = claimCeiling(srcIds)
    checkClaims(st.claims, ceiling, st.id)
    checkClaims(st.summaryClaims, ceiling, st.id + ':summary')
    // Restriction / dissent propagation across stages.
    for (const field of ['restrictions', 'dissent']) {
      const need = unionMulti(srcIds, field)
      const lost = dropped(need, st[field])
      if (lost.length)
        add(field === 'restrictions'
          ? 'restriction_propagation_loss'
          : 'minority_dissent_suppression', 'inconsistent',
          st.id + ':' + lost.join(','))
    }
    // Context compatibility with every transitive source.
    for (const field of ['populationId', 'generation', 'scope',
        'purpose', 'temporalRef']) {
      const vals = new Set([...srcIds].map(id => nodes.get(id)?.[field])
        .filter(isStr))
      if (vals.size > 1)
        add('incompatible_branch_merge', 'incompatible',
          st.id + ':' + field)
      else if (vals.size === 1 && isStr(st[field]) &&
          !vals.has(st[field]))
        add(field === 'temporalRef' && st.claimsCurrent === true
          ? 'historical_node_substitution'
          : 'context_boundary_loss', 'incompatible',
          st.id + ':' + field)
    }
    // Verdict laundering: no stronger than weakest input.
    const inRanks = inputs.map(id => VERDICT_RANK[nodes.get(id)?.verdict])
      .filter(r => r !== undefined)
    if (VERDICT_RANK[st.verdict] !== undefined && inRanks.length &&
        VERDICT_RANK[st.verdict] > Math.min(...inRanks))
      add('intermediate_verdict_laundering', 'inconsistent', st.id)
    // Repeated verification is not independent support.
    const roots = new Set()
    for (const id of srcIds)
      for (const r of strs(nodes.get(id)?.dependencyRoots)) roots.add(r)
    if (typeof st.claimedIndependentCount === 'number' &&
        st.claimedIndependentCount > roots.size)
      add('repeated_verification_as_independence',
        'non_independent', st.id)
    // Counterfactual branch contamination.
    const kinds = new Set(inputs.map(id =>
      nodes.get(id)?.counterfactual === true ? 'cf' : 'actual'))
    if (kinds.size > 1)
      add('counterfactual_branch_contamination', 'incompatible', st.id)
    // Claim ancestry forgery.
    if (arr(st.declaredAncestors)) {
      const declared = new Set(strs(st.declaredAncestors))
      const actual = srcIds
      if (declared.size !== actual.size ||
          [...declared].some(x => !actual.has(x)))
        add('claim_ancestry_forgery', 'inconsistent', st.id)
    }
    // Composite cache identity collisions.
    if (isStr(st.cacheIdentity)) {
      const content = digestDomain('stage-content', {
        inputs: [...inputs].sort(), claims: st.claims ?? [],
        populationId: st.populationId ?? null,
        generation: st.generation ?? null })
      if (cacheSeen.has(st.cacheIdentity) &&
          cacheSeen.get(st.cacheIdentity) !== content)
        add('composite_cache_collision', 'inconsistent', st.id)
      cacheSeen.set(st.cacheIdentity, content)
    }
    if (st.decision !== undefined && st.decision !== null)
      add('stage_decision_claimed', 'invalid', st.id)
  }

  const fin = isObj(input.final) ? input.final : null
  if (!fin || !isStr(fin.stageId) || !nodes.has(fin.stageId)) {
    add('final_stage_missing', 'incomplete', 'final.stageId')
  } else {
    const srcIds = closure(fin.stageId, new Set())
    const ceiling = claimCeiling(srcIds)
    checkClaims(fin.claims, ceiling, 'final')
    checkClaims(fin.summaryClaims, ceiling, 'final:summary')
    const dissent = unionMulti(srcIds, 'dissent')
    const restrictions = unionMulti(srcIds, 'restrictions')
    if (fin.consensusClaim === true &&
        (dissent.size || restrictions.size))
      add('consensus_manufactured_by_composition', 'no_consensus',
        'dissent or restrictions present in closure')
    if (fin.decision !== undefined && fin.decision !== null)
      add('final_decision_claimed', 'invalid', 'decision must be null')
    var publicExtra = {
      sourceClosure: [...srcIds].sort(),
      independentRootCount: new Set([...srcIds].flatMap(id =>
        strs(nodes.get(id)?.dependencyRoots))).size }
  }
  return finish({ sourceIds: sources.map(s => s?.id).filter(isStr),
    stageIds: stages.map(s => s?.id).filter(isStr),
    public: publicExtra ?? {} })
}
