/**
 * dsh-creative-orchestrator/lib/cursor-motion-primitives.js
 *
 * Deterministic, frame-accurate virtual cursor motion & SDF shader primitives
 * designed for headless video / AE-style motion graphics pipelines.
 *
 * Design principles:
 * - Zero DOM event listeners (no mousemove / requestAnimationFrame).
 * - Pure functions driven exclusively by normalized or absolute time `t`.
 * - Channel-separated output (pointer / trail / click / hover / scroll) so
 *   software demos and tutorial shots can toggle overlays independently.
 * - Neutral palette defaults (no hardcoded rainbow or neon colors).
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : lo))

export const VIRTUAL_CURSOR_CHANNELS = Object.freeze([
  'pointer',
  'trail',
  'click',
  'hover',
  'scroll',
])

export function evaluateEasing(t, easeType = 'outCubic') {
  const x = clamp(t, 0, 1)
  switch (easeType) {
    case 'linear':
      return x
    case 'outQuad':
      return 1 - (1 - x) * (1 - x)
    case 'outCubic':
      return 1 - Math.pow(1 - x, 3)
    case 'inOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
    case 'outExpo':
      return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)
    case 'outCirc':
      return Math.sqrt(1 - Math.pow(x - 1, 2))
    case 'springSoft': {
      if (x <= 0) return 0
      if (x >= 1) return 1
      return 1 - Math.exp(-6.5 * x) * Math.cos(Math.PI * 3.0 * x)
    }
    default:
      return 1 - Math.pow(1 - x, 3)
  }
}

/**
 * Deterministic 4-corner smear quad between two cursor positions.
 * Leading corners advance faster than trailing corners to create a crisp
 * directional stretch without physics drift across frames.
 */
export function evaluateCursorSmearQuad({
  from = { x: 0, y: 0 },
  to = { x: 100, y: 0 },
  t = 0,
  durationSec = 0.24,
  headSizePx = 14,
  tailLagRatio = 0.42,
  easeType = 'outExpo',
} = {}) {
  const dur = Math.max(0.05, Number(durationSec) || 0.24)
  const raw = clamp(t / dur, 0, 1)
  const lag = clamp(tailLagRatio, 0.05, 0.85)
  const headProgress = evaluateEasing(raw, easeType)
  const tailProgress = evaluateEasing(clamp((raw - lag) / (1 - lag), 0, 1), easeType)

  const fx = Number(from?.x) || 0
  const fy = Number(from?.y) || 0
  const tx = Number(to?.x) || 0
  const ty = Number(to?.y) || 0

  const hx = fx + (tx - fx) * headProgress
  const hy = fy + (ty - fy) * headProgress
  const bx = fx + (tx - fx) * tailProgress
  const by = fy + (ty - fy) * tailProgress

  const dx = hx - bx
  const dy = hy - by
  const stretchDist = Math.hypot(dx, dy)
  const nx = stretchDist > 1e-6 ? -dy / stretchDist : 0
  const ny = stretchDist > 1e-6 ? dx / stretchDist : 1

  const halfHead = Math.max(2, Number(headSizePx) || 14) * 0.5
  const halfTail = halfHead * clamp(1 - stretchDist / 240, 0.28, 0.85)

  return {
    progress: Number(raw.toFixed(4)),
    head: { x: Number(hx.toFixed(2)), y: Number(hy.toFixed(2)) },
    tail: { x: Number(bx.toFixed(2)), y: Number(by.toFixed(2)) },
    stretchPx: Number(stretchDist.toFixed(2)),
    active: raw > 0 && raw < 1 && stretchDist > 0.5,
    corners: [
      { x: Number((hx + nx * halfHead).toFixed(2)), y: Number((hy + ny * halfHead).toFixed(2)) },
      { x: Number((hx - nx * halfHead).toFixed(2)), y: Number((hy - ny * halfHead).toFixed(2)) },
      { x: Number((bx - nx * halfTail).toFixed(2)), y: Number((by - ny * halfTail).toFixed(2)) },
      { x: Number((bx + nx * halfTail).toFixed(2)), y: Number((by + ny * halfTail).toFixed(2)) },
    ],
  }
}

/**
 * Deterministic iPadOS-style magnetic cursor morph state.
 * Snaps and morphs smoothly from a circular pointer into a padded rounded
 * rectangle when entering a target's attraction radius.
 */
