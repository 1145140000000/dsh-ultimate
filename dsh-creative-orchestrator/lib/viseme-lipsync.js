/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public 15-viseme lip-sync mapping (sil, PP, FF, TH, DD, kk, CH,
 *   SS, nn, RR, aa, E, I, O, U), coarticulation blend windows (80-120 ms), bilabial plosive
 *   closure checks (PP -> near-zero aperture), normalized vowel aperture bands, and audio-visual
 *   timing offset tolerances (+/-40 ms).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

const VISEME_PROFILES = Object.freeze({
  sil: Object.freeze({ code: 'sil', category: 'silence', requireClosure: false, apertureBand: Object.freeze([0, 0.08]) }),
  PP: Object.freeze({ code: 'PP', category: 'plosive', requireClosure: true, apertureBand: Object.freeze([0, 0.05]) }),
  FF: Object.freeze({ code: 'FF', category: 'fricative', requireClosure: false, apertureBand: Object.freeze([0.05, 0.25]) }),
  TH: Object.freeze({ code: 'TH', category: 'fricative', requireClosure: false, apertureBand: Object.freeze([0.08, 0.28]) }),
  DD: Object.freeze({ code: 'DD', category: 'alveolar', requireClosure: false, apertureBand: Object.freeze([0.1, 0.35]) }),
  kk: Object.freeze({ code: 'kk', category: 'velar', requireClosure: false, apertureBand: Object.freeze([0.12, 0.4]) }),
  CH: Object.freeze({ code: 'CH', category: 'affricate', requireClosure: false, apertureBand: Object.freeze([0.1, 0.32]) }),
  SS: Object.freeze({ code: 'SS', category: 'sibilant', requireClosure: false, apertureBand: Object.freeze([0.04, 0.22]) }),
  nn: Object.freeze({ code: 'nn', category: 'nasal', requireClosure: false, apertureBand: Object.freeze([0.06, 0.26]) }),
  RR: Object.freeze({ code: 'RR', category: 'approximant', requireClosure: false, apertureBand: Object.freeze([0.12, 0.38]) }),
  aa: Object.freeze({ code: 'aa', category: 'vowel', requireClosure: false, apertureBand: Object.freeze([0.55, 1.0]) }),
  E: Object.freeze({ code: 'E', category: 'vowel', requireClosure: false, apertureBand: Object.freeze([0.3, 0.72]) }),
  I: Object.freeze({ code: 'I', category: 'vowel', requireClosure: false, apertureBand: Object.freeze([0.15, 0.5]) }),
  O: Object.freeze({ code: 'O', category: 'vowel', requireClosure: false, apertureBand: Object.freeze([0.35, 0.8]) }),
  U: Object.freeze({ code: 'U', category: 'vowel', requireClosure: false, apertureBand: Object.freeze([0.15, 0.48]) }),
})

export const VISEME_LIPSYNC_DEFAULTS = Object.freeze({
  visemes: Object.freeze(Object.keys(VISEME_PROFILES)),
  visemeCount: 15,
  coarticulationWindowMsBand: Object.freeze([80, 120]),
  coarticulationWindowMsDefault: 100,
  plosiveMaxAperture: 0.05,
  maxTimingOffsetMs: 40,
  sourceTier: 'prior',
})

export function getVisemeProfile(visemeCode) {
  if (typeof visemeCode !== 'string') return null
  const key = visemeCode.trim()
  return Object.prototype.hasOwnProperty.call(VISEME_PROFILES, key) ? VISEME_PROFILES[key] : null
}

