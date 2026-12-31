/**
 * Execution integrity closure (Round 11).
 * Binds authorization + verified artifact identity + side-effect commit into
 * one protocol: single-use permits, fd-based hashing (no pathname re-read),
 * private staged copies for execution, joint synchronous commit-point
 * revalidation, contained atomic writes, and transactional directory switch.
 *
 * Honest limits: Node stdlib has no openat2 / descriptor-relative tree ops.
 * A same-user attacker with filesystem+process control can still race
 * pathname operations; this module narrows windows, makes substitution
 * detectable, and refuses whenever evidence is unavailable. It does not
 * claim race-free or tamper-proof.
 */
import { createHash, randomBytes } from 'node:crypto'
import {
  closeSync, constants, copyFileSync, existsSync, fsyncSync, fstatSync,
  lstatSync, mkdtempSync, openSync, readSync, realpathSync, renameSync,
  rmSync, statSync, writeSync, chmodSync,
} from 'node:fs'
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { buildIntegrityInventory } from './supply-chain-integrity.js'

const HEX64 = /^[a-f0-9]{64}$/
const refuse = code => ({ ok: false, code })

/** Resolve a command to an absolute real path. Bare names are searched only
 *  in absolute PATH entries (relative PATH entries are an injection vector).
 *  Relative paths with separators are refused: caller must pin an absolute. */
export function resolveExecutablePath(command, { pathEnv = process.env.PATH || '' } = {}) {
  const cmd = String(command || '')
  if (!cmd || cmd.includes('\0')) return refuse('command-invalid')
  const candidates = []
  if (isAbsolute(cmd)) candidates.push(cmd)
  else if (cmd.includes('/') || cmd.includes('\\')) return refuse('command-relative-path')
  else {
    for (const dir of String(pathEnv).split(delimiter)) {
      if (!dir || !isAbsolute(dir)) continue
      candidates.push(join(dir, cmd))
    }
  }
  for (const cand of candidates) {
    try {
      const st = statSync(cand)
      if (!st.isFile()) continue
      if (process.platform !== 'win32' && !(st.mode & 0o111)) continue
      return { ok: true, resolvedPath: realpathSync(cand), dev: st.dev, ino: st.ino }
    } catch { /* next candidate */ }
  }
  return refuse('command-not-found')
}

/** Hash a file through an open fd (O_NOFOLLOW on final component where the
 *  platform supports it), comparing fstat before/after so a file mutated
 *  mid-read is detected instead of silently hashed. */
export function hashFileByFd(path) {
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW || 0)
  let fd
  try { fd = openSync(path, flags) } catch (e) { return refuse(e?.code === 'ELOOP' ? 'symlink-refused' : 'open-failed') }
  try {
    const before = fstatSync(fd)
    if (!before.isFile()) return refuse('not-regular-file')
    const hash = createHash('sha256')
    const buf = Buffer.alloc(1024 * 1024)
    let n
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) hash.update(buf.subarray(0, n))
    const after = fstatSync(fd)
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size || before.mtimeMs !== after.mtimeMs) {
      return refuse('mutated-during-hash')
    }
    return { ok: true, sha256: hash.digest('hex'), bytes: after.size, dev: after.dev, ino: after.ino, executable: Boolean(after.mode & 0o111) }
  } finally { closeSync(fd) }
}

/** Verify the executable that would actually run. Pinned digest mismatch
 *  refuses. No pin = integrity_unverified (refused unless the caller passes
 *  allowUnverified explicitly; the label is never upgraded silently). */
export function verifyExecutable({ command, pinnedSha256 = null, pathEnv, allowUnverified = false } = {}) {
  const resolved = resolveExecutablePath(command, { pathEnv })
  if (!resolved.ok) return resolved
  const hashed = hashFileByFd(resolved.resolvedPath)
  if (!hashed.ok) return hashed
  const base = { resolvedPath: resolved.resolvedPath, sha256: hashed.sha256, dev: hashed.dev, ino: hashed.ino, bytes: hashed.bytes }
  if (pinnedSha256) {
    if (!HEX64.test(String(pinnedSha256).toLowerCase())) return { ...refuse('pin-invalid'), ...base }
    if (hashed.sha256 !== String(pinnedSha256).toLowerCase()) return { ...refuse('executable-digest-mismatch'), ...base, integrity: 'integrity_unverified' }
    return { ok: true, code: 'ok', integrity: 'verified', ...base }
  }
  if (!allowUnverified) return { ...refuse('integrity-unverified'), ...base, integrity: 'integrity_unverified' }
  return { ok: true, code: 'ok-unverified', integrity: 'integrity_unverified', ...base }
}

