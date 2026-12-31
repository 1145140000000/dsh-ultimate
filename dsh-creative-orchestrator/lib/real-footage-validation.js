// Round 30 (GPT backend review): independent validation + real-footage
// generalization. Binding B1-B8: immutable admission contract (provenance
// and license are separate statuses, never inferred from each other);
// labeling structurally separated from verifier execution (sealed labels,
// canary never reaches verifier); evaluation state machine with no
// backwards transitions and unsealing only after outcomes committed;
// corpus scope inside every evidence digest; anti-cherry-picking frozen
// manifest with visible exclusions; per-dimension append-only promotion
// (tiers capped at real_validated_bounded at this scale); scope enforced
// at the repair gate with no synthetic fallback; production grades,
// calibration evidence, generalization claims and operational authority
// are separate namespaces that never coerce into each other.
// Promotion is an evidence statement, never an execution permission:
// automatic repair intelligence remains prohibited. Local provenance is
// never upgraded to host_attested. Pure deterministic: no fs, no egress,
// no clock reads (timestamps are caller-supplied admission facts).
import { createHash } from 'node:crypto'
import { wilsonInterval } from './verifier-calibration.js'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' ? v.trim().slice(0, max) : ''
const isDigest = v => /^[0-9a-f]{64}$/.test(str(v, 80))
function canonical(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map(canonical)
  if (isObj(value)) {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      if (value[k] === undefined) continue
      out[k] = canonical(value[k])
    }
    return out
  }
  if (typeof value === 'number') return Number.isFinite(value) ? Number(value.toFixed(6)) : null
  return value
}
const domainHash = (domain, value) =>
  createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
const round6 = n => Number.isFinite(n) ? Number(n.toFixed(6)) : null

export const REAL_VALIDATION_PROFILE = Object.freeze({
  evaluatorId: 'dsh-real-validation-evaluator', evaluatorVersion: 1,
  scope: 'real_footage_validation',
  partitionId: 'real_footage_validation',
  sourceClasses: Object.freeze(['independently_sourced', 'donated', 'licensed', 'public_domain', 'unknown']),
  provenanceStatuses: Object.freeze(['source_verified', 'source_unverified']),
  licenseStatuses: Object.freeze(['license_verified', 'license_unknown', 'license_restricted']),
  terminalStates: Object.freeze(['evaluated', 'unsupported', 'not_evaluated',
    'invalid_input', 'execution_failed', 'excluded_by_pre_registered_rule']),
  // B3 state machine: strictly forward, no backwards transitions.
  states: Object.freeze(['admitted', 'labels_sealed', 'evaluation_running',
    'raw_outcomes_finalized', 'outcomes_committed', 'labels_unsealed',
    'evaluation_reconciled', 'report_finalized']),
  promotionTiers: Object.freeze(['real_challenge_observed', 'real_validated_bounded',
    'real_validated_representative']),
  // GPT D1 policy v1 floors: governance gates, not statistical guarantees.
  policy: Object.freeze({
    minRealCasesPerClass: 30, minSourceGroups: 10, minSessions: 15,
    maxClipsPerSourceGroup: 3, minMultiLabelerCoverage: 0.8,
    minKappa: 0.7, minAc1: 0.75, minPositiveAgreement: 0.8, minNegativeAgreement: 0.85,
    maxSyntheticRealGap: 0.1, maxRealErrorWilsonUpper: 0.25,
    promotionExpiryDays: 90, wilsonZ: 1.96,
    // Representative tier is unreachable at tens-of-clips scale by design.
    representativeMinCasesPerClass: 300, representativeMinSourceGroups: 50,
  }),
})
const LABEL_KEYS = ['expected', 'expectedLabel', 'actual', 'actualLabel', 'groundTruth', 'label',
  'labelerId', 'labelerIds', 'disagreement', 'sealedLabel', 'canary']
const DERIVED_KEYS = ['errorRate', 'accuracy', 'kappa', 'ac1', 'agreement', 'gap',
  'promotionStatus', 'eligibility', 'statistics', 'confusionMatrix', 'sampleCount']
// Metadata allowlist: anything else (comments, descriptions) can carry labels.
const METADATA_ALLOWLIST = ['codec', 'width', 'height', 'fps', 'durationMs', 'audioChannels', 'container']
const LABEL_WORDS = ['pass', 'fail', 'positive', 'negative', 'dissolve', 'cut', 'fade',
  'verified', 'rejected', 'good', 'bad', 'broken', 'correct', 'wrong']

function sanitizeMetadata(meta) {
  if (meta === undefined || meta === null) return { ok: true, metadata: {} }
  if (!isObj(meta)) return fail('real_case_metadata_invalid')
  for (const k of Object.keys(meta)) {
    if (!METADATA_ALLOWLIST.includes(k)) {
      return fail('real_case_metadata_not_allowlisted', { field: k,
        note: 'non-allowlisted metadata can carry labels (comments/descriptions); rejected at admission' })
    }
    if (typeof meta[k] === 'string' &&
        LABEL_WORDS.some(w => meta[k].toLowerCase().includes(w))) {
      return fail('real_case_metadata_leaks_label', { field: k })
    }
  }
  return { ok: true, metadata: meta }
}

/**
 * B1 admission contract. One immutable record per real case. Provenance
 * and license are independent axes; neither is inferred from the other.
 * license_restricted cases are refused unless explicitly authorized for
 * local evaluation; license_unknown may evaluate locally but is marked
 * non-redistributable and non-production.
 */
