import { TRUST_LEVELS, getAudioLedgerScope, verifyRuntimeAudioEvidence } from './evidence-trust.js'
import { _sealRuntimeEvidence, _signAudioTokenInternal } from './internal/evidence-seal.js'
import { clampValue, round3, round4 } from './core/spec-engine.js'
export function issueAnalyzeEvidenceToken({ bpm, source = 'audio-analyzer', durationSec = 0, contentHash = '' } = {}) {
  // Public helper returns an UNREGISTERED token string for backward API compatibility only;
  // buildBeatGrid strictly checks the runtime ledger populated only by analyzeAudio().
  return _signAudioTokenInternal({ bpm, source, durationSec, contentHash })
}
export function verifyAnalyzeEvidenceToken(token, { bpm, source = 'audio-analyzer', durationSec = 0, contentHash = '' } = {}) {
  return verifyRuntimeAudioEvidence(token, { bpm, source, durationSec, contentHash }).ok
}
export function createAnalyzeEvidenceToken({ bpm, method = 'audio-analyze', source = null, durationSec = 0, contentHash = '' } = {}) {
  return issueAnalyzeEvidenceToken({ bpm, source: source || method, durationSec, contentHash })
}
const finite=(v)=>Number.isFinite(Number(v))
export function buildBeatGrid(input={}){
  const bpm=Number(input.bpm),durationSec=Number(input.durationSec),offsetSec=Number(input.offsetSec||0),confidence=Number(input.confidence)
  if(!finite(bpm)||bpm<30||bpm>300)return {ok:false,status:'unknown',reason:'bpm must be measured or supplied in the 30–300 range'}
  if(!finite(durationSec)||durationSec<=0||durationSec>86400)return {ok:false,status:'unknown',reason:'durationSec must be positive and <= 24 hours'}
  if(!finite(offsetSec)||Math.abs(offsetSec)>durationSec)return {ok:false,status:'unknown',reason:'offsetSec is outside the audio duration'}
  const beatSec=60/bpm,beats=[];for(let i=0;i<Math.ceil((durationSec-offsetSec)/beatSec);i++){const time=offsetSec+i*beatSec;if(time>=0&&time<durationSec)beats.push({index:i,timeSec:Number(time.toFixed(6)),bar:Math.floor(i/4)+1,beat:i%4+1})}
  const ev=input.analyzeEvidence;
  const evTempo=ev&&typeof ev==='object'?ev.analysis?.tempo||null:null;
  const evBpm=ev&&typeof ev==='object'?(evTempo?.bpm??ev.bpm):NaN;
  const evSource=ev&&typeof ev==='object'?(evTempo?.source||evTempo?.method||ev.source||ev.method||'audio-analyzer'):'user-supplied';
  const evDur=ev&&typeof ev==='object'?(ev.metadata?.durationSec??ev.analysis?.decodedDurationSec??ev.durationSec??durationSec):NaN;
  const evContentHash=ev&&typeof ev==='object'?(ev.contentHash||evTempo?.contentHash||ev.metadata?.contentHash||''):'';
  const evToken=ev&&typeof ev==='object'?(ev.evidenceToken||evTempo?.evidenceToken||null):null;
  const bpmMatches=finite(evBpm)&&Math.abs(Number(evBpm)-bpm)<=1.5;
  const durOk=finite(evDur)&&Number(evDur)>0;
  const durMatches=durOk&&Math.abs(Number(evDur)-durationSec)<=0.5;
  const ledgerCheck=(evToken&&bpmMatches&&durMatches)?verifyRuntimeAudioEvidence(evToken,{bpm,source:evSource,durationSec,contentHash:evContentHash}):{ok:false,reason:!evToken?'missing-evidence-token':(!bpmMatches?'bpm-mismatch':(!durMatches?'duration-mismatch':'invalid-hmac-token'))};
  const isMeasured=ledgerCheck.ok;
  const bpmSource=String(isMeasured?(ledgerCheck.entry.source||evSource||'audio-analyzer'):'user-supplied');
  const trustLevel=isMeasured?TRUST_LEVELS.RUNTIME_MEASURED:(ev?TRUST_LEVELS.CALLER_SUPPLIED:TRUST_LEVELS.UNVERIFIED);
  const evidenceRejectedReason=(!isMeasured&&ev)?ledgerCheck.reason:null;
  const base={ok:true,status:isMeasured?'measured':'user-supplied',bpmSource,measured:isMeasured,evidenceBound:isMeasured,ledgerScope:getAudioLedgerScope(),evidenceKind:isMeasured?'runtime-ledger-hmac':'none',...(evidenceRejectedReason?{evidenceRejectedReason}:{}),bpm,beatSec:Number(beatSec.toFixed(8)),offsetSec,durationSec,confidence:finite(confidence)?clampValue(confidence,0,1):null,source:input.source||bpmSource,beats};
  return isMeasured?_sealRuntimeEvidence(base,{source:bpmSource}):{...base,trusted:false,verified:false,trustLevel};
}
export function annotateAudioSections(sections=[],durationSec){
  const errors=[],out=[];let previous=0
  for(let i=0;i<(Array.isArray(sections)?sections:[]).length;i++){const s=sections[i]||{},start=Number(s.startSec),end=Number(s.endSec)
    if(!finite(start)||!finite(end)||start<0||end<=start||end>Number(durationSec)){errors.push(`invalid section range at index ${i}`);continue}
    if(start<previous-1e-6)errors.push(`overlapping or unordered section at index ${i}`);previous=end
    out.push({id:String(s.id||`section-${i+1}`),label:String(s.label||'unknown'),startSec:start,endSec:end,source:s.source||'unverified',confidence:finite(s.confidence)?clampValue(Number(s.confidence),0,1):null})
  }
  return {ok:errors.length===0,sections:out,errors,note:out.length?'Sections retain their evidence source.':'No audio section evidence; keep section boundaries unknown.'}
}
export function beatPhase(timeSec,beatGrid){if(!finite(timeSec)||!beatGrid?.ok||!finite(beatGrid.beatSec))return {known:false,phase:null,beatIndex:null};const raw=(Number(timeSec)-beatGrid.offsetSec)/beatGrid.beatSec;return {known:true,phase:((raw%1)+1)%1,beatIndex:Math.floor(raw),bar:Math.floor(raw/4)+1,beat:((Math.floor(raw)%4)+4)%4+1}}

