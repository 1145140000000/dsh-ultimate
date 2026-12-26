/**
 * Zero-Dependency Physics Motion Primitives (`spring-motion-primitives.js`).
 *
 * Clean mathematical implementation inspired by:
 * - motiondivision/motion: closed-form damped harmonic spring f(t) (underdamped / critical / overdamped).
 * - franciscop/ola: lightweight smooth-value interpolation for camera tracking and damping jitter.
 * - jeremyckahn/shifty: composable normalized tweening curves.
 */

export const SPRING_PRESETS = Object.freeze({
  snappy: Object.freeze({ id: 'snappy', stiffness: 380, damping: 32, mass: 1, useFor: '标题/卡片快速落位，几乎无过冲' }),
  gentle: Object.freeze({ id: 'gentle', stiffness: 140, damping: 22, mass: 1, useFor: '海报/图层柔和推入，自然呼吸感' }),
  bouncy: Object.freeze({ id: 'bouncy', stiffness: 300, damping: 16, mass: 1, useFor: '弹窗/图标弹性强调（克制回弹）' }),
  stiff: Object.freeze({ id: 'stiff', stiffness: 520, damping: 42, mass: 1, useFor: 'UI 状态切换/硬朗工业感动效' }),
  editorial: Object.freeze({ id: 'editorial', stiffness: 180, damping: 26, mass: 1.1, useFor: '高级电影感/苹果风阻尼运镜' }),
})

/**
 * Exact closed-form damped spring position at time tSec >= 0.
 * Deterministic pure function of time — safe for frame-accurate rendering.
 */
export function evaluateSpring(tSec = 0, {
  from = 0,
  to = 1,
  stiffness = 260,
  damping = 26,
  mass = 1,
  initialVelocity = 0,
} = {}) {
  const t = Math.max(0, Number(tSec) || 0)
  const k = Math.max(1e-3, Number(stiffness) || 260)
  const c = Math.max(0, Number(damping) || 26)
  const m = Math.max(1e-3, Number(mass) || 1)
  const x0 = Number(from) - Number(to)
  const v0 = Number(initialVelocity) || 0

  if (t === 0) return Number(from)

  const omega0 = Math.sqrt(k / m)
  const zeta = c / (2 * Math.sqrt(k * m))

  let x
  if (zeta < 1 - 1e-6) {
    // Underdamped
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta)
    const decay = Math.exp(-zeta * omega0 * t)
    const A = x0
    const B = (v0 + zeta * omega0 * x0) / omegaD
    x = decay * (A * Math.cos(omegaD * t) + B * Math.sin(omegaD * t))
  } else if (zeta <= 1 + 1e-6) {
    // Critically damped
    const decay = Math.exp(-omega0 * t)
    const A = x0
    const B = v0 + omega0 * x0
    x = decay * (A + B * t)
  } else {
    // Overdamped
    const s = Math.sqrt(zeta * zeta - 1)
    const r1 = -omega0 * (zeta - s)
    const r2 = -omega0 * (zeta + s)
    const A = (v0 - r2 * x0) / (r1 - r2)
    const B = x0 - A
    x = A * Math.exp(r1 * t) + B * Math.exp(r2 * t)
  }

  return Number(to) + x
}

/**
 * Samples a deterministic spring curve into an array of frame values.
 */
export function sampleSpringCurve({
  durationSec = 0.8,
  fps = 30,
  preset = null,
  from = 0,
  to = 1,
  stiffness = 260,
  damping = 26,
  mass = 1,
} = {}) {
  const chosen = preset && SPRING_PRESETS[preset] ? SPRING_PRESETS[preset] : null
  const opts = {
    from,
    to,
    stiffness: chosen ? chosen.stiffness : stiffness,
    damping: chosen ? chosen.damping : damping,
    mass: chosen ? chosen.mass : mass,
  }
  const safeFps = Math.max(1, Math.round(Number(fps) || 30))
  const totalFrames = Math.max(2, Math.round(Math.max(0.05, Number(durationSec) || 0.8) * safeFps) + 1)
  const samples = []
  for (let frame = 0; frame < totalFrames; frame++) {
    const tSec = frame / safeFps
    samples.push({ frame, tSec: Number(tSec.toFixed(4)), value: Number(evaluateSpring(tSec, opts).toFixed(5)) })
  }
  return { ok: true, preset: chosen?.id || null, fps: safeFps, frameCount: samples.length, samples }
}

/**
 * Ola-style smooth value follower for camera tracking / pointer damping.
 * Uses exponential decay so behavior is independent of frame rate.
 */
export function createSmoothFollower({ initial = 0, timeConstantSec = 0.12 } = {}) {
  let current = Number(initial) || 0
  let target = current
  const tau = Math.max(0.005, Number(timeConstantSec) || 0.12)

  return {
    setTarget(nextTarget) {
      target = Number(nextTarget)
      return target
    },
    step(dtSec = 1 / 30) {
      const dt = Math.max(0, Number(dtSec) || 0)
      const alpha = 1 - Math.exp(-dt / tau)
      current += (target - current) * alpha
      return current
    },
    get value() {
      return current
    },
    get target() {
      return target
    },
    reset(val = 0) {
      current = Number(val) || 0
      target = current
      return current
    },
  }
}
