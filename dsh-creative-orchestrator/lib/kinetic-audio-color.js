/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Frame-based kinetic typography timing/anticipation gates,
 *   band-limited audio-reactive visual mapping with photosensitivity caps, and LUT/color
 *   space metadata validation (metadata-only, zero pixel processing).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, pixel buffers, or external process execution).
 * - Date: 2026-12-29
 */

export const AUDIO_BANDS = Object.freeze(['low', 'mid', 'high'])
export const AUDIO_TARGETS = Object.freeze(['scale', 'glow', 'shake'])
export const COLOR_SPACES = Object.freeze(['sRGB', 'Rec709', 'Rec2020', 'ACES'])

export const KINETIC_DEFAULTS = Object.freeze({
  minWordFrames: 6,
  maxOverlapFrames: 0,
  voiceAlignTolSec: 0.25,
  leadMinSec: 0.03,
  leadMaxSec: 0.1,
})

export const AUDIO_REACTIVE_DEFAULTS = Object.freeze({
  maxGain: 2.0,
  minSmoothing: 0.05,
  maxSmoothing: 0.98,
  maxClamp: 1.5,
  maxFlashHz: 3.0,
  maxDeltaLuma: 0.2,
})

const BAND_SET = new Set(AUDIO_BANDS)
const TARGET_SET = new Set(AUDIO_TARGETS)
const COLOR_SPACE_SET = new Set(COLOR_SPACES)
const COLOR_SPACE_RANK = Object.freeze({ ACES: 3, Rec2020: 2, Rec709: 1, sRGB: 1 })

export function sanitizeKineticParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// ---------------------------------------------------------------------------
// 1. Frame-based kinetic typography timing gate
// ---------------------------------------------------------------------------
export function validateKineticTypography(plan = {}, opts = {}) {
  const cfg = { ...KINETIC_DEFAULTS, ...(opts || {}) }
  const violations = []
  const p = plan && typeof plan === 'object' ? plan : {}
  const fps = Number(p.fps)
  if (!Number.isFinite(fps) || fps <= 0) {
    return { ok: false, violations: [`invalid fps: ${p.fps}`], totalFrames: 0, totalDurationSec: 0 }
  }
  const words = Array.isArray(p.words) ? p.words : []
  if (words.length === 0) {
    return { ok: false, violations: ['words array must not be empty'], totalFrames: 0, totalDurationSec: 0 }
  }

  let prevEnd = -Infinity
  let maxEndFrame = 0
  words.forEach((w, idx) => {
    const start = Number(w?.startFrame)
    const dur = Number(w?.durFrames)
    const label = `word[${idx}] "${sanitizeKineticParam(w?.text || '', 24)}"`
    if (!Number.isFinite(start) || start < 0) {
      violations.push(`${label}: invalid startFrame (${w?.startFrame})`)
      return
    }
    if (!Number.isFinite(dur) || dur < cfg.minWordFrames) {
      violations.push(`${label}: durFrames ${w?.durFrames} < minWordFrames ${cfg.minWordFrames}`)
    }
    if (idx > 0 && start < prevEnd - cfg.maxOverlapFrames) {
      violations.push(`${label}: frame overlap (${start} < ${prevEnd - cfg.maxOverlapFrames})`)
    }
    if (w?.exitFrames !== undefined) {
      const exitF = Number(w.exitFrames)
      if (!Number.isFinite(exitF) || exitF < 0) {
        violations.push(`${label}: invalid exitFrames (${w.exitFrames})`)
      } else if (Number.isFinite(dur) && exitF > dur / 2) {
        violations.push(`${label}: exitFrames ${exitF} exceeds half of enter/hold durFrames ${dur / 2}`)
      }
    }
    const end = start + (Number.isFinite(dur) ? dur : 0)
    if (end > maxEndFrame) maxEndFrame = end
    prevEnd = end
  })

  const totalDurationSec = Number((maxEndFrame / fps).toFixed(4))
  if (p.voiceDurationSec !== undefined) {
    const vSec = Number(p.voiceDurationSec)
    if (!Number.isFinite(vSec) || vSec <= 0) {
      violations.push(`invalid voiceDurationSec: ${p.voiceDurationSec}`)
    } else if (Math.abs(totalDurationSec - vSec) > cfg.voiceAlignTolSec) {
      violations.push(`totalDurationSec ${totalDurationSec}s misaligned with voiceDurationSec ${vSec}s (tol ±${cfg.voiceAlignTolSec}s)`)
    }
  }

  // Anticipation check: action leads voice accent by 0.03–0.1s converted to frames
  if (p.accentFrames !== undefined) {
    const leadFrames = Number(p.accentFrames)
    const minLeadF = Math.floor(cfg.leadMinSec * fps)
    const maxLeadF = Math.ceil(cfg.leadMaxSec * fps)
    if (!Number.isFinite(leadFrames) || leadFrames < minLeadF || leadFrames > maxLeadF) {
      violations.push(`accentFrames ${p.accentFrames} outside lead window [${minLeadF}, ${maxLeadF}] frames (${cfg.leadMinSec}–${cfg.leadMaxSec}s @ ${fps}fps)`)
    }
  }

  // Zero settle drift check
  if (p.driftPx !== undefined && Number(p.driftPx) !== 0) {
    violations.push(`settle driftPx must be 0 (got ${p.driftPx})`)
  }

  return {
    ok: violations.length === 0,
    violations,
    totalFrames: maxEndFrame,
    totalDurationSec,
  }
}

