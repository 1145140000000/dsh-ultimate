// Round 27 (GPT backend review): transition realization + evidence-graded
// temporal continuity. Binding: cut/dissolve/fade supported; wipe/slide
// deferred, morph/zoom unsupported (never silently a cut). Verified
// dissolve requires E2 bound plates; E1 low-res progression is only
// transition_probable. Identity only via bound embedding evidence;
// coarse_motion_centroid is not a subject; global translation is not
// a camera claim. A grade never exceeds its measurement.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { hashFileByFd } from './production-commit.js'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' ? v.trim().slice(0, max) : ''
const isDigest = v => /^[0-9a-f]{64}$/.test(str(v, 80))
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
  if (typeof value === 'number') return Number.isFinite(value) ? Number(value.toFixed(6)) : null
  return value
}
const domainHash = (domain, value) =>
  createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const TRANSITION_PROFILE = Object.freeze({
  verifierId: 'dsh-transition-verifier', verifierVersion: 1,
  ceilings: Object.freeze({ cutMaxFrames: 1, dissolveMaxFrames: 60, fadeMaxFrames: 60 }),
  thresholds: Object.freeze({
    cutMinMeanAbsDiff: 6, blendStepDominanceMax: 0.6,
    fadeBlackMaxLuma: 24, fadeWhiteMinLuma: 231,
    alphaEps: 0.05, monotonicSlack: 0.15,
  }),
})
const SUPPORTED = new Set(['cut', 'dissolve', 'crossfade', 'fade', 'fade-in', 'fade-out'])
const UNSUPPORTED = new Set(['wipe', 'slide', 'morph', 'zoom', 'zoom-in', 'zoom-out'])
export const durationTolerance = d => Math.min(2, Math.max(1, Math.ceil(0.1 * d)))

/**
 * Compile per-boundary transition contract from effective plan shots
 * (shot.transition = transition INTO that shot) + declared details.
 * declaredTransitions: [{toShotId,type,durationFrames,overlap,beatAnchor,
 *   plates:{from:{meanRgb,plateDigest,sourceDigest},to:{...}}}]
 */
export function compileTransitionContract({
  effectivePlan, effectivePlanDigest, timelineContractDigest = null,
  declaredTransitions = [], profile = TRANSITION_PROFILE,
} = {}) {
  const shots = Array.isArray(effectivePlan?.shots) ? effectivePlan.shots : []
  if (!str(effectivePlanDigest, 80)) return fail('transition_contract_missing_plan_digest')
  const declared = new Map()
  for (const d of Array.isArray(declaredTransitions) ? declaredTransitions : []) {
    if (d?.toShotId) declared.set(str(d.toShotId, 128), d)
  }
  const boundaries = []
  const seen = new Set()
  for (let i = 1; i < shots.length; i++) {
    const from = shots[i - 1], to = shots[i]
    const d = declared.get(str(to.id, 128)) || {}
    const rawType = str(d.type || to.transition, 64).toLowerCase() || 'cut'
    const type = rawType === 'crossfade' ? 'dissolve' : rawType
    const transitionId = str(d.transitionId, 128) || `tr-${str(from.id, 64)}-${str(to.id, 64)}`
    if (seen.has(transitionId)) return fail('transition_contract_duplicate_id', { transitionId })
    seen.add(transitionId)
    const centerFrame = Number.isSafeInteger(d.centerFrame) ? d.centerFrame : to.startFrame
    const durationFrames = d.durationFrames === undefined
      ? (type === 'cut' ? 0 : 12) : Number(d.durationFrames)
    if (!Number.isSafeInteger(durationFrames) || durationFrames < 0) {
      return fail('transition_contract_bad_duration', { transitionId })
    }
    const ceil = type === 'cut' ? profile.ceilings.cutMaxFrames
      : type === 'dissolve' ? profile.ceilings.dissolveMaxFrames
      : type.startsWith('fade') ? profile.ceilings.fadeMaxFrames : null
    if (ceil !== null && durationFrames > ceil) {
      return fail('transition_contract_duration_too_long', { transitionId, durationFrames, ceiling: ceil })
    }
    if ((type === 'dissolve' || type.startsWith('fade')) && durationFrames < 2) {
      return fail('transition_contract_duration_too_short', { transitionId, durationFrames })
    }
    const overlap = ['centered', 'leading', 'trailing'].includes(d.overlap) ? d.overlap : 'centered'
    const startFrame = overlap === 'leading' ? centerFrame
      : overlap === 'trailing' ? centerFrame - durationFrames
      : centerFrame - Math.floor(durationFrames / 2)
    const endFrameExclusive = startFrame + Math.max(durationFrames, type === 'cut' ? 0 : durationFrames)
    // Interval geometry must lie within adjacent authorized shots (GPT A).
    if (type !== 'cut' && (startFrame < from.startFrame || endFrameExclusive > to.endFrameExclusive)) {
      return fail('transition_contract_interval_outside_shots', { transitionId, startFrame, endFrameExclusive })
    }
    const plate = p => (p && Array.isArray(p.meanRgb) && p.meanRgb.length === 3
      && p.meanRgb.every(v => Number.isFinite(Number(v))))
      ? { meanRgb: p.meanRgb.map(v => Number(Number(v).toFixed(3))),
          plateDigest: str(p.plateDigest, 80) || null, sourceDigest: str(p.sourceDigest, 80) || null }
      : null
    boundaries.push({
      transitionId, fromShotId: str(from.id, 128), toShotId: str(to.id, 128),
      type, supported: SUPPORTED.has(type), unsupported: UNSUPPORTED.has(type) || !SUPPORTED.has(type),
      centerFrame, durationFrames, overlap, startFrame, endFrameExclusive,
      beatAnchor: ['start', 'center', 'end'].includes(d.beatAnchor) ? d.beatAnchor
        : (type === 'dissolve' ? 'center' : 'start'),
      plates: { from: plate(d.plates?.from), to: plate(d.plates?.to) },
    })
  }
  const body = {
    version: 1, effectivePlanDigest, timelineContractDigest, boundaries,
    verifierId: profile.verifierId, verifierVersion: profile.verifierVersion,
    ceilings: profile.ceilings, thresholds: profile.thresholds,
  }
  return { ok: true, contract: { ...body, transitionContractDigest: domainHash('DSH-TRANSITION-CONTRACT-V1', body) } }
}

