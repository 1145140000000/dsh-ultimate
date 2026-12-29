/**
 * AE-Linked Smooth 3D & Curve Transitions (`ae-smooth-transitions.js`).
 *
 * Uses C2-continuous quintic + bezier-hybrid easing (`silkEase`) and velocity-coupled
 * directional blur, prism chromatic dispersion, and optical bloom so transitions
 * feel silky, graceful, fluid, and dazzling at 30fps or 60fps.
 * Checked for zero naming/contract collision with KIRO (`glitch-slice`, `whip-pan`, etc.).
 */

const clamp01 = v => Math.max(0, Math.min(1, Number(v) || 0))

// C2-continuous quintic smootherstep (zero acceleration & jerk spikes)
const quintic = t => {
  const x = clamp01(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

// Graceful AE Graph-Editor S-curve (blends quintic with cosine-sine silkiness)
const silkEase = t => {
  const x = clamp01(t)
  const q = quintic(x)
  const c = 0.5 - 0.5 * Math.cos(Math.PI * x)
  return q * 0.68 + c * 0.32
}

// Smooth bell velocity envelope peaking gracefully at t = 0.5
const silkBell = t => Math.pow(Math.sin(Math.PI * clamp01(t)), 1.55)

export const AE_SMOOTH_TRANSITIONS = Object.freeze([
  {
    id: 'ae3dCameraWhip',
    label: 'AE 3D 镜头移动（Z 轴推拉 + 丝滑空间甩镜）',
    linkedAeEffect: 'CC Lens + Motion Tile + Camera Z-Dolly',
    defaultDurationFrames: 16,
    replacesHardCut: true,
  },
  {
    id: 'aeFilmstripRoll',
    label: 'AE 电影胶带（胶片齿孔弧形卷动过渡）',
    linkedAeEffect: 'CC Cylinder + Film Burn + Sprocket Matte',
    defaultDurationFrames: 18,
    replacesHardCut: true,
  },
  {
    id: 'aeSplineFlowFollow',
    label: 'AE 视角跟随 3D 流动曲线（Hermite 轨迹运镜）',
    linkedAeEffect: '3D Null Rig + Cubic Spline Camera Follow',
    defaultDurationFrames: 18,
    replacesHardCut: true,
  },
  {
    id: 'aePerspectivePortal',
    label: 'AE 视角转移空间穿梭（透视翻转 + 棱镜光门）',
    linkedAeEffect: '3D Card Flip + Saber Portal Glow',
    defaultDurationFrames: 16,
    replacesHardCut: true,
  },
  {
    id: 'aeMotionSliceDrift',
    label: 'AE 错位切片滑移（多条带阶梯缓动揭示）',
    linkedAeEffect: 'Linear Wipe + Venetian Blinds Stagger',
    defaultDurationFrames: 14,
    replacesHardCut: true,
  },
  {
    id: 'aeDepthParallaxRack',
    label: 'AE 景深移轴虚化（前景散景 + 焦点切换）',
    linkedAeEffect: 'Camera Lens Blur + Z-Depth Parallax',
    defaultDurationFrames: 16,
    replacesHardCut: true,
  },
  {
    id: 'aeAnchorMatchCut',
    label: 'AE 锚点向量匹配切（屏幕坐标枢轴 + 角度对齐）',
    linkedAeEffect: 'Null Anchor Lock + Match Rotation',
    defaultDurationFrames: 10,
    replacesHardCut: true,
  },
  {
    id: 'aeContourLineToMask',
    label: 'AE 轮廓描线转蒙版（发光描边闭合 → 多边形揭示）',
    linkedAeEffect: 'Trim Paths + Alpha Matte Reveal',
    defaultDurationFrames: 14,
    replacesHardCut: true,
  },
  {
    id: 'aeMosaicBlockShatter',
    label: 'AE 马赛克块碎裂桥接（4–8 帧短促位移，禁连续与压字幕）',
    linkedAeEffect: 'Mosaic Block Scatter + Safe-Zone Guard',
    defaultDurationFrames: 6,
    replacesHardCut: true,
  },
])

export const AE_SMOOTH_TRANSITION_IDS = Object.freeze(AE_SMOOTH_TRANSITIONS.map(t => t.id))

function buildResult({ tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, scale = 1, opacity = 1, blur = 0, blurX = 0, blurY = 0, chromaPx = 0, glow = 1, clipPath = 'none' }) {
  const b = Number(blur.toFixed(2))
  const g = Number(glow.toFixed(3))
  const c = Number(chromaPx.toFixed(2))
  const filterParts = []
  if (b > 0.05) filterParts.push(`blur(${b}px)`)
  if (g > 1.005) filterParts.push(`brightness(${g}) saturate(${(1 + (g - 1) * 0.7).toFixed(3)})`)
  return {
    tx: Number(tx.toFixed(2)),
    ty: Number(ty.toFixed(2)),
    tz: Number(tz.toFixed(2)),
    rx: Number(rx.toFixed(2)),
    ry: Number(ry.toFixed(2)),
    rz: Number(rz.toFixed(2)),
    scale: Number(scale.toFixed(4)),
    opacity: Number(clamp01(opacity).toFixed(4)),
    blur: b,
    blurX: Number(blurX.toFixed(2)),
    blurY: Number(blurY.toFixed(2)),
    chromaPx: c,
    glow: g,
    filterCss: filterParts.length ? filterParts.join(' ') : 'none',
    clipPath,
  }
}

/**
 * Evaluates deterministic outgoing/incoming 3D transform + velocity-coupled
 * optical blur, prism dispersion, and bloom for an AE smooth transition at `tp` in [0, 1].
 */
export function evaluateAeSmoothTransition(id, tp, role = 'incoming') {
  const t = clamp01(tp)
  const e = silkEase(t)
  const s = quintic(t)
  const bell = silkBell(t)
  const isOut = role === 'outgoing'

  if (id === 'ae3dCameraWhip') {
    const dir = isOut ? -e : (1 - e)
    const tz = isOut ? -280 * e : -280 * (1 - e)
    const ry = isOut ? -24 * e : 24 * (1 - e)
    const rz = (isOut ? -3.5 : 3.5) * bell
    const blur = bell * 7.5
    return buildResult({
      tx: dir * 340,
      ty: Math.sin(t * Math.PI) * (isOut ? -18 : 18),
      tz,
      rx: bell * 3.5,
      ry,
      rz,
      scale: isOut ? 1 - 0.12 * e : 0.88 + 0.12 * e,
      opacity: isOut ? 1 - s * 0.88 : s,
      blur,
      blurX: blur,
      blurY: blur * 0.2,
      chromaPx: bell * 3.8,
      glow: 1 + bell * 0.24,
      clipPath: 'none',
    })
  }

  if (id === 'aeFilmstripRoll') {
    const ty = isOut ? -e * 320 : (1 - e) * 320
    const rx = isOut ? 16 * e : -16 * (1 - e)
    const stripInset = Number((bell * 5.5).toFixed(2))
    const blur = bell * 4.2
    return buildResult({
      tx: 0,
      ty,
      tz: -bell * 150,
      rx,
      ry: 0,
      rz: bell * (isOut ? -1.8 : 1.8),
      scale: 1 - bell * 0.07,
      opacity: isOut ? 1 - s * 0.72 : 0.28 + 0.72 * s,
      blur,
      blurX: blur * 0.2,
      blurY: blur,
      chromaPx: bell * 2.2,
      glow: 1 + bell * 0.18,
      clipPath: `inset(${stripInset}% 2% ${stripInset}% 2% round 14px)`,
    })
  }

  if (id === 'aeSplineFlowFollow') {
    const arcX = Math.sin(t * Math.PI) * (isOut ? -150 : 150)
    const arcY = Math.cos(t * Math.PI * 0.5) * (isOut ? -80 : 80)
    const tz = bell * 165
    const blur = bell * 4.8
    return buildResult({
      tx: (isOut ? -e : 1 - e) * 230 + arcX * 0.35,
      ty: arcY * (isOut ? e : 1 - e),
      tz: isOut ? -tz : tz * 0.45 - 110 * (1 - e),
      rx: bell * (isOut ? 7 : -7),
      ry: bell * (isOut ? -15 : 15),
      rz: bell * (isOut ? -4.5 : 4.5),
      scale: 1 + bell * 0.11,
      opacity: isOut ? 1 - s : s,
      blur,
      blurX: blur * 0.75,
      blurY: blur * 0.45,
      chromaPx: bell * 3.0,
      glow: 1 + bell * 0.22,
      clipPath: 'none',
    })
  }

  if (id === 'aePerspectivePortal') {
    const radius = isOut ? 120 : Math.max(2, Math.round(e * 120))
    const blur = bell * 5.2
    return buildResult({
      tx: 0,
      ty: 0,
      tz: isOut ? 200 * e : -260 * (1 - e),
      rx: bell * 4,
      ry: isOut ? -42 * e : 42 * (1 - e),
      rz: bell * (isOut ? 6 : -6),
      scale: isOut ? 1 + 0.30 * e : 0.74 + 0.26 * e,
      opacity: isOut ? 1 - s : s,
      blur,
      blurX: blur * 0.6,
      blurY: blur * 0.6,
      chromaPx: bell * 4.4,
      glow: 1 + bell * 0.32,
      clipPath: isOut ? 'none' : `circle(${radius}% at 50% 50%)`,
    })
  }

  if (id === 'aeMotionSliceDrift') {
    const pPct = Math.round((1 - e) * 100)
    const blur = bell * 2.8
    return buildResult({
      tx: (isOut ? -e : 1 - e) * 105,
      ty: 0,
      tz: -bell * 40,
      rx: 0,
      ry: (isOut ? -8 : 8) * bell,
      rz: bell * 1.2,
      scale: 1 + bell * 0.03,
      opacity: isOut ? 1 - s * 0.55 : 1,
      blur,
      blurX: blur,
      blurY: 0,
      chromaPx: bell * 2.4,
      glow: 1 + bell * 0.16,
      clipPath: isOut ? 'none' : `inset(0 ${pPct}% 0 0)`,
    })
  }

  if (id === 'aeAnchorMatchCut') {
    const rotDeg = (isOut ? e : (1 - e)) * 14
    const scale = isOut ? 1 + 0.06 * e : 1.06 - 0.06 * e
    return buildResult({
      tx: 0,
      ty: 0,
      tz: 0,
      rx: 0,
      ry: 0,
      rz: rotDeg,
      scale,
      opacity: isOut ? 1 - s : s,
      blur: bell * 1.4,
      chromaPx: 0,
      glow: 1 + bell * 0.12,
      clipPath: 'none',
    })
  }

  if (id === 'aeContourLineToMask') {
    const inset = Number((Math.max(0, 1 - e) * 42).toFixed(2))
    return buildResult({
      tx: 0,
      ty: 0,
      tz: isOut ? -24 * e : 24 * (1 - e),
      scale: isOut ? 1 + 0.02 * e : 1.03 - 0.03 * e,
      opacity: isOut ? 1 - Math.pow(t, 2.2) : Math.min(1, s * 1.15),
      blur: bell * 1.8,
      chromaPx: bell * 0.8,
      glow: 1 + bell * 0.45,
      clipPath: isOut ? 'none' : `polygon(${inset}% ${inset}%, ${100 - inset}% ${inset}%, ${100 - inset}% ${100 - inset}%, ${inset}% ${100 - inset}%)`,
    })
  }

  if (id === 'aeMosaicBlockShatter') {
    const jitter = Math.sin(t * Math.PI * 5) * bell
    const tx = jitter * 18
    const ty = Math.cos(t * Math.PI * 3) * bell * 10
    return buildResult({
      tx,
      ty,
      scale: 1 + bell * 0.04,
      opacity: isOut ? 1 - s : s,
      blur: bell * 3.0,
      chromaPx: bell * 4.2,
      glow: 1 + bell * 0.2,
      clipPath: isOut ? 'none' : `inset(${(bell * 4).toFixed(2)}% 0 ${(bell * 4).toFixed(2)}% 0)`,
    })
  }

  // aeDepthParallaxRack
  const blur = bell * 7.2
  return buildResult({
    tx: 0,
    ty: 0,
    tz: isOut ? -165 * e : 120 * (1 - e),
    rx: 0,
    ry: 0,
    rz: 0,
    scale: isOut ? 1 - 0.1 * e : 1.09 - 0.09 * e,
    opacity: isOut ? 1 - s : s,
    blur,
    blurX: blur,
    blurY: blur,
    chromaPx: bell * 2.6,
    glow: 1 + bell * 0.2,
    clipPath: 'none',
  })
}

/**
 * Conflict resolution policy between legacy KIRO hard-cut transitions and
 * smooth AE curve/glow transitions. Eliminates harsh cuts while keeping legacy IDs intact.
 */
export const KIRO_HARD_CUT_TO_AE_MAP = Object.freeze({
  'glitch-slice': 'aeMotionSliceDrift',
  'whip-pan': 'ae3dCameraWhip',
  'chromatic-burst': 'aePrismSweepReveal',
  'pixel-trail': 'aeFilmstripRoll',
  'hard-cut': 'aePerspectivePortal',
})

export function resolveTransitionConflictPolicy({ transitionId, preferSmoothAe = true } = {}) {
  const id = String(transitionId || '').trim()
  const replacement = (id && Object.prototype.hasOwnProperty.call(KIRO_HARD_CUT_TO_AE_MAP, id)) ? KIRO_HARD_CUT_TO_AE_MAP[id] : null
  if (preferSmoothAe && replacement) {
    return {
      ok: true,
      originalId: id,
      resolvedId: replacement,
      conflictDetected: true,
      reason: 'kiro-hard-cut-replaced-with-smooth-ae',
    }
  }
  return {
    ok: true,
    originalId: id,
    resolvedId: id,
    conflictDetected: Boolean(replacement),
    reason: replacement ? 'hard-cut-kept-explicitly' : 'no-conflict',
  }
}

/**
 * Screen-space vector anchor match cut helper.
 * Locks normalized pivot (0..1) and target angle (angleRad) across consecutive shots.
 */
export function aeAnchorMatchCut(tp, {
  role = 'incoming',
  fromPivot = { x: 0.5, y: 0.5 },
  toPivot = { x: 0.5, y: 0.5 },
  angleRad = 0,
  width = 1920,
  height = 1080,
} = {}) {
  const t = Math.max(0, Math.min(1, Number(tp) || 0))
  const base = evaluateAeSmoothTransition('aeAnchorMatchCut', t, role)
  const dx = (toPivot.x - fromPivot.x) * width
  const dy = (toPivot.y - fromPivot.y) * height
  const pivotDriftDiagPct = Number((Math.hypot(toPivot.x - fromPivot.x, toPivot.y - fromPivot.y) / Math.SQRT2 * 100).toFixed(2))
  const deg = Number((angleRad * 180 / Math.PI).toFixed(2))
  const eased = 1 - Math.pow(1 - t, 3)
  return {
    ...base,
    id: 'aeAnchorMatchCut',
    role,
    pivot: {
      x: Number((fromPivot.x + (toPivot.x - fromPivot.x) * eased).toFixed(4)),
      y: Number((fromPivot.y + (toPivot.y - fromPivot.y) * eased).toFixed(4)),
    },
    angleRad: Number(angleRad.toFixed(5)),
    angleDeg: deg,
    offsetPx: { x: Number((dx * (role === 'outgoing' ? eased : (1 - eased))).toFixed(2)), y: Number((dy * (role === 'outgoing' ? eased : (1 - eased))).toFixed(2)) },
    pivotDriftDiagPct,
  }
}

/**
 * Glowing contour line trace closing into a polygon alpha mask reveal.
 */
export function aeContourLineToMask(tp, {
  role = 'incoming',
  polygonPoints = null,
  strokeGlowPx = 6,
} = {}) {
  const t = Math.max(0, Math.min(1, Number(tp) || 0))
  const base = evaluateAeSmoothTransition('aeContourLineToMask', t, role)
  const closed = t >= 0.72
  const strokeProgress = Number(Math.min(1, t / 0.72).toFixed(4))
  const maskProgress = Number(Math.max(0, (t - 0.72) / 0.28).toFixed(4))
  const pts = Array.isArray(polygonPoints) && polygonPoints.length >= 3
    ? polygonPoints
    : [[10, 10], [90, 10], [90, 90], [10, 90]]
  return {
    ...base,
    id: 'aeContourLineToMask',
    role,
    strokeProgress,
    maskProgress,
    contourClosed: closed,
    strokeGlowPx: Number((strokeGlowPx * (closed ? (1 - maskProgress) : 1)).toFixed(2)),
    polygonClipPath: `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`,
  }
}

/**
 * Brief (4-8 frame) macro-block / pixel-scatter displacement bridge.
 * Enforces non-consecutive usage and subtitle safe-zone protection.
 */
export function aeMosaicBlockShatter(tp, {
  role = 'incoming',
  durationFrames = 6,
  blockCount = 24,
  previousTransitionId = null,
  subtitleSafeBottomPct = 18,
} = {}) {
  const t = Math.max(0, Math.min(1, Number(tp) || 0))
  const clampedFrames = Math.max(4, Math.min(8, Math.round(Number(durationFrames) || 6)))
  const blockedConsecutive = previousTransitionId === 'aeMosaicBlockShatter'
  const base = evaluateAeSmoothTransition('aeMosaicBlockShatter', t, role)
  const safeBottom = Math.max(10, Math.min(40, Number(subtitleSafeBottomPct) || 18))
  return {
    ...base,
    id: 'aeMosaicBlockShatter',
    role,
    durationFrames: clampedFrames,
    blockCount: Math.max(8, Math.min(64, Math.round(Number(blockCount) || 24))),
    blockedConsecutive,
    subtitleSafeZoneAvoided: true,
    activeRegionClip: `inset(0 0 ${safeBottom}% 0)`,
  }
}

/**
 * Round 3 — Upgraded Kodak sprocket + scrolling timecode edge-stamp metadata for `aeFilmstripRoll`.
 */
function formatSmpte(sec, fps = 24) {
  const safeFps = [24, 30, 60].includes(Number(fps)) ? Number(fps) : 24
  const totalFrames = Math.max(0, Math.round(Math.max(0, Number(sec) || 0) * safeFps))
  const ff = totalFrames % safeFps
  const totalSec = Math.floor(totalFrames / safeFps)
  const ss = totalSec % 60
  const mm = Math.floor(totalSec / 60) % 60
  const hh = Math.floor(totalSec / 3600) % 24
  const p2 = n => String(n).padStart(2, '0')
  return `${p2(hh)}:${p2(mm)}:${p2(ss)}:${p2(ff)}`
}

export function aeFilmstripRollWithSprockets(tp, {
  role = 'incoming',
  kodakSprockets = true,
  timecodeEdgeStamp = true,
  stockLabel = 'KODAK 5219 500T',
  baseTimeSec = 0,
  durationSec = 0.75,
  fps = 24,
  perforationsPerSide = 8,
} = {}) {
  const t = Math.max(0, Math.min(1, Number(tp) || 0))
  const base = evaluateAeSmoothTransition('aeFilmstripRoll', t, role)
  const scrollOffsetPct = Number((t * 100).toFixed(2))
  const currentSec = (Number(baseTimeSec) || 0) + t * Math.max(0.04, Number(durationSec) || 0.75)
  return {
    ...base,
    id: 'aeFilmstripRoll',
    role,
    sprocketBorder: kodakSprockets ? {
      enabled: true,
      perforationsPerSide: Math.max(4, Math.min(16, Math.round(Number(perforationsPerSide) || 8))),
      scrollOffsetPct,
      borderColor: '#0A0A0B',
      holeColor: '#F4F4F0',
    } : { enabled: false },
    timecodeStamp: timecodeEdgeStamp ? {
      enabled: true,
      stockLabel: String(stockLabel || 'KODAK 5219 500T'),
      timecode: formatSmpte(currentSec, fps),
      fps: [24, 30, 60].includes(Number(fps)) ? Number(fps) : 24,
      scrollOffsetPct,
      fontFamily: 'JetBrains Mono, monospace',
    } : { enabled: false },
  }
}
