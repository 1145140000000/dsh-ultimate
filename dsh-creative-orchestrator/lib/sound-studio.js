/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Procedural WebAudio synthesis recipes, Karplus-Strong plucked-string physical modeling,
 *   EBU R128 loudness normalization specification (-14 LUFS / -1 dBTP two-pass loudnorm + ebur128),
 *   and deterministic frame-shard manifest planning.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external audio assets, model weights,
 *   code, or copy included; zero external process execution or network calls).
 * - Date: 2026-12-29
 */

export const MAX_PREVIEW_GAIN = 0.8
export const MAX_UPSCALE_FACTOR = 4
export const MAX_INTERP_FACTOR = 4
export const MAX_SHARD_COUNT = 256

export const LOUDNESS_TARGETS = Object.freeze({
  integratedLufs: -14,
  toleranceLu: 1.0,
  truePeakDbtp: -1,
  loudnessRangeLu: 11,
})

export const ALLOWED_LICENSE_STATUSES = Object.freeze([
  'mit',
  'apache-2.0',
  'bsd-3-clause',
  'bsd-2-clause',
  'isc',
  'mpl-2.0',
  'lgpl-2.1',
  'lgpl-3.0',
  'gpl-3.0',
  'commercial-cleared',
  'proprietary-local',
])

const ALLOWED_LICENSE_SET = new Set(ALLOWED_LICENSE_STATUSES)
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, min, max) {
  const n = Number(v)
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, n))
}

function round3(v) {
  return Number(clamp(v, -1e9, 1e9).toFixed(3))
}

