// Round 46 independent fs-profile verifier (RB-46-07).
// Deliberately imports nothing from fs-profile.js or any
// production qualification logic: it re-derives profile
// classification, drift, probe/storage/concurrency outcomes
// and the D-label ceiling from raw observation records only.
// Missing raw records => indeterminate, never success.
import { createHash } from 'node:crypto'

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const sha = v => createHash('sha256').update(canon(v)).digest('hex')

const POLICY = {
  ext4: 'P0', xfs: 'P0', tmpfs: 'P0_negative_control',
  ext3: 'P1_conditional', btrfs: 'P1_conditional',
  zfs: 'P1_conditional', f2fs: 'P1_conditional',
  nfs: 'unsupported', nfs4: 'unsupported', cifs: 'unsupported',
  smb3: 'unsupported', fuse: 'unsupported', ramfs: 'unsupported',
  overlay: 'unsupported_unless_upper_qualified',
}
const REQUIRED_PROBES = [
  'file_create_write_fsync', 'directory_fsync',
  'same_directory_rename', 'directory_fsync_after_rename',
  'cross_directory_rename', 'source_directory_fsync',
  'destination_directory_fsync', 'replace_existing_destination',
  'o_excl_concurrent_create', 'unlink',
  'directory_fsync_after_unlink',
]

export function verifyFsQualification(raw) {
  const problems = []
  if (!raw || typeof raw !== 'object') {
    return Object.freeze({ verdict: 'indeterminate',
      problems: ['missing_raw_records'] })
  }
  const { profile, probes, storageResults, transactions, claimed } = raw
  if (!profile?.filesystem || !profile?.directory || !profile?.mount) {
    problems.push('missing_profile_raw_records')
  }
  // Re-derive classification from raw fs type + options.
  let classification = 'unknown'
  if (profile?.contradictions?.length) classification = 'unknown'
  else if ((profile?.mount?.mountOptions ?? []).includes('ro')) {
    classification = 'unsupported_readonly'
  } else {
    classification = POLICY[profile?.filesystem?.fsType] ?? 'unknown'
  }
  if (claimed?.profileClassification !== undefined &&
      claimed.profileClassification !== classification) {
    problems.push('classification_mismatch')
  }
  // Re-derive identity digest; forged digest rejected.
  if (profile) {
    const expected = sha({
      version: profile.version, operationDir: profile.operationDir,
      filesystem: profile.filesystem, mount: profile.mount,
      directory: profile.directory, classification,
    })
    if (profile.identityDigest !== expected) {
      problems.push('forged_or_stale_identity_digest')
    }
  }
  // Probe completeness: omissions are indeterminate.
  const obs = probes?.observations
  let probesOk = null
  if (!Array.isArray(obs)) problems.push('missing_probe_observations')
  else {
    const names = obs.map(o => o.operation)
    if (new Set(names).size !== names.length) {
      problems.push('duplicate_probe_observations')
    }
    for (const req of REQUIRED_PROBES) {
      if (!names.includes(req)) problems.push(`probe_omitted:${req}`)
    }
    probesOk = obs
      .filter(o => o.operation !== 'cross_filesystem_rename' ||
        o.code !== 'SAME_DEVICE')
      .every(o => o.ok === true)
    const xdev = obs.find(o => o.operation === 'cross_filesystem_rename')
    if (xdev && xdev.code !== 'SAME_DEVICE' &&
        (xdev.code !== 'EXDEV' || xdev.copyFallbackUsed !== false)) {
      problems.push('exdev_not_hard_refusal')
    }
    if (probes.provesPowerLossDurability !== false) {
      problems.push('probe_power_loss_overclaim')
    }
  }
  // Storage tiers re-derived; S0/S1 never become S3.
  let storagePressure = 'partially_tested'
  if (!Array.isArray(storageResults)) {
    problems.push('missing_storage_results')
  } else {
    const tiers = {}
    for (const r of storageResults) {
      if (tiers[r.tier]) problems.push('duplicate_storage_tier')
      tiers[r.tier] = r
      if (r.executed && r.noFalseCommit === false) {
        problems.push('storage_false_commit')
      }
    }
    if (tiers.S3?.executed && tiers.S3?.noFalseCommit) {
      storagePressure = 's3_executed'
    }
    if (claimed?.enospcQualified === true &&
        storagePressure !== 's3_executed') {
      problems.push('enospc_qualification_overclaim')
    }
  }
  // Concurrency contamination re-derived.
  if (Array.isArray(transactions)) {
    const bundles = new Set(); const receipts = new Set()
    for (const t of transactions) {
      if (t.bundleId && bundles.has(t.bundleId)) problems.push('bundle_cross_association')
      if (t.bundleId) bundles.add(t.bundleId)
      if (t.receiptId && receipts.has(t.receiptId)) problems.push('receipt_cross_association')
      if (t.receiptId) receipts.add(t.receiptId)
      if (t.classification === 'committed' && !t.independentlyVerified) {
        problems.push('false_commit')
      }
    }
  }
  // D-label ceiling: local evidence caps at D1; D3 never.
  const unsupported = ['unknown', 'unsupported', 'unsupported_readonly',
    'unsupported_unless_upper_qualified'].includes(classification)
  const ceiling = (unsupported || probesOk !== true) ? 'D0' : 'D1'
  const rank = { D0: 0, D1: 1, D2: 2, D3: 3 }
  if (claimed?.durabilityLabel !== undefined &&
      rank[claimed.durabilityLabel] > rank[ceiling] &&
      !(claimed.durabilityLabel === 'D2' &&
        raw.documentedQualification?.independent === true &&
        raw.documentedQualification?.scopeMatchesProfile === true &&
        raw.documentedQualification?.locallyAuthored !== true)) {
    problems.push('label_above_evidence_ceiling')
  }
  if (claimed?.powerLossProtocolStatus !== undefined &&
      claimed.powerLossProtocolStatus !== 'protocol_defined_not_executed') {
    problems.push('power_loss_protocol_status_forged')
  }
  const missing = problems.some(p => p.startsWith('missing_') ||
    p.startsWith('probe_omitted'))
  return Object.freeze({
    verdict: problems.length === 0 ? 'verified'
      : missing && problems.every(p => p.startsWith('missing_') ||
          p.startsWith('probe_omitted')) ? 'indeterminate' : 'rejected',
    classification, probesOk, storagePressure,
    durabilityCeiling: ceiling,
    powerLossProtocolStatus: 'protocol_defined_not_executed',
    problems: Object.freeze(problems),
    authorizes: false,
  })
}

// Drift re-derivation from two raw profiles.
export function verifyProfileDrift(before, after) {
  if (!before?.directory || !after?.directory) {
    return Object.freeze({ verdict: 'indeterminate', drift: [] })
  }
  const drift = []
  if (before.directory.stDev !== after.directory.stDev) drift.push('st_dev_changed')
  if (before.directory.stIno !== after.directory.stIno) drift.push('st_ino_changed')
  if ((before.mount?.mountId ?? null) !== (after.mount?.mountId ?? null)) drift.push('mount_id_changed')
  if (before.filesystem?.fsType !== after.filesystem?.fsType) drift.push('fs_type_changed')
  return Object.freeze({
    verdict: drift.length ? 'drift_invalidates_qualification' : 'no_drift',
    drift: Object.freeze(drift),
    action: drift.length
      ? 'stop_publication_quarantine_never_migrate' : 'continue',
  })
}
