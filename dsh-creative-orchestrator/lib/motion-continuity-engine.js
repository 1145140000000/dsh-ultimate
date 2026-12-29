/**
 * Motion Continuity Engine (`v3.0.49`).
 *
 * Deterministic, NaN/zero-division-safe cross-shot continuity primitives derived
 * from continuous-frame optical-flow analysis of real reference videos:
 *   - `Video_1795896221733_222.mp4`: 36 cuts, avg_shot=0.71s, burst_ratio=3.48, cut_momentum_cos=+0.29, micro_drift_p20=0.32
 *   - `Video_1798294975818_381.mp4`: 14 cuts, avg_shot=1.61s, zoom_radial_p90=1.46, cut_momentum_cos=+0.14
 *   - `Video_1797056975006_828.mp4`: static_pct=1.4%, max_static_hold=0.33s, micro_drift_p20=0.67, zoom_radial_p90=1.72
 */

function finiteNum(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

export const MOTION_CONTINUITY_PROFILES = Object.freeze({
  'kinetic-whip-cut': Object.freeze({
    id: 'kinetic-whip-cut',
    sourceRef: 'Video_1795896221733_222.mp4',
    tempo: 'fast',
    bpm: 128,
    avgShotSec: 0.71,
    anticipationRatio: 0.16,
    overshoot: 0.18,
    carryOverVelocity: 0.65,
    staggerMs: 55,
    transitionStyle: 'whip-pan',
    microDriftAmp: 0.32,
    zoomThroughAmp: 0.14,
  }),
  'zoom-through-hero': Object.freeze({
    id: 'zoom-through-hero',
    sourceRef: 'Video_1798294975818_381.mp4',
    tempo: 'medium-fast',
    bpm: 120,
    avgShotSec: 1.61,
    anticipationRatio: 0.2,
    overshoot: 0.12,
    carryOverVelocity: 0.5,
    staggerMs: 75,
    transitionStyle: 'zoom-through',
    microDriftAmp: 0.24,
    zoomThroughAmp: 0.22,
  }),
  'organic-parallax-drift': Object.freeze({
    id: 'organic-parallax-drift',
    sourceRef: 'Video_1797056975006_828.mp4',
    tempo: 'medium',
    bpm: 108,
    avgShotSec: 2.2,
    anticipationRatio: 0.22,
    overshoot: 0.08,
    carryOverVelocity: 0.35,
    staggerMs: 90,
    transitionStyle: 'match-cut',
    microDriftAmp: 0.42,
    zoomThroughAmp: 0.18,
  }),
})

export function resolveMotionProfile(name = 'kinetic-whip-cut') {
  const key = (typeof name === 'string' && Object.prototype.hasOwnProperty.call(MOTION_CONTINUITY_PROFILES, name))
    ? name
    : 'kinetic-whip-cut'
  return { ...MOTION_CONTINUITY_PROFILES[key] }
}

/**
 * Three-phase spring-like motion curve:
 *   1. anticipation dip (negative wind-up)
 *   2. high-energy burst past 1.0 (overshoot)
 *   3. damped settle to 1.0
 */
export function evaluateAnticipationBurstSettle(u, {
  anticipationRatio = 0.16,
  anticipationDepth = 0.08,
  overshoot = 0.14,
} = {}) {
  const t = clamp(u, 0, 1)
  const a = clamp(anticipationRatio, 0.04, 0.4)
  const depth = clamp(anticipationDepth, 0, 0.35)
  const os = clamp(overshoot, 0, 0.45)

  if (t <= 0) return 0
  if (t >= 1) return 1

  if (t < a) {
    const p = t / a
    return -depth * Math.sin(p * Math.PI)
  }

  const remain = 1 - a
  const k = remain > 1e-6 ? (t - a) / remain : 1
  if (k < 0.55) {
    const p = k / 0.55
    const eased = 1 - Math.pow(1 - p, 3)
    return eased * (1 + os)
  }
  const p = (k - 0.55) / 0.45
  const settle = Math.cos(p * Math.PI * 1.5) * Math.exp(-3.4 * p)
  return 1 + os * settle
}

/**
 * Smooth cross-cut momentum inheritance from outgoing velocity into incoming motion.
 */
export function evaluateVelocityHandoff(u, {
  incomingVelocity = 1,
  outgoingVelocity = 1.6,
  carryOverVelocity = 0.65,
} = {}) {
  const t = clamp(u, 0, 1)
  const vIn = finiteNum(incomingVelocity, 1)
  const vOut = finiteNum(outgoingVelocity, 1)
  const carry = clamp(carryOverVelocity, 0, 1)
  const startVel = vOut * carry + vIn * (1 - carry)
  const decay = Math.exp(-4.2 * t)
  const velocity = vIn + (startVel - vIn) * decay
  const impulse = (startVel - vIn) * decay
  return {
    u: t,
    velocity: Number(velocity.toFixed(4)),
    impulse: Number(impulse.toFixed(4)),
    carryOverRatio: carry,
  }
}

/**
 * High-energy whip-pan translation + velocity-coupled motion blur curve.
 */
export function evaluateWhipPanCurve(u, {
  direction = 1,
  distancePx = 420,
  blurPeakPx = 18,
} = {}) {
  const t = clamp(u, 0, 1)
  const dir = finiteNum(direction, 1) >= 0 ? 1 : -1
  const dist = clamp(distancePx, 0, 4096)
  const maxBlur = clamp(blurPeakPx, 0, 96)
  // Smooth steep S-curve (faster middle burst)
  const s = t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
  const offsetPx = dir * dist * (s - 0.5)
  const speed = Math.sin(t * Math.PI)
  const blurPx = maxBlur * Math.pow(speed, 1.8)
  return {
    u: t,
    progress: Number(s.toFixed(4)),
    offsetPx: Number(offsetPx.toFixed(2)),
    blurPx: Number(blurPx.toFixed(2)),
  }
}

/**
 * Geometric bridge across a match-cut boundary.
 */
export function evaluateMatchCutBridge(u, {
  fromScale = 1.0,
  toScale = 1.18,
  fromRotDeg = 0,
  toRotDeg = -4,
} = {}) {
  const t = clamp(u, 0, 1)
  const eased = t * t * (3 - 2 * t)
  const fS = clamp(fromScale, 0.1, 10)
  const tS = clamp(toScale, 0.1, 10)
  const fR = finiteNum(fromRotDeg, 0)
  const tR = finiteNum(toRotDeg, 0)
  return {
    u: t,
    scale: Number((fS + (tS - fS) * eased).toFixed(4)),
    rotationDeg: Number((fR + (tR - fR) * eased).toFixed(3)),
    blend: Number(eased.toFixed(4)),
  }
}

/**
 * Exponential zoom-through transition factor.
 */
export function evaluateZoomThrough(u, {
  maxZoom = 2.4,
  anchorX = 0.5,
  anchorY = 0.5,
} = {}) {
  const t = clamp(u, 0, 1)
  const zMax = clamp(maxZoom, 1.0, 12.0)
  const scale = Math.pow(zMax, Math.pow(t, 1.6))
  const opacity = t < 0.72 ? 1 : clamp(1 - (t - 0.72) / 0.28, 0, 1)
  return {
    u: t,
    scale: Number(scale.toFixed(4)),
    opacity: Number(opacity.toFixed(4)),
    anchorX: clamp(anchorX, 0, 1),
    anchorY: clamp(anchorY, 0, 1),
  }
}

/**
 * Phase-offset stagger helper for layered titles, hero elements, and badges.
 */
export function evaluateStaggerPhase(tSec, {
  layerIndex = 0,
  staggerMs = 55,
  durationSec = 0.55,
  baseStartSec = 0,
} = {}) {
  const t = Math.max(0, finiteNum(tSec, 0))
  const idx = Math.max(0, Math.floor(finiteNum(layerIndex, 0)))
  const delaySec = (idx * clamp(staggerMs, 0, 2000)) / 1000
  const dur = clamp(durationSec, 0.05, 30)
  const start = finiteNum(baseStartSec, 0) + delaySec
  const localU = clamp((t - start) / dur, 0, 1)
  return {
    layerIndex: idx,
    delaySec: Number(delaySec.toFixed(4)),
    localU: Number(localU.toFixed(4)),
    value: Number(evaluateAnticipationBurstSettle(localU).toFixed(4)),
  }
}

/**
 * Multi-depth organic camera breathing drift to eliminate static PPT frames.
 */
export function evaluateParallaxDrift(tSec, {
  depth = 1,
  ampPx = 8,
  freqHz = 0.22,
  seed = 0,
} = {}) {
  const t = Math.max(0, finiteNum(tSec, 0))
  const d = clamp(depth, 0, 5)
  const amp = clamp(ampPx, 0, 200) * d
  const freq = clamp(freqHz, 0.01, 5)
  const ph = finiteNum(seed, 0)
  const w = Math.PI * 2 * freq
  const x = amp * (Math.sin(t * w + ph) * 0.7 + Math.sin(t * w * 1.9 + ph * 1.3) * 0.3)
  const y = amp * (Math.cos(t * w * 0.85 + ph * 0.7) * 0.65 + Math.sin(t * w * 1.45 + ph) * 0.35)
  const rotDeg = 0.45 * d * Math.sin(t * w * 0.6 + ph)
  return {
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
    rotDeg: Number(rotDeg.toFixed(3)),
  }
}

/**
 * Beat-locked transient pulse envelope in [0, 1].
 */
export function evaluateBeatPulse(tSec, { bpm = 128, sharpness = 5.5 } = {}) {
  const t = Math.max(0, finiteNum(tSec, 0))
  const safeBpm = clamp(bpm, 30, 300)
  const sharp = clamp(sharpness, 1, 20)
  const beatPeriod = 60 / safeBpm
  const phase = (t % beatPeriod) / beatPeriod
  return Number(Math.exp(-sharp * phase).toFixed(4))
}


/**
 * Deterministic stepped historical sampling for Echo/trail compositing (`v3.0.61`).
 * With `frontComposite: true` (default), samples are ordered back-to-front so
 * the sharp current frame (`isCurrent: true`) composites on top of trailing ghosts.
 */
export function evaluateEchoTrailSamples(t, count = 6, stepSec = 0.06, sampler = null, opts = {}) {
  const ts = Math.max(0, finiteNum(t, 0))
  const n = Math.max(0, Math.min(48, Math.floor(finiteNum(count, 6))))
  const step = clamp(finiteNum(stepSec, 0.06), 0.005, 1.0)
  const decay = clamp(finiteNum(opts?.decay, 0.8), 0.1, 1.0)
  const startIntensity = clamp(finiteNum(opts?.startIntensity, 1.0), 0, 1)
  const scaleStep = clamp(finiteNum(opts?.scaleStep, 0.035), 0, 0.2)
  const frontComposite = opts?.frontComposite !== false
  const hasSampler = typeof sampler === 'function'

  const raw = []
  for (let i = 0; i <= n; i++) {
    const sampleT = Math.max(0, ts - i * step)
    const opacity = Number(clamp(startIntensity * Math.pow(decay, i), 0, 1).toFixed(4))
    const scale = Number(clamp(1 - i * scaleStep, 0.2, 1.0).toFixed(4))
    const value = hasSampler ? sampler(sampleT, i) : null
    raw.push({
      index: i,
      t: Number(sampleT.toFixed(4)),
      offsetSec: Number((-i * step).toFixed(4)),
      opacity,
      scale,
      isCurrent: i === 0,
      value,
    })
  }
  const ordered = frontComposite ? raw.reverse() : raw
  return ordered.map((item, zOrder) => ({ ...item, zOrder }))
}

/**
 * Returns a safe, self-contained inline browser snippet defining `window.__DSH_MOTION__`
 * for `stage-scaffold.js` and `window.renderFrame(t)`.
 */
export function buildInlineMotionContinuityScript(profileName = 'kinetic-whip-cut') {
  const profile = resolveMotionProfile(profileName)
  const safeJson = JSON.stringify(profile)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_MOTION__ = (function () {
  var PROFILE = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function evaluateAnticipationBurstSettle(u, a, depth, os) {
    var t = clamp(u, 0, 1);
    a = clamp(a !== undefined ? a : PROFILE.anticipationRatio, 0.04, 0.4);
    depth = clamp(depth !== undefined ? depth : 0.08, 0, 0.35);
    os = clamp(os !== undefined ? os : PROFILE.overshoot, 0, 0.45);
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < a) return -depth * Math.sin((t / a) * Math.PI);
    var k = (t - a) / Math.max(1e-6, 1 - a);
    if (k < 0.55) { var p = k / 0.55; return (1 - Math.pow(1 - p, 3)) * (1 + os); }
    var ps = (k - 0.55) / 0.45;
    return 1 + os * Math.cos(ps * Math.PI * 1.5) * Math.exp(-3.4 * ps);
  }
  function evaluateVelocityHandoff(u, vIn, vOut, carry) {
    var t = clamp(u, 0, 1);
    vIn = Number.isFinite(Number(vIn)) ? Number(vIn) : 1;
    vOut = Number.isFinite(Number(vOut)) ? Number(vOut) : 1.6;
    carry = clamp(carry !== undefined ? carry : PROFILE.carryOverVelocity, 0, 1);
    var startVel = vOut * carry + vIn * (1 - carry);
    return vIn + (startVel - vIn) * Math.exp(-4.2 * t);
  }
  function evaluateParallaxDrift(tSec, depth, ampPx, freqHz) {
    var t = Math.max(0, Number.isFinite(Number(tSec)) ? Number(tSec) : 0);
    var d = clamp(depth !== undefined ? depth : 1, 0, 5);
    var amp = clamp(ampPx !== undefined ? ampPx : 10, 0, 200) * d;
    var w = Math.PI * 2 * clamp(freqHz !== undefined ? freqHz : 0.22, 0.01, 5);
    return {
      x: amp * (Math.sin(t * w) * 0.7 + Math.sin(t * w * 1.9) * 0.3),
      y: amp * (Math.cos(t * w * 0.85) * 0.65 + Math.sin(t * w * 1.45) * 0.35),
      rotDeg: 0.45 * d * Math.sin(t * w * 0.6)
    };
  }
  function evaluateBeatPulse(tSec, bpm) {
    var t = Math.max(0, Number.isFinite(Number(tSec)) ? Number(tSec) : 0);
    var period = 60 / clamp(bpm !== undefined ? bpm : PROFILE.bpm, 30, 300);
    return Math.exp(-5.5 * ((t % period) / period));
  }
  function evaluateEchoTrailSamples(t, count, stepSec, opts) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var n = Math.max(0, Math.min(48, Math.floor(Number.isFinite(Number(count)) ? Number(count) : 6)));
    var step = clamp(stepSec !== undefined ? stepSec : 0.06, 0.005, 1.0);
    var o = opts || {};
    var decay = clamp(o.decay !== undefined ? o.decay : 0.8, 0.1, 1.0);
    var startI = clamp(o.startIntensity !== undefined ? o.startIntensity : 1.0, 0, 1);
    var scaleStep = clamp(o.scaleStep !== undefined ? o.scaleStep : 0.035, 0, 0.2);
    var front = o.frontComposite !== false;
    var raw = [];
    for (var i = 0; i <= n; i++) {
      var st = Math.max(0, ts - i * step);
      raw.push({
        index: i,
        t: Number(st.toFixed(4)),
        offsetSec: Number((-i * step).toFixed(4)),
        opacity: Number(clamp(startI * Math.pow(decay, i), 0, 1).toFixed(4)),
        scale: Number(clamp(1 - i * scaleStep, 0.2, 1.0).toFixed(4)),
        isCurrent: i === 0
      });
    }
    var ordered = front ? raw.reverse() : raw;
    for (var j = 0; j < ordered.length; j++) ordered[j].zOrder = j;
    return ordered;
  }
  return {
    profile: PROFILE,
    evaluateAnticipationBurstSettle: evaluateAnticipationBurstSettle,
    evaluateVelocityHandoff: evaluateVelocityHandoff,
    evaluateParallaxDrift: evaluateParallaxDrift,
    evaluateBeatPulse: evaluateBeatPulse,
    evaluateEchoTrailSamples: evaluateEchoTrailSamples
  };
})();`
}
