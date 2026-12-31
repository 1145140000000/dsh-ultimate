/**
 * Third-party Reference Notice
 * - Referenced mechanisms: consent-gated TTS voice planning with honest speaking-rate fallback,
 *   deterministic BPM beat-grid cut snapping (0.03-0.1s accent lead check) & onset filtering,
 *   and media/font license grading with CC-BY attribution manifest generation.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const MEDIA_KINDS = Object.freeze(['video', 'audio', 'image', 'font'])
export const TTS_ALLOWED_LICENSES = Object.freeze([
  'MIT',
  'Apache-2.0',
  'BSD-3-Clause',
  'CC0',
  'CC-BY',
  'CC-BY-4.0',
  'commercial',
])
export const MEDIA_LICENSE_GRADES = Object.freeze(['CC0', 'CC-BY', 'commercial'])

export function sanitizeTtsBeatParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function normalizeMediaLicenseGrade(raw) {
  const s = sanitizeTtsBeatParam(raw, 40)
  const lower = s.toLowerCase()
  if (lower === 'cc0' || lower === 'cc0-1.0') return 'CC0'
  if (lower === 'cc-by' || lower.startsWith('cc-by-')) return 'CC-BY'
  if (lower === 'commercial') return 'commercial'
  return null
}

export function validateTtsVoice(voice = {}) {
  const v = isPlainObject(voice) ? voice : {}
  const violations = []

  const voiceId = sanitizeTtsBeatParam(v.voiceId, 64)
  if (!voiceId) violations.push({ field: 'voiceId', reason: 'missing_voiceId' })

  const lang = sanitizeTtsBeatParam(v.lang, 16)
  if (!lang) violations.push({ field: 'lang', reason: 'missing_lang' })

  const license = sanitizeTtsBeatParam(v.license, 40)
  const licOk = Boolean(license) && license.toLowerCase() !== 'unknown' &&
    TTS_ALLOWED_LICENSES.some((l) => l.toLowerCase() === license.toLowerCase())
  if (!licOk) violations.push({ field: 'license', reason: 'unknown_or_missing_license' })

  const isCloned = v.isCloned === true
  const consentStatus = sanitizeTtsBeatParam(v.consentStatus || 'missing', 24).toLowerCase()
  if (isCloned && consentStatus !== 'granted') {
    violations.push({ field: 'consentStatus', reason: 'cloned_voice_requires_granted_consent' })
  }

  return {
    valid: violations.length === 0,
    violations,
    voice: { voiceId, lang, license, isCloned, consentStatus },
  }
}

export function planTtsLines(lines = [], voice = {}, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const voiceCheck = validateTtsVoice(voice)
  const violations = [...voiceCheck.violations]

  const rate = cfg.rate !== undefined ? Number(cfg.rate) : 1.0
  const pitchSemitones = cfg.pitchSemitones !== undefined ? Number(cfg.pitchSemitones) : 0
  if (!Number.isFinite(rate) || rate < 0.5 || rate > 2.0) {
    violations.push({ field: 'rate', reason: 'must_be_in_0.5_to_2.0' })
  }
  if (!Number.isFinite(pitchSemitones) || pitchSemitones < -12 || pitchSemitones > 12) {
    violations.push({ field: 'pitchSemitones', reason: 'must_be_in_-12_to_12' })
  }

  const speakingRateCps =
    typeof cfg.speakingRateCps === 'number' &&
    Number.isFinite(cfg.speakingRateCps) &&
    cfg.speakingRateCps > 0
      ? Number(cfg.speakingRateCps)
      : null

  const list = Array.isArray(lines) ? lines : []
  if (speakingRateCps === null) {
    return {
      valid: violations.length === 0,
      status: 'not_evaluated',
      reason: 'missing_speaking_rate_sample',
      violations,
      voice: voiceCheck.voice,
      rate,
      pitchSemitones,
      lines: list.map((l, i) => ({
        index: i,
        text: sanitizeTtsBeatParam(isPlainObject(l) ? l.text : l, 400),
        estDurSec: null,
        subtitleAligned: false,
        status: 'not_evaluated',
      })),
    }
  }

  let cursor = 0
  const planned = list.map((l, i) => {
    const obj = isPlainObject(l) ? l : { text: l }
    const text = sanitizeTtsBeatParam(obj.text, 400)
    const chars = text.replace(/\s+/g, '').length
    const estDurSec = Number((chars / (speakingRateCps * rate)).toFixed(3))
    const startSec = Number(cursor.toFixed(3))
    const endSec = Number((cursor + estDurSec).toFixed(3))
    cursor = endSec
    const subtitleAligned = obj.subtitleAligned !== false
    return {
      index: i,
      text,
      startSec,
      endSec,
      estDurSec,
      subtitleAligned,
      status: 'evaluated',
    }
  })

  return {
    valid: violations.length === 0,
    status: 'evaluated',
    reason: null,
    violations,
    voice: voiceCheck.voice,
    rate,
    pitchSemitones,
    totalDurSec: Number(cursor.toFixed(3)),
    lines: planned,
  }
}

export function buildBeatGrid({ bpm, durationSec, offsetSec = 0 } = {}) {
  if (
    typeof bpm !== 'number' || !Number.isFinite(bpm) || bpm <= 0 ||
    typeof durationSec !== 'number' || !Number.isFinite(durationSec) || durationSec <= 0
  ) {
    return { status: 'not_evaluated', reason: 'missing_bpm_or_duration', beats: [] }
  }
  const interval = 60 / bpm
  const start = typeof offsetSec === 'number' && Number.isFinite(offsetSec) && offsetSec >= 0 ? offsetSec : 0
  const beats = []
  let idx = 0
  for (let t = start; t <= durationSec + 1e-9; t += interval) {
    beats.push({ index: idx, timeSec: Number(t.toFixed(3)), isDownbeat: idx % 4 === 0 })
    idx += 1
  }
  return { status: 'evaluated', bpm, intervalSec: Number(interval.toFixed(4)), beatCount: beats.length, beats }
}

export function snapCutsToBeats(cuts = [], beats = [], opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const toleranceMs =
    typeof cfg.toleranceMs === 'number' && Number.isFinite(cfg.toleranceMs) && cfg.toleranceMs >= 0
      ? Number(cfg.toleranceMs)
      : 60
  const leadTimeSec =
    typeof cfg.leadTimeSec === 'number' && Number.isFinite(cfg.leadTimeSec)
      ? Number(cfg.leadTimeSec)
      : null
  const leadTimeOk = leadTimeSec === null ? null : (leadTimeSec >= 0.03 && leadTimeSec <= 0.1)

  if (!Array.isArray(beats) || beats.length === 0) {
    return { status: 'not_evaluated', reason: 'missing_beat_grid', leadTimeOk, snapped: [] }
  }

  const beatTimes = beats.map((b) => (isPlainObject(b) ? Number(b.timeSec) : Number(b))).filter(Number.isFinite)
  const tolSec = toleranceMs / 1000
  const list = Array.isArray(cuts) ? cuts : []
  const snapped = list.map((c) => {
    const t = Number(isPlainObject(c) ? c.timeSec : c)
    if (!Number.isFinite(t)) return { origSec: null, snappedSec: null, snapped: false, deltaMs: null }
    let best = beatTimes[0]
    let bestDist = Math.abs(t - best)
    for (let i = 1; i < beatTimes.length; i += 1) {
      const d = Math.abs(t - beatTimes[i])
      if (d < bestDist) {
        best = beatTimes[i]
        bestDist = d
      }
    }
    const doSnap = bestDist <= tolSec
    const target = doSnap ? Number((best - (leadTimeOk ? leadTimeSec : 0)).toFixed(3)) : Number(t.toFixed(3))
    return {
      origSec: Number(t.toFixed(3)),
      snappedSec: target,
      snapped: doSnap,
      deltaMs: Number(((target - t) * 1000).toFixed(1)),
    }
  })

  return { status: 'evaluated', toleranceMs, leadTimeSec, leadTimeOk, snapped }
}

export function filterOnsets(onsets, opts = {}) {
  if (!Array.isArray(onsets)) {
    return { status: 'not_evaluated', reason: 'missing_audio_onset_features', accepted: [], dropped: [] }
  }
  const cfg = isPlainObject(opts) ? opts : {}
  const minStrength = typeof cfg.minStrength === 'number' && Number.isFinite(cfg.minStrength) ? cfg.minStrength : 0.35
  const minIntervalSec = typeof cfg.minIntervalSec === 'number' && Number.isFinite(cfg.minIntervalSec) ? cfg.minIntervalSec : 0.12

  const sorted = onsets
    .filter((o) => isPlainObject(o) && Number.isFinite(Number(o.timeSec)) && Number.isFinite(Number(o.strength)))
    .map((o) => ({ timeSec: Number(o.timeSec), strength: Number(o.strength) }))
    .sort((a, b) => a.timeSec - b.timeSec)

  const accepted = []
  const dropped = []
  let lastT = -Infinity

  for (const o of sorted) {
    if (o.strength < minStrength) {
      dropped.push({ ...o, reason: 'below_min_strength' })
      continue
    }
    if (o.timeSec - lastT < minIntervalSec) {
      dropped.push({ ...o, reason: 'below_min_interval' })
      continue
    }
    accepted.push(o)
    lastT = o.timeSec
  }

  return { status: 'evaluated', minStrength, minIntervalSec, accepted, dropped }
}

export function validateMediaLicenseEntry(entry = {}) {
  const e = isPlainObject(entry) ? entry : {}
  const violations = []

  const id = sanitizeTtsBeatParam(e.id, 64)
  if (!id) violations.push({ field: 'id', reason: 'missing_id' })

  const kind = sanitizeTtsBeatParam(e.kind, 16).toLowerCase()
  if (!MEDIA_KINDS.includes(kind)) {
    violations.push({ field: 'kind', reason: 'kind_not_allowlisted' })
  }

  const grade = normalizeMediaLicenseGrade(e.license)
  if (!grade) {
    violations.push({ field: 'license', reason: 'unknown_or_unsupported_license' })
  }

  const attribution = sanitizeTtsBeatParam(e.attribution, 200)
  if (grade === 'CC-BY' && !attribution) {
    violations.push({ field: 'attribution', reason: 'cc_by_requires_attribution' })
  }

  if (kind === 'font' && e.fontEmbedAllowed !== true) {
    violations.push({ field: 'fontEmbedAllowed', reason: 'font_embedding_not_permitted' })
  }

  return {
    valid: violations.length === 0,
    violations,
    entry: {
      id,
      kind,
      license: sanitizeTtsBeatParam(e.license, 40),
      grade: grade || 'unknown',
      attribution,
      commercialUse: e.commercialUse === true,
      ...(kind === 'font' ? { fontEmbedAllowed: e.fontEmbedAllowed === true } : {}),
    },
  }
}

export function buildAttributionManifest(entries = []) {
  const list = Array.isArray(entries) ? entries : []
  const items = []
  const rejected = []
  const seen = new Set()

  for (const raw of list) {
    const res = validateMediaLicenseEntry(raw)
    if (!res.valid) {
      rejected.push({ id: res.entry.id || '(unnamed)', violations: res.violations })
      continue
    }
    if (res.entry.grade === 'CC-BY' || (res.entry.attribution && res.entry.attribution.length > 0)) {
      const key = `${res.entry.id}::${res.entry.attribution}`
      if (!seen.has(key)) {
        seen.add(key)
        items.push({
          id: res.entry.id,
          kind: res.entry.kind,
          license: res.entry.grade,
          attribution: res.entry.attribution,
        })
      }
    }
  }

  return {
    valid: rejected.length === 0,
    attributionCount: items.length,
    rejectedCount: rejected.length,
    items,
    rejected,
  }
}

export const DEFAULT_TTS_VOICE = Object.freeze({
  voiceId: 'zh-narrator-std',
  lang: 'zh-CN',
  license: 'Apache-2.0',
  consentStatus: 'granted',
  isCloned: false,
})

export const DEFAULT_MEDIA_ENTRIES = Object.freeze([
  { id: 'bgm-01', kind: 'audio', license: 'CC0', attribution: '', commercialUse: true },
  { id: 'clip-02', kind: 'video', license: 'CC-BY', attribution: 'Demo Author (CC-BY 4.0)', commercialUse: true },
  { id: 'font-03', kind: 'font', license: 'commercial', attribution: 'Licensed Display Sans', commercialUse: true, fontEmbedAllowed: true },
])
