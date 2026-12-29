/**
 * Disney's 12 Principles of Animation — Deterministic Runtime Module.
 *
 * Pure, frame-accurate mathematical evaluators (no Math.random / Date.now).
 * Complements `spring-motion-primitives.js`, `keyframe-curves.js`, and
 * `ae-motion-fx.js` with a unified catalog and callable helpers for all 12 principles.
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d)

export const ANIMATION_PRINCIPLES = Object.freeze([
  Object.freeze({
    id: 'squash-and-stretch',
    index: 1,
    nameEn: 'Squash and Stretch',
    nameZh: '挤压与拉伸',
    summary: '通过保持体积恒定（scaleX * scaleY = 1）的形变传达重量、弹性与速度感。',
    whenToUse: '落地撞击、弹窗弹出、标题急停回弹、弹性图标。',
    defaultParams: Object.freeze({ impactAt: 0.5, width: 0.14, amplitude: 0.25 }),
    relatedModules: Object.freeze(['lib/spring-motion-primitives.js']),
  }),
  Object.freeze({
    id: 'anticipation',
    index: 2,
    nameEn: 'Anticipation',
    nameZh: '预备动作',
    summary: '主动作发生前先向反方向短暂蓄力，提示观众接下来的运动方向。',
    whenToUse: '起跳、卡片飞出、镜头急推、转场甩出前。',
    defaultParams: Object.freeze({ actionAt: 0.4, windupDuration: 0.18, pullBack: 0.18 }),
    relatedModules: Object.freeze(['lib/ae-motion-fx.js']),
  }),
  Object.freeze({
    id: 'staging',
    index: 3,
    nameEn: 'Staging',
    nameZh: '构图与演出',
    summary: '通过安全边距、焦点位置、对比度与三分线布局让核心信息一眼可读。',
    whenToUse: '每个分镜的首帧与定格帧构图校验。',
    defaultParams: Object.freeze({ paddingRatio: 0.08, minContrast: 4.5 }),
    relatedModules: Object.freeze(['lib/pre-render-audit.js']),
  }),
  Object.freeze({
    id: 'straight-ahead-pose-to-pose',
    index: 4,
    nameEn: 'Straight Ahead Action and Pose to Pose',
    nameZh: '逐帧直绘与关键姿势',
    summary: '关键帧定义起止与过渡姿势（Pose to Pose），支持停顿保持（hold）与插值。',
    whenToUse: '分镜节奏编排、角色/UI 多段状态切换。',
    defaultParams: Object.freeze({ defaultHoldRatio: 0.15 }),
    relatedModules: Object.freeze(['lib/director.js', 'lib/sequence-composer.js']),
  }),
  Object.freeze({
    id: 'follow-through-overlapping',
    index: 5,
    nameEn: 'Follow Through and Overlapping Action',
    nameZh: '跟随与重叠动作',
    summary: '主体停下后附属层级按阻尼和相位延迟继续运动并逐渐收稳。',
    whenToUse: '多行文字、徽标角标、披风/粒子拖尾、卡片组进场。',
    defaultParams: Object.freeze({ lagStepSec: 0.06, damping: 0.82 }),
    relatedModules: Object.freeze(['lib/ae-motion-fx.js', 'lib/spring-motion-primitives.js']),
  }),
  Object.freeze({
    id: 'slow-in-slow-out',
    index: 6,
    nameEn: 'Slow In and Slow Out',
    nameZh: '慢入慢出',
    summary: '起止阶段减速、中段加速，避免机械式匀速线性移动。',
    whenToUse: '几乎所有位移、缩放、透明度与相机推拉。',
    defaultParams: Object.freeze({ easeIn: 2.2, easeOut: 2.2 }),
    relatedModules: Object.freeze(['lib/keyframe-curves.js']),
  }),
  Object.freeze({
    id: 'arcs',
    index: 7,
    nameEn: 'Arcs',
    nameZh: '弧线运动',
    summary: '自然物体与镜头沿平滑弧线运动而非僵硬直线，并返回切线朝向角。',
    whenToUse: '图标飞入、相机环绕、转场路径、粒子抛物线。',
    defaultParams: Object.freeze({ lift: 48, bend: 0 }),
    relatedModules: Object.freeze(['lib/ae-smooth-transitions.js']),
  }),
  Object.freeze({
    id: 'secondary-action',
    index: 8,
    nameEn: 'Secondary Action',
    nameZh: '次要动作',
    summary: '与主动作同步的克制辅助动效，增强层次感而不抢主焦点。',
    whenToUse: '主标题落位时的微弱扫光、呼吸描边、角标轻摆。',
    defaultParams: Object.freeze({ freqHz: 2.0, amplitude: 0.08 }),
    relatedModules: Object.freeze(['lib/ae-motion-fx.js', 'lib/graphic-ae-distillation.js']),
  }),
  Object.freeze({
    id: 'timing',
    index: 9,
    nameEn: 'Timing',
    nameZh: '节奏与时间分布',
    summary: '用帧数与帧间距分布（spacing）定义物体重量、情绪与段落节拍。',
    whenToUse: '镜内状态变化、节拍卡点、轻重物体速度分级。',
    defaultParams: Object.freeze({ fps: 30, weight: 'normal' }),
    relatedModules: Object.freeze(['lib/audio-analysis.js', 'lib/director.js']),
  }),
  Object.freeze({
    id: 'exaggeration',
    index: 10,
    nameEn: 'Exaggeration',
    nameZh: '夸张',
    summary: '围绕中性基准值适度放大关键变化并加硬边界，避免平淡或失控。',
    whenToUse: '强强调字效、撞击峰值、反差切换。',
    defaultParams: Object.freeze({ factor: 1.25, pivot: 0, clampMin: -2, clampMax: 2 }),
    relatedModules: Object.freeze(['lib/kinetic-primitives.js']),
  }),
  Object.freeze({
    id: 'solid-drawing',
    index: 11,
    nameEn: 'Solid Drawing',
    nameZh: '立体感与结构一致',
    summary: '检查缩放、斜切、旋转与景深层次，防止纸片化畸变与极端变形。',
    whenToUse: '2.5D/3D 卡片翻转、透视分镜与图层堆叠校验。',
    defaultParams: Object.freeze({ maxSkewDeg: 24, maxAspectDrift: 2.2 }),
    relatedModules: Object.freeze(['lib/threejs-renderer.js', 'lib/blender-renderer.js']),
  }),
  Object.freeze({
    id: 'appeal',
    index: 12,
    nameEn: 'Appeal',
    nameZh: '吸引力与观感平衡',
    summary: '对对比度、焦点数量、节奏多样性与过冲克制度做启发式评分。',
    whenToUse: '交付前风格平衡度参考（启发式评估，非主观审美保证）。',
    defaultParams: Object.freeze({ idealFocalCount: 1, maxOvershootPct: 18 }),
    relatedModules: Object.freeze(['lib/design-engineer.js', 'lib/pre-render-audit.js']),
  }),
])

export const ANIMATION_PRINCIPLE_BY_ID = Object.freeze(
  Object.fromEntries(ANIMATION_PRINCIPLES.map(p => [p.id, p])),
)

/** 1. Squash and Stretch — volume-preserving (scaleX * scaleY === 1). */
export function squashAndStretch(tSec = 0, { impactAt = 0.5, width = 0.14, amplitude = 0.25 } = {}) {
  const t = num(tSec, 0)
  const center = num(impactAt, 0.5)
  const sigma = Math.max(0.01, num(width, 0.14))
  const amp = clamp(num(amplitude, 0.25), -0.45, 0.45)
  const z = (t - center) / sigma
  const bell = Math.exp(-0.5 * z * z)
  const squash = amp * bell
  const scaleY = Math.max(0.45, 1 - squash)
  const scaleX = 1 / scaleY
  return {
    scaleX: Number(scaleX.toFixed(5)),
    scaleY: Number(scaleY.toFixed(5)),
    volumeProduct: Number((scaleX * scaleY).toFixed(6)),
    energy: Number(bell.toFixed(5)),
  }
}

