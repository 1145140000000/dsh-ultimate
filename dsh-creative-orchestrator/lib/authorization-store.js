// Persisted authorization state (GPT round 7 P0): revocations and
// completions survive restart; active authorizations do not (boot epoch).
// Legacy rendering is an explicit allowlist with expiry + reason, never
// an audit-only classification. Corrupt state fails closed.
import { mkdir, readFile, rename, writeFile, open } from 'node:fs/promises'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'

// One boot epoch per process. Authorizations carry it; after a restart
// the epoch differs, so a persisted/copied active authorization is dead
// until resumeAuthorization revalidates manifest + inputsHash and
// reissues under the current epoch.
export const BOOT_ID = `boot-${randomBytes(6).toString('hex')}`

const MAX_ENTRIES = 1000
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000

export function validateLegacyEntry(entry, now = Date.now()) {
  if (!entry || typeof entry !== 'object') return { ok: false, code: 'legacy-entry-invalid' }
  const subject = entry.toolName || entry.route || entry.boundary
  if (!subject || typeof subject !== 'string') return { ok: false, code: 'legacy-entry-no-subject' }
  if (!entry.reason || String(entry.reason).trim().length < 8) return { ok: false, code: 'legacy-entry-no-reason' }
  if (!entry.owner || !String(entry.owner).trim()) return { ok: false, code: 'legacy-entry-no-owner' }
  const expiresAt = Number(entry.expiresAt)
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return { ok: false, code: 'legacy-entry-expired' }
  return { ok: true, entry: { ...entry, expiresAt } }
}

// Match a legacy subject against allowlist entries. Exact subject match,
// optional projectId scoping (entry without projectId matches any).
export function matchLegacyAllowlist(entries, { toolName = null, route = null, boundary = null, projectId = null } = {}, now = Date.now()) {
  for (const raw of entries || []) {
    const v = validateLegacyEntry(raw, now)
    if (!v.ok) continue
    const e = v.entry
    const subjectOk =
      (e.toolName && toolName && e.toolName === toolName) ||
      (e.route && route && e.route === route) ||
      (e.boundary && boundary && (e.boundary === boundary || (e.boundary.endsWith(':*') && boundary.startsWith(e.boundary.slice(0, -1)))))
    if (!subjectOk) continue
    if (e.projectId && String(e.projectId) !== String(projectId || '')) continue
    return e
  }
  return null
}

const prune = (map, now) => {
  const rows = Object.entries(map).filter(([, v]) => now - Number(v?.at || 0) <= MAX_AGE_MS)
  rows.sort((a, b) => Number(a[1]?.at || 0) - Number(b[1]?.at || 0))
  return Object.fromEntries(rows.slice(-MAX_ENTRIES))
}

export function createAuthorizationStore({ dir, now = () => Date.now() } = {}) {
  if (!dir) throw new TypeError('authorization store dir is required')
  const file = join(dir, 'authorization-state.json')
  const marker = join(dir, 'authorization-store.initialized')
  let state = null
  let loadError = null
  let writeChain = Promise.resolve()

  async function load() {
    if (state || loadError) return state
    try {
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) throw new Error('bad schema')
      state = {
        version: 1,
        generation: Number(parsed.generation) || 0,
        instanceEpoch: parsed.instanceEpoch || null,
        updatedAt: parsed.updatedAt || null,
        revoked: parsed.revoked && typeof parsed.revoked === 'object' ? parsed.revoked : {},
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        issued: parsed.issued && typeof parsed.issued === 'object' ? parsed.issued : {},
        legacyAllowlist: Array.isArray(parsed.legacyAllowlist) ? parsed.legacyAllowlist : [],
      }
    } catch (err) {
      if (err?.code === 'ENOENT') {
        // Missing store after initialization is not a fresh install:
        // revocations may have existed, so fail closed.
        let initialized = false
        try { await readFile(marker, 'utf8'); initialized = true } catch {}
        if (initialized) { loadError = new Error('authorization store missing after initialization'); state = null }
        else state = { version: 1, generation: 0, instanceEpoch: BOOT_ID, updatedAt: null, revoked: {}, completed: {}, issued: {}, legacyAllowlist: [] }
      } else {
        loadError = err // corrupt/unreadable: fail closed, never silently reset revocations
        state = null
      }
    }
    return state
  }

  async function persist() {
    const run = async () => {
      await mkdir(dir, { recursive: true, mode: 0o700 })
      state.revoked = prune(state.revoked, now())
      state.completed = prune(state.completed, now())
      state.issued = prune(state.issued, now())
      state.generation = (Number(state.generation) || 0) + 1
      state.instanceEpoch = BOOT_ID
      state.updatedAt = now()
      const tmp = `${file}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`
      const fh = await open(tmp, 'w', 0o600)
      try { await fh.writeFile(JSON.stringify(state, null, 2)); await fh.sync() } finally { await fh.close() }
      await rename(tmp, file)
      await writeFile(marker, JSON.stringify({ initializedAt: now(), generation: state.generation }), { mode: 0o600 }).catch(() => {})
      try { const dh = await open(dir, 'r'); try { await dh.sync() } finally { await dh.close() } } catch {}
    }
    writeChain = writeChain.then(run, run)
    return writeChain
  }

  return {
    file,
    async ready() { await load(); return loadError ? { ok: false, code: 'authorization-state-corrupt' } : { ok: true } },
    async isRevoked(id) { await load(); if (loadError) return true; return Boolean(id && state.revoked[String(id)]) },
    async isCompleted(id) { await load(); if (loadError) return true; return Boolean(id && state.completed[String(id)]) },
    async revoke(id, reason = '') {
      await load(); if (loadError) return { ok: false, code: 'authorization-state-corrupt' }
      if (id) { state.revoked[String(id)] = { at: now(), reason: String(reason).slice(0, 200) }; await persist() }
      return { ok: true, revoked: Object.keys(state.revoked).length }
    },
    async complete(id) {
      await load(); if (loadError) return { ok: false, code: 'authorization-state-corrupt' }
      if (id) { state.completed[String(id)] = { at: now() }; await persist() }
      return { ok: true, completed: Object.keys(state.completed).length }
    },
    async recordIssued(auth) {
      await load(); if (loadError || !auth?.authorizationId) return { ok: false, code: 'authorization-state-corrupt' }
      state.issued[String(auth.authorizationId)] = { at: now(), projectId: auth.projectId || null,
        toolName: auth.toolName || null, policy: auth.policy, state: auth.state || null,
        inputsHash: auth.inputsHash || null, expiresAt: auth.expiresAt || null, instanceEpoch: auth.bootId || BOOT_ID }
      await persist()
      return { ok: true }
    },
    async legacyEntries() { await load(); return loadError ? [] : [...state.legacyAllowlist] },
    async addLegacyEntry(entry) {
      await load(); if (loadError) return { ok: false, code: 'authorization-state-corrupt' }
      const v = validateLegacyEntry(entry, now())
      if (!v.ok) return v
      state.legacyAllowlist.push(v.entry)
      await persist()
      return { ok: true, entry: v.entry }
    },
    async snapshot() { await load(); return loadError ? null : JSON.parse(JSON.stringify(state)) },
  }
}
