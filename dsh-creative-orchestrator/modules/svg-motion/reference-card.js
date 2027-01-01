/**
 * Small, privacy-conscious adapter for atomstudy's schemaVersion 1 styleCard.
 * Only observed style metrics cross the plugin boundary; local file paths and raw evidence are omitted.
 */
export function summarizeReferenceCard(card) {
  if (!card || typeof card !== 'object' || Array.isArray(card)) return null
  if (card.schemaVersion !== 1) return { accepted: false, reason: 'styleCard schemaVersion 不匹配；当前仅接受 schemaVersion 1。' }
  const safeObject = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const source = safeObject(card.source)
  const pace = safeObject(card.pace)
  const motion = safeObject(card.motion)
  const color = safeObject(card.color)
  const camera = safeObject(card.camera)
  const typography = safeObject(card.typography)
  const postfx = safeObject(card.postfx)
  const pickFinite = (obj, keys) => Object.fromEntries(keys.filter((key) => Number.isFinite(obj[key])).map((key) => [key, obj[key]]))
  const transitions = Array.isArray(card.transitions) ? card.transitions.slice(0, 32).map((item) => ({
    atSec: Number.isFinite(item && item.atSec) ? item.atSec : null,
    type: typeof (item && item.type) === 'string' ? item.type.slice(0, 40) : 'unknown',
    estSec: Number.isFinite(item && item.estSec) ? item.estSec : null,
  })) : []
  return {
    accepted: true,
    schemaVersion: 1,
    source: {
      durationSec: Number.isFinite(source.durationSec) ? source.durationSec : null,
      fps: Number.isFinite(source.fps) ? source.fps : null,
      resolution: typeof source.resolution === 'string' ? source.resolution.slice(0, 40) : '',
    },
    confidence: Number.isFinite(card.confidence) ? Math.max(0, Math.min(1, card.confidence)) : null,
    pace: pickFinite(pace, ['cutsPerMin', 'avgShotSec', 'minShotSec', 'cutCount']),
    motion: pickFinite(motion, ['motionMean', 'motionP95']),
    color: {
      ...pickFinite(color, ['lumaMean', 'lumaStd', 'saturation', 'contrast']),
      palette: Array.isArray(color.palette) ? color.palette.filter((item) => typeof item === 'string').slice(0, 8).map((item) => item.slice(0, 32)) : [],
    },
    camera: pickFinite(camera, ['zoomRate', 'panSpeed', 'shake']),
    typography: pickFinite(typography, ['textDensity']),
    postfx: pickFinite(postfx, ['bloom', 'grain', 'dof', 'chroma']),
    transitions,
    unknowns: Array.isArray(card.todo) ? card.todo.slice(0, 24).map((item) => (typeof item === 'string' ? item : String(item && (item.text || item.dim || '未注明'))).slice(0, 180)) : [],
  }
}
