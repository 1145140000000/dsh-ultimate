// Round 26 (GPT backend review): whole-timeline realization integrity.
// Round 25 verified per-shot pixels; a missing/duplicated/reordered
// shot could still pass sampling. This module proves the committed
// artifact's actual frame sequence corresponds to the effective plan:
// exact bijection (no partial timeline_verified), provenance
// reconstruction AND whole-artifact pixel scan (segment metadata
// alone never suffices), audio-bound beat evidence, director-owned
// continuity anchors (aHash + color histogram, never averaged).
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashFileByFd, verifyCommittedProduction,
  reverifyCommittedProductionTopology } from './production-commit.js'
import { compileVisualContract, verifyVisualRealization } from './visual-realization.js'
import { compileTransitionContract, verifyTransitionRealization, verifyTemporalContinuity } from './transition-realization.js'
import { buildQualityFeedback, assertFeedbackHonest } from './quality-feedback.js'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' ? v.trim().slice(0, max) : ''
const canonNum = v => Number.isFinite(Number(v)) ? Number(Number(v).toFixed(6)) : null
function canonical(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map(canonical)
  if (isObj(value)) {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      if (value[k] === undefined) continue
      out[k] = canonical(value[k])
    }
    return out
  }
  if (typeof value === 'number') return canonNum(value)
  return value
}
const domainHash = (domain, value) =>
  createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
const isDigest = v => /^[0-9a-f]{64}$/.test(str(v, 80))

// Profile owns ceilings; contract may tighten, never widen (GPT A/C).
export const TIMELINE_VERIFIER_PROFILE = Object.freeze({
  verifierId: 'dsh-timeline-verifier',
  verifierVersion: 1,
  scanProfile: 'whole-artifact-32x32-v1',
  thresholds: Object.freeze({
    boundarySearchWindowFrames: 3,
    driftToleranceDefaultFrames: 1,
    driftToleranceCeilingFrames: 2,
    beatToleranceCeilingFrames: 2,
    cutMinMeanAbsDiff: 6,
    anchorAhashCeiling: 20,
    anchorHistogramCeiling: 0.6,
  }),
})
const DISSOLVE = new Set(['dissolve', 'crossfade', 'fade', 'fade-in', 'fade-out', 'opacity-fade-in'])

/** Beat-grid digest over audio-bound analysis evidence (GPT C). */
export function beatGridDigestOf(evidence) {
  return domainHash('DSH-BEAT-GRID-V1', {
    audioDigest: evidence?.audioDigest ?? null,
    analysisId: evidence?.analysisId ?? null,
    analysisVersion: evidence?.analysisVersion ?? null,
    analysisConfigDigest: evidence?.analysisConfigDigest ?? null,
    cutTargetFrames: evidence?.cutTargetFrames ?? null,
    rhythmicModel: evidence?.rhythmicModel ?? 'straight',
  })
}

/**
 * Compile timeline contract. Plan intervals must tile [0,totalFrames)
 * exactly; implicit gaps are never acceptable (declared gap = shot).
 */