function scanFrames(artifactPath, ffmpegPath) {
  const raw = execFileSync(ffmpegPath, ['-v', 'error', '-i', artifactPath,
    '-vf', 'scale=32:32', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 512 * 1024 * 1024 })
  const fb = 32 * 32 * 3, count = Math.floor(raw.length / fb), frames = []
  for (let f = 0; f < count; f++) {
    const off = f * fb, cells = new Array(64).fill(0)
    let r = 0, g = 0, b = 0
    for (let i = 0; i < 1024; i++) {
      const R = raw[off + i * 3], G = raw[off + i * 3 + 1], B = raw[off + i * 3 + 2]
      r += R; g += G; b += B
      const cx = Math.floor((i % 32) / 4), cy = Math.floor(Math.floor(i / 32) / 4)
      cells[cy * 8 + cx] += (0.2126 * R + 0.7152 * G + 0.0722 * B) / 16
    }
    frames.push({ frameIndex: f, meanRgb: [r / 1024, g / 1024, b / 1024],
      luma: cells.reduce((a, c) => a + c, 0) / 64, grid: cells })
  }
  return frames
}
const gridDiff = (a, b) => a.grid.reduce((s, v, i) => s + Math.abs(v - b.grid[i]), 0) / 64
const rgbDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Verify declared transitions against encoded artifact frames. */
export function verifyTransitionRealization({
  contract, artifactPath, expectedArtifactDigest = null,
  provenanceVerified = false, ffmpegPath = 'ffmpeg',
} = {}) {
  const base = { transitionContractDigest: contract?.transitionContractDigest || null }
  if (!contract?.transitionContractDigest) {
    return { ok: false, grade: 'transition_not_evaluated', code: 'transition_contract_missing', ...base }
  }
  const { transitionContractDigest, ...body } = contract
  if (domainHash('DSH-TRANSITION-CONTRACT-V1', body) !== transitionContractDigest) {
    return { ok: false, grade: 'transition_failed', code: 'transition_contract_digest_mismatch', ...base }
  }
  if (!contract.boundaries.length) {
    return { ok: true, grade: 'transition_not_applicable', boundaries: [], findings: [], ...base }
  }
  if (!provenanceVerified) {
    return { ok: false, grade: 'transition_not_evaluated', code: 'provenance_not_verified', ...base }
  }
  let artifactDigest
  try { artifactDigest = hashFileByFd(artifactPath).sha256 } catch {
    return { ok: false, grade: 'transition_not_evaluated', code: 'artifact_unreadable', ...base }
  }
  if (expectedArtifactDigest && artifactDigest !== expectedArtifactDigest) {
    return { ok: false, grade: 'transition_failed', code: 'artifact_digest_mismatch', artifactDigest, ...base }
  }
  let frames
  try { frames = scanFrames(artifactPath, ffmpegPath) } catch { frames = null }
  if (!frames?.length) {
    return { ok: false, grade: 'transition_not_evaluated', code: 'artifact_scan_unavailable', ...base }
  }
  const t = contract.thresholds
  const findings = [], results = []
  for (const b of contract.boundaries) {
    const res = { transitionId: b.transitionId, fromShotId: b.fromShotId, toShotId: b.toShotId,
      declaredType: b.type, centerFrame: b.centerFrame, durationFrames: b.durationFrames,
      beatAnchor: b.beatAnchor, beatAnchorFrame: b.beatAnchor === 'center' ? b.centerFrame
        : b.beatAnchor === 'end' ? b.endFrameExclusive : b.startFrame }
    results.push(res)
    if (b.unsupported) {
      res.status = 'not_evaluated'; res.evidenceLevel = 'E0'
      findings.push({ code: 'unsupported_transition_type', status: 'not_evaluated',
        transitionId: b.transitionId, toShotId: b.toShotId, declaredType: b.type })
      continue
    }
    const at = i => frames[Math.max(0, Math.min(frames.length - 1, i))]
    if (b.type === 'cut') {
      const step = gridDiff(at(b.centerFrame - 1), at(b.centerFrame))
      const neighbor = Math.max(gridDiff(at(b.centerFrame - 2), at(b.centerFrame - 1)),
        gridDiff(at(b.centerFrame), at(b.centerFrame + 1)))
      res.measured = { stepDiff: Number(step.toFixed(3)), neighborDiff: Number(neighbor.toFixed(3)) }
      // Declared cut rendered as blend: gradual steps around boundary.
      const gradual = [b.centerFrame - 2, b.centerFrame - 1, b.centerFrame, b.centerFrame + 1]
        .filter(i => i > 0 && i < frames.length)
        .map(i => gridDiff(frames[i - 1], frames[i]))
      const gradualCount = gradual.filter(v => v >= t.cutMinMeanAbsDiff / 3 && v < step).length
      if (step < t.cutMinMeanAbsDiff) {
        res.status = 'fail'
        findings.push({ code: 'declared_cut_not_realized', status: 'fail', transitionId: b.transitionId,
          toShotId: b.toShotId, measured: res.measured.stepDiff, required: `>=${t.cutMinMeanAbsDiff}` })
      } else if (neighbor >= step * t.blendStepDominanceMax && gradualCount >= 2) {
        res.status = 'fail'
        findings.push({ code: 'declared_cut_rendered_as_blend', status: 'fail', transitionId: b.transitionId,
          toShotId: b.toShotId, measured: res.measured })
      } else { res.status = 'pass'; res.evidenceLevel = 'E1' }
      continue
    }
    if (b.type.startsWith('fade')) {
      const win = frames.slice(Math.max(0, b.startFrame), Math.min(frames.length, b.endFrameExclusive))
      if (win.length < 2) { res.status = 'not_evaluated'; continue }
      const lumas = win.map(f => f.luma)
      const fadeOut = b.type !== 'fade-in'
      const endpoint = fadeOut ? lumas[lumas.length - 1] : lumas[0]
      const start = fadeOut ? lumas[0] : lumas[lumas.length - 1]
      let monotonic = true
      for (let i = 1; i < lumas.length; i++) {
        const d = fadeOut ? lumas[i - 1] - lumas[i] : lumas[i] - lumas[i - 1]
        if (d < -t.monotonicSlack * 255) monotonic = false
      }
      res.measured = { startLuma: Number(start.toFixed(2)), endpointLuma: Number(endpoint.toFixed(2)), monotonic }
      res.evidenceLevel = 'E1'
      if (endpoint > t.fadeBlackMaxLuma) {
        res.status = 'fail'
        findings.push({ code: endpoint >= t.fadeWhiteMinLuma ? 'fade_to_white_not_black' : 'fade_endpoint_not_black',
          status: 'fail', transitionId: b.transitionId, toShotId: b.toShotId,
          measured: res.measured.endpointLuma, required: `<=${t.fadeBlackMaxLuma}` })
      } else if (!monotonic || start - endpoint < t.cutMinMeanAbsDiff) {
        res.status = 'fail'
        findings.push({ code: 'fade_ramp_not_realized', status: 'fail', transitionId: b.transitionId,
          toShotId: b.toShotId, measured: res.measured })
      } else res.status = 'pass'
      continue
    }
    // Dissolve: alpha progression. E2 needs bound plates (GPT B).
    const pf = b.plates?.from, pt = b.plates?.to
    const e2 = pf && pt && isDigest(pf.plateDigest) && isDigest(pt.plateDigest)
      && isDigest(pf.sourceDigest) && isDigest(pt.sourceDigest)
    const A = e2 ? pf.meanRgb : at(b.startFrame - 1).meanRgb
    const B = e2 ? pt.meanRgb : at(b.endFrameExclusive).meanRgb
    const ab = rgbDist(A, B)
    if (ab < 8) { // identical-looking shots: no evidence, never verified
      res.status = 'not_evaluated'; res.evidenceLevel = e2 ? 'E2' : 'E1'
      findings.push({ code: 'dissolve_plates_indistinguishable', status: 'not_evaluated',
        transitionId: b.transitionId, toShotId: b.toShotId, measured: Number(ab.toFixed(3)) })
      continue
    }
    const alphas = []
    for (let i = b.startFrame; i < b.endFrameExclusive && i < frames.length; i++) {
      const m = frames[Math.max(0, i)].meanRgb
      const vx = B[0] - A[0], vy = B[1] - A[1], vz = B[2] - A[2]
      const alpha = ((m[0] - A[0]) * vx + (m[1] - A[1]) * vy + (m[2] - A[2]) * vz) / (ab * ab)
      alphas.push(Number(alpha.toFixed(4)))
    }
    const steps = []
    for (let i = Math.max(1, b.startFrame); i < Math.min(frames.length, b.endFrameExclusive + 1); i++) {
      steps.push(gridDiff(frames[i - 1], frames[i]))
    }
    const totalStep = steps.reduce((a, c) => a + c, 0)
    const maxStepShare = totalStep > 0 ? Math.max(...steps) / totalStep : 1
    const interior = alphas.filter(a => a > t.alphaEps && a < 1 - t.alphaEps).length
    let monotonic = true
    for (let i = 1; i < alphas.length; i++) {
      if (alphas[i] < alphas[i - 1] - t.monotonicSlack) monotonic = false
    }
    const reversed = alphas.length > 1 && alphas[alphas.length - 1] < alphas[0] - t.monotonicSlack
    res.measured = { alphas, interiorFrames: interior, maxStepShare: Number(maxStepShare.toFixed(3)), monotonic }
    res.evidenceLevel = e2 ? 'E2' : 'E1'
    const tol = durationTolerance(b.durationFrames)
    if (reversed || !monotonic) {
      res.status = 'fail'
      findings.push({ code: 'dissolve_progression_reversed', status: 'fail', transitionId: b.transitionId,
        toShotId: b.toShotId, measured: { alphas } })
    } else if (maxStepShare > t.blendStepDominanceMax || interior === 0) {
      res.status = 'fail'
      findings.push({ code: 'declared_dissolve_rendered_as_cut', status: 'fail', transitionId: b.transitionId,
        toShotId: b.toShotId, measured: { maxStepShare: res.measured.maxStepShare, interiorFrames: interior } })
    } else if (Math.abs(interior + 2 - b.durationFrames) > tol + 2) {
      // interior+endpoints approximates visible duration; bounded slack
      res.status = 'fail'
      findings.push({ code: 'dissolve_duration_mismatch', status: 'fail', transitionId: b.transitionId,
        toShotId: b.toShotId, measured: interior + 2, required: b.durationFrames, tolerance: tol })
    } else if (!e2) {
      res.status = 'probable'
      findings.push({ code: 'dissolve_probable_no_bound_plates', status: 'not_evaluated',
        transitionId: b.transitionId, toShotId: b.toShotId, evidenceLevel: 'E1' })
    } else res.status = 'pass'
  }
  const failed = findings.filter(f => f.status === 'fail')
  const incomplete = results.some(r => r.status === 'not_evaluated' || r.status === 'probable')
  const grade = failed.length ? 'transition_failed'
    : incomplete ? 'transition_not_evaluated' : 'transition_verified'
  const reportBody = { artifactDigest, transitionContractDigest, boundaries: results, findings, grade }
  return { ok: grade === 'transition_verified', grade, boundaries: results, findings,
    artifactDigest, reportDigest: domainHash('DSH-TRANSITION-REPORT-V1', reportBody), ...base }
}

