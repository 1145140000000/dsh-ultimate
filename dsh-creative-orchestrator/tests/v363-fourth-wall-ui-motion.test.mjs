import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FOURTH_WALL_PHASES,
  evaluateFourthWallState,
  resolveFourthWallPhase,
} from '../lib/fourth-wall-ui-motion.js'
import {
  UI_MICRO_SFX_TYPES,
  synthesizeUiMicroSfx,
  deriveMicroSfxCuesFromTimeline,
} from '../lib/ui-micro-sfx.js'
import { buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

test('v3.0.63/64 fourth-wall state machine walks all 6 phases deterministically', () => {
  assert.deepEqual(FOURTH_WALL_PHASES, ['setup', 'peek', 'grab', 'reposition', 'settle', 'release'])
  assert.equal(resolveFourthWallPhase(0.05).phase, 'setup')
  assert.equal(resolveFourthWallPhase(0.2).phase, 'peek')
  assert.equal(resolveFourthWallPhase(0.36).phase, 'grab')
  assert.equal(resolveFourthWallPhase(0.58).phase, 'reposition')
  assert.equal(resolveFourthWallPhase(0.78).phase, 'settle')
  assert.equal(resolveFourthWallPhase(0.95).phase, 'release')

  const grab = evaluateFourthWallState(2.2, { durationSec: 6 })
  assert.equal(grab.phase, 'grab')
  assert.equal(grab.pressing, true)

  const drag = evaluateFourthWallState(3.5, { durationSec: 6 })
  assert.equal(drag.phase, 'reposition')
  assert.equal(drag.dragging, true)
  assert.ok(drag.breachRatio > 0.5)

  const safe = evaluateFourthWallState(NaN, { durationSec: Infinity })
  assert.ok(Number.isFinite(safe.cursorX) && Number.isFinite(safe.cursorY))
})

test('v3.0.63/64 ui-micro-sfx synthesizes valid RIFF WAV buffers and guards prototype keys', () => {
  assert.equal(UI_MICRO_SFX_TYPES.length, 5)
  for (const type of UI_MICRO_SFX_TYPES) {
    const res = synthesizeUiMicroSfx(type)
    assert.equal(res.type, type)
    assert.ok(Buffer.isBuffer(res.wavBuffer))
    assert.equal(res.wavBuffer.subarray(0, 4).toString('ascii'), 'RIFF')
    assert.equal(res.wavBuffer.subarray(8, 12).toString('ascii'), 'WAVE')
    assert.ok(res.wavBuffer.length > 44)
  }

  for (const bad of ['__proto__', 'constructor', 'toString']) {
    assert.throws(() => synthesizeUiMicroSfx(bad), /invalid UI micro-SFX type/)
  }

  const cues = deriveMicroSfxCuesFromTimeline(6)
  assert.equal(cues.length, 5)
  assert.ok(cues[0].t < cues[4].t)
})

test('v3.0.64 stage-scaffold keeps fourthWall opt-in (default off) and wires cleanly when enabled', () => {
  const htmlOff = buildScaffoldStageHtml({ id: 'fw-off', title: 'Off', durationSec: 6 })
  assert.doesNotMatch(htmlOff, /window\.__DSH_FOURTH_WALL__/)

  const htmlOn = buildScaffoldStageHtml({ id: 'fw-on', title: 'On', durationSec: 6 }, { fourthWall: true })
  assert.match(htmlOn, /window\.__DSH_FOURTH_WALL__/)
  assert.match(htmlOn, /fourthWall:/)
  const m = htmlOn.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m, 'inline <script> must exist')
  assert.doesNotThrow(() => new Function(m[1]))
})
