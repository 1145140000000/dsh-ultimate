/**
 * ASCII render backend (2026-12-31, retro glitch MV).
 * Real renderer, not a plan: converts an RGBA frame or a silhouette mask
 * into density-ramp character lines and rasterizes them back into RGBA
 * frames with the shared 3x5 bitmap glyph font (phosphor terminal look).
 * Self-authored clean-room implementation; zero network, zero assets.
 */
import { drawGlyph, fillFrame, glyphInkRatio } from './retro-glyph-font.js'

export const ASCII_RENDER_DEFAULTS = Object.freeze({
  version: '1.0.0',
  advisoryOnly: false,
  hardBlock: false,
  sourceTier: 'renderer',
  ramp: ' .:-=+*#%@',
})

const FIELD_BANDS = [["columns", 20, 240, 40, 160, "字符列数", ""], ["contrast", 0.2, 3, 0.6, 2, "对比度", ""], ["glyphScale", 1, 6, 1, 4, "字形倍率", "x"], ["invert", 0, 1, 0, 1, "反相", ""], ["scanline", 0, 1, 0, 0.6, "扫描线", ""]]

function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v) }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)) }
function sanitizeText(v) { return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120) }

export function sanitizeAsciiRenderParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateAsciiRender(input = {}) {
  const params = sanitizeAsciiRenderParam(input)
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

export function buildAsciiRenderSnapshot(input = {}) {
  const v = validateAsciiRender(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}

/** Rec.601 luminance of an RGBA buffer -> Float32Array 0..1. */
export function rgbaToLuminance(data, width, height) {
  const out = new Float32Array(width * height)
  for (let i = 0, p = 0; p < width * height; p += 1, i += 4) {
    out[p] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
  }
  return out
}

/**
 * Luminance field -> ASCII lines. Cells average the source block;
 * character cells are taller than wide (cellAspect ~1.8) so figures
 * keep their proportions. Returns {lines, cols, rows}.
 */
export function luminanceToAscii(lum, width, height, opts = {}) {
  const cols = Math.max(4, Math.floor(opts.cols ?? 90))
  const ramp = String(opts.ramp || ASCII_RENDER_DEFAULTS.ramp)
  const contrast = opts.contrast ?? 1
  const invert = Boolean(opts.invert)
  const cellAspect = opts.cellAspect ?? 1.8
  const cellW = width / cols
  const cellH = cellW * cellAspect
  const rows = Math.max(1, Math.floor(height / cellH))
  const lines = []
  for (let r = 0; r < rows; r += 1) {
    let line = ''
    for (let c = 0; c < cols; c += 1) {
      const x0 = Math.floor(c * cellW); const x1 = Math.max(x0 + 1, Math.floor((c + 1) * cellW))
      const y0 = Math.floor(r * cellH); const y1 = Math.max(y0 + 1, Math.floor((r + 1) * cellH))
      let sum = 0; let n = 0
      for (let y = y0; y < Math.min(height, y1); y += 1) {
        for (let x = x0; x < Math.min(width, x1); x += 1) { sum += lum[y * width + x]; n += 1 }
      }
      let v = n ? sum / n : 0
      v = clamp((v - 0.5) * contrast + 0.5, 0, 1)
      if (invert) v = 1 - v
      line += ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))]
    }
    lines.push(line)
  }
  return { lines, cols, rows }
}

/** Silhouette mask (Uint8Array) -> ASCII lines via luminance path. */
export function maskToAscii(mask, width, height, opts = {}) {
  const lum = new Float32Array(width * height)
  for (let i = 0; i < width * height; i += 1) lum[i] = mask[i] / 255
  return luminanceToAscii(lum, width, height, opts)
}

/**
 * Rasterize ASCII lines into an RGBA frame, centered, phosphor color,
 * optional scanline darkening. Glyph ink ratio modulates brightness so
 * dense characters read brighter. Returns {width,height,data,cols,rows}.
 */
export function renderAsciiFrame(lines, opts = {}) {
  const width = opts.width ?? 720
  const height = opts.height ?? 1280
  const data = new Uint8ClampedArray(width * height * 4)
  fillFrame(data, opts.background ?? [2, 8, 4])
  const cols = lines.reduce((m, l) => Math.max(m, l.length), 0)
  const rows = lines.length
  if (!cols || !rows) return { width, height, data, cols, rows }
  const scale = opts.glyphScale ?? Math.max(1, Math.floor(Math.min(width / (cols * 4), height / (rows * 6))))
  const cellW = 4 * scale
  const cellH = 6 * scale
  const ox = Math.round((width - cols * cellW) / 2)
  const oy = Math.round((height - rows * cellH) / 2)
  const fg = opts.foreground ?? [110, 255, 160]
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < lines[r].length; c += 1) {
      const ch = lines[r][c]
      if (ch === ' ') continue
      const bright = 0.45 + 0.55 * Math.min(1, glyphInkRatio(ch) * 1.8)
      drawGlyph(data, width, height, ch, ox + c * cellW, oy + r * cellH, scale,
        [Math.round(fg[0] * bright), Math.round(fg[1] * bright), Math.round(fg[2] * bright)])
    }
  }
  const scan = opts.scanline ?? 0.25
  if (scan > 0) {
    for (let y = 0; y < height; y += 2) {
      let i = y * width * 4
      for (let x = 0; x < width; x += 1) {
        data[i] *= (1 - scan); data[i + 1] *= (1 - scan); data[i + 2] *= (1 - scan)
        i += 4
      }
    }
  }
  return { width, height, data, cols, rows }
}

/** One-call: RGBA source -> ASCII RGBA frame. */
export function renderAsciiFromRgba(source, width, height, opts = {}) {
  const lum = rgbaToLuminance(source, width, height)
  const { lines } = luminanceToAscii(lum, width, height, opts)
  return { ...renderAsciiFrame(lines, { width, height, ...opts }), lines }
}
