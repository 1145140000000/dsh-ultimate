// Round 25 (GPT backend review): verified visual realization.
// Director intent -> actual visual -> independent verification.
// Round 24 proved what went in and what came out; this proves what
// came out matches what the director asked for. Five independent
// dimensions, never merged into one boolean: provenance / structural
// / pixel / temporal / plate-similarity. Provenance failure
// short-circuits; visual success never overrides it. The committed
// manifest is immutable: visual evidence is a separate attestation
// referencing it. Deterministic checks only; no AI judge.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashFileByFd } from './production-commit.js'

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

// Versioned verifier profile owns measurement semantics + baseline
// thresholds (GPT D). Contract owns permitted tolerance, bound into
// contractDigest before rendering; renderer owns neither.
export const VISUAL_VERIFIER_PROFILE = Object.freeze({
  verifierId: 'dsh-visual-verifier',
  verifierVersion: 1,
  samplingProfile: 'interior-5+boundary-v1',
  thresholds: Object.freeze({
    blackLuminanceMax: 8,        // mean luma below this = black frame
    motionMinMeanAbsDiff: 2,     // motion-required shots, 0..255 scale
    motionFloor: 1.5,            // contract may not weaken below this
    colorToleranceDefault: 40,
    colorToleranceCeiling: 80,   // contract may not widen beyond this
    boundaryCutMinDiff: 6,       // hard cut must visibly change
    dissolveMaxStepRatio: 0.75,  // dissolve: no single step dominates
    plateAhashMaxDistance: 12,   // of 64 bits; similarity, not identity
    durationToleranceFrames: 2,
  }),
})
const KNOWN_TRANSITIONS = new Set(['cut', 'hard-cut', 'dissolve', 'crossfade', 'fade', 'fade-in', 'fade-out', 'opacity-fade-in', 'none'])
const SUPPORTED_DECLARED = new Set(['dominantColor', 'motion', 'expectBlack', 'plate', 'layoutZone'])

/**
 * Compile per-shot visual contracts. Effective plan is authoritative;
 * declared visuals supplement, never override plan timing/transition.
 * Unsupported mandatory declarations are recorded, not omitted
 * (unsupported != not_required, GPT B).
 */
export function compileVisualContract({
  effectivePlan, effectivePlanDigest, bindingDigest = null, packetDigest = null,
  declaredVisuals = [], outputSpec = null, profile = VISUAL_VERIFIER_PROFILE,
} = {}) {
  const shots = Array.isArray(effectivePlan?.shots) ? effectivePlan.shots : []
  if (!shots.length) return fail('visual_contract_no_shots')
  if (!str(effectivePlanDigest, 80)) return fail('visual_contract_missing_plan_digest')
  const declared = new Map()
  for (const d of Array.isArray(declaredVisuals) ? declaredVisuals : []) {
    if (isObj(d) && str(d.shotId, 128)) declared.set(str(d.shotId, 128), d)
  }
  const violations = []
  const contracts = []
  for (const shot of shots) {
    const shotId = str(shot.id, 128)
    const startFrame = shot.startFrame, endFrameExclusive = shot.endFrameExclusive
    if (!shotId || !Number.isSafeInteger(startFrame) || !Number.isSafeInteger(endFrameExclusive)
      || endFrameExclusive <= startFrame || startFrame < 0) {
      violations.push({ code: 'visual_contract_bad_shot_interval', shotId: shotId || null })
      continue
    }
    const d = declared.get(shotId) || {}
    const unsupported = Object.keys(d).filter(k => k !== 'shotId' && !SUPPORTED_DECLARED.has(k))
    const transitionIn = str(shot.transition, 64) || 'cut'
    if (!KNOWN_TRANSITIONS.has(transitionIn)) unsupported.push(`transition:${transitionIn}`)
    let dominantColor = null
    if (d.dominantColor !== undefined) {
      const rgb = Array.isArray(d.dominantColor?.rgb) ? d.dominantColor.rgb.map(Number) : []
      const tolerance = Number.isFinite(Number(d.dominantColor?.tolerance))
        ? Number(d.dominantColor.tolerance) : profile.thresholds.colorToleranceDefault
      if (rgb.length !== 3 || rgb.some(v => !Number.isFinite(v) || v < 0 || v > 255)) {
        violations.push({ code: 'visual_contract_bad_color', shotId })
      } else if (tolerance > profile.thresholds.colorToleranceCeiling || tolerance <= 0) {
        // Threshold weakening at compile time is refused (GPT D).
        violations.push({ code: 'visual_contract_tolerance_too_wide', shotId, tolerance })
      } else dominantColor = { rgb, tolerance }
    }
    const motionDeclared = str(d.motion, 32)
    const motion = motionDeclared === 'required' || motionDeclared === 'static'
      ? motionDeclared
      : (shot.visualChangePlan ? 'required' : 'static-allowed')
    let plate = null
    if (d.plate !== undefined) {
      plate = {
        plateDigest: str(d.plate?.plateDigest, 80) || null,
        required: d.plate?.required === true,
        ahash: /^[0-9a-f]{16}$/i.test(str(d.plate?.ahash, 32)) ? str(d.plate.ahash, 32).toLowerCase() : null,
      }
      if (plate.required && !plate.ahash) unsupported.push('plate:required-without-ahash')
    }
    const assertions = ['coverage', 'decodable', 'black-frame', 'shot-timing', 'transition']
    if (dominantColor) assertions.push('dominant-color')
    if (motion === 'required') assertions.push('motion', 'freeze')
    if (plate?.required) assertions.push('plate-similarity')
    contracts.push({
      shotId, startFrame, endFrameExclusive, transitionIn, motion,
      expectBlack: d.expectBlack === true,
      layoutZone: str(d.layoutZone, 64) || str(shot.infoHierarchy?.layoutZone, 64) || null,
      dominantColor, plate, assertions, unsupported,
    })
  }
  if (violations.length) return fail('visual_contract_invalid', { violations })
  const body = {
    version: 1, effectivePlanDigest, bindingDigest, packetDigest,
    outputSpec: outputSpec ? {
      width: Number(outputSpec.width) || null, height: Number(outputSpec.height) || null,
      fps: Number(outputSpec.fps) || null,
    } : null,
    verifierId: profile.verifierId, verifierVersion: profile.verifierVersion,
    samplingProfile: profile.samplingProfile, thresholds: profile.thresholds,
    shots: contracts,
  }
  return { ok: true, contract: { ...body, contractDigest: domainHash('DSH-VISUAL-CONTRACT-V1', body) } }
}

