import { clampValue } from './core/spec-engine.js'
import { spawn } from 'node:child_process'
import { randomUUID, createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readdir, realpath, stat, readFile, writeFile, rename, link, unlink, mkdtemp, rm, open } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { compileColorGradeFilter, normalizeColorGrade, parseCubeLut } from './color-grade.js'
import { parseSubtitles, validateSubtitles, exportSubtitles, normalizeSubtitleBurnInStyle, compileSubtitleForceStyle } from './subtitle-workbench.js'

const MAX_STDOUT = 8 * 1024 * 1024
const MAX_STDERR = 8 * 1024 * 1024
const VIDEO_EXT = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v', '.avi', '.mpeg', '.mpg'])
const AUDIO_EXT = new Set(['.wav', '.flac', '.mp3', '.m4a', '.aac', '.ogg', '.opus', '.aiff', '.aif'])
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])
const MEDIA_EXT = new Set([...VIDEO_EXT, ...AUDIO_EXT, ...IMAGE_EXT])
const SUBTITLE_EXT = new Set(['.srt', '.vtt'])
const MAX_SUBTITLE_BYTES = 2 * 1024 * 1024
const LUT_EXT = new Set(['.cube'])
const MP4_EXT = new Set(['.mp4'])
const PNG_EXT = new Set(['.png'])
const RATIONAL = value => {
  if (typeof value !== 'string') return null
  const [n, d] = value.split('/').map(Number)
  return Number.isFinite(n) && Number.isFinite(d) && d !== 0 ? n / d : null
}

function within(root, target) {
  const rel = relative(root, target)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

async function canonicalRoots(allowedRoots) {
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new Error('mediaRoots must be configured before media operations')
  const roots = []
  for (const item of allowedRoots) {
    if (typeof item !== 'string' || !item.trim()) continue
    try { roots.push(await realpath(resolve(item))) } catch {}
  }
  if (!roots.length) throw new Error('no configured mediaRoots directory is accessible')
  return [...new Set(roots)]
}

async function resolveInput(inputPath, roots, allowedExtensions = null) {
  if (typeof inputPath !== 'string' || !inputPath.trim() || inputPath.includes('\0')) throw new Error('inputPath is required')
  const file = await realpath(resolve(inputPath))
  const info = await stat(file)
  if (!info.isFile()) throw new Error('inputPath must be a regular file')
  if (!roots.some(root => within(root, file))) throw new Error('inputPath is outside configured mediaRoots')
  if (allowedExtensions && !allowedExtensions.has(extname(file).toLowerCase())) throw new Error(`unsupported input extension: ${extname(file) || '(none)'}`)
  return { file, info }
}

async function resolveOutput(outputPath, roots, allowedExtensions, { overwrite = false } = {}) {
  if (typeof outputPath !== 'string' || !outputPath.trim() || outputPath.includes('\0')) throw new Error('outputPath is required')
  const target = resolve(outputPath)
  const parent = await realpath(resolve(target, '..'))
  if (!roots.some(root => within(root, parent))) throw new Error('outputPath is outside configured mediaRoots')
  if (!allowedExtensions.has(extname(target).toLowerCase())) throw new Error(`unsupported output extension: ${extname(target) || '(none)'}`)
  try {
    const existing = await lstat(target)
    if (existing.isSymbolicLink() || !existing.isFile()) throw new Error('outputPath must not be a symlink or directory')
    if (!overwrite) throw new Error('output already exists; set overwrite=true to replace it')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return target
}

export function runMediaProcess(command, args, { timeoutMs = 60000, signal, maxStdout = MAX_STDOUT, maxStderr = MAX_STDERR } = {}) {
  if (typeof command !== 'string' || !command.trim() || !Array.isArray(args) || args.some(arg => typeof arg !== 'string')) throw new TypeError('invalid media process command')
  const timeout = Math.max(250, Math.min(60 * 60 * 1000, Number(timeoutMs) || 60000))
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = Buffer.alloc(0)
    let stderr = Buffer.alloc(0)
    let settled = false
    let timer
    const finish = (error, result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', abort)
      if (error) reject(error)
      else resolvePromise(result)
    }
    const append = (buffer, chunk, max, label) => {
      const next = Buffer.concat([buffer, chunk])
      if (next.length > max) {
        child.kill('SIGKILL')
        finish(new Error(`${label} exceeded ${max} bytes`))
        return buffer
      }
      return next
    }
    child.stdout.on('data', chunk => { stdout = append(stdout, chunk, maxStdout, 'media process stdout') })
    child.stderr.on('data', chunk => { stderr = append(stderr, chunk, maxStderr, 'media process stderr') })
    child.on('error', error => finish(new Error(`unable to start ${command}: ${error.message}`)))
    child.on('close', code => code === 0
      ? finish(null, { stdout: stdout.toString('utf8'), stderr: stderr.toString('utf8'), exitCode: code })
      : finish(new Error(`${command} exited with code ${code}: ${stderr.toString('utf8').slice(-3000)}`)))
    const abort = () => { child.kill('SIGKILL'); finish(signal?.reason || new Error('media process aborted')) }
    timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`${command} timed out after ${timeout}ms`)) }, timeout)
    timer.unref?.()
    if (signal?.aborted) abort()
    else signal?.addEventListener?.('abort', abort, { once: true })
  })
}

async function sha256File(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

function parseProbe(stdout, file, fileSize) {
  let raw
  try { raw = JSON.parse(stdout) } catch { throw new Error('ffprobe returned invalid JSON') }
  const streams = Array.isArray(raw.streams) ? raw.streams : []
  const video = streams.find(item => item.codec_type === 'video') || null
  const audio = streams.find(item => item.codec_type === 'audio') || null
  const duration = Number(raw.format?.duration ?? video?.duration ?? audio?.duration)
  return {
    path: file,
    sizeBytes: Number(raw.format?.size) || fileSize,
    durationSec: Number.isFinite(duration) && duration > 0 ? duration : null,
    format: raw.format?.format_name || null,
    bitRate: Number(raw.format?.bit_rate) || null,
    video: video ? {
      codec: video.codec_name || null,
      width: Number(video.width) || null,
      height: Number(video.height) || null,
      fps: RATIONAL(video.avg_frame_rate) || RATIONAL(video.r_frame_rate),
      frameCount: Number(video.nb_read_frames ?? video.nb_frames) || null,
      pixelFormat: video.pix_fmt || null,
      profile: video.profile || null,
    } : null,
    audio: audio ? {
      codec: audio.codec_name || null,
      sampleRate: Number(audio.sample_rate) || null,
      channels: Number(audio.channels) || null,
      channelLayout: audio.channel_layout || null,
      bitRate: Number(audio.bit_rate) || null,
    } : null,
  }
}

function parseSceneTimes(log, durationSec, minIntervalSec) {
  const values = []
  const pattern = /pts_time:([0-9]+(?:\.[0-9]+)?)/g
  for (const match of String(log).matchAll(pattern)) {
    const time = Number(match[1])
    if (Number.isFinite(time) && time > 0 && Number.isFinite(durationSec) && time < durationSec) values.push(time)
  }
  const deduped = []
  for (const value of values.sort((a, b) => a - b)) {
    if (!deduped.length || value - deduped.at(-1) >= minIntervalSec) deduped.push(value)
  }
  return deduped
}

function parseSignalSamples(text) {
  const frames = []
  let current = null
  const readouts = new Set(['YAVG', 'YMIN', 'YMAX', 'YLOW', 'YHIGH', 'SATAVG', 'UAVG', 'VAVG'])
  for (const line of String(text).split(/\r?\n/)) {
    const frame = line.match(/^frame:\s*(\d+).*?pts_time:([0-9]+(?:\.[0-9]+)?)/)
    if (frame) {
      if (current) frames.push(current)
      current = { frame: Number(frame[1]), timeSec: Number(frame[2]) }
      continue
    }
    const value = line.match(/^lavfi\.signalstats\.([A-Z]+)=(-?[0-9]+(?:\.[0-9]+)?)/)
    if (current && value && readouts.has(value[1])) current[value[1].toLowerCase()] = Number(value[2])
  }
  if (current) frames.push(current)
  return frames.filter(frame => Number.isFinite(frame.yavg))
}

function percentile(values, ratio) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const position = (sorted.length - 1) * ratio
  const low = Math.floor(position)
  const high = Math.ceil(position)
  return low === high ? sorted[low] : sorted[low] + (sorted[high] - sorted[low]) * (position - low)
}

