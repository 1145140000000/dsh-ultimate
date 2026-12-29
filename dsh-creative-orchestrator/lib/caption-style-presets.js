/**
 * Word-Timed Caption Presets with Honest ASR Fallback (`caption-style-presets.js`).
 *
 * Inspired by:
 * - Gruver87/dup-presenter (MIT): 5 clean caption styles + explicit `estimated` status when ASR is missing.
 * - viral-video-animated-captions: WCAG AA contrast/reading-speed guardrails (<=200 WPM, <=3Hz flash).
 */

export const CAPTION_STYLE_PRESETS = Object.freeze({
  box: Object.freeze({ id: 'box', label: '整行卡片', fontSizePx: 44, textColor: '#F8FAFC', bgColor: 'rgba(12,16,24,0.82)', highlightColor: '#38BDF8', animation: 'none', marginV: 120 }),
  karaoke: Object.freeze({ id: 'karaoke', label: '逐词卡拉OK高亮', fontSizePx: 52, textColor: '#FFFFFF', bgColor: 'transparent', highlightColor: '#FACC15', animation: 'highlight-sweep', marginV: 180 }),
  bold: Object.freeze({ id: 'bold', label: '竖屏大字描边', fontSizePx: 64, textColor: '#FFFFFF', bgColor: 'transparent', highlightColor: '#38BDF8', strokeWidthPx: 4, strokeColor: '#000000', animation: 'word-pop', marginV: 280 }),
  minimal: Object.freeze({ id: 'minimal', label: '极简广电字幕条', fontSizePx: 36, textColor: '#E2E8F0', bgColor: 'rgba(15,23,42,0.55)', highlightColor: '#E2E8F0', animation: 'none', marginV: 72 }),
  highlight: Object.freeze({ id: 'highlight', label: '当前词胶囊高亮', fontSizePx: 56, textColor: '#FFFFFF', bgColor: 'transparent', highlightColor: '#22C55E', pillBgColor: '#1E3A8A', animation: 'word-pill', marginV: 240 }),
})

function splitTokens(text) {
  const raw = String(text || '').trim()
  if (!raw) return []
  // Split CJK characters cleanly or whitespace-delimited words
  if (/[\u4e00-\u9fff]/.test(raw) && !raw.includes(' ')) {
    return raw.match(/[\u4e00-\u9fff]|[a-zA-Z0-9]+|[^\s]/g) || []
  }
  return raw.split(/\s+/).filter(Boolean)
}

/**
 * Builds word-timed caption items. Never fakes ASR precision:
 * if `asrWordTimings` is missing, explicitly flags `timingSource: 'estimated'`.
 */
export function buildWordTimedCaptions({
  text = '',
  durationSec = 3,
  startSec = 0,
  preset = 'karaoke',
  asrWordTimings = null,
} = {}) {
  const style = (typeof preset === 'string' && Object.prototype.hasOwnProperty.call(CAPTION_STYLE_PRESETS, preset)) ? CAPTION_STYLE_PRESETS[preset] : CAPTION_STYLE_PRESETS.karaoke
  const start = Math.max(0, Number(startSec) || 0)
  const duration = Math.max(0.2, Number(durationSec) || 3)
  const warnings = []

  if (Array.isArray(asrWordTimings) && asrWordTimings.length > 0) {
    const words = asrWordTimings
      .filter(w => w && String(w.word || '').trim())
      .map(w => ({
        word: String(w.word).trim(),
        startSec: Number(Number(w.startSec ?? w.start ?? 0).toFixed(3)),
        endSec: Number(Number(w.endSec ?? w.end ?? 0).toFixed(3)),
      }))
    const rate = words.length / duration
    if (rate > 3.3 && !/[\u4e00-\u9fff]/.test(words.map(w => w.word).join(''))) {
      warnings.push('reading-speed-above-200wpm')
    }
    return {
      ok: true,
      preset: style.id,
      style,
      timingSource: 'asr-exact',
      estimated: false,
      wordCount: words.length,
      warnings,
      words,
    }
  }

  const tokens = splitTokens(text)
  if (!tokens.length) {
    return { ok: false, error: 'text or asrWordTimings is required' }
  }
  const totalWeight = tokens.reduce((acc, tok) => acc + Math.max(1, tok.length), 0)
  let cursor = start
  const words = tokens.map(tok => {
    const share = (Math.max(1, tok.length) / totalWeight) * duration
    const item = {
      word: tok,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number((cursor + share).toFixed(3)),
    }
    cursor += share
    return item
  })

  warnings.push('word-timings-estimated-no-asr')
  return {
    ok: true,
    preset: style.id,
    style,
    timingSource: 'estimated',
    estimated: true,
    wordCount: words.length,
    warnings,
    words,
  }
}

/**
 * Round 3 — `behindSubject` typography layering helper.
 * Places oversized display typography behind an RGBA cutout subject and computes
 * an honest bounding-box occlusion estimate to pair with `auditCreativeContinuityAndReadability`.
 */
export function buildBehindSubjectTextLayer({
  text = '',
  textBox = { x: 160, y: 240, w: 1600, h: 360 },
  subjectBox = { x: 760, y: 120, w: 400, h: 860 },
  fontSizePx = 220,
  letterSpacingEm = -0.04,
  zIndexText = 10,
  zIndexSubject = 20,
  minVisibleRatio = 0.65,
} = {}) {
  const tx0 = Number(textBox.x) || 0
  const ty0 = Number(textBox.y) || 0
  const tx1 = tx0 + Math.max(0, Number(textBox.w) || 0)
  const ty1 = ty0 + Math.max(0, Number(textBox.h) || 0)
  const sx0 = Number(subjectBox.x) || 0
  const sy0 = Number(subjectBox.y) || 0
  const sx1 = sx0 + Math.max(0, Number(subjectBox.w) || 0)
  const sy1 = sy0 + Math.max(0, Number(subjectBox.h) || 0)

  const textArea = Math.max(1, (tx1 - tx0) * (ty1 - ty0))
  const ix = Math.max(0, Math.min(tx1, sx1) - Math.max(tx0, sx0))
  const iy = Math.max(0, Math.min(ty1, sy1) - Math.max(ty0, sy0))
  const occludedArea = ix * iy
  const occludedRatio = Number(Math.min(1, occludedArea / textArea).toFixed(4))
  const heroTextVisibleRatio = Number(Math.max(0, 1 - occludedRatio).toFixed(4))

  return {
    ok: heroTextVisibleRatio >= minVisibleRatio,
    mode: 'behindSubject',
    text: String(text || ''),
    layerOrder: { textZIndex: zIndexText, subjectZIndex: zIndexSubject },
    typography: {
      fontSizePx: Math.max(48, Number(fontSizePx) || 220),
      letterSpacing: `${letterSpacingEm}em`,
      whiteSpace: 'nowrap',
    },
    subjectShadowCss: 'drop-shadow(0 18px 28px rgba(0, 0, 0, 0.14))',
    metrics: {
      occludedRatio,
      heroTextVisibleRatio,
      minVisibleRatio,
    },
  }
}
