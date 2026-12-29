/**
 * Rhythmic Post-Editor & FFmpeg AE Filtergraph Compiler (DSH 3.0).
 *
 * Enables real video editing & post-processing on MP4/video clips:
 * - Beat-synced micro-cut slicing across multiple clips
 * - AE Speed-Ramping (`ae-whip`, `slow-mo-drop`, `linear`) via `setpts`
 * - FFmpeg `xfade` transitions (`circleopen`, `slideleft`, `radial`, `pixelize`, `dissolve`)
 * - AE Post-FX chains (`cyber-rgb` rgbashift + vignette, `film-halation` noise + eq, `clean`)
 * - Audio continuity & peak-safe fade-in/out chaining
 */

import { lstat, realpath } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'
import { COLOR_CURVE_PRESETS, compileBeatLockedPostFxFilter, compileBezierSpeedRampSetpts } from './keyframe-curves.js'

export const XFADE_TRANSITIONS = Object.freeze([
  'circleopen',
  'slideleft',
  'slideright',
  'radial',
  'pixelize',
  'wiperight',
  'dissolve',
  'fadeblack',
])

export const POST_FX_PRESETS = Object.freeze({
  'cyber-rgb': 'rgbashift=rh=-3:bh=3:rv=1:bv=-1,vignette=PI/5',
  'film-grain': 'noise=alls=9:allf=t+u,eq=contrast=1.06:saturation=1.08,vignette=PI/6',
  'high-contrast-mono': 'hue=s=0,eq=contrast=1.22:brightness=0.02,vignette=PI/5',
  clean: 'null',
})

const VALID_SPEED_RAMPS = new Set(['linear', 'ae-whip', 'slow-mo-drop'])

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : lo))
const evenDim = (v, fallback) => {
  const n = Math.round(clamp(v ?? fallback, 16, 4096))
  return n % 2 === 0 ? n : n - 1
}

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

export function buildSpeedRampSetpts(mode = 'linear', durationSec = 2.0) {
  const safeMode = VALID_SPEED_RAMPS.has(mode) ? mode : 'linear'
  const safeDur = Math.max(0.2, Number.isFinite(Number(durationSec)) ? Number(durationSec) : 2.0)
  return compileBezierSpeedRampSetpts(safeMode, safeDur)
}

export function buildAudioContinuityFilter({
  durationSec = 2.0,
  fadeInSec = 0.03,
  fadeOutSec = 0.12,
  limitPeak = true,
} = {}) {
  const dur = Math.max(0.1, Number.isFinite(Number(durationSec)) ? Number(durationSec) : 2.0)
  const fin = clamp(fadeInSec, 0, Math.min(1.5, dur * 0.25))
  const fout = clamp(fadeOutSec, 0, Math.min(2.0, dur * 0.35))
  const outStart = Math.max(0, Number((dur - fout).toFixed(3)))
  const parts = ['aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo']
  if (fin > 0) parts.push(`afade=t=in:st=0:d=${Number(fin.toFixed(3))}`)
  if (fout > 0) parts.push(`afade=t=out:st=${outStart}:d=${Number(fout.toFixed(3))}`)
  if (limitPeak) parts.push('alimiter=limit=0.891:attack=5:release=50')
  return parts.join(',')
}

export function validateBeatCutEditPlan(plan) {
  const errors = []
  if (!plan || typeof plan !== 'object' || !plan.ok) {
    return { ok: false, errors: ['INVALID_OR_FAILED_PLAN'] }
  }
  if (!Array.isArray(plan.clips) || !plan.clips.length) {
    errors.push('EMPTY_CLIPS')
  } else {
    for (const c of plan.clips) {
      if (!c.path || !Number.isFinite(c.durationSec) || c.durationSec <= 0) {
        errors.push(`INVALID_CLIP_${c.index ?? 'unknown'}`)
      }
    }
  }
  if (!plan.filterComplex || !String(plan.filterComplex).includes('[vout]')) {
    errors.push('MISSING_VOUT_FILTER_CHAIN')
  }
  if (!Number.isFinite(plan.estimatedDurationSec) || plan.estimatedDurationSec <= 0) {
    errors.push('INVALID_ESTIMATED_DURATION')
  }
  const offsets = [...String(plan.filterComplex || '').matchAll(/xfade=transition=[^:]+:duration=([0-9.]+):offset=([0-9.]+)/g)]
  let prevOffset = -1
  for (const m of offsets) {
    const dur = Number(m[1])
    const off = Number(m[2])
    if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(off) || off <= prevOffset) {
      errors.push('NON_MONOTONIC_OR_INVALID_XFADE_OFFSET')
      break
    }
    prevOffset = off
  }
  return { ok: errors.length === 0, errors }
}

