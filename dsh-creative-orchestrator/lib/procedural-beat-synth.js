import { writeFile } from 'node:fs/promises'

/**
 * Pure Node.js procedural beat-synced multi-instrument audio synthesizer (no external samples, no npm deps).
 * Instruments: piano, bass808, supersaw, guzheng, guitar, strings, brass, marimba, bell, pluck, chiptune
 * Drums & FX: kick, snare, clap, hat, boom, riser, click, drop
 * Moods: hype-edm, comedy-bounce, chill-lofi, dramatic-cyber, vocaloid-hyperpop, guzheng-cyber, suspense-piano
 */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

function writeWav16(samples, sampleRate, channels = 1) {
  const numSamples = samples.length
  const dataBytes = numSamples * 2
  const buf = Buffer.alloc(44 + dataBytes)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + dataBytes, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(channels, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * channels * 2, 28)
  buf.writeUInt16LE(channels * 2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(dataBytes, 40)
  for (let i = 0; i < numSamples; i++) {
    const s = clamp(samples[i], -1, 1)
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2)
  }
  return buf
}

function seededNoise(seed) {
  let a = (seed >>> 0) || 1
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}

function mixAt(buf, sampleRate, timeSec, gain, genFn, durSec) {
  const start = Math.max(0, Math.round(timeSec * sampleRate))
  const len = Math.min(buf.length - start, Math.round(durSec * sampleRate))
  for (let i = 0; i < len; i++) {
    buf[start + i] += genFn(i / sampleRate, durSec) * gain
  }
}

export const SYNTH_INSTRUMENTS = Object.freeze([
  { id: 'piano', name: '钢琴（Acoustic/Electric Piano）', role: 'melody/chords', description: '多谐波击弦瞬态 + 温暖延音' },
  { id: 'bass808', name: '808 重低音（Sub/Synth Bass）', role: 'bass', description: '下潜 Pitch-Glide + 饱和泛音' },
  { id: 'supersaw', name: '5 声部超锯齿（Supersaw Lead）', role: 'lead/chords', description: '微失谐电音/术力口主音与铺底' },
  { id: 'guzheng', name: '古筝五声拨弦（Guzheng）', role: 'melody', description: '拨片瞬态 + 余韵揉弦（国风/国潮）' },
  { id: 'guitar', name: '木吉他/清音吉他（Guitar）', role: 'melody/arp', description: '琴体共鸣 + 自然拨弦衰减' },
  { id: 'strings', name: '弦乐群（Bowed Strings）', role: 'pad/tension', description: '慢起音合奏颤音（史诗/悬疑）' },
  { id: 'brass', name: '铜管重击（Synth Brass）', role: 'stab/accent', description: '明亮泛音扫频铜管顿音' },
  { id: 'marimba', name: '马林巴木琴（Marimba）', role: 'melody/perc', description: '清脆木质敲击泛音（轻快/二次元）' },
  { id: 'bell', name: 'FM 钟琴（FM Bell）', role: 'arp/sparkle', description: '清亮金属泛音' },
  { id: 'pluck', name: '合成拨弦（Synth Pluck）', role: 'arp/melody', description: '干净利落的卡点弹拨' },
  { id: 'chiptune', name: '8-bit 方波（Chiptune）', role: 'lead', description: '复古像素游戏方波音色' },
  { id: 'windchime', name: '和风风铃（Windchime）', role: 'sparkle/fx', description: '高泛音金属风铃簇，适合 Galgame 与国风点缀' },
  { id: 'shakuhachi', name: '尺八/竹笛（Shakuhachi）', role: 'melody/breath', description: '气息噪声起音 + 温暖木管颤音（和风/Gal 配乐）' },
  { id: 'epiano', name: '电钢琴（Rhodes E-Piano）', role: 'chords/melody', description: '柔和钟音泛音与立体声微颤' },
])

export function listSynthesizerInstruments() {
  return SYNTH_INSTRUMENTS.slice()
}