/** Weakening requires explicit authorization + reapproval record. */
export function assertContractNotWeakened(prev, next, { authorization = null } = {}) {
  if (!prev?.contractDigest || !next?.contractDigest) return fail('contract_missing')
  if (prev.contractDigest === next.contractDigest) return { ok: true, unchanged: true }
  const changes = []
  const prevShots = new Map((prev.shots || []).map(s => [s.shotId, s]))
  for (const s of next.shots || []) {
    const p = prevShots.get(s.shotId)
    if (!p) continue
    for (const a of p.assertions || []) {
      if (!(s.assertions || []).includes(a)) changes.push({ shotId: s.shotId, removedAssertion: a })
    }
    if (p.dominantColor && s.dominantColor && s.dominantColor.tolerance > p.dominantColor.tolerance) {
      changes.push({ shotId: s.shotId, threshold: 'colorTolerance', from: p.dominantColor.tolerance, to: s.dominantColor.tolerance })
    }
    if (p.motion === 'required' && s.motion !== 'required') changes.push({ shotId: s.shotId, weakened: 'motion' })
    if (p.plate?.required && !s.plate?.required) changes.push({ shotId: s.shotId, weakened: 'plate-required' })
  }
  for (const id of prevShots.keys()) {
    if (!(next.shots || []).some(s => s.shotId === id)) changes.push({ shotId: id, removedShot: true })
  }
  if (!changes.length) return { ok: true, changes }
  if (!authorization?.authorizedBy || !authorization?.reapprovedPlanDigest) {
    return fail('contract_weakening_unauthorized', { changes, prevContractDigest: prev.contractDigest, nextContractDigest: next.contractDigest })
  }
  return { ok: true, changes, authorizedWeakening: true, prevContractDigest: prev.contractDigest, nextContractDigest: next.contractDigest }
}

/** Deterministic multi-frame sampling (GPT C): never midpoint-only,
 * never duplicate a frame and count it twice. */
