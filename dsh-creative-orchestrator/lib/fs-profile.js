// Round 46 (GPT backend review RB-46-01..23): production
// filesystem profile qualification + recovery semantics.
// Governing invariant (GPT): a filesystem profile is not a
// durability guarantee; mount metadata, syscall observations,
// successful fsync and recovery replay are different evidence
// classes and never collapse into one qualification status.
// Probe success observes behavior; it never upgrades D1 to
// D2/D3 and never proves power-loss durability. EXDEV is a
// hard refusal (no copy fallback). Power-loss protocol status
// is structurally protocol_defined_not_executed.
import { createHash } from 'node:crypto'
import {
  closeSync, fsyncSync, linkSync, mkdirSync, openSync,
  readFileSync, renameSync, rmSync, statSync, statfsSync,
  unlinkSync, writeSync,
} from 'node:fs'
import { join, resolve, sep } from 'node:path'

export const FS_PROFILE_VERSION = 'dsh-fs-profile/1'
export const POWER_LOSS_PROTOCOL_STATUS = 'protocol_defined_not_executed'

// RB-46 profile policy: P0 required targets, P1 conditional
// (never inherit ext4/XFS qualification), unsupported for
// durable publication.
export const PROFILE_POLICY = Object.freeze({
  ext4: 'P0', xfs: 'P0', tmpfs: 'P0_negative_control',
  ext3: 'P1_conditional', btrfs: 'P1_conditional',
  zfs: 'P1_conditional', f2fs: 'P1_conditional',
  nfs: 'unsupported', nfs4: 'unsupported', cifs: 'unsupported',
  smb3: 'unsupported', fuse: 'unsupported', ramfs: 'unsupported',
  overlay: 'unsupported_unless_upper_qualified',
})
const STATFS_MAGIC = Object.freeze({
  0xEF53: 'ext4', 0x58465342: 'xfs', 0x01021994: 'tmpfs',
  0x9123683e: 'btrfs', 0x2fc12fc1: 'zfs', 0xF2F52010: 'f2fs',
  0x6969: 'nfs', 0xFF534D42: 'cifs', 0x65735546: 'fuse',
  0x858458f6: 'ramfs', 0x794c7630: 'overlay',
})

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256').update(canonicalJson(v)).digest('hex')
const unescapeMount = s => s.replace(/\\(040|011|012|134)/g,
  (m, o) => ({ '040': ' ', '011': '\t', '012': '\n', '134': '\\' }[o]))

// RB-46-02: mountinfo is one evidence source, never sole
// identity. Parse failure yields no mounts, caller fails closed.
export function parseMountinfo(text) {
  const mounts = []
  for (const line of String(text).split('\n')) {
    if (!line.trim()) continue
    const [pre, post] = line.split(' - ')
    if (!post) continue
    const f = pre.split(' ')
    const g = post.split(' ')
    if (f.length < 6 || g.length < 3) continue
    mounts.push(Object.freeze({
      mountId: Number(f[0]), parentMountId: Number(f[1]),
      device: f[2], root: unescapeMount(f[3]),
      mountPoint: unescapeMount(f[4]),
      mountOptions: f[5].split(',').sort(),
      optionalFields: f.slice(6),
      fsType: g[0], source: unescapeMount(g[1]),
      superOptions: g[2].split(',').sort(),
    }))
  }
  return mounts
}

function mountForDir(mounts, dir) {
  let best = null
  for (const m of mounts) {
    const mp = m.mountPoint
    if (dir === mp || dir.startsWith(mp.endsWith(sep) ? mp : mp + sep)) {
      if (!best || mp.length > best.mountPoint.length) best = m
    }
  }
  return best
}

export function classifyProfile(fsType, mountOptions = []) {
  if (!fsType) return 'unknown'
  if (mountOptions.includes('ro')) return 'unsupported_readonly'
  return PROFILE_POLICY[fsType] ?? 'unknown'
}

