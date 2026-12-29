/**
 * Cutout Secondary Physics & Contact Shadow (`v3.0.55`).
 *
 * Gives real cutout PNGs placed in 3D depth slots (`bg`, `mid`, `hero`, `fg`)
 * deterministic squash & stretch (volume-preserving `scaleX * scaleY ≈ 1`),
 * velocity-driven tilt & follow-through, multi-harmonic ambient sway, and
 * synchronized contact shadow shift.
 */

export const CUTOUT_PHYSICS_PROFILES = Object.freeze({
  'kinetic-whip-cut': Object.freeze({
    id: 'kinetic-whip-cut',
    squashAmp: 0.14,
    tiltDeg: 7.5,
    followDeg: 5.2,
    swayAmp: 0.9,
  }),
  'zoom-through-hero': Object.freeze({
    id: 'zoom-through-hero',
    squashAmp: 0.16,
    tiltDeg: 6.2,
    followDeg: 4.5,
    swayAmp: 1.0,
  }),
  'organic-parallax-drift': Object.freeze({
    id: 'organic-parallax-drift',
    squashAmp: 0.08,
    tiltDeg: 3.6,
    followDeg: 2.8,
    swayAmp: 1.25,
  }),
})

const LAYER_WEIGHTS = Object.freeze({
  bg: Object.freeze({ squash: 0.12, tilt: 0.1, sway: 0.15, shadow: 0.0 }),
  mid: Object.freeze({ squash: 0.35, tilt: 0.4, sway: 0.45, shadow: 0.35 }),
  hero: Object.freeze({ squash: 1.0, tilt: 1.0, sway: 1.0, shadow: 1.0 }),
  fg: Object.freeze({ squash: 0.65, tilt: 0.85, sway: 1.25, shadow: 0.45 }),
})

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

export function resolveCutoutPhysicsProfile(profile) {
  if (profile && typeof profile === 'object' && !Array.isArray(profile)) {
    const id = typeof profile.id === 'string' && Object.prototype.hasOwnProperty.call(CUTOUT_PHYSICS_PROFILES, profile.id)
      ? profile.id
      : 'kinetic-whip-cut'
    return { ...CUTOUT_PHYSICS_PROFILES[id] }
  }
  const key = (typeof profile === 'string' && Object.prototype.hasOwnProperty.call(CUTOUT_PHYSICS_PROFILES, profile))
    ? profile
    : 'kinetic-whip-cut'
  return { ...CUTOUT_PHYSICS_PROFILES[key] }
}

function resolveLayerWeights(layerId) {
  const key = typeof layerId === 'string' && Object.prototype.hasOwnProperty.call(LAYER_WEIGHTS, layerId)
    ? layerId
    : 'hero'
  return LAYER_WEIGHTS[key]
}

