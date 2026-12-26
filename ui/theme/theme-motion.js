export const IDLE_SLEEP_MS = 90_000

/** Deterministic seeded starfield generator (no Math.random). */
export function generateStarfield(count = 28, width = 100, height = 100, seed = 2026) {
  const safeCount = Math.max(0, Math.min(64, Number(count) || 0))
  let s = (Number(seed) || 1) >>> 0
  const next = () => {
    s = (1664525 * s + 1013904223) >>> 0
    return s / 0x100000000
  }
  const stars = []
  for (let i = 0; i < safeCount; i++) {
    stars.push({
      id: i,
      xPct: Number((next() * width).toFixed(2)),
      yPct: Number((next() * height).toFixed(2)),
      sizePx: Number((1.2 + next() * 2.2).toFixed(2)),
      delaySec: Number((next() * 8).toFixed(2)),
      durationSec: Number((6 + next() * 8).toFixed(2)),
      opacity: Number((0.25 + next() * 0.55).toFixed(2)),
    })
  }
  return stars
}

export function renderStarfieldLayer(container, a11yState) {
  if (!container) return
  if (!a11yState?.animationsEnabled || a11yState.maxStars <= 0) {
    container.innerHTML = ''
    return
  }
  const stars = generateStarfield(a11yState.maxStars)
  container.innerHTML = stars.map(st =>
    `<i class="star" style="left:${st.xPct}%;top:${st.yPct}%;width:${st.sizePx}px;height:${st.sizePx}px;opacity:${st.opacity};animation-delay:-${st.delaySec}s;animation-duration:${st.durationSec}s"></i>`
  ).join('')
}

export function createIdleSleepController({ timeoutMs = IDLE_SLEEP_MS, onSleepChange } = {}) {
  let timer = null
  let sleeping = false
  const bump = () => {
    if (sleeping) {
      sleeping = false
      onSleepChange?.(false)
    }
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      sleeping = true
      onSleepChange?.(true)
    }, timeoutMs)
    timer.unref?.()
  }
  const attach = (target = typeof window !== 'undefined' ? window : null) => {
    if (!target?.addEventListener) return () => {}
    const events = ['pointerdown', 'keydown', 'scroll']
    for (const evt of events) target.addEventListener(evt, bump, { passive: true })
    bump()
    return () => {
      if (timer) clearTimeout(timer)
      for (const evt of events) target.removeEventListener(evt, bump)
    }
  }
  return {
    bump,
    isSleeping: () => sleeping,
    attach,
    dispose: () => { if (timer) clearTimeout(timer) },
  }
}

export function triggerPawFeedback(x, y, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.body) return
  const el = doc.createElement('span')
  el.className = 'paw-burst'
  el.textContent = '🐾'
  el.style.left = `${Number(x) || 0}px`
  el.style.top = `${Number(y) || 0}px`
  doc.body.appendChild(el)
  setTimeout(() => { try { el.remove() } catch {} }, 650)
}