function createMulberry32(seed = 1) {
  let a = (Number(seed) >>> 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sanitizeSoundParam(raw, maxLen = 80) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const TRANSITION_ANCHORS = Object.freeze({
  M1: Object.freeze({
    id: 'M1',
    label: '切点前 (Lead-in / Pre-cut)',
    offsetSec: -0.18,
    volumeCurve: Object.freeze([
      Object.freeze({ pos: 0, gain: 0.05 }),
      Object.freeze({ pos: 0.85, gain: 0.72 }),
      Object.freeze({ pos: 1, gain: 0.0 }),
    ]),
    eqCurve: Object.freeze({ lowHz: 180, midHz: 1400, highHz: 6200, tiltDb: 2.5 }),
  }),
  M2: Object.freeze({
    id: 'M2',
    label: '切点 (On-cut Impact)',
    offsetSec: 0,
    volumeCurve: Object.freeze([
      Object.freeze({ pos: 0, gain: 0.78 }),
      Object.freeze({ pos: 0.25, gain: 0.42 }),
      Object.freeze({ pos: 1, gain: 0.0 }),
    ]),
    eqCurve: Object.freeze({ lowHz: 110, midHz: 950, highHz: 4800, tiltDb: 0 }),
  }),
  M3: Object.freeze({
    id: 'M3',
    label: '切点后 (Follow-through / Tail)',
    offsetSec: 0.08,
    volumeCurve: Object.freeze([
      Object.freeze({ pos: 0, gain: 0.52 }),
      Object.freeze({ pos: 0.5, gain: 0.28 }),
      Object.freeze({ pos: 1, gain: 0.0 }),
    ]),
    eqCurve: Object.freeze({ lowHz: 220, midHz: 1800, highHz: 5200, tiltDb: -1.5 }),
  }),
})

export const SFX_LIBRARY = Object.freeze([
  Object.freeze({
    id: 'click',
    name: '清脆点击',
    category: 'ui',
    syncPointSec: 0.005,
    durationSec: 0.06,
    anchor: 'M2',
    useWhen: ['按钮确认', '选项卡切换', '时间轴标记落点'],
    avoidWhen: ['连续高频滚动列表', '安静叙事长镜头'],
    seed: 101,
    recipe: Object.freeze({ waveform: 'triangle', freqStartHz: 1800, freqEndHz: 420, gain: 0.42, attackSec: 0.002, releaseSec: 0.055 }),
  }),
  Object.freeze({
    id: 'toggle',
    name: '拨动开关',
    category: 'ui',
    syncPointSec: 0.015,
    durationSec: 0.09,
    anchor: 'M2',
    useWhen: ['开关切换', '模式启用/暂停', '检查表勾选'],
    avoidWhen: ['批量自动初始化状态'],
    seed: 202,
    recipe: Object.freeze({ waveform: 'sine', freqStartHz: 620, freqEndHz: 1180, gain: 0.36, attackSec: 0.005, releaseSec: 0.08 }),
  }),
  Object.freeze({
    id: 'confirm',
    name: '双音确认',
    category: 'ui',
    syncPointSec: 0.04,
    durationSec: 0.22,
    anchor: 'M3',
    useWhen: ['任务完成', '导出成功', '门禁通过提示'],
    avoidWhen: ['错误/阻断告警', '每秒多次重复触发'],
    seed: 303,
    recipe: Object.freeze({ waveform: 'sine', freqStartHz: 523.25, freqEndHz: 783.99, gain: 0.44, attackSec: 0.008, releaseSec: 0.18 }),
  }),
  Object.freeze({
    id: 'whoosh',
    name: '转场呼啸',
    category: 'transition',
    syncPointSec: 0.18,
    durationSec: 0.32,
    anchor: 'M1',
    useWhen: ['视窗滑入', '跨场景转场', '高速甩镜衔接'],
    avoidWhen: ['静态字幕叠出', '极短 <0.1s 连续闪切'],
    seed: 404,
    recipe: Object.freeze({ waveform: 'noise-bandpass', freqStartHz: 260, freqEndHz: 2200, gain: 0.55, attackSec: 0.14, releaseSec: 0.16 }),
  }),
  Object.freeze({
    id: 'pop',
    name: '弹性气泡',
    category: 'ui',
    syncPointSec: 0.012,
    durationSec: 0.12,
    anchor: 'M2',
    useWhen: ['元素落位堆叠', '提示卡片弹出', '重点词显现'],
    avoidWhen: ['严肃纪录片字幕', '低沉情绪段落'],
    seed: 505,
    recipe: Object.freeze({ waveform: 'sine', freqStartHz: 340, freqEndHz: 920, gain: 0.4, attackSec: 0.004, releaseSec: 0.1 }),
  }),
])

export function validateSfxEntry(entry) {
  const violations = []
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { ok: false, violations: ['sfx entry must be a plain object'] }
  }
  const id = sanitizeSoundParam(entry.id, 64)
  if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(id)) violations.push('invalid sfx id')
  const dur = Number(entry.durationSec)
  const sync = Number(entry.syncPointSec)
  if (!Number.isFinite(dur) || dur <= 0 || dur > 10) violations.push(`durationSec ${entry.durationSec} out of (0, 10]`)
  if (!Number.isFinite(sync) || sync < 0 || (Number.isFinite(dur) && sync > dur)) {
    violations.push(`syncPointSec ${entry.syncPointSec} must be within [0, ${entry.durationSec}]`)
  }
  const useWhen = Array.isArray(entry.useWhen) ? entry.useWhen.filter(Boolean) : []
  const avoidWhen = Array.isArray(entry.avoidWhen) ? entry.avoidWhen.filter(Boolean) : []
  if (useWhen.length === 0 && avoidWhen.length === 0) {
    violations.push('useWhen and avoidWhen cannot both be empty')
  }
  const gain = Number(entry.recipe?.gain)
  if (!Number.isFinite(gain) || gain < 0 || gain > MAX_PREVIEW_GAIN) {
    violations.push(`recipe.gain ${entry.recipe?.gain} exceeds cap [0, ${MAX_PREVIEW_GAIN}]`)
  }
  if (entry.anchor !== undefined && !Object.prototype.hasOwnProperty.call(TRANSITION_ANCHORS, entry.anchor)) {
    violations.push(`unsupported anchor ${String(entry.anchor)} (expected M1|M2|M3)`)
  }
  return { ok: violations.length === 0, violations }
}

