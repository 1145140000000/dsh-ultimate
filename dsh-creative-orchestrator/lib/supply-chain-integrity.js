/**
 * Supply-chain integrity gates (Round 10).
 * Signed update manifest (Ed25519, pinned keys, fail-closed), dependency /
 * executable inventory pinning, project-manifest tamper evidence (HMAC +
 * hash chain), and safe staging / rollback verification.
 * No network, no child processes. Verification never silently passes:
 * missing keys, unknown algorithms, downgrades and tampering all refuse.
 */
import { createHash, createHmac, timingSafeEqual, verify as cryptoVerify } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

export const UPDATE_MANIFEST_SCHEMA = 'dsh-update-manifest/v1'
export const INVENTORY_SCHEMA = 'dsh-integrity-inventory/v1'
/** Pinned release-signing public keys (PEM). Empty = fail closed: signed
 *  updates refuse until a release key is pinned here in a reviewed commit.
 *  Rotation: add new key with notBefore, keep old until minVersion passes it. */
export const PINNED_UPDATE_KEYS = Object.freeze([])

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`
}
const sha256 = data => createHash('sha256').update(data).digest('hex')
const HEX64 = /^[a-f0-9]{64}$/

export function compareVersions(a, b) {
  const pa = String(a).replace(/^v/, '').split(/[.-]/).map(x => /^\d+$/.test(x) ? Number(x) : x)
  const pb = String(b).replace(/^v/, '').split(/[.-]/).map(x => /^\d+$/.test(x) ? Number(x) : x)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0, y = pb[i] ?? 0
    if (x === y) continue
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1
    return String(x) < String(y) ? -1 : 1
  }
  return 0
}

/** Verify a signed update manifest. manifest: {schema, version, archiveSha256,
 *  files:[{path,sha256}], issuedAt, minVersion?}; signature base64 Ed25519 over
 *  canonicalJson(manifest). Refuses downgrade/replay below currentVersion. */
export function verifySignedUpdateManifest({ manifest, signature, currentVersion, pinnedKeys = PINNED_UPDATE_KEYS, now = Date.now() } = {}) {
  const refuse = code => ({ ok: false, code })
  if (!manifest || manifest.schema !== UPDATE_MANIFEST_SCHEMA) return refuse('manifest-schema')
  if (!HEX64.test(manifest.archiveSha256 || '')) return refuse('manifest-archive-hash')
  if (!Array.isArray(manifest.files) || manifest.files.some(f => !f?.path || !HEX64.test(f.sha256 || ''))) return refuse('manifest-files')
  const paths = manifest.files.map(f => f.path)
  if (new Set(paths).size !== paths.length || paths.some(p => p.startsWith('/') || p.split('/').includes('..'))) return refuse('manifest-paths')
  if (currentVersion && compareVersions(manifest.version, currentVersion) <= 0) return refuse('downgrade-or-replay')
  if (manifest.minVersion && currentVersion && compareVersions(currentVersion, manifest.minVersion) < 0) return refuse('below-min-version')
  const issued = Date.parse(manifest.issuedAt || '')
  if (!Number.isFinite(issued) || issued > now + 5 * 60 * 1000) return refuse('manifest-issued-at')
  if (!Array.isArray(pinnedKeys) || pinnedKeys.length === 0) return refuse('no-pinned-key')
  if (!signature) return refuse('signature-missing')
  const payload = Buffer.from(`DSH-UPDATE-MANIFEST-v1\n${canonicalJson(manifest)}`, 'utf8')
  const sig = Buffer.from(String(signature), 'base64')
  for (const key of pinnedKeys) {
    const pem = typeof key === 'string' ? key : key?.publicKeyPem
    if (!pem) continue
    if (key?.notBefore && now < Date.parse(key.notBefore)) continue
    if (key?.notAfter && now > Date.parse(key.notAfter)) continue
    if (key?.revoked) continue
    if (manifest.keyId && key?.id && manifest.keyId !== key.id) continue
    try { if (cryptoVerify(null, payload, pem, sig)) return { ok: true, version: manifest.version, keyId: key?.id || null } } catch { /* try next */ }
  }
  return refuse('signature-invalid')
}

/** Build a hash inventory of files under root (relative posix paths).
 *  Symlinks are recorded as violations, never followed. */
export function buildIntegrityInventory(root, { include = null } = {}) {
  const base = resolve(root)
  const files = [], violations = []
  const walk = dir => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const rel = relative(base, full).split(sep).join('/')
      const st = lstatSync(full)
      if (st.isSymbolicLink()) { violations.push({ path: rel, code: 'symlink' }); continue }
      if (st.isDirectory()) { walk(full); continue }
      if (!st.isFile()) { violations.push({ path: rel, code: 'special-file' }); continue }
      if (include && !include(rel)) continue
      files.push({ path: rel, sha256: sha256(readFileSync(full)), bytes: st.size, executable: Boolean(st.mode & 0o111) })
    }
  }
  walk(base)
  return { schema: INVENTORY_SCHEMA, files, violations, digest: sha256(canonicalJson(files)) }
}

/** Verify tree against a pinned inventory: missing/extra/changed all refuse.
 *  Executable-bit flips count as changed. */
export function verifyIntegrityInventory(root, pinned, options = {}) {
  if (!pinned || pinned.schema !== INVENTORY_SCHEMA || !Array.isArray(pinned.files)) return { ok: false, code: 'inventory-schema' }
  if (pinned.digest && pinned.digest !== sha256(canonicalJson(pinned.files))) return { ok: false, code: 'inventory-digest' }
  const actual = buildIntegrityInventory(root, options)
  const want = new Map(pinned.files.map(f => [f.path, f]))
  const got = new Map(actual.files.map(f => [f.path, f]))
  const missing = [...want.keys()].filter(p => !got.has(p))
  const extra = [...got.keys()].filter(p => !want.has(p))
  const changed = [...want.keys()].filter(p => got.has(p) && (got.get(p).sha256 !== want.get(p).sha256 || got.get(p).executable !== want.get(p).executable))
  const ok = !missing.length && !extra.length && !changed.length && !actual.violations.length
  return { ok, code: ok ? 'ok' : 'inventory-mismatch', missing, extra, changed, violations: actual.violations }
}

/** Tamper-evident seal for a project manifest: HMAC over canonical manifest
 *  chained to previous seal. Key stays with caller (never persisted here). */
export function sealProjectManifest(manifest, { key, previousSeal = null } = {}) {
  if (!key) throw Object.assign(new Error('seal requires key'), { code: 'seal-key-missing' })
  const body = canonicalJson(manifest)
  const mac = createHmac('sha256', key).update(`${previousSeal || 'genesis'}\n${body}`).digest('hex')
  return { algorithm: 'hmac-sha256-chain/v1', previousSeal, manifestDigest: sha256(body), seal: mac }
}
export function verifyProjectManifestSeal(manifest, sealed, { key } = {}) {
  if (!key || !sealed?.seal) return { ok: false, code: 'seal-missing' }
  const expect = sealProjectManifest(manifest, { key, previousSeal: sealed.previousSeal })
  const a = Buffer.from(expect.seal), b = Buffer.from(String(sealed.seal))
  const ok = a.length === b.length && timingSafeEqual(a, b) && expect.manifestDigest === sealed.manifestDigest
  return { ok, code: ok ? 'ok' : 'manifest-tampered' }
}

/** Validate archive entries before extraction: no absolute/traversal paths,
 *  no symlink/hardlink entries, no device files, bounded count/size. */
export function validateArchiveEntries(entries, { maxEntries = 20000, maxTotalBytes = 512 * 1024 * 1024 } = {}) {
  const violations = []
  let total = 0
  if (!Array.isArray(entries)) return { ok: false, code: 'entries-schema', violations }
  if (entries.length > maxEntries) violations.push({ code: 'too-many-entries' })
  for (const e of entries) {
    const p = String(e?.path || '')
    if (!p || p.startsWith('/') || /^[a-zA-Z]:/.test(p) || p.split('/').includes('..') || p.includes('\\')) violations.push({ path: p, code: 'unsafe-path' })
    if (e?.type && !['file', 'directory'].includes(e.type)) violations.push({ path: p, code: `entry-type-${e.type}` })
    total += Number(e?.bytes || 0)
  }
  if (total > maxTotalBytes) violations.push({ code: 'archive-too-large' })
  return { ok: violations.length === 0, code: violations.length ? 'archive-unsafe' : 'ok', violations }
}

/** Rollback proof: restored tree must match the pre-update inventory exactly. */
export function verifyRollback(root, preUpdateInventory, options = {}) {
  const r = verifyIntegrityInventory(root, preUpdateInventory, options)
  return { ...r, code: r.ok ? 'rollback-verified' : 'rollback-mismatch' }
}

/** Install transaction state machine (GPT R10 P0: transaction before signature).
 *  prepared -> verified -> installing -> committed; failure paths explicit.
 *  Recovery decision on restart: never guess, incomplete => rollback/recovery. */
export const INSTALL_STATES = Object.freeze(['prepared','verified','installing','committed','rollback_required','rolled_back','recovery_required'])
const TRANSITIONS = { prepared:['verified','recovery_required'], verified:['installing','rollback_required','recovery_required'],
  installing:['committed','rollback_required','recovery_required'], committed:[],
  rollback_required:['rolled_back','recovery_required'], rolled_back:[], recovery_required:['rolled_back'] }
export function transitionInstall(tx, next) {
  if (!tx || !INSTALL_STATES.includes(tx.state)) return { ok:false, code:'tx-state' }
  if (!(TRANSITIONS[tx.state]||[]).includes(next)) return { ok:false, code:'tx-transition', from:tx.state, to:next }
  return { ok:true, tx:{ ...tx, state:next, updatedAt:new Date().toISOString() } }
}
export function recoverInstallTransaction(tx) {
  if (!tx) return { action:'none' }
  if (tx.state==='committed' || tx.state==='rolled_back') return { action:'none', state:tx.state }
  if (tx.state==='prepared' || tx.state==='verified') return { action:'discard-staging', state:tx.state }
  if (tx.state==='installing' || tx.state==='rollback_required') return { action:'rollback-required', state:tx.state }
  return { action:'recovery-required', state:tx.state }
}
/** Honest integrity level: HMAC with locally-stored key is not strong tamper-proof. */
export function manifestIntegrityLevel({ sealed, keyStorage } = {}) {
  if (!sealed) return 'integrity_unverified'
  if (sealed.algorithm?.startsWith('hmac') && keyStorage==='trusted') return 'hmac_verified'
  if (sealed.algorithm?.startsWith('hmac')) return 'local_hash_only'
  return 'integrity_unverified'
}