export function visualSamplePlan(contract) {
  const shots = []
  for (const s of contract?.shots || []) {
    const n = s.endFrameExclusive - s.startFrame
    let offsets
    if (n >= 5) offsets = [0, Math.floor((n - 1) * 0.25), Math.floor((n - 1) * 0.5), Math.floor((n - 1) * 0.75), n - 1]
    else if (n >= 3) offsets = [0, Math.floor((n - 1) / 2), n - 1]
    else offsets = Array.from({ length: n }, (_, i) => i)
    const frames = [...new Set(offsets.map(o => s.startFrame + o))].sort((a, b) => a - b)
    shots.push({ shotId: s.shotId, frames })
  }
  const boundaries = []
  const list = contract?.shots || []
  for (let i = 1; i < list.length; i++) {
    boundaries.push({
      fromShotId: list[i - 1].shotId, toShotId: list[i].shotId,
      cutFrame: list[i].startFrame, transitionIn: list[i].transitionIn,
      frames: [list[i].startFrame - 1, list[i].startFrame],
    })
  }
  return { shots, boundaries }
}

function probeArtifact(artifactPath, ffprobePath) {
  const out = execFileSync(ffprobePath, [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,avg_frame_rate,nb_frames,duration',
    '-of', 'json', artifactPath,
  ], { maxBuffer: 1024 * 1024 }).toString()
  const stream = JSON.parse(out).streams?.[0]
  if (!stream) throw new Error('no_video_stream')
  const [num, den] = String(stream.avg_frame_rate || '0/1').split('/').map(Number)
  return {
    width: Number(stream.width), height: Number(stream.height),
    fps: den ? num / den : 0,
    nbFrames: Number.isFinite(Number(stream.nb_frames)) ? Number(stream.nb_frames) : null,
    durationSec: Number.isFinite(Number(stream.duration)) ? Number(stream.duration) : null,
  }
}

function extractFrameStats(artifactPath, frameIndex, ffmpegPath) {
  // 64x64 rgb24 grid: mean color, luma, black ratio, 8x8 ahash.
  const raw = execFileSync(ffmpegPath, [
    '-v', 'error', '-i', artifactPath,
    '-vf', `select='eq(n\\,${frameIndex})',scale=64:64`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { maxBuffer: 4 * 1024 * 1024 })
  if (raw.length < 64 * 64 * 3) return null
  const px = 64 * 64
  let r = 0, g = 0, b = 0, black = 0
  const cells = new Array(64).fill(0)
  for (let i = 0; i < px; i++) {
    const R = raw[i * 3], G = raw[i * 3 + 1], B = raw[i * 3 + 2]
    r += R; g += G; b += B
    const luma = 0.2126 * R + 0.7152 * G + 0.0722 * B
    if (luma < 16) black++
    const cx = Math.floor((i % 64) / 8), cy = Math.floor(Math.floor(i / 64) / 8)
    cells[cy * 8 + cx] += luma / 64
  }
  const meanLuma = cells.reduce((a, c) => a + c, 0) / 64
  let bits = ''
  for (let i = 0; i < 64; i += 4) {
    let nibble = 0
    for (let j = 0; j < 4; j++) nibble = (nibble << 1) | (cells[i + j] >= meanLuma ? 1 : 0)
    bits += nibble.toString(16)
  }
  return {
    frameIndex,
    meanRgb: [r / px, g / px, b / px].map(v => Number(v.toFixed(3))),
    meanLuma: Number(meanLuma.toFixed(3)),
    blackRatio: Number((black / px).toFixed(6)),
    ahash: bits,
    frameDigest: createHash('sha256').update(raw.subarray(0, px * 3)).digest('hex'),
    grid: cells.map(v => Number(v.toFixed(3))),
  }
}
const meanAbsDiff = (a, b) => {
  let sum = 0
  for (let i = 0; i < 64; i++) sum += Math.abs(a.grid[i] - b.grid[i])
  return Number((sum / 64).toFixed(6))
}
const ahashDistance = (a, b) => {
  let d = 0
  for (let i = 0; i < 16; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16)
    while (x) { d += x & 1; x >>= 1 }
  }
  return d
}

/**
 * Verify committed artifact against visual contract. Provenance is
 * checked first and short-circuits (GPT E precedence). Returns five
 * dimension grades + reproducible report + separate attestation.
 */
