import { realpath, stat, access, lstat, rename, unlink, link } from 'node:fs/promises'
import { constants } from 'node:fs'
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { runProcess } from './process-supervisor.js'
import { getAudioProjectDuration, validateAudioProject, createAudioClip } from './audio-edit-project.js'
import { buildAutomationExpression, normalizeAudioEffect } from './audio-workstation.js'

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}
const dbToLinear = db => String(Number((10 ** (Number(db) / 20)).toFixed(8)))
const seconds = value => Number(Number(value).toFixed(6)).toString()

async function resolveSource(inputPath, roots) {
  const file = await realpath(resolve(inputPath))
  const info = await stat(file)
  if (!info.isFile() || info.size < 1) throw new Error(`audio source is not a non-empty file: ${basename(file)}`)
  if (!roots.some(root => inside(root, file))) throw new Error(`audio source is outside configured mediaRoots: ${basename(file)}`)
  return file
}

async function resolveDestination(outputPath, roots) {
  if (typeof outputPath !== 'string' || !outputPath.trim()) throw new TypeError('outputPath is required')
  const target = resolve(outputPath)
  const parent = await realpath(dirname(target))
  if (!roots.some(root => inside(root, parent))) throw new Error('audio output directory is outside configured mediaRoots')
  const output = resolve(parent, basename(target))
  try {
    const info = await lstat(output)
    if (info.isSymbolicLink() || !info.isFile()) throw new Error('audio output must be a regular file, not a symlink or special file')
    const actual = await realpath(output)
    if (!roots.some(root => inside(root, actual))) throw new Error('audio output resolves outside configured mediaRoots')
  } catch (error) { if (error.code !== 'ENOENT') throw error }
  return output
}

function codecFor(outputPath, requestedCodec) {
  const ext = extname(outputPath).toLowerCase()
  const codecs = {
    '.wav': { codec: 'pcm_s24le', format: 'wav' }, '.mp3': { codec: 'libmp3lame', format: 'mp3' },
    '.m4a': { codec: 'aac', format: 'ipod' }, '.aac': { codec: 'aac', format: 'adts' },
    '.flac': { codec: 'flac', format: 'flac' }, '.ogg': { codec: 'libvorbis', format: 'ogg' },
    '.opus': { codec: 'libopus', format: 'opus' },
  }
  const selected = codecs[ext]
  if (!selected) throw new Error('unsupported output extension; use wav, mp3, m4a, aac, flac, ogg or opus')
  if (requestedCodec && !/^[a-zA-Z0-9_]{2,32}$/.test(requestedCodec)) throw new TypeError('invalid codec name')
  return { ...selected, codec: requestedCodec || selected.codec }
}

function effectFilters(rawEffects = []) {
  const processing = []
  for (const rawEffect of rawEffects) {
    const effect = normalizeAudioEffect(rawEffect)
    if (!effect.enabled) continue
    if (effect.type === 'highpass') processing.push(`highpass=f=${seconds(effect.frequency)}`)
    else if (effect.type === 'lowpass') processing.push(`lowpass=f=${seconds(effect.frequency)}`)
    else if (effect.type === 'equalizer') processing.push(`equalizer=f=${seconds(effect.frequency)}:width_type=o:width=${seconds(effect.width)}:g=${seconds(effect.gainDb)}`)
    else if (effect.type === 'compressor') processing.push(`acompressor=threshold=${dbToLinear(effect.thresholdDb)}:ratio=${seconds(effect.ratio)}:attack=${seconds(effect.attackMs)}:release=${seconds(effect.releaseMs)}:makeup=${dbToLinear(effect.makeupDb)}`)
    else if (effect.type === 'limiter') processing.push(`alimiter=limit=${seconds(effect.limit)}:attack=${seconds(effect.attackMs)}:release=${seconds(effect.releaseMs)}:level=disabled`)
    else if (effect.type === 'reverb') processing.push(`aecho=${seconds(effect.dry)}:${seconds(effect.wet)}:60|120:${seconds(0.25 + effect.roomSize * 0.65)}|${seconds(0.2 + effect.damping * 0.5)}`)
    else if (effect.type === 'chorus') processing.push(`chorus=0.5:${seconds(effect.mix)}:40|60:${seconds(effect.speed)}|${seconds(effect.speed * 1.17)}:0.25|0.3:2|2.3`)
    else if (effect.type === 'delay') processing.push(`aecho=${seconds(1-effect.mix)}:${seconds(effect.mix)}:${Math.round(effect.delayMs)}:${seconds(effect.decay)}`)
  }
  return processing
}