function parseBlackIntervals(log) {
  const text = String(log || '')
  const rows = []
  const pattern = /black_start:\s*([\d.]+)\s+black_end:\s*([\d.]+)\s+black_duration:\s*([\d.]+)/g
  let match
  while ((match = pattern.exec(text))) {
    const startSec = Number(match[1])
    const endSec = Number(match[2])
    const durationSec = Number(match[3])
    if ([startSec, endSec, durationSec].every(Number.isFinite) && endSec >= startSec && durationSec >= 0) {
      rows.push({ startSec, endSec, durationSec })
    }
  }
  return rows
}

function parseFreezeIntervals(log, durationSec = null) {
  const text = String(log || '')
  const starts = [...text.matchAll(/freeze_start:\s*([\d.]+)/g)].map(match => Number(match[1])).filter(Number.isFinite)
  const ends = [...text.matchAll(/freeze_end:\s*([\d.]+)/g)].map(match => Number(match[1])).filter(Number.isFinite)
  const durations = [...text.matchAll(/freeze_duration:\s*([\d.]+)/g)].map(match => Number(match[1])).filter(Number.isFinite)
  return starts.map((startSec, index) => {
    const inferredEnd = !Number.isFinite(ends[index]) && !Number.isFinite(durations[index]) && Number.isFinite(durationSec)
    const endSec = Number.isFinite(ends[index]) ? ends[index] : Number.isFinite(durations[index]) ? startSec + durations[index] : inferredEnd ? durationSec : null
    if (!Number.isFinite(endSec) || endSec < startSec) return null
    return { startSec, endSec, durationSec: endSec - startSec, ...(inferredEnd ? { endInferredFromMediaDuration: true } : {}) }
  }).filter(Boolean)
}

function parseSilence(log, durationSec) {
  const starts = [...String(log).matchAll(/silence_start:\s*(-?[0-9]+(?:\.[0-9]+)?)/g)].map(match => Number(match[1]))
  const ends = [...String(log).matchAll(/silence_end:\s*(-?[0-9]+(?:\.[0-9]+)?)/g)].map(match => Number(match[1]))
  const durations = [...String(log).matchAll(/silence_duration:\s*([0-9]+(?:\.[0-9]+)?)/g)].map(match => Number(match[1]))
  const intervals = []
  let endIndex = 0
  for (let index = 0; index < starts.length; index++) {
    const start = Math.max(0, starts[index])
    let end = ends[endIndex]
    if (Number.isFinite(end) && end >= start) endIndex++
    else if (Number.isFinite(durations[index])) end = start + durations[index]
    else end = durationSec
    if (Number.isFinite(end) && end > start) intervals.push({ startSec: start, endSec: Math.min(end, durationSec), durationSec: Math.max(0, Math.min(end, durationSec) - start) })
  }
  return intervals
}

function lastJsonObject(text) {
  const source = String(text)
  const blocks = source.match(/\{[\s\S]*?\}/g) || []
  for (const block of blocks.reverse()) {
    try {
      const value = JSON.parse(block)
      if (['input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset'].every(key => Number.isFinite(Number(value[key])))) return value
    } catch {}
  }
  throw new Error('FFmpeg loudnorm analysis did not return valid measurement JSON')
}

function numberOption(value, fallback, min, max, label) {
  const number = value === undefined ? fallback : Number(value)
  if (!Number.isFinite(number) || number < min || number > max) throw new RangeError(`${label} must be between ${min} and ${max}`)
  return number
}

function outputReceipt(file) {
  return Promise.all([stat(file), sha256File(file)]).then(([info, sha256]) => ({ path: file, sizeBytes: info.size, sha256, modifiedAt: info.mtime.toISOString() }))
}

function temporarySiblingPath(target) {
  const extension = extname(target)
  const stem = basename(target, extension)
  return join(dirname(target), `.${stem}.dsh-${randomUUID()}.partial${extension}`)
}

async function publishTemporaryOutput(temporaryPath, outputPath, overwrite) {
  if (overwrite) {
    await rename(temporaryPath, outputPath)
    return
  }
  // link() publishes atomically and fails with EEXIST rather than racing into an overwrite.
  await link(temporaryPath, outputPath)
  await unlink(temporaryPath)
}

