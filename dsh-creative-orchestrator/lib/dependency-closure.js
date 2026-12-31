// Round 64 (GPT backend review RB-64-01..24): cross-generation
// evidence dependency closure and counterfactual removal
// integrity. Core ruling: dependency multiplicity must never be
// transformed into apparent evidentiary independence -- absence of
// a discovered dependency is not proof of independence. Closure,
// shared ancestors, source origins, counts, independence and
// counterfactual effects are independently reconstructed from raw
// dependency records; producer declarations are untrusted.
// Counterfactual removal is analytical only: historical records
// and identities are never mutated, and removal never improves
// completeness, independence, consensus or permissibility. Pure
// deterministic: no fs, no network, no clocks, no randomness, no
// input mutation. Evidence-only: authority flags structurally
// false, tool count unchanged (277).
import { createHash } from 'node:crypto'

export const DEPENDENCY_CLOSURE_VERSION =
  'dsh-dependency-closure/1'
export const CANONICALIZATION_VERSION = 'dsh-canonical-json/1'
export const VERDICTS = Object.freeze([
  'INDEPENDENT_ESTABLISHED', 'OVERLAPPING_ESTABLISHED',
  'SINGLE_SOURCE', 'UNRESOLVED_DEPENDENCY',
  'INCOMPLETE_PROVENANCE', 'INVALID_DEPENDENCY',
  'MIXED_ESTABLISHED_UNRESOLVED', 'IDENTITY_COLLISION',
  'TEMPORAL_CONFLICT'])
export const NODE_KINDS = Object.freeze([
  'source', 'evidence', 'contributor', 'projection', 'replay',
  'reconstruction', 'composite', 'counterfactual'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })
const TOP_FIELDS = new Set(['schemaVersion', 'policy', 'nodes',
  'edges', 'contributors', 'population', 'claim',
  'counterfactual', 'authority'])