function buildFilterGraph(project, clips, durationSec, { limiter = true, loudnessTarget = null } = {}) {
  const filters = [], masterInputs = [], busInputs = new Map()
  const fullDuration = seconds(durationSec)
  let inputIndex = 0, clipIndex = 0, renderedTrackCount = 0
  const buses = Array.isArray(project.buses) ? project.buses : []
  for (const bus of buses) busInputs.set(bus.id, [])
  const activeTracks = project.tracks.filter(track => !track.mute)
  const soloTracks = activeTracks.filter(track => track.solo)
  const renderTracks = soloTracks.length ? soloTracks : activeTracks
  for (const track of renderTracks) {
    const clipLabels = []
    for (const clip of track.clips) {
      const duration = clip.sourceOut - clip.sourceIn
      const label = `clip${clipIndex++}`
      const delayMs = Math.max(0, Math.round(clip.at * 1000))
      const parts = [
        `atrim=start=${seconds(clip.sourceIn)}:end=${seconds(clip.sourceOut)}`,
        'asetpts=PTS-STARTPTS',
        'aformat=sample_fmts=fltp:channel_layouts=stereo',
      ]
      if (clip.fadeIn > 0) parts.push(`afade=t=in:st=0:d=${seconds(clip.fadeIn)}:curve=${clip.fadeCurve}`)
      if (clip.fadeOut > 0) parts.push(`afade=t=out:st=${seconds(Math.max(0, duration - clip.fadeOut))}:d=${seconds(clip.fadeOut)}:curve=${clip.fadeCurve}`)
      if (clip.gainDb !== 0) parts.push(`volume=${dbToLinear(clip.gainDb)}`)
      if (Array.isArray(clip.automation) && clip.automation.length) parts.push(`volume='${buildAutomationExpression(clip.automation, 0)}':eval=frame`)
      parts.push(`adelay=${delayMs}|${delayMs}`, `apad=whole_dur=${fullDuration}`, `atrim=duration=${fullDuration}`)
      filters.push(`[${inputIndex}:a:0]${parts.join(',')}[${label}]`)
      clipLabels.push(`[${label}]`)
      inputIndex++
    }
    if (!clipLabels.length) continue
    const mixed = `track${renderedTrackCount}`
    if (clipLabels.length === 1) filters.push(`${clipLabels[0]}anull[${mixed}]`)
    else filters.push(`${clipLabels.join('')}amix=inputs=${clipLabels.length}:duration=longest:dropout_transition=0:normalize=0[${mixed}]`)
    const trackGain = dbToLinear(track.gainDb || 0)
    const pan = Math.max(-1, Math.min(1, Number(track.pan) || 0))
    let panFilter = ''
    if (pan > 0) panFilter = `,pan=stereo|c0=FL*${seconds(1 - pan)}|c1=FR+FL*${seconds(pan)}`
    else if (pan < 0) panFilter = `,pan=stereo|c0=FL+FR*${seconds(-pan)}|c1=FR*${seconds(1 + pan)}`
    const output = `trackfx${renderedTrackCount}`
    const processing = [`volume=${trackGain}${panFilter}`]
    if (Array.isArray(track.automation) && track.automation.length) processing.push(`volume='${buildAutomationExpression(track.automation, 0)}':eval=frame`)
    processing.push(...effectFilters(track.effects || []))
    processing.push(`apad=whole_dur=${fullDuration}`, `atrim=duration=${fullDuration}`)
    const sends = track.sends || []
    if (sends.length) {
      const splitLabels = Array.from({ length: sends.length + 1 }, (_, i) => `tracktap${renderedTrackCount}_${i}`)
      filters.push(`[${mixed}]${processing.join(',')},asplit=${splitLabels.length}${splitLabels.map(label => `[${label}]`).join('')}`)
      if (track.outputBusId) busInputs.get(track.outputBusId)?.push(`[${splitLabels[0]}]`)
      else masterInputs.push(`[${splitLabels[0]}]`)
      // Sends are explicitly post-fader/post-track-effects. Each branch gets
      // its own FFmpeg pad, so no filter output is illegally consumed twice.
      for (let sendIndex = 0; sendIndex < sends.length; sendIndex++) {
        const send = sends[sendIndex]
        const sendLabel = `send${renderedTrackCount}_${sendIndex}`
        filters.push(`[${splitLabels[sendIndex + 1]}]volume=${dbToLinear(send.gainDb)}[${sendLabel}]`)
        busInputs.get(send.busId)?.push(`[${sendLabel}]`)
      }
    } else {
      filters.push(`[${mixed}]${processing.join(',')}[${output}]`)
      if (track.outputBusId) busInputs.get(track.outputBusId)?.push(`[${output}]`)
      else masterInputs.push(`[${output}]`)
    }
    renderedTrackCount++
  }
  if (!renderedTrackCount) throw new Error('audio project has no audible clips (all tracks muted or empty)')

  let renderedBusCount = 0
  for (const bus of buses) {
    if (bus.mute) continue
    const inputs = busInputs.get(bus.id) || []
    if (!inputs.length) continue
    const summed = `busmix${renderedBusCount}`
    if (inputs.length === 1) filters.push(`${inputs[0]}anull[${summed}]`)
    else filters.push(`${inputs.join('')}amix=inputs=${inputs.length}:duration=longest:dropout_transition=0:normalize=0[${summed}]`)
    const pan = Math.max(-1, Math.min(1, Number(bus.pan) || 0))
    let panFilter = ''
    if (pan > 0) panFilter = `,pan=stereo|c0=FL*${seconds(1 - pan)}|c1=FR+FL*${seconds(pan)}`
    else if (pan < 0) panFilter = `,pan=stereo|c0=FL+FR*${seconds(-pan)}|c1=FR*${seconds(1 + pan)}`
    const processing = [`volume=${dbToLinear(bus.gainDb || 0)}${panFilter}`, ...effectFilters(bus.effects || []), `apad=whole_dur=${fullDuration}`, `atrim=duration=${fullDuration}`]
    const output = `busfx${renderedBusCount}`
    filters.push(`[${summed}]${processing.join(',')}[${output}]`)
    masterInputs.push(`[${output}]`)
    renderedBusCount++
  }
  if (!masterInputs.length) throw new Error('audio project has no audible output (all routed buses are muted or empty)')
  if (masterInputs.length === 1) filters.push(`${masterInputs[0]}anull[outmix]`)
  else filters.push(`${masterInputs.join('')}amix=inputs=${masterInputs.length}:duration=longest:dropout_transition=0:normalize=0[outmix]`)
  const duration = seconds(durationSec)
  const master = effectFilters(project.masterEffects || [])
  const finalInput = master.length ? 'mastered' : 'outmix'
  if (master.length) filters.push(`[outmix]${master.join(',')}[${finalInput}]`)
  const channelLayout = (project.channels || 2) === 1 ? 'mono' : 'stereo'
  const finalProcessing = [`apad=whole_dur=${duration}`, `atrim=duration=${duration}`]
  finalProcessing.push(limiter ? 'alimiter=limit=0.98:level=disabled' : 'anull')
  if (loudnessTarget) finalProcessing.push(`loudnorm=I=${seconds(loudnessTarget.integratedLufs)}:TP=${seconds(loudnessTarget.truePeakDbtp)}:LRA=${seconds(loudnessTarget.loudnessRangeLu)}:linear=false:print_format=summary`)
  filters.push(`[${finalInput}]${finalProcessing.join(',')}[out]`)
  return { graph: filters.join(';'), inputCount: inputIndex, trackCount: renderedTrackCount, busCount: renderedBusCount, durationSec }
}

