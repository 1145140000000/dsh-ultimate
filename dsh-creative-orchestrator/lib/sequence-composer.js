import { clampValue } from './core/spec-engine.js'
/**
 * Remotion-style Multi-Shot Sequence Engine.
 *
 * Schedules multiple heterogeneous micro-shots inside a single deterministic
 * `window.renderFrame(t)` HTML document using <Sequence>-style frame ranges,
 * with overlapping 4–6 frame Whip-Pan / RGB-Split / Iris-Zoom transition bridges.
 */

import { COLOR_LOCKS, resolveColorLock } from './micro-shot-director.js'
import { buildPhrasePacedCutPlan } from './audio-analysis.js'

const DEFAULT_SHOTS = [
  { kind: 'kinetic-type', title: 'FUTURE', subtitle: '01 // SEQUENCE', durationSec: 1.5, transitionOut: 'whipPanBlur' },
  { kind: 'split-grid', title: 'PRISM', cells: ['01', 'AE', '3D', 'FX'], durationSec: 1.5, transitionOut: 'rgbSplitFlash' },
  { kind: 'os-window', title: 'INSTALL.EXE', subtitle: 'LOADING TOMORROW', durationSec: 1.5, transitionOut: 'irisZoom' },
  { kind: 'hybrid-ring', title: 'ARRIVED', subtitle: '128 BPM // DSH', durationSec: 1.5, transitionOut: 'whipPanBlur' },
]

const AUTO_KINDS = ['lyric-room-3d', 'lyric-filmstrip-no', 'lyric-petals-wave', 'klein-collage-orb', 'lorenz-vortex', 'optical-telemetry-hud', 'duotone-vector-morph', 'white-collage-cutout', 'gothic-astrolabe', 'origami-ring-stage', 'gallery-frame-25d', 'pastel-anime-grid', 'holographic-sticker-archive', 'cyber-vogue-slitscan', 'pixel-orbit-studio', 'wireframe-3d-monolith', 'fable-radial-type', 'tierlist-pixel-board', 'prism-beam', 'pip-3d-inset', 'wireframe-globe', 'split-triptych', 'tesseract-4d', 'split-grid', 'clock-radar', 'cyber-helix']
const AUTO_TRANSITIONS = ['ae3dCameraWhip', 'aeFilmstripRoll', 'aeSplineFlowFollow', 'aePerspectivePortal', 'aeMotionSliceDrift', 'aeDepthParallaxRack', 'slitScanWipe', 'ribbonDiagonalWipe']
const KINDS_3D = new Set(['lyric-room-3d', 'pip-3d-inset', 'wireframe-globe', 'tesseract-4d', 'lorenz-vortex', 'origami-ring-stage', 'gallery-frame-25d', 'gothic-astrolabe', 'pixel-orbit-studio', 'wireframe-3d-monolith', 'split-triptych', 'hybrid-ring'])

function hashSeqSeed(input) {
  const s = String(input ?? 'dsh-seq-v1')
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32Seq(seedInt) {
  let t = seedInt >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function createEntropySelector(pool, rng, cooldown = 2) {
  const items = [...pool]
  const counts = new Map(items.map(item => [item, 0]))
  const history = []
  return () => {
    if (items.length === 0) return null
    if (items.length === 1) {
      counts.set(items[0], (counts.get(items[0]) || 0) + 1)
      history.push(items[0])
      return items[0]
    }
    const win = Math.min(cooldown, items.length - 1)
    const blocked = new Set(history.slice(-win))
    let candidates = items.filter(item => !blocked.has(item))
    if (!candidates.length) {
      const last = history[history.length - 1]
      candidates = items.filter(item => item !== last)
    }
    let minCount = Infinity
    for (const c of candidates) {
      const cnt = counts.get(c) || 0
      if (cnt < minCount) minCount = cnt
    }
    const leastUsed = candidates.filter(c => (counts.get(c) || 0) === minCount)
    const picked = leastUsed[Math.floor(rng() * leastUsed.length) % leastUsed.length]
    counts.set(picked, (counts.get(picked) || 0) + 1)
    history.push(picked)
    return picked
  }
}

function resolveShotEntrance(kind, expressionMode = 'auto') {
  if (expressionMode === '2d-hypercut') return { dimension: '2d', entranceMode: 'fast-cut' }
  if (expressionMode === '3d-staggered') return { dimension: '3d', entranceMode: 'staggered-3d' }
  const is3d = KINDS_3D.has(String(kind || ''))
  return { dimension: is3d ? '3d' : '2d', entranceMode: is3d ? 'staggered-3d' : 'fast-cut' }
}

export function buildShotsFromLyricsOrDuration({
  topic = 'SIGNAL',
  durationSec = 12,
  bpm = 128,
  lyricCues = [],
  cadence = 'narrative',
  onsetTimes = [],
  seed = 'dsh-seq-v1',
} = {}) {
  const beatSec = 60 / Math.max(60, Math.min(220, Number(bpm) || 128))
  const baseShotDur = cadence === 'hypercut'
    ? Math.max(0.25, Math.min(0.4, Number((beatSec * 0.7).toFixed(3))))
    : cadence === 'architectural'
      ? Math.max(4.0, Math.min(8.0, Number((beatSec * 8).toFixed(3))))
      : Math.max(1.0, Math.min(2.2, Number((beatSec * 2.5).toFixed(3))))
  const rawCues = Array.isArray(lyricCues) ? lyricCues : []
  const warnings = []
  const cues = rawCues.filter(c => c && c.text)
  if (rawCues.length > 0) {
    for (let ci = 0; ci < rawCues.length; ci++) {
      const c = rawCues[ci]
      if (!c || typeof c !== 'object') { warnings.push(`lyricCues[${ci}]: expected object`); continue }
      const extraKeys = Object.keys(c).filter(k => !['text', 'startSec', 'endSec', 'at', 'subtitle', 'kind'].includes(k))
      if (extraKeys.length > 0) {
        warnings.push(`lyricCues[${ci}]: unrecognized field(s) [${extraKeys.join(', ')}]; expected {text, startSec, endSec}`)
      }
      if (c.at !== undefined && c.startSec === undefined && Number.isFinite(Number(c.at))) {
        warnings.push(`lyricCues[${ci}]: mapped alias "at" -> "startSec"`)
      }
      const effStart = Number.isFinite(Number(c.startSec)) ? Number(c.startSec) : (Number.isFinite(Number(c.at)) ? Number(c.at) : NaN)
      if (!Number.isFinite(effStart)) {
        warnings.push(`lyricCues[${ci}]: missing numeric startSec/at; falling back to even duration`)
      }
    }
  }
  const rng = mulberry32Seq(hashSeqSeed(`${seed}:${topic}:${cadence}`))
  const pickKind = createEntropySelector(AUTO_KINDS, rng, 2)
  const pickTransition = createEntropySelector(AUTO_TRANSITIONS, rng, 2)
  if (cues.length) {
    const totalTarget = Math.max(1, Number(durationSec) || 12)
    const starts = cues.map(c => Number.isFinite(Number(c.startSec)) ? Number(c.startSec) : (Number.isFinite(Number(c.at)) ? Number(c.at) : NaN))
    const mapped = cues.map((c, ci) => {
      const words = String(c.text).trim().split(/\s+/).slice(0, 4)
      const s = starts[ci]
      const e = Number.isFinite(Number(c.endSec)) ? Number(c.endSec) : (Number.isFinite(starts[ci + 1]) && Number.isFinite(s) && starts[ci + 1] > s ? starts[ci + 1] : (Number.isFinite(s) ? Math.max(s + 0.5, totalTarget) : NaN))
      const rawDur = (Number.isFinite(s) && Number.isFinite(e) && e > s) ? (e - s) : (totalTarget / cues.length)
      const dur = Math.max(0.4, Math.min(totalTarget, rawDur || baseShotDur))
      return {
        kind: pickKind(),
        title: words.slice(0, 2).join(' ').toUpperCase(),
        subtitle: String(c.text).slice(0, 48),
        cells: words.length >= 4 ? words : [words[0] || '01', 'AE', 'FX', words[1] || 'BPM'],
        durationSec: Number(dur.toFixed(3)),
        transitionOut: pickTransition(),
      }
    })
    mapped.warnings = warnings
    return mapped
  }
  if (cadence === 'phrase-onset' || (Array.isArray(onsetTimes) && onsetTimes.length > 0)) {
    const plan = buildPhrasePacedCutPlan({ durationSec: Number(durationSec) || 12, onsetTimes, bpm })
    return plan.cuts.map((cut, i) => ({
      kind: pickKind(),
      title: `${String(topic).split(/\s+/)[0].toUpperCase()} // ${String(i + 1).padStart(2, '0')}`,
      subtitle: `${cut.phase === 'climax-burst' ? 'CLIMAX' : 'HOLD'} // ${Math.round(bpm)} BPM`,
      cells: [`0${(i % 9) + 1}`, cut.phase === 'climax-burst' ? 'BURST' : 'HOLD', '3D', 'FX'],
      durationSec: cut.durationSec,
      phase: cut.phase,
      snappedToOnset: cut.snappedToOnset,
      transitionOut: pickTransition(),
    }))
  }
  const shots = []
  let t = 0
  let i = 0
  const targetDur = Math.max(4, Number(durationSec) || 12)
  while (t < targetDur - 0.2) {
    const d = Math.min(baseShotDur, targetDur - t)
    shots.push({
      kind: pickKind(),
      title: `${String(topic).split(/\s+/)[0].toUpperCase()} // ${String(i + 1).padStart(2, '0')}`,
      subtitle: `${Math.round(bpm)} BPM // MICRO-CUT`,
      cells: [`0${(i % 9) + 1}`, 'AE', '3D', 'FX'],
      durationSec: Number(Math.max(0.22, d).toFixed(3)),
      transitionOut: pickTransition(),
    })
    t += d
    i++
  }
  return shots
}


const KINDS_2D = AUTO_KINDS.filter(k => !KINDS_3D.has(k))
const KINDS_3D_LIST = AUTO_KINDS.filter(k => KINDS_3D.has(k))

function shannonEntropy(values) {
  if (!values.length) return { bits: 0, normalized: 0, unique: 0 }
  const counts = new Map()
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1)
  const n = values.length
  let bits = 0
  for (const c of counts.values()) {
    const p = c / n
    bits -= p * Math.log2(p)
  }
  const maxBits = counts.size > 1 ? Math.log2(counts.size) : 0
  return {
    bits: Number(bits.toFixed(4)),
    normalized: maxBits > 0 ? Number((bits / maxBits).toFixed(4)) : (values.length === 1 ? 1 : 0),
    unique: counts.size,
  }
}

export function evaluateSequenceEntropy(shotsOrTimeline = []) {
  const shots = Array.isArray(shotsOrTimeline)
    ? shotsOrTimeline
    : (Array.isArray(shotsOrTimeline?.shots) ? shotsOrTimeline.shots : [])
  const kinds = shots.map(s => String(s?.kind || '')).filter(Boolean)
  const transitions = shots.map(s => String(s?.transitionOut || '')).filter(Boolean)
  const dims = shots.map(s => String(s?.dimension || resolveShotEntrance(s?.kind).dimension))

  let consecutiveKindRepeats = 0
  let consecutiveTransitionRepeats = 0
  let pingPongKindLoops = 0
  let maxSameDimensionRun = dims.length ? 1 : 0
  let curDimRun = dims.length ? 1 : 0

  for (let i = 1; i < shots.length; i++) {
    if (kinds[i] && kinds[i] === kinds[i - 1]) consecutiveKindRepeats++
    if (transitions[i] && transitions[i] === transitions[i - 1]) consecutiveTransitionRepeats++
    if (dims[i] === dims[i - 1]) {
      curDimRun++
      if (curDimRun > maxSameDimensionRun) maxSameDimensionRun = curDimRun
    } else {
      curDimRun = 1
    }
    if (i >= 3 && kinds[i] === kinds[i - 2] && kinds[i - 1] === kinds[i - 3] && kinds[i] !== kinds[i - 1]) {
      pingPongKindLoops++
    }
  }

  const kindStats = shannonEntropy(kinds)
  const transitionStats = shannonEntropy(transitions)
  const issues = []
  if (consecutiveKindRepeats > 0) issues.push('consecutive-kind-repeat')
  if (consecutiveTransitionRepeats > 0) issues.push('consecutive-transition-repeat')
  if (pingPongKindLoops > 0) issues.push('ping-pong-kind-loop')
  if (shots.length >= 4 && maxSameDimensionRun >= 3) issues.push('monotonous-dimension-streak')
  if (shots.length >= 4 && kindStats.normalized < 0.75) issues.push('low-kind-entropy')

  return {
    passed: issues.length === 0,
    shotCount: shots.length,
    kindEntropy: kindStats.bits,
    normalizedKindEntropy: kindStats.normalized,
    uniqueKindsUsed: kindStats.unique,
    transitionEntropy: transitionStats.bits,
    normalizedTransitionEntropy: transitionStats.normalized,
    uniqueTransitionsUsed: transitionStats.unique,
    consecutiveKindRepeats,
    consecutiveTransitionRepeats,
    pingPongKindLoops,
    maxSameDimensionRun,
    issues,
  }
}

export function enforceShotDiversity(shots = [], options = {}) {
  const list = Array.isArray(shots) ? shots.map(s => ({ ...(s || {}) })) : []
  if (Array.isArray(shots?.warnings)) list.warnings = [...shots.warnings]
  if (list.length < 2) return list
  const cooldown = Math.max(1, Math.min(4, Number(options.cooldown) || 2))
  const kindCounts = new Map()
  const transCounts = new Map()
  for (const s of list) {
    if (s.kind) kindCounts.set(String(s.kind), (kindCounts.get(String(s.kind)) || 0) + 1)
    if (s.transitionOut) transCounts.set(String(s.transitionOut), (transCounts.get(String(s.transitionOut)) || 0) + 1)
  }

  let sameDimStreak = 1
  const kindHistory = [String(list[0].kind || 'kinetic-type')]
  const transHistory = [String(list[0].transitionOut || AUTO_TRANSITIONS[0])]

  const pickBalancedFrom = (pool, history, counts, prevItem) => {
    const recent = new Set(history.slice(-cooldown))
    let candidates = pool.filter(item => !recent.has(item))
    if (!candidates.length) candidates = pool.filter(item => item !== prevItem)
    if (!candidates.length) candidates = [...pool]
    candidates.sort((a, b) => (counts.get(a) || 0) - (counts.get(b) || 0))
    return candidates[0]
  }

  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1]
    const curr = list[i]
    const prevKind = String(prev.kind || 'kinetic-type')
    const currKind = String(curr.kind || 'kinetic-type')
    const prevDim = resolveShotEntrance(prevKind, prev.entranceMode === 'staggered-3d' ? '3d-staggered' : (prev.entranceMode === 'fast-cut' ? '2d-hypercut' : 'auto')).dimension
    const currDim = resolveShotEntrance(currKind, curr.entranceMode === 'staggered-3d' ? '3d-staggered' : (curr.entranceMode === 'fast-cut' ? '2d-hypercut' : 'auto')).dimension
    const prevStreak = sameDimStreak
    if (prevDim === currDim) sameDimStreak++
    else sameDimStreak = 1

    const needBreakStreak = sameDimStreak >= 3
    const inKindCooldown = list.length >= 4 && kindHistory.slice(-cooldown).includes(currKind)
    const isPingPong = i >= 3 && currKind === kindHistory[i - 2] && kindHistory[i - 1] === kindHistory[i - 3] && currKind !== kindHistory[i - 1]

    if (currKind === prevKind || needBreakStreak || inKindCooldown || isPingPong) {
      const want3d = needBreakStreak ? (prevDim === '2d') : (currDim === '3d' || i % 2 === 0)
      const pool = want3d ? KINDS_3D_LIST : KINDS_2D
      const candidate = pickBalancedFrom(pool, kindHistory, kindCounts, prevKind)
      if (!curr.originalKind) curr.originalKind = currKind
      curr.kind = candidate
      curr.dimension = want3d ? '3d' : '2d'
      curr.entranceMode = want3d ? 'staggered-3d' : 'fast-cut'
      curr.diversityAdjusted = true
      curr.revisionReason = needBreakStreak
        ? 'dimension-streak-break'
        : (isPingPong || inKindCooldown ? 'anti-roulette-cooldown' : 'consecutive-duplicate-kind')
      kindCounts.set(candidate, (kindCounts.get(candidate) || 0) + 1)
      sameDimStreak = curr.dimension === prevDim ? prevStreak + 1 : 1
    }
    kindHistory.push(String(curr.kind || currKind))

    const prevTrans = transHistory[transHistory.length - 1]
    const currTrans = String(curr.transitionOut || '')
    if (currTrans && currTrans === prevTrans) {
      const nextTrans = pickBalancedFrom(AUTO_TRANSITIONS, transHistory, transCounts, prevTrans)
      curr.originalTransitionOut = currTrans
      curr.transitionOut = nextTrans
      transCounts.set(nextTrans, (transCounts.get(nextTrans) || 0) + 1)
    }
    transHistory.push(String(curr.transitionOut || AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length]))
  }
  return list
}

