// Round 55 independent verifier: does not import production
// semantic-evolution logic. Re-derives historical digest,
// profile/declaration substitution, retroactivity,
// interpretation append-only binding, dissent preservation,
// upgrade noninterference, vocabulary collapse, audit
// coverage and authority reachability from raw input.
import { createHash } from 'node:crypto'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const dig = v => createHash('sha256')
  .update('DSH-SEMANTIC-EVOLUTION-V1\0' + canon(v)).digest('hex')

export function verifyEvolution(input, verdict) {
  const problems = []
  const inp = isObj(input) ? input : {}
  const a = isObj(inp.artifact) ? inp.artifact : null
  const art = a ?? {}
  if (!a) problems.push('artifact_missing')
  const forgedAny = o => isObj(o) && isObj(o.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forgedAny(art)) problems.push('authority_forged')
  const committed = {
    artifactId: art.artifactId ?? null,
    generation: art.generation ?? null,
    semanticProfileId: art.semanticProfileId ?? null,
    semanticProfileVersion: art.semanticProfileVersion ?? null,
    canonicalizerId: art.canonicalizerId ?? null,
    canonicalizerVersion: art.canonicalizerVersion ?? null,
    digestAlgorithm: art.digestAlgorithm ?? null,
    interpretation: art.interpretation ?? null,
    qualifiers: art.qualifiers ?? null,
    nonClaims: art.nonClaims ?? null,
    dissent: art.dissent ?? null,
    history: art.history ?? null }
  if (a && art.artifactDigest !== dig(committed)) {
    problems.push('historical_digest_mismatch')
  }
  if (a && art.recanonicalizedDigest !== undefined &&
      art.recanonicalizedDigest !== art.artifactDigest) {
    problems.push('historical_digest_recanonicalized')
  }
  let parent = null
  if (Array.isArray(art.history) && art.history.length) {
    for (const s of art.history) {
      if (!isObj(s) || s.parent !== parent) {
        problems.push('transformation_history_broken'); break
      }
      if (s.semanticProfileId !== art.semanticProfileId ||
          s.semanticProfileVersion !== art.semanticProfileVersion) {
        problems.push('transformation_history_profile_drift'); break
      }
      parent = s.outputDigest
    }
  } else problems.push('transformation_history_missing')

  const profiles = Array.isArray(inp.profiles) ? inp.profiles : []
  const pByKey = new Map()
  for (const p of profiles) {
    if (!isObj(p)) continue
    const key = p.profileId + '@' + p.version
    const prev = pByKey.get(key)
    if (prev && prev.contentDigest !== p.contentDigest) {
      problems.push('semantic_profile_substitution:' + key)
    }
    pByKey.set(key, p)
  }
  if (!pByKey.has(art.semanticProfileId + '@' +
      art.semanticProfileVersion)) {
    problems.push('historical_profile_not_registered')
  }
  const declarations = Array.isArray(inp.declarations)
    ? inp.declarations : []
  const dByKey = new Map()
  for (const d of declarations) {
    if (!isObj(d)) continue
    const key = d.declarationId + '@' + d.version
    const prev = dByKey.get(key)
    if (prev && prev.contentDigest !== d.contentDigest) {
      problems.push('compatibility_declaration_substitution:' + key)
    }
    dByKey.set(key, d)
    if (d.retroactive === true ||
        (Array.isArray(d.appliesToGenerations) &&
         d.appliesToGenerations.includes(art.generation) &&
         d.effectiveGeneration > art.generation)) {
      problems.push('compatibility_declaration_retroactive:' + key)
    }
  }
  const events = Array.isArray(inp.interpretations)
    ? inp.interpretations : []
  const byId = new Map()
  let historicalSeen = 0
  for (const e of events) {
    if (!isObj(e)) continue
    const prev = byId.get(e.eventId)
    if (prev && canon(prev) !== canon(e)) {
      problems.push('interpretation_event_replaced:' + e.eventId)
    }
    byId.set(e.eventId, e)
    if (e.artifactDigest !== art.artifactDigest) {
      problems.push('interpretation_not_bound:' + e.eventId)
    }
    if (e.supersedes !== undefined && e.supersedes !== null) {
      problems.push('interpretation_supersedes_historical:' + e.eventId)
    }
    if (e.kind === 'historical') {
      historicalSeen++
      if (e.semanticProfileId !== art.semanticProfileId ||
          e.semanticProfileVersion !== art.semanticProfileVersion ||
          e.canonicalizerVersion !== art.canonicalizerVersion) {
        problems.push('historical_interpretation_reprofiled:' + e.eventId)
      }
      if (e.result !== art.interpretation) {
        problems.push('historical_interpretation_replaced:' + e.eventId)
      }
      if (canon(e.dissent ?? null) !== canon(art.dissent ?? null) ||
          canon(e.nonClaims ?? null) !== canon(art.nonClaims ?? null)) {
        problems.push('historical_dissent_or_nonclaim_erased:' + e.eventId)
      }
    } else if (e.presentedAs === 'historical') {
      problems.push(
        'current_interpretation_presented_as_historical:' + e.eventId)
    }
  }
  if (historicalSeen === 0) {
    problems.push('historical_interpretation_missing')
  }
  const upgrades = Array.isArray(inp.upgrades) ? inp.upgrades : []
  for (const u of upgrades) {
    if (!isObj(u)) continue
    const changed = u.reconstructionBeforeDigest !==
        u.reconstructionAfterDigest ||
      u.classificationBefore !== u.classificationAfter
    if (changed && u.appendedAsNewInterpretation !== true) {
      problems.push(
        'consumer_upgrade_changed_prior_reconstruction:' + u.consumerId)
    }
    if (u.historicalRecordMutated === true) {
      problems.push(
        'consumer_upgrade_mutated_historical_record:' + u.consumerId)
    }
  }
  const mappings = Array.isArray(inp.vocabularyMappings)
    ? inp.vocabularyMappings : []
  for (const m of mappings) {
    if (!isObj(m) || !isObj(m.terms)) continue
    const targets = new Map()
    for (const [from, to] of Object.entries(m.terms)) {
      if (targets.has(to) && targets.get(to) !== from &&
          (m.lossDeclared !== true ||
           m.historicalTermsRetained !== true)) {
        problems.push('vocabulary_collapse_undeclared:' + to)
      }
      targets.set(to, from)
    }
  }
  const audit = Array.isArray(inp.audit) ? inp.audit : []
  const kinds = new Set(audit.filter(isObj).map(r => r.kind))
  if (profiles.length > 1 && !kinds.has('profile_introduced')) {
    problems.push('evolution_audit_incomplete:profile_introduced')
  }
  if (upgrades.length && !kinds.has('consumer_upgraded')) {
    problems.push('evolution_audit_incomplete:consumer_upgraded')
  }
  if (mappings.length && !kinds.has('vocabulary_mapped')) {
    problems.push('evolution_audit_incomplete:vocabulary_mapped')
  }
  if (!kinds.has('interpretation_appended')) {
    problems.push('evolution_audit_incomplete:interpretation_appended')
  }
  const graph = isObj(inp.graph) ? inp.graph : null
  if (graph && Array.isArray(graph.nodes) && graph.nodes.length) {
    for (const n of graph.nodes) {
      if (!isObj(n) || n.authorityMutation !== false) {
        problems.push('authority_mutation_unproven:' + String(n?.id))
      }
    }
    if (isObj(graph.authorityBefore) && isObj(graph.authorityAfter) &&
        canon(graph.authorityBefore) !== canon(graph.authorityAfter)) {
      problems.push('authority_state_changed')
    }
  } else problems.push('evolution_graph_uninventoried')

  const uniqProblems = [...new Set(problems)]
  if (!isObj(verdict)) {
    return { ok: false, problems: [...uniqProblems, 'verdict_missing'] }
  }
  const shouldIsolate = uniqProblems.length === 0
  if ((verdict.verdict === 'semantic_evolution_isolated') !==
      shouldIsolate) {
    uniqProblems.push('verdict_disagrees_with_rederivation')
  }
  if (Array.isArray(verdict.reasons)) {
    for (const p of [...uniqProblems]) {
      if (p !== 'verdict_disagrees_with_rederivation' &&
          !verdict.reasons.includes(p)) {
        uniqProblems.push('producer_reason_missing:' + p)
      }
    }
  } else uniqProblems.push('verdict_reasons_missing')
  if (verdict.newerIsMoreAuthoritative !== false ||
      verdict.comparisonIsEquivalence !== false ||
      verdict.historicalRewritten !== false) {
    uniqProblems.push('evolution_authority_claimed')
  }
  let verdictAuthorityForged = false
  if (isObj(verdict.authority) &&
      Object.values(verdict.authority).some(v => v === true)) {
    verdictAuthorityForged = true
    uniqProblems.push('authority_forged')
  }
  const { verdictDigest, ...rest } = verdict
  if (verdictDigest !== dig(rest)) {
    uniqProblems.push('verdict_digest_mismatch')
  }
  const consistent = !uniqProblems.some(p =>
    p.startsWith('producer_reason_missing') ||
    p === 'verdict_disagrees_with_rederivation' ||
    p === 'verdict_reasons_missing' ||
    p === 'evolution_authority_claimed' ||
    p === 'verdict_digest_mismatch') && !verdictAuthorityForged
  return { ok: consistent, problems: uniqProblems }
}
