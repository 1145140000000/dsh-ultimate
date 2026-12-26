/**
 * Post-Encode Audio Mastering QA (`audio-mastering-qa.js`).
 *
 * Measures real True Peak (dBTP), Integrated Loudness (LUFS), and LRA
 * on encoded `.aac` / `.mp3` / `.mp4` / `.wav` outputs via FFmpeg `ebur128=peak=true`,
 * rather than assuming WAV sample-peak clamping guarantees post-encode True Peak.
 */

import { runProcess } from './process-supervisor.js'

export function parseEbur128Summary(stderrText) {
  const text = String(stderrText || '')
  const iMatch = text.match(/Integrated loudness:\s*[\r\n]+\s*I:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*LUFS/)
  const lraMatch = text.match(/Loudness range:\s*[\r\n]+\s*LRA:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*LU/)
  const tpMatch = text.match(/True peak:\s*[\r\n]+\s*Peak:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*dBFS/)
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : null,
    loudnessRangeLu: lraMatch ? Number(lraMatch[1]) : null,
    truePeakDbtp: tpMatch ? Number(tpMatch[1]) : null,
  }
}

export async function measureEncodedAudioMastering({
  audioPath,
  ffmpegPath = process.env.DSH_FFMPEG_PATH || 'ffmpeg',
  maxTruePeakDbtp = -1.0,
  targetLufs = -14.0,
  lufsTolerance = 4.0,
  processRunner = runProcess,
} = {}) {
  if (!audioPath) throw new TypeError('audioPath is required')
  const res = await processRunner(
    ffmpegPath,
    ['-hide_banner', '-nostats', '-i', String(audioPath), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
    { timeoutMs: 30000 },
  )
  const metrics = parseEbur128Summary(`${res.stdout || ''}\n${res.stderr || ''}`)
  const issues = []
  if (metrics.truePeakDbtp === null) {
    issues.push('missing-true-peak-measurement')
  } else if (metrics.truePeakDbtp > maxTruePeakDbtp) {
    issues.push(`true-peak-exceeded (${metrics.truePeakDbtp} dBTP > ${maxTruePeakDbtp} dBTP)`)
  }
  if (metrics.integratedLufs === null) {
    issues.push('missing-integrated-lufs')
  } else if (Math.abs(metrics.integratedLufs - targetLufs) > lufsTolerance) {
    issues.push(`loudness-out-of-range (${metrics.integratedLufs} LUFS vs ${targetLufs}±${lufsTolerance})`)
  }

  return {
    ok: true,
    audioPath,
    ...metrics,
    thresholds: { maxTruePeakDbtp, targetLufs, lufsTolerance },
    issues,
    verdict: issues.some(i => i.startsWith('true-peak-exceeded') || i.startsWith('missing-')) ? 'fail' : issues.length ? 'warning' : 'pass',
  }
}