/**
 * Evidence-graded temporal continuity (GPT C). Declared checks only;
 * identity requires bound embedding evidence, else not_evaluated.
 * checks: [{checkId,kind:'lighting'|'motion'|'position'|'camera'|'identity',
 *   fromShotId,toShotId,boundaryFrame,maxDelta,expectedDirection?,
 *   embedding?:{modelId,modelVersion,configDigest,sourceDigest,subjectRef,similarity,minSimilarity}}]
 */
export function verifyTemporalContinuity({
  checks = [], artifactPath, expectedArtifactDigest = null,
  provenanceVerified = false, ffmpegPath = 'ffmpeg',
} = {}) {
  if (!Array.isArray(checks) || !checks.length) {
    return { ok: true, grade: 'continuity_not_applicable', results: [], findings: [] }
  }
  if (!provenanceVerified) return { ok: false, grade: 'continuity_not_evaluated', code: 'provenance_not_verified', results: [], findings: [] }
  let artifactDigest
  try { artifactDigest = hashFileByFd(artifactPath).sha256 } catch {
    return { ok: false, grade: 'continuity_not_evaluated', code: 'artifact_unreadable', results: [], findings: [] }
  }
  if (expectedArtifactDigest && artifactDigest !== expectedArtifactDigest) {
    return { ok: false, grade: 'continuity_failed', code: 'artifact_digest_mismatch', results: [], findings: [] }
  }
  let frames
  try { frames = scanFrames(artifactPath, ffmpegPath) } catch { frames = null }
  if (!frames?.length) return { ok: false, grade: 'continuity_not_evaluated', code: 'artifact_scan_unavailable', results: [], findings: [] }
  const centroid = (a, b) => { // coarse_motion_centroid: changed-pixel centroid, NOT subject
    let sx = 0, sy = 0, w = 0
    for (let i = 0; i < 64; i++) {
      const d = Math.abs(a.grid[i] - b.grid[i])
      sx += (i % 8) * d; sy += Math.floor(i / 8) * d; w += d
    }
    return w > 0 ? { x: sx / w / 7, y: sy / w / 7, weight: w / 64 } : null
  }
  const results = [], findings = []
  for (const c of checks) {
    const res = { checkId: str(c.checkId, 128) || null, kind: str(c.kind, 32),
      fromShotId: str(c.fromShotId, 128) || null, toShotId: str(c.toShotId, 128) || null }
    results.push(res)
    const bf = Number(c.boundaryFrame)
    const at = i => frames[Math.max(0, Math.min(frames.length - 1, i))]
    if (c.kind === 'identity') {
      const e = c.embedding
      const bound = e && str(e.modelId, 128) && str(e.modelVersion, 64)
        && isDigest(e.configDigest) && isDigest(e.sourceDigest) && str(e.subjectRef, 128)
        && Number.isFinite(Number(e.similarity)) && Number.isFinite(Number(e.minSimilarity))
      if (!bound) {
        res.status = 'not_evaluated'; res.evidenceLevel = 'E0'
        findings.push({ code: 'identity_without_bound_embedding', status: 'not_evaluated', checkId: res.checkId, toShotId: res.toShotId })
      } else {
        res.evidenceLevel = 'E2'; res.measured = { similarity: Number(e.similarity) }
        res.status = Number(e.similarity) >= Number(e.minSimilarity) ? 'pass' : 'fail'
        if (res.status === 'fail') findings.push({ code: 'identity_similarity_below_threshold', status: 'fail',
          checkId: res.checkId, toShotId: res.toShotId, measured: res.measured.similarity, required: Number(e.minSimilarity) })
      }
      continue
    }
    if (!Number.isSafeInteger(bf)) { res.status = 'not_evaluated'; continue }
    if (c.kind === 'lighting') {
      const before = at(bf - 1), after = at(bf)
      const delta = Math.abs(after.luma - before.luma)
      const max = Number.isFinite(Number(c.maxDelta)) ? Number(c.maxDelta) : 32
      res.evidenceLevel = 'E1'; res.measured = { lumaDelta: Number(delta.toFixed(2)) }
      res.status = delta <= max ? 'pass' : 'fail'
      if (res.status === 'fail') findings.push({ code: 'lighting_discontinuity', status: 'fail',
        checkId: res.checkId, toShotId: res.toShotId, measured: res.measured.lumaDelta, required: max })
    } else if (c.kind === 'motion' || c.kind === 'position') {
      const c1 = centroid(at(bf - 2), at(bf - 1)), c2 = centroid(at(bf), at(bf + 1))
      if (!c1 || !c2 || c1.weight < 0.5 || c2.weight < 0.5) {
        res.status = 'not_evaluated'; res.evidenceLevel = 'E1'
        findings.push({ code: 'motion_evidence_insufficient', status: 'not_evaluated', checkId: res.checkId, toShotId: res.toShotId })
        continue
      }
      const dx = c2.x - c1.x, dy = c2.y - c1.y
      const max = Number.isFinite(Number(c.maxDelta)) ? Number(c.maxDelta) : 0.35
      res.evidenceLevel = 'E1'
      res.measured = { coarseMotionCentroidShift: Number(Math.hypot(dx, dy).toFixed(4)), dx: Number(dx.toFixed(4)), dy: Number(dy.toFixed(4)) }
      res.status = Math.hypot(dx, dy) <= max ? 'pass' : 'fail'
      if (res.status === 'fail') findings.push({ code: 'motion_centroid_discontinuity', status: 'fail',
        checkId: res.checkId, toShotId: res.toShotId, measured: res.measured.coarseMotionCentroidShift, required: max })
    } else if (c.kind === 'camera') {
      // Global translation estimate only; ambiguous unless support strong.
      const a = at(bf - 1), b = at(bf)
      let best = { dx: 0, dy: 0, err: Infinity }, second = Infinity
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        let err = 0, n = 0
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          const sx = x - dx, sy = y - dy
          if (sx < 0 || sx > 7 || sy < 0 || sy > 7) continue
          err += Math.abs(a.grid[sy * 8 + sx] - b.grid[y * 8 + x]); n++
        }
        err /= Math.max(1, n)
        if (err < best.err) { second = best.err; best = { dx, dy, err } }
        else if (err < second) second = err
      }
      const support = second - best.err
      res.evidenceLevel = 'E1'
      res.measured = { globalTranslation: { dx: best.dx, dy: best.dy }, support: Number(support.toFixed(3)) }
      const expected = str(c.expectedDirection, 32) || 'static'
      const actual = best.dx === 0 && best.dy === 0 ? 'static'
        : Math.abs(best.dx) >= Math.abs(best.dy) ? (best.dx > 0 ? 'translation_right' : 'translation_left')
        : (best.dy > 0 ? 'translation_down' : 'translation_up')
      res.measured.classification = support < 1 ? 'ambiguous' : actual
      if (support < 1 && actual !== 'static') {
        res.status = 'not_evaluated'
        findings.push({ code: 'global_motion_ambiguous', status: 'not_evaluated', checkId: res.checkId, toShotId: res.toShotId })
      } else {
        res.status = actual === expected ? 'pass' : 'fail'
        if (res.status === 'fail') findings.push({ code: 'global_motion_direction_mismatch', status: 'fail',
          checkId: res.checkId, toShotId: res.toShotId, measured: actual, required: expected })
      }
    } else {
      res.status = 'not_evaluated'
      findings.push({ code: 'unknown_continuity_check_kind', status: 'not_evaluated', checkId: res.checkId, toShotId: res.toShotId })
    }
  }
  const failed = results.some(r => r.status === 'fail')
  const incomplete = results.some(r => r.status === 'not_evaluated')
  const grade = failed ? 'continuity_failed' : incomplete ? 'continuity_partial' : 'continuity_verified'
  const reportBody = { artifactDigest, results, findings, grade }
  return { ok: grade === 'continuity_verified', grade, results, findings, artifactDigest,
    reportDigest: domainHash('DSH-TEMPORAL-CONTINUITY-REPORT-V1', reportBody) }
}
