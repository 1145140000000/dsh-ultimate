import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BLENDER_LOOKDEV_RULES,
  validateBlenderSceneSpec,
  buildBlenderCameraArcAuditPlan,
} from '../lib/blender-scene-qa.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('validateBlenderSceneSpec passes grounded props in metres and flags floating/interpenetration', () => {
  const clean = validateBlenderSceneSpec([
    { name: 'desk', sizeM: { x: 1.4, y: 0.7, z: 0.75 }, positionM: { x: 0, y: 0, z: 0 } },
    { name: 'lamp', sizeM: { x: 0.2, y: 0.2, z: 0.45 }, positionM: { x: 0.4, y: 0.1, z: 0.75 }, grounded: false },
  ])
  assert.equal(clean.ok, true)
  assert.equal(clean.verificationStatus, 'VERIFIED')
  assert.equal(clean.unit, 'meters')
  assert.equal(clean.coordinateSystem, 'Z-up')
  assert.ok(BLENDER_LOOKDEV_RULES.length >= 7)

  const broken = validateBlenderSceneSpec(
    [
      { name: 'chair', sizeM: { x: 0.5, y: 0.5, z: 0.9 }, positionM: { x: 0, y: 0, z: 0.08 } },
      { name: 'boxA', sizeM: { x: 0.4, y: 0.4, z: 0.4 }, positionM: { x: 1.0, y: 0, z: 0 } },
      { name: 'boxB', sizeM: { x: 0.4, y: 0.4, z: 0.4 }, positionM: { x: 1.1, y: 0, z: 0 } },
    ],
    { ungrounded: true },
  )
  assert.equal(broken.ok, false)
  assert.equal(broken.verificationStatus, 'UNVERIFIED')
  assert.ok(broken.warnings.some(w => w.code === 'UNVERIFIED'))
  assert.ok(broken.issues.some(i => i.code === 'FLOATING_OBJECT' && i.object === 'chair'))
  assert.ok(broken.issues.some(i => i.code === 'PROP_INTERPENETRATION'))
})

test('buildBlenderCameraArcAuditPlan generates 5-view arc checks without overwriting user blend', () => {
  const plan = buildBlenderCameraArcAuditPlan({ arcStartDeg: -30, arcEndDeg: 60, views: 5, hasHeroFace: true })
  assert.equal(plan.ok, true)
  assert.equal(plan.viewCount, 5)
  assert.deepEqual(plan.anglesDeg, [-30, -7.5, 15, 37.5, 60])
  assert.deepEqual(plan.extremesDeg, [-30, 60])
  assert.equal(plan.checkpointPolicy.overwriteUserBlend, false)
  assert.equal(plan.checkpointPolicy.diffSource, 'actual-scene-state')
  assert.ok(plan.extremeChecks.includes('volume-clear-around-hero-face'))
  assert.ok(plan.extremeChecks.includes('sliding-feet'))
})

test('aesthetic-search-guide registers Phase 15 Blender and GLSL shader repos', () => {
  for (const domain of [
    'github.com/IamNishant51/Blender-MCP',
    'github.com/Samffprice/loopcut',
    'github.com/apekshik/anyscene',
    'github.com/MengTo/Skills',
    'github.com/simon-lowes/montage',
    'github.com/pinepaper/mcp-server',
    'github.com/BubbleBrainBB/BB-Video',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