export function buildThreeBandMotionCurves({ durationSec = 10, fps = 30, bpm = 120, beats = null, onsets = null } = {}) {
  const rawDur = Number(durationSec)
  const dur = Number.isFinite(rawDur) && rawDur > 0 ? clampValue(rawDur, 0.5, 3600) : 10
  const rawRate = Number(fps)
  const rate = Number.isFinite(rawRate) && rawRate > 0 ? clampValue(rawRate, 1, 120) : 30
  const rawBpm = Number(bpm)
  const safeBpm = Number.isFinite(rawBpm) && rawBpm > 0 ? clampValue(rawBpm, 30, 300) : 120
  const beatSec = 60 / safeBpm
  const totalFrames = clampValue(Math.ceil(dur * rate), 1, 432000)
  const beatTimes = Array.isArray(beats) && beats.length
    ? beats.map(b => Number(b?.timeSec ?? b)).filter(Number.isFinite)
    : Array.from({ length: Math.ceil(dur / beatSec) }, (_, i) => i * beatSec)
  const onsetTimes = Array.isArray(onsets) && onsets.length
    ? onsets.map(o => Number(o?.timeSec ?? o)).filter(Number.isFinite)
    : beatTimes.map(t => t + beatSec * 0.5)

  const frames = []
  for (let f = 0; f < totalFrames; f++) {
    const t = f / rate
    // Bass (20-160Hz kick): sharp attack on beat, exponential decay
    let bass = 0
    for (const bt of beatTimes) {
      const dt = t - bt
      if (dt >= 0 && dt < 0.45) bass = Math.max(bass, Math.exp(-dt * 8.5))
    }
    // Mid/Vocal (250Hz-3kHz): smooth phrasing swell across 2-bar phrases
    const phrasePhase = (t / (beatSec * 4)) % 1
    const midVocal = round4(0.35 + 0.65 * Math.sin(phrasePhase * Math.PI))
    // High/Transient (4-16kHz hi-hat): crisp off-beat spikes
    let highTransient = 0
    for (const ot of onsetTimes) {
      const dt = t - ot
      if (dt >= 0 && dt < 0.22) highTransient = Math.max(highTransient, Math.exp(-dt * 18))
    }
    frames.push({
      frame: f,
      timeSec: round4(t),
      bassEnvelope: round4(bass),
      midVocalEnvelope: midVocal,
      highTransientEnvelope: round4(highTransient),
    })
  }
  return {
    ok: true,
    bpm: safeBpm,
    fps: rate,
    durationSec: dur,
    bands: {
      bass: '20-160Hz (drives camera Z-punch & scale)',
      midVocal: '250Hz-3kHz (drives foreground pop-out & kinetic lyrics)',
      highTransient: '4-16kHz (drives HUD ticks & particle shimmer)',
    },
    frames,
  }
}