/** Copy a verified executable into a private staging dir (0700, exclusive
 *  create, 0500) and hash the copy. Executing the copy closes the
 *  hash-then-exec substitution window on the source path. */
export function stageVerifiedExecutable({ resolvedPath, expectedSha256, stagingRoot = tmpdir() } = {}) {
  if (!resolvedPath || !HEX64.test(String(expectedSha256 || ''))) return refuse('stage-input-invalid')
  const dir = mkdtempSync(join(stagingRoot, 'dsh-exec-'))
  try {
    chmodSync(dir, 0o700)
    const stagedPath = join(dir, basename(resolvedPath))
    copyFileSync(resolvedPath, stagedPath, constants.COPYFILE_EXCL)
    chmodSync(stagedPath, 0o500)
    const hashed = hashFileByFd(stagedPath)
    if (!hashed.ok || hashed.sha256 !== expectedSha256) {
      rmSync(dir, { recursive: true, force: true })
      return refuse('staged-digest-mismatch')
    }
    return {
      ok: true, stagedPath, sha256: hashed.sha256, dev: hashed.dev, ino: hashed.ino,
      cleanup: () => rmSync(dir, { recursive: true, force: true }),
    }
  } catch (e) {
    rmSync(dir, { recursive: true, force: true })
    return refuse(`stage-failed:${e?.code || 'error'}`)
  }
}

// --- Single-use execution permits -------------------------------------------
// Audit lifecycle (Round 12, GPT 11.7): issued / commit_intent / committed /
// denied events. `audit` may be a legacy callback or a hash-chain sink
// ({ append }). With a chain sink, commit intent is appended durably
// BEFORE the permit is consumed or the effect runs; append failure
// refuses with AUDIT_UNAVAILABLE and leaves the permit unconsumed.
// Denials are best-effort audited and always stay denials. Events carry
// digests/ids only, never raw paths beyond basename.
const permits = new Map()
const revokedPermits = new Set()
const auditAppend = (audit, event) => {
  if (!audit) return { ok: true }
  try {
    if (typeof audit === 'function') audit(event)
    else audit.append(event)
    return { ok: true }
  } catch (e) { return { ok: false, code: 'AUDIT_UNAVAILABLE', error: String(e?.code || e?.message || e) } }
}
const SHOT_TABLE_DIGEST_RE = /^[0-9a-f]{64}$/i
export function createExecutionPermit({ authorizationId, purpose, artifact = null, shotTableDigest = null, ttlMs = 60000, now = Date.now, audit = null } = {}) {
  if (!authorizationId || !purpose) {
    auditAppend(audit, { event: 'execution.permit_denied', kind: 'execution', code: 'permit-input-invalid' })
    return refuse('permit-input-invalid')
  }
  // Round 105: a shot table bound into the permit must be a real
  // digest; a malformed binding is refused at issue, never stored
  // as decoration that later checks would wave through.
  if (shotTableDigest !== null && shotTableDigest !== undefined
      && !SHOT_TABLE_DIGEST_RE.test(String(shotTableDigest))) {
    auditAppend(audit, { event: 'execution.permit_denied', kind: 'execution', code: 'shot-table-digest-invalid' })
    return refuse('shot-table-digest-invalid')
  }
  const permitId = `permit-${randomBytes(16).toString('hex')}`
  const permit = {
    permitId, authorizationId, purpose,
    artifactPath: artifact?.path || null, artifactSha256: artifact?.sha256 || null,
    artifactDev: artifact?.dev ?? null, artifactIno: artifact?.ino ?? null,
    shotTableDigest: shotTableDigest ? String(shotTableDigest).toLowerCase() : null,
    issuedAt: now(), expiresAt: now() + ttlMs, consumed: false,
  }
  const issued = auditAppend(audit, {
    event: 'execution.permit_issued', kind: 'execution', permitId, authorizationId, purpose,
    artifactDigest: permit.artifactSha256, shotTableDigest: permit.shotTableDigest,
  })
  if (!issued.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true }
  permits.set(permitId, permit)
  return { ok: true, permit }
}
export function revokeExecutionPermit(permitId) { revokedPermits.add(permitId); return { ok: true } }

