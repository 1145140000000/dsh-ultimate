/**
 * Hard Tool-Layer Asset Token Gate & Blender VDB Volume Helper (`asset-token-gate.js`).
 *
 * Enforces real-asset verification at the tool/MCP boundary so even weaker
 * models cannot skip downloading real media assets or fabricate fake paths:
 * - Issues SHA-256 bound `asset_token` entries for downloaded/verified files.
 * - Requires non-empty HTTP(S) `sourceUrl` for web-sourced entity kinds (blocks local fake registration).
 * - Optionally persists session tokens to disk so restarts / multi-process runs retain state.
 * - Verifies token existence, file presence, and SHA-256 integrity on render calls.
 * - Emits structured error codes (`ASSET_TOKEN_REQUIRED`, `ASSET_TOKEN_NOT_FOUND`,
 *   `ASSET_TOKEN_HASH_MISMATCH`, `ASSET_TOKEN_FILE_MISSING`, `ASSET_SOURCE_URL_REQUIRED`,
 *   `FALLBACK_ICON_BLOCKED`).
 */

import { createHash, randomBytes } from 'node:crypto'
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export const ASSET_TOKEN_ERRORS = Object.freeze({
  REQUIRED: 'ASSET_TOKEN_REQUIRED',
  NOT_FOUND: 'ASSET_TOKEN_NOT_FOUND',
  FILE_MISSING: 'ASSET_TOKEN_FILE_MISSING',
  HASH_MISMATCH: 'ASSET_TOKEN_HASH_MISMATCH',
  SOURCE_URL_REQUIRED: 'ASSET_SOURCE_URL_REQUIRED',
  FALLBACK_BLOCKED: 'FALLBACK_ICON_BLOCKED',
})

export const STRICT_ASSET_KINDS = Object.freeze(['logo', 'icon', 'ui', 'real_object', 'photo', 'image'])