export const MOOD_BGM_PRESETS = Object.freeze({
  'hype-edm': { id: 'hype-edm', label: '燃向电音卡点', defaultBpm: 128, padFreqs: [110, 164.81, 220, 261.63], scale: [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25], voice: 'supersaw', bassVoice: 'bass808', kickAmp: 0.92, clapEvery2: true },
  'comedy-bounce': { id: 'comedy-bounce', label: '搞笑/聊天轻快弹跳', defaultBpm: 118, padFreqs: [130.81, 164.81, 196.0, 261.63], scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], voice: 'marimba', bassVoice: 'pluck', kickAmp: 0.72, clapEvery2: true },
  'chill-lofi': { id: 'chill-lofi', label: '治愈/极简 Lo-Fi', defaultBpm: 88, padFreqs: [174.61, 220.0, 261.63, 329.63], scale: [261.63, 329.63, 349.23, 392.0, 440.0, 523.25], voice: 'piano', bassVoice: 'guitar', kickAmp: 0.58, clapEvery2: false },
  'dramatic-cyber': { id: 'dramatic-cyber', label: '悬疑/3D 科幻史诗', defaultBpm: 124, padFreqs: [73.42, 110.0, 146.83, 174.61], scale: [146.83, 174.61, 220.0, 261.63, 293.66, 349.23, 440.0], voice: 'brass', bassVoice: 'bass808', kickAmp: 0.95, clapEvery2: true },
  'vocaloid-hyperpop': { id: 'vocaloid-hyperpop', label: '二次元术力口高燃电音', defaultBpm: 150, padFreqs: [174.61, 207.65, 261.63, 349.23], scale: [349.23, 415.30, 466.16, 523.25, 622.25, 698.46, 830.61], voice: 'supersaw', bassVoice: 'bass808', kickAmp: 0.94, clapEvery2: true },
  'guzheng-cyber': { id: 'guzheng-cyber', label: '国风古筝 × 赛博低音', defaultBpm: 116, padFreqs: [146.83, 196.0, 220.0, 293.66], scale: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], voice: 'guzheng', bassVoice: 'bass808', kickAmp: 0.84, clapEvery2: true },
  'suspense-piano': { id: 'suspense-piano', label: '悬疑钢琴 + 弦乐铺底', defaultBpm: 96, padFreqs: [110.0, 130.81, 164.81, 220.0], scale: [220.0, 246.94, 261.63, 329.63, 349.23, 440.0, 493.88], voice: 'piano', bassVoice: 'strings', kickAmp: 0.50, clapEvery2: false },
  'gal-guzheng': { id: 'gal-guzheng', label: 'Galgame 古筝和风抒情（筝+尺八+弦乐+风铃）', defaultBpm: 92, padFreqs: [146.83, 196.0, 220.0, 293.66], scale: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99], voice: 'guzheng', bassVoice: 'strings', layerVoice: 'windchime', subVoice: 'shakuhachi', kickAmp: 0.36, clapEvery2: false },
  'gal-romance': { id: 'gal-romance', label: 'Galgame 校园轻甜（电钢+木吉他+马林巴）', defaultBpm: 108, padFreqs: [130.81, 164.81, 196.0, 246.94], scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], voice: 'epiano', bassVoice: 'guitar', layerVoice: 'marimba', kickAmp: 0.52, clapEvery2: false },
  'vocaloid-rock': { id: 'vocaloid-rock', label: '术力口疾走摇滚（168 BPM 高速连贯）', defaultBpm: 168, padFreqs: [164.81, 220.0, 246.94, 329.63], scale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99], voice: 'supersaw', bassVoice: 'bass808', layerVoice: 'pluck', kickAmp: 0.90, clapEvery2: true },
})