export function listSfxLibrary(filter = {}) {
  const cat = typeof filter?.category === 'string' && filter.category.trim() ? filter.category.trim() : null
  return SFX_LIBRARY.filter(item => !cat || item.category === cat)
}

export function buildSfxPreviewPlan(idOrEntry, opts = {}) {
  const entry = typeof idOrEntry === 'string' ? SFX_LIBRARY.find(s => s.id === idOrEntry) : idOrEntry
  if (!entry) throw new Error(`Unknown SFX entry: ${String(idOrEntry || '')}`)
  const requestedGain = opts.gain !== undefined ? Number(opts.gain) : Number(entry.recipe?.gain ?? 0.4)
  const safeGain = clamp(requestedGain, 0, MAX_PREVIEW_GAIN)
  const anchor = TRANSITION_ANCHORS[opts.anchor || entry.anchor || 'M2'] || TRANSITION_ANCHORS.M2
  return {
    id: entry.id,
    name: entry.name,
    category: entry.category,
    anchor: anchor.id,
    offsetSec: anchor.offsetSec,
    syncPointSec: entry.syncPointSec,
    durationSec: entry.durationSec,
    gain: round3(safeGain),
    gainCapped: requestedGain > MAX_PREVIEW_GAIN,
    recipe: { ...entry.recipe, gain: round3(safeGain) },
    volumeCurve: anchor.volumeCurve,
    eqCurve: anchor.eqCurve,
  }
}

export function playSfxPreview(idOrEntry, opts = {}) {
  const plan = buildSfxPreviewPlan(idOrEntry, opts)
  const AudioCtx = opts.AudioContextImpl || (typeof globalThis !== 'undefined' ? (globalThis.AudioContext || globalThis.webkitAudioContext) : null)
  if (typeof AudioCtx !== 'function') {
    return { played: false, reason: 'audio-context-unavailable', plan }
  }
  try {
    const ctx = new AudioCtx()
    const now = Number(ctx.currentTime) || 0
    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(0.0001, now)
    gainNode.gain.linearRampToValueAtTime(plan.gain, now + Math.max(0.002, Number(plan.recipe.attackSec) || 0.005))
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + plan.durationSec)
    gainNode.connect(ctx.destination)
    if (plan.recipe.waveform === 'noise-bandpass') {
      const len = Math.max(1, Math.floor((ctx.sampleRate || 48000) * plan.durationSec))
      const buf = ctx.createBuffer(1, len, ctx.sampleRate || 48000)
      const ch = buf.getChannelData(0)
      const rng = createMulberry32(plan.recipe.seed || 404)
      for (let i = 0; i < len; i++) ch[i] = rng() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(gainNode)
      src.start(now)
      src.stop(now + plan.durationSec)
    } else {
      const osc = ctx.createOscillator()
      osc.type = ['sine', 'triangle', 'square', 'sawtooth'].includes(plan.recipe.waveform) ? plan.recipe.waveform : 'sine'
      osc.frequency.setValueAtTime(clamp(plan.recipe.freqStartHz, 40, 12000), now)
      osc.frequency.exponentialRampToValueAtTime(clamp(plan.recipe.freqEndHz, 40, 12000), now + plan.durationSec)
      osc.connect(gainNode)
      osc.start(now)
      osc.stop(now + plan.durationSec)
    }
    return { played: true, reason: 'ok', plan }
  } catch (err) {
    return { played: false, reason: sanitizeSoundParam(err?.message || 'playback-failed'), plan }
  }
}

export const SCALES = Object.freeze({
  major: Object.freeze([0, 2, 4, 5, 7, 9, 11]),
  minor: Object.freeze([0, 2, 3, 5, 7, 8, 10]),
  pentatonicMajor: Object.freeze([0, 2, 4, 7, 9]),
  pentatonicMinor: Object.freeze([0, 3, 5, 7, 10]),
})

