/**
 * Third-party Reference Notice
 * - Referenced mechanisms: deterministic mulberry32 sub-stream procedural world planning
 *   (terrain/city/foliage without mesh output), dual pose+relation text-to-scene layout parsing
 *   with explicit unresolved instructions, and least-privilege plugin sandbox capability gating.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, mesh generation, or external process execution).
 * - Date: 2026-12-29
 */

import crypto from 'node:crypto'
import { createMulberry32, GENERATOR_VERSION } from './model-search-studio.js'

export const SCENE_RELATIONS = Object.freeze(['leftOf', 'rightOf', 'onTopOf', 'facing', 'near'])
export const SANDBOX_CAPABILITIES = Object.freeze(['read-only', 'write-project', 'network', 'exec'])
export const DEFAULT_WORLD_BOUNDS = Object.freeze({
  minX: -50,
  maxX: 50,
  minY: 0,
  maxY: 40,
  minZ: -50,
  maxZ: 50,
})

const CAPABILITY_POLICY = Object.freeze({
  'read-only': { level: 0, requiresConsent: false, auditTag: 'sandbox.read' },
  'write-project': { level: 1, requiresConsent: true, auditTag: 'sandbox.write_project' },
  network: { level: 2, requiresConsent: true, auditTag: 'sandbox.network' },
  exec: { level: 3, requiresConsent: true, auditTag: 'sandbox.exec' },
})

export function sanitizeSceneSandboxParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function deriveStreamSeed(baseSeed, label) {
  let h = (Number(baseSeed) || 1) >>> 0
  const s = String(label ?? '')
  for (let i = 0; i < s.length; i += 1) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0
  }
  return h === 0 ? 1 : h
}

function sha256Digest(obj) {
  return 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj), 'utf8').digest('hex')
}

export function buildProceduralWorldPlan(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const violations = []

  const seed = Number.isInteger(s.seed) ? s.seed : 20261229
  const generatorVersion = sanitizeSceneSandboxParam(s.generatorVersion || GENERATOR_VERSION, 48)

  const terrainInput = isPlainObject(s.terrain) ? s.terrain : {}
  const octaves = Number.isInteger(terrainInput.octaves) ? terrainInput.octaves : 5
  const erosionSteps = Number.isInteger(terrainInput.erosionSteps) ? terrainInput.erosionSteps : 12
  const chunkSize = Number.isFinite(terrainInput.chunkSize) ? Number(terrainInput.chunkSize) : 64
  if (octaves < 1 || octaves > 12) violations.push({ field: 'terrain.octaves', reason: 'must_be_1_to_12' })
  if (erosionSteps < 0 || erosionSteps > 200) violations.push({ field: 'terrain.erosionSteps', reason: 'must_be_0_to_200' })
  if (chunkSize < 8 || chunkSize > 512) violations.push({ field: 'terrain.chunkSize', reason: 'must_be_8_to_512' })

  const cityInput = isPlainObject(s.city) ? s.city : {}
  const cols = Number.isInteger(cityInput.cols) ? cityInput.cols : 4
  const rows = Number.isInteger(cityInput.rows) ? cityInput.rows : 4
  const hMin = Number.isFinite(cityInput.minHeightM) ? Number(cityInput.minHeightM) : 8
  const hMax = Number.isFinite(cityInput.maxHeightM) ? Number(cityInput.maxHeightM) : 48
  if (cols < 0 || rows < 0 || cols > 64 || rows > 64) {
    violations.push({ field: 'cityGrid', reason: 'invalid_city_grid_dimensions' })
  }
  if (hMin < 0 || hMax < hMin) {
    violations.push({ field: 'buildingHeightRange', reason: 'invalid_building_height_range' })
  }

  const folInput = isPlainObject(s.foliage) ? s.foliage : {}
  const foliageDensity = Number.isFinite(folInput.density) ? Number(folInput.density) : 0.45
  const maxSlopeDeg = Number.isFinite(folInput.maxSlopeDeg) ? Number(folInput.maxSlopeDeg) : 35
  const elevMin = Number.isFinite(folInput.elevMin) ? Number(folInput.elevMin) : 0
  const elevMax = Number.isFinite(folInput.elevMax) ? Number(folInput.elevMax) : 120
  if (foliageDensity < 0 || foliageDensity > 1) {
    violations.push({ field: 'foliageDensity', reason: 'must_be_in_0_to_1' })
  }
  if (maxSlopeDeg < 0 || maxSlopeDeg > 90) {
    violations.push({ field: 'maxSlopeDeg', reason: 'must_be_in_0_to_90' })
  }
  if (elevMax < elevMin) {
    violations.push({ field: 'elevationRange', reason: 'elevMax_must_be_ge_elevMin' })
  }

  const baseRng = createMulberry32(seed)
  const terrainRng = baseRng.deriveStream('terrain')
  const cityRng = baseRng.deriveStream('city')
  const foliageRng = baseRng.deriveStream('foliage')

  const sampleTerrainHeight = Number((terrainRng.next() * 100).toFixed(4))
  const sampleBuildingHeight = Number((hMin + cityRng.next() * Math.max(0, hMax - hMin)).toFixed(4))
  const sampleFoliageAccept = foliageRng.next() <= foliageDensity

  const payload = {
    seed,
    generatorVersion,
    terrain: { octaves, erosionSteps, chunkSize },
    cityGrid: { cols, rows },
    buildingHeightRange: { min: hMin, max: hMax },
    foliage: { foliageDensity, maxSlopeDeg, elevationRange: { min: elevMin, max: elevMax } },
    streams: {
      terrain: sampleTerrainHeight,
      city: sampleBuildingHeight,
      foliageAccept: sampleFoliageAccept,
    },
  }

  return {
    valid: violations.length === 0,
    violations,
    meshIncluded: false,
    determinismDigest: sha256Digest(payload),
    plan: payload,
  }
}