export function isValidHttpUrl(value) {
  const raw = String(value || '').trim()
  if (!raw) return false
  try {
    const u = new URL(raw)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export async function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(String(filePath))
    stream.on('data', chunk => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

function hasValidImageSignature(filePath) {
  const lower = String(filePath || '').toLowerCase()
  const isPng = lower.endsWith('.png')
  const isJpg = lower.endsWith('.jpg') || lower.endsWith('.jpeg')
  const isWebp = lower.endsWith('.webp')
  const isGif = lower.endsWith('.gif')
  if (!isPng && !isJpg && !isWebp && !isGif) return true
  try {
    const buf = readFileSync(String(filePath))
    if (buf.length < 12) return false
    if (isPng) return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
    if (isJpg) return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    if (isGif) return buf.slice(0, 4).toString('ascii') === 'GIF8'
    if (isWebp) return buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP'
  } catch {
    return false
  }
  return true
}

export function createAssetTokenRegistry({ persistPath = '', requireTrustedSource = false, verifyImageSignatures = requireTrustedSource } = {}) {
  const entries = new Map()
  const trustedUrls = new Set()
  const storeFile = persistPath ? String(persistPath).trim() : ''

  function loadFromDisk() {
    if (!storeFile || !existsSync(storeFile)) return
    try {
      const parsed = JSON.parse(readFileSync(storeFile, 'utf8'))
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.entries)) {
          for (const rec of parsed.entries) {
            if (rec && typeof rec.token === 'string' && rec.assetPath && rec.sha256) {
              entries.set(rec.token, rec)
            }
          }
        }
        if (Array.isArray(parsed.trustedUrls)) {
          for (const u of parsed.trustedUrls) {
            if (typeof u === 'string' && u.trim()) trustedUrls.add(u.trim())
          }
        }
      }
    } catch {
      // Ignore corrupt cache file; start fresh
    }
  }

  function saveToDisk() {
    if (!storeFile) return
    try {
      loadFromDisk()
      mkdirSync(dirname(storeFile), { recursive: true })
      const tmp = `${storeFile}.tmp-${process.pid}-${Date.now()}`
      writeFileSync(tmp, JSON.stringify({ version: 1, entries: [...entries.values()], trustedUrls: [...trustedUrls] }, null, 2), 'utf8')
      renameSync(tmp, storeFile)
    } catch {
      // Non-fatal in read-only sandboxes
    }
  }

  loadFromDisk()

  return {
    recordTrustedDownloadUrl(url) {
      const clean = String(url || '').trim()
      if (isValidHttpUrl(clean)) {
        trustedUrls.add(clean)
        saveToDisk()
        return { ok: true, url: clean }
      }
      return { ok: false, error: ASSET_TOKEN_ERRORS.SOURCE_URL_REQUIRED, message: 'Invalid trusted download URL' }
    },
    isTrustedDownloadUrl(url) {
      return trustedUrls.has(String(url || '').trim())
    },
    async issue({ assetPath, sha256 = '', sourceUrl = '', kind = 'image', requireSourceUrl = false } = {}) {
      if (!assetPath || typeof assetPath !== 'string') {
        return { ok: false, error: ASSET_TOKEN_ERRORS.FILE_MISSING, message: 'assetPath is required' }
      }
      if (!existsSync(assetPath)) {
        return { ok: false, error: ASSET_TOKEN_ERRORS.FILE_MISSING, message: `asset file not found: ${assetPath}` }
      }
      if (verifyImageSignatures && !hasValidImageSignature(assetPath)) {
        return { ok: false, error: ASSET_TOKEN_ERRORS.HASH_MISMATCH, message: `asset file failed image signature check: ${assetPath}` }
      }
      const normKind = String(kind || 'image').trim().toLowerCase()
      const mustHaveUrl = Boolean(requireSourceUrl || STRICT_ASSET_KINDS.includes(normKind))
      if (mustHaveUrl && !isValidHttpUrl(sourceUrl)) {
        return {
          ok: false,
          error: ASSET_TOKEN_ERRORS.SOURCE_URL_REQUIRED,
          kind: normKind,
          message: `A valid http(s) sourceUrl is required when issuing an asset_token for kind="${normKind}". Local fabricated files without web provenance are blocked.`,
        }
      }
      if (requireTrustedSource && !trustedUrls.has(String(sourceUrl || '').trim())) {
        return {
          ok: false,
          error: ASSET_TOKEN_ERRORS.SOURCE_URL_REQUIRED,
          kind: normKind,
          message: `sourceUrl is not in the trusted downloaded URL provenance list: ${sourceUrl}`,
        }
      }
      const hash = sha256 ? String(sha256).trim().toLowerCase() : await computeFileSha256(assetPath)
      const token = `ast_${randomBytes(6).toString('hex')}_${hash.slice(0, 8)}`
      const record = {
        token,
        assetPath: String(assetPath),
        sha256: hash,
        sourceUrl: String(sourceUrl || '').trim(),
        kind: normKind,
        issuedAt: new Date().toISOString(),
      }
      entries.set(token, record)
      saveToDisk()
      return { ok: true, ...record }
    },

    async verify(token, { requireFileExists = true, checkHash = true } = {}) {
      const clean = String(token || '').trim()
      if (!clean) {
        return { ok: false, error: ASSET_TOKEN_ERRORS.REQUIRED, message: 'asset_token is required' }
      }
      let rec = entries.get(clean)
      if (!rec && storeFile) {
        loadFromDisk()
        rec = entries.get(clean)
      }
      if (!rec) {
        return { ok: false, error: ASSET_TOKEN_ERRORS.NOT_FOUND, token: clean, message: `asset_token not found in session registry: ${clean}` }
      }
      if (requireFileExists) {
        if (!existsSync(rec.assetPath)) {
          return { ok: false, error: ASSET_TOKEN_ERRORS.FILE_MISSING, token: clean, assetPath: rec.assetPath, message: `asset file missing on disk: ${rec.assetPath}` }
        }
        if (checkHash) {
          const actual = await computeFileSha256(rec.assetPath)
          if (actual !== rec.sha256) {
            return {
              ok: false,
              error: ASSET_TOKEN_ERRORS.HASH_MISMATCH,
              token: clean,
              expectedSha256: rec.sha256,
              actualSha256: actual,
              message: `asset file hash mismatch for token ${clean}`,
            }
          }
        }
      }
      return { ok: true, ...rec }
    },

    async verifyAll(tokens = [], { requireAtLeastOne = true, allowFallback = false } = {}) {
      const list = Array.isArray(tokens) ? tokens.filter(Boolean) : []
      if (requireAtLeastOne && list.length === 0) {
        return {
          ok: false,
          error: ASSET_TOKEN_ERRORS.REQUIRED,
          fallbackAllowed: Boolean(allowFallback),
          message: 'At least one verified asset_token is required before rendering this scene. Call web search + download and register the real asset first.',
        }
      }
      const verified = []
      for (const tok of list) {
        const res = await this.verify(tok)
        if (!res.ok) return { ...res, fallbackAllowed: Boolean(allowFallback) }
        verified.push(res)
      }
      return { ok: true, count: verified.length, verified }
    },

    async assertNoFallbackIcons(entities = [], { allowFallback = false } = {}) {
      const list = Array.isArray(entities) ? entities : []
      const blocked = []
      for (const ent of list) {
        const kind = String(ent?.kind || ent?.type || '').trim().toLowerCase()
        if (!STRICT_ASSET_KINDS.includes(kind)) continue
        const tok = ent?.assetToken || ent?.asset_token || ''
        const check = await this.verify(tok)
        if (!check.ok) {
          blocked.push({
            name: String(ent?.name || ent?.id || kind),
            kind,
            reason: check.error,
          })
        }
      }
      if (blocked.length > 0 && !allowFallback) {
        return {
          ok: false,
          error: ASSET_TOKEN_ERRORS.FALLBACK_BLOCKED,
          blocked,
          fallbackAllowed: false,
          message: `Blocked fallback/procedural drawing for strict visual entities: ${blocked.map(b => `${b.name}(${b.kind})`).join(', ')}. Fetch real web assets and pass verified asset_token values.`,
        }
      }
      return { ok: true, blocked }
    },

    list() {
      return [...entries.values()]
    },
  }
}

