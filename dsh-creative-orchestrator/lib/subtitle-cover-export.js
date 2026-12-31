/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Chinese SDH subtitle readability/safety/ASS karaoke monotonicity
 *   gates, thumbnail/first-frame legibility & platform UI safe-zone checks, and public
 *   multi-platform export specification validation aligned to -14 LUFS / -1 dBTP.
 * - Note: Platform export specs reflect general public parameters as of 2026-12-29; always
 *   confirm against each platform's latest official specifications before final delivery.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const SDH_DEFAULTS = Object.freeze({
  maxCharsPerLine: 16,
  maxLines: 2,
  maxCps: 9,
  minDurationSec: 0.8,
  maxDurationSec: 7.0,
  minBottomSafePx1080: 170,
})

export const COVER_DEFAULTS = Object.freeze({
  minSubjectRatio: 0.25,
  maxTitleChars: 14,
  minTitleFontPx: 48,
  minThreeColorCoverage: 0.9,
  minContrastRatio: 4.5,
  safeTopPx: 120,
  safeBottomPx: 220,
  safeRightPx: 120,
})

export const TARGET_AUDIO_LUFS = -14
export const TARGET_TRUE_PEAK_DBTP = -1

export const PLATFORM_EXPORT_SPECS = Object.freeze({
  douyin: Object.freeze({
    id: 'douyin',
    label: '抖音',
    aspectRatios: Object.freeze(['9:16', '16:9']),
    resolutions: Object.freeze(['1080x1920', '1920x1080']),
    fps: Object.freeze([24, 30, 60]),
    codec: 'h264',
    bitrateRangeMbps: Object.freeze([8, 25]),
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    subtitleBurnIn: true,
    note: '竖屏优先，右侧互动栏与底部文案区需避让。',
  }),
  bilibili: Object.freeze({
    id: 'bilibili',
    label: 'B站',
    aspectRatios: Object.freeze(['16:9', '9:16', '4:3']),
    resolutions: Object.freeze(['1920x1080', '2560x1440', '3840x2160']),
    fps: Object.freeze([24, 30, 60]),
    codec: 'h264/hevc',
    bitrateRangeMbps: Object.freeze([6, 40]),
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    subtitleBurnIn: false,
    note: '支持外挂 CC 字幕与高码率横屏成片。',
  }),
  youtube: Object.freeze({
    id: 'youtube',
    label: 'YouTube',
    aspectRatios: Object.freeze(['16:9', '9:16']),
    resolutions: Object.freeze(['1920x1080', '2560x1440', '3840x2160']),
    fps: Object.freeze([24, 25, 30, 50, 60]),
    codec: 'h264/av1',
    bitrateRangeMbps: Object.freeze([8, 45]),
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    subtitleBurnIn: false,
    note: '推荐 16:9 原生分辨率上传并保留软字幕轨。',
  }),
  x: Object.freeze({
    id: 'x',
    label: 'X',
    aspectRatios: Object.freeze(['16:9', '1:1', '9:16']),
    resolutions: Object.freeze(['1280x720', '1920x1080', '1080x1080', '1080x1920']),
    fps: Object.freeze([24, 30, 60]),
    codec: 'h264',
    bitrateRangeMbps: Object.freeze([5, 25]),
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    subtitleBurnIn: true,
    note: '建议开场首帧带清晰视觉锚点与高对比字幕。',
  }),
})

export function sanitizeExportParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function bracketsBalanced(text) {
  const pairs = { '【': '】', '[': ']', '(': ')' }
  const closers = new Set(Object.values(pairs))
  const stack = []
  for (const ch of String(text ?? '')) {
    if (pairs[ch]) stack.push(pairs[ch])
    else if (closers.has(ch)) {
      if (stack.pop() !== ch) return false
    }
  }
  return stack.length === 0
}