export function computeMagneticCursorState({
  cursor = { x: 0, y: 0 },
  targets = [],
  attractRadiusPx = 44,
  paddingPx = 6,
  defaultSizePx = 20,
  parallaxRatio = 0.08,
} = {}) {
  const cx = Number(cursor?.x) || 0
  const cy = Number(cursor?.y) || 0
  const pad = Math.max(0, Number(paddingPx) || 6)
  const baseSize = Math.max(8, Number(defaultSizePx) || 20)
  const radius = Math.max(1, Number(attractRadiusPx) || 44)
  const parallax = clamp(parallaxRatio, 0, 0.35)

  let best = null
  let bestDist = Infinity

  for (const target of Array.isArray(targets) ? targets : []) {
    if (!target) continue
    const x = Number(target.x) || 0
    const y = Number(target.y) || 0
    const w = Math.max(1, Number(target.width) || 0)
    const h = Math.max(1, Number(target.height) || 0)

    const nearestX = clamp(cx, x, x + w)
    const nearestY = clamp(cy, y, y + h)
    const dist = Math.hypot(cx - nearestX, cy - nearestY)

    if (dist <= radius && dist < bestDist) {
      bestDist = dist
      best = { target, x, y, w, h, dist }
    }
  }

  if (!best) {
    return {
      shape: 'circle',
      targetId: null,
      strength: 0,
      center: { x: Number(cx.toFixed(2)), y: Number(cy.toFixed(2)) },
      width: baseSize,
      height: baseSize,
      cornerRadius: baseSize * 0.5,
      parallaxOffset: { x: 0, y: 0 },
    }
  }

  const strength = Number(evaluateEasing(1 - bestDist / radius, 'outCubic').toFixed(4))
  const tcx = best.x + best.w * 0.5
  const tcy = best.y + best.h * 0.5
  const targetW = best.w + pad * 2
  const targetH = best.h + pad * 2
  const targetRadius = clamp(
    Number.isFinite(Number(best.target.borderRadius)) ? Number(best.target.borderRadius) + pad * 0.5 : Math.min(targetW, targetH) * 0.25,
    4,
    Math.min(targetW, targetH) * 0.5,
  )

  const px = (cx - tcx) * parallax * strength
  const py = (cy - tcy) * parallax * strength

  return {
    shape: 'magnetic-rect',
    targetId: best.target.id ?? null,
    strength,
    center: {
      x: Number((cx + (tcx - cx) * strength + px).toFixed(2)),
      y: Number((cy + (tcy - cy) * strength + py).toFixed(2)),
    },
    width: Number((baseSize + (targetW - baseSize) * strength).toFixed(2)),
    height: Number((baseSize + (targetH - baseSize) * strength).toFixed(2)),
    cornerRadius: Number((baseSize * 0.5 + (targetRadius - baseSize * 0.5) * strength).toFixed(2)),
    parallaxOffset: {
      x: Number(px.toFixed(2)),
      y: Number(py.toFixed(2)),
    },
  }
}

/**
 * Generates a deterministic, time-driven GLSL SDF fragment snippet for
 * ripple / boom / rect-ripple / rect-boom cursor pulses.
 * Uses uniform branching so inactive frames incur negligible GPU cost.
 */
export function buildCursorSdfShaderSnippet({
  mode = 'ripple',
  durationSec = 0.22,
  maxRadius = 0.048,
  ringThickness = 0.012,
  blurPx = 2.5,
  easeType = 'outCirc',
  colorRgba = [0.92, 0.94, 0.98, 0.72],
} = {}) {
  const validModes = ['ripple', 'boom', 'rect-ripple', 'rect-boom']
  const safeMode = validModes.includes(mode) ? mode : 'ripple'
  const dur = clamp(durationSec, 0.05, 2.0)
  const radius = clamp(maxRadius, 0.005, 0.35)
  const thick = clamp(ringThickness, 0.001, 0.08)
  const blur = clamp(blurPx, 0.5, 12.0)
  const rgba = (Array.isArray(colorRgba) && colorRgba.length === 4 ? colorRgba : [0.92, 0.94, 0.98, 0.72])
    .map(c => clamp(c, 0, 1).toFixed(3))

  const easeExpr = easeType === 'outExpo'
    ? '1.0 - pow(2.0, -10.0 * t)'
    : easeType === 'outQuad'
      ? '1.0 - (1.0 - t) * (1.0 - t)'
      : 'sqrt(1.0 - pow(t - 1.0, 2.0))'

  const isRect = safeMode.startsWith('rect-')
  const isRing = safeMode.endsWith('ripple')

  const sdfLine = isRect
    ? `vec2 _d = abs(p - center) - (halfSize + vec2(expSize)); float _rawSdf = length(max(_d, 0.0)) + min(max(_d.x, _d.y), 0.0);`
    : `float _rawSdf = distance(p, center) - expSize;`
  const finalSdf = isRing
    ? `float _sdf = abs(_rawSdf) - (${thick.toFixed(4)} * 0.5);`
    : `float _sdf = _rawSdf;`

  const glsl = [
    `// DSH deterministic cursor SDF effect: ${safeMode}`,
    `float dshCursorEase(float t) { return ${easeExpr}; }`,
    `vec4 dshApplyCursorPulse(vec4 baseColor, vec2 p, vec2 center, vec2 halfSize, float timeSec, float triggerSec) {`,
    `  float progress = (timeSec - triggerSec) / ${dur.toFixed(3)};`,
    `  if (progress <= 0.0 || progress >= 1.0) return baseColor;`,
    `  float eased = dshCursorEase(clamp(progress, 0.0, 1.0));`,
    `  float expSize = eased * ${radius.toFixed(4)};`,
    `  float fade = 1.0 - smoothstep(0.35, 1.0, progress);`,
    `  ${sdfLine}`,
    `  ${finalSdf}`,
    `  float aa = max(0.0005, ${blur.toFixed(2)} / 1080.0);`,
    `  float mask = (1.0 - smoothstep(-aa, aa, _sdf)) * fade;`,
    `  vec4 fxColor = vec4(${rgba.join(', ')});`,
    `  return mix(baseColor, fxColor, mask * fxColor.a);`,
    `}`,
  ].join('\n')

  return {
    mode: safeMode,
    durationSec: dur,
    maxRadius: radius,
    ringThickness: thick,
    blurPx: blur,
    easeType,
    glsl,
  }
}

