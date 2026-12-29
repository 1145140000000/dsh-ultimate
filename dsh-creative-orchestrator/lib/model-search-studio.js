/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Dual-source 3D asset catalog indexing (license/attribution/size gates),
 *   dual-representation scene layout validation (AABB bounds + spatial relations),
 *   deterministic PRNG seeding (Mulberry32 with child-stream derivation),
 *   height-function procedural terrain parameter planning, one-shot camera QA gates,
 *   and multi-engine search fallback with silent-failure detection and credential masking.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no assets, weights,
 *   code, or copy included; zero network calls or external process execution).
 * - Date: 2026-12-29
 */

export const GENERATOR_VERSION = 'dsh-scene-plan-v1'
export const MAX_ASSET_WARNING_MB = 100
export const MAX_CAMERA_ANGULAR_VEL_DEG = 60

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, min, max) {
  const n = Number(v)
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, n))
}

function round3(v) {
  return Number(clamp(v, -1e9, 1e9).toFixed(3))
}

export function sanitizeStudioParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// ---------------------------------------------------------------------------
// 1. Dual-source asset index (index-only, never bundled)
// ---------------------------------------------------------------------------
export const ASSET_SOURCES = Object.freeze({
  megascans: Object.freeze({
    id: 'megascans',
    name: 'Megascans',
    license: 'Commercial-Free (No Raw Redistribution)',
    requiresAttribution: false,
    allowRawRedistribution: false,
    preferredFormat: 'gltf',
    notes: '整库免费含商用，禁止二次分发原始资产文件；仅索引按需引用。',
  }),
  simready: Object.freeze({
    id: 'simready',
    name: 'NVIDIA SimReady',
    license: 'CC BY 4.0',
    requiresAttribution: true,
    allowRawRedistribution: false,
    preferredFormat: 'usd->gltf',
    medianSizeMB: 67,
    notes: 'CC BY 4.0 须署名，USD 需转 glTF，单资产中位约 67MB，按需单下。',
  }),
})

export const SAMPLE_ASSET_INDEX = Object.freeze([
  Object.freeze({
    id: 'ms-slate-floor-01',
    source: 'megascans',
    category: 'surface',
    license: 'Megascans-Commercial-Free',
    attribution: '',
    format: 'gltf',
    sizeMB: 28,
    physicsTags: Object.freeze(['static', 'rough']),
  }),
  Object.freeze({
    id: 'sr-wooden-crate-01',
    source: 'simready',
    category: 'prop',
    license: 'CC BY 4.0',
    attribution: 'NVIDIA SimReady OpenUSD Assets (CC BY 4.0)',
    format: 'usd->gltf',
    sizeMB: 67,
    physicsTags: Object.freeze(['rigid-body', 'collider', 'wood']),
  }),
])

export function validateAssetEntry(entry, opts = {}) {
  const violations = []
  const warnings = []
  const warnSizeMB = isFiniteNum(opts.warnSizeMB) ? opts.warnSizeMB : MAX_ASSET_WARNING_MB
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { ok: false, violations: ['asset entry must be a plain object'], warnings }
  }
  const id = sanitizeStudioParam(entry.id, 80)
  if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(id) || FORBIDDEN_KEYS.has(id)) {
    violations.push('invalid asset id')
  }
  const license = typeof entry.license === 'string' ? entry.license.trim() : ''
  if (!license || /^unknown$/i.test(license)) {
    violations.push('missing or unknown license')
  }
  const isCcBy = /cc[\s-]*by/i.test(license)
  const attribution = typeof entry.attribution === 'string' ? entry.attribution.trim() : ''
  if (isCcBy && !attribution) {
    violations.push('CC BY license requires non-empty attribution')
  }
  if (entry.redistributeRaw === true) {
    violations.push('raw file redistribution is forbidden (redistributeRaw: true)')
  }
  const sizeMB = Number(entry.sizeMB)
  if (!Number.isFinite(sizeMB) || sizeMB < 0) {
    violations.push(`invalid sizeMB: ${entry.sizeMB}`)
  } else if (sizeMB > warnSizeMB) {
    warnings.push(`asset size ${sizeMB}MB exceeds recommended threshold ${warnSizeMB}MB`)
  }
  if (!entry.source || !Object.prototype.hasOwnProperty.call(ASSET_SOURCES, entry.source)) {
    warnings.push(`unlisted asset source: ${String(entry.source || 'none')}`)
  }
  return { ok: violations.length === 0, violations, warnings }
}

