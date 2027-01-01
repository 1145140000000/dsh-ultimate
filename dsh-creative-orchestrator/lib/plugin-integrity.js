/**
 * Plugin self-integrity (Round 12, GPT 11.3).
 *
 * Honest limit: index.js statically imports lib modules, so lib code has
 * already executed before this verification runs. This is therefore a
 * registration gate + tamper detection, NOT pre-execution trust: when
 * verification fails, apply() registers zero tools/routes/workers.
 * A local inventory digest is consistency evidence, not authenticity:
 * an attacker who can rewrite both lib/ and the inventory defeats it.
 * trust='local_inventory_only' unless the host supplies an expected
 * inventory digest through its trusted config channel
 * (trust='host_pinned_digest').
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildIntegrityInventory, canonicalJson } from './supply-chain-integrity.js'

export const PLUGIN_INVENTORY_SCHEMA = 'dsh-plugin-inventory/v1'
export const PLUGIN_INVENTORY_FILE = 'plugin-integrity-inventory.json'
const HEX64 = /^[a-f0-9]{64}$/
const sha256 = data => createHash('sha256').update(data).digest('hex')

/** Generate the version-bound inventory over lib/ (release-time tooling).
 *  The inventory file itself lives at plugin root, outside lib/, so it is
 *  never inside its own file map (no circular self-reference). */
export function generatePluginInventory({ pluginRoot, version } = {}) {
  const root = resolve(pluginRoot)
  const files = []
  for (const dir of ['lib', 'modules']) {
    const inv = buildIntegrityInventory(join(root, dir))
    if (inv.violations.length) {
      return { ok: false, code: 'inventory-violations', violations: inv.violations }
    }
    files.push(...inv.files.map(f => ({ path: `${dir}/${f.path}`, sha256: f.sha256, bytes: f.bytes, executable: f.executable })))
  }
  files.sort((a, b) => a.path.localeCompare(b.path))
  const body = { schema: PLUGIN_INVENTORY_SCHEMA, version: String(version || ''), algorithm: 'sha256', files }
  return { ok: true, inventory: { ...body, digest: sha256(canonicalJson(body)) } }
}

function validateInventoryShape(inv) {
  if (!inv || inv.schema !== PLUGIN_INVENTORY_SCHEMA) return 'inventory-schema'
  if (inv.algorithm !== 'sha256') return 'inventory-algorithm'
  if (!inv.version || typeof inv.version !== 'string') return 'inventory-version-missing'
  if (!Array.isArray(inv.files) || inv.files.length === 0) return 'inventory-files'
  const seen = new Set()
  for (const f of inv.files) {
    const p = String(f?.path || '')
    if (!(p.startsWith('lib/') || p.startsWith('modules/')) || p.startsWith('/') || p.includes('\\') || p.split('/').includes('..') || p.split('/').includes('.')) return 'inventory-paths'
    if (seen.has(p)) return 'inventory-duplicate-path'
    seen.add(p)
    if (!HEX64.test(String(f.sha256 || ''))) return 'inventory-file-hash'
  }
  const { digest, ...body } = inv
  if (!HEX64.test(String(digest || '')) || digest !== sha256(canonicalJson(body))) return 'inventory-digest'
  return null
}

/**
 * Verify lib/ against the inventory. Fail-closed: missing/unparseable
 * inventory, version mismatch, missing/extra/changed/symlinked files all
 * return integrity_failed. A second hashing pass catches mutation during
 * verification (consistency check, not immutability proof).
 */
export function verifyPluginLoadIntegrity({ pluginRoot, inventoryPath = null, expectedVersion = null, expectedDigest = null } = {}) {
  const fail = (code, extra = {}) => ({ ok: false, status: 'integrity_failed', code, trust: expectedDigest ? 'host_pinned_digest' : 'local_inventory_only', ...extra })
  if (!pluginRoot) return fail('plugin-root-missing')
  const root = resolve(pluginRoot)
  const invPath = inventoryPath ? resolve(inventoryPath) : join(root, PLUGIN_INVENTORY_FILE)
  if (!existsSync(invPath)) return fail('inventory-missing')
  let inv
  try { inv = JSON.parse(readFileSync(invPath, 'utf8')) } catch { return fail('inventory-unparseable') }
  const shapeError = validateInventoryShape(inv)
  if (shapeError) return fail(shapeError)
  if (expectedDigest && inv.digest !== String(expectedDigest).toLowerCase()) return fail('inventory-digest-not-host-pinned')
  let pkgVersion = expectedVersion
  if (!pkgVersion) {
    try { pkgVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version } catch { return fail('package-version-unavailable') }
  }
  if (String(pkgVersion) !== inv.version) return fail('inventory-version-mismatch', { inventoryVersion: inv.version, packageVersion: String(pkgVersion) })

  const pass = () => {
    const got = new Map()
    const violations = []
    const digests = []
    for (const dir of ['lib', 'modules']) {
      const actual = buildIntegrityInventory(join(root, dir))
      for (const f of actual.files) got.set(`${dir}/${f.path}`, f)
      violations.push(...actual.violations)
      digests.push(actual.digest)
    }
    const actual = { violations, digest: digests.join(':') }
    const want = new Map(inv.files.map(f => [f.path, f]))
    return {
      missing: [...want.keys()].filter(p => !got.has(p)),
      extra: [...got.keys()].filter(p => !want.has(p)),
      changed: [...want.keys()].filter(p => got.has(p) && (got.get(p).sha256 !== want.get(p).sha256 || got.get(p).executable !== Boolean(want.get(p).executable))),
      violations: actual.violations,
      digest: actual.digest,
    }
  }
  let first
  try { first = pass() } catch { return fail('lib-tree-unreadable') }
  if (first.missing.length || first.extra.length || first.changed.length || first.violations.length) {
    return fail('lib-tree-mismatch', { missing: first.missing, extra: first.extra, changed: first.changed, violations: first.violations })
  }
  let second
  try { second = pass() } catch { return fail('lib-tree-unreadable') }
  if (second.digest !== first.digest || second.missing.length || second.extra.length || second.changed.length || second.violations.length) {
    return fail('lib-tree-mutated-during-verify')
  }
  return {
    ok: true, status: 'integrity_verified', code: 'ok',
    trust: expectedDigest ? 'host_pinned_digest' : 'local_inventory_only',
    version: inv.version, inventoryDigest: inv.digest, fileCount: inv.files.length,
    note: 'post-import registration gate; static imports already executed, this is tamper detection not pre-execution trust',
  }
}