export function admitRealCase(input = {}) {
  const c = isObj(input) ? input : {}
  if (!str(c.caseId, 128)) return fail('real_case_missing_id')
  const lowerId = c.caseId.toLowerCase()
  if (LABEL_WORDS.some(w => lowerId.includes(w))) {
    return fail('real_case_id_leaks_label', { caseId: c.caseId,
      note: 'opaque case ids only; filenames/ids must not encode the label' })
  }
  if (!isDigest(c.contentDigest)) return fail('real_case_content_digest_invalid', { caseId: c.caseId })
  if (!Number.isInteger(c.contentLength) || c.contentLength <= 0) {
    return fail('real_case_content_length_invalid', { caseId: c.caseId })
  }
  if (!REAL_VALIDATION_PROFILE.sourceClasses.includes(c.sourceClass)) {
    return fail('real_case_source_class_invalid', { caseId: c.caseId, sourceClass: c.sourceClass ?? null })
  }
  if (!REAL_VALIDATION_PROFILE.provenanceStatuses.includes(c.provenanceStatus)) {
    return fail('real_case_provenance_status_invalid', { caseId: c.caseId })
  }
  if (!REAL_VALIDATION_PROFILE.licenseStatuses.includes(c.licenseStatus)) {
    return fail('real_case_license_status_invalid', { caseId: c.caseId })
  }
  // Never infer one axis from another: verified license does not verify
  // source, and vice versa. Claims need their own evidence references.
  if (c.provenanceStatus === 'source_verified' && !str(c.provenanceEvidenceRef, 256)) {
    return fail('real_case_provenance_claim_without_evidence', { caseId: c.caseId,
      note: 'source claim without evidence stays source_unverified' })
  }
  if (c.licenseStatus === 'license_verified' && !str(c.licenseEvidenceRef, 256)) {
    return fail('real_case_license_claim_without_evidence', { caseId: c.caseId,
      note: 'unknown license cannot be marked verified without evidence' })
  }
  if (c.licenseStatus === 'license_restricted' && c.restrictedUseAuthorized !== true) {
    return fail('real_case_license_restricted_rejected', { caseId: c.caseId })
  }
  if (!str(c.dimension, 64) || !str(c.sourceGroupId, 128) || !str(c.sessionId, 128)) {
    return fail('real_case_grouping_incomplete', { caseId: c.caseId,
      note: 'source group and session are required: independence is not a clip count' })
  }
  if (!str(c.labelProtocolVersion, 64)) return fail('real_case_label_protocol_missing', { caseId: c.caseId })
  if (!Number.isFinite(c.admissionTimestamp)) return fail('real_case_admission_timestamp_missing', { caseId: c.caseId })
  const meta = sanitizeMetadata(c.mediaMetadata)
  if (!meta.ok) return { ...meta, caseId: c.caseId }
  const record = {
    caseId: c.caseId, dimension: c.dimension,
    contentDigest: c.contentDigest, contentLength: c.contentLength,
    mediaMetadata: meta.metadata,
    mediaMetadataDigest: domainHash('DSH-REAL-CASE-METADATA-V1', meta.metadata),
    sourceClass: c.sourceClass, provenanceStatus: c.provenanceStatus,
    provenanceEvidenceRef: str(c.provenanceEvidenceRef, 256) || null,
    licenseStatus: c.licenseStatus,
    licenseEvidenceRef: str(c.licenseEvidenceRef, 256) || null,
    restrictedUseAuthorized: c.restrictedUseAuthorized === true,
    sourceGroupId: c.sourceGroupId, sessionId: c.sessionId,
    nearDuplicateGroupId: str(c.nearDuplicateGroupId, 128) || null,
    challengeCase: c.challengeCase === true,
    input: c.input ?? null,
    admissionTimestamp: c.admissionTimestamp,
    labelProtocolVersion: c.labelProtocolVersion,
    partitionId: REAL_VALIDATION_PROFILE.partitionId,
    handling: {
      localEvaluation: true,
      redistribution: c.licenseStatus === 'license_verified' ? 'per_permission' : 'prohibited',
      productionUse: c.licenseStatus === 'license_verified' ? 'per_permission' : 'prohibited',
      supportsIndependenceClaim: c.provenanceStatus === 'source_verified',
    },
  }
  record.admissionRecordDigest = domainHash('DSH-REAL-CASE-ADMISSION-V1', record)
  return { ok: true, admission: record }
}

export function verifyAdmissionRecord(record) {
  if (!isObj(record) || !isDigest(record.admissionRecordDigest)) {
    return fail('real_admission_record_invalid')
  }
  const { admissionRecordDigest, ...body } = record
  if (domainHash('DSH-REAL-CASE-ADMISSION-V1', body) !== admissionRecordDigest) {
    return fail('real_admission_digest_mismatch', { caseId: record.caseId ?? null,
      note: 'any post-admission mutation of bytes/metadata/provenance/license invalidates admission' })
  }
  return { ok: true, caseId: record.caseId }
}

/** Export gate: unknown/restricted license footage never leaves locally. */
export function authorizeCaseExport(record, { purpose } = {}) {
  const v = verifyAdmissionRecord(record)
  if (!v.ok) return v
  if (purpose === 'local_evaluation') return { ok: true, caseId: record.caseId, purpose }
  if (record.licenseStatus !== 'license_verified') {
    return fail('real_case_export_denied_license', { caseId: record.caseId,
      licenseStatus: record.licenseStatus, purpose: purpose ?? null })
  }
  return { ok: true, caseId: record.caseId, purpose }
}

/**
 * B5 frozen corpus manifest: admission policy committed up front, every
 * admitted case visible (excluded ones included, with reasons), duplicate
 * content and near-duplicate-as-independent-source rejected, per-source
 * clip cap enforced so one creator cannot masquerade as many sources.
 */
