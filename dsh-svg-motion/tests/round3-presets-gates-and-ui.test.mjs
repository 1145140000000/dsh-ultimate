import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { auditProductionReadinessAndSpacing } from '../quality-gate.js'
import { DARK_THINKING_UI_PRESETS, formatThinkingElapsed, buildDarkThinkingAccordionState } from '../chat-ui-presets.js'

test('round3 styles.json preserves 00-23 and adds 24-25 (total 26)', () => {
  const data = JSON.parse(readFileSync(new URL('../presets/styles.json', import.meta.url), 'utf8'))
  assert.equal(data.styles.length, 26)
  const byId = new Map(data.styles.map(s => [s.id, s]))
  assert.ok(byId.has('pastel-scrapbook-amv'))
  assert.equal(byId.get('pastel-scrapbook-amv').no, '24')
  assert.ok(byId.has('noir-magenta-lyric'))
  assert.equal(byId.get('noir-magenta-lyric').no, '25')
  assert.equal(byId.get('noir-magenta-lyric').fps, 24)
})

test('round3 rhythm.json adds cinema-trailer-95 and supportedFps [24,30,60]', () => {
  const data = JSON.parse(readFileSync(new URL('../presets/rhythm.json', import.meta.url), 'utf8'))
  assert.equal(data.presets.length, 7)
  assert.deepEqual(data.supportedFps, [24, 30, 60])
  const trailer = data.presets.find(r => r.id === 'cinema-trailer-95')
  assert.ok(trailer)
  assert.equal(trailer.fps, 24)
  assert.equal(trailer.cutsPerMin, 94)
})

test('round3 quality-gate: placeholder blocker rejects in final mode, allows in draft/previs', () => {
  const blocked = auditProductionReadinessAndSpacing({
    mode: 'final',
    texts: ['Opening Scene', 'VIDEO PLACEHOLDER - replace later'],
  })
  assert.equal(blocked.ok, false)
  assert.ok(blocked.issues.some(i => i.code === 'UNRESOLVED_PLACEHOLDER_CARD'))

  const allowed = auditProductionReadinessAndSpacing({
    mode: 'previs',
    texts: ['TBD', 'INSERT CLIP'],
  })
  assert.equal(allowed.ok, true)
  assert.equal(allowed.checks.unresolvedPlaceholders.bypassed, true)
})

test('round3 quality-gate: cinema-trailer-95 monolithic color-world alternation', () => {
  const pass = auditProductionReadinessAndSpacing({
    rhythmId: 'cinema-trailer-95',
    fps: 24,
    shotColorWorlds: [
      { world: 'amber-dust' }, { world: 'slate-fog' }, { world: 'neon-magenta' }, { world: 'bone-white' },
    ],
  })
  assert.equal(pass.ok, true)

  const fail = auditProductionReadinessAndSpacing({
    rhythmId: 'cinema-trailer-95',
    shotColorWorlds: [
      { hue: 30, luma: 0.4 }, { hue: 35, luma: 0.42 }, { hue: 28, luma: 0.44 }, { hue: 32, luma: 0.41 },
    ],
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.some(i => i.code === 'MONOTONIC_COLOR_WORLD_RUN'))
})

test('round3 quality-gate: typography negative-space floor detects handle/pill collisions', () => {
  const pass = auditProductionReadinessAndSpacing({
    styleId: 'noir-magenta-lyric',
    heroTextBoxes: [{ x: 100, y: 100, w: 300, h: 80 }],
    obstructionBoxes: [{ x: 700, y: 100, w: 120, h: 40, label: 'pill' }],
  })
  assert.equal(pass.ok, true)

  const fail = auditProductionReadinessAndSpacing({
    styleId: 'noir-magenta-lyric',
    heroTextBoxes: [{ x: 100, y: 100, w: 300, h: 80 }],
    obstructionBoxes: [{ x: 390, y: 120, w: 80, h: 30, label: 'handle' }],
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.some(i => i.code === 'TYPOGRAPHY_NEGATIVE_SPACE_VIOLATION'))
})

test('round3 dark-mode AI thinking UI preset tokens & accordion builder', () => {
  assert.equal(DARK_THINKING_UI_PRESETS.default.particles, false)
  assert.equal(DARK_THINKING_UI_PRESETS.default.shimmer.mode, 'subtle-active-row')
  assert.equal(formatThinkingElapsed(105), '思考了 1m 45s')
  assert.equal(formatThinkingElapsed(105, { locale: 'en' }), 'Thought for 1m 45s')

  const state = buildDarkThinkingAccordionState({
    steps: ['Inspect assets', 'Draft storyboard'],
    elapsedSec: 105,
    activeStepIndex: 1,
    expanded: false,
  })
  assert.equal(state.particles, false)
  assert.equal(state.timerBadge, '思考了 1m 45s')
  assert.equal(state.steps[1].shimmer, true)
  assert.equal(state.steps[0].done, true)
})
