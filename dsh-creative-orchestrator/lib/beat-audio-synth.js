/**
 * Pure Node Zero-Dependency Beat-Synced Stereo Audio Synthesizer (`v3.0.59`).
 *
 * Synthesizes 16-bit stereo PCM WAV aligned deterministically to `bpm`,
 * `durationSec`, `cutTimes`, and `dropTimes` with soft limiting and -1 dBFS
 * peak normalization.
 */

const MAX_DURATION_SEC = 120
const DEFAULT_SAMPLE_RATE = 44100
const TARGET_PEAK_LINEAR = Math.pow(10, -1 / 20) // -1 dBFS ≈ 0.89125

function finiteNum(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

// Deterministic Mulberry32 PRNG (no Math.random so WAV output is reproducible)
function makeRng(seed = 2026) {
  let s = (Math.floor(finiteNum(seed, 2026)) >>> 0) || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function encodeStereoWav(left, right, sampleRate) {
  const numSamples = left.length
  const numChannels = 2
  const bitsPerSample = 16
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8)
  const blockAlign = numChannels * (bitsPerSample / 8)
  const dataSize = numSamples * blockAlign
  const buf = Buffer.alloc(44 + dataSize)

  buf.write('RIFF', 0, 'ascii')
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write('WAVE', 8, 'ascii')
  buf.write('fmt ', 12, 'ascii')
  buf.writeUInt32LE(16, 16) // PCM chunk size
  buf.writeUInt16LE(1, 20) // PCM format
  buf.writeUInt16LE(numChannels, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(byteRate, 28)
  buf.writeUInt16LE(blockAlign, 32)
  buf.writeUInt16LE(bitsPerSample, 34)
  buf.write('data', 36, 'ascii')
  buf.writeUInt32LE(dataSize, 40)

  let offset = 44
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]))
    const r = Math.max(-1, Math.min(1, right[i]))
    buf.writeInt16LE(Math.round(l * 32767), offset)
    buf.writeInt16LE(Math.round(r * 32767), offset + 2)
    offset += 4
  }
  return buf
}