/** 2. Anticipation — opposite-direction windup before actionAt. */
export function anticipation(tSec = 0, { actionAt = 0.4, windupDuration = 0.18, pullBack = 0.18 } = {}) {
  const t = num(tSec, 0)
  const start = num(actionAt, 0.4)
  const dur = Math.max(0.01, num(windupDuration, 0.18))
  const pull = Math.abs(num(pullBack, 0.18))
  if (t < start - dur || t >= start) {
    return { offset: 0, phase: t < start - dur ? 'idle' : 'action', progress: 0 }
  }
  const u = clamp((t - (start - dur)) / dur, 0, 1)
  const offset = -pull * Math.sin(u * Math.PI)
  return { offset: Number(offset.toFixed(5)), phase: 'windup', progress: Number(u.toFixed(5)) }
}

/** 3. Staging — safe area, rule-of-thirds proximity, and contrast clarity check. */
export function staging({
  subjectBox = { x: 0, y: 0, width: 100, height: 100 },
  frameWidth = 1920,
  frameHeight = 1080,
  paddingRatio = 0.08,
  contrastRatio = 7,
  minContrast = 4.5,
} = {}) {
  const fw = Math.max(1, num(frameWidth, 1920))
  const fh = Math.max(1, num(frameHeight, 1080))
  const padX = fw * clamp(num(paddingRatio, 0.08), 0, 0.4)
  const padY = fh * clamp(num(paddingRatio, 0.08), 0, 0.4)
  const bx = num(subjectBox?.x, 0)
  const by = num(subjectBox?.y, 0)
  const bw = Math.max(0, num(subjectBox?.width, 0))
  const bh = Math.max(0, num(subjectBox?.height, 0))
  const inSafeArea = bx >= padX && by >= padY && bx + bw <= fw - padX && by + bh <= fh - padY
  const cx = (bx + bw / 2) / fw
  const cy = (by + bh / 2) / fh
  const thirdsX = Math.min(Math.abs(cx - 1 / 3), Math.abs(cx - 2 / 3), Math.abs(cx - 0.5))
  const thirdsY = Math.min(Math.abs(cy - 1 / 3), Math.abs(cy - 2 / 3), Math.abs(cy - 0.5))
  const contrastOk = num(contrastRatio, 0) >= num(minContrast, 4.5)
  const issues = [
    ...(!inSafeArea ? ['subject-outside-safe-area'] : []),
    ...(!contrastOk ? ['contrast-below-threshold'] : []),
  ]
  return {
    ok: issues.length === 0,
    inSafeArea,
    contrastOk,
    centerNormalized: { x: Number(cx.toFixed(4)), y: Number(cy.toFixed(4)) },
    thirdsDistance: Number(Math.hypot(thirdsX, thirdsY).toFixed(4)),
    issues,
  }
}