export function buildRealCorpus({ version = 1, admissions = [], admissionPolicy, exclusions = [] } = {}) {
  if (!Array.isArray(admissions) || !admissions.length) return fail('real_corpus_empty')
  if (!isObj(admissionPolicy) || !str(admissionPolicy.policyId, 64) ||
      !Number.isFinite(admissionPolicy.windowStart) || !Number.isFinite(admissionPolicy.windowEnd)) {
    return fail('real_corpus_admission_policy_incomplete',
      { note: 'declared admission window and policy must be committed before evaluation' })
  }
  const policy = { ...REAL_VALIDATION_PROFILE.policy,
    ...(isObj(admissionPolicy.thresholds) ? admissionPolicy.thresholds : {}) }
  const seenIds = new Set(), seenContent = new Set(), perSource = new Map(), nearDup = new Map()
  for (const a of admissions) {
    const v = verifyAdmissionRecord(a)
    if (!v.ok) return v
    if (seenIds.has(a.caseId)) return fail('real_corpus_duplicate_case_id', { caseId: a.caseId })
    seenIds.add(a.caseId)
    const contentKey = `${a.dimension}:${a.contentDigest}`
    if (seenContent.has(contentKey)) return fail('real_corpus_duplicate_content', { caseId: a.caseId })
    seenContent.add(contentKey)
    if (a.admissionTimestamp < admissionPolicy.windowStart ||
        a.admissionTimestamp > admissionPolicy.windowEnd) {
      return fail('real_corpus_case_outside_admission_window', { caseId: a.caseId })
    }
    perSource.set(a.sourceGroupId, (perSource.get(a.sourceGroupId) || 0) + 1)
    if (perSource.get(a.sourceGroupId) > policy.maxClipsPerSourceGroup) {
      return fail('real_corpus_source_group_clip_cap_exceeded',
        { sourceGroupId: a.sourceGroupId, cap: policy.maxClipsPerSourceGroup,
          note: 'near-duplicates / same-source clips are not independent sources' })
    }
    if (a.nearDuplicateGroupId) {
      const prev = nearDup.get(a.nearDuplicateGroupId)
      if (prev && prev !== a.sourceGroupId) {
        return fail('real_corpus_near_duplicate_split_across_sources',
          { nearDuplicateGroupId: a.nearDuplicateGroupId,
            note: 'perceptual near-duplicates must share one source group, not inflate independence' })
      }
      nearDup.set(a.nearDuplicateGroupId, a.sourceGroupId)
    }
  }
  const exclusionRows = []
  for (const e of (Array.isArray(exclusions) ? exclusions : [])) {
    if (!seenIds.has(e?.caseId) || !str(e?.reasonCode, 64)) {
      return fail('real_corpus_exclusion_incomplete', { caseId: e?.caseId ?? null })
    }
    exclusionRows.push({ caseId: e.caseId, reasonCode: e.reasonCode })
  }
  const sorted = [...admissions].sort((x, y) => x.caseId.localeCompare(y.caseId))
  const manifestBody = {
    kind: 'real_corpus_manifest', version,
    scope: REAL_VALIDATION_PROFILE.scope, partitionId: REAL_VALIDATION_PROFILE.partitionId,
    admissionPolicy: {
      policyId: admissionPolicy.policyId,
      windowStart: admissionPolicy.windowStart, windowEnd: admissionPolicy.windowEnd,
      thresholds: policy,
    },
    cases: sorted, exclusions: exclusionRows,
    caseCount: sorted.length,
    sourceGroupCount: new Set(sorted.map(a => a.sourceGroupId)).size,
    sessionCount: new Set(sorted.map(a => a.sessionId)).size,
    challengeCaseCount: sorted.filter(a => a.challengeCase).length,
  }
  return { ok: true, manifest: { ...manifestBody,
    corpusManifestDigest: domainHash('DSH-REAL-CORPUS-MANIFEST-V1', manifestBody) } }
}

export function verifyRealCorpusManifest(manifest) {
  if (!isObj(manifest) || manifest.kind !== 'real_corpus_manifest') {
    return fail('real_corpus_manifest_invalid')
  }
  if (manifest.scope !== REAL_VALIDATION_PROFILE.scope) {
    return fail('real_corpus_scope_mismatch', { scope: manifest.scope ?? null,
      note: 'scope is part of evidence identity; stripping/rewriting it rejects the evidence' })
  }
  const { corpusManifestDigest, ...body } = manifest
  if (domainHash('DSH-REAL-CORPUS-MANIFEST-V1', body) !== corpusManifestDigest) {
    return fail('real_corpus_manifest_digest_mismatch',
      { note: 'removing difficult cases after results fails corpus integrity' })
  }
  for (const a of manifest.cases || []) {
    const v = verifyAdmissionRecord(a)
    if (!v.ok) return v
  }
  return { ok: true, corpusManifestDigest }
}

/**
 * Blind labeling: per-case label records from independent labelers.
 * Initial labels are preserved permanently; adjudication is a separate
 * record, never a replacement. Single-labeler cases are downgraded.
 * Labels are sealed by digest commitment before any verifier run.
 */
export function sealLabels({ manifest, labelRecords = [], labelProtocolVersion } = {}) {
  const mv = verifyRealCorpusManifest(manifest)
  if (!mv.ok) return mv
  if (!str(labelProtocolVersion, 64)) return fail('real_label_protocol_missing')
  const caseIds = new Set(manifest.cases.map(c => c.caseId))
  const excluded = new Set((manifest.exclusions || []).map(e => e.caseId))
  const byCase = new Map()
  for (const r of (Array.isArray(labelRecords) ? labelRecords : [])) {
    if (!isObj(r) || !caseIds.has(r.caseId)) return fail('real_label_unknown_case', { caseId: r?.caseId ?? null })
    if (!str(r.labelerId, 128) || typeof r.label !== 'string' || !r.label) {
      return fail('real_label_record_incomplete', { caseId: r.caseId })
    }
    if ('verifierConfidence' in r || 'verifierPrediction' in r || 'verifierOutput' in r) {
      return fail('real_labeler_received_verifier_output', { caseId: r.caseId,
        note: 'labelers must not see verifier confidence/predictions (protocol violation)' })
    }
    if (r.labelProtocolVersion && r.labelProtocolVersion !== labelProtocolVersion) {
      return fail('real_label_protocol_version_mismatch', { caseId: r.caseId })
    }
    byCase.set(r.caseId, [...(byCase.get(r.caseId) || []), r])
  }
  const sealedCases = {}
  for (const c of manifest.cases) {
    if (excluded.has(c.caseId)) continue
    const rows = byCase.get(c.caseId) || []
    if (!rows.length) return fail('real_case_unlabeled', { caseId: c.caseId,
      note: 'every non-excluded case needs labels before sealing; denominator discipline' })
    const labelers = new Set(rows.map(r => r.labelerId))
    if (labelers.size !== rows.length) return fail('real_label_duplicate_labeler', { caseId: c.caseId })
    const initials = rows.map(r => ({ labelerId: r.labelerId, label: r.label }))
      .sort((x, y) => x.labelerId.localeCompare(y.labelerId))
    const distinct = new Set(initials.map(i => i.label))
    sealedCases[c.caseId] = {
      caseId: c.caseId, dimension: c.dimension,
      initialLabels: initials,
      labelerCount: initials.length,
      labelReliability: initials.length >= 2 ? 'multi_labeler' : 'single_labeler_unconfirmed',
      agreementStatus: initials.length < 2 ? 'single_labeler'
        : distinct.size === 1 ? 'agreed' : 'disagreement',
    }
  }
  const sealedBody = {
    kind: 'sealed_labels', corpusManifestDigest: manifest.corpusManifestDigest,
    labelProtocolVersion, cases: sealedCases,
  }
  return { ok: true, sealed: { ...sealedBody,
    sealedLabelsDigest: domainHash('DSH-REAL-SEALED-LABELS-V1', sealedBody) } }
}