export function synthesizeBeatAudio({
  durationSec = 12.0,
  bpm = null,
  mood = 'hype-edm',
  instrument = null,
  stereo = false,
  sampleRate = 44100,
  cues = [],
  seed = 2026,
} = {}) {
  const preset = (typeof mood === 'string' && Object.prototype.hasOwnProperty.call(MOOD_BGM_PRESETS, mood)) ? MOOD_BGM_PRESETS[mood] : MOOD_BGM_PRESETS['hype-edm']
  const rawBpm = Number(bpm)
  const effectiveBpm = Number.isFinite(rawBpm) && rawBpm > 0 ? Math.max(40, Math.min(240, rawBpm)) : preset.defaultBpm
  const rawDur = Number(durationSec)
  const safeDurationSec = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(0.5, Math.min(600, rawDur)) : 12
  const rawRate = Number(sampleRate)
  sampleRate = Number.isFinite(rawRate) && rawRate > 0 ? Math.max(8000, Math.min(96000, Math.round(rawRate))) : 44100
  durationSec = safeDurationSec
  const totalSamples = Math.max(1, Math.round(durationSec * sampleRate))
  const music = new Float64Array(totalSamples)
  const drums = new Float64Array(totalSamples)
  const kickEnv = new Float64Array(totalSamples)
  const rand = seededNoise(seed)
  const beatSec = 60 / effectiveBpm

  const addKick = (t, amp = 0.9) => {
    const dur = 0.28
    const start = Math.max(0, Math.round(t * sampleRate))
    const len = Math.min(totalSamples - start, Math.round(dur * sampleRate))
    let phase = 0
    for (let i = 0; i < len; i++) {
      const x = i / sampleRate
      const freq = 48 + 115 * Math.exp(-x * 26)
      phase += (2 * Math.PI * freq) / sampleRate
      const env = Math.exp(-x * 11.5)
      const click = x < 0.008 ? Math.sin(x * 1800) * (1 - x / 0.008) * 0.35 : 0
      drums[start + i] += (Math.sin(phase) * env + click) * amp
      kickEnv[start + i] = Math.max(kickEnv[start + i], Math.exp(-x * 9.0))
    }
  }

  const addSnare = (t, amp = 0.55) => {
    mixAt(drums, sampleRate, t, amp, (x) => {
      const body = Math.sin(2 * Math.PI * 195 * x) * Math.exp(-x * 22) * 0.45
      const noise = rand() * Math.exp(-x * 16) * 0.75
      return body + noise
    }, 0.22)
  }

  const addClap = (t, amp = 0.52) => {
    mixAt(drums, sampleRate, t, amp, (x) => {
      const burst = (x < 0.012 || (x > 0.018 && x < 0.030) || (x > 0.036 && x < 0.048)) ? 1 : Math.exp(-(x - 0.048) * 18)
      return rand() * burst * 0.85
    }, 0.2)
  }

  const addHat = (t, amp = 0.24, dur = 0.06) => {
    let prev = 0
    mixAt(drums, sampleRate, t, amp, (x) => {
      const n = rand()
      const hp = n - prev * 0.85
      prev = n
      return hp * Math.exp(-x * (4 / dur))
    }, dur)
  }

  const addSubBoom = (t, freq = 55, amp = 0.72) => {
    mixAt(drums, sampleRate, t, amp, (x) => Math.sin(2 * Math.PI * freq * x) * Math.exp(-x * 3.2), 1.1)
  }

  const addRiser = (t, dur = 0.9, amp = 0.42) => {
    let phase = 0
    mixAt(music, sampleRate, t, amp, (x, d) => {
      const p = x / d
      const f = 220 + p * 1400
      phase += (2 * Math.PI * f) / sampleRate
      return (rand() * 0.45 + Math.sin(phase) * 0.35) * (p * p)
    }, dur)
  }

  const addFmBell = (t, freq, dur = 0.45, amp = 0.36) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const mod = Math.sin(2 * Math.PI * freq * 2.0 * x) * 1.8 * Math.exp(-x * 9)
      return Math.sin(2 * Math.PI * freq * x + mod) * Math.exp(-x * 5.2)
    }, dur)
  }

  const addPluck = (t, freq, dur = 0.42, amp = 0.38) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const h1 = Math.sin(2 * Math.PI * freq * x)
      const h2 = 0.45 * Math.sin(2 * Math.PI * freq * 2 * x) * Math.exp(-x * 6)
      const h3 = 0.22 * Math.sin(2 * Math.PI * freq * 3 * x) * Math.exp(-x * 10)
      return (h1 + h2 + h3) * Math.exp(-x * 5.5)
    }, dur)
  }

  const addChiptune = (t, freq, dur = 0.16, amp = 0.26) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const sq = Math.sin(2 * Math.PI * freq * x) >= 0 ? 1 : -1
      return sq * Math.exp(-x * 6)
    }, dur)
  }

  // --- 新增 8 种物理建模与多谐波乐器 ---
  const addPiano = (t, freq, dur = 0.75, amp = 0.36) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const att = clamp(x / 0.006, 0, 1)
      const h1 = Math.sin(2 * Math.PI * freq * x) * Math.exp(-x * 2.6)
      const h2 = 0.52 * Math.sin(2 * Math.PI * freq * 2.001 * x) * Math.exp(-x * 4.2)
      const h3 = 0.24 * Math.sin(2 * Math.PI * freq * 3.003 * x) * Math.exp(-x * 6.8)
      const h4 = 0.10 * Math.sin(2 * Math.PI * freq * 4.006 * x) * Math.exp(-x * 9.5)
      const hammer = x < 0.01 ? (rand() * 0.18 * (1 - x / 0.01)) : 0
      return att * (h1 + h2 + h3 + h4) * 0.65 + hammer
    }, dur)
  }

  const addBass808 = (t, freq, dur = 0.48, amp = 0.48) => {
    const start = Math.max(0, Math.round(t * sampleRate))
    const len = Math.min(totalSamples - start, Math.round(dur * sampleRate))
    let phase = 0
    for (let i = 0; i < len; i++) {
      const x = i / sampleRate
      const f = freq * (1 + 0.75 * Math.exp(-x * 42))
      phase += (2 * Math.PI * f) / sampleRate
      const body = Math.tanh((Math.sin(phase) + 0.35 * Math.sin(phase * 2) * Math.exp(-x * 7)) * 1.4)
      music[start + i] += body * Math.exp(-x * 3.8) * clamp(x / 0.004, 0, 1) * amp
    }
  }

  const addSupersaw = (t, freq, dur = 0.42, amp = 0.30) => {
    const detunes = [0.992, 0.9965, 1.0, 1.0035, 1.008]
    mixAt(music, sampleRate, t, amp, (x, d) => {
      const env = clamp(x / 0.015, 0, 1) * clamp((d - x) / 0.06, 0, 1)
      let sum = 0
      for (let k = 0; k < detunes.length; k++) {
        const ph = ((x * freq * detunes[k] + k * 0.19) % 1)
        sum += (2 * ph - 1)
      }
      return (sum / detunes.length) * env * 0.72
    }, dur)
  }

  const addGuzheng = (t, freq, dur = 0.85, amp = 0.36) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const vib = x > 0.12 ? Math.sin(2 * Math.PI * 5.2 * x) * 0.006 * freq : 0
      const f = freq + vib
      const pick = x < 0.014 ? rand() * 0.25 * (1 - x / 0.014) : 0
      const h1 = Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 2.3)
      const h2 = 0.62 * Math.sin(2 * Math.PI * f * 2 * x) * Math.exp(-x * 4.5)
      const h3 = 0.36 * Math.sin(2 * Math.PI * f * 3 * x) * Math.exp(-x * 7.2)
      const h5 = 0.14 * Math.sin(2 * Math.PI * f * 5 * x) * Math.exp(-x * 11.0)
      return (h1 + h2 + h3 + h5) * 0.55 + pick
    }, dur)
  }

  const addGuitar = (t, freq, dur = 0.65, amp = 0.34) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const h1 = Math.sin(2 * Math.PI * freq * x) * Math.exp(-x * 3.1)
      const h2 = 0.55 * Math.sin(2 * Math.PI * freq * 2 * x) * Math.exp(-x * 5.2)
      const h3 = 0.25 * Math.sin(2 * Math.PI * freq * 3 * x) * Math.exp(-x * 8.4)
      const body = 0.18 * Math.sin(2 * Math.PI * 190 * x) * Math.exp(-x * 28)
      return (h1 + h2 + h3) * 0.6 + body
    }, dur)
  }

  const addStrings = (t, freq, dur = 1.2, amp = 0.24) => {
    mixAt(music, sampleRate, t, amp, (x, d) => {
      const att = clamp(x / 0.16, 0, 1)
      const rel = clamp((d - x) / 0.22, 0, 1)
      const vib = Math.sin(2 * Math.PI * 5.5 * x) * 0.004 * freq
      const s1 = Math.sin(2 * Math.PI * (freq + vib) * x)
      const s2 = 0.45 * Math.sin(2 * Math.PI * (freq * 1.003 + vib) * x)
      const s3 = 0.28 * Math.sin(2 * Math.PI * (freq * 2 + vib) * x)
      return (s1 + s2 + s3) * 0.55 * att * rel
    }, dur)
  }

  const addBrass = (t, freq, dur = 0.45, amp = 0.34) => {
    mixAt(music, sampleRate, t, amp, (x, d) => {
      const att = clamp(x / 0.028, 0, 1)
      const rel = clamp((d - x) / 0.08, 0, 1)
      const bright = 0.35 + 0.65 * Math.exp(-x * 5.0)
      const h1 = Math.sin(2 * Math.PI * freq * x)
      const h2 = 0.65 * bright * Math.sin(2 * Math.PI * freq * 2 * x)
      const h3 = 0.45 * bright * Math.sin(2 * Math.PI * freq * 3 * x)
      const h4 = 0.25 * bright * Math.sin(2 * Math.PI * freq * 4 * x)
      return (h1 + h2 + h3 + h4) * 0.48 * att * rel
    }, dur)
  }

  const addMarimba = (t, freq, dur = 0.34, amp = 0.38) => {
    mixAt(music, sampleRate, t, amp, (x) => {
      const h1 = Math.sin(2 * Math.PI * freq * x) * Math.exp(-x * 8.5)
      const h4 = 0.35 * Math.sin(2 * Math.PI * freq * 4.0 * x) * Math.exp(-x * 26)
      return (h1 + h4) * 0.8
    }, dur)
  }

  const addClick = (t, amp = 0.22) => {
    mixAt(drums, sampleRate, t, amp, (x) => Math.sin(2 * Math.PI * 2400 * x) * Math.exp(-x * 160), 0.025)
  }

  const playInstrument = (voice, t, freq, dur, amp) => {
    if (voice === 'piano') addPiano(t, freq, dur ?? 0.72, amp ?? 0.34)
    else if (voice === 'bass808') addBass808(t, freq, dur ?? 0.48, amp ?? 0.46)
    else if (voice === 'supersaw') addSupersaw(t, freq, dur ?? 0.42, amp ?? 0.28)
    else if (voice === 'guzheng') addGuzheng(t, freq, dur ?? 0.85, amp ?? 0.36)
    else if (voice === 'guitar') addGuitar(t, freq, dur ?? 0.65, amp ?? 0.34)
    else if (voice === 'strings') addStrings(t, freq, dur ?? 1.2, amp ?? 0.24)
    else if (voice === 'brass') addBrass(t, freq, dur ?? 0.45, amp ?? 0.34)
    else if (voice === 'marimba') addMarimba(t, freq, dur ?? 0.34, amp ?? 0.38)
    else if (voice === 'chiptune') addChiptune(t, freq, dur ?? 0.18, amp ?? 0.25)
    else if (voice === 'bell') addFmBell(t, freq, dur ?? 0.45, amp ?? 0.32)
    else if (voice === 'windchime') {
      [1.0, 1.48, 2.13].forEach((r, idx) => addFmBell(t + idx * 0.055, freq * r * 1.5, (dur ?? 0.65) * 0.9, (amp ?? 0.22) * (0.85 - idx * 0.2)))
    } else if (voice === 'shakuhachi') {
      mixAt(music, sampleRate, t, amp ?? 0.30, (x, d) => {
        const att = clamp(x / 0.09, 0, 1), rel = clamp((d - x) / 0.14, 0, 1)
        const vib = x > 0.15 ? Math.sin(2 * Math.PI * 5.0 * x) * 0.008 * freq : 0
        const breath = rand() * 0.16 * Math.exp(-x * 3.5)
        const tone = Math.sin(2 * Math.PI * (freq + vib) * x) + 0.32 * Math.sin(2 * Math.PI * (freq * 2 + vib) * x)
        return (tone * 0.65 + breath) * att * rel
      }, dur ?? 0.95)
    } else if (voice === 'epiano') {
      mixAt(music, sampleRate, t, amp ?? 0.32, (x, d) => {
        const att = clamp(x / 0.008, 0, 1), rel = clamp((d - x) / 0.16, 0, 1)
        const bell = 0.28 * Math.sin(2 * Math.PI * freq * 3.0 * x) * Math.exp(-x * 14)
        const body = Math.sin(2 * Math.PI * freq * x) + 0.35 * Math.sin(2 * Math.PI * freq * 2 * x) * Math.exp(-x * 3.2)
        return (body * 0.68 + bell) * att * rel * Math.exp(-x * 1.8)
      }, dur ?? 0.85)
    }
    else addPluck(t, freq, dur ?? 0.4, amp ?? 0.34)
  }

  // Warm pad bed across the track
  const padFreqs = preset.padFreqs
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate
    const fadeIn = clamp(t / 0.4, 0, 1)
    const fadeOut = clamp((durationSec - t) / 0.6, 0, 1)
    let pad = 0
    for (const f of padFreqs) pad += Math.sin(2 * Math.PI * f * t)
    music[i] += (pad / padFreqs.length) * 0.13 * fadeIn * fadeOut
  }

  if (Array.isArray(cues) && cues.length > 0) {
    for (const cue of cues) {
      const t = Number(cue.timeSec) || 0
      if (t < 0 || t >= durationSec) continue
      if (cue.type === 'kick') addKick(t, cue.amp ?? 0.9)
      else if (cue.type === 'snare') addSnare(t, cue.amp ?? 0.55)
      else if (cue.type === 'clap') addClap(t, cue.amp ?? 0.52)
      else if (cue.type === 'hat') addHat(t, cue.amp ?? 0.22)
      else if (cue.type === 'boom') addSubBoom(t, cue.freq ?? 55, cue.amp ?? 0.72)
      else if (cue.type === 'riser') addRiser(t, cue.dur ?? 0.8, cue.amp ?? 0.4)
      else if (cue.type === 'click') addClick(t, cue.amp ?? 0.2)
      else if (cue.type === 'drop') {
        addKick(t, 1.0); addClap(t, 0.62); addSnare(t, 0.55); addSubBoom(t, 55, 0.78)
      } else {
        playInstrument(cue.type, t, cue.freq ?? 440, cue.dur, cue.amp)
      }
    }
  } else {
    const scale = preset.scale
    const leadVoice = instrument || preset.voice
    const bassVoice = preset.bassVoice || 'bass808'
    const totalBeats = Math.floor(durationSec / beatSec)
    const chordOffsets = [0, 3, 4, 2]
    const motifPattern = [0, 2, 4, 3, 5, 4, 2, 1]
    for (let b = 0; b < totalBeats; b++) {
      const bt = b * beatSec
      const barIdx = Math.floor(b / 4) % chordOffsets.length
      const degShift = chordOffsets[barIdx]
      addKick(bt, preset.kickAmp)
      if (preset.clapEvery2 && b % 2 === 1) addClap(bt, 0.44)
      else if (!preset.clapEvery2 && b % 4 === 2) addSnare(bt, 0.28)
      addHat(bt, 0.12)
      addHat(bt + beatSec * 0.5, 0.18)
      if (b % 2 === 0) playInstrument(bassVoice, bt, preset.padFreqs[barIdx % preset.padFreqs.length] * 0.5, beatSec * 1.6, 0.36)
      const noteIdx = (motifPattern[b % motifPattern.length] + degShift) % scale.length
      playInstrument(leadVoice, bt, scale[noteIdx], beatSec * 1.35, 0.33)
      if (preset.layerVoice) {
        playInstrument(preset.layerVoice, bt + beatSec * 0.5, scale[(noteIdx + 2) % scale.length], beatSec * 0.9, 0.18)
      } else {
        addFmBell(bt + beatSec * 0.5, scale[(noteIdx + 3) % scale.length] * 1.5, 0.32, 0.15)
      }
      if (preset.subVoice && b % 4 === 0) {
        playInstrument(preset.subVoice, bt, scale[(noteIdx + 4) % scale.length] * 0.5, beatSec * 2.2, 0.24)
      }
    }
  }

  // Sidechain compression + multi-tap reverb + tanh soft clip
  const tap1 = Math.round(0.043 * sampleRate)
  const tap2 = Math.round(0.097 * sampleRate)
  const tap3 = Math.round(0.173 * sampleRate)
  const monoOut = new Float64Array(totalSamples)
  let peak = 1e-6

  for (let i = 0; i < totalSamples; i++) {
    const duck = 1 - 0.52 * clamp(kickEnv[i], 0, 1)
    const rev = (i >= tap1 ? music[i - tap1] * 0.22 : 0)
      + (i >= tap2 ? music[i - tap2] * 0.14 : 0)
      + (i >= tap3 ? music[i - tap3] * 0.08 : 0)
    const raw = (music[i] + rev) * duck + drums[i]
    const soft = Math.tanh(raw * 0.95)
    monoOut[i] = soft
    const abs = Math.abs(soft)
    if (abs > peak) peak = abs
  }

  const normGain = Math.min(1.5, 0.871 / peak)
  if (!stereo) {
    for (let i = 0; i < totalSamples; i++) monoOut[i] = clamp(monoOut[i] * normGain, -0.891, 0.891)
    return { wavBuffer: writeWav16(monoOut, sampleRate, 1), sampleRate, channels: 1, totalSamples, durationSec, bpm: effectiveBpm, mood: preset.id, instrument: instrument || preset.voice }
  }

  // Stereo Haas-widened output
  const stOut = new Float64Array(totalSamples * 2)
  const haas = Math.round(0.011 * sampleRate)
  for (let i = 0; i < totalSamples; i++) {
    const l = clamp(monoOut[i] * normGain, -0.891, 0.891)
    const rSrc = i >= haas ? (music[i - haas] * 0.35 + monoOut[i] * 0.72) : monoOut[i]
    const r = clamp(rSrc * normGain, -0.891, 0.891)
    stOut[i * 2] = l
    stOut[i * 2 + 1] = r
  }
  return { wavBuffer: writeWav16(stOut, sampleRate, 2), sampleRate, channels: 2, totalSamples, durationSec, bpm: effectiveBpm, mood: preset.id, instrument: instrument || preset.voice }
}