/** 4. Straight Ahead / Pose to Pose — evaluate ordered key poses with hold & ease. */
export function evaluatePoseToPose(poses = [], tSec = 0) {
  if (!Array.isArray(poses) || poses.length === 0) return { value: 0, activePoseIndex: -1, inHold: false }
  const sorted = [...poses].map(p => ({ t: num(p.t, 0), value: num(p.value, 0), hold: Boolean(p.hold) })).sort((a, b) => a.t - b.t)
  const t = num(tSec, 0)
  if (t <= sorted[0].t) return { value: sorted[0].value, activePoseIndex: 0, inHold: sorted[0].hold }
  const last = sorted.length - 1
  if (t >= sorted[last].t) return { value: sorted[last].value, activePoseIndex: last, inHold: sorted[last].hold }
  for (let i = 0; i < last; i++) {
    const a = sorted[i]
    const b = sorted[i + 1]
    if (t >= a.t && t <= b.t) {
      if (a.hold || b.t === a.t) return { value: a.value, activePoseIndex: i, inHold: true }
      const u = clamp((t - a.t) / (b.t - a.t), 0, 1)
      const eased = slowInSlowOut(u)
      return { value: Number(lerp(a.value, b.value, eased).toFixed(5)), activePoseIndex: i, inHold: false }
    }
  }
  return { value: sorted[last].value, activePoseIndex: last, inHold: false }
}

/** 5. Follow Through and Overlapping Action — lagged layer evaluations. */
export function followThroughAndOverlapping(tSec = 0, {
  primaryFn = (t) => clamp(t, 0, 1),
  layers = 3,
  lagStepSec = 0.06,
  damping = 0.82,
} = {}) {
  const t = num(tSec, 0)
  const count = Math.max(1, Math.min(16, Math.round(num(layers, 3))))
  const lag = Math.max(0, num(lagStepSec, 0.06))
  const damp = clamp(num(damping, 0.82), 0.1, 1)
  const out = []
  for (let i = 0; i < count; i++) {
    const layerTime = Math.max(0, t - i * lag)
    const raw = num(primaryFn(layerTime), 0)
    const weight = Math.pow(damp, i)
    out.push({ layer: i, tSec: Number(layerTime.toFixed(4)), weight: Number(weight.toFixed(4)), value: Number((raw * weight).toFixed(5)) })
  }
  return out
}

