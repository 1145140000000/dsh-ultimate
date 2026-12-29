/**
 * AE-Grade Motion Recipes, Kinetic Slice Effects & Transitions (P2).
 * All effects are pure-code keyframe-driven SVG/HTML/CSS transforms evaluated
 * deterministically at continuous frame time t (never static stickers).
 */

import { DEFAULT_HUMANOID_RIG, evaluateRigPose, renderRiggedCharacterSvg } from './character-rig.js'

const clamp01 = v => Math.max(0, Math.min(1, Number.isFinite(Number(v)) ? Number(v) : 0))
const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

function clampParamsToBounds(def, params = {}) {
  const cfg = { ...def.defaults, ...(params && typeof params === 'object' ? params : {}) }
  if (def.bounds) {
    for (const [key, range] of Object.entries(def.bounds)) {
      if (!Array.isArray(range) || range.length !== 2) continue
      const [min, max] = range
      const raw = Number(cfg[key])
      const fallback = Number(def.defaults[key])
      const base = Number.isFinite(raw) ? raw : (Number.isFinite(fallback) ? fallback : min)
      cfg[key] = Math.max(min, Math.min(max, base))
    }
  }
  return cfg
}

function seededUnit(seed, index) {
  let h = (Math.imul(Number(seed) || 1, 2654435761) ^ Math.imul(index + 1, 2246822519)) >>> 0
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export const EASING = Object.freeze({
  linear: t => clamp01(t),
  easyEase: t => { const x = clamp01(t); return x * x * (3 - 2 * x) },
  easeOutExpo: t => { const x = clamp01(t); return x === 1 ? 1 : 1 - Math.pow(2, -10 * x) },
  overshoot: t => { const x = clamp01(t) - 1; const s = 1.70158; return 1 + (s + 1) * x * x * x + s * x * x },
  elastic: t => {
    const x = clamp01(t)
    if (x === 0 || x === 1) return x
    return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1
  },
})

export function evaluateCubicBezier(t, x1 = 0.42, y1 = 0, x2 = 0.58, y2 = 1) {
  const targetX = clamp01(t)
  if (targetX === 0 || targetX === 1) return targetX
  const cx1 = clamp01(x1)
  const cx2 = clamp01(x2)
  const cy1 = Number.isFinite(Number(y1)) ? Number(y1) : 0
  const cy2 = Number.isFinite(Number(y2)) ? Number(y2) : 1

  const sampleX = u => ((3 * cx1 - 3 * cx2 + 1) * u + (3 * cx2 - 6 * cx1)) * u * u + 3 * cx1 * u
  const sampleDX = u => (3 * (3 * cx1 - 3 * cx2 + 1) * u + 2 * (3 * cx2 - 6 * cx1)) * u + 3 * cx1
  const sampleY = u => ((3 * cy1 - 3 * cy2 + 1) * u + (3 * cy2 - 6 * cy1)) * u * u + 3 * cy1 * u

  let lo = 0, hi = 1, u = targetX
  for (let i = 0; i < 8; i++) {
    const err = sampleX(u) - targetX
    if (Math.abs(err) < 1e-6) return sampleY(u)
    const dx = sampleDX(u)
    if (Math.abs(dx) < 1e-6) break
    u = Math.max(lo, Math.min(hi, u - err / dx))
  }
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5
    const x = sampleX(mid)
    if (Math.abs(x - targetX) < 1e-6) return sampleY(mid)
    if (x < targetX) lo = mid
    else hi = mid
  }
  return sampleY((lo + hi) * 0.5)
}