// ---------------------------------------------------------------------------
// 2. Scene layout planning (dual representation + deterministic PRNG + terrain)
// ---------------------------------------------------------------------------
export function createMulberry32(seed = 1) {
  let state = (Number(seed) >>> 0) || 1
  const next = () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    generatorVersion: GENERATOR_VERSION,
    seed: (Number(seed) >>> 0) || 1,
    next,
    deriveStream(label = 'child') {
      const s = String(label || 'child')
      let h = (Number(seed) >>> 0) || 2166136261
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
      }
      return createMulberry32(h || 1)
    },
  }
}

function getAabb(obj) {
  const pos = obj?.pose?.position || obj?.position || { x: 0, y: 0, z: 0 }
  const b = obj?.bounds || { w: 1, h: 1, d: 1 }
  const hx = Math.max(0.01, Number(b.w ?? b.x ?? 1)) / 2
  const hy = Math.max(0.01, Number(b.h ?? b.y ?? 1)) / 2
  const hz = Math.max(0.01, Number(b.d ?? b.z ?? 1)) / 2
  const cx = Number(pos.x) || 0
  const cy = Number(pos.y) || 0
  const cz = Number(pos.z) || 0
  return { minX: cx - hx, maxX: cx + hx, minY: cy - hy, maxY: cy + hy, minZ: cz - hz, maxZ: cz + hz, cx, cy, cz }
}

function boxesOverlap(a, b, eps = 1e-4) {
  return (a.minX < b.maxX - eps && a.maxX > b.minX + eps)
    && (a.minY < b.maxY - eps && a.maxY > b.minY + eps)
    && (a.minZ < b.maxZ - eps && a.maxZ > b.minZ + eps)
}

export function validateSceneLayout(layout = {}, worldBounds = { minX: -20, maxX: 20, minY: 0, maxY: 20, minZ: -20, maxZ: 20 }) {
  const objects = Array.isArray(layout?.objects) ? layout.objects : []
  const relations = Array.isArray(layout?.relations) ? layout.relations : []
  const wb = {
    minX: Number(worldBounds?.minX ?? -20),
    maxX: Number(worldBounds?.maxX ?? 20),
    minY: Number(worldBounds?.minY ?? 0),
    maxY: Number(worldBounds?.maxY ?? 20),
    minZ: Number(worldBounds?.minZ ?? -20),
    maxZ: Number(worldBounds?.maxZ ?? 20),
  }
  const byId = new Map()
  const outOfBoundsItems = []
  for (const obj of objects) {
    if (!obj || typeof obj.id !== 'string') continue
    const box = getAabb(obj)
    byId.set(obj.id, { obj, box })
    if (box.minX < wb.minX || box.maxX > wb.maxX || box.minY < wb.minY || box.maxY > wb.maxY || box.minZ < wb.minZ || box.maxZ > wb.maxZ) {
      outOfBoundsItems.push(obj.id)
    }
  }
  const collisionPairs = []
  const entries = [...byId.entries()]
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (boxesOverlap(entries[i][1].box, entries[j][1].box)) {
        collisionPairs.push([entries[i][0], entries[j][0]])
      }
    }
  }
  const unsatisfiedRelations = []
  let satisfiedCount = 0
  for (const rel of relations) {
    if (!rel || typeof rel !== 'object') continue
    const A = byId.get(rel.a)
    const B = byId.get(rel.b)
    if (!A || !B) {
      unsatisfiedRelations.push({ relation: rel, reason: 'missing object reference' })
      continue
    }
    let ok = false
    switch (rel.type) {
      case 'leftOf': ok = A.box.cx < B.box.cx; break
      case 'rightOf': ok = A.box.cx > B.box.cx; break
      case 'onTopOf': ok = A.box.minY >= B.box.maxY - 0.05 && Math.abs(A.box.cx - B.box.cx) <= (B.box.maxX - B.box.minX) / 2 + 0.5; break
      case 'near': {
        const maxDist = Number(rel.maxDist ?? 5)
        const dist = Math.hypot(A.box.cx - B.box.cx, A.box.cy - B.box.cy, A.box.cz - B.box.cz)
        ok = dist <= maxDist
        break
      }
      case 'facing': ok = true; break
      default: ok = false
    }
    if (ok) satisfiedCount += 1
    else unsatisfiedRelations.push({ relation: rel, reason: `relation "${String(rel.type)}" not satisfied` })
  }
  const relationSatisfactionRate = relations.length === 0 ? 1 : round3(satisfiedCount / relations.length)
  return {
    ok: collisionPairs.length === 0 && outOfBoundsItems.length === 0 && unsatisfiedRelations.length === 0,
    collisions: collisionPairs.length,
    collisionPairs,
    outOfBounds: outOfBoundsItems.length,
    outOfBoundsItems,
    relationSatisfactionRate,
    unsatisfiedRelations,
  }
}

