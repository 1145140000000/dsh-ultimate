import test from 'node:test'
import assert from 'node:assert/strict'

import {
  SPACING_TOKENS_PX,
  LAYOUT_ARCHETYPES,
  buildSpacingSystem,
  resolveGridColumns,
  auditLayoutSpacing,
} from '../design-system.js'

test('v28 SPACING_TOKENS_PX follows 4px/8px scale and buildSpacingSystem scales by resolution and density', () => {
  assert.equal(SPACING_TOKENS_PX.xxs, 4)
  assert.equal(SPACING_TOKENS_PX.xs, 8)
  assert.equal(SPACING_TOKENS_PX.md, 16)
  assert.equal(SPACING_TOKENS_PX.lg, 24)

  const sys = buildSpacingSystem({ width: 1920, height: 1080, density: 'balanced', archetype: 'apple-minimal' })
  assert.equal(sys.archetype, 'apple-minimal')
  assert.equal(sys.gridColumns, 12)
  assert.equal(sys.tokensPx.lg, 24)
  assert.ok(sys.minWhitespaceRatio >= 0.45)

  const airy = buildSpacingSystem({ width: 1920, height: 1080, density: 'airy', archetype: 'ant-grid-24' })
  assert.equal(airy.gridColumns, 24)
  assert.ok(airy.tokensPx.lg > sys.tokensPx.lg)
  assert.ok(Object.keys(LAYOUT_ARCHETYPES).length >= 5)
})

test('v28 resolveGridColumns calculates deterministic 24-column spans and detects overflow', () => {
  const left = resolveGridColumns({ cols: 24, width: 1920, gutterPx: 24, marginPx: 96, span: 12, offset: 0 })
  const right = resolveGridColumns({ cols: 24, width: 1920, gutterPx: 24, marginPx: 96, span: 12, offset: 12 })
  assert.equal(left.fits, true)
  assert.equal(right.fits, true)
  assert.equal(left.width, right.width)
  assert.ok(Math.abs((right.x - (left.x + left.width)) - 24) < 0.05)

  const overflow = resolveGridColumns({ cols: 24, width: 1920, gutterPx: 24, marginPx: 96, span: 16, offset: 12 })
  assert.equal(overflow.fits, false)
})

test('v28 auditLayoutSpacing detects safe-area violations, overlaps and tight gaps', () => {
  const clean = auditLayoutSpacing({
    width: 1920,
    height: 1080,
    safeAreaPx: { x: 96, y: 54 },
    minGapPx: 16,
    elements: [
      { id: 'card_a', x: 120, y: 100, width: 400, height: 240 },
      { id: 'card_b', x: 560, y: 100, width: 400, height: 240 },
    ],
  })
  assert.equal(clean.ok, true)

  const bad = auditLayoutSpacing({
    width: 1920,
    height: 1080,
    safeAreaPx: { x: 96, y: 54 },
    minGapPx: 16,
    elements: [
      { id: 'edge_clip', x: 10, y: 100, width: 200, height: 100 },
      { id: 'overlap_a', x: 300, y: 100, width: 200, height: 100 },
      { id: 'overlap_b', x: 450, y: 120, width: 200, height: 100 },
      { id: 'tight_c', x: 656, y: 120, width: 100, height: 100 },
    ],
  })
  assert.equal(bad.ok, false)
  assert.equal(bad.safeAreaViolations.length, 1)
  assert.equal(bad.overlaps.length, 1)
  assert.equal(bad.tightGaps.length, 1)
})

test('v28 auditLayoutSpacing tolerates sub-pixel grid rounding from resolveGridColumns', () => {
  const c1 = resolveGridColumns({ cols: 24, width: 1280, gutterPx: 11, marginPx: 58, span: 8, offset: 0 })
  const c2 = resolveGridColumns({ cols: 24, width: 1280, gutterPx: 11, marginPx: 58, span: 8, offset: 8 })
  const c3 = resolveGridColumns({ cols: 24, width: 1280, gutterPx: 11, marginPx: 58, span: 8, offset: 16 })
  const res = auditLayoutSpacing({
    width: 1280,
    height: 720,
    safeAreaPx: { x: 58, y: 36 },
    minGapPx: 11,
    elements: [
      { id: 'c1', x: c1.x, y: 120, width: c1.width, height: 200 },
      { id: 'c2', x: c2.x, y: 120, width: c2.width, height: 200 },
      { id: 'c3', x: c3.x, y: 120, width: c3.width, height: 200 },
    ],
  })
  assert.equal(res.ok, true)
})
