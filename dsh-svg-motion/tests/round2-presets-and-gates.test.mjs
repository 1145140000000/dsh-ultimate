import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TRANSITIONS } from '../transitions.js'
import { auditCreativeContinuityAndReadability } from '../quality-gate.js'

test('round2 styles.json preserves 00-19 and adds 4 AI-reference presets (20-23)', () => {
  const data = JSON.parse(readFileSync(new URL('../presets/styles.json', import.meta.url), 'utf8'))
  assert.ok(data.styles.length >= 24)
  const ids = new Set(data.styles.map(s => s.id))
  for (const id of ['white-cutout-mv', 'acid-gothic-editorial', 'frame-portal-museum', 'cyber-astrolabe-gothic']) {
    assert.ok(ids.has(id), `missing style preset: ${id}`)
  }
  assert.equal(data.styles[0].no, '00')
  assert.equal(data.styles[19].no, '19')
  assert.equal(data.styles[20].no, '20')
  assert.equal(data.styles[23].no, '23')
})

test('round2 rhythm.json adds tactile-montage-72 and anchor-flow-30', () => {
  const data = JSON.parse(readFileSync(new URL('../presets/rhythm.json', import.meta.url), 'utf8'))
  const byId = new Map(data.presets.map(r => [r.id, r]))
  assert.ok(byId.has('tactile-montage-72'))
  assert.equal(byId.get('tactile-montage-72').cutsPerMin, 72)
  assert.ok(byId.has('anchor-flow-30'))
  assert.equal(byId.get('anchor-flow-30').anchorLock.maxPivotDriftDiagPct, 8)
})

test('round2 transitions.js catalogs K/L/M alongside existing A-J', () => {
  for (const id of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']) {
    assert.ok(TRANSITIONS[id], `missing transition ${id}`)
  }
  assert.ok(TRANSITIONS.K.keys.includes('aeAnchorMatchCut'))
  assert.ok(TRANSITIONS.L.keys.includes('aeContourLineToMask'))
  assert.ok(TRANSITIONS.M.keys.includes('aeMosaicBlockShatter'))
})

test('round2 quality-gate: anchor drift <= 8% diagonal check', () => {
  const pass = auditCreativeContinuityAndReadability({
    rhythmId: 'anchor-flow-30',
    anchorTransitions: [{ fromPivot: { x: 0.5, y: 0.5 }, toPivot: { x: 0.54, y: 0.52 } }],
  })
  assert.equal(pass.ok, true)
  assert.ok(pass.checks.anchorContinuity.maxDriftPct <= 8)

  const fail = auditCreativeContinuityAndReadability({
    rhythmId: 'anchor-flow-30',
    anchorTransitions: [{ fromPivot: { x: 0.2, y: 0.2 }, toPivot: { x: 0.6, y: 0.6 } }],
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.some(i => i.code === 'ANCHOR_DRIFT_EXCEEDED'))
})

test('round2 quality-gate: single dominant accent hue cap (unless multicolor)', () => {
  const ok1 = auditCreativeContinuityAndReadability({
    styleId: 'cyber-astrolabe-gothic',
    accentColors: ['#2B6CFF', '#2b6cff'],
  })
  assert.equal(ok1.ok, true)

  const fail = auditCreativeContinuityAndReadability({
    styleId: 'acid-gothic-editorial',
    accentColors: ['#C6FF00', '#2F5BFF'],
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.some(i => i.code === 'ACCENT_HUE_CAP_EXCEEDED'))

  const allowedMulti = auditCreativeContinuityAndReadability({
    styleId: 'acid-gothic-editorial',
    accentColors: ['#C6FF00', '#2F5BFF'],
    multicolor: true,
  })
  assert.equal(allowedMulti.ok, true)
})

test('round2 quality-gate: cutout-layer hero text readability >= 65%', () => {
  const pass = auditCreativeContinuityAndReadability({
    styleId: 'white-cutout-mv',
    heroTextVisibleRatio: 0.72,
  })
  assert.equal(pass.ok, true)

  const fail = auditCreativeContinuityAndReadability({
    behindSubject: true,
    heroTextVisibleRatio: 0.52,
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.some(i => i.code === 'HERO_TEXT_OVER_OCCLUDED'))
})

test('round2 quality-gate: shatter cap max 1 per 4 shots & no consecutive', () => {
  const pass = auditCreativeContinuityAndReadability({
    rhythmId: 'tactile-montage-72',
    shotCount: 8,
    transitions: ['aeAnchorMatchCut', 'aeMosaicBlockShatter', 'aeContourLineToMask', 'aeAnchorMatchCut', 'aeAnchorMatchCut', 'aeMosaicBlockShatter'],
  })
  assert.equal(pass.ok, true)

  const failConsec = auditCreativeContinuityAndReadability({
    rhythmId: 'tactile-montage-72',
    shotCount: 8,
    transitions: ['aeMosaicBlockShatter', 'aeMosaicBlockShatter'],
  })
  assert.equal(failConsec.ok, false)
  assert.ok(failConsec.issues.some(i => i.code === 'SHATTER_CONSECUTIVE_FORBIDDEN'))

  const failRate = auditCreativeContinuityAndReadability({
    rhythmId: 'tactile-montage-72',
    shotCount: 4,
    transitions: ['aeMosaicBlockShatter', 'aeAnchorMatchCut', 'aeMosaicBlockShatter'],
  })
  assert.equal(failRate.ok, false)
  assert.ok(failRate.issues.some(i => i.code === 'SHATTER_RATE_EXCEEDED'))
})
