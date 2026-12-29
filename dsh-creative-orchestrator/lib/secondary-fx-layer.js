/**
 * Deterministic Secondary FX Layer & Safe Layer Binding (`v3.0.52`).
 *
 * Provides frame-reproducible bokeh dust motes, transition speed lines,
 * drop-synced light leaks, and radial burst rings rendered onto `<canvas id="fxCanvas">`,
 * plus strict validation for binding real cutout PNGs / environment plates
 * into the 3D depth slots (`bg` / `mid` / `hero` / `fg`).
 */

export const ALLOWED_LAYER_KEYS = Object.freeze(['bg', 'mid', 'hero', 'fg'])
const ALLOWED_LAYER_SET = new Set(ALLOWED_LAYER_KEYS)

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

function createSeededRng(seed = 2026) {
  let a = (Math.floor(finiteNum(seed, 2026)) >>> 0) || 1
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function validateLayerSrc(rawSrc, layerKey = 'layer') {
  if (typeof rawSrc !== 'string') {
    throw new Error(`layer "${layerKey}" src must be a string`)
  }
  const s = rawSrc.trim()
  if (!s) throw new Error(`layer "${layerKey}" src must not be empty`)
  if (s.includes('\0') || /[\r\n]/.test(s)) {
    throw new Error(`layer "${layerKey}" src contains invalid control characters`)
  }
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) {
    return s
  }
  const lower = s.toLowerCase()
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('file:') || lower.startsWith('data:')) {
    throw new Error(`layer "${layerKey}" uses disallowed protocol`)
  }
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    let parsed
    try {
      parsed = new URL(s)
    } catch {
      throw new Error(`layer "${layerKey}" is not a valid URL`)
    }
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
      throw new Error(`layer "${layerKey}" must use http:// or https://`)
    }
    return parsed.toString()
  }
  // Safe relative path check
  if (s.startsWith('/') || s.includes('\\') || s.split('/').some(seg => seg === '..')) {
    throw new Error(`layer "${layerKey}" path traversal or absolute path rejected`)
  }
  return s
}

export function sanitizeLayerBindings(rawLayers) {
  if (rawLayers === undefined || rawLayers === null) return {}
  if (typeof rawLayers !== 'object' || Array.isArray(rawLayers)) {
    throw new Error('layers must be a plain object keyed by bg/mid/hero/fg')
  }
  const out = {}
  for (const key of Object.keys(rawLayers)) {
    if (!ALLOWED_LAYER_SET.has(key)) {
      throw new Error(`unsupported layer key: ${key} (allowed: ${ALLOWED_LAYER_KEYS.join(', ')})`)
    }
    const val = rawLayers[key]
    if (val === undefined || val === null || val === '') continue
    out[key] = validateLayerSrc(val, key)
  }
  return out
}

/**
 * Deterministic secondary FX state for time `t`.
 */
