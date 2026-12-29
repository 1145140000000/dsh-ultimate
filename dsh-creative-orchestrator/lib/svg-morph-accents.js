/**
 * Dynamic Geometric SVG Morph Accents (`v3.0.56`).
 *
 * Generates deterministic compass ring rotation, beat-synced crosshair reticle
 * breathing, and smooth cross-shot SVG polygon morph paths (diamond / hexagon /
 * octagon / star) with zero external dependencies.
 */

export const SVG_MORPH_SHAPES = Object.freeze(['diamond', 'hexagon', 'octagon', 'star'])

export const SVG_MORPH_PROFILES = Object.freeze({
  'kinetic-whip-cut': Object.freeze({
    id: 'kinetic-whip-cut',
    ringSpeedDegPerSec: 36,
    dashSpeed: 54,
    baseOpacity: 0.42,
  }),
  'zoom-through-hero': Object.freeze({
    id: 'zoom-through-hero',
    ringSpeedDegPerSec: 28,
    dashSpeed: 42,
    baseOpacity: 0.46,
  }),
  'organic-parallax-drift': Object.freeze({
    id: 'organic-parallax-drift',
    ringSpeedDegPerSec: 16,
    dashSpeed: 24,
    baseOpacity: 0.34,
  }),
})

const VERTEX_COUNT = 16
const BASE_RADIUS = 135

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

export function resolveSvgMorphProfile(profile) {
  if (profile && typeof profile === 'object' && !Array.isArray(profile)) {
    const id = typeof profile.id === 'string' && Object.prototype.hasOwnProperty.call(SVG_MORPH_PROFILES, profile.id)
      ? profile.id
      : 'kinetic-whip-cut'
    return { ...SVG_MORPH_PROFILES[id] }
  }
  const key = (typeof profile === 'string' && Object.prototype.hasOwnProperty.call(SVG_MORPH_PROFILES, profile))
    ? profile
    : 'kinetic-whip-cut'
  return { ...SVG_MORPH_PROFILES[key] }
}

function shapeRadii(shape) {
  const out = []
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const a = (i / VERTEX_COUNT) * Math.PI * 2
    let r = BASE_RADIUS
    if (shape === 'diamond') {
      const ca = Math.abs(Math.cos(a))
      const sa = Math.abs(Math.sin(a))
      r = BASE_RADIUS * (0.98 / Math.max(0.5, ca + sa))
    } else if (shape === 'hexagon') {
      r = BASE_RADIUS * (0.86 + 0.14 * Math.cos(6 * a))
    } else if (shape === 'octagon') {
      r = BASE_RADIUS * (0.92 + 0.08 * Math.cos(8 * a))
    } else if (shape === 'star') {
      r = BASE_RADIUS * (i % 2 === 0 ? 1.06 : 0.56)
    }
    out.push(Number(r.toFixed(2)))
  }
  return out
}

const SHAPE_RADII_MAP = Object.freeze({
  diamond: Object.freeze(shapeRadii('diamond')),
  hexagon: Object.freeze(shapeRadii('hexagon')),
  octagon: Object.freeze(shapeRadii('octagon')),
  star: Object.freeze(shapeRadii('star')),
})

function buildMorphPathD(fromShape, toShape, u) {
  const rA = Object.prototype.hasOwnProperty.call(SHAPE_RADII_MAP, fromShape) ? SHAPE_RADII_MAP[fromShape] : SHAPE_RADII_MAP.diamond
  const rB = Object.prototype.hasOwnProperty.call(SHAPE_RADII_MAP, toShape) ? SHAPE_RADII_MAP[toShape] : SHAPE_RADII_MAP.hexagon
  const k = clamp(u, 0, 1)
  const parts = []
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const a = (i / VERTEX_COUNT) * Math.PI * 2 - Math.PI / 2
    const r = rA[i] + (rB[i] - rA[i]) * k
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
  }
  return `${parts.join(' ')} Z`
}


