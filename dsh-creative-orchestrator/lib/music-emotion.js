// v82 music emotion/structure from segment features (bpm/energy/density).
// Backend evidence contract (GPT round 2026-12-30): no silent imputation,
// every segment carries coverage/confidence/provenance, partial arcs stay
// partial, and low-evidence cues never auto-snap. Still NOT audio ML.
const WEIGHTS = { energy: 0.6, density: 0.25, bpm: 0.15 }
const isNum = v => typeof v === 'number' && Number.isFinite(v)

export function segmentEmotion(seg = {}, index = 0) {
  const validationErrors = []
  const validationWarnings = []
  const startSec = isNum(seg.startSec) ? seg.startSec : null
  const endSec = isNum(seg.endSec) ? seg.endSec : null
  if (startSec !== null && startSec < 0) validationErrors.push('negative startSec')
  if (startSec !== null && endSec !== null && endSec <= startSec) validationErrors.push('endSec <= startSec')
  const features = {}
  let weighted = 0
  let weightSum = 0
  for (const key of Object.keys(WEIGHTS)) {
    const raw = seg[key]
    if (!isNum(raw)) {
      features[key] = { value: null, source: null, confidence: null }
      continue
    }
    if ((key === 'energy' || key === 'density') && (raw < 0 || raw > 1)) {
      validationErrors.push(`${key} out of range 0..1`)
      features[key] = { value: null, source: null, confidence: null }
      continue
    }
    if (key === 'bpm' && raw <= 0) {
      validationErrors.push('bpm must be positive')
      features[key] = { value: null, source: null, confidence: null }
      continue
    }
    const normalized = key === 'bpm' ? Math.min(raw, 180) / 180 : raw
    features[key] = {
      value: raw,
      source: typeof seg.source === 'string' ? seg.source : (seg.sources?.[key] || null),
      confidence: isNum(seg.confidence) ? seg.confidence : null,
    }
    weighted += normalized * WEIGHTS[key]
    weightSum += WEIGHTS[key]
  }
  const present = Object.values(features).filter(f => f.value !== null).length
  const featureCoverage = Number((present / 3).toFixed(3))
  const base = {
    index, segmentId: seg.id || `seg-${index}`, startSec, endSec,
    features, featureCoverage, imputedFields: [],
    validationErrors, validationWarnings,
  }
  if (validationErrors.length) {
    return { ...base, label: 'not_evaluated', status: 'not_evaluated', arousal: null, confidence: null, reason: validationErrors.join('; ') }
  }
  if (!present) {
    return { ...base, label: 'not_evaluated', status: 'not_evaluated', arousal: null, confidence: null, reason: 'no bpm/energy/density features supplied' }
  }
  const arousal = Number((weighted / weightSum).toFixed(3))
  const label = arousal >= 0.75 ? 'euphoric' : arousal >= 0.55 ? 'driving' : arousal >= 0.35 ? 'warm' : 'calm'
  return {
    ...base, label, arousal,
    status: present === 3 ? 'evaluated' : 'partially_evaluated',
    confidence: null, confidenceMethod: null, arousalScoreType: 'heuristic',
    bpm: features.bpm.value,
  }
}

export function analyzeMusicEmotion(segments = [], { snapConfidenceThreshold = 0.7 } = {}) {
  if (!Array.isArray(segments) || !segments.length) {
    return { ok: false, status: 'not_evaluated', reason: 'no segments supplied', arc: [], transitions: [], coverage: 0 }
  }
  const arc = segments.map((seg, i) => segmentEmotion(seg, i))
  for (let i = 1; i < arc.length; i++) {
    const prev = arc[i - 1]
    const cur = arc[i]
    if (prev.startSec !== null && cur.startSec !== null) {
      if (cur.startSec < prev.startSec) cur.validationErrors.push('segments out of order')
      else if (prev.endSec !== null && cur.startSec < prev.endSec) cur.validationErrors.push('segments overlap')
      else if (prev.endSec !== null && cur.startSec > prev.endSec) cur.validationWarnings.push('gap between segments')
    }
    if (cur.validationErrors.length && cur.label !== 'not_evaluated') {
      cur.label = 'not_evaluated'
      cur.status = 'not_evaluated'
      cur.arousal = null
      cur.confidence = null
    }
  }
  const evaluated = arc.filter(a => a.label !== 'not_evaluated')
  const coverage = Number((evaluated.length / arc.length).toFixed(3))
  if (!evaluated.length) {
    return { ok: false, status: 'not_evaluated', reason: 'segments carry no usable features', arc, transitions: [], coverage }
  }
  const status = evaluated.length === arc.length && arc.every(a => a.status === 'evaluated')
    ? 'evaluated' : 'partially_evaluated'
  const transitions = []
  for (let i = 1; i < arc.length; i++) {
    const prev = arc[i - 1]
    const cur = arc[i]
    if (prev.label === 'not_evaluated' || cur.label === 'not_evaluated') continue
    const delta = Number((cur.arousal - prev.arousal).toFixed(3))
    if (Math.abs(delta) >= 0.25) {
      const confidence = (prev.confidence === null || cur.confidence === null) ? null : Math.min(prev.confidence, cur.confidence)
      transitions.push({
        cueId: `cue-${i}`,
        atSec: cur.startSec, from: prev.label, to: cur.label, arousalDelta: delta,
        sourceSegmentId: prev.segmentId, targetSegmentId: cur.segmentId,
        confidence, evidenceRefs: [prev.segmentId, cur.segmentId],
        automaticSnapAllowed: confidence !== null && confidence >= snapConfidenceThreshold,
        manualReviewRequired: confidence === null || confidence < snapConfidenceThreshold,
        cue: delta > 0 ? 'cut/transition on the lift; increase motion density' : 'ease out; hold shot, reduce motion density',
      })
    }
  }
  const peak = evaluated.reduce((a, b) => (b.arousal > a.arousal ? b : a))
  return {
    ok: true, status, arc, transitions, coverage,
    evaluatedSegmentCount: evaluated.length, totalSegmentCount: arc.length,
    peak: { index: peak.index, atSec: peak.startSec, label: peak.label, segmentId: peak.segmentId },
    emotionModelVersion: 'arousal-heuristic-v2',
    note: 'derived from supplied segment features, not audio ML recognition; confidence is heuristic coverage',
  }
}