export const CHORDS = Object.freeze({
  maj: Object.freeze([0, 4, 7]),
  min: Object.freeze([0, 3, 7]),
  maj7: Object.freeze([0, 4, 7, 11]),
  min7: Object.freeze([0, 3, 7, 10]),
  dom7: Object.freeze([0, 4, 7, 10]),
  sus4: Object.freeze([0, 5, 7]),
})

export function semitonesToFreq(rootHz, semitones) {
  const safeRoot = clamp(rootHz, 40, 2000)
  return round3(safeRoot * Math.pow(2, Number(semitones) / 12))
}

export function getScaleFrequencies(rootHz = 220, scaleName = 'minor') {
  const intervals = Object.prototype.hasOwnProperty.call(SCALES, scaleName) ? SCALES[scaleName] : SCALES.minor
  return intervals.map(st => semitonesToFreq(rootHz, st))
}

export function getChordFrequencies(rootHz = 220, chordName = 'min7') {
  const intervals = Object.prototype.hasOwnProperty.call(CHORDS, chordName) ? CHORDS[chordName] : CHORDS.min7
  return intervals.map(st => semitonesToFreq(rootHz, st))
}

export function synthesizeKarplusStrong({
  baseFreq = 220,
  decay = 0.992,
  brightness = 0.5,
  sampleRate = 48000,
  durationSec = 0.8,
  seed = 777,
} = {}) {
  const sr = Math.round(clamp(sampleRate, 8000, 96000))
  const freq = clamp(baseFreq, 40, 2400)
  const dur = clamp(durationSec, 0.05, 5)
  const safeDecay = clamp(decay, 0.8, 0.999)
  const safeBright = clamp(brightness, 0, 1)
  const totalSamples = Math.max(1, Math.floor(sr * dur))
  const delayLen = Math.max(2, Math.round(sr / freq))
  const ring = new Float32Array(delayLen)
  const rng = createMulberry32(seed)
  for (let i = 0; i < delayLen; i++) ring[i] = (rng() * 2 - 1) * 0.7

  const out = new Float32Array(totalSamples)
  let ptr = 0
  let peak = 0
  for (let i = 0; i < totalSamples; i++) {
    const cur = ring[ptr]
    const next = ring[(ptr + 1) % delayLen]
    const filtered = (cur * (0.5 + safeBright * 0.4) + next * (0.5 - safeBright * 0.4)) * safeDecay
    ring[ptr] = clamp(filtered, -1, 1)
    out[i] = clamp(cur, -1, 1)
    const abs = Math.abs(out[i])
    if (abs > peak) peak = abs
    ptr = (ptr + 1) % delayLen
  }
  return { samples: out, sampleRate: sr, durationSec: dur, baseFreq: round3(freq), decay: round3(safeDecay), brightness: round3(safeBright), peak: round3(peak) }
}

export function playKarplusPreview(params = {}, opts = {}) {
  const gain = clamp(opts.gain ?? 0.45, 0, MAX_PREVIEW_GAIN)
  const synth = synthesizeKarplusStrong(params)
  const AudioCtx = opts.AudioContextImpl || (typeof globalThis !== 'undefined' ? (globalThis.AudioContext || globalThis.webkitAudioContext) : null)
  if (typeof AudioCtx !== 'function') {
    return { played: false, reason: 'audio-context-unavailable', sampleCount: synth.samples.length, peak: synth.peak, gain: round3(gain) }
  }
  try {
    const ctx = new AudioCtx()
    const buf = ctx.createBuffer(1, synth.samples.length, synth.sampleRate)
    buf.getChannelData(0).set(synth.samples)
    const src = ctx.createBufferSource()
    const gainNode = ctx.createGain()
    gainNode.gain.value = gain
    src.buffer = buf
    src.connect(gainNode)
    gainNode.connect(ctx.destination)
    src.start()
    return { played: true, reason: 'ok', sampleCount: synth.samples.length, peak: synth.peak, gain: round3(gain) }
  } catch (err) {
    return { played: false, reason: sanitizeSoundParam(err?.message || 'playback-failed'), sampleCount: synth.samples.length, peak: synth.peak, gain: round3(gain) }
  }
}

