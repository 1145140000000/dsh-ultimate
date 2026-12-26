import { spawn } from 'node:child_process'
import { realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { buildBeatGrid } from './audio-analysis.js'
import { _recordAudioAnalyzerEvidence } from './internal/evidence-seal.js'

const SAMPLE_RATE = 11025
const WINDOW_SAMPLES = 512
const FEATURE_GROUP_WINDOWS = Math.round(SAMPLE_RATE / WINDOW_SAMPLES)
const FFT_SIZE = 256
const MAX_DURATION_SEC = 1800
const within = (root, target) => {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

async function allowedAudioFile(inputPath, allowedRoots) {
  if (typeof inputPath !== 'string' || !inputPath.trim()) throw new Error('audio path is required')
  if (!Array.isArray(allowedRoots) || allowedRoots.length === 0) throw new Error('mediaRoots must be configured before analyzing local audio')
  const file = await realpath(resolve(inputPath))
  const info = await stat(file)
  if (!info.isFile()) throw new Error('audio path must be a regular file')
  const roots = await Promise.all(allowedRoots.map(root => realpath(resolve(String(root)))))
  if (!roots.some(root => within(root, file))) throw new Error('audio path is outside configured mediaRoots')
  return { file, sizeBytes: info.size }
}

function runText(command, args, { timeoutMs, signal, maxBytes = 1024 * 1024 }) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = '', stderr = '', settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      error ? reject(error) : resolvePromise(value)
    }
    const collect = (current, chunk) => {
      const next = current + chunk.toString('utf8')
      if (Buffer.byteLength(next) > maxBytes) {
        child.kill('SIGKILL')
        finish(new Error(`${command} output exceeded ${maxBytes} bytes`))
        return current
      }
      return next
    }
    child.stdout.on('data', chunk => { stdout = collect(stdout, chunk) })
    child.stderr.on('data', chunk => { stderr = collect(stderr, chunk) })
    child.on('error', error => finish(new Error(`unable to start ${command}: ${error.message}`)))
    child.on('close', code => code === 0 ? finish(null, { stdout, stderr }) : finish(new Error(`${command} exited with code ${code}: ${stderr.slice(-1500)}`)))
    const onAbort = () => { child.kill('SIGKILL'); finish(signal.reason || new Error('audio analysis aborted')) }
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`${command} timed out after ${timeoutMs}ms`)) }, timeoutMs)
    timer.unref?.()
    if (signal?.aborted) onAbort()
    else signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function spectralMetrics(samples, previousSpectrum) {
  const real = new Float64Array(FFT_SIZE)
  const imag = new Float64Array(FFT_SIZE)
  for (let i = 0; i < FFT_SIZE; i++) {
    const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1))
    real[i] = samples[i * 2] * hann
  }
  for (let i = 1, j = 0; i < FFT_SIZE; i++) {
    let bit = FFT_SIZE >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [real[i], real[j]] = [real[j], real[i]]; [imag[i], imag[j]] = [imag[j], imag[i]] }
  }
  for (let length = 2; length <= FFT_SIZE; length <<= 1) {
    const half = length >> 1
    const angle = -2 * Math.PI / length
    for (let start = 0; start < FFT_SIZE; start += length) {
      for (let j = 0; j < half; j++) {
        const wr = Math.cos(angle * j), wi = Math.sin(angle * j)
        const even = start + j, odd = even + half
        const tr = wr * real[odd] - wi * imag[odd]
        const ti = wr * imag[odd] + wi * real[odd]
        real[odd] = real[even] - tr; imag[odd] = imag[even] - ti
        real[even] += tr; imag[even] += ti
      }
    }
  }
  const magnitudes = new Float32Array(FFT_SIZE / 2)
  const binHz = (SAMPLE_RATE / 2) / (FFT_SIZE / 2)
  let totalPower = 0, lowPower = 0, midPower = 0, highPower = 0, weightedHz = 0, flux = 0
  for (let bin = 1; bin < magnitudes.length; bin++) {
    const magnitude = Math.hypot(real[bin], imag[bin])
    magnitudes[bin] = magnitude
    const power = magnitude * magnitude
    const hz = bin * binHz
    totalPower += power
    weightedHz += hz * power
    if (hz >= 40 && hz < 250) lowPower += power
    else if (hz >= 250 && hz < 2000) midPower += power
    else if (hz >= 2000 && hz <= 5000) highPower += power
    if (previousSpectrum) flux += Math.max(0, magnitude - previousSpectrum[bin])
  }
  const norm = totalPower > 0 ? totalPower : 1
  return {
    low: lowPower / norm,
    mid: midPower / norm,
    high: highPower / norm,
    centroid: totalPower > 0 ? weightedHz / totalPower / (SAMPLE_RATE / 2) : 0,
    flux: previousSpectrum ? flux / Math.max(1e-9, magnitudes.reduce((sum, value) => sum + value, 0)) : 0,
    spectrum: magnitudes,
  }
}

