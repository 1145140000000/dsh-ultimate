// Round 54 (GPT backend review RB-54-01..10): cross-boundary
// semantic closure and consumer reconstruction integrity. The
// same evidence must not acquire different meanings depending on
// which consumer, session, version tuple, fallback path or
// reconstruction route reads it. Agreement is not consensus;
// closure is not authority. Pure deterministic: no fs, no
// network, no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const CLOSURE_VERSION = 'dsh-semantic-closure/1'
export const FIELD_STATES = Object.freeze([
  'present', 'absent', 'unknown', 'invalid', 'not_applicable'])
// Normative digest field inventory (RB-54-08): every field that
// can affect interpretation or preservation obligations is
// committed, including explicit missing/unknown states.
export const DIGEST_FIELDS = Object.freeze([
  'artifactId', 'namespaceId', 'generation', 'semanticProfileId',
  'semanticProfileVersion', 'schemaVersion', 'canonicalizerVersion',
  'temporalState', 'interpretation', 'qualifiers', 'nonClaims',
  'dissent', 'fields', 'history'])
export const ENTRY_PATHS = Object.freeze([
  'primary', 'legacy_reader', 'cached_projection',
  'dashboard_adapter', 'error_recovery', 'partial_deserialize',
  'compatibility_shim', 'background_job'])
export const CLASSIFICATIONS = Object.freeze([
  'bounded_absence_under_contract', 'not_observed_within_boundary',
  'evidence_gap_disclosed', 'indeterminate',
  'reconstruction_incomplete', 'unsupported_consumer'])
const STRENGTH = Object.freeze({
  evidence_gap_disclosed: 0, not_observed_within_boundary: 1,
  bounded_absence_under_contract: 2 })
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxSteps: 1000, maxStringLength: 512 })
const ARTIFACT_FIELDS = Object.freeze([...DIGEST_FIELDS, 'version',
  'artifactDigest', 'authority'])
const CONSUMER_FIELDS = Object.freeze([
  'consumerId', 'consumerVersion', 'implementationDigest',
  'semanticProfileId', 'semanticProfileVersion', 'schemaVersion',
  'canonicalizerVersion', 'verifierIdentity', 'entryPath',
  'fallback', 'verificationBoundary', 'defaults',
  'classification', 'authority'])

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-SEMANTIC-CLOSURE-V1\0' + canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const strArr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers &&
  v.every(isStr)
const uniq = a => [...new Set(a)]
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

export function artifactDigestOf(a) {
  const committed = {}
  for (const f of DIGEST_FIELDS) committed[f] = a[f] ?? null
  return digestOf(committed)
}
export function sealArtifact(a) {
  const sealed = { ...a, version: CLOSURE_VERSION }
  sealed.artifactDigest = artifactDigestOf(sealed)
  return sealed
}

