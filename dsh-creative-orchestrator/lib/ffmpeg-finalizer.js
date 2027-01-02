import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { access, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'
import { createRenderBinding } from './pre-render-audit.js'
import { preflightFinalizeExportSpec } from './export-spec-preflight.js'

const inside = (root, file) => { const rel = relative(root, file); return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)) }
const hashFile = async file => { const hash = createHash('sha256'); for await (const chunk of createReadStream(file)) hash.update(chunk); return hash.digest('hex') }
const concatQuote = file => {
  if (/[\r\n\0]/.test(file)) throw new Error('media paths must not contain newline or NUL characters')
  return `file '${file.replace(/\\/g, '\\\\').replace(/'/g, "'\\''")}'`
}

function parseLoudnormJson(stderrOrStdout = '') {
  const text = String(stderrOrStdout || '')
  const matches = text.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/g)
  if (!matches || !matches.length) return null
  try {
    const parsed = JSON.parse(matches[matches.length - 1])
    const measured = {
      measured_I: Number(parsed.input_i),
      measured_TP: Number(parsed.input_tp),
      measured_LRA: Number(parsed.input_lra),
      measured_thresh: Number(parsed.input_thresh),
      offset: Number(parsed.target_offset),
    }
    if (Object.values(measured).some(v => !Number.isFinite(v))) return null
    return measured
  } catch {
    return null
  }
}

