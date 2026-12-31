/**
 * Retro 3x5 bitmap glyph font (2026-12-31).
 * Self-authored clean-room pixel font for the retro glitch backends
 * (char-particle morph + ASCII renderer + pixel titles). Zero network,
 * zero external assets. Glyphs are 3 wide x 5 tall, rows top to bottom,
 * '#' = ink. Unknown characters fall back to a solid block so density
 * ramps never render holes.
 */

export const GLYPH_W = 3
export const GLYPH_H = 5

const GLYPHS = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.#.'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '#.#', '#.#', '#.#'],
  N: ['#.#', '###', '###', '#.#', '#.#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#.#', '#.#', '#.#', '###', '#.#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '##.', '#.#', '.#.'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['.#.', '#.#', '.#.', '#.#', '.#.'],
  9: ['.#.', '#.#', '.##', '..#', '##.'],
  ' ': ['...', '...', '...', '...', '...'],
  '.': ['...', '...', '...', '...', '.#.'],
  ',': ['...', '...', '...', '.#.', '#..'],
  ':': ['...', '.#.', '...', '.#.', '...'],
  ';': ['...', '.#.', '...', '.#.', '#..'],
  '!': ['.#.', '.#.', '.#.', '...', '.#.'],
  '?': ['##.', '..#', '.#.', '...', '.#.'],
  '(': ['..#', '.#.', '.#.', '.#.', '..#'],
  ')': ['#..', '.#.', '.#.', '.#.', '#..'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '-': ['...', '...', '###', '...', '...'],
  '*': ['#.#', '.#.', '#.#', '...', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  '=': ['...', '###', '...', '###', '...'],
  '%': ['#.#', '..#', '.#.', '#..', '#.#'],
  '#': ['#.#', '###', '#.#', '###', '#.#'],
  '@': ['.#.', '#.#', '#.#', '#..', '.##'],
  '<': ['..#', '.#.', '#..', '.#.', '..#'],
  '>': ['#..', '.#.', '..#', '.#.', '#..'],
  "'": ['.#.', '.#.', '...', '...', '...'],
  '"': ['#.#', '#.#', '...', '...', '...'],
  _: ['...', '...', '...', '...', '###'],
  '[': ['.##', '.#.', '.#.', '.#.', '.##'],
  ']': ['##.', '.#.', '.#.', '.#.', '##.'],
  $: ['.##', '##.', '.#.', '..#', '##.'],
  '&': ['.#.', '#.#', '.#.', '#.#', '.##'],
}

const FALLBACK = ['###', '###', '###', '###', '###']

export function glyphRows(ch) {
  const key = String(ch ?? ' ').toUpperCase()
  return GLYPHS[key] || FALLBACK
}

/** Ink coverage 0..1 of one glyph (for density checks). */
export function glyphInkRatio(ch) {
  const rows = glyphRows(ch)
  let ink = 0
  for (const row of rows) for (const c of row) if (c === '#') ink += 1
  return ink / (GLYPH_W * GLYPH_H)
}

/**
 * Draw one glyph into an RGBA buffer. scale = pixels per font pixel.
 * color = [r,g,b] or [r,g,b,a]. Out-of-bounds pixels are clipped.
 * Returns ink pixel count actually written.
 */
export function drawGlyph(data, width, height, ch, x, y, scale = 1, color = [255, 255, 255]) {
  const rows = glyphRows(ch)
  const s = Math.max(1, Math.floor(scale) || 1)
  const [r, g, b, a = 255] = color
  let written = 0
  for (let gy = 0; gy < GLYPH_H; gy += 1) {
    for (let gx = 0; gx < GLYPH_W; gx += 1) {
      if (rows[gy][gx] !== '#') continue
      for (let dy = 0; dy < s; dy += 1) {
        const py = y + gy * s + dy
        if (py < 0 || py >= height) continue
        for (let dx = 0; dx < s; dx += 1) {
          const px = x + gx * s + dx
          if (px < 0 || px >= width) continue
          const i = (py * width + px) * 4
          data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a
          written += 1
        }
      }
    }
  }
  return written
}

/** Pixel width of a text run at a scale (4px advance per char incl. gap). */
export function measureText(text, scale = 1) {
  const s = Math.max(1, Math.floor(scale) || 1)
  const n = String(text ?? '').length
  return n === 0 ? 0 : n * (GLYPH_W + 1) * s - s
}

/** Draw a text run; returns ink pixels written. */
export function drawText(data, width, height, text, x, y, scale = 1, color = [255, 255, 255]) {
  const s = Math.max(1, Math.floor(scale) || 1)
  let written = 0
  let cx = x
  for (const ch of String(text ?? '')) {
    written += drawGlyph(data, width, height, ch, cx, y, s, color)
    cx += (GLYPH_W + 1) * s
  }
  return written
}

/** Deterministic RNG (mulberry32) shared by the retro backends. */
export function seededRng(seed = 1) {
  let state = (Number(seed) >>> 0) || 1
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fill an RGBA buffer with a solid color. */
export function fillFrame(data, color = [0, 0, 0]) {
  const [r, g, b, a = 255] = color
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a
  }
  return data
}

/** Filled rect with clipping; returns pixels written. */
export function fillRect(data, width, height, x, y, w, h, color = [255, 255, 255]) {
  const [r, g, b, a = 255] = color
  const x0 = Math.max(0, Math.floor(x)); const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(width, Math.floor(x + w)); const y1 = Math.min(height, Math.floor(y + h))
  let written = 0
  for (let py = y0; py < y1; py += 1) {
    let i = (py * width + x0) * 4
    for (let px = x0; px < x1; px += 1) {
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a
      i += 4; written += 1
    }
  }
  return written
}
