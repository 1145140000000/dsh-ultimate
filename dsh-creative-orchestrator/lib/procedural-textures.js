/**
 * Deterministic Procedural Textures (`v3.0.62`).
 *
 * Pure JavaScript tileable texture generators inspired by procedural shader
 * texture libraries (e.g. TSL Textures) with zero heavy dependencies.
 * Outputs RGBA `Uint8ClampedArray` buffers directly usable by Three.js
 * `DataTexture` or HTML5 Canvas `ImageData`, plus an ES5-safe browser runtime
 * exposing `window.__DSH_TEXTURES__`.
 */

export const PROCEDURAL_TEXTURE_STYLES = Object.freeze([
  'paper-grain',
  'brushed-metal',
  'liquid-marble',
  'halftone-dots',
  'blueprint-grid',
])

const TEXTURE_STYLE_MAP = Object.freeze({
  'paper-grain': true,
  'brushed-metal': true,
  'liquid-marble': true,
  'halftone-dots': true,
  'blueprint-grid': true,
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

export function resolveTextureStyle(style = 'paper-grain', { strict = false } = {}) {
  if (typeof style !== 'string' || !Object.prototype.hasOwnProperty.call(TEXTURE_STYLE_MAP, style)) {
    if (strict) {
      throw new Error(`invalid texture style: ${String(style)} (allowed: ${PROCEDURAL_TEXTURE_STYLES.join(', ')})`)
    }
    return 'paper-grain'
  }
  return style
}

export function defaultTextureStyleForProfile(motionProfile) {
  if (motionProfile === 'kinetic-whip-cut') return 'blueprint-grid'
  return 'paper-grain'
}

// Deterministic hash in [0, 1)
function hash2D(x, y, seed) {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return h - Math.floor(h)
}

function valueNoise2D(x, y, seed) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash2D(xi, yi, seed)
  const b = hash2D(xi + 1, yi, seed)
  const c = hash2D(xi, yi + 1, seed)
  const d = hash2D(xi + 1, yi + 1, seed)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

function fbm2D(x, y, seed, octaves = 3) {
  let sum = 0
  let amp = 0.5
  let freq = 1
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 19.3) * amp
    norm += amp
    amp *= 0.5
    freq *= 2
  }
  return norm > 0 ? sum / norm : 0
}

/**
 * Generates a deterministic RGBA `Uint8ClampedArray` tileable texture buffer.
 */
