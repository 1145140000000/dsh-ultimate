import { spawn } from 'node:child_process'
import { realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'

const MAX_OUTPUT = 8 * 1024 * 1024

function within(root, target) {
  const rel = relative(root, target)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

async function resolveAllowedFile(inputPath, allowedRoots) {
  if (typeof inputPath !== 'string' || !inputPath.trim()) throw new Error('media path is required')
  if (!Array.isArray(allowedRoots) || allowedRoots.length === 0) throw new Error('mediaRoots must be configured before inspecting local files')
  const target = await realpath(resolve(inputPath))
  const info = await stat(target)
  if (!info.isFile()) throw new Error('media path must be a regular file')
  const roots = await Promise.all(allowedRoots.map(root => realpath(resolve(String(root)))))
  if (!roots.some(root => within(root, target))) throw new Error('media path is outside configured mediaRoots')
  return target
}

function run(command, args, { timeoutMs = 60000, signal, maxOutput = MAX_OUTPUT } = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = Buffer.alloc(0)
    let stderr = Buffer.alloc(0)
    let settled = false
    let timer = null
    const finish = (error, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      if (error) reject(error)
      else resolvePromise(value)
    }
    const append = (current, chunk) => {
      const next = Buffer.concat([current, chunk])
      if (next.length > maxOutput) {
        child.kill('SIGKILL')
        finish(new Error(`media tool output exceeded ${maxOutput} bytes`))
        return current
      }
      return next
    }
    child.stdout.on('data', chunk => { stdout = append(stdout, chunk) })
    child.stderr.on('data', chunk => { stderr = append(stderr, chunk) })
    child.on('error', error => finish(new Error(`unable to start ${command}: ${error.message}`)))
    child.on('close', code => {
      if (code !== 0) return finish(new Error(`${command} exited with code ${code}: ${stderr.toString('utf8').slice(-2000)}`))
      finish(null, { stdout: stdout.toString('utf8'), stderr: stderr.toString('utf8') })
    })
    const onAbort = () => { child.kill('SIGKILL'); finish(signal.reason || new Error('media inspection aborted')) }
    timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`${command} timed out after ${timeoutMs}ms`)) }, timeoutMs)
    timer.unref?.()
    if (signal?.aborted) return onAbort()
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function rational(value) {
  if (typeof value !== 'string') return null
  const [n, d] = value.split('/').map(Number)
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null
  return n / d
}

function parseDurations(log, key) {
  const values = []
  const re = new RegExp(`${key}\\s*[:=]\\s*(-?\\d+(?:\\.\\d+)?)`, 'g')
  for (const match of log.matchAll(re)) {
    const value = Number(match[1])
    if (Number.isFinite(value) && value > 0) values.push(value)
  }
  return values
}

/** Probe a local media file and collect real FFmpeg black/freeze evidence. */
export async function inspectMedia(inputPath, {
  allowedRoots,
  ffprobePath = 'ffprobe',
  ffmpegPath = 'ffmpeg',
  timeoutMs = 60000,
  signal,
} = {}) {
  const file = await resolveAllowedFile(inputPath, allowedRoots)
  const probe = await run(ffprobePath, ['-v', 'error', '-show_streams', '-show_format', '-count_frames', '-of', 'json', file], { timeoutMs, signal })
  let parsed
  try { parsed = JSON.parse(probe.stdout) } catch { throw new Error('ffprobe returned invalid JSON') }
  const streams = Array.isArray(parsed.streams) ? parsed.streams : []
  const video = streams.find(stream => stream.codec_type === 'video') || null
  const audio = streams.find(stream => stream.codec_type === 'audio') || null
  if (!video) throw new Error('media file has no video stream')
  const durationSec = Number(parsed.format?.duration ?? video.duration)
  const fps = rational(video.avg_frame_rate) || rational(video.r_frame_rate)
  const frameCount = Number(video.nb_read_frames ?? video.nb_frames)
  const detection = await run(ffmpegPath, [
    '-hide_banner', '-nostats', '-i', file,
    '-vf', 'blackdetect=d=0.1:pix_th=0.10,freezedetect=n=-50dB:d=1',
    '-an', '-f', 'null', '-',
  ], { timeoutMs, signal })
  const log = detection.stderr
  const blackDurations = parseDurations(log, 'black_duration')
  const freezeDurations = parseDurations(log, 'freeze_duration')
  const blackDurationSec = blackDurations.reduce((sum, value) => sum + value, 0)
  const freezeDurationSec = freezeDurations.reduce((sum, value) => sum + value, 0)
  const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : null
  const evidence = {
    ...(Number.isFinite(frameCount) && frameCount > 0 ? { frameCount } : {}),
    width: Number(video.width) || null,
    height: Number(video.height) || null,
    ...(fps ? { fps } : {}),
    ...(safeDuration ? { durationSec: safeDuration } : {}),
    ...(safeDuration ? { blackFrameRatio: Math.min(1, blackDurationSec / safeDuration), freezeFrameRatio: Math.min(1, freezeDurationSec / safeDuration) } : {}),
    evidenceSource: 'ffprobe+ffmpeg',
  }
  return {
    file,
    metadata: {
      format: parsed.format?.format_name || null,
      sizeBytes: Number(parsed.format?.size) || null,
      durationSec: safeDuration,
      video: { codec: video.codec_name || null, width: Number(video.width) || null, height: Number(video.height) || null, fps, frameCount: Number.isFinite(frameCount) ? frameCount : null },
      audio: audio ? { codec: audio.codec_name || null, sampleRate: Number(audio.sample_rate) || null, channels: Number(audio.channels) || null, durationSec: Number(audio.duration) || safeDuration } : null,
    },
    evidence,
    detection: { blackDurationSec, freezeDurationSec, blackIntervals: blackDurations.length, freezeIntervals: freezeDurations.length },
    limitations: ['未检测字幕 OCR/碰撞', '未计算平均亮度和场景数', '不包含语义审美评审'],
  }
}