export function synthesizeBeatAudioWav(options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const durationSec = Number(clamp(finiteNum(opts.durationSec, 2), 0.25, MAX_DURATION_SEC).toFixed(3))
  const bpm = clamp(finiteNum(opts.bpm, 128), 40, 240)
  const sampleRate = Math.round(clamp(finiteNum(opts.sampleRate, DEFAULT_SAMPLE_RATE), 8000, 48000))
  const rawCuts = Array.isArray(opts.cutTimes) ? opts.cutTimes : []
  const rawDrops = Array.isArray(opts.dropTimes) ? opts.dropTimes : [durationSec * 0.45]

  const cutTimes = [...new Set(
    rawCuts
      .map(Number)
      .filter((t) => Number.isFinite(t) && t > 0 && t < durationSec)
      .map((t) => Number(t.toFixed(4)))
  )].sort((a, b) => a - b)

  const dropTimes = [...new Set(
    rawDrops
      .map(Number)
      .filter((t) => Number.isFinite(t) && t >= 0 && t < durationSec)
      .map((t) => Number(t.toFixed(4)))
  )].sort((a, b) => a - b)

  const numSamples = Math.max(1, Math.round(durationSec * sampleRate))
  const left = new Float32Array(numSamples)
  const right = new Float32Array(numSamples)
  const beatDur = 60 / bpm
  const rng = makeRng(opts.seed ?? 2026)

  const getSection = (t) => {
    const u = t / durationSec
    if (dropTimes.some((dt) => t >= dt && t <= dt + beatDur * 4)) return 'drop'
    if (u < 0.18) return 'intro'
    if (u < 0.45) return 'build'
    if (u < 0.78) return 'drop'
    return 'breather'
  }

  let lpNoise = 0
  let hpPrev = 0
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    const section = getSection(t)
    const beatPos = t / beatDur
    const beatPhase = beatPos - Math.floor(beatPos)
    const beatIndex = Math.floor(beatPos)
    const isDownbeat = (beatIndex % 4) === 0
    const noise = rng() * 2 - 1

    // 1. Kick & Sub-bass
    const kickEnv = Math.exp(-beatPhase * (section === 'drop' ? 9.5 : 11.5))
    const kickFreq = 50 + 115 * Math.exp(-beatPhase * 22)
    const kickGain = section === 'drop' ? (isDownbeat ? 0.85 : 0.72) : (section === 'build' ? 0.56 : 0.34)
    const kick = Math.sin(2 * Math.PI * kickFreq * (beatPhase * beatDur)) * kickEnv * kickGain

    const subFreq = section === 'drop' ? 55 : 49
    const subGain = section === 'drop' ? 0.28 : (section === 'build' ? 0.18 : 0.12)
    const sub = Math.sin(2 * Math.PI * subFreq * t) * subGain * (0.45 + 0.55 * (1 - beatPhase * 0.6))

    // 2. Groove hi-hat & riser tension
    const eighthPhase = (beatPos * 2) - Math.floor(beatPos * 2)
    const hatEnv = Math.exp(-eighthPhase * 32)
    const hpNoise = noise - hpPrev
    hpPrev = noise
    const hatGain = section === 'drop' ? 0.16 : (section === 'build' ? 0.12 : 0.05)
    const hat = hpNoise * hatEnv * hatGain

    let riser = 0
    if (section === 'build') {
      const buildU = clamp((t / durationSec - 0.18) / 0.27, 0, 1)
      const rFreq = 180 + buildU * 760
      riser = Math.sin(2 * Math.PI * rFreq * t) * 0.12 * buildU * buildU
    }

    // Subtle stereo pad shimmer
    const padGain = section === 'breather' ? 0.14 : (section === 'intro' ? 0.1 : 0.08)
    const padL = (Math.sin(2 * Math.PI * 220 * t) + 0.5 * Math.sin(2 * Math.PI * 330 * t)) * padGain * 0.5
    const padR = (Math.sin(2 * Math.PI * 220.6 * t) + 0.5 * Math.sin(2 * Math.PI * 261.63 * t)) * padGain * 0.5

    // 3. Cut whoosh (140ms pre-cut) + crisp cut impact
    let sfxL = 0
    let sfxR = 0
    lpNoise += 0.16 * (noise - lpNoise)
    for (let c = 0; c < cutTimes.length; c++) {
      const ct = cutTimes[c]
      const dt = t - ct
      if (dt >= -0.14 && dt < 0) {
        const wu = (dt + 0.14) / 0.14
        const wEnv = Math.sin(wu * Math.PI * 0.5)
        const pan = (c % 2 === 0 ? wu : 1 - wu)
        const wVal = lpNoise * wEnv * 0.65
        sfxL += wVal * (0.55 + 0.45 * (1 - pan))
        sfxR += wVal * (0.55 + 0.45 * pan)
      } else if (dt >= 0 && dt <= 0.18) {
        const iEnv = Math.exp(-dt * 26)
        const iSub = Math.sin(2 * Math.PI * (78 - dt * 160) * dt) * iEnv * 0.9
        const iClick = hpNoise * Math.exp(-dt * 95) * 0.45
        sfxL += iSub + iClick
        sfxR += iSub - iClick * 0.5
      }
    }

    // Drop downbeat accent punch
    let dropBoost = 0
    for (let d = 0; d < dropTimes.length; d++) {
      const dd = t - dropTimes[d]
      if (dd >= 0 && dd <= 0.28) {
        dropBoost += Math.sin(2 * Math.PI * 62 * dd) * Math.exp(-dd * 12) * 0.55
      }
    }

    // Master soft fade-in/fade-out (15ms)
    const fadeIn = Math.min(1, t / 0.015)
    const fadeOut = Math.min(1, (durationSec - t) / 0.015)
    const env = Math.max(0, Math.min(fadeIn, fadeOut))

    left[i] = (kick + sub + hat + riser + padL + sfxL + dropBoost) * env
    right[i] = (kick + sub + hat * 0.9 + riser + padR + sfxR + dropBoost) * env
  }

  // Soft-limit (tanh) and normalize peak to -1 dBFS
  let peak = 0
  for (let i = 0; i < numSamples; i++) {
    left[i] = Math.tanh(left[i] * 1.15)
    right[i] = Math.tanh(right[i] * 1.15)
    const aL = Math.abs(left[i])
    const aR = Math.abs(right[i])
    if (aL > peak) peak = aL
    if (aR > peak) peak = aR
  }
  const scale = peak > 1e-6 ? TARGET_PEAK_LINEAR / peak : 1
  let finalPeak = 0
  for (let i = 0; i < numSamples; i++) {
    left[i] *= scale
    right[i] *= scale
    const a = Math.max(Math.abs(left[i]), Math.abs(right[i]))
    if (a > finalPeak) finalPeak = a
  }
  const peakDb = finalPeak > 1e-6 ? Number((20 * Math.log10(finalPeak)).toFixed(2)) : -96
  const wavBuffer = encodeStereoWav(left, right, sampleRate)

  return {
    wavBuffer,
    sampleRate,
    channels: 2,
    durationSec,
    peakDb,
    cutSfxCount: cutTimes.length,
    dropCount: dropTimes.length,
  }
}
