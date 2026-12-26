import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, stat, writeFile, rename, unlink, chmod } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'

const VERSION = 1
const ANALYSIS_RATE = 11025
const BASE_BUCKET_SAMPLES = 256
const MAX_DURATION_SEC = 1800
const MAX_CACHE_BYTES = 24 * 1024 * 1024
const within = (root, target) => { const rel = relative(root, target); return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)) }

async function resolveSource(inputPath, allowedRoots) {
  if (typeof inputPath !== 'string' || !inputPath.trim()) throw new Error('audio path is required')
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new Error('mediaRoots must be configured before waveform analysis')
  const file = await realpath(resolve(inputPath))
  const info = await stat(file, { bigint: true })
  if (!info.isFile()) throw new Error('audio path must be a regular file')
  const roots = await Promise.all(allowedRoots.map(root => realpath(resolve(String(root)))))
  if (!roots.some(root => within(root, file))) throw new Error('audio path is outside configured mediaRoots')
  return { file, info }
}

function runText(command, args, timeoutMs, signal) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = '', stderr = '', settled = false
    const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); error ? reject(error) : resolvePromise(value) }
    child.stdout.on('data', chunk => { stdout += chunk.toString('utf8'); if (Buffer.byteLength(stdout) > 1024 * 1024) { child.kill('SIGKILL'); finish(new Error('ffprobe output exceeded limit')) } })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-3000) })
    child.on('error', error => finish(new Error(`unable to start ${command}: ${error.message}`)))
    child.on('close', code => code === 0 ? finish(null, stdout) : finish(new Error(`${command} exited with code ${code}: ${stderr}`)))
    const abort = () => { child.kill('SIGKILL'); finish(signal.reason || new Error('waveform generation aborted')) }
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`${command} timed out after ${timeoutMs}ms`)) }, timeoutMs); timer.unref?.()
    if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true })
  })
}

function digestRecord(record) {
  const payload = { ...record }
  delete payload.dataDigest
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex')
}

function verifyRecord(record, cacheKey) {
  if (!record || record.version !== VERSION || record.cacheKey !== cacheKey || !Array.isArray(record.levels) || !record.metadata) return false
  if (typeof record.dataDigest !== 'string' || !/^[a-f0-9]{64}$/.test(record.dataDigest)) return false
  return digestRecord(record) === record.dataDigest
}

function makeLevels(base, channels) {
  const levels = []
  let current = base
  let level = 0
  while (current.length) {
    levels.push({ level, bucketSamples: BASE_BUCKET_SAMPLES * (4 ** level), bucketCount: current.length, channels: current })
    if (current.length <= 1) break
    const next = []
    for (let start = 0; start < current.length; start += 4) {
      const group = current.slice(start, start + 4)
      next.push(Array.from({ length: channels }, (_, channel) => {
        const rows = group.map(row => row[channel])
        const count = rows.reduce((sum, row) => sum + row.sampleCount, 0)
        const square = rows.reduce((sum, row) => sum + row.rms * row.rms * row.sampleCount, 0)
        return { min: Math.min(...rows.map(row => row.min)), max: Math.max(...rows.map(row => row.max)), rms: count ? Math.sqrt(square / count) : 0, sampleCount: count }
      }))
    }
    current = next; level++
  }
  return levels
}