/**
 * Generates a Blender `bpy` snippet to import a real OpenVDB (.vdb) volume
 * (smoke/cloud/explosion) into Cycles instead of flat/sphere proxy fog.
 */
export function buildBlenderVdbVolumeSnippet({
  vdbPath = 'volume.vdb',
  name = 'DSH_VDB_Volume',
  location = [0, 0, 0],
  densityScale = 1.2,
  emissionStrength = 0.0,
} = {}) {
  const safePath = String(vdbPath).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const safeName = String(name).replace(/"/g, '\\"')
  const loc = Array.isArray(location) && location.length === 3 ? location.map(n => Number(n) || 0) : [0, 0, 0]
  return {
    ok: true,
    name: safeName,
    vdbPath: String(vdbPath),
    code: `# OpenVDB Volume import (Cycles)
import bpy
bpy.ops.object.volume_import(filepath="${safePath}", align='WORLD', location=(${loc.join(', ')}))
_vdb = bpy.context.active_object
_vdb.name = "${safeName}"
_mat = bpy.data.materials.new(name="${safeName}_Mat")
_mat.use_nodes = True
_nodes = _mat.node_tree.nodes
_links = _mat.node_tree.links
_nodes.clear()
_out = _nodes.new("ShaderNodeOutputMaterial")
_vol = _nodes.new("ShaderNodeVolumePrincipled")
_vol.inputs["Density"].default_value = ${Math.max(0.01, Number(densityScale) || 1.2)}
_vol.inputs["Emission Strength"].default_value = ${Math.max(0, Number(emissionStrength) || 0.0)}
_links.new(_vol.outputs["Volume"], _out.inputs["Volume"])
_vdb.data.materials.append(_mat)
`,
  }
}