const RELATION_PATTERNS = [
  { re: /^([A-Za-z0-9_-]+)\s+leftOf\s+([A-Za-z0-9_-]+)$/i, relation: 'leftOf' },
  { re: /^([A-Za-z0-9_-]+)\s+rightOf\s+([A-Za-z0-9_-]+)$/i, relation: 'rightOf' },
  { re: /^([A-Za-z0-9_-]+)\s+onTopOf\s+([A-Za-z0-9_-]+)$/i, relation: 'onTopOf' },
  { re: /^([A-Za-z0-9_-]+)\s+facing\s+([A-Za-z0-9_-]+)$/i, relation: 'facing' },
  { re: /^([A-Za-z0-9_-]+)\s+near\s+([A-Za-z0-9_-]+)$/i, relation: 'near' },
]

function boxesOverlap(a, b) {
  const ah = (a.size ?? 1) / 2
  const bh = (b.size ?? 1) / 2
  return (
    Math.abs(a.x - b.x) < ah + bh &&
    Math.abs(a.y - b.y) < ah + bh &&
    Math.abs(a.z - b.z) < ah + bh
  )
}

export function parseAndValidateTextLayout(commands = [], objects = [], worldBounds = DEFAULT_WORLD_BOUNDS) {
  const cmdList = Array.isArray(commands) ? commands : []
  const objList = Array.isArray(objects) ? objects : []
  const bounds = isPlainObject(worldBounds) ? worldBounds : DEFAULT_WORLD_BOUNDS

  const parsed = []
  const unresolved = []

  for (let i = 0; i < cmdList.length; i += 1) {
    const raw = sanitizeSceneSandboxParam(cmdList[i], 160)
    let matched = false
    for (const p of RELATION_PATTERNS) {
      const m = raw.match(p.re)
      if (m) {
        parsed.push({ subject: m[1], relation: p.relation, object: m[2], raw })
        matched = true
        break
      }
    }
    if (!matched) {
      unresolved.push({ index: i, command: raw, reason: 'unparsed_instruction' })
    }
  }

  const byId = new Map()
  const outOfBounds = []
  const collisions = []

  for (const obj of objList) {
    if (!isPlainObject(obj)) continue
    const id = sanitizeSceneSandboxParam(obj.id, 48)
    const pos = isPlainObject(obj.pose) ? obj.pose : obj
    const norm = {
      id,
      x: Number(pos.x ?? 0),
      y: Number(pos.y ?? 0),
      z: Number(pos.z ?? 0),
      size: Number(obj.size ?? 1),
      yawDeg: Number(pos.yawDeg ?? 0),
    }
    byId.set(id, norm)
    if (
      norm.x < bounds.minX || norm.x > bounds.maxX ||
      norm.y < bounds.minY || norm.y > bounds.maxY ||
      norm.z < bounds.minZ || norm.z > bounds.maxZ
    ) {
      outOfBounds.push(id)
    }
  }

  const normObjs = [...byId.values()]
  for (let i = 0; i < normObjs.length; i += 1) {
    for (let j = i + 1; j < normObjs.length; j += 1) {
      if (boxesOverlap(normObjs[i], normObjs[j])) {
        collisions.push([normObjs[i].id, normObjs[j].id])
      }
    }
  }

  let satisfiedCount = 0
  const relationResults = []
  for (const rel of parsed) {
    const a = byId.get(rel.subject)
    const b = byId.get(rel.object)
    if (!a || !b) {
      relationResults.push({ ...rel, satisfied: false, reason: 'missing_object_pose' })
      continue
    }
    let ok = false
    if (rel.relation === 'leftOf') ok = a.x < b.x
    else if (rel.relation === 'rightOf') ok = a.x > b.x
    else if (rel.relation === 'onTopOf') ok = a.y > b.y
    else if (rel.relation === 'near') {
      const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
      ok = dist <= 5.0
    } else if (rel.relation === 'facing') {
      ok = Number.isFinite(a.yawDeg)
    }
    if (ok) satisfiedCount += 1
    relationResults.push({ ...rel, satisfied: ok, reason: ok ? null : 'constraint_violated' })
  }

  const relationSatisfactionRate =
    parsed.length > 0 ? Number((satisfiedCount / parsed.length).toFixed(3)) : null

  return {
    parsed,
    unresolved,
    collisions,
    outOfBounds,
    relationResults,
    relationSatisfactionRate,
    valid: unresolved.length === 0 && collisions.length === 0 && outOfBounds.length === 0 &&
      (parsed.length === 0 || satisfiedCount === parsed.length),
  }
}

