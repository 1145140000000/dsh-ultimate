import { DEFAULT_THEME_ID, THEME_PRESETS, listThemePresets } from './theme-presets.js'
import { resolveAccessibilityState, applyAccessibilityAttributes } from './theme-accessibility.js'

const STORAGE_KEY = 'dsh.nachoneko.theme.v1'

export function createThemeEngine({ storage = null, doc = null, env = {} } = {}) {
  const registry = new Map(Object.entries(THEME_PRESETS))
  const listeners = new Set()
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null)
  const documentRef = doc ?? (typeof document !== 'undefined' ? document : null)

  let state = {
    themeId: DEFAULT_THEME_ID,
    animationsEnabled: true,
    reducedMotion: false,
    highContrast: false,
    motionIntensity: THEME_PRESETS[DEFAULT_THEME_ID].defaultMotionIntensity,
  }

  function loadPersisted() {
    if (!store) return
    try {
      const raw = store.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.themeId === 'string' && registry.has(parsed.themeId)) {
          state.themeId = parsed.themeId
        }
        if (typeof parsed.animationsEnabled === 'boolean') state.animationsEnabled = parsed.animationsEnabled
        if (typeof parsed.reducedMotion === 'boolean') state.reducedMotion = parsed.reducedMotion
        if (typeof parsed.highContrast === 'boolean') state.highContrast = parsed.highContrast
        if (Number.isFinite(Number(parsed.motionIntensity))) state.motionIntensity = Number(parsed.motionIntensity)
      }
    } catch {
      state.themeId = DEFAULT_THEME_ID
    }
  }

  function persist() {
    if (!store) return
    try { store.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  }

  function applyDom() {
    const preset = registry.get(state.themeId) || registry.get(DEFAULT_THEME_ID)
    const a11y = resolveAccessibilityState(state, env)
    if (documentRef?.documentElement) {
      const root = documentRef.documentElement
      root.dataset.theme = preset.id
      root.dataset.themeMode = preset.isDark ? 'dark' : 'light'
      for (const [key, val] of Object.entries(preset.tokens)) {
        root.style.setProperty(key, val)
      }
      applyAccessibilityAttributes(a11y, documentRef)
    }
    return { preset, a11y }
  }

  function notify() {
    const snapshot = getState()
    for (const fn of [...listeners]) {
      try { fn(snapshot) } catch {}
    }
  }

  function getState() {
    const preset = registry.get(state.themeId) || registry.get(DEFAULT_THEME_ID)
    const a11y = resolveAccessibilityState(state, env)
    return { ...state, preset, a11y }
  }

  function setTheme(themeId) {
    const nextId = registry.has(themeId) ? themeId : DEFAULT_THEME_ID
    const preset = registry.get(nextId)
    state = {
      ...state,
      themeId: nextId,
      motionIntensity: preset.defaultMotionIntensity,
    }
    persist()
    applyDom()
    notify()
    return getState()
  }

  function updatePreferences(patch = {}) {
    state = {
      ...state,
      ...(typeof patch.animationsEnabled === 'boolean' ? { animationsEnabled: patch.animationsEnabled } : {}),
      ...(typeof patch.reducedMotion === 'boolean' ? { reducedMotion: patch.reducedMotion } : {}),
      ...(typeof patch.highContrast === 'boolean' ? { highContrast: patch.highContrast } : {}),
      ...(Number.isFinite(Number(patch.motionIntensity)) ? { motionIntensity: Number(patch.motionIntensity) } : {}),
    }
    persist()
    applyDom()
    notify()
    return getState()
  }

  function registerTheme(preset) {
    if (!preset || typeof preset.id !== 'string' || !preset.tokens || typeof preset.tokens !== 'object') {
      throw new TypeError('invalid theme preset')
    }
    registry.set(preset.id, preset)
    return preset.id
  }

  function subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  loadPersisted()
  applyDom()

  return {
    getState,
    setTheme,
    updatePreferences,
    registerTheme,
    listThemes: () => listThemePresets(),
    subscribe,
    applyDom,
  }
}