// RB-46-01: identity binds the actual operation directory;
// filesystem / mount / directory / capability records stay
// separate raw records under one snapshot digest.
export function captureFsProfile(dir, opts = {}) {
  const operationDir = resolve(dir)
  const st = statSync(operationDir)
  const sf = statfsSync(operationDir)
  const magic = Number(sf.type)
  const statfsType = STATFS_MAGIC[magic] ?? null
  let mounts = []
  let mountinfoError = null
  try {
    mounts = parseMountinfo(opts.mountinfoText ??
      readFileSync('/proc/self/mountinfo', 'utf8'))
  } catch (e) { mountinfoError = e.code ?? 'mountinfo_unreadable' }
  const mount = mountForDir(mounts, operationDir)
  const contradictions = []
  if (mountinfoError) contradictions.push('mountinfo_unreadable')
  if (!mount) contradictions.push('no_mount_for_operation_dir')
  if (mount && statfsType && mount.fsType !== statfsType &&
      !(mount.fsType === 'ext3' && statfsType === 'ext4') &&
      // Overlay identity is known; statfs reports the upper
      // layer type. Upper not independently qualified =>
      // unsupported for durable publication, not unknown.
      mount.fsType !== 'overlay') {
    contradictions.push('mountinfo_statfs_type_mismatch')
  }
  if (!statfsType && mount && !PROFILE_POLICY[mount.fsType]) {
    contradictions.push('unrecognized_filesystem_type')
  }
  const fsType = contradictions.length ? null
    : (mount?.fsType ?? statfsType)
  const classification = contradictions.length
    ? 'unknown' : classifyProfile(fsType, mount?.mountOptions)
  const profile = {
    version: FS_PROFILE_VERSION,
    operationDir,
    filesystem: {
      fsType, statfsMagic: '0x' + magic.toString(16),
      underlyingStatfsType: statfsType,
      blockSize: Number(sf.bsize),
    },
    mount: mount ? {
      mountId: mount.mountId, parentMountId: mount.parentMountId,
      device: mount.device, mountPoint: mount.mountPoint,
      root: mount.root, source: mount.source,
      mountOptions: mount.mountOptions,
      superOptions: mount.superOptions,
    } : null,
    directory: { stDev: String(st.dev), stIno: String(st.ino) },
    capacity: capacityObservation(sf),
    classification,
    contradictions,
    durablePublicationSupported:
      classification === 'P0' || classification === 'P1_conditional',
    // Identity digest excludes capacity (RB-46-21: free space
    // is not identity) and is an integrity identifier for an
    // observed snapshot, not hardware attestation.
    identityDigest: null,
  }
  profile.identityDigest = digest({
    version: profile.version, operationDir,
    filesystem: profile.filesystem, mount: profile.mount,
    directory: profile.directory, classification,
  })
  return Object.freeze(profile)
}

// RB-46-21: capacity observation reserves nothing.
export function capacityObservation(sf) {
  return Object.freeze({
    freeBlocks: String(sf.bfree), availableBlocks: String(sf.bavail),
    freeInodes: String(sf.ffree), blockSize: Number(sf.bsize),
    reservesSpace: false,
  })
}
export function observeCapacity(dir) {
  return capacityObservation(statfsSync(resolve(dir)))
}

// RB-46-01/10/22: drift invalidates qualification; an active
// transaction stops publication, never migrates or refreshes
// its profile mid-transaction. Capacity-only change is not
// identity drift but invalidates capacity assumptions.
export function revalidateFsProfile(profile, opts = {}) {
  const now = captureFsProfile(profile.operationDir, opts)
  const drift = []
  if (now.directory.stDev !== profile.directory.stDev) drift.push('st_dev_changed')
  if (now.directory.stIno !== profile.directory.stIno) drift.push('st_ino_changed')
  if ((now.mount?.mountId ?? null) !== (profile.mount?.mountId ?? null)) drift.push('mount_id_changed')
  if ((now.mount?.device ?? null) !== (profile.mount?.device ?? null)) drift.push('device_changed')
  if (now.filesystem.fsType !== profile.filesystem.fsType) drift.push('fs_type_changed')
  const relevant = o => (o ?? []).filter(x =>
    /^(ro|rw|sync|dirsync|data=|commit=|barrier|nobarrier)/.test(x))
  if (canonicalJson(relevant(now.mount?.mountOptions)) !==
      canonicalJson(relevant(profile.mount?.mountOptions)) ||
      canonicalJson(relevant(now.mount?.superOptions)) !==
      canonicalJson(relevant(profile.mount?.superOptions))) {
    drift.push('relevant_mount_options_changed')
  }
  if (now.contradictions.length) drift.push('profile_now_unknown')
  return Object.freeze({
    valid: drift.length === 0,
    drift,
    capacityChanged:
      now.capacity.availableBlocks !== profile.capacity.availableBlocks,
    action: drift.length
      ? 'stop_publication_quarantine_never_migrate'
      : 'continue_under_same_identity',
    current: now,
  })
}

