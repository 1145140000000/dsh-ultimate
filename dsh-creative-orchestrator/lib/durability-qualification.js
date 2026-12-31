// Round 35 (GPT backend review R35-B03): durability qualification,
// not certification. A userspace probe can falsify assumptions and
// verify syscalls succeed; it cannot certify power-loss durability.
// Levels: D0 unverified, D1 process-crash tested, D2 filesystem-
// qualified (documented environment profile required — a passing
// probe alone never upgrades D1 to D2), D3 power-loss validated
// (external evidence only). tmpfs never receives a durable label.
import {
  statfsSync, mkdtempSync, writeFileSync, openSync, fsyncSync,
  closeSync, renameSync, rmSync, constants,
} from 'node:fs'
import { join } from 'node:path'

const FS_TYPES = new Map([
  [0x01021994, 'tmpfs'],
  [0x794c7630, 'overlayfs'],
  [0xef53, 'ext2/ext3/ext4'],
  [0x58465342, 'xfs'],
  [0x9123683e, 'btrfs'],
  [0x2fc12fc1, 'zfs'],
  [0x52654973, 'reiserfs'],
  [0x65735546, 'fuse'],
])

export function filesystemName(type) {
  return FS_TYPES.get(type) ?? 'unknown'
}

function fsyncPath(path, isDir) {
  const fd = openSync(path, isDir ? constants.O_RDONLY : constants.O_RDWR)
  try { fsyncSync(fd) } finally { closeSync(fd) }
}

// Structured probe evidence, never a bare boolean. The probe works
// in a throwaway subdirectory and removes it; it never touches
// production state.
export function probeDurability(dir, {
  documentedProfile = null, powerLossEvidence = null,
} = {}) {
  const evidence = {
    level: 'D0', filesystem: 'unknown', backingFilesystem: 'unknown',
    fileFsync: 'not_run', directoryFsync: 'not_run',
    renameTest: 'not_run', mountConfiguration: 'unknown',
    powerLossValidation: powerLossEvidence ? 'external_evidence_supplied' : 'absent',
    claim: 'no_durability_claim', durableLabel: false,
    hostAttested: false,
  }
  let st
  try { st = statfsSync(dir) } catch {
    return { ok: false, code: 'durability_probe_statfs_failed', ...evidence }
  }
  evidence.filesystem = filesystemName(st.type)
  let tmp = null
  try {
    tmp = mkdtempSync(join(dir, '.dsh-durability-probe-'))
    const a = join(tmp, 'a'); const b = join(tmp, 'b')
    writeFileSync(a, 'probe')
    fsyncPath(a, false); evidence.fileFsync = 'passed'
    fsyncPath(tmp, true); evidence.directoryFsync = 'passed'
    renameSync(a, b); fsyncPath(tmp, true)
    evidence.renameTest = 'passed'
  } catch (e) {
    evidence.probeError = String(e?.code || e?.message || e)
    return { ok: true, ...evidence }
  } finally {
    if (tmp) { try { rmSync(tmp, { recursive: true, force: true }) } catch {} }
  }
  const probePassed = evidence.fileFsync === 'passed' &&
    evidence.directoryFsync === 'passed' && evidence.renameTest === 'passed'
  if (!probePassed || evidence.filesystem === 'unknown') {
    return { ok: true, ...evidence }
  }
  // Probe success caps at D1. tmpfs stays D1 process-crash only and
  // can never be upgraded by profile paperwork.
  evidence.level = 'D1'
  evidence.claim = 'process_crash_tested_only'
  if (evidence.filesystem === 'tmpfs') {
    evidence.claim = 'process_crash_tested_only_tmpfs_not_power_loss_durable'
    return { ok: true, ...evidence }
  }
  if (documentedProfile &&
      documentedProfile.filesystem === evidence.filesystem &&
      documentedProfile.storageAssumptionsDocumented === true) {
    evidence.level = 'D2'
    evidence.claim = 'filesystem_qualified_conditional'
    evidence.mountConfiguration = 'documented_profile'
    evidence.durableLabel = true
    if (powerLossEvidence &&
        powerLossEvidence.controlledPowerInterruption === true &&
        powerLossEvidence.rebootRecoveryValidated === true) {
      evidence.level = 'D3'
      evidence.claim = 'power_loss_validated_external_evidence'
    }
  }
  return { ok: true, ...evidence }
}

// The coordinator consumes qualification before acknowledging any
// durability claim; D0/D1 environments must not be described as
// crash-durable.
export function durabilityClaimAllowed(profile, claim) {
  if (!profile || !claim) return { ok: false, code: 'durability_claim_unknown' }
  if (claim === 'process_crash_tested') {
    return { ok: ['D1', 'D2', 'D3'].includes(profile.level),
      level: profile.level }
  }
  if (claim === 'crash_durable') {
    return { ok: ['D2', 'D3'].includes(profile.level) &&
      profile.durableLabel === true, level: profile.level,
      code: ['D2', 'D3'].includes(profile.level)
        ? undefined : 'durability_level_insufficient_for_claim' }
  }
  if (claim === 'power_loss_durable') {
    return { ok: profile.level === 'D3', level: profile.level,
      code: profile.level === 'D3'
        ? undefined : 'power_loss_claim_requires_d3' }
  }
  return { ok: false, code: 'durability_claim_unknown' }
}
