/**
 * Two-track synchronization MVP (GPT Round 20, area B).
 *
 * Aligns two onset tracks (e.g. camera audio vs recorder audio, or music
 * beat onsets vs edit-point onsets) with an explicit confidence gate.
 * Design rules from the Round 18/20 reviews:
 *  - Coarse alignment first (binned onset-envelope cross-correlation over a
 *    bounded lag range), then refinement (parabolic peak interpolation +
 *    median matched-onset residual). No GCC-PHAT in the MVP.
 *  - Confidence gates are hard: below threshold the result is
 *    status:'unmatched' with a reason and NO offset presented as fact
 *    (candidateOffsetMs is diagnostic only, clearly named).
 *  - Periodic material (metronome) is ambiguous by construction: a strong
 *    second peak at a different lag fails the peak-ratio gate.
 *  - Drift is classified from per-window offsets: one-offset /
 *    steady-drift (linear fit) / uneven. Uneven is reported, never
 *    auto-corrected by stretching.
 *  - Pure and deterministic: same inputs, same result. No fs, no egress.
 *
 * Sign convention: offsetMs > 0 means track B events occur LATER than the
 * matching track A events (B is late); shifting B by -offsetMs aligns it.
 */

export const TWO_TRACK_SYNC_VERSION = 1

const DEFAULTS = Object.freeze({
  binMs: 10,
  maxLagMs: 5000,
  minOnsets: 4,
  minMatchedFraction: 0.5,
  minPeakRatio: 1.35,
  matchToleranceMs: 60,
  windowCount: 4,
  driftSpreadThresholdMs: 12,
})

function cleanOnsets(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const v of list) {
    const n = Number(v)
    if (Number.isFinite(n) && n >= 0) out.push(n)
  }
  out.sort((a, b) => a - b)
  // Dedupe exact duplicates (adversarial duplicate onsets must not inflate
  // correlation or matched counts).
  return out.filter((v, i) => i === 0 || v - out[i - 1] > 1e-9)
}

function median(values) {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function envelope(onsetsSec, binMs, bins) {
  const env = new Float64Array(bins)
  for (const t of onsetsSec) {
    const idx = Math.floor((t * 1000) / binMs)
    if (idx >= 0 && idx < bins) env[idx] += 1
  }
  return env
}

/** Cross-correlate binned envelopes; lag>0 means B is late vs A. */
function correlate(a, b, maxLagBins) {
  const scores = []
  for (let lag = -maxLagBins; lag <= maxLagBins; lag++) {
    let score = 0
    const start = Math.max(0, -lag)
    const end = Math.min(a.length, b.length - lag)
    for (let i = start; i < end; i++) {
      if (a[i] && b[i + lag]) score += Math.min(a[i], b[i + lag])
    }
    scores.push({ lag, score })
  }
  return scores
}

function matchOnsets(aSec, bSec, offsetMs, toleranceMs) {
  const pairs = []
  const usedB = new Set()
  for (const ta of aSec) {
    const target = ta + offsetMs / 1000
    let best = -1, bestDiff = Infinity
    for (let j = 0; j < bSec.length; j++) {
      if (usedB.has(j)) continue
      const diff = Math.abs(bSec[j] - target) * 1000
      if (diff < bestDiff) { bestDiff = diff; best = j }
      if (bSec[j] > target + toleranceMs / 1000) break
    }
    if (best >= 0 && bestDiff <= toleranceMs) {
      usedB.add(best)
      pairs.push({ aSec: ta, bSec: bSec[best], residualMs: (bSec[best] - ta) * 1000 })
    }
  }
  return pairs
}

function classifyDrift(pairs, opts) {
  if (pairs.length < opts.windowCount * 2) {
    return { driftClass: 'one-offset', driftPpm: 0, windowOffsetsMs: [], note: 'too few matched pairs for windowed drift; classified one-offset' }
  }
  const t0 = pairs[0].aSec
  const t1 = pairs[pairs.length - 1].aSec
  const span = Math.max(1e-9, t1 - t0)
  const windows = Array.from({ length: opts.windowCount }, () => [])
  for (const p of pairs) {
    const idx = Math.min(opts.windowCount - 1, Math.floor(((p.aSec - t0) / span) * opts.windowCount))
    windows[idx].push(p.residualMs)
  }
  const windowOffsetsMs = windows.map(w => (w.length ? Number(median(w).toFixed(3)) : null))
  const present = windowOffsetsMs.filter(v => v !== null)
  if (present.length < 2) return { driftClass: 'one-offset', driftPpm: 0, windowOffsetsMs }
  const spread = Math.max(...present) - Math.min(...present)
  if (spread <= opts.driftSpreadThresholdMs) {
    return { driftClass: 'one-offset', driftPpm: 0, windowOffsetsMs }
  }
  // Linear fit of window offset vs window centre time.
  const pts = windowOffsetsMs.map((v, i) => v === null ? null : { x: t0 + ((i + 0.5) / opts.windowCount) * span, y: v }).filter(Boolean)
  const n = pts.length
  const mx = pts.reduce((s, p) => s + p.x, 0) / n
  const my = pts.reduce((s, p) => s + p.y, 0) / n
  let num = 0, den = 0
  for (const p of pts) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2 }
  const slopeMsPerSec = den ? num / den : 0
  const fitErr = Math.max(...pts.map(p => Math.abs(p.y - (my + slopeMsPerSec * (p.x - mx)))))
  if (fitErr <= opts.driftSpreadThresholdMs / 2 && Math.abs(slopeMsPerSec) > 0.01) {
    return { driftClass: 'steady-drift', driftPpm: Number((slopeMsPerSec * 1000).toFixed(2)), windowOffsetsMs }
  }
  return { driftClass: 'uneven', driftPpm: null, windowOffsetsMs, note: 'window offsets neither constant nor linear; reported, not auto-corrected' }
}

