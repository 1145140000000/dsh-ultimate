/**
 * Third-party Reference Notice
 * - Referenced mechanisms: MIT-inspired conceptual WebGPU VFX parameterization (10 procedural
 *   effect families with backend fallback tiers webgpu -> webgl2 -> software/SwiftShader, particle/
 *   step/damping/turbulence/glow/resolution-scale bands, frame-time budgets, deterministic seed
 *   requirements, conflict/overload warnings, and downgrade ladders).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero copied assets, zero copied shader source, and zero network calls. Heuristic budgets
 *   and bands are explicitly marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeWebgpuVfxParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

const BACKENDS = Object.freeze(['webgpu', 'webgl2', 'software'])

export const WEBGPU_VFX_PARAMS = Object.freeze([
  Object.freeze({
    id: 'fluid',
    nameZh: '流体',
    nameEn: 'Fluid',
    category: '流体',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [2000, 64000], stepSecBand: [0.008, 0.033], dampingBand: [0.85, 0.99], turbulenceBand: [0.1, 1.0], glowBand: [0, 0.8], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 12, softwareParticleCap: 4000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze(['fabric']),
    compatibleWith: Object.freeze(['force_field']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'force_field',
    nameZh: '力场',
    nameEn: 'Force Field',
    category: '能量',
    params: Object.freeze({ particleBand: [1000, 40000], stepSecBand: [0.008, 0.033], dampingBand: [0.8, 0.98], turbulenceBand: [0.2, 1.2], glowBand: [0.1, 1.0], resolutionScaleBand: [0.5, 1.0] }),
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    budget: Object.freeze({ targetFrameMs: 8, softwareParticleCap: 5000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['fluid', 'galaxy_particles', 'volumetric_particle_flow']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'bolt',
    nameZh: '闪电',
    nameEn: 'Bolt',
    category: '能量',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [200, 8000], stepSecBand: [0.016, 0.05], dampingBand: [0.6, 0.95], turbulenceBand: [0.3, 1.5], glowBand: [0.4, 1.5], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 6, softwareParticleCap: 1500 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['reversible_explosion', 'force_field']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'reversible_explosion',
    nameZh: '可逆爆炸',
    nameEn: 'Reversible Explosion',
    category: '粒子',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [1500, 50000], stepSecBand: [0.008, 0.033], dampingBand: [0.75, 0.98], turbulenceBand: [0.2, 1.4], glowBand: [0.3, 1.4], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 12, softwareParticleCap: 4000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['bolt', 'force_field']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'galaxy_particles',
    nameZh: '星系粒子',
    nameEn: 'Galaxy Particles',
    category: '粒子',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [5000, 120000], stepSecBand: [0.016, 0.033], dampingBand: [0.9, 0.999], turbulenceBand: [0.05, 0.6], glowBand: [0.2, 1.2], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 10, softwareParticleCap: 6000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['force_field', 'volumetric_aurora']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'fabric',
    nameZh: '布料',
    nameEn: 'Fabric',
    category: '布料',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [500, 16000], stepSecBand: [0.004, 0.02], dampingBand: [0.85, 0.99], turbulenceBand: [0.05, 0.5], glowBand: [0, 0.3], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 11, softwareParticleCap: 2500 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze(['fluid']),
    compatibleWith: Object.freeze(['force_field']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'volumetric_aurora',
    nameZh: '体积极光',
    nameEn: 'Volumetric Aurora',
    category: '体积',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [0, 8000], stepSecBand: [0.016, 0.05], dampingBand: [0.9, 0.995], turbulenceBand: [0.1, 0.9], glowBand: [0.3, 1.3], resolutionScaleBand: [0.35, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 14, softwareParticleCap: 1000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze(['volumetric_particle_flow']),
    compatibleWith: Object.freeze(['galaxy_particles']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'volumetric_particle_flow',
    nameZh: '体积粒子流',
    nameEn: 'Volumetric Particle Flow',
    category: '体积',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [2000, 80000], stepSecBand: [0.016, 0.033], dampingBand: [0.85, 0.99], turbulenceBand: [0.15, 1.1], glowBand: [0.2, 1.1], resolutionScaleBand: [0.35, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 14, softwareParticleCap: 3500 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze(['volumetric_aurora']),
    compatibleWith: Object.freeze(['force_field']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'wave_ride',
    nameZh: '波浪骑行',
    nameEn: 'Wave Ride',
    category: '流体',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [1000, 40000], stepSecBand: [0.008, 0.033], dampingBand: [0.85, 0.99], turbulenceBand: [0.1, 0.9], glowBand: [0.1, 0.7], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 11, softwareParticleCap: 3000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['stylized_grassland']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'stylized_grassland',
    nameZh: '风格化草原',
    nameEn: 'Stylized Grassland',
    category: '粒子',
    backends: Object.freeze(['webgpu', 'webgl2', 'software']),
    params: Object.freeze({ particleBand: [2000, 100000], stepSecBand: [0.016, 0.033], dampingBand: [0.85, 0.98], turbulenceBand: [0.1, 0.8], glowBand: [0, 0.4], resolutionScaleBand: [0.5, 1.0] }),
    budget: Object.freeze({ targetFrameMs: 10, softwareParticleCap: 5000 }),
    requiresDeterministicSeed: true,
    conflictsWith: Object.freeze([]),
    compatibleWith: Object.freeze(['wave_ride', 'volumetric_aurora']),
    sourceTier: 'prior',
  }),
])

export function lookupWebgpuVfx(query) {
  const q = sanitizeWebgpuVfxParam(query ?? '', 80).toLowerCase()
  if (!q) return null
  return (
    WEBGPU_VFX_PARAMS.find(
      (e) => e.id === q || e.nameZh.toLowerCase() === q || e.nameEn.toLowerCase() === q
    ) || null
  )
}

export function filterWebgpuVfx(criteria = {}) {
  const c = isPlainObject(criteria) ? criteria : {}
  const category = sanitizeWebgpuVfxParam(c.category ?? '', 32).toLowerCase()
  const backend = sanitizeWebgpuVfxParam(c.backend ?? '', 32).toLowerCase()
  return WEBGPU_VFX_PARAMS.filter((e) => {
    if (category && e.category.toLowerCase() !== category) return false
    if (backend && !e.backends.includes(backend)) return false
    return true
  })
}

export function recommendVfxDowngradeLadder(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const baseParticles = Math.max(100, toFiniteNumber(s.particleCount) ?? 20000)
  const baseScale = toFiniteNumber(s.resolutionScale) ?? 1.0
  const cap = toFiniteNumber(s.softwareParticleCap) ?? 4000

  return {
    sourceTier: 'prior',
    preferredBackend: 'webgpu',
    steps: [
      { backend: 'webgpu', particleCount: Math.round(baseParticles), resolutionScale: round2(baseScale) },
      { backend: 'webgl2', particleCount: Math.round(baseParticles * 0.5), resolutionScale: round2(Math.max(0.5, baseScale * 0.75)) },
      { backend: 'software', label: 'SwiftShader', particleCount: Math.min(Math.round(baseParticles * 0.2), cap), resolutionScale: round2(Math.max(0.35, baseScale * 0.5)) },
    ],
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function validateWebgpuVfxBudget(selection = [], opts = {}) {
  const list = Array.isArray(selection) ? selection : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_selection',
      sourceTier: 'prior',
      count: 0,
      totalParticles: 0,
      estimatedFrameMs: 0,
      conflicts: [],
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const requestedBackend = sanitizeWebgpuVfxParam(cfg.backend ?? 'webgpu', 32).toLowerCase()
  const maxParticles = toFiniteNumber(cfg.maxParticles) ?? (requestedBackend === 'software' ? 6000 : requestedBackend === 'webgl2' ? 60000 : 150000)
  const maxFrameMs = toFiniteNumber(cfg.maxFrameMs) ?? 16.6
  const declaredIntent = sanitizeWebgpuVfxParam(cfg.declaredIntent ?? '', 120) || null

  const entries = []
  const warnings = []
  let totalParticles = 0
  let estimatedFrameMs = 0

  if (!BACKENDS.includes(requestedBackend)) {
    warnings.push({ type: 'unsupported_backend_fallback', requestedBackend, fallback: 'webgl2' })
  }

  for (const item of list) {
    const rawId = isPlainObject(item) ? item.id ?? item.name : item
    const entry = lookupWebgpuVfx(rawId)
    if (!entry) {
      warnings.push({ type: 'unknown_vfx', query: sanitizeWebgpuVfxParam(rawId, 64) })
      continue
    }
    const pCount = isPlainObject(item) ? (toFiniteNumber(item.particleCount) ?? entry.params.particleBand[0]) : entry.params.particleBand[0]
    const seed = isPlainObject(item) ? item.seed : cfg.seed
    const hasSeed = seed !== undefined && seed !== null && String(seed).trim() !== ''

    totalParticles += Math.max(0, pCount)
    estimatedFrameMs += entry.budget.targetFrameMs

    if (entry.requiresDeterministicSeed && !hasSeed) {
      warnings.push({ type: 'missing_deterministic_seed', vfxId: entry.id })
    }
    if (requestedBackend === 'software' && pCount > entry.budget.softwareParticleCap) {
      warnings.push({
        type: 'software_particle_cap_exceeded',
        vfxId: entry.id,
        particleCount: pCount,
        softwareParticleCap: entry.budget.softwareParticleCap,
      })
    }

    entries.push(entry)
  }

  estimatedFrameMs = round2(estimatedFrameMs)
  if (totalParticles > maxParticles) {
    warnings.push({ type: 'total_particles_budget_exceeded', totalParticles, maxParticles })
  }
  if (estimatedFrameMs > maxFrameMs) {
    warnings.push({ type: 'frame_time_budget_exceeded', estimatedFrameMs, maxFrameMs })
  }

  const volCount = entries.filter((e) => e.category === '体积').length
  if (volCount > 1) {
    warnings.push({ type: 'volumetric_stack_overload', volumetricCount: volCount })
  }

  const idSet = new Set(entries.map((e) => e.id))
  const conflicts = []
  for (const entry of entries) {
    for (const c of entry.conflictsWith) {
      if (idSet.has(c)) {
        const pair = [entry.id, c].sort().join('+')
        if (!conflicts.includes(pair)) {
          conflicts.push(pair)
          warnings.push({ type: 'vfx_budget_conflict', pair })
        }
      }
    }
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    backend: requestedBackend,
    count: entries.length,
    totalParticles,
    maxParticles,
    estimatedFrameMs,
    maxFrameMs,
    conflicts,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildWebgpuVfxSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const selection = Array.isArray(spec.selection) ? spec.selection : []
  const budget = validateWebgpuVfxBudget(selection, opts.budget ?? opts)
  const ladder = recommendVfxDowngradeLadder({
    particleCount: budget.totalParticles || 20000,
    resolutionScale: spec.resolutionScale ?? 1.0,
  })
  const categories = [...new Set(WEBGPU_VFX_PARAMS.map((e) => e.category))]

  return {
    version: '3.0.131',
    module: 'webgpu-vfx-params',
    sourceTier: 'prior',
    effectCount: WEBGPU_VFX_PARAMS.length,
    categories,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      budget,
      downgradeLadder: ladder,
    },
  }
}
