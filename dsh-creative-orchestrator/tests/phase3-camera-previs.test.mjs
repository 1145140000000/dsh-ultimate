import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  CINEMATIC_CAMERA_MOVES,
  buildPillProxySpec,
  validatePrevisShotTiming,
  buildPrevisCameraPrompt,
} from '../lib/camera-previs-pill.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('camera-previs-pill exposes 12 cinematic moves, no-limb proxy spec, and >=2s guard', () => {
  assert.ok(CINEMATIC_CAMERA_MOVES.length >= 12)
  const proxy = buildPillProxySpec({ heightMeters: 1.75, facingDeg: 45, proxyStyle: 'pin', label: 'HERO' })
  assert.equal(proxy.hasLimbs, false)
  assert.equal(proxy.hasEyeDotCue, true)
  assert.equal(proxy.proxyStyle, 'pin')

  assert.equal(validatePrevisShotTiming({ durationSec: 1.2, hasCameraMotion: true }).ok, false)
  assert.equal(validatePrevisShotTiming({ durationSec: 2.5, hasCameraMotion: false }).ok, false)
  assert.equal(validatePrevisShotTiming({ durationSec: 2.5, hasCameraMotion: true }).ok, true)

  const prompt = buildPrevisCameraPrompt({
    moveId: 'CAM05-DollyZoom',
    subjectDescription: 'a lone detective in a trench coat',
    settingDescription: 'rain-soaked neon alley at night',
  })
  assert.equal(prompt.ok, true)
  assert.ok(prompt.promptBlock.includes('No striped pill'))
  assert.ok(prompt.promptBlock.includes('CAM05-DollyZoom'))
})

test('aesthetic-search-guide includes seedance camera control repo and Web UI serves /api/studio/camera-previs', async t => {
  assert.ok(REFERENCE_DESIGN_SOURCES.some(s => s.domain.includes('sirioberati/ai-filmmaking-camera-control-seedance-2-5')))

  const dir = await mkdtemp(join(tmpdir(), 'dsh-previs-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())

  const res = await (await fetch(`http://127.0.0.1:${srv.port}/api/studio/camera-previs?moveId=CAM06-Orbit`)).json()
  assert.equal(res.ok, true)
  assert.ok(res.moves.length >= 12)
  assert.equal(res.prompt.moveId, 'CAM06-Orbit')
})