async function decodeWaveform(ffmpegPath, file, channels, durationSec, timeoutMs, signal) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(ffmpegPath, ['-hide_banner','-loglevel','error','-i',file,'-t',String(durationSec),'-vn','-sn','-dn','-ac',String(channels),'-ar',String(ANALYSIS_RATE),'-f','f32le','pipe:1'], { shell: false, windowsHide: true, stdio: ['ignore','pipe','pipe'] })
    const sums = Array(channels).fill(0), mins = Array(channels).fill(1), maxs = Array(channels).fill(-1)
    const base = []; let frameInBucket = 0, totalFrames = 0, carry = Buffer.alloc(0), stderr = '', settled = false
    const flush = () => {
      if (!frameInBucket) return
      base.push(Array.from({ length: channels }, (_, channel) => ({ min: mins[channel], max: maxs[channel], rms: Math.sqrt(sums[channel] / frameInBucket), sampleCount: frameInBucket })))
      sums.fill(0); mins.fill(1); maxs.fill(-1); frameInBucket = 0
    }
    const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); error ? reject(error) : resolvePromise(value) }
    child.stdout.on('data', chunk => {
      const data = carry.length ? Buffer.concat([carry, chunk]) : chunk
      const frameBytes = channels * 4; const usable = data.length - data.length % frameBytes
      for (let offset = 0; offset < usable; offset += frameBytes) {
        for (let channel = 0; channel < channels; channel++) {
          const value = data.readFloatLE(offset + channel * 4)
          if (!Number.isFinite(value)) continue
          const sample = Math.max(-1, Math.min(1, value))
          sums[channel] += sample * sample; mins[channel] = Math.min(mins[channel], sample); maxs[channel] = Math.max(maxs[channel], sample)
        }
        frameInBucket++; totalFrames++
        if (frameInBucket >= BASE_BUCKET_SAMPLES) flush()
      }
      carry = usable < data.length ? data.subarray(usable) : Buffer.alloc(0)
    })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-3000) })
    child.on('error', error => finish(new Error(`unable to start ${ffmpegPath}: ${error.message}`)))
    child.on('close', code => { if (code !== 0) return finish(new Error(`ffmpeg waveform decode failed (${code}): ${stderr}`)); flush(); if (!totalFrames) return finish(new Error('no audio samples decoded')); finish(null, { base, totalFrames, decodedDurationSec: totalFrames / ANALYSIS_RATE }) })
    const abort = () => { child.kill('SIGKILL'); finish(signal.reason || new Error('waveform generation aborted')) }
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`ffmpeg timed out after ${timeoutMs}ms`)) }, timeoutMs); timer.unref?.()
    if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true })
  })
}

function validatePage({ level, startBucket, bucketCount }) {
  if (!Number.isInteger(level) || level < 0 || level > 16) throw new RangeError('level must be an integer within [0, 16]')
  if (!Number.isInteger(startBucket) || startBucket < 0) throw new RangeError('startBucket must be a non-negative integer')
  if (!Number.isInteger(bucketCount) || bucketCount < 1 || bucketCount > 4096) throw new RangeError('bucketCount must be an integer within [1, 4096]')
}

