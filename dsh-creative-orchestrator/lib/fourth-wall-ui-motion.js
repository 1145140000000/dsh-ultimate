/**
 * Fourth-Wall UI Interaction & Narrative Motion (`v3.0.64`, ESM).
 *
 * Deterministic 6-phase state machine (`setup` -> `peek` -> `grab` ->
 * `reposition` -> `settle` -> `release`) simulating a diegetic cursor/editor
 * reaching into the video frame, grabbing a layer, dragging it across the
 * canvas, snapping it into place, and releasing control.
 */

export const FOURTH_WALL_PHASES = Object.freeze([
  'setup',
  'peek',
  'grab',
  'reposition',
  'settle',
  'release',
])

const PHASE_BOUNDS = Object.freeze([
  Object.freeze({ phase: 'setup', start: 0.0, end: 0.14 }),
  Object.freeze({ phase: 'peek', start: 0.14, end: 0.3 }),
  Object.freeze({ phase: 'grab', start: 0.3, end: 0.44 }),
  Object.freeze({ phase: 'reposition', start: 0.44, end: 0.72 }),
  Object.freeze({ phase: 'settle', start: 0.72, end: 0.88 }),
  Object.freeze({ phase: 'release', start: 0.88, end: 1.0 }),
])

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

function smoothstep(u) {
  const t = clamp(u, 0, 1)
  return t * t * (3 - 2 * t)
}

export function resolveFourthWallPhase(progress) {
  const p = clamp(progress, 0, 1)
  for (let i = 0; i < PHASE_BOUNDS.length; i++) {
    const b = PHASE_BOUNDS[i]
    if (p < b.end || i === PHASE_BOUNDS.length - 1) {
      const span = Math.max(1e-6, b.end - b.start)
      return {
        phase: b.phase,
        localProgress: Number(clamp((p - b.start) / span, 0, 1).toFixed(4)),
      }
    }
  }
  return { phase: 'release', localProgress: 1 }
}

/**
 * Evaluates deterministic fourth-wall cursor, grab/drag, and frame-breach state at time `t`.
 */