function validateArtifact(a, fail) {
  if (!isObj(a)) { fail('artifact_missing'); return }
  for (const k of Object.keys(a)) {
    if (!ARTIFACT_FIELDS.includes(k)) {
      fail(/cached|classification|label|badge|permitted|consensus/i.test(k)
        ? 'presentation_classification_not_trusted'
        : 'unknown_artifact_field:' + k)
    }
  }
  if (a.version !== CLOSURE_VERSION) fail('unknown_schema_version')
  for (const f of ['artifactId', 'namespaceId', 'semanticProfileId',
    'semanticProfileVersion', 'schemaVersion', 'canonicalizerVersion']) {
    if (!isStr(a[f])) fail('artifact_identity_incomplete:' + f)
  }
  if (!Number.isInteger(a.generation) || a.generation < 0) {
    fail('artifact_generation_missing')
  }
  if (!['current', 'historical'].includes(a.temporalState)) {
    fail('temporal_state_unknown')
  }
  if (!(a.interpretation in STRENGTH)) {
    fail('interpretation_not_entailed')
  }
  if (!strArr(a.qualifiers) || a.qualifiers.length === 0) {
    fail('qualifiers_missing')
  }
  if (!strArr(a.nonClaims) || a.nonClaims.length === 0) {
    fail('non_claims_missing')
  }
  if (!strArr(a.dissent)) fail('dissent_state_missing')
  // RB-54-04: every semantic field distinguishes present /
  // absent / unknown / invalid / not_applicable; absence is
  // never a positive value.
  if (!isObj(a.fields) || Object.keys(a.fields).length === 0) {
    fail('field_states_missing')
  } else {
    for (const [name, f] of Object.entries(a.fields)) {
      if (!isObj(f) || !FIELD_STATES.includes(f.state)) {
        fail('field_state_unknown:' + name)
      } else if (f.state === 'present' && !('value' in f)) {
        fail('field_present_without_value:' + name)
      } else if (f.state !== 'present' && 'value' in f &&
          f.value !== null) {
        fail('field_absent_with_value:' + name)
      }
    }
  }
  // RB-54-03: transformation history is an ordered, parent-
  // linked chain; a missing link is visible, never repaired.
  const h = a.history
  if (!Array.isArray(h) || h.length === 0 || h.length > LIMITS.maxSteps) {
    fail('transformation_history_missing')
  } else {
    let parent = null
    for (const step of h) {
      if (!isObj(step) || !isStr(step.transformationId) ||
          !isStr(step.transformationVersion) ||
          !isStr(step.inputDigest) || !isStr(step.outputDigest) ||
          !isStr(step.semanticProfileId) ||
          step.parent !== parent ||
          !['preserved', 'loss_declared'].includes(step.status)) {
        fail('transformation_history_broken'); break
      }
      if (step.status === 'loss_declared' && !isStr(step.loss)) {
        fail('transformation_loss_undeclared'); break
      }
      parent = step.outputDigest
    }
  }
  if (forged(a)) fail('authority_forged')
  if (!isStr(a.artifactDigest)) fail('artifact_digest_missing')
  else if (a.artifactDigest !== artifactDigestOf(a)) {
    fail('artifact_digest_mismatch')
  }
}

function validateConsumer(c, a, fail) {
  if (!isObj(c)) { fail('consumer_missing'); return }
  for (const k of Object.keys(c)) {
    if (!CONSUMER_FIELDS.includes(k)) {
      fail('unknown_consumer_field:' + k)
    }
  }
  // RB-54-01: identity, version, profile are mandatory; missing
  // identity is indeterminate, never default_consumer.
  for (const f of ['consumerId', 'consumerVersion',
    'implementationDigest', 'semanticProfileId',
    'semanticProfileVersion', 'schemaVersion',
    'canonicalizerVersion', 'verifierIdentity']) {
    if (!isStr(c[f])) fail('consumer_identity_incomplete:' + f)
  }
  // RB-54-06: compatibility over the complete version tuple;
  // no automatic migration, unsupported fails closed.
  if (isObj(a) &&
      (c.semanticProfileId !== a.semanticProfileId ||
       c.semanticProfileVersion !== a.semanticProfileVersion ||
       c.schemaVersion !== a.schemaVersion ||
       c.canonicalizerVersion !== a.canonicalizerVersion)) {
    if (c.classification !== 'unsupported_consumer') {
      fail('version_tuple_incompatible:' + String(c.consumerId))
    }
  }
  // RB-54-09: every entry path, fallback included, converges on
  // the same verification boundary; fallback is not lower
  // assurance.
  if (!ENTRY_PATHS.includes(c.entryPath)) {
    fail('entry_path_uninventoried:' + String(c.consumerId))
  }
  if (c.verificationBoundary !== 'semantic_closure') {
    fail('fallback_bypasses_verification:' + String(c.consumerId))
  }
  // RB-54-04: defaults may only preserve unknown/absent; a
  // default that strengthens is a meaning change.
  if (isObj(c.defaults)) {
    for (const [field, d] of Object.entries(c.defaults)) {
      if (!['preserve_unknown', 'preserve_absent'].includes(d)) {
        fail('default_strengthens_unknown:' + field)
      }
    }
  } else if (c.defaults !== undefined) fail('defaults_malformed')
  if (!CLASSIFICATIONS.includes(c.classification)) {
    fail('classification_unknown:' + String(c.consumerId))
  } else if (isObj(a) && a.interpretation in STRENGTH &&
      c.classification in STRENGTH &&
      STRENGTH[c.classification] > STRENGTH[a.interpretation]) {
    fail('consumer_strengthened_claim:' + String(c.consumerId))
  }
  if (forged(c)) fail('authority_forged')
}

