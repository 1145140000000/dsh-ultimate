const MAX_INPUT_CHARS = 2 * 1024 * 1024
const MAX_CUES = 20000
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const validTime = value => Number.isFinite(value) && value >= 0 && value <= 86400

function parseTimestamp(value) {
  const match = String(value).trim().match(/^(?:(\d{2,}):)?([0-5]?\d):([0-5]\d)[,.](\d{1,3})$/)
  if (!match) throw new Error(`invalid subtitle timestamp: ${value}`)
  const hours = Number(match[1] || 0), minutes = Number(match[2]), seconds = Number(match[3]), millis = Number(match[4].padEnd(3, '0'))
  const result = hours * 3600 + minutes * 60 + seconds + millis / 1000
  if (!validTime(result)) throw new Error('subtitle timestamp exceeds 24 hours')
  return result
}
function formatTimestamp(sec, separator = ',') {
  const ms = Math.round(sec * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), milli = ms % 1000
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${separator}${String(milli).padStart(3, '0')}`
}
function normalizeCue(cue, index) {
  const startSec = Number(cue.startSec), endSec = Number(cue.endSec)
  if (!validTime(startSec) || !validTime(endSec) || endSec <= startSec) throw new RangeError(`invalid cue range at index ${index}`)
  const text = String(cue.text ?? '').replace(/\r/g, '').slice(0, 5000)
  if (!text.trim()) throw new TypeError(`empty subtitle cue at index ${index}`)
  return { id: String(cue.id || `cue-${index + 1}`).slice(0, 80), startSec, endSec, text, settings: cue.settings && typeof cue.settings === 'object' ? { ...cue.settings } : {} }
}

export function parseSubtitles(input, { format = 'auto' } = {}) {
  if (typeof input !== 'string' || input.length > MAX_INPUT_CHARS) throw new TypeError('subtitle input must be text under 2 MiB')
  const detected = format === 'auto' ? (/^\s*WEBVTT/m.test(input) ? 'vtt' : 'srt') : format
  if (!['srt', 'vtt'].includes(detected)) throw new TypeError('format must be srt, vtt, or auto')
  const body = input.replace(/^\uFEFF/, '').replace(/\r/g, '').replace(/^WEBVTT[^\n]*\n+/i, '')
  const blocks = body.split(/\n\s*\n/).map(block => block.trim()).filter(Boolean)
  if (blocks.length > MAX_CUES) throw new RangeError(`subtitle cue count exceeds ${MAX_CUES}`)
  const cues = []
  for (const block of blocks) {
    const lines = block.split('\n')
    const timingIndex = lines.findIndex(line => line.includes('-->'))
    if (timingIndex < 0) continue
    const timing = lines[timingIndex].match(/^\s*(\S+)\s+-->\s+(\S+)(?:\s+(.*))?$/)
    if (!timing) throw new Error(`invalid timing line: ${lines[timingIndex]}`)
    cues.push(normalizeCue({ id: lines.slice(0, timingIndex).join(' ').trim() || `cue-${cues.length + 1}`, startSec: parseTimestamp(timing[1]), endSec: parseTimestamp(timing[2]), text: lines.slice(timingIndex + 1).join('\n'), settings: { raw: timing[3] || '' } }, cues.length))
  }
  const sorted = [...cues].sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec)
  return { ok: true, format: detected, cueCount: cues.length, cues: sorted, validation: validateSubtitles(sorted) }
}

export function validateSubtitles(cues, { durationSec = null, minGapSec = 0, maxLines = 2, maxCharsPerLine = 42, safeArea = { left: 0.05, right: 0.05, top: 0.05, bottom: 0.08 } } = {}) {
  const errors = [], warnings = []
  if (!Array.isArray(cues) || cues.length > MAX_CUES) return { ok: false, errors: ['cues must be an array with at most 20000 entries'], warnings: [] }
  let normalized = []
  try { normalized = cues.map(normalizeCue) } catch (error) { errors.push(error.message) }
  const sorted = [...normalized].sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec)
  const cueIds = new Set()
  for (const cue of sorted) { if (cueIds.has(cue.id)) errors.push(`duplicate cue id: ${cue.id}`); cueIds.add(cue.id) }
  for (let i = 0; i < sorted.length; i++) {
    const cue = sorted[i], lines = cue.text.split('\n')
    if (lines.length > maxLines) warnings.push(`${cue.id}: ${lines.length} lines exceeds recommended ${maxLines}`)
    for (const [index, line] of lines.entries()) if ([...line].length > maxCharsPerLine) warnings.push(`${cue.id}: line ${index + 1} exceeds ${maxCharsPerLine} characters`)
    if (durationSec !== null && cue.endSec > Number(durationSec)) errors.push(`${cue.id}: cue exceeds media duration`)
    if (i && cue.startSec < sorted[i - 1].endSec) warnings.push(`${cue.id}: overlaps previous cue ${sorted[i - 1].id}`)
    if (i && minGapSec > 0 && cue.startSec - sorted[i - 1].endSec < minGapSec && cue.startSec >= sorted[i - 1].endSec) warnings.push(`${cue.id}: gap below ${minGapSec}s`)
  }
  const area = safeArea || {}
  for (const [key, value] of Object.entries({ left: area.left ?? 0.05, right: area.right ?? 0.05, top: area.top ?? 0.05, bottom: area.bottom ?? 0.08 })) if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 0.4) errors.push(`safeArea.${key} must be within [0, 0.4]`)
  if ((Number(area.left ?? 0.05) + Number(area.right ?? 0.05)) >= 1) errors.push('safeArea horizontal margins must sum to less than 1')
  if ((Number(area.top ?? 0.05) + Number(area.bottom ?? 0.08)) >= 1) errors.push('safeArea vertical margins must sum to less than 1')
  return { ok: errors.length === 0, errors, warnings, cueCount: normalized.length, safeArea: { left: area.left ?? 0.05, right: area.right ?? 0.05, top: area.top ?? 0.05, bottom: area.bottom ?? 0.08 }, recommendedTextBox: { x: area.left ?? 0.05, y: 1 - (area.bottom ?? 0.08) - 0.12, width: 1 - (area.left ?? 0.05) - (area.right ?? 0.05), height: 0.12 } }
}

export function exportSubtitles(cues, { format = 'srt' } = {}) {
  if (!['srt', 'vtt'].includes(format)) throw new TypeError('format must be srt or vtt')
  const rows = cues.map(normalizeCue).sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec)
  const blocks = rows.map((cue, index) => `${format === 'srt' ? `${index + 1}\n` : ''}${formatTimestamp(cue.startSec, format === 'srt' ? ',' : '.') } --> ${formatTimestamp(cue.endSec, format === 'srt' ? ',' : '.') }\n${cue.text}`)
  return `${format === 'vtt' ? 'WEBVTT\n\n' : ''}${blocks.join('\n\n')}\n`
}

const SUBTITLE_STYLE_KEYS = new Set(['fontSize', 'marginV', 'marginL', 'marginR', 'outline', 'shadow', 'alignment', 'bold', 'italic', 'primaryColour', 'outlineColour', 'backColour'])
const ASS_COLOUR = /^&H[0-9A-F]{8}$/i

export function normalizeSubtitleBurnInStyle(style = {}) {
  if (!style || typeof style !== 'object' || Array.isArray(style)) throw new TypeError('subtitle style must be an object')
  for (const key of Object.keys(style)) if (!SUBTITLE_STYLE_KEYS.has(key)) throw new TypeError(`unsupported subtitle style field: ${key}`)
  const integer = (key, fallback, min, max) => {
    const value = style[key] === undefined ? fallback : Number(style[key])
    if (!Number.isFinite(value)) throw new TypeError(`style.${key} must be a finite number`)
    return Math.round(clamp(value, min, max))
  }
  const bool = key => {
    const value = style[key] === undefined ? false : style[key]
    if (typeof value !== 'boolean') throw new TypeError(`style.${key} must be boolean`)
    return value
  }
  const colour = (key, fallback) => {
    const value = style[key] === undefined ? fallback : style[key]
    if (typeof value !== 'string' || !ASS_COLOUR.test(value)) throw new TypeError(`style.${key} must be an ASS colour such as &H00FFFFFF`)
    return value.toUpperCase()
  }
  return {
    fontSize: integer('fontSize', 42, 12, 96),
    marginV: integer('marginV', 72, 0, 500),
    marginL: integer('marginL', 48, 0, 1000),
    marginR: integer('marginR', 48, 0, 1000),
    outline: integer('outline', 2, 0, 8),
    shadow: integer('shadow', 0, 0, 8),
    alignment: integer('alignment', 2, 1, 9),
    bold: bool('bold'),
    italic: bool('italic'),
    primaryColour: colour('primaryColour', '&H00FFFFFF'),
    outlineColour: colour('outlineColour', '&H00000000'),
    backColour: colour('backColour', '&H80000000'),
  }
}

export function compileSubtitleForceStyle(input = {}) {
  const style = normalizeSubtitleBurnInStyle(input)
  return [
    `FontSize=${style.fontSize}`, `MarginV=${style.marginV}`, `MarginL=${style.marginL}`, `MarginR=${style.marginR}`,
    `Outline=${style.outline}`, `Shadow=${style.shadow}`, `Alignment=${style.alignment}`,
    `Bold=${style.bold ? -1 : 0}`, `Italic=${style.italic ? -1 : 0}`,
    `PrimaryColour=${style.primaryColour}`, `OutlineColour=${style.outlineColour}`, `BackColour=${style.backColour}`,
  ].join(',')
}

function quoteSubtitleFilterValue(value) {
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/:/g, '\\:')}'`
}

export function buildSubtitleBurnInPlan({ filePath, outputPath, subtitlePath, style = {} } = {}) {
  if (![filePath, outputPath, subtitlePath].every(value => typeof value === 'string' && value.trim())) throw new TypeError('input, output and subtitle paths are required')
  const normalizedStyle = normalizeSubtitleBurnInStyle(style)
  const safeName = String(subtitlePath).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")
  return { ok: true, status: 'plan-only-not-executed', input: filePath, output: outputPath, subtitle: subtitlePath, style: normalizedStyle, filter: `subtitles=filename='${safeName}':force_style=${quoteSubtitleFilterValue(compileSubtitleForceStyle(normalizedStyle))}`, note: 'This is a filter plan only; execution must still pass media-root and side-effect approval checks.' }
}