/** Joint commit point: revalidate authorization AND artifact identity in the
 *  same synchronous tick that consumes the permit and invokes the effect.
 *  No await exists between revalidation and effect(), so no revocation or
 *  substitution can interleave inside this process. Permit is consumed
 *  before the effect runs; replay always refuses. */
export function commitExecutionPermit(permitId, { authorize, verifyArtifact, verifyShotTable, expectedShotTableDigest, effect, audit = null, now = Date.now } = {}) {
  const deny = code => {
    auditAppend(audit, { event: 'execution.permit_denied', kind: 'execution', permitId, code })
    return refuse(code)
  }
  const permit = permits.get(permitId)
  if (!permit) return deny('permit-unknown')
  if (permit.consumed) return deny('permit-replay')
  if (revokedPermits.has(permitId)) return deny('permit-revoked')
  if (now() > permit.expiresAt) return deny('permit-expired')
  if (typeof authorize === 'function') {
    const verdict = authorize(permit)
    if (!verdict || verdict.ok === false) return deny(verdict?.code || 'authorization-denied')
  }
  if (typeof verifyArtifact === 'function') {
    const verdict = verifyArtifact(permit)
    if (!verdict || verdict.ok === false) return deny(verdict?.code || 'artifact-unverified')
    if (permit.artifactSha256 && verdict.sha256 && verdict.sha256 !== permit.artifactSha256) return deny('artifact-substituted')
    if (permit.artifactIno !== null && verdict.ino !== undefined && verdict.ino !== permit.artifactIno) return deny('artifact-identity-changed')
  }
  // Round 105: shot-table binding is revalidated at the same joint
  // commit point. An expectation against an unbound permit denies
  // (not-bound is not a pass); a drifted digest denies by name.
  if (expectedShotTableDigest !== null && expectedShotTableDigest !== undefined) {
    if (!SHOT_TABLE_DIGEST_RE.test(String(expectedShotTableDigest))) return deny('shot-table-digest-invalid')
    if (!permit.shotTableDigest) return deny('shot-table-not-bound')
    if (permit.shotTableDigest !== String(expectedShotTableDigest).toLowerCase()) {
      return deny('shot-table-digest-mismatch')
    }
  }
  if (typeof verifyShotTable === 'function') {
    const verdict = verifyShotTable(permit)
    if (!verdict || verdict.ok === false) return deny(verdict?.code || 'shot-table-unverified')
    if (verdict.digest && permit.shotTableDigest
        && String(verdict.digest).toLowerCase() !== permit.shotTableDigest) {
      return deny('shot-table-digest-mismatch')
    }
  }
  // Durable intent BEFORE consumption/effect (chain sink): failure
  // refuses the sensitive operation, permit stays unconsumed.
  const intent = auditAppend(audit, {
    event: 'execution.permit_commit_intent', kind: 'execution', permitId,
    authorizationId: permit.authorizationId, purpose: permit.purpose,
    artifactDigest: permit.artifactSha256, shotTableDigest: permit.shotTableDigest,
  })
  if (!intent.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true }
  permit.consumed = true
  auditAppend(audit, {
    event: 'execution.permit_committed', kind: 'execution', permitId,
    authorizationId: permit.authorizationId, purpose: permit.purpose,
    artifactDigest: permit.artifactSha256,
  })
  let result
  try {
    result = typeof effect === 'function' ? effect(permit) : undefined
  } catch (e) {
    auditAppend(audit, { event: 'execution.operation_failed', kind: 'execution', permitId, code: String(e?.code || 'effect-failed') })
    throw e
  }
  const after = auditAppend(audit, { event: 'execution.operation_completed', kind: 'execution', permitId })
  return { ok: true, code: 'committed', permit, result, auditAfter: after.ok ? 'recorded' : 'outcome_unknown' }
}

// --- Contained atomic write ---------------------------------------------------
/** Write via exclusive tmp file in the same directory + fsync + rename.
 *  Parent identity (dev/ino) is checked before and after; symlink targets
 *  and containment escapes refuse. Residual pathname race is documented in
 *  the module header, not hidden. */