function percentile(values, fraction) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))]
}

function normalizeFeatureRows(rows) {
  const keys = ['rms', 'low', 'mid', 'high', 'centroid', 'flux']
  const scales = Object.fromEntries(keys.map(key => [key, Math.max(1e-9, percentile(rows.map(row => row[key]), 0.95))]))
  return rows.map(row => ({
    ...row,
    rmsNorm: Math.min(1, row.rms / scales.rms),
    lowNorm: Math.min(1, row.low / scales.low),
    midNorm: Math.min(1, row.mid / scales.mid),
    highNorm: Math.min(1, row.high / scales.high),
    brightnessNorm: Math.min(1, row.centroid / Math.max(0.05, scales.centroid)),
    fluxNorm: Math.min(1, row.flux / scales.flux),
  }))
}

function detectStructuralCandidates(rows, durationSec) {
  if (rows.length < 12) return []
  const vectorKeys = ['rmsNorm', 'lowNorm', 'midNorm', 'highNorm', 'brightnessNorm']
  const meanVector = range => {
    const values = Object.fromEntries(vectorKeys.map(key => [key, 0]))
    let count = 0
    for (let i = Math.max(0, range[0]); i < Math.min(rows.length, range[1]); i++) {
      for (const key of vectorKeys) values[key] += rows[i][key]
      count++
    }
    if (!count) return vectorKeys.map(() => 0)
    return vectorKeys.map(key => values[key] / count)
  }
  const candidates = []
  const radius = 3
  for (let index = radius; index < rows.length - radius; index++) {
    const before = meanVector([index - radius, index])
    const after = meanVector([index, index + radius])
    let square = 0
    for (let i = 0; i < before.length; i++) square += (before[i] - after[i]) ** 2
    const novelty = Math.sqrt(square / before.length)
    if (novelty >= 0.22) candidates.push({ timeSec: Number(rows[index].timeSec.toFixed(3)), novelty: Number(novelty.toFixed(4)), type: 'unknown', evidence: 'rms-and-spectral-distribution-change', semanticClassification: 'not-inferred' })
  }
  candidates.sort((a, b) => b.novelty - a.novelty || a.timeSec - b.timeSec)
  const selected = []
  for (const candidate of candidates) {
    if (selected.every(item => Math.abs(item.timeSec - candidate.timeSec) >= 8)) selected.push(candidate)
    if (selected.length >= 32) break
  }
  return selected.sort((a, b) => a.timeSec - b.timeSec).filter(item => item.timeSec > 0 && item.timeSec < durationSec)
}