export function detectOnsetCutCandidates({ audioFeatures = [], durationSec = 12, minGapSec = 0.28, madMultiplier = 2.2, maxCuts = 120 } = {}) {
  const rows = Array.isArray(audioFeatures) ? audioFeatures.filter(f => finite(f?.timeSec)) : []
  if (rows.length < 3) {
    return { ok: true, candidates: [], authority: 'candidate-only-not-an-editorial-cut', reason: 'insufficient-audio-features' }
  }
  const scores = rows.map(f => {
    const flux = Math.max(0, Number(f.fluxNorm) || 0)
    const low = Math.max(0, Number(f.lowNorm) || 0)
    const high = Math.max(0, Number(f.highNorm) || 0)
    return flux * 0.55 + low * 0.30 + high * 0.15
  })
  const sorted = [...scores].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const absDev = scores.map(s => Math.abs(s - median)).sort((a, b) => a - b)
  const mad = absDev[Math.floor(absDev.length / 2)] || 0.02
  const threshold = Math.max(0.18, median + madMultiplier * mad)
  const safeGap = Math.max(0.15, Number(minGapSec) || 0.28)
  const dur = Math.max(0.5, Number(durationSec) || Number(rows[rows.length - 1].timeSec) || 12)

  const rawPeaks = []
  for (let i = 1; i < scores.length - 1; i++) {
    const t = Number(rows[i].timeSec)
    if (t <= 0 || t >= dur) continue
    if (scores[i] >= threshold && scores[i] >= scores[i - 1] && scores[i] >= scores[i + 1]) {
      rawPeaks.push({ timeSec: round4(t), score: round4(scores[i]) })
    }
  }
  const merged = []
  for (const pk of rawPeaks) {
    const prev = merged[merged.length - 1]
    if (!prev || pk.timeSec - prev.timeSec >= safeGap) {
      merged.push(pk)
    } else if (pk.score > prev.score) {
      merged[merged.length - 1] = pk
    }
  }
  return {
    ok: true,
    threshold: round4(threshold),
    authority: 'candidate-only-not-an-editorial-cut',
    candidates: merged.slice(0, Math.max(1, Number(maxCuts) || 120)),
  }
}

