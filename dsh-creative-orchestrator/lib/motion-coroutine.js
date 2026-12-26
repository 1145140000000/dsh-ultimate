/**
 * Motion Canvas-inspired declarative coroutine timeline engine (zero dependencies).
 * Replaces brittle `if (t < ...)` chains with composable sequence(), all(), stagger(), waitFor(), and evaluate(t).
 */

export const EASINGS = Object.freeze({
  linear: (t) => t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => {
    const c1 = 1.70158
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
  },
  spring: (t) => 1 - Math.exp(-6.5 * t) * Math.cos(t * 14),
})

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0))

export function tween(from, to, progress, easing = 'inOutCubic') {
  const fn = typeof easing === 'function' ? easing : (EASINGS[easing] || EASINGS.inOutCubic)
  const e = fn(clamp01(progress))
  return from + (to - from) * e
}

export function createTimeline() {
  const tracks = []
  let cursor = 0

  const api = {
    waitFor(sec = 0.2) {
      cursor += Math.max(0, Number(sec) || 0)
      return api
    },
    add({ id, startSec = null, durationSec = 0.6, from = 0, to = 1, easing = 'outExpo', props = {} } = {}) {
      const start = startSec === null ? cursor : Math.max(0, Number(startSec) || 0)
      const dur = Math.max(0.01, Number(durationSec) || 0.6)
      tracks.push({ id: id || `track_${tracks.length + 1}`, startSec: start, durationSec: dur, from, to, easing, props })
      if (startSec === null) cursor = start + dur
      return api
    },
    sequence(items = [], gapSec = 0) {
      for (const item of items) {
        api.add(item)
        if (gapSec > 0) cursor += gapSec
      }
      return api
    },
    all(items = []) {
      const anchor = cursor
      let maxEnd = anchor
      for (const item of items) {
        const dur = Math.max(0.01, Number(item.durationSec) || 0.6)
        api.add({ ...item, startSec: anchor })
        if (anchor + dur > maxEnd) maxEnd = anchor + dur
      }
      cursor = maxEnd
      return api
    },
    stagger(stepSec = 0.14, items = []) {
      const anchor = cursor
      let maxEnd = anchor
      items.forEach((item, idx) => {
        const s = anchor + idx * Math.max(0.01, Number(stepSec) || 0.14)
        const dur = Math.max(0.01, Number(item.durationSec) || 0.5)
        api.add({ ...item, startSec: s })
        if (s + dur > maxEnd) maxEnd = s + dur
      })
      cursor = maxEnd
      return api
    },
    totalDuration() {
      return tracks.reduce((mx, tr) => Math.max(mx, tr.startSec + tr.durationSec), cursor)
    },
    evaluate(t = 0) {
      const timeSec = Math.max(0, Number(t) || 0)
      const values = {}
      const activeTracks = []
      for (const tr of tracks) {
        const rawP = clamp01((timeSec - tr.startSec) / tr.durationSec)
        const val = tween(tr.from, tr.to, rawP, tr.easing)
        values[tr.id] = val
        if (timeSec >= tr.startSec && timeSec <= tr.startSec + tr.durationSec) {
          activeTracks.push({ id: tr.id, progress: Number(rawP.toFixed(3)), value: Number(val.toFixed(4)), easing: tr.easing })
        }
      }
      return { timeSec, totalDuration: Number(api.totalDuration().toFixed(3)), activeTracks, values }
    },
    inspectAll() {
      return tracks.map(tr => ({ ...tr }))
    },
  }
  return api
}

// --- AE Speed-Graph & Camera Physics (inspired by Shouzhuo pure-code rigs) ---

const _bezCache = new Map()
export function cubicBezier(x1, y1, x2, y2) {
  const key = `${x1},${y1},${x2},${y2}`
  if (_bezCache.has(key)) return _bezCache.get(key)
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const X = (t) => ((ax * t + bx) * t + cx) * t
  const Y = (t) => ((ay * t + by) * t + cy) * t
  const fn = (u) => {
    if (u <= 0) return 0
    if (u >= 1) return 1
    let lo = 0, hi = 1
    for (let i = 0; i < 36; i++) {
      const m = (lo + hi) / 2
      if (X(m) < u) lo = m; else hi = m
    }
    return Y((lo + hi) / 2)
  }
  _bezCache.set(key, fn)
  return fn
}

/** Exact AE Keyframe Influence solver: aeInfluence(0.7, 0.68) */
export const aeInfluence = (outInf = 0.7, inInf = 0.68) => cubicBezier(outInf, 0, 1 - inInf, 1)

/** Logarithmic zoom interpolation for physically uniform camera push/pull */
export const lnLerp = (a, b, k) => Math.exp(Math.log(Math.max(1e-4, a)) + (Math.log(Math.max(1e-4, b)) - Math.log(Math.max(1e-4, a))) * clamp01(k))

/** C1-continuous Cubic Hermite Spline over [[t, val, vel], ...] */
export function hermiteSpline(t, keys = []) {
  if (!keys.length) return 0
  if (t <= keys[0][0]) return keys[0][1] + (keys[0][2] || 0) * (t - keys[0][0])
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a, v0 = 0] = keys[i]
    const [t1, b, v1 = 0] = keys[i + 1]
    if (t <= t1) {
      const h = Math.max(1e-6, t1 - t0)
      const s = (t - t0) / h, s2 = s * s, s3 = s2 * s
      return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * h * v0 + (-2 * s3 + 3 * s2) * b + (s3 - s2) * h * v1
    }
  }
  const last = keys[keys.length - 1]
  return last[1] + (last[2] || 0) * (t - last[0])
}

export const CAMERA_RIG_PRESETS = Object.freeze({
  wide: { tilt: [4, -6], dof: 0.25 },
  medium: { tilt: [9, -12], dof: 0.6 },
  close: { tilt: [14, -16], dof: 1.0 },
  title: { tilt: [0, 0], dof: 0 },
})