export function evaluateKeyframeTrack(keyframes = [], timeSec = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return 0
  const sorted = keyframes
    .filter(kf => kf && Number.isFinite(Number(kf.time)) && Number.isFinite(Number(kf.value)))
    .map(kf => ({ ...kf, time: Number(kf.time), value: Number(kf.value) }))
    .sort((a, b) => a.time - b.time)
  if (sorted.length === 0) return 0

  const t = Number.isFinite(Number(timeSec)) ? Number(timeSec) : 0
  if (t <= sorted[0].time) return sorted[0].value
  if (t >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value

  let left = sorted[0]
  let right = sorted[sorted.length - 1]
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].time && t <= sorted[i + 1].time) {
      left = sorted[i]
      right = sorted[i + 1]
      break
    }
  }
  if (left.easing === 'hold' || right.time <= left.time) return left.value
  const u = clamp01((t - left.time) / (right.time - left.time))
  let eased = u
  if (Array.isArray(left.bezier) && left.bezier.length === 4) {
    eased = evaluateCubicBezier(u, left.bezier[0], left.bezier[1], left.bezier[2], left.bezier[3])
  } else if (typeof left.easing === 'string' && typeof EASING[left.easing] === 'function') {
    eased = EASING[left.easing](u)
  }
  return left.value + (right.value - left.value) * eased
}

export function evaluateAeParticles(timeSec = 0, params = {}, seed = 1) {
  const t = Math.max(0, Number.isFinite(Number(timeSec)) ? Number(timeSec) : 0)
  const count = Math.max(1, Math.min(200, Math.round(Number(params.count) || 24)))
  const lifetimeSec = Math.max(0.1, Math.min(10, Number(params.lifetimeSec) || 1.2))
  const spreadDeg = Math.max(0, Math.min(360, Number.isFinite(Number(params.spreadDeg)) ? Number(params.spreadDeg) : 360))
  const speedPx = Math.max(1, Math.min(2000, Number(params.speedPx) || 140))
  const gravityPx = Math.max(-1000, Math.min(1000, Number.isFinite(Number(params.gravityPx)) ? Number(params.gravityPx) : 40))
  const originX = Number.isFinite(Number(params.originX)) ? Number(params.originX) : 0
  const originY = Number.isFinite(Number(params.originY)) ? Number(params.originY) : 0
  const sizePx = Math.max(1, Math.min(64, Number(params.sizePx) || 4))
  const color = typeof params.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(params.color) ? params.color : '#38bdf8'
  const baseAngleRad = ((Number(params.angleDeg) || -90) * Math.PI) / 180
  const spreadRad = (spreadDeg * Math.PI) / 180

  const particles = []
  for (let i = 0; i < count; i++) {
    const phase = seededUnit(seed, i * 5) * lifetimeSec
    const age = (t + phase) % lifetimeSec
    const life01 = clamp01(age / lifetimeSec)
    const angle = baseAngleRad + (seededUnit(seed, i * 5 + 1) - 0.5) * spreadRad
    const speed = speedPx * (0.45 + 0.85 * seededUnit(seed, i * 5 + 2))
    const vx = Math.cos(angle) * speed
    const vy = Math.sin(angle) * speed
    const x = originX + vx * age
    const y = originY + vy * age + 0.5 * gravityPx * age * age
    const opacity = clamp01(Math.sin(life01 * Math.PI) * 1.15)
    const scale = (0.5 + 0.7 * seededUnit(seed, i * 5 + 3)) * (1 - 0.4 * life01)
    const rotation = (seededUnit(seed, i * 5 + 4) * 360 + age * 120) % 360
    particles.push({ id: i, x, y, vx, vy, age, life01, opacity, scale, sizePx: sizePx * scale, rotation, color })
  }
  return particles
}