export function sanitizeVisemeParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const mappedVisemes = Array.isArray(input.mappedVisemes)
    ? input.mappedVisemes.map((x) => cleanText(String(x), 16)).filter(Boolean)
    : null

  const coarticulationWindowMs = toFiniteNumber(input.coarticulationWindowMs)
  const timingOffsetMs = toFiniteNumber(input.timingOffsetMs)
  const plosiveAperture = toFiniteNumber(input.plosiveAperture)

  const vowelApertures = isPlainObject(input.vowelApertures)
    ? Object.fromEntries(
        Object.entries(input.vowelApertures)
          .map(([k, v]) => [cleanText(k, 8), toFiniteNumber(v)])
          .filter(([, v]) => v !== null)
          .map(([k, v]) => [k, Math.max(0, Math.min(1, v))])
      )
    : null

  return {
    declaredIntent,
    mappedVisemes,
    coarticulationWindowMs:
      coarticulationWindowMs !== null ? Math.max(0, coarticulationWindowMs) : null,
    plosiveAperture: plosiveAperture !== null ? Math.max(0, Math.min(1, plosiveAperture)) : null,
    vowelApertures,
    timingOffsetMs,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateVisemeLipsync(spec = {}, opts = {}) {
  const p = sanitizeVisemeParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. 15-viseme mapping set validity & coverage
  if (p.mappedVisemes !== null) {
    evaluatedCount += 1
    const unknown = p.mappedVisemes.filter((v) => !getVisemeProfile(v))
    if (unknown.length > 0) {
      addWarning(
        'VISEME_UNKNOWN_CODE',
        `存在未定义的 viseme 编码: [${unknown.join(', ')}]`,
        { unknown }
      )
    }
    const missing = VISEME_LIPSYNC_DEFAULTS.visemes.filter((v) => !p.mappedVisemes.includes(v))
    if (missing.length > 0) {
      addWarning(
        'VISEME_SET_INCOMPLETE',
        `15-viseme 映射集合不完整，缺少 ${missing.length} 项: [${missing.join(', ')}]`,
        { missingCount: missing.length, missing }
      )
    }
  }

  // 2. Coarticulation blend window [80, 120] ms
  if (p.coarticulationWindowMs !== null) {
    evaluatedCount += 1
    if (
      p.coarticulationWindowMs < VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand[0] ||
      p.coarticulationWindowMs > VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand[1]
    ) {
      addWarning(
        'COARTICULATION_WINDOW_OUT_OF_BAND',
        `共发音混合窗 (${p.coarticulationWindowMs}ms) 超出建议带 [${VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand[0]}, ${VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand[1]}]ms`,
        {
          coarticulationWindowMs: p.coarticulationWindowMs,
          band: VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand,
        }
      )
    }
  }

  // 3. Bilabial plosive (PP) closure check
  if (p.plosiveAperture !== null) {
    evaluatedCount += 1
    if (p.plosiveAperture > VISEME_LIPSYNC_DEFAULTS.plosiveMaxAperture) {
      addWarning(
        'PLOSIVE_NOT_CLOSED',
        `爆破音 PP 开口度 (${p.plosiveAperture}) 高于闭合阈值 (${VISEME_LIPSYNC_DEFAULTS.plosiveMaxAperture})`,
        { plosiveAperture: p.plosiveAperture, max: VISEME_LIPSYNC_DEFAULTS.plosiveMaxAperture }
      )
    }
  }

  // 4. Vowel aperture checks
  if (p.vowelApertures !== null && Object.keys(p.vowelApertures).length > 0) {
    evaluatedCount += 1
    for (const [code, val] of Object.entries(p.vowelApertures)) {
      const profile = getVisemeProfile(code)
      if (!profile || profile.category !== 'vowel') continue
      const [minA, maxA] = profile.apertureBand
      if (val < minA || val > maxA) {
        addWarning(
          'VOWEL_APERTURE_OUT_OF_BAND',
          `元音 ${code} 开口度 (${val}) 超出建议带 [${minA}, ${maxA}]`,
          { viseme: code, aperture: val, band: [minA, maxA] }
        )
      }
    }
  }

  // 5. Timing offset tolerance +/-40 ms
  if (p.timingOffsetMs !== null) {
    evaluatedCount += 1
    if (Math.abs(p.timingOffsetMs) > VISEME_LIPSYNC_DEFAULTS.maxTimingOffsetMs) {
      addWarning(
        'TIMING_OFFSET_EXCEEDED',
        `音画时间偏移 (${p.timingOffsetMs}ms) 超出 ±${VISEME_LIPSYNC_DEFAULTS.maxTimingOffsetMs}ms 容差`,
        { timingOffsetMs: p.timingOffsetMs, maxAbsMs: VISEME_LIPSYNC_DEFAULTS.maxTimingOffsetMs }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: VISEME_LIPSYNC_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildVisemeSnapshot(spec = {}, opts = {}) {
  const validation = validateVisemeLipsync(spec, opts)
  return {
    version: '3.0.174',
    defaults: VISEME_LIPSYNC_DEFAULTS,
    validation,
  }
}
