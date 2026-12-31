/**
 * Char particle morph backend (2026-12-31, retro glitch MV).
 * Real renderer, not a plan: samples target points from an arbitrary
 * silhouette mask, spawns character particles scattered around the frame,
 * converges them onto the silhouette with an eased spiral, and rasterizes
 * RGBA frames with the shared 3x5 bitmap glyph font. Deterministic for a
 * given seed so renders are reproducible and testable. Self-authored
 * clean-room implementation; zero network, zero external assets.
 */
import { drawGlyph, fillFrame, seededRng } from './retro-glyph-font.js'

export const CHAR_PARTICLE_MORPH_DEFAULTS = Object.freeze({
  version: '1.0.0',
  advisoryOnly: false,
  hardBlock: false,
  sourceTier: 'renderer',
  charset: '01#%@*+=:.-ABCXYZ',
})

const FIELD_BANDS = [["particleCount", 50, 8000, 300, 4000, "粒子数", ""], ["convergence", 0, 1, 0.15, 1, "收敛进度", ""], ["swirlPx", 0, 240, 0, 120, "螺旋偏移", " px"], ["glyphScale", 1, 6, 1, 4, "字形倍率", "x"], ["sampleStepPx", 2, 32, 4, 16, "采样步长", " px"]]

function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v) }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)) }
function sanitizeText(v) { return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120) }

export function sanitizeCharParticleMorphParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCharParticleMorph(input = {}) {
  const params = sanitizeCharParticleMorphParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(([name]) => isFiniteNumber(params[name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
  }
  for (const [name, lo, hi, warnLo, warnHi, label] of FIELD_BANDS) {
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnLo || params[name] > warnHi) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnLo + ', ' + warnHi + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
}

export function buildCharParticleMorphSnapshot(input = {}) {
  const v = validateCharParticleMorph(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}

/**
 * Sample target points inside a silhouette mask.
 * mask: Uint8Array(width*height), >threshold counts as inside.
 * Grid sampling with deterministic jitter; capped at maxPoints by
 * stride thinning so dense masks stay bounded.
 */
export function sampleSilhouetteTargets(mask, width, height, opts = {}) {
  const step = Math.max(1, Math.floor(opts.step ?? 8))
  const maxPoints = Math.max(1, Math.floor(opts.maxPoints ?? 4000))
  const threshold = opts.threshold ?? 128
  const rng = seededRng(opts.seed ?? 7)
  const points = []
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      const mx = Math.min(width - 1, Math.floor(x))
      const my = Math.min(height - 1, Math.floor(y))
      if (mask[my * width + mx] > threshold) {
        points.push({
          x: x + (rng() - 0.5) * step * 0.6,
          y: y + (rng() - 0.5) * step * 0.6,
        })
      }
    }
  }
  if (points.length <= maxPoints) return points
  const stride = points.length / maxPoints
  const thinned = []
  for (let i = 0; i < maxPoints; i += 1) thinned.push(points[Math.floor(i * stride)])
  return thinned
}

/**
 * Create particles bound to targets. Each particle starts scattered
 * (uniform over frame, or on a ring when scatter='ring') and carries a
 * glyph, a phase and a swirl direction.
 */
export function createCharParticles(targets, opts = {}) {
  const width = opts.width ?? 720
  const height = opts.height ?? 1280
  const charset = String(opts.charset || CHAR_PARTICLE_MORPH_DEFAULTS.charset)
  const rng = seededRng(opts.seed ?? 11)
  return targets.map((target, i) => {
    let sx; let sy
    if (opts.scatter === 'ring') {
      const ang = rng() * Math.PI * 2
      const rad = Math.max(width, height) * (0.35 + rng() * 0.4)
      sx = width / 2 + Math.cos(ang) * rad
      sy = height / 2 + Math.sin(ang) * rad
    } else {
      sx = rng() * width
      sy = rng() * height
    }
    return {
      sx, sy,
      tx: target.x, ty: target.y,
      ch: charset[Math.floor(rng() * charset.length)] || '#',
      phase: rng() * Math.PI * 2,
      swirlDir: i % 2 === 0 ? 1 : -1,
      delay: rng() * 0.25,
    }
  })
}

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3) }

/**
 * Particle position at global progress t (0=scattered, 1=on silhouette).
 * Per-particle delay staggers arrival; a perpendicular swirl decays as
 * the particle lands so the morph reads as a spiral convergence, and a
 * small idle jitter remains at t=1 so the formed figure stays alive.
 */
export function charParticlePosition(p, t, opts = {}) {
  const swirlPx = opts.swirlPx ?? 90
  const local = clamp((t - p.delay) / Math.max(0.05, 1 - p.delay), 0, 1)
  const e = easeOutCubic(local)
  const dx = p.tx - p.sx
  const dy = p.ty - p.sy
  const len = Math.hypot(dx, dy) || 1
  const swirl = Math.sin(local * Math.PI) * swirlPx * p.swirlDir
  const idle = local >= 1 ? Math.sin(p.phase + (opts.timeSec ?? 0) * 3) * 1.5 : 0
  return {
    x: p.sx + dx * e + (-dy / len) * swirl + idle,
    y: p.sy + dy * e + (dx / len) * swirl + idle * 0.6,
    landed: local >= 1,
    local,
  }
}

/** Mean distance from particles to their targets at progress t (px). */
export function meanTargetDistance(particles, t, opts = {}) {
  if (!particles.length) return null
  let sum = 0
  for (const p of particles) {
    const pos = charParticlePosition(p, t, opts)
    sum += Math.hypot(pos.x - p.tx, pos.y - p.ty)
  }
  return sum / particles.length
}

/**
 * Rasterize one RGBA frame of the morph.
 * opts: width,height,t,background,foreground,landedColor,glyphScale,
 * swirlPx,timeSec. Returns {width,height,data,landedCount}.
 */
export function renderCharParticleFrame(particles, opts = {}) {
  const width = opts.width ?? 720
  const height = opts.height ?? 1280
  const t = clamp(opts.t ?? 1, 0, 1)
  const data = new Uint8ClampedArray(width * height * 4)
  fillFrame(data, opts.background ?? [0, 0, 0])
  const scale = opts.glyphScale ?? 2
  let landedCount = 0
  for (const p of particles) {
    const pos = charParticlePosition(p, t, opts)
    if (pos.landed) landedCount += 1
    const color = pos.landed
      ? (opts.landedColor ?? opts.foreground ?? [120, 255, 170])
      : (opts.foreground ?? [90, 200, 140])
    drawGlyph(data, width, height, p.ch, Math.round(pos.x), Math.round(pos.y), scale, color)
  }
  return { width, height, data, landedCount }
}