export const MOTION_RECIPE_CATALOG = Object.freeze({
  stagger: {
    id: 'stagger', blendMode: 'replace', priority: 10, easing: 'easyEase',
    defaults: { itemCount: 4, staggerSpan: 0.45, distancePx: 28 },
    bounds: { itemCount: [1, 32], staggerSpan: [0.05, 0.9], distancePx: [0, 240] },
  },
  anticipation: {
    id: 'anticipation', blendMode: 'additive', priority: 20, easing: 'overshoot',
    defaults: { windupRatio: 0.22, pullbackDeg: -14, strikeDeg: 22 },
    bounds: { windupRatio: [0.05, 0.45], pullbackDeg: [-45, 0], strikeDeg: [0, 60] },
  },
  followThrough: {
    id: 'followThrough', blendMode: 'additive', priority: 25, easing: 'elastic',
    defaults: { damping: 0.75, lagPhase: 0.14, amplitudeDeg: 14 },
    bounds: { damping: [0.1, 1], lagPhase: [0, 0.5], amplitudeDeg: [0, 45] },
  },
  beatPop: {
    id: 'beatPop', blendMode: 'multiply', priority: 30, easing: 'easeOutExpo',
    defaults: { bpm: 120, scaleBoost: 0.12, glowBoost: 0.8 },
    bounds: { bpm: [40, 240], scaleBoost: [0, 0.6], glowBoost: [0, 2] },
  },
  secondaryMotion: {
    id: 'secondaryMotion', blendMode: 'additive', priority: 15, easing: 'linear',
    defaults: { frequencyHz: 1.8, phaseOffset: 0.35, amplitudeDeg: 8 },
    bounds: { frequencyHz: [0.2, 8], phaseOffset: [0, 6.28], amplitudeDeg: [0, 30] },
  },
  idleBreathing: {
    id: 'idleBreathing', blendMode: 'additive', priority: 5, easing: 'easyEase',
    defaults: { cycleSec: 3.0, chestLiftPx: 2.5, shoulderDeg: 2.5 },
    bounds: { cycleSec: [1, 8], chestLiftPx: [0, 12], shoulderDeg: [0, 10] },
  },
  walkCycle: {
    id: 'walkCycle', blendMode: 'replace', priority: 40, easing: 'linear',
    defaults: { strideHz: 1.4, legSwingDeg: 32, armSwingDeg: 26, bouncePx: 4 },
    bounds: { strideHz: [0.4, 4], legSwingDeg: [5, 52], armSwingDeg: [5, 50], bouncePx: [0, 14] },
  },
  turn: {
    id: 'turn', blendMode: 'override', priority: 50, easing: 'easyEase',
    defaults: { headLeadDeg: 18, chestFollowDeg: 10 },
    bounds: { headLeadDeg: [-30, 30], chestFollowDeg: [-20, 20] },
  },
  gesture: {
    id: 'gesture', blendMode: 'override', priority: 45, easing: 'overshoot',
    defaults: { arm: 'R', shoulderDeg: -48, elbowDeg: -38 },
    bounds: { shoulderDeg: [-75, 75], elbowDeg: [-95, 45] },
  },
})

export const AE_EFFECT_CATALOG = Object.freeze({
  aeGlow: {
    id: 'aeGlow', label: 'AE 辉光 (Glow)',
    defaults: { stdDeviation: 6, intensity: 1.25, color: '#38bdf8' },
    bounds: { stdDeviation: [0.5, 24], intensity: [0.1, 3.0] },
  },
  aeStrokeGlow: {
    id: 'aeStrokeGlow', label: 'AE 描边发光与路径描绘 (Stroke Glow / Trim Path)',
    defaults: { pathLength: 420, strokeWidth: 3.5, color: '#f472b6', glowStd: 4 },
    bounds: { pathLength: [20, 4000], strokeWidth: [1, 20], glowStd: [0, 16] },
  },
  aeTextCharReveal: {
    id: 'aeTextCharReveal', label: 'AE 文字逐字入场 (Kinetic Char Reveal)',
    defaults: { staggerPerChar: 0.04, yOffsetPx: 22, blurPx: 6 },
    bounds: { staggerPerChar: [0.01, 0.2], yOffsetPx: [0, 80], blurPx: [0, 20] },
  },
  aeElasticOvershoot: {
    id: 'aeElasticOvershoot', label: 'AE 弹性过冲入场 (Elastic Overshoot)',
    defaults: { startScale: 0.4, endScale: 1.0, overshootAmp: 1.16 },
    bounds: { startScale: [0.05, 1], endScale: [0.2, 2], overshootAmp: [1, 1.5] },
  },
  aeMaskTransition: {
    id: 'aeMaskTransition', label: 'AE 遮罩转场 (Mask Iris / Wipe)',
    defaults: { mode: 'iris', featherPx: 8 },
    bounds: { featherPx: [0, 40] },
  },
  aeMotionSlice: {
    id: 'aeMotionSlice', label: 'AE 动画切片 (Staggered Kinetic Motion Slice)',
    defaults: { sliceCount: 6, angleDeg: -14, staggerSpan: 0.35, offsetPx: 140 },
    bounds: { sliceCount: [2, 16], angleDeg: [-45, 45], staggerSpan: [0.05, 0.8], offsetPx: [20, 600] },
  },
  aeSplitWipe: {
    id: 'aeSplitWipe', label: 'AE 双向切片转场 (Split-Cut Transition)',
    defaults: { angleDeg: 18, splitGapPx: 6 },
    bounds: { angleDeg: [-45, 45], splitGapPx: [0, 32] },
  },
})