// Input: { artifact, consumers, reconstructions, graph }.
// Producer agreement/consensus flags are never read.
export function evaluateClosure(input) {
  const reasons = []
  const fail = r => reasons.push(r)
  const a = isObj(input) ? input.artifact : null
  const consumers = isObj(input) ? input.consumers : null
  const recons = isObj(input) ? input.reconstructions : null
  const graph = isObj(input) ? input.graph : null
  validateArtifact(a, fail)
  const art = isObj(a) ? a : {}

  if (!Array.isArray(consumers) || consumers.length === 0 ||
      consumers.length > LIMITS.maxMembers) {
    fail('consumer_graph_empty')
  } else {
    const seen = new Set()
    for (const c of consumers) {
      validateConsumer(c, art, fail)
      if (isObj(c) && isStr(c.consumerId)) {
        const key = c.consumerId + '@' + String(c.consumerVersion)
        if (seen.has(key)) fail('consumer_identity_duplicate:' + key)
        seen.add(key)
      }
    }
    // RB-54-05: disagreement is represented, never resolved by
    // majority or strength; agreeing consumers do not create
    // consensus evidence.
    const classes = uniq(consumers.filter(isObj)
      .map(c => c.classification).filter(x => x in STRENGTH))
    if (classes.length > 1) fail('consumer_semantic_disagreement')
  }

  // RB-54-02/07: reconstruction is session-independent and
  // namespace/profile-bound; historical artifacts replay as
  // historical observation, never current state.
  if (!Array.isArray(recons) || recons.length === 0) {
    fail('reconstructions_missing')
  } else {
    const byConsumer = new Map()
    for (const r of recons) {
      if (!isObj(r) || !isStr(r.sessionId) || !isStr(r.consumerId) ||
          !isStr(r.inputDigest) || !isStr(r.outputDigest) ||
          !CLASSIFICATIONS.includes(r.classification)) {
        fail('reconstruction_incomplete'); continue
      }
      if (r.inputDigest !== art.artifactDigest) {
        fail('reconstruction_input_not_bound')
      }
      if (r.namespaceId !== art.namespaceId ||
          r.semanticProfileId !== art.semanticProfileId) {
        fail('historical_namespace_replay')
      }
      if (art.temporalState === 'historical' &&
          r.presentedAs !== 'historical') {
        fail('historical_presented_as_current')
      }
      if (r.cachedConclusionUsed === true ||
          r.ambientDefaultsUsed === true) {
        fail('reconstruction_uses_hidden_session_state')
      }
      const prev = byConsumer.get(r.consumerId)
      if (prev && (prev.outputDigest !== r.outputDigest ||
          prev.classification !== r.classification)) {
        fail('cross_session_reconstruction_divergence:' + r.consumerId)
      }
      byConsumer.set(r.consumerId, r)
    }
  }

  // RB-54-10: the whole reachable graph must be incapable of
  // authority mutation, indirect and failure paths included.
  if (!isObj(graph) || !Array.isArray(graph.nodes) ||
      graph.nodes.length === 0) {
    fail('consumer_graph_uninventoried')
  } else {
    for (const n of graph.nodes) {
      if (!isObj(n) || !isStr(n.id)) { fail('graph_node_malformed'); continue }
      if (n.authorityMutation === true || forged(n)) {
        fail('authority_mutation_reachable:' + n.id)
      }
      if (n.authorityMutation !== false) {
        fail('authority_mutation_unproven:' + n.id)
      }
    }
    if (isObj(graph.authorityBefore) && isObj(graph.authorityAfter) &&
        canonicalJson(graph.authorityBefore) !==
          canonicalJson(graph.authorityAfter)) {
      fail('authority_state_changed')
    }
  }

  const closed = reasons.length === 0
  const verdict = {
    version: CLOSURE_VERSION,
    verdict: closed ? 'semantic_closure_bounded' : 'closure_rejected',
    reasons: uniq(reasons),
    artifactId: art.artifactId ?? null,
    artifactDigest: art.artifactDigest ?? null,
    namespaceId: art.namespaceId ?? null,
    semanticProfileId: art.semanticProfileId ?? null,
    temporalState: art.temporalState ?? null,
    consumerCount: Array.isArray(consumers) ? consumers.length : 0,
    reconstructionCount: Array.isArray(recons) ? recons.length : 0,
    agreementIsConsensus: false,
    reconstructionIsTruth: false,
    consumerUse: 'consumer_use_unverified',
    authority: authorityAllFalse() }
  verdict.verdictDigest = digestOf({ ...verdict })
  return verdict
}
