import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MOTION_TOKENS,
  DEFAULT_GATE_META,
  UI_MOTION_PATTERNS,
  listMotionPatterns,
  getMotionPattern,
  validatePatternGate,
  buildPatternCss,
  buildAllPatternsCss,
} from '../lib/ui-motion-patterns.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = join(__dirname, '..')
const REPO_ROOT = join(PLUGIN_ROOT, '..')

const EXPECTED_IDS = [
  'flash-cut-burst',
  'keyword-morph',
  'white-void-collage',
  'float-stack',
  'poster-grid',
  'window-slide',
  'giant-type-mask',
  'single-accent',
  'streaming-text',
  'blur-reveal',
  'spring-personality',
]

test('v383: 11 motion patterns, shared MOTION_TOKENS, snippets, fallbacks, and clean-room notice', async () => {
  const src = await readFile(join(PLUGIN_ROOT, 'lib', 'ui-motion-patterns.js'), 'utf8')
  assert.ok(src.includes('transitions.dev'))
  assert.ok(src.includes('2026-12-29'))
  assert.ok(!/\b(Apple|Google|Meta|Nike|TikTok|OpenAI)\b/i.test(src), 'no third-party trademarks in pattern lib')

  assert.equal(UI_MOTION_PATTERNS.length, 11)
  assert.deepEqual(UI_MOTION_PATTERNS.map(p => p.id), EXPECTED_IDS)
  assert.deepEqual(Object.keys(MOTION_TOKENS.springs), ['crisp', 'snappy', 'gentle', 'heavy'])
  assert.equal(MOTION_TOKENS.durations.streamCharMs, 90)
  assert.equal(MOTION_TOKENS.durations.streamStaggerMs, 30)
  assert.equal(MOTION_TOKENS.blur.revealPx, 6)

  for (const p of UI_MOTION_PATTERNS) {
    assert.ok(p.name && p.category && p.tokens && p.gateMeta)
    assert.equal(typeof p.snippet, 'function')
    assert.ok(p.reducedMotionFallback.includes('prefers-reduced-motion: reduce'))
    assert.equal(getMotionPattern(p.id)?.id, p.id)
  }
  assert.equal(listMotionPatterns({ category: 'ui-mechanism' }).length, 3)
  assert.equal(listMotionPatterns({ category: 'distilled-layout' }).length, 4)
  assert.equal(listMotionPatterns({ category: 'distilled-rhythm' }).length, 2)
  assert.equal(listMotionPatterns({ category: 'distilled-type' }).length, 2)
})

test('v383: validatePatternGate accepts compliant configs and blocks every rule violation', async () => {
  const ok = validatePatternGate('white-void-collage', {
    triColorRatio: 0.96,
    keywordPx: 72,
    captionPx: 64,
    bottomSafePx: 180,
    contrastRatio: 7.2,
    entryDurationSec: 0.4,
    exitDurationSec: 0.16,
    exitEndOpacity: 0,
    driftPx: 0,
    infiniteFloat: false,
    elementCount: 4,
    cutDensityPerMin: 24,
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.violations.length, 0)

  const badChecks = [
    [{ keywordPx: 40 }, 'keywordPx'],
    [{ captionPx: 50 }, 'captionPx'],
    [{ bottomSafePx: 120 }, 'bottomSafePx'],
    [{ contrastRatio: 3.1 }, 'contrastRatio'],
    [{ entryDurationSec: 0.4, exitDurationSec: 0.3 }, 'exitDurationSec'],
    [{ exitEndOpacity: 0.2 }, 'exitEndOpacity'],
    [{ driftPx: 6 }, 'driftPx'],
    [{ infiniteFloat: true }, 'infiniteFloat'],
    [{ triColorRatio: 0.7 }, 'triColorRatio'],
    [{ elementCount: 5 }, 'elementCount'],
  ]
  for (const [override, expectedSub] of badChecks) {
    const res = validatePatternGate('white-void-collage', override)
    assert.equal(res.ok, false, `expected failure for ${expectedSub}`)
    assert.ok(res.violations.some(v => v.includes(expectedSub)), `expected violation mentioning ${expectedSub}, got ${res.violations}`)
  }
  assert.equal(DEFAULT_GATE_META.keywordMinPx, 48)
  assert.equal(DEFAULT_GATE_META.captionMinPx, 60)
  assert.equal(DEFAULT_GATE_META.bottomSafeMinPx, 170)
})

test('v383: buildPatternCss sanitizes inputs, includes reduced-motion guard, and avoids injection', async () => {
  const css = buildPatternCss('spring-personality', {
    personality: 'crisp; } body { background: url(javascript:alert(1)) }',
    durationSec: '0.3; color:red',
  })
  assert.ok(css.includes('prefers-reduced-motion: reduce'))
  assert.ok(!css.includes('javascript:'))
  assert.ok(!css.includes('color:red'))
  assert.ok(css.includes('data-spring="snappy"'))

  const allCss = buildAllPatternsCss()
  for (const id of EXPECTED_IDS) {
    assert.ok(allCss.includes(`/* ${id}:`), `missing ${id} in buildAllPatternsCss`)
  }
  assert.throws(() => buildPatternCss('non-existent'), /Unknown motion pattern/)
})

test('v383: dashboard mirrors stay byte-identical, include #motionPatternsPanel, and zero external CDN', async () => {
  const a = await readFile(join(PLUGIN_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  const b = await readFile(join(REPO_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b)
  const panelTpl = await assertPanelTemplate('motionPatternsPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  assert.ok(panelTpl.includes('id="motionPatternsGrid"'))
  assert.ok(!/https?:\/\/(?:cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i.test(a))
})