export async function writeSynthesizedBeatWav(outputPath, options = {}) {
  const result = synthesizeBeatAudio(options)
  await writeFile(outputPath, result.wavBuffer)
  return { ok: true, outputPath, mood: result.mood, instrument: result.instrument, channels: result.channels, bpm: result.bpm, sampleRate: result.sampleRate, totalSamples: result.totalSamples, durationSec: result.durationSec, bytes: result.wavBuffer.length }
}

const FALLBACK_ARRANGEMENTS = Object.freeze({
  'guzheng-cyber': { bpm: 128, instruments: ['guzheng', 'strings', 'windchime', 'bass808'], layers: 4 },
  'chill-lofi': { bpm: 88, instruments: ['epiano', 'guitar', 'bell', 'strings'], layers: 4 },
  'hype-edm': { bpm: 132, instruments: ['supersaw', 'bass808', 'pluck', 'brass'], layers: 4 },
  'dramatic-cyber': { bpm: 122, instruments: ['strings', 'brass', 'bass808', 'pluck'], layers: 4 },
  'suspense-piano': { bpm: 96, instruments: ['piano', 'strings', 'shakuhachi', 'windchime'], layers: 4 },
  'vocaloid-hyperpop': { bpm: 152, instruments: ['supersaw', 'chiptune', 'marimba', 'bass808'], layers: 4 },
  'comedy-bounce': { bpm: 118, instruments: ['marimba', 'pluck', 'brass', 'bell'], layers: 4 },
})

/**
 * Build a non-monotonous multi-layer fallback BGM option set when the user provides no music.
 * Avoids silence or single-tone loops while preserving existing synthesizeBeatAudio defaults.
 */
export function buildRichFallbackBgmOptions({ mood = 'guzheng-cyber', durationSec = 15, bpm = null } = {}) {
  const safeMood = Object.prototype.hasOwnProperty.call(FALLBACK_ARRANGEMENTS, mood) ? mood : 'guzheng-cyber'
  const arr = FALLBACK_ARRANGEMENTS[safeMood]
  const rawFallbackDur = Number(durationSec)
  const safeDur = Number.isFinite(rawFallbackDur) && rawFallbackDur > 0 ? Math.max(1, Math.min(600, rawFallbackDur)) : 15
  const safeBpm = Number.isFinite(Number(bpm)) && Number(bpm) >= 60 ? Number(bpm) : arr.bpm
  return {
    mood: safeMood,
    durationSec: safeDur,
    bpm: safeBpm,
    layeredInstruments: [...arr.instruments],
    sectionCadenceSec: Math.max(4, Math.round((60 / safeBpm) * 16)),
    avoidSilence: true,
    avoidSingleInstrumentLoop: true,
  }
}
