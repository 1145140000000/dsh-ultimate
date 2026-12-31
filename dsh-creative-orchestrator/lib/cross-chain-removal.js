// Round 70 (GPT backend review, RB-70-01..36): counterfactual
// cross-chain dependency removal integrity and composition
// necessity. Removing a source branch is counterfactual
// analysis, not mutation: the reduced closure is independently
// recomputed from the remaining sources alone, never derived by
// subtracting claims from a producer summary. A branch is
// necessary when it uniquely contributes a claim ceiling,
// restriction, qualification, dissent, or boundary definition;
// redundancy is structural only and never implies trust,
// independence, interchangeability, or removal permission.
// Pure deterministic: no fs/network/clock/randomness/mutation.
// Tool count unchanged (277), decision null, authority false.
import { createHash } from 'node:crypto'

export const CROSS_CHAIN_REMOVAL_VERSION =
  'dsh-cross-chain-removal/1'
export const VERDICTS = Object.freeze([
  'verified', 'verified_with_limits', 'incomplete', 'unverifiable',
  'inconsistent', 'incompatible', 'non_independent', 'invalid',
  'no_consensus', 'not_applicable'])
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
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
  .update('DSH-CROSS-CHAIN-REMOVAL-V1:' + domain + '\0' +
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
  decisionAuthorized: false, removalAuthorized: false })

