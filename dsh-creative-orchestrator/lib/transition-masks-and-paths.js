/**
 * Geometric Transition Masks & Catmull-Rom Spline Paths (`v3.0.53`).
 *
 * Adds editorial-grade CSS `clip-path` wipe masks (`diagonal-slash`,
 * `iris-portal`, `dual-shutter`, `slice-blinds`) and smooth Catmull-Rom 3D
 * curve motion with analytical tangent velocity for hero subjects and cameras.
 */

export const ALLOWED_MASK_STYLES = Object.freeze([
  'diagonal-slash',
  'iris-portal',
  'dual-shutter',
  'slice-blinds',
  'rough-ring-burn',
  'radio-wave-pulse',
])

const MASK_STYLE_MAP = Object.freeze({
  'diagonal-slash': true,
  'iris-portal': true,
  'dual-shutter': true,
  'slice-blinds': true,
  'rough-ring-burn': true,
  'radio-wave-pulse': true,
})

export const DEFAULT_HERO_PATH_POINTS = Object.freeze([
  Object.freeze({ x: -18, y: 12, z: -20 }),
  Object.freeze({ x: 10, y: -14, z: 25 }),
  Object.freeze({ x: 22, y: 8, z: -10 }),
  Object.freeze({ x: -8, y: -10, z: 18 }),
  Object.freeze({ x: 0, y: 0, z: 0 }),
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

export function assertValidMaskStyle(style) {
  if (typeof style !== 'string' || !Object.prototype.hasOwnProperty.call(MASK_STYLE_MAP, style)) {
    throw new Error(`invalid mask style: ${String(style)} (allowed: ${ALLOWED_MASK_STYLES.join(', ')})`)
  }
  return style
}

/**
 * Evaluates one of 4 geometric CSS `clip-path` transition masks.
 */
export function evaluateTransitionMask(progress, style = 'diagonal-slash', opts = {}) {
  const resolvedStyle = (style === undefined || style === null)
    ? 'diagonal-slash'
    : assertValidMaskStyle(style)
  const p = clamp(progress, 0, 1)
  const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
  const slant = clamp(finiteNum(opts?.slantPercent, 14), 0, 40)
  const accentLineOpacity = Number(clamp(Math.sin(eased * Math.PI) * 0.92, 0, 1).toFixed(4))
  const accentLinePos = Number((eased * 100).toFixed(2))

  let clipPath = 'inset(0% 0% 0% 0%)'
  if (resolvedStyle === 'diagonal-slash') {
    const lead = eased * (100 + slant)
    const xTop = clamp(lead, 0, 100).toFixed(2)
    const xBot = clamp(lead - slant, 0, 100).toFixed(2)
    clipPath = `polygon(0% 0%, ${xTop}% 0%, ${xBot}% 100%, 0% 100%)`
  } else if (resolvedStyle === 'iris-portal') {
    const radius = (eased * 76).toFixed(2)
    clipPath = `circle(${radius}% at 50% 50%)`
  } else if (resolvedStyle === 'dual-shutter') {
    const closed = ((1 - eased) * 50).toFixed(2)
    const horizontal = Boolean(opts?.horizontal)
    clipPath = horizontal
      ? `inset(0% ${closed}% 0% ${closed}%)`
      : `inset(${closed}% 0% ${closed}% 0%)`
  } else if (resolvedStyle === 'slice-blinds') {
    const slices = Math.max(2, Math.min(8, Math.floor(finiteNum(opts?.slices, 4))))
    const band = 100 / slices
    const pts = []
    for (let i = 0; i < slices; i++) {
      const y0 = (i * band).toFixed(2)
      const y1 = ((i + 1) * band).toFixed(2)
      const stagger = clamp((eased * 1.35) - (i / slices) * 0.35, 0, 1)
      const w = (stagger * 100).toFixed(2)
      pts.push(`0% ${y0}%`, `${w}% ${y0}%`, `${w}% ${y1}%`, `0% ${y1}%`)
    }
    clipPath = `polygon(${pts.join(', ')})`
  } else if (resolvedStyle === 'rough-ring-burn') {
    const verts = 24
    const baseR = eased * 78
    const rough = clamp(finiteNum(opts?.roughness, 0.16), 0, 0.45)
    const seed = finiteNum(opts?.seed, 1.3)
    const pts = []
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2
      const n = Math.sin(a * 5 + seed + eased * 4.2) * 0.6 + Math.cos(a * 9 - seed * 1.7 + eased * 2.5) * 0.4
      const r = clamp(baseR * (1 + n * rough * Math.sin(eased * Math.PI)), 0, 120)
      const px = clamp(50 + Math.cos(a) * r, -20, 120).toFixed(2)
      const py = clamp(50 + Math.sin(a) * r, -20, 120).toFixed(2)
      pts.push(`${px}% ${py}%`)
    }
    clipPath = `polygon(${pts.join(', ')})`
  } else if (resolvedStyle === 'radio-wave-pulse') {
    const r = (eased * 82).toFixed(2)
    clipPath = `circle(${r}% at 50% 50%)`
  }

  const waveRings = resolvedStyle === 'radio-wave-pulse'
    ? [
        { radiusPct: Number((eased * 82).toFixed(2)), opacity: Number(clamp(Math.sin(eased * Math.PI) * 0.9, 0, 1).toFixed(4)) },
        { radiusPct: Number((clamp(eased - 0.18, 0, 1) * 78).toFixed(2)), opacity: Number(clamp(Math.sin(clamp(eased - 0.18, 0, 1) * Math.PI) * 0.72, 0, 1).toFixed(4)) },
      ]
    : null

  return {
    style: resolvedStyle,
    progress: Number(p.toFixed(4)),
    clipPath,
    accentLineOpacity,
    accentLinePos,
    ...(waveRings ? { waveRings } : {}),
  }
}

/**
 * Evaluates a smooth Catmull-Rom 3D spline and its analytical tangent velocity.
 */
export function evaluateCatmullRomPath(t, controlPoints = DEFAULT_HERO_PATH_POINTS) {
  const pts = Array.isArray(controlPoints) ? controlPoints.filter(p => p && typeof p === 'object') : []
  if (pts.length === 0) {
    return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }
  }
  const getP = (idx) => {
    const clampedIdx = Math.max(0, Math.min(pts.length - 1, idx))
    const p = pts[clampedIdx]
    return {
      x: finiteNum(p.x, 0),
      y: finiteNum(p.y, 0),
      z: finiteNum(p.z, 0),
    }
  }
  if (pts.length === 1) {
    const only = getP(0)
    return { x: only.x, y: only.y, z: only.z, vx: 0, vy: 0, vz: 0 }
  }

  const uGlobal = clamp(t, 0, 1)
  const segCount = pts.length - 1
  const scaled = uGlobal * segCount
  const segIdx = Math.min(segCount - 1, Math.floor(scaled))
  const u = clamp(scaled - segIdx, 0, 1)
  const u2 = u * u
  const u3 = u2 * u

  const p0 = getP(segIdx - 1)
  const p1 = getP(segIdx)
  const p2 = getP(segIdx + 1)
  const p3 = getP(segIdx + 2)

  const interp = (a, b, c, d) =>
    0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3)
  const deriv = (a, b, c, d) =>
    0.5 * ((-a + c) + 2 * (2 * a - 5 * b + 4 * c - d) * u + 3 * (-a + 3 * b - 3 * c + d) * u2) * segCount

  return {
    x: Number(interp(p0.x, p1.x, p2.x, p3.x).toFixed(3)),
    y: Number(interp(p0.y, p1.y, p2.y, p3.y).toFixed(3)),
    z: Number(interp(p0.z, p1.z, p2.z, p3.z).toFixed(3)),
    vx: Number(deriv(p0.x, p1.x, p2.x, p3.x).toFixed(3)),
    vy: Number(deriv(p0.y, p1.y, p2.y, p3.y).toFixed(3)),
    vz: Number(deriv(p0.z, p1.z, p2.z, p3.z).toFixed(3)),
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_MASKS__`.
 */
export function buildInlineMaskPathScript(options = {}) {
  const pts = Array.isArray(options?.controlPoints) && options.controlPoints.length >= 2
    ? options.controlPoints.map(p => ({ x: finiteNum(p?.x, 0), y: finiteNum(p?.y, 0), z: finiteNum(p?.z, 0) }))
    : DEFAULT_HERO_PATH_POINTS
  const safeJson = JSON.stringify({
    styles: ALLOWED_MASK_STYLES,
    points: pts,
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_MASKS__ = (function () {
  var CFG = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function evaluateTransitionMask(progress, style) {
    var s = CFG.styles.indexOf(style) >= 0 ? style : CFG.styles[0];
    var p = clamp(progress, 0, 1);
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    var accentLineOpacity = Number(clamp(Math.sin(e * Math.PI) * 0.92, 0, 1).toFixed(4));
    var accentLinePos = Number((e * 100).toFixed(2));
    var clipPath = 'inset(0% 0% 0% 0%)';
    if (s === 'diagonal-slash') {
      var slant = 14, lead = e * (100 + slant);
      clipPath = 'polygon(0% 0%, ' + clamp(lead, 0, 100).toFixed(2) + '% 0%, ' + clamp(lead - slant, 0, 100).toFixed(2) + '% 100%, 0% 100%)';
    } else if (s === 'iris-portal') {
      clipPath = 'circle(' + (e * 76).toFixed(2) + '% at 50% 50%)';
    } else if (s === 'dual-shutter') {
      var c = ((1 - e) * 50).toFixed(2);
      clipPath = 'inset(' + c + '% 0% ' + c + '% 0%)';
    } else if (s === 'slice-blinds') {
      var slices = 4, band = 25, out = [];
      for (var i = 0; i < slices; i++) {
        var y0 = (i * band).toFixed(2), y1 = ((i + 1) * band).toFixed(2);
        var w = (clamp(e * 1.35 - (i / slices) * 0.35, 0, 1) * 100).toFixed(2);
        out.push('0% ' + y0 + '%', w + '% ' + y0 + '%', w + '% ' + y1 + '%', '0% ' + y1 + '%');
      }
      clipPath = 'polygon(' + out.join(', ') + ')';
    } else if (s === 'rough-ring-burn') {
      var verts = 24, baseR = e * 78, pts = [];
      for (var ri = 0; ri < verts; ri++) {
        var ang = (ri / verts) * Math.PI * 2;
        var rn = Math.sin(ang * 5 + 1.3 + e * 4.2) * 0.6 + Math.cos(ang * 9 - 2.21 + e * 2.5) * 0.4;
        var rr = clamp(baseR * (1 + rn * 0.16 * Math.sin(e * Math.PI)), 0, 120);
        pts.push(clamp(50 + Math.cos(ang) * rr, -20, 120).toFixed(2) + '% ' + clamp(50 + Math.sin(ang) * rr, -20, 120).toFixed(2) + '%');
      }
      clipPath = 'polygon(' + pts.join(', ') + ')';
    } else if (s === 'radio-wave-pulse') {
      clipPath = 'circle(' + (e * 82).toFixed(2) + '% at 50% 50%)';
    }
    return { style: s, progress: Number(p.toFixed(4)), clipPath: clipPath, accentLineOpacity: accentLineOpacity, accentLinePos: accentLinePos };
  }
  function evaluateCatmullRomPath(t) {
    var pts = CFG.points || [];
    if (!pts.length) return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    if (pts.length === 1) return { x: pts[0].x, y: pts[0].y, z: pts[0].z, vx: 0, vy: 0, vz: 0 };
    var segCount = pts.length - 1;
    var scaled = clamp(t, 0, 1) * segCount;
    var idx = Math.min(segCount - 1, Math.floor(scaled));
    var u = clamp(scaled - idx, 0, 1), u2 = u * u, u3 = u2 * u;
    function gp(i) { return pts[Math.max(0, Math.min(pts.length - 1, i))]; }
    var p0 = gp(idx - 1), p1 = gp(idx), p2 = gp(idx + 1), p3 = gp(idx + 2);
    function ip(a, b, c, d) { return 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3); }
    function dv(a, b, c, d) { return 0.5 * ((-a + c) + 2 * (2 * a - 5 * b + 4 * c - d) * u + 3 * (-a + 3 * b - 3 * c + d) * u2) * segCount; }
    return { x: Number(ip(p0.x, p1.x, p2.x, p3.x).toFixed(3)), y: Number(ip(p0.y, p1.y, p2.y, p3.y).toFixed(3)), z: Number(ip(p0.z, p1.z, p2.z, p3.z).toFixed(3)), vx: Number(dv(p0.x, p1.x, p2.x, p3.x).toFixed(3)), vy: Number(dv(p0.y, p1.y, p2.y, p3.y).toFixed(3)), vz: Number(dv(p0.z, p1.z, p2.z, p3.z).toFixed(3)) };
  }
  return { styles: CFG.styles, evaluateTransitionMask: evaluateTransitionMask, evaluateCatmullRomPath: evaluateCatmullRomPath };
})();`
}