export function validateLoudnessGate(measured, targets = LOUDNESS_TARGETS) {
  const t = { ...LOUDNESS_TARGETS, ...(targets && typeof targets === 'object' ? targets : {}) }
  const twoPassPlan = {
    pass1: `ffmpeg -i input.wav -af loudnorm=I=${t.integratedLufs}:TP=${t.truePeakDbtp}:LRA=${t.loudnessRangeLu}:print_format=json -f null -`,
    pass2: `ffmpeg -i input.wav -af loudnorm=I=${t.integratedLufs}:TP=${t.truePeakDbtp}:LRA=${t.loudnessRangeLu}:linear=true -ar 48000 output.wav`,
    verify: 'ffmpeg -i output.wav -af ebur128=peak=true -f null -',
  }
  if (!measured || typeof measured !== 'object') {
    return { status: 'not_evaluated', ok: false, targets: t, measured: null, violations: [], twoPassPlan }
  }
  const hasLufs = isFiniteNum(measured.integratedLufs)
  const hasTp = isFiniteNum(measured.truePeakDbtp)
  if (!hasLufs || !hasTp) {
    return { status: 'not_evaluated', ok: false, targets: t, measured: null, violations: ['incomplete loudness measurement'], twoPassPlan }
  }
  const violations = []
  if (Math.abs(measured.integratedLufs - t.integratedLufs) > t.toleranceLu) {
    violations.push(`integratedLufs ${measured.integratedLufs} outside ${t.integratedLufs} ± ${t.toleranceLu} LU`)
  }
  if (measured.truePeakDbtp > t.truePeakDbtp) {
    violations.push(`truePeakDbtp ${measured.truePeakDbtp} > max ${t.truePeakDbtp} dBTP`)
  }
  return {
    status: violations.length === 0 ? 'pass' : 'fail',
    ok: violations.length === 0,
    targets: t,
    measured: { integratedLufs: measured.integratedLufs, truePeakDbtp: measured.truePeakDbtp },
    violations,
    twoPassPlan,
  }
}

export const UPSCALE_MODES = Object.freeze({
  upscaleOptions: Object.freeze(['2x', '4x']),
  interpOptions: Object.freeze(['24->60', '30->60']),
  defaultOrder: 'upscale-first',
})

export function validateUpscaleEngine(engine) {
  const violations = []
  if (!engine || typeof engine !== 'object' || Array.isArray(engine)) {
    return { ok: false, violations: ['engine must be a plain object'] }
  }
  const id = sanitizeSoundParam(engine.id, 64)
  if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(id)) violations.push('invalid engine id')
  if (FORBIDDEN_KEYS.has(id)) violations.push('forbidden engine id')
  const lic = typeof engine.licenseStatus === 'string' ? engine.licenseStatus.trim().toLowerCase() : ''
  if (!lic || lic === 'unknown' || !ALLOWED_LICENSE_SET.has(lic)) {
    violations.push(`engine licenseStatus "${lic || 'missing'}" rejected (unknown or disallowed)`)
  }
  const kind = engine.kind
  if (!['upscale', 'interp', 'both'].includes(kind)) {
    violations.push(`invalid engine kind "${String(kind)}"`)
  }
  return { ok: violations.length === 0, violations }
}

export function createUpscaleRegistry(initial = []) {
  const map = new Map()
  const api = {
    register(engine) {
      const check = validateUpscaleEngine(engine)
      if (!check.ok) throw new Error(check.violations.join('; '))
      const safe = Object.freeze({
        id: sanitizeSoundParam(engine.id, 64),
        name: sanitizeSoundParam(engine.name || engine.id, 80),
        kind: engine.kind,
        licenseStatus: String(engine.licenseStatus).trim().toLowerCase(),
        externalCommandHint: sanitizeSoundParam(engine.externalCommandHint || '', 120),
        bundledWeights: false,
      })
      map.set(safe.id, safe)
      return safe
    },
    list() {
      return [...map.values()]
    },
    get(id) {
      return map.get(String(id || '')) || null
    },
  }
  if (Array.isArray(initial)) {
    for (const eng of initial) api.register(eng)
  }
  return api
}

