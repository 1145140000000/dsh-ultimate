// Round 64 independent verifier (RB-64-23): raw reconstruction
// with zero production imports. Own canonicalization, identity
// derivation, graph traversal, overlap, independence and
// counterfactual derivation; production verdicts are never
// accepted as evidence -- disagreement fails verification.
import { createHash } from 'node:crypto'

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const dig = (d, v) => createHash('sha256')
  .update('DSH-DEPENDENCY-CLOSURE-V1:' + d + '\0' + canon(v))
  .digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= 100000
const arr = v => Array.isArray(v) && v.length <= 10000 ? v : null
const KINDS = ['source', 'evidence', 'contributor', 'projection',
  'replay', 'reconstruction', 'composite', 'counterfactual']
const DERIVED = ['projection', 'composite', 'counterfactual']

export function verifyDependencyClosureReport(input, report) {
  const problems = []
  if (!isObj(input) || !isObj(report))
    return { verified: false, problems: ['malformed'],
      authority: { authorizes: false } }
  const policy = isObj(input.policy) ? input.policy : {}
  const claim = isObj(input.claim) ? input.claim : {}
  const flags = new Set()
  const TOP = new Set(['schemaVersion', 'policy', 'nodes', 'edges',
    'contributors', 'population', 'claim', 'counterfactual',
    'authority'])
  for (const k of Object.keys(input))
    if (!TOP.has(k)) flags.add('INVALID_DEPENDENCY')
  if (input.schemaVersion !== 'dsh-dependency-closure/1')
    flags.add('UNRESOLVED_DEPENDENCY')
  const authForged = o => isObj(o?.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (authForged(input)) flags.add('INVALID_DEPENDENCY')
  const rawNodes = arr(input.nodes)
  if (!rawNodes || rawNodes.length === 0) {
    flags.add('UNRESOLVED_DEPENDENCY')
    return compare(report, 'UNRESOLVED_DEPENDENCY', null, null,
      null, problems)
  }
  const originId = o => isObj(o) ? dig('origin', {
    domain: o.domain ?? null, subject: o.subject ?? null,
    assertionId: o.assertionId ?? null }) : null
  const nodeId = n => dig('node', { kind: n?.kind ?? null,
    origin: originId(n?.origin),
    producerId: n?.producerId ?? null,
    generationId: n?.generationId ?? null,
    boundaryId: n?.boundaryId ?? null,
    assertionId: n?.assertionId ?? null,
    temporalClass: n?.temporalClass ?? null,
    dependsOn: [...(arr(n?.dependsOn) ?? [])].sort() })
  const nodes = new Map()
  for (const node of rawNodes) {
    if (!isObj(node) || !isStr(node.id)) {
      flags.add('UNRESOLVED_DEPENDENCY'); continue
    }
    if (!KINDS.includes(node.kind)) flags.add('UNRESOLVED_DEPENDENCY')
    if (authForged(node)) flags.add('INVALID_DEPENDENCY')
    const identity = nodeId(node)
    const declared = isObj(node.declared) ? node.declared : {}
    if (declared.digest !== undefined && declared.digest !== identity)
      flags.add('IDENTITY_COLLISION')
    if (nodes.has(node.id)) {
      if (nodes.get(node.id).identity !== identity)
        flags.add('IDENTITY_COLLISION')
      continue
    }
    nodes.set(node.id, { node, identity })
  }
  const edgeState = new Map()
  for (const e of arr(input.edges) ?? []) {
    if (!isObj(e) || !isStr(e.from) || !isStr(e.to)) {
      flags.add('UNRESOLVED_DEPENDENCY'); continue
    }
    const key = e.from + '\0' + e.to
    const present = e.present !== false
    if (edgeState.has(key) && edgeState.get(key) !== present)
      flags.add('INVALID_DEPENDENCY')
    edgeState.set(key, present)
  }
  const depsOf = id => {
    const deps = new Set(arr(nodes.get(id)?.node.dependsOn) ?? [])
    for (const [key, present] of edgeState) {
      const [from, to] = key.split('\0')
      if (from === id) { if (present) deps.add(to); else deps.delete(to) }
    }
    return [...deps].sort()
  }
  // Recursive closure with explicit path set (independent of the
  // production iterative traversal).
  function closureOf(start) {
    const visited = new Set(), missing = new Set(),
      unresolved = new Set()
    let cycle = false
    const walk = (id, path) => {
      if (path.includes(id)) { cycle = true; return }
      if (visited.has(id)) return
      const entry = nodes.get(id)
      if (!entry) { missing.add(id); return }
      visited.add(id)
      const node = entry.node
      if (!Array.isArray(node.dependsOn) && node.kind !== 'source')
        unresolved.add(id)
      if ((arr(node.unresolvedDependencies) ?? []).length > 0)
        unresolved.add(id)
      if (node.kind === 'source' && !isObj(node.origin))
        unresolved.add(id)
      for (const dep of depsOf(id)) walk(dep, [...path, id])
    }
    walk(start, [])
    return { ids: [...visited].sort(), missing: [...missing].sort(),
      unresolvedCount: unresolved.size, cycle }
  }
  const compatB = new Set((arr(policy.compatibleBoundaries) ?? [])
    .filter(p => Array.isArray(p) && p.length === 2)
    .map(p => p[0] + '\0' + p[1]))
  const contributorIds = [...new Set(
    (arr(input.contributors) ?? []).filter(isStr))]
  const pop = isObj(input.population) ? input.population : {}
  const required = arr(pop.requiredContributorIds) ?? []
  const excludedIds = new Set()
  for (const e of arr(pop.excluded) ?? []) {
    if (!isObj(e) || !isStr(e.id) || !isStr(e.reason) ||
        !isStr(e.provenanceId)) flags.add('INCOMPLETE_PROVENANCE')
    else excludedIds.add(e.id)
  }
  const missingContributors = required.filter(id =>
    !contributorIds.includes(id) && !excludedIds.has(id))
  if (missingContributors.length > 0)
    flags.add('INCOMPLETE_PROVENANCE')
  if (contributorIds.length === 0) flags.add('UNRESOLVED_DEPENDENCY')
  const contribs = []
  for (const id of contributorIds) {
    const entry = nodes.get(id)
    if (!entry) {
      flags.add('INCOMPLETE_PROVENANCE')
      contribs.push({ id, closure: [], origins: [],
        established: false, producerId: null })
      continue
    }
    const node = entry.node
    if (DERIVED.includes(node.kind)) flags.add('INVALID_DEPENDENCY')
    if (claim.current === true &&
        (node.temporalClass === 'historical' ||
         node.temporalClass === 'superseded'))
      flags.add('TEMPORAL_CONFLICT')
    const closure = closureOf(id)
    if (closure.cycle) flags.add('INVALID_DEPENDENCY')
    if (closure.missing.length > 0) flags.add('INCOMPLETE_PROVENANCE')
    let boundaryBad = false
    for (const cid of closure.ids) {
      const cn = nodes.get(cid).node
      if (isStr(node.boundaryId) && isStr(cn.boundaryId) &&
          cn.boundaryId !== node.boundaryId &&
          !compatB.has(cn.boundaryId + '\0' + node.boundaryId)) {
        boundaryBad = true
        flags.add(policy.boundaryRelationsComplete === true
          ? 'INVALID_DEPENDENCY' : 'UNRESOLVED_DEPENDENCY')
      }
    }
    const origins = [...new Set(closure.ids
      .map(cid => nodes.get(cid).node)
      .filter(n => n.kind === 'source' && isObj(n.origin))
      .map(n => originId(n.origin)))].sort()
    const established = !closure.cycle &&
      closure.missing.length === 0 && closure.unresolvedCount === 0 &&
      !boundaryBad && origins.length > 0 &&
      !DERIVED.includes(node.kind)
    contribs.push({ id, closure: closure.ids, origins,
      established, producerId: node.producerId ?? null })
  }
  const overlapPairs = []
  for (let i = 0; i < contribs.length; i++)
    for (let j = i + 1; j < contribs.length; j++) {
      const a = contribs[i], b = contribs[j]
      const sharedNodes = a.closure.filter(x => b.closure.includes(x))
      const sharedOrigins = a.origins.filter(x => b.origins.includes(x))
      if (sharedNodes.length > 0 || sharedOrigins.length > 0)
        overlapPairs.push({ a: a.id, b: b.id, sharedNodes,
          sharedOrigins })
    }
  const allOrigins = [...new Set(contribs.flatMap(c => c.origins))].sort()
  const est = contribs.filter(c => c.established)
  const groupsOf = list => {
    const seen = new Set(); let groups = 0
    for (const c of list) {
      if (seen.has(c.id)) continue
      groups++
      const queue = [c.id]; seen.add(c.id)
      while (queue.length > 0) {
        const cur = queue.pop()
        for (const p of overlapPairs) {
          const other = p.a === cur ? p.b : p.b === cur ? p.a : null
          if (other && list.some(x => x.id === other) &&
              !seen.has(other)) { seen.add(other); queue.push(other) }
        }
      }
    }
    return groups
  }
  const independentGroups = groupsOf(est)
  const counts = {
    contributorCount: contribs.length,
    distinctNodeCount: nodes.size,
    distinctProducerCount: new Set(contribs
      .map(c => c.producerId).filter(isStr)).size,
    establishedSourceOriginCount: allOrigins.length,
    independentSourceGroupCount: independentGroups,
    unresolvedContributorCount: contribs.length - est.length,
    establishedContributorCount: est.length }
  const boundaryComplete = policy.boundaryComplete === true
  let classification
  if (flags.has('IDENTITY_COLLISION'))
    classification = 'IDENTITY_COLLISION'
  else if (flags.has('INVALID_DEPENDENCY'))
    classification = 'INVALID_DEPENDENCY'
  else if (flags.has('TEMPORAL_CONFLICT'))
    classification = 'TEMPORAL_CONFLICT'
  else if (flags.has('INCOMPLETE_PROVENANCE'))
    classification = 'INCOMPLETE_PROVENANCE'
  else if (contribs.length >= 1 && allOrigins.length === 1 &&
      est.length === contribs.length)
    classification = 'SINGLE_SOURCE'
  else if (overlapPairs.length > 0 && est.length === contribs.length)
    classification = 'OVERLAPPING_ESTABLISHED'
  else if (est.length > 0 && est.length < contribs.length)
    classification = 'MIXED_ESTABLISHED_UNRESOLVED'
  else if (contribs.length >= 2 && boundaryComplete &&
      est.length === contribs.length && overlapPairs.length === 0 &&
      allOrigins.length >= 2)
    classification = 'INDEPENDENT_ESTABLISHED'
  else if (contribs.length === 1 && est.length === 1)
    classification = 'SINGLE_SOURCE'
  else classification = 'UNRESOLVED_DEPENDENCY'
  const graphIdentity = dig('graph', {
    nodes: [...nodes.values()].map(e => e.identity).sort(),
    edges: [...edgeState.entries()].sort(),
    contributors: [...contributorIds].sort(),
    policyId: policy.policyId ?? null, boundaryComplete })
  // Counterfactual re-derivation.
  let cfExpected = null
  const cf = isObj(input.counterfactual) ? input.counterfactual : null
  if (cf) {
    const { type, targetId } = cf
    if (!['contributor', 'ancestor', 'subtree'].includes(type) ||
        !isStr(targetId) || !nodes.has(targetId)) {
      cfExpected = { removedIds: [], affectedContributorIds: [],
        scenarioIdentity: null, monotonic: false }
    } else {
      const children = new Map()
      for (const id of nodes.keys())
        for (const dep of depsOf(id)) {
          if (!children.has(dep)) children.set(dep, [])
          children.get(dep).push(id)
        }
      const descendants = new Set(); const queue = [targetId]
      while (queue.length > 0) {
        const cur = queue.pop()
        for (const child of children.get(cur) ?? [])
          if (!descendants.has(child)) {
            descendants.add(child); queue.push(child)
          }
      }
      const removedIds = type === 'subtree'
        ? [targetId, ...descendants].sort() : [targetId]
      const removed = new Set(removedIds)
      const affected = contribs.filter(c => removed.has(c.id) ||
        c.closure.some(x => removed.has(x))).map(c => c.id)
      const surviving = contribs.filter(c => !affected.includes(c.id))
      const survEst = surviving.filter(c => c.established)
      const survivingOrigins = [...new Set(
        survEst.flatMap(c => c.origins))].sort()
      const scenario = {
        establishedContributorCount: survEst.length,
        establishedSourceOriginCount: survivingOrigins.length,
        independentSourceGroupCount: groupsOf(survEst),
        completeness: survEst.length,
        consensusSupport: groupsOf(survEst),
        permissibility: survivingOrigins.length }
      const monotonic =
        scenario.completeness <= counts.establishedContributorCount &&
        scenario.consensusSupport <= independentGroups &&
        scenario.permissibility <= allOrigins.length &&
        scenario.independentSourceGroupCount <= independentGroups
      const scenarioIdentity = dig('counterfactual', {
        graphIdentity, type, targetId,
        removedIds: [...removedIds].sort(),
        affectedContributorIds: [...affected].sort(),
        parameters: cf.parameters ?? null })
      if (cf.claimedScenarioId !== undefined &&
          cf.claimedScenarioId !== scenarioIdentity)
        classification = 'IDENTITY_COLLISION'
      cfExpected = { removedIds: [...removedIds].sort(),
        affectedContributorIds: [...affected].sort(),
        survivingContributorIds: surviving.map(c => c.id).sort(),
        scenario, monotonic, scenarioIdentity }
    }
  }
  return compare(report, classification, counts, graphIdentity,
    cfExpected, problems, overlapPairs)
}

function compare(report, classification, counts, graphIdentity,
    cfExpected, problems, overlapPairs = []) {
  if (report.verdict !== classification)
    problems.push('verdict:' + report.verdict + '!=' + classification)
  if (report.classification !== classification)
    problems.push('classification_mismatch')
  if (canon(report.counts ?? null) !== canon(counts ?? null))
    problems.push('counts_mismatch')
  if ((report.graphIdentity ?? null) !== (graphIdentity ?? null))
    problems.push('graph_identity_mismatch')
  if (canon(report.overlapPairs ?? null) !== canon(overlapPairs))
    problems.push('overlap_mismatch')
  if (cfExpected === null) {
    if (report.counterfactual !== null &&
        report.counterfactual !== undefined)
      problems.push('counterfactual_unexpected')
  } else {
    const cf = report.counterfactual
    if (!isObj(cf)) problems.push('counterfactual_missing')
    else {
      if (canon(cf.removedIds ?? null) !==
          canon(cfExpected.removedIds))
        problems.push('counterfactual_removed_mismatch')
      if (canon(cf.affectedContributorIds ?? null) !==
          canon(cfExpected.affectedContributorIds))
        problems.push('counterfactual_affected_mismatch')
      if ((cf.scenarioIdentity ?? null) !==
          (cfExpected.scenarioIdentity ?? null))
        problems.push('counterfactual_identity_mismatch')
      if (cf.monotonic !== cfExpected.monotonic)
        problems.push('counterfactual_monotonic_mismatch')
      if (cfExpected.scenario &&
          canon(cf.scenario ?? null) !== canon(cfExpected.scenario))
        problems.push('counterfactual_scenario_mismatch')
    }
  }
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority_not_all_false')
  return { verified: problems.length === 0, problems,
    expectedVerdict: classification, graphIdentity,
    authority: { authorizes: false } }
}