export function writeFileAtomicContained({ root, target, data, mode = 0o600 } = {}) {
  const rootReal = realpathSync(resolve(root))
  const targetAbs = resolve(target)
  const parent = dirname(targetAbs)
  let parentReal
  try { parentReal = realpathSync(parent) } catch { return refuse('parent-missing') }
  const rel = relative(rootReal, parentReal)
  if (rel.startsWith('..' + sep) || rel === '..' || isAbsolute(rel)) return refuse('containment-escape')
  try { if (lstatSync(targetAbs).isSymbolicLink()) return refuse('symlink-target-refused') } catch { /* absent is fine */ }
  const parentBefore = statSync(parentReal)
  const tmp = join(parentReal, `.dsh-tmp-${randomBytes(8).toString('hex')}`)
  let fd
  try {
    fd = openSync(tmp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW || 0), mode)
    writeSync(fd, data)
    fsyncSync(fd)
    closeSync(fd); fd = undefined
    const parentAfter = statSync(parentReal)
    if (parentBefore.dev !== parentAfter.dev || parentBefore.ino !== parentAfter.ino) {
      rmSync(tmp, { force: true })
      return refuse('parent-identity-changed')
    }
    renameSync(tmp, targetAbs)
    const dirFd = openSync(parentReal, constants.O_RDONLY)
    try { fsyncSync(dirFd) } finally { closeSync(dirFd) }
    return { ok: true, code: 'written', target: targetAbs }
  } catch (e) {
    if (fd !== undefined) closeSync(fd)
    rmSync(tmp, { force: true })
    return refuse(`write-failed:${e?.code || 'error'}`)
  }
}

// --- Staging tree vs signed manifest + atomic switch --------------------------
/** Exact-match a staged tree against signed-manifest file entries. */
export function verifyTreeAgainstManifestFiles(root, manifestFiles) {
  if (!Array.isArray(manifestFiles)) return refuse('manifest-files-invalid')
  const inventory = buildIntegrityInventory(root)
  const want = new Map(manifestFiles.map(f => [f.path, f.sha256]))
  const got = new Map(inventory.files.map(f => [f.path, f.sha256]))
  const missing = [...want.keys()].filter(p => !got.has(p))
  const extra = [...got.keys()].filter(p => !want.has(p))
  const changed = [...want.keys()].filter(p => got.has(p) && got.get(p) !== want.get(p))
  const ok = !missing.length && !extra.length && !changed.length && !inventory.violations.length
  return { ok, code: ok ? 'ok' : 'tree-manifest-mismatch', missing, extra, changed, violations: inventory.violations, digest: inventory.digest }
}

/** Transactional directory switch on one filesystem: target -> backup,
 *  staging -> target, post-verify, rollback by rename on any failure.
 *  Cross-device staging refuses (rename would not be atomic). */
export function atomicSwitchDirectory({ stagingDir, targetDir, backupDir, postVerify = null } = {}) {
  const staging = resolve(stagingDir), target = resolve(targetDir), backup = resolve(backupDir)
  if (!existsSync(staging)) return refuse('staging-missing')
  const stagingDev = statSync(staging).dev
  const targetParentDev = statSync(dirname(target)).dev
  if (stagingDev !== targetParentDev) return refuse('cross-device-switch-refused')
  let movedOld = false
  try {
    if (existsSync(target)) { renameSync(target, backup); movedOld = true }
    renameSync(staging, target)
  } catch (e) {
    if (movedOld && !existsSync(target) && existsSync(backup)) { try { renameSync(backup, target) } catch { /* recovery_required upstream */ } }
    return refuse(`switch-failed:${e?.code || 'error'}`)
  }
  if (typeof postVerify === 'function') {
    const verdict = postVerify(target)
    if (!verdict || verdict.ok === false) {
      const failedDir = `${target}.failed-${randomBytes(4).toString('hex')}`
      try {
        renameSync(target, failedDir)
        if (movedOld) renameSync(backup, target)
        rmSync(failedDir, { recursive: true, force: true })
      } catch { return refuse('rollback-failed-recovery-required') }
      return refuse(verdict?.code || 'post-switch-verify-failed')
    }
  }
  return { ok: true, code: 'switched', target, backupDir: movedOld ? backup : null }
}
