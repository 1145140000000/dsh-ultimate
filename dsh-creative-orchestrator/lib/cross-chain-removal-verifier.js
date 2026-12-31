// Round 70 independent verifier: zero production imports. Raw
// re-derivation of branch membership, reduced closure, necessity
// classification, affected claims, identities, finding codes and
// verdict precedence from the input alone; embellishment or
// digest tampering in the reported result is rejected.
import { createHash } from 'node:crypto'

const VERSION = 'dsh-cross-chain-removal/1'
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= 100000
const arr = v => Array.isArray(v) && v.length <= 10000 ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)
const BOUNDARY = ['populationId', 'populationDefinition',
  'consumerContextId', 'consumerContextDefinition', 'generation',
  'scope', 'purpose', 'temporalRef']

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
  .update('DSH-CROSS-CHAIN-REMOVAL-V1:' + domain + '\0' + canon(v))
  .digest('hex')
const record = s => ({
  generation: s.generation ?? null,
  populationId: s.populationId ?? null,
  populationDefinition: s.populationDefinition ?? null,
  consumerContextId: s.consumerContextId ?? null,
  consumerContextDefinition: s.consumerContextDefinition ?? null,
  scope: s.scope ?? null, purpose: s.purpose ?? null,
  temporalRef: s.temporalRef ?? null,
  historical: s.historical === true,
  claims: (arr(s.claims) ?? []).map(c => isObj(c) ? {
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null,
    conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() } : null),
  restrictions: strs(s.restrictions).sort(),
  qualifications: strs(s.qualifications).sort(),
  dissent: strs(s.dissent).sort(),
  dependencyRoots: strs(s.dependencyRoots).sort(),
  upstreamDependencies: strs(s.upstreamDependencies).sort() })
const multi = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const lost = (need, have) => { const h = multi(have)
  return [...need].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }

export function verifyCrossChainRemoval(input, result) {
  const mismatches = []; const codes = []; const verdicts = []
  const add = (code, verdict) => { codes.push(code); verdicts.push(verdict) }
  let identities = {}; let originalId = null; let reducedId = null
  let classification = {}; let affected = []
  let remainingMembership = []; let removedMembership = []
  if (!isObj(input)) add('malformed_input', 'invalid')
  else {
    if (input.schemaVersion !== VERSION)
      add('schema_version_mismatch', 'invalid')
    if (isObj(input.authority) &&
        Object.values(input.authority).some(v => v === true))
      add('authority_claimed', 'invalid')
    const sources = arr(input.sources) ?? []
    const consumer = isObj(input.consumer) ? input.consumer : null
    const removal = isObj(input.removal) ? input.removal : null
    const reduced = removal && isObj(removal.reducedConsumer)
      ? removal.reducedConsumer : null
    if (!sources.length || !consumer || !removal || !reduced)
      add('empty_composition', 'not_applicable')
    const byId = new Map(); const owners = new Map()
    for (const s of sources) {
      if (!isObj(s) || !isStr(s.id)) {
        add('malformed_source', 'invalid'); continue }
      if (byId.has(s.id)) add('duplicate_source_id', 'invalid')
      byId.set(s.id, s)
      const identity = digest('source-chain', record(s))
      identities[s.id] = identity
      if (owners.has(identity) && owners.get(identity) !== s.id)
        add('duplicate_source_alias', 'inconsistent')
      owners.set(identity, s.id)
      if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
        add('source_identity_mismatch', 'inconsistent')
      for (const c of arr(s.claims) ?? [])
        if (!isObj(c) || !isStr(c.id) || !isStr(c.predicate) ||
            typeof c.strength !== 'number')
          add('malformed_claim', 'invalid')
    }
    const visit = (id, stack) => {
      if (stack.has(id)) { add('dependency_cycle', 'invalid'); return }
      const s = byId.get(id); if (!s) return
      stack.add(id)
      for (const up of strs(s.upstreamDependencies)) {
        if (!byId.has(up)) add('dangling_dependency', 'inconsistent')
        else visit(up, stack)
      }
      stack.delete(id)
    }
    for (const id of byId.keys()) visit(id, new Set())

    if (consumer && removal && reduced) {
      const declared = strs(consumer.declaredSources)
      const declaredSet = new Set(declared)
      if (declaredSet.size !== declared.length)
        add('duplicate_declared_source', 'inconsistent')
      for (const id of declared)
        if (!byId.has(id)) add('unknown_declared_source', 'inconsistent')
      const branch = strs(removal.branch)
      const branchSet = new Set(branch)
      if (branchSet.size !== branch.length)
        add('duplicate_branch_source', 'inconsistent')
      for (const id of branch)
        if (!declaredSet.has(id))
          add('branch_not_in_composition', 'inconsistent')
      if (removal.authorized === true)
        add('removal_permission_claimed', 'invalid')
      if (removal.replacementSource !== undefined &&
          removal.replacementSource !== null)
        add('replacement_selection_forbidden', 'invalid')
      if (removal.mutatesHistory === true)
        add('historical_rewriting', 'invalid')
      if (removal.autoRepair === true || removal.autoPrune === true)
        add('automatic_repair_forbidden', 'invalid')
      const remaining = declared.filter(id => !branchSet.has(id))
      const remainingSet = new Set(remaining)
      remainingMembership = [...remainingSet].sort()
      removedMembership = [...branchSet].sort()

      const closureOf = memberSet => {
        const ceiling = new Map(); const inherited = {}
        for (const field of ['restrictions', 'qualifications',
            'dissent']) {
          const m = new Map()
          for (const id of memberSet) {
            const local = multi(byId.get(id)?.[field])
            for (const [k, n] of local)
              m.set(k, Math.max(m.get(k) ?? 0, n))
          }
          inherited[field] = m
        }
        const roots = new Set()
        for (const id of memberSet) {
          const s = byId.get(id); if (!s) continue
          for (const r of strs(s.dependencyRoots)) roots.add(r)
          for (const c of arr(s.claims) ?? [])
            if (isObj(c) && isStr(c.predicate) &&
                typeof c.strength === 'number')
              ceiling.set(c.predicate, Math.max(
                ceiling.get(c.predicate) ?? -Infinity, c.strength))
        }
        return { ceiling, inherited, roots }
      }
      const original = closureOf(declaredSet)
      const reducedClosure = closureOf(remainingSet)
      const consumerDeps = new Set()
      for (const c of arr(consumer.claims) ?? [])
        for (const ref of strs(c?.dependsOn)) consumerDeps.add(ref)
      for (const id of branchSet) {
        const s = byId.get(id)
        if (!s) { classification[id] = 'unknown'; continue }
        let necessary = false
        for (const c of arr(s.claims) ?? []) {
          if (!isObj(c)) continue
          if (consumerDeps.has(id + ':' + c.id)) necessary = true
          if (typeof c.strength === 'number' &&
              (reducedClosure.ceiling.get(c.predicate) ?? -Infinity) <
                c.strength) necessary = true
        }
        for (const field of ['restrictions', 'qualifications',
            'dissent'])
          for (const x of strs(s[field]))
            if (!reducedClosure.inherited[field].has(x))
              necessary = true
        for (const f of BOUNDARY)
          if (isStr(s[f]) && ![...remainingSet]
              .some(r => byId.get(r)?.[f] === s[f])) necessary = true
        if (s.historical === true && ![...remainingSet]
            .some(r => byId.get(r)?.historical === true))
          necessary = true
        classification[id] = necessary ? 'necessary' : 'redundant'
      }
      for (const c of arr(consumer.claims) ?? []) {
        if (!isObj(c)) continue
        if (strs(c.dependsOn)
            .some(ref => branchSet.has(ref.split(':')[0])) ||
            (typeof c.strength === 'number' &&
             (reducedClosure.ceiling.get(c.predicate) ?? -Infinity) <
               c.strength))
          affected.push(c.id ?? c.predicate)
      }
      affected = [...affected].sort()
      for (const id of remainingSet)
        for (const up of strs(byId.get(id)?.upstreamDependencies))
          if (branchSet.has(up))
            add('indirect_dependency_retention', 'inconsistent')
      const claimOf = (chainId, claimId) =>
        (arr(byId.get(chainId)?.claims) ?? [])
          .find(c => isObj(c) && c.id === claimId)
      for (const c of arr(reduced.claims) ?? []) {
        if (!isObj(c) || !isStr(c.predicate) ||
            typeof c.strength !== 'number') {
          add('malformed_claim', 'invalid'); continue }
        const deps = strs(c.dependsOn)
        if (!deps.length)
          add('dependency_closure_incomplete', 'incomplete')
        for (const ref of deps) {
          const [chainId, claimId] = ref.split(':')
          if (branchSet.has(chainId)) {
            add('retained_dependent_claim', 'inconsistent'); continue }
          if (!remainingSet.has(chainId)) {
            add('undeclared_source_dependency', 'inconsistent')
            continue }
          const target = claimOf(chainId, claimId)
          if (!target) add('dangling_dependency', 'inconsistent')
          else if (target.predicate !== c.predicate)
            add('dependency_substitution', 'inconsistent')
          else if (target.conditional === true &&
              c.conditional !== true)
            add('conditional_to_unconditional', 'inconsistent')
        }
        if (!reducedClosure.ceiling.has(c.predicate))
          add('claim_not_in_reduced_closure', 'inconsistent')
        else if (c.strength > reducedClosure.ceiling.get(c.predicate))
          add('claim_amplification_after_removal', 'inconsistent')
      }
      const reducedPredicates = new Set(
        (arr(reduced.claims) ?? []).filter(isObj)
          .map(c => c.predicate))
      for (const id of branchSet)
        for (const c of arr(byId.get(id)?.claims) ?? [])
          if (isObj(c) && reducedPredicates.has(c.predicate) &&
              lost(multi(c.restrictions), reduced.restrictions).length)
            add('unique_restriction_loss', 'inconsistent')
      for (const field of ['restrictions', 'qualifications',
          'dissent']) {
        if (lost(reducedClosure.inherited[field], reduced[field]).length)
          add(field === 'restrictions' ? 'restriction_loss'
            : field === 'qualifications' ? 'qualification_weakening'
            : 'dissent_suppression', 'inconsistent')
      }
      for (const f of BOUNDARY) {
        const vals = new Set([...remainingSet]
          .map(id => byId.get(id)?.[f]).filter(isStr))
        if (vals.size > 1)
          add('boundary_incompatible_after_removal', 'incompatible')
        else if (isStr(reduced[f]) && vals.size === 1 &&
            !vals.has(reduced[f]))
          add('boundary_source_removed', 'incompatible')
        else if (isStr(reduced[f]) && vals.size === 0 &&
            branchSet.size && [...branchSet]
              .some(id => byId.get(id)?.[f] === reduced[f]))
          add('boundary_source_removed', 'incompatible')
      }
      const remHist = [...remainingSet]
        .some(id => byId.get(id)?.historical === true)
      const branchHist = [...branchSet]
        .some(id => byId.get(id)?.historical === true)
      if ((remHist || branchHist) && reduced.claimsCurrent === true)
        add('historical_as_current', 'incompatible')
      if (branchHist && !remHist && reduced.claimsCurrent !== true &&
          !strs(reduced.restrictions)
            .some(x => x.startsWith('temporal:')) &&
          reducedPredicates.size)
        add('temporal_boundary_loss', 'inconsistent')
      const compId = (memberIds, cons) => digest('composition', {
        members: memberIds.map(id => identities[id] ?? null),
        consumer: {
          generation: cons.generation ?? null,
          populationId: cons.populationId ?? null,
          populationDefinition: cons.populationDefinition ?? null,
          consumerContextId: cons.consumerContextId ?? null,
          temporalRef: cons.temporalRef ?? null,
          claims: cons.claims ?? [],
          restrictions: strs(cons.restrictions).sort(),
          qualifications: strs(cons.qualifications).sort(),
          dissent: strs(cons.dissent).sort() } })
      originalId = compId(declared, consumer)
      reducedId = compId(remaining, reduced)
      if (branchSet.size && reducedId === originalId)
        add('identity_unchanged_after_removal', 'inconsistent')
      if (isStr(reduced.declaredIdentity)) {
        if (reduced.declaredIdentity === originalId)
          add('original_identity_reused', 'inconsistent')
        else if (reduced.declaredIdentity !== reducedId)
          add('reduced_identity_mismatch', 'inconsistent')
      }
      const closuresEqual =
        canon([...original.ceiling].sort()) ===
          canon([...reducedClosure.ceiling].sort()) &&
        ['restrictions', 'qualifications', 'dissent'].every(f =>
          canon([...original.inherited[f].keys()].sort()) ===
          canon([...reducedClosure.inherited[f].keys()].sort()))
      if (reduced.equivalenceClaim === true && !closuresEqual)
        add('equivalence_unproven', 'inconsistent')
      if (reduced.interchangeableClaim === true)
        add('equivalence_not_interchangeability', 'inconsistent')
      if (reduced.trustPromoted === true ||
          reduced.consensusClaim === true)
        add('trust_or_consensus_promotion', 'no_consensus')
      if (typeof reduced.claimedIndependentCount === 'number' &&
          reduced.claimedIndependentCount > reducedClosure.roots.size)
        add('independence_fabrication', 'non_independent')
      if (reduced.decision !== undefined && reduced.decision !== null)
        add('consumer_decision_claimed', 'invalid')
      const summary = isObj(removal.producerSummary)
        ? removal.producerSummary : null
      if (summary) {
        const recomputed = {
          affectedClaims: affected,
          necessaryBranch: Object.entries(classification)
            .filter(([, v]) => v === 'necessary')
            .map(([k]) => k).sort(),
          remainingCount: remainingSet.size,
          closuresEqual,
          reducedCompositionIdentity: reducedId }
        for (const [k, v] of Object.entries(recomputed))
          if (summary[k] !== undefined &&
              canon(summary[k]) !== canon(v))
            add('producer_summary_mismatch', 'inconsistent')
      }
    }
  }
  let verdict = 'verified'
  for (const v of PRECEDENCE)
    if (verdicts.includes(v)) { verdict = v; break }
  if (verdict === 'verified' && codes.length)
    verdict = 'verified_with_limits'
  if (!isObj(result)) mismatches.push('result_not_object')
  else {
    if (result.verdict !== verdict)
      mismatches.push('verdict:' + result.verdict + '!=' + verdict)
    const reported = (arr(result.findings) ?? [])
      .map(f => f?.code).sort()
    if (JSON.stringify(reported) !== JSON.stringify([...codes].sort()))
      mismatches.push('finding_codes_mismatch')
    if (canon(result.sourceIdentities ?? null) !== canon(identities))
      mismatches.push('source_identities_mismatch')
    if (result.originalCompositionIdentity !== originalId)
      mismatches.push('original_identity_mismatch')
    if (result.reducedCompositionIdentity !== reducedId)
      mismatches.push('reduced_identity_mismatch')
    if (canon(result.branchClassification ?? null) !==
        canon(classification))
      mismatches.push('branch_classification_mismatch')
    if (canon(result.affectedClaims ?? null) !== canon(affected))
      mismatches.push('affected_claims_mismatch')
    if (canon(result.remainingMembership ?? null) !==
        canon(remainingMembership))
      mismatches.push('remaining_membership_mismatch')
    if (canon(result.removedMembership ?? null) !==
        canon(removedMembership))
      mismatches.push('removed_membership_mismatch')
    if (result.decision !== null) mismatches.push('decision_not_null')
    if (!isObj(result.authority) ||
        Object.values(result.authority).some(v => v !== false))
      mismatches.push('authority_not_all_false')
  }
  return { verified: mismatches.length === 0, mismatches,
    expectedVerdict: verdict, expectedCodes: codes.sort() }
}