export function generateProceduralTexture(style = 'paper-grain', options = {}) {
  const resolvedStyle = resolveTextureStyle(style, { strict: options?.strict !== false })
  const width = Math.max(8, Math.min(512, Math.floor(finiteNum(options?.width, 128))))
  const height = Math.max(8, Math.min(512, Math.floor(finiteNum(options?.height, 128))))
  const seed = finiteNum(options?.seed, 42)
  const data = new Uint8ClampedArray(width * height * 4)

  let minLuma = 255
  let maxLuma = 0
  let sumLuma = 0

  for (let y = 0; y < height; y++) {
    const v = y / height
    for (let x = 0; x < width; x++) {
      const u = x / width
      let r = 128
      let g = 128
      let b = 128
      let a = 255

      if (resolvedStyle === 'paper-grain') {
        const fine = hash2D(x, y, seed)
        const coarse = fbm2D(u * 8, v * 8, seed + 7, 3)
        const tone = clamp(210 + (fine - 0.5) * 44 + (coarse - 0.5) * 32, 140, 250)
        r = Math.round(tone)
        g = Math.round(clamp(tone - 4, 130, 246))
        b = Math.round(clamp(tone - 12, 120, 238))
      } else if (resolvedStyle === 'brushed-metal') {
        const streak = fbm2D(u * 2.5, v * 42, seed, 3)
        const sheen = Math.sin(u * Math.PI * 2 + 0.4) * 0.5 + 0.5
        const tone = clamp(118 + (streak - 0.5) * 68 + sheen * 42, 65, 225)
        r = Math.round(tone * 0.96)
        g = Math.round(tone)
        b = Math.round(clamp(tone * 1.05, 0, 255))
      } else if (resolvedStyle === 'liquid-marble') {
        const warp = fbm2D(u * 6, v * 6, seed, 3)
        const vein = Math.pow(Math.abs(Math.sin((u * 4 + v * 3 + warp * 3.2) * Math.PI)), 0.35)
        r = Math.round(clamp(48 + vein * 172, 0, 255))
        g = Math.round(clamp(68 + vein * 165, 0, 255))
        b = Math.round(clamp(96 + vein * 150, 0, 255))
      } else if (resolvedStyle === 'halftone-dots') {
        const cell = 8
        const gx = ((x % cell) + 0.5) / cell - 0.5
        const gy = ((y % cell) + 0.5) / cell - 0.5
        const dist = Math.hypot(gx, gy)
        const rad = 0.14 + 0.24 * (0.5 + 0.5 * Math.sin(u * Math.PI * 2 + v * Math.PI * 2 + seed * 0.1))
        const hit = dist < rad ? 1 : 0
        r = hit ? 225 : 22
        g = hit ? 235 : 28
        b = hit ? 248 : 38
      } else if (resolvedStyle === 'blueprint-grid') {
        const major = (x % 32 === 0 || y % 32 === 0) ? 1 : 0
        const minor = (x % 8 === 0 || y % 8 === 0) ? 1 : 0
        const base = major ? 0.9 : (minor ? 0.35 : 0)
        r = Math.round(clamp(16 + base * 56, 0, 255))
        g = Math.round(clamp(44 + base * 140, 0, 255))
        b = Math.round(clamp(88 + base * 155, 0, 255))
      }

      const idx = (y * width + x) * 4
      data[idx] = r
      data[idx + 1] = g
      data[idx + 2] = b
      data[idx + 3] = a

      const luma = 0.299 * r + 0.587 * g + 0.114 * b
      if (luma < minLuma) minLuma = luma
      if (luma > maxLuma) maxLuma = luma
      sumLuma += luma
    }
  }

  return {
    style: resolvedStyle,
    width,
    height,
    seed,
    data,
    minLuma: Number(minLuma.toFixed(2)),
    maxLuma: Number(maxLuma.toFixed(2)),
    meanLuma: Number((sumLuma / (width * height)).toFixed(2)),
  }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_TEXTURES__`.
 */
export function buildInlineProceduralTexturesScript(options = {}) {
  const defaultStyle = resolveTextureStyle(
    options?.defaultStyle || defaultTextureStyleForProfile(options?.profile),
    { strict: false }
  )
  const seed = finiteNum(options?.seed, 42)
  const esc = (v) => JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_TEXTURES__ = (function () {
  var STYLES = ${esc(PROCEDURAL_TEXTURE_STYLES)};
  var DEFAULT_STYLE = ${esc(defaultStyle)};
  var DEFAULT_SEED = ${seed};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function h2(x, y, s) { var v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123; return v - Math.floor(v); }
  function renderToCanvas(canvas, style, seed) {
    if (!canvas || !canvas.getContext) return DEFAULT_STYLE;
    var st = STYLES.indexOf(style) >= 0 ? style : DEFAULT_STYLE;
    var sd = Number.isFinite(Number(seed)) ? Number(seed) : DEFAULT_SEED;
    var ctx = canvas.getContext('2d');
    if (!ctx || !ctx.createImageData) return st;
    var w = Math.max(8, Math.min(256, canvas.width || 128));
    var h = Math.max(8, Math.min(256, canvas.height || 128));
    var img = ctx.createImageData(w, h);
    var d = img.data;
    for (var y = 0; y < h; y++) {
      var vv = y / h;
      for (var x = 0; x < w; x++) {
        var uu = x / w, r = 128, g = 128, b = 128;
        if (st === 'paper-grain') {
          var t = clamp(210 + (h2(x, y, sd) - 0.5) * 48, 140, 250);
          r = Math.round(t); g = Math.round(t - 4); b = Math.round(t - 10);
        } else if (st === 'brushed-metal') {
          var m = clamp(120 + (h2(0, y, sd) - 0.5) * 60 + Math.sin(uu * Math.PI * 2) * 30, 65, 225);
          r = Math.round(m * 0.96); g = Math.round(m); b = Math.round(clamp(m * 1.05, 0, 255));
        } else if (st === 'liquid-marble') {
          var vn = Math.pow(Math.abs(Math.sin((uu * 4 + vv * 3 + h2(Math.floor(uu * 8), Math.floor(vv * 8), sd) * 0.8) * Math.PI)), 0.35);
          r = Math.round(48 + vn * 172); g = Math.round(68 + vn * 165); b = Math.round(96 + vn * 150);
        } else if (st === 'halftone-dots') {
          var gx = ((x % 8) + 0.5) / 8 - 0.5, gy = ((y % 8) + 0.5) / 8 - 0.5;
          var hit = Math.sqrt(gx * gx + gy * gy) < (0.14 + 0.22 * (0.5 + 0.5 * Math.sin((uu + vv) * Math.PI * 2))) ? 1 : 0;
          r = hit ? 225 : 22; g = hit ? 235 : 28; b = hit ? 248 : 38;
        } else if (st === 'blueprint-grid') {
          var maj = (x % 32 === 0 || y % 32 === 0) ? 1 : 0;
          var min = (x % 8 === 0 || y % 8 === 0) ? 1 : 0;
          var bs = maj ? 0.9 : (min ? 0.35 : 0);
          r = Math.round(16 + bs * 56); g = Math.round(44 + bs * 140); b = Math.round(88 + bs * 155);
        }
        var idx = (y * w + x) * 4;
        d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return st;
  }
  return { styles: STYLES, defaultStyle: DEFAULT_STYLE, renderToCanvas: renderToCanvas };
})();`
}