const DERIVED_KINDS = new Set(['projection', 'composite',
  'counterfactual'])

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestDomain = (domain, v) => createHash('sha256')
  .update('DSH-DEPENDENCY-CLOSURE-V1:' + domain + '\0' +
    canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forgedAuthority = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

// RB-64-05/06/16: source-origin identity is derived from the
// origin tuple, never from producer/generation/record labels, so
// aliases and replays of one origin collapse to one identity.
export const originIdentityOf = origin => isObj(origin)
  ? digestDomain('origin', {
      domain: origin.domain ?? null,
      subject: origin.subject ?? null,
      assertionId: origin.assertionId ?? null })
  : null
export const nodeIdentityOf = node => digestDomain('node', {
  kind: node?.kind ?? null,
  origin: originIdentityOf(node?.origin),
  producerId: node?.producerId ?? null,
  generationId: node?.generationId ?? null,
  boundaryId: node?.boundaryId ?? null,
  assertionId: node?.assertionId ?? null,
  temporalClass: node?.temporalClass ?? null,
  dependsOn: [...(arr(node?.dependsOn) ?? [])].sort() })

export function evaluateDependencyClosure(input) {
  const findings = []
  const add = (code, verdict, detail) =>
    findings.push({ code, verdict, detail })
  if (!isObj(input)) {
    add('malformed_input', 'UNRESOLVED_DEPENDENCY', 'input not object')
    return finish(findings, null)
  }
  for (const k of Object.keys(input))
    if (!TOP_FIELDS.has(k))
      add('unknown_top_field', 'INVALID_DEPENDENCY', k)
  if (input.schemaVersion !== DEPENDENCY_CLOSURE_VERSION)
    add('schema_version_mismatch', 'UNRESOLVED_DEPENDENCY',
      String(input.schemaVersion ?? null))
  if (forgedAuthority(input))
    add('authority_forged', 'INVALID_DEPENDENCY', 'input')
  const policy = isObj(input.policy) ? input.policy : {}
  const claim = isObj(input.claim) ? input.claim : {}
  const rawNodes = arr(input.nodes)
  if (!rawNodes || rawNodes.length === 0) {
    add('no_nodes', 'UNRESOLVED_DEPENDENCY', 'nodes missing/empty')
    return finish(findings, null)
  }
  const compatBoundaries = new Set(
    (arr(policy.compatibleBoundaries) ?? [])
      .filter(p => Array.isArray(p) && p.length === 2)
      .map(p => p[0] + '\0' + p[1]))

  // RB-64-15/16: node population reconstruction; duplicate ids
  // with conflicting dimensions collide, identical duplicates are
  // duplicate representations (never double-counted).
  const nodes = new Map()
  for (const [idx, node] of rawNodes.entries()) {
    if (!isObj(node) || !isStr(node.id)) {
      add('node_malformed', 'UNRESOLVED_DEPENDENCY', String(idx))
      continue
    }
    if (!NODE_KINDS.includes(node.kind))
      add('node_kind_unknown', 'UNRESOLVED_DEPENDENCY', node.id)
    if (forgedAuthority(node))
      add('authority_forged', 'INVALID_DEPENDENCY', node.id)
    const identity = nodeIdentityOf(node)
    const declared = isObj(node.declared) ? node.declared : {}
    if (declared.digest !== undefined && declared.digest !== identity)
      add('node_digest_forged', 'IDENTITY_COLLISION', node.id)
    if (nodes.has(node.id)) {
      if (nodes.get(node.id).identity !== identity)
        add('node_identity_collision', 'IDENTITY_COLLISION', node.id)
      else add('duplicate_node_representation',
        'OVERLAPPING_ESTABLISHED', node.id)
      continue
    }
    nodes.set(node.id, { node, identity })
  }
  // RB-64-15: explicit edge declarations; duplicates canonicalize,
  // conflicting declarations fail closed.
  const edgeState = new Map()
  for (const e of arr(input.edges) ?? []) {
    if (!isObj(e) || !isStr(e.from) || !isStr(e.to)) {
      add('edge_malformed', 'UNRESOLVED_DEPENDENCY',
        canonicalJson(e ?? null)); continue
    }
    const key = e.from + '\0' + e.to
    const present = e.present !== false
    if (edgeState.has(key) && edgeState.get(key) !== present)
      add('conflicting_edge_declaration', 'INVALID_DEPENDENCY', key)
    edgeState.set(key, present)
  }
  const depsOf = id => {
    const node = nodes.get(id)?.node
    const declaredDeps = arr(node?.dependsOn)
    const deps = new Set(declaredDeps ?? [])
    for (const [key, present] of edgeState) {
      const [from, to] = key.split('\0')
      if (from === id) { if (present) deps.add(to); else deps.delete(to) }
    }
    return [...deps].sort()
  }

  // RB-64-01/02/04/12/14: transitive closure reconstruction with
  // cycle, missing-target and unresolved preservation.
  function closureOf(startId) {
    const visited = new Set()
    const missing = new Set()
    const unresolved = new Set()
    let cycle = false
    const stack = [[startId, new Set()]]
    while (stack.length > 0) {
      const [id, path] = stack.pop()
      if (path.has(id)) { cycle = true; continue }
      if (visited.has(id)) continue
      const entry = nodes.get(id)
      if (!entry) { missing.add(id); continue }
      visited.add(id)
      const node = entry.node
      if (!Array.isArray(node.dependsOn) && node.kind !== 'source')
        unresolved.add(id + ':dependsOn')
      for (const u of arr(node.unresolvedDependencies) ?? [])
        unresolved.add(id + ':' + String(u))
      if (node.kind === 'source' && !isObj(node.origin))
        unresolved.add(id + ':origin')
      const nextPath = new Set(path); nextPath.add(id)
      for (const dep of depsOf(id)) {
        if (dep === id) cycle = true
        stack.push([dep, nextPath])
      }
    }
    return { ids: [...visited].sort(), missing: [...missing].sort(),
      unresolved: [...unresolved].sort(), cycle }
  }
  const originsOf = ids => {
    const origins = new Set()
    for (const id of ids) {
      const node = nodes.get(id)?.node
      if (node?.kind === 'source' && isObj(node.origin))
        origins.add(originIdentityOf(node.origin))
    }
    return [...origins].sort()
  }

  // RB-64-18: contributor population reconstruction.
  const contributorIds = [...new Set(
    (arr(input.contributors) ?? []).filter(isStr))]
  const pop = isObj(input.population) ? input.population : {}
  const required = arr(pop.requiredContributorIds) ?? []
  const excludedIds = new Set()
  for (const e of arr(pop.excluded) ?? []) {
    if (!isObj(e) || !isStr(e.id) || !isStr(e.reason) ||
        !isStr(e.provenanceId))
      add('exclusion_unprovenanced', 'INCOMPLETE_PROVENANCE',
        canonicalJson(e ?? null))
    else excludedIds.add(e.id)
  }
  const missingContributors = required.filter(id =>
    !contributorIds.includes(id) && !excludedIds.has(id))
  if (missingContributors.length > 0)
    add('missing_contributors', 'INCOMPLETE_PROVENANCE',
      missingContributors.join(','))
  if (claim.completePopulation === true &&
      missingContributors.length > 0)
    add('favorable_subset_presented_complete',
      'INCOMPLETE_PROVENANCE', 'claimed')
  if (contributorIds.length === 0)
    add('no_contributors', 'UNRESOLVED_DEPENDENCY', 'empty')

  const contributors = []
  for (const id of contributorIds) {
    const entry = nodes.get(id)
    if (!entry) {
      add('contributor_missing_node', 'INCOMPLETE_PROVENANCE', id)
      contributors.push({ id, closure: [], origins: [],
        established: false, missing: [id], unresolved: [],
        cycle: false })
      continue
    }
    const node = entry.node
    // RB-64-06/20: derived layers and counterfactual output are
    // never original source evidence.
    if (DERIVED_KINDS.has(node.kind))
      add('derived_representation_as_source', 'INVALID_DEPENDENCY',
        id + ':' + node.kind)
    if (claim.current === true &&
        (node.temporalClass === 'historical' ||
         node.temporalClass === 'superseded'))
      add('historical_as_current', 'TEMPORAL_CONFLICT', id)
    const closure = closureOf(id)
    if (closure.cycle)
      add('dependency_cycle', 'INVALID_DEPENDENCY', id)
    if (closure.missing.length > 0)
      add('missing_ancestor', 'INCOMPLETE_PROVENANCE',
        id + ':' + closure.missing.join(','))
    // RB-64-21: boundary compatibility inside the closure.
    let boundaryUnresolved = false
    for (const cid of closure.ids) {
      const cn = nodes.get(cid).node
      if (isStr(node.boundaryId) && isStr(cn.boundaryId) &&
          cn.boundaryId !== node.boundaryId &&
          !compatBoundaries.has(cn.boundaryId + '\0' + node.boundaryId)) {
        boundaryUnresolved = true
        add(policy.boundaryRelationsComplete === true
            ? 'boundary_incompatible' : 'boundary_compatibility_unknown',
          policy.boundaryRelationsComplete === true
            ? 'INVALID_DEPENDENCY' : 'UNRESOLVED_DEPENDENCY',
          id + ':' + cid)
      }
    }
    const origins = originsOf(closure.ids)
    const established = !closure.cycle &&
      closure.missing.length === 0 &&
      closure.unresolved.length === 0 && !boundaryUnresolved &&
      origins.length > 0 && !DERIVED_KINDS.has(node.kind)
    // RB-64-01: producer closure/count declarations recomputed.
    const declared = isObj(node.declared) ? node.declared : {}
    if (declared.closure !== undefined &&
        canonicalJson([...(arr(declared.closure) ?? [])].sort()) !==
          canonicalJson(closure.ids))
      add('declared_closure_rejected', 'UNRESOLVED_DEPENDENCY', id)
    if (declared.ancestorCount !== undefined &&
        declared.ancestorCount !== closure.ids.length - 1)
      add('declared_ancestor_count_rejected',
        'UNRESOLVED_DEPENDENCY', id)
    if (declared.independent === true && !established)
      add('declared_independence_rejected',
        'UNRESOLVED_DEPENDENCY', id)
    contributors.push({ id, closure: closure.ids, origins,
      established, missing: closure.missing,
      unresolved: closure.unresolved, cycle: closure.cycle,
      producerId: node.producerId ?? null,
      kind: node.kind })
  }

  // RB-64-02/03/04/07/13/17: overlap, counts, classification.
  const overlapPairs = []
  for (let i = 0; i < contributors.length; i++)
    for (let j = i + 1; j < contributors.length; j++) {
      const a = contributors[i], b = contributors[j]
      const sharedNodes = a.closure.filter(x => b.closure.includes(x))
      const sharedOrigins = a.origins.filter(x => b.origins.includes(x))
      if (sharedNodes.length > 0 || sharedOrigins.length > 0)
        overlapPairs.push({ a: a.id, b: b.id, sharedNodes,
          sharedOrigins })
    }
  if (overlapPairs.length > 0)
    add('shared_ancestry_detected', 'OVERLAPPING_ESTABLISHED',
      overlapPairs.map(p => p.a + '~' + p.b).join(','))
  const allOrigins = [...new Set(
    contributors.flatMap(c => c.origins))].sort()
  const establishedContributors =
    contributors.filter(c => c.established)
  // Independent groups: union-find over established contributors
  // sharing closure nodes or origins.
  const parent = new Map(establishedContributors.map(c => [c.id, c.id]))
  const find = x => parent.get(x) === x ? x
    : (parent.set(x, find(parent.get(x))), parent.get(x))
  for (const p of overlapPairs)
    if (parent.has(p.a) && parent.has(p.b))
      parent.set(find(p.a), find(p.b))
  const independentGroups = new Set(
    establishedContributors.map(c => find(c.id))).size
  const counts = {
    contributorCount: contributors.length,
    distinctNodeCount: nodes.size,
    distinctProducerCount: new Set(contributors
      .map(c => c.producerId).filter(isStr)).size,
    establishedSourceOriginCount: allOrigins.length,
    independentSourceGroupCount: independentGroups,
    unresolvedContributorCount:
      contributors.filter(c => !c.established).length,
    establishedContributorCount: establishedContributors.length }
  const boundaryComplete = policy.boundaryComplete === true
  if (!boundaryComplete && contributors.length > 0)
    add('boundary_incomplete', 'UNRESOLVED_DEPENDENCY',
      'independence cannot be established by omission')
  let classification
  const has = v => findings.some(f => f.verdict === v)
  if (has('IDENTITY_COLLISION')) classification = 'IDENTITY_COLLISION'
  else if (has('INVALID_DEPENDENCY'))
    classification = 'INVALID_DEPENDENCY'
  else if (has('TEMPORAL_CONFLICT'))
    classification = 'TEMPORAL_CONFLICT'
  else if (has('INCOMPLETE_PROVENANCE'))
    classification = 'INCOMPLETE_PROVENANCE'
  else if (contributors.length >= 1 && allOrigins.length === 1 &&
      establishedContributors.length === contributors.length)
    classification = 'SINGLE_SOURCE'
  else if (overlapPairs.length > 0 &&
      establishedContributors.length === contributors.length)
    classification = 'OVERLAPPING_ESTABLISHED'
  else if (establishedContributors.length > 0 &&
      establishedContributors.length < contributors.length)
    classification = 'MIXED_ESTABLISHED_UNRESOLVED'
  else if (contributors.length >= 2 && boundaryComplete &&
      establishedContributors.length === contributors.length &&
      overlapPairs.length === 0 && allOrigins.length >= 2)
    classification = 'INDEPENDENT_ESTABLISHED'
  else if (contributors.length === 1 &&
      establishedContributors.length === 1)
    classification = 'SINGLE_SOURCE'
  else classification = 'UNRESOLVED_DEPENDENCY'
  // RB-64-03/17/22: producer independence/corroboration claims
  // are recomputed; favorable interpretation never selected.
  if (claim.independentSourceCount !== undefined &&
      claim.independentSourceCount !== independentGroups)
    add('declared_independent_count_rejected', classification,
      String(claim.independentSourceCount))
  if ((claim.corroborated === true || claim.independent === true) &&
      classification !== 'INDEPENDENT_ESTABLISHED')
    add('corroboration_not_established', classification, 'claimed')
  if (claim.sourceCount !== undefined &&
      claim.sourceCount !== allOrigins.length)
    add('declared_source_count_rejected', classification,
      String(claim.sourceCount))

  const graphIdentity = digestDomain('graph', {
    nodes: [...nodes.values()].map(e => e.identity).sort(),
    edges: [...edgeState.entries()].sort(),
    contributors: [...contributorIds].sort(),
    policyId: policy.policyId ?? null,
    boundaryComplete })

  // RB-64-08..11/19/20: counterfactual removal, analytical only.
  let counterfactual = null
  const cf = isObj(input.counterfactual) ? input.counterfactual : null
  if (cf) {
    const type = cf.type
    const targetId = cf.targetId
    if (!['contributor', 'ancestor', 'subtree'].includes(type) ||
        !isStr(targetId) || !nodes.has(targetId)) {
      add('counterfactual_target_unresolved',
        'UNRESOLVED_DEPENDENCY', String(targetId ?? null))
      counterfactual = { type: type ?? null, targetId: targetId ?? null,
        removedIds: [], affectedContributorIds: [],
        survivingContributorIds: contributorIds,
        scenarioIdentity: null, monotonic: false }
    } else {
      // Descendants via reverse edges over the full graph.
      const children = new Map()
      for (const id of nodes.keys())
        for (const dep of depsOf(id)) {
          if (!children.has(dep)) children.set(dep, [])
          children.get(dep).push(id)
        }
      const descendants = new Set()
      const queue = [targetId]
      while (queue.length > 0) {
        const cur = queue.pop()
        for (const child of children.get(cur) ?? [])
          if (!descendants.has(child)) {
            descendants.add(child); queue.push(child)
          }
      }
      let removedIds
      if (type === 'contributor') removedIds = [targetId]
      else if (type === 'ancestor') removedIds = [targetId]
      else removedIds = [targetId, ...descendants].sort()
      const removed = new Set(removedIds)
      const affected = contributors.filter(c =>
        removed.has(c.id) ||
        c.closure.some(x => removed.has(x))).map(c => c.id)
      const surviving = contributors.filter(c =>
        !affected.includes(c.id))
      // Recompute scenario support from surviving contributors
      // only; affected descendants retain no unsupported source.
      const survivingOrigins = [...new Set(
        surviving.filter(c => c.established)
          .flatMap(c => c.origins))].sort()
      const survEst = surviving.filter(c => c.established)
      const sParent = new Map(survEst.map(c => [c.id, c.id]))
      const sFind = x => sParent.get(x) === x ? x
        : (sParent.set(x, sFind(sParent.get(x))), sParent.get(x))
      for (const p of overlapPairs)
        if (sParent.has(p.a) && sParent.has(p.b))
          sParent.set(sFind(p.a), sFind(p.b))
      const scenarioGroups =
        new Set(survEst.map(c => sFind(c.id))).size
      const scenario = {
        establishedContributorCount: survEst.length,
        establishedSourceOriginCount: survivingOrigins.length,
        independentSourceGroupCount: scenarioGroups,
        completeness: survEst.length,
        consensusSupport: scenarioGroups,
        permissibility: survivingOrigins.length }
      const original = {
        completeness: counts.establishedContributorCount,
        consensusSupport: independentGroups,
        permissibility: allOrigins.length,
        independentSourceGroupCount: independentGroups }
      const monotonic =
        scenario.completeness <= original.completeness &&
        scenario.consensusSupport <= original.consensusSupport &&
        scenario.permissibility <= original.permissibility &&
        scenario.independentSourceGroupCount <=
          original.independentSourceGroupCount
      if (!monotonic)
        add('removal_monotonicity_violated', 'INVALID_DEPENDENCY',
          type + ':' + targetId)
      if (cf.declaredRemovalIds !== undefined &&
          canonicalJson([...(arr(cf.declaredRemovalIds) ?? [])].sort()) !==
            canonicalJson([...removedIds].sort()))
        add('declared_removal_scope_rejected',
          'UNRESOLVED_DEPENDENCY', type + ':' + targetId)
      if (cf.claimedIndependentSourceCount !== undefined &&
          cf.claimedIndependentSourceCount !==
            scenario.independentSourceGroupCount)
        add('counterfactual_count_rejected', classification,
          String(cf.claimedIndependentSourceCount))
      const scenarioIdentity = digestDomain('counterfactual', {
        graphIdentity, type, targetId,
        removedIds: [...removedIds].sort(),
        affectedContributorIds: [...affected].sort(),
        parameters: cf.parameters ?? null })
      if (cf.claimedScenarioId !== undefined &&
          cf.claimedScenarioId !== scenarioIdentity)
        add('counterfactual_identity_collision',
          'IDENTITY_COLLISION', type + ':' + targetId)
      if (has('IDENTITY_COLLISION') &&
          classification !== 'IDENTITY_COLLISION')
        classification = 'IDENTITY_COLLISION'
      counterfactual = { type, targetId,
        removedIds: [...removedIds].sort(),
        affectedContributorIds: [...affected].sort(),
        survivingContributorIds: surviving.map(c => c.id).sort(),
        scenario, monotonic, scenarioIdentity,
        historicalGraphIdentity: graphIdentity }
    }
  }
  return finish(findings, { classification, counts, overlapPairs,
    contributors: contributors.map(c => ({ id: c.id,
      closure: c.closure, origins: c.origins,
      established: c.established })),
    graphIdentity, counterfactual,
    population: { required: required.length,
      observed: contributors.length,
      missing: missingContributors.length,
      excluded: excludedIds.size,
      unobserved: (arr(pop.unobservedIds) ?? []).length } })
}

function finish(findings, extra) {
  const classification = extra?.classification ??
    (findings.some(f => f.verdict === 'INVALID_DEPENDENCY')
      ? 'INVALID_DEPENDENCY' : 'UNRESOLVED_DEPENDENCY')
  return { schemaVersion: DEPENDENCY_CLOSURE_VERSION,
    verdict: classification, classification, findings,
    counts: extra?.counts ?? null,
    overlapPairs: extra?.overlapPairs ?? [],
    contributors: extra?.contributors ?? [],
    graphIdentity: extra?.graphIdentity ?? null,
    counterfactual: extra?.counterfactual ?? null,
    population: extra?.population ?? null,
    authority: authorityAllFalse() }
}