export function evaluateMotionRecipe(recipeId, timeSec, params = {}, seed = 1) {
  const def = (typeof recipeId === 'string' && Object.prototype.hasOwnProperty.call(MOTION_RECIPE_CATALOG, recipeId)) ? MOTION_RECIPE_CATALOG[recipeId] : null
  if (!def) throw new Error(`unknown motion recipe: ${recipeId}`)
  const cfg = clampParamsToBounds(def, params)
  const t = Math.max(0, Number.isFinite(Number(timeSec)) ? Number(timeSec) : 0)
  const seedShift = ((Math.abs(Number(seed) || 1) % 97) / 97) * 0.25

  if (recipeId === 'walkCycle') {
    const ph = t * cfg.strideHz * Math.PI * 2 + seedShift
    const s = Math.sin(ph)
    const c = Math.cos(ph)
    const lKnee = Math.max(0, -c) * 42
    const rKnee = Math.max(0, c) * 42
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      joints: {
        pelvis: { translation: { x: 0, y: -Math.abs(s) * cfg.bouncePx }, rotation: s * 3 },
        'hip.L': { rotation: s * cfg.legSwingDeg },
        'knee.L': { rotation: lKnee },
        'ankle.L': { rotation: -s * 12 },
        'hip.R': { rotation: -s * cfg.legSwingDeg },
        'knee.R': { rotation: rKnee },
        'ankle.R': { rotation: s * 12 },
        'shoulder.L': { rotation: -s * cfg.armSwingDeg },
        'elbow.L': { rotation: -18 - Math.max(0, s) * 14 },
        'shoulder.R': { rotation: s * cfg.armSwingDeg },
        'elbow.R': { rotation: -18 - Math.max(0, -s) * 14 },
        head: { rotation: c * 2.5 },
      },
    }
  }
  if (recipeId === 'idleBreathing') {
    const ph = (t / cfg.cycleSec) * Math.PI * 2
    const b = Math.sin(ph)
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      joints: {
        chest: { translation: { x: 0, y: -b * cfg.chestLiftPx } },
        'shoulder.L': { rotation: -b * cfg.shoulderDeg },
        'shoulder.R': { rotation: b * cfg.shoulderDeg },
        head: { rotation: b * 1.4 },
      },
    }
  }
  if (recipeId === 'secondaryMotion') {
    const ph = t * cfg.frequencyHz * Math.PI * 2 + cfg.phaseOffset
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      joints: {
        neck: { rotation: Math.sin(ph) * (cfg.amplitudeDeg * 0.4) },
        head: { rotation: Math.sin(ph - 0.4) * cfg.amplitudeDeg },
      },
    }
  }
  if (recipeId === 'beatPop') {
    const beatPos = (t * (cfg.bpm / 60)) % 1
    const pulse = Math.pow(1 - beatPos, 3)
    const sc = 1 + pulse * cfg.scaleBoost
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      pulse,
      joints: {
        root: { scale: { x: sc, y: sc } },
      },
    }
  }
  if (recipeId === 'gesture') {
    const arm = cfg.arm === 'L' ? 'L' : 'R'
    const e = EASING.overshoot(clamp01(t / 0.6))
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      joints: {
        [`shoulder.${arm}`]: { rotation: cfg.shoulderDeg * e },
        [`elbow.${arm}`]: { rotation: cfg.elbowDeg * e },
      },
    }
  }
  if (recipeId === 'turn') {
    const e = EASING.easyEase(clamp01(t))
    return {
      recipeId, blendMode: def.blendMode, priority: def.priority,
      joints: {
        head: { rotation: cfg.headLeadDeg * e },
        chest: { rotation: cfg.chestFollowDeg * e },
      },
    }
  }
  // stagger / anticipation / followThrough generic envelope
  const norm = clamp01(t)
  const val = EASING[def.easing](norm)
  return { recipeId, blendMode: def.blendMode, priority: def.priority, value: val, joints: {} }
}