function buildBezierFlowArcs(ts, dashSpeed, speedBoost, kick, isDrop, shotIndex) {
  const arcs = []
  const count = 3
  for (let i = 0; i < count; i++) {
    const ph = ts * (0.42 + i * 0.14) + shotIndex * 0.65 + i * 2.094
    const sway = Math.sin(ph) * (24 + i * 8)
    const yBase = -110 + i * 110
    const x0 = -240
    const x1 = 240
    const c1x = -80 + Math.cos(ph * 0.8) * 35
    const c1y = yBase - 68 + sway
    const c2x = 80 - Math.sin(ph * 0.7) * 35
    const c2y = yBase + 68 - sway
    const d = `M${x0} ${yBase.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x1} ${(yBase + Math.cos(ph) * 16).toFixed(1)}`
    const dashOffset = Number((-(ts * dashSpeed * (1.1 + i * 0.35) * speedBoost + i * 48) % 520).toFixed(2))
    const opacity = Number(clamp(0.28 + kick * 0.25 + (isDrop ? 0.16 : 0) + (i === 1 ? 0.08 : 0), 0.12, 0.92).toFixed(4))
    arcs.push({
      id: `flow-${i}`,
      d,
      dashArray: i === 1 ? '44 26 12 22' : '32 24',
      dashOffset,
      opacity,
    })
  }
  return arcs
}

