/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Response/damping-ratio spring parameter conversion, cubic-bezier
 *   monotonicity validation, four-tier adaptive proxy preview fallback with hysteresis, and
 *   pure-JS local media index search with license/dimension/provenance gates (zero vector DB
 *   or model downloads).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, or external process execution).
 * - Date: 2026-12-29
 */

import { MOTION_TOKENS } from './ui-motion-patterns.js'

const TWO_PI = Math.PI * 2

export function sanitizeEasingParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// ---------------------------------------------------------------------------
// 1. Easing & spring lab
// ---------------------------------------------------------------------------
export function springFromResponse({ responseSec = 0.4, dampingRatio = 0.85, mass = 1 } = {}) {
  const m = Number(mass)
  const r = Number(responseSec)
  const z = Number(dampingRatio)
  if (!Number.isFinite(m) || m <= 0) throw new RangeError('mass must be > 0')
  if (!Number.isFinite(r) || r <= 0) throw new RangeError('responseSec must be > 0')
  if (!Number.isFinite(z) || z < 0) throw new RangeError('dampingRatio must be >= 0')

  const omega = TWO_PI / r
  const stiffness = m * omega * omega
  const damping = 2 * z * Math.sqrt(stiffness * m)
  return {
    stiffness: Number(stiffness.toFixed(4)),
    damping: Number(damping.toFixed(4)),
    mass: m,
    responseSec: r,
    dampingRatio: z,
  }
}

export function responseFromSpring({ stiffness, damping, mass = 1 } = {}) {
  const k = Number(stiffness)
  const c = Number(damping)
  const m = Number(mass)
  if (!Number.isFinite(k) || k <= 0) throw new RangeError('stiffness must be > 0')
  if (!Number.isFinite(c) || c < 0) throw new RangeError('damping must be >= 0')
  if (!Number.isFinite(m) || m <= 0) throw new RangeError('mass must be > 0')

  const omega = Math.sqrt(k / m)
  const responseSec = TWO_PI / omega
  const dampingRatio = c / (2 * Math.sqrt(k * m))
  return {
    stiffness: k,
    damping: c,
    mass: m,
    responseSec: Number(responseSec.toFixed(4)),
    dampingRatio: Number(dampingRatio.toFixed(4)),
  }
}

export function estimateSpringMetrics({ responseSec = 0.4, dampingRatio = 0.85 } = {}) {
  const r = Number(responseSec)
  const z = Number(dampingRatio)
  if (!Number.isFinite(r) || r <= 0 || !Number.isFinite(z) || z < 0) {
    return { overshootPct: 0, settlingTimeSec: null, regime: 'invalid' }
  }
  const omega = TWO_PI / r
  if (z >= 1) {
    return {
      overshootPct: 0,
      settlingTimeSec: Number((4 / (omega * Math.max(1e-3, z))).toFixed(3)),
      regime: z === 1 ? 'critically-damped' : 'over-damped',
    }
  }
  const overshootPct = z === 0
    ? 100
    : Number((Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)) * 100).toFixed(2))
  const settlingTimeSec = z === 0 ? Infinity : Number((4 / (z * omega)).toFixed(3))
  return {
    overshootPct,
    settlingTimeSec,
    regime: 'under-damped',
  }
}

export const SPRING_PRESETS = Object.freeze(
  Object.fromEntries(
    Object.entries(MOTION_TOKENS.springs).map(([name, sp]) => [
      name,
      Object.freeze({
        name,
        ...responseFromSpring(sp),
        ...estimateSpringMetrics(responseFromSpring(sp)),
      }),
    ]),
  ),
)

export function validateCubicBezier(points) {
  const violations = []
  if (!Array.isArray(points) || points.length !== 4 || !points.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return { ok: false, violations: ['cubic-bezier requires 4 finite numbers [x1, y1, x2, y2]'] }
  }
  const [x1, , x2] = points
  if (x1 < 0 || x1 > 1) violations.push(`x1 (${x1}) must be within [0, 1]`)
  if (x2 < 0 || x2 > 1) violations.push(`x2 (${x2}) must be within [0, 1]`)

  // Verify X(t) time monotonicity across samples
  if (violations.length === 0) {
    let prevX = 0
    const samples = 24
    for (let i = 1; i <= samples; i++) {
      const t = i / samples
      const mt = 1 - t
      const x = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t
      if (x + 1e-6 < prevX) {
        violations.push(`time axis non-monotonic at sample t=${t.toFixed(2)}`)
        break
      }
      prevX = x
    }
  }
  return { ok: violations.length === 0, violations }
}

// ---------------------------------------------------------------------------
// 2. Four-tier proxy preview fallback with explicit downgrade & hysteresis
// ---------------------------------------------------------------------------
export const PREVIEW_TIERS = Object.freeze([
  Object.freeze({ id: 'full', scale: 1.0, bitrateCapMbps: 12, fpsCap: 60 }),
  Object.freeze({ id: 'proxy720', scale: 0.67, bitrateCapMbps: 4, fpsCap: 30 }),
  Object.freeze({ id: 'proxy360', scale: 0.33, bitrateCapMbps: 1.2, fpsCap: 24 }),
  Object.freeze({ id: 'poster', scale: 0.25, bitrateCapMbps: 0.2, fpsCap: 1 }),
])