/** Adjudication appends a separate record; initials stay untouched. */
export function adjudicateLabel(sealed, { caseId, adjudicatedLabel, adjudicationReason,
  adjudicatorId, adjudicatorProtocolVersion } = {}) {
  const entry = sealed?.cases?.[caseId]
  if (!entry) return fail('real_adjudication_unknown_case', { caseId: caseId ?? null })
  if (entry.agreementStatus !== 'disagreement') {
    return fail('real_adjudication_not_required', { caseId, agreementStatus: entry.agreementStatus })
  }
  if (!str(adjudicatedLabel, 64) || !str(adjudicationReason, 256) || !str(adjudicatorId, 128)) {
    return fail('real_adjudication_incomplete', { caseId })
  }
  if (entry.initialLabels.some(i => i.labelerId === adjudicatorId)) {
    return fail('real_adjudicator_not_independent', { caseId })
  }
  const next = structuredClone(sealed)
  next.cases[caseId] = { ...entry, adjudication: {
    adjudicatedLabel, adjudicationReason, adjudicatorId,
    adjudicatorProtocolVersion: str(adjudicatorProtocolVersion, 64) || null,
    initialLabelsPreserved: true,
  } }
  const { sealedLabelsDigest, ...body } = next
  next.sealedLabelsDigest = domainHash('DSH-REAL-SEALED-LABELS-V1', body)
  next.supersedesSealedLabelsDigest = sealed.sealedLabelsDigest
  return { ok: true, sealed: next }
}

function finalLabelOf(entry) {
  if (entry.agreementStatus === 'agreed' || entry.agreementStatus === 'single_labeler') {
    return entry.initialLabels[0].label
  }
  return entry.adjudication?.adjudicatedLabel ?? null // unresolved disagreement
}

/** Agreement statistics derived by the evaluator, never caller-supplied.
 *  Raw agreement alone is an incomplete report (prevalence abuse). */
export function deriveAgreement(sealed) {
  const byDim = {}
  for (const entry of Object.values(sealed?.cases || {})) {
    const d = byDim[entry.dimension] ??= {
      dimension: entry.dimension, cases: 0, multiLabelerCases: 0, singleLabelerCases: 0,
      agreed: 0, disagreements: 0, unresolvedDisagreements: 0, abstentions: 0,
      pairs: [], // first two labelers, deterministic order
    }
    d.cases++
    if (entry.labelerCount >= 2) {
      d.multiLabelerCases++
      const [a, b] = entry.initialLabels
      d.pairs.push([a.label, b.label])
      if (entry.agreementStatus === 'agreed') d.agreed++
      else {
        d.disagreements++
        if (!entry.adjudication) d.unresolvedDisagreements++
      }
    } else d.singleLabelerCases++
    if (entry.initialLabels.some(i => i.label === 'unobservable' || i.label === 'abstain')) {
      d.abstentions++
    }
  }
  const dimensions = {}
  for (const [name, d] of Object.entries(byDim)) {
    const n = d.pairs.length
    let kappa = null, ac1 = null, positiveAgreement = null, negativeAgreement = null, rawAgreement = null
    if (n > 0) {
      const labels = [...new Set(d.pairs.flat())]
      const agree = d.pairs.filter(([a, b]) => a === b).length
      rawAgreement = round6(agree / n)
      // Cohen's kappa (nominal, two labelers).
      let pe = 0
      for (const l of labels) {
        const pa = d.pairs.filter(([a]) => a === l).length / n
        const pb = d.pairs.filter(([, b]) => b === l).length / n
        pe += pa * pb
      }
      kappa = pe >= 1 ? null : round6((rawAgreement - pe) / (1 - pe))
      // Gwet's AC1 (prevalence-resistant companion).
      let peAc1 = 0
      for (const l of labels) {
        const pi = (d.pairs.filter(([a]) => a === l).length +
          d.pairs.filter(([, b]) => b === l).length) / (2 * n)
        peAc1 += pi * (1 - pi)
      }
      peAc1 = labels.length > 1 ? peAc1 / (labels.length - 1) : 0
      ac1 = peAc1 >= 1 ? null : round6((rawAgreement - peAc1) / (1 - peAc1))
      // Positive/negative agreement on the binary projection (first label
      // class seen as positive is ill-defined; use per-class max/min is
      // wrong too — report agreement for the two most frequent classes
      // only when binary, else null with explicit reason).
      if (labels.length === 2) {
        const [pos, neg] = labels
        const a = d.pairs.filter(([x, y]) => x === pos && y === pos).length
        const dd = d.pairs.filter(([x, y]) => x === neg && y === neg).length
        const bc = n - a - dd
        positiveAgreement = 2 * a + bc ? round6(2 * a / (2 * a + bc)) : null
        negativeAgreement = 2 * dd + bc ? round6(2 * dd / (2 * dd + bc)) : null
      }
    }
    dimensions[name] = {
      dimension: name, cases: d.cases,
      multiLabelerCases: d.multiLabelerCases, singleLabelerCases: d.singleLabelerCases,
      multiLabelerCoverage: d.cases ? round6(d.multiLabelerCases / d.cases) : null,
      rawAgreement, kappa, ac1, positiveAgreement, negativeAgreement,
      disagreements: d.disagreements, unresolvedDisagreements: d.unresolvedDisagreements,
      abstentionRate: d.cases ? round6(d.abstentions / d.cases) : null,
      reportComplete: n > 0 && kappa !== null && ac1 !== null,
    }
  }
  return dimensions
}

/**
 * B2+B3 sealed evaluation. State machine enforced in code order:
 * labels must be sealed (digest-committed) before the verifier runs;
 * raw outcomes are finalized and committed before labels unseal;
 * statistics are derived after unsealing. The verifier projection
 * contains no label, labeler, disagreement, or selection rationale.
 * executeCase is injected (tool layer runs registered verifiers).
 */