export function composeRigRecipes(layers = [], timeSec = 0, seed = 1) {
  const evaluated = layers
    .map(l => evaluateMotionRecipe(l.recipeId, timeSec, l.params, seed))
    .sort((a, b) => a.priority - b.priority)

  const combined = {}
  for (const layer of evaluated) {
    for (const [joint, delta] of Object.entries(layer.joints || {})) {
      const cur = combined[joint] || { rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 } }
      if (layer.blendMode === 'replace' || layer.blendMode === 'override') {
        combined[joint] = {
          rotation: delta.rotation ?? cur.rotation,
          translation: { x: delta.translation?.x ?? cur.translation.x, y: delta.translation?.y ?? cur.translation.y },
          scale: { x: delta.scale?.x ?? cur.scale.x, y: delta.scale?.y ?? cur.scale.y },
        }
      } else if (layer.blendMode === 'additive') {
        combined[joint] = {
          rotation: cur.rotation + (delta.rotation || 0),
          translation: { x: cur.translation.x + (delta.translation?.x || 0), y: cur.translation.y + (delta.translation?.y || 0) },
          scale: { x: cur.scale.x, y: cur.scale.y },
        }
      } else if (layer.blendMode === 'multiply') {
        combined[joint] = {
          rotation: cur.rotation,
          translation: cur.translation,
          scale: { x: cur.scale.x * (delta.scale?.x ?? 1), y: cur.scale.y * (delta.scale?.y ?? 1) },
        }
      }
    }
  }
  return combined
}

