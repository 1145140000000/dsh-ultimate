/**
 * Retro UI collage backend (2026-12-31, retro glitch MV).
 * Real renderer, not a plan: procedurally draws old-desktop UI material
 * (beveled windows, folders, floppies, playing cards, dialogs, cursors —
 * all self-drawn rects, no trademark assets) and tiles it inside an
 * arbitrary silhouette mask so a figure reads as assembled from desktop
 * debris. Also exports window/taskbar drawing for fake-OS scenes.
 * Self-authored clean-room implementation; zero network, zero assets.
 */
import { drawText, fillFrame, fillRect, seededRng } from './retro-glyph-font.js'

export const RETRO_UI_COLLAGE_DEFAULTS = Object.freeze({
  version: '1.0.0',
  advisoryOnly: false,
  hardBlock: false,
  sourceTier: 'renderer',
  kinds: Object.freeze(['folder', 'floppy', 'window', 'card', 'smiley', 'dialog', 'cursor', 'drive', 'note', 'trash']),
})

const FIELD_BANDS = [["tilePx", 12, 96, 20, 64, "拼贴块边长", " px"], ["coverage", 0, 1, 0.2, 0.95, "剪影覆盖", ""], ["jitterPx", 0, 24, 0, 10, "抖动", " px"], ["iconKinds", 1, 10, 3, 10, "图标种类", ""], ["bevelPx", 0, 6, 1, 4, "斜面宽度", " px"]]

function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v) }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)) }
function sanitizeText(v) { return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120) }

export function sanitizeRetroUiCollageParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRetroUiCollage(input = {}) {
  const params = sanitizeRetroUiCollageParam(input)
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

export function buildRetroUiCollageSnapshot(input = {}) {
  const v = validateRetroUiCollage(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}

const FACE = [192, 192, 192]
const FACE_DARK = [128, 128, 128]
const NAVY = [0, 0, 128]
const TEAL = [0, 128, 128]

/** Beveled old-desktop panel: light top-left, dark bottom-right. */
export function drawBevelPanel(data, width, height, x, y, w, h, face = FACE) {
  fillRect(data, width, height, x, y, w, h, face)
  fillRect(data, width, height, x, y, w, 2, [255, 255, 255])
  fillRect(data, width, height, x, y, 2, h, [255, 255, 255])
  fillRect(data, width, height, x, y + h - 2, w, 2, [64, 64, 64])
  fillRect(data, width, height, x + w - 2, y, 2, h, [64, 64, 64])
  fillRect(data, width, height, x + 2, y + h - 4, w - 4, 2, FACE_DARK)
  fillRect(data, width, height, x + w - 4, y + 2, 2, h - 4, FACE_DARK)
}

/** Old-desktop window with navy title bar, title text and X button. */
export function drawRetroWindow(data, width, height, x, y, w, h, title = 'UNTITLED', opts = {}) {
  drawBevelPanel(data, width, height, x, y, w, h, opts.face ?? FACE)
  const titleH = Math.max(14, Math.min(26, Math.floor(h * 0.14)))
  fillRect(data, width, height, x + 3, y + 3, w - 6, titleH, opts.titleColor ?? NAVY)
  const scale = titleH >= 20 ? 2 : 1
  drawText(data, width, height, String(title).toUpperCase().slice(0, 24),
    x + 8, y + 3 + Math.floor((titleH - 5 * scale) / 2), scale, [255, 255, 255])
  const bx = x + w - 3 - titleH
  drawBevelPanel(data, width, height, bx, y + 4, titleH - 2, titleH - 2)
  drawText(data, width, height, 'X', bx + Math.floor(titleH / 2) - 3, y + 4 + Math.floor((titleH - 7) / 2), 1, [0, 0, 0])
  return { titleH, bodyY: y + 3 + titleH, bodyH: h - 6 - titleH }
}

/** Bottom taskbar with a start button and clock text. */
export function drawTaskbar(data, width, height, opts = {}) {
  const barH = opts.barH ?? 40
  const y = height - barH
  fillRect(data, width, height, 0, y, width, barH, FACE)
  fillRect(data, width, height, 0, y, width, 2, [255, 255, 255])
  drawBevelPanel(data, width, height, 6, y + 5, 96, barH - 10)
  drawText(data, width, height, opts.startLabel ?? 'START?', 16, y + Math.floor(barH / 2) - 5, 2, [0, 0, 0])
  drawText(data, width, height, opts.clock ?? '12:00', width - 76, y + Math.floor(barH / 2) - 5, 2, [0, 0, 0])
  return { y, barH }
}

/**
 * One self-drawn retro icon as RGBA (size x size). Kinds are generic
 * desktop debris; every pixel is procedural rects.
 */
export function generateRetroIcon(kind, size = 40, seed = 1) {
  const s = Math.max(8, Math.floor(size))
  const data = new Uint8ClampedArray(s * s * 4)
  const rng = seededRng(seed)
  const R = (x, y, w, h, c) => fillRect(data, s, s, x * s, y * s, Math.max(1, w * s), Math.max(1, h * s), c)
  switch (kind) {
    case 'folder':
      R(0.05, 0.22, 0.45, 0.14, [240, 210, 90]); R(0.05, 0.32, 0.9, 0.55, [255, 225, 110])
      R(0.05, 0.32, 0.9, 0.08, [255, 240, 170]); break
    case 'floppy':
      R(0.1, 0.05, 0.8, 0.9, [40, 60, 160]); R(0.25, 0.08, 0.5, 0.32, [210, 210, 220])
      R(0.55, 0.12, 0.14, 0.24, [40, 40, 60]); R(0.2, 0.55, 0.6, 0.36, [240, 240, 235])
      R(0.26, 0.64, 0.48, 0.05, [200, 60, 60]); break
    case 'window':
      drawRetroWindow(data, s, s, 1, 1, s - 2, s - 2, 'WIN'); break
    case 'dialog':
      drawBevelPanel(data, s, s, 1, Math.floor(s * 0.18), s - 2, Math.floor(s * 0.64))
      R(0.08, 0.24, 0.84, 0.14, NAVY)
      drawText(data, s, s, 'OK?', Math.floor(s * 0.3), Math.floor(s * 0.52), Math.max(1, Math.floor(s / 22)), [0, 0, 0])
      break
    case 'card': {
      R(0.16, 0.04, 0.68, 0.92, [250, 250, 248])
      const red = rng() > 0.5
      const c = red ? [205, 30, 45] : [25, 25, 35]
      R(0.42, 0.38, 0.16, 0.16, c); R(0.34, 0.46, 0.32, 0.16, c); R(0.46, 0.6, 0.08, 0.16, c)
      drawText(data, s, s, red ? 'A' : 'K', Math.floor(s * 0.22), Math.floor(s * 0.1), Math.max(1, Math.floor(s / 20)), c)
      break
    }
    case 'smiley':
      R(0.14, 0.14, 0.72, 0.72, [255, 215, 40])
      R(0.3, 0.34, 0.1, 0.14, [20, 20, 20]); R(0.6, 0.34, 0.1, 0.14, [20, 20, 20])
      R(0.3, 0.62, 0.4, 0.07, [20, 20, 20]); R(0.26, 0.55, 0.07, 0.12, [20, 20, 20]); R(0.67, 0.55, 0.07, 0.12, [20, 20, 20])
      break
    case 'cursor':
      for (let i = 0; i < 10; i += 1) R(0.24, 0.08 + i * 0.085, 0.1 + i * 0.045, 0.085, [250, 250, 250])
      R(0.24, 0.08, 0.05, 0.8, [20, 20, 20]); break
    case 'drive':
      drawBevelPanel(data, s, s, Math.floor(s * 0.06), Math.floor(s * 0.3), Math.floor(s * 0.88), Math.floor(s * 0.4))
      R(0.16, 0.46, 0.5, 0.06, [70, 70, 70]); R(0.78, 0.46, 0.08, 0.08, [40, 200, 80]); break
    case 'note':
      R(0.12, 0.06, 0.76, 0.88, [255, 252, 210])
      for (let i = 0; i < 4; i += 1) R(0.22, 0.24 + i * 0.16, 0.56 - (i % 2) * 0.18, 0.045, [120, 120, 140])
      break
    case 'trash':
      R(0.24, 0.2, 0.52, 0.1, [170, 175, 185]); R(0.3, 0.3, 0.4, 0.6, [205, 210, 218])
      R(0.42, 0.38, 0.05, 0.44, [150, 155, 165]); R(0.56, 0.38, 0.05, 0.44, [150, 155, 165]); break
    default:
      drawBevelPanel(data, s, s, 1, 1, s - 2, s - 2)
      drawText(data, s, s, '?', Math.floor(s * 0.4), Math.floor(s * 0.36), Math.max(1, Math.floor(s / 14)), [0, 0, 0])
  }
  return { kind, size: s, data }
}

/**
 * Plan collage tiles over a silhouette mask: a tile is placed when the
 * mask coverage of its cell passes the threshold. Kinds rotate
 * deterministically; returns tile list + measured coverage.
 */
export function planCollageTiles(mask, width, height, opts = {}) {
  const tile = Math.max(8, Math.floor(opts.tile ?? 36))
  const threshold = opts.threshold ?? 0.35
  const kinds = opts.kinds?.length ? opts.kinds : RETRO_UI_COLLAGE_DEFAULTS.kinds
  const rng = seededRng(opts.seed ?? 5)
  const tiles = []
  let maskPx = 0
  for (let i = 0; i < width * height; i += 1) if (mask[i] > 128) maskPx += 1
  let coveredPx = 0
  for (let y = 0; y < height; y += tile) {
    for (let x = 0; x < width; x += tile) {
      let inside = 0; let total = 0
      for (let yy = y; yy < Math.min(height, y + tile); yy += 2) {
        for (let xx = x; xx < Math.min(width, x + tile); xx += 2) {
          total += 1
          if (mask[yy * width + xx] > 128) inside += 1
        }
      }
      if (total && inside / total >= threshold) {
        tiles.push({ x, y, size: tile, kind: kinds[Math.floor(rng() * kinds.length)], seed: Math.floor(rng() * 1e9) })
        coveredPx += inside * 4
      }
    }
  }
  return { tiles, tile, coverage: maskPx ? Math.min(1, coveredPx / maskPx) : 0, maskPx }
}

/**
 * Rasterize the collage: teal desktop, icons tiled inside the mask with
 * optional per-tile jitter (dance), taskbar on request. Icons are cached
 * per kind+size within the call. Returns {width,height,data,tileCount,coverage}.
 */
export function renderCollageFrame(mask, opts = {}) {
  const width = opts.width ?? 720
  const height = opts.height ?? 1280
  const data = new Uint8ClampedArray(width * height * 4)
  fillFrame(data, opts.background ?? TEAL)
  const plan = planCollageTiles(mask, width, height, opts)
  const rng = seededRng((opts.seed ?? 5) + 999)
  const jitter = opts.jitterPx ?? 0
  const cache = new Map()
  for (const t of plan.tiles) {
    const key = t.kind + ':' + t.size
    if (!cache.has(key)) cache.set(key, generateRetroIcon(t.kind, t.size, t.seed))
    const icon = cache.get(key)
    const ox = t.x + (jitter ? Math.round((rng() - 0.5) * 2 * jitter) : 0)
    const oy = t.y + (jitter ? Math.round((rng() - 0.5) * 2 * jitter) : 0)
    for (let y = 0; y < t.size; y += 1) {
      const py = oy + y
      if (py < 0 || py >= height) continue
      for (let x = 0; x < t.size; x += 1) {
        const px = ox + x
        if (px < 0 || px >= width) continue
        const si = (y * t.size + x) * 4
        if (icon.data[si + 3] === 0) continue
        const di = (py * width + px) * 4
        data[di] = icon.data[si]; data[di + 1] = icon.data[si + 1]
        data[di + 2] = icon.data[si + 2]; data[di + 3] = 255
      }
    }
  }
  if (opts.taskbar) drawTaskbar(data, width, height, opts.taskbar === true ? {} : opts.taskbar)
  return { width, height, data, tileCount: plan.tiles.length, coverage: plan.coverage }
}