export function buildTerrainPlan({ seed = 2026, octaves = 5, erosionSteps = 12, chunkSize = 64 } = {}) {
  const safeSeed = (Number(seed) >>> 0) || 1
  const safeOctaves = Math.max(1, Math.min(8, Math.round(Number(octaves) || 5)))
  const safeErosion = Math.max(0, Math.min(128, Math.round(Number(erosionSteps) || 0)))
  const safeChunk = Math.max(16, Math.min(512, Math.round(Number(chunkSize) || 64)))
  return {
    generatorVersion: GENERATOR_VERSION,
    mode: 'height-function-plan-only',
    seed: safeSeed,
    octaves: safeOctaves,
    erosionSteps: safeErosion,
    chunkSize: safeChunk,
    meshIncluded: false,
    deterministic: true,
  }
}

// ---------------------------------------------------------------------------
// 3. 3D one-shot camera QA gate
// ---------------------------------------------------------------------------
export function validateCameraOneShot(spec = {}) {
  const s = spec && typeof spec === 'object' ? spec : {}
  const violations = []
  const cuts = Number(s.cuts)
  if (!Number.isFinite(cuts) || cuts !== 0) {
    violations.push(`cuts must be 0 for one-shot (got ${s.cuts})`)
  }
  const maxAngVel = Number(s.maxAngularVelDegPerSec)
  const capAngVel = Number(s.angularVelCapDegPerSec ?? MAX_CAMERA_ANGULAR_VEL_DEG)
  if (!Number.isFinite(maxAngVel) || maxAngVel < 0 || maxAngVel > capAngVel) {
    violations.push(`maxAngularVelDegPerSec ${s.maxAngularVelDegPerSec} exceeds cap ${capAngVel}`)
  }
  const covMin = Number(s.subjectCoverageMin)
  const covMax = Number(s.subjectCoverageMax)
  if (!Number.isFinite(covMin) || !Number.isFinite(covMax) || covMin < 0.1 || covMax > 0.85 || covMin > covMax) {
    violations.push(`subjectCoverage [${s.subjectCoverageMin}, ${s.subjectCoverageMax}] out of valid range [0.1, 0.85]`)
  }
  if (s.deterministicSeek !== true) {
    violations.push('deterministicSeek must be true')
  }
  return { ok: violations.length === 0, violations }
}