export function snapTimelineToBeats(shots = [], beatData = null, opts = {}) {
  const list = Array.isArray(shots) ? shots.map(s => ({ ...(s || {}) })) : []
  if (!list.length) {
    return { ok: true, shots: [], snappedCount: 0, skippedCount: 0, maxShiftSec: 0, beatSource: 'none', totalDurationSec: 0, shifts: [] }
  }
  const toleranceSec = Math.max(0, Number.isFinite(Number(opts?.toleranceSec)) ? Number(opts.toleranceSec) : 0.18)
  const minShotDurationSec = Math.max(0.05, Number.isFinite(Number(opts?.minShotDurationSec)) ? Number(opts.minShotDurationSec) : 0.25)
  const preferDownbeats = Boolean(opts?.preferDownbeats)

  const boundaries = [0]
  for (const s of list) {
    const dur = Math.max(0.01, Number(s?.durationSec) || 0.33)
    boundaries.push(boundaries[boundaries.length - 1] + dur)
  }
  const totalDurationSec = boundaries[boundaries.length - 1]

  const normalizeTimes = arr => {
    if (!Array.isArray(arr)) return []
    const out = []
    for (const item of arr) {
      const val = typeof item === 'number' ? item : Number(item?.timeSec ?? item?.time ?? item?.t)
      if (Number.isFinite(val) && val > 0 && val < totalDurationSec) out.push(val)
    }
    return [...new Set(out.map(v => Number(v.toFixed(6))))].sort((a, b) => a - b)
  }

  let beatTimes = []
  let downbeatTimes = []
  let beatSource = 'none'

  if (Array.isArray(beatData)) {
    beatTimes = normalizeTimes(beatData)
    if (beatTimes.length) beatSource = 'beats'
  } else if (beatData && typeof beatData === 'object') {
    downbeatTimes = normalizeTimes(beatData.downbeats)
    const explicitBeatTimesSec = normalizeTimes(beatData.beatTimesSec)
    const explicitBeats = normalizeTimes(beatData.beats)
    if (preferDownbeats && downbeatTimes.length) {
      beatTimes = downbeatTimes
      beatSource = 'downbeats'
    } else if (explicitBeatTimesSec.length) {
      beatTimes = explicitBeatTimesSec
      beatSource = 'beatTimesSec'
    } else if (explicitBeats.length) {
      beatTimes = explicitBeats
      beatSource = 'beats'
    } else if (downbeatTimes.length) {
      beatTimes = downbeatTimes
      beatSource = 'downbeats'
    } else {
      const bpm = Number(beatData.bpm)
      if (Number.isFinite(bpm) && bpm >= 30 && bpm <= 300) {
        const beatSec = 60 / bpm
        const offsetSec = Number.isFinite(Number(beatData.offsetSec)) ? Number(beatData.offsetSec) : 0
        const gen = []
        let k = 0
        while (k < 10000) {
          const t = offsetSec + k * beatSec
          if (t >= totalDurationSec) break
          if (t > 0) gen.push(Number(t.toFixed(6)))
          k++
        }
        if (gen.length) {
          beatTimes = gen
          beatSource = 'bpm-grid'
        }
      }
    }
  }

  if (beatSource === 'none' || !beatTimes.length) {
    const hadInputBeats = Array.isArray(beatData)
      ? beatData.length > 0
      : Boolean(beatData && typeof beatData === 'object' && ((Array.isArray(beatData.beatTimesSec) && beatData.beatTimesSec.length > 0) || (Array.isArray(beatData.beats) && beatData.beats.length > 0) || (Array.isArray(beatData.downbeats) && beatData.downbeats.length > 0)))
    return {
      ok: true,
      shots: list,
      snappedCount: 0,
      skippedCount: Math.max(0, list.length - 1),
      maxShiftSec: 0,
      beatSource: 'none',
      reason: hadInputBeats ? 'no-beats-within-timeline-duration' : 'missing-beat-data',
      totalDurationSec: Number(totalDurationSec.toFixed(6)),
      shifts: [],
    }
  }

  const findNearestWithin = (arr, target, tol) => {
    let best = null
    let bestDist = Infinity
    for (const t of arr) {
      const d = Math.abs(t - target)
      if (d < bestDist) {
        bestDist = d
        best = t
      }
    }
    return best !== null && bestDist <= tol ? { time: best, shift: best - target, absShift: bestDist } : null
  }

  const newBoundaries = [0]
  let snappedCount = 0
  let skippedCount = 0
  let maxShiftSec = 0
  const shifts = []
  const n = list.length
  const effectiveMinShotDurationSec = Math.min(minShotDurationSec, totalDurationSec / n)
  const minShotDurationClamped = effectiveMinShotDurationSec < minShotDurationSec - 1e-9

  for (let i = 1; i < n; i++) {
    const orig = boundaries[i]
    const prevBound = newBoundaries[i - 1]
    const minBound = prevBound + effectiveMinShotDurationSec
    const maxBound = totalDurationSec - (n - i) * effectiveMinShotDurationSec

    let match = null
    if (preferDownbeats && downbeatTimes.length) {
      match = findNearestWithin(downbeatTimes, orig, toleranceSec)
    }
    if (!match) {
      match = findNearestWithin(beatTimes, orig, toleranceSec)
    }

    if (match && match.time >= minBound && match.time <= maxBound) {
      newBoundaries.push(match.time)
      snappedCount++
      if (match.absShift > maxShiftSec) maxShiftSec = match.absShift
      shifts.push({ boundaryIndex: i, fromSec: Number(orig.toFixed(6)), toSec: Number(match.time.toFixed(6)), shiftSec: Number(match.shift.toFixed(6)), snapped: true })
    } else {
      const clamped = clampValue(orig, minBound, maxBound)
      newBoundaries.push(clamped)
      skippedCount++
      shifts.push({ boundaryIndex: i, fromSec: Number(orig.toFixed(6)), toSec: Number(clamped.toFixed(6)), shiftSec: Number((clamped - orig).toFixed(6)), snapped: false })
    }
  }
  newBoundaries.push(totalDurationSec)

  const outShots = list.map((s, i) => {
    const dur = Number((newBoundaries[i + 1] - newBoundaries[i]).toFixed(6))
    const shiftInfo = i > 0 ? shifts[i - 1] : null
    return {
      ...s,
      durationSec: dur,
      ...(shiftInfo ? { snappedToBeat: shiftInfo.snapped, beatShiftSec: shiftInfo.shiftSec } : {}),
    }
  })

  // Keep exact total duration sum within floating-point precision
  const sumExceptLast = outShots.slice(0, -1).reduce((acc, s) => acc + s.durationSec, 0)
  outShots[outShots.length - 1].durationSec = Number(Math.max(0.01, totalDurationSec - sumExceptLast).toFixed(6))

  return {
    ok: true,
    shots: outShots,
    snappedCount,
    skippedCount,
    maxShiftSec: Number(maxShiftSec.toFixed(6)),
    beatSource,
    toleranceSec,
    minShotDurationSec: Number(effectiveMinShotDurationSec.toFixed(6)),
    ...(minShotDurationClamped ? { minShotDurationClamped: true, requestedMinShotDurationSec: minShotDurationSec } : {}),
    totalDurationSec: Number(totalDurationSec.toFixed(6)),
    shifts,
  }
}

