import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildWebglPostShaderBundle,
  buildWebglCursorPulseShader,
} from '../lib/webgl-post-shader.js'
import { evaluateSpacingTokenAudit } from '../lib/pre-render-audit.js'

test('unified trunk wires cursor-sdf-pulse into buildWebglPostShaderBundle when enabled', () => {
  const defaultBundle = buildWebglPostShaderBundle()
  assert.equal(defaultBundle.shaders['cursor-sdf-pulse'], undefined)

  const wired = buildWebglPostShaderBundle({
    cursorPulse: { mode: 'rect-ripple', durationSec: 0.25, maxRadius: 0.05 },
  })
  const entry = wired.shaders['cursor-sdf-pulse']
  assert.ok(entry, 'expected cursor-sdf-pulse shader entry')
  assert.equal(entry.mode, 'rect-ripple')
  assert.match(entry.fragmentSource, /dshApplyCursorPulse/)
  assert.equal(entry.uniforms.uDurationSec, 0.25)

  const direct = buildWebglCursorPulseShader({ mode: 'boom' })
  assert.equal(direct.mode, 'boom')
  assert.ok(Array.isArray(direct.uniforms.uCenter))
})

test('unified trunk evaluateSpacingTokenAudit blocks safe-area clips, overlaps and tight gaps', () => {
  const pass = evaluateSpacingTokenAudit(
    [
      { id: 'title_card', x: 120, y: 80, width: 420, height: 120 },
      { id: 'meta_badge', x: 580, y: 80, width: 180, height: 60 },
    ],
    { width: 1920, height: 1080, minGapPx: 16 },
  )
  assert.equal(pass.ok, true)
  assert.equal(pass.issues.length, 0)

  const fail = evaluateSpacingTokenAudit(
    [
      { id: 'clip_card', x: 20, y: 80, width: 200, height: 100 },
      { id: 'ov_a', x: 300, y: 120, width: 200, height: 120 },
      { id: 'ov_b', x: 420, y: 140, width: 200, height: 120 },
      { id: 'tight_c', x: 626, y: 140, width: 120, height: 120 },
    ],
    { width: 1920, height: 1080, minGapPx: 16 },
  )
  assert.equal(fail.ok, false)
  const codes = new Set(fail.issues.map(i => i.code))
  assert.ok(codes.has('layout-outside-safe-area'))
  assert.ok(codes.has('layout-element-overlap'))
  assert.ok(codes.has('layout-tight-spacing'))
  assert.ok(fail.fixSuggestions.length >= 3)
})

test('unified trunk evaluateSpacingTokenAudit tolerates sub-pixel grid rounding', () => {
  const res = evaluateSpacingTokenAudit(
    [
      { id: 'card_a', x: 100, y: 100, width: 300.01, height: 120 },
      { id: 'card_b', x: 411, y: 100, width: 300, height: 120 },
    ],
    { width: 1280, height: 720, safeAreaPx: { x: 58, y: 36 }, minGapPx: 11 },
  )
  assert.equal(res.ok, true)
})