export function evaluateSvgMorphAccent(t, options = {}) {
  const ts = Math.max(0, finiteNum(t, 0))
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const prof = resolveSvgMorphProfile(opts.profile)
  const beat = (opts.beatState && typeof opts.beatState === 'object') ? opts.beatState : {}
  const optical = (opts.opticalState && typeof opts.opticalState === 'object') ? opts.opticalState : {}
  const rawIdx = Math.floor(finiteNum(opts.shotIndex, 0))
  const shotIndex = Math.max(0, rawIdx)

  const kick = clamp(finiteNum(beat.kick, 0), 0, 1)
  const isDrop = beat.isDrop === true || beat.section === 'drop'
  const flash = clamp(finiteNum(optical.flash, 0), 0, 1)
  const smear = clamp(finiteNum(optical.smear, 0), 0, 1)

  const speedBoost = 1 + smear * 1.4 + (isDrop ? 0.5 : 0)
  const ringRotateDeg = Number((((ts * prof.ringSpeedDegPerSec * speedBoost) + shotIndex * 22.5) % 360).toFixed(2))
  const dashOffset = Number((-(ts * prof.dashSpeed * speedBoost) % 600).toFixed(2))
  const strokeOpacity = Number(clamp(prof.baseOpacity + kick * 0.24 + flash * 0.28 + (isDrop ? 0.1 : 0), 0.12, 0.96).toFixed(4))

  const reticleScale = Number(clamp(1 + kick * 0.16 + flash * 0.12 + Math.sin(ts * 2.1) * 0.03, 0.85, 1.45).toFixed(4))
  const reticleOpacity = Number(clamp(0.32 + kick * 0.35 + (isDrop ? 0.15 : 0), 0.15, 0.95).toFixed(4))

  const morphFrom = SVG_MORPH_SHAPES[shotIndex % SVG_MORPH_SHAPES.length]
  const morphTo = SVG_MORPH_SHAPES[(shotIndex + 1) % SVG_MORPH_SHAPES.length]
  const morphProgress = Number(clamp(0.5 - 0.5 * Math.cos(ts * 1.45 + shotIndex * 0.7), 0, 1).toFixed(4))
  const morphPathD = buildMorphPathD(morphFrom, morphTo, morphProgress)

  const bezierFlowArcs = buildBezierFlowArcs(ts, prof.dashSpeed, speedBoost, kick, isDrop, shotIndex)

  return {
    ringRotateDeg,
    dashOffset,
    strokeOpacity,
    reticleScale,
    reticleOpacity,
    morphFrom,
    morphTo,
    morphProgress,
    morphPathD,
    bezierFlowArcs,
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_SVG_MORPH__`.
 */
export function buildInlineSvgMorphScript(options = {}) {
  const prof = resolveSvgMorphProfile(options?.profile)
  const esc = (v) => JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_SVG_MORPH__ = (function () {
  var P = ${esc(prof)};
  var SHAPES = ${esc(SVG_MORPH_SHAPES)};
  var RADII = ${esc(SHAPE_RADII_MAP)};
  var VC = ${VERTEX_COUNT};
  function fn(v, fb) { var n = Number(v); return Number.isFinite(n) ? n : fb; }
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function buildPath(fromS, toS, u) {
    var rA = Object.prototype.hasOwnProperty.call(RADII, fromS) ? RADII[fromS] : RADII.diamond;
    var rB = Object.prototype.hasOwnProperty.call(RADII, toS) ? RADII[toS] : RADII.hexagon;
    var k = clamp(u, 0, 1);
    var parts = [];
    for (var i = 0; i < VC; i++) {
      var a = (i / VC) * Math.PI * 2 - Math.PI / 2;
      var r = rA[i] + (rB[i] - rA[i]) * k;
      parts.push((i === 0 ? 'M' : 'L') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2));
    }
    return parts.join(' ') + ' Z';
  }
  function evaluate(t, shotIndex, beatState, opticalState) {
    var ts = Math.max(0, fn(t, 0));
    var idx = Math.max(0, Math.floor(fn(shotIndex, 0)));
    var beat = beatState || {};
    var opt = opticalState || {};
    var kick = clamp(fn(beat.kick, 0), 0, 1);
    var isDrop = beat.isDrop === true || beat.section === 'drop';
    var flash = clamp(fn(opt.flash, 0), 0, 1);
    var smear = clamp(fn(opt.smear, 0), 0, 1);
    var boost = 1 + smear * 1.4 + (isDrop ? 0.5 : 0);
    var ringRotateDeg = Number((((ts * P.ringSpeedDegPerSec * boost) + idx * 22.5) % 360).toFixed(2));
    var dashOffset = Number((-(ts * P.dashSpeed * boost) % 600).toFixed(2));
    var strokeOpacity = Number(clamp(P.baseOpacity + kick * 0.24 + flash * 0.28 + (isDrop ? 0.1 : 0), 0.12, 0.96).toFixed(4));
    var reticleScale = Number(clamp(1 + kick * 0.16 + flash * 0.12 + Math.sin(ts * 2.1) * 0.03, 0.85, 1.45).toFixed(4));
    var reticleOpacity = Number(clamp(0.32 + kick * 0.35 + (isDrop ? 0.15 : 0), 0.15, 0.95).toFixed(4));
    var morphFrom = SHAPES[idx % SHAPES.length];
    var morphTo = SHAPES[(idx + 1) % SHAPES.length];
    var morphProgress = Number(clamp(0.5 - 0.5 * Math.cos(ts * 1.45 + idx * 0.7), 0, 1).toFixed(4));
    var arcs = [];
    for (var ai = 0; ai < 3; ai++) {
      var ph = ts * (0.42 + ai * 0.14) + idx * 0.65 + ai * 2.094;
      var sway = Math.sin(ph) * (24 + ai * 8);
      var yb = -110 + ai * 110;
      var c1x = -80 + Math.cos(ph * 0.8) * 35;
      var c1y = yb - 68 + sway;
      var c2x = 80 - Math.sin(ph * 0.7) * 35;
      var c2y = yb + 68 - sway;
      var ad = 'M-240 ' + yb.toFixed(1) + ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ', 240 ' + (yb + Math.cos(ph) * 16).toFixed(1);
      arcs.push({
        id: 'flow-' + ai,
        d: ad,
        dashArray: ai === 1 ? '44 26 12 22' : '32 24',
        dashOffset: Number((-(ts * P.dashSpeed * (1.1 + ai * 0.35) * boost + ai * 48) % 520).toFixed(2)),
        opacity: Number(clamp(0.28 + kick * 0.25 + (isDrop ? 0.16 : 0) + (ai === 1 ? 0.08 : 0), 0.12, 0.92).toFixed(4))
      });
    }
    return {
      ringRotateDeg: ringRotateDeg,
      dashOffset: dashOffset,
      strokeOpacity: strokeOpacity,
      reticleScale: reticleScale,
      reticleOpacity: reticleOpacity,
      morphFrom: morphFrom,
      morphTo: morphTo,
      morphProgress: morphProgress,
      morphPathD: buildPath(morphFrom, morphTo, morphProgress),
      bezierFlowArcs: arcs
    };
  }
  return { profile: P, evaluate: evaluate };
})();`
}
