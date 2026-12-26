import { realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

async function resolveAudioFile(inputPath, allowedRoots) {
  if (typeof inputPath !== 'string' || !inputPath.trim()) throw new TypeError('filePath is required')
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('mediaRoots must be configured before measuring local audio')
  const file = await realpath(resolve(inputPath))
  const info = await stat(file)
  if (!info.isFile() || info.size < 1) throw new Error('audio file must be a non-empty regular file')
  const roots = await Promise.all(allowedRoots.map(root => realpath(resolve(String(root)))))
  if (!roots.some(root => inside(root, file))) throw new Error('audio file is outside configured mediaRoots')
  return { file, sizeBytes: info.size }
}

function parseLoudnorm(stderr) {
  const matches = [...String(stderr).matchAll(/\{[\s\S]*?"input_i"[\s\S]*?\}/g)]
  if (!matches.length) throw new Error('FFmpeg loudnorm measurement JSON was not found')
  let parsed
  try { parsed = JSON.parse(matches.at(-1)[0]) } catch { throw new Error('FFmpeg loudnorm returned invalid measurement JSON') }
  const number = key => {
    const value = Number(parsed[key])
    return Number.isFinite(value) ? value : null
  }
  return {
    integratedLufs: number('input_i'),
    truePeakDbtp: number('input_tp'),
    loudnessRangeLu: number('input_lra'),
    thresholdLufs: number('input_thresh'),
    measuredOffsetDb: number('target_offset'),
  }
}

/** Measure loudness and true peak without modifying source media. */
export async function measureAudioQuality(filePath, {
  allowedRoots, ffmpegPath = 'ffmpeg', timeoutMs = 180000,
  targetIntegratedLufs = -16, targetTruePeakDbtp = -1.5, targetLraLu = 11,
  signal, processRunner = runProcess,
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 3600000) throw new RangeError('timeoutMs must be within [1000, 3600000]')
  if (!Number.isFinite(targetIntegratedLufs) || targetIntegratedLufs < -36 || targetIntegratedLufs > -5) throw new RangeError('targetIntegratedLufs must be within [-36, -5] LUFS')
  if (!Number.isFinite(targetTruePeakDbtp) || targetTruePeakDbtp < -9 || targetTruePeakDbtp > 0) throw new RangeError('targetTruePeakDbtp must be within [-9, 0] dBTP')
  if (!Number.isFinite(targetLraLu) || targetLraLu < 1 || targetLraLu > 20) throw new RangeError('targetLraLu must be within [1, 20] LU')
  const { file, sizeBytes } = await resolveAudioFile(filePath, allowedRoots)
  const started = Date.now()
  const result = await processRunner(ffmpegPath, [
    '-hide_banner', '-nostats', '-i', file, '-vn', '-sn', '-dn',
    '-af', `loudnorm=I=${targetIntegratedLufs}:TP=${targetTruePeakDbtp}:LRA=${targetLraLu}:print_format=json`,
    '-f', 'null', '-',
  ], { timeoutMs, signal, maxOutputBytes: 512 * 1024 })
  const measured = parseLoudnorm(result.stderr)
  const hasMeasurement = measured.integratedLufs !== null && measured.truePeakDbtp !== null
  const lufsDelta = hasMeasurement ? measured.integratedLufs - targetIntegratedLufs : null
  const peakOver = measured.truePeakDbtp !== null ? measured.truePeakDbtp - targetTruePeakDbtp : null
  const outOfTarget = hasMeasurement && (Math.abs(lufsDelta) > 1 || peakOver > 0.1)
  return {
    ok: hasMeasurement,
    status: !hasMeasurement ? 'unknown' : outOfTarget ? 'adjustment-recommended' : 'within-target-window',
    file,
    sizeBytes,
    measurement: measured,
    target: { integratedLufs: targetIntegratedLufs, truePeakDbtp: targetTruePeakDbtp, loudnessRangeLu: targetLraLu },
    deltas: { integratedLufs: lufsDelta === null ? null : Number(lufsDelta.toFixed(2)), truePeakDbtp: peakOver === null ? null : Number(peakOver.toFixed(2)) },
    recommendation: !hasMeasurement ? 'No reliable loudness measurement; review source/decoder.' : outOfTarget ? 'Review gain and dynamics; do not normalize destructively without approval.' : 'Measurement is inside the configured target window.',
    modifiedSource: false,
    durationMs: result.durationMs ?? (Date.now() - started),
    evidenceSource: 'ffmpeg-loudnorm-measure-only',
  }
}

function parseAstats(stderr) {
  const text = String(stderr)
  const overall = text.split(/\[Parsed_astats_[^\]]+\] Overall\s*/).at(-1) || ''
  const read = (label) => {
    const match = overall.match(new RegExp(`\\[Parsed_astats_[^\\]]+\\] ${label}:\\s*(-?\\d+(?:\\.\\d+)?)`, 'i'))
    return match ? Number(match[1]) : null
  }
  return {
    dcOffset: read('DC offset'),
    peakDbfs: read('Peak level dB'),
    rmsDbfs: read('RMS level dB'),
    flatFactor: read('Flat factor'),
    sampleCount: read('Number of samples'),
  }
}