/**
 * Channel-separated virtual cursor state evaluator for frame `t`.
 * Interpolates keyframes deterministically and evaluates active clicks,
 * trail smear, magnetic hover target, and scroll indicator.
 */
export function createVirtualCursorFrame({
  t = 0,
  keyframes = [],
  clicks = [],
  targets = [],
  scrollEvents = [],
  clickDurationSec = 0.28,
  easeType = 'inOutCubic',
} = {}) {
  const timeSec = Math.max(0, Number(t) || 0)
  const kfs = (Array.isArray(keyframes) ? keyframes : [])
    .map(k => ({
      t: Number(k?.t) || 0,
      x: Number(k?.x) || 0,
      y: Number(k?.y) || 0,
    }))
    .sort((a, b) => a.t - b.t)

  let pos = { x: 0, y: 0 }
  let smear = { active: false, progress: 0, stretchPx: 0, corners: [] }

  if (kfs.length === 1) {
    pos = { x: kfs[0].x, y: kfs[0].y }
  } else if (kfs.length >= 2) {
    if (timeSec <= kfs[0].t) {
      pos = { x: kfs[0].x, y: kfs[0].y }
    } else if (timeSec >= kfs[kfs.length - 1].t) {
      const last = kfs[kfs.length - 1]
      pos = { x: last.x, y: last.y }
    } else {
      for (let i = 0; i < kfs.length - 1; i++) {
        const a = kfs[i]
        const b = kfs[i + 1]
        if (timeSec >= a.t && timeSec <= b.t) {
          const span = Math.max(0.001, b.t - a.t)
          const p = evaluateEasing((timeSec - a.t) / span, easeType)
          pos = {
            x: Number((a.x + (b.x - a.x) * p).toFixed(2)),
            y: Number((a.y + (b.y - a.y) * p).toFixed(2)),
          }
          smear = evaluateCursorSmearQuad({
            from: a,
            to: b,
            t: timeSec - a.t,
            durationSec: span,
            easeType,
          })
          break
        }
      }
    }
  }

  const hover = computeMagneticCursorState({ cursor: pos, targets })
  const activeClicks = (Array.isArray(clicks) ? clicks : [])
    .map(c => {
      const ct = Number(c?.t) || 0
      const age = timeSec - ct
      if (age < 0 || age > clickDurationSec) return null
      const progress = clamp(age / clickDurationSec, 0, 1)
      return {
        button: c?.button || 'left',
        x: Number.isFinite(Number(c?.x)) ? Number(c.x) : pos.x,
        y: Number.isFinite(Number(c?.y)) ? Number(c.y) : pos.y,
        progress: Number(progress.toFixed(4)),
        fade: Number((1 - evaluateEasing(progress, 'outQuad')).toFixed(4)),
      }
    })
    .filter(Boolean)

  const activeScroll = (Array.isArray(scrollEvents) ? scrollEvents : []).find(s => {
    const start = Number(s?.t) || 0
    const dur = Math.max(0.1, Number(s?.durationSec) || 0.35)
    return timeSec >= start && timeSec <= start + dur
  }) || null

  return {
    t: Number(timeSec.toFixed(4)),
    channels: {
      pointer: { x: pos.x, y: pos.y },
      trail: smear,
      click: activeClicks,
      hover,
      scroll: activeScroll
        ? { direction: activeScroll.direction || 'down', delta: Number(activeScroll.delta) || 0 }
        : null,
    },
  }
}