export function buildPhrasePacedCutPlan({ durationSec = 12, onsetTimes = [], bpm = 128, barBeats = 4 } = {}) {
  const dur = Math.max(1, Number(durationSec) || 12)
  const safeBpm = clampValue(Number(bpm) || 128, 40, 240)
  const beatSec = 60 / safeBpm
  const phraseSec = beatSec * barBeats * 2 // 2-bar alternating phrase (buildup vs climax)
  const onsets = (Array.isArray(onsetTimes) ? onsetTimes : [])
    .map(o => Number(o?.timeSec ?? o))
    .filter(t => Number.isFinite(t) && t > 0 && t < dur)
    .sort((a, b) => a - b)

  const cuts = []
  let t = 0
  let idx = 0
  while (t < dur - 0.18) {
    const phraseIndex = Math.floor(t / phraseSec)
    const isClimax = phraseIndex % 2 === 1
    const targetDur = isClimax ? Math.max(0.28, beatSec * 0.75) : Math.max(1.0, beatSec * 2.5)
    let nextT = Math.min(dur, t + targetDur)
    // Snap to nearest detected onset within ±0.16s if available
    if (onsets.length && nextT < dur - 0.1) {
      let best = null
      let bestDist = 0.16
      for (const ot of onsets) {
        if (ot <= t + 0.22) continue
        const dist = Math.abs(ot - nextT)
        if (dist < bestDist) { bestDist = dist; best = ot }
      }
      if (best !== null) nextT = best
    }
    const segDur = round3(Math.max(0.22, nextT - t))
    cuts.push({
      index: idx++,
      startSec: round3(t),
      endSec: round3(t + segDur),
      durationSec: segDur,
      phase: isClimax ? 'climax-burst' : 'buildup-hold',
      snappedToOnset: onsets.some(ot => Math.abs(ot - (t + segDur)) < 1e-3),
    })
    t += segDur
  }
  return { ok: true, bpm: safeBpm, durationSec: dur, phraseSec: round3(phraseSec), cuts }
}

// ---------------------------------------------------------------------------
// Music structure, energy-change and emotion heuristic analysis.
//
// These APIs consume caller-supplied normalized features. They do not decode
// audio, measure musical emotion, or authorize editorial decisions.
// ---------------------------------------------------------------------------

function readNormalizedFeature(row, keys) {
  for (const key of keys) {
    const value = row?.[key]
    if (value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))) {
      return clampValue(Number(value), 0, 1)
    }
  }
  return null
}