/** 6. Slow In and Slow Out — symmetric or asymmetric ease curve over [0, 1]. */
export function slowInSlowOut(u = 0, { easeIn = 2.2, easeOut = 2.2 } = {}) {
  const x = clamp(num(u, 0), 0, 1)
  const pIn = Math.max(0.5, num(easeIn, 2.2))
  const pOut = Math.max(0.5, num(easeOut, 2.2))
  const a = Math.pow(x, pIn)
  const b = Math.pow(1 - x, pOut)
  const denom = a + b
  return denom === 0 ? x : Number((a / denom).toFixed(6))
}

/** 7. Arcs — quadratic Bezier arc path with tangent angle in degrees. */
export function arcPath(u = 0, { from = { x: 0, y: 0 }, to = { x: 200, y: 0 }, lift = 48, bend = 0 } = {}) {
  const t = clamp(num(u, 0), 0, 1)
  const x0 = num(from.x, 0)
  const y0 = num(from.y, 0)
  const x2 = num(to.x, 200)
  const y2 = num(to.y, 0)
  const cx = (x0 + x2) / 2 + num(bend, 0)
  const cy = (y0 + y2) / 2 - num(lift, 48)
  const mt = 1 - t
  const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x2
  const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y2
  const dx = 2 * mt * (cx - x0) + 2 * t * (x2 - cx)
  const dy = 2 * mt * (cy - y0) + 2 * t * (y2 - cy)
  const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI)
  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    tangentDeg: Number(angleDeg.toFixed(3)),
    controlPoint: { x: Number(cx.toFixed(4)), y: Number(cy.toFixed(4)) },
  }
}

/** 8. Secondary Action — subtle synced supporting oscillation. */
export function secondaryAction(tSec = 0, { primaryProgress = 0.5, freqHz = 2.0, amplitude = 0.08 } = {}) {
  const t = num(tSec, 0)
  const p = clamp(num(primaryProgress, 0.5), 0, 1)
  const envelope = Math.sin(p * Math.PI)
  const offset = envelope * num(amplitude, 0.08) * Math.sin(2 * Math.PI * num(freqHz, 2.0) * t)
  return { offset: Number(offset.toFixed(5)), envelope: Number(envelope.toFixed(5)) }
}

/** 9. Timing — frame count & weight-calibrated spacing curve. */
export function timingAndSpacing({ durationSec = 0.6, fps = 30, weight = 'normal' } = {}) {
  const safeFps = Math.max(1, Math.round(num(fps, 30)))
  const dur = Math.max(0.05, num(durationSec, 0.6))
  const frameCount = Math.max(2, Math.round(dur * safeFps))
  const curveMap = {
    heavy: { easeIn: 3.4, easeOut: 1.6 },
    normal: { easeIn: 2.2, easeOut: 2.2 },
    snappy: { easeIn: 1.4, easeOut: 3.2 },
    floaty: { easeIn: 1.8, easeOut: 1.8 },
  }
  const curve = curveMap[weight] || curveMap.normal
  const spacing = []
  for (let f = 0; f < frameCount; f++) {
    const u = frameCount === 1 ? 1 : f / (frameCount - 1)
    spacing.push(slowInSlowOut(u, curve))
  }
  return { weight: curveMap[weight] ? weight : 'normal', fps: safeFps, durationSec: dur, frameCount, spacing }
}

/** 10. Exaggeration — controlled push around pivot with hard bounds. */
export function exaggeration(value = 0, { factor = 1.25, pivot = 0, clampMin = -2, clampMax = 2 } = {}) {
  const v = num(value, 0)
  const p = num(pivot, 0)
  const f = num(factor, 1.25)
  const raw = p + (v - p) * f
  const bounded = clamp(raw, num(clampMin, -2), num(clampMax, 2))
  return { value: Number(bounded.toFixed(5)), clamped: bounded !== raw }
}