export function compileTimelineContract({
  effectivePlan, effectivePlanDigest, visualContractDigest = null,
  fps = null, beatEvidence = null, continuityAnchors = [],
  driftToleranceFrames = null, profile = TIMELINE_VERIFIER_PROFILE,
} = {}) {
  const shotsIn = Array.isArray(effectivePlan?.shots) ? effectivePlan.shots : []
  if (!shotsIn.length) return fail('timeline_contract_no_shots')
  if (!str(effectivePlanDigest, 80)) return fail('timeline_contract_missing_plan_digest')
  const t = profile.thresholds
  const drift = driftToleranceFrames === null || driftToleranceFrames === undefined
    ? t.driftToleranceDefaultFrames : Number(driftToleranceFrames)
  if (!Number.isSafeInteger(drift) || drift < 0 || drift > t.driftToleranceCeilingFrames) {
    return fail('timeline_contract_drift_tolerance_too_wide', { driftToleranceFrames: drift, ceiling: t.driftToleranceCeilingFrames })
  }
  const violations = []
  const shots = []
  const seen = new Set()
  let cursor = 0
  for (const shot of shotsIn) {
    const shotId = str(shot.id, 128)
    const { startFrame, endFrameExclusive } = shot
    if (!shotId || seen.has(shotId)) { violations.push({ code: 'timeline_contract_duplicate_shot', shotId: shotId || null }); continue }
    seen.add(shotId)
    if (!Number.isSafeInteger(startFrame) || !Number.isSafeInteger(endFrameExclusive)
      || endFrameExclusive <= startFrame || startFrame !== cursor) {
      violations.push({ code: 'timeline_contract_tiling', shotId, startFrame, endFrameExclusive, expectedStart: cursor })
      continue
    }
    cursor = endFrameExclusive
    shots.push({ shotId, startFrame, endFrameExclusive, transitionIn: str(shot.transition, 64) || 'cut' })
  }
  if (violations.length) return fail('timeline_contract_invalid', { violations })
  // Beat evidence: renderer-supplied grids are rejected by construction
  // — required mode demands audio-bound analysis evidence (GPT C).
  let beat = null
  if (beatEvidence !== null && beatEvidence !== undefined) {
    const required = beatEvidence.required === true
    const targets = Array.isArray(beatEvidence.cutTargetFrames)
      ? beatEvidence.cutTargetFrames.map(Number) : []
    const tol = Number.isFinite(Number(beatEvidence.toleranceFrames))
      ? Number(beatEvidence.toleranceFrames) : t.beatToleranceCeilingFrames
    if (tol < 0 || tol > t.beatToleranceCeilingFrames) {
      return fail('timeline_contract_beat_tolerance_too_wide', { toleranceFrames: tol })
    }
    if (targets.some(v => !Number.isSafeInteger(v) || v < 0)) {
      return fail('timeline_contract_bad_beat_targets')
    }
    beat = {
      required, toleranceFrames: tol,
      cutTargetFrames: [...new Set(targets)].sort((a, b) => a - b),
      audioDigest: str(beatEvidence.audioDigest, 80) || null,
      analysisId: str(beatEvidence.analysisId, 128) || null,
      analysisVersion: str(beatEvidence.analysisVersion, 64) || null,
      analysisConfigDigest: str(beatEvidence.analysisConfigDigest, 80) || null,
      rhythmicModel: str(beatEvidence.rhythmicModel, 64) || 'straight',
      beatGridDigest: str(beatEvidence.beatGridDigest, 80) || null,
    }
    if (required) {
      if (!isDigest(beat.audioDigest) || !beat.analysisId || !beat.analysisVersion
        || !isDigest(beat.analysisConfigDigest) || !beat.cutTargetFrames.length) {
        return fail('timeline_contract_beat_evidence_incomplete')
      }
      if (beat.beatGridDigest !== beatGridDigestOf(beat)) {
        return fail('timeline_contract_beat_grid_digest_mismatch')
      }
    }
  }
  // Continuity anchors: director-declared only, thresholds capped.
  const anchors = []
  for (const a of Array.isArray(continuityAnchors) ? continuityAnchors : []) {
    const anchorId = str(a?.anchorId, 128)
    const fromShotId = str(a?.fromShotId, 128), toShotId = str(a?.toShotId, 128)
    const ahashMax = Number(a?.ahashMaxDistance), histMax = Number(a?.histogramMaxDistance)
    if (!anchorId || !seen.has(fromShotId) || !seen.has(toShotId)
      || !Number.isFinite(ahashMax) || ahashMax < 0 || ahashMax > t.anchorAhashCeiling
      || !Number.isFinite(histMax) || histMax < 0 || histMax > t.anchorHistogramCeiling) {
      return fail('timeline_contract_bad_anchor', { anchorId: anchorId || null })
    }
    anchors.push({
      anchorId, fromShotId, toShotId,
      relationship: str(a.relationship, 64) || 'same-scene',
      plateDigest: str(a.plateDigest, 80) || null,
      ahashMaxDistance: ahashMax, histogramMaxDistance: histMax,
    })
  }
  const body = {
    version: 1, effectivePlanDigest, visualContractDigest,
    fps: Number(fps) || null, totalFrames: cursor, shots,
    driftToleranceFrames: drift, beat, continuityAnchors: anchors,
    verifierId: profile.verifierId, verifierVersion: profile.verifierVersion,
    scanProfile: profile.scanProfile, thresholds: t,
  }
  return { ok: true, contract: { ...body, timelineContractDigest: domainHash('DSH-TIMELINE-CONTRACT-V1', body) } }
}