/** Render an immutable audio project to a new file; source media is never modified. */
export async function renderAudioProject(project, outputPath, {
  allowedRoots, ffmpegPath = 'ffmpeg', timeoutMs = 3600000, overwrite = false,
  limiter = true, bitrate = '256k', codec, loudnessNormalization = false, signal, processRunner = runProcess,
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 3600000) throw new RangeError('timeoutMs must be within [1000, 3600000]')
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('mediaRoots must be configured before rendering audio')
  if (typeof bitrate !== 'string' || !/^\d{2,4}k$/.test(bitrate)) throw new TypeError('bitrate must look like 192k or 256k')
  let loudnessTarget = null
  if (loudnessNormalization !== false && loudnessNormalization !== null) {
    if (loudnessNormalization !== true && (typeof loudnessNormalization !== 'object' || Array.isArray(loudnessNormalization))) throw new TypeError('loudnessNormalization must be false, true or a target object')
    const target = loudnessNormalization === true ? {} : loudnessNormalization
    loudnessTarget = { integratedLufs: target.integratedLufs ?? -16, truePeakDbtp: target.truePeakDbtp ?? -1.5, loudnessRangeLu: target.loudnessRangeLu ?? 11 }
    if (!Number.isFinite(loudnessTarget.integratedLufs) || loudnessTarget.integratedLufs < -36 || loudnessTarget.integratedLufs > -5) throw new RangeError('integratedLufs must be within [-36, -5] LUFS')
    if (!Number.isFinite(loudnessTarget.truePeakDbtp) || loudnessTarget.truePeakDbtp < -9 || loudnessTarget.truePeakDbtp > 0) throw new RangeError('truePeakDbtp must be within [-9, 0] dBTP')
    if (!Number.isFinite(loudnessTarget.loudnessRangeLu) || loudnessTarget.loudnessRangeLu < 1 || loudnessTarget.loudnessRangeLu > 20) throw new RangeError('loudnessRangeLu must be within [1, 20] LU')
  }
  const validation = validateAudioProject(project)
  if (!validation.ok) throw new Error(`invalid audio project: ${validation.errors.join('; ')}`)
  const roots = await Promise.all(allowedRoots.map(root => realpath(resolve(String(root)))))
  const destination = await resolveDestination(outputPath, roots)
  const selectedCodec = codecFor(destination, codec)
  if (!overwrite) {
    try { await access(destination, constants.F_OK); throw new Error('output already exists; pass overwrite=true to replace it') }
    catch (error) { if (error.message.includes('output already exists')) throw error; if (error.code !== 'ENOENT') throw error }
  }
  const durationSec = getAudioProjectDuration(project)
  if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 86400) throw new RangeError('project duration must be within (0, 86400] seconds')
  const audibleTracks = project.tracks.filter(track => !track.mute)
  const solo = audibleTracks.some(track => track.solo)
  const clips = audibleTracks.filter(track => !solo || track.solo).flatMap(track => track.clips)
  if (!clips.length) throw new Error('audio project has no audible clips')
  const resolved = []
  for (const clip of clips) resolved.push(await resolveSource(clip.source, roots))
  const graph = buildFilterGraph(project, clips, durationSec, { limiter, loudnessTarget })
  const tempOutput = `${destination}.tmp-${randomUUID()}${extname(destination)}`
  try {
    const args = ['-hide_banner', '-nostats', '-y']
    for (const file of resolved) args.push('-i', file)
    args.push('-filter_complex_threads', '1', '-filter_complex', graph.graph, '-map', '[out]', '-ar', String(project.sampleRate || 48000), '-ac', String(project.channels || 2), '-c:a', selectedCodec.codec)
    if (['libmp3lame', 'aac', 'libopus'].includes(selectedCodec.codec)) args.push('-b:a', bitrate)
    args.push('-f', selectedCodec.format, tempOutput)
    const result = await processRunner(ffmpegPath, args, { timeoutMs, signal, maxOutputBytes: 512 * 1024 })
    const outputInfo = await stat(tempOutput)
    if (!outputInfo.isFile() || outputInfo.size < 1) throw new Error('FFmpeg returned success but the audio output is missing or empty')
    if (overwrite) {
      // Same-directory rename replaces the old output atomically. Never unlink first:
      // a failed rename must not destroy the user's previous successful render.
      await rename(tempOutput, destination)
    } else {
      // link() is an atomic no-clobber publish on the same filesystem. It closes
      // the exists-check/rename race without risking an overwrite by a concurrent job.
      await link(tempOutput, destination)
      await unlink(tempOutput)
    }
    return { ok: true, outputPath: destination, sizeBytes: outputInfo.size, durationSec, sampleRate: project.sampleRate || 48000, channels: project.channels || 2, codec: selectedCodec.codec, inputCount: resolved.length, trackCount: graph.trackCount, busCount: graph.busCount, limiter, loudnessNormalization: loudnessTarget ? { ...loudnessTarget, mode: 'single-pass-dynamic' } : null, modifiedSources: false, processDurationMs: result.durationMs }
  } catch (error) {
    try { await unlink(tempOutput) } catch {}
    throw error
  }
}