function normalizeMusicFeatureRows(audioFeatures, durationSec) {
  if (!Array.isArray(audioFeatures)) return []

  return audioFeatures
    .map((row, index) => {
      const rawTime = row?.timeSec
      if (rawTime === null || rawTime === undefined || rawTime === '' || !Number.isFinite(Number(rawTime))) return null

      const timeSec = Number(rawTime)
      if (timeSec < 0 || timeSec > durationSec) return null

      const low = readNormalizedFeature(row, ['lowNorm'])
      const mid = readNormalizedFeature(row, ['midNorm'])
      const high = readNormalizedFeature(row, ['highNorm'])
      const energy = readNormalizedFeature(row, ['energyNorm', 'rmsNorm'])
        ?? (low !== null || mid !== null || high !== null
          ? (low ?? 0) * 0.4 + (mid ?? 0) * 0.35 + (high ?? 0) * 0.25
          : null)

      if (energy === null) return null

      return {
        index,
        timeSec,
        energy,
        low,
        mid,
        high,
        flux: readNormalizedFeature(row, ['fluxNorm']),
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.timeSec - b.timeSec || a.index - b.index)
}

function medianValue(values) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

function summarizeMusicFeatureRows(rows) {
  if (!rows.length) return null

  const mean = key => {
    const values = rows.map(row => row[key]).filter(value => value !== null && value !== undefined)
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }

  const first = rows[0].energy
  const last = rows[rows.length - 1].energy

  return {
    meanEnergy: mean('energy'),
    meanLow: mean('low'),
    meanMid: mean('mid'),
    meanHigh: mean('high'),
    meanFlux: mean('flux'),
    energyTrend: last - first,
    sampleCount: rows.length,
  }
}

/**
 * Find energy-change candidates from normalized caller-supplied audio features.
 *
 * Expected feature fields:
 *   timeSec: seconds
 *   energyNorm or rmsNorm: normalized [0, 1] energy
 *   optional lowNorm, midNorm, highNorm, fluxNorm: normalized [0, 1]
 *
 * Candidates are analytical hints only; they are not measured musical
 * boundaries and must not be treated as automatic editorial cuts.
 */
export function detectEnergyChangeCandidates({
  audioFeatures = [],
  durationSec = 12,
  minGapSec = 1,
  threshold = 0.18,
  maxCandidates = 80,
} = {}) {
  const duration = Number(durationSec)
  if (!Number.isFinite(duration) || duration <= 0 || duration > 86400) {
    return { ok: false, status: 'unknown', reason: 'durationSec must be positive and <= 24 hours', candidates: [] }
  }
  if (!Number.isFinite(Number(minGapSec)) || Number(minGapSec) < 0.1 || Number(minGapSec) > 120) {
    return { ok: false, status: 'unknown', reason: 'minGapSec must be within [0.1, 120]', candidates: [] }
  }
  if (!Number.isFinite(Number(threshold)) || Number(threshold) < 0.01 || Number(threshold) > 1) {
    return { ok: false, status: 'unknown', reason: 'threshold must be within [0.01, 1]', candidates: [] }
  }
  if (!Number.isInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > 500) {
    return { ok: false, status: 'unknown', reason: 'maxCandidates must be an integer within [1, 500]', candidates: [] }
  }

  const rows = normalizeMusicFeatureRows(audioFeatures, duration)
  if (rows.length < 3) {
    return {
      ok: true,
      status: 'insufficient-data',
      candidates: [],
      authority: 'candidate-only-not-a-measured-musical-boundary',
      reason: 'at-least-three-normalized-energy-feature-rows-required',
    }
  }

  const changes = []
  for (let index = 1; index < rows.length; index++) {
    const previous = rows[index - 1]
    const current = rows[index]
    const delta = current.energy - previous.energy
    if (Math.abs(delta) < Number(threshold)) continue

    changes.push({
      timeSec: round4(current.timeSec),
      previousTimeSec: round4(previous.timeSec),
      previousEnergyNorm: round4(previous.energy),
      energyNorm: round4(current.energy),
      delta: round4(delta),
      magnitude: round4(Math.abs(delta)),
      direction: delta > 0 ? 'rising' : 'falling',
      authority: 'candidate-only-not-a-measured-musical-boundary',
      confidence: null,
      reviewRequired: true,
    })
  }

  const minGap = Number(minGapSec)
  const merged = []
  for (const candidate of changes) {
    const previous = merged[merged.length - 1]
    if (!previous || candidate.timeSec - previous.timeSec >= minGap) {
      merged.push(candidate)
    } else if (candidate.magnitude > previous.magnitude) {
      merged[merged.length - 1] = candidate
    }
  }

  return {
    ok: true,
    status: 'heuristic-candidates',
    threshold: Number(threshold),
    minGapSec: minGap,
    candidates: merged.slice(0, maxCandidates),
    authority: 'candidate-only-not-a-measured-musical-boundary',
    reviewRequired: true,
    confidence: null,
    source: 'caller-supplied-normalized-audio-features',
  }
}

/**
 * Produce heuristic section candidates from normalized energy features.
 * Section labels describe relative energy behavior, not verified song form.
 */
export function analyzeMusicStructure({
  audioFeatures = [],
  durationSec = 12,
  minSectionSec = 4,
  changeThreshold = 0.18,
  maxSections = 32,
} = {}) {
  const duration = Number(durationSec)
  if (!Number.isFinite(duration) || duration <= 0 || duration > 86400) {
    return { ok: false, status: 'unknown', reason: 'durationSec must be positive and <= 24 hours', sections: [] }
  }
  if (!Number.isFinite(Number(minSectionSec)) || Number(minSectionSec) < 0.5 || Number(minSectionSec) > 600) {
    return { ok: false, status: 'unknown', reason: 'minSectionSec must be within [0.5, 600]', sections: [] }
  }
  if (!Number.isInteger(maxSections) || maxSections < 1 || maxSections > 256) {
    return { ok: false, status: 'unknown', reason: 'maxSections must be an integer within [1, 256]', sections: [] }
  }

  const rows = normalizeMusicFeatureRows(audioFeatures, duration)
  if (rows.length < 3) {
    return {
      ok: true,
      status: 'insufficient-data',
      sections: [],
      reason: 'at-least-three-normalized-energy-feature-rows-required',
      authority: 'heuristic-structure-candidates-not-verified-song-form',
      reviewRequired: true,
      confidence: null,
    }
  }

  const energyChanges = detectEnergyChangeCandidates({
    audioFeatures,
    durationSec: duration,
    minGapSec: Math.max(0.5, Number(minSectionSec)),
    threshold: changeThreshold,
    maxCandidates: Math.min(500, maxSections * 4),
  })

  const boundaries = [0]
  if (energyChanges.ok) {
    for (const candidate of energyChanges.candidates) {
      if (candidate.timeSec > boundaries[boundaries.length - 1]
        && candidate.timeSec < duration
        && candidate.timeSec - boundaries[boundaries.length - 1] >= Number(minSectionSec)) {
        boundaries.push(candidate.timeSec)
      }
    }
  }
  if (duration - boundaries[boundaries.length - 1] < Number(minSectionSec) && boundaries.length > 1) {
    boundaries.pop()
  }
  boundaries.push(duration)

  while (boundaries.length - 1 > maxSections) {
    // Deterministically remove the narrowest interior interval.
    let removeAt = 1
    let narrowest = Infinity
    for (let index = 1; index < boundaries.length - 1; index++) {
      const width = Math.min(
        boundaries[index] - boundaries[index - 1],
        boundaries[index + 1] - boundaries[index],
      )
      if (width < narrowest) {
        narrowest = width
        removeAt = index
      }
    }
    boundaries.splice(removeAt, 1)
  }

  const globalSummary = summarizeMusicFeatureRows(rows)
  const sections = []

  for (let index = 0; index < boundaries.length - 1; index++) {
    const startSec = boundaries[index]
    const endSec = boundaries[index + 1]
    const sectionRows = rows.filter(row => row.timeSec >= startSec && row.timeSec < endSec)
    if (!sectionRows.length) continue

    const summary = summarizeMusicFeatureRows(sectionRows)
    const relativeEnergy = summary.meanEnergy - globalSummary.meanEnergy
    let label = 'steady'
    if (relativeEnergy >= 0.16) label = 'high-energy'
    else if (relativeEnergy <= -0.16) label = 'low-energy'
    else if (summary.energyTrend >= 0.12) label = 'rising-energy'
    else if (summary.energyTrend <= -0.12) label = 'falling-energy'

    sections.push({
      id: `music-section-${sections.length + 1}`,
      startSec: round3(startSec),
      endSec: round3(endSec),
      durationSec: round3(endSec - startSec),
      label,
      summary: {
        meanEnergyNorm: round4(summary.meanEnergy),
        energyTrend: round4(summary.energyTrend),
        meanLowNorm: summary.meanLow === null ? null : round4(summary.meanLow),
        meanMidNorm: summary.meanMid === null ? null : round4(summary.meanMid),
        meanHighNorm: summary.meanHigh === null ? null : round4(summary.meanHigh),
        meanFluxNorm: summary.meanFlux === null ? null : round4(summary.meanFlux),
        sampleCount: summary.sampleCount,
      },
      source: 'caller-supplied-normalized-audio-features',
      confidence: null,
      reviewRequired: true,
      authority: 'heuristic-structure-candidate-not-verified-song-form',
    })
  }

  return {
    ok: true,
    status: 'heuristic-structure-candidates',
    durationSec: duration,
    sections,
    energyChangeCandidates: energyChanges.ok ? energyChanges.candidates : [],
    source: 'caller-supplied-normalized-audio-features',
    confidence: null,
    reviewRequired: true,
    authority: 'heuristic-structure-candidates-not-verified-song-form',
  }
}

/**
 * Add cautious mood descriptors from normalized features.
 *
 * This intentionally returns heuristic tags rather than claiming to measure
 * emotion, genre, intent, or listener response. Confidence is always null.
 */
export function annotateMusicEmotionHeuristics({
  audioFeatures = [],
  sections = [],
  durationSec = 12,
} = {}) {
  const duration = Number(durationSec)
  if (!Number.isFinite(duration) || duration <= 0 || duration > 86400) {
    return { ok: false, status: 'unknown', reason: 'durationSec must be positive and <= 24 hours', annotations: [] }
  }

  const rows = normalizeMusicFeatureRows(audioFeatures, duration)
  if (rows.length < 3) {
    return {
      ok: true,
      status: 'insufficient-data',
      annotations: [],
      reason: 'at-least-three-normalized-energy-feature-rows-required',
      confidence: null,
      reviewRequired: true,
      authority: 'heuristic-mood-hints-not-emotion-measurement',
    }
  }

  const suppliedSections = Array.isArray(sections) && sections.length
    ? sections
      .map((section, index) => ({
        id: String(section?.id || `section-${index + 1}`),
        startSec: Number(section?.startSec),
        endSec: Number(section?.endSec),
      }))
      .filter(section => Number.isFinite(section.startSec)
        && Number.isFinite(section.endSec)
        && section.startSec >= 0
        && section.endSec > section.startSec
        && section.endSec <= duration)
    : [{ id: 'music-overall', startSec: 0, endSec: duration }]

  const annotations = []
  for (const section of suppliedSections) {
    const sectionRows = rows.filter(row => row.timeSec >= section.startSec && row.timeSec < section.endSec)
    if (sectionRows.length < 2) continue

    const summary = summarizeMusicFeatureRows(sectionRows)
    const tags = []
    const rationale = []

    if (summary.meanEnergy >= 0.68) {
      tags.push('energetic')
      rationale.push('relative energy level is high')
    } else if (summary.meanEnergy <= 0.32) {
      tags.push('calm')
      rationale.push('relative energy level is low')
    }

    if (summary.meanHigh !== null && summary.meanLow !== null) {
      const brightness = summary.meanHigh - summary.meanLow
      if (brightness >= 0.2) {
        tags.push('bright')
        rationale.push('high-frequency feature level exceeds low-frequency feature level')
      } else if (brightness <= -0.2) {
        tags.push('dark-toned')
        rationale.push('low-frequency feature level exceeds high-frequency feature level')
      }
    }

    if (summary.meanFlux !== null && summary.meanFlux >= 0.65) {
      tags.push('restless')
      rationale.push('transient-flux feature level is high')
    }

    if (summary.energyTrend >= 0.2) {
      tags.push('building')
      rationale.push('energy trend rises across the section')
    } else if (summary.energyTrend <= -0.2) {
      tags.push('settling')
      rationale.push('energy trend falls across the section')
    }

    if (!tags.length) {
      tags.push('neutral-or-undetermined')
      rationale.push('available normalized features do not support a stronger heuristic tag')
    }

    annotations.push({
      sectionId: section.id,
      startSec: round3(section.startSec),
      endSec: round3(section.endSec),
      tags,
      rationale,
      featureSummary: {
        meanEnergyNorm: round4(summary.meanEnergy),
        meanLowNorm: summary.meanLow === null ? null : round4(summary.meanLow),
        meanHighNorm: summary.meanHigh === null ? null : round4(summary.meanHigh),
        meanFluxNorm: summary.meanFlux === null ? null : round4(summary.meanFlux),
        energyTrend: round4(summary.energyTrend),
        sampleCount: summary.sampleCount,
      },
      confidence: null,
      reviewRequired: true,
      source: 'heuristic-from-caller-supplied-normalized-features',
      authority: 'heuristic-mood-hints-not-emotion-measurement',
    })
  }

  return {
    ok: true,
    status: 'heuristic-mood-annotations',
    annotations,
    confidence: null,
    reviewRequired: true,
    source: 'caller-supplied-normalized-audio-features',
    authority: 'heuristic-mood-hints-not-emotion-measurement',
    note: 'Mood tags are heuristic review prompts, not measured emotions or listener-response predictions.',
  }
}