function fsyncDir(dir) {
  const fd = openSync(dir, 'r')
  try { fsyncSync(fd); return { ok: true } }
  catch (e) { return { ok: false, code: e.code } }
  finally { closeSync(fd) }
}
function writeFsyncFile(path, bytes) {
  const fd = openSync(path, 'wx')
  try {
    writeSync(fd, bytes)
    fsyncSync(fd)
    return { ok: true }
  } catch (e) { return { ok: false, code: e.code, phase: 'write_or_fsync' } }
  finally { closeSync(fd) }
}

// Phase B probes: raw observations with explicit scope.
// Success observes behavior under tested conditions only.
export function probeFilesystem(dir, opts = {}) {
  const base = resolve(dir)
  const scratch = join(base, `.dsh-fs-probe-${process.pid}-${Date.now()}`)
  mkdirSync(scratch)
  const sub = join(scratch, 'sub'); mkdirSync(sub)
  const obs = []
  const rec = (operation, result, extra = {}) =>
    obs.push(Object.freeze({ operation, ...result, ...extra }))
  try {
    rec('file_create_write_fsync',
      writeFsyncFile(join(scratch, 'a.bin'), Buffer.alloc(4096, 7)))
    rec('directory_fsync', fsyncDir(scratch))
    // same-directory rename
    try {
      renameSync(join(scratch, 'a.bin'), join(scratch, 'b.bin'))
      rec('same_directory_rename', { ok: true })
    } catch (e) { rec('same_directory_rename', { ok: false, code: e.code }) }
    rec('directory_fsync_after_rename', fsyncDir(scratch))
    // cross-directory same-filesystem rename: both dirs synced
    // and recorded separately (RB-46-11).
    try {
      renameSync(join(scratch, 'b.bin'), join(sub, 'b.bin'))
      rec('cross_directory_rename', { ok: true, distinctDirectories: true })
    } catch (e) { rec('cross_directory_rename', { ok: false, code: e.code }) }
    rec('source_directory_fsync', fsyncDir(scratch))
    rec('destination_directory_fsync', fsyncDir(sub))
    // RB-46-05: replace existing destination atomically
    writeFsyncFile(join(scratch, 'new.bin'), Buffer.from('new'))
    writeFsyncFile(join(scratch, 'dst.bin'), Buffer.from('old'))
    try {
      renameSync(join(scratch, 'new.bin'), join(scratch, 'dst.bin'))
      const content = readFileSync(join(scratch, 'dst.bin'), 'utf8')
      rec('replace_existing_destination',
        { ok: content === 'new', atomicVisibilityObserved: content === 'new' })
    } catch (e) { rec('replace_existing_destination', { ok: false, code: e.code }) }
    rec('directory_fsync_after_replace', fsyncDir(scratch))
    // O_EXCL concurrent create: exactly one winner
    let winners = 0
    for (let i = 0; i < 2; i++) {
      try {
        const fd = openSync(join(scratch, 'excl'), 'wx'); closeSync(fd); winners++
      } catch (e) { if (e.code !== 'EEXIST') throw e }
    }
    rec('o_excl_concurrent_create', { ok: winners === 1, winners })
    // link/unlink semantics + dir fsync after unlink
    try {
      linkSync(join(scratch, 'dst.bin'), join(scratch, 'hard.bin'))
      rec('hard_link_create', { ok: true })
    } catch (e) { rec('hard_link_create', { ok: false, code: e.code }) }
    try {
      unlinkSync(join(scratch, 'hard.bin'))
      rec('unlink', { ok: true })
    } catch (e) { rec('unlink', { ok: false, code: e.code }) }
    rec('directory_fsync_after_unlink', fsyncDir(scratch))
    // RB-46-06: cross-filesystem rename must EXDEV, hard refusal
    if (opts.otherDir) {
      const other = resolve(opts.otherDir)
      const sameDev = statSync(other).dev === statSync(base).dev
      if (sameDev) {
        rec('cross_filesystem_rename', { ok: false, code: 'SAME_DEVICE',
          note: 'negative test not applicable' })
      } else {
        writeFsyncFile(join(scratch, 'x.bin'), Buffer.from('x'))
        try {
          renameSync(join(scratch, 'x.bin'), join(other, 'x.bin'))
          rec('cross_filesystem_rename', { ok: false, code: 'NO_EXDEV',
            copyFallbackUsed: false })
        } catch (e) {
          rec('cross_filesystem_rename', {
            ok: e.code === 'EXDEV', code: e.code,
            publicationAction: 'hard_refusal_no_copy_fallback',
            copyFallbackUsed: false,
          })
        }
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
  return Object.freeze({
    observations: Object.freeze(obs),
    scope: 'observed_behavior_under_tested_conditions_only',
    provesPowerLossDurability: false,
  })
}

// RB-46-04/13/14: storage-pressure tiers stay individually
// classified; S0/S1 never aggregate into S3.
export const STORAGE_TIERS = Object.freeze(['S0', 'S1', 'S2', 'S3', 'S4'])
export function evaluateStoragePressure(results) {
  const byTier = {}
  for (const t of STORAGE_TIERS) byTier[t] = 'not_executed'
  for (const r of results ?? []) {
    if (!STORAGE_TIERS.includes(r.tier)) {
      return Object.freeze({ valid: false, reason: 'unknown_tier' })
    }
    byTier[r.tier] = r.executed
      ? (r.noFalseCommit ? 'executed_no_false_commit' : 'executed_FALSE_COMMIT')
      : 'not_executed'
  }
  const falseCommit = Object.values(byTier).includes('executed_FALSE_COMMIT')
  const s3 = byTier.S3 === 'executed_no_false_commit'
  return Object.freeze({
    valid: true, byTier, falseCommit,
    storagePressure: falseCommit ? 'failed_false_commit'
      : s3 ? 's3_executed' : 'partially_tested',
    enospcQualified: s3 && !falseCommit,
    rlimitFsizeCountsAsEnospc: false,
  })
}

// RB-46-12: fsync-time ENOSPC after successful writes must
// never receive a committed receipt; published-but-unacked
// stays indeterminate, receipt never reconstructed.
export function classifySyncFailure({ phase, published }) {
  if (phase === 'fsync' || phase === 'write') {
    return Object.freeze({
      classification: published ? 'indeterminate' : 'quarantined',
      committedReceipt: false, reconstructReceipt: false,
    })
  }
  return Object.freeze({ classification: 'indeterminate',
    committedReceipt: false, reconstructReceipt: false })
}

// RB-46-03 + D calibration: conservative ceilings. D2 needs
// independently attributable documented qualification scoped
// to the exact profile; D3 unavailable this round.
export function maxDurabilityLabel({ classification, probesOk,
  documentedQualification = null, externalPowerLossEvidence = null }) {
  if (externalPowerLossEvidence) {
    return Object.freeze({ label: 'D1', ceiling: 'D1',
      reason: 'D3 unavailable until authorized external campaign; ' +
        'evidence recorded not awarded' })
  }
  const unsupported = ['unknown', 'unsupported', 'unsupported_readonly',
    'unsupported_unless_upper_qualified'].includes(classification)
  if (unsupported || !probesOk) {
    return Object.freeze({ label: 'D0', ceiling: 'D1',
      reason: unsupported ? 'unsupported_or_unknown_profile'
        : 'required_probes_failed_or_missing' })
  }
  if (classification === 'P0_negative_control') {
    return Object.freeze({ label: 'D1', ceiling: 'D1',
      reason: 'tmpfs operational semantics only; durable claims prohibited' })
  }
  if (documentedQualification?.independent === true &&
      documentedQualification?.scopeMatchesProfile === true &&
      documentedQualification?.locallyAuthored !== true) {
    return Object.freeze({ label: 'D2', ceiling: 'D2',
      reason: 'documented independently attributable qualification' })
  }
  return Object.freeze({ label: 'D1', ceiling: 'D1',
    reason: 'probe success observes behavior, never upgrades durability' })
}

// RB-46-08/19: concurrent isolation evaluation. Shared
// pressure may legitimately fail transactions; false commit
// or cross-association is the blocker.
export function evaluateConcurrentIsolation(transactions) {
  const seenBundles = new Map(); const seenReceipts = new Map()
  const problems = []
  for (const t of transactions ?? []) {
    if (t.bundleId) {
      if (seenBundles.has(t.bundleId)) problems.push('bundle_cross_association')
      seenBundles.set(t.bundleId, t.id)
    }
    if (t.receiptId) {
      if (seenReceipts.has(t.receiptId)) problems.push('receipt_cross_association')
      seenReceipts.set(t.receiptId, t.id)
    }
    if (t.classification === 'committed' && !t.independentlyVerified) {
      problems.push('false_commit')
    }
    if (t.evidenceOwner && t.evidenceOwner !== t.id) {
      problems.push('shared_mutable_evidence')
    }
  }
  return Object.freeze({
    isolated: problems.length === 0, problems,
    testedConcurrency: (transactions ?? []).length,
    claimScope: 'tested_scenarios_only_not_all_concurrent_transactions',
  })
}

// RB-46-09/23 + forbidden claims: structurally enforced.
const FORBIDDEN = [
  /crash[- ]proof/i, /fsync guarantees persistence/i,
  /proves? power[- ]loss durability/i, /power[- ]loss testing passed/i,
  /enospc is fully qualified/i, /overlayfs is durable/i,
  /all posix filesystems/i, /rename is durable/i,
  /all concurrent transactions are isolated/i, /\bD3 achieved\b/i,
  /\bD2 achieved\b/i, /no data loss/i,
  /production[- ]ready filesystem/i, /trusted hardware identity/i,
]
export function checkFsClaim(claim) {
  const text = String(claim ?? '')
  const hit = FORBIDDEN.find(r => r.test(text))
  return Object.freeze({
    allowed: !hit,
    reason: hit ? 'forbidden_claim_stronger_than_evidence' : null,
    powerLossProtocolStatus: POWER_LOSS_PROTOCOL_STATUS,
  })
}

export function powerLossProtocol() {
  return Object.freeze({
    status: POWER_LOSS_PROTOCOL_STATUS,
    mechanisms: Object.freeze({
      processSigkill: 'process termination recovery only',
      vmTermination: 'guest interruption, host caches may retain data',
      hypervisorAbruptTermination: 'subject to hypervisor semantics',
      deviceMapperFaultInjection: 'selected storage error paths',
      actualPowerInterruption: 'power-loss behavior; not executed',
    }),
    executed: false, authorizes: false,
  })
}

export function buildFsQualification({ profile, probes, storage,
  concurrency }) {
  const probesOk = (probes?.observations ?? [])
    .filter(o => o.operation !== 'cross_filesystem_rename' ||
      o.code !== 'SAME_DEVICE')
    .every(o => o.ok)
  const label = maxDurabilityLabel({
    classification: profile.classification, probesOk })
  return Object.freeze({
    version: FS_PROFILE_VERSION,
    profileClassification: profile.classification,
    identityDigest: profile.identityDigest,
    probesOk, storagePressure: storage?.storagePressure ?? 'partially_tested',
    enospcQualified: storage?.enospcQualified ?? false,
    concurrentIsolation: concurrency?.isolated ?? null,
    durabilityLabel: label.label, labelCeiling: label.ceiling,
    powerLossProtocolStatus: POWER_LOSS_PROTOCOL_STATUS,
    authorizes: false,
    scope: 'individually_qualified_profiles_only',
  })
}
