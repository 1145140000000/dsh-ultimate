import test from 'node:test'
import assert from 'node:assert/strict'
import { judgePaletteAndLoudness } from '../quality-gate.js'

test('v22 judgePaletteAndLoudness enforces anti-neon palette and -14 LUFS / -1 dBTP', () => {
  const pass = judgePaletteAndLoudness({
    palette: ['#101820', '#F2E9DC', '#C9A227'],
    integratedLufs: -14.2,
    truePeakDbtp: -1.1,
  })
  assert.equal(pass.ok, true)
  assert.equal(pass.verdict, 'pass')
  assert.deepEqual(pass.violations, [])

  const failNeon = judgePaletteAndLoudness({
    palette: ['#ff00ff', '#00ffff', '#111111'],
    integratedLufs: -14.0,
    truePeakDbtp: -1.2,
  })
  assert.equal(failNeon.verdict, 'fail')
  assert.ok(failNeon.violations.some(v => v.startsWith('banned_neon_hex')))

  const failLoud = judgePaletteAndLoudness({
    palette: ['#111111', '#eeeeee'],
    integratedLufs: -9.5,
    truePeakDbtp: 0.2,
  })
  assert.equal(failLoud.verdict, 'fail')
  assert.ok(failLoud.violations.some(v => v.startsWith('lufs_out_of_range')))
  assert.ok(failLoud.violations.some(v => v.startsWith('true_peak_exceeded')))

  const incomplete = judgePaletteAndLoudness({
    palette: ['#101820', '#F2E9DC'],
  })
  assert.equal(incomplete.verdict, 'incomplete')
})