async function decodeFeatures(command, file, { durationSec, timeoutMs, signal }) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, ['-hide_banner', '-loglevel', 'error', '-i', file, '-t', String(durationSec), '-vn', '-sn', '-dn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', 'pipe:1'], { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    const envelope = [], onsetEnvelope = [], waveformWindows = [], featureRows = []
    const window = new Float32Array(WINDOW_SAMPLES)
    let stderr = '', carry = Buffer.alloc(0), sampleCount = 0, windowCount = 0, windowSum = 0, windowPeak = 0, windowMin = 1, windowMax = -1
    let previousSpectrum = null, groupCount = 0, group = { rms: 0, peak: 0, low: 0, mid: 0, high: 0, centroid: 0, flux: 0 }
    let totalEnergy = 0, settled = false
    const flushWindow = () => {
      if (!windowCount) return
      const rms = Math.sqrt(windowSum / windowCount)
      if (windowCount < WINDOW_SAMPLES) window.fill(0, windowCount)
      const spectrum = spectralMetrics(window, previousSpectrum)
      previousSpectrum = spectrum.spectrum
      envelope.push(rms)
      onsetEnvelope.push(spectrum.flux)
      waveformWindows.push({ min: windowMin, max: windowMax, rms })
      group.rms += rms; group.peak = Math.max(group.peak, windowPeak)
      group.low += spectrum.low; group.mid += spectrum.mid; group.high += spectrum.high
      group.centroid += spectrum.centroid; group.flux += spectrum.flux
      groupCount++; totalEnergy += windowSum
      if (groupCount >= FEATURE_GROUP_WINDOWS) {
        const divisor = groupCount
        featureRows.push({ timeSec: (envelope.length - groupCount / 2) * WINDOW_SAMPLES / SAMPLE_RATE, rms: group.rms / divisor, peak: group.peak, low: group.low / divisor, mid: group.mid / divisor, high: group.high / divisor, centroid: group.centroid / divisor, flux: group.flux / divisor })
        groupCount = 0; group = { rms: 0, peak: 0, low: 0, mid: 0, high: 0, centroid: 0, flux: 0 }
      }
      windowCount = 0; windowSum = 0; windowPeak = 0; windowMin = 1; windowMax = -1
    }
    const finish = (error, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      error ? reject(error) : resolvePromise(value)
    }
    const onSamples = chunk => {
      const data = carry.length ? Buffer.concat([carry, chunk]) : chunk
      const usable = data.length - (data.length % 4)
      for (let offset = 0; offset < usable; offset += 4) {
        const sample = data.readFloatLE(offset)
        if (!Number.isFinite(sample)) continue
        window[windowCount] = sample
        windowSum += sample * sample
        windowPeak = Math.max(windowPeak, Math.abs(sample))
        windowMin = Math.min(windowMin, sample)
        windowMax = Math.max(windowMax, sample)
        windowCount++; sampleCount++
        if (windowCount === WINDOW_SAMPLES) flushWindow()
      }
      carry = usable < data.length ? Buffer.from(data.subarray(usable)) : Buffer.alloc(0)
      if (envelope.length > Math.ceil(MAX_DURATION_SEC * SAMPLE_RATE / WINDOW_SAMPLES) + 2) {
        child.kill('SIGKILL')
        finish(new Error('decoded audio exceeded the analysis duration bound'))
      }
    }
    child.stdout.on('data', onSamples)
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-3000) })
    child.on('error', error => finish(new Error(`unable to start ${command}: ${error.message}`)))
    child.on('close', code => {
      if (windowCount) flushWindow()
      if (groupCount) {
        const divisor = groupCount
        featureRows.push({ timeSec: (envelope.length - groupCount / 2) * WINDOW_SAMPLES / SAMPLE_RATE, rms: group.rms / divisor, peak: group.peak, low: group.low / divisor, mid: group.mid / divisor, high: group.high / divisor, centroid: group.centroid / divisor, flux: group.flux / divisor })
      }
      if (code !== 0) return finish(new Error(`${command} audio decode failed (${code}): ${stderr.slice(-1500)}`))
      const normalizedFeatures = normalizeFeatureRows(featureRows)
      const decodedDurationSec = sampleCount / SAMPLE_RATE
      finish(null, { envelope, onsetEnvelope, waveformWindows, audioFeatures: normalizedFeatures, samples: sampleCount, decodedDurationSec, meanRms: decodedDurationSec > 0 ? Math.sqrt(totalEnergy / sampleCount) : 0 })
    })
    const onAbort = () => { child.kill('SIGKILL'); finish(signal.reason || new Error('audio analysis aborted')) }
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error(`audio decode timed out after ${timeoutMs}ms`)) }, timeoutMs)
    timer.unref?.()
    if (signal?.aborted) onAbort()
    else signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function estimateTempo(onsetEnvelope, durationSec) {
  const frameSec = WINDOW_SAMPLES / SAMPLE_RATE
  if (durationSec < 6 || onsetEnvelope.length < 80) return { ok: false, status: 'unknown', reason: 'at least 6 seconds of decoded audio are required for tempo estimation' }
  const maxOnset = onsetEnvelope.reduce((max, value) => Math.max(max, value), 0)
  // Keep every real transient: relative thresholds can drop alternating weak
  // beats in swung/high-tempo patterns and create half/double-time errors.
  // Silence remains safe because a candidate must be strictly above zero.
  const peakThreshold = 0
  const onsetPeaks = []
  const minSeparationSec = 0.12
  for (let i = 1; i < onsetEnvelope.length - 1; i++) {
    if (onsetEnvelope[i] <= 1e-9 || onsetEnvelope[i] < peakThreshold || onsetEnvelope[i] < onsetEnvelope[i - 1] || onsetEnvelope[i] <= onsetEnvelope[i + 1]) continue
    const timeSec = i * frameSec
    const peak = { timeSec, strength: onsetEnvelope[i] }
    if (!onsetPeaks.length || timeSec - onsetPeaks.at(-1).timeSec >= minSeparationSec) onsetPeaks.push(peak)
    else if (peak.strength > onsetPeaks.at(-1).strength) onsetPeaks[onsetPeaks.length - 1] = peak
  }
  const intervals = onsetPeaks.slice(1).map((item, index) => item.timeSec - onsetPeaks[index].timeSec)
  const sortedIntervals = [...intervals].sort((a, b) => a - b)
  const medianInterval = sortedIntervals.length
    ? (sortedIntervals.length % 2 ? sortedIntervals[(sortedIntervals.length - 1) / 2] : (sortedIntervals[sortedIntervals.length / 2 - 1] + sortedIntervals[sortedIntervals.length / 2]) / 2)
    : NaN

  const flux = onsetEnvelope.slice()
  const mean = flux.reduce((a, b) => a + b, 0) / flux.length
  for (let i = 0; i < flux.length; i++) flux[i] -= mean
  const totalEnergy = flux.reduce((sum, value) => sum + value * value, 0)
  const minLag = Math.max(1, Math.floor(60 / 240 / frameSec))
  const maxLag = Math.ceil(60 / 30 / frameSec)
  let globalBest = { lag: 0, score: -Infinity }
  const scores = []
  for (let lag = minLag; lag <= maxLag && lag < flux.length / 2; lag++) {
    let dot = 0
    for (let i = lag; i < flux.length; i++) dot += flux[i] * flux[i - lag]
    const score = totalEnergy > 0 ? dot / totalEnergy : 0
    scores.push({ lag, score })
    if (score > globalBest.score) globalBest = { lag, score }
  }
  const localPeaks = []
  for (let index = 1; index < scores.length - 1; index++) {
    const item = scores[index]
    if (item.score >= 0.12 && item.score >= scores[index - 1].score && item.score >= scores[index + 1].score) localPeaks.push(item)
  }
  const byLag = new Map(scores.map(item => [item.lag, item.score]))

  let bpm, offsetSec, confidence, selectedLag, tempoMethod, phaseConfidence
  const intervalBand = Number.isFinite(medianInterval) && medianInterval > 0
    ? intervals.filter(value => value >= medianInterval * 0.45 && value <= medianInterval * 1.55)
    : []
  const robustInterval = intervalBand.length
    ? intervalBand.reduce((sum, value) => sum + value, 0) / intervalBand.length
    : medianInterval
  const onsetBpm = Number.isFinite(robustInterval) && robustInterval > 0 ? 60 / robustInterval : NaN
  if (onsetPeaks.length >= 8 && Number.isFinite(onsetBpm) && onsetBpm >= 30 && onsetBpm <= 240) {
    // A median alone quantizes alternating onset positions to one side of a
    // coarse analysis window (notably around 200 BPM). Average the bounded
    // neighborhood around the median; exclude only gross gaps/spurious hits.
    bpm = onsetBpm
    const variance = intervalBand.reduce((sum, value) => sum + (value - robustInterval) ** 2, 0) / Math.max(1, intervalBand.length)
    const jitter = Math.sqrt(variance) / robustInterval
    confidence = Math.max(0, Math.min(0.99, 1 - jitter * 4))
    const remainder = onsetPeaks[0].timeSec % robustInterval
    offsetSec = remainder > robustInterval * 0.82 ? 0 : remainder
    selectedLag = Math.round(robustInterval / frameSec)
    tempoMethod = 'spectral-flux-inter-onset-interval-robust-mean'
    phaseConfidence = Number(Math.max(0, Math.min(1, 1 - jitter * 3)).toFixed(4))
  } else if (globalBest.lag && globalBest.score >= 0.12) {
    const leftScore = byLag.get(globalBest.lag - 1), rightScore = byLag.get(globalBest.lag + 1)
    let fractionalLag = globalBest.lag
    if (Number.isFinite(leftScore) && Number.isFinite(rightScore)) {
      const denominator = leftScore - 2 * globalBest.score + rightScore
      if (Math.abs(denominator) > 1e-9) fractionalLag += Math.max(-0.5, Math.min(0.5, 0.5 * (leftScore - rightScore) / denominator))
    }
    bpm = 60 / (fractionalLag * frameSec)
    selectedLag = globalBest.lag
    confidence = Math.max(0, globalBest.score)
    offsetSec = 0
    tempoMethod = 'spectral-flux-autocorrelation-fallback'
    phaseConfidence = 0
  } else {
    return { ok: false, status: 'unknown', reason: 'no sufficiently confident periodic onset pattern was detected', confidence: Number(Math.max(0, globalBest.score || 0).toFixed(4)), onsetCount: onsetPeaks.length }
  }

  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 240) return { ok: false, status: 'unknown', reason: 'estimated tempo falls outside the supported 30–240 BPM range', confidence: Number(confidence.toFixed(4)), onsetCount: onsetPeaks.length }
  const alternatives = [...localPeaks].sort((a, b) => b.score - a.score).slice(0, 8).map(x => ({ bpm: Number((60 / (x.lag * frameSec)).toFixed(2)), confidence: Number(x.score.toFixed(4)) }))
  const halfDouble = alternatives.some(x => Math.abs(x.bpm - bpm / 2) < 3 || Math.abs(x.bpm - bpm * 2) < 3)
  const beatSec = 60 / bpm
  return {
    ok: true, status: 'estimated', bpm: Number(bpm.toFixed(3)), offsetSec: Number(offsetSec.toFixed(4)),
    beatSec: Number(beatSec.toFixed(6)), confidence: Number(confidence.toFixed(4)),
    source: `ffmpeg-mono-pcm-${tempoMethod}`, frameSec: Number(frameSec.toFixed(6)), searchRangeBpm: [30, 240],
    phaseConfidence, onsetCount: onsetPeaks.length,
    metricalAmbiguity: halfDouble ? 'possible-half-double-time' : 'not-detected', alternatives,
    onsetDiagnostics: {
      method: 'spectral-flux-local-peaks', threshold: Number(peakThreshold.toFixed(5)), peakCount: onsetPeaks.length,
      samplePeaks: onsetPeaks.slice(0, 12).map(x => ({ timeSec: Number(x.timeSec.toFixed(4)), strength: Number(x.strength.toFixed(4)) })),
      intervalSample: intervals.slice(0, 12).map(x => Number(x.toFixed(4))), medianIntervalSec: Number(medianInterval.toFixed(5) || 0),
    },
  }
}