export function buildBeatCutEditPlan({
  clips = [],
  bpm = 128,
  beatsPerCut = 4,
  transition = 'circleopen',
  transitionSec = 0.25,
  speedRamp = 'ae-whip',
  postFx = 'cyber-rgb',
  colorCurve = 's-curve',
  beatTimes = [],
  onsetTimes = [],
  width = 1280,
  height = 720,
  fps = 30,
} = {}) {
  const list = Array.isArray(clips) ? clips.filter(Boolean) : []
  if (!list.length) {
    return { ok: false, error: 'clips must contain at least 1 video clip entry' }
  }
  const safeW = evenDim(width, 1280)
  const safeH = evenDim(height, 720)
  const safeFps = Math.round(clamp(fps, 1, 120))
  const safeBpm = clamp(Number.isFinite(Number(bpm)) ? Number(bpm) : 128, 40, 240)
  const beatSec = 60 / safeBpm
  const safeBeats = clamp(Number.isFinite(Number(beatsPerCut)) ? Number(beatsPerCut) : 4, 1, 64)
  const defaultCutSec = Math.max(0.6, Number((beatSec * safeBeats).toFixed(3)))
  const safeSpeedRamp = VALID_SPEED_RAMPS.has(speedRamp) ? speedRamp : 'linear'
  const safeTrans = XFADE_TRANSITIONS.includes(transition) ? transition : 'circleopen'
  const rawTrans = transitionSec === 0 ? 0 : (Number.isFinite(Number(transitionSec)) ? Number(transitionSec) : 0.25)
  const transDur = list.length > 1 ? (rawTrans <= 0 ? 0 : Math.max(0.04, Math.min(0.8, rawTrans))) : 0
  const useBeatFx = (Array.isArray(beatTimes) && beatTimes.length > 0) || (colorCurve && colorCurve !== 'clean' && COLOR_CURVE_PRESETS[colorCurve])
  const postFilter = useBeatFx && postFx !== 'clean'
    ? compileBeatLockedPostFxFilter({ beatTimes: beatTimes.length ? beatTimes : onsetTimes, colorCurvePreset: colorCurve || 's-curve', chromaPeakPx: postFx === 'cyber-rgb' ? 3 : 2 })
    : (POST_FX_PRESETS[postFx] || POST_FX_PRESETS['cyber-rgb'])

  const warnings = []
  const timelineClips = list.map((c, idx) => {
    const startSec = Number.isFinite(Number(c.startSec)) ? Math.max(0, Number(c.startSec)) : 0
    const rawDur = Number.isFinite(Number(c.durationSec)) && Number(c.durationSec) > 0 ? Number(c.durationSec) : defaultCutSec
    const clippedDur = clamp(rawDur, 0.5, 3600)
    if (rawDur < 0.5) warnings.push(`clip[${idx}].durationSec clamped from ${rawDur} to 0.5`)
    const endSec = Number((startSec + clippedDur).toFixed(3))
    const reqRamp = c.speedRamp || safeSpeedRamp
    const speedMode = VALID_SPEED_RAMPS.has(reqRamp) ? reqRamp : 'linear'
    if (reqRamp && !VALID_SPEED_RAMPS.has(reqRamp)) {
      warnings.push(`clip[${idx}].speedRamp "${reqRamp}" unsupported; fell back to linear`)
    }
    return {
      index: idx,
      path: String(c.path || c),
      startSec,
      endSec,
      durationSec: Number((endSec - startSec).toFixed(3)),
      speedRamp: speedMode,
    }
  })

  // Compile FFmpeg filter_complex
  const chains = []
  for (let i = 0; i < timelineClips.length; i++) {
    const tc = timelineClips[i]
    const ptsExpr = buildSpeedRampSetpts(tc.speedRamp, tc.durationSec)
    chains.push(
      `[${i}:v]trim=start=${tc.startSec}:end=${tc.endSec},setpts=PTS-STARTPTS,setpts='${ptsExpr}',fps=${safeFps},scale=${safeW}:${safeH}:force_original_aspect_ratio=decrease,pad=${safeW}:${safeH}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p[v${i}]`
    )
  }

  let prevLabel = 'v0'
  const durOf = (tc) => tc.durationSec * (tc.speedRamp === 'slow-mo-drop' ? 1.35 : tc.speedRamp === 'ae-whip' ? 0.85 : 1)
  let cumulativeDur = durOf(timelineClips[0])
  const xfadeSteps = []
  if (timelineClips.length > 1 && transDur === 0) {
    const inputs = timelineClips.map((_, i) => `[v${i}]`).join('')
    chains.push(`${inputs}concat=n=${timelineClips.length}:v=1:a=0[vx]`)
    cumulativeDur = timelineClips.reduce((acc, tc) => acc + durOf(tc), 0)
  } else {
    for (let i = 1; i < timelineClips.length; i++) {
      const prevDur = durOf(timelineClips[i - 1])
      const currDur = durOf(timelineClips[i])
      const maxSafeTrans = Math.min(prevDur * 0.45, currDur * 0.45, cumulativeDur * 0.8)
      const effTrans = Number(Math.max(0.04, Math.min(transDur, maxSafeTrans)).toFixed(3))
      if (effTrans < transDur) {
        warnings.push(`xfade[${i}] duration clamped from ${transDur}s to ${effTrans}s to fit clip duration`)
      }
      const stepTrans = transition === 'rotate'
        ? XFADE_TRANSITIONS[(i - 1) % XFADE_TRANSITIONS.length]
        : safeTrans
      const offset = Math.max(0.05, Number((cumulativeDur - effTrans).toFixed(3)))
      const outLabel = i === timelineClips.length - 1 ? 'vx' : `vx${i}`
      chains.push(`[${prevLabel}][v${i}]xfade=transition=${stepTrans}:duration=${effTrans}:offset=${offset}[${outLabel}]`)
      xfadeSteps.push({ index: i, transition: stepTrans, durationSec: effTrans, offsetSec: offset })
      prevLabel = outLabel
      cumulativeDur = offset + currDur
    }
  }

  const finalInput = timelineClips.length === 1 ? 'v0' : 'vx'
  chains.push(`[${finalInput}]${postFilter}[vout]`)

  return {
    ok: true,
    width: safeW,
    height: safeH,
    fps: safeFps,
    bpm: safeBpm,
    transition: safeTrans,
    transitionSec: transDur,
    speedRamp: safeSpeedRamp,
    postFx,
    colorCurve,
    beatSyncApplied: Boolean((Array.isArray(beatTimes) && beatTimes.length) || (Array.isArray(onsetTimes) && onsetTimes.length)),
    estimatedDurationSec: Number(cumulativeDur.toFixed(3)),
    estimatedFrames: Math.round(cumulativeDur * safeFps),
    clips: timelineClips,
    xfadeSteps,
    ...(warnings.length ? { warnings } : {}),
    filterComplex: chains.join(';'),
  }
}