export function evaluateFourthWallState(t, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const durationSec = clamp(finiteNum(opts.durationSec, 6), 0.5, 120)
  const width = clamp(finiteNum(opts.width, 1280), 128, 7680)
  const height = clamp(finiteNum(opts.height, 720), 128, 4320)
  const ts = clamp(finiteNum(t, 0), 0, durationSec)
  const progress = clamp(ts / Math.max(1e-6, durationSec), 0, 1)
  const { phase, localProgress } = resolveFourthWallPhase(progress)

  let cursorX = width * 0.92
  let cursorY = height * 0.88
  let offsetX = 0
  let offsetY = 0
  let rotateDeg = 0
  let scale = 1.0
  let pressing = false
  let dragging = false
  let breachRatio = 0

  if (phase === 'setup') {
    const e = smoothstep(localProgress)
    cursorX = width * (0.98 - 0.08 * e)
    cursorY = height * (0.96 - 0.08 * e)
  } else if (phase === 'peek') {
    const e = smoothstep(localProgress)
    cursorX = width * (0.9 - 0.34 * e)
    cursorY = height * (0.88 - 0.34 * e)
    breachRatio = e * 0.35
  } else if (phase === 'grab') {
    const e = smoothstep(localProgress)
    cursorX = width * (0.56 - 0.04 * e)
    cursorY = height * (0.54 - 0.02 * e)
    pressing = localProgress >= 0.35
    scale = pressing ? (1 - 0.04 * Math.sin(localProgress * Math.PI)) : 1
    breachRatio = 0.35 + e * 0.25
  } else if (phase === 'reposition') {
    const e = smoothstep(localProgress)
    offsetX = -96 + 192 * e
    offsetY = 18 * Math.sin(e * Math.PI) * -1
    rotateDeg = -3.6 * Math.sin(e * Math.PI)
    cursorX = width * 0.52 + offsetX
    cursorY = height * 0.52 + offsetY
    pressing = true
    dragging = true
    scale = 1.04
    breachRatio = 0.6 + 0.3 * Math.sin(e * Math.PI)
  } else if (phase === 'settle') {
    const e = smoothstep(localProgress)
    const damp = Math.exp(-4.2 * localProgress) * Math.cos(localProgress * Math.PI * 2)
    offsetX = 96 * (1 - e) + damp * 6
    offsetY = damp * 3
    rotateDeg = damp * 1.4
    cursorX = width * 0.52 + offsetX
    cursorY = height * 0.52 + offsetY
    scale = 1 + damp * 0.02
    breachRatio = 0.6 * (1 - e)
  } else {
    const e = smoothstep(localProgress)
    cursorX = width * (0.52 + 0.42 * e)
    cursorY = height * (0.52 + 0.38 * e)
    breachRatio = 0
  }

  return {
    t: Number(ts.toFixed(4)),
    progress: Number(progress.toFixed(4)),
    phase,
    localProgress,
    cursorX: Number(cursorX.toFixed(2)),
    cursorY: Number(cursorY.toFixed(2)),
    offsetX: Number(offsetX.toFixed(2)),
    offsetY: Number(offsetY.toFixed(2)),
    rotateDeg: Number(rotateDeg.toFixed(3)),
    scale: Number(clamp(scale, 0.7, 1.4).toFixed(4)),
    pressing,
    dragging,
    breachRatio: Number(clamp(breachRatio, 0, 1).toFixed(4)),
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_FOURTH_WALL__`.
 */
export function buildInlineFourthWallScript(options = {}) {
  const durationSec = clamp(finiteNum(options?.durationSec, 6), 0.5, 120)
  const width = clamp(finiteNum(options?.width, 1280), 128, 7680)
  const height = clamp(finiteNum(options?.height, 720), 128, 4320)
  const esc = (v) => JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_FOURTH_WALL__ = (function () {
  var PHASES = ${esc(FOURTH_WALL_PHASES)};
  var BOUNDS = ${esc(PHASE_BOUNDS)};
  var DUR = ${durationSec};
  var W = ${width};
  var H = ${height};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function ss(u) { var t = clamp(u, 0, 1); return t * t * (3 - 2 * t); }
  function evaluate(t) {
    var ts = clamp(Number.isFinite(Number(t)) ? Number(t) : 0, 0, DUR);
    var p = clamp(ts / Math.max(1e-6, DUR), 0, 1);
    var phase = 'release', lp = 1;
    for (var i = 0; i < BOUNDS.length; i++) {
      var b = BOUNDS[i];
      if (p < b.end || i === BOUNDS.length - 1) { phase = b.phase; lp = clamp((p - b.start) / Math.max(1e-6, b.end - b.start), 0, 1); break; }
    }
    var cx = W * 0.92, cy = H * 0.88, ox = 0, oy = 0, rot = 0, sc = 1, pressing = false, dragging = false, br = 0;
    if (phase === 'setup') { var e1 = ss(lp); cx = W * (0.98 - 0.08 * e1); cy = H * (0.96 - 0.08 * e1); }
    else if (phase === 'peek') { var e2 = ss(lp); cx = W * (0.9 - 0.34 * e2); cy = H * (0.88 - 0.34 * e2); br = e2 * 0.35; }
    else if (phase === 'grab') { var e3 = ss(lp); cx = W * (0.56 - 0.04 * e3); cy = H * (0.54 - 0.02 * e3); pressing = lp >= 0.35; sc = pressing ? (1 - 0.04 * Math.sin(lp * Math.PI)) : 1; br = 0.35 + e3 * 0.25; }
    else if (phase === 'reposition') { var e4 = ss(lp); ox = -96 + 192 * e4; oy = -18 * Math.sin(e4 * Math.PI); rot = -3.6 * Math.sin(e4 * Math.PI); cx = W * 0.52 + ox; cy = H * 0.52 + oy; pressing = true; dragging = true; sc = 1.04; br = 0.6 + 0.3 * Math.sin(e4 * Math.PI); }
    else if (phase === 'settle') { var e5 = ss(lp); var d = Math.exp(-4.2 * lp) * Math.cos(lp * Math.PI * 2); ox = 96 * (1 - e5) + d * 6; oy = d * 3; rot = d * 1.4; cx = W * 0.52 + ox; cy = H * 0.52 + oy; sc = 1 + d * 0.02; br = 0.6 * (1 - e5); }
    else { var e6 = ss(lp); cx = W * (0.52 + 0.42 * e6); cy = H * (0.52 + 0.38 * e6); br = 0; }
    return {
      t: Number(ts.toFixed(4)), progress: Number(p.toFixed(4)), phase: phase, localProgress: Number(lp.toFixed(4)),
      cursorX: Number(cx.toFixed(2)), cursorY: Number(cy.toFixed(2)),
      offsetX: Number(ox.toFixed(2)), offsetY: Number(oy.toFixed(2)),
      rotateDeg: Number(rot.toFixed(3)), scale: Number(clamp(sc, 0.7, 1.4).toFixed(4)),
      pressing: pressing, dragging: dragging, breachRatio: Number(clamp(br, 0, 1).toFixed(4))
    };
  }
  return { phases: PHASES, durationSec: DUR, evaluate: evaluate };
})();`
}
