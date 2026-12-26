import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BLENDER_RENDER_TIERS,
  buildBlenderPythonScript,
  buildBlenderInstancedScatterBlock,
} from '../lib/blender-renderer.js'
import {
  BLENDER_LOOKDEV_RULES,
  buildBlenderSceneAuditPythonScript,
  buildBlenderRenderBudgetPlan,
} from '../lib/blender-scene-qa.js'

test('blender-renderer fixes cam_obj DOF bug and supports tiers, adaptive Cycles, AgX, and render border', () => {
  const res = buildBlenderPythonScript({
    preset: 'cyber-monolith-tunnel',
    renderTier: 'cycles-1080p-draft',
    fStop: 2.8,
    renderRegion: { minX: 0.3, maxX: 0.6125, minY: 0.35, maxY: 0.7204, crop: true },
  })
  assert.equal(res.ok, true)
  assert.equal(res.engine, 'CYCLES')
  assert.equal(res.samples, 64)
  assert.ok(BLENDER_RENDER_TIERS['workbench-previs'].width === 960)
  assert.ok(res.code.includes("if 'cam_obj' in locals()"))
  assert.ok(!res.code.includes("if 'cam' in locals()"))
  assert.ok(res.code.includes('scene.cycles.use_adaptive_sampling = True'))
  assert.ok(res.code.includes('scene.cycles.adaptive_threshold = 0.01'))
  assert.ok(res.code.includes('scene.cycles.adaptive_min_samples = 24'))
  assert.ok(res.code.includes('scene.cycles.max_bounces = 8'))
  assert.ok(res.code.includes("view_transform = \"AgX\""))
  assert.ok(res.code.includes("file_format = \"OPEN_EXR\""))
  assert.ok(res.code.includes('scene.render.use_border = True'))
  assert.ok(res.code.includes('scene.render.use_crop_to_border = True'))
})

test('buildBlenderInstancedScatterBlock creates shared mesh datablock instances', () => {
  const code = buildBlenderInstancedScatterBlock({
    prototypeName: 'TreeProto',
    count: 100,
    spreadRadius: 15,
  })
  assert.ok(code.includes('_dsh_shared_data = _dsh_proto.data'))
  assert.ok(code.includes('bpy.data.objects.new'))
  assert.ok(code.includes('range(100)'))
})

test('blender-scene-qa includes article-derived rules, audit script, and render budget plan', () => {
  const ids = BLENDER_LOOKDEV_RULES.map(r => r.id)
  assert.ok(ids.includes('instancing-over-duplicate-mesh'))
  assert.ok(ids.includes('three-tier-render-pipeline'))
  assert.ok(ids.includes('bounded-region-and-cleanup'))

  const auditPy = buildBlenderSceneAuditPythonScript({ maxTextureSize: 2048 })
  assert.ok(auditPy.includes('instancingRatio'))
  assert.ok(auditPy.includes('suspectedDuplicateMeshes'))
  assert.ok(auditPy.includes('uncachedModifiers'))
  assert.ok(auditPy.includes('orphanDatablocks'))

  const plan = buildBlenderRenderBudgetPlan({
    stage: 'final',
    width: 3840,
    height: 2160,
    ramGb: 16,
    estProcessRamGb: 6,
    renderRegion: { minX: 0.3, maxX: 0.6125, minY: 0.35, maxY: 0.7204 },
  })
  assert.equal(plan.recommendedTier, 'cycles-4k-final')
  assert.equal(plan.maxConcurrentProcesses, 2)
  assert.ok(plan.regionPixelRatio > 0.1 && plan.regionPixelRatio < 0.13)
})