export async function finalizeVideo({
  segments,
  outputPath,
  audioPath,
  allowedRoots,
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
  timeoutMs = 3600000,
  signal,
  overwrite = false,
  loudnorm = { enabled: true, integrated: -14, truePeak: -1.0, lra: 11 },
  sourceHtml = null,
  sourceHtmlPath = null,
  writeBindingManifest = true,
  processRunner = runProcess,
} = {}) {
  if (!Array.isArray(segments) || segments.length < 1 || segments.length > 500) throw new TypeError('segments must contain 1–500 files')
  if (typeof outputPath !== 'string' || !outputPath.trim()) throw new TypeError('outputPath is required')
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('allowedRoots must contain at least one trusted root')
  const roots = await Promise.all(allowedRoots.map(path => realpath(resolve(path))))
  const resolveAllowed = async (path, label, mustExist = true) => {
    if (typeof path !== 'string' || !path.trim()) throw new TypeError(`${label} must be a path`)
    const absolute = resolve(path)
    const canonical = mustExist ? await realpath(absolute) : resolve(await realpath(dirname(absolute)), basename(absolute))
    if (!roots.some(root => inside(root, canonical))) throw new Error(`${label} is outside allowed media roots`)
    return canonical
  }
  const inputs = []
  for (const [index, path] of segments.entries()) {
    const canonical = await resolveAllowed(path, `segments[${index}]`)
    if (basename(canonical).includes('.partial.')) throw new Error(`segments[${index}] (${basename(canonical)}) is an uncommitted partial file`)
    const info = await stat(canonical)
    if (!info.isFile() || info.size < 1) throw new Error(`segments[${index}] (${basename(canonical)}) is missing or empty`)
    inputs.push(canonical)
  }
  const audio = audioPath ? await resolveAllowed(audioPath, 'audioPath') : null
  // Determine exact CFR frame budget. The concat demuxer can otherwise omit the
  // presentation duration of the final packet, shortening the finished video by one frame.
  let totalFrames = 0, targetFps = null
  for (const [index, file] of inputs.entries()) {
    const segLabel = `segments[${index}] (${basename(file)})`
    const probe = await processRunner(ffprobePath, ['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=avg_frame_rate,r_frame_rate,nb_read_frames,nb_frames','-of','json',file], { timeoutMs: 30000, signal, maxOutputBytes: 128 * 1024 })
    let data; try { data = JSON.parse(probe.stdout) } catch { throw new Error(`${segLabel}: ffprobe returned invalid segment metadata`) }
    const stream = data.streams?.[0]
    if (!stream) throw new Error(`${segLabel}: video segment has no video stream`)
    const ratio = String(stream.avg_frame_rate && stream.avg_frame_rate !== '0/0' ? stream.avg_frame_rate : stream.r_frame_rate || '')
    const [num, den] = ratio.split('/').map(Number)
    const fps = num > 0 && den > 0 ? num / den : NaN
    const frames = Number(stream.nb_read_frames || stream.nb_frames)
    if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(frames) || frames < 1) throw new Error(`${segLabel}: video segment frame rate/count could not be verified`)
    if (targetFps === null) targetFps = fps
    else if (Math.abs(targetFps - fps) > 0.0001) throw new Error('video segments must use the same constant frame rate')
    totalFrames += frames
  }
  const targetDuration = totalFrames / targetFps
  const destination = await resolveAllowed(outputPath, 'outputPath', false)
  if (inputs.includes(destination) || destination === audio) throw new Error('outputPath must not overwrite an input media file')
  if (!overwrite) {
    try { await access(destination); throw new Error('output already exists; set overwrite=true to replace it') }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }

  // Two-pass EBU R128 loudnorm (-14 LUFS / -1.0 dBTP default) when audio is muxed
  const lnOpts = loudnorm === false ? { enabled: false } : { enabled: true, integrated: -14, truePeak: -1.0, lra: 11, ...(typeof loudnorm === 'object' && loudnorm ? loudnorm : {}) }
  let audioFilter = 'apad'
  let loudnessInfo = null
  if (audio && lnOpts.enabled) {
    const targetI = Number.isFinite(Number(lnOpts.integrated)) ? Number(lnOpts.integrated) : -14
    const targetTP = Number.isFinite(Number(lnOpts.truePeak)) ? Number(lnOpts.truePeak) : -1.0
    const targetLra = Number.isFinite(Number(lnOpts.lra)) ? Number(lnOpts.lra) : 11
    try {
      const pass1 = await processRunner(
        ffmpegPath,
        ['-hide_banner', '-nostdin', '-i', audio, '-t', targetDuration.toFixed(9), '-af', `apad,loudnorm=I=${targetI}:TP=${targetTP}:LRA=${targetLra}:print_format=json`, '-f', 'null', '-'],
        { timeoutMs: Math.min(timeoutMs, 120000), signal, maxOutputBytes: 512 * 1024 }
      )
      const measured = parseLoudnormJson(`${pass1?.stderr || ''}\n${pass1?.stdout || ''}`)
      if (measured) {
        audioFilter = `apad,loudnorm=I=${targetI}:TP=${targetTP}:LRA=${targetLra}:measured_I=${measured.measured_I}:measured_TP=${measured.measured_TP}:measured_LRA=${measured.measured_LRA}:measured_thresh=${measured.measured_thresh}:offset=${measured.offset}:linear=true`
        loudnessInfo = { normalized: true, mode: 'two-pass', targetI, targetTP, targetLra, measuredI: measured.measured_I, measuredTP: measured.measured_TP }
      } else {
        audioFilter = `apad,loudnorm=I=${targetI}:TP=${targetTP}:LRA=${targetLra}`
        loudnessInfo = { normalized: false, mode: 'single-pass-fallback', warning: 'two-pass loudnorm measurement unavailable; applied single-pass fallback without post-encode verification', targetI, targetTP, targetLra }
      }
    } catch {
      audioFilter = 'apad'
      loudnessInfo = { normalized: false, reason: 'loudnorm-pass1-skipped', warning: 'loudnorm pass1 failed; audio encoded without loudness normalization' }
    }
  }

  const preflight = preflightFinalizeExportSpec({ audioPath: audio })
  if (!preflight.valid) {
    const error = new Error(preflight.errors.map(item => item.message).join('; '))
    error.name = 'ExportSpecValidationError'
    error.preflight = preflight
    throw error
  }

  const tempOutput = resolve(dirname(destination), `.${basename(destination)}.${process.pid}.${randomUUID()}.mp4`)
  const concatFile = resolve(dirname(destination), `.concat-${process.pid}-${randomUUID()}.txt`)
  try {
    await writeFile(concatFile, `${inputs.map(concatQuote).join('\n')}\n`, { mode: 0o600, flag: 'wx' })
    const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concatFile]
    if (audio) args.push('-i', audio)
    args.push('-map', '0:v:0')
    if (audio) args.push('-map', '1:a:0?')
    args.push('-vf', `tpad=stop_mode=clone:stop_duration=${(1 / targetFps).toFixed(9)}`, '-t', targetDuration.toFixed(9), ...preflight.encoderArgsPreview)
    if (audio) args.push('-af', audioFilter)
    args.push('-map_metadata', '-1', tempOutput)
    await processRunner(ffmpegPath, args, { timeoutMs, signal, maxOutputBytes: 512 * 1024 })
    const tempInfo = await stat(tempOutput)
    if (!tempInfo.isFile() || tempInfo.size < 1) throw new Error('FFmpeg output is missing or suspiciously small')
    const probe = await processRunner(ffprobePath, ['-v', 'error', '-count_frames', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames,sample_rate,channels,duration', '-of', 'json', tempOutput], { timeoutMs: 30000, signal, maxOutputBytes: 256 * 1024 })
    let metadata
    try { metadata = JSON.parse(probe.stdout) } catch { throw new Error('ffprobe returned invalid JSON') }
    const streams = Array.isArray(metadata.streams) ? metadata.streams : []
    const video = streams.find(stream => stream.codec_type === 'video')
    const audioStream = streams.find(stream => stream.codec_type === 'audio') || null
    const durationSec = Number(metadata.format?.duration)
    const finalFrames = Number(video?.nb_read_frames || video?.nb_frames)
    if (!video || !Number.isFinite(durationSec) || durationSec <= 0) throw new Error('final output failed media validation')
    if (!Number.isSafeInteger(finalFrames) || finalFrames !== totalFrames) throw new Error(`final video frame count mismatch: expected ${totalFrames}, got ${Number.isFinite(finalFrames) ? finalFrames : 'unknown'}`)
    if (audio && !audioStream) throw new Error('audio input was requested but the final MP4 contains no audio stream')
    if (!audio && audioStream) throw new Error('final MP4 contains an unexpected audio stream')
    await rename(tempOutput, destination)
    const finalInfo = await stat(destination)
    const digest = await hashFile(destination)
    let binding = null
    let bindingReason = null
    let bindingSource = null
    const hasInlineHtml = typeof sourceHtml === 'string' && sourceHtml.trim().length > 0
    const hasHtmlPath = typeof sourceHtmlPath === 'string' && sourceHtmlPath.trim().length > 0
    if (hasInlineHtml && hasHtmlPath) {
      throw new Error('sourceHtml and sourceHtmlPath are mutually exclusive; provide only one')
    }
    let effectiveHtml = hasInlineHtml ? sourceHtml : null
    if (hasInlineHtml) bindingSource = 'source-html'
    if (!effectiveHtml && hasHtmlPath) {
      const resolvedHtml = await resolveAllowed(sourceHtmlPath, 'sourceHtmlPath')
      const htmlInfo = await stat(resolvedHtml)
      if (!htmlInfo.isFile() || htmlInfo.size > 8 * 1024 * 1024) throw new Error('sourceHtmlPath must be a bounded regular file (<= 8 MiB)')
      const text = await readFile(resolvedHtml, 'utf8')
      if (text.trim()) {
        effectiveHtml = text
        bindingSource = 'source-html-path'
      }
    }
    if (!writeBindingManifest) {
      bindingReason = 'binding-manifest-disabled'
    } else if (effectiveHtml) {
      binding = createRenderBinding({ html: effectiveHtml, videoPath: destination, writeManifest: true })
      bindingReason = 'sidecar-manifest-written'
    } else {
      bindingReason = 'no-source-html-provided'
    }
    return { ok: true, outputPath: destination, outputHash: digest, binding, bindingReason, bindingSource, sizeBytes: finalInfo.size, durationSec, expectedDurationSec: targetDuration, frameCount: finalFrames, frameRate: video.avg_frame_rate || null, width: video.width || null, height: video.height || null, audioMuxed: Boolean(audioStream), loudness: loudnessInfo, audio: audioStream ? { codec: audioStream.codec_name || null, sampleRate: Number(audioStream.sample_rate) || null, channels: Number(audioStream.channels) || null, durationSec: Number(audioStream.duration) || null } : null, segmentCount: inputs.length }
  } finally {
    await rm(concatFile, { force: true }).catch(() => {})
    await rm(tempOutput, { force: true }).catch(() => {})
  }
}