async function acquireOutputLock(outputPath, purpose) {
  const lockPath = `${outputPath}.dsh-${purpose}.lock`
  const token = randomUUID()
  let handle = null
  let created = false
  try {
    handle = await open(lockPath, 'wx', 0o600)
    created = true
    await handle.writeFile(JSON.stringify({ pid: process.pid, token, createdAt: new Date().toISOString() }))
    await handle.sync()
    await handle.close()
    handle = null
  } catch (error) {
    await handle?.close().catch(() => {})
    if (created) await unlink(lockPath).catch(() => {})
    if (error?.code === 'EEXIST') throw new Error(`media output is locked by another or interrupted operation: ${lockPath}`)
    throw error
  }
  let released = false
  return async () => {
    if (released) return
    released = true
    try {
      const record = JSON.parse(await readFile(lockPath, 'utf8'))
      if (record?.token === token && record?.pid === process.pid) await unlink(lockPath)
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }
}

async function acquireColorGradeOutputLock(outputPath) {
  return acquireOutputLock(outputPath, 'color-grade')
}

function sanitizeSubtitleText(value) {
  return String(value ?? '')
    .replace(/\r/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/<(?!\/?(?:i|b|u|s)>)[^>]*>/gi, '')
}

export function createMediaToolkit({ runProcess = runMediaProcess } = {}) {
  if (typeof runProcess !== 'function') throw new TypeError('runProcess must be a function')

  async function probe(inputPath, { allowedRoots, ffprobePath = 'ffprobe', countFrames = false, timeoutMs = 60000, signal } = {}) {
    const roots = await canonicalRoots(allowedRoots)
    const { file, info } = await resolveInput(inputPath, roots)
    const args = ['-v', 'error', '-show_streams', '-show_format', ...(countFrames ? ['-count_frames'] : []), '-of', 'json', file]
    const result = await runProcess(ffprobePath, args, { timeoutMs, signal })
    return parseProbe(result.stdout, file, info.size)
  }

  async function analyzeVideoSignal(inputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', sampleFps = 2, maxSamples = 2000, lumaJumpThreshold = 35, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    const fps = numberOption(sampleFps, 2, 0.25, 30, 'sampleFps')
    const limit = Math.floor(numberOption(maxSamples, 2000, 1, 5000, 'maxSamples'))
    const jumpThreshold = numberOption(lumaJumpThreshold, 35, 5, 180, 'lumaJumpThreshold')
    if (!Array.isArray(allowedRoots) || allowedRoots.length === 0) return { ok: false, error: 'MEDIA_ROOTS_NOT_CONFIGURED', howToFix: 'Call creative_setup_apply({ profile: "default", overrides: { mediaRoots: ["/path/to/media"] } }) or configure activeConfig.mediaRoots.' }
    const media = await probe(inputPath, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.video) throw new Error('video signal analysis requires a video stream')
    const expectedSamples = media.durationSec ? Math.ceil(media.durationSec * fps) : null
    const result = await runProcess(ffmpegPath, ['-hide_banner', '-nostats', '-i', media.path, '-vf', `fps=${fps},signalstats,metadata=print:file=-`, '-frames:v', String(limit), '-an', '-f', 'null', '-'], { timeoutMs, signal, maxStdout: 16 * 1024 * 1024 })
    const samples = parseSignalSamples(result.stdout)
    if (!samples.length) throw new Error('FFmpeg signalstats produced no readable samples')
    const luma = samples.map(item => item.yavg)
    const saturation = samples.map(item => item.satavg).filter(Number.isFinite)
    const ylow = samples.map(item => item.ylow).filter(Number.isFinite)
    const yhigh = samples.map(item => item.yhigh).filter(Number.isFinite)
    const rgbSamples = samples
      .filter(item => Number.isFinite(item.yavg) && Number.isFinite(item.uavg) && Number.isFinite(item.vavg))
      .map(item => {
        const y = (item.yavg - 16) * 255 / 219
        const u = (item.uavg - 128) * 255 / 224
        const v = (item.vavg - 128) * 255 / 224
        const clampByte = n => clampValue(n, 0, 255)
        return { r: clampByte(y + 1.5748 * v), g: clampByte(y - 0.1873 * u - 0.4681 * v), b: clampByte(y + 1.8556 * u) }
      })
    const ranges = samples.filter(item => Number.isFinite(item.ymin) && Number.isFinite(item.ymax)).map(item => item.ymax - item.ymin)
    const jumps = []
    for (let index = 1; index < samples.length; index++) {
      const delta = samples[index].yavg - samples[index - 1].yavg
      if (Math.abs(delta) >= jumpThreshold) jumps.push({ fromSec: samples[index - 1].timeSec, toSec: samples[index].timeSec, deltaLuma: delta, absoluteDelta: Math.abs(delta) })
    }
    const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
    const blackSamples = luma.filter(value => value <= 16).length
    const highlightSamples = luma.filter(value => value >= 235).length
    return {
      path: media.path,
      durationSec: media.durationSec,
      sampleFps: fps,
      sampleCount: samples.length,
      expectedSamples,
      sampleLimitReached: expectedSamples !== null && expectedSamples > limit,
      metrics: {
        meanLuma: mean(luma), medianLuma: percentile(luma, 0.5), lumaP05: percentile(luma, 0.05), lumaP95: percentile(luma, 0.95),
        ...(ylow.length ? { p10Luma: percentile(ylow, 0.5) } : {}),
        ...(yhigh.length ? { p90Luma: percentile(yhigh, 0.5) } : {}),
        ...(rgbSamples.length ? {
          medianR: percentile(rgbSamples.map(s => s.r), 0.5),
          medianG: percentile(rgbSamples.map(s => s.g), 0.5),
          medianB: percentile(rgbSamples.map(s => s.b), 0.5),
        } : {}),
        meanSaturation: mean(saturation), meanFrameLumaRange: mean(ranges),
        darkAverageFrameRatio: blackSamples / samples.length,
        brightAverageFrameRatio: highlightSamples / samples.length,
        lumaJumpCandidateCount: jumps.length,
      },
      lumaJumpCandidates: jumps.slice(0, 500),
      samples: samples.slice(0, 2000).map(item => ({ frame: item.frame, timeSec: item.timeSec, meanLuma: item.yavg, minLuma: item.ymin ?? null, maxLuma: item.ymax ?? null, meanSaturation: item.satavg ?? null })),
      evidence: 'ffmpeg-signalstats-sampled-frames',
      disclaimer: '这是按采样帧计算的像素亮度/饱和度统计；luma jump 可能来自正常剪辑、闪光或曝光变化，不能单独证明闪烁故障，也不代表语义审美评审。',
    }
  }

  async function analyzeVideoIntegrity(inputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', minBlackDurationSec = 0.1, blackPixelThreshold = 0.10, minFreezeDurationSec = 1, freezeNoiseDb = -40, darkSceneMode = false, timeoutMs = 15 * 60 * 1000, signal } = {}) {
    const blackDuration = numberOption(minBlackDurationSec, 0.1, 0.05, 10, 'minBlackDurationSec')
    const blackThreshold = numberOption(blackPixelThreshold, 0.1, 0.01, 0.5, 'blackPixelThreshold')
    const freezeDuration = numberOption(minFreezeDurationSec, 1, 0.2, 30, 'minFreezeDurationSec')
    const defaultFreezeDb = darkSceneMode ? -36 : -40
    const freezeNoise = numberOption(freezeNoiseDb ?? defaultFreezeDb, defaultFreezeDb, -100, -10, 'freezeNoiseDb')
    const media = await probe(inputPath, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.video) throw new Error('video integrity analysis requires a video stream')
    const filters = `blackdetect=d=${blackDuration}:pix_th=${blackThreshold},freezedetect=n=${freezeNoise}dB:d=${freezeDuration}`
    const result = await runProcess(ffmpegPath, ['-hide_banner', '-nostats', '-i', media.path, '-vf', filters, '-an', '-f', 'null', '-'], { timeoutMs, signal, maxStderr: 8 * 1024 * 1024 })
    const log = `${result.stderr || ''}\n${result.stdout || ''}`
    const blackIntervals = parseBlackIntervals(log).map(item => ({ ...item, endSec: media.durationSec ? Math.min(media.durationSec, item.endSec) : item.endSec }))
    const freezeIntervals = parseFreezeIntervals(log, media.durationSec).map(item => ({ ...item, endSec: media.durationSec ? Math.min(media.durationSec, item.endSec) : item.endSec })).filter(item => item.endSec >= item.startSec)
    const blackDurationSec = blackIntervals.reduce((sum, item) => sum + Math.max(0, item.endSec - item.startSec), 0)
    const freezeDurationSec = freezeIntervals.reduce((sum, item) => sum + Math.max(0, item.endSec - item.startSec), 0)
    return {
      path: media.path,
      durationSec: media.durationSec,
      blackIntervals,
      freezeIntervals,
      metrics: {
        blackFrameRatio: media.durationSec ? Math.min(1, blackDurationSec / media.durationSec) : null,
        freezeFrameRatio: media.durationSec ? Math.min(1, freezeDurationSec / media.durationSec) : null,
        blackDurationSec,
        freezeDurationSec,
        blackEventCount: blackIntervals.length,
        freezeEventCount: freezeIntervals.length,
      },
      thresholds: { minBlackDurationSec: blackDuration, blackPixelThreshold: blackThreshold, minFreezeDurationSec: freezeDuration, freezeNoiseDb: freezeNoise },
      evidence: 'ffmpeg-blackdetect+freezedetect',
      disclaimer: '黑帧/冻结帧检测基于 FFmpeg 像素阈值与时长判定；有意黑场、定格设计或静态镜头可能触发候选，需结合剪辑意图人工复核。',
    }
  }

  async function detectScenes(inputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', threshold = 0.32, minIntervalSec = 0.35, maxScenes = 500, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    const sceneThreshold = numberOption(threshold, 0.32, 0.05, 0.95, 'threshold')
    const interval = numberOption(minIntervalSec, 0.35, 0.05, 30, 'minIntervalSec')
    const limit = Math.floor(numberOption(maxScenes, 500, 1, 2000, 'maxScenes'))
    const media = await probe(inputPath, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.video) throw new Error('scene detection requires a video stream')
    const result = await runProcess(ffmpegPath, ['-hide_banner', '-nostats', '-i', media.path, '-vf', `select='gt(scene,${sceneThreshold})',showinfo`, '-an', '-f', 'null', '-'], { timeoutMs, signal })
    const cuts = parseSceneTimes(result.stderr, media.durationSec, interval).slice(0, limit)
    const edges = [0, ...cuts, media.durationSec].filter(Number.isFinite)
    const shots = edges.slice(0, -1).map((startSec, index) => ({ index: index + 1, startSec, endSec: edges[index + 1], durationSec: Math.max(0, edges[index + 1] - startSec) }))
    return { path: media.path, durationSec: media.durationSec, threshold: sceneThreshold, minIntervalSec: interval, cutCandidatesSec: cuts, shots, count: cuts.length, evidence: 'ffmpeg-select-scene+showinfo', disclaimer: '检测结果是基于像素差异的剪辑候选，不等同于语义镜头识别；请人工复核。' }
  }

  async function createContactSheet(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', columns = 5, rows = 4, intervalSec = 4, cellWidth = 320, cellHeight = 180, overwrite = false, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    const cols = Math.floor(numberOption(columns, 5, 1, 10, 'columns'))
    const rowCount = Math.floor(numberOption(rows, 4, 1, 10, 'rows'))
    const interval = numberOption(intervalSec, 4, 0.25, 3600, 'intervalSec')
    const width = Math.floor(numberOption(cellWidth, 320, 64, 1920, 'cellWidth'))
    const height = Math.floor(numberOption(cellHeight, 180, 64, 1080, 'cellHeight'))
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const output = await resolveOutput(outputPath, roots, IMAGE_EXT, { overwrite })
    const filter = `fps=1/${interval},scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,tile=${cols}x${rowCount}:padding=8:margin=8`
    const args = ['-hide_banner', '-nostdin', '-y', '-i', file, '-vf', filter, '-frames:v', '1', '-q:v', '2', output]
    await runProcess(ffmpegPath, args, { timeoutMs, signal })
    return { ...(await outputReceipt(output)), columns: cols, rows: rowCount, cellWidth: width, cellHeight: height, intervalSec: interval, source: file }
  }

  async function extractFrame(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', atSec = 0, width = 1920, height = 1080, overwrite = false, timeoutMs = 120000, signal } = {}) {
    const at = numberOption(atSec, 0, 0, 86400, 'atSec')
    const w = Math.floor(numberOption(width, 1920, 64, 7680, 'width'))
    const h = Math.floor(numberOption(height, 1080, 64, 4320, 'height'))
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const output = await resolveOutput(outputPath, roots, IMAGE_EXT, { overwrite })
    const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.video) throw new Error('frame extraction requires a video stream')
    if (media.durationSec !== null && at > media.durationSec) throw new RangeError('atSec is beyond media duration')
    const args = ['-hide_banner', '-nostdin', '-y', '-ss', String(at), '-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease`, '-q:v', '2', output]
    await runProcess(ffmpegPath, args, { timeoutMs, signal })
    return { ...(await outputReceipt(output)), atSec: at, source: file, image: { width: w, height: h } }
  }

  async function detectSilence(inputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', noiseDb = -35, minDurationSec = 0.4, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    if (!Array.isArray(allowedRoots) || allowedRoots.length === 0) return { ok: false, error: 'MEDIA_ROOTS_NOT_CONFIGURED', howToFix: 'Call creative_setup_apply({ profile: "default", overrides: { mediaRoots: ["/path/to/media"] } }) or configure activeConfig.mediaRoots.' }
    const noise = numberOption(noiseDb, -35, -90, -5, 'noiseDb')
    const minDuration = numberOption(minDurationSec, 0.4, 0.05, 60, 'minDurationSec')
    const media = await probe(inputPath, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.audio) throw new Error('silence detection requires an audio stream')
    const result = await runProcess(ffmpegPath, ['-hide_banner', '-nostats', '-i', media.path, '-af', `silencedetect=noise=${noise}dB:d=${minDuration}`, '-vn', '-f', 'null', '-'], { timeoutMs, signal })
    const intervals = parseSilence(result.stderr, media.durationSec || 0)
    const totalSec = intervals.reduce((sum, item) => sum + item.durationSec, 0)
    return { path: media.path, durationSec: media.durationSec, noiseDb: noise, minDurationSec: minDuration, intervals, count: intervals.length, totalSilenceSec: totalSec, silenceRatio: media.durationSec ? totalSec / media.durationSec : null, evidence: 'ffmpeg-silencedetect' }
  }

  async function normalizeAudioLoudness(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', targetI = -16, targetTp = -1.5, targetLra = 11, overwrite = false, timeoutMs = 30 * 60 * 1000, signal } = {}) {
    const integrated = numberOption(targetI, -16, -30, -5, 'targetI')
    const truePeak = numberOption(targetTp, -1.5, -9, 0, 'targetTp')
    const lra = numberOption(targetLra, 11, 1, 20, 'targetLra')
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, AUDIO_EXT)
    const output = await resolveOutput(outputPath, roots, AUDIO_EXT, { overwrite })
    const filter = `loudnorm=I=${integrated}:TP=${truePeak}:LRA=${lra}:print_format=json`
    const firstPass = await runProcess(ffmpegPath, ['-hide_banner', '-nostats', '-i', file, '-af', filter, '-f', 'null', '-'], { timeoutMs, signal })
    const measured = lastJsonObject(firstPass.stderr)
    const measuredFields = {
      measured_I: Number(measured.input_i), measured_TP: Number(measured.input_tp),
      measured_LRA: Number(measured.input_lra), measured_thresh: Number(measured.input_thresh),
      offset: Number(measured.target_offset),
    }
    if (Object.values(measuredFields).some(value => !Number.isFinite(value))) throw new Error('loudnorm analysis returned incomplete measurements')
    const secondFilter = `loudnorm=I=${integrated}:TP=${truePeak}:LRA=${lra}:measured_I=${measuredFields.measured_I}:measured_TP=${measuredFields.measured_TP}:measured_LRA=${measuredFields.measured_LRA}:measured_thresh=${measuredFields.measured_thresh}:offset=${measuredFields.offset}:linear=true:print_format=summary`
    const sourceMedia = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
    const preserveRateArgs = []
    if (Number.isFinite(sourceMedia?.audio?.sampleRate) && sourceMedia.audio.sampleRate > 0) {
      preserveRateArgs.push('-ar', String(sourceMedia.audio.sampleRate))
    }
    if (Number.isFinite(sourceMedia?.audio?.channels) && sourceMedia.audio.channels > 0) {
      preserveRateArgs.push('-ac', String(sourceMedia.audio.channels))
    }
    const extension = extname(output).toLowerCase()
    const codecArgs = extension === '.wav' ? ['-c:a', 'pcm_s24le'] : extension === '.flac' ? ['-c:a', 'flac'] : extension === '.mp3' ? ['-c:a', 'libmp3lame', '-q:a', '2'] : []
    await runProcess(ffmpegPath, ['-hide_banner', '-nostdin', '-y', '-i', file, '-af', secondFilter, ...preserveRateArgs, ...codecArgs, output], { timeoutMs, signal })
    const receipt = await outputReceipt(output)
    const verified = await probe(output, { allowedRoots, ffprobePath, timeoutMs, signal })
    return { ...receipt, source: file, target: { integratedLufs: integrated, truePeakDbtp: truePeak, loudnessRangeLu: lra }, measured: measuredFields, result: verified, passes: 2 }
  }

  async function extractAudio(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', format = 'wav', overwrite = false, timeoutMs = 30 * 60 * 1000, signal } = {}) {
    const formats = {
      wav: { extension: '.wav', codec: ['-c:a', 'pcm_s24le'] },
      flac: { extension: '.flac', codec: ['-c:a', 'flac'] },
      mp3: { extension: '.mp3', codec: ['-c:a', 'libmp3lame', '-q:a', '2'] },
    }
    const selected = formats[format]
    if (!selected) throw new Error(`unsupported audio extraction format: ${format}`)
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, new Set([...VIDEO_EXT, ...AUDIO_EXT]))
    const output = await resolveOutput(outputPath, roots, new Set([selected.extension]), { overwrite })
    const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.audio) throw new Error('source media has no audio stream')
    await runProcess(ffmpegPath, ['-hide_banner', '-nostdin', '-y', '-i', file, '-map', '0:a:0', '-vn', ...selected.codec, output], { timeoutMs, signal })
    const receipt = await outputReceipt(output)
    const verified = await probe(output, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!verified.audio) throw new Error('extracted output failed audio-stream verification')
    return { ...receipt, source: file, format, media: verified }
  }

  async function extractSubtitles(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', streamIndex, subtitleIndex = 0, overwrite = false, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const output = await resolveOutput(outputPath, roots, SUBTITLE_EXT, { overwrite })
    const probeResult = await runProcess(ffprobePath, ['-v', 'error', '-show_streams', '-of', 'json', file], { timeoutMs, signal })
    let parsed
    try { parsed = JSON.parse(probeResult.stdout) } catch { throw new Error('ffprobe returned invalid JSON') }
    const subtitles = (Array.isArray(parsed.streams) ? parsed.streams : []).filter(item => item.codec_type === 'subtitle')
    const index = streamIndex === undefined ? Math.floor(numberOption(subtitleIndex, 0, 0, 100, 'subtitleIndex')) : Math.floor(numberOption(streamIndex, 0, 0, 1000, 'streamIndex'))
    const selected = streamIndex === undefined ? subtitles[index] : subtitles.find(item => Number(item.index) === index)
    if (!selected) throw new Error('requested subtitle stream does not exist')
    if (extname(output).toLowerCase() === '.srt' && !['subrip', 'ass', 'ssa', 'webvtt', 'mov_text'].includes(selected.codec_name)) throw new Error(`subtitle codec ${selected.codec_name || 'unknown'} cannot be safely converted to SRT`)
    await runProcess(ffmpegPath, ['-hide_banner', '-nostdin', '-y', '-i', file, '-map', `0:${selected.index}`, '-c:s', 'srt', output], { timeoutMs, signal })
    return { ...(await outputReceipt(output)), source: file, streamIndex: selected.index, language: selected.tags?.language || null, title: selected.tags?.title || null, sourceCodec: selected.codec_name || null }
  }

  async function inspectLut(inputPath, { allowedRoots } = {}) {
    const roots = await canonicalRoots(allowedRoots)
    if (typeof inputPath !== 'string' || !inputPath.trim() || inputPath.includes('\0')) throw new Error('lutPath is required')
    const requested = resolve(inputPath)
    const linkInfo = await lstat(requested)
    if (linkInfo.isSymbolicLink() || !linkInfo.isFile()) throw new Error('LUT path must be a regular non-symlink file')
    const { file, info } = await resolveInput(inputPath, roots, LUT_EXT)
    if (info.size > 32 * 1024 * 1024) throw new RangeError('LUT file exceeds 32 MiB')
    const source = await readFile(file, 'utf8')
    const metadata = parseCubeLut(source)
    return { ...metadata, path: file, fileName: basename(file), sizeBytes: info.size, sha256: await sha256File(file), format: 'cube-3d' }
  }

  async function resolveGradeForExecution(gradeInput, lutPath, options) {
    const normalized = normalizeColorGrade(gradeInput || {})
    let lut = null
    let temporaryLutDir = null
    try {
      if (lutPath) {
        lut = await inspectLut(lutPath, options)
        if (normalized.lut && normalized.lut.sha256 !== lut.sha256) throw new Error('LUT SHA-256 does not match the non-destructive grade reference')
        if (normalized.lut && normalized.lut.size !== lut.size) throw new Error('LUT size does not match the non-destructive grade reference')
        // FFmpeg filtergraph escaping differs across platform/path characters. Stage the
        // already-verified LUT under a private, generated, ASCII-only temp path instead.
        temporaryLutDir = await mkdtemp(join(tmpdir(), 'dsh-lut-'))
        const stagedPath = join(temporaryLutDir, 'grade.cube')
        const bytes = await readFile(lut.path)
        await writeFile(stagedPath, bytes, { flag: 'wx', mode: 0o600 })
        if (await sha256File(stagedPath) !== lut.sha256) throw new Error('staged LUT SHA-256 changed during preparation')
        lut = { ...lut, executionPath: stagedPath }
      } else if (normalized.lut) {
        throw new Error('this clip grade references a LUT; provide the verified lutPath to preview or render it')
      }
      const effectiveGrade = lut
        ? normalizeColorGrade({ ...normalized, lut: { sha256: lut.sha256, size: lut.size, title: lut.title, fileName: lut.fileName, interpolation: normalized.lut?.interpolation || lut.interpolation } })
        : normalized
      const plan = compileColorGradeFilter(effectiveGrade, { lutPath: lut?.executionPath || null })
      const templatePlan = compileColorGradeFilter(effectiveGrade, { lutPath: lut ? 'verified-lut.cube' : null })
      if (!plan.complete || !templatePlan.complete) throw new Error('color grade filter plan is incomplete')
      const filterGraphHash = createHash('sha256').update(templatePlan.filterGraph).digest('hex')
      return { grade: effectiveGrade, plan, templatePlan, filterGraphHash, lut, cleanup: async () => { if (temporaryLutDir) await rm(temporaryLutDir, { recursive: true, force: true }) } }
    } catch (error) {
      if (temporaryLutDir) await rm(temporaryLutDir, { recursive: true, force: true }).catch(() => {})
      throw error
    }
  }

  async function previewVideoGrade(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', grade = {}, lutPath, atSec = 0, width = 1280, height = 720, overwrite = false, timeoutMs = 10 * 60 * 1000, signal } = {}) {
    const at = numberOption(atSec, 0, 0, 86400, 'atSec')
    const w = Math.floor(numberOption(width, 1280, 64, 3840, 'width'))
    const h = Math.floor(numberOption(height, 720, 64, 2160, 'height'))
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    if (file === resolve(outputPath)) throw new Error('preview output must not replace the source media')
    const output = await resolveOutput(outputPath, roots, PNG_EXT, { overwrite })
    if (file === output) throw new Error('preview output must not replace the source media')
    const releaseOutputLock = await acquireColorGradeOutputLock(output)
    let resolvedGrade = null
    const temporaryPath = temporarySiblingPath(output)
    try {
      const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!media.video) throw new Error('color grade preview requires a video stream')
      if (media.durationSec !== null && at >= media.durationSec) throw new RangeError('atSec must be before the end of the source video')
      resolvedGrade = await resolveGradeForExecution(grade, lutPath, { allowedRoots })
      const scale = `scale=${w}:${h}:force_original_aspect_ratio=decrease`
      const filterGraph = resolvedGrade.plan.filterGraph === 'null' ? scale : `${resolvedGrade.plan.filterGraph},${scale}`
      await runProcess(ffmpegPath, ['-hide_banner', '-nostdin', '-y', '-ss', String(at), '-i', file, '-map', '0:v:0', '-vf', filterGraph, '-frames:v', '1', '-an', temporaryPath], { timeoutMs, signal })
      await publishTemporaryOutput(temporaryPath, output, overwrite)
      return { ...(await outputReceipt(output)), source: file, atSec: at, image: { maxWidth: w, maxHeight: h, fit: 'contain' }, grade: resolvedGrade.grade, filterGraphTemplate: resolvedGrade.templatePlan.filterGraph, filterGraphHash: resolvedGrade.filterGraphHash, lut: resolvedGrade.lut ? { sha256: resolvedGrade.lut.sha256, size: resolvedGrade.lut.size, title: resolvedGrade.lut.title } : null, evidence: 'ffmpeg-preview-uses-same-grade-filtergraph-as-render' }
    } finally {
      await unlink(temporaryPath).catch(() => {})
      try { await resolvedGrade?.cleanup() } finally { await releaseOutputLock() }
    }
  }

  async function applyVideoGrade(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', grade = {}, lutPath, crf = 18, preset = 'medium', audioBitrate = '192k', overwrite = false, timeoutMs = 60 * 60 * 1000, signal } = {}) {
    const quality = Math.floor(numberOption(crf, 18, 0, 51, 'crf'))
    if (!['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow'].includes(preset)) throw new Error('unsupported encoder preset')
    if (typeof audioBitrate !== 'string' || !/^([6-9]\d|[1-3]\d\d)k$/.test(audioBitrate)) throw new Error('audioBitrate must be a safe bitrate such as 128k or 192k')
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    if (file === resolve(outputPath)) throw new Error('graded output must not replace the source media')
    const output = await resolveOutput(outputPath, roots, MP4_EXT, { overwrite })
    if (file === output) throw new Error('graded output must not replace the source media')
    const releaseOutputLock = await acquireColorGradeOutputLock(output)
    let resolvedGrade = null
    const temporaryPath = temporarySiblingPath(output)
    try {
      const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!media.video) throw new Error('color grade render requires a video stream')
      resolvedGrade = await resolveGradeForExecution(grade, lutPath, { allowedRoots })
      const args = ['-hide_banner', '-nostdin', '-y', '-i', file, '-map', '0:v:0', '-map', '0:a?', '-map_metadata', '0', '-vf', resolvedGrade.plan.filterGraph, '-c:v', 'libx264', '-preset', preset, '-crf', String(quality), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', audioBitrate, temporaryPath]
      await runProcess(ffmpegPath, args, { timeoutMs, signal })
      const verified = await probe(temporaryPath, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!verified.video || !verified.durationSec) throw new Error('graded output failed ffprobe verification')
      await publishTemporaryOutput(temporaryPath, output, overwrite)
      return { ...(await outputReceipt(output)), source: file, profile: 'mp4-h264-color-grade', crf: quality, preset, grade: resolvedGrade.grade, filterGraphTemplate: resolvedGrade.templatePlan.filterGraph, filterGraphHash: resolvedGrade.filterGraphHash, lut: resolvedGrade.lut ? { sha256: resolvedGrade.lut.sha256, size: resolvedGrade.lut.size, title: resolvedGrade.lut.title } : null, media: verified, evidence: 'ffmpeg-color-grade-render-and-ffprobe-verification' }
    } finally {
      await unlink(temporaryPath).catch(() => {})
      try { await resolvedGrade?.cleanup() } finally { await releaseOutputLock() }
    }
  }

  async function burnInSubtitles(inputPath, subtitlePath, outputPath, {
    allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', style = {}, safeArea,
    maxLines = 2, maxCharsPerLine = 42, crf = 18, preset = 'medium', audioBitrate = '192k',
    overwrite = false, timeoutMs = 60 * 60 * 1000, signal,
  } = {}) {
    const quality = Math.floor(numberOption(crf, 18, 0, 51, 'crf'))
    if (!['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow'].includes(preset)) throw new Error('unsupported encoder preset')
    if (typeof audioBitrate !== 'string' || !/^([6-9]\d|[1-3]\d\d)k$/.test(audioBitrate)) throw new Error('audioBitrate must be a safe bitrate such as 128k or 192k')
    const lines = Math.floor(numberOption(maxLines, 2, 1, 8, 'maxLines'))
    const chars = Math.floor(numberOption(maxCharsPerLine, 42, 8, 160, 'maxCharsPerLine'))
    const normalizedStyle = normalizeSubtitleBurnInStyle(style)
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const subtitle = await resolveInput(subtitlePath, roots, SUBTITLE_EXT)
    if (subtitle.info.size > MAX_SUBTITLE_BYTES) throw new RangeError('subtitle file exceeds 2 MiB')
    if (file === resolve(outputPath)) throw new Error('subtitle-burned output must not replace the source video')
    const output = await resolveOutput(outputPath, roots, MP4_EXT, { overwrite })
    if (file === output) throw new Error('subtitle-burned output must not replace the source video')
    const releaseOutputLock = await acquireOutputLock(output, 'subtitle-burnin')
    const temporaryPath = temporarySiblingPath(output)
    let temporarySubtitleDir = null
    try {
      const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!media.video) throw new Error('subtitle burn-in requires a video stream')
      const sourceText = await readFile(subtitle.file, 'utf8')
      const parsed = parseSubtitles(sourceText, { format: extname(subtitle.file).toLowerCase() === '.vtt' ? 'vtt' : 'srt' })
      if (!parsed.cueCount) throw new Error('subtitle file contains no timed cues')
      const validation = validateSubtitles(parsed.cues, { durationSec: media.durationSec, maxLines: lines, maxCharsPerLine: chars, safeArea })
      if (!validation.ok) throw new Error(`subtitle validation failed: ${validation.errors.join('; ')}`)
      const safeCues = parsed.cues.map(cue => ({ ...cue, text: sanitizeSubtitleText(cue.text) }))
      if (safeCues.some(cue => !cue.text.trim())) throw new Error('subtitle sanitization removed an empty or unsafe cue')
      const stagedText = exportSubtitles(safeCues, { format: 'srt' })
      temporarySubtitleDir = await mkdtemp(join(tmpdir(), 'dsh-subtitle-'))
      const stagedSubtitlePath = join(temporarySubtitleDir, 'captions.srt')
      await writeFile(stagedSubtitlePath, stagedText, { flag: 'wx', mode: 0o600 })
      const stagedInfo = await stat(stagedSubtitlePath)
      if (!stagedInfo.isFile() || stagedInfo.size > MAX_SUBTITLE_BYTES) throw new Error('staged subtitle file failed size verification')
      const forceStyle = compileSubtitleForceStyle(normalizedStyle)
      const filterPath = String(stagedSubtitlePath).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/:/g, '\\:')
      const filterStyle = forceStyle.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/:/g, '\\:')
      const filterGraph = `subtitles=filename='${filterPath}':force_style='${filterStyle}'`
      const templateGraph = `subtitles=filename='verified-captions.srt':force_style='${forceStyle}'`
      const filterGraphHash = createHash('sha256').update(templateGraph).digest('hex')
      await runProcess(ffmpegPath, [
        '-hide_banner', '-nostdin', '-y', '-i', file,
        '-map', '0:v:0', '-map', '0:a?', '-map_metadata', '0',
        '-vf', filterGraph,
        '-c:v', 'libx264', '-preset', preset, '-crf', String(quality), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart',
        '-c:a', 'aac', '-b:a', audioBitrate, temporaryPath,
      ], { timeoutMs, signal })
      const verified = await probe(temporaryPath, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!verified.video || !verified.durationSec) throw new Error('subtitle-burned output failed FFprobe video/duration verification')
      if (media.durationSec && Math.abs(verified.durationSec - media.durationSec) > 0.75) throw new Error('subtitle-burned output duration differs from source by more than 0.75 seconds')
      await publishTemporaryOutput(temporaryPath, output, overwrite)
      const receipt = await outputReceipt(output)
      const settingsWarnings = safeCues.filter(cue => cue.settings?.raw).length
      return {
        ...receipt, source: file, subtitleSource: subtitle.file, profile: 'mp4-h264-burned-subtitles',
        subtitleFormat: parsed.format, cueCount: parsed.cueCount, style: normalizedStyle,
        validation: { ok: true, errors: [], warnings: validation.warnings, safeArea: validation.safeArea },
        ignoredCueSettings: settingsWarnings,
        media: verified, filterGraphTemplate: templateGraph, filterGraphHash,
        evidence: 'ffmpeg-libass-subtitle-burn-in+ffprobe-verification+sha256',
      }
    } finally {
      await unlink(temporaryPath).catch(() => {})
      if (temporarySubtitleDir) await rm(temporarySubtitleDir, { recursive: true, force: true }).catch(() => {})
      await releaseOutputLock()
    }
  }

  async function scanLibrary(directoryPath, { allowedRoots, ffprobePath = 'ffprobe', maxFiles = 200, maxDepth = 3, concurrency = 2, hashFiles = false, maxHashBytes = 2 * 1024 * 1024 * 1024, timeoutMs = 30000, signal } = {}) {
    const roots = await canonicalRoots(allowedRoots)
    if (typeof directoryPath !== 'string' || !directoryPath.trim() || directoryPath.includes('\0')) throw new Error('directoryPath is required')
    const root = await realpath(resolve(directoryPath))
    const rootInfo = await stat(root)
    if (!rootInfo.isDirectory()) throw new Error('directoryPath must be a directory')
    if (!roots.some(allowed => within(allowed, root))) throw new Error('directoryPath is outside configured mediaRoots')
    const limit = Math.floor(numberOption(maxFiles, 200, 1, 1000, 'maxFiles'))
    const depthLimit = Math.floor(numberOption(maxDepth, 3, 0, 8, 'maxDepth'))
    const workers = Math.floor(numberOption(concurrency, 2, 1, 4, 'concurrency'))
    const hashLimit = numberOption(maxHashBytes, 2 * 1024 * 1024 * 1024, 1024, 20 * 1024 * 1024 * 1024, 'maxHashBytes')
    const files = []
    const walk = async (folder, depth) => {
      if (depth > depthLimit || files.length >= limit) return
      const entries = await readdir(folder, { withFileTypes: true })
      entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      for (const entry of entries) {
        if (files.length >= limit) break
        if (entry.isSymbolicLink()) continue
        const candidate = resolve(folder, entry.name)
        if (entry.isDirectory()) await walk(candidate, depth + 1)
        else if (entry.isFile() && MEDIA_EXT.has(extname(entry.name).toLowerCase())) {
          const canonical = await realpath(candidate)
          if (roots.some(allowed => within(allowed, canonical)) && within(root, canonical)) files.push(canonical)
        }
      }
    }
    await walk(root, 0)
    const rows = new Array(files.length)
    let cursor = 0
    const work = async () => {
      while (cursor < files.length) {
        const index = cursor++
        const file = files[index]
        try {
          const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
          const digest = hashFiles && media.sizeBytes <= hashLimit ? await sha256File(file) : null
          rows[index] = { ok: true, ...media, ...(digest ? { sha256: digest } : {}), ...(hashFiles && !digest ? { hashSkippedReason: 'file-exceeds-maxHashBytes', maxHashBytes: hashLimit } : {}) }
        } catch (error) {
          rows[index] = { ok: false, path: file, error: String(error?.message || error).slice(0, 500) }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(workers, files.length) }, () => work()))
    const duplicateGroups = []
    if (hashFiles) {
      const groups = new Map()
      for (const row of rows) if (row?.ok && row.sha256) groups.set(row.sha256, [...(groups.get(row.sha256) || []), row.path])
      for (const [sha256, paths] of groups) if (paths.length > 1) duplicateGroups.push({ sha256, paths })
    }
    return { root, scanned: rows.length, limitReached: rows.length >= limit, maxHashBytes: hashLimit, ok: rows.filter(row => row?.ok).length, failed: rows.filter(row => !row?.ok).length, hashFiles: hashFiles === true, duplicateGroups, items: rows }
  }

  async function transcodeVideo(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', profile = 'mp4-h264', crf, preset = 'medium', maxWidth = 1920, maxHeight = 1080, audioBitrate = '192k', overwrite = false, timeoutMs = 60 * 60 * 1000, signal } = {}) {
    const profiles = {
      'mp4-h264': { extension: '.mp4', codec: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-c:a', 'aac'] },
      'mp4-h265': { extension: '.mp4', codec: ['-c:v', 'libx265', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-c:a', 'aac'] },
      'webm-vp9': { extension: '.webm', codec: ['-c:v', 'libvpx-vp9', '-b:v', '0', '-c:a', 'libopus'] },
    }
    const selected = profiles[profile]
    if (!selected) throw new Error(`unsupported transcode profile: ${profile}`)
    const quality = Math.floor(numberOption(crf, profile === 'webm-vp9' ? 32 : 20, 0, 51, 'crf'))
    if (!['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow'].includes(preset)) throw new Error('unsupported encoder preset')
    if (typeof audioBitrate !== 'string' || !/^([6-9]\d|[1-3]\d\d)k$/.test(audioBitrate)) throw new Error('audioBitrate must be a safe bitrate such as 128k or 192k')
    const width = Math.floor(numberOption(maxWidth, 1920, 64, 7680, 'maxWidth'))
    const height = Math.floor(numberOption(maxHeight, 1080, 64, 4320, 'maxHeight'))
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const output = await resolveOutput(outputPath, roots, new Set([selected.extension]), { overwrite })
    if (file === output) throw new Error('transcode output must not replace its source media')
    const temporaryPath = temporarySiblingPath(output)
    try {
      const args = ['-hide_banner', '-nostdin', '-y', '-i', file, '-map', '0:v:0', '-map', '0:a?', '-vf', `scale='min(${width},iw)':'min(${height},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2`, ...selected.codec, '-crf', String(quality)]
      if (profile !== 'webm-vp9') args.push('-preset', preset, '-b:a', audioBitrate)
      args.push(temporaryPath)
      await runProcess(ffmpegPath, args, { timeoutMs, signal })
      const verified = await probe(temporaryPath, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!verified.video || !verified.durationSec) throw new Error('transcoded output failed ffprobe verification')
      await publishTemporaryOutput(temporaryPath, output, overwrite)
      const receipt = await outputReceipt(output)
      return { ...receipt, source: file, profile, crf: quality, media: verified }
    } finally { await unlink(temporaryPath).catch(() => {}) }
  }

  async function createVideoProxySet(inputPath, variants, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', timeoutMs = 60 * 60 * 1000, signal } = {}) {
    if (!Array.isArray(variants) || variants.length < 1 || variants.length > 4) throw new RangeError('variants must contain 1 to 4 proxy outputs')
    const presets = {
      'proxy-360': { width: 640, height: 360, crf: 25 },
      'proxy-540': { width: 960, height: 540, crf: 24 },
      'proxy-720': { width: 1280, height: 720, crf: 23 },
      'proxy-1080': { width: 1920, height: 1080, crf: 22 },
    }
    const seenPaths = new Set(), seenIds = new Set()
    for (const variant of variants) {
      if (!variant || !presets[variant.preset] || typeof variant.outputPath !== 'string' || !variant.outputPath.trim()) throw new TypeError('each proxy variant requires a supported preset and outputPath')
      const id = typeof variant.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,39}$/.test(variant.id) ? variant.id : variant.preset
      const target = resolve(variant.outputPath)
      if (seenPaths.has(target) || seenIds.has(id)) throw new Error('proxy variant ids and output paths must be unique')
      seenPaths.add(target); seenIds.add(id)
    }
    const source = await probe(inputPath, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!source.video) throw new Error('proxy generation requires a video stream')
    const sourceHash = await sha256File(source.path)
    const outputs = []
    try {
      for (const variant of variants) {
        const preset = presets[variant.preset]
        const rendered = await transcodeVideo(source.path, variant.outputPath, {
          allowedRoots, ffprobePath, ffmpegPath, profile: 'mp4-h264', crf: preset.crf,
          preset: 'veryfast', maxWidth: preset.width, maxHeight: preset.height,
          audioBitrate: '128k', overwrite: false, timeoutMs, signal,
        })
        outputs.push({ id: variant.id || variant.preset, preset: variant.preset, path: rendered.path,
          sha256: rendered.sha256, sizeBytes: rendered.sizeBytes, media: rendered.media,
          sourceHash, proxyOf: source.path, audioPreserved: Boolean(source.audio && rendered.media.audio),
          aspectRatioPolicy: 'preserve-source-contain-even-dimensions' })
      }
      return { ok: true, source: { path: source.path, sha256: sourceHash, media: source }, outputs,
        count: outputs.length, rollbackOnFailure: true, sourceModified: false,
        note: 'Proxy outputs are independent H.264 derivatives; original media remains unchanged.' }
    } catch (error) {
      await Promise.all(outputs.map(item => unlink(item.path).catch(() => {})))
      throw new Error(`proxy set failed; generated outputs were rolled back: ${error.message}`)
    }
  }


  async function trimVideo(inputPath, outputPath, { allowedRoots, ffprobePath = 'ffprobe', ffmpegPath = 'ffmpeg', startSec = 0, durationSec, crf = 18, overwrite = false, timeoutMs = 60 * 60 * 1000, signal } = {}) {
    const start = numberOption(startSec, 0, 0, 86400, 'startSec')
    const duration = numberOption(durationSec, 1, 0.04, 86400, 'durationSec')
    const quality = Math.floor(numberOption(crf, 18, 0, 51, 'crf'))
    const roots = await canonicalRoots(allowedRoots)
    const { file } = await resolveInput(inputPath, roots, VIDEO_EXT)
    const output = await resolveOutput(outputPath, roots, MP4_EXT, { overwrite })
    if (file === output) throw new Error('trim output must not replace source media')
    const media = await probe(file, { allowedRoots, ffprobePath, timeoutMs, signal })
    if (!media.video || (media.durationSec && start + duration > media.durationSec + 0.05)) throw new RangeError('trim range is outside source duration')
    const temporary = temporarySiblingPath(output)
    try {
      await runProcess(ffmpegPath, ['-hide_banner','-nostdin','-y','-ss',String(start),'-i',file,'-t',String(duration),'-map','0:v:0','-map','0:a?','-c:v','libx264','-preset','medium','-crf',String(quality),'-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',temporary], { timeoutMs, signal })
      const verified = await probe(temporary, { allowedRoots, ffprobePath, timeoutMs, signal })
      if (!verified.video || !verified.durationSec || verified.durationSec > duration + 0.35) throw new Error('trim output failed duration/stream verification')
      await publishTemporaryOutput(temporary, output, overwrite)
      return { ...(await outputReceipt(output)), source:file, startSec:start, requestedDurationSec:duration, media:verified }
    } finally { await unlink(temporary).catch(() => {}) }
  }

  async function rotateVideo(inputPath, outputPath, { allowedRoots, ffprobePath='ffprobe', ffmpegPath='ffmpeg', degrees=90, overwrite=false, timeoutMs=60*60*1000, signal }={}) {
    const angle = Number(degrees)
    const filters = {90:'transpose=1',180:'hflip,vflip',270:'transpose=2'}
    if (!Object.hasOwn(filters, angle)) throw new RangeError('degrees must be 90, 180, or 270')
    const roots = await canonicalRoots(allowedRoots)
    const {file}=await resolveInput(inputPath,roots,VIDEO_EXT)
    const output=await resolveOutput(outputPath,roots,MP4_EXT,{overwrite})
    if(file===output) throw new Error('rotate output must not replace source media')
    const temporary=temporarySiblingPath(output)
    try {
      await runProcess(ffmpegPath,['-hide_banner','-nostdin','-y','-i',file,'-map','0:v:0','-map','0:a?','-vf',filters[angle],'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',temporary],{timeoutMs,signal})
      const verified=await probe(temporary,{allowedRoots,ffprobePath,timeoutMs,signal})
      if(!verified.video) throw new Error('rotated output failed video verification')
      await publishTemporaryOutput(temporary,output,overwrite)
      return {...(await outputReceipt(output)),source:file,degrees:angle,media:verified}
    } finally { await unlink(temporary).catch(()=>{}) }
  }

  async function cropVideo(inputPath, outputPath, { allowedRoots, ffprobePath='ffprobe', ffmpegPath='ffmpeg', x=0,y=0,width,height,overwrite=false,timeoutMs=60*60*1000,signal }={}) {
    const px=Math.floor(numberOption(x,0,0,16384,'x')), py=Math.floor(numberOption(y,0,0,16384,'y'))
    const w=Math.floor(numberOption(width,640,2,7680,'width')) & ~1, h=Math.floor(numberOption(height,360,2,4320,'height')) & ~1
    const roots=await canonicalRoots(allowedRoots); const {file}=await resolveInput(inputPath,roots,VIDEO_EXT); const output=await resolveOutput(outputPath,roots,MP4_EXT,{overwrite})
    if(file===output) throw new Error('crop output must not replace source media')
    const source=await probe(file,{allowedRoots,ffprobePath,timeoutMs,signal}); if(!source.video||px+w>source.video.width||py+h>source.video.height) throw new RangeError('crop rectangle exceeds source dimensions')
    const temporary=temporarySiblingPath(output)
    try { await runProcess(ffmpegPath,['-hide_banner','-nostdin','-y','-i',file,'-map','0:v:0','-map','0:a?','-vf',`crop=${w}:${h}:${px}:${py}`,'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',temporary],{timeoutMs,signal}); const verified=await probe(temporary,{allowedRoots,ffprobePath,timeoutMs,signal}); if(!verified.video||verified.video.width!==w||verified.video.height!==h) throw new Error('crop output failed dimension verification'); await publishTemporaryOutput(temporary,output,overwrite); return {...(await outputReceipt(output)),source:file,crop:{x:px,y:py,width:w,height:h},media:verified} }
    finally { await unlink(temporary).catch(()=>{}) }
  }

  async function createGif(inputPath, outputPath, { allowedRoots, ffmpegPath='ffmpeg', ffprobePath='ffprobe', startSec=0,durationSec=4,fps=12,width=480,overwrite=false,timeoutMs=20*60*1000,signal }={}) {
    const start=numberOption(startSec,0,0,86400,'startSec'), duration=numberOption(durationSec,4,0.2,30,'durationSec'), rate=numberOption(fps,12,2,30,'fps'), w=Math.floor(numberOption(width,480,64,1280,'width'))
    const roots=await canonicalRoots(allowedRoots); const {file}=await resolveInput(inputPath,roots,VIDEO_EXT); const output=await resolveOutput(outputPath,roots,new Set(['.gif']),{overwrite}); if(file===output) throw new Error('GIF output must not replace source media')
    const source=await probe(file,{allowedRoots,ffprobePath,timeoutMs,signal}); if(!source.video|| (source.durationSec&&start+duration>source.durationSec+0.05)) throw new RangeError('GIF range exceeds source video')
    const temporary=temporarySiblingPath(output); const filter=`fps=${rate},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`
    try { await runProcess(ffmpegPath,['-hide_banner','-nostdin','-y','-ss',String(start),'-t',String(duration),'-i',file,'-filter_complex',filter,'-loop','0',temporary],{timeoutMs,signal}); const st=await stat(temporary); if(st.size<1) throw new Error('GIF output is empty'); await publishTemporaryOutput(temporary,output,overwrite); return {...(await outputReceipt(output)),source:file,startSec:start,durationSec:duration,fps:rate,width:w,format:'gif'} }
    finally { await unlink(temporary).catch(()=>{}) }
  }

  async function convertImage(inputPath, outputPath, { allowedRoots, ffmpegPath='ffmpeg', format, quality=90, overwrite=false, timeoutMs=120000, signal }={}) {
    const formats={png:{ext:'.png',args:['-frames:v','1']},jpg:{ext:'.jpg',args:['-frames:v','1','-q:v',String(Math.round(31-(numberOption(quality,90,1,100,'quality')/100)*29))]},webp:{ext:'.webp',args:['-frames:v','1','-c:v','libwebp','-quality',String(Math.round(numberOption(quality,90,1,100,'quality')))]}}
    const selected=formats[format]; if(!selected) throw new Error('format must be png, jpg, or webp')
    const roots=await canonicalRoots(allowedRoots); const {file}=await resolveInput(inputPath,roots,IMAGE_EXT); const output=await resolveOutput(outputPath,roots,new Set([selected.ext]),{overwrite}); if(file===output) throw new Error('image conversion must not replace source image')
    const temporary=temporarySiblingPath(output)
    try { await runProcess(ffmpegPath,['-hide_banner','-nostdin','-y','-i',file,'-frames:v','1',...selected.args,temporary],{timeoutMs,signal}); const st=await stat(temporary); if(st.size<16) throw new Error('converted image output is empty'); await publishTemporaryOutput(temporary,output,overwrite); return {...(await outputReceipt(output)),source:file,format} }
    finally { await unlink(temporary).catch(()=>{}) }
  }

  async function fadeAudio(inputPath, outputPath, { allowedRoots, ffprobePath='ffprobe', ffmpegPath='ffmpeg', fadeInSec=0,fadeOutSec=0,overwrite=false,timeoutMs=30*60*1000,signal }={}) {
    const roots=await canonicalRoots(allowedRoots); const {file}=await resolveInput(inputPath,roots,new Set([...AUDIO_EXT,...VIDEO_EXT])); const output=await resolveOutput(outputPath,roots,new Set(['.wav','.flac','.mp3']),{overwrite}); if(file===output) throw new Error('fade output must not replace source media')
    const source=await probe(file,{allowedRoots,ffprobePath,timeoutMs,signal}); if(!source.audio||!source.durationSec) throw new Error('audio fade requires a measurable audio stream')
    const fi=numberOption(fadeInSec,0,0,Math.min(60,source.durationSec),'fadeInSec'), fo=numberOption(fadeOutSec,0,0,Math.min(60,source.durationSec),'fadeOutSec'); if(fi+fo>source.durationSec) throw new RangeError('fade durations exceed media duration')
    const filters=[]; if(fi>0) filters.push(`afade=t=in:st=0:d=${fi}`); if(fo>0) filters.push(`afade=t=out:st=${Math.max(0,source.durationSec-fo)}:d=${fo}`)
    if(!filters.length) throw new Error('at least one fade duration must be greater than zero')
    const ext=extname(output).toLowerCase(), codec=ext==='.wav'?['-c:a','pcm_s24le']:ext==='.flac'?['-c:a','flac']:['-c:a','libmp3lame','-q:a','2']
    const temporary=temporarySiblingPath(output)
    try { await runProcess(ffmpegPath,['-hide_banner','-nostdin','-y','-i',file,'-map','0:a:0','-vn','-af',filters.join(','),...codec,temporary],{timeoutMs,signal}); const verified=await probe(temporary,{allowedRoots,ffprobePath,timeoutMs,signal}); if(!verified.audio) throw new Error('faded output failed audio verification'); await publishTemporaryOutput(temporary,output,overwrite); return {...(await outputReceipt(output)),source:file,fadeInSec:fi,fadeOutSec:fo,media:verified} }
    finally { await unlink(temporary).catch(()=>{}) }
  }

  return Object.freeze({ probe, analyzeVideoSignal, analyzeVideoIntegrity, detectScenes, createContactSheet, extractFrame, detectSilence, normalizeAudioLoudness, transcodeVideo, createVideoProxySet, extractAudio, extractSubtitles, inspectLut, previewVideoGrade, applyVideoGrade, burnInSubtitles, scanLibrary, trimVideo, rotateVideo, cropVideo, createGif, convertImage, fadeAudio })
}
