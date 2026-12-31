import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generateHatchField, generateRadialColorize, generatePerspectiveLayout,
  composeCameraPush, generateInkWashFrame, evaluateColorizeFrameV2,
} from '../lib/ink-wash-npr.js'

test('historical fixtures: v1 hard-fails, v2 borderline, reference passes', () => {
  const v1 = evaluateColorizeFrameV2({ saturatedFrac: 0.072, meanSaturation: 0.157, peakSaturatedFrac: 0.329, skyCoverage: 0, birdWidthFrac: 0.18 })
  assert.equal(v1.status, 'hard-fail')
  const v2 = evaluateColorizeFrameV2({ saturatedFrac: 0.395, meanSaturation: 0.339, peakSaturatedFrac: 0.799, skyCoverage: 0.9, maskEdgeVisibility: 0.08, birdWidthFrac: 0.07, perspective: { convergenceGroups: 1, depthLayers: 2 }, hatchPathCount: 120 })
  assert.equal(v2.status, 'borderline')
  const orig = evaluateColorizeFrameV2({ saturatedFrac: 0.57, meanSaturation: 0.447, peakSaturatedFrac: 0.998, skyCoverage: 0.98, maskEdgeVisibility: 0.02, birdWidthFrac: 0.065, perspective: { convergenceGroups: 3, depthLayers: 4 }, hatchPathCount: 800 })
  assert.equal(orig.status, 'pass')
})

test('color cannot compensate for missing perspective (conjunctive gate)', () => {
  const r = evaluateColorizeFrameV2({ saturatedFrac: 0.6, meanSaturation: 0.45, peakSaturatedFrac: 0.99, skyCoverage: 1, maskEdgeVisibility: 0.01, birdWidthFrac: 0.06, hatchPathCount: 900 })
  assert.equal(r.status, 'hard-fail')
  assert.equal(r.dimensions.perspective.code, 'NOT_MEASURED')
})

test('hatch field generates real jittered paths, denser near than far', () => {
  const near = generateHatchField({ seed: 3, bounds: { x: 0, y: 0, width: 600, height: 400 }, depth: 0.95 })
  const far = generateHatchField({ seed: 3, bounds: { x: 0, y: 0, width: 600, height: 400 }, depth: 0.15 })
  assert.ok(near.statistics.pathCount > far.statistics.pathCount)
  assert.ok(near.statistics.spacingVariance > 0.05, 'not a uniform grid')
  assert.match(near.paths[0].d, /^M [\d.-]+ [\d.-]+ Q /)
  assert.deepEqual(near, generateHatchField({ seed: 3, bounds: { x: 0, y: 0, width: 600, height: 400 }, depth: 0.95 }))
})

test('radial colorize: streaks pass the boundary, contour stable across progress', () => {
  const a = generateRadialColorize({ seed: 9, progress: 0.4 })
  const b = generateRadialColorize({ seed: 9, progress: 0.8 })
  assert.equal(a.streaks.length, 64)
  assert.ok(a.streaks.every((s) => s.endRadius > s.startRadius && s.width >= 3))
  assert.ok(a.statistics.contourVariation > 0.1, 'not a circle')
  const ratio = b.mask.radii[0] / a.mask.radii[0]
  assert.ok(Math.abs(ratio - 2) < 0.01, 'same contour scaled, no flicker')
  assert.deepEqual(a, generateRadialColorize({ seed: 9, progress: 0.4 }))
})

test('six scene templates are structurally distinct with convergence', () => {
  const scenes = ['courtyard', 'great-wall', 'pavilion', 'water-town', 'temple-of-heaven', 'forbidden-city']
  const idSets = scenes.map((s) => generatePerspectiveLayout({ seed: 1, sceneType: s }).structures.map((x) => x.id).join(','))
  assert.equal(new Set(idSets).size, 6)
  const l = generatePerspectiveLayout({ seed: 1, sceneType: 'great-wall' })
  assert.equal(l.projection, 'one-point')
  assert.ok(l.statistics.convergenceGroups >= 2 && l.statistics.depthLayers >= 3)
  assert.ok(l.statistics.nearFarScaleRatio > 3)
})

test('camera push is depth-dependent, not a global zoom, with smear', () => {
  const c = composeCameraPush({ progress: 0.5, depthLayers: [0.95, 0.5, 0.15] })
  assert.ok(c.depthTransforms[0].scale > c.depthTransforms[1].scale)
  assert.ok(c.depthTransforms[1].scale > c.depthTransforms[2].scale)
  assert.equal(c.smear.enabled, true)
  assert.ok(c.smear.intensity > 0.3)
  assert.equal(composeCameraPush({ progress: 0 }).smear.enabled, false)
})

test('unified frame contract is deterministic and v3-consumable', () => {
  const f = generateInkWashFrame({ seed: 42, time: 2, sceneType: 'courtyard' })
  assert.equal(f.schemaVersion, 1)
  assert.ok(f.detail.hatchPaths.length >= 200)
  assert.ok(f.colorization.streaks.length > 0 && f.colorization.mask.contour.length === 96)
  assert.ok(f.diagnostics.birdWidthFrac >= 0.05 && f.diagnostics.birdWidthFrac <= 0.08)
  assert.deepEqual(f, generateInkWashFrame({ seed: 42, time: 2, sceneType: 'courtyard' }))
  assert.notDeepEqual(f.detail.hatchPaths, generateInkWashFrame({ seed: 43, time: 2, sceneType: 'courtyard' }).detail.hatchPaths)
  // generated frame diagnostics satisfy gate detail/perspective dimensions
  const g = evaluateColorizeFrameV2({
    saturatedFrac: 0.57, meanSaturation: 0.447, peakSaturatedFrac: 0.998, skyCoverage: 0.98,
    maskEdgeVisibility: 0.02, birdWidthFrac: f.diagnostics.birdWidthFrac,
    perspective: f.diagnostics.perspective, hatchPathCount: f.diagnostics.detail.hatchPathCount,
  })
  assert.equal(g.status, 'pass')
})