export function evaluateCutoutSecondaryPhysics(t, options = {}) {
  const rawT = Math.max(0, finiteNum(t, 0))
  const rawStepped = finiteNum(options?.steppedFps, 0)
  const steppedFps = rawStepped > 0 ? clamp(rawStepped, 1, 60) : 0
  const ts = steppedFps > 0 ? (Math.floor(rawT * steppedFps + 1e-9) / steppedFps) : rawT
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const prof = resolveCutoutPhysicsProfile(opts.profile)
  const w = resolveLayerWeights(opts.layerId)
  const beat = (opts.beatState && typeof opts.beatState === 'object') ? opts.beatState : {}
  const optical = (opts.opticalState && typeof opts.opticalState === 'object') ? opts.opticalState : {}
  const cam = (opts.camera3d && typeof opts.camera3d === 'object') ? opts.camera3d : {}
  const path = (opts.heroPath && typeof opts.heroPath === 'object') ? opts.heroPath : {}

  const kick = clamp(finiteNum(beat.kick, 0), 0, 1)
  const flash = clamp(finiteNum(optical.flash, 0), 0, 1)
  const smear = clamp(finiteNum(optical.smear, 0), 0, 1)

  const energy = clamp(kick * 0.65 + flash * 0.55 + smear * 0.4, 0, 1.5)
  const stretchAmt = clamp(energy * prof.squashAmp * w.squash, -0.22, 0.22)
  const scaleY = Number(clamp(1 + stretchAmt, 0.82, 1.22).toFixed(4))
  const scaleX = Number((1 / scaleY).toFixed(4))

  const vx = finiteNum(path.vx, 0)
  const vy = finiteNum(path.vy, 0)
  const vxNorm = clamp(vx / 120, -1.5, 1.5)
  const vyNorm = clamp(vy / 120, -1.5, 1.5)
  const camVel = clamp(finiteNum(cam.velocity, 0), 0, 4)

  const skewXDeg = Number(clamp((vxNorm * prof.tiltDeg + Math.sin(ts * 1.9) * 0.65 * (camVel * 0.25)) * w.tilt, -14, 14).toFixed(3))
  const rotateZDeg = Number(clamp((vxNorm * prof.followDeg - vyNorm * prof.followDeg * 0.3) * w.tilt, -12, 12).toFixed(3))

  const swayX = Number(((Math.sin(ts * 1.15) * 3.8 + Math.sin(ts * 2.43 + 1.1) * 1.4) * prof.swayAmp * w.sway).toFixed(3))
  const swayY = Number(((Math.cos(ts * 0.92 + 0.5) * 4.5 + Math.sin(ts * 1.87 + 2.3) * 1.2) * prof.swayAmp * w.sway).toFixed(3))

  const lift = Math.max(0, -swayY) + (scaleY - 1) * 40
  const shadowX = Number(clamp((-swayX * 1.4 + finiteNum(cam.yaw, 0) * 1.2) * w.shadow, -40, 40).toFixed(2))
  const shadowY = Number(clamp((18 + lift * 0.65 + finiteNum(cam.pitch, 0) * 0.8) * w.shadow, 0, 64).toFixed(2))
  const shadowBlur = Number(clamp((16 + lift * 0.9 + smear * 14) * w.shadow, 0, 64).toFixed(2))
  const shadowOpacity = Number(clamp((0.36 - lift * 0.008 + kick * 0.06) * (w.shadow > 0 ? 1 : 0), 0, 0.65).toFixed(4))
  const cssDropShadow = w.shadow > 0
    ? `drop-shadow(${shadowX}px ${shadowY}px ${shadowBlur}px rgba(0,0,0,${shadowOpacity}))`
    : 'none'

  return {
    layerId: typeof opts.layerId === 'string' && Object.prototype.hasOwnProperty.call(LAYER_WEIGHTS, opts.layerId) ? opts.layerId : 'hero',
    scaleX,
    scaleY,
    skewXDeg,
    rotateZDeg,
    swayX,
    swayY,
    shadowX,
    shadowY,
    shadowBlur,
    shadowOpacity,
    cssDropShadow,
    effectiveTimeSec: Number(ts.toFixed(4)),
    steppedFps,
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_PHYSICS__`.
 */
export function buildInlineCutoutPhysicsScript(options = {}) {
  const prof = resolveCutoutPhysicsProfile(options?.profile)
  const safeProf = JSON.stringify(prof)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  const safeWeights = JSON.stringify(LAYER_WEIGHTS)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_PHYSICS__ = (function () {
  var P = ${safeProf};
  var W = ${safeWeights};
  function fn(v, fb) { var n = Number(v); return Number.isFinite(n) ? n : fb; }
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function evaluate(t, layerId, beatState, opticalState, camera3d, heroPath, opts) {
    var rawT = Math.max(0, fn(t, 0));
    var sf = (opts && fn(opts.steppedFps, 0) > 0) ? clamp(fn(opts.steppedFps, 0), 1, 60) : 0;
    var ts = sf > 0 ? (Math.floor(rawT * sf + 1e-9) / sf) : rawT;
    var key = (typeof layerId === 'string' && Object.prototype.hasOwnProperty.call(W, layerId)) ? layerId : 'hero';
    var w = W[key];
    var beat = beatState || {};
    var opt = opticalState || {};
    var cam = camera3d || {};
    var path = heroPath || {};
    var kick = clamp(fn(beat.kick, 0), 0, 1);
    var flash = clamp(fn(opt.flash, 0), 0, 1);
    var smear = clamp(fn(opt.smear, 0), 0, 1);
    var energy = clamp(kick * 0.65 + flash * 0.55 + smear * 0.4, 0, 1.5);
    var stretchAmt = clamp(energy * P.squashAmp * w.squash, -0.22, 0.22);
    var scaleY = Number(clamp(1 + stretchAmt, 0.82, 1.22).toFixed(4));
    var scaleX = Number((1 / scaleY).toFixed(4));
    var vxNorm = clamp(fn(path.vx, 0) / 120, -1.5, 1.5);
    var vyNorm = clamp(fn(path.vy, 0) / 120, -1.5, 1.5);
    var camVel = clamp(fn(cam.velocity, 0), 0, 4);
    var skewXDeg = Number(clamp((vxNorm * P.tiltDeg + Math.sin(ts * 1.9) * 0.65 * (camVel * 0.25)) * w.tilt, -14, 14).toFixed(3));
    var rotateZDeg = Number(clamp((vxNorm * P.followDeg - vyNorm * P.followDeg * 0.3) * w.tilt, -12, 12).toFixed(3));
    var swayX = Number(((Math.sin(ts * 1.15) * 3.8 + Math.sin(ts * 2.43 + 1.1) * 1.4) * P.swayAmp * w.sway).toFixed(3));
    var swayY = Number(((Math.cos(ts * 0.92 + 0.5) * 4.5 + Math.sin(ts * 1.87 + 2.3) * 1.2) * P.swayAmp * w.sway).toFixed(3));
    var lift = Math.max(0, -swayY) + (scaleY - 1) * 40;
    var shadowX = Number(clamp((-swayX * 1.4 + fn(cam.yaw, 0) * 1.2) * w.shadow, -40, 40).toFixed(2));
    var shadowY = Number(clamp((18 + lift * 0.65 + fn(cam.pitch, 0) * 0.8) * w.shadow, 0, 64).toFixed(2));
    var shadowBlur = Number(clamp((16 + lift * 0.9 + smear * 14) * w.shadow, 0, 64).toFixed(2));
    var shadowOpacity = Number(clamp((0.36 - lift * 0.008 + kick * 0.06) * (w.shadow > 0 ? 1 : 0), 0, 0.65).toFixed(4));
    var cssDropShadow = w.shadow > 0 ? ('drop-shadow(' + shadowX + 'px ' + shadowY + 'px ' + shadowBlur + 'px rgba(0,0,0,' + shadowOpacity + '))') : 'none';
    return {
      layerId: key, scaleX: scaleX, scaleY: scaleY, skewXDeg: skewXDeg, rotateZDeg: rotateZDeg,
      swayX: swayX, swayY: swayY, shadowX: shadowX, shadowY: shadowY, shadowBlur: shadowBlur,
      shadowOpacity: shadowOpacity, cssDropShadow: cssDropShadow,
      effectiveTimeSec: Number(ts.toFixed(4)), steppedFps: sf
    };
  }
  return { profile: P, evaluate: evaluate };
})();`
}