/** Whole-artifact low-cost feature scan: every frame, 32x32 grid. */
function scanArtifact(artifactPath, ffmpegPath) {
  const raw = execFileSync(ffmpegPath, [
    '-v', 'error', '-i', artifactPath,
    '-vf', 'scale=32:32', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { maxBuffer: 512 * 1024 * 1024 })
  const frameBytes = 32 * 32 * 3
  const count = Math.floor(raw.length / frameBytes)
  const frames = []
  for (let f = 0; f < count; f++) {
    const off = f * frameBytes
    const cells = new Array(64).fill(0)
    const hist = new Array(12).fill(0) // 4 bins per channel
    let r = 0, g = 0, b = 0
    for (let i = 0; i < 1024; i++) {
      const R = raw[off + i * 3], G = raw[off + i * 3 + 1], B = raw[off + i * 3 + 2]
      r += R; g += G; b += B
      hist[Math.min(3, R >> 6)]++; hist[4 + Math.min(3, G >> 6)]++; hist[8 + Math.min(3, B >> 6)]++
      const cx = Math.floor((i % 32) / 4), cy = Math.floor(Math.floor(i / 32) / 4)
      cells[cy * 8 + cx] += (0.2126 * R + 0.7152 * G + 0.0722 * B) / 16
    }
    const meanLuma = cells.reduce((a, c) => a + c, 0) / 64
    let bits = ''
    for (let i = 0; i < 64; i += 4) {
      let nibble = 0
      for (let j = 0; j < 4; j++) nibble = (nibble << 1) | (cells[i + j] >= meanLuma ? 1 : 0)
      bits += nibble.toString(16)
    }
    frames.push({
      frameIndex: f, meanRgb: [r / 1024, g / 1024, b / 1024].map(v => Number(v.toFixed(3))),
      ahash: bits, grid: cells.map(v => Number(v.toFixed(3))),
      histogram: hist.map(v => Number((v / 1024).toFixed(6))),
      frameDigest: createHash('sha256').update(raw.subarray(off, off + frameBytes)).digest('hex'),
    })
  }
  return frames
}
const gridDiff = (a, b) => {
  let s = 0
  for (let i = 0; i < 64; i++) s += Math.abs(a.grid[i] - b.grid[i])
  return Number((s / 64).toFixed(6))
}
const ahashDistance = (a, b) => {
  let d = 0
  for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1 } }
  return d
}
const histogramDistance = (a, b) => {
  let s = 0
  for (let i = 0; i < 12; i++) s += Math.abs(a.histogram[i] - b.histogram[i])
  return Number((s / 2).toFixed(6)) // 0..1 (three channels averaged by /2*... bounded)
}

/**
 * Verify whole timeline. Two sources must agree: segment provenance
 * reconstruction + whole-artifact scan. Grades never collapse:
 * timeline_verified | timeline_partial | timeline_failed |
 * timeline_not_evaluated; beat_*; continuity_* (GPT B/C/D).
 */