export function evaluateSecondaryFxState(t, options = {}) {
  const ts = Math.max(0, finiteNum(t, 0))
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const seed = Math.floor(finiteNum(opts.seed, 2026))
  const width = clamp(finiteNum(opts.width, 1280), 64, 7680)
  const height = clamp(finiteNum(opts.height, 720), 64, 4320)
  const beat = (opts.beatState && typeof opts.beatState === 'object') ? opts.beatState : {}
  const optical = (opts.opticalState && typeof opts.opticalState === 'object') ? opts.opticalState : {}
  const cam = (opts.cameraState && typeof opts.cameraState === 'object') ? opts.cameraState : {}

  const kick = clamp(finiteNum(beat.kick, 0), 0, 1)
  const transient = clamp(finiteNum(beat.transient, kick), 0, 1)
  const beatPhase = clamp(finiteNum(beat.beatPhase, 0), 0, 1)
  const isDrop = Boolean(beat.isDrop)
  const smear = clamp(finiteNum(optical.smear, 0), 0, 1)
  const camX = finiteNum(cam.x, 0)
  const camY = finiteNum(cam.y, 0)

  const rng = createSeededRng(seed)
  const moteCount = Math.max(8, Math.min(48, Math.floor(finiteNum(opts.moteCount, 24))))
  const motes = []
  for (let i = 0; i < moteCount; i++) {
    const baseX = rng() * width
    const baseY = rng() * height
    const depth = 0.25 + rng() * 1.15
    const radius = 1.6 + rng() * 4.2 * depth
    const phase = rng() * Math.PI * 2
    const driftSpeed = 6 + rng() * 14
    const rawX = baseX - camX * depth * 0.65 + Math.sin(ts * 0.7 + phase) * driftSpeed
    const rawY = baseY - camY * depth * 0.65 - (ts * driftSpeed * 0.55)
    const x = ((rawX % width) + width) % width
    const y = ((rawY % height) + height) % height
    const alpha = clamp((0.16 + 0.35 * (0.5 + 0.5 * Math.sin(ts * 2.1 + phase)) + kick * 0.14) * (isDrop ? 1.2 : 1.0), 0.05, 0.85)
    motes.push({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      r: Number(radius.toFixed(2)),
      depth: Number(depth.toFixed(3)),
      alpha: Number(alpha.toFixed(3)),
    })
  }

  const speedLineIntensity = clamp(smear * 0.82 + transient * 0.24 + (isDrop ? 0.12 : 0), 0, 1)
  const speedLineCount = speedLineIntensity > 0.08 ? Math.max(6, Math.round(speedLineIntensity * 28)) : 0
  const speedLines = []
  for (let i = 0; i < speedLineCount; i++) {
    const angle = (rng() * 0.28 - 0.14) + (camX >= 0 ? 0 : Math.PI)
    const len = (60 + rng() * 220) * speedLineIntensity
    const y = rng() * height
    const x = rng() * width
    speedLines.push({
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      len: Number(len.toFixed(1)),
      angle: Number(angle.toFixed(3)),
      alpha: Number(clamp(speedLineIntensity * (0.28 + rng() * 0.45), 0, 0.85).toFixed(3)),
    })
  }

  const sweep = (Math.sin(ts * 0.65) * 0.5 + 0.5)
  const lightLeak = {
    xRatio: Number(clamp(0.15 + sweep * 0.7, 0, 1).toFixed(3)),
    yRatio: Number(clamp(0.2 + (1 - sweep) * 0.6, 0, 1).toFixed(3)),
    opacity: Number(clamp((isDrop ? 0.28 : 0.1) + kick * 0.18 + smear * 0.16, 0, 0.65).toFixed(3)),
  }

  const burstRing = {
    scale: Number((0.45 + beatPhase * 1.45 + (isDrop ? 0.35 : 0)).toFixed(3)),
    opacity: Number(clamp((1 - beatPhase) * (isDrop ? 0.55 : 0.26) * (0.5 + kick * 0.5), 0, 0.7).toFixed(3)),
  }

  return {
    seed,
    moteCount: motes.length,
    motes,
    speedLineIntensity: Number(speedLineIntensity.toFixed(4)),
    speedLines,
    lightLeak,
    burstRing,
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_FX__`.
 */
export function buildInlineSecondaryFxScript(options = {}) {
  const safeJson = JSON.stringify({
    seed: Math.floor(finiteNum(options?.seed, 2026)),
    accent: typeof options?.accent === 'string' && /^#[0-9a-f]{3,8}$/i.test(options.accent) ? options.accent : '#38bdf8',
    moteCount: Math.max(8, Math.min(48, Math.floor(finiteNum(options?.moteCount, 24)))),
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_FX__ = (function () {
  var CFG = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function makeRng(seed) {
    var a = (Math.floor(Number(seed) || 2026) >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function evaluate(t, beatState, opticalState, cameraState, width, height) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var w = clamp(width || 1280, 64, 7680);
    var h = clamp(height || 720, 64, 4320);
    var beat = beatState || {};
    var opt = opticalState || {};
    var cam = cameraState || {};
    var kick = clamp(beat.kick || 0, 0, 1);
    var tr = clamp(beat.transient || kick, 0, 1);
    var bp = clamp(beat.beatPhase || 0, 0, 1);
    var isDrop = Boolean(beat.isDrop);
    var smear = clamp(opt.smear || 0, 0, 1);
    var camX = Number.isFinite(Number(cam.x)) ? Number(cam.x) : 0;
    var camY = Number.isFinite(Number(cam.y)) ? Number(cam.y) : 0;
    var rng = makeRng(CFG.seed);
    var motes = [];
    for (var i = 0; i < CFG.moteCount; i++) {
      var bx = rng() * w, by = rng() * h;
      var d = 0.25 + rng() * 1.15;
      var r = 1.6 + rng() * 4.2 * d;
      var ph = rng() * Math.PI * 2;
      var spd = 6 + rng() * 14;
      var x = (((bx - camX * d * 0.65 + Math.sin(ts * 0.7 + ph) * spd) % w) + w) % w;
      var y = (((by - camY * d * 0.65 - ts * spd * 0.55) % h) + h) % h;
      var alpha = clamp((0.16 + 0.35 * (0.5 + 0.5 * Math.sin(ts * 2.1 + ph)) + kick * 0.14) * (isDrop ? 1.2 : 1), 0.05, 0.85);
      motes.push({ x: x, y: y, r: r, alpha: alpha });
    }
    var sli = clamp(smear * 0.82 + tr * 0.24 + (isDrop ? 0.12 : 0), 0, 1);
    var slCount = sli > 0.08 ? Math.max(6, Math.round(sli * 28)) : 0;
    var speedLines = [];
    for (var j = 0; j < slCount; j++) {
      speedLines.push({ x: rng() * w, y: rng() * h, len: (60 + rng() * 220) * sli, angle: (rng() * 0.28 - 0.14) + (camX >= 0 ? 0 : Math.PI), alpha: clamp(sli * (0.28 + rng() * 0.45), 0, 0.85) });
    }
    var sweep = Math.sin(ts * 0.65) * 0.5 + 0.5;
    return {
      seed: CFG.seed,
      moteCount: motes.length,
      motes: motes,
      speedLineIntensity: Number(sli.toFixed(4)),
      speedLines: speedLines,
      lightLeak: { xRatio: Number(clamp(0.15 + sweep * 0.7, 0, 1).toFixed(3)), yRatio: Number(clamp(0.2 + (1 - sweep) * 0.6, 0, 1).toFixed(3)), opacity: Number(clamp((isDrop ? 0.28 : 0.1) + kick * 0.18 + smear * 0.16, 0, 0.65).toFixed(3)) },
      burstRing: { scale: Number((0.45 + bp * 1.45 + (isDrop ? 0.35 : 0)).toFixed(3)), opacity: Number(clamp((1 - bp) * (isDrop ? 0.55 : 0.26) * (0.5 + kick * 0.5), 0, 0.7).toFixed(3)) }
    };
  }
  function render(canvas, state) {
    if (!canvas || !canvas.getContext) return false;
    var ctx = canvas.getContext('2d');
    if (!ctx) return false;
    var w = Number(canvas.width) || 1280;
    var h = Number(canvas.height) || 720;
    ctx.clearRect(0, 0, w, h);
    if (state.lightLeak && state.lightLeak.opacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.lightLeak.opacity;
      var lx = state.lightLeak.xRatio * w, ly = state.lightLeak.yRatio * h;
      var grad = ctx.createRadialGradient(lx, ly, 10, lx, ly, Math.max(w, h) * 0.55);
      grad.addColorStop(0, CFG.accent);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (state.burstRing && state.burstRing.opacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.burstRing.opacity;
      ctx.strokeStyle = CFG.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.24 * state.burstRing.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    var motes = state.motes || [];
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      ctx.save();
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    var lines = state.speedLines || [];
    for (var j = 0; j < lines.length; j++) {
      var ln = lines[j];
      ctx.save();
      ctx.globalAlpha = ln.alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ln.x, ln.y);
      ctx.lineTo(ln.x + Math.cos(ln.angle) * ln.len, ln.y + Math.sin(ln.angle) * ln.len);
      ctx.stroke();
      ctx.restore();
    }
    return true;
  }
  return { seed: CFG.seed, evaluate: evaluate, render: render };
})();`
}