export function createAudioWaveformService({ dataRoot, ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', allowedRoots = [] } = {}) {
  const cacheDir = resolve(dataRoot || '.', 'audio-waveforms')
  async function ensureCache() { await mkdir(cacheDir, { recursive: true, mode: 0o700 }); await chmod(cacheDir, 0o700).catch(() => {}) }
  async function identity(inputPath) {
    const { file, info } = await resolveSource(inputPath, allowedRoots)
    const identity = { version: VERSION, file, size: String(info.size), mtimeNs: String(info.mtimeNs), ctimeNs: String(info.ctimeNs), ino: String(info.ino), dev: String(info.dev), sampleRate: ANALYSIS_RATE, baseBucketSamples: BASE_BUCKET_SAMPLES }
    const key = createHash('sha256').update(JSON.stringify(identity)).digest('hex')
    return { file, info, identity, key }
  }
  async function generate({ filePath, timeoutMs = 180000, signal } = {}) {
    if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 3600000) throw new RangeError('timeoutMs must be within [1000, 3600000]')
    const source = await identity(filePath)
    await ensureCache()
    const cachePath = resolve(cacheDir, `${source.key}.json`)
    try {
      const cached = JSON.parse(await readFile(cachePath, 'utf8'))
      const current = await identity(filePath)
      if (current.key === source.key && verifyRecord(cached, source.key)) return { ok: true, cacheHit: true, cacheKey: source.key, metadata: cached.metadata, levels: cached.levels.map(x => ({ level: x.level, bucketSamples: x.bucketSamples, bucketCount: x.bucketCount })), sourceUnchanged: true, integrity: 'sha256-verified' }
    } catch (error) { if (error.code !== 'ENOENT') await unlink(cachePath).catch(() => {}) }
    const probeText = await runText(ffprobePath, ['-v','error','-show_entries','format=duration:stream=codec_type,channels,sample_rate','-of','json',source.file], Math.min(timeoutMs, 30000), signal)
    let probe; try { probe = JSON.parse(probeText) } catch { throw new Error('ffprobe returned invalid audio metadata JSON') }
    const durationSec = Number(probe.format?.duration)
    const audio = (probe.streams || []).find(row => row.codec_type === 'audio')
    const channels = Number(audio?.channels)
    if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > MAX_DURATION_SEC) throw new RangeError(`audio duration must be within (0, ${MAX_DURATION_SEC}] seconds`)
    if (!Number.isInteger(channels) || channels < 1 || channels > 2) throw new RangeError('waveform analysis supports mono or stereo audio only')
    const decoded = await decodeWaveform(ffmpegPath, source.file, channels, durationSec, timeoutMs, signal)
    const levels = makeLevels(decoded.base, channels)
    const current = await identity(filePath)
    if (current.key !== source.key) throw new Error('audio source changed during waveform generation; retry to avoid caching inconsistent samples')
    const record = { version: VERSION, cacheKey: source.key, createdAt: new Date().toISOString(), identity: source.identity, metadata: { durationSec, decodedDurationSec: Number(decoded.decodedDurationSec.toFixed(5)), sourceSampleRate: Number(audio.sample_rate) || null, analysisSampleRate: ANALYSIS_RATE, channels, totalFrames: decoded.totalFrames, bucketSamples: BASE_BUCKET_SAMPLES }, levels }
    record.dataDigest = digestRecord(record)
    const body = JSON.stringify(record)
    if (Buffer.byteLength(body) > MAX_CACHE_BYTES) throw new RangeError(`waveform cache exceeds ${MAX_CACHE_BYTES} bytes`)
    const temp = `${cachePath}.tmp-${process.pid}-${randomUUID()}`
    try { await writeFile(temp, body, { flag: 'wx', mode: 0o600 }); await chmod(temp, 0o600).catch(() => {}); await rename(temp, cachePath); await chmod(cachePath, 0o600).catch(() => {}) } catch (error) { await unlink(temp).catch(() => {}); throw error }
    return { ok: true, cacheHit: false, cacheKey: source.key, metadata: record.metadata, levels: levels.map(x => ({ level: x.level, bucketSamples: x.bucketSamples, bucketCount: x.bucketCount })), sourceUnchanged: true, integrity: 'sha256-sealed' }
  }
  async function read({ filePath, level = 0, startBucket = 0, bucketCount = 1024 } = {}) {
    validatePage({ level, startBucket, bucketCount })
    const source = await identity(filePath); await ensureCache()
    const cachePath = resolve(cacheDir, `${source.key}.json`)
    let record
    try { record = JSON.parse(await readFile(cachePath, 'utf8')) } catch (error) { if (error.code === 'ENOENT') throw new Error('waveform cache not found; call creative_audio_waveform_generate first'); throw new Error('waveform cache is corrupt; regenerate it') }
    if (!verifyRecord(record, source.key)) throw new Error('waveform cache integrity check failed; regenerate it')
    const selected = record.levels[level]
    if (!selected) throw new RangeError(`waveform level ${level} is unavailable`)
    const data = selected.channels.slice(startBucket, startBucket + bucketCount)
    return { ok: true, cacheKey: source.key, level, bucketSamples: selected.bucketSamples, bucketOffset: startBucket, totalBuckets: selected.bucketCount, returnedBuckets: data.length, nextOffset: startBucket + data.length < selected.bucketCount ? startBucket + data.length : null, channels: data, metadata: record.metadata }
  }
  return { generate, read }
}
