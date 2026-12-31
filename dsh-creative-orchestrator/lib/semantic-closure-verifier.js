// Round 54 independent verifier: does not import production
// semantic-closure logic. Re-derives digest coverage, consumer
// tuple compatibility, disagreement, reconstruction binding and
// authority reachability from raw input; producer verdict must
// match the re-derivation exactly.
import { createHash } from 'node:crypto'

const FIELDS = ['artifactId', 'namespaceId', 'generation',
  'semanticProfileId', 'semanticProfileVersion', 'schemaVersion',
  'canonicalizerVersion', 'temporalState', 'interpretation',
  'qualifiers', 'nonClaims', 'dissent', 'fields', 'history']
const STRENGTH = { evidence_gap_disclosed: 0,
  not_observed_within_boundary: 1, bounded_absence_under_contract: 2 }
const STATES = ['present', 'absent', 'unknown', 'invalid',
  'not_applicable']
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const dig = v => createHash('sha256')
  .update('DSH-SEMANTIC-CLOSURE-V1\0' + canon(v)).digest('hex')

export function verifyClosure(input, verdict) {
  const problems = []
  const a = isObj(input) ? input.artifact : null
  const consumers = isObj(input) ? input.consumers : null
  const recons = isObj(input) ? input.reconstructions : null
  const graph = isObj(input) ? input.graph : null
  if (!isObj(a)) problems.push('artifact_missing')
  const art = isObj(a) ? a : {}
  // Digest coverage re-derived field by field.
  const committed = {}
  for (const f of FIELDS) committed[f] = art[f] ?? null
  if (art.artifactDigest !== dig(committed)) {
    problems.push('artifact_digest_mismatch')
  }
  if (isObj(art.fields)) {
    for (const [n, f] of Object.entries(art.fields)) {
      if (!isObj(f) || !STATES.includes(f.state)) {
        problems.push('field_state_unknown:' + n)
      }
    }
  } else problems.push('field_states_missing')
  let parent = null
  if (Array.isArray(art.history) && art.history.length) {
    for (const s of art.history) {
      if (!isObj(s) || s.parent !== parent || !isStr(s.outputDigest)) {
        problems.push('transformation_history_broken'); break
      }
      parent = s.outputDigest
    }
  } else problems.push('transformation_history_missing')
  const classes = new Set()
  if (Array.isArray(consumers) && consumers.length) {
    for (const c of consumers) {
      if (!isObj(c)) { problems.push('consumer_missing'); continue }
      for (const f of ['consumerId', 'consumerVersion',
        'implementationDigest', 'semanticProfileId',
        'semanticProfileVersion', 'schemaVersion',
        'canonicalizerVersion', 'verifierIdentity']) {
        if (!isStr(c[f])) problems.push('consumer_identity_incomplete:' + f)
      }
      if ((c.semanticProfileId !== art.semanticProfileId ||
           c.semanticProfileVersion !== art.semanticProfileVersion ||
           c.schemaVersion !== art.schemaVersion ||
           c.canonicalizerVersion !== art.canonicalizerVersion) &&
          c.classification !== 'unsupported_consumer') {
        problems.push('version_tuple_incompatible:' + String(c.consumerId))
      }
      if (c.verificationBoundary !== 'semantic_closure') {
        problems.push('fallback_bypasses_verification:' +
          String(c.consumerId))
      }
      if (isObj(c.defaults)) {
        for (const [f, d] of Object.entries(c.defaults)) {
          if (!['preserve_unknown', 'preserve_absent'].includes(d)) {
            problems.push('default_strengthens_unknown:' + f)
          }
        }
      }
      if (c.classification in STRENGTH) {
        classes.add(c.classification)
        if (art.interpretation in STRENGTH &&
            STRENGTH[c.classification] > STRENGTH[art.interpretation]) {
          problems.push('consumer_strengthened_claim:' +
            String(c.consumerId))
        }
      }
      if (isObj(c.authority) &&
          Object.values(c.authority).some(v => v === true)) {
        problems.push('authority_forged')
      }
    }
    if (classes.size > 1) problems.push('consumer_semantic_disagreement')
  } else problems.push('consumer_graph_empty')
  if (Array.isArray(recons) && recons.length) {
    const seen = new Map()
    for (const r of recons) {
      if (!isObj(r)) { problems.push('reconstruction_incomplete'); continue }
      if (r.inputDigest !== art.artifactDigest) {
        problems.push('reconstruction_input_not_bound')
      }
      if (r.namespaceId !== art.namespaceId ||
          r.semanticProfileId !== art.semanticProfileId) {
        problems.push('historical_namespace_replay')
      }
      if (art.temporalState === 'historical' &&
          r.presentedAs !== 'historical') {
        problems.push('historical_presented_as_current')
      }
      const prev = seen.get(r.consumerId)
      if (prev && (prev.outputDigest !== r.outputDigest ||
          prev.classification !== r.classification)) {
        problems.push('cross_session_reconstruction_divergence:' +
          r.consumerId)
      }
      seen.set(r.consumerId, r)
    }
  } else problems.push('reconstructions_missing')
  if (isObj(graph) && Array.isArray(graph.nodes) && graph.nodes.length) {
    for (const n of graph.nodes) {
      if (!isObj(n) || n.authorityMutation !== false) {
        problems.push('authority_mutation_unproven:' + String(n?.id))
      }
    }
  } else problems.push('consumer_graph_uninventoried')
  const uniqProblems = [...new Set(problems)]
  // Verdict consistency: closed iff no re-derived problem, and
  // every re-derived problem must appear in producer reasons.
  if (!isObj(verdict)) {
    return { ok: false, problems: [...uniqProblems, 'verdict_missing'] }
  }
  const shouldClose = uniqProblems.length === 0
  if ((verdict.verdict === 'semantic_closure_bounded') !== shouldClose) {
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
  if (verdict.agreementIsConsensus !== false ||
      verdict.reconstructionIsTruth !== false) {
    uniqProblems.push('consensus_or_truth_claimed')
  }
  if (isObj(verdict.authority) &&
      Object.values(verdict.authority).some(v => v === true)) {
    uniqProblems.push('authority_forged')
  }
  const { verdictDigest, ...rest } = verdict
  if (verdictDigest !== dig(rest)) {
    uniqProblems.push('verdict_digest_mismatch')
  }
  // ok = producer verdict faithfully reports the re-derivation;
  // a correctly rejected closure verifies ok with problems listed.
  const consistent = !uniqProblems.some(p =>
    p.startsWith('producer_reason_missing') ||
    p === 'verdict_disagrees_with_rederivation' ||
    p === 'verdict_reasons_missing' ||
    p === 'consensus_or_truth_claimed' ||
    p === 'verdict_digest_mismatch' || p === 'authority_forged')
  return { ok: consistent, problems: uniqProblems }
}