export function evaluateAeEffectFrame(effectId, progress01, params = {}) {
  const def = (typeof effectId === 'string' && Object.prototype.hasOwnProperty.call(AE_EFFECT_CATALOG, effectId)) ? AE_EFFECT_CATALOG[effectId] : null
  if (!def) throw new Error(`unknown AE effect: ${effectId}`)
  const cfg = clampParamsToBounds(def, params)
  const p = clamp01(progress01)
  if (effectId === 'aeGlow') {
    const pulse = 0.65 + 0.35 * Math.sin(p * Math.PI * 2)
    return {
      effectId,
      stdDeviation: cfg.stdDeviation * pulse,
      intensity: cfg.intensity * pulse,
      floodOpacity: clamp01(0.35 * cfg.intensity * pulse),
      color: cfg.color,
    }
  }
  if (effectId === 'aeStrokeGlow') {
    const drawn = EASING.easeOutExpo(p) * cfg.pathLength
    return {
      effectId,
      strokeDasharray: cfg.pathLength,
      strokeDashoffset: Math.max(0, cfg.pathLength - drawn),
      strokeWidth: cfg.strokeWidth,
      glowStd: cfg.glowStd * (0.7 + 0.3 * Math.sin(p * Math.PI)),
      color: cfg.color,
    }
  }
  if (effectId === 'aeElasticOvershoot') {
    const rawE = EASING.elastic(p)
    const ampGain = (cfg.overshootAmp - 1) / 0.16
    const e = rawE > 1 ? 1 + (rawE - 1) * ampGain : rawE
    const scale = cfg.startScale + (cfg.endScale - cfg.startScale) * e
    return { effectId, scale, opacity: clamp01(p * 3), overshootAmp: cfg.overshootAmp }
  }
  if (effectId === 'aeTextCharReveal') {
    const text = typeof params.text === 'string' && params.text.length > 0 ? params.text : null
    const charCount = text ? text.length : Math.max(1, Math.min(128, Math.round(Number(params.charCount) || 8)))
    const span = Math.min(0.85, Math.max(0.05, (charCount - 1) * cfg.staggerPerChar))
    const chars = []
    for (let i = 0; i < charCount; i++) {
      const start = charCount > 1 ? (i / (charCount - 1)) * span : 0
      const localP = clamp01((p - start) / Math.max(0.05, 1 - span))
      const eased = EASING.easeOutExpo(localP)
      chars.push({
        index: i,
        char: text ? text[i] : '',
        progress: localP,
        opacity: clamp01(localP * 2.2),
        translateY: (1 - eased) * cfg.yOffsetPx,
        blurPx: (1 - eased) * cfg.blurPx,
        scale: 0.92 + 0.08 * eased,
      })
    }
    return { effectId, progress: p, staggerPerChar: cfg.staggerPerChar, yOffsetPx: cfg.yOffsetPx, blurPx: cfg.blurPx, chars }
  }
  if (effectId === 'aeMotionSlice') {
    const count = Math.round(cfg.sliceCount)
    const slices = []
    for (let i = 0; i < count; i++) {
      const start = count > 1 ? (i / (count - 1)) * cfg.staggerSpan : 0
      const localP = clamp01((p - start) / Math.max(0.05, 1 - cfg.staggerSpan))
      const eased = EASING.easeOutExpo(localP)
      const dir = i % 2 === 0 ? 1 : -1
      slices.push({ index: i, offsetX: dir * (1 - eased) * cfg.offsetPx, opacity: clamp01(localP * 2.5) })
    }
    return { effectId, angleDeg: cfg.angleDeg, slices }
  }
  if (effectId === 'aeMaskTransition') {
    const eased = EASING.easeOutExpo(p)
    const radiusPct = eased * 120
    const wipePct = eased * 100
    const mode = cfg.mode === 'wipeLeft' || cfg.mode === 'wipeRight' || cfg.mode === 'radial' ? cfg.mode : 'iris'
    const clipPath = mode === 'wipeLeft'
      ? `inset(0 ${(100 - wipePct).toFixed(2)}% 0 0)`
      : mode === 'wipeRight'
        ? `inset(0 0 0 ${(100 - wipePct).toFixed(2)}%)`
        : `circle(${radiusPct.toFixed(2)}% at 50% 50%)`
    return { effectId, mode, radiusPct, wipePct, featherPx: cfg.featherPx, clipPath }
  }
  return { effectId, progress: p, splitGapPx: (1 - EASING.easeOutExpo(p)) * cfg.splitGapPx }
}

