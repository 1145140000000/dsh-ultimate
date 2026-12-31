// Round 35 (GPT backend review R35-B01/B04/B05): commit protocol
// formalization. Visibility, durability and acknowledgment are three
// distinct concepts; bundle publication and receipt persistence are
// two filesystem operations and never collapse into one atomic
// "commit event". Classification is a pure function of durable
// observations only — never timestamps, never process memory, never
// "newest record wins". Disagreement between intent, bundle,
// manifest and receipt is indeterminate, not a coin flip.
export const COMMIT_PROTOCOL_VERSION = 'dsh-commit-protocol/1'

export const COMMIT_STATES = Object.freeze([
  'no_intent', 'intent_durable', 'bundle_visible_unacknowledged',
  'acknowledged', 'disagreement',
])

// Receipt must bind all of these; a receipt missing any binding is
// not an acknowledgment (R35-B01).
export const RECEIPT_REQUIRED_BINDINGS = Object.freeze([
  'operationId', 'intentDigest', 'bundleDigest', 'manifestDigest',
  'authorizationDigest', 'ownershipGeneration',
])

// Every filesystem mutation in the production lifecycle and its
// fencing requirement (R35-B04). Recovery and cleanup are not
// exceptions; a stale generation must not modify production state
// or recovery state.
export const MUTATION_INVENTORY = Object.freeze([
  'ledger_append', 'pending_state_update', 'commit_intent_persistence',
  'bundle_staging', 'bundle_publication_rename', 'receipt_publication',
  'manifest_creation_update', 'recovery_decision_persistence',
  'recovery_apply', 'artifact_deletion', 'orphan_cleanup',
  'temporary_directory_removal', 'ownership_transfer',
].map(mutation => Object.freeze({
  mutation, fencingRequired: true,
  checkPoint: 'mutation_boundary',
  staleGenerationEffect: 'denied_no_mutation',
})))

export function assertMutationFenced(mutation, {
  capabilityGeneration, currentGeneration,
} = {}) {
  const entry = MUTATION_INVENTORY.find(m => m.mutation === mutation)
  if (!entry) return { ok: false, code: 'mutation_not_in_inventory', mutation }
  if (!Number.isInteger(capabilityGeneration) ||
      !Number.isInteger(currentGeneration)) {
    return { ok: false, code: 'fencing_generation_unknown', mutation }
  }
  if (capabilityGeneration !== currentGeneration) {
    return { ok: false, code: 'stale_generation_fenced', mutation,
      capabilityGeneration, currentGeneration }
  }
  return { ok: true, mutation, generation: currentGeneration }
}

// Pure classification from durable observations. Inputs are booleans
// derived from filesystem/ledger evidence by the caller; this
// function owns the semantics so coordinator and tests share one
// table, while the independent verifier re-implements it.
export function classifyCommitObservation(obs = {}) {
  const {
    intentDurable = false, bundleVisible = false,
    receiptDurable = false, manifestMatchesBundle = null,
    receiptBindingsComplete = false, revokedBeforeIntent = false,
  } = obs
  const visibility = bundleVisible ? 'visible' : 'not_visible'
  const acknowledgment = receiptDurable && receiptBindingsComplete
    ? 'acknowledged' : 'unacknowledged'
  // Durability is never asserted here; it comes from the Round 35
  // durability qualification level of the environment.
  const base = { protocol: COMMIT_PROTOCOL_VERSION, visibility,
    acknowledgment, durability: 'per_environment_qualification',
    timestampsUsed: false }
  if (revokedBeforeIntent && (bundleVisible || receiptDurable)) {
    return { ...base, state: 'disagreement',
      classification: 'indeterminate',
      reason: 'publication_after_revocation' }
  }
  if (receiptDurable && !receiptBindingsComplete) {
    return { ...base, state: 'disagreement',
      classification: 'indeterminate',
      reason: 'receipt_bindings_incomplete' }
  }
  if (receiptDurable && !bundleVisible) {
    return { ...base, state: 'disagreement',
      classification: 'indeterminate',
      reason: 'receipt_without_visible_bundle' }
  }
  if (bundleVisible && manifestMatchesBundle === false) {
    return { ...base, state: 'disagreement',
      classification: 'indeterminate',
      reason: 'manifest_bundle_mismatch' }
  }
  if (bundleVisible && !intentDurable) {
    return { ...base, state: 'disagreement',
      classification: 'indeterminate',
      reason: 'visible_bundle_without_durable_intent' }
  }
  if (intentDurable && bundleVisible && receiptDurable &&
      manifestMatchesBundle === true) {
    return { ...base, state: 'acknowledged',
      classification: 'committed', reason: 'intent_bundle_receipt_agree' }
  }
  if (intentDurable && bundleVisible && !receiptDurable) {
    // Once publication is externally observable, recovery must not
    // pretend it never happened (GPT R35-B01).
    return { ...base, state: 'bundle_visible_unacknowledged',
      classification: 'indeterminate',
      reason: 'published_without_receipt' }
  }
  if (intentDurable && !bundleVisible) {
    return { ...base, state: 'intent_durable',
      classification: 'quarantined',
      reason: 'intent_without_publication' }
  }
  return { ...base, state: 'no_intent',
    classification: 'quarantined', reason: 'no_durable_intent' }
}

// Exhaustive crash-point enumeration (R35-B05): every combination of
// the three durable observations maps to exactly one classification.
export function enumerateCrashPoints() {
  const rows = []
  for (const intentDurable of [false, true]) {
    for (const bundleVisible of [false, true]) {
      for (const receiptDurable of [false, true]) {
        const r = classifyCommitObservation({
          intentDurable, bundleVisible, receiptDurable,
          manifestMatchesBundle: bundleVisible ? true : null,
          receiptBindingsComplete: receiptDurable,
        })
        rows.push({ intentDurable, bundleVisible, receiptDurable,
          state: r.state, classification: r.classification })
      }
    }
  }
  return rows
}