export function runRealEvaluation({ manifest, sealed, thresholdProfileDigest, verifierIdentity,
  evaluatorIdentity, environment = {}, executeCase, provenance = 'local', ...rest } = {}) {
  for (const k of DERIVED_KEYS) {
    if (k in rest) return fail('real_caller_supplied_statistics_rejected', { field: k })
  }
  if (provenance !== 'local') {
    return fail('real_provenance_upgrade_rejected', { provenance,
      note: 'local evaluator cannot mint host_attested validation' })
  }
  const mv = verifyRealCorpusManifest(manifest)
  if (!mv.ok) return mv
  if (!isObj(sealed) || sealed.kind !== 'sealed_labels' ||
      sealed.corpusManifestDigest !== manifest.corpusManifestDigest) {
    return fail('real_labels_not_sealed_for_this_corpus',
      { note: 'labels must be sealed against this exact corpus manifest before evaluation' })
  }
  const { sealedLabelsDigest, supersedesSealedLabelsDigest, ...sealedBody } = sealed
  if (domainHash('DSH-REAL-SEALED-LABELS-V1', sealedBody) !== sealedLabelsDigest) {
    return fail('real_sealed_labels_digest_mismatch',
      { note: 'swapping/changing a sealed label fails unseal verification' })
  }
  if (!isDigest(thresholdProfileDigest)) return fail('real_threshold_profile_digest_missing')
  if (!isDigest(verifierIdentity?.codeDigest) || !isDigest(evaluatorIdentity?.codeDigest)) {
    return fail('real_identity_incomplete',
      { note: 'verifier and evaluator code digests required; version labels alone do not bind identity' })
  }
  if (typeof executeCase !== 'function') return fail('real_executor_missing')
  const excluded = new Map((manifest.exclusions || []).map(e => [e.caseId, e.reasonCode]))
  const transitions = ['admitted', 'labels_sealed', 'evaluation_running']
  // Deterministic opaque ordering: sorted by admission digest, not by
  // difficulty, label, or admission order.
  const ordered = [...manifest.cases].sort((x, y) =>
    x.admissionRecordDigest.localeCompare(y.admissionRecordDigest))
  const outcomes = []
  for (const c of ordered) {
    if (excluded.has(c.caseId)) {
      outcomes.push({ caseId: c.caseId, dimension: c.dimension,
        terminalState: 'excluded_by_pre_registered_rule', prediction: null,
        reasonCode: excluded.get(c.caseId) })
      continue
    }
    // Verifier projection: production-equivalent fields only.
    const visible = {
      caseId: c.caseId, dimension: c.dimension, contentDigest: c.contentDigest,
      contentLength: c.contentLength, mediaMetadata: c.mediaMetadata,
      input: c.input ?? null,
    }
    let result
    try { result = executeCase(visible) } catch (e) {
      result = { terminalState: 'execution_failed',
        reasonCode: str(e?.code || e?.message, 64) || 'executor_threw' }
    }
    if (!isObj(result)) result = { terminalState: 'execution_failed', reasonCode: 'executor_returned_non_object' }
    for (const k of LABEL_KEYS) {
      if (k in result) return fail('real_label_leakage_in_verifier_output', { caseId: c.caseId, field: k })
    }
    let terminalState = result.terminalState ||
      (result.prediction !== undefined ? 'evaluated' : 'not_evaluated')
    if (!REAL_VALIDATION_PROFILE.terminalStates.includes(terminalState)) {
      return fail('real_terminal_state_invalid', { caseId: c.caseId, terminalState })
    }
    if (terminalState === 'excluded_by_pre_registered_rule') {
      return fail('real_post_run_exclusion_rejected', { caseId: c.caseId,
        note: 'exclusions are pre-registered in the frozen manifest only' })
    }
    outcomes.push({ caseId: c.caseId, dimension: c.dimension, terminalState,
      prediction: terminalState === 'evaluated' ? result.prediction : null,
      reasonCode: result.reasonCode ? str(result.reasonCode, 64) : null })
  }
  transitions.push('raw_outcomes_finalized')
  const rawOutcomesDigest = domainHash('DSH-REAL-RAW-OUTCOMES-V1', outcomes)
  transitions.push('outcomes_committed')
  // --- labels unseal only now ---
  transitions.push('labels_unsealed')
  const policy = manifest.admissionPolicy.thresholds
  const agreement = deriveAgreement(sealed)
  const dimensions = deriveRealStatistics(manifest, outcomes, sealed, policy)
  transitions.push('evaluation_reconciled', 'report_finalized')
  const evidence = {}
  for (const name of Object.keys(dimensions)) {
    evidence[name] = {
      dimension: name, scope: REAL_VALIDATION_PROFILE.scope,
      evidenceDigest: domainHash('DSH-REAL-EVIDENCE-V1', {
        dimension: name, scope: REAL_VALIDATION_PROFILE.scope,
        verifierCodeDigest: verifierIdentity.codeDigest,
        thresholdProfileDigest, corpusManifestDigest: manifest.corpusManifestDigest,
        sealedLabelsDigest, rawOutcomesDigest,
        evaluatorCodeDigest: evaluatorIdentity.codeDigest,
      }),
    }
  }
  const recordBody = {
    kind: 'real_validation_record', scope: REAL_VALIDATION_PROFILE.scope,
    provenance: 'local', hostAttested: false,
    corpusManifestDigest: manifest.corpusManifestDigest, sealedLabelsDigest,
    labelProtocolVersion: sealed.labelProtocolVersion, thresholdProfileDigest,
    verifierIdentity: { verifierId: str(verifierIdentity.verifierId, 64),
      version: verifierIdentity.version ?? null, codeDigest: verifierIdentity.codeDigest },
    evaluatorIdentity: { evaluatorId: str(evaluatorIdentity.evaluatorId, 64) ||
      REAL_VALIDATION_PROFILE.evaluatorId,
      version: evaluatorIdentity.version ?? REAL_VALIDATION_PROFILE.evaluatorVersion,
      codeDigest: evaluatorIdentity.codeDigest },
    environmentDigest: domainHash('DSH-REAL-ENVIRONMENT-V1', environment), environment,
    stateTransitions: transitions,
    rawOutcomes: outcomes, rawOutcomesDigest,
    agreement, dimensions, evidence,
    claimCeiling: 'real_validated_bounded',
    populationGeneralizationClaim: false, automaticRepairAuthorized: false,
  }
  recordBody.derivedStatisticsDigest = domainHash('DSH-REAL-STATISTICS-V1',
    { agreement, dimensions, evidence })
  return { ok: true, record: { ...recordBody,
    evaluationRunDigest: domainHash('DSH-REAL-EVALUATION-RUN-V1', recordBody) } }
}

