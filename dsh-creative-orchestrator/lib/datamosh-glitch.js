/**
 * Datamosh glitch backend (2026-12-31, retro glitch MV).
 * Real pixel processing, not a plan: simulates codec data-corruption by
 * displacing macroblocks from the previous frame with wrong motion
 * vectors, smearing block rows, dropping block updates (frozen patches
 * while the rest moves), plus slice displacement and RGB channel split
 * for cut transitions. Deterministic per seed. Self-authored clean-room
 * implementation; zero network, zero external assets.
 */
import { seededRng } from './retro-glyph-font.js'

export const DATAMOSH_GLITCH_DEFAULTS = Object.freeze({
  version: '1.0.0',
  advisoryOnly: false,
  hardBlock: false,
  sourceTier: 'renderer',
})

const FIELD_BANDS = [["amount", 0, 1, 0.05, 0.8, "损坏强度", ""], ["blockPx", 4, 64, 8, 32, "宏块边长", " px"], ["smear", 0, 1, 0, 0.7, "拖影", ""], ["slicePx", 0, 120, 0, 60, "切片位移", " px"], ["rgbSplitPx", 0, 40, 0, 20, "RGB分离", " px"]]

function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v) }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)) }
function sanitizeText(v) { return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120) }

export function sanitizeDatamoshGlitchParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDatamoshGlitch(input = {}) {
  const params = sanitizeDatamoshGlitchParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(([name]) => isFiniteNumber(params[name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
  }
  for (const [name, lo, hi, warnLo, warnHi, label] of FIELD_BANDS) {
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnLo || params[name] > warnHi) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnLo + ', ' + warnHi + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: false, hardBlock: false, sourceTier: 'renderer', warnings, exemptions, params }
}

export function buildDatamoshGlitchSnapshot(input = {}) {
  const v = validateDatamoshGlitch(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}

function copyBlock(dst, src, width, height, dx, dy, sx, sy, bw, bh) {
  for (let y = 0; y < bh; y += 1) {
    const ty = dy + y
    const fy = clamp(sy + y, 0, height - 1)
    if (ty < 0 || ty >= height) continue
    for (let x = 0; x < bw; x += 1) {
      const tx = dx + x
      const fx = clamp(sx + x, 0, width - 1)
      if (tx < 0 || tx >= width) continue
      const si = (fy * width + fx) * 4
      const di = (ty * width + tx) * 4
      dst[di] = src[si]; dst[di + 1] = src[si + 1]; dst[di + 2] = src[si + 2]; dst[di + 3] = 255
    }
  }
}

/**
 * Datamosh one frame against its predecessor.
 * prev/cur: RGBA buffers width*height*4. A fraction `amount` of
 * macroblocks is corrupted: half are copied from prev at a wrong offset
 * (bad motion vector), a quarter are frozen from prev in place (dropped
 * update), a quarter smear horizontally. Returns a NEW buffer plus
 * measured stats; inputs are never mutated.
 */
export function datamoshFrame(prev, cur, width, height, opts = {}) {
  const amount = clamp(opts.amount ?? 0.35, 0, 1)
  const block = Math.max(4, Math.floor(opts.blockPx ?? 16))
  const maxShift = opts.maxShiftPx ?? 48
  const rng = seededRng(opts.seed ?? 3)
  const data = new Uint8ClampedArray(cur)
  const cols = Math.ceil(width / block)
  const rows = Math.ceil(height / block)
  let displaced = 0; let frozen = 0; let smeared = 0
  for (let by = 0; by < rows; by += 1) {
    for (let bx = 0; bx < cols; bx += 1) {
      if (rng() >= amount) continue
      const x = bx * block; const y = by * block
      const bw = Math.min(block, width - x); const bh = Math.min(block, height - y)
      const roll = rng()
      if (roll < 0.5) {
        const ox = Math.round((rng() - 0.5) * 2 * maxShift)
        const oy = Math.round((rng() - 0.5) * 2 * maxShift * 0.4)
        copyBlock(data, prev, width, height, x, y, x + ox, y + oy, bw, bh)
        displaced += 1
      } else if (roll < 0.75) {
        copyBlock(data, prev, width, height, x, y, x, y, bw, bh)
        frozen += 1
      } else {
        // Smear: repeat one source column of prev across the block.
        const sx = clamp(x + Math.round((rng() - 0.5) * maxShift), 0, width - 1)
        for (let yy = 0; yy < bh; yy += 1) {
          const fy = clamp(y + yy, 0, height - 1)
          const si = (fy * width + sx) * 4
          for (let xx = 0; xx < bw; xx += 1) {
            const di = ((y + yy) * width + x + xx) * 4
            data[di] = prev[si]; data[di + 1] = prev[si + 1]; data[di + 2] = prev[si + 2]; data[di + 3] = 255
          }
        }
        smeared += 1
      }
    }
  }
  const totalBlocks = cols * rows
  return {
    width, height, data,
    stats: {
      totalBlocks,
      displacedBlocks: displaced,
      frozenBlocks: frozen,
      smearedBlocks: smeared,
      corruptedRatio: totalBlocks ? (displaced + frozen + smeared) / totalBlocks : 0,
    },
  }
}

/**
 * Slice displacement + RGB channel split for cut transitions.
 * Returns a new buffer; input untouched.
 */
export function applyGlitchSlices(cur, width, height, opts = {}) {
  const slicePx = opts.slicePx ?? 36
  const rgbSplitPx = Math.round(opts.rgbSplitPx ?? 8)
  const slices = Math.max(1, Math.floor(opts.slices ?? 14))
  const rng = seededRng(opts.seed ?? 9)
  const data = new Uint8ClampedArray(cur)
  const sliceH = Math.ceil(height / slices)
  for (let s = 0; s < slices; s += 1) {
    if (rng() < 0.35) continue
    const shift = Math.round((rng() - 0.5) * 2 * slicePx)
    if (!shift) continue
    for (let y = s * sliceH; y < Math.min(height, (s + 1) * sliceH); y += 1) {
      for (let x = 0; x < width; x += 1) {
        const sx = clamp(x - shift, 0, width - 1)
        const si = (y * width + sx) * 4
        const di = (y * width + x) * 4
        data[di] = cur[si]; data[di + 1] = cur[si + 1]; data[di + 2] = cur[si + 2]; data[di + 3] = 255
      }
    }
  }
  if (rgbSplitPx !== 0) {
    const src = new Uint8ClampedArray(data)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const di = (y * width + x) * 4
        const rx = clamp(x - rgbSplitPx, 0, width - 1)
        const bx = clamp(x + rgbSplitPx, 0, width - 1)
        data[di] = src[(y * width + rx) * 4]
        data[di + 2] = src[(y * width + bx) * 4 + 2]
      }
    }
  }
  return { width, height, data }
}

/** Mean absolute per-channel difference between two RGBA buffers (0..255). */
export function frameDifference(a, b) {
  const n = Math.min(a.length, b.length)
  if (!n) return null
  let sum = 0
  for (let i = 0; i < n; i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
  }
  return sum / (n / 4) / 3
}
