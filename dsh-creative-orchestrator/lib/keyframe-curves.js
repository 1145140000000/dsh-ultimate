/**
 * Keyframe & Cubic-Bezier Curve Engine for Post-Editing & AE Motion (DSH 3.0).
 *
 * Provides:
 * - AE-style cubic-bezier curve presets & Newton-Raphson/bisection solver
 * - Multi-keyframe track evaluation with instantaneous velocity output
 * - Non-linear FFmpeg `setpts` speed-ramp expression compiler
 * - Beat-locked post-FX & color-curve FFmpeg filtergraph compiler
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0))

export const CURVE_PRESETS = Object.freeze({
  linear: [0, 0, 1, 1],
  'ease-out-expo': [0.16, 1, 0.3, 1],
  'ae-whip-snap': [0.85, 0, 0.15, 1],
  'slow-in-fast-out': [0.7, 0, 0.84, 0],
  'smooth-s-curve': [0.45, 0, 0.55, 1],
  'overshoot-pop': [0.34, 1.56, 0.64, 1],
})

export const COLOR_CURVE_PRESETS = Object.freeze({
  clean: null,
  's-curve': "curves=m='0/0 0.25/0.20 0.5/0.50 0.75/0.82 1/1'",
  'matte-film': "curves=m='0/0.05 0.25/0.24 0.5/0.52 0.75/0.78 1/0.95'",
  'teal-orange': "curves=r='0/0 0.5/0.54 1/1':g='0/0 0.5/0.50 1/0.98':b='0/0.04 0.5/0.46 1/0.92'",
})

function sampleCurveX(t, x1, x2) {
  return ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
}

function sampleCurveY(t, y1, y2) {
  return ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t
}

function sampleCurveDerivativeX(t, x1, x2) {
  return (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1
}

export function evalCubicBezier(x, p1x = 0.45, p1y = 0, p2x = 0.55, p2y = 1) {
  const target = clamp(x, 0, 1)
  if (target === 0) return 0
  if (target === 1) return 1
  if (p1x === p1y && p2x === p2y) return target

  let t = target
  for (let i = 0; i < 6; i++) {
    const err = sampleCurveX(t, p1x, p2x) - target
    if (Math.abs(err) < 1e-6) return sampleCurveY(t, p1y, p2y)
    const dx = sampleCurveDerivativeX(t, p1x, p2x)
    if (Math.abs(dx) < 1e-6) break
    t = clamp(t - err / dx, 0, 1)
  }
  let lo = 0
  let hi = 1
  t = target
  for (let i = 0; i < 14; i++) {
    const xVal = sampleCurveX(t, p1x, p2x)
    if (Math.abs(xVal - target) < 1e-6) break
    if (target > xVal) lo = t
    else hi = t
    t = 0.5 * (lo + hi)
  }
  return sampleCurveY(t, p1y, p2y)
}

export function evaluateKeyframeTrack(keyframes = [], timeSec = 0) {
  const list = (Array.isArray(keyframes) ? keyframes : [])
    .filter((k) => k && Number.isFinite(Number(k.timeSec)) && Number.isFinite(Number(k.value)))
    .map((k) => ({
      timeSec: Number(k.timeSec),
      value: Number(k.value),
      curve: Array.isArray(k.curve) && k.curve.length === 4 ? k.curve : (CURVE_PRESETS[k.curve] || CURVE_PRESETS['smooth-s-curve']),
    }))
    .sort((a, b) => a.timeSec - b.timeSec)

  if (!list.length) return { value: 0, velocity: 0 }
  const t = Number(timeSec) || 0
  if (t <= list[0].timeSec) return { value: list[0].value, velocity: 0 }
  if (t >= list[list.length - 1].timeSec) return { value: list[list.length - 1].value, velocity: 0 }

  for (let i = 0; i < list.length - 1; i++) {
    const k0 = list[i]
    const k1 = list[i + 1]
    if (t >= k0.timeSec && t <= k1.timeSec) {
      const span = Math.max(1e-6, k1.timeSec - k0.timeSec)
      const u = (t - k0.timeSec) / span
      const [x1, y1, x2, y2] = k1.curve
      const eased = evalCubicBezier(u, x1, y1, x2, y2)
      const du = 0.002
      const ePrev = evalCubicBezier(Math.max(0, u - du), x1, y1, x2, y2)
      const eNext = evalCubicBezier(Math.min(1, u + du), x1, y1, x2, y2)
      const velocity = ((eNext - ePrev) / (Math.min(1, u + du) - Math.max(0, u - du) || 1e-6)) * ((k1.value - k0.value) / span)
      return {
        value: Number((k0.value + (k1.value - k0.value) * eased).toFixed(5)),
        velocity: Number(velocity.toFixed(5)),
      }
    }
  }
  return { value: list[list.length - 1].value, velocity: 0 }
}

export function compileBezierSpeedRampSetpts(mode = 'linear', durationSec = 2.0) {
  const dur = Math.max(0.2, Number(durationSec) || 2.0)
  if (mode === 'ae-whip') {
    // Non-linear S-curve whip: fast entry (0.45x PTS) -> held middle -> fast exit
    return `(PTS-STARTPTS)*(0.72+0.36*cos(2*PI*min(1,(PTS-STARTPTS)*TB/${dur.toFixed(3)})))`
  }
  if (mode === 'slow-mo-drop') {
    // Smooth entry -> deep slow-motion pocket -> smooth recovery
    return `(PTS-STARTPTS)*(1.15+0.45*sin(PI*min(1,(PTS-STARTPTS)*TB/${dur.toFixed(3)})))`
  }
  return 'PTS-STARTPTS'
}

export function compileBeatLockedPostFxFilter({
  beatTimes = [],
  colorCurvePreset = 's-curve',
  chromaPeakPx = 3,
  enableVignette = true,
} = {}) {
  const parts = []
  const curveFilter = (typeof colorCurvePreset === 'string' && Object.prototype.hasOwnProperty.call(COLOR_CURVE_PRESETS, colorCurvePreset)) ? COLOR_CURVE_PRESETS[colorCurvePreset] : null
  if (curveFilter) parts.push(curveFilter)

  const beats = (Array.isArray(beatTimes) ? beatTimes : [])
    .map((b) => Number(b?.timeSec ?? b))
    .filter((t) => Number.isFinite(t) && t >= 0)
    .slice(0, 24)

  if (beats.length > 0 && chromaPeakPx > 0) {
    // Build beat-impulse envelope: pulses on each beat with fast exponential decay
    const terms = beats.map((bt) => `exp(-12*max(0,t-${bt.toFixed(3)}))*gte(t,${bt.toFixed(3)})`)
    const envExpr = `min(1,${terms.join('+')})`
    parts.push(`rgbashift=rh=-${Math.max(1, Math.round(chromaPeakPx))}*${envExpr}:bh=${Math.max(1, Math.round(chromaPeakPx))}*${envExpr}`)
  } else {
    parts.push('rgbashift=rh=-2:bh=2:rv=1:bv=-1')
  }

  if (enableVignette) parts.push('vignette=PI/5')
  return parts.join(',')
}


export const LYRIC_PV_EXECUTION_RECIPE = Object.freeze({
  effectWindow: { preBeatSec: 0.25, durationSec: 0.5, transition: 'hard-cut' },
  textWallScroll: { slowPxPerSec: 100, fastPxPerSec: 1000, opposingRows: true },
  pixelShapeFilter: 'pixelize=w=5:h=5,eq=saturation=1.35',
  trailGhostFilter: 'lagfun=decay=0.88',
  staticGridLines: { opacityRange: [0.2, 0.4], animated: false },
})

export function buildBeatEffectWindows(beatTimes = [], { preBeatSec = 0.25, durationSec = 0.5, totalDurationSec = null } = {}) {
  const pre = Math.max(0, Number(preBeatSec) || 0.25)
  const dur = Math.max(0.1, Number(durationSec) || 0.5)
  const maxT = Number.isFinite(Number(totalDurationSec)) && Number(totalDurationSec) > 0 ? Number(totalDurationSec) : Infinity
  return (Array.isArray(beatTimes) ? beatTimes : [])
    .map((b) => Number(b?.timeSec ?? b))
    .filter((t) => Number.isFinite(t) && t >= 0 && t <= maxT)
    .map((t, index) => {
      const startSec = Number(Math.max(0, t - pre).toFixed(3))
      const endSec = Number(Math.min(maxT, startSec + dur).toFixed(3))
      return {
        index,
        beatTimeSec: Number(t.toFixed(3)),
        startSec,
        endSec,
        durationSec: Number((endSec - startSec).toFixed(3)),
        transition: 'hard-cut',
      }
    })
}


export function buildSmooth3dCameraFollowTrack(nodes = [], { curve = 'smooth-s-curve', transitionRatio = 0.42 } = {}) {
  const list = (Array.isArray(nodes) ? nodes : []).filter(n => n && Number.isFinite(Number(n.timeSec)))
    .map(n => ({
      timeSec: Number(n.timeSec),
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      z: Number(n.z) || 0,
      rx: Number(n.rx) || 0,
      ry: Number(n.ry) || 0,
      rz: Number(n.rz) || 0,
      label: String(n.label || ''),
    }))
    .sort((a, b) => a.timeSec - b.timeSec)
  const bezier = (typeof curve === 'string' && Object.prototype.hasOwnProperty.call(CURVE_PRESETS, curve)) ? CURVE_PRESETS[curve] : CURVE_PRESETS['smooth-s-curve']
  const ratio = clamp(transitionRatio, 0.15, 0.85)

  return function sampleCameraAt(tSec) {
    if (!list.length) return { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, angularSpeed: 0 }
    const t = Number(tSec) || 0
    if (t <= list[0].timeSec) return { ...list[0], angularSpeed: 0 }
    if (t >= list[list.length - 1].timeSec) return { ...list[list.length - 1], angularSpeed: 0 }

    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i], b = list[i + 1]
      if (t >= a.timeSec && t <= b.timeSec) {
        const span = Math.max(1e-6, b.timeSec - a.timeSec)
        const holdEnd = a.timeSec + span * (1 - ratio)
        if (t <= holdEnd) return { ...a, angularSpeed: 0 }
        const u = clamp((t - holdEnd) / Math.max(1e-6, b.timeSec - holdEnd), 0, 1)
        const e = evalCubicBezier(u, bezier[0], bezier[1], bezier[2], bezier[3])
        const du = 0.005
        const eNext = evalCubicBezier(Math.min(1, u + du), bezier[0], bezier[1], bezier[2], bezier[3])
        const velFactor = Math.abs(eNext - e) / du
        const rotDelta = Math.hypot(b.rx - a.rx, b.ry - a.ry, b.rz - a.rz)
        return {
          x: a.x + (b.x - a.x) * e,
          y: a.y + (b.y - a.y) * e,
          z: a.z + (b.z - a.z) * e,
          rx: a.rx + (b.rx - a.rx) * e,
          ry: a.ry + (b.ry - a.ry) * e,
          rz: a.rz + (b.rz - a.rz) * e,
          angularSpeed: Number((rotDelta * velFactor).toFixed(4)),
        }
      }
    }
    return { ...list[list.length - 1], angularSpeed: 0 }
  }
}