function validateAssKaraoke(assTokens, durationSec, violations, label) {
  if (!Array.isArray(assTokens) || assTokens.length === 0) return
  let totalCs = 0
  for (let i = 0; i < assTokens.length; i++) {
    const tk = assTokens[i]
    const cs = Number(tk?.cs ?? tk?.k ?? tk?.kf)
    if (!Number.isFinite(cs) || cs < 0) {
      violations.push(`${label}: ASS karaoke token[${i}] has negative/invalid duration (${tk?.cs ?? tk?.k ?? tk?.kf})`)
      continue
    }
    totalCs += cs
  }
  if (Number.isFinite(durationSec) && durationSec > 0 && totalCs / 100 > durationSec + 0.05) {
    violations.push(`${label}: ASS karaoke cumulative duration ${(totalCs / 100).toFixed(2)}s exceeds cue duration ${durationSec}s`)
  }
}

export function validateChineseSdhSubtitle(entryOrList, opts = {}) {
  const cfg = { ...SDH_DEFAULTS, ...(opts || {}) }
  const entries = Array.isArray(entryOrList) ? entryOrList : [entryOrList]
  const violations = []
  let alignedCount = 0
  let totalWordCount = 0
  let hasAlignmentData = false

  entries.forEach((entry, idx) => {
    const label = `cue[${idx}]`
    if (!entry || typeof entry !== 'object') {
      violations.push(`${label}: invalid subtitle cue object`)
      return
    }
    const text = String(entry.text ?? '')
    const lines = text.split('\n')
    if (lines.length > cfg.maxLines) {
      violations.push(`${label}: line count ${lines.length} exceeds max ${cfg.maxLines}`)
    }
    lines.forEach((ln, li) => {
      const len = ln.trim().length
      if (len > cfg.maxCharsPerLine) {
        violations.push(`${label}.line[${li}]: length ${len} exceeds maxCharsPerLine ${cfg.maxCharsPerLine}`)
      }
    })
    if (!bracketsBalanced(text)) {
      violations.push(`${label}: unbalanced speaker/SFX brackets`)
    }

    const startSec = Number(entry.startSec)
    const endSec = Number(entry.endSec)
    const durationSec = Number.isFinite(startSec) && Number.isFinite(endSec) ? endSec - startSec : NaN
    if (!Number.isFinite(durationSec) || durationSec < cfg.minDurationSec || durationSec > cfg.maxDurationSec) {
      violations.push(`${label}: duration ${Number.isFinite(durationSec) ? durationSec.toFixed(2) : 'NaN'}s out of [${cfg.minDurationSec}, ${cfg.maxDurationSec}]s`)
    } else {
      const charCount = text.replace(/\s+/g, '').length
      const cps = charCount / durationSec
      if (cps > cfg.maxCps) {
        violations.push(`${label}: CPS ${cps.toFixed(2)} exceeds max ${cfg.maxCps}`)
      }
    }

    if (entry.bottomSafePx1080 !== undefined && Number(entry.bottomSafePx1080) < cfg.minBottomSafePx1080) {
      violations.push(`${label}: bottomSafePx1080 ${entry.bottomSafePx1080} < ${cfg.minBottomSafePx1080}`)
    }

    if (Array.isArray(entry.wordAlignments) && entry.wordAlignments.length > 0) {
      hasAlignmentData = true
      totalWordCount += entry.wordAlignments.length
      alignedCount += entry.wordAlignments.filter((w) => Number.isFinite(w?.startSec) && Number.isFinite(w?.endSec)).length
    }

    validateAssKaraoke(entry.assKaraokeTokens, durationSec, violations, label)
  })

  const alignmentStatus = hasAlignmentData ? 'evaluated' : 'not_evaluated'
  const alignmentCoverage = hasAlignmentData && totalWordCount > 0
    ? Number((alignedCount / totalWordCount).toFixed(4))
    : null

  return {
    ok: violations.length === 0,
    violations,
    cueCount: entries.length,
    alignmentStatus,
    alignmentCoverage,
  }
}