export function compileSequenceTimeline({
  shots = null,
  directorShots = null,
  topic = 'FUTURE',
  durationSec = null,
  bpm = 128,
  lyricCues = [],
  cadence = 'narrative',
  expressionMode = 'auto',
  staggerStepSec = 0.14,
  onsetTimes = [],
  fps = 30,
  transitionFrames = 10,
  enforceDiversity = true,
  beatSync = null,
  seed = 'dsh-seq-v1',
} = {}) {
  const safeFps = Math.max(1, Math.min(120, Number(fps) || 30))
  const transF = Math.max(0, Math.min(30, Number(transitionFrames) || 10))
  let shotSource = 'default-shots'
  let rawList = DEFAULT_SHOTS
  const normalizeDirectorShot = (ds, idx, total) => {
    const dsFps = Number(ds?.fps) || safeFps
    const fr = Array.isArray(ds?.frameRange) ? ds.frameRange : null
    const endEx = Number.isFinite(Number(ds?.endFrameExclusive)) ? Number(ds.endFrameExclusive) : (Number.isFinite(Number(ds?.endFrame)) ? Number(ds.endFrame) : NaN)
    const startF = Number.isFinite(Number(ds?.startFrame)) ? Number(ds.startFrame) : NaN
    const durFromFrames = fr && fr.length === 2
      ? (Number(fr[1]) - Number(fr[0])) / dsFps
      : (Number.isFinite(endEx) && Number.isFinite(startF) && endEx > startF ? (endEx - startF) / dsFps : NaN)
    const dur = Number.isFinite(Number(ds?.durationSec)) && Number(ds.durationSec) > 0
      ? Number(ds.durationSec)
      : (Number.isFinite(durFromFrames) && durFromFrames > 0 ? durFromFrames : Math.max(0.5, (Number(durationSec) || 6) / Math.max(1, total)))
    const vgMode = ds?.visualGrammar?.mode || ds?.mode || null
    return {
      ...ds,
      kind: ds?.kind || vgMode || 'kinetic-type',
      ...(vgMode ? { sourceMode: vgMode } : {}),
      title: ds?.title || ds?.purpose || ds?.id || `SHOT ${idx + 1}`,
      durationSec: Number(dur.toFixed(6)),
    }
  }
  const looksLikeDirectorArray = arr => Array.isArray(arr) && arr.length > 0 && arr.some(x => x && (x.endFrameExclusive !== undefined || x.visualGrammar?.mode))
  if (Array.isArray(shots) && shots.length) {
    if (looksLikeDirectorArray(shots)) {
      shotSource = 'director-shots'
      rawList = shots.map((ds, idx) => normalizeDirectorShot(ds, idx, shots.length))
    } else {
      shotSource = 'explicit-shots'
      rawList = shots
    }
  } else if (Array.isArray(directorShots) && directorShots.length) {
    shotSource = 'director-shots'
    rawList = directorShots.map((ds, idx) => normalizeDirectorShot(ds, idx, directorShots.length))
  } else if (Array.isArray(lyricCues) && lyricCues.length) {
    shotSource = 'lyric-cues'
    rawList = buildShotsFromLyricsOrDuration({ topic, durationSec: durationSec || 12, bpm, lyricCues, cadence, onsetTimes, seed })
  } else if (durationSec) {
    shotSource = 'duration-auto'
    rawList = buildShotsFromLyricsOrDuration({ topic, durationSec: durationSec || 12, bpm, lyricCues, cadence, onsetTimes, seed })
  }
  let list = enforceDiversity !== false ? enforceShotDiversity(rawList) : rawList
  let beatSyncResult = null
  if (beatSync) {
    const bsObj = typeof beatSync === 'object' ? beatSync : { bpm }
    const bsData = {
      ...(Number.isFinite(Number(bsObj.bpm ?? bpm)) ? { bpm: Number(bsObj.bpm ?? bpm) } : {}),
      ...(bsObj.beatTimesSec ? { beatTimesSec: bsObj.beatTimesSec } : {}),
      ...(bsObj.beats ? { beats: bsObj.beats } : {}),
      ...(bsObj.downbeats ? { downbeats: bsObj.downbeats } : {}),
      ...(bsObj.offsetSec !== undefined ? { offsetSec: bsObj.offsetSec } : {}),
    }
    const bsOpts = {
      ...(bsObj.toleranceSec !== undefined ? { toleranceSec: bsObj.toleranceSec } : {}),
      ...(bsObj.minShotDurationSec !== undefined ? { minShotDurationSec: bsObj.minShotDurationSec } : {}),
      ...(bsObj.preferDownbeats !== undefined ? { preferDownbeats: bsObj.preferDownbeats } : {}),
    }
    beatSyncResult = snapTimelineToBeats(list, bsData, bsOpts)
    list = beatSyncResult.shots
  }

  const compiled = []
  let cursorFrame = 0
  for (let i = 0; i < list.length; i++) {
    const s = list[i] || {}
    const durSec = Math.max(0.22, Number(s.durationSec) || 0.33)
    const durationInFrames = Math.max(2, Math.round(durSec * safeFps))
    const fromFrame = cursorFrame
    const endFrame = fromFrame + durationInFrames
    const resolved = resolveShotEntrance(s.kind, s.entranceMode ? (s.entranceMode === 'staggered-3d' ? '3d-staggered' : '2d-hypercut') : expressionMode)
    compiled.push({
      index: i,
      kind: String(s.kind || 'kinetic-type'),
      ...(s.originalKind ? { originalKind: s.originalKind } : {}),
      ...(s.sourceMode ? { sourceMode: s.sourceMode } : {}),
      ...(s.diversityAdjusted ? { diversityAdjusted: true, revisionReason: s.revisionReason || 'diversity-gate' } : {}),
      dimension: s.dimension || resolved.dimension,
      entranceMode: s.entranceMode || resolved.entranceMode,
      staggerStepSec: Number(staggerStepSec) || 0.14,
      title: String(s.title || `SHOT ${i + 1}`),
      subtitle: String(s.subtitle || ''),
      cells: Array.isArray(s.cells) ? s.cells.slice(0, 4) : ['01', '02', '03', '04'],
      imageDataUri: typeof s.imageDataUri === 'string' && s.imageDataUri.startsWith('data:') ? s.imageDataUri : null,
      crop: s.crop && typeof s.crop === 'object' ? s.crop : null,
      focusPoint: s.focusPoint && typeof s.focusPoint === 'object' ? { xPct: Math.max(0, Math.min(100, Number(s.focusPoint.xPct ?? 50))), yPct: Math.max(0, Math.min(100, Number(s.focusPoint.yPct ?? 50))) } : { xPct: 50, yPct: 50 },
      fromFrame,
      endFrame,
      durationInFrames,
      transitionOut: String(s.transitionOut || AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length]),
      overlapStartFrame: Math.max(fromFrame, endFrame - transF),
    })
    cursorFrame = endFrame
  }

  const revisions = compiled
    .filter(x => x.diversityAdjusted)
    .map(x => ({ index: x.index, field: 'kind', from: x.originalKind, to: x.kind, reason: x.revisionReason }))
  const warnings = [
    ...(Array.isArray(rawList?.warnings) ? rawList.warnings : []),
    ...(Array.isArray(list?.warnings) && list !== rawList ? [] : []),
    ...revisions.map(r => `KIND_REWRITTEN[${r.index}]: ${r.from} -> ${r.to} (${r.reason})`),
  ]
  const entropyReport = evaluateSequenceEntropy(compiled)
  const degradedShots = []
  for (const cs of compiled) {
    if ((cs.kind === 'full-bleed-footage' || cs.originalKind === 'full-bleed-footage') && !cs.imageDataUri) {
      cs.degraded = true
      cs.degradedReason = 'missing-media-for-full-bleed-footage'
      degradedShots.push({ index: cs.index, kind: cs.kind, reason: cs.degradedReason })
      warnings.push(`DEGRADED_FULL_BLEED_FOOTAGE[${cs.index}]: missing imageDataUri for full-bleed-footage`)
    }
  }
  const overlapCheckpoints = compiled.slice(0, -1).map(cs => ({
    index: cs.index,
    overlapStartFrame: cs.overlapStartFrame,
    midOverlapFrame: Math.round((cs.overlapStartFrame + cs.endFrame) / 2),
    endFrame: cs.endFrame,
  }))
  const ghostingRisks = []
  for (let i = 0; i < compiled.length - 1; i++) {
    const a = compiled[i]
    const b = compiled[i + 1]
    const overlapLen = Math.max(0, a.endFrame - a.overlapStartFrame)
    if (overlapLen > 0 && a.subtitle && b.subtitle) {
      ghostingRisks.push({
        fromIndex: i,
        toIndex: i + 1,
        overlapStartFrame: a.overlapStartFrame,
        endFrame: a.endFrame,
        overlapFrames: overlapLen,
        reason: 'adjacent-shots-both-carry-subtitles-during-overlap',
      })
    }
  }
  const transitionOverlapAudit = {
    ok: ghostingRisks.length === 0,
    overlapCount: overlapCheckpoints.length,
    ghostingRisks,
    checkpoints: overlapCheckpoints,
    note: ghostingRisks.length ? 'Adjacent subtitles overlap during transition window; fade/crop out outgoing subtitle before overlapStartFrame.' : 'No subtitle ghosting risk detected across transition overlap windows.',
  }
  if (ghostingRisks.length > 0) {
    warnings.push(`TRANSITION_SUBTITLE_GHOSTING_RISK: ${ghostingRisks.length} overlap window(s)`)
  }
  const diversityRewrites = revisions.map(r => ({ index: r.index, from: r.from, to: r.to, reason: r.reason }))
  const degradationReasons = [
    ...degradedShots.map(d => `${d.kind}[${d.index}]:${d.reason}`),
    ...(ghostingRisks.length ? [`subtitle-ghosting-risk:${ghostingRisks.length}`] : []),
  ]
  const degradations = [
    ...degradedShots.map(d => ({ source: 'sequence', code: 'MISSING_MEDIA_FULL_BLEED', shotIndex: d.index, kind: d.kind, reason: d.reason, fallback: 'graphic-background' })),
    ...(ghostingRisks.length ? [{ source: 'sequence', code: 'SUBTITLE_GHOSTING_RISK', count: ghostingRisks.length, reason: 'adjacent-subtitles-overlap-in-transition', fallback: 'warn-only' }] : []),
  ]
  const degradationSummary = {
    degraded: degradationReasons.length > 0,
    count: degradationReasons.length,
    reasons: degradationReasons,
  }
  return {
    ok: true,
    shotSource,
    diversityRewrites,
    degradedShots,
    degradations,
    degradationSummary,
    overlapCheckpoints,
    transitionOverlapAudit,
    fps: safeFps,
    cadence,
    seed,
    transitionFrames: transF,
    totalFrames: cursorFrame,
    totalDurationSec: Number((cursorFrame / safeFps).toFixed(3)),
    shots: compiled,
    revisions,
    entropyReport,
    antiRouletteGate: {
      passed: entropyReport.passed,
      issues: entropyReport.issues,
    },
    ...(beatSyncResult ? { beatSync: {
      snappedCount: beatSyncResult.snappedCount,
      skippedCount: beatSyncResult.skippedCount,
      maxShiftSec: beatSyncResult.maxShiftSec,
      beatSource: beatSyncResult.beatSource,
      toleranceSec: beatSyncResult.toleranceSec,
      minShotDurationSec: beatSyncResult.minShotDurationSec,
    } } : {}),
    ...(warnings.length ? { warnings } : {}),
  }
}