function deriveRealStatistics(manifest, outcomes, sealed, policy) {
  const byDim = {}
  const caseById = new Map(manifest.cases.map(c => [c.caseId, c]))
  for (const o of outcomes) {
    const d = byDim[o.dimension] ??= {
      dimension: o.dimension, manifestCount: 0, terminal: {}, classes: {},
      classEvaluated: 0, sourceGroups: new Set(), sessions: new Set(),
      multiLabelerEvaluated: 0, unresolvedDisagreement: 0, unobservable: 0,
      frameCountClaimed: 0,
    }
    d.manifestCount++
    d.terminal[o.terminalState] = (d.terminal[o.terminalState] || 0) + 1
    if (o.terminalState !== 'evaluated') continue
    const admission = caseById.get(o.caseId)
    const entry = sealed.cases[o.caseId]
    const label = finalLabelOf(entry)
    if (label === null) { d.unresolvedDisagreement++; continue }
    if (label === 'unobservable' || label === 'abstain') { d.unobservable++; continue }
    // Cluster-aware denominator: one clip = one observation, however many
    // frames were sampled. Independence counted at source/session level.
    d.sourceGroups.add(admission.sourceGroupId)
    d.sessions.add(admission.sessionId)
    if (entry.labelReliability === 'multi_labeler') d.multiLabelerEvaluated++
    if (typeof o.prediction === 'string') {
      d.classEvaluated++
      for (const cls of new Set([label, o.prediction])) d.classes[cls] ??= { tp: 0, fp: 0, tn: 0, fn: 0 }
      for (const [cls, m] of Object.entries(d.classes)) {
        if (o.prediction === cls && label === cls) m.tp++
        else if (o.prediction === cls) m.fp++
        else if (label === cls) m.fn++
        else m.tn++
      }
    }
  }
  const dimensions = {}
  for (const [name, d] of Object.entries(byDim)) {
    const evaluated = d.terminal.evaluated || 0
    const classes = {}
    for (const [cls, m] of Object.entries(d.classes)) {
      m.tn = d.classEvaluated - m.tp - m.fp - m.fn
      const errors = m.fp + m.fn, n = m.tp + m.fp + m.tn + m.fn
      classes[cls] = { ...m, evaluated: n, classSamples: m.tp + m.fn,
        errorRate: n ? round6(errors / n) : null,
        errorRateWilson: wilsonInterval(errors, n, policy.wilsonZ) }
    }
    dimensions[name] = {
      dimension: name, scope: REAL_VALIDATION_PROFILE.scope,
      manifestCount: d.manifestCount,
      terminal: Object.fromEntries(REAL_VALIDATION_PROFILE.terminalStates
        .map(s => [s, d.terminal[s] || 0])),
      coverage: d.manifestCount ? round6(evaluated / d.manifestCount) : null,
      independentObservations: d.classEvaluated,
      sourceGroupCount: d.sourceGroups.size, sessionCount: d.sessions.size,
      multiLabelerEvaluated: d.multiLabelerEvaluated,
      unresolvedDisagreement: d.unresolvedDisagreement, unobservable: d.unobservable,
      classes,
    }
  }
  return dimensions
}

export function verifyRealValidationRecord(record, { manifest, sealed } = {}) {
  if (!isObj(record) || record.kind !== 'real_validation_record') {
    return fail('real_validation_record_invalid')
  }
  const { evaluationRunDigest, ...body } = record
  if (domainHash('DSH-REAL-EVALUATION-RUN-V1', body) !== evaluationRunDigest) {
    return fail('real_validation_record_digest_mismatch')
  }
  if (record.scope !== REAL_VALIDATION_PROFILE.scope || record.provenance !== 'local' ||
      record.hostAttested !== false || record.automaticRepairAuthorized !== false) {
    return fail('real_validation_scope_or_provenance_violation',
      { note: 'scope stripped/rewritten, provenance upgraded, or repair authority smuggled in' })
  }
  const expected = REAL_VALIDATION_PROFILE.states
  if (JSON.stringify(record.stateTransitions) !== JSON.stringify(expected)) {
    return fail('real_validation_state_machine_violation',
      { stateTransitions: record.stateTransitions ?? null })
  }
  if (domainHash('DSH-REAL-RAW-OUTCOMES-V1', record.rawOutcomes) !== record.rawOutcomesDigest) {
    return fail('real_raw_outcomes_digest_mismatch')
  }
  if (manifest) {
    if (record.corpusManifestDigest !== manifest.corpusManifestDigest) {
      return fail('real_record_corpus_mismatch')
    }
    const ids = record.rawOutcomes.map(o => o.caseId)
    if (ids.length !== manifest.cases.length || new Set(ids).size !== ids.length ||
        manifest.cases.some(c => !ids.includes(c.caseId))) {
      return fail('real_denominator_incomplete',
        { manifestCount: manifest.cases.length, outcomeCount: ids.length })
    }
    if (sealed) {
      const policy = manifest.admissionPolicy.thresholds
      const agreement = deriveAgreement(sealed)
      const dimensions = deriveRealStatistics(manifest, record.rawOutcomes, sealed, policy)
      if (domainHash('DSH-REAL-STATISTICS-V1',
          { agreement, dimensions, evidence: record.evidence }) !== record.derivedStatisticsDigest) {
        return fail('real_statistics_not_derivable_from_raw_outcomes')
      }
    }
  }
  return { ok: true, evaluationRunDigest }
}

/**
 * Synthetic-vs-real gap, per dimension per class, with uncertainty.
 * Denominators are never merged; insufficient real samples are an
 * explicit state, not a silent pass. Caller gap statistics rejected.
 */