function parseSilence(stderr, durationSec) {
  const events = [...String(stderr).matchAll(/silence_(start|end):\s*([0-9.]+)/g)]
  const intervals = []
  let start = null
  for (const event of events) {
    const time = Number(event[2])
    if (!Number.isFinite(time)) continue
    if (event[1] === 'start') start = time
    else if (start !== null && time >= start) {
      intervals.push({ startSec: start, endSec: time, durationSec: Number((time - start).toFixed(3)) })
      start = null
    }
  }
  if (start !== null && Number.isFinite(durationSec) && durationSec >= start) {
    intervals.push({ startSec: start, endSec: durationSec, durationSec: Number((durationSec - start).toFixed(3)), trailing: true })
  }
  return intervals
}

/** Inspect peak/RMS/DC and silence without changing the source file. */
export async function inspectAudioSafety(filePath, {
  allowedRoots, ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', timeoutMs = 180000,
  silenceThresholdDb = -60, minimumSilenceSec = 0.25, peakWarningDbfs = -1,
  dcWarning = 0.01, signal, processRunner = runProcess,
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 3600000) throw new RangeError('timeoutMs must be within [1000, 3600000]')
  if (!Number.isFinite(silenceThresholdDb) || silenceThresholdDb < -120 || silenceThresholdDb > -10) throw new RangeError('silenceThresholdDb must be within [-120, -10] dB')
  if (!Number.isFinite(minimumSilenceSec) || minimumSilenceSec < 0.05 || minimumSilenceSec > 30) throw new RangeError('minimumSilenceSec must be within [0.05, 30] seconds')
  if (!Number.isFinite(peakWarningDbfs) || peakWarningDbfs < -12 || peakWarningDbfs > 0) throw new RangeError('peakWarningDbfs must be within [-12, 0] dBFS')
  if (!Number.isFinite(dcWarning) || dcWarning < 0.0001 || dcWarning > 0.25) throw new RangeError('dcWarning must be within [0.0001, 0.25]')
  const { file, sizeBytes } = await resolveAudioFile(filePath, allowedRoots)
  const [probe, analysis] = await Promise.all([
    processRunner(ffprobePath, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], { timeoutMs, signal, maxOutputBytes: 64 * 1024 }),
    processRunner(ffmpegPath, ['-hide_banner', '-nostats', '-i', file, '-vn', '-sn', '-dn', '-af', `astats=metadata=0:reset=0,silencedetect=noise=${silenceThresholdDb}dB:d=${minimumSilenceSec}`, '-f', 'null', '-'], { timeoutMs, signal, maxOutputBytes: 512 * 1024 }),
  ])
  const durationSec = Number(String(probe.stdout).trim())
  const metrics = parseAstats(analysis.stderr)
  const silence = parseSilence(analysis.stderr, Number.isFinite(durationSec) ? durationSec : null)
  const warnings = []
  if (metrics.peakDbfs !== null && metrics.peakDbfs >= peakWarningDbfs) warnings.push({ code: 'PEAK_HEADROOM_LOW', severity: metrics.peakDbfs >= -0.1 ? 'high' : 'warning', value: metrics.peakDbfs, threshold: peakWarningDbfs })
  if (metrics.dcOffset !== null && Math.abs(metrics.dcOffset) >= dcWarning) warnings.push({ code: 'DC_OFFSET', severity: 'warning', value: metrics.dcOffset, threshold: dcWarning })
  if (silence.length) warnings.push({ code: 'SILENCE_DETECTED', severity: 'info', intervals: silence.length })
  if (metrics.peakDbfs === null || metrics.rmsDbfs === null || metrics.dcOffset === null) warnings.push({ code: 'INCOMPLETE_METRICS', severity: 'warning' })
  return {
    ok: metrics.peakDbfs !== null && metrics.rmsDbfs !== null && metrics.dcOffset !== null,
    status: warnings.some(item => item.severity === 'high') ? 'high-risk' : warnings.some(item => item.severity === 'warning') ? 'review' : 'no-warning-observed',
    file, sizeBytes, durationSec: Number.isFinite(durationSec) ? durationSec : null,
    metrics, silence, warnings,
    thresholds: { silenceThresholdDb, minimumSilenceSec, peakWarningDbfs, dcWarning },
    modifiedSource: false,
    evidenceSource: 'ffmpeg-astats-silencedetect-measure-only',
  }
}