export function verifyVisualRealization({
  contract, artifactPath, expectedArtifactDigest = null,
  provenanceVerified = false, packetDigest = null, bindingDigest = null,
  ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe',
} = {}) {
  const base = {
    verifierId: contract?.verifierId || VISUAL_VERIFIER_PROFILE.verifierId,
    verifierVersion: contract?.verifierVersion || VISUAL_VERIFIER_PROFILE.verifierVersion,
    contractDigest: contract?.contractDigest || null,
  }
  if (!contract?.contractDigest || !Array.isArray(contract.shots) || !contract.shots.length) {
    return { ok: false, grade: 'contract_invalid', code: 'visual_contract_missing', ...base }
  }
  // Recompute contract digest: tampered contract never verifies.
  const { contractDigest, ...body } = contract
  if (domainHash('DSH-VISUAL-CONTRACT-V1', body) !== contractDigest) {
    return { ok: false, grade: 'contract_invalid', code: 'visual_contract_digest_mismatch', ...base }
  }
  if (packetDigest && contract.packetDigest && packetDigest !== contract.packetDigest) {
    return { ok: false, grade: 'contract_invalid', code: 'visual_contract_packet_mismatch', ...base }
  }
  if (bindingDigest && contract.bindingDigest && bindingDigest !== contract.bindingDigest) {
    return { ok: false, grade: 'contract_invalid', code: 'visual_contract_binding_stale', ...base }
  }
  if (!provenanceVerified) {
    return { ok: false, grade: 'continuity_failed', code: 'provenance_not_verified', dimensions: { provenance_verified: false }, ...base }
  }
  let artifactDigest
  try { artifactDigest = hashFileByFd(artifactPath).sha256 } catch {
    return { ok: false, grade: 'pixel_unavailable', code: 'artifact_unreadable', ...base }
  }
  if (expectedArtifactDigest && artifactDigest !== expectedArtifactDigest) {
    return { ok: false, grade: 'continuity_failed', code: 'artifact_digest_mismatch', artifactDigest, ...base }
  }
  const t = contract.thresholds || VISUAL_VERIFIER_PROFILE.thresholds
  const plan = visualSamplePlan(contract)
  const sampleSetDigest = domainHash('DSH-VISUAL-SAMPLES-V1', plan)
  let probe
  try { probe = probeArtifact(artifactPath, ffprobePath) } catch {
    return { ok: false, grade: 'pixel_unavailable', code: 'artifact_unprobeable', artifactDigest, ...base }
  }
  const statsCache = new Map()
  const statsFor = frameIndex => {
    if (!statsCache.has(frameIndex)) {
      let s = null
      try { s = extractFrameStats(artifactPath, frameIndex, ffmpegPath) } catch { s = null }
      statsCache.set(frameIndex, s)
    }
    return statsCache.get(frameIndex)
  }
  const assertionResults = []
  const push = (shotId, assertion, status, measured = {}) =>
    assertionResults.push({ shotId, assertion, status, measured })
  // Structural: resolution/aspect + total duration vs plan.
  const spec = contract.outputSpec
  if (spec?.width && spec?.height) {
    const okRes = probe.width === spec.width && probe.height === spec.height
    push(null, 'resolution', okRes ? 'pass' : 'fail', { width: probe.width, height: probe.height, expectedWidth: spec.width, expectedHeight: spec.height })
  }
  const planEnd = Math.max(...contract.shots.map(s => s.endFrameExclusive))
  if (probe.nbFrames !== null) {
    const drift = Math.abs(probe.nbFrames - planEnd)
    push(null, 'shot-timing', drift <= t.durationToleranceFrames ? 'pass' : 'fail',
      { artifactFrames: probe.nbFrames, planFrames: planEnd, driftFrames: drift })
  } else {
    push(null, 'shot-timing', 'not_evaluated', { reason: 'nb_frames_unavailable' })
  }
  let plateRequired = 0, platePassed = 0
  for (const shot of contract.shots) {
    const frames = plan.shots.find(s => s.shotId === shot.shotId).frames
    const stats = frames.map(f => statsFor(f))
    if (shot.unsupported?.length) {
      push(shot.shotId, 'coverage', 'not_evaluated', { unsupported: shot.unsupported })
    } else {
      push(shot.shotId, 'coverage', frames.length >= Math.min(3, shot.endFrameExclusive - shot.startFrame) ? 'pass' : 'fail',
        { sampledFrames: frames })
    }
    const decoded = stats.filter(Boolean)
    push(shot.shotId, 'decodable', decoded.length === frames.length && frames.length > 0 ? 'pass' : 'fail',
      { requested: frames.length, decoded: decoded.length })
    if (!decoded.length) continue
    const blackFrames = decoded.filter(s => s.meanLuma < t.blackLuminanceMax).map(s => s.frameIndex)
    push(shot.shotId, 'black-frame',
      shot.expectBlack || blackFrames.length === 0 ? 'pass' : 'fail',
      { blackFrames, expectBlack: shot.expectBlack })
    if (shot.dominantColor) {
      const worst = decoded.map(s => ({
        frameIndex: s.frameIndex,
        delta: s.meanRgb.map((v, i) => Number(Math.abs(v - shot.dominantColor.rgb[i]).toFixed(3))),
      })).sort((a, b) => Math.max(...b.delta) - Math.max(...a.delta))[0]
      push(shot.shotId, 'dominant-color',
        worst.delta.every(d => d <= shot.dominantColor.tolerance) ? 'pass' : 'fail',
        { expectedRgb: shot.dominantColor.rgb, tolerance: shot.dominantColor.tolerance, worstFrame: worst })
    }
    if (shot.motion === 'required') {
      const diffs = []
      for (let i = 1; i < decoded.length; i++) diffs.push(meanAbsDiff(decoded[i - 1], decoded[i]))
      const maxDiff = diffs.length ? Math.max(...diffs) : 0
      push(shot.shotId, 'motion', maxDiff >= t.motionMinMeanAbsDiff ? 'pass' : 'fail',
        { diffs, maxDiff, requiredMin: t.motionMinMeanAbsDiff })
      push(shot.shotId, 'freeze', maxDiff >= t.motionMinMeanAbsDiff ? 'pass' : 'fail',
        { identicalSamples: diffs.every(d => d === 0) })
    }
    if (shot.plate?.required) {
      plateRequired++
      const distances = decoded.map(s => ahashDistance(s.ahash, shot.plate.ahash))
      const best = Math.min(...distances)
      const okPlate = best <= t.plateAhashMaxDistance
      if (okPlate) platePassed++
      push(shot.shotId, 'plate-similarity', okPlate ? 'pass' : 'fail',
        { plateDigest: shot.plate.plateDigest, bestDistance: best, maxDistance: t.plateAhashMaxDistance, note: 'similarity-not-identity' })
    }
  }
  // Boundaries / transitions.
  for (const b of plan.boundaries) {
    const before = statsFor(b.cutFrame - 1), after = statsFor(b.cutFrame)
    if (!before || !after) {
      push(b.toShotId, 'transition', 'not_evaluated', { cutFrame: b.cutFrame, reason: 'boundary_frame_undecodable' })
      continue
    }
    const diff = meanAbsDiff(before, after)
    if (['dissolve', 'crossfade', 'fade', 'fade-in', 'fade-out', 'opacity-fade-in'].includes(b.transitionIn)) {
      const pre = statsFor(Math.max(0, b.cutFrame - 2)), post = statsFor(b.cutFrame + 1)
      const steps = [pre && meanAbsDiff(pre, before), diff, post && meanAbsDiff(after, post)].filter(v => v !== null && v !== undefined)
      const total = steps.reduce((a, c) => a + c, 0)
      const maxStep = steps.length ? Math.max(...steps) : 0
      push(b.toShotId, 'transition',
        total > 0 && maxStep <= total * t.dissolveMaxStepRatio + 1e-9 ? 'pass' : 'fail',
        { type: b.transitionIn, cutFrame: b.cutFrame, steps, maxStepRatio: total ? Number((maxStep / total).toFixed(6)) : null })
    } else {
      push(b.toShotId, 'transition', diff >= t.boundaryCutMinDiff ? 'pass' : 'fail',
        { type: b.transitionIn, cutFrame: b.cutFrame, boundaryDiff: diff, requiredMin: t.boundaryCutMinDiff })
    }
  }
  // Artifact identity after extraction (modified-during-extraction).
  let digestAfter
  try { digestAfter = hashFileByFd(artifactPath).sha256 } catch { digestAfter = null }
  if (digestAfter !== artifactDigest) {
    return { ok: false, grade: 'continuity_failed', code: 'artifact_modified_during_extraction', artifactDigest, ...base }
  }
  const mandatory = assertionResults.filter(a => a.assertion !== 'plate-similarity')
  const failed = mandatory.filter(a => a.status === 'fail')
  const incomplete = mandatory.filter(a => a.status === 'not_evaluated')
  const grade = failed.length ? 'pixel_failed' : incomplete.length ? 'pixel_incomplete' : 'pixel_verified'
  const plateGrade = plateRequired === 0 ? 'plate_not_required'
    : platePassed === plateRequired ? 'plate_similarity_verified' : 'plate_similarity_failed'
  const shotsPassed = contract.shots.filter(s =>
    !assertionResults.some(a => a.shotId === s.shotId && a.status !== 'pass')).length
  const reportBody = {
    artifactDigest, contractDigest, effectivePlanDigest: contract.effectivePlanDigest,
    packetDigest: contract.packetDigest, bindingDigest: contract.bindingDigest,
    verifierId: base.verifierId, verifierVersion: base.verifierVersion,
    samplingProfile: contract.samplingProfile, sampleSetDigest,
    probe: { width: probe.width, height: probe.height, fps: canonNum(probe.fps), nbFrames: probe.nbFrames },
    assertionResults, grade, plateGrade,
    coverage: { shotsPassed, shotsTotal: contract.shots.length },
  }
  const reportDigest = domainHash('DSH-VISUAL-REPORT-V1', reportBody)
  const attestation = {
    kind: 'visual-verification-attestation', version: 1,
    artifactDigest, packetDigest: contract.packetDigest, bindingDigest: contract.bindingDigest,
    effectivePlanDigest: contract.effectivePlanDigest, contractDigest,
    verifierId: base.verifierId, verifierVersion: base.verifierVersion,
    samplingProfileDigest: domainHash('DSH-VISUAL-SAMPLING-V1', { profile: contract.samplingProfile, thresholds: t }),
    sampleSetDigest,
    assertionResultsDigest: domainHash('DSH-VISUAL-ASSERTIONS-V1', assertionResults),
    reportDigest, verificationGrade: grade, plateGrade,
  }
  return {
    ok: grade === 'pixel_verified', grade, plateGrade, artifactDigest,
    dimensions: {
      provenance_verified: true,
      structural_verified: !assertionResults.some(a => ['resolution', 'shot-timing'].includes(a.assertion) && a.status !== 'pass'),
      pixel_verified: grade === 'pixel_verified',
      temporal_verified: !assertionResults.some(a => ['motion', 'freeze', 'transition'].includes(a.assertion) && a.status !== 'pass'),
      plate_similarity_verified: plateGrade === 'plate_similarity_verified',
    },
    assertionResults, coverage: reportBody.coverage,
    summary: `${shotsPassed} of ${contract.shots.length} shots passed mandatory visual checks.`
      + (grade === 'pixel_verified' ? '' : ' Production is not pixel-verified.'),
    reportDigest, attestation, ...base,
  }
}

