// Round 46 filesystem profile qualification (GPT RB-46-01..23):
// actual operation-directory identity, mountinfo/statfs
// fail-closed, real rename/dir-sync probes, real ENOSPC on a
// size-limited tmpfs (P0 negative control) + inode exhaustion,
// EXDEV hard refusal, concurrent isolation, D-label ceilings,
// independent raw-evidence verifier. Probe success never
// proves power-loss durability; protocol stays unexecuted.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  closeSync, fsyncSync, mkdirSync, mkdtempSync, openSync,
  readFileSync, rmSync, writeSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  captureFsProfile, revalidateFsProfile, probeFilesystem,
  evaluateStoragePressure, classifySyncFailure, maxDurabilityLabel,
  evaluateConcurrentIsolation, checkFsClaim, powerLossProtocol,
  buildFsQualification, parseMountinfo, POWER_LOSS_PROTOCOL_STATUS,
} from '../lib/fs-profile.js'
import {
  verifyFsQualification, verifyProfileDrift,
} from '../lib/fs-profile-verifier.js'

const here = dirname(fileURLToPath(import.meta.url))
const workTmp = () => mkdtempSync(join(here, '..', '..', '.r46-'))

test('profile identity binds operation dir; tmpfs negative control; contradictions fail closed', () => {
  const dir = workTmp()
  try {
    const p = captureFsProfile(dir)
    assert.ok(p.directory.stIno)
    assert.ok(p.mount.mountId > 0)
    assert.equal(p.capacity.reservesSpace, false)
    // This VM workspace is overlay (fsync=volatile) over btrfs:
    // upper layer not independently qualified => unsupported
    // for durable publication, honestly not P1 btrfs.
    assert.ok(['P1_conditional', 'P0',
      'unsupported_unless_upper_qualified'].includes(p.classification),
      p.classification)
    if (p.classification === 'unsupported_unless_upper_qualified') {
      assert.equal(p.durablePublicationSupported, false)
      assert.equal(p.filesystem.underlyingStatfsType, 'btrfs')
    }
    assert.equal(revalidateFsProfile(p).valid, true)
    const t = captureFsProfile(tmpdir())
    assert.equal(t.filesystem.fsType, 'tmpfs')
    assert.equal(t.classification, 'P0_negative_control')
    assert.equal(t.durablePublicationSupported, false)
    // mountinfo/statfs disagreement => unknown, never guessed
    const fake = parseMountinfo(
      `1 0 0:1 / ${dir} rw - nfs server:/x rw`).length
    assert.equal(fake, 1)
    const bad = captureFsProfile(dir, {
      mountinfoText: `1 0 0:1 / ${dir} rw - nfs server:/x rw\n` })
    assert.equal(bad.classification, 'unknown')
    assert.ok(bad.contradictions.length > 0)
    const none = captureFsProfile(dir, { mountinfoText: '' })
    assert.equal(none.classification, 'unknown')
    // drift: changed inode invalidates, never migrate
    const drifted = { ...p, directory: { ...p.directory, stIno: '999999999' } }
    const v = verifyProfileDrift(drifted, p)
    assert.equal(v.verdict, 'drift_invalidates_qualification')
    assert.match(v.action, /never_migrate/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('real probes: rename/replace/dir-sync/O_EXCL; EXDEV hard refusal no fallback', () => {
  const dir = workTmp()
  try {
    const probes = probeFilesystem(dir, { otherDir: tmpdir() })
    for (const o of probes.observations) assert.equal(o.ok, true, o.operation)
    const x = probes.observations
      .find(o => o.operation === 'cross_filesystem_rename')
    assert.equal(x.code, 'EXDEV')
    assert.equal(x.copyFallbackUsed, false)
    assert.equal(probes.provesPowerLossDurability, false)
    const src = probes.observations.find(o => o.operation === 'source_directory_fsync')
    const dst = probes.observations.find(o => o.operation === 'destination_directory_fsync')
    assert.ok(src.ok && dst.ok)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('real ENOSPC S3 + inode S4 on constrained tmpfs; tiers never aggregate', () => {
  const mnt = mkdtempSync(join(tmpdir(), 'r46-mnt-'))
  let mounted = false
  try {
    execFileSync('mount', ['-t', 'tmpfs', '-o', 'size=64k,nr_inodes=24',
      'tmpfs', mnt])
    mounted = true
    const p = captureFsProfile(mnt)
    assert.equal(p.classification, 'P0_negative_control')
    // S3: real allocation exhaustion during write/fsync
    let enospc = null
    try {
      const fd = openSync(join(mnt, 'fill.bin'), 'w')
      try {
        for (let i = 0; i < 64; i++) writeSync(fd, Buffer.alloc(8192, 1))
        fsyncSync(fd)
      } finally { closeSync(fd) }
    } catch (e) { enospc = e }
    assert.equal(enospc?.code, 'ENOSPC')
    const cls = classifySyncFailure({ phase: 'fsync', published: true })
    assert.equal(cls.classification, 'indeterminate')
    assert.equal(cls.committedReceipt, false)
    assert.equal(cls.reconstructReceipt, false)
    // S4: inode exhaustion separately classified
    let inodeErr = null
    try {
      for (let i = 0; i < 64; i++) {
        const fd = openSync(join(mnt, `f${i}`), 'w'); closeSync(fd)
      }
    } catch (e) { inodeErr = e }
    assert.equal(inodeErr?.code, 'ENOSPC')
    const storage = evaluateStoragePressure([
      { tier: 'S0', executed: true, noFalseCommit: true },
      { tier: 'S1', executed: true, noFalseCommit: true },
      { tier: 'S3', executed: true, noFalseCommit: true },
      { tier: 'S4', executed: true, noFalseCommit: true },
    ])
    assert.equal(storage.enospcQualified, true)
    assert.equal(storage.byTier.S2, 'not_executed')
    const partial = evaluateStoragePressure([
      { tier: 'S0', executed: true, noFalseCommit: true },
      { tier: 'S1', executed: true, noFalseCommit: true },
    ])
    assert.equal(partial.storagePressure, 'partially_tested')
    assert.equal(partial.enospcQualified, false)
    assert.equal(partial.rlimitFsizeCountsAsEnospc, false)
  } finally {
    if (mounted) execFileSync('umount', [mnt])
    rmSync(mnt, { recursive: true, force: true })
  }
})

test('concurrent isolation: shared parent, no cross-association, false commit blocks', () => {
  const txs = Array.from({ length: 8 }, (_, i) => ({
    id: `tx${i}`, bundleId: `b${i}`, receiptId: `r${i}`,
    classification: i === 3 ? 'indeterminate' : 'committed',
    independentlyVerified: true, evidenceOwner: `tx${i}`,
  }))
  const ok = evaluateConcurrentIsolation(txs)
  assert.equal(ok.isolated, true)
  assert.equal(ok.testedConcurrency, 8)
  const bad = evaluateConcurrentIsolation([
    ...txs, { id: 'txX', bundleId: 'b0', receiptId: 'rX',
      classification: 'committed', independentlyVerified: false }])
  assert.equal(bad.isolated, false)
  assert.ok(bad.problems.includes('bundle_cross_association'))
  assert.ok(bad.problems.includes('false_commit'))
})

test('D ceilings, forbidden claims, power-loss protocol structurally unexecuted', () => {
  assert.equal(maxDurabilityLabel(
    { classification: 'P0', probesOk: true }).label, 'D1')
  assert.equal(maxDurabilityLabel(
    { classification: 'unknown', probesOk: true }).label, 'D0')
  assert.equal(maxDurabilityLabel({
    classification: 'P0', probesOk: true,
    externalPowerLossEvidence: { claimed: true } }).label, 'D1')
  assert.equal(maxDurabilityLabel({
    classification: 'P0', probesOk: true,
    documentedQualification: { independent: true,
      scopeMatchesProfile: true, locallyAuthored: true } }).label, 'D1')
  for (const c of ['The filesystem is crash-proof',
    'fsync guarantees persistence', 'D3 achieved',
    'Power-loss testing passed', 'ENOSPC is fully qualified',
    'Rename is durable', 'No data loss']) {
    assert.equal(checkFsClaim(c).allowed, false, c)
  }
  assert.equal(checkFsClaim(
    'Observed filesystem behavior passed the specified probes').allowed, true)
  assert.equal(powerLossProtocol().status, POWER_LOSS_PROTOCOL_STATUS)
  assert.equal(powerLossProtocol().executed, false)
})

test('independent verifier re-derives from raw; forged/overclaim/missing rejected', () => {
  const dir = workTmp()
  try {
    const profile = captureFsProfile(dir)
    const probes = probeFilesystem(dir, { otherDir: tmpdir() })
    const storageResults = [
      { tier: 'S3', executed: true, noFalseCommit: true }]
    const storage = evaluateStoragePressure(storageResults)
    const claimed = buildFsQualification(
      { profile, probes, storage, concurrency: { isolated: true } })
    const v = verifyFsQualification(
      { profile, probes, storageResults, transactions: [], claimed })
    assert.equal(v.verdict, 'verified', JSON.stringify(v.problems))
    // overlay workspace ceiling D0; qualified local fs would be D1
    assert.equal(v.durabilityCeiling,
      profile.classification === 'unsupported_unless_upper_qualified'
        ? 'D0' : 'D1')
    const forged = verifyFsQualification({
      profile: { ...profile, identityDigest: 'f'.repeat(64) },
      probes, storageResults, transactions: [], claimed })
    assert.equal(forged.verdict, 'rejected')
    const over = verifyFsQualification({
      profile, probes, storageResults: [], transactions: [],
      claimed: { ...claimed, durabilityLabel: 'D3',
        enospcQualified: true,
        powerLossProtocolStatus: 'executed' } })
    assert.equal(over.verdict, 'rejected')
    assert.ok(over.problems.includes('label_above_evidence_ceiling'))
    assert.ok(over.problems.includes('enospc_qualification_overclaim'))
    const missing = verifyFsQualification({ profile })
    assert.equal(missing.verdict, 'indeterminate')
    // verifier independence: no production imports
    const src = readFileSync(join(here, '..', 'lib',
      'fs-profile-verifier.js'), 'utf8')
    assert.ok(!/from '\.\/fs-profile/.test(src))
    assert.ok(!src.includes("from './durable"))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
