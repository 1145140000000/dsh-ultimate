const clamp = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(v)) ? Number(v) : min))

export function detectEnvironmentMotionConstraints(env = {}) {
  const win = env.window ?? (typeof window !== 'undefined' ? window : null)
  const nav = env.navigator ?? (typeof navigator !== 'undefined' ? navigator : null)
  const osReducedMotion = Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  const width = Number(win?.innerWidth || 1440)
  const isMobile = width > 0 && width <= 768
  const cores = Number(nav?.hardwareConcurrency || 8)
  const lowPower = cores > 0 && cores <= 4
  return { osReducedMotion, isMobile, lowPower }
}

export function resolveAccessibilityState(prefs = {}, env = {}) {
  const detected = detectEnvironmentMotionConstraints(env)
  const reducedMotion = Boolean(prefs.reducedMotion) || detected.osReducedMotion
  const animationsEnabled = prefs.animationsEnabled !== false && !reducedMotion
  const highContrast = Boolean(prefs.highContrast)
  const rawIntensity = prefs.motionIntensity ?? 0.8
  const effectiveIntensity = !animationsEnabled
    ? 0
    : detected.isMobile || detected.lowPower
      ? clamp(rawIntensity * 0.45, 0, 0.5)
      : clamp(rawIntensity, 0, 1)
  return {
    reducedMotion,
    animationsEnabled,
    highContrast,
    isMobileDegraded: detected.isMobile || detected.lowPower,
    motionIntensity: Number(effectiveIntensity.toFixed(2)),
    maxStars: !animationsEnabled ? 0 : (detected.isMobile || detected.lowPower ? 14 : 36),
  }
}

export function applyAccessibilityAttributes(state, doc = typeof document !== 'undefined' ? document : null) {
  const root = doc?.documentElement
  if (!root) return state
  root.dataset.reducedMotion = state.reducedMotion ? 'true' : 'false'
  root.dataset.animations = state.animationsEnabled ? 'on' : 'off'
  root.dataset.highContrast = state.highContrast ? 'true' : 'false'
  root.style.setProperty('--motion-scale', String(state.motionIntensity))
  return state
}
