import { randomUUID } from 'node:crypto'
const finite = v => Number.isFinite(Number(v))
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v)))
const EFFECT_TYPES = new Set(['highpass','lowpass','equalizer','compressor','limiter','reverb','chorus','delay'])

export function normalizeAudioEffect(effect = {}) {
  if (!effect || typeof effect !== 'object' || Array.isArray(effect)) throw new TypeError('effect must be an object')
  const type = String(effect.type || '')
  if (!EFFECT_TYPES.has(type)) throw new RangeError(`unsupported audio effect: ${type}`)
  const enabled = effect.enabled !== false
  const out = { id: String(effect.id || `${type}-${randomUUID()}`).slice(0,80), type, enabled }
  const number = (key, fallback, lo, hi) => {
    const v = effect[key] === undefined ? fallback : Number(effect[key])
    if (!Number.isFinite(v) || v < lo || v > hi) throw new RangeError(`${type}.${key} must be within [${lo}, ${hi}]`)
    out[key] = v
  }
  if (type === 'highpass' || type === 'lowpass') number('frequency', type === 'highpass' ? 80 : 12000, 20, 20000)
  if (type === 'equalizer') { number('frequency', 1000, 20, 20000); number('width', 1, 0.05, 10); number('gainDb', 0, -24, 24) }
  if (type === 'compressor') { number('thresholdDb', -18, -60, 0); number('ratio', 3, 1, 20); number('attackMs', 10, 0.1, 200); number('releaseMs', 120, 1, 2000); number('makeupDb', 0, -12, 24) }
  if (type === 'limiter') { number('limit', 0.95, 0.1, 1); number('attackMs', 5, 0.1, 80); number('releaseMs', 50, 1, 1000) }
  if (type === 'reverb') { number('roomSize', 0.5, 0, 1); number('damping', 0.5, 0, 1); number('wet', 0.25, 0, 1); number('dry', 0.8, 0, 1); number('width', 1, 0, 100) }
  if (type === 'chorus') { number('depth', 2, 0, 10); number('speed', 0.8, 0.1, 5); number('mix', 0.25, 0, 1) }
  if (type === 'delay') { number('delayMs', 250, 1, 5000); number('decay', 0.35, 0, 0.95); number('mix', 0.2, 0, 1) }
  return out
}

export function normalizeAudioAutomation(points = []) {
  if (!Array.isArray(points) || points.length > 2000) throw new TypeError('automation must be an array with at most 2000 points')
  const normalized = points.map((p, i) => {
    if (!p || !finite(p.timeSec) || Number(p.timeSec) < 0 || !finite(p.valueDb) || Number(p.valueDb) < -96 || Number(p.valueDb) > 24) throw new RangeError(`invalid automation point at index ${i}`)
    return { timeSec: Number(p.timeSec), valueDb: Number(p.valueDb) }
  }).sort((a,b) => a.timeSec - b.timeSec)
  for (let i=1;i<normalized.length;i++) if (normalized[i].timeSec === normalized[i-1].timeSec) throw new Error('automation point times must be unique')
  return normalized
}

export function interpolateAutomationDb(points, timeSec, fallbackDb = 0) {
  const p = normalizeAudioAutomation(points)
  if (!p.length) return Number(fallbackDb)
  if (timeSec <= p[0].timeSec) return p[0].valueDb
  if (timeSec >= p.at(-1).timeSec) return p.at(-1).valueDb
  for (let i=1;i<p.length;i++) if (timeSec <= p[i].timeSec) {
    const a=p[i-1], b=p[i], t=(timeSec-a.timeSec)/(b.timeSec-a.timeSec)
    return a.valueDb+(b.valueDb-a.valueDb)*t
  }
  return Number(fallbackDb)
}

export function buildAutomationExpression(points, fallbackDb = 0) {
  const p = normalizeAudioAutomation(points)
  if (!p.length) return String(10 ** (fallbackDb / 20))
  const lin = db => Number((10 ** (db / 20)).toFixed(8)).toString()
  let expression = lin(p.at(-1).valueDb)
  for (let i=p.length-1;i>=1;i--) {
    const a=p[i-1], b=p[i]
    const ratio = `(t-${a.timeSec})/${b.timeSec-a.timeSec}`
    const interpolated = `${lin(a.valueDb)}+(${lin(b.valueDb)}-${lin(a.valueDb)})*${ratio}`
    expression = `if(lt(t,${b.timeSec}),${interpolated},${expression})`
  }
  return `if(lt(t,${p[0].timeSec}),${lin(p[0].valueDb)},${expression})`
}

export const AUDIO_EFFECT_TYPES = Object.freeze([...EFFECT_TYPES])