export function verifyTimelineRealization({
  contract, artifactPath, segmentRecords = null,
  expectedArtifactDigest = null, provenanceVerified = false,
  committedAudioDigest = null, ffmpegPath = 'ffmpeg',
} = {}) {
  const base = {
    verifierId: contract?.verifierId || TIMELINE_VERIFIER_PROFILE.verifierId,
    verifierVersion: contract?.verifierVersion || TIMELINE_VERIFIER_PROFILE.verifierVersion,
    timelineContractDigest: contract?.timelineContractDigest || null,
  }
  if (!contract?.timelineContractDigest || !Array.isArray(contract.shots) || !contract.shots.length) {
    return { ok: false, grade: 'timeline_not_evaluated', code: 'timeline_contract_missing', ...base }
  }
  const { timelineContractDigest, ...body } = contract
  if (domainHash('DSH-TIMELINE-CONTRACT-V1', body) !== timelineContractDigest) {
    return { ok: false, grade: 'timeline_failed', code: 'timeline_contract_digest_mismatch', ...base }
  }
  if (!provenanceVerified) {
    return { ok: false, grade: 'timeline_not_evaluated', code: 'provenance_not_verified', ...base }
  }
  let artifactDigest
  try { artifactDigest = hashFileByFd(artifactPath).sha256 } catch {
    return { ok: false, grade: 'timeline_not_evaluated', code: 'artifact_unreadable', ...base }
  }
  if (expectedArtifactDigest && artifactDigest !== expectedArtifactDigest) {
    return { ok: false, grade: 'timeline_failed', code: 'artifact_digest_mismatch', artifactDigest, ...base }
  }
  const t = contract.thresholds || TIMELINE_VERIFIER_PROFILE.thresholds
  const findings = []
  const failFinding = (code, extra = {}) => findings.push({ code, status: 'fail', ...extra })

  // --- Source 1: segment provenance reconstruction (exact bijection)
  let provenanceIntervals = null
  if (!Array.isArray(segmentRecords) || !segmentRecords.length) {
    findings.push({ code: 'segment_provenance_missing', status: 'not_evaluated' })
  } else {
    provenanceIntervals = []
    let cursor = 0
    segmentRecords.forEach((rec, i) => {
      const frameCount = Number(rec?.frameCount)
      provenanceIntervals.push({
        shotId: str(rec?.shotId, 128) || null, sequenceIndex: i,
        startFrame: cursor,
        endFrameExclusive: Number.isSafeInteger(frameCount) && frameCount > 0 ? cursor + frameCount : null,
        frameCount: Number.isSafeInteger(frameCount) ? frameCount : null,
        segmentDigest: str(rec?.segmentOutputDigest, 80) || null,
      })
      if (Number.isSafeInteger(frameCount) && frameCount > 0) cursor += frameCount
    })
    const plannedIds = contract.shots.map(s => s.shotId)
    const actualIds = provenanceIntervals.map(s => s.shotId)
    const counts = new Map()
    for (const id of actualIds) counts.set(id, (counts.get(id) || 0) + 1)
    for (const id of plannedIds) if (!counts.has(id)) failFinding('missing_shot', { shotId: id })
    for (const [id, n] of counts) {
      if (n > 1) failFinding('duplicate_shot', { shotId: id, count: n })
      if (!plannedIds.includes(id)) failFinding('unknown_shot', { shotId: id })
    }
    if (actualIds.length === plannedIds.length && actualIds.some((id, i) => id !== plannedIds[i])
      && [...actualIds].sort().join() === [...plannedIds].sort().join()) {
      failFinding('reordered_shots', { planned: plannedIds, actual: actualIds })
    }
    for (const iv of provenanceIntervals) {
      const planned = contract.shots.find(s => s.shotId === iv.shotId)
      if (!planned) continue
      if (iv.endFrameExclusive === null) { failFinding('segment_frame_count_invalid', { shotId: iv.shotId }); continue }
      const startDrift = Math.abs(iv.startFrame - planned.startFrame)
      const durationDrift = Math.abs((iv.endFrameExclusive - iv.startFrame)
        - (planned.endFrameExclusive - planned.startFrame))
      if (startDrift > contract.driftToleranceFrames || durationDrift > contract.driftToleranceFrames) {
        failFinding('interval_drift', { shotId: iv.shotId, startDrift, durationDrift, tolerance: contract.driftToleranceFrames })
      }
    }
    if (cursor !== contract.totalFrames && Math.abs(cursor - contract.totalFrames) > contract.driftToleranceFrames) {
      failFinding('provenance_total_mismatch', { provenanceFrames: cursor, planFrames: contract.totalFrames })
    }
  }

  // --- Source 2: whole-artifact scan (encoded truth, GPT RB-02)
  let frames = null
  try { frames = scanArtifact(artifactPath, ffmpegPath) } catch { frames = null }
  const detectedCuts = []
  if (!frames || !frames.length) {
    findings.push({ code: 'artifact_scan_unavailable', status: 'not_evaluated' })
  } else {
    if (Math.abs(frames.length - contract.totalFrames) > contract.driftToleranceFrames) {
      failFinding('artifact_frame_count_mismatch', { artifactFrames: frames.length, planFrames: contract.totalFrames })
    }
    for (let i = 1; i < frames.length; i++) {
      const diff = gridDiff(frames[i - 1], frames[i])
      if (diff >= t.cutMinMeanAbsDiff) detectedCuts.push({ frame: i, diff })
    }
    const plannedBoundaries = contract.shots.slice(1).map(s => ({
      shotId: s.shotId, frame: s.startFrame, transitionIn: s.transitionIn,
    }))
    const W = t.boundarySearchWindowFrames
    for (const b of plannedBoundaries) {
      if (DISSOLVE.has(b.transitionIn)) continue // gradual model in visual verifier
      const near = detectedCuts.filter(c => Math.abs(c.frame - b.frame) <= W)
      if (!near.length) failFinding('expected_cut_missing', { shotId: b.shotId, plannedFrame: b.frame })
      else {
        const best = near.sort((x, y) => Math.abs(x.frame - b.frame) - Math.abs(y.frame - b.frame))[0]
        if (Math.abs(best.frame - b.frame) > contract.driftToleranceFrames) {
          failFinding('cut_position_drift', { shotId: b.shotId, plannedFrame: b.frame, actualFrame: best.frame })
        }
      }
    }
    for (const c of detectedCuts) {
      const explained = plannedBoundaries.some(b => Math.abs(c.frame - b.frame) <= W)
      if (!explained) failFinding('unexpected_cut', { frame: c.frame, diff: c.diff })
    }
    // Repeated-interval attack: long exact-duplicate frame run inside
    // a motion shot region (duplicated range preserving metadata).
    let runStart = 0
    for (let i = 1; i <= frames.length; i++) {
      if (i === frames.length || frames[i].frameDigest !== frames[runStart].frameDigest) {
        const runLength = i - runStart
        const shot = contract.shots.find(s => runStart >= s.startFrame && runStart < s.endFrameExclusive)
        if (shot && runLength > (shot.endFrameExclusive - shot.startFrame)) {
          failFinding('repeated_frames_exceed_shot', { shotId: shot.shotId, runStart, runLength })
        }
        runStart = i
      }
    }
  }
  let digestAfter
  try { digestAfter = hashFileByFd(artifactPath).sha256 } catch { digestAfter = null }
  if (digestAfter !== artifactDigest) {
    return { ok: false, grade: 'timeline_failed', code: 'artifact_modified_during_scan', artifactDigest, ...base }
  }

  // --- Beat verification on actual cut positions (GPT C)
  let beatGrade, beatOffsets = []
  if (!contract.beat) beatGrade = 'beat_not_applicable'
  else if (!contract.beat.required) beatGrade = 'beat_advisory'
  else if (committedAudioDigest && committedAudioDigest !== contract.beat.audioDigest) {
    beatGrade = 'beat_failed'
    findings.push({ code: 'beat_audio_digest_mismatch', status: 'fail' })
  } else if (!frames) beatGrade = 'beat_not_evaluated'
  else {
    const actualCuts = contract.shots.slice(1).map(s => {
      const near = detectedCuts.filter(c => Math.abs(c.frame - s.startFrame) <= t.boundarySearchWindowFrames)
      return near.length ? near.sort((x, y) => Math.abs(x.frame - s.startFrame) - Math.abs(y.frame - s.startFrame))[0].frame
        : s.startFrame
    })
    beatOffsets = actualCuts.map(frame => {
      const nearest = contract.beat.cutTargetFrames.reduce((best, target) =>
        Math.abs(target - frame) < Math.abs(best - frame) ? target : best, contract.beat.cutTargetFrames[0])
      return { cutFrame: frame, nearestTarget: nearest, offsetFrames: frame - nearest }
    })
    beatGrade = beatOffsets.every(o => Math.abs(o.offsetFrames) <= contract.beat.toleranceFrames)
      ? 'beat_verified' : 'beat_failed'
    if (beatGrade === 'beat_failed') findings.push({ code: 'cut_off_beat', status: 'fail', beatOffsets })
  }

  // --- Continuity anchors: aHash AND histogram, never averaged (GPT D)
  let continuityGrade
  const anchorResults = []
  if (!contract.continuityAnchors?.length) continuityGrade = 'continuity_not_applicable'
  else if (!frames) continuityGrade = 'continuity_not_evaluated'
  else {
    for (const a of contract.continuityAnchors) {
      const from = contract.shots.find(s => s.shotId === a.fromShotId)
      const to = contract.shots.find(s => s.shotId === a.toShotId)
      const fFrom = frames[from.endFrameExclusive - 1], fTo = frames[to.startFrame]
      if (!fFrom || !fTo) { anchorResults.push({ anchorId: a.anchorId, status: 'not_evaluated' }); continue }
      const ahashDist = ahashDistance(fFrom.ahash, fTo.ahash)
      const histDist = histogramDistance(fFrom, fTo)
      const pass = ahashDist <= a.ahashMaxDistance && histDist <= a.histogramMaxDistance
      anchorResults.push({
        anchorId: a.anchorId, status: pass ? 'pass' : 'fail',
        ahashDistance: ahashDist, ahashMaxDistance: a.ahashMaxDistance,
        histogramDistance: histDist, histogramMaxDistance: a.histogramMaxDistance,
      })
    }
    continuityGrade = anchorResults.some(r => r.status === 'fail') ? 'continuity_failed'
      : anchorResults.some(r => r.status === 'not_evaluated') ? 'continuity_partial'
      : 'continuity_verified'
  }

  const failed = findings.filter(f => f.status === 'fail')
  const incomplete = findings.filter(f => f.status === 'not_evaluated')
  const grade = failed.length ? 'timeline_failed'
    : incomplete.length ? 'timeline_partial' : 'timeline_verified'
  const mapping = contract.shots.map(s => ({
    shotId: s.shotId,
    planned: { startFrame: s.startFrame, endFrameExclusive: s.endFrameExclusive },
    actual: provenanceIntervals?.find(iv => iv.shotId === s.shotId)
      ? { startFrame: provenanceIntervals.find(iv => iv.shotId === s.shotId).startFrame,
          endFrameExclusive: provenanceIntervals.find(iv => iv.shotId === s.shotId).endFrameExclusive }
      : null,
  }))
  const reportBody = {
    artifactDigest, timelineContractDigest,
    effectivePlanDigest: contract.effectivePlanDigest,
    visualContractDigest: contract.visualContractDigest,
    verifierId: base.verifierId, verifierVersion: base.verifierVersion,
    scanProfile: contract.scanProfile,
    artifactFrames: frames?.length ?? null, planFrames: contract.totalFrames,
    mapping, detectedCuts, findings, grade, beatGrade, beatOffsets,
    continuityGrade, anchorResults,
  }
  const reportDigest = domainHash('DSH-TIMELINE-REPORT-V1', reportBody)
  return {
    ok: grade === 'timeline_verified', grade, beatGrade, continuityGrade,
    artifactDigest, mapping, detectedCuts, findings, beatOffsets, anchorResults,
    dimensions: {
      timeline_verified: grade === 'timeline_verified',
      beat_verified: beatGrade === 'beat_verified',
      continuity_verified: continuityGrade === 'continuity_verified',
    },
    summary: grade === 'timeline_verified'
      ? `${contract.shots.length} of ${contract.shots.length} shots mapped exactly; whole-artifact scan agrees.`
      : `Timeline not verified (${grade}): ${failed.map(f => f.code).join(', ') || incomplete.map(f => f.code).join(', ')}.`,
    reportDigest, ...base,
  }
}

