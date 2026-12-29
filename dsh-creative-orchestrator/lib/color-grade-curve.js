/**
 * Dynamic Color Grade & Film Grain Curve (`v3.0.54`).
 *
 * Modulates exposure, contrast, saturation, hue shift, film grain opacity,
 * and phrase-synced tint across `intro` / `build` / `drop` / `breather`
 * sections and optical cut impacts.
 */

export const COLOR_GRADE_PROFILES = Object.freeze({
  'kinetic-whip-cut': Object.freeze({
    id: 'kinetic-whip-cut',
    baseExposure: 1.0,
    baseContrast: 1.06,
    baseSaturate: 1.1,
    baseGrain: 0.045,
    dropTint: '#38bdf8',
    buildTint: '#f59e0b',
    breatherTint: '#64748b',
  }),
  'zoom-through-hero': Object.freeze({
    id: 'zoom-through-hero',
    baseExposure: 1.01,
    baseContrast: 1.08,
    baseSaturate: 1.12,
    baseGrain: 0.04,
    dropTint: '#818cf8',
    buildTint: '#fb923c',
    breatherTint: '#475569',
  }),
  'organic-parallax-drift': Object.freeze({
    id: 'organic-parallax-drift',
    baseExposure: 0.99,
    baseContrast: 1.03,
    baseSaturate: 1.04,
    baseGrain: 0.055,
    dropTint: '#2dd4bf',
    buildTint: '#fbbf24',
    breatherTint: '#64748b',
  }),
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

export function resolveColorGradeProfile(profile) {
  if (profile && typeof profile === 'object' && !Array.isArray(profile)) {
    const id = typeof profile.id === 'string' && Object.prototype.hasOwnProperty.call(COLOR_GRADE_PROFILES, profile.id)
      ? profile.id
      : 'kinetic-whip-cut'
    return { ...COLOR_GRADE_PROFILES[id] }
  }
  const key = (typeof profile === 'string' && Object.prototype.hasOwnProperty.call(COLOR_GRADE_PROFILES, profile))
    ? profile
    : 'kinetic-whip-cut'
  return { ...COLOR_GRADE_PROFILES[key] }
}

export function evaluateColorGradeState(t, options = {}) {
  const ts = Math.max(0, finiteNum(t, 0))
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const prof = resolveColorGradeProfile(opts.profile)
  const beat = (opts.beatState && typeof opts.beatState === 'object') ? opts.beatState : {}
  const optical = (opts.opticalState && typeof opts.opticalState === 'object') ? opts.opticalState : {}
  const section = typeof beat.section === 'string' ? beat.section : 'build'
  const kick = clamp(finiteNum(beat.kick, 0), 0, 1)
  const flash = clamp(finiteNum(optical.flash, 0), 0, 1)
  const smear = clamp(finiteNum(optical.smear, 0), 0, 1)

  let exposure = prof.baseExposure + flash * 0.14 + kick * 0.03
  let contrast = prof.baseContrast + flash * 0.12 + kick * 0.05
  let saturate = prof.baseSaturate
  let hueRotateDeg = Math.sin(ts * 0.35) * 2.5
  let tintHex = prof.buildTint
  let tintAlpha = 0.04

  if (section === 'drop') {
    contrast += 0.12
    exposure += 0.04
    saturate += 0.1
    tintHex = prof.dropTint
    tintAlpha = 0.09 + kick * 0.06
  } else if (section === 'breather') {
    saturate -= 0.18
    contrast -= 0.04
    tintHex = prof.breatherTint
    tintAlpha = 0.08
  } else if (section === 'build') {
    hueRotateDeg += 4.0
    tintHex = prof.buildTint
    tintAlpha = 0.05 + kick * 0.03
  }

  const grainOpacity = prof.baseGrain + smear * 0.04 + (section === 'drop' ? 0.02 : 0)

  const out = {
    exposure: Number(clamp(exposure, 0.75, 1.35).toFixed(4)),
    contrast: Number(clamp(contrast, 0.8, 1.45).toFixed(4)),
    saturate: Number(clamp(saturate, 0.5, 1.5).toFixed(4)),
    hueRotateDeg: Number(clamp(hueRotateDeg, -25, 25).toFixed(2)),
    grainOpacity: Number(clamp(grainOpacity, 0, 0.25).toFixed(4)),
    tintHex,
    tintAlpha: Number(clamp(tintAlpha, 0, 0.3).toFixed(4)),
  }
  const enableBwFlash = opts.bwImpactFlash === true || opts.style === 'bw-impact-flash'
  const impactStrength = enableBwFlash
    ? clamp(Math.max(flash, (section === 'drop' && kick > 0.8) ? (kick - 0.55) * 2.2 : 0), 0, 1)
    : 0
  const bwActive = impactStrength > 0.35
  const impactFlash = {
    active: bwActive,
    mode: enableBwFlash ? 'bw-impact-flash' : 'none',
    intensity: Number(impactStrength.toFixed(4)),
    grayscale: bwActive ? Number(clamp(impactStrength, 0, 1).toFixed(4)) : 0,
    contrastBoost: bwActive ? Number(clamp(impactStrength * 1.45, 0, 1.8).toFixed(4)) : 0,
  }
  if (bwActive) {
    out.contrast = Number(clamp(out.contrast + impactFlash.contrastBoost, 0.8, 3.0).toFixed(4))
    out.exposure = Number(clamp(out.exposure + impactStrength * 0.18, 0.75, 1.6).toFixed(4))
    out.saturate = 0
  }
  out.impactFlash = impactFlash
  out.cssFilter = bwActive
    ? `grayscale(${impactFlash.grayscale}) brightness(${out.exposure}) contrast(${out.contrast}) saturate(0) hue-rotate(${out.hueRotateDeg}deg)`
    : `brightness(${out.exposure}) contrast(${out.contrast}) saturate(${out.saturate}) hue-rotate(${out.hueRotateDeg}deg)`
  return out
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_GRADE__`.
 */
export function buildInlineColorGradeScript(options = {}) {
  const prof = resolveColorGradeProfile(options?.profile)
  const safeJson = JSON.stringify(prof)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_GRADE__ = (function () {
  var P = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function evaluate(t, beatState, opticalState, opts) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var beat = beatState || {};
    var opt = opticalState || {};
    var section = typeof beat.section === 'string' ? beat.section : 'build';
    var kick = clamp(beat.kick || 0, 0, 1);
    var flash = clamp(opt.flash || 0, 0, 1);
    var smear = clamp(opt.smear || 0, 0, 1);
    var exposure = P.baseExposure + flash * 0.14 + kick * 0.03;
    var contrast = P.baseContrast + flash * 0.12 + kick * 0.05;
    var saturate = P.baseSaturate;
    var hueRotateDeg = Math.sin(ts * 0.35) * 2.5;
    var tintHex = P.buildTint;
    var tintAlpha = 0.04;
    if (section === 'drop') { contrast += 0.12; exposure += 0.04; saturate += 0.1; tintHex = P.dropTint; tintAlpha = 0.09 + kick * 0.06; }
    else if (section === 'breather') { saturate -= 0.18; contrast -= 0.04; tintHex = P.breatherTint; tintAlpha = 0.08; }
    else if (section === 'build') { hueRotateDeg += 4.0; tintHex = P.buildTint; tintAlpha = 0.05 + kick * 0.03; }
    var grainOpacity = P.baseGrain + smear * 0.04 + (section === 'drop' ? 0.02 : 0);
    var out = {
      exposure: Number(clamp(exposure, 0.75, 1.35).toFixed(4)),
      contrast: Number(clamp(contrast, 0.8, 1.45).toFixed(4)),
      saturate: Number(clamp(saturate, 0.5, 1.5).toFixed(4)),
      hueRotateDeg: Number(clamp(hueRotateDeg, -25, 25).toFixed(2)),
      grainOpacity: Number(clamp(grainOpacity, 0, 0.25).toFixed(4)),
      tintHex: tintHex,
      tintAlpha: Number(clamp(tintAlpha, 0, 0.3).toFixed(4))
    };
    var o = opts || {};
    var enableBw = o.bwImpactFlash === true || o.style === 'bw-impact-flash';
    var imp = enableBw ? clamp(Math.max(flash, (section === 'drop' && kick > 0.8) ? (kick - 0.55) * 2.2 : 0), 0, 1) : 0;
    var bwActive = imp > 0.35;
    var impactFlash = {
      active: bwActive,
      mode: enableBw ? 'bw-impact-flash' : 'none',
      intensity: Number(imp.toFixed(4)),
      grayscale: bwActive ? Number(clamp(imp, 0, 1).toFixed(4)) : 0,
      contrastBoost: bwActive ? Number(clamp(imp * 1.45, 0, 1.8).toFixed(4)) : 0
    };
    if (bwActive) {
      out.contrast = Number(clamp(out.contrast + impactFlash.contrastBoost, 0.8, 3.0).toFixed(4));
      out.exposure = Number(clamp(out.exposure + imp * 0.18, 0.75, 1.6).toFixed(4));
      out.saturate = 0;
    }
    out.impactFlash = impactFlash;
    out.cssFilter = bwActive
      ? ('grayscale(' + impactFlash.grayscale + ') brightness(' + out.exposure + ') contrast(' + out.contrast + ') saturate(0) hue-rotate(' + out.hueRotateDeg + 'deg)')
      : ('brightness(' + out.exposure + ') contrast(' + out.contrast + ') saturate(' + out.saturate + ') hue-rotate(' + out.hueRotateDeg + 'deg)');
    return out;
  }
  return { profile: P, evaluate: evaluate };
})();`
}