/** 11. Solid Drawing — 2.5D/3D consistency & distortion guard. */
export function solidDrawing({
  scaleX = 1,
  scaleY = 1,
  skewDeg = 0,
  rotateDeg = 0,
  depthZ = 0,
  maxSkewDeg = 24,
  maxAspectDrift = 2.2,
} = {}) {
  const sx = Math.abs(num(scaleX, 1))
  const sy = Math.abs(num(scaleY, 1))
  const skew = Math.abs(num(skewDeg, 0))
  const aspectDrift = sy === 0 ? Infinity : Math.max(sx / sy, sy / sx)
  const issues = []
  if (sx === 0 || sy === 0) issues.push('degenerate-zero-scale')
  if (skew > num(maxSkewDeg, 24)) issues.push('excessive-skew')
  if (aspectDrift > num(maxAspectDrift, 2.2)) issues.push('extreme-aspect-distortion')
  return {
    ok: issues.length === 0,
    aspectDrift: Number.isFinite(aspectDrift) ? Number(aspectDrift.toFixed(4)) : null,
    rotateDeg: num(rotateDeg, 0),
    depthZ: num(depthZ, 0),
    issues,
  }
}

/** 12. Appeal — transparent heuristic visual balance score (0..100). */
export function appeal({
  contrastRatio = 7,
  focalCount = 1,
  rhythmVariety = 0.75,
  overshootPct = 8,
  idealFocalCount = 1,
  maxOvershootPct = 18,
} = {}) {
  const contrastScore = clamp((num(contrastRatio, 0) / 7) * 30, 0, 30)
  const focalPenalty = Math.abs(num(focalCount, 1) - num(idealFocalCount, 1)) * 10
  const focalScore = clamp(25 - focalPenalty, 0, 25)
  const rhythmScore = clamp(num(rhythmVariety, 0) * 25, 0, 25)
  const over = num(overshootPct, 0)
  const overshootScore = over <= num(maxOvershootPct, 18) ? 20 : clamp(20 - (over - num(maxOvershootPct, 18)) * 1.2, 0, 20)
  const total = Math.round(contrastScore + focalScore + rhythmScore + overshootScore)
  return {
    score: total,
    basis: 'heuristic',
    breakdown: {
      contrast: Math.round(contrastScore),
      focalClarity: Math.round(focalScore),
      rhythmVariety: Math.round(rhythmScore),
      overshootRestraint: Math.round(overshootScore),
    },
  }
}

export function listAnimationPrinciples() {
  return ANIMATION_PRINCIPLES.map(p => ({ ...p }))
}

export function evaluateAnimationPrinciple(id, input = {}) {
  switch (id) {
    case 'squash-and-stretch': return squashAndStretch(input.tSec, input)
    case 'anticipation': return anticipation(input.tSec, input)
    case 'staging': return staging(input)
    case 'straight-ahead-pose-to-pose': return evaluatePoseToPose(input.poses, input.tSec)
    case 'follow-through-overlapping': return followThroughAndOverlapping(input.tSec, input)
    case 'slow-in-slow-out': return { value: slowInSlowOut(input.u, input) }
    case 'arcs': return arcPath(input.u, input)
    case 'secondary-action': return secondaryAction(input.tSec, input)
    case 'timing': return timingAndSpacing(input)
    case 'exaggeration': return exaggeration(input.value, input)
    case 'solid-drawing': return solidDrawing(input)
    case 'appeal': return appeal(input)
    default: throw new Error(`Unknown animation principle: ${id}`)
  }
}

const PRINCIPLE_PROFILES = Object.freeze({
  'snappy-ui': { weight: 'snappy', easeIn: 1.4, easeOut: 3.2, amplitude: 0.12, pullBack: 0.08, lagStepSec: 0.04, factor: 1.1 },
  'editorial-cinema': { weight: 'normal', easeIn: 2.4, easeOut: 2.4, amplitude: 0.06, pullBack: 0.05, lagStepSec: 0.08, factor: 1.05 },
  'bouncy-character': { weight: 'normal', easeIn: 2.0, easeOut: 2.0, amplitude: 0.28, pullBack: 0.22, lagStepSec: 0.06, factor: 1.35 },
  'heavy-impact': { weight: 'heavy', easeIn: 3.4, easeOut: 1.6, amplitude: 0.32, pullBack: 0.16, lagStepSec: 0.05, factor: 1.25 },
})

export function buildTwelvePrinciplesSpec(profile = 'editorial-cinema') {
  const key = (typeof profile === 'string' && Object.prototype.hasOwnProperty.call(PRINCIPLE_PROFILES, profile)) ? profile : 'editorial-cinema'
  const p = PRINCIPLE_PROFILES[key]
  return {
    schemaVersion: 1,
    profile: key,
    principleCount: ANIMATION_PRINCIPLES.length,
    params: { ...p },
    principles: ANIMATION_PRINCIPLES.map(item => ({ id: item.id, index: item.index, nameZh: item.nameZh, nameEn: item.nameEn })),
  }
}