/**
 * Tool handler core (GPT E, Option A): caller supplies productionDir
 * + director plan inputs; provenance is established here from the
 * committed manifest — caller provenance assertions are rejected.
 */
export function runProductionVerification({
  productionDir, effectivePlan, effectivePlanDigest,
  declaredVisuals = [], outputSpec = null, fps = null,
  beatEvidence = null, continuityAnchors = [], committedAudioDigest = null,
  declaredTransitions = [], continuityChecks = [],
  writeAttestation = true, ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe',
  ...rest
} = {}) {
  if ('provenanceVerified' in rest || 'grade' in rest || 'reportDigest' in rest) {
    return fail('caller_provenance_assertion_rejected')
  }
  if (!str(productionDir, 1024)) return fail('production_dir_required')
  const committed = verifyCommittedProduction(productionDir)
  if (!committed.ok) return fail('provenance_not_verified', { reason: committed.code })
  const manifest = committed.manifest
  // Round 106: rescan the production directory and bind the
  // topology reconciliation into the attestation. A dirty directory
  // (residue/missing/truncated) can never read productionVerified,
  // however good the pixels are.
  const topology = reverifyCommittedProductionTopology(productionDir)
  const topologyAttestation = topology.topologyAttestation ?? null
  const artifactPath = join(productionDir, manifest.outputRef)
  const visualCompiled = compileVisualContract({
    effectivePlan, effectivePlanDigest,
    bindingDigest: manifest.bindingDigest ?? null,
    packetDigest: manifest.packetDigest ?? null,
    declaredVisuals, outputSpec,
  })
  if (!visualCompiled.ok) return visualCompiled
  const timelineCompiled = compileTimelineContract({
    effectivePlan, effectivePlanDigest,
    visualContractDigest: visualCompiled.contract.contractDigest,
    fps, beatEvidence, continuityAnchors,
  })
  if (!timelineCompiled.ok) return timelineCompiled
  const visual = verifyVisualRealization({
    contract: visualCompiled.contract, artifactPath,
    expectedArtifactDigest: manifest.outputDigest, provenanceVerified: true,
    packetDigest: manifest.packetDigest ?? null,
    bindingDigest: manifest.bindingDigest ?? null, ffmpegPath, ffprobePath,
  })
  const timeline = verifyTimelineRealization({
    contract: timelineCompiled.contract, artifactPath,
    segmentRecords: manifest.segments ?? [],
    expectedArtifactDigest: manifest.outputDigest, provenanceVerified: true,
    committedAudioDigest, ffmpegPath,
  })
  const transitionCompiled = compileTransitionContract({
    effectivePlan, effectivePlanDigest,
    timelineContractDigest: timelineCompiled.contract.timelineContractDigest,
    declaredTransitions,
  })
  if (!transitionCompiled.ok) return transitionCompiled
  const transition = verifyTransitionRealization({
    contract: transitionCompiled.contract, artifactPath,
    expectedArtifactDigest: manifest.outputDigest, provenanceVerified: true, ffmpegPath,
  })
  const temporal = verifyTemporalContinuity({
    checks: continuityChecks, artifactPath,
    expectedArtifactDigest: manifest.outputDigest, provenanceVerified: true, ffmpegPath,
  })
  const feedback = buildQualityFeedback({ reports: [
    { dimension: 'timeline', reportDigest: timeline.reportDigest, findings: timeline.findings },
    { dimension: 'transition', reportDigest: transition.reportDigest, findings: transition.findings },
    { dimension: 'continuity', reportDigest: temporal.reportDigest, findings: temporal.findings },
  ] })
  const honest = assertFeedbackHonest(feedback)
  if (!honest.ok) return honest
  // Conditional overall claim from immutable contract (GPT §4/R27 E).
  const beatRequired = timelineCompiled.contract.beat?.required === true
  const continuityRequired = (timelineCompiled.contract.continuityAnchors?.length ?? 0) > 0
  const transitionRequired = transitionCompiled.contract.boundaries.length > 0
  const temporalRequired = Array.isArray(continuityChecks) && continuityChecks.length > 0
  const productionVerified = topology.ok
    && visual.grade === 'pixel_verified'
    && timeline.grade === 'timeline_verified'
    && (!beatRequired || timeline.beatGrade === 'beat_verified')
    && (!continuityRequired || timeline.continuityGrade === 'continuity_verified')
    && (!transitionRequired || transition.grade === 'transition_verified')
    && (!temporalRequired || temporal.grade === 'continuity_verified')
  const attestationBody = {
    kind: 'production-verification-attestation', version: 2,
    effectivePlanDigest,
    visualContractDigest: visualCompiled.contract.contractDigest,
    timelineContractDigest: timelineCompiled.contract.timelineContractDigest,
    productionManifestDigest: manifest.manifestDigest ?? null,
    artifactDigest: manifest.outputDigest,
    visualReportDigest: visual.reportDigest ?? null,
    timelineReportDigest: timeline.reportDigest ?? null,
    grades: {
      pixel: visual.grade, plate: visual.plateGrade,
      timeline: timeline.grade, beat: timeline.beatGrade,
      continuity: timeline.continuityGrade,
      transition: transition.grade, temporalContinuity: temporal.grade,
      topology: topology.ok ? 'topology_clean' : 'topology_dirty',
    },
    topologyAttestation,
    topologyReconciliationDigest:
      topologyAttestation?.reconciliationDigest ?? null,
    productionVerified,
  }
  const attestation = {
    ...attestationBody,
    attestationDigest: domainHash('DSH-PRODUCTION-ATTESTATION-V2', attestationBody),
  }
  // Attestation v3 (GPT R27 D): binds transition/continuity/feedback
  // digests; v2 preserved immutably, never overwritten.
  const attestationV3Body = {
    kind: 'production-verification-attestation', version: 3,
    previousAttestationDigest: attestation.attestationDigest,
    effectivePlanDigest,
    visualContractDigest: visualCompiled.contract.contractDigest,
    timelineContractDigest: timelineCompiled.contract.timelineContractDigest,
    transitionContractDigest: transitionCompiled.contract.transitionContractDigest,
    productionManifestDigest: manifest.manifestDigest ?? null,
    artifactDigest: manifest.outputDigest,
    visualReportDigest: visual.reportDigest ?? null,
    timelineReportDigest: timeline.reportDigest ?? null,
    transitionReportDigest: transition.reportDigest ?? null,
    temporalContinuityReportDigest: temporal.reportDigest ?? null,
    feedbackDigest: feedback.feedbackDigest,
    feedbackPolicyDigest: feedback.policyDigest,
    grades: attestationBody.grades, productionVerified,
    topologyAttestation,
    topologyReconciliationDigest:
      topologyAttestation?.reconciliationDigest ?? null,
  }
  const attestationV3 = { ...attestationV3Body,
    attestationDigest: domainHash('DSH-PRODUCTION-ATTESTATION-V3', attestationV3Body) }
  let attestationWrite = null
  if (writeAttestation) {
    for (const [name, obj] of [['production-attestation-v2.json', attestation],
      ['production-attestation-v3.json', attestationV3]]) {
      const path = join(productionDir, name)
      const content = `${JSON.stringify(obj, null, 2)}\n`
      if (existsSync(path)) {
        attestationWrite = readFileSync(path, 'utf8') === content
          ? { ok: true, path, idempotent: true } : fail('attestation_conflict', { path })
      } else {
        writeFileSync(path, content, { flag: 'wx', mode: 0o600 })
        attestationWrite = { ok: true, path }
      }
      if (!attestationWrite.ok) break
    }
  }
  return {
    ok: productionVerified, productionVerified,
    productionIdentity: manifest.identity ?? null,
    artifactDigest: manifest.outputDigest, effectivePlanDigest,
    visualContractDigest: visualCompiled.contract.contractDigest,
    timelineContractDigest: timelineCompiled.contract.timelineContractDigest,
    grades: attestationBody.grades, visual, timeline, transition, temporal,
    topologyReconciliation: topology.reconciliation ?? null,
    topologyAttestation,
    diagnostics: feedback.diagnostics, feedbackDigest: feedback.feedbackDigest,
    attestation, attestationV3, attestationWrite,
  }
}