// ---------------------------------------------------------------------------
// 2. Audio-reactive visual parameter & photosensitivity safety gate
// ---------------------------------------------------------------------------
export function validateAudioReactiveMapping(mapping = {}, opts = {}) {
  const cfg = { ...AUDIO_REACTIVE_DEFAULTS, ...(opts || {}) }
  const violations = []
  const m = mapping && typeof mapping === 'object' ? mapping : {}

  if (!BAND_SET.has(m.band)) {
    violations.push(`invalid band "${sanitizeKineticParam(m.band, 24)}" (allowed: ${AUDIO_BANDS.join(', ')})`)
  }
  if (!TARGET_SET.has(m.target)) {
    violations.push(`invalid target "${sanitizeKineticParam(m.target, 24)}" (allowed: ${AUDIO_TARGETS.join(', ')})`)
  }
  const gain = Number(m.gain)
  if (!Number.isFinite(gain) || gain < 0 || gain > cfg.maxGain) {
    violations.push(`gain ${m.gain} out of [0, ${cfg.maxGain}]`)
  }
  const smoothing = Number(m.smoothing)
  if (!Number.isFinite(smoothing) || smoothing < cfg.minSmoothing || smoothing > cfg.maxSmoothing) {
    violations.push(`smoothing ${m.smoothing} out of [${cfg.minSmoothing}, ${cfg.maxSmoothing}]`)
  }
  const clampMax = Number(m.clampMax)
  if (!Number.isFinite(clampMax) || clampMax <= 0 || clampMax > cfg.maxClamp) {
    violations.push(`clampMax ${m.clampMax} out of (0, ${cfg.maxClamp}]`)
  }
  if (m.flashHz !== undefined) {
    const f = Number(m.flashHz)
    if (!Number.isFinite(f) || f < 0 || f > cfg.maxFlashHz) {
      violations.push(`photosensitivity violation: flashHz ${m.flashHz} exceeds safe cap ${cfg.maxFlashHz}Hz`)
    }
  }
  if (m.deltaLuma !== undefined) {
    const dl = Number(m.deltaLuma)
    if (!Number.isFinite(dl) || dl < 0 || dl > cfg.maxDeltaLuma) {
      violations.push(`photosensitivity violation: deltaLuma ${m.deltaLuma} exceeds safe cap ${cfg.maxDeltaLuma}`)
    }
  }

  const hasFeatures = m.audioFeatures !== undefined && m.audioFeatures !== null
    && typeof m.audioFeatures === 'object' && Object.keys(m.audioFeatures).length > 0
  if (!hasFeatures) {
    return {
      ok: violations.length === 0,
      status: violations.length === 0 ? 'not_evaluated' : 'failed',
      violations,
    }
  }

  return {
    ok: violations.length === 0,
    status: violations.length === 0 ? 'evaluated' : 'failed',
    violations,
  }
}

// ---------------------------------------------------------------------------
// 3. Color grading / LUT metadata gate (metadata-only, zero pixel processing)
// ---------------------------------------------------------------------------
export function validateLutColorGrade(spec = {}) {
  const violations = []
  const warnings = []
  const s = spec && typeof spec === 'object' ? spec : {}

  const name = sanitizeKineticParam(s.name || '', 80)
  if (!name) violations.push('LUT name is required')

  const size = Number(s.size)
  if (!Number.isInteger(size) || size < 17 || size > 65) {
    violations.push(`LUT size ${s.size} must be an integer within [17, 65]`)
  }

  const license = typeof s.license === 'string' ? s.license.trim() : ''
  if (!license || /^unknown$/i.test(license)) {
    violations.push('missing or unknown LUT license')
  }

  const inCs = String(s.inputColorSpace || '')
  const outCs = String(s.outputColorSpace || '')
  if (!COLOR_SPACE_SET.has(inCs)) {
    violations.push(`invalid inputColorSpace "${sanitizeKineticParam(inCs, 24)}"`)
  }
  if (!COLOR_SPACE_SET.has(outCs)) {
    violations.push(`invalid outputColorSpace "${sanitizeKineticParam(outCs, 24)}"`)
  }
  if (COLOR_SPACE_SET.has(inCs) && COLOR_SPACE_SET.has(outCs) && COLOR_SPACE_RANK[inCs] < COLOR_SPACE_RANK[outCs]) {
    violations.push(`suspicious gamut expansion transform: ${inCs} -> ${outCs}`)
  }

  const intensity = Number(s.intensity)
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
    violations.push(`intensity ${s.intensity} must be within [0, 1]`)
  }

  if (s.skinToneProtected !== true) {
    warnings.push('skinToneProtected is not enabled; review portrait hues before export')
  }
  if (s.gamutWarning === true) {
    warnings.push('gamutWarning flagged; clamp out-of-gamut highlights before final export')
  }

  return {
    ok: violations.length === 0,
    violations,
    warnings,
    pixelProcessed: false,
  }
}