export function validateCoverAndFirstFrame(spec = {}, opts = {}) {
  const cfg = { ...COVER_DEFAULTS, ...(opts || {}) }
  const violations = []
  const s = spec && typeof spec === 'object' ? spec : {}

  const subjectRatio = Number(s.subjectRatio)
  if (!Number.isFinite(subjectRatio) || subjectRatio < cfg.minSubjectRatio || subjectRatio > 0.95) {
    violations.push(`subjectRatio ${s.subjectRatio} out of [${cfg.minSubjectRatio}, 0.95]`)
  }
  const titleText = String(s.title ?? '').trim()
  if (!titleText || titleText.length > cfg.maxTitleChars) {
    violations.push(`title length ${titleText.length} must be within 1..${cfg.maxTitleChars}`)
  }
  const titleFontPx = Number(s.titleFontPx)
  if (!Number.isFinite(titleFontPx) || titleFontPx < cfg.minTitleFontPx) {
    violations.push(`titleFontPx ${s.titleFontPx} < min ${cfg.minTitleFontPx}`)
  }
  const threeColor = Number(s.threeColorCoverage)
  if (!Number.isFinite(threeColor) || threeColor < cfg.minThreeColorCoverage) {
    violations.push(`threeColorCoverage ${s.threeColorCoverage} < min ${cfg.minThreeColorCoverage}`)
  }
  const contrast = Number(s.contrastRatio)
  if (!Number.isFinite(contrast) || contrast < cfg.minContrastRatio) {
    violations.push(`contrastRatio ${s.contrastRatio} < min ${cfg.minContrastRatio}`)
  }
  if (s.keywordCutTestPassed !== true) {
    violations.push('keywordCutTestPassed must be true')
  }

  const safe = s.safeZones || {}
  if (Number(safe.topPx) < cfg.safeTopPx) violations.push(`safeZones.topPx ${safe.topPx} < ${cfg.safeTopPx}`)
  if (Number(safe.bottomPx) < cfg.safeBottomPx) violations.push(`safeZones.bottomPx ${safe.bottomPx} < ${cfg.safeBottomPx}`)
  if (Number(safe.rightPx) < cfg.safeRightPx) violations.push(`safeZones.rightPx ${safe.rightPx} < ${cfg.safeRightPx}`)

  const firstFrameCov = Number(s.firstFrameCoverageRatio)
  const firstFrameCoverageHint = Number.isFinite(firstFrameCov)
    ? (firstFrameCov >= 0.65 ? 'ok-stage-filled' : 'sparse-first-frame')
    : 'not_evaluated'

  return {
    ok: violations.length === 0,
    violations,
    firstFrameCoverageHint,
  }
}

export function validateExportPlan(plan = {}) {
  const violations = []
  if (!plan || typeof plan !== 'object') {
    return { ok: false, violations: ['export plan must be an object'] }
  }
  const platformId = sanitizeExportParam(plan.platform || '', 32).toLowerCase()
  const spec = Object.prototype.hasOwnProperty.call(PLATFORM_EXPORT_SPECS, platformId)
    ? PLATFORM_EXPORT_SPECS[platformId]
    : null
  if (!spec) {
    return { ok: false, violations: [`unknown platform "${platformId}"`] }
  }
  if (!spec.resolutions.includes(String(plan.resolution || ''))) {
    violations.push(`resolution "${sanitizeExportParam(plan.resolution, 24)}" not supported for ${platformId} (${spec.resolutions.join(', ')})`)
  }
  const fps = Number(plan.fps)
  if (!spec.fps.includes(fps)) {
    violations.push(`fps ${plan.fps} not supported for ${platformId} (${spec.fps.join(', ')})`)
  }
  const [minBr, maxBr] = spec.bitrateRangeMbps
  const bitrate = Number(plan.bitrateMbps)
  if (!Number.isFinite(bitrate) || bitrate < minBr || bitrate > maxBr) {
    violations.push(`bitrateMbps ${plan.bitrateMbps} out of [${minBr}, ${maxBr}] for ${platformId}`)
  }
  const lufs = Number(plan.audioLufs)
  if (!Number.isFinite(lufs) || Math.abs(lufs - TARGET_AUDIO_LUFS) > 1.0) {
    violations.push(`audioLufs ${plan.audioLufs} misaligned with target ${TARGET_AUDIO_LUFS} LUFS (±1.0)`)
  }
  const tp = Number(plan.truePeakDbtp)
  if (!Number.isFinite(tp) || tp > TARGET_TRUE_PEAK_DBTP) {
    violations.push(`truePeakDbtp ${plan.truePeakDbtp} exceeds target ${TARGET_TRUE_PEAK_DBTP} dBTP`)
  }
  return {
    ok: violations.length === 0,
    violations,
    platform: spec.id,
    subtitleBurnIn: spec.subtitleBurnIn,
  }
}