/**
 * Synchronize two onset tracks.
 * input: { onsetsA: number[] (sec), onsetsB: number[] (sec), options? }
 * matched:   { status:'matched', offsetMs, driftClass, driftPpm, confidence, ... }
 * unmatched: { status:'unmatched', reason, candidateOffsetMs (diagnostic only), ... }
 * Downstream code must branch on status; unmatched carries no usable offset.
 */
export function synchronizeTwoTracks({ onsetsA, onsetsB, options = {} } = {}) {
  const opts = { ...DEFAULTS, ...(options && typeof options === 'object' ? options : {}) }
  const a = cleanOnsets(onsetsA)
  const b = cleanOnsets(onsetsB)
  const base = { version: TWO_TRACK_SYNC_VERSION, onsetCountA: a.length, onsetCountB: b.length }
  if (a.length < opts.minOnsets || b.length < opts.minOnsets) {
    return { ...base, status: 'unmatched', reason: 'insufficient-onsets', candidateOffsetMs: null, confidence: 0 }
  }
  const durationSec = Math.max(a[a.length - 1], b[b.length - 1]) + opts.maxLagMs / 1000 + 1
  const bins = Math.ceil((durationSec * 1000) / opts.binMs)
  const maxLagBins = Math.floor(opts.maxLagMs / opts.binMs)
  const envA = envelope(a, opts.binMs, bins)
  const envB = envelope(b, opts.binMs, bins)
  const scores = correlate(envA, envB, maxLagBins)
  let best = scores[0]
  for (const s of scores) if (s.score > best.score) best = s
  if (!best.score) {
    return { ...base, status: 'unmatched', reason: 'no-correlation', candidateOffsetMs: null, confidence: 0 }
  }
  // Second-best peak outside the adjacency of the best (periodic ambiguity).
  let second = 0
  for (const s of scores) {
    if (Math.abs(s.lag - best.lag) > 2 && s.score > second) second = s.score
  }
  const peakRatio = second > 0 ? best.score / second : Infinity
  // Parabolic refinement around the peak.
  const idx = scores.indexOf(best)
  let refinedLagBins = best.lag
  if (idx > 0 && idx < scores.length - 1) {
    const y0 = scores[idx - 1].score, y1 = best.score, y2 = scores[idx + 1].score
    const denom = y0 - 2 * y1 + y2
    if (denom !== 0) refinedLagBins = best.lag + 0.5 * (y0 - y2) / denom
  }
  const coarseOffsetMs = refinedLagBins * opts.binMs
  const pairs = matchOnsets(a, b, coarseOffsetMs, opts.matchToleranceMs)
  const matchedFraction = pairs.length / Math.min(a.length, b.length)
  const confidence = Number(Math.min(1,
    0.55 * matchedFraction + 0.45 * Math.min(1, (peakRatio - 1) / 1.5)).toFixed(4))
  const diag = {
    candidateOffsetMs: Number(coarseOffsetMs.toFixed(3)),
    peakRatio: peakRatio === Infinity ? null : Number(peakRatio.toFixed(3)),
    matchedCount: pairs.length,
    matchedFraction: Number(matchedFraction.toFixed(4)),
    confidence,
  }
  if (peakRatio < opts.minPeakRatio) {
    return { ...base, status: 'unmatched', reason: 'ambiguous-periodic-peak', ...diag }
  }
  if (matchedFraction < opts.minMatchedFraction) {
    return { ...base, status: 'unmatched', reason: 'matched-fraction-below-gate', ...diag }
  }
  const offsetMs = Number(median(pairs.map(p => p.residualMs)).toFixed(3))
  const drift = classifyDrift(pairs, opts)
  return {
    ...base,
    status: 'matched',
    offsetMs,
    ...drift,
    peakRatio: diag.peakRatio,
    matchedCount: pairs.length,
    matchedFraction: diag.matchedFraction,
    confidence,
    signConvention: 'positive offsetMs means track B is late; shift B by -offsetMs',
  }
}

/**
 * P95 absolute alignment error against manually verified references.
 * results/references are parallel arrays; unmatched results are counted
 * separately and never excluded silently or treated as zero error.
 */
export function evaluateSyncError(results = [], references = []) {
  const errors = []
  let unmatchedCount = 0
  let missingReferenceCount = 0
  const n = Math.max(results.length, references.length)
  for (let i = 0; i < n; i++) {
    const r = results[i]
    const ref = references[i]
    if (!r || r.status !== 'matched' || !Number.isFinite(r.offsetMs)) { unmatchedCount++; continue }
    if (!ref || !Number.isFinite(ref.offsetMs)) { missingReferenceCount++; continue }
    errors.push(Math.abs(r.offsetMs - ref.offsetMs))
  }
  errors.sort((x, y) => x - y)
  const p95 = errors.length
    ? Number(errors[Math.min(errors.length - 1, Math.ceil(0.95 * errors.length) - 1)].toFixed(3))
    : null
  return {
    status: errors.length ? 'evaluated' : 'not_evaluated',
    p95AlignmentErrorMs: p95,
    evaluatedCount: errors.length,
    unmatchedCount,
    missingReferenceCount,
    note: 'synthetic/reference-set metric only; report real-audio P95 separately',
  }
}