export function buildSequenceTimelineHtml({
  width = 1280,
  height = 720,
  fps = 30,
  shots = null,
  topic = 'FUTURE',
  durationSec = null,
  bpm = 128,
  lyricCues = [],
  cadence = 'narrative',
  expressionMode = 'auto',
  staggerStepSec = 0.14,
  transitionFrames = 10,
  palette = 'klein-paper',
  engine = 'builtin',
  externalHtml = null,
} = {}) {
  if (engine === 'external' && typeof externalHtml === 'string' && externalHtml.trim()) {
    return externalHtml
  }
  const seq = compileSequenceTimeline({ shots, topic, durationSec, bpm, lyricCues, cadence, expressionMode, staggerStepSec, fps, transitionFrames })
  const pal = resolveColorLock(palette)
  const paletteWarning = (palette && pal.id !== palette) ? `Unknown palette "${palette}"; fell back to "${pal.id}"` : null

  const shotLayersHtml = seq.shots.map((s, idx) => {
    const title = s.title.replace(/</g, '&lt;')
    const sub = (s.subtitle || `128 BPM // SHOT 0${idx + 1}`).replace(/</g, '&lt;')
    const pct = Math.min(99, 32 + ((idx * 17) % 67))
    const coord = `${(35 + idx * 0.4).toFixed(2)}°N ${(139 - idx * 0.7).toFixed(2)}°E`
    const isLight = idx % 3 === 1
    const bgCol = isLight ? pal.paper : pal.bg
    const fgCol = isLight ? pal.bg : pal.paper

    if (s.imageDataUri) {
      return `<div class="shot" id="shot_${idx}" style="background:${pal.bg};color:${pal.paper};perspective:1100px;transform-style:preserve-3d;">
        <img class="photo-bg" src="${s.imageDataUri}" style="position:absolute;inset:-5%;width:110%;height:110%;object-fit:cover;filter:contrast(1.08) saturate(1.12);transform:translateZ(-80px) scale(${s.crop ? 1.35 : 1.06});${s.crop ? `clip-path:inset(${Number(s.crop.yPct||0)}% ${Math.max(0, 100 - Number(s.crop.xPct||0) - Number(s.crop.wPct||100))}% ${Math.max(0, 100 - Number(s.crop.yPct||0) - Number(s.crop.hPct||100))}% ${Number(s.crop.xPct||0)}%);transform-origin:${Number(s.crop.xPct||0) + Number(s.crop.wPct||100)/2}% ${Number(s.crop.yPct||0) + Number(s.crop.hPct||100)/2}%;` : ''}" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,8,13,.22) 0%,rgba(6,8,13,.76) 100%);pointer-events:none;"></div>
        <div class="shot-title" style="position:absolute;left:${Math.round(width * 0.05)}px;bottom:${Math.round(height * 0.06)}px;font-size:${Math.round(width * 0.075)}px;font-weight:900;letter-spacing:-.04em;line-height:.95;transform:translateZ(90px);text-shadow:0 10px 30px rgba(0,0,0,.65);">${title}<div style="font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.2em;color:${pal.accent};margin-top:8px;">${sub}</div></div>
      </div>`
    }

    if (s.kind === 'split-triptych') {
      const panes = [s.cells[0] || '3D', title.split(' ')[0] || 'CORE', s.cells[1] || 'FX']
      return `<div class="shot" id="shot_${idx}" style="background:${pal.bg};display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:8px;padding:10px;box-sizing:border-box;perspective:1100px;transform-style:preserve-3d;">
        ${panes.map((txt, pi) => `<div class="tri-pane" data-pane="${pi}" style="position:relative;overflow:hidden;border:1px solid ${pi === 1 ? pal.accent : 'rgba(255,255,255,.16)'};background:${pi === 1 ? pal.bg : (pi === 0 ? pal.accent : pal.paper)};color:${pi === 1 ? pal.paper : (pi === 0 ? pal.paper : pal.bg)};display:flex;align-items:center;justify-content:center;font-size:${pi === 1 ? 64 : 48}px;font-weight:900;letter-spacing:-.04em;transform:translateZ(${pi === 1 ? 45 : -20}px);"><span style="position:absolute;top:12px;left:14px;font:700 10px/1 ui-monospace,monospace;letter-spacing:.18em;opacity:.7;">CAM 0${pi + 1}</span>${String(txt).replace(/</g, '&lt;')}</div>`).join('')}
        <canvas class="hero-canvas" data-kind="tesseract-4d" data-light="0" width="${width}" height="${height}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform:translateZ(70px);"></canvas>
      </div>`
    }

    if (s.kind === 'pip-3d-inset') {
      return `<div class="shot" id="shot_${idx}" style="background:${pal.bg};color:${pal.paper};perspective:1100px;transform-style:preserve-3d;">
        <div style="position:absolute;inset:-40px;background:radial-gradient(circle at 35% 45%, ${pal.accent}44, transparent 58%),linear-gradient(to right,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.06) 1px,transparent 1px);background-size:100% 100%,48px 48px,48px 48px;filter:blur(3px);transform:translateZ(-150px) scale(1.16);"></div>
        <canvas class="hero-canvas" data-kind="wireframe-globe" data-light="0" width="${width}" height="${height}" style="position:absolute;inset:0;width:100%;height:100%;opacity:.42;filter:blur(2px);transform:translateZ(-60px);pointer-events:none;"></canvas>
        <div class="pip-card" style="position:absolute;right:56px;top:72px;width:44%;height:56%;border-radius:16px;overflow:hidden;border:1.5px solid ${pal.accent};background:rgba(8,10,18,.88);box-shadow:0 28px 70px rgba(0,0,0,.72),0 0 32px ${pal.accent}55;transform:perspective(900px) rotateY(-10deg) rotateX(4deg) translateZ(75px);">
          <div style="position:absolute;top:12px;left:16px;z-index:2;font:700 11px/1 ui-monospace,monospace;letter-spacing:.16em;color:${pal.accent};">PIP // 3D FEED 0${idx + 1}</div>
          <canvas class="pip-canvas" width="${Math.round(width * 0.44)}" height="${Math.round(height * 0.56)}" style="width:100%;height:100%;display:block;"></canvas>
        </div>
        <div class="shot-title" style="position:absolute;left:${Math.round(width * 0.05)}px;bottom:${Math.round(height * 0.07)}px;max-width:48%;font-size:${Math.round(width * 0.065)}px;font-weight:900;letter-spacing:-.04em;line-height:.95;transform:translateZ(95px);text-shadow:0 12px 34px rgba(0,0,0,.55);">${title}<div style="font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.2em;color:${pal.accent};margin-top:8px;">${sub}</div></div>
      </div>`
    }

    if (s.kind === 'split-grid') {
      return `<div class="shot" id="shot_${idx}" style="background:${pal.bg};display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:6px;padding:6px;box-sizing:border-box;">
        ${s.cells.map((c, ci) => `<div style="position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:74px;font-weight:900;background:${ci % 3 === 0 ? pal.accent : pal.paper};color:${ci % 3 === 0 ? pal.paper : pal.bg}"><span style="position:absolute;top:10px;left:14px;font:700 10px/1 ui-monospace,monospace;letter-spacing:.16em;opacity:.65;">SEC 0${ci + 1}</span>${String(c).replace(/</g, '&lt;')}</div>`).join('')}
        <canvas class="hero-canvas" data-kind="tesseract-4d" width="${width}" height="${height}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>
      </div>`
    }

    return `<div class="shot" id="shot_${idx}" style="background:${bgCol};color:${fgCol};background-image:${isLight ? 'repeating-conic-gradient(from 0deg,rgba(26,43,255,.08) 0deg 3deg,transparent 3deg 12deg)' : 'linear-gradient(to right,rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.07) 1px,transparent 1px)'};background-size:${isLight ? '100% 100%' : '44px 44px'};">
      <div style="position:absolute;inset:22px 28px;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;font:700 11px/1 ui-monospace,monospace;letter-spacing:.18em;opacity:.85;">
        <div style="display:flex;justify-content:space-between;"><span>+ ${s.kind.toUpperCase()} // 0${idx + 1}</span><span>${coord}</span></div>
        <div>|||| || ||| |||| ${2026 + idx}</div>
      </div>
      <canvas class="hero-canvas" data-kind="${s.kind}" data-light="${isLight ? '1' : '0'}" width="${width}" height="${height}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>
      <div class="shot-title" style="position:absolute;left:${Math.round(width * 0.05)}px;bottom:${Math.round(height * 0.06)}px;font-size:${Math.round(width * 0.075)}px;font-weight:900;letter-spacing:-.04em;line-height:.95;text-shadow:0 8px 28px rgba(0,0,0,.35);">${title}<div style="font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.2em;color:${pal.accent};margin-top:8px;">${sub}</div></div>
      <div class="hud-badge" style="position:absolute;right:54px;top:56px;background:${isLight ? pal.bg : pal.paper};color:${isLight ? pal.paper : pal.bg};padding:10px 16px;font:800 12px/1.3 ui-monospace,monospace;box-shadow:8px 8px 0 ${pal.accent};">SUBJECT // ${pct}%</div>
    </div>`
  }).join('\n')

  const _palComment = paletteWarning ? `<!-- DSH paletteWarning: ${paletteWarning} -->\n` : ''
  return `${_palComment}<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  .stage{position:relative;width:100%;height:100%;overflow:hidden;perspective:1100px;transform-style:preserve-3d;}
  .vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 54%,rgba(0,0,0,.58) 100%);}
  .shot{position:absolute;inset:0;opacity:0;will-change:transform,opacity,filter,clip-path;}
  .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;}
  </style></head><body>
  <div class="stage">${shotLayersHtml}<div id="miniMeter" style="position:absolute;right:24px;bottom:18px;display:flex;gap:3px;height:22px;align-items:flex-end;opacity:.55;pointer-events:none;">${Array.from({length:10},()=>`<span class="mm" style="width:3px;height:6px;background:${pal.paper};display:block;"></span>`).join("")}</div><div class="vignette"></div><div class="flash" id="flash"></div></div>
  <script>
  const SEQ = ${JSON.stringify(seq).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};
  const PAL = ${JSON.stringify(pal).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};
  function drawHero(canvas, kind, lp, tt, isLight){
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, cx = w * 0.56, cy = h * 0.46;
    ctx.clearRect(0, 0, w, h);
    const ink = isLight ? PAL.bg : PAL.paper;
    if (kind === 'prism-beam') {
      const ang = -0.35 + lp * 0.85;
      const r = 135;
      const pts = [0,1,2].map(k => [cx + Math.cos(ang + k*2.094)*r, cy + Math.sin(ang + k*2.094)*r]);
      // Input white beam + rainbow dispersion fan
      ctx.strokeStyle = ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, cy + 50); ctx.lineTo(cx - 40, cy); ctx.stroke();
      const cols = [PAL.accent || '#2563EB', PAL.accentSoft || '#60A5FA', ink, PAL.paper || '#F8FAFC'];
      cols.forEach((c, ci) => {
        ctx.strokeStyle = c; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(cx + 35, cy); ctx.lineTo(w, cy - 150 + ci * 64 + Math.sin(lp * 4 + ci) * 18); ctx.stroke();
      });
      ctx.fillStyle = isLight ? 'rgba(26,43,255,0.18)' : 'rgba(255,255,255,0.14)';
      ctx.strokeStyle = ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (kind === 'wireframe-globe') {
      const R = 155;
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, Math.round(w * 0.0022));
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        const rx = Math.max(8, Math.abs(Math.sin(lp * Math.PI + k * 0.55)) * R);
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, R, 0, 0, Math.PI*2); ctx.stroke();
      }
      for (let k = -2; k <= 2; k++) {
        const yOff = k * 48;
        const rx = Math.sqrt(Math.max(0, R*R - yOff*yOff));
        ctx.beginPath(); ctx.ellipse(cx, cy + yOff, rx, rx * 0.25, 0, 0, Math.PI*2); ctx.stroke();
      }
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.45, R * 0.42, -0.35 + lp * 0.5, 0, Math.PI*2); ctx.stroke();
    } else if (kind === 'tesseract-4d') {
      const pts4 = [];
      for (let i = 0; i < 16; i++) pts4.push([i&1?1:-1, i&2?1:-1, i&4?1:-1, i&8?1:-1]);
      const a = tt * 1.4, b = tt * 0.9;
      const proj = pts4.map(([x,y,z,w4]) => {
        const x1 = x*Math.cos(a) - w4*Math.sin(a), w1 = x*Math.sin(a) + w4*Math.cos(a);
        const y1 = y*Math.cos(b) - z*Math.sin(b), z1 = y*Math.sin(b) + z*Math.cos(b);
        const s4 = 1.9 / (3.1 - w1);
        const s3 = 360 / (4.4 - z1 * s4);
        return [cx + x1 * s4 * s3, cy + y1 * s4 * s3];
      });
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) for (let bit = 0; bit < 4; bit++) {
        const j = i ^ (1 << bit);
        if (i < j) { ctx.moveTo(proj[i][0], proj[i][1]); ctx.lineTo(proj[j][0], proj[j][1]); }
      }
      ctx.stroke();
    } else if (kind === 'clock-radar') {
      const R = 160;
      ctx.strokeStyle = ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const ang = k * Math.PI / 12;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang)*(R-16), cy + Math.sin(ang)*(R-16)); ctx.lineTo(cx + Math.cos(ang)*R, cy + Math.sin(ang)*R); ctx.stroke();
      }
      const handAng = -Math.PI/2 + lp * Math.PI * 2.2;
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(handAng)*(R-24), cy + Math.sin(handAng)*(R-24)); ctx.stroke();
    } else if (kind === 'klein-collage-orb') {
      // Pure brutalist staff lines + Klein-blue radial orb + crimson laser spike + CAD ticks
      ctx.strokeStyle = 'rgba(122,125,130,0.65)'; ctx.lineWidth = Math.max(2, Math.round(w * 0.0018));
      for (let s = -2; s <= 2; s++) {
        ctx.beginPath(); ctx.moveTo(0, cy + s * 16); ctx.lineTo(w, cy + s * 16); ctx.stroke();
      }
      const g = ctx.createRadialGradient(w * 0.28, cy, 12, w * 0.28, cy, 165);
      g.addColorStop(0, '#60a5fa'); g.addColorStop(0.55, PAL.accent); g.addColorStop(1, 'rgba(26,43,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(w * 0.28, cy, 165 * (0.92 + 0.1 * Math.sin(tt * 4)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.secondary || '#ef4444';
      ctx.beginPath(); ctx.moveTo(w * 0.18, cy - 38); ctx.lineTo(w * 0.86, cy - 12); ctx.lineTo(w * 0.18, cy - 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = ink; ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('2,1,1 // ++   .10m   360', 36, 44);
    } else if (kind === 'lyric-room-3d') {
      // 3D Perspective Room Corridor + Wall Typography + Vanishing Point Marker
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, Math.round(w * 0.0022));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.42, h * 0.42); ctx.moveTo(w, 0); ctx.lineTo(w * 0.58, h * 0.42);
      ctx.moveTo(0, h); ctx.lineTo(w * 0.42, h * 0.58); ctx.moveTo(w, h); ctx.lineTo(w * 0.58, h * 0.58);
      ctx.strokeRect(w * 0.42, h * 0.42, w * 0.16, h * 0.16);
      ctx.stroke();
      ctx.fillStyle = PAL.accent; ctx.beginPath(); ctx.arc(cx, cy, 38 * (0.9 + 0.2 * lp), 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'lyric-filmstrip-no') {
      // 35mm Filmstrip scrolling sprockets + frame dividers + Prohibition Circle (ref 1000010911)
      ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, w, 54); ctx.fillRect(0, h - 54, w, 54);
      const scrollOff = (tt * 140) % 56;
      ctx.fillStyle = '#f8fafc';
      for (let sx = -56 + scrollOff; sx < w + 56; sx += 56) { ctx.fillRect(sx, 14, 28, 24); ctx.fillRect(sx, h - 38, 28, 24); }
      ctx.strokeStyle = 'rgba(248,250,252,0.22)'; ctx.lineWidth = 3;
      const divOff = (tt * 140) % (w / 3);
      for (let dx = divOff; dx < w; dx += w / 3) { ctx.beginPath(); ctx.moveTo(dx, 54); ctx.lineTo(dx, h - 54); ctx.stroke(); }
      ctx.strokeStyle = PAL.secondary || PAL.accent; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(w * 0.5, cy, 125, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.5 - 88, cy - 88); ctx.lineTo(w * 0.5 + 88, cy + 88); ctx.stroke();
    } else if (kind === 'lyric-petals-wave') {
      // Sweeping Blue Sine Wave + Floating Blue Petals + 4-point Star
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 12) {
        const py = cy + Math.sin(px * 0.008 + tt * 3.5) * 95;
        if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = PAL.accent;
      for (let p = 0; p < 18; p++) {
        const bx = ((p * 97 + tt * 160) % (w + 60)) - 30;
        const by = ((p * 61 + Math.sin(tt * 2 + p) * 60) % h);
        ctx.save(); ctx.translate(bx, by); ctx.rotate(tt * 2 + p);
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (kind === 'optical-telemetry-hud') {
      // Darkroom optical physics HUD: target reticle brackets, polar angle, loupe circle & radial light burst (ref 1000010909)
      const rad = 135 + Math.sin(tt * 2) * 18;
      ctx.strokeStyle = 'rgba(232,244,255,0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = PAL.accent || '#38BDF8'; ctx.lineWidth = 2;
      for (let b = 0; b < 4; b++) {
        const ang = (b * Math.PI / 2) + tt * 0.6;
        const bx = cx + Math.cos(ang) * (rad * 0.72), by = cy + Math.sin(ang) * (rad * 0.72);
        ctx.strokeRect(bx - 18, by - 18, 36, 36);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
      }
      ctx.fillStyle = ink; ctx.font = '600 13px monospace'; ctx.textAlign = 'left';
      ctx.fillText('λ 555 nm  //  100 000 lux  //  θ ' + Math.round((tt * 90) % 360) + '°', 42, h - 42);
    } else if (kind === 'duotone-vector-morph') {
      // High-contrast duotone orbital & interlocking gear geometry (ref 1000010908)
      ctx.strokeStyle = PAL.accent || '#F97316'; ctx.lineWidth = 3;
      for (let o = 0; o < 3; o++) {
        const rOrbit = 75 + o * 52;
        ctx.beginPath(); ctx.arc(cx, cy, rOrbit, 0, Math.PI * 2); ctx.stroke();
        const px = cx + Math.cos(tt * (1.8 - o * 0.4) + o) * rOrbit;
        const py = cy + Math.sin(tt * (1.8 - o * 0.4) + o) * rOrbit;
        ctx.fillStyle = PAL.accent || '#F97316';
        ctx.beginPath(); ctx.arc(px, py, 12 + o * 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'white-collage-cutout') {
      // Pure white paper cutout cards + bold bracket markers + 3D flip cadence (ref 1000010917)
      const flip = Math.cos(tt * 3.2);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(0.18, Math.abs(flip)), 1);
      ctx.fillStyle = PAL.accent || '#6D28D9'; ctx.fillRect(-150, -90, 300, 180);
      ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.strokeRect(-165, -105, 330, 210);
      ctx.restore();
      ctx.fillStyle = ink; ctx.font = '800 18px monospace'; ctx.textAlign = 'center';
      ctx.fillText('[ 01 // CUTOUT_SEQUENCE ]', cx, cy + 145);
    } else if (kind === 'gothic-astrolabe') {
      // Symmetrical concentric astrolabe rings + celestial crosshairs (ref 1000010918 / 1000010919)
      for (let ring = 0; ring < 5; ring++) {
        const rA = 60 + ring * 38;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(tt * (ring % 2 === 0 ? 0.5 : -0.7));
        ctx.strokeStyle = ring % 2 === 0 ? ink : (PAL.accent || '#3B82F6');
        ctx.lineWidth = ring === 2 ? 3.5 : 1.5;
        ctx.beginPath(); ctx.arc(0, 0, rA, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * (rA - 8), Math.sin(a) * (rA - 8));
          ctx.lineTo(Math.cos(a) * (rA + 8), Math.sin(a) * (rA + 8)); ctx.stroke();
        }
        ctx.restore();
      }
    } else if (kind === 'origami-ring-stage') {
      // Stepped 3D concentric origami ring amphitheater + warm center lantern (ref 1000010910)
      for (let tier = 6; tier >= 1; tier--) {
        const rx = (50 + tier * 42) * (0.95 + 0.05 * Math.sin(tt * 2 + tier));
        const ry = rx * 0.52;
        ctx.strokeStyle = tier % 2 === 0 ? (PAL.accent || '#B91C1C') : (PAL.secondary || '#F59E0B');
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(cx, cy + tier * 6, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(cx, cy, 16 + Math.sin(tt * 4) * 3, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'gallery-frame-25d') {
      // 2.5D nested picture frames panning laterally across canvas (ref 1000010920)
      const pan = Math.sin(tt * 1.4) * 90;
      for (let f = 0; f < 3; f++) {
        const fx = cx + pan + (f - 1) * 260;
        const sc = f === 1 ? 1.0 : 0.72;
        ctx.save(); ctx.translate(fx, cy); ctx.scale(sc, sc);
        ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 10; ctx.strokeRect(-110, -140, 220, 280);
        ctx.fillStyle = f === 1 ? (PAL.accent || '#3B82F6') : 'rgba(255,255,255,0.08)';
        ctx.fillRect(-98, -128, 196, 256);
        ctx.restore();
      }
    } else if (kind === 'pastel-anime-grid') {
      // Ice-blue & warm tangerine anime editorial grid + checkerboard trim + sparkle glyphs (ref 05)
      ctx.save(); ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      for (let gx = 0; gx < w; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 0; gy < h; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      ctx.restore();
      const scrollX = (tt * 90) % 240;
      ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.font = '900 72px sans-serif'; ctx.textAlign = 'left';
      for (let row = 0; row < 4; row++) {
        const yRow = 95 + row * 95;
        ctx.fillText('CHISE // LIGHT // 05 // GRID', -scrollX + (row % 2) * 40, yRow);
      }
      for (let c = 0; c < 3; c++) {
        const px = cx + (c - 1) * 195;
        const py = cy + Math.sin(tt * 2.5 + c) * 10;
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px - 76, py - 96, 152, 192);
        ctx.strokeStyle = c === 1 ? (PAL.secondary || '#F59E0B') : (PAL.accent || '#38BDF8');
        ctx.lineWidth = 4; ctx.strokeRect(px - 76, py - 96, 152, 192);
      }
      const sq = 16;
      for (let x = 0; x < w; x += sq) {
        if ((Math.floor(x / sq) % 2) === 0) {
          ctx.fillStyle = PAL.accent || '#38BDF8'; ctx.fillRect(x, 0, sq, 10);
          ctx.fillStyle = PAL.secondary || '#F59E0B'; ctx.fillRect(x, h - 10, sq, 10);
        }
      }
    } else if (kind === 'holographic-sticker-archive') {
      // Die-cut cream sticker archive + sweeping iridescent holographic foil (ref tools_list)
      const sweep = ((tt * 1.3) % 2.4) - 0.6;
      const grad = ctx.createLinearGradient(w * sweep, 0, w * (sweep + 0.45), h);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.35, 'rgba(79,179,184,0.22)');
      grad.addColorStop(0.5, 'rgba(225,90,60,0.24)');
      grad.addColorStop(0.65, 'rgba(250,204,21,0.20)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const sx = cx + (i % 2 === 0 ? -160 : 160);
        const sy = cy + (i < 2 ? -86 : 86) + Math.sin(tt * 3 + i) * 5;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.04);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-114, -46, 236, 98);
        ctx.fillStyle = '#F5F1E6'; ctx.fillRect(-118, -50, 236, 98);
        ctx.fillStyle = i % 2 === 0 ? (PAL.accent || '#E15A3C') : (PAL.secondary || '#4FB3B8');
        ctx.fillRect(-108, -40, 10, 78);
        ctx.fillStyle = '#1E293B'; ctx.font = '800 14px monospace'; ctx.textAlign = 'left';
        ctx.fillText('FIG.0' + (i + 1) + ' // ARCHIVE', -88, -12);
        ctx.fillStyle = '#475569'; ctx.font = '600 12px sans-serif';
        ctx.fillText('DIE-CUT // FOIL', -88, 16);
        ctx.restore();
      }
    } else if (kind === 'cyber-vogue-slitscan') {
      // Monochrome + electric violet jewel-case disc + horizontal slit-scan streaks (ref FASHION)
      ctx.fillStyle = 'rgba(168,85,247,0.28)';
      for (let s = 0; s < 14; s++) {
        const sy = ((s * 37 + Math.floor(tt * 12) * 19) % h);
        const sw = 120 + ((s * 83) % 340);
        const sx = ((s * 149 + tt * 480) % (w + sw)) - sw;
        ctx.fillRect(sx, sy, sw, 6 + (s % 3) * 4);
      }
      ctx.save(); ctx.translate(cx, cy - 20); ctx.rotate(tt * 2.2);
      ctx.strokeStyle = PAL.accent || '#2563EB'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 105, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PAL.accentSoft || 'rgba(59,130,246,0.16)'; ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#08080A'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      for (let b = 0; b < 24; b++) {
        const bh = 10 + Math.abs(Math.sin(tt * 7 + b * 0.6)) * 46;
        ctx.fillStyle = b % 2 === 0 ? (PAL.accent || '#2563EB') : ink;
        ctx.fillRect(cx - 192 + b * 16, h - 74 - bh, 10, bh);
      }
    } else if (kind === 'pixel-orbit-studio') {
      // Studio off-white 3D orbital carousel of crisp pixel-art sprites + thermal aura (ref cn_motion)
      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130);
      aura.addColorStop(0, 'rgba(255,107,26,0.55)');
      aura.addColorStop(1, 'rgba(255,107,26,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI * 2); ctx.fill();
      const colors = [PAL.accent || '#2563EB', PAL.accentSoft || '#60A5FA', ink, PAL.paper || '#F8FAFC'];
      for (let idx = 0; idx < 6; idx++) {
        const ang = tt * 1.4 + (idx / 6) * Math.PI * 2;
        const ox = cx + Math.cos(ang) * 230;
        const oy = cy + Math.sin(ang) * 78;
        const sc = 0.72 + 0.38 * ((Math.sin(ang) + 1) / 2);
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.beginPath(); ctx.ellipse(0, 34, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = colors[idx % colors.length];
        for (let py = -2; py <= 2; py++) {
          for (let px = -2; px <= 2; px++) {
            if (Math.abs(px) + Math.abs(py) <= 3) ctx.fillRect(px * 9 - 4, py * 9 - 4, 8, 8);
          }
        }
        ctx.restore();
      }
    } else if (kind === 'wireframe-3d-monolith') {
      // Pure white 3D projected wireframe rectangular monoliths tumbling in depth (ref 3d_cam)
      const verts = [[-1,-1.5,-0.6],[1,-1.5,-0.6],[1,1.5,-0.6],[-1,1.5,-0.6],[-1,-1.5,0.6],[1,-1.5,0.6],[1,1.5,0.6],[-1,1.5,0.6]];
      const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      for (let m = -1; m <= 1; m++) {
        const ay = tt * 1.1 + m * 0.7, ax = 0.35 + Math.sin(tt + m) * 0.25;
        const proj = verts.map(([vx, vy, vz]) => {
          const x1 = vx * Math.cos(ay) - vz * Math.sin(ay);
          const z1 = vx * Math.sin(ay) + vz * Math.cos(ay);
          const y2 = vy * Math.cos(ax) - z1 * Math.sin(ax);
          const z2 = vy * Math.sin(ax) + z1 * Math.cos(ax) + 4.8;
          const f = 360 / Math.max(1.2, z2);
          return [cx + m * 220 + x1 * f, cy + y2 * f];
        });
        ctx.strokeStyle = m === 0 ? (PAL.accent || '#DC2626') : ink;
        ctx.lineWidth = m === 0 ? 3 : 2;
        edges.forEach(([a, b]) => {
          ctx.beginPath(); ctx.moveTo(proj[a][0], proj[a][1]); ctx.lineTo(proj[b][0], proj[b][1]); ctx.stroke();
        });
      }
    } else if (kind === 'fable-radial-type') {
      // Fable5-style warm parchment radial micro-typography + geometric wedge emblem (ref AI动画插件锐评)
      for (let r = 0; r < 3; r++) {
        const rad = 72 + r * 46;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(tt * (r % 2 === 0 ? 0.35 : -0.45));
        ctx.strokeStyle = r === 1 ? (PAL.accent || '#C84B31') : 'rgba(31,36,33,0.32)';
        ctx.lineWidth = r === 1 ? 3 : 1.5;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0.25, Math.PI * 1.85); ctx.stroke();
        ctx.fillStyle = ink; ctx.font = '700 11px monospace'; ctx.textAlign = 'center';
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          ctx.save(); ctx.rotate(a); ctx.fillText('TYPE//' + (k + 1), 0, -rad - 6); ctx.restore();
        }
        ctx.restore();
      }
      ctx.fillStyle = PAL.accent || '#C84B31';
      ctx.beginPath(); ctx.moveTo(cx + 38, cy + 28); ctx.lineTo(cx + 128, cy + 116); ctx.lineTo(cx + 92, cy + 132); ctx.closePath(); ctx.fill();
    } else if (kind === 'tierlist-pixel-board') {
      // Pixel-cornered emerald tier-list ranking board: 夯 / 顶级 / 人上人 / NPC / 拉完了 (ref AI动画插件锐评)
      const bx = cx - 270, by = cy - 165, bw = 540, bh = 330;
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = PAL.accent || '#10B981'; ctx.lineWidth = 6; ctx.strokeRect(bx, by, bw, bh);
      const tiers = ['夯', '顶级', '人上人', 'NPC', '拉完了'];
      const rowH = bh / tiers.length;
      tiers.forEach((label, idx) => {
        const ry = by + idx * rowH;
        ctx.fillStyle = idx < 2 ? '#10B981' : (idx === 2 ? '#34D399' : '#6EE7B7');
        ctx.fillRect(bx, ry, 108, rowH - 2);
        ctx.fillStyle = '#0B1310'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, bx + 54, ry + rowH * 0.62);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx, ry); ctx.lineTo(bx + bw, ry); ctx.stroke();
        const pop = Math.max(0, Math.min(1, (tt * 2.2 - idx * 0.25)));
        if (pop > 0.05) {
          ctx.fillStyle = idx === 0 ? '#EF4444' : '#1E293B';
          ctx.fillRect(bx + 128, ry + 10, 44 * pop, rowH - 20);
        }
      });
    } else if (kind === 'lorenz-vortex') {
      // 3D Cyan Lorenz-style orbital wireframe vortex
      ctx.strokeStyle = PAL.cyan || '#22d3ee'; ctx.lineWidth = 1.6;
      for (let loop = 0; loop < 9; loop++) {
        ctx.beginPath();
        for (let a = 0; a <= 64; a++) {
          const u = (a / 64) * Math.PI * 2;
          const rx = 110 + loop * 14 + Math.sin(u * 3 + tt * 2 + loop) * 24;
          const ry = 70 + loop * 10 + Math.cos(u * 2 - tt * 1.5) * 18;
          const px = w * 0.72 + Math.cos(u + loop * 0.2) * rx * 0.75;
          const py = cy + Math.sin(u + loop * 0.15) * ry;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else {
      // cyber-helix / ribbon
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 4;
      for (let strand = 0; strand < 2; strand++) {
        ctx.beginPath();
        for (let px = -260; px <= 260; px += 8) {
          const py = Math.sin(px * 0.025 + tt * 5 + strand * Math.PI) * 90;
          if (px === -260) ctx.moveTo(cx + px, cy + py); else ctx.lineTo(cx + px, cy + py);
        }
        ctx.strokeStyle = strand === 0 ? PAL.accent : ink;
        ctx.stroke();
      }
    }
  }

  function expoOut(x){ return x >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, x)); }
  window.renderFrame = function(t){
    const frame = Math.max(0, Math.min(SEQ.totalFrames - 1, Math.round((Number(t) || 0) * SEQ.fps)));
    let flashOpacity = 0;
    for (let i = 0; i < SEQ.shots.length; i++) {
      const s = SEQ.shots[i];
      const el = document.getElementById('shot_' + i);
      const inOverlapFromPrev = i > 0 && frame >= SEQ.shots[i - 1].overlapStartFrame && frame < s.fromFrame;
      const active = frame >= s.fromFrame && frame < s.endFrame;
      if (!active && !inOverlapFromPrev) {
        el.style.opacity = '0';
        continue;
      }
      const localP = Math.max(0, Math.min(1, (frame - s.fromFrame) / Math.max(1, s.durationInFrames)));
      const ease = expoOut(Math.min(1, localP * 2.2));
      let tx = (1 - ease) * 36;
      const silkEase = (t) => { const x = Math.max(0, Math.min(1, t)); const q = x * x * x * (x * (x * 6 - 15) + 10); const c = 0.5 - 0.5 * Math.cos(Math.PI * x); return q * 0.68 + c * 0.32; };
      const silkBell = (t) => Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, t))), 1.55);
      let sc = 0.95 + 0.06 * silkEase(localP);
      let blur = 0;
      let bloom = 1;
      let rz = 0;
      let clip = 'none';
      let op = 1;

      let invertAmt = 0;
      if (inOverlapFromPrev) {
        const prev = SEQ.shots[i - 1];
        const tp = (frame - prev.overlapStartFrame) / Math.max(1, SEQ.transitionFrames);
        if (prev.transitionOut === 'irisZoom' || prev.transitionOut === 'focusRipple') {
          const fp = prev.focusPoint || { xPct: 50, yPct: 50 };
          clip = 'circle(' + (tp * 115).toFixed(1) + '% at ' + fp.xPct + '% ' + fp.yPct + '%)';
        } else if (prev.transitionOut === 'sliceWipe') {
          clip = 'inset(0 ' + ((1 - tp) * 100).toFixed(1) + '% 0 0)';
        } else if (prev.transitionOut === 'matchCutZoom') {
          sc = 1.32 - 0.32 * expoOut(tp);
          op = Math.min(1, tp * 1.4);
        } else if (prev.transitionOut === 'invertBoxFlash' || prev.transitionOut === 'bwStrobe') {
          invertAmt = prev.transitionOut === 'bwStrobe' ? (frame % 2 === 0 ? 1 : 0.92) : Math.sin(tp * Math.PI);
          op = 1;
        } else if (prev.transitionOut === 'rgbSplitFlash') {
          op = tp;
          flashOpacity = Math.max(flashOpacity, Math.sin(tp * Math.PI) * 0.55);
        } else if (prev.transitionOut === 'ae3dCameraWhip') {
          const e = silkEase(tp), bell = silkBell(tp);
          tx = (1 - e) * 320;
          sc = 0.88 + 0.12 * e;
          rz = bell * 3.5;
          blur = bell * 7.5;
          bloom = 1 + bell * 0.24;
          op = e;
        } else if (prev.transitionOut === 'aeFilmstripRoll') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          const ins = Math.round(Math.sin(tp * Math.PI) * 6);
          tx = 0;
          sc = 1 - Math.sin(tp * Math.PI) * 0.08;
          blur = Math.sin(tp * Math.PI) * 4.5;
          clip = 'inset(' + ins + '% 2% ' + ins + '% 2% round 12px)';
          op = 0.25 + 0.75 * tp;
        } else if (prev.transitionOut === 'aeSplineFlowFollow') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          tx = (1 - e) * 240 + Math.sin(tp * Math.PI) * 64;
          sc = 1 + Math.sin(tp * Math.PI) * 0.12;
          blur = Math.sin(tp * Math.PI) * 5.5;
          op = tp;
        } else if (prev.transitionOut === 'aePerspectivePortal') {
          const e = silkEase(tp), bell = silkBell(tp);
          clip = 'circle(' + Math.max(2, Math.round(e * 120)) + '% at 50% 50%)';
          sc = 0.76 + 0.24 * e;
          rz = bell * -5.0;
          blur = bell * 5.2;
          bloom = 1 + bell * 0.30;
          op = e;
        } else if (prev.transitionOut === 'aeMotionSliceDrift') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          clip = 'inset(0 ' + Math.round((1 - e) * 100) + '% 0 0)';
          tx = (1 - e) * 110;
          op = 1;
        } else if (prev.transitionOut === 'slitScanWipe') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          tx = (1 - e) * 280;
          blur = Math.sin(tp * Math.PI) * 11;
          invertAmt = Math.sin(tp * Math.PI) * 0.35;
          op = tp;
        } else if (prev.transitionOut === 'ribbonDiagonalWipe') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          const pct = Math.round(e * 130);
          clip = 'polygon(0 0, ' + pct + '% 0, ' + Math.max(0, pct - 30) + '% 100%, 0 100%)';
          op = 1;
        } else if (prev.transitionOut === 'aeDepthParallaxRack') {
          const e = tp < 0.5 ? 4 * tp * tp * tp : 1 - Math.pow(-2 * tp + 2, 3) / 2;
          tx = (1 - e) * 64;
          sc = 1.08 - 0.08 * e;
          blur = (1 - e) * 14;
          op = tp;
        } else {
          tx = (1 - tp) * 240;
          blur = (1 - tp) * 10;
          op = tp;
        }
      } else if (frame >= s.overlapStartFrame && i < SEQ.shots.length - 1) {
        const tp = (frame - s.overlapStartFrame) / Math.max(1, SEQ.transitionFrames);
        if (s.transitionOut === 'whipPanBlur') {
          tx = -tp * 240;
          blur = tp * 10;
        } else if (s.transitionOut === 'matchCutZoom') {
          sc = 1 + tp * 0.25;
        } else if (s.transitionOut === 'invertBoxFlash') {
          invertAmt = Math.sin(tp * Math.PI) * 0.85;
        } else if (s.transitionOut === 'rgbSplitFlash') {
          flashOpacity = Math.max(flashOpacity, Math.sin(tp * Math.PI) * 0.55);
        } else if (s.transitionOut === 'ae3dCameraWhip' || s.transitionOut === 'aeSplineFlowFollow') {
          tx = -tp * 260;
          blur = Math.sin(tp * Math.PI) * 8;
        } else if (s.transitionOut === 'aeDepthParallaxRack') {
          blur = tp * 12;
          sc = 1 + tp * 0.10;
        } else if (s.transitionOut === 'aePerspectivePortal') {
          sc = 1 + tp * 0.25;
        }
      }
      el.style.opacity = op.toFixed(3);
      const filters = [];
      if (blur > 0.05) filters.push('blur(' + blur.toFixed(2) + 'px)');
      if (bloom > 1.005) filters.push('brightness(' + bloom.toFixed(3) + ') saturate(' + (1 + (bloom - 1) * 0.7).toFixed(3) + ')');
      if (invertAmt > 0.02) filters.push('invert(' + invertAmt.toFixed(2) + ')');
      el.style.filter = filters.length ? filters.join(' ') : 'none';
      el.style.clipPath = clip;
      const ry = ((1 - silkEase(localP)) * 12 - localP * 4.5).toFixed(2);
      const rx = ((localP - 0.5) * 3.5).toFixed(2);
      const tz = ((silkEase(localP) - 0.5) * 48).toFixed(1);
      el.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,' + tz + 'px) rotateY(' + ry + 'deg) rotateX(' + rx + 'deg) rotateZ(' + rz.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      const isStaggered3d = s.entranceMode === 'staggered-3d';
      const stg = (stageIdx) => isStaggered3d ? expoOut(Math.max(0, Math.min(1, (localP - stageIdx * 0.14) / 0.42))) : 1;
      const pHero = stg(1), pCard = stg(2), pTitle = stg(2.5), pHud = stg(3.2);
      const hc = el.querySelector('.hero-canvas');
      if (hc) {
        hc.style.opacity = pHero.toFixed(3);
        if (isStaggered3d) hc.style.transform = 'translateZ(' + ((pHero - 1) * 180).toFixed(1) + 'px) scale(' + (0.88 + 0.12 * pHero).toFixed(4) + ')';
        drawHero(hc, hc.dataset.kind, localP, Number(t)||0, hc.dataset.light === '1');
      }
      const pc = el.querySelector('.pip-canvas');
      if (pc) drawHero(pc, 'tesseract-4d', localP, (Number(t)||0) * 1.4, false);
      const pipCard = el.querySelector('.pip-card');
      if (pipCard) {
        pipCard.style.opacity = pCard.toFixed(3);
        pipCard.style.transform = 'perspective(900px) rotateY(' + (-12 + localP * 8).toFixed(2) + 'deg) rotateX(' + (4 - localP * 3).toFixed(2) + 'deg) translateZ(' + (60 + pCard * 35 - (1 - pCard) * 200).toFixed(1) + 'px)';
      }
      el.querySelectorAll('.tri-pane').forEach((pane, pi) => {
        const pPane = isStaggered3d ? stg(pi + 0.6) : 1;
        const dir = pi === 1 ? -1 : 1;
        pane.style.opacity = pPane.toFixed(3);
        pane.style.transform = 'translateY(' + ((1 - pPane) * 38 * dir).toFixed(1) + 'px) translateZ(' + ((pi === 1 ? 45 : -18) - (1 - pPane) * 160).toFixed(1) + 'px)';
      });
      const orb = el.querySelector('.hud-orbit');
      if (orb) orb.style.transform = 'rotate(' + ((localP * 42) - 18).toFixed(1) + 'deg) scale(' + (0.9 + localP * 0.22).toFixed(3) + ')';
      const ttl = el.querySelector('.shot-title');
      if (ttl) {
        ttl.style.opacity = pTitle.toFixed(3);
        ttl.style.transform = 'translate3d(0,' + ((1 - pTitle) * -28).toFixed(1) + 'px,' + (isStaggered3d ? ((pTitle - 1) * 120).toFixed(1) : '0') + 'px) scale(' + (1 + localP * 0.10).toFixed(3) + ')';
      }
      const hud = el.querySelector('.hud-badge');
      if (hud) {
        hud.style.opacity = pHud.toFixed(3);
        if (isStaggered3d) hud.style.transform = 'translate3d(' + ((1 - pHud) * 24).toFixed(1) + 'px,0,' + ((pHud - 1) * 90).toFixed(1) + 'px)';
      }
    }
    document.getElementById('flash').style.opacity = flashOpacity.toFixed(3);
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}


export function buildOverlapContactSheetFilter(overlapCheckpoints = [], { cols = 4 } = {}) {
  const frames = [...new Set(
    (Array.isArray(overlapCheckpoints) ? overlapCheckpoints : [])
      .flatMap(c => [Number(c?.overlapStartFrame), Number(c?.midOverlapFrame)])
      .filter(n => Number.isInteger(n) && n >= 0)
  )].sort((a, b) => a - b)
  if (frames.length === 0) return { ok: false, frames: [], filter: '' }
  const expr = frames.map(f => `eq(n\\,${f})`).join('+')
  const c = Math.max(1, Math.min(8, Number(cols) || 4))
  const rows = Math.max(1, Math.ceil(frames.length / c))
  return {
    ok: true,
    frames,
    cols: c,
    rows,
    filter: `select='${expr}',scale=320:-1,tile=${c}x${rows}`,
  }
}


import { spawnSync as _scSpawnSync } from 'node:child_process'
import { existsSync as _scExistsSync, statSync as _scStatSync, mkdtempSync as _scMkdtempSync } from 'node:fs'
import { tmpdir as _scTmpdir } from 'node:os'
import { join as _scJoin } from 'node:path'

export function renderOverlapContactSheet({
  videoPath = null,
  overlapCheckpoints = [],
  outputPath = null,
  ffmpegPath = 'ffmpeg',
  width = 320,
  height = 180,
  cols = 4,
  timeoutMs = 30000,
} = {}) {
  const list = Array.isArray(overlapCheckpoints) ? overlapCheckpoints : []
  if (!list.length) {
    return { ok: false, generated: false, outputPath: null, bytes: 0, filter: null, frames: [], reason: 'no-overlap-checkpoints' }
  }
  const built = buildOverlapContactSheetFilter(list, { width, height, cols })
  if (!videoPath || !_scExistsSync(videoPath)) {
    return { ok: false, generated: false, outputPath: null, bytes: 0, filter: built.filter, frames: built.frames, reason: 'no-rendered-video' }
  }
  const outPath = outputPath || _scJoin(_scMkdtempSync(_scJoin(_scTmpdir(), 'dsh-contact-')), 'overlap-contact.png')
  const proc = _scSpawnSync(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', videoPath,
    '-vf', built.filter,
    '-frames:v', '1',
    outPath,
  ], {
    timeout: Math.max(1000, Math.min(120000, Number(timeoutMs) || 30000)),
    encoding: 'utf8',
    stdio: 'pipe',
  })
  const exists = _scExistsSync(outPath)
  const bytes = exists ? _scStatSync(outPath).size : 0
  if (proc.status !== 0 || !exists || bytes < 1) {
    return {
      ok: false,
      generated: false,
      outputPath: outPath,
      bytes: 0,
      filter: built.filter,
      frames: built.frames,
      reason: `ffmpeg-failed:${proc.status ?? 'null'}:${String(proc.stderr || proc.error?.message || '').slice(0, 160)}`,
    }
  }
  return {
    ok: true,
    generated: true,
    outputPath: outPath,
    bytes,
    filter: built.filter,
    frames: built.frames,
    reason: null,
  }
}

export {
  AE_SMOOTH_TRANSITIONS,
  AE_SMOOTH_TRANSITION_IDS,
  evaluateAeSmoothTransition,
  aeAnchorMatchCut,
  aeContourLineToMask,
  aeMosaicBlockShatter,
  aeFilmstripRollWithSprockets,
} from './ae-smooth-transitions.js'