const TIER_INDEX = new Map(PREVIEW_TIERS.map((t, i) => [t.id, i]))

export function selectPreviewTier({
  bandwidthMbps = 10,
  deviceTier = 'desktop',
  currentTier = 'full',
  hysteresisFactor = 1.25,
} = {}) {
  const bw = Number(bandwidthMbps)
  const hyst = Math.max(1.0, Number(hysteresisFactor) || 1.25)
  const safeBw = Number.isFinite(bw) && bw >= 0 ? bw : 0

  let targetIdx = 0
  let reason = 'sufficient bandwidth and device capability'
  if (safeBw < 0.5 || deviceTier === 'minimal') {
    targetIdx = 3
    reason = safeBw < 0.5 ? `bandwidth ${safeBw} Mbps < 0.5 Mbps` : 'deviceTier minimal'
  } else if (safeBw < 2.0 || deviceTier === 'low') {
    targetIdx = 2
    reason = safeBw < 2.0 ? `bandwidth ${safeBw} Mbps < 2.0 Mbps` : 'deviceTier low'
  } else if (safeBw < 6.0 || deviceTier === 'mobile') {
    targetIdx = 1
    reason = safeBw < 6.0 ? `bandwidth ${safeBw} Mbps < 6.0 Mbps` : 'deviceTier mobile'
  }

  const curIdx = TIER_INDEX.has(currentTier) ? TIER_INDEX.get(currentTier) : 0
  // Hysteresis: upgrading requires extra headroom (threshold * hysteresisFactor)
  if (targetIdx < curIdx) {
    const reqBw = PREVIEW_TIERS[targetIdx].bitrateCapMbps * hyst
    if (safeBw < reqBw) {
      targetIdx = curIdx
      reason = `holding ${currentTier} for hysteresis (need >= ${reqBw.toFixed(2)} Mbps to upgrade)`
    } else {
      reason = `bandwidth ${safeBw} Mbps cleared hysteresis threshold ${reqBw.toFixed(2)} Mbps`
    }
  }

  const tier = PREVIEW_TIERS[targetIdx]
  const downgraded = targetIdx > 0
  return {
    tier: tier.id,
    scale: tier.scale,
    bitrateCapMbps: tier.bitrateCapMbps,
    fpsCap: tier.fpsCap,
    downgraded,
    reason,
  }
}

// ---------------------------------------------------------------------------
// 3. Local media index search (pure data, zero vector DB / model downloads)
// ---------------------------------------------------------------------------
export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    throw new RangeError('vectors must be non-empty arrays of equal length')
  }
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < vecA.length; i++) {
    const a = Number(vecA[i])
    const b = Number(vecB[i])
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      throw new RangeError('vector elements must be finite numbers')
    }
    dot += a * b
    normA += a * a
    normB += b * b
  }
  if (normA === 0 || normB === 0) return 0
  return Number((dot / (Math.sqrt(normA) * Math.sqrt(normB))).toFixed(6))
}

export function searchLocalMediaIndex(items = [], query = {}) {
  const arr = Array.isArray(items) ? items : []
  const text = sanitizeEasingParam(query?.text || '', 80).toLowerCase()
  const tags = Array.isArray(query?.tags) ? query.tags.map((t) => sanitizeEasingParam(t, 32).toLowerCase()).filter(Boolean) : []
  const qVec = Array.isArray(query?.embedding) ? query.embedding : null
  const excluded = []
  const results = []

  for (const item of arr) {
    if (!item || typeof item !== 'object') continue
    const id = sanitizeEasingParam(item.id || 'unknown', 80)
    const license = typeof item.license === 'string' ? item.license.trim() : ''
    if (!license || /^unknown$/i.test(license)) {
      excluded.push({ id, reason: 'missing or unknown license' })
      continue
    }
    const sourceRef = sanitizeEasingParam(item.sourceRef || '', 160)
    if (!sourceRef) {
      excluded.push({ id, reason: 'missing sourceRef provenance' })
      continue
    }
    if (qVec) {
      const itemDim = Number(item.embeddingDim ?? item.embedding?.length)
      if (!Array.isArray(item.embedding) || itemDim !== qVec.length || item.embedding.length !== qVec.length) {
        excluded.push({ id, reason: `embedding dimension mismatch (${itemDim} !== ${qVec.length})` })
        continue
      }
    }
    const itemTags = Array.isArray(item.tags) ? item.tags.map((t) => String(t).toLowerCase()) : []
    if (tags.length > 0 && !tags.every((t) => itemTags.includes(t))) continue
    if (text) {
      const hay = `${item.title || ''} ${id} ${itemTags.join(' ')}`.toLowerCase()
      if (!hay.includes(text)) continue
    }
    const score = qVec ? cosineSimilarity(qVec, item.embedding) : null
    results.push({
      id,
      title: sanitizeEasingParam(item.title || id, 120),
      tags: itemTags,
      license,
      sourceRef,
      score,
    })
  }

  if (qVec) {
    results.sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
  }
  return { results, excluded }
}