function parseUpscaleFactor(val) {
  const m = /^(\d+(?:\.\d+)?)x$/i.exec(String(val || '').trim())
  return m ? Number(m[1]) : NaN
}

function parseInterpFactor(val) {
  const m = /^(\d+(?:\.\d+)?)\s*->\s*(\d+(?:\.\d+)?)$/.exec(String(val || '').trim())
  if (!m) return NaN
  const from = Number(m[1])
  const to = Number(m[2])
  return from > 0 && to > 0 ? to / from : NaN
}

export function validateUpscalePlan(plan) {
  const violations = []
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    return { ok: false, violations: ['plan must be a plain object'] }
  }
  const upFactor = parseUpscaleFactor(plan.upscale)
  if (!Number.isFinite(upFactor) || upFactor < 1 || upFactor > MAX_UPSCALE_FACTOR) {
    violations.push(`upscale factor "${String(plan.upscale)}" out of [1x, ${MAX_UPSCALE_FACTOR}x]`)
  }
  const interpFactor = parseInterpFactor(plan.interp)
  if (!Number.isFinite(interpFactor) || interpFactor < 1 || interpFactor > MAX_INTERP_FACTOR) {
    violations.push(`interp factor "${String(plan.interp)}" out of [1x, ${MAX_INTERP_FACTOR}x]`)
  }
  if (plan.order !== 'upscale-first') {
    violations.push(`order "${String(plan.order)}" must be "upscale-first"`)
  }
  const shardCount = Array.isArray(plan.shards) ? plan.shards.length : Number(plan.shardCount)
  if (!Number.isFinite(shardCount) || shardCount < 1 || shardCount > MAX_SHARD_COUNT) {
    violations.push(`shardCount ${shardCount} out of [1, ${MAX_SHARD_COUNT}]`)
  }
  return { ok: violations.length === 0, violations }
}

export function buildUpscaleShardPlan({
  totalFrames = 240,
  framesPerShard = 60,
  upscale = '2x',
  interp = '30->60',
  order = 'upscale-first',
} = {}) {
  const frames = Math.max(1, Math.round(clamp(totalFrames, 1, 1000000)))
  const perShard = Math.max(1, Math.round(clamp(framesPerShard, 1, frames)))
  const count = Math.ceil(frames / perShard)
  if (count > MAX_SHARD_COUNT) {
    throw new RangeError(`shardCount ${count} exceeds MAX_SHARD_COUNT (${MAX_SHARD_COUNT})`)
  }
  const shards = []
  for (let i = 0; i < count; i++) {
    const startFrame = i * perShard
    const endFrame = Math.min(frames - 1, startFrame + perShard - 1)
    shards.push({
      shardId: `shard-${String(i).padStart(3, '0')}`,
      index: i,
      startFrame,
      endFrame,
      frameCount: endFrame - startFrame + 1,
      status: 'pending',
      receiptHash: null,
    })
  }
  const plan = {
    schemaVersion: 1,
    executionMode: 'plan-only',
    upscale,
    interp,
    order,
    totalFrames: frames,
    framesPerShard: perShard,
    shardCount: shards.length,
    shards,
  }
  const check = validateUpscalePlan(plan)
  if (!check.ok) throw new Error(check.violations.join('; '))
  return plan
}

export function selectShardsToRerender(plan, receipts = {}) {
  const shards = Array.isArray(plan?.shards) ? plan.shards : []
  const map = receipts && typeof receipts === 'object' ? receipts : {}
  const toRerender = []
  const verified = []
  for (const sh of shards) {
    const rec = Object.prototype.hasOwnProperty.call(map, sh.shardId) ? map[sh.shardId] : null
    const ok = rec && rec.status === 'ok' && typeof rec.receiptHash === 'string' && rec.receiptHash.length >= 8
    if (ok) verified.push(sh.shardId)
    else toRerender.push(sh.shardId)
  }
  return { toRerender, verified, total: shards.length }
}
