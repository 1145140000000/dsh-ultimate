// Round 68 independent verifier: zero production imports. Raw
// re-derivation of finding codes, verdict precedence, chain
// identity and authority from the input alone; report
// embellishment or digest tampering is rejected.
import { createHash } from 'node:crypto'

const VERSION = 'dsh-decision-chain/1'
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const RANK = { invalid: 0, inconsistent: 1, incompatible: 2,
  non_independent: 3, no_consensus: 4, unverifiable: 5,
  incomplete: 6, not_applicable: 7, verified_with_limits: 8,
  verified: 9 }
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0
const arr = v => Array.isArray(v) ? v : []
const strs = v => arr(v).filter(isStr)

function canon(v, depth = 0, seen = new Set()) {
  if (depth > 32) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v))
      return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (seen.has(v)) return '"__cycle__"'
  seen.add(v)
  const out = Array.isArray(v)
    ? '[' + v.map(x => canon(x, depth + 1, seen)).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
        canon(v[k], depth + 1, seen)).join(',') + '}'
  seen.delete(v)
  return out
}
const digest = (domain, v) => createHash('sha256')
  .update('DSH-DECISION-CHAIN-V1:' + domain + '\0' + canon(v))
  .digest('hex')

export function verifyDecisionChain(input, result) {
  const mismatches = []
  const codes = []
  const verdicts = []
  const add = (code, verdict) => { codes.push(code); verdicts.push(verdict) }
  if (!isObj(input)) {
    add('malformed_input', 'invalid')
  } else {
    if (input.schemaVersion !== VERSION)
      add('schema_version_mismatch', 'invalid')
    if (isObj(input.authority) &&
        Object.values(input.authority).some(v => v === true))
      add('authority_claimed', 'invalid')
    const sources = arr(input.sources), stages = arr(input.stages)
    if (!sources.length || !stages.length)
      add('empty_chain', 'not_applicable')
    const nodes = new Map()
    for (const [list, kind] of [[sources, 'source'], [stages, 'stage']])
      for (const s of list) {
        if (!isObj(s) || !isStr(s.id)) {
          add(kind === 'source' ? 'malformed_source' : 'malformed_stage',
            'invalid'); continue }
        if (nodes.has(s.id)) add('duplicate_node_id', 'invalid')
        nodes.set(s.id, { ...s, kind })
      }
    const cache = new Map()
    const closure = (id, stack) => {
      if (cache.has(id)) return cache.get(id)
      if (stack.has(id)) { add('consumer_chain_cycle', 'invalid')
        return new Set() }
      const node = nodes.get(id)
      if (!node) { add('unknown_input', 'inconsistent'); return new Set() }
      if (node.kind === 'source') return new Set([id])
      stack.add(id)
      const out = new Set()
      for (const inp of strs(node.inputs))
        for (const x of closure(inp, stack)) out.add(x)
      stack.delete(id); cache.set(id, out); return out
    }
    const ceilingOf = ids => {
      const m = new Map()
      for (const id of ids)
        for (const c of arr(nodes.get(id)?.claims))
          if (isObj(c) && isStr(c.predicate) &&
              typeof c.strength === 'number')
            m.set(c.predicate, Math.max(m.get(c.predicate) ?? -Infinity,
              c.strength))
      return m
    }
    const multiOf = (ids, field) => {
      const m = new Map()
      for (const id of ids) {
        const local = new Map()
        for (const x of strs(nodes.get(id)?.[field]))
          local.set(x, (local.get(x) ?? 0) + 1)
        for (const [k, n] of local)
          m.set(k, Math.max(m.get(k) ?? 0, n))
      }
      return m
    }
    const checkClaims = (claims, ceiling) => {
      for (const c of arr(claims)) {
        if (!isObj(c) || !isStr(c.predicate) ||
            typeof c.strength !== 'number') {
          add('malformed_claim', 'invalid'); continue }
        if (!ceiling.has(c.predicate))
          add('claim_not_in_source_closure', 'inconsistent')
        else if (c.strength > ceiling.get(c.predicate))
          add('multi_stage_claim_strengthening', 'inconsistent')
      }
    }
    const cacheSeen = new Map()
    for (const st of stages) {
      if (!isObj(st) || !isStr(st.id)) continue
      const inputs = strs(st.inputs)
      if (!inputs.length) add('stage_without_inputs', 'incomplete')
      const srcIds = closure(st.id, new Set())
      const ceiling = ceilingOf(srcIds)
      checkClaims(st.claims, ceiling)
      checkClaims(st.summaryClaims, ceiling)
      for (const field of ['restrictions', 'dissent']) {
        const need = multiOf(srcIds, field)
        const have = new Map()
        for (const x of strs(st[field]))
          have.set(x, (have.get(x) ?? 0) + 1)
        if ([...need].some(([k, n]) => (have.get(k) ?? 0) < n))
          add(field === 'restrictions'
            ? 'restriction_propagation_loss'
            : 'minority_dissent_suppression', 'inconsistent')
      }
      for (const field of ['populationId', 'generation', 'scope',
          'purpose', 'temporalRef']) {
        const vals = new Set([...srcIds]
          .map(id => nodes.get(id)?.[field]).filter(isStr))
        if (vals.size > 1) add('incompatible_branch_merge', 'incompatible')
        else if (vals.size === 1 && isStr(st[field]) && !vals.has(st[field]))
          add(field === 'temporalRef' && st.claimsCurrent === true
            ? 'historical_node_substitution' : 'context_boundary_loss',
            'incompatible')
      }
      const inRanks = inputs.map(id => RANK[nodes.get(id)?.verdict])
        .filter(r => r !== undefined)
      if (RANK[st.verdict] !== undefined && inRanks.length &&
          RANK[st.verdict] > Math.min(...inRanks))
        add('intermediate_verdict_laundering', 'inconsistent')
      const roots = new Set()
      for (const id of srcIds)
        for (const r of strs(nodes.get(id)?.dependencyRoots)) roots.add(r)
      if (typeof st.claimedIndependentCount === 'number' &&
          st.claimedIndependentCount > roots.size)
        add('repeated_verification_as_independence', 'non_independent')
      const kinds = new Set(inputs.map(id =>
        nodes.get(id)?.counterfactual === true ? 'cf' : 'actual'))
      if (kinds.size > 1)
        add('counterfactual_branch_contamination', 'incompatible')
      if (Array.isArray(st.declaredAncestors)) {
        const declared = new Set(strs(st.declaredAncestors))
        if (declared.size !== srcIds.size ||
            [...declared].some(x => !srcIds.has(x)))
          add('claim_ancestry_forgery', 'inconsistent')
      }
      if (isStr(st.cacheIdentity)) {
        const content = digest('stage-content', {
          inputs: [...inputs].sort(), claims: st.claims ?? [],
          populationId: st.populationId ?? null,
          generation: st.generation ?? null })
        if (cacheSeen.has(st.cacheIdentity) &&
            cacheSeen.get(st.cacheIdentity) !== content)
          add('composite_cache_collision', 'inconsistent')
        cacheSeen.set(st.cacheIdentity, content)
      }
      if (st.decision !== undefined && st.decision !== null)
        add('stage_decision_claimed', 'invalid')
    }
    const fin = isObj(input.final) ? input.final : null
    if (!fin || !isStr(fin.stageId) || !nodes.has(fin.stageId)) {
      add('final_stage_missing', 'incomplete')
    } else {
      const srcIds = closure(fin.stageId, new Set())
      const ceiling = ceilingOf(srcIds)
      checkClaims(fin.claims, ceiling)
      checkClaims(fin.summaryClaims, ceiling)
      if (fin.consensusClaim === true &&
          (multiOf(srcIds, 'dissent').size ||
           multiOf(srcIds, 'restrictions').size))
        add('consensus_manufactured_by_composition', 'no_consensus')
      if (fin.decision !== undefined && fin.decision !== null)
        add('final_decision_claimed', 'invalid')
    }
  }
  let verdict = 'verified'
  for (const v of PRECEDENCE)
    if (verdicts.includes(v)) { verdict = v; break }
  if (verdict === 'verified' && codes.length)
    verdict = 'verified_with_limits'
  const identity = digest('chain', {
    sources: arr(input?.sources).map(s => s?.id).filter(isStr),
    stages: arr(input?.stages).map(s => s?.id).filter(isStr),
    final: isObj(input?.final) ? input.final.stageId ?? null : null })
  if (!isObj(result)) mismatches.push('result_not_object')
  else {
    if (result.verdict !== verdict)
      mismatches.push('verdict:' + result.verdict + '!=' + verdict)
    const reported = arr(result.findings).map(f => f?.code).sort()
    if (JSON.stringify(reported) !== JSON.stringify([...codes].sort()))
      mismatches.push('finding_codes_mismatch')
    if (result.chainIdentity !== identity)
      mismatches.push('chain_identity_mismatch')
    if (result.decision !== null) mismatches.push('decision_not_null')
    if (!isObj(result.authority) ||
        Object.values(result.authority).some(v => v !== false))
      mismatches.push('authority_not_all_false')
  }
  return { verified: mismatches.length === 0, mismatches,
    expectedVerdict: verdict, expectedCodes: codes.sort() }
}