const semanticRecord = s => ({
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
export const sourceIdentity = s =>
  digestDomain('source-chain', semanticRecord(s))

const BOUNDARY_FIELDS = ['populationId', 'populationDefinition',
  'consumerContextId', 'consumerContextDefinition', 'generation',
  'scope', 'purpose', 'temporalRef']

export function evaluateCrossChainRemoval(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  const finish = (extra = {}) => {
    let verdict = 'verified'
    for (const v of PRECEDENCE)
      if (findings.some(f => f.verdict === v)) { verdict = v; break }
    if (verdict === 'verified' && findings.length)
      verdict = 'verified_with_limits'
    return { schemaVersion: CROSS_CHAIN_REMOVAL_VERSION, verdict,
      findings, decision: null, authority: authorityAllFalse(),
      sourceIdentities: extra.sourceIdentities ?? {},
      originalCompositionIdentity:
        extra.originalCompositionIdentity ?? null,
      reducedCompositionIdentity:
        extra.reducedCompositionIdentity ?? null,
      branchClassification: extra.branchClassification ?? {},
      affectedClaims: extra.affectedClaims ?? [],
      remainingMembership: extra.remainingMembership ?? [],
      removedMembership: extra.removedMembership ?? [],
      limitations: [
        'counterfactual analysis only; original composition ' +
          'and history are unchanged',
        'redundancy is structural and implies neither trust ' +
          'nor independence nor removal permission',
        'equivalence of reduced closure is not ' +
          'interchangeability of compositions'] }
  }
  if (!isObj(input)) { add('malformed_input', 'invalid', 'not object')
    return finish() }
  if (input.schemaVersion !== CROSS_CHAIN_REMOVAL_VERSION)
    add('schema_version_mismatch', 'invalid', String(input.schemaVersion))
  if (isObj(input.authority) &&
      Object.values(input.authority).some(v => v === true))
    add('authority_claimed', 'invalid', 'authority must be false')
  const sources = arr(input.sources) ?? []
  const consumer = isObj(input.consumer) ? input.consumer : null
  const removal = isObj(input.removal) ? input.removal : null
  const reduced = removal && isObj(removal.reducedConsumer)
    ? removal.reducedConsumer : null
  if (!sources.length || !consumer || !removal || !reduced)
    add('empty_composition', 'not_applicable',
      'sources, consumer, removal.reducedConsumer required')

  const byId = new Map(); const identities = {}
  const identityOwners = new Map()
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id)) {
      add('malformed_source', 'invalid', 'source id'); continue }
    if (byId.has(s.id)) add('duplicate_source_id', 'invalid', s.id)
    byId.set(s.id, s)
    const identity = sourceIdentity(s)
    identities[s.id] = identity
    if (identityOwners.has(identity) &&
        identityOwners.get(identity) !== s.id)
      add('duplicate_source_alias', 'inconsistent',
        identityOwners.get(identity) + '/' + s.id)
    identityOwners.set(identity, s.id)
    if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
      add('source_identity_mismatch', 'inconsistent', s.id)
    for (const c of arr(s.claims) ?? [])
      if (!isObj(c) || !isStr(c.id) || !isStr(c.predicate) ||
          typeof c.strength !== 'number')
        add('malformed_claim', 'invalid', s.id)
  }
  const visit = (id, stack) => {
    if (stack.has(id)) { add('dependency_cycle', 'invalid', id); return }
    const s = byId.get(id); if (!s) return
    stack.add(id)
    for (const up of strs(s.upstreamDependencies)) {
      if (!byId.has(up)) add('dangling_dependency', 'inconsistent',
        id + '->' + up)
      else visit(up, stack)
    }
    stack.delete(id)
  }
  for (const id of byId.keys()) visit(id, new Set())

  if (!consumer || !removal || !reduced)
    return finish({ sourceIdentities: identities })

  // Branch membership (RB-70-01/02): exact, declared, unique.
  const declared = strs(consumer.declaredSources)
  const declaredSet = new Set(declared)
  if (declaredSet.size !== declared.length)
    add('duplicate_declared_source', 'inconsistent', 'declaredSources')
  for (const id of declared)
    if (!byId.has(id)) add('unknown_declared_source', 'inconsistent', id)
  const branch = strs(removal.branch)
  const branchSet = new Set(branch)
  if (branchSet.size !== branch.length)
    add('duplicate_branch_source', 'inconsistent', 'branch')
  for (const id of branch)
    if (!declaredSet.has(id))
      add('branch_not_in_composition', 'inconsistent', id)
  if (removal.authorized === true)
    add('removal_permission_claimed', 'invalid', 'no permission')
  if (removal.replacementSource !== undefined &&
      removal.replacementSource !== null)
    add('replacement_selection_forbidden', 'invalid', 'replacement')
  if (removal.mutatesHistory === true)
    add('historical_rewriting', 'invalid', 'history immutable')
  if (removal.autoRepair === true || removal.autoPrune === true)
    add('automatic_repair_forbidden', 'invalid', 'no auto repair')

  const remaining = declared.filter(id => !branchSet.has(id))
  const remainingSet = new Set(remaining)

  // Closure recomputation from an exact membership (RB-70-05).
  const closureOf = memberSet => {
    const ceiling = new Map(); const inherited = {}
    for (const field of ['restrictions', 'qualifications', 'dissent']) {
      const m = new Map()
      for (const id of memberSet) {
        const local = multiset(byId.get(id)?.[field])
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
          ceiling.set(c.predicate,
            Math.max(ceiling.get(c.predicate) ?? -Infinity, c.strength))
    }
    return { ceiling, inherited, roots }
  }
  const original = closureOf(declaredSet)
  const reducedClosure = closureOf(remainingSet)

  // Necessity classification (RB-70-07/08): unique contribution
  // of each branch source against the remaining membership.
  const branchClassification = {}
  const consumerDeps = new Set()
  for (const c of arr(consumer.claims) ?? [])
    for (const ref of strs(c?.dependsOn)) consumerDeps.add(ref)
  for (const id of branchSet) {
    const s = byId.get(id)
    if (!s) { branchClassification[id] = 'unknown'; continue }
    let necessary = false
    for (const c of arr(s.claims) ?? []) {
      if (!isObj(c)) continue
      if (consumerDeps.has(id + ':' + c.id)) necessary = true
      if (typeof c.strength === 'number' &&
          (reducedClosure.ceiling.get(c.predicate) ?? -Infinity) <
            c.strength) necessary = true
    }
    for (const field of ['restrictions', 'qualifications', 'dissent'])
      for (const x of strs(s[field]))
        if (!reducedClosure.inherited[field].has(x)) necessary = true
    for (const f of BOUNDARY_FIELDS)
      if (isStr(s[f]) && ![...remainingSet]
          .some(r => byId.get(r)?.[f] === s[f])) necessary = true
    if (s.historical === true && ![...remainingSet]
        .some(r => byId.get(r)?.historical === true)) necessary = true
    branchClassification[id] = necessary ? 'necessary' : 'redundant'
  }
  const affectedClaims = []
  for (const c of arr(consumer.claims) ?? []) {
    if (!isObj(c)) continue
    const deps = strs(c.dependsOn)
    if (deps.some(ref => branchSet.has(ref.split(':')[0])) ||
        (typeof c.strength === 'number' &&
         (reducedClosure.ceiling.get(c.predicate) ?? -Infinity) <
           c.strength))
      affectedClaims.push(c.id ?? c.predicate)
  }

  // Indirect retention: remaining sources upstream-depending on
  // the removed branch keep its evidence alive (RB-70-16).
  for (const id of remainingSet)
    for (const up of strs(byId.get(id)?.upstreamDependencies))
      if (branchSet.has(up))
        add('indirect_dependency_retention', 'inconsistent',
          id + '->' + up)

  // Reduced consumer checked against reduced closure only.
  const claimOf = (chainId, claimId) =>
    (arr(byId.get(chainId)?.claims) ?? [])
      .find(c => isObj(c) && c.id === claimId)
  for (const c of arr(reduced.claims) ?? []) {
    if (!isObj(c) || !isStr(c.predicate) ||
        typeof c.strength !== 'number') {
      add('malformed_claim', 'invalid', 'reduced'); continue }
    const deps = strs(c.dependsOn)
    if (!deps.length)
      add('dependency_closure_incomplete', 'incomplete', c.predicate)
    for (const ref of deps) {
      const [chainId, claimId] = ref.split(':')
      if (branchSet.has(chainId)) {
        add('retained_dependent_claim', 'inconsistent', ref); continue }
      if (!remainingSet.has(chainId)) {
        add('undeclared_source_dependency', 'inconsistent', ref)
        continue }
      const target = claimOf(chainId, claimId)
      if (!target) add('dangling_dependency', 'inconsistent', ref)
      else if (target.predicate !== c.predicate)
        add('dependency_substitution', 'inconsistent', ref)
      else if (target.conditional === true && c.conditional !== true)
        add('conditional_to_unconditional', 'inconsistent', c.predicate)
    }
    if (!reducedClosure.ceiling.has(c.predicate))
      add('claim_not_in_reduced_closure', 'inconsistent', c.predicate)
    else if (c.strength > reducedClosure.ceiling.get(c.predicate))
      add('claim_amplification_after_removal', 'inconsistent',
        c.predicate)
  }
  // Unique restrictions of removed branch bound to retained
  // predicates must survive (RB-70-09/10).
  const reducedPredicates = new Set(
    (arr(reduced.claims) ?? []).filter(isObj).map(c => c.predicate))
  for (const id of branchSet)
    for (const c of arr(byId.get(id)?.claims) ?? [])
      if (isObj(c) && reducedPredicates.has(c.predicate) &&
          dropped(multiset(c.restrictions), reduced.restrictions).length)
        add('unique_restriction_loss', 'inconsistent',
          id + ':' + c.id)
  for (const field of ['restrictions', 'qualifications', 'dissent']) {
    const lost = dropped(reducedClosure.inherited[field],
      reduced[field])
    if (lost.length)
      add(field === 'restrictions' ? 'restriction_loss'
        : field === 'qualifications' ? 'qualification_weakening'
        : 'dissent_suppression', 'inconsistent', lost.join(','))
  }
  // Boundary-defining sources (RB-70-11..14).
  for (const f of BOUNDARY_FIELDS) {
    const remainingVals = new Set([...remainingSet]
      .map(id => byId.get(id)?.[f]).filter(isStr))
    if (remainingVals.size > 1)
      add('boundary_incompatible_after_removal', 'incompatible', f)
    else if (isStr(reduced[f]) && remainingVals.size === 1 &&
        !remainingVals.has(reduced[f]))
      add('boundary_source_removed', 'incompatible', f)
    else if (isStr(reduced[f]) && remainingVals.size === 0 &&
        branchSet.size && [...branchSet]
          .some(id => byId.get(id)?.[f] === reduced[f]))
      add('boundary_source_removed', 'incompatible', f)
  }
  const remainingHistorical = [...remainingSet]
    .some(id => byId.get(id)?.historical === true)
  const branchHistorical = [...branchSet]
    .some(id => byId.get(id)?.historical === true)
  if ((remainingHistorical || branchHistorical) &&
      reduced.claimsCurrent === true)
    add('historical_as_current', 'incompatible', 'claimsCurrent')
  if (branchHistorical && !remainingHistorical &&
      reduced.claimsCurrent !== true &&
      !strs(reduced.restrictions).some(x => x.startsWith('temporal:')) &&
      reducedPredicates.size)
    add('temporal_boundary_loss', 'inconsistent', 'temporal')

  // Identity change + equivalence (RB-70-18..20).
  const compositionIdentity = (memberIds, cons) =>
    digestDomain('composition', {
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
  const originalCompositionIdentity =
    compositionIdentity(declared, consumer)
  const reducedCompositionIdentity =
    compositionIdentity(remaining, reduced)
  if (branchSet.size &&
      reducedCompositionIdentity === originalCompositionIdentity)
    add('identity_unchanged_after_removal', 'inconsistent', 'identity')
  if (isStr(reduced.declaredIdentity)) {
    if (reduced.declaredIdentity === originalCompositionIdentity)
      add('original_identity_reused', 'inconsistent', 'declaredIdentity')
    else if (reduced.declaredIdentity !== reducedCompositionIdentity)
      add('reduced_identity_mismatch', 'inconsistent', 'declaredIdentity')
  }
  const closuresEqual =
    canonicalJson([...original.ceiling].sort()) ===
      canonicalJson([...reducedClosure.ceiling].sort()) &&
    ['restrictions', 'qualifications', 'dissent'].every(f =>
      canonicalJson([...original.inherited[f].keys()].sort()) ===
      canonicalJson([...reducedClosure.inherited[f].keys()].sort()))
  if (reduced.equivalenceClaim === true && !closuresEqual)
    add('equivalence_unproven', 'inconsistent', 'closures differ')
  if (reduced.interchangeableClaim === true)
    add('equivalence_not_interchangeability', 'inconsistent',
      'interchangeable')
  if (reduced.trustPromoted === true ||
      reduced.consensusClaim === true)
    add('trust_or_consensus_promotion', 'no_consensus', 'reduced')
  if (typeof reduced.claimedIndependentCount === 'number' &&
      reduced.claimedIndependentCount > reducedClosure.roots.size)
    add('independence_fabrication', 'non_independent',
      String(reduced.claimedIndependentCount))
  if (reduced.decision !== undefined && reduced.decision !== null)
    add('consumer_decision_claimed', 'invalid', 'decision null')

  // Producer summary recomputed, never trusted (RB-70-06).
  const summary = isObj(removal.producerSummary)
    ? removal.producerSummary : null
  if (summary) {
    const recomputed = {
      affectedClaims: [...affectedClaims].sort(),
      necessaryBranch: Object.entries(branchClassification)
        .filter(([, v]) => v === 'necessary').map(([k]) => k).sort(),
      remainingCount: remainingSet.size,
      closuresEqual,
      reducedCompositionIdentity }
    for (const [k, v] of Object.entries(recomputed))
      if (summary[k] !== undefined &&
          canonicalJson(summary[k]) !== canonicalJson(v))
        add('producer_summary_mismatch', 'inconsistent', k)
  }
  return finish({ sourceIdentities: identities,
    originalCompositionIdentity, reducedCompositionIdentity,
    branchClassification,
    affectedClaims: [...affectedClaims].sort(),
    remainingMembership: [...remainingSet].sort(),
    removedMembership: [...branchSet].sort() })
}
