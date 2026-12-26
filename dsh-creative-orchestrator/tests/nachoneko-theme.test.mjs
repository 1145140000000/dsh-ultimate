import test from 'node:test'
import assert from 'node:assert/strict'
import { createThemeEngine } from '../../ui/theme/theme-engine.js'
import { THEME_PRESETS, DEFAULT_THEME_ID } from '../../ui/theme/theme-presets.js'
import { resolveAccessibilityState } from '../../ui/theme/theme-accessibility.js'
import { generateStarfield } from '../../ui/theme/theme-motion.js'
import { renderNachonekoSvg, ASSISTANT_STATES } from '../../ui/theme/theme-assets.js'

function mockStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  }
}

test('theme engine supports all 5 Nachoneko themes, persists selection and falls back on corrupt storage', () => {
  const store = mockStorage({ 'dsh.nachoneko.theme.v1': '{invalid-json' })
  const engine = createThemeEngine({ storage: store })
  assert.equal(engine.getState().themeId, DEFAULT_THEME_ID)
  assert.equal(Object.keys(THEME_PRESETS).length, 5)

  engine.setTheme('sky-blue')
  assert.equal(engine.getState().themeId, 'sky-blue')

  // Reload from same storage -> persists sky-blue
  const reloaded = createThemeEngine({ storage: store })
  assert.equal(reloaded.getState().themeId, 'sky-blue')

  // Invalid theme id falls back safely
  reloaded.setTheme('nonexistent-theme')
  assert.equal(reloaded.getState().themeId, DEFAULT_THEME_ID)
})

test('accessibility module respects reduced-motion and degrades gracefully on mobile/low-power', () => {
  const reduced = resolveAccessibilityState({ reducedMotion: true, motionIntensity: 0.9 })
  assert.equal(reduced.animationsEnabled, false)
  assert.equal(reduced.maxStars, 0)

  const mobile = resolveAccessibilityState({ motionIntensity: 0.9 }, { window: { innerWidth: 390 }, navigator: { hardwareConcurrency: 4 } })
  assert.equal(mobile.isMobileDegraded, true)
  assert.ok(mobile.motionIntensity <= 0.5)
  assert.equal(mobile.maxStars, 14)
})

test('starfield generator is deterministic and Nachoneko SVG covers all 6 assistant states', () => {
  const a = generateStarfield(20, 100, 100, 42)
  const b = generateStarfield(20, 100, 100, 42)
  assert.deepEqual(a, b)
  assert.equal(a.length, 20)

  for (const state of Object.keys(ASSISTANT_STATES)) {
    const svg = renderNachonekoSvg(state)
    assert.match(svg, /<svg/)
    assert.match(svg, new RegExp(`Nachoneko Studio Assistant \\(${state}\\)`))
  }
})