export function evaluateSandboxCapabilities(request = {}) {
  const r = isPlainObject(request) ? request : {}
  const requested = Array.isArray(r.capabilities) && r.capabilities.length > 0
    ? r.capabilities.map((c) => sanitizeSceneSandboxParam(c, 32).toLowerCase())
    : ['read-only']
  const userConsent = r.userConsent === true
  const pluginId = sanitizeSceneSandboxParam(r.pluginId || 'unnamed-plugin', 64)

  const unknown = requested.filter((c) => !SANDBOX_CAPABILITIES.includes(c))
  if (unknown.length > 0) {
    return {
      allowed: false,
      pluginId,
      granted: [],
      denied: unknown,
      effectiveLevel: 'none',
      reason: `unknown_capability:${unknown.join(',')}`,
      audit: { required: true, pluginId, action: 'deny_unknown', userConsent },
    }
  }

  const needsElevation = requested.some((c) => CAPABILITY_POLICY[c].requiresConsent)
  if (needsElevation && !userConsent) {
    return {
      allowed: false,
      pluginId,
      granted: ['read-only'],
      denied: requested.filter((c) => CAPABILITY_POLICY[c].requiresConsent),
      effectiveLevel: 'read-only',
      reason: 'elevation_requires_explicit_user_consent',
      audit: { required: true, pluginId, action: 'deny_elevation_no_consent', userConsent: false },
    }
  }

  const maxCap = requested.reduce(
    (best, cur) => (CAPABILITY_POLICY[cur].level > CAPABILITY_POLICY[best].level ? cur : best),
    'read-only',
  )

  return {
    allowed: true,
    pluginId,
    granted: [...new Set(requested)],
    denied: [],
    effectiveLevel: maxCap,
    reason: null,
    audit: {
      required: true,
      pluginId,
      tags: [...new Set(requested.map((c) => CAPABILITY_POLICY[c].auditTag))],
      userConsent,
    },
  }
}

export const DEFAULT_WORLD_SPEC = Object.freeze({
  seed: 20261229,
  terrain: { octaves: 5, erosionSteps: 12, chunkSize: 64 },
  city: { cols: 4, rows: 4, minHeightM: 8, maxHeightM: 48 },
  foliage: { density: 0.45, maxSlopeDeg: 35, elevMin: 0, elevMax: 120 },
})