export function syntheticRealGap({ syntheticRecord, realRecord, policy } = {}) {
  const p = { ...REAL_VALIDATION_PROFILE.policy, ...(isObj(policy) ? policy : {}) }
  if (!isObj(syntheticRecord) || syntheticRecord.scope !== 'synthetic_only') {
    return fail('gap_synthetic_record_scope_invalid',
      { note: 'synthetic side must be a Round 29 synthetic_only calibration record' })
  }
  const rv = verifyRealValidationRecord(realRecord)
  if (!rv.ok) return rv
  const dimensions = {}
  for (const [name, rd] of Object.entries(realRecord.dimensions)) {
    const sd = syntheticRecord.dimensions?.[name]
    if (!sd) { dimensions[name] = { status: 'not_comparable', reasons: ['dimension_absent_in_synthetic'] }; continue }
    const classes = {}
    for (const [cls, rc] of Object.entries(rd.classes)) {
      const sc = sd.classes?.[cls]
      if (!sc) { classes[cls] = { status: 'not_comparable', reasons: ['class_absent_in_synthetic'] }; continue }
      if (rc.classSamples < p.minRealCasesPerClass) {
        classes[cls] = { status: 'insufficient_real_samples',
          realClassSamples: rc.classSamples, required: p.minRealCasesPerClass,
          syntheticErrorRate: sc.errorRate, realErrorRate: rc.errorRate }
        continue
      }
      const gap = round6(Math.abs((rc.errorRate ?? 0) - (sc.errorRate ?? 0)))
      // Conservative gap uncertainty: sum of Wilson half-widths. Overlapping
      // intervals are NOT treated as equivalence proof.
      const halfWidth = w => w.upper === null ? null : (w.upper - w.lower) / 2
      const rh = halfWidth(rc.errorRateWilson), sh = halfWidth(sc.errorRateWilson)
      const gapUpperBound = rh === null || sh === null ? null : round6(gap + rh + sh)
      classes[cls] = {
        status: gap > p.maxSyntheticRealGap ? 'gap_above_ceiling'
          : gapUpperBound === null || gapUpperBound > p.maxSyntheticRealGap
            ? 'insufficient_precision' : 'gap_within_ceiling',
        syntheticErrorRate: sc.errorRate, realErrorRate: rc.errorRate,
        gap, gapUpperBound, ceiling: p.maxSyntheticRealGap,
        denominatorsMerged: false,
      }
    }
    const statuses = Object.values(classes).map(c => c.status)
    dimensions[name] = {
      dimension: name, classes,
      status: statuses.includes('gap_above_ceiling') ? 'gap_above_ceiling'
        : statuses.includes('insufficient_real_samples') ? 'insufficient_real_samples'
        : statuses.includes('insufficient_precision') ? 'insufficient_precision'
        : statuses.includes('not_comparable') ? 'not_comparable' : 'gap_within_ceiling',
    }
  }
  return { ok: true, dimensions, scope: 'synthetic_vs_real_gap',
    note: 'synthetic and real denominators are never merged into one accuracy' }
}

/**
 * B6 promotion: per-dimension, append-only, exact identity binding.
 * Tiers: real_challenge_observed < real_validated_bounded <<
 * real_validated_representative (unreachable at tens-of-clips scale).
 * Promotion never authorizes automatic repair.
 */
export function evaluatePromotion({ realRecord, syntheticRecord, dimension, now,
  verifierIdentity, thresholdProfileDigest, labelProtocolVersion } = {}) {
  const rv = verifyRealValidationRecord(realRecord)
  if (!rv.ok) return rv
  if (!Number.isFinite(now)) return fail('promotion_now_required',
    { note: 'expiry is evaluated against an explicit timestamp; no silent renewal' })
  const dim = realRecord.dimensions?.[dimension]
  if (!dim) return fail('promotion_dimension_absent', { dimension: dimension ?? null })
  const p = REAL_VALIDATION_PROFILE.policy
  const reasons = []
  // Exact identity binding: any drift invalidates, schema sameness aside.
  if (verifierIdentity?.codeDigest !== realRecord.verifierIdentity.codeDigest) {
    reasons.push('verifier_identity_changed')
  }
  if (thresholdProfileDigest !== realRecord.thresholdProfileDigest) {
    reasons.push('threshold_profile_changed')
  }
  if (labelProtocolVersion !== realRecord.labelProtocolVersion) {
    reasons.push('label_protocol_changed')
  }
  const agreement = realRecord.agreement?.[dimension]
  const classRows = Object.values(dim.classes)
  const minClassSamples = classRows.length
    ? Math.min(...classRows.map(c => c.classSamples)) : 0
  if (!classRows.length || minClassSamples < p.minRealCasesPerClass) {
    reasons.push('insufficient_real_cases_per_class')
  }
  if (dim.sourceGroupCount < p.minSourceGroups) reasons.push('insufficient_source_groups')
  if (dim.sessionCount < p.minSessions) reasons.push('insufficient_sessions')
  if (!agreement?.reportComplete) reasons.push('agreement_report_incomplete')
  else {
    if (agreement.multiLabelerCoverage < p.minMultiLabelerCoverage) {
      reasons.push('insufficient_multi_labeler_coverage')
    }
    if (agreement.kappa === null || agreement.kappa < p.minKappa) reasons.push('kappa_below_floor')
    if (agreement.ac1 === null || agreement.ac1 < p.minAc1) reasons.push('ac1_below_floor')
    if (agreement.positiveAgreement !== null && agreement.positiveAgreement < p.minPositiveAgreement) {
      reasons.push('positive_agreement_below_floor')
    }
    if (agreement.negativeAgreement !== null && agreement.negativeAgreement < p.minNegativeAgreement) {
      reasons.push('negative_agreement_below_floor')
    }
    if (agreement.unresolvedDisagreements > 0) reasons.push('unresolved_disagreements_present')
  }
  if (classRows.some(c => c.errorRateWilson.upper === null ||
      c.errorRateWilson.upper > p.maxRealErrorWilsonUpper)) {
    reasons.push('real_error_wilson_upper_above_ceiling')
  }
  let gapStatus = 'not_evaluated'
  if (syntheticRecord) {
    const gap = syntheticRealGap({ syntheticRecord, realRecord })
    if (!gap.ok) return gap
    gapStatus = gap.dimensions[dimension]?.status || 'not_comparable'
    if (gapStatus !== 'gap_within_ceiling') reasons.push(`synthetic_real_${gapStatus}`)
  } else reasons.push('synthetic_gap_not_evaluated')
  const identityBroken = reasons.some(r => r.endsWith('_changed'))
  const tier = identityBroken ? 'real_validation_demoted'
    : reasons.length ? 'real_challenge_observed' : 'real_validated_bounded'
  const promotion = {
    kind: 'real_promotion', dimension, tier, reasons,
    scope: REAL_VALIDATION_PROFILE.scope,
    corpusManifestDigest: realRecord.corpusManifestDigest,
    evaluationRunDigest: realRecord.evaluationRunDigest,
    evidenceDigest: realRecord.evidence[dimension].evidenceDigest,
    verifierCodeDigest: realRecord.verifierIdentity.codeDigest,
    thresholdProfileDigest: realRecord.thresholdProfileDigest,
    labelProtocolVersion: realRecord.labelProtocolVersion,
    gapStatus, issuedAt: now,
    expiresAt: now + p.promotionExpiryDays * 86400000,
    automaticRepairAuthorized: false, hostAttested: false,
    claim: tier === 'real_validated_bounded'
      ? 'bounded real-footage challenge evaluation passed on the documented corpus; ' +
        'does not establish population-wide generalization'
      : 'exploratory real-footage evidence only',
  }
  promotion.promotionDigest = domainHash('DSH-REAL-PROMOTION-V1', promotion)
  return { ok: true, promotion }
}

