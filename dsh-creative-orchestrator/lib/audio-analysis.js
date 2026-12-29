import { TRUST_LEVELS, getAudioLedgerScope, verifyRuntimeAudioEvidence } from './evidence-trust.js'
import { _sealRuntimeEvidence, _signAudioTokenInternal } from './internal/evidence-seal.js'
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
  const base={ok:true,status:isMeasured?'measured':'user-supplied',bpmSource,measured:isMeasured,evidenceBound:isMeasured,ledgerScope:getAudioLedgerScope(),evidenceKind:isMeasured?'runtime-ledger-hmac':'none',...(evidenceRejectedReason?{evidenceRejectedReason}:{}),bpm,beatSec:Number(beatSec.toFixed(8)),offsetSec,durationSec,confidence:finite(confidence)?Math.max(0,Math.min(1,confidence)):null,source:input.source||bpmSource,beats};
  return isMeasured?_sealRuntimeEvidence(base,{source:bpmSource}):{...base,trusted:false,verified:false,trustLevel};
}
export function annotateAudioSections(sections=[],durationSec){
  const errors=[],out=[];let previous=0
  for(let i=0;i<(Array.isArray(sections)?sections:[]).length;i++){const s=sections[i]||{},start=Number(s.startSec),end=Number(s.endSec)
    if(!finite(start)||!finite(end)||start<0||end<=start||end>Number(durationSec)){errors.push(`invalid section range at index ${i}`);continue}
    if(start<previous-1e-6)errors.push(`overlapping or unordered section at index ${i}`);previous=end
    out.push({id:String(s.id||`section-${i+1}`),label:String(s.label||'unknown'),startSec:start,endSec:end,source:s.source||'unverified',confidence:finite(s.confidence)?Math.max(0,Math.min(1,Number(s.confidence))):null})
  }
  return {ok:errors.length===0,sections:out,errors,note:out.length?'Sections retain their evidence source.':'No audio section evidence; keep section boundaries unknown.'}
}
export function beatPhase(timeSec,beatGrid){if(!finite(timeSec)||!beatGrid?.ok||!finite(beatGrid.beatSec))return {known:false,phase:null,beatIndex:null};const raw=(Number(timeSec)-beatGrid.offsetSec)/beatGrid.beatSec;return {known:true,phase:((raw%1)+1)%1,beatIndex:Math.floor(raw),bar:Math.floor(raw/4)+1,beat:((Math.floor(raw)%4)+4)%4+1}}

export function buildThreeBandMotionCurves({ durationSec = 10, fps = 30, bpm = 120, beats = null, onsets = null } = {}) {
  const rawDur = Number(durationSec)
  const dur = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(0.5, Math.min(3600, rawDur)) : 10
  const rawRate = Number(fps)
  const rate = Number.isFinite(rawRate) && rawRate > 0 ? Math.max(1, Math.min(120, rawRate)) : 30
  const rawBpm = Number(bpm)
  const safeBpm = Number.isFinite(rawBpm) && rawBpm > 0 ? Math.max(30, Math.min(300, rawBpm)) : 120
  const beatSec = 60 / safeBpm
  const totalFrames = Math.max(1, Math.min(432000, Math.ceil(dur * rate)))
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
    const midVocal = Number((0.35 + 0.65 * Math.sin(phrasePhase * Math.PI)).toFixed(4))
    // High/Transient (4-16kHz hi-hat): crisp off-beat spikes
    let highTransient = 0
    for (const ot of onsetTimes) {
      const dt = t - ot
      if (dt >= 0 && dt < 0.22) highTransient = Math.max(highTransient, Math.exp(-dt * 18))
    }
    frames.push({
      frame: f,
      timeSec: Number(t.toFixed(4)),
      bassEnvelope: Number(bass.toFixed(4)),
      midVocalEnvelope: midVocal,
      highTransientEnvelope: Number(highTransient.toFixed(4)),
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
      rawPeaks.push({ timeSec: Number(t.toFixed(4)), score: Number(scores[i].toFixed(4)) })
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
    threshold: Number(threshold.toFixed(4)),
    authority: 'candidate-only-not-an-editorial-cut',
    candidates: merged.slice(0, Math.max(1, Number(maxCuts) || 120)),
  }
}

export function buildPhrasePacedCutPlan({ durationSec = 12, onsetTimes = [], bpm = 128, barBeats = 4 } = {}) {
  const dur = Math.max(1, Number(durationSec) || 12)
  const safeBpm = Math.max(40, Math.min(240, Number(bpm) || 128))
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
    const segDur = Number(Math.max(0.22, nextT - t).toFixed(3))
    cuts.push({
      index: idx++,
      startSec: Number(t.toFixed(3)),
      endSec: Number((t + segDur).toFixed(3)),
      durationSec: segDur,
      phase: isClimax ? 'climax-burst' : 'buildup-hold',
      snappedToOnset: onsets.some(ot => Math.abs(ot - (t + segDur)) < 1e-3),
    })
    t += segDur
  }
  return { ok: true, bpm: safeBpm, durationSec: dur, phraseSec: Number(phraseSec.toFixed(3)), cuts }
}
