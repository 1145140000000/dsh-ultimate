/**
 * Phase 8 Fusion Module (`segment-cache-and-review.js`).
 *
 * Clean, zero-dependency implementation fusing ideas from:
 * - givemotion/givemotion (MIT): 1-2s segment fingerprint cache (edit one part, re-render one part).
 * - lampo-vr/lampo & itsloukman/telestrator (MIT): frame-exact mm:ss:ff review notes with optional DOM/source hints.
 * - Motionsites-AI/claude-skill: precision design-taste spec rules ONLY (no ads, no sponsor blocks, no UTM links):
 *   3-word mood, 1 signature moment, exact hex/timing values (ban vague phrases), no white-flash root bg, no emoji icons.
 */

import { createHash, randomUUID } from 'node:crypto'

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']'
  const keys = Object.keys(value).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}'
}

/**
 * Computes a deterministic SHA-256 fingerprint for a render segment.
 */
export function computeSegmentFingerprint(segmentSpec = {}) {
  const canonical = stableStringify({
    id: segmentSpec.id ?? '',
    startSec: Number(segmentSpec.startSec ?? 0),
    durationSec: Number(segmentSpec.durationSec ?? 0),
    fps: Number(segmentSpec.fps ?? 30),
    html: segmentSpec.html ?? '',
    css: segmentSpec.css ?? '',
    assets: Array.isArray(segmentSpec.assets) ? segmentSpec.assets : [],
    props: segmentSpec.props ?? {},
  })
  return createHash('sha256').update(canonical).digest('hex').slice(0, 16)
}

/**
 * Compares current segments against previous fingerprint map so only changed segments re-render.
 */
export function diffSegmentRenderPlan(segments = [], previousFingerprints = {}) {
  const prev = previousFingerprints && typeof previousFingerprints === 'object' ? previousFingerprints : {}
  const reusable = []
  const dirty = []
  const nextFingerprints = {}

  for (const seg of Array.isArray(segments) ? segments : []) {
    const id = String(seg?.id || '').trim()
    if (!id) continue
    const fp = computeSegmentFingerprint(seg)
    nextFingerprints[id] = fp
    if (prev[id] === fp) reusable.push({ id, fingerprint: fp })
    else dirty.push({ id, fingerprint: fp, previousFingerprint: prev[id] || null })
  }

  const total = reusable.length + dirty.length
  return {
    total,
    reusableCount: reusable.length,
    dirtyCount: dirty.length,
    savedRatio: total > 0 ? Number((reusable.length / total).toFixed(4)) : 0,
    reusable,
    dirty,
    nextFingerprints,
  }
}

export function formatTimecodeMmSsFf(frame = 0, fps = 30) {
  const safeFps = Math.max(1, Math.round(Number(fps) || 30))
  const safeFrame = Math.max(0, Math.round(Number(frame) || 0))
  const ff = safeFrame % safeFps
  const totalSec = Math.floor(safeFrame / safeFps)
  const ss = totalSec % 60
  const mm = Math.floor(totalSec / 60)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(mm)}:${pad(ss)}:${pad(ff)}`
}

export function createFrameReviewNote({
  frame = 0,
  fps = 30,
  x = null,
  y = null,
  elementSelector = '',
  sourceHint = '',
  severity = 'normal',
  comment = '',
  author = 'user',
} = {}) {
  const text = String(comment || '').trim()
  if (!text) return { ok: false, error: 'comment must be non-empty' }
  const allowedSeverity = new Set(['low', 'normal', 'high', 'blocker'])
  const sev = allowedSeverity.has(severity) ? severity : 'normal'
  const safeFrame = Math.max(0, Math.round(Number(frame) || 0))
  const safeFps = Math.max(1, Math.round(Number(fps) || 30))
  return {
    ok: true,
    note: {
      id: randomUUID(),
      frame: safeFrame,
      fps: safeFps,
      timecode: formatTimecodeMmSsFf(safeFrame, safeFps),
      point: (Number.isFinite(Number(x)) && Number.isFinite(Number(y))) ? { x: Number(x), y: Number(y) } : null,
      elementSelector: String(elementSelector || '').trim() || null,
      sourceHint: String(sourceHint || '').trim() || null,
      severity: sev,
      comment: text,
      author: author === 'agent' ? 'agent' : 'user',
      status: 'open',
    },
  }
}

export function summarizeReviewNotes(notes = []) {
  const list = Array.isArray(notes) ? notes : []
  const open = list.filter(n => n?.status !== 'resolved')
  return {
    total: list.length,
    openCount: open.length,
    blockerCount: open.filter(n => n?.severity === 'blocker').length,
    earliestFrame: open.length ? Math.min(...open.map(n => Number(n.frame || 0))) : null,
  }
}

export const MOTION_TASTE_SPEC_RULES = Object.freeze([
  Object.freeze({ id: 'three-word-mood', label: '用 3 个词锁定情绪基调（例如：冷静、克制、夜间感）' }),
  Object.freeze({ id: 'one-signature', label: '明确 1 个核心视觉记忆点（克制做减法）' }),
  Object.freeze({ id: 'exact-tokens', label: '禁止模糊形容词（nice gradient / smooth animation），必须写实值 hex / px / ms / cubic-bezier' }),
  Object.freeze({ id: 'no-white-flash', label: '首条 CSS 规则在 html, body 设置背景色，防止渲染首帧白闪' }),
  Object.freeze({ id: 'inline-svg-icons', label: '禁止用 emoji 充当 UI 图标，统一使用内联 SVG' }),
  Object.freeze({ id: 'no-placeholders', label: '禁止 lorem ipsum / 占位符文字进入最终渲染画面' }),
  Object.freeze({ id: 'one-shot-qa', label: '交付前执行 1 轮截图 + 清单自检，避免无止境盲目循环' }),
])

const VAGUE_PHRASE_RE = /\b(nice gradient|smooth animation|cool effect|modern look|lorem ipsum)\b|好看渐变|丝滑一点|高级一点|占位文字/gi
const EMOJI_ICON_RE = /[\u{1F300}-\u{1FAFF}]/u

/**
 * Validates a design/motion spec or HTML snippet against precision taste rules
 * fused from Motionsites-AI/claude-skill (zero ads/sponsor content).
 */
export function validatePrecisionDesignSpec({
  moodWords = [],
  signature = '',
  specText = '',
  cssText = '',
  uiCopy = '',
} = {}) {
  const issues = []
  const words = Array.isArray(moodWords) ? moodWords.filter(w => String(w || '').trim()) : []
  if (words.length !== 3) issues.push('mood-should-be-exactly-3-words')
  if (!String(signature || '').trim()) issues.push('missing-signature-moment')

  const vagueMatches = String(specText || '').match(VAGUE_PHRASE_RE)
  if (vagueMatches && vagueMatches.length > 0) {
    issues.push(`vague-spec-terms:${[...new Set(vagueMatches.map(s => s.toLowerCase()))].join(',')}`)
  }

  const trimmedCss = String(cssText || '').trim()
  if (trimmedCss) {
    const hasRootBgFirst = /^(?:html\s*,\s*body|body\s*,\s*html|html|body)\s*\{[^}]*background(?:-color)?\s*:/i.test(trimmedCss)
    if (!hasRootBgFirst) issues.push('first-css-rule-missing-root-background')
  }

  if (EMOJI_ICON_RE.test(String(uiCopy || ''))) {
    issues.push('emoji-used-in-ui-copy-prefer-inline-svg')
  }

  return {
    ok: issues.length === 0,
    issueCount: issues.length,
    issues,
    rules: MOTION_TASTE_SPEC_RULES,
  }
}
