/**
 * Deterministic UI Micro-SFX Synthesizer (`v3.0.64`, ESM).
 *
 * Pure Node zero-dependency 16-bit mono PCM WAV generator for tactile
 * fourth-wall UI interaction cues (`hover-tick`, `click-pop`, `drag-whoosh`,
 * `snap-thud`, `release-chime`).
 */

export const UI_MICRO_SFX_TYPES = Object.freeze([
  'hover-tick',
  'click-pop',
  'drag-whoosh',
  'snap-thud',
  'release-chime',
])

const SFX_SPECS = Object.freeze({
  'hover-tick': Object.freeze({ durationSec: 0.045, freqStart: 1450, freqEnd: 920, gain: 0.22 }),
  'click-pop': Object.freeze({ durationSec: 0.075, freqStart: 620, freqEnd: 210, gain: 0.45 }),
  'drag-whoosh': Object.freeze({ durationSec: 0.22, freqStart: 180, freqEnd: 520, gain: 0.28 }),
  'snap-thud': Object.freeze({ durationSec: 0.11, freqStart: 165, freqEnd: 62, gain: 0.55 }),
  'release-chime': Object.freeze({ durationSec: 0.18, freqStart: 880, freqEnd: 1320, gain: 0.28 }),
})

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

export function resolveUiMicroSfxType(type) {
  if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(SFX_SPECS, type)) {
    throw new Error(`invalid UI micro-SFX type: ${String(type)} (allowed: ${UI_MICRO_SFX_TYPES.join(', ')})`)
  }
  return type
}

/**
 * Synthesizes a deterministic 16-bit mono PCM WAV `Buffer` for a UI micro-SFX cue.
 */
export function synthesizeUiMicroSfx(type = 'click-pop', options = {}) {
  const resolved = resolveUiMicroSfxType(type)
  const spec = SFX_SPECS[resolved]
  const sampleRate = Math.round(clamp(finiteNum(options?.sampleRate, 22050), 8000, 96000))
  const durationSec = clamp(finiteNum(options?.durationSec, spec.durationSec), 0.02, 1.5)
  const gain = clamp(finiteNum(options?.gain, spec.gain), 0, 0.9)
  const numSamples = Math.max(1, Math.floor(sampleRate * durationSec))
  const dataSize = numSamples * 2
  const buf = Buffer.alloc(44 + dataSize)

  // RIFF/WAVE header
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20) // PCM
  buf.writeUInt16LE(1, 22) // mono
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(dataSize, 40)

  let phase = 0
  for (let i = 0; i < numSamples; i++) {
    const u = i / numSamples
    const freq = spec.freqStart + (spec.freqEnd - spec.freqStart) * u
    phase += (Math.PI * 2 * freq) / sampleRate
    const env = Math.sin(Math.min(1, u * 18) * Math.PI * 0.5) * Math.exp(-5.5 * u)
    let sample = Math.sin(phase)
    if (resolved === 'drag-whoosh') {
      // Deterministic pseudo-noise blend for soft air movement
      const n = Math.sin(i * 12.9898) * 43758.5453
      const noise = (n - Math.floor(n)) * 2 - 1
      sample = sample * 0.4 + noise * 0.6
    } else if (resolved === 'release-chime') {
      sample = sample * 0.72 + Math.sin(phase * 1.5) * 0.28
    }
    const pcm = Math.round(clamp(sample * env * gain, -1, 1) * 32767)
    buf.writeInt16LE(pcm, 44 + i * 2)
  }

  return {
    type: resolved,
    sampleRate,
    durationSec: Number(durationSec.toFixed(4)),
    numSamples,
    wavBuffer: buf,
  }
}

/**
 * Derives sorted micro-SFX cue timestamps from fourth-wall phase events.
 */
export function deriveMicroSfxCuesFromTimeline(durationSec = 6) {
  const dur = clamp(finiteNum(durationSec, 6), 0.5, 120)
  return [
    { t: Number((dur * 0.14).toFixed(3)), type: 'hover-tick', gain: 0.22 },
    { t: Number((dur * 0.34).toFixed(3)), type: 'click-pop', gain: 0.45 },
    { t: Number((dur * 0.46).toFixed(3)), type: 'drag-whoosh', gain: 0.28 },
    { t: Number((dur * 0.72).toFixed(3)), type: 'snap-thud', gain: 0.55 },
    { t: Number((dur * 0.88).toFixed(3)), type: 'release-chime', gain: 0.28 },
  ]
}