/**
 * Decode bounded mono PCM with FFmpeg. Tempo comes from robust spectral-flux inter-onset intervals with autocorrelation fallback;
 * low/mid/high energy and structural candidates are descriptive evidence only.
 * Semantic music sections (verse/chorus/drop/etc.) are intentionally never guessed.
 */
export async function analyzeAudio(inputPath, {
  allowedRoots, ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', timeoutMs = 120000,
  maxDurationSec = MAX_DURATION_SEC, waveformPoints = 2000, signal,
} = {}) {
  if (!Number.isFinite(maxDurationSec) || maxDurationSec < 6 || maxDurationSec > MAX_DURATION_SEC) throw new RangeError(`maxDurationSec must be within [6, ${MAX_DURATION_SEC}]`)
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 3600000) throw new RangeError('timeoutMs must be within [1000, 3600000]')
  if (!Number.isInteger(waveformPoints) || waveformPoints < 32 || waveformPoints > 10000) throw new RangeError('waveformPoints must be an integer within [32, 10000]')
  const { file, sizeBytes } = await allowedAudioFile(inputPath, allowedRoots)
  const probe = await runText(ffprobePath, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,sample_rate,channels', '-of', 'json', file], { timeoutMs: Math.min(timeoutMs, 30000), signal })
  let metadata
  try { metadata = JSON.parse(probe.stdout) } catch { throw new Error('ffprobe returned invalid audio metadata JSON') }
  const durationSec = Number(metadata.format?.duration)
  if (!Number.isFinite(durationSec) || durationSec <= 0) throw new Error('audio duration is unavailable or invalid')
  if (durationSec > maxDurationSec) throw new RangeError(`audio duration ${durationSec.toFixed(2)}s exceeds configured limit ${maxDurationSec}s`)
  const audioStream = (metadata.streams || []).find(x => x.codec_type === 'audio')
  if (!audioStream) throw new Error('media file has no audio stream')
  const decoded = await decodeFeatures(ffmpegPath, file, { durationSec: maxDurationSec, timeoutMs, signal })
  const tempo = estimateTempo(decoded.onsetEnvelope, decoded.decodedDurationSec)
  let contentHash = ''
  try {
    const { createHash } = await import('node:crypto')
    const { readFile } = await import('node:fs/promises')
    const rawBytes = await readFile(file)
    contentHash = createHash('sha256').update(rawBytes).digest('hex')
  } catch {
    contentHash = `${sizeBytes}:${Number(durationSec).toFixed(4)}`
  }
  const analyzeEvidence = tempo.ok ? (() => {
    const evSource = tempo.source || 'audio-analyzer'
    const evidenceToken = _recordAudioAnalyzerEvidence({ bpm: tempo.bpm, source: evSource, durationSec, contentHash })
    tempo.contentHash = contentHash
    tempo.evidenceToken = evidenceToken
    return {
      bpm: tempo.bpm,
      source: evSource,
      durationSec,
      contentHash,
      evidenceToken,
    }
  })() : null
  const beatGrid = tempo.ok ? buildBeatGrid({ bpm: tempo.bpm, durationSec: decoded.decodedDurationSec, offsetSec: tempo.offsetSec, confidence: tempo.confidence, source: tempo.source, analyzeEvidence }) : { ok: false, status: 'unknown', reason: tempo.reason }
  const audioFeatures = decoded.audioFeatures
  const structuralCandidates = detectStructuralCandidates(audioFeatures, decoded.decodedDurationSec)
  const bucketSize = Math.max(1, Math.ceil(decoded.waveformWindows.length / waveformPoints))
  const waveform = []
  for (let start = 0; start < decoded.waveformWindows.length; start += bucketSize) {
    const bucket = decoded.waveformWindows.slice(start, start + bucketSize)
    waveform.push({ timeSec: Number((((start + bucket.length / 2) * WINDOW_SAMPLES) / SAMPLE_RATE).toFixed(4)), min: Number(Math.min(...bucket.map(x => x.min)).toFixed(5)), max: Number(Math.max(...bucket.map(x => x.max)).toFixed(5)), rms: Number(Math.sqrt(bucket.reduce((sum, x) => sum + x.rms * x.rms, 0) / bucket.length).toFixed(5)) })
  }
  let peakRms = 0
  for (const value of decoded.envelope) if (value > peakRms) peakRms = value
  return {
    file,
    metadata: { sizeBytes, durationSec, codec: audioStream.codec_name || null, sampleRate: Number(audioStream.sample_rate) || null, channels: Number(audioStream.channels) || null },
    analysis: {
      method: 'mono PCM RMS + 256-bin FFT spectral features + spectral-flux autocorrelation', sampleRate: SAMPLE_RATE,
      windowSamples: WINDOW_SAMPLES, featureGroupWindows: FEATURE_GROUP_WINDOWS, waveformWindowSamples: WINDOW_SAMPLES,
      decodedDurationSec: Number(decoded.decodedDurationSec.toFixed(4)), envelopeFrames: decoded.envelope.length,
      meanRms: Number(decoded.meanRms.toFixed(6)), peakRms: Number(peakRms.toFixed(6)),
      waveform: { method: 'ffmpeg-decoded-mono-pcm-min-max-rms', points: waveform, pointCount: waveform.length, requestedMaxPoints: waveformPoints },
      tempo, audioFeatures,
      structuralCandidates,
      sectionClassification: 'unknown; semantic labels require reviewed evidence',
    },
    analyzeEvidence,
    beatGrid,
    limitations: [
      'Tempo is an estimate from spectral-flux autocorrelation, not a perceptual beat tracker',
      'Half-time/double-time ambiguity may remain; inspect alternatives and metricalAmbiguity',
      'Structural candidates indicate measurable feature changes, not verified musical section boundaries',
      'Verse/chorus/drop/outro labels are never inferred automatically',
      'The four-beat bar grouping is a display convention, not measured meter',
    ],
  }
}