/** Write attestation beside (never inside/over) committed manifest. */
export function writeVisualAttestation(productionDir, attestation) {
  const manifestPath = join(productionDir, 'provenance-manifest.json')
  const manifestBefore = existsSync(manifestPath) ? readFileSync(manifestPath) : null
  const path = join(productionDir, 'visual-attestation.json')
  const content = `${JSON.stringify(attestation, null, 2)}\n`
  if (existsSync(path)) {
    const existing = readFileSync(path, 'utf8')
    if (existing !== content) return fail('attestation_conflict', { path })
    return { ok: true, path, idempotent: true }
  }
  writeFileSync(path, content, { flag: 'wx', mode: 0o600 })
  const manifestAfter = existsSync(manifestPath) ? readFileSync(manifestPath) : null
  if (String(manifestBefore) !== String(manifestAfter)) return fail('manifest_mutated', { path })
  return { ok: true, path }
}

export function verifyVisualAttestation(attestation, { artifactDigest, packetDigest, bindingDigest } = {}) {
  if (!isObj(attestation) || attestation.kind !== 'visual-verification-attestation') {
    return fail('attestation_malformed')
  }
  if (artifactDigest && attestation.artifactDigest !== artifactDigest) return fail('attestation_artifact_mismatch')
  if (packetDigest && attestation.packetDigest !== packetDigest) return fail('attestation_packet_mismatch')
  if (bindingDigest && attestation.bindingDigest !== bindingDigest) return fail('attestation_binding_mismatch')
  if (attestation.verificationGrade === 'pixel_verified' && attestation.plateGrade === 'plate_similarity_failed') {
    // Plate failure is separate; pixel claim stands but must not be
    // advertised as semantic verification. Flag, don't merge.
    return { ok: true, semanticClaimAllowed: false, note: 'plate similarity failed; pixel claim is technical only' }
  }
  return { ok: true, semanticClaimAllowed: attestation.plateGrade === 'plate_similarity_verified' }
}