export function buildRigStreetWalkHtml({
  width = 640,
  height = 360,
  fps = 24,
  durationSec = 2,
  title = 'DSH RIG STREET WALK',
  subtitle = 'AE Kinetic Slice & Rigged Kinematics',
  seed = 7,
} = {}) {
  const safeWidth = Math.max(16, Math.min(4096, Math.round(Number(width) || 640)))
  const safeHeight = Math.max(16, Math.min(4096, Math.round(Number(height) || 360)))
  const safeFps = Math.max(1, Math.min(120, Number(fps) || 24))
  const safeDuration = Math.max(0.1, Math.min(600, Number(durationSec) || 2))
  const safeTitle = escapeHtml(title)
  const safeSubtitle = escapeHtml(subtitle)

  // Pre-compute deterministic frame SVG snapshots or embed client-side deterministic evaluator
  const framesData = []
  const totalFrames = Math.max(1, Math.min(300000, Math.ceil(safeDuration * safeFps)))
  for (let f = 0; f < totalFrames; f++) {
    const t = f / safeFps
    const p = totalFrames > 1 ? f / (totalFrames - 1) : 1
    const jointOverrides = composeRigRecipes([
      { recipeId: 'walkCycle', params: { strideHz: 1.5, legSwingDeg: 32, armSwingDeg: 26, bouncePx: 5 } },
      { recipeId: 'idleBreathing', params: { cycleSec: 2.5, chestLiftPx: 2.5, shoulderDeg: 2 } },
      { recipeId: 'secondaryMotion', params: { frequencyHz: 2.2, amplitudeDeg: 4 } },
    ], t, seed)
    const pose = evaluateRigPose(DEFAULT_HUMANOID_RIG, jointOverrides)
    const glow = evaluateAeEffectFrame('aeGlow', p)
    const slice = evaluateAeEffectFrame('aeMotionSlice', Math.min(1, p * 2.2), { sliceCount: 5, offsetPx: 120 })
    const stroke = evaluateAeEffectFrame('aeStrokeGlow', Math.min(1, p * 1.8), { pathLength: 360 })
    const particles = evaluateAeParticles(t, { count: 14, originX: 140 + p * (safeWidth - 280), originY: safeHeight - 74, speedPx: 85, spreadDeg: 140, angleDeg: -90, lifetimeSec: 0.9 }, seed)
    framesData.push({ t, pose, glow, slice, stroke, particles, walkX: 140 + p * (safeWidth - 280) })
  }

  const serializedFrames = JSON.stringify(framesData.map((fd, idx) => ({
    idx,
    t: fd.t,
    glowStd: fd.glow.stdDeviation,
    dashOffset: fd.stroke.strokeDashoffset,
    slices: fd.slice.slices,
    particles: fd.particles.map(pt => ({ x: Number(pt.x.toFixed(1)), y: Number(pt.y.toFixed(1)), r: Number(pt.sizePx.toFixed(1)), o: Number(pt.opacity.toFixed(2)), c: pt.color })),
    rigSvg: renderRiggedCharacterSvg(fd.pose, { rootX: fd.walkX, rootY: safeHeight - 64, scale: 1.15 }),
  }))).replace(/<\/script/gi, '<\\/script')

  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:#090d16;font-family:system-ui,sans-serif;}
  svg{display:block;width:${safeWidth}px;height:${safeHeight}px;}
</style></head>
<body>
<svg id="stage" viewBox="0 0 ${safeWidth} ${safeHeight}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b1224"/><stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <filter id="aeGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur id="glowBlur" stdDeviation="6" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${safeWidth}" height="${safeHeight}" fill="url(#sky)"/>
  <g id="streetLines" stroke="#334155" stroke-width="2">
    <line x1="0" y1="${safeHeight - 64}" x2="${safeWidth}" y2="${safeHeight - 64}" stroke="#38bdf8" stroke-width="2.5"/>
  </g>
  <g id="slicesLayer"></g>
  <g id="particlesLayer" filter="url(#aeGlowFilter)"></g>
  <g id="rigLayer"></g>
  <path id="aeTrimPath" d="M 32 48 L ${safeWidth - 32} 48" fill="none" stroke="#f472b6" stroke-width="3" filter="url(#aeGlowFilter)" stroke-dasharray="360" stroke-dashoffset="360"/>
  <text x="32" y="38" fill="#f8fafc" font-size="18" font-weight="700" letter-spacing="2" filter="url(#aeGlowFilter)">${safeTitle}</text>
  <text x="32" y="72" fill="#94a3b8" font-size="12">${safeSubtitle}</text>
</svg>
<script>
const RIG_FRAMES = ${serializedFrames};
window.renderAt = (t) => {
  const safeT = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
  const idx = Math.max(0, Math.min(RIG_FRAMES.length - 1, Math.round(safeT * ${safeFps} + 1e-9)));
  const fr = RIG_FRAMES[idx];
  document.getElementById('glowBlur').setAttribute('stdDeviation', fr.glowStd.toFixed(2));
  document.getElementById('aeTrimPath').setAttribute('stroke-dashoffset', fr.dashOffset.toFixed(2));
  document.getElementById('rigLayer').innerHTML = fr.rigSvg;
  const sliceH = Math.ceil(${safeHeight} / fr.slices.length);
  document.getElementById('slicesLayer').innerHTML = fr.slices.map((s, i) =>
    '<rect x="' + (s.offsetX).toFixed(1) + '" y="' + (i * sliceH) + '" width="120" height="' + (sliceH - 4) + '" fill="rgba(56,189,248,0.08)" opacity="' + s.opacity.toFixed(2) + '"/>'
  ).join('');
  document.getElementById('particlesLayer').innerHTML = fr.particles.map(pt =>
    '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="' + pt.r + '" fill="' + pt.c + '" opacity="' + pt.o + '"/>'
  ).join('');
};
window.renderFrame = window.renderAt;
window.renderAt(0);
</script>
</body>
</html>`
}