/** Render one track as a stem while preserving the full project duration. */
export async function renderAudioTrack(project, trackId, outputPath, options = {}) {
  const validation = validateAudioProject(project)
  if (!validation.ok) throw new Error(`invalid audio project: ${validation.errors.join('; ')}`)
  const track = project.tracks.find(item => item.id === trackId)
  if (!track) throw new Error(`track not found: ${trackId}`)
  if (!track.clips.length) throw new Error(`track has no clips: ${trackId}`)
  const stemProject = {
    ...structuredClone(project),
    durationSec: getAudioProjectDuration(project),
    tracks: [{ ...structuredClone(track), mute: false, solo: false }],
  }
  const result = await renderAudioProject(stemProject, outputPath, options)
  return { ...result, stemTrackId: track.id, stemTrackName: track.name, modifiedSources: false }
}


/** Render a bounded timeline selection for auditioning; this is offline preview, not real-time playback. */
export async function renderAudioPreviewRange(project, startSec, endSec, outputPath, options = {}) {
  if (!Number.isFinite(Number(startSec)) || !Number.isFinite(Number(endSec)) || Number(startSec) < 0 || Number(endSec) <= Number(startSec) || Number(endSec) - Number(startSec) > 300) throw new RangeError('preview range must be within 0..300 seconds and end after start')
  const start = Number(startSec), end = Number(endSec)
  const next = structuredClone(project)
  next.durationSec = end - start
  next.tracks = next.tracks.map(track => ({ ...track, clips: track.clips.flatMap(clip => {
    const clipStart = clip.at, clipEnd = clip.at + clip.sourceOut - clip.sourceIn
    const from = Math.max(start, clipStart), to = Math.min(end, clipEnd)
    if (to <= from) return []
    const sourceIn = clip.sourceIn + (from - clipStart), sourceOut = clip.sourceIn + (to - clipStart)
    const duration = sourceOut - sourceIn
    const fadeIn = Math.min(clip.fadeIn, duration)
    const fadeOut = Math.min(clip.fadeOut, Math.max(0, duration - fadeIn))
    return [createAudioClip({ ...clip, sourceIn, sourceOut, at: from - start, fadeIn, fadeOut, id: clip.id })]
  }) }))
  return renderAudioProject(next, outputPath, options)
}