export async function executePostEdit({
  plan,
  outputPath,
  audioPath = null,
  audioFadeInSec = 0.03,
  audioFadeOutSec = 0.12,
  limitAudioPeak = true,
  allowedRoots = [],
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
  overwrite = true,
  processRunner = runProcess,
} = {}) {
  const planCheck = validateBeatCutEditPlan(plan)
  if (!planCheck.ok) {
    throw new TypeError(`valid edit plan from buildBeatCutEditPlan is required (${planCheck.errors.join(', ')})`)
  }
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) {
    throw new TypeError('allowedRoots must contain at least one authorized directory')
  }
  const roots = await Promise.all(allowedRoots.map(r => realpath(resolve(r))))
  const rawOut = String(outputPath || '').trim()
  if (!rawOut || rawOut.includes('\0')) {
    throw new TypeError('valid outputPath without null bytes is required')
  }
  const resolvedOut = resolve(rawOut)
  if (!roots.some(r => inside(r, resolvedOut))) {
    throw new Error('outputPath is outside allowedRoots')
  }
  const outParentCanon = await realpath(dirname(resolvedOut)).catch(() => null)
  if (!outParentCanon || !roots.some(r => inside(r, outParentCanon))) {
    throw new Error('outputPath parent escapes allowedRoots')
  }
  const outLst = await lstat(resolvedOut).catch(() => null)
  if (outLst && outLst.isSymbolicLink()) {
    throw new Error('outputPath must not be a symbolic link')
  }

  const args = [overwrite ? '-y' : '-n']
  const verifiedInputs = []
  for (const c of plan.clips) {
    const lst = await lstat(resolve(c.path))
    if (lst.isSymbolicLink() || !lst.isFile()) throw new Error(`clip must be regular non-symlink file: ${c.path}`)
    const canon = await realpath(resolve(c.path))
    if (!roots.some(r => inside(r, canon))) throw new Error(`clip outside allowedRoots: ${c.path}`)
    verifiedInputs.push(canon)
    args.push('-i', canon)
  }

  let hasAudio = false
  let audioFilterApplied = null
  if (audioPath) {
    const audioLst = await lstat(resolve(audioPath))
    if (audioLst.isSymbolicLink() || !audioLst.isFile()) {
      throw new Error(`audioPath must be regular non-symlink file: ${audioPath}`)
    }
    const canonAudio = await realpath(resolve(audioPath))
    if (!roots.some(r => inside(r, canonAudio))) throw new Error('audioPath is outside allowedRoots')
    args.push('-i', canonAudio)
    hasAudio = true
  }

  let fullFilter = plan.filterComplex
  if (hasAudio) {
    audioFilterApplied = buildAudioContinuityFilter({
      durationSec: plan.estimatedDurationSec,
      fadeInSec: audioFadeInSec,
      fadeOutSec: audioFadeOutSec,
      limitPeak: limitAudioPeak,
    })
    fullFilter = `${plan.filterComplex};[${verifiedInputs.length}:a]${audioFilterApplied}[aout]`
  }

  args.push('-filter_complex', fullFilter, '-map', '[vout]')
  if (hasAudio) {
    args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '192k', '-shortest')
  }
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', resolvedOut)

  await processRunner(ffmpegPath, args, { timeoutMs: 300000 })
  const probe = await processRunner(
    ffprobePath,
    ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_type,width,height', '-of', 'json', resolvedOut],
    { timeoutMs: 15000 }
  )
  return {
    ok: true,
    outputPath: resolvedOut,
    hasAudio,
    audioFilterApplied,
    probe: JSON.parse(probe.stdout),
  }
}