export function createPromotionRegistry() {
  return { entries: [], headDigest: null }
}
/** Append-only: demotions/expired/failures retained; hiding a newer
 *  failed evaluation behind an older promotion is detected. */
export function recordPromotion(registry, promotion) {
  if (!isObj(promotion) || promotion.kind !== 'real_promotion') {
    return fail('promotion_record_invalid')
  }
  const { promotionDigest, ...body } = promotion
  if (domainHash('DSH-REAL-PROMOTION-V1', body) !== promotionDigest) {
    return fail('promotion_digest_mismatch')
  }
  if (registry.entries.some(e => e.promotionDigest === promotionDigest)) {
    return fail('promotion_already_recorded')
  }
  const entry = { promotionDigest, dimension: promotion.dimension, tier: promotion.tier,
    evaluationRunDigest: promotion.evaluationRunDigest,
    verifierCodeDigest: promotion.verifierCodeDigest,
    prevHeadDigest: registry.headDigest }
  entry.entryDigest = domainHash('DSH-REAL-PROMOTION-REGISTRY-ENTRY-V1', entry)
  registry.entries.push(entry)
  registry.headDigest = entry.entryDigest
  return { ok: true, entry }
}
export function currentPromotion(registry, { dimension, now, verifierCodeDigest,
  thresholdProfileDigest, labelProtocolVersion } = {}) {
  const rows = registry.entries.filter(e => e.dimension === dimension)
  if (!rows.length) return { status: 'real_validation_pending', dimension }
  const latest = rows[rows.length - 1]
  return { status: 'recorded', dimension, latestTier: latest.tier,
    promotionDigest: latest.promotionDigest,
    note: 'latest attempt is authoritative; older promotions never cover newer demotions' }
}

/** Freshness + binding check at consumption time (E19-E22). */
export function verifyPromotionFreshness(promotion, { now, verifierCodeDigest,
  thresholdProfileDigest, labelProtocolVersion } = {}) {
  if (!isObj(promotion) || promotion.kind !== 'real_promotion') {
    return fail('promotion_record_invalid')
  }
  const { promotionDigest, ...body } = promotion
  if (domainHash('DSH-REAL-PROMOTION-V1', body) !== promotionDigest) {
    return fail('promotion_digest_mismatch')
  }
  if (promotion.scope !== REAL_VALIDATION_PROFILE.scope) return fail('promotion_scope_mismatch')
  if (verifierCodeDigest !== promotion.verifierCodeDigest) {
    return fail('promotion_verifier_changed', { note: 'no promotion inheritance across verifier versions' })
  }
  if (thresholdProfileDigest !== promotion.thresholdProfileDigest) {
    return fail('promotion_threshold_changed')
  }
  if (labelProtocolVersion !== promotion.labelProtocolVersion) {
    return fail('promotion_label_protocol_changed')
  }
  if (!Number.isFinite(now) || now > promotion.expiresAt) {
    return fail('promotion_expired', { expiresAt: promotion.expiresAt,
      note: 'absence of new failures is not new evidence; no silent renewal' })
  }
  return { ok: true, dimension: promotion.dimension, tier: promotion.tier }
}

/**
 * B7 scope enforcement at the repair gate. Consumes evidence objects,
 * not caller claims about scope. Synthetic evidence never substitutes
 * when policy requires real validation. Even fully satisfied, this is
 * eligibility evidence only — automatic repair stays prohibited.
 */
export function realScopeRepairEligibility({ requiredDimensions = [], policyRequiredScope,
  promotions = {}, now, verifierCodeDigest, thresholdProfileDigest, labelProtocolVersion } = {}) {
  if (!['synthetic_only', 'real_challenge_observed', 'real_validated_bounded']
      .includes(policyRequiredScope)) {
    return fail('repair_policy_scope_invalid', { policyRequiredScope: policyRequiredScope ?? null,
      note: 'scope must be explicit in repair authorization; omission rejects' })
  }
  const blocked = []
  for (const dim of requiredDimensions) {
    const promotion = promotions[dim]
    if (policyRequiredScope === 'synthetic_only') continue
    if (!promotion) { blocked.push({ dimension: dim, reason: 'real_evidence_missing_no_synthetic_fallback' }); continue }
    const fresh = verifyPromotionFreshness(promotion,
      { now, verifierCodeDigest, thresholdProfileDigest, labelProtocolVersion })
    if (!fresh.ok) { blocked.push({ dimension: dim, reason: fresh.code }); continue }
    if (promotion.dimension !== dim) {
      blocked.push({ dimension: dim, reason: 'promotion_dimension_mismatch' }); continue
    }
    if (policyRequiredScope === 'real_validated_bounded' &&
        promotion.tier !== 'real_validated_bounded') {
      blocked.push({ dimension: dim, reason: `tier_${promotion.tier}_below_policy` })
    }
  }
  return {
    ok: true, policyRequiredScope,
    scopeEligible: blocked.length === 0, blockedDimensions: blocked,
    automaticRepairAuthorized: false,
    note: 'real validation is evidence, not authority: repair still requires single-use ' +
      'authorization, exact evidence binding, strict no-regression re-verification, human approval',
    causalAttribution: 'not_established',
  }
}

/**
 * B8 namespace separation: production grades, calibration evidence,
 * generalization claims and operational authority never coerce.
 */
export function assessScopedClaim({ productionGrade, promotionTier, scope } = {}) {
  if (!scope) return fail('scoped_claim_scope_omitted',
    { note: 'omitting scope in a production grade claim rejects the claim' })
  if (scope !== 'synthetic_only' && scope !== REAL_VALIDATION_PROFILE.scope) {
    return fail('scoped_claim_scope_unknown', { scope })
  }
  if (productionGrade && promotionTier &&
      productionGrade === promotionTier) {
    return fail('scoped_claim_namespace_coercion_rejected')
  }
  return {
    ok: true, scope,
    productionGrade: productionGrade ?? null,
    generalizationTier: promotionTier ?? null,
    permittedClaim: scope === REAL_VALIDATION_PROFILE.scope &&
        promotionTier === 'real_validated_bounded'
      ? 'bounded_real_validation_claim'
      : 'local_result_only_no_generalization_claim',
    retroactiveUpgrade: false, automaticRepairAuthorized: false,
    note: 'pixel_verified does not imply real_validated; real validation never ' +
      'retroactively upgrades a historical artifact',
  }
}