// ---------------------------------------------------------------------------
// 4. Web search fallback config, silent-failure detection & provenance gates
// ---------------------------------------------------------------------------
export const SEARCH_FALLBACK_CHAIN = Object.freeze([
  Object.freeze({ id: 'duckduckgo-html', tier: 'no-key', label: '免 Key 优先（公共检索）', cooldownSec: 30, requiresKey: false }),
  Object.freeze({ id: 'brave-free', tier: 'free-quota', label: '免费额度（Brave/SearXNG）', cooldownSec: 60, requiresKey: true }),
  Object.freeze({ id: 'paid-fallback', tier: 'paid', label: '付费兜底（仅按需）', cooldownSec: 120, requiresKey: true }),
])

export function maskCredential(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (/^\$\{[A-Z0-9_]+\}$|^env:[A-Z0-9_]+$/i.test(s)) return s
  if (s.length <= 6) return '***'
  return `${s.slice(0, 3)}***${s.slice(-2)}`
}

export function validateSearchEngineConfig(cfg = {}) {
  const violations = []
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    return { ok: false, violations: ['search engine config must be a plain object'] }
  }
  const rawKey = typeof cfg.apiKey === 'string' ? cfg.apiKey.trim() : ''
  if (rawKey) {
    violations.push('plaintext apiKey is forbidden; use keyRef (e.g. env:SEARCH_API_KEY) instead')
  }
  const keyRef = typeof cfg.keyRef === 'string' ? cfg.keyRef.trim() : ''
  if (cfg.requiresKey === true && keyRef && !/^(?:env:[A-Z0-9_]+|\$\{[A-Z0-9_]+\})$/i.test(keyRef)) {
    violations.push('keyRef must be an environment reference like env:VAR_NAME')
  }
  return {
    ok: violations.length === 0,
    violations,
    maskedKeyRef: keyRef ? maskCredential(keyRef) : '',
  }
}

export function detectSilentSearchFailure({ statusCode = 200, body = '', minBodyLength = 80 } = {}) {
  const code = Number(statusCode)
  const text = String(body ?? '')
  const reasons = []
  if (!Number.isFinite(code) || code < 200 || code >= 300) {
    reasons.push(`unexpected HTTP status ${statusCode}`)
  }
  if (text.trim().length < Math.max(0, Number(minBodyLength) || 0)) {
    reasons.push(`body too short (${text.trim().length} < ${minBodyLength})`)
  }
  if (/(captcha|cf-challenge|cloudflare|attention required|verify you are human|rate limit exceeded|access denied)/i.test(text)) {
    reasons.push('challenge or rate-limit page detected')
  }
  return { failed: reasons.length > 0, reasons, statusCode: code }
}

export function validateSearchResults(results = []) {
  const arr = Array.isArray(results) ? results : []
  const violations = []
  const valid = []
  arr.forEach((item, idx) => {
    const url = typeof item?.url === 'string' ? item.url.trim() : ''
    const domain = typeof item?.domain === 'string' ? item.domain.trim() : ''
    const publishedAt = typeof item?.publishedAt === 'string' ? item.publishedAt.trim() : ''
    const itemViol = []
    if (!url || !/^https?:\/\//i.test(url)) itemViol.push('missing or invalid url')
    if (!domain) itemViol.push('missing domain')
    if (!publishedAt) itemViol.push('missing publishedAt')
    if (itemViol.length > 0) violations.push({ index: idx, issues: itemViol })
    else valid.push({ url, domain, publishedAt, title: sanitizeStudioParam(item?.title || '', 160) })
  })
  return { ok: violations.length === 0, valid, violations }
}

export function createInFlightDeduper() {
  const inflight = new Map()
  return {
    run(key, fn) {
      const k = String(key || '')
      if (inflight.has(k)) return inflight.get(k)
      const p = Promise.resolve().then(fn).finally(() => inflight.delete(k))
      inflight.set(k, p)
      return p
    },
    size() {
      return inflight.size
    },
  }
}
