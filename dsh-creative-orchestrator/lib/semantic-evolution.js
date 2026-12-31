// Round 55 (GPT backend review RB-55-01..10): semantic
// evolution isolation and historical interpretation
// noninterference. A newer profile may add a new interpretation
// event; it may never replace, invalidate, overwrite or
// retroactively authorize the historical interpretation.
// Newer is not more authoritative; comparison is not
// equivalence. Pure deterministic: no fs, no network, no
// clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const EVOLUTION_VERSION = 'dsh-semantic-evolution/1'
export const INTERPRETATION_KINDS = Object.freeze([
  'historical', 'current'])
export const AUDIT_KINDS = Object.freeze([
  'profile_introduced', 'declaration_published',
  'consumer_upgraded', 'interpretation_appended',
  'canonicalizer_introduced', 'vocabulary_mapped'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxSteps: 1000, maxStringLength: 512 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-SEMANTIC-EVOLUTION-V1\0' + canonicalJson(v)).digest('hex')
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

// Historical artifact digest is committed under its OWN
// canonicalizer version (RB-55-04): re-canonicalizing under a
// newer canonicalizer yields a different record, never a
// replacement historical digest.
export function historicalDigestOf(a) {
  return digestOf({
    artifactId: a.artifactId ?? null,
    generation: a.generation ?? null,
    semanticProfileId: a.semanticProfileId ?? null,
    semanticProfileVersion: a.semanticProfileVersion ?? null,
    canonicalizerId: a.canonicalizerId ?? null,
    canonicalizerVersion: a.canonicalizerVersion ?? null,
    digestAlgorithm: a.digestAlgorithm ?? null,
    interpretation: a.interpretation ?? null,
    qualifiers: a.qualifiers ?? null,
    nonClaims: a.nonClaims ?? null,
    dissent: a.dissent ?? null,
    history: a.history ?? null })
}
export function sealHistorical(a) {
  const sealed = { ...a, version: EVOLUTION_VERSION }
  sealed.artifactDigest = historicalDigestOf(sealed)
  return sealed
}

// Input: { artifact, profiles, declarations, interpretations,
// upgrades, vocabularyMappings, audit, graph }.
export function evaluateEvolution(input) {
  const reasons = []
  const fail = r => reasons.push(r)
  const inp = isObj(input) ? input : {}
  const a = isObj(inp.artifact) ? inp.artifact : null
  const art = a ?? {}
  const profiles = Array.isArray(inp.profiles) ? inp.profiles : null
  const declarations = Array.isArray(inp.declarations)
    ? inp.declarations : null
  const events = Array.isArray(inp.interpretations)
    ? inp.interpretations : null
  const upgrades = Array.isArray(inp.upgrades) ? inp.upgrades : []
  const mappings = Array.isArray(inp.vocabularyMappings)
    ? inp.vocabularyMappings : []
  const audit = Array.isArray(inp.audit) ? inp.audit : null
  const graph = isObj(inp.graph) ? inp.graph : null

  // Historical artifact identity (RB-55-01/04/05/08).
  if (!a) fail('artifact_missing')
  if (a && a.version !== EVOLUTION_VERSION) fail('unknown_schema_version')
  for (const f of ['artifactId', 'artifactDigest', 'digestAlgorithm',
    'semanticProfileId', 'semanticProfileVersion', 'canonicalizerId',
    'canonicalizerVersion', 'compatibilityDeclarationId',
    'compatibilityDeclarationVersion', 'interpretation']) {
    if (a && !isStr(a[f])) fail('artifact_identity_incomplete:' + f)
  }
  if (a && (!Number.isInteger(a.generation) || a.generation < 0)) {
    fail('artifact_generation_missing')
  }
  if (a && a.temporalState !== 'historical') {
    fail('artifact_not_historical')
  }
  if (a && (!strArr(a.qualifiers) || a.qualifiers.length === 0)) {
    fail('qualifiers_missing')
  }
  if (a && (!strArr(a.nonClaims) || a.nonClaims.length === 0)) {
    fail('non_claims_missing')
  }
  if (a && !strArr(a.dissent)) fail('dissent_state_missing')
  if (a && isStr(a.artifactDigest) &&
      a.artifactDigest !== historicalDigestOf(a)) {
    fail('historical_digest_mismatch')
  }
  if (a && a.recanonicalizedDigest !== undefined &&
      a.recanonicalizedDigest !== a.artifactDigest) {
    fail('historical_digest_recanonicalized')
  }
  if (a && forged(a)) fail('authority_forged')
  // RB-55-05: transformation history stays parent-linked under
  // its original profile; drift/repair is visible, never fixed.
  const h = a ? a.history : null
  if (!Array.isArray(h) || h.length === 0 || h.length > LIMITS.maxSteps) {
    fail('transformation_history_missing')
  } else {
    let parent = null
    for (const step of h) {
      if (!isObj(step) || !isStr(step.transformationId) ||
          !isStr(step.transformationVersion) ||
          !isStr(step.inputDigest) || !isStr(step.outputDigest) ||
          step.parent !== parent) {
        fail('transformation_history_broken'); break
      }
      if (step.semanticProfileId !== art.semanticProfileId ||
          step.semanticProfileVersion !== art.semanticProfileVersion) {
        fail('transformation_history_profile_drift'); break
      }
      parent = step.outputDigest
    }
  }

  // RB-55-02: profile identity is content-bound. Same
  // id+version with different content digest is substitution.
  const profileByKey = new Map()
  if (!profiles || profiles.length === 0) fail('profile_registry_missing')
  else {
    for (const p of profiles) {
      if (!isObj(p) || !isStr(p.profileId) || !isStr(p.version) ||
          !isStr(p.contentDigest) || !isStr(p.canonicalizerId) ||
          !isStr(p.canonicalizerVersion) || !isStr(p.vocabularyDigest)) {
        fail('profile_record_incomplete'); continue
      }
      const key = p.profileId + '@' + p.version
      const prev = profileByKey.get(key)
      if (prev && prev.contentDigest !== p.contentDigest) {
        fail('semantic_profile_substitution:' + key)
      }
      profileByKey.set(key, p)
      if (forged(p)) fail('authority_forged')
    }
    const orig = profileByKey.get(
      art.semanticProfileId + '@' + art.semanticProfileVersion)
    if (!orig) fail('historical_profile_not_registered')
    else if (orig.canonicalizerId !== art.canonicalizerId ||
        orig.canonicalizerVersion !== art.canonicalizerVersion) {
      fail('historical_profile_canonicalizer_mismatch')
    }
  }

  // RB-55-03: compatibility declarations are immutable and
  // never retroactive over earlier generations.
  if (!declarations || declarations.length === 0) {
    fail('declaration_history_missing')
  } else {
    const byKey = new Map()
    for (const d of declarations) {
      if (!isObj(d) || !isStr(d.declarationId) || !isStr(d.version) ||
          !isStr(d.contentDigest) ||
          !Number.isInteger(d.effectiveGeneration)) {
        fail('declaration_record_incomplete'); continue
      }
      const key = d.declarationId + '@' + d.version
      const prev = byKey.get(key)
      if (prev && prev.contentDigest !== d.contentDigest) {
        fail('compatibility_declaration_substitution:' + key)
      }
      byKey.set(key, d)
      if (d.retroactive === true) {
        fail('compatibility_declaration_retroactive:' + key)
      }
      if (Array.isArray(d.appliesToGenerations) &&
          Number.isInteger(art.generation) &&
          d.appliesToGenerations.includes(art.generation) &&
          d.effectiveGeneration > art.generation) {
        fail('compatibility_declaration_retroactive:' + key)
      }
    }
    if (!byKey.has(art.compatibilityDeclarationId + '@' +
        art.compatibilityDeclarationVersion)) {
      fail('historical_declaration_not_registered')
    }
  }

  // RB-55-01/08: interpretations are append-only events. The
  // historical event must match the artifact's original
  // profile/canonicalizer/declaration and preserve dissent and
  // non-claims verbatim; current events are separate records,
  // never presented as the historical result.
  if (!events || events.length === 0) fail('interpretations_missing')
  else {
    const byId = new Map()
    let historicalSeen = 0
    for (const e of events) {
      if (!isObj(e) || !isStr(e.eventId) ||
          !INTERPRETATION_KINDS.includes(e.kind) ||
          !isStr(e.consumerId) || !isStr(e.consumerVersion) ||
          !isStr(e.result) || !strArr(e.evidenceRefs) ||
          e.evidenceRefs.length === 0 || !isStr(e.observedAt)) {
        fail('interpretation_event_incomplete'); continue
      }
      const prev = byId.get(e.eventId)
      if (prev && canonicalJson(prev) !== canonicalJson(e)) {
        fail('interpretation_event_replaced:' + e.eventId)
      }
      byId.set(e.eventId, e)
      if (e.artifactId !== art.artifactId ||
          e.artifactDigest !== art.artifactDigest) {
        fail('interpretation_not_bound:' + e.eventId)
      }
      if (e.supersedes !== undefined && e.supersedes !== null) {
        fail('interpretation_supersedes_historical:' + e.eventId)
      }
      if (e.kind === 'historical') {
        historicalSeen++
        if (e.semanticProfileId !== art.semanticProfileId ||
            e.semanticProfileVersion !== art.semanticProfileVersion ||
            e.canonicalizerId !== art.canonicalizerId ||
            e.canonicalizerVersion !== art.canonicalizerVersion ||
            e.compatibilityDeclarationId !==
              art.compatibilityDeclarationId ||
            e.compatibilityDeclarationVersion !==
              art.compatibilityDeclarationVersion) {
          fail('historical_interpretation_reprofiled:' + e.eventId)
        }
        if (e.result !== art.interpretation) {
          fail('historical_interpretation_replaced:' + e.eventId)
        }
        if (!strArr(e.dissent) ||
            canonicalJson(e.dissent) !== canonicalJson(art.dissent) ||
            !strArr(e.nonClaims) ||
            canonicalJson(e.nonClaims) !== canonicalJson(art.nonClaims)) {
          fail('historical_dissent_or_nonclaim_erased:' + e.eventId)
        }
      } else if (e.presentedAs === 'historical') {
        fail('current_interpretation_presented_as_historical:' +
          e.eventId)
      }
      if (forged(e)) fail('authority_forged')
    }
    if (historicalSeen === 0) fail('historical_interpretation_missing')
    if (historicalSeen > 1) fail('historical_interpretation_duplicated')
  }

  // RB-55-07: consumer upgrade must not change prior
  // reconstruction; a changed result is a new interpretation
  // event, never a silent rewrite.
  for (const u of upgrades) {
    if (!isObj(u) || !isStr(u.consumerId) ||
        !isStr(u.fromVersion) || !isStr(u.toVersion) ||
        !isStr(u.reconstructionBeforeDigest) ||
        !isStr(u.reconstructionAfterDigest) ||
        !isStr(u.classificationBefore) ||
        !isStr(u.classificationAfter)) {
      fail('upgrade_record_incomplete'); continue
    }
    const changed = u.reconstructionBeforeDigest !==
        u.reconstructionAfterDigest ||
      u.classificationBefore !== u.classificationAfter
    if (changed && u.appendedAsNewInterpretation !== true) {
      fail('consumer_upgrade_changed_prior_reconstruction:' +
        u.consumerId)
    }
    if (u.historicalRecordMutated === true) {
      fail('consumer_upgrade_mutated_historical_record:' + u.consumerId)
    }
  }

  // RB-55-06: vocabulary mapping must not collapse distinct
  // historical terms into one current term without declared
  // loss and retained historical terms.
  for (const m of mappings) {
    if (!isObj(m) || !isStr(m.fromProfileVersion) ||
        !isStr(m.toProfileVersion) || !isObj(m.terms)) {
      fail('vocabulary_mapping_incomplete'); continue
    }
    const targets = new Map()
    for (const [from, to] of Object.entries(m.terms)) {
      if (!isStr(to)) { fail('vocabulary_term_unmapped:' + from); continue }
      if (targets.has(to) && targets.get(to) !== from) {
        if (m.lossDeclared !== true ||
            m.historicalTermsRetained !== true) {
          fail('vocabulary_collapse_undeclared:' + to)
        }
      }
      targets.set(to, from)
    }
  }

  // RB-55-09: evolution audit must cover every introduced
  // profile/declaration/upgrade/mapping; gaps are explicit.
  if (!audit || audit.length === 0) fail('evolution_audit_missing')
  else {
    const kinds = new Set()
    for (const rec of audit) {
      if (!isObj(rec) || !AUDIT_KINDS.includes(rec.kind) ||
          !isStr(rec.subjectId) || !isStr(rec.recordDigest)) {
        fail('evolution_audit_record_incomplete'); continue
      }
      kinds.add(rec.kind)
    }
    if (profiles && profiles.length > 1 &&
        !kinds.has('profile_introduced')) {
      fail('evolution_audit_incomplete:profile_introduced')
    }
    if (upgrades.length > 0 && !kinds.has('consumer_upgraded')) {
      fail('evolution_audit_incomplete:consumer_upgraded')
    }
    if (mappings.length > 0 && !kinds.has('vocabulary_mapped')) {
      fail('evolution_audit_incomplete:vocabulary_mapped')
    }
    if (!kinds.has('interpretation_appended')) {
      fail('evolution_audit_incomplete:interpretation_appended')
    }
  }

  // RB-55-10: evolution graph incapable of authority mutation.
  if (!graph || !Array.isArray(graph.nodes) || graph.nodes.length === 0) {
    fail('evolution_graph_uninventoried')
  } else {
    for (const n of graph.nodes) {
      if (!isObj(n) || !isStr(n.id)) {
        fail('graph_node_malformed'); continue
      }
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

  const isolated = reasons.length === 0
  const verdict = {
    version: EVOLUTION_VERSION,
    verdict: isolated ? 'semantic_evolution_isolated'
      : 'evolution_rejected',
    reasons: uniq(reasons),
    artifactId: art.artifactId ?? null,
    artifactDigest: art.artifactDigest ?? null,
    historicalProfile: isStr(art.semanticProfileId)
      ? art.semanticProfileId + '@' + String(art.semanticProfileVersion)
      : null,
    interpretationCount: Array.isArray(events) ? events.length : 0,
    newerIsMoreAuthoritative: false,
    comparisonIsEquivalence: false,
    historicalRewritten: false,
    consumerUse: 'consumer_use_unverified',
    authority: authorityAllFalse() }
  verdict.verdictDigest = digestOf({ ...verdict })
  return verdict
}
